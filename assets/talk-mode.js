/* ══════════════════════════════════════════════════════════════════════════════
   talk-mode.js — 🎙 톡방 전용 테스트 화면(talk.html) 전용 스크립트
   · 본 앱(index.html · sw.js · rk-*)과 완전히 분리된 독립 구현 (새 파일만 사용)
   · 위 앱 뷰(자동 말림) · 손톱↔손바닥 레키 · 톡방 마이크(/api/stt → /api/intent → /)
   · 실시간 이퀄라이저(Web Audio AnalyserNode) + TTS(/api/tts, marin) · 뽀글뽀글 버블
   · 한 번 연 패널은 display:none 으로 살려 두고 재사용 (두 번째 전환 0.0x초)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var REKKI_IMG = 'assets/rekki-avatar-blue-v802s4.webp?v=802s4';   /* v802s4 — 말풍선 옆 미니 아바타도 상단 3D 파란 레키와 같은 3D 컷(미니 REKKI 코 엠블럼·노란 1599-4984) */
  /* v813d — 지도 핀 1규칙: 4+1 CCTV 지도의 동그란 파란 «레키 핀»(흰 테두리·원형·깔끔한 그림자)과 같은 3D 레키 컷 */
  var REKKI_PIN_IMG = 'assets/opt/rekki-3d-pin-160.webp?v=600';
  var IDLE_MS = 4500;                    /* 대화 끝나고 위 화면이 다시 내려오는 무입력 시간 */
  var DEFAULT_LOC = { lat: 37.3345, lng: 126.8636, name: '경기 안산시 상록구 부곡동' };
  var YT_DEFAULT_Q = '긴급출동 렉카';     /* "유튜브 열어줘"처럼 검색어가 없을 때 기본 추천 검색어 */
  /* v801n — 말로/버튼으로 채팅방 글 지우기 */
  var CLEAR_NOTICE = '채팅방 글을 깨끗이 지웠어요!';
  var DEFAULT_CHIPS = ['CCTV 보여줘', '매송 IC에서 천안 IC까지', '표준 요금표 띄워줘'];
  var SID = 'talk-' + (function () {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID().slice(0, 8); } catch (e) {}
    return Math.random().toString(36).slice(2, 10);
  })();

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function won(n) { try { return Number(n).toLocaleString('ko-KR') + '원'; } catch (e) { return String(n) + '원'; } }
  function nowMs() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  /* ── DOM ──────────────────────────────────────────────────────────────── */
  var root = $('#talkRoot');
  var appPane = $('#appPane');
  var chatPane = $('#chatPane');
  var grabber = $('#grabber');
  var grabLabel = $('#grabLabel');
  var viewsHost = $('#appViews');
  var viewEls = {};
  $$('.tr-view', viewsHost).forEach(function (v) { viewEls[v.getAttribute('data-view')] = v; });
  var chips = $$('.tr-chip');
  var bubbles = $('#bubbles');
  var foam = $('#foam');
  var eqBars = $$('#eq i');
  function refreshEqBars() { try { eqBars = $$('#eq i, #bubEq i'); } catch (e0) { eqBars = $$('#eq i'); } return eqBars; }
  var rekkiBadge = $('#rekkiBadge');
  var rekkiVids = $$('#rekkiBadge video.tr-rv');
  var rekkiStatus = $('#rekkiStatus');
  var textInput = $('#textInput');
  var micBtn = $('#micBtn');
  var micLabel = $('#micLabel');
  var icoMic = $('#icoMic'), icoStop = $('#icoStop'), icoSend = $('#icoSend');
  var sendBtn = $('#sendBtn');   /* v802 — 입력칸 오른쪽 작은 [보내기] */
  var typeSndBtn = $('#typeSndBtn');   /* v808 — 입력칸 빈 우측 [🔊/🔇] 1터치 타건음 토글 */
  var inputBarEl = $('#inputBar');     /* v808 — 확장 상한(입력창 바로 위 경계) 기준 */
  var gzBarEl = $('#gzBar');           /* v808 — [고정][자동][말림] 3분할 바(입력창 위) */
  var folderArc = $('#folderArc'), folderArcBd = $('#folderArcBd'), folderArcPanel = $('#folderArcPanel'), folderArcItems = $('#folderArcItems');
  var folderArcX = $('#folderArcX'), folderArcMore = $('#folderArcMore'), folderArcMoreTx = $('#folderArcMoreTx');
  var photoBtn = $('#photoBtn'), photoInput = $('#photoInput');
  var attachRow = $('#attachRow'), attachThumb = $('#attachThumb'), attachX = $('#attachX');
  var cctvGrid = $('#cctvGrid'), cctvSub = $('#cctvSub'), cctvNote = $('#cctvNote'), cctvRefresh = $('#cctvRefresh'), cctvAll6 = $('#cctvAll6');
  var routeForm = null, routeInput = null, routeSum = $('#routeSum'), routeMap = $('#routeMap'), routeLinks = $('#routeLinks'), routeSub = $('#routeSub'), routeDemo = $('#routeDemo');
  /* v805 — 경로 지도 위치 권한 배너·토스트 · 사용 설명서 · 타자기 안내 · 60초 영상 */
  var routeLocBanner = $('#routeLocBanner'), routeLocOn = $('#routeLocOn'), routeToast = $('#routeToast');
  var guideBtn = $('#guideBtn'), guideEl = $('#talkGuide'), guideList = $('#talkGuideList'), guideMore = $('#talkGuideMore');
  var typeWrap = $('#typeWrap'), typePh = $('#typePh'), typeTag = $('#typeTag'), typeText = $('#typeText');
  var reelVideo = $('#reelVideo'), reelClose = $('#reelClose'), reelSub = $('#reelSub');
  var feeBody = $('#feeBody');
  var naverForm = null, naverInput = null, naverOpen = $('#naverOpen');
  var naverHint = $('#naverHint'), naverChips = $('#naverChips');   /* v801r — 공식 규칙 안내 · 추천 검색 칩 */
  var ytForm = $('#ytForm'), ytInput = $('#ytInput'), ytSub = $('#ytSub'), ytFrame = $('#ytFrame');
  /* v811 — 유튜브 2분할(두 번째 플레이어 · 소리 1칸만 ON) · 0원 무료 음성 모드 안내 */
  var ytFrame2 = $('#ytFrame2'), ytSplitBtn = $('#ytSplitBtn'), ytSnd1 = $('#ytSnd1'), ytSnd2 = $('#ytSnd2');
  var zeroBar = $('#zeroBar'), zeroBarTx = $('#zeroBarTx');
  var ytEmpty = $('#ytEmpty'), ytList = $('#ytList'), ytFallback = $('#ytFallback'), ytFallbackLink = $('#ytFallbackLink'), ytPlayerWrap = $('#ytPlayerWrap');
  /* v813b — 앞유리 HUD 반투명 반사 글씨 자막 · kb-open 1줄 미니 필름 바 · 유튜브 인기 1터치 칩 */
  var hudSub = $('#hudSub'), hudUTx = $('#hudUTx'), hudATx = $('#hudATx');
  var miniFilm = $('#miniFilm'), filmThumbImg = $('#filmThumbImg'), filmIcoUse = $('#filmIcoUse'), filmTitle = $('#filmTitle'), filmState = $('#filmState'), filmPlayBtn = $('#filmPlay'), filmCloseBtn = $('#filmClose');
  var ytEmptyChips = $('#ytEmptyChips');
  var hudState = { shown: false, phase: '', text: '', hideT: 0, swapT: 0, pending: null, offT: 0, fadeAt: 0 };
  var mainFrame = $('#mainFrame');
  var appLoading = $('#appLoading'), loadTitle = $('#loadTitle'), loadSub = $('#loadSub');
  var contBtn = $('#contBtn'), contLabel = $('#contLabel'), contState = $('#contState');
  var clearChatBtn = $('#clearChatBtn');
  var fontBadge = $('#fontBadge');   /* v801s — 채팅 말풍선 글씨 배율 알약 */
  /* v801q — 포개기 스택 탭 × 버튼 · 전체 메뉴 마퀴 · 우측 볼륨 바 · 🤫 쉿 자막 */
  var ptabLeftX = $('#ptabLeftX'), ptabCenterX = $('#ptabCenterX'), ptabRightX = $('#ptabRightX');
  var ptabWrapL = $('#ptabWrapL'), ptabWrapC = $('#ptabWrapC'), ptabWrapR = $('#ptabWrapR');
  var menuMarquee = $('#menuMarquee'), marqueeTrack = $('#marqueeTrack');
  var volBar = $('#volBar'), volMute = $('#volMute'), volTrack = $('#volTrack'), volFill = $('#volFill'), volKnob = $('#volKnob'), volVoice = $('#volVoice');
  /* v807c — 스피커 파장 아이콘 + 자동 숨김 볼륨 슬라이더 */
  var volFab = $('#volFab'), volPop = $('#volPop');
  var refreshBtn = $('#refreshBtn');   /* v810 — 상단 네이버 바 오른쪽 끝 [↻] 새로고침 */
  var reelHeadEl = document.querySelector('.tr-reel-head'), appBarEl = document.querySelector('.tr-appbar'), reelWrapEl = $('#reelWrap');
  var shushCap = $('#shushCap'), shushCapText = $('#shushCapText'), shushBadge = $('#shushBadge');
  /* v807 — 3단 공통 프레임 미니 바 */
  var miniBar = $('#miniBar'), miniTitle = $('#miniTitle'), miniSub = $('#miniSub'), miniPlayBtn = $('#miniPlay'), miniBigBtn = $('#miniBig');

  /* ── 실제로 보이는 화면 높이 반영 ────────────────────────────────────
     안드로이드 Chrome 주소창·내비게이션 바·키보드가 바뀌어도
     맨 아래 [사진][입력][말하기] 입력바가 화면 밖으로 밀리지 않게
     window.visualViewport.height(없으면 innerHeight)를 --root-h 로 실시간 반영한다. */
  function syncViewportH() {
    try {
      var vv = window.visualViewport;
      var h = Math.round((vv && vv.height) || window.innerHeight || document.documentElement.clientHeight || 0);
      var top = Math.round((vv && vv.offsetTop) || 0);
      if (h > 0) {
        root.style.setProperty('--root-h', h + 'px');
        document.documentElement.style.setProperty('--root-h', h + 'px');
      }
      root.style.setProperty('--root-top', (top > 0 ? top : 0) + 'px');
      try { if (typeof detectKbMode === 'function') detectKbMode(h); } catch (eKb0) {}
      try { if (typeof state !== 'undefined' && state && state.view === 'multi') mmAfterResize(); } catch (eKb1) {}
    } catch (e) {}
  }
  syncViewportH();
  window.addEventListener('resize', syncViewportH);
  window.addEventListener('orientationchange', function () {
    syncViewportH(); setTimeout(syncViewportH, 250); setTimeout(syncViewportH, 600);
  });
  window.addEventListener('pageshow', syncViewportH);
  if (window.visualViewport) {
    try {
      window.visualViewport.addEventListener('resize', syncViewportH);
      window.visualViewport.addEventListener('scroll', syncViewportH);
    } catch (e) {}
  }

  /* ══ v811b — 오전·오후 첫 접속 2초 브랜드 인트로(시간대별 1회 · localStorage rekka_intro_slot) ══
     · head 인라인 스크립트가 먼저 판정(html.rk-intro-on · ?track/?dispatch/?now 즉시 통과) → 여기서 2.1초 유지 후 0.35s 페이드아웃
     · 건너뛰기 버튼 없음(사용자 확인 전까지) · 이미지 0KB 추가(캐시된 rekki-home-logo.png 재사용) */
  (function initRkIntro() {
    var el = document.getElementById('rkIntro');
    var plan = window.__rkIntroPlan || { show: false, slot: '', ampm: 'AM', deeplink: false };
    var on = false;
    try { on = document.documentElement.classList.contains('rk-intro-on'); } catch (eI0) {}
    var dur = 2200, fade = 350;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    if (!on || !el) {
      if (el) { el.hidden = true; el.setAttribute('aria-hidden', 'true'); }
      try {
        window.__talkIntro = { shown: false, slot: plan.slot || '', ampm: plan.ampm || '', deeplink: !!plan.deeplink,
          skipped: plan.deeplink ? 'deeplink' : 'same-slot', durationMs: dur, fadeMs: fade, visible: false, done: true };
      } catch (eI1) {}
      return;
    }
    el.hidden = false; el.setAttribute('aria-hidden', 'false');
    var elapsed = 0; try { elapsed = plan.plannedAt ? Math.max(0, now - plan.plannedAt) : 0; } catch (eI2) {}
    try {
      window.__talkIntro = { shown: true, slot: plan.slot || '', ampm: plan.ampm || '', deeplink: false,
        durationMs: dur, fadeMs: fade, shownAt: Math.round(now), visible: true, fading: false, done: false };
    } catch (eI3) {}
    setTimeout(function () {
      el.classList.add('is-out');
      try { if (window.__talkIntro) { window.__talkIntro.fading = true; window.__talkIntro.fadeAt = Math.round((window.performance && performance.now) ? performance.now() : Date.now()); } } catch (eI4) {}
      setTimeout(function () {
        el.hidden = true; el.setAttribute('aria-hidden', 'true');
        try { document.documentElement.classList.remove('rk-intro-on'); } catch (eI5) {}
        try { if (window.__talkIntro) { window.__talkIntro.visible = false; window.__talkIntro.fading = false; window.__talkIntro.done = true; window.__talkIntro.doneAt = Math.round((window.performance && performance.now) ? performance.now() : Date.now()); } } catch (eI6) {}
      }, fade);
    }, Math.max(0, dur - elapsed));
  })();

  /* ── state ────────────────────────────────────────────────────────────── */
  var state = {
    mode: 'fresh', pin: false, view: 'home', started: false, langAuto: false, naverKw: '', baseMap: null,
    rec: false, thinking: false, speaking: false, busy: false,
    lastActivity: 0, turns: 0, history: [],
    touchUntil: 0, route: null, pendingImage: null,
    speakSeq: 0, recStart: 0,
    continuous: false, contSilent: 0, contTimer: 0, contMusicLock: false,   /* v801m — 연속 대화(핸즈프리) · v810 음악 재생 중 자동 재시작 잠금 */
    sizeLock: '',                                    /* v801m — 말로 위 화면 크기 조절('' 자동 | full/big/normal/small/hide) */
    chatGen: 0,                                      /* v801n — 채팅방 지우기 세대(지우기 전 요청의 늦은 답이 다시 뜨지 않게) */
    pane: 'center',                                  /* v801p — 위 화면 3칸: center | left(사용법) | right(연관) */
    leftSlot: 'guide',                               /* v801p — 왼쪽 칸 장전(기본 ? 사용법 / 말로 교체) */
    rightSlot: null,                                 /* v801p — 오른쪽 칸 장전(null = 화면별 기본 연관 화면) */
    /* v801q — ① 포개기 스택 + ④ 우측 볼륨 바 + ⑤ 🤫 쉿 자막 모드 */
    stack: [], stackIdx: -1, centerSlot: 'home',     /* 열어 둔 화면을 버리기 전까지 포개어 유지 · 정중앙 메인 자리 */
    vol: 1, muted: false, shush: false, voiceForce: false,   /* 볼륨(0~1) · 음소거 · 쉿 모드 · 소리 낭독 강제 */
    pendingPhoneAction: null,                         /* v801q+ 전화/문자 문맥 유지: 'call' | 'sms' | null */
    phonePrefix: '',                                  /* v804 — 불완전 전화번호 앞자리 버퍼(01094 등) */
    nationwide: false,                                /* v804 — 경로·지도 뷰가 ‘전국 관제 지도’ 모드인지 */
    pendingVia: '', lastRouteCmd: '', lastRouteParsed: null,   /* v807i — 경유지(“매송 경유”) 문맥 · 마지막 경로 재시도 */
    cctvPins: false, cctvPinItems: null, cctvPinsPromise: null,   /* v807i — 내 주변 CCTV 카메라 설치 지역 지도 핀 */
    adminUnlocked: false,                            /* v801r — 관리자(4984) 탭 잠금 해제(이 화면 세션) */
    chatScale: 1,                                    /* v801s — 채팅방 말풍선 글씨 배율(0.8~1.5) */
    viewHold: 0,                                     /* v801y — 새 화면·새 영상을 열어 펼친 뒤, 자동 말림이 잠깐 덮지 않게 잡아 두는 시각 */
    pfIdx: 0,                                        /* v807f — 홈 포트폴리오 16장 연관 정렬 후 가운데 카드 = 레키 AI 60초(0번) */
    lastViewsH: 0,                                   /* v807 — 기본 프레임의 뷰 높이(미니 화면 축소 기준) */
    lastVia: 'text', lastUserText: '',               /* v808 — 방금 턴의 입력 경로(voice/text) · 대화 로그 voice:1 표시용 */
    nwCenter: null, routeView: null, routeFit: null, /* v809 — 지도 핀치/+/−/드래그: 전국관제 중심 · 경로 지도 사용자 시점 · 자동 맞춤값 */
    photoAnswer: false, musicBarOn: false,           /* v809 — 사진 판독 답변 중 레키 슬림 고정 · 우측 반투명 음악 막대 */
    zeroMode: false, zeroReason: '', zeroAt: 0,      /* v811 — 0원 무료 음성 모드(OpenAI 충전금 소진·stt 장애 자동 전환) */
    goNowSym: '', lastPlate: ''                       /* v811 — 바로출동 증상 · 최근 번호판(접수 카드 자동 채움) */
  };

  /* ══ v801s — 채팅방 말풍선 글씨 배율: 두 손가락 핀치 + 말로 조절 ══════════
     · #bubbles 위에서 두 손가락을 벌리면 커지고 오므리면 작아진다(페이지 전체 확대 아님)
     · CSS 변수 --chat-scale 0.8 ~ 1.5 (기본 1.0) · localStorage 'rk_chat_scale_v1' 에 저장(새로고침 유지)
     · 말로: “글씨 크게” · “글씨 작게” · “글씨 원래대로” */
  var CHAT_SCALE_MIN = 0.8, CHAT_SCALE_MAX = 1.8, CHAT_SCALE_DEFAULT = 1.0, CHAT_SCALE_STEP = 0.15;
  var CHAT_SCALE_KEY = 'rk_chat_scale_v1';
  var chatScale = CHAT_SCALE_DEFAULT;
  var fontBadgeTimer = 0;
  function clampChatScale(v) {
    var n = Number(v);
    if (!isFinite(n)) n = CHAT_SCALE_DEFAULT;
    if (n < CHAT_SCALE_MIN) n = CHAT_SCALE_MIN;
    if (n > CHAT_SCALE_MAX) n = CHAT_SCALE_MAX;
    return Math.round(n * 100) / 100;
  }
  function showFontBadge(n) {
    if (!fontBadge) return;
    try {
      fontBadge.textContent = '글씨 ' + Math.round(n * 100) + '%';
      fontBadge.hidden = false;
      clearTimeout(fontBadgeTimer);
      fontBadgeTimer = setTimeout(function () { try { fontBadge.hidden = true; } catch (eFb) {} }, 1100);
    } catch (eFb2) {}
  }
  function applyChatScale(v, save) {
    var n = clampChatScale(v);
    chatScale = n;
    state.chatScale = n;
    try { root.style.setProperty('--chat-scale', String(n)); } catch (eCs) {}
    if (save) { try { localStorage.setItem(CHAT_SCALE_KEY, String(n)); } catch (eCs2) {} }
    try {
      if (bubbles) {
        var atB = (bubbles.scrollHeight - bubbles.clientHeight - bubbles.scrollTop) <= 28;
        if (atB) requestAnimationFrame(function () { try { bubbles.scrollTop = bubbles.scrollHeight; } catch (eCs3) {} });
      }
    } catch (eCs4) {}
    return n;
  }
  function loadChatScale() {
    var saved = null;
    try { saved = localStorage.getItem(CHAT_SCALE_KEY); } catch (eLcs) {}
    if (saved == null || saved === '') {
      chatScale = CHAT_SCALE_DEFAULT; state.chatScale = chatScale;
      try { root.style.setProperty('--chat-scale', String(chatScale)); } catch (eLcs2) {}
      return chatScale;
    }
    return applyChatScale(saved, false);
  }
  function matchChatFontCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var hasKey = /(글씨|글자|폰트|채팅글씨|말풍선글씨|채팅창글씨|채팅방글씨|채팅방글자)/.test(t);
    /* v803fix — «더 크게» · «더 작게» · «원래대로» 같은 짧은 말도 채팅 글씨 크기로 직결
       (화면·창·소리·볼륨·지도 같은 다른 대상이 있으면 양보) */
    if (!hasKey) {
      if (/(화면|창|앱|소리|음량|볼륨|음성|영상|지도|카메라|사진|요금|목소리)/.test(t)) return null;
      if (!/(글씨|글자|말풍선|채팅)/.test(t)) {
        if (/^(?:좀|더|한|한번|조금|살짝)?(?:크게|크게해줘|크게해|크게보여줘|크게보여|키워줘|키워봐|키워|늘려줘|늘려|확대해줘|확대)(?:줘|봐|해줘|해)?$/.test(t)) return { kind: 'chatfont', action: 'big' };
        if (/^(?:좀|더|한|한번|조금|살짝)?(?:작게|작게해줘|작게해|작게보여줘|작게보여|줄여줘|줄여봐|줄여|축소해줘|축소)(?:줘|봐|해줘|해)?$/.test(t)) return { kind: 'chatfont', action: 'small' };
        if (/^(?:좀|더|한|한번|조금|살짝)?(?:원래대로|원래|기본|기본크기|처음대로|처음)(?:로|크기|해줘|해|줘|로해줘)?$/.test(t)) return { kind: 'chatfont', action: 'reset' };
        return null;
      }
    }
    if (/(원래대로|원래|기본|처음대로|처음|초기화|리셋|원복|원상복구|되돌려|돌려놔|돌려|복구)/.test(t)) return { kind: 'chatfont', action: 'reset' };
    if (/(크게|키워|키우|늘려|늘리|확대|커지|커줘|커)/.test(t)) return { kind: 'chatfont', action: 'big' };
    if (/(작게|줄여|줄이|축소|작아|작아지)/.test(t)) return { kind: 'chatfont', action: 'small' };
    return null;
  }
  function applyChatFontCmd(cmd) {
    if (!cmd) return null;
    var cur = chatScale;
    var next = cur;
    if (cmd.action === 'reset') next = CHAT_SCALE_DEFAULT;
    else if (cmd.action === 'big') next = cur + CHAT_SCALE_STEP;
    else if (cmd.action === 'small') next = cur - CHAT_SCALE_STEP;
    next = applyChatScale(next, true);
    showFontBadge(next);
    noteActivity(); updateAuto();
    try { console.log('[talk] chatfont ' + cmd.action + ' -> ' + next); } catch (eCf) {}
    return { kind: 'chatfont', action: cmd.action, scale: next };
  }
  function chatFontReplyText(res) {
    if (!res) return '네!';
    var pct = Math.round(res.scale * 100);
    if (res.action === 'reset') return '네! 글씨를 기본 크기(' + pct + '%)로 되돌렸어요.';
    if (res.action === 'big') return '네! 글씨를 키웠어요 (' + pct + '%)' + ((res.scale >= CHAT_SCALE_MAX) ? ' — 가장 크게예요.' : '');
    if (res.action === 'small') return '네! 글씨를 줄였어요 (' + pct + '%)' + ((res.scale <= CHAT_SCALE_MIN) ? ' — 가장 작게예요.' : '');
    return '네!';
  }
  /* 두 손가락 핀치 — #bubbles 안에서만 페이지 확대 대신 --chat-scale 을 부드럽게 조절 */
  var pinchSt = { active: false, dist: 0, scale: 1, moved: false };
  function pinchDist(t) {
    if (!t || t.length < 2) return 0;
    var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY;
    return Math.sqrt(dx * dx + dy * dy) || 1;
  }
  function initChatPinch() {
    if (!bubbles) return;
    bubbles.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 2) { if (e.touches && e.touches.length < 2) pinchSt.active = false; return; }
      pinchSt.active = true; pinchSt.moved = false;
      pinchSt.dist = pinchDist(e.touches);
      pinchSt.scale = chatScale;
      try { e.preventDefault(); } catch (ePt) {}
      showFontBadge(chatScale);
    }, { passive: false });
    bubbles.addEventListener('touchmove', function (e) {
      if (!e.touches || e.touches.length !== 2) return;
      try { e.preventDefault(); } catch (ePt2) {}
      if (!pinchSt.active) return;
      var d = pinchDist(e.touches);
      if (!pinchSt.dist) return;
      var ratio = d / pinchSt.dist;
      if (Math.abs(ratio - 1) > 0.02) pinchSt.moved = true;
      showFontBadge(applyChatScale(pinchSt.scale * ratio, false));
    }, { passive: false });
    var endPinch = function (e) {
      if (!pinchSt.active) return;
      if (e.touches && e.touches.length >= 2) return;
      pinchSt.active = false;
      if (pinchSt.moved) {
        applyChatScale(chatScale, true);
        showFontBadge(chatScale);
        try { console.log('[talk] chatfont pinch -> ' + chatScale); } catch (ePt3) {}
      }
    };
    bubbles.addEventListener('touchend', endPinch, { passive: true });
    bubbles.addEventListener('touchcancel', endPinch, { passive: true });
    /* 데스크톱: Ctrl+휠로도 같은 배율 */
    bubbles.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      showFontBadge(applyChatScale(chatScale + (e.deltaY < 0 ? 0.05 : -0.05), true));
    }, { passive: false });
  }

  /* ══ 1. 위 화면 자동 말림 + 손잡이 드래그/고정 ═══════════════════════ */
  var filmBaseH = 0, filmBaseDocH = 0, filmAnimUntil = 0, filmRO = null, filmRaf = 0;   /* v807h — docset 은 3칸 포개기 탭 줄을 숨겨 뷰 영역이 33px 더 큼 → 기준 높이를 따로 잡는다 */
  function filmFollow(ms) {
    /* v803fix — 높이 전환(0.46s) 동안 매 프레임 같은 rAF 안에서 배율을 맞춰
       내용이 프레임 밖으로 한 프레임도 삐져나오지 않게(잘림 0) 한다 */
    var end = Date.now() + (ms || 560);
    if (filmRaf) { try { cancelAnimationFrame(filmRaf); } catch (eFc0) {} filmRaf = 0; }
    function step() {
      filmApply();
      if (Date.now() < end) filmRaf = requestAnimationFrame(step); else filmRaf = 0;
    }
    try { filmRaf = requestAnimationFrame(step); } catch (eFc1) {}
  }
  function setMode(mode) {
    state.mode = mode;
    root.setAttribute('data-mode', mode);
    appPane.style.height = '';
    try { if (typeof setMiniMode === 'function') setMiniMode(mode === 'collapsed'); } catch (eFmM) {}
    filmAnimUntil = Date.now() + 560;   /* 높이 전환(.46s) 동안에는 기준 높이를 중간값으로 잡지 않는다 */
    try { syncDeepClass(); } catch (eDeepM) {}
    try { filmApply(); filmFollow(560); } catch (eFm0) {}
    try { hudLayout(); } catch (eHdM) {}   /* v813b — HUD 자막 위치도 새 프레임에 맞춰 */
  }
  /* ══ v803fix — 상단 모니터 표준 규격 프레임 + 필름 높이 전환 ══════════════
     · 모든 상단 뷰(홈 5장 포트폴리오 · 유튜브 · 도로 CCTV · 카메라 · 경로 지도 ·
       표준 요금표 · 네이버)가 같은 표준 프레임 높이를 쓴다(홈은 탭 줄 자리를 비워 둠).
     · 자동 말림 등으로 뷰 높이가 표준보다 낮아지면 내용을 잘라내지(clip/crop 금지) 않고
       비율 그대로 scale 로 줄여 전체 화면이 끝까지 보이게 한다
       (root.tr-film-shrink · --film-h 표준 높이 · --film-s 축소 배율). */
  var filmRO = null;
  function filmApply() {
    if (!viewsHost || !appPane) return;
    var h = viewsHost.clientHeight;
    if (!h) return;
    /* v807f — 홈 포트폴리오 컴팩트 모드: 말림/축소로 뷰 높이가 ~130px 이하가 되면 scale() 축소(우표딱지) 금지,
       대신 가로 100% 스카이·오션 블루 컴팩트 바(#homeMini)로 전환 (톡·[크게 ⤢]·드래그로 입체 5장 복귀) */
    var homeCompact = state.view === 'home' && state.mode !== 'fresh' && h <= 130;
    root.classList.toggle('tr-home-compact', homeCompact);
    /* v814 — 멀티 모니터는 고무줄 드래그로 높이가 바뀌어도 scale 축소 금지: 가로 100% 꽉 채운 채 높이만 변화 · 내부 T자/2×2/위아래 그리드 자동 리사이즈 */
    var multiKeep = state.view === 'multi';
    if (multiKeep) root.classList.remove('tr-film-shrink');
    if (homeCompact) { try { if (viewsHost.scrollLeft) viewsHost.scrollLeft = 0; } catch (eHs0) {} }
    if (homeCompact) { try { if (typeof updateHomeMini === 'function') updateHomeMini(); } catch (eHm0) {} }
    if (state.mode === 'fresh') {
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h');
      root.style.removeProperty('--film-s');
      try { window.__talkFilm = { base: filmBaseH || h, h: h, s: 1, shrink: false, fresh: true }; } catch (eFf) {}
      try { if (typeof syncVolBar === 'function') syncVolBar(); } catch (eFf3) {}
      try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eFf2) {}
      return;
    }
    if (state.mode === 'collapsed') {
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h');
      root.style.removeProperty('--film-s');
      try { if (typeof syncMiniFrame === 'function') syncMiniFrame(); } catch (eMf0) {}
      try { if (typeof syncVolBar === 'function') syncVolBar(); } catch (eMf1) {}
      try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eMf3) {}
      try { window.__talkFilm = { mini: true, h: h, s: 0, homeCompact: homeCompact }; } catch (eMf2) {}
      return;
    }
    if (state.mode === 'expanded' && h > 200) state.lastViewsH = h;
    var sizeAttr = root.getAttribute('data-size') || '';
    var standard = (state.mode === 'expanded' && !state.sizeLock && !state.pin && (!sizeAttr || sizeAttr === 'normal'));
    var now = Date.now();
    if (standard) {
      /* 펼친 상태의 뷰 영역 높이가 표준 규격 프레임(유튜브 실행 때와 동일) — v807h: 서류 세트(docset)는 탭 줄 숨김으로 +33px 이라 따로 */
      if (state.view === 'docset') {
        if (!filmBaseDocH) filmBaseDocH = h;
        else if (now > filmAnimUntil) filmBaseDocH = h;
        else if (h > filmBaseDocH) filmBaseDocH = h;
      } else {
        if (!filmBaseH) filmBaseH = h;
        else if (now > filmAnimUntil) filmBaseH = h;     /* 안정된 펼침 = 표준 프레임 실측값 */
        else if (h > filmBaseH) filmBaseH = h;            /* 펼쳐지는 중에는 커지는 최종값 쪽으로 */
      }
    }
    if (state.view === 'docset') { if (!filmBaseDocH) filmBaseDocH = h; }
    else if (!filmBaseH) filmBaseH = h;
    var base = state.view === 'docset' ? filmBaseDocH : filmBaseH;
    var s = Math.min(1, h / base);
    if (homeCompact) {
      /* v807f — 홈 컴팩트 바: scale 축소 전부 제거 */
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h');
      root.style.removeProperty('--film-s');
      try { window.__talkFilm = { base: base, h: h, s: 1, shrink: false, homeCompact: true }; } catch (eHf) {}
      try { if (typeof syncVolBar === 'function') syncVolBar(); } catch (eHf2) {}
      try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eHf3) {}
      return;
    }
    if (multiKeep) {
      /* v814 — 멀티 모니터: 가로 100% · 높이만 부드럽게 늘고 줄고 · 내부 그리드(52fr/48fr 등)가 새 높이에 맞춰 자동 */
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h');
      root.style.removeProperty('--film-s');
      try { window.__talkFilm = { base: base, h: h, s: 1, shrink: false, multi: true }; } catch (eFmM) {}
      try { if (typeof syncVolBar === 'function') syncVolBar(); } catch (eFmM2) {}
      try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eFmM3) {}
      try { mmAfterResize(); } catch (eFmM4) {}
      return;
    }
    if (!standard && s < 0.985) {
      root.classList.add('tr-film-shrink');
      root.style.setProperty('--film-h', base + 'px');
      root.style.setProperty('--film-s', s.toFixed(4));
    } else {
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h');
      root.style.removeProperty('--film-s');
    }
    try { window.__talkFilm = { base: base, h: h, s: Number(s.toFixed(3)), shrink: root.classList.contains('tr-film-shrink') }; } catch (eF) {}
    try { if (typeof syncVolBar === 'function') syncVolBar(); } catch (eFv) {}
    try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eFc) {}
  }
  try {
    if (window.ResizeObserver && viewsHost) {
      filmRO = new ResizeObserver(function () { filmApply(); });
      filmRO.observe(viewsHost);
    }
  } catch (eFRO) {}
  window.addEventListener('resize', function () { filmApply(); try { if (typeof syncReelAspect === 'function') syncReelAspect(); } catch (eRr0) {} });
  window.addEventListener('orientationchange', function () { setTimeout(filmApply, 360); try { setTimeout(syncReelAspect, 420); } catch (eRr1) {} });
  function noteActivity() { state.lastActivity = Date.now(); }
  /* v801y — 새 화면·새 영상을 열면 위 화면을 기본 높이(58%)로 펼친다.
     대화 중 자동 말림(29%) 상태에서 “소녀의 기도 노래 틀어 줘” 한마디로 유튜브를 열면
     좁게 열려 “화면 열어줘”를 또 말해야 했던 것을 없앤다.
     · 사용자가 말로 정한 크기(state.sizeLock — “화면 줄여 줘” 등)나 손으로 잡아 고정한 높이(state.pin)는 그대로 존중
     · 펼친 뒤 VIEW_HOLD_MS 동안은 자동 말림이 다시 덮지 않는다(쉿 모드로 영상을 보는 동안은 계속 펼침) */
  var VIEW_HOLD_MS = 12000;
  function holdViewExpanded(ms) {
    state.viewHold = Date.now() + (ms || VIEW_HOLD_MS);
  }
  function ensureViewExpanded(reason) {
    if (state.sizeLock || state.pin || drag) return false;
    var wasCollapsed = state.mode !== 'expanded';
    holdViewExpanded();
    if (wasCollapsed) setMode('expanded');
    updateGrabLabel();
    try { console.log('[talk] view expanded (' + (reason || '') + (wasCollapsed ? ', from collapsed' : '') + ')'); } catch (eVe) {}
    return wasCollapsed;
  }
  function updateAuto() {
    if (state.sizeLock || drag) return;
    /* v807g ① — 레키와 일상대화 무대: 대화 중에도 무대를 펼쳐 둔다(듣는 중·생각 중·말하는 중 반응이 보이게) ·
       입력칸을 잡아 키보드가 올라오면(kb-open/포커스) 채팅 편의를 위해 잠시 접힌다 */
    if (state.view === 'daily') {
      var dFocus = false;
      try { dFocus = (document.activeElement === textInput) || (typeof kbState !== 'undefined' && kbState); } catch (eDf0) {}
      if (dFocus) { if (state.mode !== 'collapsed') setMode('collapsed'); return; }
      if (state.pin) return;
      if (state.mode !== 'expanded') setMode('expanded');
      return;
    }
    /* v806 — 3장 컬러 서류 세트: 평소엔 위 화면을 접지 않고 크게 유지 · v807c — 채팅 입력칸(kb-open)이나 말하기(녹음·생각·말함·바쁨)를 시작하면
       손으로 76%까지 펼쳐 고정했더라도 자동으로 접힌다(하단 입력바·채팅사용성 확보) */
    if (state.view === 'docset') {
      var docTalking = state.rec || state.thinking || state.speaking || state.busy;
      /* v807c — 채팅 입력칸을 누르면(kb-open 또는 포커스) 말을 하지 않아도 접힌 상태를 유지한다 */
      var docFocus = false;
      try { docFocus = (document.activeElement === textInput) || (typeof kbState !== 'undefined' && kbState); } catch (eDf) {}
      if (docTalking || docFocus) {
        if (dsAuto.active) { state.pin = false; root.setAttribute('data-pin', '0'); appPane.style.height = ''; }
        else if (state.pin) { state.pin = false; root.setAttribute('data-pin', '0'); appPane.style.height = ''; }
        if (state.mode !== 'collapsed') setMode('collapsed');
        return;
      }
      /* v813 — 서류 3장은 열릴 때 자동 100% 확장(입력창 위 경계) · 대화·입력 후 돌아오면 다시 100% */
      if (dsAuto.active) {
        if (state.mode !== 'expanded') setMode('expanded');
        dsAutoMax();
        return;
      }
      if (state.pin) return;   /* 사용자가 76%까지 끌어 고정한 상태 유지 */
      if (state.mode !== 'expanded') setMode('expanded');
      return;
    }
    /* v814c (steering) — 영상·멀티 모니터 요청(지도+CCTV 2분할 등)으로 연 화면은 자동 말림(미니 바)으로 축소하지 않는다 */
    if (state.view === 'multi' && typeof mm !== 'undefined' && mm && mm.keepOpen) {
      if (state.mode !== 'expanded') setMode('expanded');
      return;
    }
    if (state.pin) return;
    /* v802 — 유리 폴더 팝오버가 펼쳐져 있는 동안은 위 화면을 접지 않고 그대로 둔다 */
    if (glass && glass.open) {
      if (state.mode !== 'expanded') setMode('expanded');
      return;
    }
    /* v801y — 방금 연 화면·재생 중인 영상(쉿 모드)은 말리는 대신 펼친 채로 둔다 */
    if ((state.viewHold && Date.now() < state.viewHold) || state.shush) {
      if (state.mode !== 'expanded') setMode('expanded');
      return;
    }
    var talking = state.rec || state.thinking || state.speaking || state.busy;
    var recent = state.lastActivity && (Date.now() - state.lastActivity) < IDLE_MS;
    /* v805 — 첫 화면(대화 없이 첫 인사만)은 42~45%(fresh) · 말하기/스크롤·대화가 시작되면 기존 자동 말림(29%) → expanded(37%) */
    var base = isFreshScreen() ? 'fresh' : 'expanded';
    var want = (talking || recent) ? 'collapsed' : base;
    if (state.mode !== want) setMode(want);
  }
  var SIZE_LABEL = {
    full: '전체 창 · 톡하면 자동 말림',
    big: '크게 보기 · 말로 바꿔요',
    normal: '기본 크기 · 말로 바꿔요',
    small: '작게 보기 · 말로 바꿔요',
    hide: '화면 접힘 · “화면 켜 줘”'
  };
  function updateGrabLabel() {
    /* v807i — 3분할 손잡이: 현재 상태를 [고정] · [자동] · [말림] 중 하나에 스카이/오션 블루 칩·글로우로 표시 */
    var activeGz = 'auto';
    if (state.sizeLock) {
      grabLabel.textContent = SIZE_LABEL[state.sizeLock] || '말로 크기 조절';
      activeGz = 'pin';
    } else if (state.pin) {
      if (state.mode === 'collapsed') { grabLabel.textContent = '말림'; activeGz = 'fold'; }
      else { grabLabel.textContent = '고정됨'; activeGz = 'pin'; }
    } else {
      grabLabel.textContent = '자동 말림';
      activeGz = 'auto';
    }
    try {
      var pinned = !!state.pin || !!state.sizeLock;
      grabber.setAttribute('data-pinlabel', pinned ? 'pinned' : 'auto');
      grabber.setAttribute('data-gz-active', activeGz);
      grabber.setAttribute('aria-label', '화면 높이 조절 손잡이 — ' + (activeGz === 'pin' ? '고정됨 (톡하면 자동 말림)' : (activeGz === 'fold' ? '말림' : '자동 말림')) + ' · 위아래로 끌어 크기 조절');
      var gzs = $$('.tr-gz');
      for (var gi = 0; gi < gzs.length; gi++) {
        var gon = gzs[gi].getAttribute('data-gz') === activeGz;
        gzs[gi].classList.toggle('is-on', gon);
        gzs[gi].setAttribute('aria-pressed', gon ? 'true' : 'false');
      }
    } catch (e0) {}
  }
  var grabClickIgnoreUntil = 0;
  function applyGrabZone(z) {
    /* v807i — 3구역 한 번에 전환: 고정(펼쳐 고정) · 자동(자동 말림) · 말림(지금 바로 접기) */
    grabClickIgnoreUntil = Date.now() + 400;
    try { dsAutoCancel(); } catch (eDAZ) {}
    try { if (typeof mm !== 'undefined' && mm) mm.keepOpen = false; } catch (eMKZ) {}
    if (z === 'pin') {
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      state.pin = true; root.setAttribute('data-pin', '1');
      appPane.style.height = '';
      if (state.mode !== 'expanded') setMode('expanded');
      noteActivity();
    } else if (z === 'auto') {
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      state.pin = false; root.setAttribute('data-pin', '0');
      appPane.style.height = '';
      updateAuto();
    } else if (z === 'fold') {
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      state.pin = true; root.setAttribute('data-pin', '1');
      appPane.style.height = '';
      if (state.mode !== 'collapsed') setMode('collapsed');
      noteActivity();
    }
    updateGrabLabel(); updateAuto(); updateRekki();
    try { window.__talkGz = { zone: z, mode: state.mode, pin: state.pin, h: Math.round(appPane.getBoundingClientRect().height) }; } catch (eGz0) {}
    try { console.log('[talk] gz -> ' + z + ' mode=' + state.mode); } catch (eGz1) {}
    return true;
  }
  $$('.tr-gz').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (eC0) {}
      if (Date.now() < grabClickIgnoreUntil) return;
      applyGrabZone(btn.getAttribute('data-gz'));
    });
  });

  var drag = null;
  /* v808 — 하단 독(입력창+3분할) 높이를 실측해 CSS 변수로 · 드래그 확장 상한 = 입력창 바로 위 경계(약 88~90%) · 서류·지도·영상 모두 동일 */
  function syncDockMetrics() {
    try {
      var rb = root.getBoundingClientRect();
      var ib = inputBarEl ? inputBarEl.getBoundingClientRect() : null;
      var gb = gzBarEl ? gzBarEl.getBoundingClientRect() : null;
      var ih = (ib && ib.height > 10) ? Math.round(ib.height) : 101;
      var gh = (gb && gb.height > 4) ? Math.round(gb.height) : 33;
      root.style.setProperty('--inputbar-h', ih + 'px');
      root.style.setProperty('--chat-floor', (ih + gh) + 'px');
      root.style.setProperty('--arc-bottom', (ih + gh + 4) + 'px');
      try { window.__talkDockH = { input: ih, gz: gh, floor: ih + gh }; } catch (e0) {}
      return { ih: ih, gh: gh, total: Math.round(rb.height || root.clientHeight || 900) };
    } catch (e) { return { ih: 101, gh: 33, total: root.clientHeight || 900 }; }
  }
  function dragMaxPx() {
    var m = syncDockMetrics();
    var total = (root.clientHeight || window.innerHeight || 900);
    var maxH = total - m.ih - 1;   /* 입력창 바로 위 경계 */
    return Math.max(Math.round(total * 0.5), Math.min(total, maxH));
  }
  function dragMaxFrac() { return dragMaxPx() / (root.clientHeight || window.innerHeight || 900); }
  function syncDeepClass() {
    try {
      var total = root.clientHeight || window.innerHeight || 900;
      var m = syncDockMetrics();
      var h = appPane.getBoundingClientRect().height;
      var stH = appPane.style.height || '';
      /* v808 — 깊은 확장은 손으로 끌거나 [⤢ 크게]로 inline % 높이를 잡았을 때만(전환 중 rect 대신 목표 % 높이로 판정) */
      var targetH = (stH && /%$/.test(stH)) ? (total * parseFloat(stH) / 100) : 0;
      if (!isFinite(targetH)) targetH = 0;
      /* 머리줄(52)+입력창(ih)+손잡이(28) 이 안 남으면 깊은 확장: 머리줄·3분할·손잡이를 접고 입력창 경계까지 허용 */
      var deep = (state.mode !== 'collapsed') && targetH > 0 && (total - targetH) < (52 + m.ih + 28 + 2);
      var wasDeep = root.classList.contains('is-deep');
      root.classList.toggle('is-deep', deep);
      try { window.__talkDeep = { deep: deep, h: Math.round(h), max: dragMaxPx() }; } catch (e1) {}
      if (wasDeep !== deep) { try { syncHistory(); } catch (eDeepH) {} }
    } catch (e) {}
  }
  /* v808 — 채팅 시작(입력칸 포커스·메시지 전송·녹음 시작) 시 펼친 화면을 0.2s(tr-fast) 로 부드럽게 말아 올림
     · 단순 스크롤(scroll 이벤트)에선 절대 움직이지 않는다 · 홈=기본(47%) · 다른 화면=미니 바(말림) */
  function foldForChat(reason) {
    if (state.sizeLock || state.mode === 'collapsed' || state.mode === 'fresh') return false;
    var total = root.clientHeight || window.innerHeight || 900;
    var h = appPane.getBoundingClientRect().height;
    var isDeep = root.classList.contains('is-deep');
    if (!state.pin && !isDeep && h <= Math.max(total * 0.47 + 4, total * 0.5)) return false;
    if (state.pin) { state.pin = false; root.setAttribute('data-pin', '0'); }
    appPane.style.height = '';
    root.classList.add('tr-fast');   /* 0.2s */
    clearTimeout(foldForChat._t);
    foldForChat._t = setTimeout(function () { try { root.classList.remove('tr-fast'); } catch (e0) {} }, 260);
    try { setMiniMode(false); } catch (e1) {}
    var target = (state.view === 'home') ? 'expanded' : 'collapsed';
    try { setMode(target); } catch (e2) {}
    try { syncDeepClass(); } catch (e3) {}
    try { window.__talkFoldForChat = { reason: reason || '', target: target, at: Date.now() }; } catch (e4) {}
    try { updateGrabLabel(); updateAuto(); } catch (e5) {}
    return true;
  }
  /* v811b — 시작 시 «• 자동» 손잡이 힌트 배지: 2.8초 뒤 또는 첫 터치/드래그 순간 부드럽게 사라짐 */
  var grabHintUsed = false, grabHintTimer = 0, grabHintHideT = 0;
  function grabHintCanShow() {
    return !grabHintUsed && grabber && state.pin === false && !state.sizeLock && (grabber.getAttribute('data-gz-active') || 'auto') === 'auto';
  }
  function hideGrabHint(instant) {
    var h = document.getElementById('grabHint'); if (!h) return;
    clearTimeout(grabHintTimer); grabHintTimer = 0;
    if (h.hidden) return;
    h.classList.remove('is-on');
    clearTimeout(grabHintHideT);
    if (instant) { h.hidden = true; }
    else { grabHintHideT = setTimeout(function () { if (!h.classList.contains('is-on')) h.hidden = true; }, 240); }
    try { window.__talkGrabHint = { shown: false, at: Date.now() }; } catch (eGh0) {}
  }
  function showGrabHint() {
    var h = document.getElementById('grabHint'); if (!h || !grabHintCanShow()) return false;
    h.hidden = false;
    clearTimeout(grabHintHideT);
    try { requestAnimationFrame(function () { if (grabHintCanShow()) h.classList.add('is-on'); }); } catch (eGh1) { h.classList.add('is-on'); }
    clearTimeout(grabHintTimer);
    grabHintTimer = setTimeout(function () { hideGrabHint(false); }, 2800);
    try { window.__talkGrabHint = { shown: true, at: Date.now(), ms: 2800 }; } catch (eGh2) {}
    return true;
  }
  try { window.__talkShowGrabHint = showGrabHint; window.__talkHideGrabHint = hideGrabHint; } catch (eGhW) {}
  setTimeout(function () {
    try { if (!grabHintUsed) showGrabHint(); } catch (eGh3) {}
  }, document.documentElement.classList.contains('rk-intro-on') ? 2650 : 320);
  function markGrabHintUsed() {
    if (grabHintUsed) return;
    grabHintUsed = true;
    try { hideGrabHint(false); } catch (eGh4) {}
  }

  /* v807h — 손잡이를 위로 끝까지 밀어 올리면 미니 바(112px)로 접힌다 · 아래로 끌면 입력창 바로 위 경계까지 확장 */
  function dragMoveH(clientY) {
    var r = root.getBoundingClientRect();
    var total = root.clientHeight || window.innerHeight;
    var minH = Math.min(total * 0.14, 112);
    var maxH = dragMaxPx();
    var h = Math.max(minH, Math.min(maxH, clientY - r.top));
    if (h > total - 190) syncDockMetrics();
    appPane.style.height = (h / total * 100).toFixed(2) + '%';
    syncDeepClass();
    try { window.__talkDragH = h; window.__talkDragMaxH = maxH; } catch (eDh) {}
  }
  /* v811b — 자동 상태 드래그 종료: 가까운 단/비율(말림 · 자동 기본 · 크게 58% · 최대 입력창 경계)에 부드럽게 안착 */
  function frameDefaultPxFallback() {
    try {
      var w = Math.min(window.innerWidth || 412, 760);
      return 34 + 33 + 27 + (w - 20) * 0.5625 + 68 + 40;
    } catch (eFd0) { return 0; }
  }
  function snapClassOn() {
    try { root.classList.add('tr-snap'); } catch (eSn0) {}
    clearTimeout(snapClassOn._t);
    snapClassOn._t = setTimeout(function () { try { root.classList.remove('tr-snap'); } catch (eSn1) {} }, 340);
  }
  function snapAutoDrag(d, curH, total) {
    var maxH = dragMaxPx();
    var collapsedH = state.view === 'home' ? Math.round(total * 0.29) : 112;
    var autoBaseH;
    if (isFreshScreen()) autoBaseH = Math.round(total * 0.43);
    else if (d.startMode && d.startMode !== 'collapsed' && d.startH > total * 0.30 && d.startH < total * 0.60) autoBaseH = Math.round(d.startH);
    else autoBaseH = Math.round(Math.min(frameDefaultPxFallback() || total * 0.47, Math.min(total * 0.58, maxH)));
    var bigH = Math.round(Math.min(total * 0.58, maxH));
    var cands = [
      { k: 'fold', h: collapsedH },
      { k: 'base', h: autoBaseH },
      { k: 'big', h: bigH },
      { k: 'max', h: Math.round(maxH) }
    ];
    var pick = cands[0], best = Math.abs(curH - pick.h);
    for (var i = 1; i < cands.length; i++) {
      var dd = Math.abs(curH - cands[i].h);
      if (dd < best) { best = dd; pick = cands[i]; }
    }
    snapClassOn();
    if (pick.k === 'fold') {
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      state.pin = true; root.setAttribute('data-pin', '1'); appPane.style.height = '';
      setMode('collapsed');
      if (state.view !== 'home') { try { window.__talkMiniFromDrag = (window.__talkMiniFromDrag || 0) + 1; } catch (eMd0) {} }
      noteActivity(); syncDeepClass(); updateGrabLabel();
    } else if (pick.k === 'base') {
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      state.pin = false; root.setAttribute('data-pin', '0'); appPane.style.height = '';
      state.lastActivity = 0;   /* 자동 기본 높이로 안착: 방금 드래그했다는 이유로 곧장 말리지 않게 */
      setMode(isFreshScreen() ? 'fresh' : 'expanded');
      syncDeepClass(); updateGrabLabel();
    } else {
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      state.pin = true; root.setAttribute('data-pin', '1');
      setMode('expanded');
      appPane.style.height = (pick.h / total * 100).toFixed(2) + '%';
      noteActivity(); syncDeepClass(); updateGrabLabel();
    }
    try { window.__talkSnap = { target: pick.k, targetH: pick.h, curH: Math.round(curH), total: total, auto: true }; } catch (eSn2) {}
  }
  function dragBegin(clientY, pointerId, zone, src) {
    var r = root.getBoundingClientRect();
    var stH = appPane.getBoundingClientRect().height;
    drag = {
      y0: clientY, moved: false, pointerId: pointerId, zone: zone || null, src: src || 'pointer',
      autoStart: !state.pin && !state.sizeLock, startMode: state.mode, startH: stH
    };
    markGrabHintUsed();
    try { grabber.classList.add('is-down'); } catch (e1) {}
    try { window.__talkDragStart = { autoStart: drag.autoStart, startMode: drag.startMode, startH: Math.round(stH) }; } catch (eDs0) {}
  }
  function dragMoveBy(clientY) {
    if (!drag) return;
    if (!drag.moved && Math.abs(clientY - drag.y0) > 5) {
      drag.moved = true;
      try { dsAutoCancel(); } catch (eDAC) {}
      /* 말로 잠근 크기에서 손으로 끌면 그 크기 잠금은 풀고 손이 잡은 높이를 따른다 */
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      try { root.classList.remove('tr-snap'); } catch (eSnR) {}
      root.classList.add('is-dragging');
    }
    if (!drag.moved) return;
    dragMoveH(clientY);
  }
  function endDragCore(canceled) {
    if (!drag) return;
    var d = drag;
    var moved = d.moved;
    var zone = d.zone;
    if (d.src === 'pointer') { try { grabber.releasePointerCapture(d.pointerId); } catch (e0) {} }
    drag = null;
    root.classList.remove('is-dragging');
    try { grabber.classList.remove('is-down'); } catch (eD0) {}
    if (moved) {
      var total = root.clientHeight || window.innerHeight || 900;
      var curH = appPane.getBoundingClientRect().height;
      try { window.__talkEndDragDbg = { moved: moved, curH: Math.round(curH), total: total, view: state.view, pin: state.pin, autoStart: !!d.autoStart, canceled: !!canceled }; } catch (eEd) {}
      if (d.autoStart) {
        snapAutoDrag(d, curH, total);
        return;
      }
      if (state.view !== 'home' && curH <= Math.max(150, total * 0.155)) {
        /* v807h — 위로 끝까지 밀어 올림 → 미니 바(112px)로 접힘 (경로 지도·전국 관제 등 모든 화면 · 고정됨 상태에서도) */
        state.pin = true; root.setAttribute('data-pin', '1');
        appPane.style.height = '';
        setMode('collapsed');
        noteActivity();
        try { window.__talkMiniFromDrag = (window.__talkMiniFromDrag || 0) + 1; } catch (eMd) {}
        updateGrabLabel();
        return;
      }
      /* 드래그로 높이를 잡으면 수동 고정 (v808 — 입력창 경계까지 확장 허용) */
      state.pin = true; root.setAttribute('data-pin', '1');
      syncDeepClass();
      noteActivity();
    } else if (zone) {
      /* v807i — 3분할 손잡이 구역 탭: 고정 · 자동 · 말림 한 번에 전환 */
      applyGrabZone(zone);
      return;
    } else if (state.sizeLock) {
      /* 말로 잠근 크기에서 톡 → 자동 말림으로 복귀 */
      state.sizeLock = ''; root.setAttribute('data-size', '');
      appPane.style.height = ''; state.pin = false; root.setAttribute('data-pin', '0');
      updateAuto();
    } else if (state.pin) {
      /* 고정 상태에서 톡 → 자동 말림으로 복귀 */
      state.pin = false; root.setAttribute('data-pin', '0');
      appPane.style.height = '';
      updateAuto();
    } else {
      /* 자동 상태에서 톡 → 지금 모양을 반대로 펼치고 고정 */
      state.pin = true; root.setAttribute('data-pin', '1');
      setMode(state.mode === 'collapsed' ? 'expanded' : 'collapsed');
    }
    updateGrabLabel();
  }
  grabber.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag) return;
    var zEl = (e.target && e.target.closest) ? e.target.closest('.tr-gz') : null;
    dragBegin(e.clientY, e.pointerId, zEl ? zEl.getAttribute('data-gz') : null, 'pointer');
    try { grabber.setPointerCapture(e.pointerId); } catch (e0) {}
    try { e.preventDefault(); } catch (e1) {}
  });
  grabber.addEventListener('pointermove', function (e) {
    if (!drag || drag.src !== 'pointer') return;
    if (drag.pointerId != null && e.pointerId !== drag.pointerId) return;
    dragMoveBy(e.clientY);
  });
  function endPointerDrag(e) {
    if (!drag || drag.src !== 'pointer') return;
    if (drag.pointerId != null && e.pointerId !== drag.pointerId) return;
    endDragCore(e.type === 'pointercancel');
  }
  grabber.addEventListener('pointerup', endPointerDrag);
  grabber.addEventListener('pointercancel', endPointerDrag);
  /* 모바일 터치 폴백 — 포인터 이벤트가 취소/미지원이어도 touchstart/move/end 로 끊김 없이 드래그 */
  grabber.addEventListener('touchstart', function (e) {
    if (drag) return;
    var t = e.touches && e.touches[0]; if (!t) return;
    var zEl = (e.target && e.target.closest) ? e.target.closest('.tr-gz') : null;
    if (zEl) return;   /* 3분할 버튼은 일반 탭/클릭으로 */
    dragBegin(t.clientY, t.identifier, null, 'touch');
    if (drag) drag.touchId = t.identifier;
    try { e.preventDefault(); } catch (eT0) {}
  }, { passive: false });
  function findTouchById(e) {
    if (!drag) return null;
    var ts = e.touches || [];
    for (var i = 0; i < ts.length; i++) { if (ts[i].identifier === drag.touchId) return ts[i]; }
    return ts[0] || null;
  }
  document.addEventListener('touchmove', function (e) {
    if (!drag || drag.src !== 'touch') return;
    var t = findTouchById(e); if (!t) return;
    try { e.preventDefault(); } catch (eT1) {}
    dragMoveBy(t.clientY);
  }, { passive: false });
  function endTouchDrag(e) {
    if (!drag || drag.src !== 'touch') return;
    if (e.type !== 'touchcancel') {
      var ts = e.touches || [];
      for (var i = 0; i < ts.length; i++) { if (ts[i].identifier === drag.touchId) return; }
    }
    endDragCore(e.type === 'touchcancel');
  }
  document.addEventListener('touchend', endTouchDrag, { passive: true });
  document.addEventListener('touchcancel', endTouchDrag, { passive: true });
  grabber.addEventListener('dragstart', function (e) { try { e.preventDefault(); } catch (eDr) {} });
  grabber.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    var total = root.clientHeight || window.innerHeight;
    var cur = appPane.getBoundingClientRect().height;
    var h = Math.max(total * 0.14, Math.min(dragMaxPx(), cur + (e.key === 'ArrowDown' ? 24 : -24)));   /* v808 — 입력창 바로 위 경계까지 */
    appPane.style.height = (h / total * 100).toFixed(2) + '%';
    state.pin = true; root.setAttribute('data-pin', '1'); syncDeepClass(); updateGrabLabel();
  });

  /* ══ 2. 손톱 ↔ 손바닥 레키 + 3D 입뻥긋 모션(대기·듣기 / 생각·로딩 / 말하기) ══ */
  var rekkiMotion = '';
  function setRekkiMotion(name) {
    if (!rekkiVids.length || rekkiMotion === name) return;
    rekkiMotion = name;
    var target = null;
    rekkiVids.forEach(function (v) {
      var on = v.getAttribute('data-motion') === name;
      v.classList.toggle('is-on', on);
      if (on) target = v;
    });
    rekkiBadge.setAttribute('data-motion', name);
    if (target) {
      try {
        target.muted = true;
        if (target.readyState === 0) { try { target.load(); } catch (e0) {} }
        var pr = target.play();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    }
    /* 이전 영상은 교차 페이드(.18s)가 끝난 뒤 멈춰 디코딩 부담을 줄인다 */
    clearTimeout(setRekkiMotion._t);
    setRekkiMotion._t = setTimeout(function () {
      rekkiVids.forEach(function (v) {
        if (v.getAttribute('data-motion') !== rekkiMotion) { try { v.pause(); } catch (e) {} }
      });
    }, 260);
    try { syncBlueChar(); } catch (eRmB) {}
  }
  function updateRekki() {
    var palm = state.speaking || Date.now() < state.touchUntil;
    rekkiBadge.classList.toggle('is-palm', !!palm);
    rekkiBadge.setAttribute('aria-pressed', palm ? 'true' : 'false');
    /* v804 (steering) — 큰 레키 원(144px) 확장 상태를 머리줄에 알려 상태줄 “레키가 …” 잘림을 막는다(2줄 정리) */
    try { chatPane.classList.toggle('is-palm', !!palm); } catch (ePalm) {}
    /* v814b ① — 반응(듣는 중·생각 중·말하는 중) 동안 아바타가 원 밖으로 15% 팝아웃 → 완료 시 개집 들어가듯 복귀 */
    try { chatPane.classList.toggle('is-thinking', !!state.thinking && !state.speaking); } catch (eThink) {}
    /* 입뻥긋 모션 — 레키가 말할 때 speaking · 생각/로딩 중 thinking · 그 외(대기·듣기) idle */
    setRekkiMotion(state.speaking ? 'speaking' : state.thinking ? 'thinking' : 'idle');
    /* v807g ① — 상단 개방형 무대(레키와 일상대화)도 같은 상태로 반응 */
    try { syncDaily(); } catch (eDyU) {}
  }
  rekkiBadge.addEventListener('click', function () {
    state.touchUntil = Date.now() + 3000;
    charState.happyUntil = Date.now() + 1600;
    noteActivity(); updateRekki(); updateAuto();
    setTimeout(function () { try { syncBlueChar(); } catch (eHp0) {} }, 1650);
    try { rekkiBadge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); } catch (e) {}
    setTimeout(updateRekki, 3100);
  });

  /* ══ v807g ① — 레키와 일상대화: 상단 개방형 반응형 무대 ═══════════════════
     · 가벼운 투명 PNG 레키(rekki-3d-body.png · 3D/영상 금지)가 무대 위를 좌우로 살짝 오가며
       듣는 중(listen)·생각 중(think)·말하는 중(speak)에 통통·고개 반응(전부 CSS · 발열 0)
     · 다른 화면(CCTV·경로 지도·요금표·유튜브·문서 스캔 등)이 열리면 무대는 숨고
       채팅 머리줄의 미니 자리(#dailyMini)로 비켜 준다 — 모니터 가림 0 */
  var dailyStage = $('#dailyStage'), dailyRekki = $('#dailyRekki'), dailyTag = $('#dailyTag'), dailyMini = $('#dailyMini');
  var dailyUsed = false;
  var DAILY_TAGS = { idle: '편하게 말 걸어 보세요', listen: '듣고 있어요…', think: '생각 중이에요…', speak: '레키가 말하고 있어요!' };
  function dailyMotion() {
    return state.speaking ? 'speak' : state.thinking ? 'think' : state.rec ? 'listen' : 'idle';
  }
  function syncDaily() {
    var isDaily = state.view === 'daily';
    if (isDaily) dailyUsed = true;
    var mini = !isDaily && dailyUsed;
    var mode = isDaily ? 'stage' : (mini ? 'mini' : 'off');
    try { root.setAttribute('data-daily', mode); } catch (eDy0) {}
    if (dailyMini) dailyMini.hidden = !mini;
    var m = dailyMotion();
    if (dailyStage) dailyStage.setAttribute('data-motion', m);
    if (dailyRekki) dailyRekki.setAttribute('data-motion', m);
    if (dailyTag) dailyTag.textContent = DAILY_TAGS[m] || DAILY_TAGS.idle;
    try { window.__talkDaily = { mode: mode, motion: m, daily: isDaily, used: dailyUsed, mini: mini, view: state.view }; } catch (eDy1) {}
    try { syncBlueChar(); } catch (eDy2) {}
  }

  /* ══ v812 — ① 캐릭터 'blue' 라이브 모션 슬롯 + 상태(6) + 반응 파장 ═══════════════
     · character:'blue' — 파란 원조 레키. motion 슬롯은 매일 07:00 무료 루틴(assets/rekki-daily-motion.mp4)이
       새 클립으로 교체된다(같은 파일명 슬롯 · 오늘의 루돌프 레키 5초 무음 루프).
     · 한 화면에 이 라이브 <video> 는 최대 1개만 유지 — «레키와 일상대화» 무대 ↔ 채팅 상단 큰 아바타(손바닥 144px)
       사이를 옮겨 다니며 재생한다(발열 방지).
     · 오류·절전(saveData)·모션 최소화 설정이면 정지 PNG(assets/rekki-3d-body.png)로 자동 폴백. */
  var RK_CHARACTERS = {
    blue: {
      character: 'blue', name: '원조 파란 레키',
      motion: 'assets/rekki-daily-motion.mp4?v=812',
      poster: 'assets/rekki-3d-body.png?v=802',
      png: 'assets/rekki-3d-body.png?v=802',
      states: ['idle', 'listen', 'think', 'speak', 'happy', 'dispatch'],
      slots: { idle: 'motion', listen: 'motion', think: 'motion', speak: 'motion', happy: 'motion', dispatch: 'motion' }
    }
  };
  var charState = { character: 'blue', state: 'idle', backend: 'none', mount: '', fallback: false, happyUntil: 0, video: null };
  function charVideoAllowed() {
    try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false; } catch (e0) {}
    try { var c = navigator.connection || navigator.webkitConnection || navigator.mozConnection; if (c && c.saveData) return false; } catch (e1) {}
    return true;
  }
  function ensureCharPng() {
    try {
      if (!rekkiBadge) return;
      if (!rekkiBadge.querySelector('.tr-char-png')) {
        var im = document.createElement('img'); im.className = 'tr-char-png'; im.alt = '';
        im.setAttribute('aria-hidden', 'true'); im.src = RK_CHARACTERS[charState.character].png;
        rekkiBadge.appendChild(im);
      }
    } catch (eP) {}
  }
  function ensureCharVideo() {
    if (charState.video) return charState.video;
    var def = RK_CHARACTERS[charState.character];
    try {
      var v = document.createElement('video');
      v.id = 'rkCharVideo'; v.className = 'tr-char-video'; v.setAttribute('data-character', def.character);
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.setAttribute('loop', ''); v.setAttribute('aria-hidden', 'true'); v.setAttribute('tabindex', '-1');
      v.preload = 'auto'; v.poster = def.poster;
      var src = document.createElement('source'); src.src = def.motion; src.type = 'video/mp4';
      src.addEventListener('error', function () { charFail('source-error'); });
      v.appendChild(src);
      v.addEventListener('error', function () { charFail('error'); });
      v.addEventListener('playing', function () {
        charState.backend = 'video'; charState.fallback = false;
        try { window.__talkCharPlaying = (window.__talkCharPlaying || 0) + 1; } catch (ePl) {}
      });
      charState.video = v;
      return v;
    } catch (e0) { return null; }
  }
  function charFail(why) {
    charState.fallback = true; charState.backend = 'png';
    try { window.__talkCharFail = why; } catch (e0) {}
    try { if (dailyRekki) dailyRekki.classList.remove('has-video'); } catch (e1) {}
    try { if (rekkiBadge) rekkiBadge.classList.remove('has-char-video'); } catch (e2) {}
    try { var v = charState.video; if (v) { v.pause(); if (v.parentNode) v.parentNode.removeChild(v); } } catch (e3) {}
    charState.video = null;
    syncBlueChar();
    return false;
  }
  function charStateName() {
    if (charState.happyUntil && Date.now() < charState.happyUntil) return 'happy';
    try { if (typeof GN !== 'undefined' && GN && GN.open) return 'dispatch'; } catch (e0) {}
    if (state.speaking) return 'speak';
    if (state.thinking) return 'think';
    if (state.rec) return 'listen';
    return 'idle';
  }
  function setCharacterState(name) {
    if (!name || RK_CHARACTERS.blue.states.indexOf(name) < 0) return false;
    charState.happyUntil = (name === 'happy') ? (Date.now() + 1600) : 0;
    syncBlueChar();
    return true;
  }
  function syncBlueChar() {
    try {
      var def = RK_CHARACTERS[charState.character];
      var name = charStateName();
      charState.state = name;
      var stageOn = (state.view === 'daily') && !!dailyStage;
      var palm = !!(state.speaking || Date.now() < state.touchUntil);
      var want = stageOn ? 'stage' : (palm ? 'header' : '');
      try { if (dailyRekki) { dailyRekki.setAttribute('data-character', def.character); dailyRekki.setAttribute('data-state', name); } } catch (e0) {}
      try { if (rekkiBadge) { rekkiBadge.setAttribute('data-character', def.character); rekkiBadge.setAttribute('data-state', name); } } catch (e1) {}
      /* v813 (1안 확정) — 말과 행동이 어긋나는 5초 루프 영상(rekki-daily-motion.mp4)은
         채팅 상단 큰 아바타·«레키와 일상대화» 무대에서 잠시 뺀다(display:none 대체 = 정지 이미지).
         선명한 공식 파란 레키(#rekkiBadge) + 말/소리에 맞춰 작아졌다 커졌다 하는 반응 파장
         (trCharIdle / trCharReact)만 남긴다. RK_CHARACTERS.blue 상태 6종 슬롯 구조는 그대로 유지 →
         진짜 6종 반응 클립이 준비되면 MOTION_OFF=false 한 줄로 바로 연결. */
      var allowed = false;
      charState.fallback = true;
      var v = null;
      var useVideo = false;
      var mount = '';
      if (useVideo) {
        try {
          if (want === 'stage' && dailyRekki) {
            if (v.parentNode !== dailyRekki) dailyRekki.appendChild(v);
            dailyRekki.classList.add('has-video');
            if (rekkiBadge) rekkiBadge.classList.remove('has-char-video');
            mount = 'stage';
          } else if (want === 'header' && rekkiBadge) {
            if (v.parentNode !== rekkiBadge) rekkiBadge.appendChild(v);
            rekkiBadge.classList.add('has-char-video');
            if (dailyRekki) dailyRekki.classList.remove('has-video');
            mount = 'header';
          } else {
            if (dailyRekki) dailyRekki.classList.remove('has-video');
            if (rekkiBadge) rekkiBadge.classList.remove('has-char-video');
          }
        } catch (e2) {}
        try {
          if (v.muted !== true) { v.muted = true; }
          if (mount && !document.hidden) { if (v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } }
          else if (!v.paused) { v.pause(); }
        } catch (e3) {}
        charState.backend = 'video';
      } else if (charState.fallback) {
        charState.backend = 'png';
        try { if (dailyRekki) dailyRekki.classList.remove('has-video'); if (rekkiBadge) rekkiBadge.classList.remove('has-char-video'); } catch (e4) {}
      } else {
        charState.backend = 'png';
      }
      charState.mount = mount;
      try {
        if (rekkiBadge) {
          if (palm && charState.fallback) ensureCharPng();
          rekkiBadge.classList.toggle('has-char-fallback', !!(palm && charState.fallback));
        }
      } catch (e5) {}
      /* 무대 영상이 라이브일 때는 작은 머리줄 3D 클립도 잠시 멈춤 — 한 화면 라이브 <video> 1개 유지(발열 방지) */
      var quietHead = (mount === 'stage' || mount === 'header');
      try {
        rekkiVids.forEach(function (x) {
          if (!x) return;
          if (quietHead) { if (!x.paused) x.pause(); }
          else if (x.getAttribute('data-motion') === rekkiMotion && x.paused) { var pp = x.play(); if (pp && pp.catch) pp.catch(function () {}); }
        });
      } catch (e6) {}
      try {
        window.__talkChar = { character: def.character, state: name, states: def.states.slice(), slots: def.slots,
          backend: charState.backend, mount: mount, fallback: !!charState.fallback, video: useVideo, motionOff: true,
          videoCount: document.querySelectorAll('#dailyRekki .tr-char-video, #rekkiBadge .tr-char-video').length,
          playing: !!(useVideo && v && !v.paused), src: def.motion, poster: def.png, daily: stageOn, palm: palm,
          happy: !!(charState.happyUntil && Date.now() < charState.happyUntil) };
      } catch (e7) {}
    } catch (eAll) {}
  }
  try {
    document.addEventListener('visibilitychange', function () {
      try { var v = charState.video; if (!v) return; if (document.hidden) { v.pause(); } else if (charState.mount) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e0) {}
    });
  } catch (eVis) {}

  if (dailyMini) dailyMini.addEventListener('click', function (e) {
    e.preventDefault();
    if (state.view !== 'daily') { try { openView('daily', { raw: '' }); } catch (eDm0) {} }
    noteActivity(); updateAuto();
  });
  (function initDailyTap() {
    var ct = document.querySelector('.tr-chat-title');
    if (!ct) return;
    ct.style.cursor = 'pointer';
    ct.setAttribute('title', '레키와 일상대화 무대 열기');
    ct.addEventListener('click', function () {
      if (state.view === 'daily') return;
      try { openView('daily', { raw: '' }); } catch (eCt0) {}
      noteActivity(); updateAuto();
    });
  })();

  /* ── 즉시 뜨는 로딩 카드 (레키 아래에 요청한 정확한 항목 이름) ──────── */
  var loading = { token: 0, shownAt: 0, timer: 0, active: false, minMs: 300 };
  var naverReady = false;
  function loadingLabel(kind, raw) {
    var r = String(raw || '');
    if (kind === 'cctv') return /고속도로/.test(r) ? '고속도로 CCTV 불러오는 중이에요...' : 'CCTV 영상 불러오는 중이에요...';
    if (kind === 'route') return '경로 지도 여는 중이에요...';
    if (kind === 'fee') {
      var m = r.match(/표준\s*요금\s*계산서|표준\s*요금표|표준요금표|표준요금\s*계산서|요금\s*계산서|요금표|계산서/);
      var nm = m ? m[0].replace(/\s+/g, ' ') : '표준 요금 계산서';
      return nm + ' 여는 중이에요...';
    }
    if (kind === 'youtube') return r ? ('유튜브에서 ‘' + r.slice(0, 24) + '’ 영상 찾는 중이에요...') : '유튜브 영상 찾는 중이에요...';
    if (kind === 'naver') return '네이버 여는 중이에요...';
    if (kind === 'main') return '본 앱 여는 중이에요...';
    return '불러오는 중이에요...';
  }
  function showLoading(title, minMs) {
    var tk = ++loading.token;
    clearTimeout(loading.timer);
    loading.shownAt = nowMs();
    loading.minMs = (typeof minMs === 'number') ? minMs : 320;
    loading.active = true;
    loadTitle.textContent = title || '불러오는 중이에요...';
    loadSub.textContent = '잠시만 기다려 주세요';
    appLoading.classList.remove('out');
    appLoading.hidden = false;
    window.__talkLoading = title || '';
    return tk;
  }
  function hideLoading(tk) {
    if (tk != null && tk !== loading.token) return;   /* 다른 화면 로딩이 이미 시작됨 */
    if (!loading.active) return;
    var wait = Math.max(0, loading.minMs - (nowMs() - loading.shownAt));
    clearTimeout(loading.timer);
    loading.timer = setTimeout(function () {
      if (tk != null && tk !== loading.token) return;
      loading.active = false; window.__talkLoading = '';
      appLoading.classList.add('out');
      setTimeout(function () {
        if (!loading.active) { appLoading.hidden = true; appLoading.classList.remove('out'); }
      }, 250);
    }, wait);
  }
  function cancelLoading() {
    loading.token++; clearTimeout(loading.timer); loading.active = false; window.__talkLoading = '';
    appLoading.hidden = true; appLoading.classList.remove('out');
  }
  /* 말이 들어오자마자(0.1초 안에) 요청한 항목 이름으로 로딩 카드를 먼저 띄운다 — /api/intent 응답을 기다리지 않고 */
  function preemptLoading(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(cctv|씨씨티브이)/i.test(s) && /(보여|깔아|틀어|켜|열어|줘|화면)/.test(s)) return showLoading(loadingLabel('cctv', s), 340);
    if (/(에서|부터).*까지/.test(s)) return showLoading(loadingLabel('route', s), 320);
    if (/(표준\s*요금|요금표|표준요금계산서|요금\s*계산서)/.test(s) && /(띄워|보여|열어|켜|줘|화면|전체)/.test(s)) return showLoading(loadingLabel('fee', s), 280);
    if (/(유튜브|유투브|youtube)/i.test(s) && /(검색|찾아|열어|틀어|보여|켜|재생|들려)/.test(s)) {
      var ypi = parseYoutubeQuery(s);
      return showLoading(loadingLabel('youtube', (ypi && !ypi.empty) ? ypi.q : ''), 280);
    }
    if (/네이버/i.test(s) && /(검색|찾아|열어|보여|지도|날씨|블로그)/.test(s)) return showLoading(loadingLabel('naver', s), 280);
    if (/(본\s*앱|앱\s*열어|24시\s*앱)/.test(s)) return showLoading(loadingLabel('main', s), 300);
    return null;
  }
  function waitCctvReady(maxMs) {
    return new Promise(function (res) {
      var vids = $$('video', cctvGrid);
      if (!vids.length) { setTimeout(res, 100); return; }
      var ok = 0, done = false, need = Math.min(2, vids.length);
      function onEv() { ok++; if (ok >= need && !done) { done = true; res(); } }
      vids.forEach(function (v) {
        if (v.readyState >= 2) onEv(); else { v.addEventListener('loadeddata', onEv, { once: true }); v.addEventListener('playing', onEv, { once: true }); }
      });
      setTimeout(function () { if (!done) { done = true; res(); } }, maxMs || 1500);
    });
  }
  function waitMapTiles(host, maxMs) {
    var imgs = $$('img.tr-tile', host);
    if (!imgs.length) return Promise.resolve();
    return new Promise(function (res) {
      var left = imgs.length, done = false;
      function fin() { if (!done) { done = true; res(); } }
      imgs.forEach(function (im) {
        if (im.complete) { left--; if (left <= 0) fin(); return; }
        im.addEventListener('load', function () { left--; if (left <= 0) fin(); }, { once: true });
        im.addEventListener('error', function () { left--; if (left <= 0) fin(); }, { once: true });
      });
      setTimeout(fin, maxMs || 1600);
    });
  }

  /* ══ 3. 앱 뷰 전환 — 한 번 연 패널은 숨겨 두고 재사용 ═══════════════ */
  function openView(name, opts) {
    opts = opts || {};
    var prevViewForDoc = state.view;
    /* v806 — 「표준 요금표」·「요금 계산기」는 3장 컬러 서류 세트(인터랙티브 표준 요금표 가운데 장)로 직통 */
    if (name === 'fee' && !opts.staticFee) { opts = { raw: opts.raw || '', dsPage: 'fee' }; name = 'docset'; }
    if (name === 'docset' && !opts.dsPage) opts.dsPage = 'fee';
    /* v807h ⑤ — 일반 고객은 본 앱 iframe을 절대 열지 않는다(안내 시트만) */
    if (name === 'main' && !isOwnerAdmin()) { mainAppBlockedNotice(); return; }
    if (!viewEls[name]) return;
    try { if (state.pane !== 'center' && typeof unmountSideView === 'function') unmountSideView(); } catch (eOvU) {}
    var t0 = nowMs();
    var changed = state.view !== name;
    if (changed && /^(youtube|reel|route|cctv|docset|fee|naver|main|multi|home|daily|docscan)$/.test(name)) { try { blurInputForScreen('view:' + name); } catch (eBv0) {} }
    /* v801y — 새 화면을 열거나 새 유튜브 영상을 틀면 위 화면을 기본 높이로 펼친다(자동 말림 29% 해소) */
    if (changed || opts.query != null) ensureViewExpanded('open:' + name);
    var raw = opts.raw || '';
    if (changed) {
      /* v809 — 다른 화면으로 넘어가면 열려 있던 정품 오버레이(전국관제·CCTV·원링크·단톡방·노래방)는 닫아 잔상 0 */
      try { extCloseAll(true); } catch (eExtA) {}
      if (name !== 'cctv' && cctvState.focus >= 0) setCctvFocusUI(-1);   /* v803 — 다른 화면으로 가면 1칸 확대 해제 */
      if (typeof closeGlassPanel === 'function') closeGlassPanel(true);   /* v802 — 다른 화면으로 넘어가면 유리 폴더 팝오버는 닫는다 */
      try { if (arcState.open) closeFolderArc(true); } catch (eArcX) {}   /* v808 — 반원 아크도 닫는다 */
      Object.keys(viewEls).forEach(function (k) { viewEls[k].classList.toggle('is-on', k === name); });
      chips.forEach(function (c) {
        var cvv = c.getAttribute('data-view');
        var on = cvv === name || (name === 'docset' && cvv === 'fee');
        c.classList.toggle('on', on);
        c.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      state.view = name;
      root.setAttribute('data-view', name);
      if (name !== 'multi') { try { if (typeof mm !== 'undefined' && mm) mm.keepOpen = false; } catch (eMoK) {} }
      /* v814b ⑤ — 투명 모드에서 화면이 바뀌면 새 배경 밝기를 바로 다시 샘플 */
      try { if (isChatTrans()) bgLumKick(); } catch (eBlv) {}
      /* v813 — 서류 세트를 닫거나 다른 화면·뒤로가기로 나가면 자동 100% 확장 전 높이로 복원 */
      if (prevViewForDoc === 'docset' && name !== 'docset') {
        try { dsAutoRestore(); } catch (eDsAR) {}
        /* v814 — 구난동의서 현장 동의 녹음(정품 m56854)은 서류 세트를 떠나면 안전하게 종료 */
        try { if (typeof window.rkConsentLeave === 'function') window.rkConsentLeave(); } catch (eCsLv) {}
      }
      try { if (typeof ovSeq === 'number' && typeof ovT === 'object') { ovT.v = ++ovSeq; ovT.z = 0; } } catch (eOvT) {}
      /* v807g ⑥ — 다른 화면·홈으로 전환하면 문서 스캔 패널은 즉시 hidden + 정리(채팅방 잔상 0) */
      if (name !== 'docscan') { try { var dsd0 = document.getElementById('rkd-scan'); if (dsd0 && !dsd0.hidden) closeDocScan(true); } catch (eDsX0) {} }
      if (name !== 'docset') { try { if (dsf.open) dsCloseFull(true); } catch (eDsfX0) {} }
      /* v807g ① — 레키와 일상대화 무대 ↔ 미니 자리(다른 화면 열릴 때 가람 0) */
      try { syncDaily(); } catch (eDyX0) {}
      try { viewsHost.scrollLeft = 0; Object.keys(viewEls).forEach(function (k) { try { viewEls[k].scrollLeft = 0; } catch (eVs0) {} }); } catch (eVs1) {}   /* v807f — 카드 포커스·클릭으로 뷰가 가로로 밀리지 않게 */
      try { filmApply(); } catch (eFa0) {}   /* v807f — 홈 컴팩트 바 등 뷰별 프레임 모드 즉시 반영 */
      try { syncDeepClass(); } catch (eDeepV) {}   /* v808 — 화면 전환 시 깊은 확장 상태 재판정 */
      /* v807c — 화면 전환 시 겹치는 블러/3D 잠시 끄고(0.15s 페이드) · 볼륨 아이콘/미니 바를 새 뷰 기준으로 갱신 */
      try {
        root.classList.add('tr-view-switch');
        clearTimeout(openView._swT);
        openView._swT = setTimeout(function () { try { root.classList.remove('tr-view-switch'); } catch (eSw0) {} }, 190);
      } catch (eSw) {}
      try { if (typeof setVolOpen === 'function') setVolOpen(false); } catch (eVc0) {}
      try { if (typeof syncVolBar === 'function') syncVolBar(); } catch (eVc1) {}
      try { if (typeof setMiniMode === 'function') setMiniMode(state.mode === 'collapsed'); } catch (eVc2) {}
      pauseHiddenMedia(name);
      onViewChanged(name);       /* v801p — 3칸 슬롯 초기화 + 투명 탭 라벨 갱신 */
      try { applyViewGuide(); } catch (eGvV) {}   /* v805 — 하단 통합 입력창 탭별 안내·타자기 */
    } else if (state.pane !== 'center') {
      state.pane = 'center'; root.setAttribute('data-pane', 'center'); renderSlots();
    }
    if (name === 'cctv') onShowCctv(opts);
    else if (name === 'route') {
      if (opts.cmd) runRouteFromText(opts.cmd);
      else if (state.route) { cancelLoading(); if (routeSum) routeSum.hidden = false; drawRouteMap(); }
      else if (state.nationwide) { cancelLoading(); }
      else if (state.cctvPins) { cancelLoading(); if (state.cctvPinItems) drawCctvPinsMap(cctvState.pos || state.mapPos || DEFAULT_LOC, state.cctvPinItems); }
      else { cancelLoading(); showRouteBaseMap(); }   /* v805 — 빈 회색 칸 대신 즉시 라이브 지도(위치 중심) */
      /* v807c ④ — 높이 전환(0.46s)이 끝난 뒤 지도 크기를 다시 재서 타일을 다시 그린다(옛 크기·틈새 방지) */
      try { setTimeout(function () { if (state.view === 'route') { if (state.nationwide) drawNationwideMap(); else if (state.route) drawRouteMap(); else if (state.cctvPins) { if (state.cctvPinItems) drawCctvPinsMap(cctvState.pos || state.mapPos || DEFAULT_LOC, state.cctvPinItems); } else { var bmr = state.baseMap || state.mapPos || DEFAULT_LOC; drawBaseMap(bmr.lat, bmr.lng, bmr.z || 11); } } }, 500); } catch (eRtm) {}
    } else if (name === 'youtube') {
      if (opts.query != null) state.ytPromise = runYoutubeFromText(opts.query, raw);
      else if (ytState.items.length) {
        if (ytFrame && ytFrame.getAttribute('data-blank') === '1') playYoutube(ytState.idx);
        cancelLoading();
      } else cancelLoading();
    } else if (name === 'naver') {
      if (opts.query != null) setSearchPanel(opts.query, opts.engine);
      else if (!state.naverKw) setSearchPanel('', 'naver');
      if (!naverReady) { naverReady = true; var tkn = showLoading(loadingLabel('naver', raw || opts.query || ''), 260); hideLoading(tkn); }
      else cancelLoading();
    } else if (name === 'fee') {
      if (!feeBuilt) { buildFee(); var tkf = showLoading(loadingLabel('fee', raw), 280); hideLoading(tkf); }
      else cancelLoading();
    } else if (name === 'docset') {
      /* v806 — 3장 컬러 서류 원스톱 세트: 구난동의서 ↔ 표준 요금표 ↔ 표준요금 계산서 */
      try { cancelLoading(); dsOnOpen(opts); } catch (eDs0) {}
    } else if (name === 'main') ensureMainFrame(raw);
    else if (name === 'reel') { try { syncReelAspect(); } catch (eRlA) {} cancelLoading(); }
    else if (name === 'multi') {
      /* v804 — 멀티 모니터 화면 진입: 아직 배치가 없으면 기본 4분할(혼합 추천 배치)로 */
      if (!mm.layout.length) { mm.n = 4; mm.layout = (MM_PRESET[4] || ['route', 'cctv', 'youtube', 'fee']).slice(); mm.audio = mmDefaultAudio(mm.layout); }
      try { mmRender(); } catch (eMmO) {}
    }
    else cancelLoading();

    var ms = Math.round((nowMs() - t0) * 10) / 10;
    window.__talkLastSwitchMs = ms;
    syncHistory();   /* v803 — 화면 진입을 히스토리에 쌓아 뒤로가기로 1단계씩 복귀 */
    try { if (kbState) syncKbFilm(true); } catch (eKbF2) {}   /* v813b — kb-open 중 화면이 바뀌면 미니 필름 바 제목·상태 갱신 */
    try { if (!hudViewOK()) hudHide(); } catch (eHdH) {}   /* v813b — 홈·서류 등으로 나가면 HUD 자막 정리 */
    try { hudLayout(); } catch (eHdO) {}
    try { console.log('[talk] view -> ' + name + ' (' + ms + 'ms' + (changed ? '' : ', cached') + ')'); } catch (e) {}
  }

  function pauseHiddenMedia(active) {
    /* CCTV 는 화면을 떠나면 잠시 멈춤, 돌아오면 다시 재생 (소리는 원래 muted) */
    if (active !== 'cctv') {
      $$('video', cctvGrid).forEach(function (v) { try { v.pause(); } catch (e) {} });
    }
    /* 유튜브 — v801q 🤫 쉿 모드: 음악/영상이 재생 중이면 다른 화면으로 바꿔도 멈추지 않고 계속 재생한 채 둔다.
       (전환해도 소리가 이어지고, 사용자가 말하면 레키는 TTS 없이 자막으로만 조용히 응대)
       멈춤은 “음악 꺼 줘”·“그만” 같은 정지 말이나 stopMusic() 으로만. */
    if (active !== 'youtube' && ytFrame && ytFrame.getAttribute('data-vid') && !ytFrame.hidden && ytFrame.getAttribute('data-blank') === '1') {
      try { ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch (eYp) {}
      try { ytFrame.src = 'about:blank'; } catch (eYb) {}
      ytFrame.hidden = true;
      try { if (ytFrame2 && !ytFrame2.hidden) { ytFramePost(ytFrame2, 'pauseVideo', []); ytFrame2.src = 'about:blank'; ytFrame2.hidden = true; ytFrame2.setAttribute('data-blank', '1'); } } catch (eYp2) {}
    }
    /* 본 앱 iframe 은 같은 출처라 숨길 때 안의 미디어를 조용히 정지시킨다
       v804 — 단, 음악·영상이 소리 나며 재생 중이면(쉿 모드) 화면을 바꿔도 절대 멈추지 않는다 */
    if (active !== 'main') { try { if (!isMainMediaPlaying()) pauseIframeMedia(); } catch (ePm2) { pauseIframeMedia(); } }
    /* v805 — 60초 풀버전 영상은 화면을 떠나면 멈춘다(무음 루프 카드로 복귀) */
    if (active !== 'reel' && reelVideo) { try { reelVideo.pause(); } catch (eRl0) {} }
    /* v804 — 멀티 모니터: 멀티 화면을 떠나면 타일 미디어 자동 일시정지(발열·데이터 방어), 돌아오면 보이는 칸만 재생 */
    try { if (active === 'multi') { mmResumeVisible(); } else { mmPauseAll(); } } catch (eMmP) {}
  }
  function pauseIframeMedia() {
    try {
      var d = mainFrame.contentDocument;
      if (!d) return;
      $$('video,audio', d).forEach(function (m) { try { if (!m.paused) m.pause(); } catch (e) {} });
    } catch (e) {}
  }
  /* ══ v807h ⑤ — «본 앱 열기» 일반 고객 차단 ══════════════════════════════
     · 4984 관리자 인증(?dev=4984 · 잠금 PIN 4984 · 관리자 해제)이 없으면 본 앱 iframe(./index.html?app=1&embed=1)을 절대 열지 않는다
     · 차단 시 “오픈 준비 중 · 곧 톡방 안에서 바로 열려요” 안내 시트만 띄운다(고객 누출 0) */
  function isOwnerAdmin() {
    try { if (state.adminUnlocked) return true; } catch (e0) {}
    /* v813 — ?dev=4984(사전판 통과 토큰)는 «관리자 인증»이 아니다.
       4984 관리자 PIN 잠금 해제(state.adminUnlocked · localStorage rk_admin_key_v1='4984')만 관리자로 인정.
       → 일반 고객은 유리폴더·말귀 어디서도 본 앱(index.html) iframe 이 열리지 않는다. */
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') return true; } catch (e3) {}
    return false;
  }
  function mainAppBlockedNotice() {
    try { openQuickSheet('mainapp', '본 앱'); } catch (e0) {}
    try { window.__talkMainBlocked = (window.__talkMainBlocked || 0) + 1; } catch (e1) {}
    try { window.__talkMainBlockedAt = Date.now(); } catch (e2) {}
    return false;
  }
  function ensureMainFrame(raw) {
    if (!isOwnerAdmin()) return mainAppBlockedNotice();
    if (mainFrame.getAttribute('data-ready') === '1') { cancelLoading(); return; }
    if (mainFrame.getAttribute('src')) return;   /* 이미 여는 중 */
    var tk = showLoading(loadingLabel('main', raw), 300);
    var fin = function () { mainFrame.setAttribute('data-ready', '1'); hideLoading(tk); };
    mainFrame.addEventListener('load', fin, { once: true });
    mainFrame.setAttribute('src', './index.html?app=1&embed=1');   /* v804 — 본 앱 안정 모드(중첩 블러·3D·과한 will-change 끔) */
    setTimeout(function () { if (mainFrame.getAttribute('data-ready') !== '1') fin(); }, 9000);
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var v = c.getAttribute('data-view');
      if (v === 'route') state.nationwide = false;   /* v805 — 경로 지도 칩을 누르면 전국관제 대신 라이브 지도 */
      openView(v, { raw: '' }); noteActivity(); updateAuto();
      try { if (v === 'cctv') openGenuineCctv(''); } catch (eGcB) {}   /* v809 — 상단 도로 CCTV 칩 → 정품 4+1 실시간 CCTV */
    });
  });
  $('#homeBtn').addEventListener('click', function () { openView('home'); });
  /* ══ v810 — 상단 네이비 바 오른쪽 끝 [↻] 새로고침 ═════════════════════════
     · 오터치 방지: 1탭 → «확인»(주황) 2.6초 대기, 그 안에 2탭 → 실행
     · 실행: SW update/unregister + caches 전체 삭제 + location.replace(pathname?r=시각) 로 최신판 강제 로드 */
  var refreshState = { armed: 0, timer: 0, busy: false };
  function refreshDisarm() {
    clearTimeout(refreshState.timer); refreshState.timer = 0; refreshState.armed = 0;
    if (refreshBtn) {
      refreshBtn.classList.remove('is-arm');
      refreshBtn.innerHTML = '<span aria-hidden="true">↻</span>';
      refreshBtn.setAttribute('aria-label', '새로고침 — 최신 버전으로 다시 불러오기');
      refreshBtn.setAttribute('title', '새로고침');
    }
    try { window.__talkRefreshArmed = false; } catch (e0) {}
  }
  async function hardRefreshNow() {
    var info = { at: Date.now(), cachesBefore: [], cachesDeleted: [], swFound: 0, swUpdated: 0, swUnregistered: 0, url: '', errors: [] };
    try {
      if (window.caches && typeof caches.keys === 'function') {
        var ks = await caches.keys();
        info.cachesBefore = ks.slice();
        for (var i = 0; i < ks.length; i++) {
          try { var ok = await caches.delete(ks[i]); if (ok) info.cachesDeleted.push(ks[i]); } catch (eC) { info.errors.push('caches:' + ks[i]); }
        }
      }
    } catch (e1) { info.errors.push('caches'); }
    try {
      if (navigator.serviceWorker && typeof navigator.serviceWorker.getRegistrations === 'function') {
        var regs = await navigator.serviceWorker.getRegistrations();
        info.swFound = regs.length;
        for (var r = 0; r < regs.length; r++) {
          try { await regs[r].update(); info.swUpdated++; } catch (eU) {}
          try { await regs[r].unregister(); info.swUnregistered++; } catch (eR) {}
        }
      }
    } catch (e2) { info.errors.push('sw'); }
    try { info.url = location.pathname + '?r=' + Date.now(); } catch (e3) {}
    try { window.__talkRefreshInfo = info; } catch (e4) {}
    if (!window.__talkNoNav) {
      try { location.replace(info.url); } catch (e5) { try { location.reload(); } catch (e6) {} }
    }
    return info;
  }
  function onRefreshTap(e) {
    if (e) { try { e.preventDefault(); } catch (e0) {} try { e.stopPropagation(); } catch (e1) {} }
    if (refreshState.busy) return;
    if (!refreshState.armed) {
      refreshState.armed = 1;
      try { window.__talkRefreshArmed = true; } catch (e2) {}
      if (refreshBtn) {
        refreshBtn.classList.add('is-arm');
        refreshBtn.textContent = '확인';
        refreshBtn.setAttribute('aria-label', '한 번 더 누르면 최신 버전으로 새로고침');
        refreshBtn.setAttribute('title', '한 번 더 누르면 최신 버전으로 새로고침');
      }
      clearTimeout(refreshState.timer);
      refreshState.timer = setTimeout(function () { if (refreshState.armed && !refreshState.busy) refreshDisarm(); }, 2600);
      return;
    }
    refreshDisarm();
    refreshState.busy = true;
    try { window.__talkRefreshRun = (window.__talkRefreshRun || 0) + 1; } catch (e3) {}
    hardRefreshNow().then(function () { refreshState.busy = false; }, function () { refreshState.busy = false; });
  }
  if (refreshBtn) refreshBtn.addEventListener('click', onRefreshTap);
  $$('.tr-tile').forEach(function (t) {
    t.addEventListener('click', function () { openView(t.getAttribute('data-goto'), { raw: '' }); });
  });

  /* ══ 4. 도로 CCTV (실제 Worker /api/cctv + HLS 재생) — v803 ═════════════
     · 기본 6분할(2×3)이 위 패널 남은 높이를 정확히 꽉 채운다(잘림 0) · 제목은 영상 밖 캡션 바
     · 1칸 확대: 위 = 고른 1개 크게 · 아래 = 나머지 5개 컴팩트 스트립(눌러서 교체 · [전체 6] 또는 큰 화면 다시 톡 → 6분할)
     · 안 열린 칸: 은은한 스피너 + "불러오는 중..." · 실패/시간초과 때 같은 카메라 자동 재시도 2회 뒤 다음 카메라로 */
  var cctvState = { doc: null, pos: null, rendered: false, hls: [], loading: false, focus: -1 };
  var CCTV_RETRY_MAX = 2;        /* 같은 카메라 자동 재시도 횟수 (총 3번 시도) */
  var CCTV_TRY_TIMEOUT = 8000;   /* 한 번 시도에 기다려 주는 시간(ms) */

  function getPos(allowPrompt) {
    return new Promise(function (resolve) {
      var done = false;
      function fin(p) { if (!done) { done = true; resolve(p); } }
      function fallback() { fin({ lat: DEFAULT_LOC.lat, lng: DEFAULT_LOC.lng, name: DEFAULT_LOC.name }); }
      try {
        if (!navigator.geolocation || !navigator.permissions || !navigator.permissions.query) { fallback(); return; }
        navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
          if (!st || st.state !== 'granted') { fallback(); return; }
          navigator.geolocation.getCurrentPosition(function (p) {
            fin({ lat: p.coords.latitude, lng: p.coords.longitude, name: '내 위치 주변' });
          }, fallback, { timeout: 1800, maximumAge: 300000 });
          setTimeout(fallback, 2200);
        }).catch(fallback);
      } catch (e) { fallback(); }
    });
  }

  /* v808 — 위치 조회 전/실패에도 기본 좌표(37.3345, 126.8636) 또는 마지막 좌표로 즉시 조회해 빈 화면 방지 */
  var CCTV_POS_KEY = 'rk_cctv_pos_v1';
  function cctvRememberPos(p) {
    if (!p || !isFinite(p.lat) || !isFinite(p.lng)) return;
    cctvState.lastPos = { lat: Number(p.lat), lng: Number(p.lng), name: p.name || '' };
    try { localStorage.setItem(CCTV_POS_KEY, JSON.stringify(cctvState.lastPos)); } catch (e) {}
  }
  function cctvFallbackPos() {
    var p = cctvState.lastPos ? cctvState.lastPos : (cctvState.pos && cctvState.pos.lat != null ? cctvState.pos : null);
    if (!p) { try { var j = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(CCTV_POS_KEY)) || 'null'); if (j && isFinite(j.lat) && isFinite(j.lng)) p = j; } catch (e) {} }
    if (p && isFinite(p.lat) && isFinite(p.lng) && Math.abs(p.lat) > 0.001 && Math.abs(p.lng) > 0.001) return { lat: Number(p.lat), lng: Number(p.lng), name: p.name || DEFAULT_LOC.name };
    return { lat: DEFAULT_LOC.lat, lng: DEFAULT_LOC.lng, name: DEFAULT_LOC.name };
  }
  function cctvFetchAt(pos, limit) {
    var url = W + '/api/cctv?lat=' + Number(pos.lat).toFixed(5) + '&lng=' + Number(pos.lng).toFixed(5) + '&radiusKm=15&limit=' + (limit || 12);
    return fetchJSON(url, { method: 'GET' }, 18000).catch(function () { return null; });
  }
  /* v813b — 마지막 성공 CCTV 목록 캐시(위치 미획득/지연·일시 실패 시 바로 라이브로 폴백) */
  var CCTV_LAST_DOC_KEY = 'rk_cctv_last_doc_v1';
  function cctvLastGoodDoc() {
    if (cctvState.lastGood && cctvState.lastGood.items && cctvState.lastGood.items.length) return cctvState.lastGood;
    try {
      var j = JSON.parse((typeof localStorage !== 'undefined' && localStorage.getItem(CCTV_LAST_DOC_KEY)) || 'null');
      if (j && j.items && j.items.length) { cctvState.lastGood = { ok: true, items: j.items }; return cctvState.lastGood; }
    } catch (e) {}
    return null;
  }
  function cctvRememberDoc(doc) {
    if (!doc || !doc.items || !doc.items.length) return;
    cctvState.lastGood = { ok: true, items: doc.items.slice(0, 12) };
    try { localStorage.setItem(CCTV_LAST_DOC_KEY, JSON.stringify(cctvState.lastGood)); } catch (e) {}
  }
  function fetchCctvDoc(force) {
    if (cctvState.doc && !force) return Promise.resolve(cctvState.doc);
    if (cctvState.loading && cctvState.loadingP) return cctvState.loadingP;
    cctvState.loading = true;
    var basePos = cctvFallbackPos();
    cctvState.pos = basePos;   /* 화면 좌표 표시는 즉시(기본/마지막 좌표) */
    var pBase = cctvFetchAt(basePos, 12);   /* 위치 조회를 기다리지 않고 즉시 조회 */
    var p = pBase.then(function (jBase) {
      var okBase = !!(jBase && jBase.ok && jBase.items && jBase.items.length);
      return getPos().then(function (pos) {
        var moved = pos && isFinite(pos.lat) && isFinite(pos.lng) && (Math.abs(pos.lat - basePos.lat) > 0.0006 || Math.abs(pos.lng - basePos.lng) > 0.0006);
        if (moved) {
          return cctvFetchAt(pos, 12).then(function (jReal) {
            if (jReal && jReal.ok && jReal.items && jReal.items.length) { cctvRememberPos(pos); cctvState.pos = pos; return jReal; }
            return okBase ? jBase : (jReal || jBase);
          });
        }
        if (okBase) { cctvRememberPos(basePos); return jBase; }
        return jBase || null;
      });
    }).then(function (j) {
      cctvState.loading = false; cctvState.loadingP = null;
      var good = !!(j && j.ok && j.items && j.items.length);
      if (good) {
        cctvState.doc = j;
        cctvState.docAt = Date.now();
        cctvRememberDoc(j);
        try { window.__talkCctvPos = cctvState.pos; } catch (eCp) {}
        return j;
      }
      /* v813b — 빈 목록·일시 실패는 캐시하지 않는다(다음 조회가 곧바로 재시도) · 마지막 성공 목록(캐시)으로 폴백 */
      cctvState.doc = null;
      var lg = cctvLastGoodDoc();
      try { window.__talkCctvPos = cctvState.pos; window.__talkCctvFallback = { at: Date.now(), cached: !!lg }; } catch (eCp2) {}
      return lg || { ok: false, items: [] };
    }).catch(function () {
      cctvState.loading = false; cctvState.loadingP = null;
      cctvState.doc = null;
      var lg2 = cctvLastGoodDoc();
      return lg2 || { ok: false, items: [] };
    });
    cctvState.loadingP = p;
    return p;
  }

  function destroyCardStream(card) {
    if (!card) return;
    if (card._cctvHls) { try { card._cctvHls.destroy(); } catch (e) {} card._cctvHls = null; }
    if (card._cctvTimer) { clearTimeout(card._cctvTimer); card._cctvTimer = 0; }
    if (card._cctvRetryTimer) { clearTimeout(card._cctvRetryTimer); card._cctvRetryTimer = 0; }
  }
  function destroyHls() {
    if (cctvGrid) $$('.tr-cctv-card', cctvGrid).forEach(destroyCardStream);
    cctvState.hls.forEach(function (h) { try { h.destroy(); } catch (e) {} });
    cctvState.hls = [];
  }

  function makeVideo() {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true;
    v.setAttribute('playsinline', ''); v.autoplay = true; v.preload = 'auto';
    return v;
  }

  function cctvLoadingUI(card, tx, dead) {
    if (!card) return;
    card.classList.add('is-loading');
    card.classList.toggle('is-dead', !!dead);
    var ltx = card.querySelector('.tr-cctv-loadtx');
    if (ltx) ltx.textContent = tx || '불러오는 중...';
  }
  function cctvReadyUI(card) {
    if (!card) return;
    card.classList.remove('is-loading', 'is-dead');
    var ltx = card.querySelector('.tr-cctv-loadtx');
    if (ltx) ltx.textContent = '불러오는 중...';
  }

  /* 카드 한 칸에 스트림 연결 — 실패·8초 시간초과면 같은 카메라를 2번까지 다시 시도한 뒤 다음 카메라로 교체 */
  function startCctvStream(card, it) {
    if (!card || !card.parentNode || !it) return;
    destroyCardStream(card);
    var media = card.querySelector('.tr-cctv-media');
    if (!media) return;
    var old = media.querySelector('video,img');
    var v = makeVideo();
    if (old) media.replaceChild(v, old); else media.insertBefore(v, media.firstChild);
    card._cctvIt = it;
    if (card._cctvTry == null) card._cctvTry = 0;
    var tryNo = card._cctvTry;
    cctvLoadingUI(card, tryNo > 0 ? '다시 연결 중... (' + (tryNo + 1) + '/' + (CCTV_RETRY_MAX + 1) + ')' : '불러오는 중...', false);

    var settled = false;
    function ok() {
      if (settled) return; settled = true;
      if (card._cctvTimer) { clearTimeout(card._cctvTimer); card._cctvTimer = 0; }
      card._cctvTry = 0;
      cctvReadyUI(card);
      try { window.__talkCctvLive = (window.__talkCctvLive || 0) + 1; } catch (eOk) {}
    }
    function fail() {
      if (settled) return; settled = true;
      destroyCardStream(card);
      if (!card.parentNode) return;
      if (card._cctvTry < CCTV_RETRY_MAX) {
        card._cctvTry++;
        cctvLoadingUI(card, '다시 연결 중... (' + (card._cctvTry + 1) + '/' + (CCTV_RETRY_MAX + 1) + ')', false);
        card._cctvRetryTimer = setTimeout(function () {
          card._cctvRetryTimer = 0;
          if (card.parentNode) startCctvStream(card, card._cctvIt);
        }, 600 + card._cctvTry * 300);
        return;
      }
      card._cctvTry = 0;
      swapCctvCard(card);
    }
    card._cctvTimer = setTimeout(function () {
      card._cctvTimer = 0;
      if (settled) return;
      var vv = media.querySelector('video');
      if (vv && vv.readyState >= 2 && !vv.error) { ok(); return; }
      fail();
    }, CCTV_TRY_TIMEOUT);

    if (it.kind === 'img') {
      var img = document.createElement('img');
      img.className = 'tr-cctv-img'; img.alt = it.name || 'CCTV';
      img.src = it.stream + (it.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
      img.onload = ok; img.onerror = fail;
      if (v.parentNode) v.parentNode.replaceChild(img, v);
      return;
    }
    v.addEventListener('loadeddata', ok, { once: true });
    v.addEventListener('playing', ok, { once: true });
    v.addEventListener('canplay', ok, { once: true });
    if (it.kind === 'hls' && window.Hls && window.Hls.isSupported()) {
      try {
        var h = new window.Hls({ enableWorker: true, capLevelToPlayerSize: true, lowLatencyMode: false,
          manifestLoadingTimeOut: 6000, levelLoadingTimeOut: 6000, fragLoadingTimeOut: 8000,
          manifestLoadingMaxRetry: 1, manifestLoadingRetryDelay: 400,
          levelLoadingMaxRetry: 1, levelLoadingRetryDelay: 400,
          fragLoadingMaxRetry: 1, fragLoadingRetryDelay: 500 });
        h.loadSource(it.stream); h.attachMedia(v);
        h.on(window.Hls.Events.ERROR, function (ev, data) {
          if (!data || !data.fatal) return;
          if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) { try { h.recoverMediaError(); return; } catch (eR) {} }
          fail();
        });
        card._cctvHls = h;
      } catch (e) { try { v.src = it.stream; } catch (e2) {} }
    } else {
      try { v.src = it.stream; } catch (e) {}
      v.addEventListener('error', fail, { once: true });
    }
    try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }

  function buildCctvCard(it, i) {
    var card = document.createElement('button');
    card.type = 'button'; card.className = 'tr-cctv-card is-loading'; card.setAttribute('data-idx', i);
    var media = document.createElement('span'); media.className = 'tr-cctv-media';
    var load = document.createElement('span'); load.className = 'tr-cctv-load';
    load.innerHTML = '<i class="tr-cctv-spin" aria-hidden="true"></i><span class="tr-cctv-loadtx">불러오는 중...</span>';
    media.appendChild(makeVideo()); media.appendChild(load);
    var cap = document.createElement('span'); cap.className = 'tr-cctv-cap';
    var nm = document.createElement('span'); nm.className = 'tr-cctv-name'; nm.textContent = it.name || '도로 CCTV';
    var d = document.createElement('span'); d.className = 'tr-cctv-d'; d.textContent = (it.distKm != null ? it.distKm : '') + 'km';
    cap.appendChild(nm); cap.appendChild(d);
    card.appendChild(media); card.appendChild(cap);
    card.addEventListener('click', function () { toggleCctvFocus(Number(card.getAttribute('data-idx'))); });
    cctvGrid.appendChild(card);
    startCctvStream(card, it);
    return card;
  }
  /* 연결이 끊기거나 403·504가 잦은 카메라는 목록의 다음 카메라로 조용히 바꿔 끼운다 */
  function swapCctvCard(card) {
    if (!card || !card.parentNode) return;
    if (cctvState.nextIdx < cctvState.all.length) {
      var it = cctvState.all[cctvState.nextIdx++];
      var nm = card.querySelector('.tr-cctv-name'); if (nm) nm.textContent = it.name || '도로 CCTV';
      var d = card.querySelector('.tr-cctv-d'); if (d) d.textContent = (it.distKm != null ? it.distKm : '') + 'km';
      card.classList.remove('is-dead');
      card._cctvTry = 0;
      startCctvStream(card, it);
    } else {
      card.classList.add('is-dead');
      cctvLoadingUI(card, '연결 지연', true);
      var nm2 = card.querySelector('.tr-cctv-name'); if (nm2) nm2.textContent = (nm2.textContent || 'CCTV') + ' · 연결 지연';
      var allDead = $$('.tr-cctv-card', cctvGrid).every(function (c) { return c.classList.contains('is-dead'); });
      if (allDead) {
        cctvNote.textContent = '국토부 ITS 영상 서버가 지금 응답이 느려요 · 잠시 뒤 [새로고침]을 눌러 주세요';
        cctvNote.classList.add('warn');
      }
    }
  }

  function setCctvFocusUI(i) {
    var cards = $$('.tr-cctv-card', cctvGrid);
    cctvState.focus = i;
    cctvGrid.classList.toggle('focus', i >= 0);
    cards.forEach(function (c) { c.classList.toggle('focused', i >= 0 && c.getAttribute('data-idx') === String(i)); });
    if (cctvAll6) cctvAll6.hidden = !(i >= 0);
    try { window.__talkCctvFocus = cctvState.focus; } catch (eF) {}
  }

  function renderCctv(j) {
    destroyHls();
    cctvGrid.innerHTML = '';
    setCctvFocusUI(-1);
    var all = (j && j.items ? j.items : []);
    var items = all.slice(0, 6);
    cctvState.all = all;
    cctvState.nextIdx = items.length;
    try { cctvGrid.style.setProperty('--cctv-rows', String(Math.max(1, Math.min(3, Math.ceil(items.length / 2))))); } catch (eR0) {}
    if (!items.length) {
      cctvGrid.innerHTML = '<div class="tr-cctv-empty">주변 도로 CCTV가 없어요. 잠시 뒤 [새로고침]을 눌러 주세요.</div>';
      cctvNote.textContent = '국토부 ITS 실시간 · 소리는 나오지 않아요';
      cctvState.rendered = true;
      syncHistory();
      return;
    }
    items.forEach(function (it, i) { buildCctvCard(it, i); });
    cctvSub.textContent = (cctvState.pos && cctvState.pos.name ? cctvState.pos.name + ' · ' : '') + items.length + '곳';
    cctvNote.textContent = '국토부 ITS 실시간 ' + items.length + '곳 · 카드를 톡 하면 크게 봐요 · 소리는 나오지 않아요';
    cctvNote.classList.remove('warn');
    cctvState.rendered = true;
    /* 7초가 지나도 한 대도 재생되지 않으면 — 국토부 ITS 서버 지연 안내 */
    clearTimeout(cctvState.watchTimer);
    cctvState.watchTimer = setTimeout(function () {
      if (state.view !== 'cctv') return;
      var vids = $$('video', cctvGrid);
      var live = vids.filter(function (v) { return v.readyState >= 2; }).length;
      if (vids.length && live === 0) {
        cctvNote.textContent = '국토부 ITS 영상 서버가 지금 응답이 느려요 · 잠시 뒤 [새로고침]을 눌러 주세요';
        cctvNote.classList.add('warn');
      }
    }, 7000);
    syncHistory();
  }

  /* 카드 톡 — 처음엔 1칸 확대(1+5) · 다른 썸네일 톡 = 큰 화면과 즉시 교체 · 큰 화면 다시 톡 = 6분할 복귀 */
  function toggleCctvFocus(i) {
    var cards = $$('.tr-cctv-card', cctvGrid);
    if (cctvState.focus === i) {
      setCctvFocusUI(-1);
      syncHistory();
      try { console.log('[talk] cctv focus off'); } catch (eF0) {}
      return;
    }
    var prev = cctvState.focus;
    setCctvFocusUI(i);
    if (cards[i]) { var v = cards[i].querySelector('video'); if (v) { try { v.play().catch(function () {}); } catch (e) {} } }
    try { cctvGrid.scrollTop = 0; } catch (e2) {}
    syncHistory();
    try { console.log('[talk] cctv focus ' + i + (prev >= 0 ? ' (swap)' : '')); } catch (e3) {}
  }
  if (cctvAll6) cctvAll6.addEventListener('click', function (e) {
    e.stopPropagation();
    if (cctvState.focus >= 0) { setCctvFocusUI(-1); syncHistory(); try { console.log('[talk] cctv all6'); } catch (eA6) {} }
  });

  function resumeVideos() {
    $$('video', cctvGrid).forEach(function (v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} });
  }

  function showCctvLoading() {
    cctvGrid.classList.remove('focus');
    cctvState.focus = -1;
    if (cctvAll6) cctvAll6.hidden = true;
    cctvGrid.innerHTML = '<div class="tr-cctv-loading">내 주변 도로 CCTV를 찾고 있어요…</div>';
  }

  function onShowCctv(opts) {
    if (cctvState.rendered) {
      cancelLoading(); resumeVideos();
      if (opts && opts.refresh) { refreshCctv(opts.raw); return; }
      /* v808 — 탭 복귀 시 목록이 비어 있거나 실패했으면 마지막/기본 좌표로 즉시 다시 조회 */
      var nowItems = (cctvState.doc && cctvState.doc.items) ? cctvState.doc.items : [];
      if (!nowItems.length) { refreshCctv((opts && opts.raw) || ''); }
      return;
    }
    var tk = showLoading(loadingLabel('cctv', opts && opts.raw), 360);
    showCctvLoading();
    var p = cctvState.doc ? Promise.resolve(cctvState.doc) : fetchCctvDoc();
    p.then(function (j) {
      if (!cctvState.doc && j) cctvState.doc = j;
      renderCctv(j);
      return waitCctvReady(2400);
    }).then(function () { hideLoading(tk); });
  }
  function refreshCctv(raw) {
    cctvState.rendered = false;
    var tk = showLoading(loadingLabel('cctv', raw), 360);
    showCctvLoading();
    fetchCctvDoc(true).then(function (j) { renderCctv(j); return waitCctvReady(2400); }).then(function () { hideLoading(tk); });
  }
  /* v808 — 탭(브라우저) 복귀 시 CCTV 화면이 비어 있으면 기본/마지막 좌표로 즉시 재조회 */
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (state.view === 'cctv' && (!cctvState.doc || !cctvState.doc.items || !cctvState.doc.items.length)) {
        try { refreshCctv(''); } catch (eCvz) {}
      }
      /* v810 — 화면 꺼짐 등으로 타이머가 멈춰 있던「듣고 있어요…」·녹음이 돌아왔을 때 15초 넘게 낡았으면 정리 */
      try {
        if (state.rec) {
          var nowV = Date.now();
          if ((!recState.heard && nowV - recState.startAt > 15000) || (recState.heard && nowV - recState.lastLoud > 3000) || (nowV - recState.startAt > (state.continuous ? 61000 : 23000))) {
            try { window.__talkListenStaleOnVisible = (window.__talkListenStaleOnVisible || 0) + 1; } catch (eVz0) {}
            stopRec(recState.heard ? 'silence' : 'nospeech');
          }
        } else if (userTypingEl && /듣고 있어요/.test(String(userTypingEl.textContent || ''))) {
          endRecListeningUI();
        }
      } catch (eVz1) {}
    });
  } catch (eCvz0) {}
  cctvRefresh.addEventListener('click', function (e) { e.stopPropagation(); refreshCctv(''); });

  /* ══ 5. 경로 지도 (Nominatim + OSRM + OSM 타일 직접 그리기) ═══════════ */
  /* v807b — STT 오인식: 출발·도착 맥락의 "윈치/윈주" → "원주" (작업·장비 맥락 "윈치 작업/써/장비"는 유지) */
  function fixPlaceNames(q) {
    var s = String(q == null ? '' : q);
    if (!s || !/(윈치|윈주)/.test(s)) return s;
    /* ① 출발지: "윈치/윈주에서" · "윈치/윈주부터" → "원주에서" */
    s = s.replace(/(^|[\s,.(])(?:윈치|윈주)\s*(?=에서|부터)/g, '$1원주');
    /* ② 도착지: "…에서/부터 [경유 …] 윈치/윈주까지" → "… 원주까지" */
    s = s.replace(/((?:에서|부터)\s*(?:경유\s+\S+\s*)?)(?:윈치|윈주)(?=\s*(?:까지|방면|쪽|으로|로\b|경로|지도|노선|요금|견적|거리|길\s*안내|길안내|길찾기))/g, '$1원주');
    /* ③ "윈치까지" 가 출발·도착·견적 맥락이면 원주 — 단 작업·장비 맥락은 유지 */
    if (/(까지|경로|지도|노선|길\s*안내|길안내|길찾기|거리|견적|요금|견인)/.test(s)) {
      s = s.replace(/(윈치|윈주)(?=\s*까지)/g, function (m, p, off, str) {
        var before = str.slice(Math.max(0, off - 8), off);
        if (/(작업|써|쓰|사용|장비|로프|줄|와이어|드럼|인양|당기|끌|구난|호출)\s*$/.test(before)) return m;
        return '원주';
      });
    }
    return s.replace(/\s+/g, ' ').trim();
  }
  function parseRoute(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    /* STT 오인식 보정: 명송/메송 → 매송 · 윈치/윈주 → 원주 */
    s = s.replace(/명송\s*아이씨|명송\s*IC/gi, '매송IC').replace(/메송\s*아이씨|메송\s*IC/gi, '매송IC');
    s = fixPlaceNames(s);
    /* v807i — 뒤에 붙은 명령 꼬리 반복 제거: “... 경로 화면 보여줘” · “...까지 경로가 안 보여 화면에” */
    for (var z = 0; z < 6; z++) {
      var s2 = s.replace(/\s*(화면|창|지도|경로|안내해\s*줘|안내해|알려\s*줘|찾아\s*줘|보여\s*줘|보여|열어\s*줘|열어|띄워\s*줘|띄워|켜\s*줘|켜|다시|좀|줘|요)$/g, '').trim();
      s2 = s2.replace(/\s*(경로|지도)\s*(?:가|이)?\s*(?:안\s*보여|안\s*보여요|안\s*보임|안\s*보이네|안\s*보여\s*화면에|안\s*떠|안\s*나와|안\s*나오)$/g, '').trim();
      if (s2 === s) break;
      s = s2;
    }
    /* v807i — 경유지 추출: “매송 경유” · “매송을 경유해서” · “원주 경유” */
    var via = '';
    var vm = s.match(/(?:^|\s)([^\s]+?)\s*(?:을|를)?\s*경유(?:해서|하여|해|로|하는|한)?(?=\s|$|까지|에서|부터)/);
    if (vm) {
      via = vm[1];
      s = (s.slice(0, vm.index) + ' ' + s.slice(vm.index + vm[0].length)).replace(/\s+/g, ' ').trim();
    }
    s = s.replace(/(에서|부터)\s*경유\s*/g, '$1 ').replace(/\s+/g, ' ').trim();
    var from = '', to = '';
    var m = s.match(/(.+?)\s*(?:에서|부터)\s*(.+?)\s*까지/);
    if (m) { from = m[1]; to = m[2]; }
    else {
      var m2 = s.match(/(.+?)\s*까지\s*(?:가는\s*길|경로|거리|얼마나|몇\s*킬로|몇\s*k?m|요금)/i);
      if (m2) { from = '현재 위치'; to = m2[1]; }
      else if (via) {
        var m3 = s.match(/(.+?)\s*까지/);
        if (m3) { from = '현재 위치'; to = m3[1]; }
      }
    }
    if (!to) {
      if (via) return { from: '', to: '', via: via };
      return null;
    }
    from = from.replace(/^(레키야|레키|야)\s*/, '').trim();
    to = to.replace(/^(레키야|레키|야)\s*/, '').trim();
    var out = { from: from || '현재 위치', to: to };
    if (via) out.via = via;
    return out;
  }

  function haversineKm(a, b) {
    if (!a || !b) return 0;
    var R0 = 6371, p = Math.PI / 180;
    var dLa = (b.lat - a.lat) * p, dLn = (b.lng - a.lng) * p;
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * p) * Math.cos(b.lat * p) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R0 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  /* v814c ② — IC 이름 정확 매칭 사전 + 후보 필터 (양평IC → 조안IC 오매칭 수정)
     · OSM 에서 «양평IC» 는 공백 없는 검색이 0건이고 «양평 ic» 는 양평군 주소의 조안IC·양수IC교 등이 섞여 나온다.
       → 알려진 IC 는 실제 좌표 사전 우선 · 그 밖의 IC 는 «이름이 정확히 같은 motorway_junction»만 채택한다. */
  var IC_FIX = {
    '양평IC':    { lat: 37.5235127, lng: 127.4439099, label: '경기 양평군 옥천면 아신리' },
    '동양평IC':  { lat: 37.3995431, lng: 127.7495901, label: '경기 양평군 쌍학리' },
    '조안IC':    { lat: 37.5333773, lng: 127.3046098, label: '경기 남양주시 조안면' },
    '매송IC':    { lat: 37.2777355, lng: 126.8974570, label: '경기 화성시 매송면' },
    '비봉IC':    { lat: 37.2445116, lng: 126.8889023, label: '경기 화성시 비봉면' },
    '서안산IC':  { lat: 37.3524952, lng: 126.7976076, label: '경기 안산시 단원구' },
    '남안산IC':  { lat: 37.3330786, lng: 126.7522222, label: '경기 안산시 단원구' },
    '안산IC':    { lat: 37.3477153, lng: 126.8374298, label: '경기 안산시 상록구' },
    '향남IC':    { lat: 37.1289259, lng: 127.0003868, label: '경기 화성시 정남면' },
    /* v814c — 2026-11-27 «화성IC»→«화성남양IC» 명칭 변경(수도권제2순환 5번, OSM motorway_junction «화성 5» 실좌표) */
    '화성남양IC': { lat: 37.1882084, lng: 126.8119037, label: '경기 화성시 만세구 남양읍 신남리' },
    '남양IC':    { lat: 37.1882084, lng: 126.8119037, label: '경기 화성시 만세구 남양읍 신남리(화성남양IC)' },
    '화성IC':    { lat: 37.1882084, lng: 126.8119037, label: '경기 화성시 만세구 남양읍 신남리(화성남양IC)' }
  };
  function icNormKey(q) {
    var s = String(q || '').replace(/\s+/g, '').replace(/아이씨/gi, 'IC');
    if (!s) return '';
    s = s.replace(/나들목$/, 'IC').replace(/ic$/i, 'IC');
    return /IC$/.test(s) ? s : '';
  }
  function icBaseName(q) {
    var s = String(q || '').replace(/\s+/g, '').replace(/아이씨/gi, 'IC');
    return s.replace(/IC$/i, '').replace(/나들목$/, '');
  }
  function icTokenOk(nm, want) {
    var a = String(nm || '').replace(/\s+/g, '').replace(/하차전용$/, '');
    var w = String(want || '').replace(/\s+/g, '');
    if (!a || !w) return false;
    if (a === w || a === w + 'IC' || a === w + '나들목') return true;
    /* “비봉IC 입구” 처럼 입구·교차로 표기만 붙은 같은 이름은 허용 — 다른 IC 이름(조안IC·양수IC교)은 불허 */
    if (a === w + 'IC입구' || a === w + 'IC교차로') return true;
    return false;
  }
  /* v814 — Nominatim 결과를 «출발지(또는 현재 좌표)에서 가까운 순 + 행정구역(면·읍·동·IC·휴게소) 우선 ·
     산봉우리(natural=peak) 후순위»로 고른다 → 매송→비봉 이 북한산 비봉(55km)이 아니라 화성 비봉면(~6km)으로 */
  function fetchNominatim(qq, origin, icMode) {
    var u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=ko&countrycodes=kr&q=' + encodeURIComponent(qq);
    if (origin && origin.lat != null && origin.lng != null && isFinite(Number(origin.lat)) && isFinite(Number(origin.lng))) {
      var dLat = 0.9, dLng = 1.1;
      var vb = (Number(origin.lng) - dLng).toFixed(3) + ',' + (Number(origin.lat) + dLat).toFixed(3) + ',' + (Number(origin.lng) + dLng).toFixed(3) + ',' + (Number(origin.lat) - dLat).toFixed(3);
      u += '&viewbox=' + encodeURIComponent(vb) + '&bounded=0';
    }
    return fetch(u, { headers: { 'Accept': 'application/json' } }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (arr) {
      if (!arr || !arr.length) return null;
      var best = null, bestScore = 1e9, i;
      var wantIc = icMode ? icBaseName(qq) : '';
      for (i = 0; i < arr.length; i++) {
        var b = arr[i];
        var lat = parseFloat(b.lat), lng = parseFloat(b.lon != null ? b.lon : b.lng);
        if (!isFinite(lat) || !isFinite(lng)) continue;
        var nm = String(b.display_name || qq).split(',')[0].trim().replace(/\s*하차전용$/, '') || qq;
        var cls = String(b.class || b.category || ''), typ = String(b.type || '');
        var dn = String(b.display_name || '');
        var score = origin ? haversineKm({ lat: Number(origin.lat), lng: Number(origin.lng) }, { lat: lat, lng: lng }) : 0;
        /* v814c ② — IC 요청: 이름이 정확히 같은 IC(교차로·motorway_junction)만 — 조안IC·양수IC교·휴게소 등은 제외 */
        if (icMode) {
          if (!icTokenOk(nm, wantIc)) continue;
          if (!(cls === 'highway' || cls === 'junction' || /IC|나들목|motorway/i.test(nm + ' ' + typ))) continue;
          score -= (typ === 'motorway_junction' ? 6 : 2);
        } else {
          /* 산봉우리·자연지형은 같은 이름의 동네·면·IC보다 뒤로 (×90km 벌점) */
          if (cls === 'natural' || /^(peak|mountain|volcano|hill|ridge)$/.test(typ)) score += 90;
          if (/(^|\s)[가-힣]+(면|읍|동)(\s|,|$)/.test(dn) || /(IC|JC|휴게소|나들목|톨게이트|교차로|사거리)/.test(dn)) score -= 4;
        }
        if (score < bestScore) {
          bestScore = score;
          best = { lat: lat, lng: lng, name: nm || qq, _score: Math.round(score * 10) / 10, _cls: cls, _type: typ };
        }
      }
      if (icMode) {
        if (!best) return null;
        best.name = wantIc + 'IC';
        best._ic = true;
      }
      if (!best) return null;
      return best;
    }).catch(function () { return null; });
  }
  function geocodePlace(q, origin) {
    var clean = String(q || '').replace(/\s+/g, ' ').trim();
    if (!clean) return Promise.resolve(null);
    if (/^(현재\s*위치|내\s*위치|여기|현위치)$/.test(clean)) {
      return getPos().then(function (p) { return { lat: p.lat, lng: p.lng, name: '현재 위치' }; });
    }
    /* v814c ② — IC 요청이면 이름 사전(양평IC 등) 우선 → 없으면 정확 이름 IC 만 검색 */
    var icKey = icNormKey(clean);
    if (icKey && IC_FIX[icKey]) {
      var f = IC_FIX[icKey];
      return Promise.resolve({ lat: f.lat, lng: f.lng, name: icKey, _ic: true, _label: f.label });
    }
    if (icKey) {
      var baseIc = icBaseName(clean);
      var icTries = [baseIc + ' 나들목', baseIc + ' IC', baseIc + 'IC', baseIc];
      var icChain = Promise.resolve(null);
      icTries.forEach(function (qq) {
        icChain = icChain.then(function (found) { return found || fetchNominatim(qq, origin || null, true); });
      });
      return icChain;
    }
    /* v807i — “목감 사거리”처럼 띄어쓴 지명은 Nominatim 이 못 찾는다: 붙여쓰기 변형까지 시도 */
    var noSp = clean.replace(/\s+/g, '');
    var tries = [clean, noSp,
      clean.replace(/\s*(?:IC|나들목|톨게이트)\s*/ig, ' ').trim(),
      clean.replace(/\s*(?:IC|나들목|톨게이트)\s*/ig, '').trim(),
      noSp + ' 대한민국', clean + ' 대한민국'];
    var uniq = tries.filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    var chain = Promise.resolve(null);
    uniq.forEach(function (qq) {
      chain = chain.then(function (found) { return found || fetchNominatim(qq, origin || null); });
    });
    return chain;
  }
  function computeRoute(from, to, via) {
    /* v814 — 출발지를 먼저 찾고, 그 좌표를 기준(가까운 순 · 동네·IC 우선 · 산봉우리 후순위)으로 도착·경유지를 고른다 */
    return geocodePlace(from, null).then(function (o) {
      if (!o) return { ok: false, error: 'geocode', o: o, d: null, via: null };
      var jobs = [geocodePlace(to, o)];
      if (via) jobs.push(geocodePlace(via, o));
      return Promise.all(jobs).then(function (pair) {
        var d = pair[0], v = via ? pair[1] : null;
        if (!d || (via && !v)) return { ok: false, error: 'geocode', o: o, d: d, via: v };
        var pts = [o.lng + ',' + o.lat];
        if (v) pts.push(v.lng + ',' + v.lat);
        pts.push(d.lng + ',' + d.lat);
        var u = 'https://router.project-osrm.org/route/v1/driving/' + pts.join(';') + '?overview=full&geometries=geojson&alternatives=false&steps=false';
        return fetch(u).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.routes && j.routes[0]) {
            var rt = j.routes[0];
            return { ok: true, o: o, d: d, via: v || null, km: Math.round(rt.distance / 100) / 10, min: Math.round((rt.duration || 0) / 60), coords: (rt.geometry && rt.geometry.coordinates) || [] };
          }
          return { ok: false, error: 'route', o: o, d: d, via: v || null };
        }).catch(function () { return { ok: false, error: 'route', o: o, d: d, via: v || null }; });
      });
    });
  }

  function mercX(lng, world) { return (lng + 180) / 360 * world; }
  /* v807c ④ — 지도 타일 흰 줄(틈새) 제거: 타일을 258px(+1px 겹침)로 그리고 left/top 을 -1px·소수점 그대로 둔다 */
  function mapTileHtml(tx, ty, wx, z, left, top) {
    var lx = tx * 256 - left - 1, ly = ty * 256 - top - 1;
    return '<img class="tr-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + lx.toFixed(2) + 'px;top:' + ly.toFixed(2) + 'px">';
  }
  function mercY(lat, world) {
    var s = Math.sin(lat * Math.PI / 180);
    s = Math.max(-0.9999, Math.min(0.9999, s));
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
  }

  function drawRouteMap() {
    var R = state.route;
    if (!R || !R.coords || !R.coords.length) return;
    var host = routeMap;
    var Wd = host.clientWidth, Ht = host.clientHeight;
    if (Wd < 40 || Ht < 40) return;
    var coords = R.coords;
    var minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    coords.forEach(function (c) {
      var lng = c[0], lat = c[1];
      if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng; if (lng > maxLng) maxLng = lng;
    });
    minLat = Math.min(minLat, R.o.lat, R.d.lat); maxLat = Math.max(maxLat, R.o.lat, R.d.lat);
    minLng = Math.min(minLng, R.o.lng, R.d.lng); maxLng = Math.max(maxLng, R.o.lng, R.d.lng);
    var padX = (maxLng - minLng) * 0.12 + 0.004, padY = (maxLat - minLat) * 0.12 + 0.004;
    minLng -= padX; maxLng += padX; minLat -= padY; maxLat += padY;

    /* v814 — fitBounds 여유 패딩: paddingTopLeft [44, 52] · paddingBottomRight [44, 48] → 위쪽 빨간 «도착» 라벨 잘림 0 */
    var PADL = 44, PADR = 44, PADT = 52, PADB = 48;
    var z = 15, world = 256 * Math.pow(2, z);
    for (; z >= 6; z--) {
      world = 256 * Math.pow(2, z);
      var spanX = mercX(maxLng, world) - mercX(minLng, world);
      var spanY = mercY(minLat, world) - mercY(maxLat, world);
      if (spanX <= Math.max(40, Wd - PADL - PADR) && spanY <= Math.max(40, Ht - PADT - PADB)) break;
    }
    if (z < 6) z = 6;
    world = 256 * Math.pow(2, z);
    var x0w = mercX(minLng, world), x1w = mercX(maxLng, world), y0w = mercY(maxLat, world), y1w = mercY(minLat, world);
    var extraX = Math.max(0, (Wd - PADL - PADR) - (x1w - x0w));
    var extraY = Math.max(0, (Ht - PADT - PADB) - (y1w - y0w));
    var left = x0w - PADL - extraX / 2, top = y0w - PADT - extraY / 2;
    var cx = left + Wd / 2, cy = top + Ht / 2;
    /* v809 — 핀치·+/−·드래그로 움직인 경로 지도 시점(있으면 자동 맞춤 대신 그 시점 그대로) */
    try {
      state.routeFit = { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2, z: z, pad: { l: PADL, t: PADT, r: PADR, b: PADB } };
      if (state.routeView) {
        z = Math.max(6, Math.min(17, Math.round(state.routeView.z || z)));
        world = 256 * Math.pow(2, z);
        cx = mercX(state.routeView.lng, world);
        cy = mercY(state.routeView.lat, world);
        left = cx - Wd / 2; top = cy - Ht / 2;
      }
    } catch (eRv0) {}
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + Wd) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Ht) / 256);
    var n = Math.pow(2, z);

    var html = '<div class="tr-map-inner">';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += mapTileHtml(tx, ty, wx, z, left, top);
      }
    }
    var pts = coords.map(function (c) {
      return [(mercX(c[0], world) - left).toFixed(1), (mercY(c[1], world) - top).toFixed(1)];
    });
    var dPath = 'M' + pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' L');
    var ox = mercX(R.o.lng, world) - left, oy = mercY(R.o.lat, world) - top;
    var dx = mercX(R.d.lng, world) - left, dy = mercY(R.d.lat, world) - top;
    html += '<svg width="' + Wd + '" height="' + Ht + '" viewBox="0 0 ' + Wd + ' ' + Ht + '">';
    html += '<path d="' + dPath + '" fill="none" stroke="rgba(255,255,255,.92)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
    html += '<path d="' + dPath + '" fill="none" stroke="#2563eb" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    /* v813d — 출발·경유·도착 모두 동그란 파란 «레키 핀» 1규칙으로 통일(빨간 기본 핀 0)
       v814 — 출발 = 파란 링(출발 라벨) · 도착 = 빨간 링(도착 라벨) · 핀 톡 → 이름·거리/시간 미니 팝업 */
    html += '</svg>';
    html += '<span class="tr-map-pin start" data-rp="o" role="button" tabindex="0" aria-label="출발 ' + esc(R.o.name) + ' — 톡하면 정보" style="left:' + ox.toFixed(1) + 'px;top:' + oy.toFixed(1) + 'px"><img src="' + REKKI_PIN_IMG + '" alt=""></span>';
    html += '<span class="tr-map-pin end" data-rp="d" role="button" tabindex="0" aria-label="도착 ' + esc(R.d.name) + ' — 톡하면 정보" style="left:' + dx.toFixed(1) + 'px;top:' + dy.toFixed(1) + 'px"><img src="' + REKKI_PIN_IMG + '" alt=""></span>';
    if (R.via) {
      var vx = mercX(R.via.lng, world) - left, vy = mercY(R.via.lat, world) - top;
      html += '<span class="tr-map-pin via" data-rp="via" role="button" tabindex="0" aria-label="경유 ' + esc(R.via.name) + ' — 톡하면 정보" style="left:' + vx.toFixed(1) + 'px;top:' + vy.toFixed(1) + 'px"><img src="' + REKKI_PIN_IMG + '" alt=""></span>';
      html += '<span class="tr-map-tag tr-map-tag-pin tr-map-tag-via' + (vy < 82 ? ' low' : '') + '" style="left:' + vx.toFixed(0) + 'px;top:' + vy.toFixed(0) + 'px"><i class="tr-map-role via">경유</i>' + esc(R.via.name) + '</span>';
    }
    html += '<span class="tr-map-tag tr-map-tag-pin' + (oy < 82 ? ' low' : '') + '" style="left:' + ox.toFixed(0) + 'px;top:' + oy.toFixed(0) + 'px"><i class="tr-map-role start">출발</i>' + esc(R.o.name) + '</span>';
    html += '<span class="tr-map-tag end tr-map-tag-pin' + (dy < 82 ? ' low' : '') + '" style="left:' + dx.toFixed(0) + 'px;top:' + dy.toFixed(0) + 'px"><i class="tr-map-role end">도착</i>' + esc(R.d.name) + '</span>';
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
    closeRoutePinPop();
  }

  /* ── v814 — 경로 핀 톡 반응: 해당 지점 이름·예상 거리/시간·길안내 미니 팝업 ── */
  function closeRoutePinPop() {
    try { var old = routeMap && routeMap.querySelector('.tr-map-pop'); if (old && old.parentNode) old.parentNode.removeChild(old); } catch (e0) {}
  }
  function showRoutePinPop(kind) {
    var R = state.route; var host = routeMap; if (!R || !host) return;
    var pt = kind === 'o' ? R.o : (kind === 'd' ? R.d : R.via);
    if (!pt) return;
    var pin = host.querySelector('.tr-map-pin[data-rp="' + kind + '"]');
    var px = pin ? parseFloat(pin.style.left) || 0 : (host.clientWidth || 360) / 2;
    var py = pin ? parseFloat(pin.style.top) || 0 : (host.clientHeight || 220) / 2;
    closeRoutePinPop();
    var roleTxt = kind === 'o' ? '출발' : (kind === 'd' ? '도착' : '경유');
    var roleCls = kind === 'o' ? 'start' : (kind === 'd' ? 'end' : 'via');
    var meta = '';
    if (kind === 'o') meta = R.d.name + '까지 약 ' + R.km + 'km · 약 ' + R.min + '분';
    else if (kind === 'd') meta = R.o.name + '에서 약 ' + R.km + 'km · 약 ' + R.min + '분';
    else meta = R.o.name + ' → ' + R.d.name + ' 경유 · 약 ' + R.km + 'km · 약 ' + R.min + '분';
    var pop = document.createElement('div');
    pop.className = 'tr-map-pop' + (py < 120 ? ' low' : '');
    pop.id = 'routePinPop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', roleTxt + ' 지점 정보');
    pop.style.left = Math.max(84, Math.min((host.clientWidth || 360) - 84, px)) + 'px';
    pop.style.top = Math.max(8, py) + 'px';
    pop.innerHTML = '<button type="button" class="tp-x" aria-label="닫기">✕</button>'
      + '<b><span class="tp-role ' + roleCls + '">' + roleTxt + '</span>' + esc(pt.name) + '</b>'
      + '<span class="tp-meta">' + esc(meta) + '</span>'
      + '<div class="tp-acts"><a class="tp-act" target="_blank" rel="noopener" href="' + naverDirUrl(R) + '">네이버 길안내</a>'
      + '<a class="tp-act" target="_blank" rel="noopener" href="' + tmapUrl(R) + '">티맵 길안내</a></div>';
    pop.addEventListener('click', function (e) {
      e.stopPropagation();
      var t = e.target; if (t && t.closest && t.closest('.tp-x')) { closeRoutePinPop(); }
    });
    host.appendChild(pop);
    try { window.__talkRoutePinPop = { kind: kind, role: roleTxt, name: pt.name, meta: meta, at: Date.now() }; } catch (e1) {}
  }
  function bindRoutePinPop() {
    if (!routeMap || routeMap.__rk814pin) return;
    routeMap.__rk814pin = 1;
    routeMap.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var pin = t.closest('.tr-map-pin[data-rp]');
      if (pin) {
        e.preventDefault(); e.stopPropagation();
        var kind = pin.getAttribute('data-rp');
        var cur = routeMap.querySelector('#routePinPop');
        if (cur && window.__talkRoutePinPop && window.__talkRoutePinPop.kind === kind) { closeRoutePinPop(); return; }
        showRoutePinPop(kind);
        return;
      }
      if (!t.closest('.tr-map-pop')) closeRoutePinPop();
    });
    routeMap.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var pin = e.target && e.target.closest ? e.target.closest('.tr-map-pin[data-rp]') : null;
      if (!pin) return;
      e.preventDefault(); showRoutePinPop(pin.getAttribute('data-rp'));
    });
  }

  /* ── v814 — 거리계산 답변 박스 = 경로 지도 상단 요약 바(#routeSum) 통합 탭 박스 ──
     · 최신 «적용순» 최대 3건 (4번째부터 가장 오래된 것 자동 삭제 · 삭제 확인 팝업 0)
     · 맨 앞 ● 완료 불빛 점(8px · opacity 만 깜빡는 GPU 경량 · backdrop-filter none)
     · 칩 톡 → 해당 경로 전환 + 최신 적용순으로 올림 · 우측 [요금표] → 거리(km) 표준 요금표 1터치 연동 */
  var routeHist = [];
  function routeHistFind(key) {
    for (var i = 0; i < routeHist.length; i++) if (routeHist[i].key === key) return routeHist[i];
    return null;
  }
  function routeSubText(R) { return R.o.name + ' → ' + (R.via ? R.via.name + ' 경유 → ' : '') + R.d.name; }
  function routeShow(R, opts) {
    opts = opts || {};
    if (!R) return;
    state.route = R; state.routeView = null; state.routeFit = null;
    if (routeSub) routeSub.textContent = routeSubText(R);
    if (routeInput) routeInput.value = R.o.name + '에서 ' + R.d.name + '까지';
    if (routeLinks) routeLinks.innerHTML = '<a class="nv" target="_blank" rel="noopener" href="' + naverDirUrl(R) + '">네이버 지도에서 보기</a>'
      + '<a class="tm" target="_blank" rel="noopener" href="' + tmapUrl(R) + '">티맵으로 길안내</a>';
    try { bindRoutePinPop(); } catch (eBp) {}
    try { drawRouteMap(); } catch (eDr) {}
    try { window.__talkRouteActive = { key: R.key, km: R.km, min: R.min, at: Date.now() }; } catch (eAc) {}
    if (!opts.keepSum) renderRouteSum();
  }
  function routeHistPush(R) {
    if (!R || !R.ok) return;
    routeHist = routeHist.filter(function (x) { return x.key !== R.key; });
    routeHist.push(R);
    while (routeHist.length > 3) routeHist.shift();
    renderRouteSum();
    try { window.__talkRouteHist = routeHist.map(function (x) { return { key: x.key, km: x.km, min: x.min, o: x.o.name, d: x.d.name }; }); } catch (e0) {}
  }
  function routeHistActivate(R) {
    if (!R) return;
    routeHist = routeHist.filter(function (x) { return x.key !== R.key; });
    routeHist.push(R);
    if (routeSum) routeSum.hidden = false;
    routeShow(R);
    try { window.__talkRouteSwitch = { key: R.key, at: Date.now() }; } catch (e0) {}
  }
  function routeApplyFee(R) {
    if (!R) return;
    /* 최신 적용순으로 올림 */
    routeHist = routeHist.filter(function (x) { return x.key !== R.key; });
    routeHist.push(R);
    try {
      if (R.o && R.o.name) { ds.towFrom = R.o.name; }
      if (R.d && R.d.name) { ds.towTo = R.d.name; }
      if (R.via && R.via.name) { ds.via = R.via.name; }
    } catch (e1) {}
    try { if (typeof openDocSet === 'function') openDocSet('fee'); } catch (e2) {}
    var applyKm = function () {
      try { if (typeof dsSetKm === 'function') dsSetKm(R.km); } catch (e3) {}
      try { if (typeof dsSync === 'function') dsSync(); } catch (e4) {}
    };
    applyKm(); setTimeout(applyKm, 60);
    renderRouteSum();
    try { window.__talkRouteFee = { key: R.key, km: R.km, at: Date.now(), feeOn: !!document.getElementById('dsWrap') && !document.getElementById('dsWrap').hidden }; } catch (e5) {}
  }
  function renderRouteSum() {
    var el = routeSum; if (!el) return;
    if (!routeHist.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    var active = state.route && state.route.key;
    var h = '<div class="rs-head"><i class="rs-dot" aria-hidden="true"></i><b class="rs-tx">경로 완료</b><span class="rs-sub">최근 ' + routeHist.length + '건 · 최신 적용순</span></div>'
      + '<div class="rs-tabs" role="tablist" aria-label="최근 거리계산 경로 — 탭하면 그 경로로 전환">';
    routeHist.forEach(function (R) {
      var on = R.key === active;
      h += '<div class="rs-chip' + (on ? ' on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-rskey="' + esc(R.key) + '" tabindex="0">'
        + '<span class="rs-route"><em class="rs-role start">출발</em>' + esc(R.o.name) + '<i>→</i><em class="rs-role end">도착</em>' + esc(R.d.name) + '</span>'
        + '<span class="rs-meta">약 <b>' + R.km + 'km</b> · 약 <b>' + R.min + '분</b></span>'
        + '<button type="button" class="rs-fee" data-rsfee="' + esc(R.key) + '" aria-label="이 거리 ' + R.km + 'km 를 표준 요금표에 넣기">요금표</button>'
        + '</div>';
    });
    h += '</div>';
    el.innerHTML = h;
    try { window.__talkRouteSum = { n: routeHist.length, active: active || '', keys: routeHist.map(function (x) { return x.key; }) }; } catch (e0) {}
  }
  function bindRouteSum() {
    if (!routeSum || routeSum.__rk814sum) return;
    routeSum.__rk814sum = 1;
    routeSum.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var fee = t.closest('[data-rsfee]');
      if (fee) { e.preventDefault(); e.stopPropagation(); var R0 = routeHistFind(fee.getAttribute('data-rsfee')); if (R0) routeApplyFee(R0); return; }
      var ch = t.closest('.rs-chip');
      if (ch) { e.preventDefault(); var R1 = routeHistFind(ch.getAttribute('data-rskey')); if (R1) routeHistActivate(R1); }
    });
    routeSum.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var ch = e.target && e.target.closest ? e.target.closest('.rs-chip') : null;
      if (!ch) return;
      e.preventDefault();
      var R1 = routeHistFind(ch.getAttribute('data-rskey')); if (R1) routeHistActivate(R1);
    });
  }

  function naverDirUrl(R) {
    return 'https://map.naver.com/v5/directions/' + encodeURIComponent(R.o.lng + ',' + R.o.lat + ',' + R.o.name) + '/' + encodeURIComponent(R.d.lng + ',' + R.d.lat + ',' + R.d.name) + '/-/car';
  }
  function tmapUrl(R) {
    return 'https://apis.openapi.sk.com/tmap/app/routes?appKey=&goalname=' + encodeURIComponent(R.d.name) + '&goalx=' + R.d.lng + '&goaly=' + R.d.lat;
  }

  function routeContextRoute() {
    /* v807i — 직전 경로 또는 대화 기록에서 출발·도착 맥락 찾기(경유지 “매송 경유” 이어 받기) */
    if (state.route && state.route.o && state.route.d) return { from: state.route.o.name, to: state.route.d.name };
    if (state.lastRouteParsed && state.lastRouteParsed.from && state.lastRouteParsed.to) return { from: state.lastRouteParsed.from, to: state.lastRouteParsed.to };
    for (var i = state.history.length - 1; i >= 0; i--) {
      var h = state.history[i];
      if (!h || h.role !== 'user') continue;
      var pr = parseRoute(String(h.content || ''));
      if (pr && pr.from && pr.to) return { from: pr.from, to: pr.to };
    }
    return null;
  }
  function runRouteFromText(text) {
    state.nationwide = false;   /* v804 — 실제 경로 찾기로 들어오면 전국 관제 지도 모드 해제 */
    state.cctvPins = false;     /* v807i — CCTV 핀 지도 모드 해제 */
    var parsed = parseRoute(text);
    if (parsed && !parsed.from && !parsed.to && parsed.via) {
      var baseR = routeContextRoute();
      if (baseR) parsed = { from: baseR.from, to: baseR.to, via: parsed.via };
    }
    if (!parsed) {
      cancelLoading();
      /* v805 — 상단 예시 자막 제거: 지도 탭은 즉시 라이브 지도(위치 중심) */
      state.routePromise = Promise.resolve(null);
      showRouteBaseMap();
      return state.routePromise;
    }
    /* v807i — 앞서 “매송 경유”만 말해 둔 경유지가 있으면 새 경로에 붙인다 */
    if (state.pendingVia && parsed.from && parsed.to && (parsed.from.indexOf(state.pendingVia) >= 0 || parsed.to.indexOf(state.pendingVia) >= 0)) state.pendingVia = '';
    if (!parsed.via && state.pendingVia && parsed.from && parsed.to) parsed.via = state.pendingVia;
    if (parsed.via && state.pendingVia && parsed.via === state.pendingVia) state.pendingVia = '';
    state.lastRouteParsed = { from: parsed.from, to: parsed.to, via: parsed.via || '' };
    var viaLabel = parsed.via ? (' ' + parsed.via + ' 경유') : '';
    var cmdNorm = parsed.from + '에서' + viaLabel + ' ' + parsed.to + '까지';
    state.lastRouteCmd = cmdNorm;
    var key = parsed.from + '>' + (parsed.via || '') + '>' + parsed.to;
    routeSub.textContent = parsed.from + ' → ' + (parsed.via ? parsed.via + ' 경유 → ' : '') + parsed.to;
    if (routeInput) routeInput.value = parsed.from + '에서 ' + parsed.to + '까지';
    if (state.route && state.route.key === key) { cancelLoading(); if (routeSum) routeSum.hidden = false; drawRouteMap(); state.routePromise = Promise.resolve(state.route); return state.routePromise; }
    var tk = showLoading(loadingLabel('route', text), 320);
    if (routeSum) {
      routeSum.hidden = false;
      if (routeHist.length) renderRouteSum();
      else routeSum.innerHTML = '<div class="rs-loading">경로를 확인하고 있어요…</div>';
    }
    routeMap.innerHTML = '<div class="tr-map-msg">경로를 찾는 중…</div>';
    routeLinks.innerHTML = '';
    state.routePromise = computeRoute(parsed.from, parsed.to, parsed.via || '').then(function (R) {
      if (!R.ok) {
        if (routeSum) {
          if (routeHist.length) renderRouteSum();
          else { routeSum.hidden = false; routeSum.innerHTML = '<div class="rs-loading err">' + (R.error === 'geocode' ? '출발지나 도착지 위치를 찾지 못했어요. 지명을 조금 더 정확히 말씀해 주세요.' : '경로를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.') + '</div>'; }
        }
        routeMap.innerHTML = '<div class="tr-map-msg">지도를 불러오지 못했어요</div>';
        hideLoading(tk);
        return R;
      }
      R.key = key; R.via = R.via || null;
      routeShow(R);
      routeHistPush(R);
      waitMapTiles(routeMap, 1600).then(function () { hideLoading(tk); });
      return R;
    });
    return state.routePromise;
  }
  /* v805 — 상단 중복 검색창(#routeForm) 제거: 하단 통합 입력창 1개로 검색 */
  routeDemo.addEventListener('click', function () { runRouteFromText('매송IC에서 천안IC까지'); });

  /* ══ v804 (steering) — “전국 관제 지도” 直通 (최우선) ══════════════════════════════
     “전국 관제” · “관제 지도” · “관제 화면” · “전국 지도” — 현재 유튜브 탭에 있어도 절대 유튜브 검색으로 가로채지 않고
     내장 지도(경로·지도 뷰)를 ‘전국 관제 지도’로 펼친다. */
  /* v809 #486 — “젆화걸기” 등 전화 빈번 오타 → 전화 */
  function fixTalkTypos(t) {
    var s = String(t == null ? '' : t);
    if (!s) return s;
    s = s.replace(/(^|[\s,.])[젆젇젅졀]화/g, '$1전화');
    s = s.replace(/(^|[\s,.])(?:전와|저나|져나|전하)(?=\s*(?:를)?\s*(?:걸|해|연결|줘|주세요|부탁|번호|하))/g, '$1전화');
    return s;
  }
  /* v809 #484 — “이전 화면으로 다시 돌아가.” → 잡담 이탈 대신 실제 이전 뷰 복귀 */
  function matchBackViewCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim().replace(/[.!?~]+$/, '');
    if (!s) return null;
    if (/(유튜브|유투브|youtube)/i.test(s)) return null;   /* #485 별도 처리 */
    var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    if (/(이전|전|앞|방금|아까|직전)(화면|창|페이지|뷰|것)?(으로|로|에|쪽|방향)?(다시|좀|한번|한번더|한번만)?(돌아가|돌아와|돌아가기|복귀|되돌아가|돌려줘|돌려|가줘)(줘|줘요|주세요|라)?$/.test(t)) return { kind: 'back' };
    if (/^(뒤로|뒤로가|뒤로가기|뒤로가줘|뒤로돌아가|뒤로돌아가기|되돌리기|백|백으로)(줘|줘요|주세요|가|가줘|해|해줘)?$/.test(t)) return { kind: 'back' };
    return null;
  }
  function goBackView() {
    /* 1) 열린 정품 오버레이(전국관제·CCTV·원링크·단톡방·노래방)가 있으면 그것부터 닫기 */
    try {
      if (talkExt && talkExt.length) {
        var top = talkExt[talkExt.length - 1];
        extCloseTop();
        try { window.__talkGoBackView = { via: 'ext', id: top.id, depth: hal.path.length }; } catch (eGb0) {}
        return 'ext';
      }
    } catch (eGb1) {}
    /* 2) talk 히스토리 한 단계 되돌리기(옆 칸·유리 폴더·서류 확대·다른 뷰까지 LIFO) */
    try {
      if (hal && hal.path && hal.path.length > 0) {
        var d0 = hal.path.length, seg0 = hal.path[hal.path.length - 1];
        try { window.__talkGoBackView = { via: 'history', depth: d0, seg: seg0 }; } catch (eGb2) {}
        if (/^v:/.test(seg0 || '') && state.view !== 'home') {
          /* 뷰 자체를 되돌리는 단계 — 열린 오버레이가 있으면 그건 popstate 가 처리하지만, 확실히 바로 복귀 */
        }
        history.back();
        return 'history';
      }
    } catch (eGb3) {}
    /* 3) 홈이 아니면 홈으로 */
    if (state.view !== 'home') { try { window.__talkGoBackView = { via: 'home', depth: 0 }; } catch (eGb4) {} openView('home', { raw: '' }); noteActivity(); updateAuto(); return 'home'; }
    return '';
  }
  /* v809 #485 — “유튜브 이전 화면으로 들어가” → 유튜브 검색 오분류 대신 유튜브 화면 복귀 */
  function matchYoutubeBackCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim().replace(/[.!?~]+$/, '');
    if (!s || !/(유튜브|유투브|youtube)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    if (/(이전|전|앞|방금|아까|직전|처음|메인|홈)(화면|창|페이지|뷰|상태)?(으로|로|에|쪽)?(다시|좀|한번)?(들어가|돌아가|돌아와|복귀|가줘|가|보여줘|열어줘|열어|틀어)(줘|줘요|주세요|라)?$/.test(t)) return { kind: 'ytback' };
    if (/^(유튜브|유투브)(메인|홈)(으로|로)?(들어가|돌아가|가)?(줘|줘요|주세요)?$/.test(t)) return { kind: 'ytback' };
    return null;
  }
  /* v811 — 정품 «레키 숏폼»(rk-shorts-v736) 말귀: 숏폼·쇼츠·틱톡·짧은 영상 → 유튜브 검색 폴백 대신 정품 모듈 직통 */
  function matchShortsCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(유튜브|유투브|youtube)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    if (!/(숏폼|쇼츠|틱톡|짧은영상|릴스)/.test(t)) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t) && !/(열어|보여|켜|틀어|띄)/.test(t)) return null;
    if (/(올려|올리기|올려줘|업로드|올릴|찍어서올)/.test(t)) return { upload: true };
    if (/(보여|열어|틀어|켜|보자|볼래|띄워|시작|해줘|줘|열|틀|보기)/.test(t) || /^(레키)?(숏폼|쇼츠|틱톡|짧은영상|릴스)(보여|열어|틀어|켜)?$/.test(t)) return { upload: false };
    return null;
  }
  /* v809 — 정품 모듈 직통 말귀(단톡방·원링크 출동 상황실·기사 관제·CCTV 4+1/녹화/카메라 지도) */
  function matchDirectModuleCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(유튜브|유투브|youtube)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    if (/(끄|꺼|닫|치워|숨겨|지워|정지|그만)/.test(t) && !/(열어|보여|켜|띄|들어)/.test(t)) return null;
    if (/(레키|렉키)?메신저/.test(t)) return { act: 'fn:rkMsgOpen', name: '레키 메신저', reply: '네! 레키 메신저를 열었어요. 공지 채널과 대화방·비밀방을 여기서 바로 볼 수 있어요.' };
    if (/(가족|우리)(모임방|모임|방|단톡방|톡방)/.test(t) || /^(모임방|단톡방|모임|단체톡|단체방|가족방)(열어|보여|들어가|켜|열|해|줘|보여줘|열어줘|들어가줘)?$/.test(t)) return { act: 'gate:grp', name: '가족·모임방', reply: '네! 가족·모임방을 열었어요. 방을 만들거나 받은 6자리 코드로 들어가 서로 위치를 확인할 수 있어요.' };
    if (/(전국)?관제(상황실|센터)|상황실관제|관제상황실|관제센터/.test(t)) return { act: 'gate:nc', name: '전국 관제 상황실', reply: '네! 전국 관제 상황실을 열게요.' };
    if (/원링크|출동접수|고객출동|출동상황실|출동상황|온링크/.test(t)) return { act: 'gate:onelink', name: '출동 상황실', reply: '네! 원링크 고객 출동 상황실을 열었어요. 이름·연락처·증상을 넣고 [내 위치로 접수하기]를 누르면 기사님과 연결돼요.' };
    if (/(기사|출동기사)(관제|화면|모드|받기)|기사관제|기사로받|출동기사관제/.test(t)) return { act: 'gate:driver', name: '기사 관제', reply: '네! 원링크 기사 관제 화면을 열었어요. 출동 코드를 넣거나 받은 건을 이어 받을 수 있어요.' };
    if (/(4\+1|4대1|포플러스원|포대일)/.test(t) && /(cctv|씨씨|시씨|도로|실시간|상황실|관제)/i.test(t)) return { act: 'gate:cctvroom', name: '4+1 실시간 CCTV', reply: '네! 4+1 실시간 CCTV 상황실을 열었어요. 위 메인 1 + 아래 4채널과 반경 15km 카메라 지도를 함께 볼 수 있어요.' };
    if (/(지난|과거|녹화)(영상)?(검색|찾기|보기|보여|열어)|녹화검색/.test(t)) return { act: 'gate:cctvarch', name: '지난 녹화 검색', reply: '네! 지난 녹화 검색을 열었어요. 날짜·시간을 골라 지난 도로 영상을 찾아볼 수 있어요.' };
    if (/(cctv|씨씨티브이|씨씨티비|시씨티비|씨티비|시티비)/i.test(t) && /(카메라\s*(지도|맵)|카메라지도|단속\s*카메라.{0,3}(지도|맵))/.test(t)) return { act: 'gate:cctvmap', name: 'CCTV 카메라 지도', reply: '네! 내 주변 15km CCTV 카메라 지도를 열었어요.' };
    return null;
  }
  function matchNationwideCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(전국관제|관제지도|관제화면|전국지도|관제상황|관제패널|전국관제지도|전국관제화면|전국을한눈에)/.test(t)) return { kind: 'nationwide' };
    if (/(전국|우리나라|대한민국|지도).{0,5}(관제|지도)/.test(t) && /(관제)/.test(t)) return { kind: 'nationwide' };
    if (/관제/.test(t) && /(지도|화면|보여|열어|켜|상황|볼래|보자)/.test(t) && !/(유튜브|유투브|틀어|재생|노래|음악)/.test(t)) return { kind: 'nationwide' };
    return null;
  }
  function drawNationwideMap() {
    var host = routeMap; if (!host) return;
    var Wd = host.clientWidth, Ht = host.clientHeight;
    if (Wd < 40 || Ht < 40) { setTimeout(function () { if (state.view === 'route' && state.nationwide) drawNationwideMap(); }, 140); return; }
    var nc0 = state.nwCenter || { lat: 36.35, lng: 127.8 };
    var lat = nc0.lat, lng = nc0.lng, z = (typeof nwZ === 'number' ? nwZ : 7), world = 256 * Math.pow(2, z);
    var cx = (lng + 180) / 360 * world;
    var s = Math.sin(lat * Math.PI / 180); s = Math.max(-0.9999, Math.min(0.9999, s));
    var cy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
    var left = cx - Wd / 2, top = cy - Ht / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + Wd) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Ht) / 256);
    var n = Math.pow(2, z);
    var html = '<div class="tr-map-inner">';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += mapTileHtml(tx, ty, wx, z, left, top);
      }
    }
    html += '<span class="tr-map-tag" style="left:50%;top:48%;transform:translate(-50%,-50%)">대한민국 전국 관제</span>';
    /* v806 (steering) — 관제 지도에도 내 위치(레키) 핀 고정 */
    var mpLoc = state.mapPos || DEFAULT_LOC;
    var mx = mercX(mpLoc.lng, world) - left, my = mercY(mpLoc.lat, world) - top;
    /* 좁은 관제 지도에서도 내 위치(레키) 핀이 화면 안에 고정되도록 가장자리 클램프 */
    var pinX = Math.max(20, Math.min(Wd - 20, mx)), pinY = Math.max(46, Math.min(Ht - 14, my));
    html += '<span class="tr-map-pin" style="left:' + pinX.toFixed(0) + 'px;top:' + pinY.toFixed(0) + 'px"><img src="' + REKKI_PIN_IMG + '" alt=""></span>';
    html += '<span class="tr-map-tag tr-map-tag-pin" style="left:' + pinX.toFixed(0) + 'px;top:' + pinY.toFixed(0) + 'px">레키 · 내 위치</span>';
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
    updateMapCoord(mpLoc.lat, mpLoc.lng);
    try { window.__talkNationwide = true; } catch (eNw) {}
  }
  function openNationwideMap() {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    state.nationwide = true;
    state.cctvPins = false;
    state.nwCenter = null; nwZ = 7; state.routeView = null;   /* v809 — 다시 열면 전국 기본 시점 */
    if (state.view !== 'route') openView('route', { raw: '' });
    if (routeSub) routeSub.textContent = '전국 관제 지도 — 전국을 한눈에';
    if (routeSum) routeSum.innerHTML = '<b>전국 관제 지도</b> — 전국을 한눈에 보고, 도로 CCTV로 바로 이어서 볼 수 있어요.';
    if (routeLinks) routeLinks.innerHTML = '';
    var obsChip = document.getElementById('routeBarObs'); if (obsChip) obsChip.classList.add('on');
    drawNationwideMap();
    noteActivity(); updateAuto();
    try { window.__talkNationwideOpen = true; } catch (eNw2) {}
  }
  var routeBarEl = $('#routeBar');
  if (routeBarEl) routeBarEl.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-nw]') : null;
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    var k = a.getAttribute('data-nw');
    if (k === 'cctv') openView('cctv', { raw: '' });
    else if (k === 'obs') openNationwideMap();   /* v805 (P0) — 본 앱 iframe 없이 내장 전국 관제 지도 */
  });

  /* ══ 6. 표준 요금표 (한 번 만들어 두고 재사용) ═════════════════════════ */
  /* v806 — 원본 공식 요금표 이미지(국토교통부 「구난형 특수자동차 운임·요금표」) 1원 단위 전수 대조 반영 */
  var FEE_ROWS = [[10, [72200, 100300, 128000, 154400, 174500]], [15, [84000, 117000, 154600, 188300, 216200]], [20, [95600, 133800, 171300, 209600, 242500]], [25, [107400, 150500, 191500, 235300, 274100]], [30, [119100, 167200, 211600, 261000, 305700]], [35, [130900, 184000, 228700, 282800, 332600]], [40, [142700, 200700, 250000, 310000, 366000]], [45, [154400, 217500, 271200, 337100, 399400]], [50, [166200, 234200, 287600, 357900, 425100]], [55, [177900, 250900, 311500, 388500, 462600]], [60, [189700, 267700, 324400, 405000, 482900]], [65, [201500, 284300, 347200, 434000, 518700]], [70, [213200, 301000, 366600, 458800, 549200]], [75, [225000, 317800, 384400, 481500, 577200]], [80, [236700, 334500, 407200, 510600, 613000]], [85, [245000, 351200, 420500, 527600, 633900]], [90, [256600, 368000, 443300, 556700, 669700]], [95, [266400, 384700, 457400, 574600, 691800]], [100, [277800, 401500, 480500, 604200, 728200]]];
  var feeBuilt = false;
  function buildFee() {
    if (feeBuilt) return;
    feeBuilt = true;
    var h = '<table class="tr-fee-table"><thead><tr><th>거리</th><th>1구간</th><th>2구간</th><th>3구간</th><th>4구간</th><th>5구간</th></tr></thead><tbody>';
    FEE_ROWS.forEach(function (r) {
      h += '<tr><td class="km">' + r[0] + 'km</td>';
      for (var k = 0; k < 5; k++) h += '<td class="w">' + won(r[1][k]) + '</td>';
      h += '</tr>';
    });
    h += '</tbody></table>';
    h += '<div class="tr-fee-legend">'
      + '<span><b>1구간</b> 2.5톤 미만 · <b>2구간</b> 2.5~4톤</span>'
      + '<span><b>3구간</b> 4~8톤 · 5톤 공차 · <b>4구간</b> 8~12톤 · 5톤 적재</span>'
      + '<span><b>5구간</b> 12톤 이상 · 트레일러 · 100km 초과는 10km당 가산</span></div>';
    h += '<h3 class="tr-fee-h">할증 기준</h3><ul class="tr-fee-ul">'
      + '<li>야간(밤 8시~아침 6시) <b>30%</b> · 휴일(일·공휴일) <b>30%</b> (합산 최대 60%)</li>'
      + '<li>고속도로 본선 작업 <b>10%</b> · 악천후(비·눈·안개) <b>30%</b></li>'
      + '<li>특수용도형(특장차) <b>30%</b> · 적재 12톤 이상/30% 이상 <b>30%</b></li>'
      + '<li>위험·협소 지역, 적재물 수습·캠프 하차(시간당 50,000원)는 현장 협의</li></ul>';
    h += '<h3 class="tr-fee-h">중장비 · 크레인(트레인) 시간 요금</h3><ul class="tr-fee-ul">'
      + '<li><b>기본 4시간 804,800원</b> · 초과 시간당 <b>201,200원</b></li>'
      + '<li>시작·종료 시각 모두 기준, 자정 넘겨도 이어 누적 · 여러 대는 대수별 각각</li>'
      + '<li>이동·대기 시간은 협의 사항</li></ul>';
    h += '<h3 class="tr-fee-h">기타</h3><ul class="tr-fee-ul">'
      + '<li>하체작업 1건 기본 적용, 추가 작업은 현장 확인 후 사전 고지 협의</li>'
      + '<li>구난장비(크레인·윈치) 별도 · 윈치는 구난장비 기본료의 40% 기준</li>'
      + '<li>표에 없는 조합은 임의 계산하지 않고 확인 후 안내</li></ul>'
      + '<p class="tr-fee-foot">※ 최종 금액은 현장에서 기사님과 합의 · 이 화면은 소리를 내지 않습니다.</p>'
      + '<p class="ds-law" style="padding:0 2px 8px">' + esc(DS_LAW_FEE) + '</p>';
    feeBody.innerHTML = h;
  }

  /* ══ 7. 네이버 · 유튜브 검색 패널 ═══════════════════════════════════ */
  /* v801q — 네이버 검색어에서 명령어 잔존 제거 (유튜브 parseYoutubeQuery 와 같은 방식)
     “네이버 열어줘”·“네이버 창 열어줘”·“네이버 화면 보여줘” → 검색어 없음(‘네이버 열기’ 버튼만)
     “네이버에서 화성 렉카 검색해줘” → 검색어 ‘화성 렉카’ */
  var NV_HEAD_RE = /(?:^|\s)(?:네이버|naver)(?:에서|에다가|에다|에|로는|로|쪽으로|쪽|검색창|창|화면)?(?=\s|$)/gi;
  var NV_VERB_RE = /(?:^|\s)(?:검색해\s*줘요?|검색해\s*줘|검색해|검색|찾아\s*줘요?|찾아\s*줘|찾아봐\s*줘?|찾아봐|찾아|틀어\s*줘요?|틀어\s*줘|틀어|열어\s*줘요?|열어\s*줘|열어봐|열어|보여\s*줘요?|보여\s*줘|보여줄래|보여봐|보여|켜\s*줘요?|켜\s*줘|켜봐|켜|화면|창|밑에|밑|아래에|아래|위에|위|좀|한번|빨리|제발|해\s*줘요?|해\s*줘|줘요?)(?=\s|$)/g;
  function parseNaverQuery(text, engine) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    var eng = engine || (/유튜브|youtube/i.test(s) ? 'youtube' : 'naver');
    var q = s.replace(/^(?:레키야|레키)\s*[,，]?\s*/i, '');
    var headRe = eng === 'youtube' ? YT_HEAD_RE : NV_HEAD_RE;
    var verbRe = eng === 'youtube' ? YT_VERB_RE : NV_VERB_RE;
    for (var n = 0; n < 6; n++) {
      var b = q;
      q = q.replace(headRe, ' ').replace(verbRe, ' ');
      if (q === b) break;
    }
    q = q.replace(/\s+/g, ' ').replace(/^[,，·.\-~\s]+|[,，·.\-~\s]+$/g, '').trim();
    /* 인사·명령어만 남은 경우는 검색어 없음으로 본다 */
    if (/^(네이버|naver|유튜브|youtube|검색|창|화면|열기|열어|열어줘|보여|보여줘|틀어|틀어줘|켜|찾아|찾아줘|밑에|밑|아래|아래에|위|위에|좀|해|줘|요|아무거나|아무것|뭐든|뭐든지)$/i.test(q)) q = '';
    return { raw: s, kw: q, empty: !q, engine: eng };
  }
  /* v801r — 네이버 공식 규칙: “네이버에서 ○○○ 검색해 줘”
     검색어가 비었을 때는 안내 문구 “말해 보세요: ‘네이버에서 ○○○ 검색해 줘’” + 추천 검색 칩 + [네이버 열기]만 보인다. */
  var NAVER_RULE_TXT = '말해 보세요: ‘네이버에서 ○○○ 검색해 줘’';
  var NAVER_RULE_SUB = '‘네이버에서 ○○○ 검색해 줘’처럼 말하면 바로 검색돼요';
  function setNaverHint(kw) {
    if (naverHint) naverHint.textContent = kw ? NAVER_RULE_SUB : NAVER_RULE_TXT;
    if (naverChips) naverChips.hidden = false;   /* 추천 칩은 검색어가 있어도 눌러 바로 테스트할 수 있게 둔다 */
    try { window.__talkNaverRule = NAVER_RULE_TXT; } catch (eNh) {}
  }
  function setSearchPanel(text, engine) {
    var pk = parseNaverQuery(text, engine);
    var eng = pk.engine;
    var kw = pk.kw;
    if (naverInput) naverInput.value = kw;
    state.naverKw = kw;
    if (kw) {
      var url = eng === 'youtube'
        ? 'https://www.youtube.com/results?search_query=' + encodeURIComponent(kw)
        : 'https://search.naver.com/search.naver?query=' + encodeURIComponent(kw);
      naverOpen.href = url;
      naverOpen.textContent = (eng === 'youtube' ? '유튜브' : '네이버') + '에서 “‘' + kw + '” 검색 열기';
    } else {
      naverOpen.href = 'https://www.naver.com/';
      naverOpen.textContent = '네이버 열기';
    }
    if (eng !== 'youtube') setNaverHint(kw);
  }
  /* v805 — 상단 중복 검색창(#naverForm) 제거: 하단 통합 입력창에 적으면 바로 검색 준비 */
  if (naverForm) naverForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var kw = naverInput ? naverInput.value.trim() : '';
    setSearchPanel(kw ? ('네이버에서 ' + kw + ' 검색') : '', 'naver');
    try { window.open(naverOpen.href, '_blank', 'noopener'); } catch (e0) {}
  });
  /* v801r — 추천 검색 칩을 한 번 누르면 공식 규칙 그대로 말한 것처럼("네이버에서 ○○○ 검색해 줘") 바로 테스트 */
  if (naverChips) naverChips.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.tr-naver-chip') : null;
    if (!b) return;
    var q = String(b.getAttribute('data-naver-q') || b.textContent || '').trim();
    if (!q || state.busy) return;
    handleUserText('네이버에서 ' + q + ' 검색해 줘', { via: 'chip' });
  });

  /* ══ 7-b. 유튜브 — 말하면 위 화면에 바로 임베드 재생 (v801h) ═══════════
     "유튜브 열어줘" · "유튜브 틀어줘" · "유튜브에서 임영웅 노래 틀어줘"
     → 유튜브/youtube 와 명령 동사를 걷어내고 검색어(q)만 남긴다. */
  var YT_HEAD_RE = /(?:^|\s)(?:유튜브|유투브|youtube)(?:에서|에다가|에다|에|로는|로|쪽으로|쪽|검색창)?(?=\s|$)/gi;
  var YT_VERB_RE = /(?:^|\s)(?:검색해\s*줘요?|검색해\s*줘|검색해|검색해서|검색|찾아\s*줘요?|찾아\s*줘|찾아봐\s*줘?|찾아봐|찾아서|찾아|틀어\s*줘요?|틀어\s*줘|틀어봐|틀어볼래|틀어서|틀어|열어\s*줘요?|열어\s*줘|열어서|열어봐|열어|보여\s*줘요?|보여\s*줘|보여줄래|보여봐|보여|켜\s*줘요?|켜\s*줘|켜봐|켜|재생해\s*줘요?|재생해\s*줘|재생해|재생|들려\s*줘요?|들려\s*줘|들려줘|들려|들어\s*줘요?|들어\s*줘|들어줘|들어|시작해\s*줘요?|시작해|시작|해\s*줘요?|해\s*줘|줘요?|볼래|볼까|보자|좀|한번|빨리|제발)(?=\s|$)/g;
  function parseYoutubeQuery(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!/(유튜브|유투브|youtube)/i.test(s)) return null;
    var q = s.replace(/^(?:레키야|레키)\s*[,，]?\s*/i, '');
    for (var n = 0; n < 4; n++) {
      var b = q;
      q = q.replace(YT_HEAD_RE, ' ').replace(YT_VERB_RE, ' ');
      if (q === b) break;
    }
    q = q.replace(/\s+/g, ' ').replace(/^[,，·.\-~\s]+|[,，·.\-~\s]+$/g, '').trim();
    /* 인사·연결어만 남은 경우는 검색어 없음으로 본다 */
    if (/^(영상|동영상|뮤직|음악|노래|유튜브|유투브|youtube|아무거나|아무\s*영상|인기\s*영상|인기\s*음악|뭐든|뭐든지)$/i.test(q)) q = '';
    return { raw: s, q: q || YT_DEFAULT_Q, kw: q, empty: !q };
  }
  function isYoutubeCommand(s) {
    var t = String(s || '').replace(/\s+/g, ' ').trim();
    if (!/(유튜브|유투브|youtube)/i.test(t)) return false;
    return /(검색|찾아|열어|틀어|보여|켜|재생|들려|시작|영상|노래|보|열|틀|줘)/.test(t);
  }
  /* v801m — 위 화면이 유튜브일 때는 “유튜브”를 붙이지 않아도 노래·영상 검색·재생
     (화면 크기·CCTV·카메라 등 다른 명령이 먼저 — 그건 앞에서 이미 걸러진다) */
  function isYoutubeInViewCmd(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return false;
    /* v804 (steering) — “전국 관제 · 관제 지도 · 관제 화면 · 전국 지도” 는 유튜브로 가로채지 않는다 */
    if (matchNationwideCmd(t)) return false;
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|요금표|표준\s*요금|까지|본\s*앱|전화|문자|노래방|카메라|사진|정산|청구|견적|날씨|지도|경로|관제)/i.test(t)) return false;
    if (matchScreenCmd(t)) return false;
    if (/^(닫아|닫아줘|그만|치워|홈|처음|처음으로)$/.test(t.replace(/\s+/g, ''))) return false;
    return /(틀어|재생|들려|들어|검색|찾아|켜|보여|열어|불러|노래|곡|뮤직|음악|모음|영상|반주|MR|메들리|라이브|무대|가수|발라드|트로트|팝송|동요|찬송)/i.test(t);
  }
  /* v801q — “유튜브”라는 단어 없이 “○○○ 들어줘/틀어줘/재생해줘/노래/영상”만 해도 유튜브로 바로 재생
     (다른 앱 명령 — CCTV·지도·요금표·카메라·화면 크기·전화 등 — 이 아니고 재생·청취 동사가 분명할 때만) */
  function matchYoutubePlayCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(유튜브|유투브|youtube)/i.test(s)) return null;     /* 유튜브를 직접 말한 경우는 기존 isYoutubeCommand 경로 */
    /* v804 (steering) — “전국 관제 · 관제 지도 · 관제 화면 · 전국 지도” 는 유튜브로 가로채지 않는다 */
    if (matchNationwideCmd(s)) return null;
    if (matchScreenCmd(s)) return null;
    if (matchSlotAssignCmd(s) || matchPullCenterCmd(s) || matchCardCloseCmd(s) || matchCycleCmd(s) || matchStopMusicCmd(s) || matchPhoneActionCmd(s)) return null;
    if (/(cctv|씨씨티브이|네이버|요금표|표준\s*요금|요금\s*계산|구난|동의서|까지|본\s*앱|24시\s*앱|전화|문자|통화|노래방|카메라|사진|정산|청구|견적|날씨|지도|경로|고속도로|라디오|티비|TV|관제)/i.test(s)) return null;
    if (/^(닫아|닫아줘|그만|치워|홈|처음|처음으로|지워줘|삭제해줘|없애|비워줘)$/.test(s.replace(/\s+/g, ''))) return null;
    if (!/(들어줘|들려줘|들려|틀어줘|틀어\s*줘|틀어|틀어봐|재생해줘|재생해\s*줘|재생해|재생|플레이|노래\s*틀|노래\s*들|노래\s*재생|곡\s*틀|뮤직|음악\s*틀|영상\s*틀|영상\s*보여|영상\s*재생|영상\s*들)/.test(s)) return null;
    /* 재생 동사만 남는 말(예: “노래 틀어줘”)은 검색어가 비어도 기본 추천으로 재생 */
    return { kind: 'youtube', q: s };
  }

  var ytState = { q: '', kw: '', items: [], idx: 0, seq: 0, listHidden: false, split: false, splitActive: 1, splitIdx2: -1 };   /* v801r — listHidden: “영상만 보여줘” 목록 숨김 · v811 2분할(활성 1칸만 소리 ON) */
  /* v801r (steering #415/#416) — 유튜브 목록 숨기기/다시 보기
     “유튜브 목록 지워줘” · “밑에 목록 지워줘” · “목록 치워줘” · “영상만 보여줘” → #ytList 숨겨 플레이어만
     “목록 다시 보여줘” → 다시 펌 */
  function matchYtListCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(목록|리스트|추천영상|추천목록|영상목록|아래목록|밑에목록)/.test(t) && /(다시|원래|복원|돌려|켜|열어|보여|펼쳐|나오|띄워|표시|살려)/.test(t) && !/(지워|지우|삭제|없애|치워|치우|숨겨|숨기|닫아|빼|비워|꺼|제거)/.test(t)) return { kind: 'ytlist', show: true };
    if (/영상만.{0,4}(보여|틀어|재생|틀|남겨|숨겨|지워|치워|켜)/.test(t) || /(영상|화면|플레이어)만.{0,3}(남겨|보여|틀어|재생|켜)/.test(t)) return { kind: 'ytlist', show: false };
    if (/(목록|리스트|추천영상|추천목록|영상목록|아래목록|밑에목록|유튜브목록)/.test(t) && /(지워|지우|삭제|없애|치워|치우|숨겨|숨기|닫아|닫기|빼|비워|꺼|제거|싹|다지워)/.test(t)) return { kind: 'ytlist', show: false };
    return null;
  }
  function applyYtListCmd(cmd) {
    cmd = cmd || {};
    ytState.listHidden = !cmd.show;
    if (ytList) ytList.hidden = !!ytState.listHidden;
    noteActivity(); updateAuto();
    try { console.log('[talk] ytlist ' + (cmd.show ? 'show' : 'hide')); } catch (eYl) {}
    return { kind: 'ytlist', show: !!cmd.show };
  }
  function ytEmbedUrl(id) {
    return 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1';
  }
  function renderYoutubeList() {
    if (!ytList) return;
    ytList.hidden = !!ytState.listHidden;
    ytList.innerHTML = ytState.items.map(function (it, i) {
      return '<button type="button" class="tr-yt-item' + (i === ytState.idx ? ' on' : '') + '" data-i="' + i + '">'
        + '<span class="tr-yt-thumb"><img src="' + esc(it.thumb || ('https://i.ytimg.com/vi/' + it.id + '/mqdefault.jpg')) + '" alt="" loading="lazy">'
        + (it.dur ? '<em>' + esc(it.dur) + '</em>' : '') + '</span>'
        + '<span class="tr-yt-tx"><b>' + esc(it.title || '') + '</b><i>' + esc(it.ch || '') + '</i></span>'
        + '</button>';
    }).join('');
  }
  function playYoutube(i) {
    var it = ytState.items[i];
    if (!it || !ytFrame) return;
    if (ytPlayerWrap) { var ob = ytPlayerWrap.querySelector('.tr-yt-blocked'); if (ob) ob.parentNode.removeChild(ob); }
    if (ytBlocked[it.id]) { ytState.idx = i; ytFrame.hidden = true; ytFrame.removeAttribute('data-vid'); ytBlockedPanel(it); renderYoutubeList(); return; }
    ensureViewExpanded('play:' + it.id);   /* v801y — 새 영상을 틀면 위 화면을 펼쳐서 */
    ytState.idx = i;
    if (ytEmpty) ytEmpty.hidden = true;
    if (ytPlayerWrap) { try { ytPlayerWrap.classList.remove('is-empty'); } catch (eYe0) {} }   /* v813b — 재생 시작되면 빈 유리 판·인기 칩 숨김 */
    if (ytFallback) ytFallback.hidden = true;
    if (ytPlayerWrap) ytPlayerWrap.hidden = false;
    ytFrame.hidden = false;
    ytFrame.removeAttribute('data-blank');
    ytFrame.setAttribute('data-vid', String(it.id));
    ytFrame.src = ytEmbedUrl(it.id);
    /* v811 — 2분할이 켜져 있으면 두 번째 칸도 함께(다음 영상 · 자동 음소거) */
    if (ytState.split) { try { ytSplitLoadSecond(); ytSplitSyncUI(); } catch (eYs0) {} }
    renderYoutubeList();
    /* v801s — 지금 재생 중인 카드가 보이게 스크롤 · v813b — 세로 2열 스크롤 리스트에 맞춰 위아래로 */
    try {
      var onCard = ytList && ytList.querySelector ? ytList.querySelector('.tr-yt-item.on') : null;
      if (onCard) {
        var cTop = onCard.offsetTop - ytList.offsetTop;
        if (ytList.scrollHeight > ytList.clientHeight + 4) {
          if (cTop < ytList.scrollTop || (cTop + onCard.offsetHeight) > (ytList.scrollTop + ytList.clientHeight)) {
            if (ytList.scrollTo) ytList.scrollTo({ top: Math.max(0, cTop - 4), behavior: 'smooth' }); else ytList.scrollTop = Math.max(0, cTop - 4);
          }
        } else {
          var cr = onCard.getBoundingClientRect(), lr = ytList.getBoundingClientRect();
          var target = ytList.scrollLeft + (cr.left - lr.left) - Math.max(0, (lr.width - cr.width) / 2);
          target = Math.max(0, target);
          if (ytList.scrollTo) ytList.scrollTo({ left: target, behavior: 'smooth' }); else ytList.scrollLeft = target;
        }
      }
    } catch (eYsc) {}
    if (ytSub) ytSub.textContent = (it.ch ? it.ch + ' · ' : '') + (it.title || '');
    /* v801q — 우측 볼륨 바 설정(음소거·볼륨)을 유튜브 플레이어에도 적용 */
    try { applyVolume(); setTimeout(applyVolume, 700); setTimeout(applyVolume, 1600); } catch (eYv) {}
    noteActivity(); updateAuto();
  }
  /* ══ v811 — 유튜브 2분할: 플레이어 2칸 동시 표시 · 터치/활성 1칸만 소리 ON(나머지 자동 음소거) ══
     · 상단 [2분할] 토글(ytSplitBtn) · 각 칸 아래 🔇/🔊 칩(ytSnd1/ytSnd2)으로 소리 칸을 옮긴다
     · 크롬 오디오 충돌 방지: 두 번째 칸은 mute=1 로 시작하고, 비활성 칸은 항상 postMessage mute */
  function ytEmbedUrlMuted(id, muted) {
    return 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1' + (muted ? '&mute=1' : '');
  }
  function ytFramePost(fr, func, args) {
    try { if (fr && fr.contentWindow) fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e0) {}
  }
  function ytSplitSyncUI() {
    var on = !!ytState.split;
    try { if (ytPlayerWrap) { ytPlayerWrap.classList.toggle('is-split', on); ytPlayerWrap.setAttribute('data-split', on ? '1' : '0'); ytPlayerWrap.classList.toggle('is-playing', !!(ytState.items && ytState.items.length && ytFrame && ytFrame.getAttribute('data-vid'))); } } catch (e0) {}
    try { if (ytSplitBtn) { ytSplitBtn.classList.toggle('on', on); ytSplitBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); ytSplitBtn.textContent = on ? '2분할 ON' : '2분할'; } } catch (e1) {}
    try {
      if (ytSnd1) { ytSnd1.hidden = !on; var a1 = on && ytState.splitActive !== 2; ytSnd1.classList.toggle('on', a1); ytSnd1.textContent = a1 ? '🔊' : '🔇'; ytSnd1.setAttribute('aria-pressed', a1 ? 'true' : 'false'); ytSnd1.setAttribute('aria-label', a1 ? '첫 번째 칸 소리 켜짐' : '첫 번째 칸 소리 켜기'); }
      if (ytSnd2) { ytSnd2.hidden = !on; var a2 = on && ytState.splitActive === 2; ytSnd2.classList.toggle('on', a2); ytSnd2.textContent = a2 ? '🔊' : '🔇'; ytSnd2.setAttribute('aria-pressed', a2 ? 'true' : 'false'); ytSnd2.setAttribute('aria-label', a2 ? '두 번째 칸 소리 켜짐' : '두 번째 칸 소리 켜기'); }
    } catch (e2) {}
    try { window.__talkYtSplit = { on: on, active: ytState.splitActive, vid1: (ytFrame && ytFrame.getAttribute('data-vid')) || '', vid2: (ytFrame2 && ytFrame2.getAttribute('data-vid')) || '', muted: !!state.muted, vol: state.vol, frames: 2 }; } catch (e3) {}
  }
  function ytSplitApplySound() {
    if (!ytState.split) return;
    var on1 = ytState.splitActive !== 2, on2 = ytState.splitActive === 2;
    var pct = Math.round((state.muted ? 0 : state.vol) * 100);
    /* 활성 1칸만 소리 ON — 나머지 칸은 자동 음소거(크롬 오디오 충돌 방지) */
    ytFramePost(ytFrame, (on1 && !state.muted) ? 'unMute' : 'mute', []);
    ytFramePost(ytFrame, 'setVolume', [on1 ? pct : 0]);
    ytFramePost(ytFrame2, (on2 && !state.muted) ? 'unMute' : 'mute', []);
    ytFramePost(ytFrame2, 'setVolume', [on2 ? pct : 0]);
    try {
      window.__talkYtSplitSound = { active: ytState.splitActive, pct: pct, on1: on1, on2: on2, muted: !!state.muted };
      var c = window.__talkYtSplitCmds = window.__talkYtSplitCmds || [];
      c.push(on1 && !state.muted ? 'f1:unMute' : 'f1:mute'); c.push(on2 && !state.muted ? 'f2:unMute' : 'f2:mute');
    } catch (e0) {}
  }
  function ytSplitLoadSecond(forceIdx) {
    if (!ytFrame2) return;
    var items = ytState.items || [];
    if (!items.length) { ytFrame2.hidden = true; ytFrame2.removeAttribute('data-vid'); return; }
    var i2 = (typeof forceIdx === 'number') ? (forceIdx % items.length) : ((ytState.idx + 1) % items.length);
    if (items.length < 2) i2 = ytState.idx;
    var it2 = items[i2];
    ytState.splitIdx2 = i2;
    ytFrame2.hidden = false;
    ytFrame2.removeAttribute('data-blank');
    ytFrame2.setAttribute('data-vid', String(it2.id));
    ytFrame2.setAttribute('data-muted', '1');
    ytFrame2.src = ytEmbedUrlMuted(it2.id, true);
    try { if (ytPlayerWrap) ytPlayerWrap.classList.add('is-playing'); } catch (e0) {}
  }
  function ytSplitSet(on) {
    on = !!on;
    var changed = ytState.split !== on;
    ytState.split = on;
    if (on) {
      if (ytState.splitActive !== 2) ytState.splitActive = 1;
      if (ytState.items && ytState.items.length) {
        if (ytFrame && ytFrame.getAttribute('data-blank') === '1' && !ytFrame.getAttribute('data-vid')) { try { playYoutube(ytState.idx || 0); } catch (e0) {} }
        ytSplitLoadSecond();
      }
    } else {
      ytFramePost(ytFrame2, 'pauseVideo', []);
      try { if (ytFrame2) { ytFrame2.hidden = true; ytFrame2.setAttribute('data-blank', '1'); try { ytFrame2.src = 'about:blank'; } catch (e1b) {} ytFrame2.removeAttribute('data-vid'); } } catch (e2) {}
      ytState.splitActive = 1;
    }
    ytSplitSyncUI();
    if (on) { setTimeout(function () { try { ytSplitApplySound(); } catch (eAs) {} }, 60); setTimeout(function () { try { ytSplitApplySound(); } catch (eAs2) {} }, 700); }
    else { try { applyVolume(); } catch (e3) {} }
    try { window.__talkYtSplitToggles = (window.__talkYtSplitToggles || 0) + (changed ? 1 : 0); } catch (e4) {}
    noteActivity(); updateAuto();
    return on;
  }
  function ytSplitActivate(pane) {
    pane = Number(pane) === 2 ? 2 : 1;
    if (!ytState.split) return false;
    ytState.splitActive = pane;
    ytSplitSyncUI();
    ytSplitApplySound();
    try { window.__talkYtSplitActivate = pane; } catch (e0) {}
    noteActivity();
    return true;
  }
  if (ytSplitBtn) ytSplitBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ytSplitSet(!ytState.split); });
  if (ytSnd1) ytSnd1.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ytSplitActivate(1); });
  if (ytSnd2) ytSnd2.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ytSplitActivate(2); });
  /* v806 (steering) — 유튜브 임베드 차단(101/150·100·2·5) 감지 → 깨진 플레이어(원시 <a href> 노출) 숨김
     · 다음 재생 가능한 영상이 있으면 자동으로 넘기고, 없으면 깔끔한 [유튜브 앱에서 바로 열기] 버튼 표시 */
  var ytBlocked = {};
  function ytBlockedPanel(it) {
    if (!ytPlayerWrap || !it) return;
    var old = ytPlayerWrap.querySelector('.tr-yt-blocked'); if (old) old.parentNode.removeChild(old);
    var watch = 'https://www.youtube.com/watch?v=' + encodeURIComponent(it.id);
    var nextIdx = -1;
    for (var k = 0; k < ytState.items.length; k++) { var ii = (ytState.idx + 1 + k) % ytState.items.length; if (ii !== ytState.idx && !ytBlocked[ytState.items[ii].id]) { nextIdx = ii; break; } }
    var box = document.createElement('div'); box.className = 'tr-yt-blocked';
    box.innerHTML = '<b>이 영상은 유튜브 앱에서만 볼 수 있어요</b><span>외부 재생(임베드)이 막힌 영상이에요</span>'
      + '<a class="tr-yt-openapp" href="' + watch + '" target="_blank" rel="noopener">유튜브 앱에서 바로 열기</a>'
      + (nextIdx >= 0 ? '<button type="button" class="tr-yt-next" data-ytnext="' + nextIdx + '">다음 영상 재생 ▶</button>' : '');
    ytPlayerWrap.appendChild(box);
    if (ytFrame) ytFrame.hidden = true;
    var nb = box.querySelector('.tr-yt-next');
    if (nb) nb.addEventListener('click', function () { playYoutube(Number(nb.getAttribute('data-ytnext')) || 0); });
    if (ytSub) ytSub.textContent = '이 영상은 유튜브 앱에서만 볼 수 있어요 · 다음 영상이나 유튜브 열기를 눌러 주세요';
    try { window.__talkYtBlocked = { id: it.id, next: nextIdx, watch: watch }; } catch (e0) {}
  }
  function ytOnPlayerError(code, vid) {
    var it = ytState.items[ytState.idx]; if (!it) return false;
    if (vid && String(it.id) !== String(vid)) return false;
    code = Number(code) || 0;
    if ([2, 5, 100, 101, 150].indexOf(code) < 0) return false;
    ytBlocked[it.id] = true;
    var tried = 0;
    for (var k = 1; k < ytState.items.length && tried < 3; k++) {
      var ni = (ytState.idx + k) % ytState.items.length;
      if (ni === ytState.idx) continue;
      var nx = ytState.items[ni];
      if (!nx || ytBlocked[nx.id]) continue;
      tried++;
      playYoutube(ni);
      try { window.__talkYtAutoNext = { from: it.id, to: nx.id, code: code }; } catch (eN) {}
      return true;
    }
    ytBlockedPanel(it);
    return true;
  }
  window.addEventListener('message', function (e) {
    try {
      var d = e && e.data;
      var trusted = !!(e && e.origin && e.origin.indexOf('youtube') >= 0);
      if (!trusted && !(typeof d === 'string' && d.indexOf('rkYtTest') >= 0)) return;
      if (typeof d === 'string') d = JSON.parse(d);
      if (!d || typeof d !== 'object') return;
      if (d.event === 'onError' && d.info != null) ytOnPlayerError(d.info, d.vid);
      else if (d.event === 'infoDelivery' && d.info && d.info.errorCode != null) ytOnPlayerError(d.info.errorCode, d.vid);
    } catch (eM) {}
  });
  function showYoutubeFallback(q) {
    if (ytFrame) { try { ytFrame.src = 'about:blank'; } catch (eYf) {} ytFrame.removeAttribute('data-vid'); ytFrame.removeAttribute('data-blank'); ytFrame.hidden = true; }
    if (ytPlayerWrap) { ytPlayerWrap.hidden = true; try { ytPlayerWrap.classList.remove('is-empty'); } catch (eYe1) {} }
    if (ytEmpty) ytEmpty.hidden = true;
    if (ytList) ytList.innerHTML = '';
    if (ytFallback) ytFallback.hidden = false;
    if (ytFallbackLink) {
      ytFallbackLink.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
      ytFallbackLink.textContent = '유튜브에서 “' + q + '” 검색 열기';
    }
    if (ytSub) ytSub.textContent = '영상을 불러오지 못했어요 · 아래 버튼으로 유튜브를 열 수 있어요';
  }
  async function runYoutubeFromText(text, rawOpt) {
    var info = parseYoutubeQuery(text);
    var q = (info && info.q) || YT_DEFAULT_Q;
    var kw = (info && info.kw) || '';
    var seq = ++ytState.seq;
    ytState.q = q; ytState.kw = kw; ytState.items = []; ytState.idx = 0;
    if (ytInput) ytInput.value = kw;
    if (ytList) ytList.innerHTML = '';
    /* v813b — 새로 찾는 동안은 빈 유리 판 + 인기 1터치 칩 보여 주기(검은 빈 네모 0) */
    if (ytPlayerWrap) { ytPlayerWrap.hidden = false; try { ytPlayerWrap.classList.add('is-empty'); } catch (eYe2) {} }
    if (ytEmpty) ytEmpty.hidden = false;
    if (ytFrame) ytFrame.hidden = true;
    if (ytFallback) ytFallback.hidden = true;
    if (ytSub) ytSub.textContent = '‘' + q + '’ 영상 찾는 중…';
    var tk = showLoading(loadingLabel('youtube', kw ? q : ''), 280);
    var j = await fetchJSON(W + '/api/yt-search?q=' + encodeURIComponent(q) + '&n=12', { method: 'GET', cache: 'no-store' }, 9000);
    if (seq !== ytState.seq) return { ok: false, stale: true, q: q, kw: kw, empty: !kw };
    var items = (j && j.ok && Array.isArray(j.items)) ? j.items.slice(0, 12) : [];
    if (items.length) {
      ytState.items = items;
      playYoutube(0);
      hideLoading(tk);
      return { ok: true, q: q, kw: kw, title: items[0].title || '', n: items.length, empty: !kw };
    }
    showYoutubeFallback(q);
    hideLoading(tk);
    return { ok: false, q: q, kw: kw, n: 0, empty: !kw };
  }
  if (ytForm) ytForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var kw = ytInput ? ytInput.value.trim() : '';
    var txt = kw ? ('유튜브에서 ' + kw + ' 틀어줘') : '유튜브 열어줘';
    openView('youtube', { query: txt, raw: txt });
    noteActivity(); updateAuto();
  });
  if (ytList) ytList.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.tr-yt-item') : null;
    if (!b) return;
    playYoutube(Number(b.getAttribute('data-i')) || 0);
  });
  /* v813b — 빈 영상 1터치 인기 칩(트로트 · 7080 발라드 · 렉카 뉴스 · 인기 쇼츠) → 바로 검색·재생 */
  if (ytEmptyChips) ytEmptyChips.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.tr-yt-chip') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var q = b.getAttribute('data-ytq') || (b.textContent || '').trim();
    if (!q) return;
    try { window.__talkYtChip = q; } catch (e0) {}
    try { ensureViewExpanded('ytchip'); } catch (e1) {}
    openView('youtube', { query: '유튜브에서 ' + q + ' 틀어줘', raw: q });
    noteActivity(); updateAuto();
  });

  /* ══ 8. 말풍선 · 타이핑 · 선택 칩 ═══════════════════════════════════ */
  function scrollBottom() {
    /* 내용이 다 들어가면 스크롤하지 않는다(첫 인사·칩이 위에서 잘리지 않게) */
    var max = bubbles.scrollHeight - bubbles.clientHeight;
    if (max <= 0) { try { bubbles.scrollTop = 0; } catch (e) {} return; }
    var toEnd = function (instant) {
      try {
        if (instant && bubbles.scrollTo) bubbles.scrollTo({ top: bubbles.scrollHeight, behavior: 'instant' });
        else bubbles.scrollTop = bubbles.scrollHeight;
      } catch (e0) { try { bubbles.scrollTop = bubbles.scrollHeight; } catch (e1) {} }
    };
    toEnd(false);
    /* v801q — 말풍선이 반쯤 잘리지 않게 다음 프레임 2번 + 60ms + 180ms 뒤 한 번 더 바닥까지 확실히 내린다 */
    try {
      requestAnimationFrame(function () {
        toEnd(true);
        requestAnimationFrame(function () { toEnd(true); });
      });
    } catch (e2) {}
    setTimeout(function () { toEnd(true); }, 60);
    setTimeout(function () { toEnd(true); }, 180);
  }
  /* v801q — 위 화면 높이(자동 말림·접힘)가 바뀌어 말풍선 영역 크기가 달라져도
     바닥을 보고 있었으면 맨 아래 말풍선이 잘리지 않게 바닥을 유지한다 */
  try {
    if (window.ResizeObserver && bubbles) {
      var bAtBottom = true;
      bubbles.addEventListener('scroll', function () {
        try { bAtBottom = (bubbles.scrollHeight - bubbles.clientHeight - bubbles.scrollTop) <= 24; } catch (eSc) {}
      }, { passive: true });
      var bRO = new ResizeObserver(function () {
        if (!bAtBottom) return;
        try { bubbles.scrollTop = bubbles.scrollHeight; } catch (eRo) {}
      });
      bRO.observe(bubbles);
    }
  } catch (eBRO) {}
  /* ══ v807d — 고장·경고등·누유·파손·에어라인·타이어 답변 → [📷 고장 부위 비춰 보기] 1터치 버튼 + 안전 1줄 ══
     강제 자동 오픈 금지! 탭할 때만 만능 카메라를 열고 “계기판 경고등이나 의심 부위를 비춰 주세요” 한 줄 안내 */
  var FAULT_CAM_RE = /(고장|경고등|누유|누수|파손|에어\s*라인|타이어|시동|스캐너|진단|DPF|요소수|챔버|배터리|방전|과열|누출|오일|브레이크|변속|엔진|쇼크|부품)/i;
  var FAULT_CAM_SAFETY = '안전한 곳 정차 후에만, 차 밑 진입 금지';
  var FAULT_CAM_GUIDE = '계기판 경고등이나 의심 부위를 비춰 주세요';
  function matchFaultReply(text) {
    var s = String(text == null ? '' : text).trim();
    if (!s) return false;
    if (/^(네!|알겠습니다|확인했어요)[,.]?\s*(만능 카메라|사진)/.test(s)) return false;
    return FAULT_CAM_RE.test(s);
  }
  function openFaultCam() {
    var ok = false;
    try {
      if (window.__talkCam && typeof window.__talkCam.open === 'function') {
        window.__talkCam.open(FAULT_CAM_GUIDE);
        try { if (window.__talkCam.setGuide) window.__talkCam.setGuide(FAULT_CAM_GUIDE); } catch (eG) {}
        ok = true;
      } else ok = openTalkCam(FAULT_CAM_GUIDE);
    } catch (e0) { ok = false; }
    try { if (ok && typeof blurInputForScreen === 'function') blurInputForScreen('cam'); } catch (eBc) {}
    try { window.__talkFaultCamOpen = { ok: ok, guide: FAULT_CAM_GUIDE, at: Date.now() }; } catch (e1) {}
    return ok;
  }
  function addFaultCamBlock(bub, text) {
    if (!bub || !matchFaultReply(text)) return null;
    if (bub.querySelector('.tr-faultcam')) return bub.querySelector('.tr-faultcam');
    var blk = document.createElement('div'); blk.className = 'tr-faultcam';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tr-faultcam-btn'; btn.setAttribute('data-faultcam', '1');
    btn.textContent = '📷 고장 부위 비춰 보기';
    btn.addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} openFaultCam(); });
    var safe = document.createElement('span'); safe.className = 'tr-faultcam-safe'; safe.textContent = FAULT_CAM_SAFETY;
    blk.appendChild(btn); blk.appendChild(safe);
    bub.appendChild(blk);
    try { window.__talkFaultCamShown = (window.__talkFaultCamShown || 0) + 1; } catch (e2) {}
    return blk;
  }
  /* v811b — 말풍선 글자 수별 자동 크기(≤15자 17px · 16~60자 15px · 61자+ 13.5px · --chat-scale 배율 유지) */
  function fitBubbleFont(el) {
    try {
      var b = (el && el.classList && el.classList.contains('tr-msg')) ? el.querySelector('.tr-bub') : (el && el.closest ? el.closest('.tr-bub') : el);
      if (!b) return;
      var row = b.closest ? b.closest('.tr-msg') : null;
      if (row && row.classList.contains('sys')) return;
      var tx = String(b.textContent || '').replace(/\s+/g, ' ').trim();
      var n = tx.length;
      var fs = n <= 15 ? 17 : (n <= 60 ? 15 : 13.5);
      b.style.setProperty('--bub-fs', fs + 'px');
      b.setAttribute('data-fs', fs === 17 ? 'short' : (fs === 15 ? 'mid' : 'long'));
      try { window.__talkBubbleFont = { len: n, fontSize: fs }; } catch (eBf0) {}
    } catch (eBf) {}
  }
  function addBubble(who, text, opts) {
    opts = opts || {};
    var row = document.createElement('div');
    row.className = 'tr-msg ' + (who === 'sys' ? 'sys' : who);
    if (who === 'ai') {
      var av = document.createElement('img'); av.className = 'tr-av'; av.src = REKKI_IMG; av.alt = '';
      row.appendChild(av);
    }
    var b = document.createElement('div'); b.className = 'tr-bub';
    if (opts.image) {
      /* v803fix — 사진 말풍선: 카드 폭에 꽉 차게(세로/가로 비율에 맞춰 중앙 크롭) · 톡 하면 원본 크게 보기 */
      b.classList.add('tr-bub-photo');
      var im = document.createElement('img'); im.className = 'tr-bub-img'; im.src = opts.image; im.alt = '첨부 사진';
      im.title = '눌러서 크게 보기';
      im.addEventListener('load', function () {
        try { b.classList.toggle('is-portrait', im.naturalHeight > im.naturalWidth); } catch (e) {}
        try { scrollBottom(); } catch (e2) {}
      });
      im.addEventListener('click', function (e) {
        e.preventDefault();
        /* v809 — 사진 판독 반투명 안내 띠가 붙은 사진은 톡 하면 띠 숨김/다시 보기 (띠 없으면 원본 크게 보기) */
        try { var bubN = (im.closest ? im.closest('.tr-bub-photo') : null); if (bubN && bubN.querySelector('[data-photo-note]')) { togglePhotoNote(bubN); return; } } catch (ePnC) {}
        openPhotoViewer(opts.image);
      });
      b.appendChild(im);
    }
    if (opts.dom) b.appendChild(opts.dom);
    if (text) { var sp = document.createElement('span'); sp.textContent = text; b.appendChild(sp); }
    if (opts.domAfter) b.appendChild(opts.domAfter);
    if (who === 'ai' && text && !opts.image) { try { addFaultCamBlock(b, text); } catch (eFc0) {} }
    row.appendChild(b);
    if (who !== 'sys') { try { fitBubbleFont(b); } catch (eBf1) {} }
    bubbles.appendChild(row);
    /* v812 — 상단 «레키 ||||||» 흐르는 파장을 첫 레키 말풍선 안으로 통합 */
    if (who === 'ai' && (text || opts.dom)) { try { attachBubbleEq(row); } catch (eEq0) {} }
    scrollBottom();
    /* v813b — 앞유리 HUD 자막: 내 말풍선 = 내 글씨 / 레키 말풍선 = 레키 답변 */
    if (who === 'user' && text) { try { hudUserTurn(text); } catch (eHudU) {} }
    else if (who === 'ai' && text) { try { hudAnswer(text); } catch (eHudA) {} }
    try { bubFadePoke(); } catch (eBfP) {}
    return row;
  }
  /* v812 — 첫 레키 말풍선 안 파도(14줄기) — 상단 머리줄 #eq 의 흐르는 파장을 말풍선 안으로 옮긴다 */
  function attachBubbleEq(row) {
    if (!row || !bubbles) return false;
    if (bubbles.querySelector('.tr-bub-eq')) return false;
    var b = row.querySelector('.tr-bub'); if (!b) return false;
    var eq = document.createElement('span');
    eq.className = 'tr-bub-eq'; eq.id = 'bubEq'; eq.setAttribute('role', 'img');
    eq.setAttribute('aria-label', (rekkiStatus && rekkiStatus.getAttribute('aria-label')) || '레키 상태: 준비됐어요 · 말씀해 보세요');
    var h = ''; for (var i = 0; i < 14; i++) h += '<i></i>';
    eq.innerHTML = h;
    b.appendChild(eq);
    refreshEqBars();
    try { window.__talkBubEq = { attached: true, bars: eq.querySelectorAll('i').length, bubble: (b.textContent || '').trim().slice(0, 30) }; } catch (eEq1) {}
    return true;
  }
  var typingEl = null;
  function showTyping(label) {
    hideTyping();
    var d = document.createElement('span'); d.className = 'tr-dots';
    d.innerHTML = '<i></i><i></i><i></i>';
    var wrap = document.createElement('span');
    wrap.style.display = 'inline-flex'; wrap.style.alignItems = 'center'; wrap.style.gap = '7px';
    wrap.appendChild(d);
    if (label) { var s = document.createElement('span'); s.textContent = label; s.style.fontSize = '11px'; s.style.fontWeight = '700'; s.style.color = '#2f5878'; wrap.appendChild(s); }
    typingEl = addBubble('ai', '', { dom: wrap });
    typingEl.classList.add('pending');
  }
  function hideTyping() { if (typingEl && typingEl.parentNode) { try { typingEl.parentNode.removeChild(typingEl); } catch (e) {} } typingEl = null; }
  /* v810 — 스트리밍(SSE) 첫 문장 즉시 표시: 「레키가 생각 중」 점 말풍선의 글씨를 도착하는 대로 바꿔 준다 */
  function setTypingPreview(txt) {
    var t = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!t) return false;
    try { hudShow('ai', t); } catch (eHudP) {}   /* v813b — 스트리밍 답변도 HUD 자막에 실시간 */
    var cut = t.length > 80 ? (t.slice(0, 79) + '…') : t;
    if (!typingEl || !typingEl.parentNode) { showTyping(cut); try { window.__talkStreamShownText = t; } catch (e1) {} return true; }
    var wrap = typingEl.querySelector('span');
    if (!wrap) return false;
    var s = wrap.querySelector('.tr-type-tx');
    if (!s) { s = document.createElement('span'); s.className = 'tr-type-tx'; s.style.fontSize = '12px'; s.style.fontWeight = '700'; s.style.color = '#0b2d4d'; wrap.appendChild(s); }
    s.textContent = cut;
    try { window.__talkStreamShownText = t; } catch (e2) {}
    return true;
  }
  /* v803fix — 사용자가 말하는 중(받아쓰는 중)은 오른쪽 «내» 말풍선 자리에 임시 버블로.
     왼쪽 레키 아바타 말풍선(showTyping)은 레키가 실제로 답변·판독을 준비할 때만 쓴다. */
  var userTypingEl = null;
  function showUserTyping(label) {
    hideUserTyping();
    var d = document.createElement('span'); d.className = 'tr-dots';
    d.innerHTML = '<i></i><i></i><i></i>';
    var wrap = document.createElement('span'); wrap.className = 'tr-utype-wrap';
    wrap.appendChild(d);
    if (label) { var s = document.createElement('span'); s.className = 'tr-utype-tx'; s.textContent = label; wrap.appendChild(s); }
    userTypingEl = addBubble('user', '', { dom: wrap });
    userTypingEl.classList.add('pending', 'tr-utype');
  }
  function hideUserTyping() { if (userTypingEl && userTypingEl.parentNode) { try { userTypingEl.parentNode.removeChild(userTypingEl); } catch (e) {} } userTypingEl = null; }
  /* v804 (steering) — 녹음 중 오른쪽 점선 말풍선 글씨(interimResults) 또는 “🎙️ 듣고 있어요…” 안내를 바로 바꾼다 */
  function setUserTypingText(txt) {
    if (!userTypingEl || !userTypingEl.parentNode) return false;
    var s = userTypingEl.querySelector('.tr-utype-tx');
    if (!s) {
      var wrap = userTypingEl.querySelector('.tr-utype-wrap');
      if (wrap) { s = document.createElement('span'); s.className = 'tr-utype-tx'; wrap.appendChild(s); }
    }
    if (s) { s.textContent = txt; try { hudShow('user', txt); } catch (eHudT) {} return true; }
    return false;
  }
  /* v811b — 듣는 중 중복 문구 정리: 위 무대 배지(#dailyTag) + 상태 줄(#rekkiStatus)만 유지.
     · 오른쪽 점선 말풍선은 실제 받아쓰기 글씨(interim)가 들어올 때만 표시
     · 입력칸은 “말씀하시거나 직접 입력...” 안내 유지(듣고 있어요… 반복 0) */
  var LISTEN_PLACEHOLDER = '말씀하시거나 직접 입력...';
  function showRecListening() {
    try {
      var interim = String(livePrevState.last || '').replace(/\s+/g, ' ').trim();
      if (interim) {
        if (!userTypingEl || !userTypingEl.parentNode) showUserTyping(interim);
        else setUserTypingText(interim);
        if (userTypingEl) userTypingEl.classList.add('is-live');
      } else {
        hideUserTyping();
      }
      try { hudShow('user', interim || '듣고 있어요…'); } catch (eHudL) {}   /* v813b — 발화 중 실시간 HUD 자막 */
      if (textInput && document.activeElement !== textInput) textInput.placeholder = LISTEN_PLACEHOLDER;
      try { window.__talkListenShown = true; } catch (eLs) {}
      /* v810 — 「듣고 있어요…」 말풍선/녹음 안전 타이머(14초): 응답 지연·인식기 멈춤에도 영구 고착되지 않게 */
      clearTimeout(livePrevState.bubbleGuard);
      var bgms = Number(window.__talkListenBubbleGuardMs) > 0 ? Number(window.__talkListenBubbleGuardMs) : 14000;
      livePrevState.bubbleGuard = setTimeout(function () {
        try {
          if (state.rec) return;   /* 아직 녹음 중이면 armListenGuard(13초)가 먼저 정리한다 */
          if (userTypingEl && userTypingEl.parentNode) {
            try { window.__talkListenBubbleGuardFired = (window.__talkListenBubbleGuardFired || 0) + 1; } catch (eBg0) {}
            endRecListeningUI();
          }
        } catch (eBg1) {}
      }, bgms);
    } catch (e) {}
  }
  function endRecListeningUI() {
    try { clearTimeout(livePrevState.bubbleGuard); livePrevState.bubbleGuard = 0; } catch (e0) {}
    try { hideUserTyping(); } catch (e) {}
    try { textInput.placeholder = livePrevState.placeholder != null ? livePrevState.placeholder : phGuide(); } catch (e2) {}
  }
  /* v803fix — 사진 말풍선 톡 → 원본 크게 보기(닫기: 아무 곳이나 톡 · × · Esc) */
  var photoViewEl = null;
  function closePhotoViewer() {
    if (!photoViewEl) return;
    try { photoViewEl.parentNode && photoViewEl.parentNode.removeChild(photoViewEl); } catch (e) {}
    photoViewEl = null;
  }
  function openPhotoViewer(src) {
    if (!src) return;
    closePhotoViewer();
    var ov = document.createElement('div');
    ov.className = 'tr-photoview'; ov.id = 'trPhotoView';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '사진 크게 보기');
    var big = document.createElement('img'); big.className = 'tr-photoview-img'; big.src = src; big.alt = '첨부 사진 원본';
    var x = document.createElement('button'); x.type = 'button'; x.className = 'tr-photoview-x'; x.setAttribute('aria-label', '사진 크게 보기 닫기'); x.textContent = '×';
    var cap = document.createElement('span'); cap.className = 'tr-photoview-cap'; cap.textContent = '화면을 톡 하면 닫혀요';
    ov.appendChild(big); ov.appendChild(x); ov.appendChild(cap);
    ov.addEventListener('click', function (e) { e.preventDefault(); closePhotoViewer(); });
    document.body.appendChild(ov);
    photoViewEl = ov;
  }
  try {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && photoViewEl) { try { e.preventDefault(); } catch (e0) {} closePhotoViewer(); }
    });
  } catch (ePV) {}
  function addChips(items) {
    if (!items || !items.length) return;
    /* v806 (steering) — 내부 영문 명령 토큰(open_screen · screen 등 snake_case·영문 전용) 100% 필터링: 한글 추천 칩만 노출 */
    items = items.filter(function (t) {
      var x = String(t == null ? '' : t).trim();
      if (!x) return false;
      if (/^[a-z0-9_]+$/i.test(x)) return false;
      if (!/[가-힣]/.test(x) && /^[\x20-\x7E]+$/.test(x)) return false;
      return true;
    });
    if (!items.length) return;
    var wrap = document.createElement('div'); wrap.className = 'tr-qchips';
    items.slice(0, 4).forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tr-qchip'; b.textContent = t;
      b.addEventListener('click', function () { if (!state.busy) handleUserText(t, { via: 'chip' }); });
      wrap.appendChild(b);
    });
    bubbles.appendChild(wrap); scrollBottom();
  }
  /* v811b — 기본 idle·듣기·말하기 상태는 «레키» 옆 파장으로만 표현(문구 숨김).
     오류/중요 안내(음성 실패·0원 모드 등)일 때만 짧게 상태 문구 표시 · 스크린 리더 aria-label 유지 */
  var STATUS_NOTICE_RE = /(음성|마이크|실패|오류|권한|잠시 안|0원|무료 간편|복구|멈췄|찾지 못|쉿|조용히 글씨로|접수|피드백|잠금|비밀번호)/;
  function setStatus(txt) {
    try {
      var t = txt == null ? '' : String(txt);
      rekkiStatus.textContent = t;
      var notice = STATUS_NOTICE_RE.test(t);
      rekkiStatus.classList.toggle('is-notice', notice);
      rekkiStatus.setAttribute('aria-label', '레키 상태: ' + t);
      var eqEl = document.getElementById('eq');
      var waveLabel = notice ? t : (state.rec ? '듣고 있어요' : (state.speaking ? '레키가 말하고 있어요' : (state.thinking ? '생각 중이에요' : '준비됐어요')));
      if (eqEl) eqEl.setAttribute('aria-label', '레키 상태: ' + waveLabel);
      var titleEl = document.querySelector('.tr-chat-title');
      if (titleEl) titleEl.setAttribute('aria-label', '레키 상태: ' + t);
      try { window.__talkStatus = { text: t, notice: notice, wave: waveLabel }; } catch (eSt0) {}
    } catch (e) {}
  }

  /* ══ 8-b. 채팅방 글 지우기 (v801n) ═══════════════════════════════════
     말: "채팅방 글 지워줘" · "챗팅방 글 삭제" · "대화 지워" · "글 다 지워" · "말풍선 지워" ·
         "대화방 비워" · "대화 초기화" · "글 없애" · "다 없애" 등 → 네트워크 없이 즉시
     손: 톡방 머리줄 [지우기] 버튼 → 같은 동작
     #bubbles 말풍선 · 대화 기록(state.history) · 관련 저장소를 모두 비우고
     안내 1줄 + 기본 추천 칩 3개만 남긴다. 연속 대화(state.continuous)는 그대로 이어간다. */
  function matchChatClearCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (matchScreenCmd(s)) return null;     /* "화면 없애" 같은 화면 크기 명령은 양보 */
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|요금표|표준\s*요금|까지|본\s*앱|지도|경로|전화|문자|노래방)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    var verb = /(지워|지우|지움|지운|삭제|삭제해|없애|없애줘|비워|비우|초기화|리셋|클리어|clean|clear)/i;
    if (/(채팅방|챗팅방|채팅창|채팅|챗팅|대화방|대화|말풍선|톡방|메시지|글|기록|내용)/.test(t) && verb.test(t)) return { kind: 'clear' };
    if (/(지워|지우|삭제|비워|초기화|리셋|없애).{0,6}(채팅|챗팅|대화|말풍선|톡방)/.test(t)) return { kind: 'clear' };
    if (/^(다|모두|전부|전부다|싹|모조리|아예)(다)?(없애|지워|지우|삭제|비워|비우|초기화|리셋)(줘|봐|버려|줘요)?$/.test(t)) return { kind: 'clear' };
    if (/(다|모두|전부|싹)(없애|지워|지우|삭제|비워)(줘|봐|버려|줘요)?$/.test(t) && t.length <= 12) return { kind: 'clear' };
    /* 대상 없이 «지워줘» «삭제해줘» «없애» «비워줘» «초기화»처럼 짧게만 말해도 지우기로 (v801n3) */
    if (/^(채팅|챗팅|대화|글|말풍선|기록)?(을|를|좀|다|모두|전부|싹|아예)?(지워|지우|삭제|없애|비워|비우|초기화|리셋|클리어)(해줘|해|줘|봐|버려|줘요)?$/.test(t)) return { kind: 'clear' };
    return null;
  }
  function clearChatStorage() {
    try {
      var stores = [window.localStorage, window.sessionStorage];
      for (var si = 0; si < stores.length; si++) {
        var st = stores[si]; if (!st) continue;
        for (var i = st.length - 1; i >= 0; i--) {
          var k = st.key(i) || '';
          if (/talk[-_:.]?(chat|room|bubble|hist|log|msg|mem)|chat[-_:.]?(hist|log|store|room)|말풍선/i.test(k)) {
            try { st.removeItem(k); } catch (e0) {}
          }
        }
      }
    } catch (e) {}
  }
  /* ══ v803fix — 채팅 지우기 되돌리기(복구): 지우기 직전 대화(최대 최근 50개)를 localStorage 에 백업해 둔다 ══ */
  var CHAT_UNDO_KEY = 'rk_talk_undo_v1';
  function saveChatBackup() {
    try {
      var rows = $$('#bubbles .tr-msg', bubbles);
      var arr = [];
      rows.forEach(function (m) {
        var who = m.classList.contains('user') ? 'user' : (m.classList.contains('ai') ? 'ai' : '');
        if (!who || m.classList.contains('pending')) return;
        var bub = m.querySelector('.tr-bub'); if (!bub) return;
        var txt = '';
        var kids = bub.childNodes;
        for (var i = 0; i < kids.length; i++) {
          var n = kids[i];
          if (n.nodeType === 3) txt += n.textContent || '';
          else if (n.nodeType === 1 && n.tagName === 'SPAN' && !n.classList.contains('tr-dots')) txt += ' ' + (n.textContent || '');
        }
        txt = String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
        var imgEl = bub.querySelector('img.tr-bub-img');
        var img = '';
        if (imgEl && imgEl.src && imgEl.src.indexOf('data:image') === 0 && imgEl.src.length <= 180000) img = imgEl.src;
        if (!txt && !img) return;
        if (txt === CLEAR_NOTICE && !img) return;   /* 지우기 안내 한 줄은 백업하지 않는다 */
        arr.push(img ? { who: who, text: txt, image: img } : { who: who, text: txt });
      });
      arr = arr.slice(-50);
      if (!arr.length) return false;
      var store = { at: Date.now(), items: arr };
      localStorage.setItem(CHAT_UNDO_KEY, JSON.stringify(store));
      try { window.__talkChatUndo = store; } catch (eU2) {}
      return true;
    } catch (eU) { return false; }
  }
  function readChatBackup() {
    try {
      var raw = localStorage.getItem(CHAT_UNDO_KEY);
      if (!raw) return null;
      var j = JSON.parse(raw);
      if (!j || !Array.isArray(j.items) || !j.items.length) return null;
      return j.items.slice(-50);
    } catch (eR) { return null; }
  }
  function matchChatRestoreCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (matchScreenCmd(s)) return null;
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|요금표|까지|본\s*앱|지도|경로|전화|문자|노래방)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    if (/(지난|이전|아까|방금|직전|전에|앞에).{0,8}(채팅|대화|글|내용|메시지|말)/.test(t)) return { kind: 'chatrestore' };
    if (/(채팅|대화|글|내용|메시지).{0,8}(복구|복원|되돌|돌려|살려|가져와|가져)/.test(t)) return { kind: 'chatrestore' };
    if (/^(방금|직전|아까)?지운(거|것|글|대화|채팅|내용)?(을)?(살려|복구|복원|되돌|돌려|보여|가져)/.test(t)) return { kind: 'chatrestore' };
    if (/^(채팅|대화|글)(을|를)?(되돌리기|되돌려|복구|복원|되살려)/.test(t)) return { kind: 'chatrestore' };
    return null;
  }
  function restoreChatBackup() {
    var items = readChatBackup();
    if (!items || !items.length) return false;
    state.chatGen = (state.chatGen || 0) + 1;
    hideTyping(); hideUserTyping();
    clearAttach();
    try { bubbles.innerHTML = ''; bubbles.scrollTop = 0; } catch (e) {}
    var hist = [];
    items.forEach(function (it) {
      var who = it.who === 'user' ? 'user' : 'ai';
      try { addBubble(who, it.text || '', it.image ? { image: it.image } : undefined); } catch (e) {}
      if (it.text) hist.push({ role: who === 'user' ? 'user' : 'assistant', content: it.text });
    });
    state.history = hist.slice(-24);
    state.turns = hist.length;
    state.thinking = false; state.busy = false;
    try { localStorage.removeItem(CHAT_UNDO_KEY); } catch (e) {}
    try { window.__talkChatRestored = items.length; } catch (e2) {}
    noteActivity();
    updateRekki(); updateAuto(); updateGrabLabel();
    try { scrollBottom(); } catch (eS) {}
    return true;
  }
  function clearChatRoom() {
    try { stopGreetingRotate(); } catch (eGrC) {}
    saveChatBackup();   /* v803fix — 지우기 직전 대화를 백업(최대 최근 50개) — «지난 대화 보여줘» 로 복구 */
    state.chatGen = (state.chatGen || 0) + 1;
    hideTyping(); hideUserTyping();
    clearAttach();
    state.history = [];
    state.turns = 0;
    state.thinking = false; state.busy = false;
    clearChatStorage();
    try { bubbles.innerHTML = ''; bubbles.scrollTop = 0; } catch (e) {}
    addBubble('ai', CLEAR_NOTICE);
    /* v803fix — 지우기 뒤 옛날 예시 칩 3개(CCTV 보여줘·매송 IC…·표준 요금표 띄워줘)는 넣지 않는다: 안내 한 줄만 남긴다 */
    noteActivity();
    updateRekki(); updateAuto(); updateGrabLabel();
  }

  /* ══ 9. 말 걸기 → /api/intent(2단계 이해) + / (레키 답변) + /api/tts ═══ */
  function applyIntent(intent, q) {
    if (!intent) return null;
    var it = String(intent.intent || ''), tool = String(intent.tool || '');
    var cmd = String(intent.command || '').trim();
    var actStr = String(intent.action || '').trim();   /* v804 — 서버가 action:'전국관제 사용법' 등도 내려준다 */
    var raw = (cmd || q || '').trim();
    var all = (cmd + ' ' + q).trim();
    /* v808 — 타건음 음소거/해제(모델이 close·닫아로 보내도 여기서 타건음 명령을 우선) */
    var tsI = matchTypeSoundCmd(q) || matchTypeSoundCmd(raw);
    if (tsI) return { kind: 'typesnd', res: applyTypeSoundCmd(tsI) };
    /* v801r — 유튜브 목록 숨기기/다시 보기 */
    var ylI = matchYtListCmd(q) || matchYtListCmd(raw);
    if (ylI) return { kind: 'ytlist', res: applyYtListCmd(ylI), show: !!ylI.show };
    /* v801q+ — 전화/문자: 번호 대기 문맥 유지 + tel:/sms: 즉시 연결 */
    var phI = matchPhoneActionCmd(q) || matchPhoneActionCmd(raw);
    if (phI) return { kind: 'phone', res: applyPhoneAction(phI) };
    /* v801q — 말로: 메인으로 끌어오기 · 창 닫기 · 좌우 순환 · 음악 정지 (다른 명령보다 먼저) */
    var pullI = matchPullCenterCmd(raw) || matchPullCenterCmd(q);
    if (pullI) return { kind: 'pull', res: applyPullCenter(pullI.side) };
    var stopI = matchStopMusicCmd(raw) || matchStopMusicCmd(q);
    if (stopI) { stopMusic(); return { kind: 'stopmusic' }; }
    var closeI = matchCardCloseCmd(raw) || matchCardCloseCmd(q);
    if (closeI) return { kind: 'close', res: applyCardClose(closeI.side) };
    var cycI = matchCycleCmd(raw) || matchCycleCmd(q);
    if (cycI) return { kind: 'cycle', res: applyCycle(cycI.dir) };
    /* 말로 좌·우 칸에 화면 준비 (v801p) */
    var slotI = matchSlotAssignCmd(raw) || matchSlotAssignCmd(q);
    if (slotI) { var slotR = applySlotAssign(slotI); return { kind: 'slot', side: slotR.side, view: slotR.view, label: slotR.label }; }
    /* 말로 화면 크기 조절 (v801m) */
    var szI = matchScreenCmd(raw) || matchScreenCmd(q);
    if (szI) { var szR = applyScreenCmd(szI); return { kind: 'screen', size: szR }; }
    /* v802 — 전체 메뉴 보여줘 → 유리 폴더/아이콘 화면 */
    var gmI = matchGlassMenuCmd(q) || matchGlassMenuCmd(raw);
    if (gmI) { openAllMenu('all'); return { kind: 'glassmenu' }; }
    /* v814c (steering) — “다보여줘” 계열 보호 */
    var saI = matchShowAllCtxCmd(q) || matchShowAllCtxCmd(raw);
    if (saI) {
      if (saI.pair) { var saIR = applyMultiCmd({ kind: 'multi', n: 2, layout: ['cctv', 'route'], pair: 'mapCctv', label: '지도 + 도로 CCTV 2분할' }); return { kind: 'multi', res: saIR }; }
      return { kind: 'showask' };
    }
    /* v804 — 배경 효과 · 멀티 모니터 (모델이 의도를 되짚어 준 경우에도 로컬 처리) */
    var bgI = matchBgFxCmd(q) || matchBgFxCmd(raw);
    if (bgI) return { kind: 'bgfx', res: applyBgFxCmd(bgI) };
    var mmI = matchMultiCmd(q) || matchMultiCmd(raw) || matchMultiCmd(all);
    if (mmI) { var mmIR = applyMultiCmd(mmI); return { kind: 'multi', res: mmIR }; }
    var nwI = matchNationwideCmd(q) || matchNationwideCmd(raw);
    if (nwI) { openPublicBoard(false); return { kind: 'nationwide' }; }
    /* v804 (steering) — 볼륨 단계(모델 경로에도 로컬 처리) */
    var volI = matchVolumeCmd(q) || matchVolumeCmd(raw);
    if (volI) return { kind: 'vol', res: applyVolumeCmd(volI) };
    /* v804 (steering #438) — 서버가 intent:'help' · action:'전국관제 사용법' 을 내려보내도 유튜브 탭에 머물지 않고
       무조건 내장 경로·지도/관제 뷰로 직통 전환 */
    if (/관제/.test(actStr + ' ' + all) && !/(유튜브|유투브|틀어|재생|노래\s*틀|음악\s*틀)/.test(q + ' ' + raw)) {
      openPublicBoard(false);
      return { kind: 'nationwide' };
    }
    /* CCTV — v807i: “CCTV 카메라 설치되어 있는 지역” → 내 주변 CCTV 지도 핀 뷰 직통 */
    if (it === 'cctv' || tool === 'cctv' || /^(cctv|씨씨티브이|씨씨티비|시씨티비|씨티비|시티비)/i.test(raw)) {
      if (/(설치|지역|위치|어디|핀|구역|분포)/.test(all) && !/(영상\s*(보여|틀어|켜)|분할|개수)/.test(all)) {
        openCctvMapPins();
        return { kind: 'cctvmap' };
      }
      openView('cctv', { raw: raw || q }); try { openGenuineCctv(''); } catch (eGcD) {} return { kind: 'cctv' };
    }
    /* 경로 지도 — v807b: route_map · navi · maps + 노선지도·위치노선·경로·길안내·길찾기 직통
       v807i — 워커 action “매송에서 목감 사거리까지 경로” 를 그대로 이어 받아 즉시 지도를 연다(명령+질문 꼬리 제거) */
    var rmI = (typeof matchRouteMapCmd === 'function') ? matchRouteMapCmd(all) : null;
    var rmIsShowOnly = rmI && !rmI.hasPlace && (rmI.reshow || rmI.show) && !(cmd && parseRoute(cmd)) && !(q && parseRoute(q));
    if (rmIsShowOnly) {
      /* v807i — “경로 화면 보여줘”·“경로가 안 보여 화면에”: 그릴 경로가 있으면 즉시 다시 그리고, 없으면 AI 가 맥락으로 경로 명령을 만들게 넘긴다 */
      var showOnlyCmd = '';
      if (state.route && state.route.o && state.route.d) showOnlyCmd = state.route.o.name + '에서 ' + state.route.d.name + '까지' + (state.route.via ? ' ' + state.route.via.name + ' 경유' : '');
      else if (state.lastRouteCmd) showOnlyCmd = state.lastRouteCmd;
      if (showOnlyCmd) {
        openView('route', { cmd: showOnlyCmd, raw: q });
        return { kind: 'route', cmd: showOnlyCmd, promise: state.routePromise || null };
      }
      return null;
    }
    if (it === 'route_map' || tool === 'route_map' || it === 'navi' || it === 'maps' || (rmI && !rmIsShowOnly) || /(에서|부터).*까지/.test(all)) {
      if (/(본\s*앱|앱\s*열어)/.test(all)) { openView('main', { raw: raw || q }); return { kind: 'main' }; }
      var routeCmd = '';
      if (cmd && parseRoute(cmd)) routeCmd = cmd;
      else if (rmI && rmI.cmd && rmI.hasPlace && parseRoute(rmI.cmd)) routeCmd = rmI.cmd;
      else if (q && parseRoute(q)) routeCmd = q;
      else if (rmI && rmI.cmd) routeCmd = rmI.cmd;
      else if (/(에서|부터).*까지/.test(cmd)) routeCmd = cmd;
      else routeCmd = (raw || q || '경로 지도 열어줘');
      if (/(경로\s*(?:가|이)?\s*안\s*보|안\s*보여\s*화면에)/.test(q + ' ' + raw)) {
        var showCmd = (state.route && state.route.o && state.route.d) ? (state.route.o.name + '에서 ' + state.route.d.name + '까지' + (state.route.via ? ' ' + state.route.via.name + ' 경유' : '')) : (state.lastRouteCmd || routeCmd);
        openView('route', { cmd: showCmd, raw: q });
        return { kind: 'route', cmd: showCmd, promise: state.routePromise || null };
      }
      openView('route', { cmd: routeCmd, raw: q });
      return { kind: 'route', cmd: routeCmd, promise: state.routePromise || null };
    }
    /* 표준 요금표 */
    if (/(표준\s*요금|요금표|표준요금계산서|구난요금표)/.test(all) && /(띄워|보여|열어|켜|줘|화면|전체|볼래|보자)/.test(all)) { openView('fee', { raw: raw || q }); return { kind: 'fee' }; }
    /* 유튜브 — 말하면 위 화면에 플레이어를 바로 연다 (v801h)
       /api/intent 는 "유튜브에서 임영웅 틀어줘" 도 command 를 "유튜브 열어줘" 로 줄여 주므로
       검색어는 교정된 전체 발화(q)에서 뽑는다. */
    var ytSrc = (q && /(유튜브|유투브|youtube)/i.test(q)) ? q : raw;
    if (/(유튜브|유투브|youtube)/i.test(ytSrc) && (isYoutubeCommand(ytSrc) || /app_open|youtube/i.test(it + ' ' + tool))) {
      openView('youtube', { query: ytSrc, raw: ytSrc });
      return { kind: 'youtube', q: ytState.q || '', promise: state.ytPromise || null };
    }
    /* 네이버 검색 */
    if (/네이버/i.test(raw) && /(검색|찾아|열어|보여|지도|날씨|블로그)/.test(raw)) {
      openView('naver', { query: raw, engine: 'naver', raw: raw });
      return { kind: 'naver', kw: state.naverKw || '', engine: 'naver' };
    }
    /* 본 앱 */
    if (/(본\s*앱|앱\s*열어|앱\s*화면|24시\s*앱)/.test(all)) { openView('main', { raw: raw || q }); return { kind: 'main' }; }
    /* 닫기 · 처음 */
    if (/^(닫아|닫아줘|그만|치워|홈|처음|처음으로)$/.test(String(q || '').replace(/\s+/g, ''))) {
      if (/(그만|꺼|끄|정지|멈춰|스톱|중지|그만해)/.test(String(q || ''))) stopMusic();   /* v801q — 음악·유튜브 정지 */
      openView('home'); return { kind: 'home' };
    }
    return null;
  }
  function applyLocalOnly(q) {
    /* 모델 없이도 분명한 말은 바로 (속도) */
    var s = String(q || '').replace(/\s+/g, ' ').trim();
    /* v808 — 타건음 음소거/해제 */
    var tsL = matchTypeSoundCmd(s);
    if (tsL) return { kind: 'typesnd', res: applyTypeSoundCmd(tsL) };
    /* v801r — 유튜브 목록 숨기기/다시 보기 */
    var ylL = matchYtListCmd(s);
    if (ylL) { var ylLR = applyYtListCmd(ylL); return { kind: 'ytlist', res: ylLR, show: !!ylLR.show }; }
    /* v801q+ — 전화/문자: 번호 대기 문맥 유지 + tel:/sms: 즉시 연결 */
    var phL = matchPhoneActionCmd(s);
    if (phL) return { kind: 'phone', res: applyPhoneAction(phL) };
    /* v801q — 말로: 메인으로 끌어오기 · 창 닫기 · 좌우 순환 · 음악 정지 */
    var pullL = matchPullCenterCmd(s);
    if (pullL) return { kind: 'pull', res: applyPullCenter(pullL.side) };
    var stopL = matchStopMusicCmd(s);
    if (stopL) { stopMusic(); return { kind: 'stopmusic' }; }
    var closeL = matchCardCloseCmd(s);
    if (closeL) return { kind: 'close', res: applyCardClose(closeL.side) };
    var cycL = matchCycleCmd(s);
    if (cycL) return { kind: 'cycle', res: applyCycle(cycL.dir) };
    var slotL = matchSlotAssignCmd(s);
    if (slotL) { var slotLR = applySlotAssign(slotL); return { kind: 'slot', side: slotLR.side, view: slotLR.view, label: slotLR.label }; }
    var szL = matchScreenCmd(s);
    if (szL) { var szLR = applyScreenCmd(szL); return { kind: 'screen', size: szLR }; }
    var gmL = matchGlassMenuCmd(s);
    if (gmL) { openAllMenu('all'); return { kind: 'glassmenu' }; }
    var saL = matchShowAllCtxCmd(s);
    if (saL) {
      if (saL.pair) { var saLR = applyMultiCmd({ kind: 'multi', n: 2, layout: ['cctv', 'route'], pair: 'mapCctv', label: '지도 + 도로 CCTV 2분할' }); return { kind: 'multi', res: saLR }; }
      return { kind: 'showask' };
    }
    var bgL = matchBgFxCmd(s);
    if (bgL) return { kind: 'bgfx', res: applyBgFxCmd(bgL) };
    var mmL = matchMultiCmd(s);
    if (mmL) { var mmLR = applyMultiCmd(mmL); return { kind: 'multi', res: mmLR }; }
    var sitL = matchSituationMonitorCmd(s);
    if (sitL) { var sitLR = applySituationMonitorCmd(sitL); return { kind: 'multi', res: sitLR }; }
    var cctvL = matchCctvDirectCmd(s);
    if (cctvL) { var cctvLR = applyCctvDirectCmd(cctvL); return { kind: 'cctv', res: cctvLR }; }
    var nwL = matchNationwideCmd(s);
    if (nwL) { openPublicBoard(false); return { kind: 'nationwide' }; }
    var volL = matchVolumeCmd(s);
    if (volL) return { kind: 'vol', res: applyVolumeCmd(volL) };
    if (isYoutubeCommand(s)) {
      openView('youtube', { query: s, raw: s });
      return { kind: 'youtube', q: ytState.q || '', promise: state.ytPromise || null };
    }
    var rmL = (typeof matchRouteMapCmd === 'function') ? matchRouteMapCmd(s) : null;
    if (rmL && !rmL.hasPlace && (rmL.reshow || rmL.show)) {
      /* v807i — “경로 화면 보여줘”·“경로가 안 보여”: 그릴 경로가 있으면 바로 다시 그리고, 없으면 AI 맥락 경로 명령을 받게 넘긴다 */
      var showL = '';
      if (state.route && state.route.o && state.route.d) showL = state.route.o.name + '에서 ' + state.route.d.name + '까지' + (state.route.via ? ' ' + state.route.via.name + ' 경유' : '');
      else if (state.lastRouteCmd) showL = state.lastRouteCmd;
      if (!showL) return null;
      openView('route', { cmd: showL, raw: s });
      return { kind: 'route', cmd: showL, promise: state.routePromise || null };
    }
    if (rmL) {
      openView('route', { cmd: rmL.cmd, raw: s });
      return { kind: 'route', cmd: rmL.cmd, promise: state.routePromise || null };
    }
    if (/(에서|부터).*까지/.test(s)) {
      openView('route', { cmd: s, raw: s });
      return { kind: 'route', cmd: s, promise: state.routePromise || null };
    }
    return null;
  }
  function saveMem(user, assistant, intent, command) {
    fetchJSON(W + '/api/mem', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid: SID, user: user, assistant: assistant, intent: logActText(intent || ''), command: logActText(command || '') })
    }, 6000).catch(function () {});
  }
  async function actionReply(act) {
    if (act.kind === 'typesnd') return (act.res && act.res.reply) || '네!';
    if (act.kind === 'ytlist') return act.show ? '위 화면의 유튜브 추천 목록을 다시 보여드렸어요!' : '위 화면의 유튜브 추천 목록을 숨기고 영상만 남겼어요!';
    if (act.kind === 'slot') return slotReplyText(act);
    if (act.kind === 'phone') return act.res && act.res.reply ? act.res.reply : '네!';
    if (act.kind === 'pull') return pullReplyText(act.res);
    if (act.kind === 'close') return closeReplyText(act.res);
    if (act.kind === 'cycle') return cycleReplyText(act.res);
    if (act.kind === 'stopmusic') return '네! 음악을 멈췄어요.';
    if (act.kind === 'screen') return sizeReplyText(act.size);
    if (act.kind === 'route') {
      var R = null;
      try { R = act.promise ? await act.promise : null; } catch (e) {}
      if (R && R.ok) return '네! ' + R.o.name + '에서 ' + (R.via ? R.via.name + ' 경유 ' : '') + R.d.name + '까지 약 ' + R.km + '킬로미터, 약 ' + R.min + '분 걸려요. 위 화면 지도에 띄웠어요.';
      if (!act.cmd || !parseRoute(act.cmd)) return '네! 내장 경로 지도를 바로 열었어요. 출발지와 도착지를 말하면 경로를 그려 드려요.';
      return '경로를 찾지 못했어요. 출발지와 도착지를 조금 더 정확히 말씀해 주세요.';
    }
    if (act.kind === 'cctvmap') return '네! 내 주변 CCTV 카메라 설치 위치를 지도에 핀으로 표시했어요. 핀을 누르면 카메라 이름과 거리를 알려 드려요.';
    if (act.kind === 'cctv') return '네! 내 주변 도로 CCTV 영상을 위 화면에 깔았어요. 카드를 톡 하면 크게 볼 수 있어요.';
    if (act.kind === 'fee') return '네! 표준 요금표를 위 화면에 띄웠어요. 톤수와 거리를 말씀하시면 요금을 계산해 드릴게요.';
    if (act.kind === 'youtube') {
      var yres = null;
      try { yres = act.promise ? await act.promise : null; } catch (eYt) {}
      if (yres && yres.ok) {
        if (yres.empty) return '네! 위 화면에 유튜브를 바로 열었어요!';
        return '네! ‘' + yres.q + '’ 영상을 위 화면에 틀었어요!';
      }
      if (yres && yres.stale) return '네! 위 화면에 유튜브를 열었어요.';
      return '유튜브 영상을 찾지 못했어요. 위 화면의 버튼으로 유튜브를 열어 드릴게요.';
    }
    if (act.kind === 'naver') {
      var kw = act.kw || '';
      var nm = (act.engine === 'youtube') ? '유튜브' : '네이버';
      if (kw) return '네! ' + nm + '에서 ‘' + kw + '’ 검색을 준비했어요. 위 화면의 버튼을 누르면 바로 열려요.';
      return '네! ' + nm + ' 화면을 위에 열었어요.';
    }
    if (act.kind === 'main') return isOwnerAdmin() ? '네! 본 앱을 위 화면에 열게요.' : '본 앱은 사장님 전용 화면이에요. 고객은 톡방 안 기능을 바로 쓸 수 있어요.';
    if (act.kind === 'home') return '네, 처음 화면으로 돌아왔어요.';
    if (act.kind === 'glassmenu') return '네! 유리 폴더 전체 메뉴를 폈어요. 폴더를 톡 하면 그 자리에서 아이콘이 펼쳐져요.';
    if (act.kind === 'bgfx') return act.res && act.res.reply ? act.res.reply : '네!';
    if (act.kind === 'showask') return '어떤 화면을 같이 띄울까요? «지도와 CCTV 보여줘»처럼 말씀해 주세요.';
    if (act.kind === 'multi') return multiReplyText(act.res);
    if (act.kind === 'nationwide') return '네! 전국 관제 지도를 위 모니터에 바로 열었어요. 지도에서 전국을 한눈에 보고, 도로 CCTV도 바로 이어서 볼 수 있어요.';
    if (act.kind === 'vol') return act.res && act.res.reply ? act.res.reply : '네!';
    return '네!';
  }
  /* v808 — 앱이 직접 처리한 턴도 /api/chat-logs 에 남긴다 · 음성 대화 턴은 voice: 1 (via:'voice') */
  /* v809 #488 — action·command 가 객체여도 “[object Object]” 로 저장되지 않게 사람이 읽는 문자열로 */
  function logActText(v) {
    if (v == null) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    if (typeof v === 'object') {
      try {
        var lb = v.label || v.text || v.name || v.title || v.kind || v.act || v.action || v.cmd || '';
        if (typeof lb === 'string' && lb) {
          var ex = (v.n != null && typeof v.n !== 'object' && String(lb).indexOf(String(v.n)) < 0) ? (' ' + v.n) : '';
          return lb + ex;
        }
        var js = ''; try { js = JSON.stringify(v); } catch (eJ) { js = ''; }
        return js ? js.slice(0, 80) : '';
      } catch (e0) { return ''; }
    }
    var s0 = ''; try { s0 = String(v); } catch (e1) { s0 = ''; }
    return (s0 === '[object Object]') ? '' : s0;
  }
  function talkLogTurn(user, reply, intent, via) {
    try {
      var it = logActText((intent && typeof intent === 'object') ? intent.intent : intent).replace(/[^a-z_]/gi, '').slice(0, 16);
      var cmd = logActText((intent && typeof intent === 'object') ? (intent.command != null ? intent.command : intent.action) : '');
      if (cmd === '[object Object]') cmd = '';
      if (cmd.length > 80) cmd = cmd.slice(0, 80);
      var voice = (via === 'voice') ? 1 : 0;
      var payload = JSON.stringify({ sid: SID, ts: Date.now(), user: String(user || '').slice(0, 300), reply: String(reply || '').slice(0, 600),
        action: cmd, intent: it, via: voice ? 'voice' : 'rule', voice: voice, ver: 'v809' });
      fetch(W + '/api/chat-log', { method: 'POST', mode: 'cors', keepalive: true, cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: payload })['catch'](function () {});
      try { window.__talkChatLogSent = (window.__talkChatLogSent || 0) + 1; window.__talkChatLogLast = { user: user, reply: reply, via: voice ? 'voice' : 'rule', voice: voice, intent: it }; } catch (eL0) {}
    } catch (e) {}
  }
  function finishWithReply(reply, intent, ai, extra) {
    hideTyping();
    state.thinking = false; state.busy = false;
    addBubble('ai', reply, (extra && extra.dom) ? { dom: extra.dom } : undefined);
    state.history.push({ role: 'assistant', content: reply });
    if (state.history.length > 24) state.history = state.history.slice(-24);
    saveMem(state.history[state.history.length - 2] ? state.history[state.history.length - 2].content : '', reply,
      logActText((intent && intent.intent) || (ai && ai.intent) || ''), logActText((intent && intent.command) || (ai && ai.command) || ''));
    try { if (!ai) talkLogTurn(state.lastUserText || '', reply, intent, state.lastVia || 'text'); } catch (eLog0) {}
    speak(reply, { onDone: finishTurn });
  }

  async function handleUserText(text, opts) {
    opts = opts || {};
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    text = fixPlaceNames(text);   /* v807b — 출발·도착 맥락 윈치/윈주 → 원주 교정 */
    text = fixTalkTypos(text);    /* v809 #486 — “젆화걸기” 등 전화 오타 → 전화 */
    try { if (state.photoAnswer) setPhotoAnswer(false); } catch (ePaCh) {}   /* v809 — 새 대화가 시작되면 사진 판독 슬림 모드 해제 */
    try { if (typeof photoAr !== 'undefined' && photoAr && photoAr.open) closePhotoAr(false); } catch (ePaCh2) {}   /* v814b — 새 대화 시작 시 AR 사진 판독 집중 뷰 닫기 */
    state.started = true;   /* v805 — 첫 화면(fresh 43%) 종료 → 대화 시작 */
    state.lastVia = (opts && opts.via) ? String(opts.via) : 'text';
    state.lastUserText = text;
    try { stopGreetingRotate(); } catch (eGr0) {}   /* v808 — 대화 시작 = 순환 첫인사 자동 정지 */
    if (state.lastVia === 'voice') { try { voiceYtDuck(true); } catch (eYtDk1) {} }
    /* v811b — 호칭 버그 수정: «레키야»처럼 이름만 부르면 사용자를 «레키»라고 부르지 않고 «네, 말씀하세요!»로 응답 */
    var wakeOnly = text.replace(/[\s,.!?~…。！？]+/g, '');
    if (/^(레키야|레키|렉키야|렉키|헤이레키|야레키)$/.test(wakeOnly)) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      try { window.__talkWakeReply = { text: text, reply: '네, 말씀하세요!' }; } catch (eWk0) {}
      finishWithReply('네, 말씀하세요!', { intent: 'wake', command: 'wake' }, null);
      return;
    }
    /* v808 — 타건음 무음/해제 명령 최우선 로컬 처리(«무음» 요청이 close(닫아)로 오발동해 화면이 닫히던 것 차단) */
    var tsCmd0 = matchTypeSoundCmd(text);
    if (tsCmd0) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var tsRes0 = applyTypeSoundCmd(tsCmd0);
      finishWithReply(tsRes0.reply, { intent: 'typesnd', command: tsRes0.action }, null);
      return;
    }
    /* v814c (steering) — “다보여줘/다보옂뎌” 오타: 다보탑 설명 금지 → 직전 맥락(지도+CCTV) 2분할 또는 어떤 화면인지 안내 */
    var saCmd0 = matchShowAllCtxCmd(text);
    if (saCmd0) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      if (saCmd0.pair) {
        var saRes0 = applyMultiCmd({ kind: 'multi', n: 2, layout: ['cctv', 'route'], pair: 'mapCctv', label: '지도 + 도로 CCTV 2분할' });
        finishWithReply(multiReplyText(saRes0), { intent: 'multi', command: '지도와 도로 CCTV 2분할' }, null);
      } else {
        finishWithReply('어떤 화면을 같이 띄울까요? «지도와 CCTV 보여줘»처럼 말씀해 주세요.', { intent: 'chat', command: '' }, null);
      }
      return;
    }
    /* v803 — 만능 카메라 오버레이가 열려 있으면 “사진 찍어”·사진에 대한 질문을 카메라 모듈이 먼저 받는다 */
    try { if (window.__talkCam && typeof window.__talkCam.handleTalkText === 'function' && window.__talkCam.handleTalkText(text)) return; } catch (eCam) {}
    /* v809 #484 — “이전 화면으로 다시 돌아가.” → 잡담 이탈 대신 실제 이전 뷰 복귀 */
    var backCmd0 = matchBackViewCmd(text);
    if (backCmd0) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var backVia0 = goBackView();
      finishWithReply(backVia0 ? '네! 이전 화면으로 돌아갔어요.' : '돌아갈 이전 화면이 없어요. 지금 홈 화면이에요.', { intent: 'back', command: 'goBackView' }, null);
      return;
    }
    /* v809 — 정품 모듈 직통 말귀(단톡방·원링크 출동 상황실·기사 관제·CCTV 4+1/녹화/카메라 지도) */
    var dmCmd0 = matchDirectModuleCmd(text);
    if (dmCmd0) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var dmOk0 = false; try { dmOk0 = openDirectAction(dmCmd0.act, dmCmd0.name); } catch (eDm0) {}
      var dmReply0 = dmOk0 ? dmCmd0.reply : ('‘' + dmCmd0.name + '’을 열지 못했어요. 잠시 뒤 다시 말해 주세요.');
      if (dmCmd0.act === 'gate:nc' && !isOwnerAdmin()) dmReply0 = '전국 관제 상황실은 관리자 인증이 필요해요. 비밀번호 4자리를 입력해 주세요.';
      finishWithReply(dmReply0, { intent: 'module', command: dmCmd0.act }, null);
      return;
    }
    /* v811 — 「바로출동」 위치기반 CCTV 관제: 내 위치·출동·견인·사고·구난·정비·긴출·빵구·펑크·방전 말귀 → 0.1초 즉시 풀스크린 */
    var gnCmd = matchGoNowCmd(text);
    if (gnCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openGoNow({ sym: gnCmd.sym || '' });
      var gnReply = gnCmd.sym
        ? ('네! 바로출동 열었어요. ' + gnCmd.sym + ' 접수 카드에 연락처만 넣고 동의에 체크하면 바로 접수돼요.')
        : '네! 바로출동 — 내 위치 핀 지도에 주변 도로 CCTV를 바로 열었어요. 증상 칩을 고르면 접수 카드가 열려요.';
      finishWithReply(gnReply, { intent: 'gonow', command: 'openGoNow' }, null);
      return;
    }
    /* v811 — 정품 «레키 숏폼»(rk-shorts-v736) 직통: 말귀·카드·폴더가 유튜브 검색으로 새지 않고 정품 모듈을 지연 로딩으로 바로 연다 */
    var shCmd = matchShortsCmd(text);
    if (shCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var shOpened = openTalkBundle('tv', 'shorts');
      if (shCmd.upload) setTimeout(function () { try { if (typeof window.rkShortsUpload === 'function') window.rkShortsUpload(); } catch (eShU) {} }, 1100);
      try { window.__talkShortsDirect = { text: text, upload: !!shCmd.upload, opened: !!shOpened }; } catch (eShD) {}
      finishWithReply(shCmd.upload ? '네! 레키 숏폼에서 바로 올릴 수 있게 카메라·갤러리를 열게요. 60초까지 올라가요.' : '네! 레키 숏폼을 열었어요. 위아래로 넘기면 우리 출동·안내 영상이 한 편씩 이어져요.', { intent: 'shorts', command: 'fn:rkShortsOpen' }, null);
      return;
    }
    /* v804 (steering) — “전국 관제 지도” 最우선 直通: 유튜브 탭에 있어도 절대 유튜브 검색으로 가로채지 않는다 */
    var nwCmd = matchNationwideCmd(text);
    if (nwCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openPublicBoard(false);
      finishWithReply('네! 공개 라이브 전국관제를 바로 열었어요. 지도에서 전국을 한눈에 보고, 도로 CCTV도 바로 이어서 볼 수 있어요.', { intent: 'nationwide', command: nwCmd }, null);
      return;
    }
    /* v807i — 경유지(“매송 경유”): 직전 경로·대화 맥락이 있으면 경유 경로, 없으면 짧게 출발·도착 안내 */
    var viaCmd = matchViaCmd(text);
    if (viaCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      noteActivity(); updateAuto();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var viaFrom = viaCmd.from || '', viaTo = viaCmd.to || '';
      if (!(viaFrom && viaTo)) {
        var ctxR = routeContextRoute();
        if (ctxR) { viaFrom = ctxR.from; viaTo = ctxR.to; }
      }
      if (viaFrom && viaTo) {
        state.pendingVia = '';
        state.busy = true; state.thinking = true; state.turns++;
        state.nationwide = false;
        var vCmdTxt = viaFrom + '에서 ' + viaTo + '까지 ' + viaCmd.via + ' 경유';
        openView('route', { cmd: vCmdTxt, raw: text });
        var vR = null; try { vR = await (state.routePromise || Promise.resolve(null)); } catch (eVr0) { vR = null; }
        var vTxt = (vR && vR.ok) ? ('네! ' + vR.o.name + '에서 ' + (vR.via ? vR.via.name + ' 경유 ' : '') + vR.d.name + '까지 약 ' + vR.km + '킬로미터, 약 ' + vR.min + '분 걸려요. 위 화면 지도에 띄웠어요.')
          : '경로를 찾지 못했어요. 출발지와 도착지를 조금 더 정확히 말씀해 주세요.';
        finishWithReply(vTxt, { intent: 'navi', command: vCmdTxt }, null);
        return;
      }
      state.pendingVia = viaCmd.via;
      finishWithReply('출발지와 도착지를 알려주시면 ' + viaCmd.via + ' 경유로 그려 드릴게요.', { intent: 'navi', command: viaCmd.via + ' 경유' }, null);
      return;
    }
    /* v807i — “CCTV 카메라 설치되어 있는 지역” → 내 주변 CCTV 지도 핀 뷰 직통 */
    var ccmCmd = matchCctvMapCmd(text);
    if (ccmCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openCctvMapPins();
      var ccmItems = []; try { ccmItems = await (state.cctvPinsPromise || Promise.resolve([])); } catch (eCcm0) { ccmItems = []; }
      var ccmTxt = (ccmItems && ccmItems.length) ? ('네! 내 주변 CCTV 카메라 설치 위치 ' + ccmItems.length + '곳을 지도에 핀으로 표시했어요. 핀을 누르면 카메라 이름과 거리를 알려 드려요. [전국 관제] 탭에서 전국 지도도 볼 수 있어요.')
        : '네! 내 주변 CCTV 카메라 설치 지역을 지도로 열었어요. 지금은 주변 목록이 비어 있어요. [전국 관제] 탭에서 전국 지도를 볼 수 있어요.';
      finishWithReply(ccmTxt, { intent: 'cctv', command: 'CCTV 설치 지역 지도' }, null);
      return;
    }
    /* v807 (steering) — 3장 서류 세트 자연어 동의어: 요금표·동의서·계산서 양식 → 해당 탭 직통 오픈 */
    var dsnCmd = (typeof matchDocSetOpenCmd === 'function') ? matchDocSetOpenCmd(text) : null;
    if (dsnCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openDocSet(dsnCmd.page);
      finishWithReply('네! ' + dsnCmd.label + ' — 3장 컬러 서류 세트에서 바로 열었어요. 왼쪽으로 넘기면 구난동의서, 오른쪽으로 넘기면 표준요금 계산서로 이어져요.', { intent: 'docset', command: dsnCmd }, null);
      return;
    }
    /* v807 — 차량번호별 촬영 폴더: “오늘 촬영 묶음 보여줘” · “87노3018 아까 찍은 거 합쳐서 견적 뽑아줘” (로컬 즉시) */
    var pfCmd = (typeof matchPhotoFolderCmd === 'function') ? matchPhotoFolderCmd(text) : null;
    if (pfCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var pfReply = applyPhotoFolderCmd(pfCmd);
      finishWithReply(pfReply, { intent: 'photofolder', command: pfCmd }, null);
      return;
    }
    /* v807 (steering #456) — 견적 질문(예: “5톤견인 평택 아이씨까지 적재5톤 특장차 견인비용”) → 표준 요금표로 금액까지 계산 */
    var qeCmd = (typeof matchQuoteEstimateCmd === 'function') ? matchQuoteEstimateCmd(text) : null;
    if (qeCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setStatus('요금표로 계산하는 중…'); showTyping('표준 요금표 계산');
      (function (q) {
        function fin(rt) {
          var txt = quoteEstimateReply(q, rt || null);
          try { window.__talkQuoteLast = { q: q, rt: rt && rt.ok ? { km: rt.km, min: rt.min } : null, reply: txt }; } catch (e0) {}
          finishWithReply(txt, { intent: 'quote', command: q }, null);
        }
        if (!q.km && q.dest) {
          Promise.resolve().then(function () { return computeRoute(q.from || '현재 위치', q.dest); }).then(function (rt) {
            if (rt && rt.ok) { q.km = rt.km; fin(rt); } else fin(null);
          }).catch(function () { fin(null); });
        } else fin(null);
      })(qeCmd);
      return;
    }
    /* v807b — 내장 경로 지도 직통: “노선지도”·“위치노선”·“위치 노선”·“경로”·“길안내”·“길 안내”·“길찾기”
       외부 지도 앱으로 떠넘기지 않고 talk.html 내장 경로 지도를 바로 연다. 출발~도착이 있으면 그 경로를 그린다. */
    var rmCmd = (typeof matchRouteMapCmd === 'function') ? matchRouteMapCmd(text) : null;
    var rmShow = !!(rmCmd && !rmCmd.hasPlace && (rmCmd.reshow || rmCmd.show));
    var rmOpenCmd = '';
    if (rmShow) {
      /* v807i — “경로 화면 보여줘” · “경로가 안 보여 화면에”: 기존 경로/마지막 경로를 즉시 다시 그린다 */
      if (state.route && state.route.o && state.route.d) rmOpenCmd = state.route.o.name + '에서 ' + state.route.d.name + '까지' + (state.route.via ? ' ' + state.route.via.name + ' 경유' : '');
      else if (state.lastRouteCmd) rmOpenCmd = state.lastRouteCmd;
      if (!rmOpenCmd) rmCmd = null;   /* 그릴 경로가 없으면 AI 가 직전 맥락으로 경로 명령을 만들게 넘긴다 */
    }
    if (rmCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      state.nationwide = false;
      if (rmShow) {
        openView('route', { cmd: rmOpenCmd, raw: text });
        var rmR = null; try { rmR = await (state.routePromise || Promise.resolve(null)); } catch (eRm0) { rmR = null; }
        if (rmR && rmR.ok) {
          finishWithReply('네! ' + rmR.o.name + '에서 ' + (rmR.via ? rmR.via.name + ' 경유 ' : '') + rmR.d.name + '까지 약 ' + rmR.km + '킬로미터, 약 ' + rmR.min + '분 걸려요. 위 화면 지도에 다시 띄웠어요.', { intent: 'navi', command: rmOpenCmd }, null);
        } else if (state.route && state.route.coords && state.route.coords.length) {
          finishWithReply('네! 위 화면 지도에 경로를 다시 띄웠어요.', { intent: 'navi', command: rmOpenCmd }, null);
        } else {
          finishWithReply('경로를 찾지 못했어요. 출발지와 도착지를 조금 더 정확히 말씀해 주세요.', { intent: 'navi', command: rmOpenCmd }, null);
        }
        return;
      }
      openView('route', { cmd: rmCmd.cmd, raw: text });
      if (rmCmd.hasPlace) {
        var rmAct = { kind: 'route', cmd: rmCmd.cmd, promise: state.routePromise || null };
        var rmTxt = await actionReply(rmAct);
        finishWithReply(rmTxt, { intent: 'navi', command: rmCmd.cmd }, null);
      } else {
        finishWithReply('네! 내장 경로 지도를 바로 열었어요. 출발지와 도착지를 말하면 경로를 그려 드려요.', { intent: 'navi', command: '경로 지도 열어줘' }, null);
      }
      return;
    }
    /* v807 — 자연어 동사 분기(명사 우선): “노래/가요/음악 틀어줘 · 들려줘” → 유튜브 바로 */
    var mpVerb = (typeof matchMusicPlayVerb === 'function') ? matchMusicPlayVerb(text) : null;
    if (mpVerb) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setStatus('레키가 생각 중…'); showTyping('유튜브에서 찾는 중');
      openView('youtube', { query: '유튜브에서 ' + text, raw: text });
      try {
        var mpRes = await actionReply({ kind: 'youtube', q: ytState.q || '', promise: state.ytPromise || null });
        finishWithReply(mpRes, { intent: 'youtube', command: ytState.kw || text }, null);
      } catch (eMp) { hideTyping(); state.thinking = false; state.busy = false; finishWithReply('유튜브 영상을 찾지 못했어요. 다시 한 번 말씀해 주세요.', { intent: 'youtube' }, null); }
      return;
    }
    /* v803 — 말로: “만능 카메라 열어줘” · “사진 찍어줘” → talk.html 유리 카메라 오버레이 */
    var camCmd = matchCamTalkCmd(text);
    if (camCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      noteActivity(); updateAuto();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      if (!openTalkCam()) { addBubble('ai', '만능 카메라를 열지 못했어요. 아래 [만능 카메라] 버튼을 눌러 주세요.'); return; }
      finishWithReply('네! 만능 카메라 열었어요. 무엇이든 찍으면 레키가 바로 판독해 드려요.', { intent: 'camera', command: camCmd.kind }, null);
      return;
    }
    /* v806 — 3장 컬러 서류 세트가 열려 있을 때: “350km 5구간” · “인력 2명 30만원” · “기타 깔깔이 4만원” → 요금표·계산서 자동 반영 */
    if (state.view === 'docset') {
      var dsCmd = matchDocSetCmd(text);
      if (dsCmd) {
        if (state.rec) stopRec('cancel');
        if (state.speaking) stopSpeak(false);
        if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
        state.contSilent = 0;
        state.busy = true; state.thinking = true; state.turns++;
        noteActivity(); updateAuto(); updateRekki();
        addBubble('user', text);
        state.history.push({ role: 'user', content: text });
        var dsReply = applyDocSetCmd(dsCmd);
        finishWithReply(dsReply, { intent: 'docset', command: dsCmd }, null);
        return;
      }
    }
    /* v805 — 레키 60초 v2 풀버전(소리 ON): “영상 크게 보여줘” · “소리 켜고 보여줘” · “60초 영상 보여줘” */
    var reelCmd = matchReelCmd(text);
    if (reelCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openReelAd();
      finishWithReply('네! 레키 60초 영상 소리 켜고 크게 틀었어요. 끝나거나 [닫기]를 누르면 무음 루프로 돌아와요.', { intent: 'reel', command: reelCmd }, null);
      return;
    }
    /* v805 — 외국인 음성 자동 감지 토글: “다국어 자동” · “영어로 들려줘” · “한국어 고정” */
    var langCmd = matchLangCmd(text);
    if (langCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setLangAuto(langCmd.auto);
      finishWithReply(langCmd.auto ? '네! 외국인 음성도 알아듣게 🌍 다국어 자동 감지로 바꿨어요. 오른쪽 위 [🌍 자동]을 한 번 더 누르면 한국어 고정이에요.' : '네! 한국어 고정으로 되돌렸어요. 한국어는 더 정확하게 받아써요.', { intent: 'lang', command: langCmd }, null);
      return;
    }
    /* v807i — 날씨 질문: 내 위치(없으면 기본 안산 부곡동) 기준 open-meteo 실시간으로 오늘·내일 예보 답변 */
    var wxCmd = matchWeatherCmd(text);
    if (wxCmd) {
      var wr0 = null;
      try { wr0 = await fetchWeather807i(); } catch (eWx0) { wr0 = null; }
      var wrTxt = buildWeatherReply807i(wr0, wxCmd);
      if (wrTxt) {
        if (state.rec) stopRec('cancel');
        if (state.speaking) stopSpeak(false);
        if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
        state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
        noteActivity(); updateAuto(); updateRekki();
        addBubble('user', text);
        state.history.push({ role: 'user', content: text });
        finishWithReply(wrTxt, { intent: 'chat', command: '날씨' }, null);
        return;
      }
    }
    /* v804 — 배경 효과 명령: “눈 오는 느낌 보여줘” · “비 오는 느낌 보여줘” · “크리스마스 분위기” · “배경 효과 꺼/켜 줘” (로컬 즉시) */
    var bgCmd = matchBgFxCmd(text);
    if (bgCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var bgRes = applyBgFxCmd(bgCmd);
      finishWithReply(bgRes.reply, { intent: 'bgfx', command: bgCmd }, null);
      return;
    }
    /* v804 — 멀티 모니터 분할 명령: “4분할 해 줘” · “유튜브 4분할” · “유튜브 쪼개 줘” · “CCTV 6분할” (로컬 즉시) */
    var mmCmd = matchMultiCmd(text);
    if (mmCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var mmRes = applyMultiCmd(mmCmd);
      finishWithReply(multiReplyText(mmRes), { intent: 'multi', command: mmCmd }, null);
      return;
    }
    /* v807h ⑥ — «상황실모니터 10개화면 띄어줘» → 실제 멀티 모니터 즉시 오픈(6개 초과 1줄 안내 배너) */
    var sitCmd = matchSituationMonitorCmd(text);
    if (sitCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var sitRes = applySituationMonitorCmd(sitCmd);
      finishWithReply(multiReplyText(sitRes), { intent: 'multi', command: sitCmd }, null);
      return;
    }
    /* v807h ⑥ — CCTV·시씨티비 발음 표기 직접 매칭 → 실제 도로 CCTV 6분할 로드 */
    var cctvD = matchCctvDirectCmd(text);
    if (cctvD) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var cctvDRes = applyCctvDirectCmd(cctvD);
      finishWithReply(multiReplyText(cctvDRes), { intent: 'cctv', command: cctvD }, null);
      return;
    }
    /* v803fix — «이전 채팅 내용 보여줘» · «지난 대화 보여줘» · «방금 지운 거 살려줘» · «대화 복구해 줘» · «채팅 되돌려 줘» → 방금 지운 대화 복원 */
    if (matchChatRestoreCmd(text)) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      clearContTimer();
      var crOk = restoreChatBackup();
      if (crOk) {
        finishTurn();
      } else {
        addBubble('ai', '복구할 이전 대화가 아직 없어요.');
        finishTurn();
      }
      return;
    }
    /* v801n — 말로 채팅방 글 지우기: 네트워크 지연 없이 즉시 (생각·말하기 중에도 바로 비움) */
    if (matchChatClearCmd(text)) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      clearContTimer();
      clearChatRoom();
      finishTurn();
      setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '채팅방을 비웠어요 · 말씀해 보세요');
      return;
    }
    /* v801r — 관리자(4984) 메뉴: “관리자 열어줘” → 잠긴 관리자 탭 · “4984” → 확인 후 세트 열기 (로컬 즉시) */
    var admCmd = matchAdminCmd(text);
    if (admCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var admReply;
      if (admCmd.pass) {
        unlockAdmin();
        openAllMenu('admin');
        setStatus('관리자 열림 · 4세트');
        admReply = '네! 관리자 비밀번호 확인됐어요. 관리자 세트 — 출동 관제·청구·견적·정산·서류함·광고현황을 열었어요.';
      } else if (state.adminUnlocked) {
        openAllMenu('admin');
        setStatus('관리자 열림');
        admReply = '네! 관리자 세트 — 출동 관제·청구·견적·정산·서류함·광고현황이에요.';
      } else {
        openAllMenu('admin');
        setStatus('비밀번호 기다리는 중');
        admReply = '네! 관리자 메뉴는 비밀번호 4자리가 필요해요. 화면에 넣어 주세요.';
      }
      finishWithReply(admReply, { intent: 'admin', command: admCmd }, null);
      return;
    }
    /* v802 — “전체 메뉴 보여줘” · “유리 폴더 보여줘” · “메뉴 보여줘” → 유리 폴더/아이콘 화면 (로컬 즉시) */
    var gmCmd = matchGlassMenuCmd(text);
    if (gmCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openAllMenu('all');
      setStatus('전체 메뉴 펼치는 중');
      finishWithReply('네! 유리 폴더 전체 메뉴를 폈어요. 폴더를 톡 하면 그 자리에서 아이콘이 펼쳐져요.', { intent: 'glassmenu', command: gmCmd }, null);
      return;
    }
    /* v801r (steering #415/#416) — 유튜브 목록 숨기기·다시 보기: “밑에 목록 지워줘”·“영상만 보여줘” → 영상만 깔끔하게 */
    var ylCmd = matchYtListCmd(text);
    if (ylCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var ylRes = applyYtListCmd(ylCmd);
      setStatus(ylRes.show ? '유튜브 목록을 다시 펼치는 중…' : '유튜브 목록을 숨기는 중…');
      finishWithReply(ylRes.show ? '위 화면의 유튜브 추천 목록을 다시 보여드렸어요!' : '위 화면의 유튜브 추천 목록을 숨기고 영상만 남겼어요!', { intent: 'ytlist', command: ylCmd }, null);
      return;
    }
    /* v801s — 말로 채팅방 말풍선 글씨 크기 조절: “글씨 크게” · “글씨 작게” · “글씨 원래대로” (로컬 즉시) */
    /* v804 (steering) — 볼륨 단계 명령: “소리 줄여 줘” 100→45→12→0 · “소리 키워 줘” 0→12→45→100 · “아주 작게” 12% · “소리 꺼 줘/음소거” 0% (로컬 즉시) */
    var volCmd = matchVolumeCmd(text);
    if (volCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var volRes = applyVolumeCmd(volCmd);
      finishWithReply(volRes.reply, { intent: 'volume', command: volCmd.action }, null);
      return;
    }
    var cfCmd = matchChatFontCmd(text);
    if (cfCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var cfRes = applyChatFontCmd(cfCmd);
      setStatus('채팅방 글씨 크기를 바꾸는 중…');
      finishWithReply(chatFontReplyText(cfRes), { intent: 'chatfont', command: cfRes }, null);
      return;
    }
    /* v801q+ — 전화/문자 문맥 유지 + 실제 tel:/sms: 연결 (로컬 즉시 — /api/intent 가 “문자”로 오판하기 전에 처리) */
    var phCmd = matchPhoneActionCmd(text);
    if (phCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var phRes = applyPhoneAction(phCmd);
      setStatus(phRes.pending
        ? (phCmd.action === 'sms' ? '문자 보낼 번호를 기다리는 중…' : '전화 걸 번호를 기다리는 중…')
        : (phCmd.action === 'sms' ? '문자를 연결하는 중…' : '전화를 연결하는 중…'));
      /* v809 #486 — 번호를 아직 안 말했으면 1599-4984 대표번호 1터치 전화 버튼을 함께 */
      var phDom0 = phRes.dom || null;
      if (phRes.pending && !phRes.partial && phCmd.action === 'call') {
        try {
          var qa0 = document.createElement('a'); qa0.className = 'tr-tel-btn is-call tr-tel-quick'; qa0.href = 'tel:15994984';
          qa0.setAttribute('data-phone-action', 'call'); qa0.setAttribute('data-phone-digits', '15994984');
          qa0.innerHTML = '<span class="tr-tel-ico" aria-hidden="true">📞</span><span>1599-4984 바로 전화 걸기</span>';
          phDom0 = qa0;
          try { window.__talkQuickTel = 'tel:15994984'; } catch (eQt0) {}
        } catch (eQt1) {}
      }
      finishWithReply(phRes.reply, { intent: 'phone', command: phCmd }, null, phDom0 ? { dom: phDom0 } : null);
      return;
    }
    if (state.pendingPhoneAction) { state.pendingPhoneAction = null; state.phonePrefix = ''; }   /* 번호 대기 중 다른 말이 오면 대기 해제 */
    /* v801r — 네이버 공식 규칙 “네이버에서 ○○○ 검색해 줘”를 로컬에서 즉시 처리 */
    if (/네이버/i.test(text) && /(검색|찾아|열어|보여|지도|날씨|블로그)/.test(text)) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      openView('naver', { query: text, engine: 'naver', raw: text });
      var nvKw = state.naverKw || '';
      finishWithReply(nvKw
        ? ('네! 네이버에서 ‘' + nvKw + '’ 검색을 준비했어요. 위 화면의 초록 [네이버 열기] 버튼을 누르면 바로 열려요.')
        : '네! 네이버 화면을 위에 열었어요. “네이버에서 ○○○ 검색해 줘”라고 말해 보세요.',
        { intent: 'naver', command: text }, null);
      return;
    }
    /* v801q — 말로 로컬 즉시 명령: 메인으로 끌어오기 · 창 닫기 · 좌우 순환 · 음악 정지 (네트워크 없이 즉시) */
    var vqKind = null, vqCmd = null;
    var vqPull = matchPullCenterCmd(text);
    if (vqPull) { vqKind = 'pull'; vqCmd = vqPull; }
    if (!vqKind) { var vqStop = matchStopMusicCmd(text); if (vqStop) { vqKind = 'stopmusic'; vqCmd = vqStop; } }
    if (!vqKind) { var vqClose = matchCardCloseCmd(text); if (vqClose) { vqKind = 'close'; vqCmd = vqClose; } }
    if (!vqKind) { var vqCyc = matchCycleCmd(text); if (vqCyc) { vqKind = 'cycle'; vqCmd = vqCyc; } }
    if (vqKind) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0;
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setStatus(vqKind === 'pull' ? '정중앙 메인으로 끌어오는 중…' : (vqKind === 'close' ? '창을 정리하는 중…' : '옆 칸을 넘기는 중…'));
      var vqReply;
      if (vqKind === 'pull') { var vqRes = applyPullCenter(vqCmd.side); vqReply = pullReplyText(vqRes); }
      else if (vqKind === 'close') { var vqCRes = applyCardClose(vqCmd.side); vqReply = closeReplyText(vqCRes); }
      else if (vqKind === 'stopmusic') { stopMusic(); vqReply = '네! 음악을 멈췄어요.'; }
      else { var vqYRes = applyCycle(vqCmd.dir); vqReply = cycleReplyText(vqYRes); }
      finishWithReply(vqReply, { intent: vqKind, command: vqCmd }, null);
      return;
    }
    /* v801p — 말로 좌·우 칸에 화면 준비: "오른쪽에 유튜브 준비해 줘" → 옆 칸 장전 + 탭 라벨 갱신 (네트워크 없이 즉시) */
    var slotCmd = matchSlotAssignCmd(text);
    if (slotCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setStatus('옆 칸을 준비하는 중…');
      var sres = applySlotAssign(slotCmd);
      finishWithReply(slotReplyText(sres), { intent: 'slot', command: sres }, null);
      return;
    }
    if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
    state.contSilent = 0;
    var gen = state.chatGen;
    /* v806 (steering) — “내 위치/좌표 알려줘” → 주소 + 좌표(소수 4자리) 안내 */
    var locCmd0 = matchLocCoordCmd(text);
    if (locCmd0) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var mpL = state.mapPos || DEFAULT_LOC;
      (function (mp) {
        var baseReply = '현재 위치는 ' + (mp.name || DEFAULT_LOC.name) + ' (위도 ' + Number(mp.lat).toFixed(4) + ', 경도 ' + Number(mp.lng).toFixed(4) + ')이에요. 지도 구석 좌표 배지를 톡 하면 복사돼요.';
        function fin(txt) { finishWithReply(txt, { intent: 'loc', command: locCmd0 }, null); }
        try {
          fetchJSON('https://rekka-fleet.mokis6440.workers.dev/api/geo/where?lat=' + Number(mp.lat).toFixed(5) + '&lng=' + Number(mp.lng).toFixed(5), { method: 'GET', cache: 'no-store' }, 4000).then(function (j) {
            var addr = (j && j.ok) ? [j.city, j.gu, j.name].filter(Boolean).join(' ') : '';
            if (addr) { state.mapPos = { lat: mp.lat, lng: mp.lng, name: addr }; fin('현재 위치는 ' + addr + ' (위도 ' + Number(mp.lat).toFixed(4) + ', 경도 ' + Number(mp.lng).toFixed(4) + ')이에요. 지도 구석 좌표 배지를 톡 하면 복사돼요.'); }
            else fin(baseReply);
          }).catch(function () { fin(baseReply); });
        } catch (eLc) { fin(baseReply); }
      })(mpL);
      return;
    }
    /* v801m — 말로 위 화면 크기 조절(전체 창·늘리기·줄이기·끄기·켜기)은 네트워크 없이 바로 */
    var szCmd = matchScreenCmd(text);
    if (szCmd) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setStatus('화면 크기를 바꾸는 중…');
      var szRes = applyScreenCmd(szCmd);
      finishWithReply(sizeReplyText(szRes), { intent: 'screen', command: szRes }, null);
      return;
    }
    /* v809 #485 — “유튜브 이전 화면으로 들어가” → 유튜브 검색 오분류 차단 · 보던 유튜브 화면으로 복귀 */
    var ytbCmd0 = matchYoutubeBackCmd(text);
    if (ytbCmd0) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var hadYt0 = !!(ytState && ytState.items && ytState.items.length);
      openView('youtube', { restore: true, raw: '' });
      try { window.__talkYtBackRestore = { had: hadYt0, view: state.view, items: (ytState && ytState.items ? ytState.items.length : 0), idx: (ytState ? ytState.idx : -1), q: (ytState && ytState.q) || '' }; } catch (eYb0) {}
      finishWithReply(hadYt0 ? ('네! 아까 보던 유튜브 화면으로 돌아왔어요.' + (ytState && ytState.q ? (' ‘' + ytState.q + '’ 영상이에요.') : '')) : '아직 보던 유튜브 화면이 없어요. “유튜브에서 ○○ 틀어줘”라고 말하면 바로 열어 드릴게요.', { intent: 'youtube', command: 'ytback' }, null);
      return;
    }
    /* v809 ⑤ — “레키 노래방”·“노래방”: 정품 노래방(yt-official + rk-karaoke) 지연 로딩 직통 연결 */
    if (/(레키|렉키)?\s*노래방/.test(text) && !/(유튜브|유투브|youtube)/i.test(text) && !/(목록|지워|꺼|끄|닫|치워|정지|그만|재생|틀어\s*줘\s*마|검색)/.test(text.replace(/노래방/g, ''))) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      var ksong0 = text.replace(/(레키|렉키)?\s*노래방/g, '').replace(/(틀어줘|틀어|켜줘|켜|열어줘|열어|해줘|해|보여줘|보여|줘|주세요|시작|불러줘|불러|부탁해|부탁|좀)/g, '').replace(/[,.!?~]/g, ' ').replace(/\s+/g, ' ').trim();
      openTalkBundle('karaoke', ksong0);
      finishWithReply(ksong0 ? ('네! 레키 노래방에서 ‘' + ksong0 + '’ 반주를 준비할게요.') : '네! 레키 노래방 무대를 열었어요. 곡 제목을 말하거나 인기 칩을 눌러 보세요.', { intent: 'karaoke', command: 'fn:rkKaraokeOpen' }, null);
      return;
    }
    /* v801m — 위 화면이 유튜브면 “임영웅 노래 틀어줘”처럼 유튜브를 안 붙여도 바로 그 화면에서 검색·재생
       v801q — 다른 화면이어도 “이선희 소녀의 기도 들어줘”처럼 재생 요청이면 유튜브를 바로 연다 */
    if (!matchNationwideCmd(text) && ((state.view === 'youtube' && isYoutubeInViewCmd(text)) || matchYoutubePlayCmd(text))) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text);
      state.history.push({ role: 'user', content: text });
      setStatus('레키가 생각 중…');
      showTyping('유튜브에서 찾는 중');
      var ytSrcText = '유튜브에서 ' + text;
      openView('youtube', { query: ytSrcText, raw: text });
      var ytAct = { kind: 'youtube', q: ytState.q || '', promise: state.ytPromise || null };
      try {
        var ytReply = await actionReply(ytAct);
        if (gen !== state.chatGen) return;     /* v801n — 그사이 채팅방을 지웠으면 늦은 답을 버린다 */
        finishWithReply(ytReply, { intent: 'youtube', command: ytState.kw || text }, null);
      } catch (eYc) {
        if (gen !== state.chatGen) return;
        hideTyping(); state.thinking = false; state.busy = false;
        finishWithReply('유튜브 영상을 찾지 못했어요. 다시 한 번 말씀해 주세요.', { intent: 'youtube' }, null);
      }
      return;
    }
    /* v805 — 하단 통합 입력창: 지금 열린 탭(경로 지도·네이버·유튜브)에 맞는 검색을 동사 없이도 바로 */
    if (await handleViewQuickInput(text)) return;
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    var img = state.pendingImage; state.pendingImage = null; clearAttach();

    state.busy = true; state.thinking = true; state.turns++;
    noteActivity(); updateAuto(); updateRekki();
    addBubble('user', text, { image: img });
    state.history.push({ role: 'user', content: text });
    setStatus('레키가 생각 중…');
    showTyping('레키가 생각 중');
    /* v811 — 0원 무료 음성 모드: /api/intent·AI 호출 없이 무료 규칙 직통으로만 응답(과금 0) */
    if (state.zeroMode) {
      var zr0 = zeroModeRule(text);
      if (zr0) { finishZeroRule(zr0, text); return; }
      finishWithReply('지금은 무료 간편 모드예요. CCTV·지도·요금표·전화 1599-4984·서류·날씨는 말로 바로 돼요.', { intent: 'zero', command: 'zero-mode' }, null);
      return;
    }
    var preemptTk = preemptLoading(text);
    var prior = state.history.slice(0, -1).slice(-12).map(function (h) { return { role: h.role, content: h.content }; });

    var pIntent = fetchJSON(W + '/api/intent', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text, sid: SID, openApp: state.view, locationName: DEFAULT_LOC.name, voice: (state.lastVia === 'voice') ? 1 : 0 })
    }, 8000);
    /* 분명한 앱 명령이면 레키 AI 호출을 건너뛰어 더 빠르게, 아니면 미리 병렬로 불러 둔다 */
    var locNow = state.mapPos || DEFAULT_LOC;
    var wxLocBits = { lat: Number(locNow.lat) || DEFAULT_LOC.lat, lng: Number(locNow.lng) || DEFAULT_LOC.lng };
    var aiOnDelta = function (fullTxt) {
      try { if (fullTxt) { setTypingPreview(fullTxt); try { window.__talkStreamPreview = (window.__talkStreamPreview || 0) + 1; window.__talkStreamFirst = String(fullTxt).slice(0, 80); } catch (eS1) {} } } catch (eS2) {}
    };
    var pAi = preemptTk ? null : aiChatFetch(Object.assign({ query: text, sid: SID, ver: 'talk-test-810', locationName: DEFAULT_LOC.name, history: prior, voice: (state.lastVia === 'voice') ? 1 : 0, via: state.lastVia || 'text' }, wxLocBits), 32000, aiOnDelta);

    try {
      var intent = await pIntent;
      if (gen !== state.chatGen) { if (preemptTk && loading.token === preemptTk) cancelLoading(); return; }
      var act = null;
      if (intent && intent.ok) {
        if (!intent.needs_confirm) act = applyIntent(intent, intent.corrected || text) || applyLocalOnly(intent.corrected || text);
        else if (isYoutubeCommand(intent.corrected || text)) act = applyLocalOnly(intent.corrected || text);
      } else {
        act = applyLocalOnly(text);
      }
      if (act) {
        /* 위 화면 명령은 결과까지 확인해서 또박또박 답한다 */
        var replyAct = await actionReply(act);
        if (gen !== state.chatGen) return;
        finishWithReply(replyAct, intent, null);
        return;
      }
      if (preemptTk && loading.token === preemptTk) cancelLoading();
      /* 일반 대화 · 견적 · 되묻기 → 레키 AI 답변 (교정된 문장으로) — v810 스트리밍(SSE), 실패하면 기존 JSON 폴백 */
      var qCorrected = (intent && intent.ok && intent.corrected) ? intent.corrected : text;
      if (!pAi) pAi = aiChatFetch(Object.assign({ query: qCorrected, sid: SID, ver: 'talk-test-810', locationName: DEFAULT_LOC.name, history: prior, voice: (state.lastVia === 'voice') ? 1 : 0, via: state.lastVia || 'text' }, wxLocBits), 32000, aiOnDelta);
      var ai = await pAi;
      if (gen !== state.chatGen) { if (preemptTk && loading.token === preemptTk) cancelLoading(); return; }
      hideTyping();
      /* v811 — AI 충전금 소진(429/insufficient_quota) → 0원 무료 음성 모드 자동 전환 + 규칙 직통 */
      if (!ai && window.__talkAiQuota && window.__talkAiQuota.quota) {
        var zrA = zeroModeRule(text);
        enterZeroCost('ai-quota', 'status=' + (window.__talkAiQuota.status || 0));
        if (zrA) { finishZeroRule(zrA, text); return; }
        finishWithReply('AI 연결이 잠시 쉬는 중이에요. 무료 간편 모드로 바꿨어요 — CCTV·지도·요금표·전화 1599-4984·서류·날씨는 말로 그대로 돼요.', { intent: 'zero', command: 'zero-mode' }, null);
        return;
      }
      var aiActRes = null;
      if (ai && ai.intent && ai.intent !== 'chat' && ai.intent !== 'unknown') {
        aiActRes = applyIntent({ intent: ai.intent, tool: ai.intent, command: ai.command }, text);
      } else if (ai && ai.command) {
        aiActRes = applyIntent({ intent: 'chat', tool: 'none', command: ai.command }, text);
      }
      /* v807i — 워커 action 문자열(“매송에서 목감 사거리까지 경로”) 로 지도가 열리면 실제 경로 결과로 답한다 */
      if (aiActRes && (aiActRes.kind === 'route' || aiActRes.kind === 'cctvmap')) {
        try {
          var aiActTxt = await actionReply(aiActRes);
          if (aiActTxt) ai = Object.assign({}, ai, { reply: aiActTxt });
        } catch (eAiAct0) {}
      }
      if (preemptTk && loading.token === preemptTk) cancelLoading();
      /* v807i — 모델이 quote 로 돌려보낸 견적 질문은 금액이 적혀 있어도 앱 표준요금표로 다시 계산해 안내
         (모델이 160,300원 같은 잘못된 금액을 말하거나 대형차 하체작업비 기본 포함을 빠뜨리던 문제 수정) */
      if (ai && (ai.intent === 'quote' || /(견적|요금)/.test(String(ai.command || '')))) {
        var qePost = matchQuoteEstimateCmd(String(ai.command || '') + ' ' + text) || matchQuoteEstimateCmd(text);
        if (qePost && (qePost.km || qePost.dest || /(\d+(?:\.\d+)?)\s*(?:km|키로)/i.test(String(ai.command || '') + ' ' + text))) {
          var rtPost = null;
          if (!qePost.km && qePost.dest) {
            try { rtPost = await computeRoute(qePost.from || '현재 위치', qePost.dest); } catch (eQp) { rtPost = null; }
            if (rtPost && rtPost.ok) qePost.km = rtPost.km;
          }
          var postTxt = quoteEstimateReply(qePost, rtPost);
          try { window.__talkQuoteLast = { q: qePost, rt: rtPost && rtPost.ok ? { km: rtPost.km, min: rtPost.min } : null, reply: postTxt, via: 'ai-quote' }; } catch (eQl) {}
          ai = { reply: postTxt, intent: 'quote', command: qePost, followups: [] };
        }
      }
      var reply = (ai && ai.reply) ? String(ai.reply).trim() : '';
      /* v803fix(#434) — 빈 JSON «{}»·JSON 조각이 답변 말풍선으로 새어 나오지 않게 */
      if (/^\{\s*\}$/.test(reply) || /^[\[{][\s\S]*[\]}]$/.test(reply)) reply = '';
      if (!reply) reply = '연결이 잠시 흔들렸어요. 다시 한 번 말씀해 주세요.';
      /* v801q — /api/intent·AI 답변에 ‘유튜브’ 가 포함되면 말풍선만 띄우지 말고 실제로 위 화면 유튜브를 열어 재생
         v804 (steering #438) — 이중 울타리: 유튜브로 보낼 수 있는 말은 ‘유튜브 · 노래 · 가요 · 음악 · 트로트 · 발라드 · 팝송’ 등
         재생 키워드가 있을 때만. ‘관제 · 지도’ 가 들어간 말은 절대 유튜브로 보내지 않는다. */
      try {
        var ytHintTxt = reply + ' ' + String((ai && ai.command) || '') + ' ' + String((intent && intent.command) || '') + ' ' + String((intent && intent.intent) || '') + ' ' + String((intent && intent.action) || '');
        var ytHint = /(유튜브|유투브|youtube)/i.test(ytHintTxt);
        var ytOtherCmd = /(cctv|씨씨티브이|네이버|요금표|표준\s*요금|까지|본\s*앱|전화|문자|통화|노래방|카메라|사진|지도|경로|관제)/i.test(text) || !!matchNationwideCmd(text);
        var ytGenre = /(유튜브|유투브|노래|가요|음악|트로트|발라드|팝송|뮤직|영상|반주|MR|메들리|라이브|가수|동요|찬송)/i.test(text);
        var ytPlayish = /(틀어|재생|찾아|들려|들어|노래|영상|뮤직|음악|열어|보여|검색)/.test(ytHintTxt + ' ' + text);
        if (ytHint && ytGenre && ytPlayish && !ytOtherCmd) {
          openView('youtube', { query: '유튜브에서 ' + text, raw: text });
        }
      } catch (eYh) {}
      state.thinking = false; state.busy = false;
      addBubble('ai', reply);
      state.history.push({ role: 'assistant', content: reply });
      if (state.history.length > 24) state.history = state.history.slice(-24);
      if (intent && intent.ok && intent.needs_confirm && intent.candidates && intent.candidates.length) {
        addChips(intent.candidates);
      } else if (ai && ai.followups && ai.followups.length) {
        addChips(ai.followups);
      }
      saveMem(text, reply, (intent && intent.intent) || (ai && ai.intent) || '', (intent && intent.command) || (ai && ai.command) || '');
      speak(reply, { onDone: finishTurn });
    } catch (e) {
      if (gen !== state.chatGen) { if (preemptTk && loading.token === preemptTk) cancelLoading(); return; }
      hideTyping();
      if (preemptTk && loading.token === preemptTk) cancelLoading();
      state.thinking = false; state.busy = false;
      addBubble('ai', '연결이 잠시 흔들렸어요. 다시 한 번 말씀해 주세요.');
      finishTurn();
    }
  }

  function finishTurn() {
    state.busy = false; state.thinking = false;
    try { hudAnswerDone(); } catch (eHudF) {}   /* v813b — 답변 종료 후 5초 뒤 HUD 자막 서서히 페이드아웃 */
    if (state.shush) setStatus('🤫 조용히 글씨로만 답해요');
    else setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '준비됐어요 · 말씀해 보세요');
    state.lastActivity = Date.now();     /* 대화가 끝난 시점부터 4.5초 무입력 카운트 */
    /* v808 — 음성 턴 종료: 음악이 멈춰 있었으면 다시 재생 + 원래 볼륨으로 복구(연속 대화 중엔 살짝 줄인 상태 유지)
       v810 — 유튜브가 마이크 진입으로 멈췄으면 답변 완료 때 playVideo 로 자동 복구(사용자가 음악 막대로 직접 멈춘 경우 제외) */
    try {
      if (!state.continuous) voiceYtDuck(false);
      else if (ytIsActive()) { if (!window.__talkMiniPaused) ytCmdPost('playVideo', []); voiceYtResume('turn-end'); }
    } catch (eYtT) {}
    updateRekki(); updateAuto(); updateGrabLabel();
    /* v801m — 연속 대화 ON 이면 레키 목소리 잔향을 피해 450ms 뒤 자동으로 다시 듣기
       v810 — 음악·영상 재생 중이면 scheduleContinuous 가 잠급(자동 재시작 안 함) */
    if (state.continuous) scheduleContinuous(450);
  }

  /* ══ 9-b. 연속 대화(핸즈프리) — 버튼 한 번으로 켜고 끄기 (v801m) ═══════ */
  var CONT_IDLE_TXT = '켜면 말이 끝나도 자동으로 다시 들어요';
  var CONT_ON_TXT = '연속 대화 중 · 말하면 바로 이어져요';
  var CONT_MAX_SILENT = 2;               /* v810 — 무음·빈 인식 2회 연속이면 연속 대화 자동 종료(무한 재시작 루프 차단) */
  var CONT_MEDIA_LOCK_TXT = '음악 재생 중 · 톡으로 말하기';

  function syncContUI() {
    var on = !!state.continuous;
    root.classList.toggle('is-cont', on);
    if (contBtn) {
      contBtn.classList.toggle('on', on);
      contBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      contBtn.setAttribute('aria-label', on ? '말로 다 한다 — 연속 대화 끄기' : '말로 다 한다 — 연속 대화 켜기');
    }
    if (contLabel) contLabel.textContent = on ? '대화 중' : '말로 다 한다';
    if (contBtn) contBtn.setAttribute('title', on ? '대화 중 — 누르면 연속 대화 끄기' : '말로 다 한다 — 말이 끝나면 자동으로 다시 들어요');
    if (contState) contState.textContent = on ? CONT_ON_TXT : CONT_IDLE_TXT;
  }
  function clearContTimer() { clearTimeout(state.contTimer); state.contTimer = 0; }
  /* v810 — 음악·영상 재생 중인가 (유튜브 · 리얼 · TV · 멀티 · 본 앱 미디어 · 앱 안의 소리 나는 <video>) */
  function mediaPlayingForVoice() {
    try {
      if (isYoutubeLoaded() && !window.__talkMiniPaused) return true;
      if (isMainMediaPlaying()) return true;
      try { if (mmPlaying()) return true; } catch (eMmP) {}
      if (reelVideo && !reelVideo.paused && !reelVideo.ended && !reelVideo.muted) return true;
      try {
        var vs = $$('video,audio', viewsHost || document);
        for (var i = 0; i < vs.length; i++) {
          var v = vs[i];
          if (!v || v === reelVideo || v.paused || v.ended || v.muted || (v.volume || 1) <= 0) continue;
          return true;
        }
      } catch (eVf0) {}
    } catch (eMp0) {}
    return false;
  }
  /* v810 — 음악 재생 중엔 연속 대화 자동 재시작 잠금(안드로이드 삐용삐용 반복 방지). 사용자가 [톡으로 말하기] 1탭으로만 연다 */
  function lockContinuousForMedia() {
    if (!state.continuous) return;
    clearContTimer();
    state.contMusicLock = true;
    try { if (ytIsActive()) voiceYtDuck(false); } catch (eLm0) {}   /* 듣느라 줄였던 음량 원복 · 마이크로 멈췄으면 재생 복구 */
    setStatus(CONT_MEDIA_LOCK_TXT);
    try { window.__talkContMusicLock = { locked: true, at: Date.now(), count: (window.__talkContMusicLock && window.__talkContMusicLock.count ? window.__talkContMusicLock.count + 1 : 1) }; window.__talkContMusicLocked = true; } catch (eLm1) {}
    updateRekki(); updateAuto();
  }
  /* v810 — 음악이 멈추면(정지·끄기) 음악 잠금을 풀고 원래 핸즈프리 흐름으로 복귀 */
  function unlockContinuousIfMediaStopped(reason) {
    try { if (!state.continuous) return false; } catch (eUm) { return false; }
    if (!state.contMusicLock && !window.__talkContMusicLocked) return false;
    if (mediaPlayingForVoice()) return false;
    state.contMusicLock = false;
    try { window.__talkContMusicLocked = false; window.__talkContMusicUnlock = { reason: reason || '', at: Date.now() }; } catch (eUm0) {}
    if (!state.rec && !state.thinking && !state.busy && !state.speaking && !recState.stopping) {
      setStatus(CONT_ON_TXT);
      scheduleContinuous(500);
    }
    return true;
  }
  /* v810 — 무음·빈 인식 2회 연속이면 연속 대화 자동 종료(무한 삐용삐용 루프 원천 차단 + 조용한 상태 문구) */
  function autoStopContinuousQuiet(reason) {
    state.continuous = false; state.contSilent = 0; state.contMusicLock = false; clearContTimer(); syncContUI();
    try { releaseKeptMic('cont-auto-off'); } catch (eRel) {}
    try { voiceYtDuck(false); } catch (eRel2) {}
    setStatus('연속 대화 멈췄어요 · 톡으로 말하기');
    try { window.__talkContAutoOff = { reason: reason || '', at: Date.now(), count: (window.__talkContAutoOff && window.__talkContAutoOff.count ? window.__talkContAutoOff.count + 1 : 1) }; window.__talkContMusicLocked = false; } catch (eSt0) {}
    updateRekki(); updateAuto(); updateGrabLabel();
  }
  function contEmptyFail(reason) {
    if (!state.continuous) return false;
    state.contSilent = (state.contSilent || 0) + 1;
    try { window.__talkContEmpty = { count: state.contSilent, max: CONT_MAX_SILENT, reason: reason || '', at: Date.now() }; } catch (eCe0) {}
    if (state.contSilent >= CONT_MAX_SILENT) { autoStopContinuousQuiet(reason || 'empty'); return true; }
    if (mediaPlayingForVoice()) { lockContinuousForMedia(); return false; }
    setStatus('연속 대화 중 · 다시 듣고 있어요');
    updateRekki(); updateAuto();
    scheduleContinuous(300);
    return false;
  }
  function scheduleContinuous(delay) {
    if (!state.continuous) return;
    clearContTimer();
    /* v810 — 음악·미디어 재생 중에는 자동 재시작 잠금(원할 때 사용자가 [톡으로 말하기] 1터치로만 열기) */
    if (!state.rec && !state.thinking && !state.busy && !state.speaking && mediaPlayingForVoice()) { lockContinuousForMedia(); return; }
    state.contTimer = setTimeout(function () {
      state.contTimer = 0;
      if (!state.continuous) return;
      if (state.rec || state.thinking || state.busy || state.speaking) return;
      if (recState.stopping) { scheduleContinuous(180); return; }
      if (document.activeElement === textInput) return;   /* 글자 입력 중엔 방해하지 않는다 */
      if (mediaPlayingForVoice()) { lockContinuousForMedia(); return; }
      startRec();
      vfbWatchArm();   /* v807g ② — 4초 안에 듣기가 실제로 시작되지 않으면 끊김 확정 */
    }, typeof delay === 'number' ? delay : 450);
  }
  function setContinuous(on, opts) {
    on = !!on;
    if (state.continuous === on) return;
    state.continuous = on;
    state.contSilent = 0;
    state.contMusicLock = false;
    try { window.__talkContMusicLocked = false; } catch (eCl0) {}
    clearContTimer();
    syncContUI();
    vfbState.musicRetry = 0;
    if (on) {
      noteActivity();
      /* v808 — 음악 재생 중 ‘말로 다 한다’: 음악을 끊지 않고 볼륨만 덕킹(25%)하고 듣는다 */
      try { if (typeof isMusicPlaying === 'function' && isMusicPlaying()) voiceYtDuck(true); } catch (eContDk) {}
      if (!state.rec && !state.thinking && !state.busy && !state.speaking && !recState.stopping) { startRec(); vfbWatchArm(); }
      else setStatus(CONT_ON_TXT);
      updateRekki(); updateAuto();
    } else {
      vfbWatchClear();
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      try { voiceYtDuck(false); } catch (eContUd) {}
      setStatus('준비됐어요 · 말씀해 보세요');
      updateRekki(); updateAuto(); updateGrabLabel();
      /* v804 — 연속 대화를 끄면 keep-alive 로 잡아 둔 마이크 스트림을 바로 놓아 준다 */
      setTimeout(function () { if (!state.continuous) releaseKeptMic('continuous-off'); }, 500);
    }
  }

  /* ══ v807g ② — 양방 대화(연속 음성) 막힘 → 톡 채팅방 자동 유도 ═════════════
     · “명확한 실패”에만 작동: ① 마이크 권한 거부 ② 연결 오류(/api/stt 실패) ③ 4초 연속 끊김 확정
     · 짧은 무응답·일시 잡음에는 절대 오발동하지 않는다(4초 지켜본 뒤에도 연속 대화가 멈춰 선 경우만)
     · 1줄 안내 “음성이 잠시 안 돼요 · 아래 톡으로 바로 말씀해 주세요!” + 입력칸 포커스/하이라이트 + [🎙️ 다시 말로 하기] 1개 */
  var VOICE_FALLBACK_TXT = '음성이 잠시 안 돼요 · 아래 톡으로 바로 말씀해 주세요!';
  var VOICE_STALL_MS = 4000;
  var vfbEl = $('#voiceFallbackBar'), vfbRetry = $('#voiceRetryBtn'), vfbTx = $('#voiceFallbackTx');
  var vfbState = { shown: false, reason: '', watch: 0, count: 0, musicRetry: 0 };
  function vfbHighlight() {
    try { if (typeWrap) { typeWrap.classList.remove('is-vfb-hl'); void typeWrap.offsetWidth; typeWrap.classList.add('is-vfb-hl'); } } catch (eHl0) {}
  }
  function vfbHide() {
    vfbState.shown = false; vfbState.reason = '';
    if (vfbEl) vfbEl.hidden = true;
    try { if (typeWrap) typeWrap.classList.remove('is-vfb-hl'); } catch (eHl1) {}
    try { window.__talkVoiceFallbackShow = false; } catch (eHl2) {}
    /* 안내가 닫히면 헤더 상태도 원래대로 복구 */
    try { var stEl = document.getElementById('rekkiStatus'); if (stEl && stEl.textContent.indexOf('음성이 잠시 안 돼요') === 0) setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '말로 다 한다 · 말해 보세요'); } catch (eHl3) {}
  }
  function vfbWatchClear() { clearTimeout(vfbState.watch); vfbState.watch = 0; }
  function vfbWatchArm(ms) {
    vfbWatchClear();
    if (!state.continuous) return;
    var mus = false; try { mus = typeof isMusicPlaying === 'function' && isMusicPlaying(); } catch (eM0) {}
    /* v808 — 음악 재생 중(안드로이드 오디오 포커스 전환)엔 4초 워치독 오발동 금지 → 9초 유예 + 한 번 더 듣기 시도 */
    var wait = (typeof ms === 'number') ? ms : (mus ? 9000 : VOICE_STALL_MS);
    vfbState.watch = setTimeout(function () {
      vfbState.watch = 0;
      if (!state.continuous) return;
      if (state.rec || state.thinking || state.busy || state.speaking || recState.stopping) return;
      var mus2 = false; try { mus2 = typeof isMusicPlaying === 'function' && isMusicPlaying(); } catch (eM1) {}
      if (mus2) {
        try { voiceYtDuck(true); } catch (eM2) {}
        vfbState.musicRetry = (vfbState.musicRetry || 0) + 1;
        if (vfbState.musicRetry <= 2) {
          try { window.__talkVfbMusicRetry = vfbState.musicRetry; } catch (eM3) {}
          try { startRec(); } catch (eM4) {}
          try { vfbWatchArm(9000); } catch (eM5) {}
          return;
        }
      }
      voiceFallback('stall');   /* 연속 대화가 켜져 있는데 유예시간 동안 아무것도 안 돎 = 끊김 확정 */
    }, wait);
  }
  function voiceFallback(reason) {
    reason = String(reason || 'blocked');
    vfbWatchClear();
    /* 같은 실패를 반복하지 않게 연속 대화는 잠시 멈추고 keep-alive 마이크도 놓아 준다 */
    if (state.continuous) {
      state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI();
      try { releaseKeptMic('voice-fallback'); } catch (eAc0) {}
    }
    vfbState.count++;
    var first = !vfbState.shown;
    vfbState.shown = true; vfbState.reason = reason;
    try { window.__talkVoiceFallback = { reason: reason, at: Date.now(), count: vfbState.count, shown: true }; } catch (eVf0) {}
    if (vfbEl) { if (vfbTx) vfbTx.textContent = VOICE_FALLBACK_TXT; vfbEl.hidden = false; }
    try { window.__talkVoiceFallbackShow = true; } catch (eVf1) {}
    try { setStatus('음성이 잠시 안 돼요 · 아래 톡으로 말씀해 주세요'); } catch (eVf2) {}
    vfbHighlight();
    setTimeout(function () {
      try { if (textInput && document.activeElement !== textInput) textInput.focus(); } catch (eVf3) {}
      try { if (window.scrollY) window.scrollTo(0, 0); } catch (eVf4) {}
    }, 60);
    if (first) { try { noteActivity(); updateAuto(); updateRekki(); updateGrabLabel(); } catch (eVf5) {} }
    return true;
  }
  if (vfbRetry) vfbRetry.addEventListener('click', function (e) {
    e.preventDefault();
    vfbHide();
    noteActivity();
    if (!state.continuous) setContinuous(true);
    else { try { startRec(); vfbWatchArm(); } catch (eVr5) {} }
    setTimeout(function () { if (state.continuous && !state.rec && !state.busy && !state.speaking && !recState.stopping) { try { startRec(); vfbWatchArm(); } catch (eVr6) {} } }, 200);
    updateAuto(); updateRekki();
    try { window.__talkVoiceRetry = (window.__talkVoiceRetry || 0) + 1; } catch (eVr7) {}
  });
  if (textInput) textInput.addEventListener('input', function () { if (!vfbEl || vfbEl.hidden) return; if (String(textInput.value || '').trim()) vfbHide(); });
  if (contBtn) contBtn.addEventListener('click', function (e) {
    e.preventDefault();
    setContinuous(!state.continuous);
    try { contBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } catch (e0) {}
  });

  /* ══ 9-c. 말로 위 화면 크기 조절 (v801m) ═════════════════════════════
     “전체 창 열어” → full · “화면 늘려 줘” → 78%(big) · “화면 줄여 줘/원래대로” → 58%(normal)/36%(small)
     “화면 꺼 줘” → hide(0%) · “화면 켜 줘” → normal(58%) */
  function screenAppFrac() {
    var total = root.clientHeight || window.innerHeight || 1;
    return appPane.getBoundingClientRect().height / total;
  }
  function matchLocCoordCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim(); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|요금|표준|까지|보내|전송|공유|구난|동의서|노선|경로)/i.test(t)) return null;
    if (/(내위치|현재위치|지금위치|여기어디|지금어디|좌표|위도|경도)/.test(t) && /(알려|어디|뭐|보여|복사|확인|찍어|말해|궁금|있어|어야)/.test(t)) return { kind: 'loc' };
    if (/^(좌표|내위치|현재위치|위치좌표)(알려줘|보여줘|복사|뭐야|어디)?$/.test(t)) return { kind: 'loc' };
    return null;
  }
  function matchScreenCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    /* 다른 앱 명령(CCTV·유튜브·길찾기·요금표 등)과 겹치면 양보 */
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|요금표|표준\s*요금|까지|본\s*앱|전화|문자|노래방|지도|경로)/i.test(s)) return null;
    if (/(글씨|글자|폰트)/.test(s)) return null;   /* v801s — 채팅방 글씨 배율 명령은 matchChatFontCmd 몫 */
    var t = s.replace(/\s+/g, '');
    if (/(전체창|전체화면|화면전체|전체로|꽉채워|꽉채|가득채|최대화면|최대화|풀화면|풀스크린)/.test(t)) return { kind: 'full' };
    if (/(화면|창|앱).{0,5}(꺼줘|꺼봐|꺼|끄|치워|치우|접어|접|숨겨|숨기|없애|없애줘)/.test(t) || /채팅만/.test(t)) return { kind: 'hide' };
    if (/(원래대로|원상복구|기본크기|처음크기|기본으로|원복)/.test(t)) return { kind: 'normal', force: true };
    if (/채팅(창)?(을)?(열어|보여|켜)/.test(t)) return { kind: 'normal', force: true };
    if (/(화면|창|앱)/.test(t) && /(화면|창|앱).{0,6}(켜줘|켜봐|켜|열어줘|열어|열|보여줘|보여|펼쳐|펼쳐줘|띄워|올려)/.test(t) && !/(줄여|작게|늘려|키워|크게)/.test(t)) return { kind: 'show' };
    if (/(화면|창|앱).{0,6}(늘려|늘리|키워|키우|크게|넓혀|넓히|올려|올리|확대)/.test(t) || /(크게보여|크게틀어)/.test(t)) return { kind: 'big' };
    if (/(화면|창|앱).{0,6}(줄여|줄이|작게|낮춰|낮추|내려|내리|작아)/.test(t) || /(작게보여|작게틀어)/.test(t)) return { kind: 'shrink' };
    return null;
  }
  function applySize(kind) {
    try { dsAutoCancel(); } catch (eDAS) {}
    state.sizeLock = kind;
    state.pin = false;
    root.setAttribute('data-pin', '0');
    appPane.style.height = '';
    root.setAttribute('data-size', kind);
    try { if (typeof setMiniMode === 'function') setMiniMode(false); } catch (eAsM) {}
    filmAnimUntil = Date.now() + 560;
    try { syncDeepClass(); filmApply(); filmFollow(560); } catch (eFmS) {}
    noteActivity();
    updateGrabLabel(); updateAuto(); updateRekki();
    try { console.log('[talk] size -> ' + kind); } catch (e) {}
  }
  function applyScreenCmd(cmd) {
    if (!cmd) return null;
    var kind = cmd.kind;
    var cur = state.sizeLock;
    var frac = screenAppFrac();
    if (kind === 'full') { applySize('full'); return 'full'; }
    if (kind === 'hide') { applySize('hide'); return 'hide'; }
    if (kind === 'show') { applySize('normal'); return 'normal'; }
    if (kind === 'normal') { applySize('normal'); return 'normal'; }
    if (kind === 'big') {
      if (cur === 'full' || frac >= 0.56) { applySize('full'); return 'full'; }
      applySize('big'); return 'big';
    }
    if (kind === 'shrink') {
      if (cur === 'big' || cur === 'full' || cur === 'hide' || frac >= 0.54) { applySize('normal'); return 'normal'; }
      if (cur === 'normal' || cur === 'small' || frac <= 0.50) { applySize('small'); return 'small'; }
      applySize('normal'); return 'normal';
    }
    return null;
  }
  function sizeReplyText(res) {
    if (res === 'full') return '네! 위 화면을 전체 창으로 꽉 채웠어요. “화면 줄여 줘”라고 하면 다시 줄여 드려요.';
    if (res === 'big') return '네! 위 화면을 크게 키웠어요.';
    if (res === 'small') return '네! 위 화면을 작게 줄였어요.';
    if (res === 'hide') return '네! 위 화면을 접었어요. “화면 켜 줘”라고 하면 다시 열려요.';
    if (res === 'normal') return '네! 위 화면을 기본 크기로 맞췄어요.';
    return '네!';
  }

  /* ══ 10. 레키 음성(TTS) + 이퀄라이저 ═════════════════════════════════ */
  var audioCtx = null, micAnalyser = null, micSrc = null, spkAnalyser = null;
  var micFreq = null, micTime = null, spkFreq = null;
  var audioEl = null, audioUrl = null;

  function ensureCtx() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (e) { audioCtx = null; }
    }
    if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} }
    return audioCtx;
  }
  /* ══ v807i — TTS 금액 읽기 보정: 160,300원 → “십육만 삼백원” (TTS 가 “백육십천삼백원”으로 읽던 문제)
     · 천/백/십/만/억/조 단위를 정확한 한국어 수 읽기로 바꿔 TTS 에 보낸다(화면 글자는 숫자 그대로).
     · 쉼표 있든 없든 숫자+원 형태만 변환하고, 이미 한글인 금액은 그대로 둔다(재적용해도 안전). */
  function koreanMoneyText(t) {
    var s = String(t == null ? '' : t);
    if (!/[0-9]/.test(s) || !/원/.test(s)) return s;
    var _D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
    var _P = ['', '십', '백', '천'];
    function _g4(n) {
      var out = '';
      for (var i = 3; i >= 0; i--) {
        var p = Math.pow(10, i), d = Math.floor(n / p) % 10;
        if (!d) continue;
        out += (d === 1 && i > 0 ? '' : _D[d]) + _P[i];
      }
      return out;
    }
    var _U = ['', '만', '억', '조'];
    function _kor(num) {
      num = Math.floor(Math.abs(num));
      if (!num) return '영';
      var parts = [], i = 0;
      while (num > 0 && i < 4) {
        var g = num % 10000;
        if (g) {
          var tx = _g4(g);
          if (i === 1 && g === 1) tx = '';   /* 10,000 → “일만”이 아니라 “만” */
          parts.unshift(tx + _U[i]);
        }
        num = Math.floor(num / 10000);
        i++;
      }
      return parts.join(' ');
    }
    return s.replace(/(\d{1,3}(?:,\d{3})+|\d+)\s*원/g, function (m, num) {
      var n = Number(String(num).replace(/,/g, ''));
      if (!isFinite(n) || n <= 0 || n >= 1e16) return m;
      return _kor(n) + '원';
    });
  }

  /* v814c ④ — TTS 범위 기호(~ ～ – —) → “에서”: 2.5~4톤 → “이점오에서 사톤” · 20~06시 → “밤 여덟 시에서 아침 여섯 시” */
  function rangeHourKo(h) {
    h = Number(h); if (!isFinite(h)) return '';
    h = ((Math.round(h) % 24) + 24) % 24;
    if (h === 0) return '밤 열두 시';
    var n = h % 12; if (!n) n = 12;
    var D = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한'];
    var num = D[n] || String(n);
    var pre = (h < 6) ? '새벽 ' : (h < 9 ? '아침 ' : (h < 12 ? '오전 ' : (h === 12 ? '낮 ' : (h < 19 ? '오후 ' : '밤 '))));
    return pre + num + ' 시';
  }
  function rangeSpeakText(t) {
    var s = String(t == null ? '' : t);
    if (!/[~～–—]/.test(s)) return s;
    /* 시간 범위(20~06시 · 20시~06시) — 자연스러운 한국어 */
    s = s.replace(/(\d{1,2})\s*시?\s*[~～–—]\s*(\d{1,2})\s*시/g, function (m, a, b) { return rangeHourKo(a) + '에서 ' + rangeHourKo(b); });
    /* 숫자 사이 범위 — “에서” (2.5~4톤 → 2.5에서 4톤 · 160,300원~200,000원 → 십육만 삼백원에서 이십만원) */
    s = s.replace(/(\d(?:[.,]\d+)?(?:\s*(?:원|%|톤|km|명|개|회|일|분|시간))?)\s*[~～–—]\s*(?=\d)/g, '$1에서 ');
    s = s.replace(/\s*[~～–—]\s*/g, ' ');
    return s;
  }
  function cleanSpeech(t) {
    return String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/[*#`>_~～–—]/g, '').replace(/\[(\d+)\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 900);
  }
  function stopSpeak(silent) {
    state.speakSeq++;
    clearTimeout(state.shushDoneTimer);
    try { if (audioEl) { audioEl.onended = null; audioEl.onerror = null; audioEl.pause(); } } catch (e) {}
    if (audioUrl) { try { URL.revokeObjectURL(audioUrl); } catch (e) {} audioUrl = null; }
    audioEl = null;
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
    spkAnalyser = null;
    if (!silent) { state.speaking = false; chatPane.classList.remove('is-speaking'); updateRekki(); }
    if (!state.rec && !state.speaking) stopEq();
  }
  /* v809 — TTS 1599-4984 발음 교정: “15999”로 뭉개던 것 → “일오구구, 사구팔사” (화면 글자는 그대로) */
  function phoneSpeakText(t) {
    var s = String(t == null ? '' : t);
    if (!/[0-9]/.test(s)) return s;
    return s.replace(/1599\s*[-–—]?\s*4984/g, '일오구구, 사구팔사');
  }
  function speak(text, opts) {
    opts = opts || {};
    var clean = phoneSpeakText(koreanMoneyText(cleanSpeech(rangeSpeakText(text))));
    stopSpeak(true);
    if (!clean) { if (opts.onDone) opts.onDone(); return; }
    var seq = ++state.speakSeq;
    /* v804 — ⑤ 🤫 쉿 자막 모드 강화: 음악·영상 재생 중(유튜브 · 노래방 · TV · 영상 · 멀티 타일)이거나 쉿 모드이면
       레키 음성(TTS /api/tts · speechSynthesis)은 절대 내보내지 않고 말풍선 + 자막(`🤫`)으로만 응답한다.
       (소리 낭독 강제 켜기(state.voiceForce)는 사용자가 직접 누른 경우에만) */
    if (isMusicPlaying() || state.shush) {
      /* v804 (steering) — 음악·영상 재생 중에는 레키 음성(TTS)을 절대 내보내지 않는다(🤫 자막만) */
      state.speaking = false; state.thinking = false;
      chatPane.classList.remove('is-speaking');
      enterShush(clean);
      var waitMs = Math.min(4800, Math.max(1100, clean.length * 48));
      clearTimeout(state.shushDoneTimer);
      state.shushDoneTimer = setTimeout(function () {
        if (seq !== state.speakSeq) return;
        if (opts.onDone) opts.onDone();
      }, waitMs);
      return;
    }
    state.speaking = true; state.thinking = false;
    chatPane.classList.add('is-speaking'); updateRekki(); setStatus(state.shush ? '🔊 소리 낭독 중 · 음악 위에 겹쳐 읽어요' : '레키가 말하고 있어요'); startEq();

    function done() {
      if (seq !== state.speakSeq) return;
      state.speaking = false; chatPane.classList.remove('is-speaking');
      spkAnalyser = null; audioEl = null;
      updateRekki(); stopEq();
      if (opts.onDone) opts.onDone();
    }
    function fallback() {
      if (seq !== state.speakSeq) return;
      if (!('speechSynthesis' in window)) { setTimeout(done, 900); return; }
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(clean);
        u.lang = 'ko-KR'; u.rate = 1.06; u.pitch = 1.1; u.volume = state.muted ? 0 : state.vol;
        try {
          var vs = window.speechSynthesis.getVoices() || [];
          for (var i = 0; i < vs.length; i++) { if (/^ko/i.test(vs[i].lang)) { u.voice = vs[i]; break; } }
        } catch (ev) {}
        u.onend = done; u.onerror = done;
        window.speechSynthesis.speak(u);
      } catch (e) { setTimeout(done, 1200); }
    }

    fetch(W + '/api/tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: clean, voice: 'marin', model: 'gpt-4o-mini-tts', speed: 1.05,
        instructions: '렉카연대 24시 레키의 또렷하고 다정한 한국어 여성 목소리. 밝고 쉽게, 또박또박.'
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('tts_http_' + r.status);
      return r.blob();
    }).then(function (blob) {
      if (seq !== state.speakSeq) return;
      /* v804 — TTS 를 받는 사이라도 음악·영상이 재생 중이면 절대 소리로 내보내지 않는다(자막만) */
      if (isMusicPlaying() || state.shush) { enterShush(clean); if (opts.onDone) opts.onDone(); return; }
      if (!blob || blob.size < 200) throw new Error('tts_empty');
      var url = URL.createObjectURL(blob);
      var a = new Audio(); a.src = url; a.preload = 'auto';
      a.volume = state.muted ? 0 : state.vol;   /* v801q — 우측 볼륨 바 */
      audioUrl = url; audioEl = a;
      try {
        var ctx = ensureCtx();
        if (ctx) {
          var src = ctx.createMediaElementSource(a);
          var an = ctx.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.68;
          src.connect(an); an.connect(ctx.destination);
          spkAnalyser = an; spkFreq = new Uint8Array(an.frequencyBinCount);
        }
      } catch (eA) { spkAnalyser = null; }
      a.onended = function () { if (seq !== state.speakSeq) return; try { URL.revokeObjectURL(url); } catch (e) {} if (audioUrl === url) audioUrl = null; done(); };
      a.onerror = function () { if (seq !== state.speakSeq) return; try { URL.revokeObjectURL(url); } catch (e) {} fallback(); };
      var pr = null;
      try { pr = a.play(); } catch (eP) {}
      if (pr && pr.catch) pr.catch(function () { if (seq === state.speakSeq) fallback(); });
    }).catch(function () { if (seq === state.speakSeq) fallback(); });
  }

  /* ── 이퀄라이저 · 뽀글뽀글 (AnalyserNode 실시간) ───────────────────── */
  var rafEq = 0;
  function startEq() {
    if (rafEq) return;
    rafEq = requestAnimationFrame(tickEq);
  }
  function stopEq() {
    if (rafEq) { cancelAnimationFrame(rafEq); rafEq = 0; }
    eqBars.forEach(function (b) { b.style.transform = 'scaleY(.18)'; });
    try { foam.style.setProperty('--vol', '0'); } catch (e) {}
  }
  function tickEq(ts) {
    rafEq = 0;
    if (!state.rec && !state.speaking) { stopEq(); return; }
    var N = eqBars.length;
    var i, v;
    if (state.rec) {
      var rms = 0;
      if (micAnalyser && micFreq && micTime) {
        try { micAnalyser.getByteFrequencyData(micFreq); micAnalyser.getByteTimeDomainData(micTime); } catch (e) {}
        for (i = 0; i < micTime.length; i++) { var dv = (micTime[i] - 128) / 128; rms += dv * dv; }
        rms = Math.sqrt(rms / micTime.length);
        for (i = 0; i < N; i++) {
          var bi = Math.round(1 + Math.pow(i / (N - 1), 1.7) * 70);
          v = (micFreq[bi] || 0) / 255;
          v = Math.pow(v, 0.85);
          eqBars[i].style.transform = 'scaleY(' + Math.max(0.1, Math.min(1, 0.1 + v * 1.05)).toFixed(3) + ')';
        }
      } else {
        for (i = 0; i < N; i++) eqBars[i].style.transform = 'scaleY(' + (0.15 + 0.2 * Math.abs(Math.sin(ts * 0.006 + i))).toFixed(3) + ')';
      }
      try { foam.style.setProperty('--vol', Math.min(1, rms * 6).toFixed(2)); } catch (e) {}
      /* 침묵 감지 — v801h: 문턱 0.045→0.014 · v811 VAD: 바탕 소음(noiseFloor)에 맞춘 적응 문턱 + 자동 침묵 감지(무끊김 연속) */
      var t = Date.now();
      if (typeof window.__talkVadRms === 'number' && isFinite(window.__talkVadRms)) { rms = Math.max(0, Number(window.__talkVadRms)); try { window.__talkVadTest = (window.__talkVadTest || 0) + 1; } catch (eV0) {} }   /* 검증용 RMS 모사 훅 */
      if (rms < 0.012) recState.floor = recState.floor ? (recState.floor * 0.9 + rms * 0.1) : rms;
      var vadThr = Math.max(0.012, Math.min(0.028, (recState.floor || 0.002) * 2.0 + 0.010));
      recState.thr = Math.round(vadThr * 10000) / 10000;
      if (rms > vadThr) { recState.heard = true; recState.lastLoud = t; recState.vadPeaks = (recState.vadPeaks || 0) + 1; }
      recState.level = rms;
      if (rms > (recState.maxRms || 0)) recState.maxRms = rms;
      /* v804 — 듣는 중 점선 말풍선의 점·파장이 음량에 반응(--mic-lv) */
      try { if (userTypingEl && userTypingEl.parentNode) userTypingEl.style.setProperty('--mic-lv', Math.min(1, rms * 7).toFixed(2)); } catch (eLv) {}
      var vadSil = (Number(window.__talkVadSilMs) > 0) ? Number(window.__talkVadSilMs) : (state.continuous ? 1500 : 1650);
      var vadMax = state.continuous ? 60000 : 22000;   /* v811 — 연속 대화는 1분 컷 없이 말이 이어지는 대로(60초 세그먼트 후 자동 이어 듣기) */
      recState.vadSilenceMs = vadSil;
      try { window.__talkVad = { heard: !!recState.heard, thr: recState.thr, floor: Math.round((recState.floor || 0) * 10000) / 10000, rms: Math.round(rms * 10000) / 10000, silMs: vadSil, maxMs: vadMax, cont: !!state.continuous, peaks: recState.vadPeaks || 0, at: t }; } catch (eVad0) {}
      if (recState.heard && t - recState.lastLoud > vadSil) { stopRec('silence'); }
      else if (!recState.heard && t - recState.startAt > 8000) { stopRec('nospeech'); }
      else if (t - recState.startAt > vadMax) { stopRec('max'); }
    } else if (state.speaking) {
      if (spkAnalyser && spkFreq) {
        try { spkAnalyser.getByteFrequencyData(spkFreq); } catch (e) {}
        for (i = 0; i < N; i++) {
          var bj = Math.round(1 + Math.pow(i / (N - 1), 1.7) * 70);
          v = (spkFreq[bj] || 0) / 255;
          v = Math.pow(v, 0.8);
          eqBars[i].style.transform = 'scaleY(' + Math.max(0.12, Math.min(1, 0.12 + v * 1.15)).toFixed(3) + ')';
        }
      } else {
        /* speechSynthesis 폴백 — 살아 움직이는 느낌만 */
        for (i = 0; i < N; i++) {
          v = 0.25 + 0.55 * Math.abs(Math.sin(ts * 0.007 * ((i % 4) + 1.5) + i * 1.3));
          eqBars[i].style.transform = 'scaleY(' + Math.max(0.12, Math.min(1, v)).toFixed(3) + ')';
        }
      }
    }
    rafEq = requestAnimationFrame(tickEq);
  }

  /* ══ 11. 톡방 마이크 — 한 번 탭으로 녹음 → 침묵/다시 탭 종료 → /api/stt ══ */
  var recState = { mr: null, stream: null, chunks: [], mime: '', startAt: 0, heard: false, lastLoud: 0, level: 0, maxRms: 0, reason: '', stopping: false, tailTimer: 0, guardTimer: 0, floor: 0, thr: 0.014, vadPeaks: 0, vadSilenceMs: 0 };   /* v811 — VAD(적응 문턱·끝 침묵 감지) */
  /* v801q — 말하는 중 실시간 글씨 미리보기 (SpeechRecognition 보조.
     마이크를 MediaRecorder 와 동시에 못 잡는 기기에서도 error 시 조용히 미리보기만 끄고 녹음은 계속.) */
  var livePrev = $('#livePrev'), livePrevText = $('#livePrevText');
  var livePrevState = { sr: null, on: false, last: '', placeholder: null, retry: 0 };
  function showLivePreview(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    livePrevState.last = t;
    if (livePrev) livePrev.hidden = !t;
    if (livePrevText) livePrevText.textContent = t;
    try {
      /* v804 (steering) — 인식 중인 말(interimResults)이 하단 입력칸에 실시간으로 함께 적힌다.
         입력칸에 포커스가 있을 때는 플레이스홀더로, 평소에는 값으로 미러링 */
      if (state.rec) {
        if (document.activeElement === textInput) {
          textInput.placeholder = t || LISTEN_PLACEHOLDER;
        } else {
          textInput.value = t;
          livePrevState.mirrored = !!t;
          textInput.placeholder = LISTEN_PLACEHOLDER;
        }
      } else {
        textInput.placeholder = livePrevState.placeholder != null ? livePrevState.placeholder : phGuide();
      }
    } catch (eLp0) {}
    /* v811b — 오른쪽 점선 말풍선은 실제 받아쓰기 글씨가 생길 때만 표시(빈 듣기 안내 중복 0) */
    try {
      if (t) {
        if (!userTypingEl || !userTypingEl.parentNode) showUserTyping(t);
        else setUserTypingText(t);
        if (userTypingEl) userTypingEl.classList.add('is-live');
      } else {
        hideUserTyping();
      }
    } catch (eLp0c) {}
    try { syncMicBtn(); } catch (eLp0b) {}
  }
  /* v802 (steering) — 말이 끝나 전송되면 입력칸을 깔끔하게 비운다(인식 글씨가 남지 않게) */
  function clearMirroredInput() {
    try {
      if (livePrevState.mirrored) { textInput.value = ''; livePrevState.mirrored = false; }
      textInput.placeholder = livePrevState.placeholder != null ? livePrevState.placeholder : phGuide();
      syncMicBtn();
    } catch (eCm) {}
  }
  function stopLivePreview() {
    var sr = livePrevState.sr;
    livePrevState.sr = null; livePrevState.on = false; livePrevState.retry = 0;
    if (sr) {
      try { sr.onresult = null; sr.onerror = null; sr.onend = null; } catch (eLp1) {}
      try { sr.abort(); } catch (eLp2) { try { sr.stop(); } catch (eLp3) {} }
    }
    if (livePrev) livePrev.hidden = true;
    if (livePrevText) livePrevText.textContent = '';
    livePrevState.last = '';
    try { textInput.placeholder = livePrevState.placeholder != null ? livePrevState.placeholder : phGuide(); } catch (eLp4) {}
    try { clearMirroredInput(); } catch (eLp4b) {}   /* v802 — 남아 있던 인식 글씨를 입력칸에서도 지운다 */
    try { window.__talkLivePrevOn = false; } catch (eLp5) {}
  }
  function startLivePreview() {
    try {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      if (livePrevState.placeholder == null) livePrevState.placeholder = textInput.placeholder;
      showLivePreview('');
      var sr;
      try { sr = new SR(); } catch (eLp10) { return; }
      sr.lang = 'ko-KR';
      sr.interimResults = true;
      sr.continuous = true;
      sr.maxAlternatives = 1;
      sr.onresult = function (ev) {
        if (livePrevState.sr !== sr) return;
        try {
          var txt = '';
          var res = ev && ev.results ? ev.results : [];
          for (var i = 0; i < res.length; i++) {
            var r = res[i];
            if (r && r[0] && r[0].transcript) txt += r[0].transcript + ' ';
          }
          txt = txt.replace(/\s+/g, ' ').trim();
          if (txt) showLivePreview(txt);
        } catch (eLp11) {}
      };
      sr.onerror = function (ev) {
        /* 안전장치: SpeechRecognition 오류(마이크 점유·권한·network 등)가 나도
           MediaRecorder 녹음은 절대 중단하지 않는다 — 조용히 미리보기만 끈다. */
        try { window.__talkLivePrevErr = (ev && ev.error) || 'error'; } catch (eLp12) {}
        if (livePrevState.sr === sr) { livePrevState.sr = null; livePrevState.on = false; }
        try { sr.onresult = null; sr.onerror = null; sr.onend = null; sr.abort(); } catch (eLp13) {}
        try { window.__talkLivePrevOn = false; } catch (eLp14) {}
      };
      sr.onend = function () {
        if (livePrevState.sr !== sr) return;
        /* 브라우저가 잠시 끊어도 녹음 중이면 조용히 잠깐 다시 붙여 본다(최대 2회). 실패해도 무시 */
        if (state.rec && livePrevState.retry < 2) {
          livePrevState.retry++;
          try { sr.start(); return; } catch (eLp15) {}
        }
        livePrevState.sr = null; livePrevState.on = false;
        try { window.__talkLivePrevOn = false; } catch (eLp16) {}
      };
      livePrevState.sr = sr; livePrevState.on = true; livePrevState.retry = 0;
      try { sr.start(); } catch (eLp17) { livePrevState.sr = null; livePrevState.on = false; return; }
      try { window.__talkLivePrevOn = true; } catch (eLp18) {}
      try { console.log('[talk] live preview on'); } catch (eLp19) {}
    } catch (eLpAll) { /* 미리보기는 어디까지나 보조 — 어떤 오류도 녹음을 막지 않는다 */ }
  }
  function pickRecMime() {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
    var cands = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < cands.length; i++) { try { if (MediaRecorder.isTypeSupported(cands[i])) return cands[i]; } catch (e) {} }
    return '';
  }
  function blobToDataURL(b) {
    return new Promise(function (res, rej) {
      try {
        var fr = new FileReader();
        fr.onload = function () { res(String(fr.result || '')); };
        fr.onerror = function () { rej(new Error('read_fail')); };
        fr.readAsDataURL(b);
      } catch (e) { rej(e); }
    });
  }
  function fetchJSON(url, opts, timeoutMs) {
    var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e) {} }, timeoutMs || 15000) : null;
    var o = Object.assign({}, opts || {});
    if (ctl) o.signal = ctl.signal;
    return fetch(url, o).then(function (r) {
      if (!r.ok) return null;
      var ct = r.headers.get('content-type') || '';
      if (ct.indexOf('json') < 0) return null;
      return r.json();
    }).catch(function () { return null; }).then(function (j) { if (tm) clearTimeout(tm); return j; });
  }
  /* ══ v810 — 레키 AI 스트리밍(SSE) 수신 + 비스트림 JSON 안전 폴백 ════════════
     · worker 에 stream:true 로 보내고 text/event-stream 이면 event: delta(첫 문장 즉시)·done(최종 JSON) 수신
     · 서버가 JSON 을 주거나(빠른 직답 경로) 스트림이 실패하면 기존 fetchJSON 비스트림 경로로 그대로 폴백 */
  function streamSupported() {
    try { return typeof window.ReadableStream !== 'undefined' && typeof window.TextDecoder !== 'undefined' && typeof AbortController === 'function' && !window.__talkNoStream; } catch (e) { return false; }
  }
  async function aiChatFetch(payload, timeoutMs, onDelta) {
    var tm = timeoutMs || 32000;
    function plain() {
      /* v811 — 실패 상태(429/insufficient_quota)를 기록해 0원 무료 음성 모드 자동 전환 판단에 쓴다 */
      return fetchJSONSt(W + '/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, tm).then(function (res) {
        try {
          if (res.ok && res.j) { window.__talkAiFail = null; return res.j; }
          var q = isQuotaFailure(res.status, res.j, res.raw);
          window.__talkAiFail = { status: res.status, quota: q, raw: String(res.raw || '').slice(0, 160), at: Date.now() };
          if (q) window.__talkAiQuota = window.__talkAiFail;
        } catch (e0) {}
        return (res.ok && res.j) ? res.j : null;
      });
    }
    if (!streamSupported()) return plain();
    var ctl = new AbortController();
    var timer = setTimeout(function () { try { ctl.abort(); } catch (e0) {} }, tm);
    try {
      var r = await fetch(W + '/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal, body: JSON.stringify(Object.assign({}, payload, { stream: true })) });
      var ct = (r.headers.get('content-type') || '').toLowerCase();
      if (!r.ok) {
        clearTimeout(timer);
        try { window.__talkStreamInfo = Object.assign(window.__talkStreamInfo || {}, { used: false, fellBack: 'http_' + r.status }); } catch (eS0) {}
        return plain();
      }
      if (ct.indexOf('event-stream') < 0) { var j0 = await r.json(); clearTimeout(timer); return j0; }   /* 빠른 직답 JSON 경로 그대로 호환 */
      var reader = r.body.getReader();
      var dec = new TextDecoder('utf-8');
      var buf = '', full = '', doneObj = null, deltas = 0, firstAt = 0, t0 = Date.now();
      while (true) {
        var rd = await reader.read();
        if (rd.done) break;
        buf += dec.decode(rd.value, { stream: true });
        var idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          var raw = buf.slice(0, idx); buf = buf.slice(idx + 2);
          var ev = 'message', data = '';
          raw.split('\n').forEach(function (line) {
            if (line.indexOf('event:') === 0) ev = line.slice(6).trim();
            else if (line.indexOf('data:') === 0) data += line.slice(5).trim();
          });
          if (!data) continue;
          var obj = null; try { obj = JSON.parse(data); } catch (eJ) { continue; }
          if (ev === 'delta') {
            if (obj && typeof obj.t === 'string' && obj.t) {
              full += obj.t; deltas++; if (!firstAt) firstAt = Date.now();
              try { if (typeof onDelta === 'function') onDelta(full, obj.t); } catch (eCb) {}
            }
          } else if (ev === 'done') { doneObj = obj; }
        }
      }
      clearTimeout(timer);
      try { window.__talkStreamInfo = { used: !!(doneObj && !doneObj.fallback), deltas: deltas, fullLen: full.length, firstMs: firstAt ? (firstAt - t0) : -1, totalMs: Date.now() - t0 }; } catch (eSi) {}
      if (doneObj) return doneObj;   /* done(최종 JSON) 또는 fallback JSON 모두 그대로 처리 */
      return plain();
    } catch (e) {
      try { clearTimeout(timer); } catch (e1) {}
      try { window.__talkStreamInfo = Object.assign(window.__talkStreamInfo || {}, { used: false, fellBack: String((e && e.name) || e).slice(0, 30) }); } catch (e2) {}
      if (ctl && ctl.signal && ctl.signal.aborted) return null;
      return plain();
    }
  }

  /* ══ v804 (steering) — 음악·영상 재생 중 대화 보호 ══════════════════════
     · 안드로이드 크롬에서 턴마다 getUserMedia 를 껐다 켜면 OS 가 미디어 볼륨을 줄이거나 YouTube 를 일시정지시킨다
       → 연속 대화(state.continuous) 중이면 마이크 스트림을 턴 사이에 살려 두고(keep-alive) 다음 턴에 재사용.
     · getUserMedia 직전 재생 중이던 미디어를 기억해 두고, 받은 직후 하나라도 멈췄거나 음소거됐으면 그대로 되돌린다.
     · 음악·영상 재생 중에는 audioTrack 제약을 echoCancellation:false 등으로 두어 재생 소리를 깎지 않는다. */
  function recAudioConstraints() {
    var playing = false;
    try { playing = isMusicPlaying(); } catch (e) {}
    if (playing) return { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
    return { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  }
  /* v808 — 음성 대화 중 YouTube 음악 보호:
     · 마이크 녹음 시작/종료·TTS 재생 때 pauseVideo 를 부르지 않는다
     · 듣는 동안 볼륨 덕킹(25%) → 턴이 끝나면 playVideo + 원래 볼륨 복구(OS 가 일시정지시켰어도 반드시 재개)
     v810 — 유튜브가 마이크 진입으로 멈췄을 경우 마이크 종료/답변 완료 때 playVideo 자동 복구(사용자가 직접 일시정지한 경우 제외) */
  var voiceYt = { active: false, ducked: false, wasPlaying: false };
  function ytIsActive() {
    try { return !!(ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1' && !ytFrame.hidden); } catch (e) { return false; }
  }
  function ytCmdPost(func, args) {
    try {
      if (!ytIsActive() || !ytFrame.contentWindow) return false;
      ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
      try { window.__talkYtCmds = (window.__talkYtCmds || []); window.__talkYtCmds.push(func); } catch (e0) {}
      return true;
    } catch (e) { return false; }
  }
  function voiceYtDuck(on) {
    if (!ytIsActive()) { if (!on) voiceYt.active = false; return false; }
    if (on) {
      voiceYt.active = true;
      if (!window.__talkMiniPaused) voiceYt.wasPlaying = true;   /* v810 — 마이크 전에 재생 중이었는지 기억 */
      var base = state.muted ? 0 : state.vol;
      var duckPct = Math.max(8, Math.round(base * 100 * 0.25));
      ytCmdPost('setVolume', [duckPct]);
      voiceYt.ducked = true;
      try { window.__talkYtDuck = { ducked: true, pct: duckPct }; } catch (e1) {}
      return true;
    }
    var pct = Math.round((state.muted ? 0 : state.vol) * 100);
    if (voiceYt.ducked || voiceYt.active) {
      ytCmdPost('playVideo', []);
      ytCmdPost('setVolume', [pct]);
      voiceYt.ducked = false; voiceYt.active = false; voiceYt.wasPlaying = false;
      try { window.__talkYtDuck = { ducked: false, pct: pct, resumed: true }; } catch (e2) {}
      return true;
    }
    return false;
  }
  /* v810 — 마이크 진입으로 유튜브가 일시정지됐으면 마이크 종료·답변 완료 때 playVideo 로 자동 복구.
     사용자가 음악 막대로 직접 일시정지(__talkMiniPaused)한 경우는 절대 건드리지 않는다. */
  function voiceYtResume(reason) {
    try {
      if (!ytIsActive()) return false;
      if (window.__talkMiniPaused) return false;
      if (!(voiceYt.wasPlaying || voiceYt.ducked || voiceYt.active)) return false;
      ytCmdPost('playVideo', []);
      try { window.__talkYtResumed = { reason: reason || '', at: Date.now(), count: (window.__talkYtResumed && window.__talkYtResumed.count ? window.__talkYtResumed.count + 1 : 1) }; } catch (e0) {}
      return true;
    } catch (e) { return false; }
  }
  function mediaSnapshot() {
    var list = [];
    try {
      if (ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1' && !ytFrame.hidden) list.push({ type: 'yt' });
      $$('video', document).forEach(function (v) { if (v && !v.paused && !v.ended) list.push({ type: 'video', el: v, muted: !!v.muted }); });
      var d = mainFrame && mainFrame.contentDocument;
      if (d) $$('video,audio', d).forEach(function (m) { if (m && !m.paused && !m.ended) list.push({ type: 'video', el: m, muted: !!m.muted }); });
      $$('.tr-mm-tile iframe.tr-mm-yt', document).forEach(function (f) { if (f.getAttribute('data-vid')) list.push({ type: 'yt' }); });
    } catch (e) {}
    return list;
  }
  function mediaRestore(snap) {
    if (!snap || !snap.length) return;
    try {
      snap.forEach(function (s) {
        if (s.type === 'yt') {
          try { ytFrame && ytFrame.contentWindow && ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); } catch (e1) {}
          try { $$('.tr-mm-tile iframe.tr-mm-yt', document).forEach(function (f) { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); } catch (e1b) {} }); } catch (e1c) {}
        } else if (s.el) {
          if (s.el.paused) { try { var p = s.el.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {} }
          try { if (!!s.el.muted !== !!s.muted) s.el.muted = !!s.muted; } catch (e3) {}
        }
      });
      try { window.__talkMediaRestored = (window.__talkMediaRestored || 0) + 1; } catch (e4) {}
    } catch (e) {}
  }
  function micStreamLive(st) {
    try { return !!(st && st.getAudioTracks && st.getAudioTracks().some(function (t) { return t.readyState === 'live'; })); } catch (e) { return false; }
  }
  function releaseKeptMic(reason) {
    try {
      if (recState.stream) {
        try { recState.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e0) {} }); } catch (e1) {}
        recState.stream = null; recState.mr = null;
        try { window.__talkMicKeepAlive = 0; } catch (e2) {}
        try { console.log('[talk] mic stream released (' + (reason || '') + ')'); } catch (e3) {}
      }
    } catch (e) {}
  }

  /* v810 — 「듣고 있어요…」 말풍선·녹음 안전 가드(12~15초).
     rAF(tickEq)가 멈추거나(화면 꺼짐·백그라운드) 마이크 분석기가 멈춰도 말풍선·녹음이 영구 고착되지 않게 setTimeout 으로 자동 종료 */
  var LISTEN_GUARD_MS = 13000;
  var LISTEN_BUBBLE_GUARD_MS = 14000;
  function clearListenGuard() {
    try { clearTimeout(recState.guardTimer); } catch (e0) {}
    recState.guardTimer = 0;
    try { clearTimeout(livePrevState.bubbleGuard); } catch (e1) {}
    livePrevState.bubbleGuard = 0;
  }
  function armListenGuard() {
    clearTimeout(recState.guardTimer); recState.guardTimer = 0;
    var gms = Number(window.__talkListenGuardMs) > 0 ? Number(window.__talkListenGuardMs) : LISTEN_GUARD_MS;
    var step = Math.max(120, Math.min(700, Math.round(gms / 3)));
    recState.guardTimer = setTimeout(function guardTick() {
      recState.guardTimer = 0;
      if (!state.rec) return;
      var now = Date.now();
      var over = recState.heard ? (now - recState.lastLoud > 1800) : (now - recState.startAt >= gms);
      var gcap = state.continuous ? 61000 : 22000;   /* v811 — 연속 대화 1분 컷 없음(세그먼트 60초마다 자동 이어 듣기) */
      if (over || (now - recState.startAt > gcap)) {
        try { window.__talkListenGuardFired = (window.__talkListenGuardFired || 0) + 1; } catch (eT0) {}
        try { stopRec(recState.heard ? 'silence' : 'nospeech'); } catch (eT1) {}
        return;
      }
      recState.guardTimer = setTimeout(guardTick, step);
    }, gms);
  }
  /* v810 — MediaRecorder 를 못 쓰는 브라우저 전용 OS 음성인식 단발 폴백(기존 경로 유지) */
  var srOnly = { sr: null, text: '' };
  function startSrOnlyFallback() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    try {
      if (srOnly.sr) { try { srOnly.sr.onresult = null; srOnly.sr.onend = null; srOnly.sr.onerror = null; srOnly.sr.abort(); } catch (e0) {} }
      var sr = new SR();
      sr.lang = 'ko-KR'; sr.interimResults = true; sr.continuous = false; sr.maxAlternatives = 1;
      srOnly.sr = sr; srOnly.text = '';
      sr.onresult = function (ev) {
        try {
          var txt = '', res = ev && ev.results ? ev.results : [];
          for (var i = 0; i < res.length; i++) { var r = res[i]; if (r && r[0] && r[0].transcript) txt += r[0].transcript + ' '; }
          txt = txt.replace(/\s+/g, ' ').trim();
          if (txt) { srOnly.text = txt; showLivePreview(txt); }
        } catch (e1) {}
      };
      sr.onerror = function () { try { window.__talkSrFallbackErr = 1; } catch (e2) {} };
      sr.onend = function () {
        if (srOnly.sr !== sr) return;
        srOnly.sr = null; state.rec = false; chatPane.classList.remove('is-rec');
        try { clearListenGuard(); } catch (e3) {}
        try { stopLivePreview(); } catch (e4) {}
        try { voiceYtResume('mic-end'); } catch (e5) {}
        syncMicBtn(); if (!state.speaking) stopEq();
        var txt = srOnly.text;
        if (txt) handleUserText(txt, { via: 'voice' });
        else if (state.continuous) contEmptyFail('sr-empty');
        else { endRecListeningUI(); addBubble('sys', '녹음된 소리가 없어요'); finishTurn(); }
      };
      state.rec = true; state.recStart = nowMs(); recState.startAt = Date.now(); recState.heard = false; recState.lastLoud = 0; recState.level = 0; recState.maxRms = 0; recState.reason = '';
      chatPane.classList.add('is-rec'); syncMicBtn();
      setStatus(state.continuous ? '연속 대화 중 · 듣고 있어요' : '듣고 있어요 · 말 끝나면 잠시 뒤 자동으로 끝나요');
      noteActivity(); updateAuto(); updateRekki(); startEq();
      showRecListening(); armListenGuard();
      sr.start();
      try { window.__talkSrFallbackUsed = (window.__talkSrFallbackUsed || 0) + 1; } catch (e6) {}
      return true;
    } catch (e) { srOnly.sr = null; state.rec = false; try { syncMicBtn(); } catch (e7) {} return false; }
  }
  async function startRec() {
    if (state.rec || state.thinking || recState.stopping) return;
    state.contMusicLock = false;   /* v810 — 사용자가 [톡으로 말하기] 1탭으로 연 턴은 음악 잠금을 품 */
    try { window.__talkContMusicLocked = false; } catch (eSt0) {}
    state.started = true;   /* v805 — 발화 시작 = 첫 화면 종료 · 타자기 정지 */
    try { stopGreetingRotate(); } catch (eGrR) {}   /* v808 — 말로 대화 시작 = 순환 첫인사 정지 */
    try { typePhStop(true); } catch (eTpR) {}
    if (state.speaking) stopSpeak(false);
    try { foldForChat('rec'); } catch (eFfR) {}    /* v808 — 녹음 시작도 0.2s 자동 말아 올림 */
    try { voiceYtDuck(true); } catch (eYtDk0) {}   /* v808 — 유튜브 재생 중이면 pauseVideo 금지 · 볼륨만 살짝 줄임 */
    /* v811 — 0원 무료 음성 모드: 브라우저 무료 음성 인식(SpeechRecognition)으로 바로 듣는다(과금 0) */
    if (state.zeroMode) {
      if (startSrOnlyFallback()) return;
      addBubble('ai', '지금은 무료 간편 모드예요. 이 브라우저에서는 글로 적어 주세요.');
      if (state.continuous) { state.continuous = false; clearContTimer(); syncContUI(); }
      updateRekki(); updateAuto(); updateGrabLabel();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      /* v810 — 기존 경로 폴백: MediaRecorder 를 못 쓰는 브라우저은 OS 음성인식 단발로 시도 */
      if (typeof MediaRecorder === 'undefined' && startSrOnlyFallback()) return;
      addBubble('ai', '이 브라우저에서는 마이크를 켤 수 없어요. 글로 적어 주세요.');
      if (state.continuous) {
        state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI(); try { releaseKeptMic('cont-auto-off'); } catch (eRel) {}
        setStatus('준비됐어요 · 말씀해 보세요'); updateAuto(); updateRekki(); updateGrabLabel();
      }
      return;
    }
    try {
      /* v804 — getUserMedia 직전 재생 중이던 미디어를 기억(직후 멈췄으면 그대로 되돌린다) · 연속 대화 중이면 스트림 재사용 */
      var snapM = mediaSnapshot();
      var reuse = micStreamLive(recState.stream) && (state.continuous || isMusicPlaying());
      var stream;
      if (reuse) {
        stream = recState.stream;
        try { window.__talkMicReused = (window.__talkMicReused || 0) + 1; } catch (eReuse) {}
      } else {
        if (recState.stream) releaseKeptMic('restart');
        stream = await navigator.mediaDevices.getUserMedia({ audio: recAudioConstraints() });
        recState.stream = stream;
      }
      mediaRestore(snapM);
      recState.chunks = [];
      var mime = pickRecMime(); recState.mime = mime;
      var mr;
      try { mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
      catch (e1) { mr = new MediaRecorder(stream); recState.mime = mr.mimeType || ''; }
      recState.mr = mr;
      mr.ondataavailable = function (e) { if (e.data && e.data.size) recState.chunks.push(e.data); };
      mr.onstop = onRecStop;
      try {
        var ctx = ensureCtx();
        if (ctx) {
          micSrc = ctx.createMediaStreamSource(stream);
          micAnalyser = ctx.createAnalyser();
          micAnalyser.fftSize = 512; micAnalyser.smoothingTimeConstant = 0.62;
          micSrc.connect(micAnalyser);
          micFreq = new Uint8Array(micAnalyser.frequencyBinCount);
          micTime = new Uint8Array(micAnalyser.fftSize);
        }
      } catch (eA) { micAnalyser = null; }
      clearTimeout(recState.tailTimer); recState.stopping = false;
      try { vfbState.musicRetry = 0; } catch (eMr0) {}
      mr.start(120);
      state.rec = true; state.recStart = nowMs();
      vfbWatchClear();   /* v807g ② — 듣기가 실제로 시작됨 → 끊김 감시 해제 */
      recState.startAt = Date.now(); recState.heard = false; recState.lastLoud = 0; recState.level = 0; recState.maxRms = 0; recState.reason = ''; recState.floor = 0; recState.thr = 0.014; recState.vadPeaks = 0;
      chatPane.classList.add('is-rec');
      syncMicBtn();
      var _musNow = false; try { _musNow = typeof isMusicPlaying === 'function' && isMusicPlaying(); } catch (eMusN) {}
      setStatus(state.continuous ? (_musNow ? '연속 대화 중 · 음악을 살짝 줄이고 듣고 있어요' : '연속 대화 중 · 듣고 있어요') : (_musNow ? '음악을 살짝 줄이고 듣고 있어요 · 말 끝나면 잠시 뒤 자동으로 끝나요' : '듣고 있어요 · 말 끝나면 잠시 뒤 자동으로 끝나요'));
      noteActivity(); updateAuto(); updateRekki(); startEq();
      /* v810 — Whisper 직통(삐용 0회): 짧은 질문 녹음 중에는 OS SpeechRecognition(live preview)을 쓰지 않는다.
         미리보기는 MediaRecorder→/api/stt(Whisper) 결과로만 받는다. window.__talkForceLivePreview=true 일 때만 기존 미리보기 경로 */
      if (window.__talkForceLivePreview === true) startLivePreview();
      else { try { window.__talkLivePreviewSkipped = (window.__talkLivePreviewSkipped || 0) + 1; } catch (eLpSk) {} }
      /* v804 (steering) — interimResults 가 0.8초 안에 안 들어오거나 미지원·충돌이어도 무반응 방치 금지:
         입력칸·오른쪽 점선 말풍선에 “🎙️ 듣고 있어요…” 를 즉시 보여 주고, 0.8초 뒤에도 그대로 켜 둔다 */
      livePrevState.gotInterim = false;
      showRecListening();
      armListenGuard();   /* v810 — 「듣고 있어요…」 13초 안전 가드 */
      clearTimeout(livePrevState.watchdog);
      livePrevState.watchdog = setTimeout(function () {
        if (!state.rec) return;
        if (!livePrevState.last) showRecListening();
        try { window.__talkListenFallback = !livePrevState.last; } catch (eWd) {}
      }, 800);
    } catch (err) {
      stopLivePreview();
      stopStream();
      var ename = (err && (err.name || '')) || '';
      var emsg = String((err && err.message) || '');
      var micDenied = /NotAllowed|PermissionDenied|Security/i.test(ename) || /denied|permission/i.test(emsg);
      if (micDenied) {
        /* v807g ② — 마이크 권한 거부 = 명확한 실패 → 톡 채팅방 자동 유도 */
        voiceFallback('mic-denied');
      } else {
        addBubble('ai', '마이크를 켤 수 없어요. 주소창의 마이크 권한을 허용해 주세요.');
        if (state.continuous) {
          state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI(); try { releaseKeptMic('cont-auto-off'); } catch (eRel) {}
          setStatus('준비됐어요 · 말씀해 보세요'); updateAuto(); updateRekki(); updateGrabLabel();
        }
      }
      syncMicBtn();
    }
  }
  function stopStream(force) {
    /* v804 — 연속 대화 중이면 마이크 스트림 keep-alive: 턴마다 getUserMedia 를 껐다 켜지 않아 OS 가 미디어를 멈추지 않게 */
    if (!force && state.continuous && micStreamLive(recState.stream)) {
      try { if (micSrc) micSrc.disconnect(); } catch (eK1) {}
      micSrc = null; micAnalyser = null; micFreq = null; micTime = null;
      recState.mr = null;
      try { window.__talkMicKeepAlive = (window.__talkMicKeepAlive || 0) + 1; } catch (eK2) {}
      return;
    }
    try { if (recState.stream) recState.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
    recState.stream = null; recState.mr = null;
    try { if (micSrc) micSrc.disconnect(); } catch (e) {}
    micSrc = null; micAnalyser = null;
    try { window.__talkMicKeepAlive = 0; } catch (eK3) {}
  }
  function stopRec(reason) {
    if (!state.rec) return;
    if (recState.stopping) return;      /* 이미 종료(꼬리 녹음) 중 */
    clearListenGuard();   /* v810 — 「듣고 있어요」 안전 가드 해제 */
    if (srOnly.sr) {      /* v810 — MediaRecorder 미지원 브라우저의 음성인식 단발 폴백 종료 */
      var s0 = srOnly.sr; state.rec = false; recState.stopping = true;
      chatPane.classList.remove('is-rec'); if (!state.speaking) stopEq(); syncMicBtn();
      if (reason === 'cancel') { try { s0.onend = null; s0.onresult = null; s0.abort(); } catch (eS0) {} srOnly.sr = null; recState.stopping = false; endRecListeningUI(); stopLivePreview(); return; }
      try { s0.stop(); } catch (eS1) { try { s0.onend && s0.onend(); } catch (eS2) {} }
      return;
    }
    state.rec = false;
    recState.reason = reason || 'tap';
    var mr = recState.mr;
    function finishRec() {
      recState.stopping = false;
      try {
        if (mr && mr.state !== 'inactive') { try { mr.requestData(); } catch (eRd) {} mr.stop(); }
        else if (!recState.stopped) onRecStop();
      } catch (e) { onRecStop(); }
    }
    /* v801h — 마지막 음절이 잘리지 않게 220ms 꼬리 녹음 뒤에 정지 (취소·무음은 바로) */
    var tailMs = (reason === 'cancel' || reason === 'nospeech') ? 0 : 220;
    recState.stopping = true;
    clearTimeout(recState.tailTimer);
    if (tailMs > 0) recState.tailTimer = setTimeout(finishRec, tailMs);
    else finishRec();
    chatPane.classList.remove('is-rec');
    if (!state.speaking) stopEq();
    stopLivePreview();     /* v801q — 녹음이 끝나면 미리보기도 끄고 입력창 안내를 원래대로 (곧 /api/stt 정밀 결과) */
    syncMicBtn();
  }
  function onRecStop() {
    var chunks = recState.chunks.slice();
    var mime = recState.mime || (recState.mr && recState.mr.mimeType) || 'audio/webm';
    var reason = recState.reason || 'tap';
    if (recState.stopped) return;
    recState.stopped = true;
    setTimeout(function () { recState.stopped = false; }, 50);
    clearListenGuard();   /* v810 */
    stopStream();
    if (reason === 'cancel') { endRecListeningUI(); return; }
    /* v810 — 마이크 종료 시 유튜브가 마이크로 멈췄으면 바로 playVideo 자동 복구(사용자 일시정지는 제외) */
    try { voiceYtResume('mic-end'); } catch (eYr0) {}
    var blob = new Blob(chunks, { type: mime });
    /* v801n2 — 무음 과다 전송 방지: v801h 의 «maxRms ≥ 0.006 이면 강제 전송»을 뺄다.
       reason === 'nospeech'(8초 무음)이거나 실제로 rms > 0.014 로 말이 잡힌(recState.heard) 적이 없는
       녹음은 /api/stt 로 보내지 않고 조용히 무음으로 처리한다(무음 환각 프롬프트 되읽기 방지). */
    var silent = (reason === 'nospeech') || !recState.heard;
    /* v810 — 연속 대화 중 무음·빈 인식 2회 연속이면 연속 대화 자동 종료(조용한 상태 문구 · 무한 삐용삐용 루프 차단) */
    if (silent && state.continuous) {
      endRecListeningUI();
      contEmptyFail(reason === 'nospeech' ? 'nospeech' : 'silent');
      return;
    }
    if (silent || reason === 'cancel' || !chunks.length || blob.size < 600) {
      endRecListeningUI();
      addBubble('sys', '녹음된 소리가 없어요');
      finishTurn(); return;
    }
    transcribe(blob);
  }
  /* v801n2 — /api/stt 프롬프트 환각 필터
     무음·배경 소음에서 STT(Whisper)가 도메인 프롬프트("렉카연대 24시 긴급출동, 레키, 렉카, 견인 …")를
     그대로 되읽어 돌려주는 현상이 있어, 그런 문장은 발화가 아닌 무음(환각)으로 보고 버린다. */
  var STT_ECHO_SEQ = [
    '렉카연대24시긴급출동', '레키,렉카,견인', '렉카,견인,구난', '견인,구난,구난동의서',
    '구난동의서,표준요금계산서', '표준요금계산서,요금', '요금,견적,출동', '견적,출동,윈치',
    '출동,윈치,크레인', '윈치,크레인,하체작업', '크레인,하체작업,프로펠러', '하체작업,프로펠러',
    '프로펠러,액슬', '액슬,적재', '적재,캠프하차', '캠프하차,할증', '할증,야간,톤', '야간,톤,트레일러'
  ];
  var STT_DOMAIN_WORDS = ['렉카연대24시', '긴급출동', '레키', '렉카', '견인', '구난', '구난동의서', '표준요금계산서', '요금', '견적', '출동', '윈치', '크레인', '하체작업', '프로펠러', '액슬', '적재', '캠프하차', '할증', '야간', '톤', '트레일러'];
  function isSttHallucination(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    var t = s.replace(/\s+/g, '');
    var i;
    for (i = 0; i < STT_ECHO_SEQ.length; i++) { if (t.indexOf(STT_ECHO_SEQ[i]) >= 0) return true; }
    if (/[,\uFF0C]/.test(s)) {
      var parts = s.split(/[,\uFF0C]/).map(function (x) { return x.replace(/\s+/g, ''); }).filter(function (x) { return x.length > 0; });
      if (parts.length >= 5) {
        var hits = 0;
        for (i = 0; i < parts.length; i++) {
          for (var d = 0; d < STT_DOMAIN_WORDS.length; d++) {
            if (parts[i].indexOf(STT_DOMAIN_WORDS[d]) >= 0) { hits++; break; }
          }
        }
        if (hits >= 5) return true;
      }
    }
    return false;
  }
  /* ══ v811 — 0원 무료 음성 모드(이전 모드) ══════════════════════════════════
     · OpenAI 충전금 소진(429 / insufficient_quota) 또는 /api/stt 장애 시 자동 전환
     · 브라우저 무료 음성 인식(SpeechRecognition) + 규칙 직통(CCTV·지도·요금표·전화 1599-4984·서류·날씨)
     · 조용한 1줄 안내(#zeroBar) · 10분 뒤 자동 해제(다음에 다시 Whisper 시도) · 먹통 0 */
  var ZERO_KEY = 'rk_zero_mode_v1', ZERO_TTL = 10 * 60 * 1000;
  var ZERO_TXT = '무료 간편 모드 · CCTV·지도·요금표·전화 1599-4984·서류·날씨는 말로 그대로 돼요';
  function zeroModeLoad() {
    try {
      var j = JSON.parse(localStorage.getItem(ZERO_KEY) || 'null');
      if (j && j.at && (Date.now() - j.at) < ZERO_TTL) { state.zeroMode = true; state.zeroReason = j.reason || ''; state.zeroAt = j.at; }
      else if (j) { try { localStorage.removeItem(ZERO_KEY); } catch (e0) {} }
    } catch (e1) {}
    zeroModePaint();
  }
  function zeroModePaint() {
    try { if (zeroBar) zeroBar.hidden = !state.zeroMode; if (zeroBarTx) zeroBarTx.textContent = ZERO_TXT; } catch (e0) {}
    try { root.classList.toggle('is-zero', !!state.zeroMode); } catch (e1) {}
    try { window.__talkZeroMode = { on: !!state.zeroMode, reason: state.zeroReason || '', at: state.zeroAt || 0, txt: ZERO_TXT }; } catch (e2) {}
  }
  function enterZeroCost(reason, detail) {
    if (state.zeroMode) { zeroModePaint(); return true; }
    state.zeroMode = true; state.zeroReason = reason || 'stt'; state.zeroAt = Date.now();
    try { localStorage.setItem(ZERO_KEY, JSON.stringify({ at: state.zeroAt, reason: state.zeroReason })); } catch (e0) {}
    zeroModePaint();
    try { window.__talkZeroModeEnter = { reason: state.zeroReason, detail: detail || '', at: state.zeroAt }; } catch (e1) {}
    try { if (typeof vfbHide === 'function') vfbHide(); } catch (e2) {}
    try { setStatus('무료 간편 모드 · 말로 그대로 물어보세요'); } catch (e3) {}
    /* 이어서 듣기: 연속 대화가 켜져 있으면 무료 음성 인식으로 곧바로 다시 듣는다 */
    if (state.continuous && !state.rec && !state.thinking && !state.busy && !state.speaking && !recState.stopping) {
      try { scheduleContinuous(350); } catch (e4) {}
    }
    try { updateRekki(); updateAuto(); } catch (e5) {}
    return true;
  }
  function exitZeroCost(silent) {
    if (!state.zeroMode) return false;
    state.zeroMode = false; state.zeroReason = ''; state.zeroAt = 0;
    try { localStorage.removeItem(ZERO_KEY); } catch (e0) {}
    zeroModePaint();
    if (!silent) { try { setStatus('레키 음성 복구 · 준비됐어요'); } catch (e1) {} }
    return true;
  }
  function isQuotaFailure(status, j, raw) {
    if (status === 429 || status === 402) return true;
    var txt = '';
    try { txt = (j ? JSON.stringify(j) : '') + ' ' + String(raw || ''); } catch (e0) { txt = String(raw || ''); }
    return /insufficient_quota|quota|billing|exceeded|credit/i.test(txt);
  }
  function fetchJSONSt(url, opts, timeoutMs) {
    var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e0) {} }, timeoutMs || 15000) : null;
    var o = Object.assign({}, opts || {});
    if (ctl) o.signal = ctl.signal;
    return fetch(url, o).then(function (r) {
      var status = r.status;
      return r.text().then(function (txt) {
        var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e0) { j = null; }
        return { ok: r.ok, status: status, j: j, raw: txt };
      });
    })['catch'](function (e) { return { ok: false, status: 0, j: null, raw: String((e && e.message) || e || '') }; })
      .then(function (res) { if (tm) clearTimeout(tm); return res; });
  }
  /* 0원 규칙 직통: CCTV·지도·요금표·전화 1599-4984·서류·날씨 */
  function zeroModeRule(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(유튜브|유투브|노래|음악|틀어|들려)/i.test(s)) return null;
    if (/(1599|4984|대표번호|고객센터|전화|통화|비상콜|긴급콜|전화걸)/.test(t)) {
      var dom = document.createElement('a'); dom.className = 'tr-tel-btn is-call tr-tel-quick'; dom.href = 'tel:15994984';
      dom.setAttribute('data-phone-action', 'call'); dom.setAttribute('data-phone-digits', '15994984');
      dom.innerHTML = '<span class="tr-tel-ico" aria-hidden="true">📞</span><span>1599-4984 바로 전화 걸기</span>';
      return { kind: 'tel', reply: '대표번호 1599-4984로 바로 연결해 드려요. 아래 버튼을 톡 하면 걸려요.', dom: dom };
    }
    if (/(cctv|씨씨티브이|씨씨티비|시씨티비|도로영상)/i.test(t)) {
      openView('cctv', { raw: '' }); try { openGenuineCctv(''); } catch (e0) {}
      return { kind: 'cctv', reply: '네! 도로 CCTV를 바로 열었어요. 내 주변 실시간 도로 영상이에요.' };
    }
    if (/(지도|경로|길안내|길찾기|내위치|내비)/.test(t)) {
      state.nationwide = false; state.route = null; state.cctvPins = false;
      openView('route', { raw: '' });
      return { kind: 'map', reply: '네! 내 위치 지도를 바로 열었어요.' };
    }
    if (/(요금표|표준요금|운임표|요금계산|계산기|견적서|계산서|동의서|구난동의서|서류)/.test(t)) {
      var pg = /동의서/.test(t) ? 'consent' : (/계산서|견적서/.test(t) ? 'invoice' : 'fee');
      try { openDocSet(pg); } catch (e1) {}
      return { kind: 'docs', reply: '네! ' + (pg === 'consent' ? '구난동의서' : (pg === 'invoice' ? '표준요금 계산서' : '표준 요금표')) + '를 바로 열었어요.' };
    }
    if (/(날씨|미세먼지|기온|비오|눈오|안개|빙결)/.test(t)) return { kind: 'weather', fetch: true };
    return null;
  }
  function finishZeroRule(zr, text) {
    if (!zr) return false;
    if (zr.fetch && zr.kind === 'weather') {
      (async function () {
        var wr = null; try { wr = await fetchWeather807i(); } catch (e0) {}
        var wt = buildWeatherReply807i(wr, matchWeatherCmd(text) || { when: 'today' });
        finishWithReply(wt || '날씨 정보를 잠시 못 불러왔어요. 잠시 뒤 다시 물어봐 주세요.', { intent: 'chat', command: '날씨' }, null);
      })();
      return true;
    }
    finishWithReply(zr.reply, { intent: 'zero-' + zr.kind, command: 'zero-mode' }, null, zr.dom ? { dom: zr.dom } : null);
    return true;
  }
  async function transcribe(blob) {
    var gen = state.chatGen;
    state.thinking = true; state.busy = true;
    setStatus('받아쓰는 중…'); noteActivity(); updateAuto(); updateRekki();
    showUserTyping('받아쓰는 중');   /* v803fix — 오른쪽 «내» 말풍선 자리에 임시 버블(레키 아바타 말풍선 아님) */
    try {
      var dataUrl = await blobToDataURL(blob);
      /* Worker /api/stt 는 data:<mime>;base64, 형식만 받는다 — codecs=opus 같은 인자는 뗀다 */
      var cleanMime = (blob.type || 'audio/webm').split(';')[0].trim() || 'audio/webm';
      var b64only = dataUrl.indexOf(',') >= 0 ? dataUrl.slice(dataUrl.indexOf(',') + 1) : '';
      var sttAudio = b64only ? ('data:' + cleanMime + ';base64,' + b64only) : dataUrl;
      var recRms = Math.round((recState.maxRms || recState.level || 0) * 10000) / 10000;
      var sttRes = await fetchJSONSt(W + '/api/stt', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: sttAudio, mime: cleanMime, language: state.langAuto ? 'auto' : 'ko', lang: state.langAuto ? 'auto' : 'ko', rms: recRms })
      }, 32000);
      var j = sttRes.ok ? sttRes.j : null;
      window.__talkLastStt = j || null;
      hideUserTyping();
      state.thinking = false; state.busy = false;
      if (gen !== state.chatGen) return;     /* v801n — 받아쓰는 사이 채팅방을 지웠으면 버린다 */
      if (!j || j.ok === false) {
        var sttQuota = isQuotaFailure(sttRes.status, sttRes.j, sttRes.raw);
        try { window.__talkSttFail = { status: sttRes.status, quota: sttQuota, raw: String(sttRes.raw || '').slice(0, 160), at: Date.now() }; } catch (eSf) {}
        /* v811 — OpenAI 충전금 소진(429/insufficient_quota) 또는 연속 대화 중 /api/stt 장애
           → 먹통 대신 0원 무료 음성 모드(브라우저 무료 인식 + 규칙 직통)로 부드럽게 전환 */
        if (sttQuota || state.continuous) {
          enterZeroCost(sttQuota ? 'quota' : 'stt', 'status=' + sttRes.status);
          return;
        }
        /* 단발 [톡으로 말하기] 연결 오류 = 기존 톡 유도 안내 유지(v807g ②) */
        voiceFallback('conn');
        return;
      }
      var sttText = (j && j.ok && j.text) ? String(j.text).trim() : '';
      if (sttText) vfbHide();
      if (sttText && isSttHallucination(sttText)) {
        /* v801n2 — 무음/소음에 프롬프트를 되읽은 환각: 진짜 발화로 처리하지 않는다 */
        try { window.__talkLastStt = Object.assign({}, j, { hallucination: true }); } catch (eH) { window.__talkLastStt = j || null; }
        if (state.continuous) {
          /* v810 — 연속 대화 중 빈 인식(환각): 2회 연속이면 자동 종료 */
          contEmptyFail('hallucination');
        } else {
          addBubble('ai', '잘 못 들었어요. 다시 한 번 말씀해 주시겠어요?');
          finishTurn();
        }
        return;
      }
      if (sttText) {
        state.contSilent = 0;   /* v810 — 실제 발화 인식 성공 → 빈 인식 연속 카운트 초기화 */
        await handleUserText(sttText, { via: 'voice' });
      } else if (state.continuous) {
        /* v810 — 빈 인식(무음/에러로 텍스트 없음): 2회 연속이면 연속 대화 자동 종료 */
        contEmptyFail('empty');
      } else {
        addBubble('ai', '잘 못 들었어요. 다시 한 번 말씀해 주시겠어요?');
        finishTurn();
      }
    } catch (e) {
      if (gen !== state.chatGen) return;
      hideUserTyping();
      state.thinking = false; state.busy = false;
      /* v811 — 연속 대화 중 받아쓰기 예외 → 0원 무료 음성 모드로 자동 전환 · 단발은 기존 톡 유도(v807g ②) */
      if (state.continuous) { enterZeroCost('stt', 'exception'); return; }
      voiceFallback('conn');
    }
  }

  /* ══ 12. 입력바 · 사진 첨부 ═════════════════════════════════════════ */
  /* v811b — 입력칸 글 길이에 따라 글씨 자동 조절(≤12자 18px · 13~26자 15.5px · 27자+ 13.5px · 빈칸 즉시 18px) */
  function syncInputFontSize() {
    try {
      if (!textInput) return;
      var n = String(textInput.value || '').length;
      var fs = n <= 12 ? 18 : (n <= 26 ? 15.5 : 13.5);
      textInput.style.setProperty('--inp-fs', fs + 'px');
      textInput.setAttribute('data-len', n <= 12 ? 'short' : (n <= 26 ? 'mid' : 'long'));
      try { window.__talkInputFont = { len: n, fontSize: fs }; } catch (eIf0) {}
    } catch (eIf) {}
  }
  function syncMicBtn() {
    try { syncInputFontSize(); } catch (eIfs) {}
    /* v802 (steering) — 2단 입력바: [말하기] 버튼은 항상 «톡으로 말하기»(듣는 중 표시만) · 보내기는 입력칸 오른쪽 [보내기] 버튼 */
    var hasText = textInput.value.trim().length > 0;
    micBtn.classList.toggle('rec', !!state.rec);
    micBtn.classList.remove('send');
    if (icoMic) icoMic.style.display = state.rec ? 'none' : 'block';
    if (icoStop) icoStop.style.display = state.rec ? 'block' : 'none';
    if (icoSend) icoSend.style.display = 'none';
    micLabel.textContent = state.rec ? '듣는 중' : '톡으로 말하기';
    micBtn.setAttribute('aria-label', state.rec ? '녹음 끝내기' : '톡으로 말하기');
    micBtn.classList.toggle('has-text', hasText && !state.rec);
    if (sendBtn) {
      sendBtn.classList.toggle('on', hasText || !!state.rec);
      sendBtn.textContent = state.rec ? '■' : '↑';
      sendBtn.setAttribute('aria-label', state.rec ? '녹음 끝내기' : '보내기');
    }
    syncTypeSndBtn();   /* v808 — 빈 입력칸 우측 [🔊/🔇] 타건음 토글 ↔ 글씨 입력 시 [↑] 전환 */
  }
  function clearAttach() {
    state.pendingImage = null;
    attachRow.hidden = true; attachThumb.removeAttribute('src');
    try { photoInput.value = ''; } catch (e) {}
  }
  textInput.addEventListener('input', syncMicBtn);
  textInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitInput(); }
  });
  /* v801m — 글자를 치려고 입력창을 잡으면 연속 대화의 듣기를 잠시 멈추고(방해 금지), 보낸 뒤 다시 듣는다 */
  textInput.addEventListener('focus', function () {
    clearContTimer();
    if (state.rec) stopRec('cancel');
    /* v808 — 입력칸을 누르면(포커스) 펼쳐 둔 화면(서류·지도·영상·2안 깊은 확장 포함)을 0.2s 로 말아 올림 */
    try { foldForChat('focus'); } catch (eDsF) {}
  });
  textInput.addEventListener('blur', function () {
    if (state.continuous && !state.rec && !state.thinking && !state.busy && !state.speaking) scheduleContinuous(450);
  });
  function submitInput() {
    if (state.rec) { stopRec('tap'); return; }
    var v = textInput.value.trim();
    if (!v) { startRec(); return; }
    textInput.value = ''; syncMicBtn();
    if (state.continuous) { try { textInput.blur(); } catch (e) {} }
    try { foldForChat('send'); } catch (eFfS) {}
    handleUserText(v, { via: 'text' });
  }
  micBtn.addEventListener('click', function (e) {
    e.preventDefault();
    /* v802 — [톡으로 말하기]는 말하기 전용(이미 적은 글은 자동으로 먼저 보낸 뒤 말한다) */
    if (state.rec) { stopRec('tap'); return; }
    if (textInput.value.trim()) submitInput();
    else startRec();
  });
  $('#inputBar').addEventListener('submit', function (e) { e.preventDefault(); submitInput(); });
  if (typeSndBtn) typeSndBtn.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    setTypeSnd(!typeSnd.on, true);
    noteActivity();
  });
  photoBtn.addEventListener('click', function () {
    /* v803 — [만능 카메라] 버튼: talk.html 반투명 유리 카메라 오버레이를 바로 연다 (실패 시 기존 사진 선택) */
    if (openTalkCam()) return;
    try { photoInput.click(); } catch (e) {}
  });
  photoInput.addEventListener('change', function () {
    var f = photoInput.files && photoInput.files[0];
    if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      var url = String(fr.result || '');
      if (!url) return;
      state.pendingImage = url;
      attachThumb.src = url; attachRow.hidden = false;
    };
    fr.readAsDataURL(f);
  });
  attachX.addEventListener('click', clearAttach);
  /* v801n — 톡방 머리줄 [지우기] 버튼: 말로 지우기와 똑같이 채팅방을 깨끗이 비운다 */
  if (clearChatBtn) clearChatBtn.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    clearContTimer();
    clearChatRoom();
    finishTurn();
    setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '채팅방을 비웠어요 · 말씀해 보세요');
    try { clearChatBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); } catch (e0) {}
  });

  /* ══ 13. 처음 인사 + 준비 ═════════════════════════════════════════= */
  /* v801z — 첫 인사 말풍선 안 3가지 핵심 기능 안내 카드(탭하면 바로 실행)
     · 🎙️ 말하기 — 누르고 말하면 바로 답해 드려요 (탭 → 말하기 시작)
     · ● 레키와 대화 — 손 안 대고 이어서 대화해요 (탭 → 연속 대화 켜짐)
     · 📷 사진 찍기 — 사물·서류·외국어·현장 무엇이든 찍으면 바로 알려드려요 (탭 → 카메라 실행) */
  var GUIDE_ITEMS = [
    { k: 'mic', ico: '🎙️', t: '말하기', d: '누르고 말하면 바로 답해 드려요', act: '탭하면 말하기 시작' },
    { k: 'cont', ico: '●', t: '레키와 대화', d: '손 안 대고 이어서 대화해요', act: '탭하면 연속 대화 켜짐' },
    { k: 'photo', ico: '📷', t: '사진 찍기', d: '사물·서류·외국어·현장 무엇이든 찍으면 바로 알려드려요', act: '탭하면 카메라 실행' }
  ];
  function guideAction(k) {
    if (k === 'mic') { if (state.rec) stopRec('tap'); else startRec(); }
    else if (k === 'cont') { setContinuous(!state.continuous); }
    else if (k === 'photo') { try { photoBtn.click(); } catch (e) {} }
    noteActivity(); updateAuto();
  }
  function buildGuideCard() {
    var card = document.createElement('div');
    card.className = 'tr-guide';
    card.setAttribute('role', 'group');
    card.setAttribute('aria-label', '처음 오신 분을 위한 3가지 사용법');
    GUIDE_ITEMS.forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tr-guide-row tr-guide-' + it.k;
      b.setAttribute('data-guide', it.k);
      b.setAttribute('aria-label', it.t + ' — ' + it.d + ' (' + it.act + ')');
      var ic = document.createElement('span'); ic.className = 'tr-guide-ico'; ic.setAttribute('aria-hidden', 'true'); ic.textContent = it.ico;
      var tx = document.createElement('span'); tx.className = 'tr-guide-tx';
      var bb = document.createElement('b'); bb.textContent = it.t;
      var em = document.createElement('em'); em.textContent = it.d;
      tx.appendChild(bb); tx.appendChild(em);
      var go = document.createElement('span'); go.className = 'tr-guide-go'; go.setAttribute('aria-hidden', 'true'); go.textContent = '›';
      b.appendChild(ic); b.appendChild(tx); b.appendChild(go);
      b.addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} guideAction(it.k); });
      card.appendChild(b);
    });
    return card;
  }
  /* v808 — 순환 첫인사: 콜센터 문구 폐기 → 4~5초 부드러운 페이드로 4문구 순환 · 대화 시작 시 자동 정지 */
  var GREET_LINES = [
    '레키 여기 있어요! 길 위에서 뭐가 급하세요?',
    '미래를 보다, 현실을 산다. 편리함을 내 손에.',   /* v814b (steering) — 본 앱 index.html 공식 슬로건 그대로 */
    '무엇이든 물어보세요! 견인·요금·CCTV·일상 대화까지 다 돼요.',
    '사진으로 찍어 보여 줘도 바로 알아봐요.',
    '불편한 점이나 개선사항은 [피드백·개선 문의]로 편하게 남겨 주세요!'
  ];
  var GREET_MS = 4500;
  var greetRot = { timer: 0, fade: 0, idx: 0, el: null, bubble: null, stopped: false };
  function greetStatePub() {
    try { window.__talkGreeting = { lines: GREET_LINES.slice(), idx: greetRot.idx, stopped: !!greetRot.stopped, ms: GREET_MS }; } catch (eGp) {}
  }
  function stopGreetingRotate() {
    if (greetRot.timer) { clearTimeout(greetRot.timer); greetRot.timer = 0; }
    if (greetRot.fade) { clearTimeout(greetRot.fade); greetRot.fade = 0; }
    if (!greetRot.stopped) { greetRot.stopped = true; greetStatePub(); }
    try { if (greetRot.el) greetRot.el.classList.remove('is-fading'); } catch (e0) {}
  }
  function greeting() {
    stopGreetingRotate();
    greetRot.idx = 0; greetRot.stopped = false;
    var row = addBubble('ai', GREET_LINES[0]);
    greetRot.bubble = row;
    greetRot.el = row && row.querySelector ? row.querySelector('.tr-bub > span:not(.tr-bub-eq)') : null;
    if (row) row.setAttribute('data-greet', '1');
    greetStatePub();
    function tick() {
      greetRot.timer = 0;
      if (greetRot.stopped || state.started || !greetRot.el || !greetRot.el.parentNode) { stopGreetingRotate(); return; }
      try { greetRot.el.classList.add('is-fading'); } catch (e1) {}
      greetRot.fade = setTimeout(function () {
        greetRot.fade = 0;
        if (greetRot.stopped || !greetRot.el || !greetRot.el.parentNode) return;
        greetRot.idx = (greetRot.idx + 1) % GREET_LINES.length;
        greetRot.el.textContent = GREET_LINES[greetRot.idx];
        try { fitBubbleFont(greetRot.bubble); } catch (eGf) {}
        try { greetRot.el.classList.remove('is-fading'); } catch (e2) {}
        greetStatePub();
        try { window.__talkGreetTicks = (window.__talkGreetTicks || 0) + 1; } catch (e3) {}
        greetRot.timer = setTimeout(tick, GREET_MS);
      }, 420);
    }
    greetRot.timer = setTimeout(tick, GREET_MS);
  }

  /* 첫 CCTV 목록은 미리 조용히 받아 둔다 (소리·재생 없음 → 누르는 순간 바로 깔림) */
  function prefetch() {
    try {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(function () { fetchCctvDoc().catch(function () {}); }, { timeout: 2500 });
      else setTimeout(function () { fetchCctvDoc().catch(function () {}); }, 900);
    } catch (e) {}
  }

  /* 지도 크기 변화(자동 말림/펼침·회전) 때 다시 그리기 */
  var mapRO = null;
  try {
    if (window.ResizeObserver) {
      var roT = 0;
      mapRO = new ResizeObserver(function () {
        if (state.view !== 'route') return;
        clearTimeout(roT);
        /* v807c ④ — 기본 지도(baseMap)까지 포함해 높이·폭이 바뀜에 중지 않고 다시 그린다 */
        roT = setTimeout(function () {
          if (state.view !== 'route') return;
          if (state.nationwide) drawNationwideMap();
          else if (state.route) drawRouteMap();
          else { var bmr = state.baseMap || state.mapPos || DEFAULT_LOC; drawBaseMap(bmr.lat, bmr.lng, bmr.z || 11); }
        }, 120);
      });
      mapRO.observe(routeMap);
    }
  } catch (e) {}

  /* ══ 12. v801p — 위 화면 3칸(좌 ? 사용법 · 중 메인 · 우 연관 화면) + 투명 탭 + 스와이프 ══
     · 기능 뷰(도로 CCTV / 경로 지도 / 표준 요금표 / 유튜브 / 네이버)를 열면 항상 3칸 구조
         가운데 = 방금 연 본 메인 화면 · 왼쪽 = [? 사용법] 안내 카드(예시 말 3~4개 + 눌러서 실행)
         오른쪽 = 거기서 이어지는 연관 다음 화면(바로 로드/전환 또는 본 앱 연결)
     · 상단 반투명 유리 알약 탭 줄: ‹ ? 사용법 · ● 메인 이름 · 연관 화면 › (터치 즉시 전환)
     · 좌우 스와이프(touchstart/touchend 가로 이동 ≥ 45px) — 지도·iframe·영상 내부 드래그는 건드리지 않음
     · 말로 "오른쪽에 유튜브 준비해 줘" → matchSlotAssignCmd → 옆 칸 장전 + 탭 라벨 갱신
     · 홈 [전체 메뉴 한눈에 보기 (60+)] → 4분야 서랍(70개) → 톡방 뷰 즉시 전환 / 본 앱 화면 연결 */
  var FEATURE_VIEWS = ['cctv', 'route', 'fee', 'youtube', 'naver'];
  var VIEW_LABEL = { home: '처음', cctv: '도로 CCTV', route: '경로 지도', fee: '표준 요금표', youtube: '유튜브', naver: '네이버', main: '본 앱', reel: '레키 60초 영상', docset: '요금표·서류',
    multi: '멀티 모니터', daily: '레키와 일상대화', docscan: '문서 스캔' };   /* v813d — 말림 미니 바 제목이 «화면»으로 뭉뚱그려지지 않게 실제 화면 이름 */
  var DEFAULT_RIGHT = { cctv: 'route', route: 'cctv', naver: 'youtube', fee: 'rel:fee', youtube: 'rel:youtube' };
  var REL_LABEL = { 'rel:fee': '요금 계산기·동의서', 'rel:youtube': '레키 TV·노래방', guide: '사용법' };
  var FULL_SRC = { consent: 'apps', obs: 'apps', promo: 'apps', radio: 'apps', sos: 'apps' };
  var pillTabs = $('#pillTabs'), ptabLeft = $('#ptabLeft'), ptabCenter = $('#ptabCenter'), ptabRight = $('#ptabRight');
  var paneLeftIn = $('#paneLeftIn'), paneRightIn = $('#paneRightIn');
  var allMenuSheet = $('#allMenuSheet'), allMenuCats = $('#allMenuCats'), allMenuList = $('#allMenuList'), allMenuCount = $('#allMenuCount'), allMenuBtn = $('#allMenuBtn');
  var menuCat = 0;

  function isFeatureView(v) { return FEATURE_VIEWS.indexOf(v) >= 0; }
  function slotLabel(key) { return REL_LABEL[key] || VIEW_LABEL[key] || key; }
  /* ── v801q ① 포개기 스택: 좌/우/가운데 칸이 무엇을 담고 있는지 해석 ── */
  function isSlotView(k) { return !!k && isFeatureView(k); }
  function slotIcon(k) { return ({ cctv: '📹', route: '🗺️', fee: '🧾', youtube: '▶️', naver: '🟢', main: '🚛' })[k] || '🪟'; }
  function viewShortDesc(k) {
    return ({
      cctv: '내 주변 도로 실시간 영상 · 국토부 ITS',
      route: '출발지→도착지 경로 지도 · 내 위치',
      fee: '국토교통부 구난요금 표준 요금표',
      youtube: '검색해서 위 화면에 바로 재생',
      naver: '“네이버에서 ○○○ 검색해 줘” · 지도 · 날씨',
      main: '렉카연대 24시 본 앱'
    })[k] || '';
  }
  function stackNeighbors() {
    var n = state.stack.length;
    var i = state.stack.indexOf(state.view);
    if (i < 0) i = state.stack.indexOf(state.centerSlot);
    if (n < 2 || i < 0) return { prev: null, next: null, i: i, n: n };
    /* v803 — 2장뿐이면 이전=다음이 같은 카드라 좌우 탭에 '경로 지도'가 양쪽 중복으로 떴다 → 오른쪽(다음) 한쪽만 */
    if (n === 2) return { prev: null, next: state.stack[(i + 1) % n], i: i, n: n };
    return { prev: state.stack[(i - 1 + n) % n], next: state.stack[(i + 1) % n], i: i, n: n };
  }
  function resolveLeftKey() {
    if (state.leftSlot && state.leftSlot !== 'guide') return state.leftSlot;
    var nb = stackNeighbors();
    if (nb.prev) return nb.prev;
    return 'guide';
  }
  function resolveRightKey() {
    if (state.rightSlot === 'none') return 'none';
    if (state.rightSlot) return state.rightSlot;
    var nb = stackNeighbors();
    if (nb.next) return nb.next;
    return DEFAULT_RIGHT[state.view] || 'youtube';
  }
  function currentRightSlot() { return resolveRightKey(); }

  /* ── 투명 탭 줄 라벨·활성 표시 (+ v801q × 닫기 버튼 · 포갠 장수 배지) ── */
  function renderSlots() {
    var f = isFeatureView(state.view);
    if (pillTabs) pillTabs.hidden = !f;
    root.classList.toggle('tr-p3', f);
    try { root.classList.toggle('has-edge-nav', !!f); } catch (eEdgeNav) {}   /* v812 — 좌우 스와이프 화면 양옆 은은한 ‹ › 화살표 */
    root.classList.toggle('tr-stack', f && state.stack.length >= 2);
    if (!f) { renderPeeks(false); return; }
    var lk = resolveLeftKey();
    var rk = resolveRightKey();
    var nb = stackNeighbors();
    var n = state.stack.length;
    if (ptabLeft) ptabLeft.textContent = '‹ ' + (lk === 'guide' ? '? 사용법' : slotLabel(lk));
    if (ptabCenter) ptabCenter.textContent = '● ' + (VIEW_LABEL[state.view] || '메인');
    if (ptabRight) ptabRight.textContent = (rk === 'guide' ? '' : slotLabel(rk) + ' ') + '›';
    if (ptabCenter) {
      if (f && n >= 2 && nb.i >= 0) ptabCenter.setAttribute('data-stack', (nb.i + 1) + '/' + n);
      else ptabCenter.removeAttribute('data-stack');
    }
    /* × 닫기 버튼: 가운데=항상 / 좌우=열린 카드(스택에 있거나 그 칸에 직접 장전된 화면)일 때만 */
    var lx = isSlotView(lk) && (state.stack.indexOf(lk) >= 0 || state.leftSlot === lk);
    var rx = isSlotView(rk) && (state.stack.indexOf(rk) >= 0 || state.rightSlot === rk);
    if (ptabLeftX) { ptabLeftX.hidden = !lx; ptabLeftX.setAttribute('data-close', lk || ''); }
    if (ptabCenterX) { ptabCenterX.hidden = false; ptabCenterX.setAttribute('data-close', state.view || ''); }
    if (ptabRightX) { ptabRightX.hidden = !rx; ptabRightX.setAttribute('data-close', rk || ''); }
    if (ptabWrapR) ptabWrapR.classList.toggle('is-none', rk === 'none');
    [[ptabLeft, 'left'], [ptabCenter, 'center'], [ptabRight, 'right']].forEach(function (pr) {
      var b = pr[0]; if (!b) return;
      var on = state.pane === pr[1];
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    /* v802 (steering) — 포트폴리오 모서리 겹침(peek): 스택에 2개 이상이면 좌·우 모서리에 이전/다음 카드가 살짝 삐죽 */
    renderPeeks(true, nb);
  }
  /* v802 (steering) — 포트폴리오 모서리 겹침(peek) 카드: 스택 2개 이상 + 정중앙일 때 좌·우 모서리에 이전/다음 카드가 10~14px 겹쳐 보인다.
     톡 누르면 그 카드가 메인으로 바로 넘어간다(openViewFrom). */
  var PEEK_STYLE = {
    cctv: ['#60a5fa', '#1d4ed8', 'i-cctv'], route: ['#34d399', '#0d9488', 'i-route'], fee: ['#fb923c', '#ea580c', 'i-receipt'],
    naver: ['#4ade80', '#15803d', 'i-globe'], youtube: ['#fb7185', '#be185d', 'i-play'], main: ['#94a3b8', '#334155', 'i-truck']
  };
  var peekL = $('#peekL'), peekR = $('#peekR');
  function setPeek(btn, key, side) {
    if (!btn) return;
    if (!key || !isFeatureView(key)) { btn.hidden = true; btn.removeAttribute('data-peek-key'); return; }
    var st = PEEK_STYLE[key] || PEEK_STYLE.main;
    btn.hidden = false;
    btn.setAttribute('data-peek-key', key);
    btn.setAttribute('data-peek-side', side);
    btn.setAttribute('data-peek-view', key);
    btn.setAttribute('aria-label', (side === 'left' ? '이전 대기 카드 ' : '다음 대기 카드 ') + slotLabel(key) + ' — 톡 하면 바로 열기');
    btn.style.setProperty('--g1', st[0]); btn.style.setProperty('--g2', st[1]);
    var use = btn.querySelector('.tr-peek-ico use'); if (use) use.setAttribute('href', '#' + st[2]);
    var lb = btn.querySelector('.tr-peek-lb'); if (lb) lb.textContent = String(slotLabel(key)).replace(/\s+/g, '\u00A0');   /* v803 — 세로쓰기에서 공백 줄바꿈으로 글자가 갈라지지 않게 */
  }
  function renderPeeks(featureOn, nbMaybe) {
    if (!peekL || !peekR) return;
    var f = (featureOn !== undefined) ? !!featureOn : isFeatureView(state.view);
    var n = state.stack.length;
    /* v802 — 위 화면이 낮으면(자동 말림·작은 폰) 모서리 카드는 숨긴다: 볼륨 바·영상을 가리지 않게 */
    var roomy = !viewsHost || viewsHost.clientHeight >= 300;
    var show = f && n >= 2 && state.pane === 'center' && !glass.open && roomy && state.view !== 'cctv';   /* v803 — CCTV 화면은 영상 가림·세로 글씨 잘림 방지를 위해 peek 숨김 */
    if (!show) { peekL.hidden = true; peekR.hidden = true; return; }
    var nb = nbMaybe || stackNeighbors();
    setPeek(peekL, nb.prev, 'left');
    setPeek(peekR, nb.next, 'right');
  }
  function initPeeks() {
    [peekL, peekR].forEach(function (b) {
      if (!b) return;
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var key = b.getAttribute('data-peek-key');
        var side = b.getAttribute('data-peek-side') || (b === peekL ? 'left' : 'right');
        if (!key || !isFeatureView(key)) return;
        if (state.rec) stopRec('cancel');
        if (state.speaking) stopSpeak(false);
        try { if (navigator.vibrate) navigator.vibrate(8); } catch (eP0) {}
        /* 모서리 톡 → 그 카드가 정중앙으로 쓱 올라오며 열린다(openViewFrom 이 tr-slide-l/r 애니메이션) */
        openViewFrom(key, side);
        try { window.__talkPeekClick = key; } catch (ePk) {}
      });
    });
  }

  /* v802 (steering) — 수저·젓가락 연관 세트 자동 세팅: 한 화면만 열어도 짝꿍 화면을 스택 옆 칸에 미리 대기시킨다.
     · cctv → route · route → fee + cctv · fee → route · youtube → naver
     · 이미 스택에 있으면 중복 추가하지 않는다. */
  var VIEW_PAIR = { cctv: ['route'], route: ['fee', 'cctv'], fee: ['route'], youtube: ['naver'] };
  function autoPairStack(name) {
    var pair = VIEW_PAIR[name];
    if (!pair || !pair.length) return [];
    var added = [];
    pair.forEach(function (k) {
      if (!isFeatureView(k)) return;
      if (state.stack.indexOf(k) < 0) { state.stack.push(k); added.push(k); }
    });
    if (added.length) { try { console.log('[talk] auto-pair ' + name + ' + ' + added.join(',') + ' → stack [' + state.stack.join(',') + ']'); } catch (eAp) {} }
    try { window.__talkLastPair = { view: name, added: added, stack: state.stack.slice() }; } catch (eAp2) {}
    return added;
  }
  function onViewChanged(name) {
    state.leftSlot = 'guide';
    state.rightSlot = null;
    state.pane = 'center';
    root.setAttribute('data-pane', 'center');
    /* v801q — 포개기 스택: 연 기능 화면은 버리기 전까지 stack 에 포개어 유지 (스마트폰 최근 앱 카드처럼) */
    if (isFeatureView(name)) {
      var si = state.stack.indexOf(name);
      if (si < 0) { state.stack.push(name); si = state.stack.length - 1; }
      state.stackIdx = si;
      state.centerSlot = name;
      autoPairStack(name);   /* v802 — 수저·젓가락 연관 세트(짝꿍 화면)를 옆 칸에 미리 대기 */
    } else {
      state.stackIdx = -1;
      state.centerSlot = name;
    }
    renderSlots();
  }

  function showPane(which) {
    if (!isFeatureView(state.view)) which = 'center';
    state.pane = which;
    root.setAttribute('data-pane', which);
    if (which === 'center') { try { if (typeof unmountSideView === 'function') unmountSideView(); } catch (eSp0) {} }
    if (which === 'left') renderGuide();
    if (which === 'right') renderRight();
    if (which === 'center') {
      try { if (typeof pauseAllExcept === 'function') { pauseAllExcept(state.view); resumeViewMedia(state.view); } } catch (eSp1) {}
    } else {
      try { if (typeof mountSideView === 'function') mountSideView(which); } catch (eSp2) {}
    }
    renderSlots();
    noteActivity(); updateAuto();
    syncHistory();   /* v803 — 옆 칸(사용법/연관) 열림도 뒤로가기 1단계 */
    try { console.log('[talk] pane -> ' + which); } catch (eSp) {}
  }

  /* ── 좌측 [? 사용법] 안내 카드 — 이 화면에서 말로 시킬 수 있는 예시 3~4개 + 누르면 실행되는 칩 ── */
  var GUIDE = {
    cctv: {
      sub: '이렇게 말하면 도로 CCTV가 바로 열려요',
      tips: [
        ['CCTV 보여줘', '내 주변 도로 CCTV'],
        ['고속도로 CCTV 보여줘', '고속도로 실시간 영상'],
        ['오른쪽에 경로 지도 준비해 줘', '오른쪽 칸에 장전'],
        ['전체 창 열어', '위 화면 크게 보기']
      ],
      note: '카드를 톡 하면 크게, 다시 톡 하면 원래 2열로 돌아와요.'
    },
    route: {
      sub: '이렇게 말하면 경로 지도가 바로 열려요',
      tips: [
        ['매송 IC에서 천안 IC까지', '출발지→도착지 경로'],
        ['오른쪽에 도로 CCTV 준비해 줘', '오른쪽 칸에 장전'],
        ['화면 늘려 줘', '위 화면 크게 보기'],
        ['원래대로', '기본 크기로']
      ],
      note: '지도를 문질러도 화면은 안 넘어가요 · 위쪽 막대를 밀어서 넘겨요.'
    },
    fee: {
      sub: '이렇게 말하면 표준 요금표가 바로 열려요',
      tips: [
        ['표준 요금표 띄워줘', '국토부 구난요금 표'],
        ['표준요금 계산서 전체 창으로 보여줘', '전체 창으로 크게'],
        ['오른쪽에 경로 지도 준비해 줘', '오른쪽 칸에 장전'],
        ['화면 줄여 줘', '위 화면 작게']
      ],
      note: '오른쪽으로 넘기면 요금 계산기·구난동의서로 바로 이어져요.'
    },
    youtube: {
      sub: '이렇게 말하면 유튜브가 위 화면에 바로 틀려요',
      tips: [
        ['유튜브에서 임영웅 틀어줘', '검색해서 바로 재생'],
        ['임영웅 노래 틀어줘', '유튜브 화면에선 노래만 말해도 재생'],
        ['유튜브 열어줘', '유튜브 화면 열기'],
        ['화면 늘려 줘', '위 화면 크게']
      ],
      note: '오른쪽으로 넘기면 레키 TV·노래방으로 이어져요.'
    },
    naver: {
      sub: '“네이버에서 ○○○ 검색해 줘”라고 말해 보세요',
      tips: [
        ['네이버에서 주변 맛집 검색해 줘', '공식 규칙 · 검색어를 말하면 바로'],
        ['네이버에서 부곡동 날씨 검색해 줘', '날씨도 이렇게 말로'],
        ['네이버 열어줘', '검색어 없이 네이버 첫 화면'],
        ['오른쪽에 유튜브 준비해 줘', '오른쪽 칸에 장전']
      ],
      note: '공식 규칙: “네이버에서 ○○○ 검색해 줘” · 네이버는 새 탭에서 열리고 이 톡방 화면은 그대로 남아 있어요.'
    }
  };

  function renderGuide() {
    if (!paneLeftIn) return;
    /* v807 — 옆 칸(좌)에 화면이 있으면 지금 보는 1칸으로 실제 화면을 즉시 실행한다 */
    var lk = resolveLeftKey();
    try { if (sideMountedKey && sideMountedSide === 'left') unmountSideView(); } catch (eGl0) {}
    paneLeftIn.classList.remove('is-view');
    if (isSlotView(lk)) { renderSlotPane(lk, 'left'); return; }
    var g = GUIDE[state.view];
    if (!g) { paneLeftIn.innerHTML = ''; return; }
    var h = '<div class="tr-guide-head"><span class="tr-guide-badge">? 사용법</span>'
      + '<b>' + esc(VIEW_LABEL[state.view] || '') + ' 사용법</b>'
      + '<span class="tr-guide-sub">' + esc(g.sub) + '</span></div><div class="tr-guide-list">';
    g.tips.forEach(function (tp) {
      h += '<button type="button" class="tr-gchip" data-say="' + esc(tp[0]) + '">'
        + '<span class="tr-gchip-q">말</span>'
        + '<span class="tr-gchip-tx"><b>“' + esc(tp[0]) + '”</b><i>' + esc(tp[1]) + '</i></span></button>';
    });
    h += '</div><p class="tr-guide-note">' + esc(g.note) + '</p>'
      + '<div class="tr-guide-foot"><button type="button" class="tr-gback" data-pane-back="1">‹ 가운데 화면으로</button></div>';
    paneLeftIn.innerHTML = h;
  }

  /* ── 우측 연관 화면 판 (본 앱 연결이 필요한 경우: 요금 계산기·구난동의서 / 레키 TV·노래방) ── */
  function renderRight() {
    if (!paneRightIn) return;
    var rk = resolveRightKey();
    var h = '';
    if (rk === 'none') { paneRightIn.innerHTML = ''; return; }
    /* v807 — 옆 칸(우)에 화면이 있으면 지금 보는 1칸으로 실제 화면을 즉시 실행한다 */
    try { if (sideMountedKey && sideMountedSide === 'right') unmountSideView(); } catch (eGr0) {}
    paneRightIn.classList.remove('is-view');
    if (isSlotView(rk)) { renderSlotPane(rk, 'right'); return; }
    if (rk === 'rel:fee') {
      h = '<div class="tr-rel-head"><span class="tr-rel-badge">연관 화면</span><b>요금 계산기 · 구난동의서</b>'
        + '<span class="tr-rel-sub">표준 요금표에서 바로 이어지는 본 앱 화면이에요</span></div>'
        + '<div class="tr-rel-acts">'
        + '<button type="button" class="tr-rel-btn" data-full="fee"><b>요금 계산기 열기</b><span>거리·톤수로 표준요금 자동 계산</span></button>'
        + '<button type="button" class="tr-rel-btn alt" data-full="consent"><b>구난동의서 바로 열기</b><span>현장 서명 · 이미지 저장</span></button>'
        + '</div><div class="tr-rel-foot"><button type="button" class="tr-gback" data-pane-back="1">‹ 가운데 화면으로</button></div>';
    } else if (rk === 'rel:youtube') {
      h = '<div class="tr-rel-head"><span class="tr-rel-badge">연관 화면</span><b>레키 TV · 노래방</b>'
        + '<span class="tr-rel-sub">유튜브에서 바로 이어지는 본 앱 화면이에요</span></div>'
        + '<div class="tr-rel-acts">'
        + '<button type="button" class="tr-rel-btn" data-full="tv"><b>레키 TV 열기</b><span>손안의 TV · 채널 바로 보기</span></button>'
        + '<button type="button" class="tr-rel-btn alt" data-full="karaoke"><b>노래방 열기</b><span>레키 노래방 · 반주에 맞춰</span></button>'
        + '</div><div class="tr-rel-foot"><button type="button" class="tr-gback" data-pane-back="1">‹ 가운데 화면으로</button></div>';
    } else if (rk === 'guide') {
      h = '<div class="tr-rel-head"><span class="tr-rel-badge">연관 화면</span><b>? 사용법</b>'
        + '<span class="tr-rel-sub">왼쪽 칸의 사용법 안내를 함께 볼 수 있어요</span></div>'
        + '<div class="tr-rel-acts"><button type="button" class="tr-rel-btn" data-pane-left-here="1"><b>사용법 보기</b><span>이 화면에서 말로 시킬 수 있는 예시</span></button></div>'
        + '<div class="tr-rel-foot"><button type="button" class="tr-gback" data-pane-back="1">‹ 가운데 화면으로</button></div>';
    } else {
      h = '<div class="tr-rel-head"><span class="tr-rel-badge">연관 화면</span><b>' + esc(slotLabel(rk)) + '</b></div>'
        + '<div class="tr-rel-acts"><button type="button" class="tr-rel-btn" data-open-view="' + esc(rk) + '"><b>' + esc(slotLabel(rk)) + ' 열기</b></button></div>'
        + '<div class="tr-rel-foot"><button type="button" class="tr-gback" data-pane-back="1">‹ 가운데 화면으로</button></div>';
    }
    paneRightIn.innerHTML = h;
  }

  /* v801q — 옆 칸 화면 카드 (포개기 스택에 든 창 · 장전된 화면) */
  function renderViewCard(key, side) {
    var host = side === 'left' ? paneLeftIn : paneRightIn;
    if (!host) return;
    var n = state.stack.length;
    var si = state.stack.indexOf(key);
    var badge = (side === 'left' ? '‹ 왼쪽 칸' : '오른쪽 칸 ›')
      + (si >= 0 && n >= 2 ? ' · 포갠 창 ' + (si + 1) + '/' + n : ' · 열어 둔 화면');
    var h = '<div class="tr-card-head"><span class="tr-card-badge">' + esc(badge) + '</span>'
      + '<b>' + esc(slotLabel(key)) + '</b>'
      + '<span class="tr-card-sub">' + esc(viewShortDesc(key)) + '</span></div>'
      + '<div class="tr-card-art" aria-hidden="true"><span class="tr-card-ico">' + esc(slotIcon(key)) + '</span>'
      + '<span class="tr-card-art-tx">' + esc(slotLabel(key)) + '<i>' + esc(viewShortDesc(key)) + '</i></span></div>'
      + '<div class="tr-rel-acts">'
      + '<button type="button" class="tr-rel-btn" data-pull-center="1"><b>메인 화면으로 끌어오기</b><span>“메인 화면으로 끌어줘”라고 말해도 돼요</span></button>'
      + '</div>'
      + '<p class="tr-guide-note">옆 칸 화면은 그대로 두고, 끌어올 때만 정중앙 메인이 바뀌어요.</p>'
      + '<div class="tr-rel-foot"><button type="button" class="tr-gback" data-pane-back="1">‹ 가운데 화면으로</button></div>';
    host.innerHTML = h;
  }

  /* ── 칸 활성화(탭 누름 / 스와이프) ── */
  function openViewFrom(name, dir) {
    if (!viewEls[name]) return;
    openView(name, { raw: '' });
    var el = viewEls[name];
    /* v804 — 본 앱(iframe)은 슬라이드 transform 애니메이션을 걸지 않는다(안드로이드 크롬 레이어 깨짐 방지) */
    if (el && name !== 'main') {
      el.classList.remove('tr-slide-l', 'tr-slide-r');
      void el.offsetWidth;
      el.classList.add(dir === 'left' ? 'tr-slide-l' : 'tr-slide-r');
      setTimeout(function () { el.classList.remove('tr-slide-l', 'tr-slide-r'); }, 420);
    }
    noteActivity(); updateAuto();
  }
  function activateSlot(side) {
    if (!isFeatureView(state.view)) return;
    showPane(side === 'left' ? 'left' : 'right');
  }
  /* v801q ② 좌·우 순환: 칸 순서 [left ← center → right] 를 빙 돌아 막히지 않게 (‹/›) */
  function ringStep(dir) {
    if (!isFeatureView(state.view)) return state.pane;
    var order = ['left', 'center', 'right'];
    var cur = order.indexOf(state.pane); if (cur < 0) cur = 1;
    var nxt = dir === 'right' ? (cur + 1) % 3 : (cur + 2) % 3;
    var which = order[nxt];
    if (which !== 'center') {
      var k = which === 'left' ? resolveLeftKey() : resolveRightKey();
      if (k === 'none' || k == null) {
        which = dir === 'right' ? 'left' : 'right';
        var k2 = which === 'left' ? resolveLeftKey() : resolveRightKey();
        if (k2 === 'none' || k2 == null) which = 'center';
      }
    }
    showPane(which);
    try { console.log('[talk] ring ' + dir + ' -> pane ' + which); } catch (eR) {}
    return which;
  }

  /* ── 좌우 터치 스와이프: 상단 바·투명 탭 줄·비지도 패널에서만 (≥45px) ── */
  var swipeSt = { x: 0, y: 0, ok: false };
  function swipeBlocked(t) {
    if (!t || !t.closest) return false;
    /* v804 — 아래 빨간 띠(유리 폴더 마퀴) 가로 드래그·팝오버는 화면 넘김 몫이 아니다 */
    if (t.closest('iframe, .tr-route-map, .tr-yt-player-wrap, .tr-yt-list, .tr-cctv-grid, input, textarea, select, .tr-app-loading, .tr-marquee, .tr-fpop, .tr-mm-grid')) return true;   /* v801s — 가로 스크롤 목록 안 드래그는 목록 몫 */
    return false;
  }
  function handleSwipe(dir) {
    /* dir = 손가락이 간 방향: 'left' = 왼쪽으로 밀어 오른쪽 칸(›) 보기, 'right' = 오른쪽으로 밀어 왼쪽 칸(‹) 보기
       v801q — 어느 쪽이든 막히지 않게 순환 (center → right → left → center) */
    if (!isFeatureView(state.view)) return;
    var w = ringStep(dir === 'left' ? 'right' : 'left');
    try { console.log('[talk] swipe ' + dir + ' -> pane ' + w); } catch (e) {}
  }
  appPane.addEventListener('touchstart', function (e) {
    if (!isFeatureView(state.view) || !e.touches || e.touches.length !== 1) { swipeSt.ok = false; return; }
    if (swipeBlocked(e.target)) { swipeSt.ok = false; return; }
    swipeSt.x = e.touches[0].clientX; swipeSt.y = e.touches[0].clientY; swipeSt.ok = true;
  }, { passive: true });
  appPane.addEventListener('touchend', function (e) {
    if (!swipeSt.ok) return; swipeSt.ok = false;
    var tt = (e.changedTouches && e.changedTouches[0]); if (!tt) return;
    var dx = tt.clientX - swipeSt.x, dy = tt.clientY - swipeSt.y;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    handleSwipe(dx < 0 ? 'left' : 'right');
  }, { passive: true });
  appPane.addEventListener('touchcancel', function () { swipeSt.ok = false; }, { passive: true });

  /* ── 투명 탭 줄 클릭 · × 닫기 · 좌우 판 안의 버튼들 ── */
  if (ptabLeft) ptabLeft.addEventListener('click', function () { showPane(state.pane === 'left' ? 'center' : 'left'); });
  if (ptabCenter) ptabCenter.addEventListener('click', function () { showPane('center'); });
  if (ptabRight) ptabRight.addEventListener('click', function () { showPane(state.pane === 'right' ? 'center' : 'right'); });
  function onTabCloseClick(e, side) {
    e.preventDefault(); e.stopPropagation();
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    var res = applyCardClose(side);
    addBubble('sys', closeReplyText(res));
    noteActivity(); updateAuto();
  }
  if (ptabLeftX) ptabLeftX.addEventListener('click', function (e) { onTabCloseClick(e, 'left'); });
  if (ptabCenterX) ptabCenterX.addEventListener('click', function (e) { onTabCloseClick(e, 'center'); });
  if (ptabRightX) ptabRightX.addEventListener('click', function (e) { onTabCloseClick(e, 'right'); });
  if (paneLeftIn) paneLeftIn.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.tr-gchip, [data-pane-back], [data-pull-center]') : null;
    if (!b) return;
    if (b.hasAttribute('data-pane-back')) { showPane('center'); return; }
    if (b.hasAttribute('data-pull-center')) { if (!state.busy) handleUserText('메인 화면으로 끌어줘', { via: 'card' }); return; }
    var say = b.getAttribute('data-say') || '';
    if (say && !state.busy) { handleUserText(say, { via: 'guide' }); }
  });
  if (paneRightIn) paneRightIn.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-full], [data-pane-back], [data-open-view], [data-pane-left-here], [data-pull-center]') : null;
    if (!b) return;
    if (b.hasAttribute('data-pane-back')) { showPane('center'); return; }
    if (b.hasAttribute('data-pane-left-here')) { showPane('left'); return; }
    if (b.hasAttribute('data-pull-center')) { if (!state.busy) handleUserText('메인 화면으로 끌어줘', { via: 'card' }); return; }
    var ov = b.getAttribute('data-open-view');
    if (ov) { openViewFrom(ov, 'right'); return; }
    var fk = b.getAttribute('data-full');
    /* v805 (P0) — 고객용 메뉴는 무거운 index.html iframe 을 거치지 않고 talk.html 직통 패널로 */
    if (fk === 'fee') { runAction('gate:fee', '요금 계산기'); return; }
    if (fk === 'consent') { runAction('gate:consent', '구난동의서'); return; }
    if (fk === 'tv') { runAction('tv:youtube', '레키 TV'); return; }
    if (fk === 'karaoke') { runAction('fn:rkKaraokeOpen', '노래방'); return; }
  });

  /* ── 말로 좌·우 칸 직접 지정: "오른쪽에 유튜브 준비해 줘" · "우측에 CCTV 넣어 줘" · "왼쪽에 표준 요금표 깔아 줘" ── */
  var SLOT_TARGETS = [
    [/사용\s*법|가이드|안내\s*카드/, 'guide', '사용법'],
    [/(도로\s*)?(cctv|씨씨티브이)/i, 'cctv', '도로 CCTV'],
    [/경로\s*지도|길\s*찾기|내\s*위치|지도/, 'route', '경로 지도'],
    [/표준\s*요금표|표준\s*요금|요금표|요금\s*계산서/, 'fee', '표준 요금표'],
    [/유튜브|유투브|youtube/i, 'youtube', '유튜브'],
    [/네이버/, 'naver', '네이버']
  ];
  function matchSlotAssignCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var side = null;
    if (/(오른쪽|오른편|우측|우편)/.test(s)) side = 'right';
    else if (/(왼쪽|왼편|좌측|좌편)/.test(s)) side = 'left';
    if (!side) return null;
    /* "오른쪽에 있는 유튜브 보여줘"처럼 위치를 묻는 말은 양보 */
    if (/(오른쪽|왼쪽|우측|좌측)에\s*(있|보이는|있는)/.test(s)) return null;
    if (!/(준비|넣어|넣|깔아|깔|세팅|채워|채우|놓아|놓|띄워|올려|바꿔|박아|장전)/.test(s)) return null;
    var view = null, label = '';
    for (var i = 0; i < SLOT_TARGETS.length; i++) {
      if (SLOT_TARGETS[i][0].test(s)) { view = SLOT_TARGETS[i][1]; label = SLOT_TARGETS[i][2]; break; }
    }
    if (!view) return null;
    return { kind: 'slot', side: side, view: view, label: label };
  }
  function applySlotAssign(cmd) {
    if (!cmd) return null;
    if (cmd.side === 'left') state.leftSlot = cmd.view; else state.rightSlot = cmd.view;
    renderSlots();
    if (state.pane === 'left') renderGuide();
    if (state.pane === 'right') renderRight();
    noteActivity(); updateAuto();
    try { console.log('[talk] slot ' + cmd.side + ' -> ' + cmd.view); } catch (e) {}
    return cmd;
  }
  function josaEul(w) {
    var str = String(w || '');
    var c = str.slice(-1), code = c.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) ? '을' : '를';
    if (/[a-zA-Z]/.test(c)) return /[bcdklmnprt]/i.test(c) && !/[aeiou]/i.test(c) ? '을' : '를';
    return '을';
  }
  function slotReplyText(cmd) {
    if (!cmd) return '네!';
    var lb = cmd.label || slotLabel(cmd.view) || cmd.view;
    var sideKo = cmd.side === 'right' ? '오른쪽' : '왼쪽';
    return '네, ' + sideKo + ' 칸에 ' + lb + josaEul(lb) + ' 준비해 뒀어요! 옆으로 넘기면 바로 나와요.';
  }

  /* ── 본 앱 화면 연결: 톡방 위 화면을 본 앱(main iframe)으로 바꾸고 해당 기능을 부른다 ── */
  function openFullApp(spec, label) {
    spec = spec || {}; label = label || '본 앱 화면';
    if (!isOwnerAdmin()) { mainAppBlockedNotice(); return; }
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    if (state.view !== 'main') openView('main', { raw: '' });
    var tk = showLoading('본 앱에서 ' + label + ' 여는 중이에요...', 300);
    var t0 = Date.now(), done = false;
    function finish(ok) {
      if (done) return; done = true;
      hideLoading(tk);
      try { if (ok) window.__talkFullOk = label; else window.__talkFullFail = label; } catch (e0) {}
      if (!ok) { setStatus('본 앱 화면을 찾지 못했어요'); addBubble('sys', label + ' 화면을 본 앱에서 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
    }
    function tryRun() {
      if (done) return;
      var w = null; try { w = mainFrame.contentWindow; } catch (e1) {}
      var ok = false;
      if (w) {
        try {
          if (spec.key) {
            if (typeof w.rkMenuRunKey === 'function') ok = !!w.rkMenuRunKey(spec.key, FULL_SRC[spec.key] || 'gate');
          } else if (spec.adm) {
            /* v801r — 관리자 세트: 본 앱 관리자 시트(openAdminSheet)를 열고 해당 탭(settle·ads 등)으로 */
            if (typeof w.openAdminSheet === 'function') { try { w.openAdminSheet(); ok = true; } catch (eAs) {} }
            if (typeof w.admTab === 'function') { try { w.admTab(spec.adm); ok = true; } catch (eAt) {} }
            if (!ok && typeof w.rkMenuRunKey === 'function') ok = !!w.rkMenuRunKey('bill', 'gate');
          } else if (spec.tv) {
            if (typeof w.rkVsOpen === 'function') {
              w.rkVsOpen();
              var n = 0, tim = setInterval(function () {
                n++;
                var o = false;
                try { o = !!(w.rkTvOpen && w.rkTvOpen(spec.tv)); } catch (eTv) {}
                if (o || n > 12) clearInterval(tim);
              }, 250);
              ok = true;
            }
          } else if (spec.fn) {
            var f = w[spec.fn];
            if (typeof f === 'function') { var r = f.apply(w, spec.args || []); ok = (r !== false); }
          }
        } catch (e2) { ok = false; }
      }
      if (ok) { finish(true); return; }
      if (Date.now() - t0 > 15000) { finish(false); return; }
      setTimeout(tryRun, 300);
    }
    tryRun();
  }

  /* v803 — 📸 만능 카메라: talk.html 안에서 반투명 유리 오버레이로 연다 (본 앱 iframe 대신) */
  function openTalkCam(guide) {
    try {
      if (window.__talkCam && typeof window.__talkCam.open === 'function') {
        if (guide) window.__talkCam.open(guide); else window.__talkCam.open();
        try { if (typeof blurInputForScreen === 'function') blurInputForScreen('cam'); } catch (eBc) {}
        return true;
      }
    } catch (e) {}
    return false;
  }

  /* ── [전체 메뉴 한눈에 보기 (60+)] 4분야 서랍 (일반 고객 메뉴만) ──
     v801r — 관리자(4984) 전용 메뉴(청구·견적·회원결재·정산·서류함·라이드 ERP·작업일보·출동 관제·광고현황 관리)는
     일반 4분야에서 빼내 별도 🔒 관리자 탭(ADMIN_MENU)으로 따로 묶고 평소 잠가 둔다. */
  var ALL_MENU = [
    { cat: '① 출동·요금·서류', items: [
      ['표준 요금표', '요금표 열어줘', 'view:fee'],
      ['요금 계산기', '요금 계산기 열어줘', 'gate:fee'],
      ['표준요금계산서', '표준요금계산서 만들어줘', 'calc'],
      ['구난동의서', '구난동의서 열어줘', 'gate:consent'],
      ['만능 문서·동의서', '문서 만들기 열어줘', 'gate:docs'],
      ['공개 라이브 전국관제', '공개 관제 보여줘', 'fn:rkPublicOpen'],
      ['업체·고객 등록', '업체 등록해줘', 'gate:reg'],
      ['업체 검색', '주변 업체 찾아줘', 'gate:search'],
      ['내 차 등록', '내 차 등록해줘', 'gate:carreg'],
      ['내 차 정보', '내 차 정보 보여줘', 'gate:carinfo'],
      ['가족·모임방', '가족 모임방 열어줘', 'gate:grp'],
      ['명함 저장', '명함 저장해줘', 'gate:card'],
      ['전화·비상콜', '전화 걸어줘', 'gate:call'],
      ['긴급 비상콜', '비상콜 눌러줘', 'gate:sos'],
      ['생활·기상 정보', '날씨 보여줘', 'gate:life']
    ] },
    { cat: '② 카메라·AI 판독', items: [
      ['만능 카메라', '만능 카메라 열어줘', 'gate:cam'],
      ['사고·부품 판독', '사고 부위 판독해줘', 'gate:cam'],
      ['차량·특장 판독', '차량 특장 판독해줘', 'gate:cam'],
      ['번호판 인식', '번호판 읽어줘', 'gate:cam'],
      ['계기판 경고등 판독', '계기판 경고등 판독해줘', 'gate:cam'],
      ['5개국어 통역', '통역 열어줘', 'fn:rkTrOpen'],
      ['사진 번역', '사진 번역해줘', 'fn:rkTrOpen'],
      ['문서 스캔', '문서 스캔해줘', 'docscan'],
      ['명함 판독', '명함 읽어줘', 'gate:cam'],
      ['차량등록증 촬영', '차량등록증 찍어줘', 'gate:cam'],
      ['사업자등록증 인식', '사업자등록증 읽어줘', 'gate:cam'],
      ['손글씨 판독', '손글씨 읽어줘', 'gate:cam'],
      ['타이어·공기압', '타이어 공기압 알려줘', 'gate:cam'],
      ['주변 유가 조회', '주변 유가 알려줘', 'gate:cam'],
      ['부품 가격 조회', '부품 가격 알려줘', 'gate:cam'],
      ['현장 4컷 촬영', '현장 4컷 찍어줘', 'gate:cam']
    ] },
    { cat: '③ CCTV·길·날씨', items: [
      ['전국 도로 CCTV', 'CCTV 보여줘', 'view:cctv'],
      ['경로 지도', '경로 지도 보여줘', 'view:route'],
      ['내 위치', '내 위치 보여줘', 'gate:now'],
      ['고속도로 CCTV', '고속도로 CCTV 보여줘', 'gate:cctv'],
      ['고속도로 정체·소통', '고속도로 정체 알려줘', 'gate:cctv'],
      ['교통 정보', '교통 정보 보여줘', 'gate:cctv'],
      ['CCTV 모니터', 'CCTV 모니터 열어줘', 'gate:cctv'],
      ['날씨', '날씨 어때', 'gate:life'],
      ['미세먼지', '미세먼지 알려줘', 'gate:life'],
      ['도로 노면·빙결', '도로 노면 알려줘', 'gate:life'],
      ['안개·시정', '안개 알려줘', 'gate:life'],
      ['실시간 위치 공유', '내 위치 공유해줘', 'gate:now'],
      ['내비게이션', '내비 열어줘', 'gate:now'],
      ['사고·돌발 정보', '돌발 정보 보여줘', 'gate:cctv'],
      ['강수·레이더', '비 오는지 알려줘', 'gate:life'],
      ['도로 CCTV 지도', '도로 지도 보여줘', 'view:cctv']
    ] },
    { cat: '④ TV·노래방·입점', items: [
      ['유튜브', '유튜브 열어줘', 'view:youtube'],
      ['네이버', '네이버에서 ○○○ 검색해 줘', 'view:naver'],
      ['레키 TV', '레키 TV 열어줘', 'tv:youtube'],
      ['노래방', '노래방 열어줘', 'fn:rkKaraokeOpen'],
      ['라디오·음악', '라디오 틀어줘', 'gate:radio'],
      ['레키 숏폼', '숏폼 보여줘', 'fn:rkShortsOpen'],
      ['레키 메신저', '메신저 열어줘', 'fn:rkMsgOpen'],
      ['레키와 대화', '레키와 대화하자', 'gate:talk'],
      ['무료 입점', '무료 입점 신청해줘', 'gate:reg'],
      ['광고·제휴 안내', '광고 제휴 안내해줘', 'gate:promo'],
      ['사용설명서', '사용설명서 보여줘', 'gate:faq'],
      ['이용안내·FAQ', '이용안내 보여줘', 'gate:faq'],
      ['생활편의 통합', '생활편의 열어줘', 'fn:rkLifeOpen'],
      ['레키 TV 채널', 'TV 채널 보여줘', 'tv:youtube'],
      ['유튜브 바로보기', '유튜브 틀어줘', 'view:youtube'],
      ['본 앱 열기', '본 앱 열어줘', 'view:main']
    ] }
  ];
  /* ── 🔒 관리자(4984) 전용 세트 — 평소 잠겨 있고, 비밀번호 4984 확인 후에만 열린다 ──
     네 가지 묶음: 출동 관제 · 청구·견적 · 정산·서류함 · 광고현황 */
  var ADMIN_MENU = [
    { name: '구버전 본 앱', items: [
      ['본 앱 열기(구버전)', '본 앱 열어줘', 'view:main']
    ] },
    { name: '출동 관제', items: [
      ['전국 관제', '전국 관제 열어줘', 'gate:obs'],
      ['전국 관제 상황실', '관제 상황실 열어줘', 'gate:obs'],
      ['물류 관제', '물류 관제 열어줘', 'gate:meet']
    ] },
    { name: '청구·견적', items: [
      ['청구서·견적서', '청구 견적 열어줘', 'gate:bill'],
      ['라이드 청구·정산', '라이드 청구 열어줘', 'gate:bill'],
      ['세금계산서·홈택스', '세금계산서 열어줘', 'gate:tax'],
      ['표준요금계산서', '표준요금계산서 만들어줘', 'calc']
    ] },
    { name: '정산·서류함', items: [
      ['회원결재·정산', '회원결재 열어줘', 'adm:settle'],
      ['내 작업일보', '작업일보 열어줘', 'adm:settle'],
      ['만능 문서함(서류함)', '문서함 열어줘', 'box'],
      ['라이드 ERP', '라이드 ERP 열어줘', 'gate:erp']
    ] },
    { name: '광고현황', items: [
      ['광고현황 관리', '광고현황 관리 열어줘', 'adm:ads'],
      ['광고주·광고목록', '광고 관리 열어줘', 'adm:ads']
    ] }
  ];
  var ADMIN_PASS = '4984';
  var ADMIN_CAT = 4;
  function allMenuTotal() { var n = 0; ALL_MENU.forEach(function (c) { n += c.items.length; }); return n; }
  function adminTotal() { var n = 0; ADMIN_MENU.forEach(function (g) { n += g.items.length; }); return n; }
  function unlockAdmin() {
    state.adminUnlocked = true;
    try { localStorage.setItem('rk_admin_key_v1', ADMIN_PASS); } catch (eAu) {}
    try { console.log('[talk] admin unlocked'); } catch (eAu2) {}
  }
  function lockAdmin() { state.adminUnlocked = false; try { console.log('[talk] admin locked'); } catch (eAl) {} }
  /* 말로: “관리자 열어줘” · “관리자” · “4984”(사천구백팔십사 포함) */
  function matchAdminCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/^(4984|사천구백팔십사|사구팔사)$/.test(t)) return { kind: 'admin', pass: ADMIN_PASS };
    if (/^(관리자|관리자모드|관리자메뉴|관리자창|관리자탭|관리자전용)(를|을|는|좀|메뉴|창|탭|권한)?(열어|열|보여|보여줘|켜|켜줘|열어줘|열어봐|열어주세요|보여줘라|열려)?$/.test(t)) return { kind: 'admin', pass: null };
    if (/(관리자).{0,6}(열어|열|보여|켜)/.test(t) && t.length <= 16) return { kind: 'admin', pass: null };
    if (/(관리자).{0,8}(4984|비밀번호|암호|암호를|비번)/.test(t)) return { kind: 'admin', pass: ADMIN_PASS };
    return null;
  }

  /* ══ v802 — 홈: ① 포트폴리오 무대 카드 3장 ② 유리 폴더 5개(그 자리에서 펼침 · 🔒 관리자 4984) ═══
     · 무대 카드: 레키 AI(만능 카메라) · 실시간 CCTV(도로 CCTV) · 레키 TV·숏폼(유튜브/TV)
       — 좌우로 살짝 넘기거나(스와이프) 톡 하면 해당 기능이 위 화면에서 바로 열린다.
     · 유리 폴더: 출동·CCTV · 만능·서류 · 방송·정보 · 생활·내차 · 🔒 관리자 — 반투명 유리 사각 안에
       미니 아이콘 4개가 미리 보이고, 톡 하면 그 자리에서 유리 팝오버(#glassPop)가 쫙 펼쳐져
       둥근 컬러 아이콘(.tr-gico)이 나온다. 아이콘을 누르면 페이지 이탈 없이 talk.html 위 화면(view:*)이나
       본 앱 기능(rkMenuRunKey 등)이 열린다.
     · 🔒 관리자: 기존 4984 잠금 화면(입력 또는 말로 “4984”) 확인 뒤에만
       출동 관제 · 청구·견적 · 정산·서류함 · 광고현황 아이콘이 열린다.
     · “전체 메뉴 보여줘” 음성 → 이 유리 폴더/아이콘 화면(전체 보기)으로 연결. */
  var GLASS_G = {
    blue:['#38bdf8','#2563eb'], sky:['#60a5fa','#1d4ed8'], indigo:['#818cf8','#4f46e5'], red:['#fb7185','#e11d48'],
    pink:['#f472b6','#be185d'], orange:['#fb923c','#ea580c'], amber:['#fbbf24','#d97706'], green:['#4ade80','#15803d'],
    emerald:['#34d399','#059669'], teal:['#2dd4bf','#0d9488'], purple:['#c084fc','#7c3aed'], violet:['#a78bfa','#6d28d9'],
    slate:['#94a3b8','#334155'], dark:['#64748b','#1e293b'], cyan:['#22d3ee','#0369a1'], gold:['#facc15','#ca8a04']
  };
  var GLASS_META = {
    /* 출동·요금·서류·CCTV */
    '표준 요금표':['i-receipt','orange'], '요금 계산기':['i-calc','amber'], '표준요금계산서':['i-doc','orange'],
    '구난동의서':['i-pen','amber'], '만능 문서·동의서':['i-clipboard','amber'], '공개 라이브 전국관제':['i-shield-map','cyan'],
    '업체·고객 등록':['i-shop','pink'], '업체 검색':['i-search','amber'], '내 차 등록':['i-car','green'], '내 차 정보':['i-truck-check','teal'],
    '가족·모임방':['i-family','purple'], '명함 저장':['i-contacts','red'], '전화·비상콜':['i-phone','orange'], '긴급 비상콜':['i-siren','red'],
    '생활·기상 정보':['i-cloud','sky'],
    /* 카메라·AI 판독 */
    '만능 카메라':['i-camera','purple'], '사고·부품 판독':['i-camera-plus','violet'], '차량·특장 판독':['i-truck','purple'],
    '번호판 인식':['i-tag','indigo'], '계기판 경고등 판독':['i-flash','amber'], '5개국어 통역':['i-globe','sky'],
    '사진 번역':['i-image','blue'], '문서 스캔':['i-doc-up','indigo'], '명함 판독':['i-contacts','red'], '차량등록증 촬영':['i-car','green'],
    '사업자등록증 인식':['i-doc','amber'], '손글씨 판독':['i-pen','purple'], '타이어·공기압':['i-tire','slate'],
    '주변 유가 조회':['i-fuel','amber'], '부품 가격 조회':['i-wrench','slate'], '현장 4컷 촬영':['i-shutter','purple'],
    /* CCTV·길·날씨 */
    '전국 도로 CCTV':['i-cctv','sky'], '경로 지도':['i-route','blue'], '내 위치':['i-pin','red'], '고속도로 CCTV':['i-cctv','blue'],
    '고속도로 정체·소통':['i-chart','sky'], '교통 정보':['i-route','indigo'], 'CCTV 모니터':['i-cctv','slate'], '날씨':['i-cloud','sky'],
    '미세먼지':['i-cloud','teal'], '도로 노면·빙결':['i-cloud','slate'], '안개·시정':['i-cloud','violet'], '실시간 위치 공유':['i-locshare','red'],
    '내비게이션':['i-nav','amber'], '사고·돌발 정보':['i-siren','red'], '강수·레이더':['i-radar','cyan'], '도로 CCTV 지도':['i-map','blue'],
    /* TV·노래방·숏폼·정보 */
    '유튜브':['i-play','red'], '네이버':['i-globe','green'], '레키 TV':['i-film','indigo'], '노래방':['i-music','purple'],
    '라디오·음악':['i-radio','red'], '레키 숏폼':['i-play','pink'], '레키 메신저':['i-chat','amber'], '레키와 대화':['i-mic','blue'],
    '무료 입점':['i-shop','pink'], '광고·제휴 안내':['i-mega','orange'], '사용설명서':['i-book','amber'], '이용안내·FAQ':['i-faq','amber'],
    '생활편의 통합':['i-home','green'], '레키 TV 채널':['i-film','violet'], '유튜브 바로보기':['i-play','orange'], '본 앱 열기':['i-truck','blue'], '본 앱 열기(구버전)':['i-truck','slate'],
    /* 🔒 관리자 */
    '전국 관제':['i-shield-map','slate'], '전국 관제 상황실':['i-dispatch','dark'], '물류 관제':['i-fleet-map','cyan'],
    '청구서·견적서':['i-receipt','blue'], '라이드 청구·정산':['i-money','green'], '세금계산서·홈택스':['i-receipt','emerald'],
    '회원결재·정산':['i-money','emerald'], '내 작업일보':['i-note','blue'], '만능 문서함(서류함)':['i-folder','amber'],
    '라이드 ERP':['i-erp','indigo'], '광고현황 관리':['i-mega','orange'], '광고주·광고목록':['i-mega','amber']
  };
  var GLASS_ADMIN = { key:'admin', name:'🔒 관리자', sub:'관리자 전용 · 비밀번호 4자리',
    preview: [['i-shield-map','slate'], ['i-receipt','blue'], ['i-money','green'], ['i-mega','orange']] };

  /* 유리 폴더 4개 — 기존 전체 메뉴(ALL_MENU) 63개를 하나도 빼지 않고 이름으로 옮겨 담는다.
     (개수·중복은 initGlassHome 에서 ALL_MENU 와 대조해 window.__talkGlassCoverage 로 남긴다) */
  var GLASS_FOLDERS = [
    { key:'dispatch', name:'출동·CCTV', sub:'출동·요금·도로 CCTV·길', tone:'blue',
      preview:['표준 요금표','전국 도로 CCTV','경로 지도','긴급 비상콜'],
      groups:[
        { name:'출동·요금', labels:['표준 요금표','요금 계산기','구난동의서','공개 라이브 전국관제'] },
        { name:'도로 CCTV·길', labels:['전국 도로 CCTV','도로 CCTV 지도','고속도로 CCTV','고속도로 정체·소통','교통 정보','CCTV 모니터','사고·돌발 정보','경로 지도','내 위치','실시간 위치 공유','내비게이션'] },
        { name:'비상 연락', labels:['전화·비상콜','긴급 비상콜'] }
      ] },
    { key:'docs', name:'만능·서류', sub:'카메라·AI 판독·번역·문서', tone:'purple',
      preview:['만능 카메라','문서 스캔','표준요금계산서','번호판 인식'],
      groups:[
        { name:'카메라·AI 판독', labels:['만능 카메라','사고·부품 판독','차량·특장 판독','번호판 인식','계기판 경고등 판독','손글씨 판독','현장 4컷 촬영'] },
        { name:'번역·스캔', labels:['5개국어 통역','사진 번역','문서 스캔','명함 판독','차량등록증 촬영','사업자등록증 인식'] },
        { name:'서류·계산서', labels:['표준요금계산서','만능 문서·동의서'] }
      ] },
    { key:'media', name:'방송·정보', sub:'TV·유튜브·노래방·날씨', tone:'pink',
      preview:['유튜브','레키 TV','레키 숏폼','노래방'],
      groups:[
        { name:'방송·노래', labels:['유튜브','유튜브 바로보기','레키 TV','레키 TV 채널','레키 숏폼','노래방','라디오·음악','레키 메신저'] },
        { name:'정보·날씨', labels:['네이버','날씨','미세먼지','도로 노면·빙결','안개·시정','강수·레이더'] }
      ] },
    { key:'life', name:'생활·내차', sub:'내 차·생활편의·업체·안내', tone:'green',
      preview:['내 차 등록','생활편의 통합','업체 검색','가족·모임방'],
      groups:[
        { name:'내 차', labels:['내 차 등록','내 차 정보','타이어·공기압','주변 유가 조회','부품 가격 조회'] },
        { name:'생활·가족', labels:['생활·기상 정보','생활편의 통합','가족·모임방','명함 저장'] },
        { name:'업체·안내', labels:['업체·고객 등록','업체 검색','레키와 대화','무료 입점','광고·제휴 안내','사용설명서','이용안내·FAQ','본 앱 열기'] }
      ] }
  ];
  /* v813 — «본 앱 열기»는 4984 관리자 인증 시에만 노출·열림(일반 고객 숨김) */
  var GLASS_ADMIN_ONLY = { '본 앱 열기': 1 };
  var GLASS_ITEM = {};
  (function () {
    ALL_MENU.forEach(function (c) { c.items.forEach(function (it) { GLASS_ITEM[it[0]] = it; }); });
    ADMIN_MENU.forEach(function (g) { g.items.forEach(function (it) { GLASS_ITEM[it[0]] = it; }); });
  })();
  var glass = { open: false, folder: null };
  var glassPop = $('#glassPop'), glassPopHd = $('#glassPopHd'), glassPopTabs = $('#glassPopTabs'), glassPopBody = $('#glassPopBody');

  /* ── v804 — 입체 포트폴리오: 고객용 주요 메뉴 전부(🔒 관리자 절대 제외!) + ☆/★ 즐겨찾기 ──
     앞 5장 순서(cctv · tv · ai · route · fee)는 v803fix 와 같게 유지(기본 중앙 = 레키 AI 표시 = index 2).
     카드의 act 는 기존 runAction/GLASS 항목 그대로(view:fee · gate:consent · fn:rkKaraokeOpen · tv:youtube · gate:cam ...). */
  /* ── v807f — 입체 포트폴리오 16장: 중복 카드 합치기 + 연관 묶음 순서로 정렬 ──
     · 「요금 계산기」 ↔ 「표준 요금표」 합치기 → 「표준 요금표·계산기」 1장(view:fee 직통)
     · 「레키 TV·숏폼」 ↔ 「유튜브」 합치기 → 「유튜브·레키 TV」 1장(view:youtube)
     · 순서: 메인·AI·카메라 → 출동·현장·서류(표준 요금표·계산기 ↔ 구난동의서 나란히) → 방송·노래 → 정보·생활·안내
     · 카드의 act 는 기존 runAction/GLASS 항목 그대로, 🔒 관리자 절대 제외 */
  var PF_ITEMS = [
    { key:'ai',      label:'레키 AI 60초', sub:'사계절 영상 · 소리 ON', tag:'레키 60초 v2', ico:'i-camera',  grad:'linear-gradient(165deg,#7dd3fc 0%,#38bdf8 46%,#0ea5e9 100%)', act:'reel:ad', video:'assets/rekki-60s-silent.mp4?v=805', poster:'assets/rekki-60s-silent-poster.jpg?v=805' },
    { key:'cam',     label:'만능 카메라',  sub:'사진 판독 · 번역', tag:'AI 판독',   ico:'i-camera-plus', grad:'linear-gradient(160deg,#a78bfa 0%,#6d28d9 58%,#4c1d95 100%)', act:'gate:cam' },
    { key:'cctv',    label:'도로 CCTV',   sub:'내 주변 도로 영상', tag:'전국 관제',  ico:'i-cctv',    grad:'linear-gradient(160deg,#60a5fa 0%,#2563eb 60%,#1d4ed8 100%)', act:'view:cctv' },
    { key:'route',   label:'경로·지도',    sub:'IC 경로 · 내 위치', tag:'경로 안내', ico:'i-route',   grad:'linear-gradient(160deg,#fde68a 0%,#fbbf24 58%,#f59e0b 100%)', act:'view:route' },
    { key:'fee',     label:'표준 요금표·계산기', sub:'요금표 · 계산서', tag:'요금·서류', ico:'i-receipt', grad:'linear-gradient(160deg,#60a5fa 0%,#3b82f6 55%,#1d4ed8 100%)', act:'view:fee' },
    { key:'consent', label:'구난동의서',   sub:'현장 서명 · 저장', tag:'현장 서류',  ico:'i-pen',     grad:'linear-gradient(160deg,#fdba74 0%,#ea580c 58%,#9a3412 100%)', act:'gate:consent' },
    { key:'scan',    label:'문서 스캔',    sub:'문서 · 번호판 인식', tag:'스캔·인식', ico:'i-doc-up',  grad:'linear-gradient(160deg,#818cf8 0%,#4f46e5 58%,#3730a3 100%)', act:'docscan' },
    { key:'multi',   label:'멀티 모니터',  sub:'2·3·4·5·6분할', tag:'분할 화면', ico:'i-dispatch', grad:'linear-gradient(160deg,#22d3ee 0%,#0369a1 58%,#0c4a6e 100%)', act:'view:multi' },
    { key:'youtube', label:'유튜브·레키 TV', sub:'유튜브 · TV · 숏폼', tag:'방송·숏폼', ico:'i-play', grad:'linear-gradient(160deg,#fb8fb4 0%,#e0447c 58%,#be185d 100%)', act:'view:youtube' },
    { key:'karaoke', label:'노래방',       sub:'반주 · 가사 무대', tag:'레키 노래방', ico:'i-music',   grad:'linear-gradient(160deg,#c084fc 0%,#7c3aed 58%,#5b21b6 100%)', act:'fn:rkKaraokeOpen' },
    { key:'naver',   label:'네이버',       sub:'검색 · 지도 · 날씨', tag:'검색·지도', ico:'i-globe',   grad:'linear-gradient(160deg,#4ade80 0%,#16a34a 58%,#15803d 100%)', act:'view:naver' },
    { key:'weather', label:'날씨',         sub:'기상 · 미세먼지', tag:'생활 기상',  ico:'i-cloud',   grad:'linear-gradient(160deg,#7dd3fc 0%,#0ea5e9 58%,#0369a1 100%)', act:'gate:life' },
    { key:'car',     label:'내 차·편의',   sub:'내 차 정보 · 편의', tag:'내 차',    ico:'i-car',     grad:'linear-gradient(160deg,#34d399 0%,#0d9488 58%,#115e59 100%)', act:'gate:carinfo' },
    { key:'life',    label:'생활편의',     sub:'생활편의 통합', tag:'편리함을 내 손에', ico:'i-home',    grad:'linear-gradient(160deg,#4ade80 0%,#059669 58%,#065f46 100%)', act:'fn:rkLifeOpen' },
    { key:'guide',   label:'사용설명서',   sub:'이용안내 · FAQ', tag:'안내',      ico:'i-book',    grad:'linear-gradient(160deg,#fbbf24 0%,#b45309 58%,#78350f 100%)', act:'gate:faq' },
    { key:'talk',    label:'레키와 대화',  sub:'음성으로 말로 다 한다', tag:'음성 대화', ico:'i-mic',     grad:'linear-gradient(160deg,#60a5fa 0%,#2563eb 58%,#1e3a8a 100%)', act:'gate:talk' }
  ];
  var PF_ALIAS = { calc: 'fee', tv: 'youtube' };   /* v807f — 합쳐진 옛 카드 즐겨찾기를 새 카드로 이어 준다 */
  /* v813b (steering) — 홈 부채꼴 캐러셀 안 원터치 세트 4종: 정중앙 «레키 AI 60초» 고정 · 왼쪽 2장(출동·서류) · 오른쪽 2장(이동·휴식)
     기존 16카드는 같은 흐름 안에 그대로 유지(총 20장 · deck 배열) */
  var HOME_SET_CARDS = [
    { key:'set:dispatch', hset:'dispatch', label:'출동', sub:'바로출동 · CCTV · 동의서', tag:'🚨 원터치 세트', emoji:'🚨', ico:'i-dispatch', grad:'linear-gradient(160deg,#fb7185 0%,#e11d48 58%,#9f1239 100%)' },
    { key:'set:docs',     hset:'docs',     label:'서류', sub:'동의서 · 요금표 · 계산서', tag:'📄 원터치 세트', emoji:'📄', ico:'i-receipt', grad:'linear-gradient(160deg,#60a5fa 0%,#2563eb 58%,#1e3a8a 100%)' },
    { key:'set:move',     hset:'move',     label:'이동', sub:'경로 · CCTV · 보험사', tag:'🛣️ 원터치 세트', emoji:'🛣️', ico:'i-route', grad:'linear-gradient(160deg,#5eead4 0%,#0d9488 58%,#115e59 100%)' },
    { key:'set:rest',     hset:'rest',     label:'휴식', sub:'유튜브 · 숏폼 · 노래방', tag:'🎵 원터치 세트', emoji:'🎵', ico:'i-music', grad:'linear-gradient(160deg,#c084fc 0%,#7c3aed 58%,#5b21b6 100%)' }
  ];
  var PF_INDEX = {}, PF_ORDER = [];
  PF_ITEMS.forEach(function (it, i) { PF_INDEX[it.key] = it; PF_ORDER.push(it.key); });
  var HOME_SET_INDEX = {}; HOME_SET_CARDS.forEach(function (it) { HOME_SET_INDEX[it.key] = it; });
  /* 부채꼴 순서: [출동][서류] (←왼쪽 2장) · [레키 AI 60초] (정중앙) · [이동][휴식] (오른쪽 2장→) · 나머지 15카드 순서대로 */
  var PF_DECK_ITEMS = [HOME_SET_INDEX['set:dispatch'], HOME_SET_INDEX['set:docs'], PF_INDEX['ai'], HOME_SET_INDEX['set:move'], HOME_SET_INDEX['set:rest']]
    .concat(PF_ITEMS.filter(function (it) { return it.key !== 'ai'; }));
  var PF_DECK_INDEX = {}, PF_DECK_ORDER = [];
  PF_DECK_ITEMS.forEach(function (it) { PF_DECK_INDEX[it.key] = it; PF_DECK_ORDER.push(it.key); });
  var FAV_KEY = 'rk_talk_favs_v1';
  var pfFavs = [];
  var pfStage = $('#pfStage'), pfDeck = $('#pfDeck'), pfDots = $('#pfDots'), pfCount = $('#pfCount'), favBtn = $('#favBtn');
  var pfDrag = null, pfSwallowUntil = 0, pfOpenTimer = 0;

  /* ── ☆/★ 즐겨찾기 — localStorage 'rk_talk_favs_v1' ── */
  function loadPfFavs() {
    try {
      var a = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      a = Array.isArray(a) ? a.map(function (k) { return PF_ALIAS[k] || k; }) : [];
      pfFavs = a.filter(function (k, i) { return PF_INDEX[k] && a.indexOf(k) === i; });
      try { localStorage.setItem(FAV_KEY, JSON.stringify(pfFavs)); } catch (eS) {}
    } catch (e) { pfFavs = []; }
    try { window.__talkFavs = pfFavs.slice(); } catch (e2) {}
    return pfFavs;
  }
  function savePfFavs() { try { localStorage.setItem(FAV_KEY, JSON.stringify(pfFavs)); } catch (e) {} }
  function isPfFav(k) { return pfFavs.indexOf(k) >= 0; }
  function syncPfFavs() {
    if (pfDeck) $$('.tr-pf-fav', pfDeck).forEach(function (b) {
      var on = isPfFav(b.getAttribute('data-pf'));
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? '★' : '☆';
    });
    try { window.__talkFavs = pfFavs.slice(); } catch (e) {}
    if (favBtn) {
      favBtn.classList.toggle('has-fav', pfFavs.length > 0);
      favBtn.setAttribute('aria-label', '★ 내 모음 — 찜한 메뉴 ' + pfFavs.length + '개 모아 보기');
    }
  }
  function togglePfFav(k) {
    if (!PF_INDEX[k]) return null;
    var i = pfFavs.indexOf(k);
    if (i >= 0) pfFavs.splice(i, 1); else pfFavs.push(k);
    savePfFavs(); syncPfFavs();
    if (glass.open && glass.folder === 'fav') renderGlassPanel('fav');
    try { window.__talkFavToggle = { key: k, on: i < 0, favs: pfFavs.slice() }; } catch (e) {}
    try { console.log('[talk] fav ' + k + ' -> ' + (i < 0 ? 'on' : 'off') + ' (' + pfFavs.join(',') + ')'); } catch (e2) {}
    noteActivity();
    return isPfFav(k);
  }
  function favGridHtml(items) {
    return '<div class="tr-favgrid">' + items.map(function (it) {
      return '<div class="tr-favcell">'
        + '<button type="button" class="tr-gitem" data-favrun="' + it.key + '" aria-label="' + esc(it.label) + ' — ' + esc(it.sub) + '">'
        + '<span class="tr-gico" style="background:' + it.grad + '"><svg class="tr-ic" aria-hidden="true"><use href="#' + it.ico + '"/></svg></span>'
        + '<b>' + esc(it.label) + '</b></button>'
        + '<button type="button" class="tr-favrm" data-favrm="' + it.key + '" aria-label="' + esc(it.label) + ' 찜 해제">★</button>'
        + '</div>';
    }).join('') + '</div>';
  }
  function favEmptyHtml() {
    return '<div class="tr-fav-empty"><span class="tr-fav-empty-star" aria-hidden="true">☆</span><b>아직 찜한 메뉴가 없어요</b>'
      + '<span>홈 포트폴리오 카드의 ☆ 를 톡 하면<br>여기 「내 모음」에 모여요.</span></div>';
  }

  function pfCardHtml(it) {
    var art;
    if (it.hset) {
      /* v813b — 원터치 세트 카드(부채꼴 캐러셀 안) · 즐겨찾기 별 없이 큰 대표 이모지 */
      art = '<span class="tr-pf-art is-set" style="background:' + it.grad + '"><span class="tr-pf-emoji" aria-hidden="true">' + it.emoji + '</span></span>';
    } else if (it.video) {
      /* v805 — 무음 자동재생 루프(카드용) · 소리 ON 풀버전은 위 모니터(reel 뷰)에서 */
      art = '<span class="tr-pf-art is-reel" style="background:' + it.grad + '">'
        + '<video class="tr-pf-reel" muted autoplay loop playsinline preload="metadata" poster="' + it.poster + '" aria-hidden="true" tabindex="-1">'
        + '<source src="' + it.video + '" type="video/mp4"></video>'
        + '<svg class="tr-ic tr-pf-alt" aria-hidden="true"><use href="#' + it.ico + '"/></svg></span>';
    } else if (it.img) {
      art = '<span class="tr-pf-art is-live" style="background:' + it.grad + '">'
        + '<span class="tr-pf-round"><img class="tr-pf-img" src="' + it.img + '" alt="" draggable="false"></span>'
        + '<svg class="tr-ic tr-pf-alt" aria-hidden="true"><use href="#' + it.ico + '"/></svg></span>';
    } else {
      art = '<span class="tr-pf-art" style="background:' + it.grad + '"><svg class="tr-ic" aria-hidden="true"><use href="#' + it.ico + '"/></svg></span>';
    }
    return '<div class="tr-pf-card' + (it.hset ? ' is-set' : '') + '" role="button" tabindex="-1" data-pf="' + it.key + '"' + (it.hset ? (' data-hset="' + it.hset + '"') : '')
      + ' aria-label="' + esc(it.label) + ' — 톡 하면 ' + esc(it.sub) + '">'
      + art
      + '<span class="tr-pf-lb"><em>' + esc(it.tag) + '</em><b>' + esc(it.label) + '</b><span>' + esc(it.sub) + '</span><i class="tr-pf-tap" aria-hidden="true">터치하면 앞으로</i></span>'
      + (it.hset ? '' : ('<button type="button" class="tr-pf-fav" data-pf="' + it.key + '" aria-pressed="false" aria-label="' + esc(it.label) + ' 즐겨찾기">☆</button>'))
      + '</div>';
  }
  /* v807f — 홈 컴팩트 바 내용: 현재 선택 카드 아이콘·제목·부제·N / 16 */
  function updateHomeMini() {
    var n = PF_DECK_ORDER.length; if (!n) return;
    var idx = Math.max(0, Math.min(n - 1, state.pfIdx | 0));
    var it = PF_DECK_INDEX[PF_DECK_ORDER[idx]] || PF_DECK_ITEMS[0];
    var ico = document.getElementById('hmIco'), tt = document.getElementById('hmTitle'), ss = document.getElementById('hmSub'), cc = document.getElementById('hmCount');
    if (ico) { ico.style.background = it.grad; var u = ico.querySelector('use'); if (u) u.setAttribute('href', '#' + it.ico); }
    if (tt) tt.textContent = it.label;
    if (ss) ss.textContent = it.sub;
    if (cc) cc.textContent = (idx + 1) + ' / ' + n;
    try { window.__talkHomeMini = { idx: idx, key: it.key, label: it.label, sub: it.sub, count: (idx + 1) + ' / ' + n, grad: it.grad }; } catch (e0) {}
  }
  function renderPf() {
    if (!pfDeck) return;
    var n = PF_DECK_ORDER.length, idx = Math.max(0, Math.min(n - 1, state.pfIdx | 0));
    $$('.tr-pf-card', pfDeck).forEach(function (b) {
      var i = PF_DECK_ORDER.indexOf(b.getAttribute('data-pf')); if (i < 0) return;
      var rel = (i - idx + n) % n;
      var cls = rel === 0 ? 'is-c' : rel === 1 ? 'is-r' : rel === n - 1 ? 'is-l' : rel === 2 ? 'is-r2' : rel === n - 2 ? 'is-l2' : 'is-far';
      b.classList.remove('is-c', 'is-r', 'is-l', 'is-r2', 'is-l2', 'is-far');
      b.classList.add(cls);
      b.setAttribute('aria-current', rel === 0 ? 'true' : 'false');
      b.setAttribute('tabindex', rel === 0 ? '0' : '-1');
      b.setAttribute('data-pf-pos', rel === 0 ? '0' : (rel <= 2 ? String(rel) : (rel >= n - 2 ? '-' + String(n - rel) : 'far')));
    });
    if (pfDots) $$('i', pfDots).forEach(function (d, i) { d.classList.toggle('on', i === idx); });
    if (pfCount) pfCount.textContent = (idx + 1) + ' / ' + n;
    if (pfStage) pfStage.setAttribute('data-active', PF_DECK_ORDER[idx]);
    try { updateHomeMini(); } catch (eHm1) {}
    if (pfDeck && !pfDeck.classList.contains('is-ready')) {
      /* 처음 배치가 끝난 뒤에만 전환 애니메이션을 켠다(첫 화면에서 카드가 날아 들어오지 않게) */
      requestAnimationFrame(function () { requestAnimationFrame(function () { try { pfDeck.classList.add('is-ready'); } catch (eRf) {} }); });
    }
  }
  function setPfIdx(i) {
    var n = PF_DECK_ORDER.length;
    state.pfIdx = (((Number(i) || 0) % n) + n) % n;
    renderPf();
    try { console.log('[talk] portfolio card -> ' + PF_DECK_ORDER[state.pfIdx]); } catch (ePf) {}
  }
  function openPfCard(key) {
    var it = PF_DECK_INDEX[key]; if (!it) return;
    setPfIdx(PF_DECK_ORDER.indexOf(key));
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    noteActivity();
    if (it.hset) { try { runHomeSet(it.hset); } catch (eHset) {} try { window.__talkHomeSetCard = { set: it.hset, at: Date.now() }; } catch (eHsc) {} }   /* v813b — 캐러셀 속 원터치 세트 카드 → 세트 실행 */
    else runAction(it.act, it.label);
    updateAuto();
    try { window.__talkPfOpen = key; } catch (ePfo) {}
  }
  function initPfDeck() {
    if (!pfDeck) return;
    pfDeck.innerHTML = PF_DECK_ITEMS.map(pfCardHtml).join('');
    if (pfDots) pfDots.innerHTML = PF_DECK_ITEMS.map(function () { return '<i></i>'; }).join('');
    /* v813b — 정중앙 주인공 카드 = «레키 AI 60초»(기본 영상) · 왼쪽 출동·서류 / 오른쪽 이동·휴식 */
    var aiCx = PF_DECK_ORDER.indexOf('ai');
    if (aiCx >= 0 && (!state.pfIdx || !PF_DECK_ORDER[state.pfIdx])) state.pfIdx = aiCx;
    loadPfFavs(); syncPfFavs();
    renderPf();
    pfDeck.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      /* v802 — 포인터 캡처는 쓰지 않는다: 캡처하면 톡(click)이 카드가 아니라 덱으로 가 버린다 */
      pfDrag = { x: e.clientX, y: e.clientY, id: e.pointerId };
      pfDeck.classList.add('is-drag');
    });
    pfDeck.addEventListener('pointermove', function (e) {
      if (!pfDrag) return;
      var dx = (e.clientX || 0) - pfDrag.x;
      if (Math.abs(dx) > 4) { try { pfDeck.style.setProperty('--pf-drag', Math.max(-70, Math.min(70, dx * 0.38)).toFixed(1) + 'px'); } catch (ePm) {} }
    });
    function endPf(e) {
      if (!pfDrag) return;
      if (e.pointerId !== undefined && pfDrag.id !== undefined && e.pointerId !== pfDrag.id) return;
      var d = pfDrag; pfDrag = null;
      pfDeck.classList.remove('is-drag');
      try { pfDeck.style.setProperty('--pf-drag', '0px'); } catch (ePd) {}
      try { pfDeck.classList.add('is-ready'); } catch (ePd2) {}
      var dx = (e.clientX || 0) - d.x, dy = (e.clientY || 0) - d.y;
      if (Math.abs(dx) >= 34 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        /* v803fix — 좌우로 스와이프하면 이웃 카드가 가운데로 부드럽게 온다(톡 하면 위 모니터에서 열림) */
        pfSwallowUntil = Date.now() + 600;
        var next = (state.pfIdx + (dx < 0 ? 1 : -1) + PF_DECK_ORDER.length) % PF_DECK_ORDER.length;
        setPfIdx(next);
        try { window.__talkPfSwipe = PF_DECK_ORDER[next]; } catch (eP3) {}
      }
    }
    window.addEventListener('pointerup', endPf);
    window.addEventListener('pointercancel', function (e) {
      if (!pfDrag || (e.pointerId !== undefined && e.pointerId !== pfDrag.id)) return;
      pfDrag = null;
      pfDeck.classList.remove('is-drag');
      try { pfDeck.style.setProperty('--pf-drag', '0px'); } catch (ePc) {}
    });
    pfDeck.addEventListener('click', function (e) {
      if (Date.now() < pfSwallowUntil) { e.preventDefault(); e.stopPropagation(); return; }
      /* v804 — 카드 모서리 ☆/★ 버튼: 카드를 열거나 옮기지 않고 즐겨찾기만 토글 */
      var fb = e.target && e.target.closest ? e.target.closest('.tr-pf-fav') : null;
      if (fb) {
        e.preventDefault(); e.stopPropagation();
        var fk = fb.getAttribute('data-pf');
        var on = togglePfFav(fk);
        var it = PF_INDEX[fk];
        if (it) setStatus(it.label + (on ? ' ★ 즐겨찾기 담았어요' : ' ☆ 즐겨찾기 뺐어요'));
        return;
      }
      var b = e.target && e.target.closest ? e.target.closest('.tr-pf-card') : null;
      if (!b) return;
      e.preventDefault();
      var key = b.getAttribute('data-pf');
      /* v803fix — 옆 카드를 톡 하면 그 카드가 가운데로 부드럽게 오고, 가운데 카드를 톡 하면 위 모니터에서 바로 연다 */
      if (!b.classList.contains('is-c')) { setPfIdx(PF_DECK_ORDER.indexOf(key)); return; }
      openPfCard(key);
    });
    pfDeck.addEventListener('keydown', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.tr-pf-card') : null;
      if (e.key === 'Enter' || e.key === ' ') { if (b) { e.preventDefault(); if (b.classList.contains('is-c')) openPfCard(b.getAttribute('data-pf')); else setPfIdx(PF_DECK_ORDER.indexOf(b.getAttribute('data-pf'))); } }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setPfIdx(state.pfIdx - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setPfIdx(state.pfIdx + 1); }
    });
    if (favBtn) favBtn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      openGlassPanel('fav', true);
      setStatus('★ 내 모음');
    });
  }

  /* ── 유리 폴더 5개 + 그 자리에서 펼쳐지는 유리 팝오버 ───────────────── */
  function glassResolveFolders() {
    var seen = {};
    GLASS_FOLDERS.forEach(function (f) {
      f.groups.forEach(function (g) {
        g.items = g.labels.map(function (lb) { var it = GLASS_ITEM[lb]; if (it) seen[lb] = (seen[lb] || 0) + 1; return it; }).filter(Boolean);
      });
      f.total = f.groups.reduce(function (n, g) { return n + g.items.length; }, 0);
    });
    var missing = [], dup = [];
    ALL_MENU.forEach(function (c) { c.items.forEach(function (it) { var n = seen[it[0]] || 0; if (!n) { if (!GLASS_ADMIN_ONLY[it[0]]) missing.push(it[0]); } else if (n > 1) dup.push(it[0]); }); });
    window.__talkGlassCoverage = { total: allMenuTotal(), placed: Object.keys(seen).length, missing: missing, dup: dup };
    if (missing.length || dup.length) { try { console.warn('[talk] glass folder coverage', missing, dup); } catch (eGc) {} }
  }
  function glassMini(meta) {
    var g = GLASS_G[(meta && meta[1]) || 'blue'] || GLASS_G.blue;
    return '<i style="--g1:' + g[0] + ';--g2:' + g[1] + '"><svg class="tr-ic" aria-hidden="true"><use href="#' + ((meta && meta[0]) || 'i-doc') + '"/></svg></i>';
  }
  function glassMiniSet(labels) { return labels.map(function (lb) { return glassMini(GLASS_META[lb] || ['i-doc', 'slate']); }).join(''); }
  /* v808 — 2안: 하단 유리 반원 아크 메뉴 — 유리 폴더 칩 탭 시 핵심 5개 원형 아이콘 + [폴더명 · 더보기 ›] 캡슐 */
  var ARC_CORE = {
    0: [ { lb: '전국 도로 CCTV', short: '도로 CCTV', src: 'glass' }, { lb: '경로 지도', src: 'glass' }, { lb: '멀티 모니터', short: '멀티 모니터', src: 'pf', key: 'multi' }, { lb: '내 위치', src: 'glass' }, { lb: '사고·돌발 정보', short: '사고·돌발', src: 'glass' } ],
    1: [ { lb: '표준요금계산서', short: '표준요금계산서', src: 'glass' }, { lb: '만능 카메라', src: 'glass' }, { lb: '문서 스캔', src: 'glass' }, { lb: '번호판 인식', src: 'glass' }, { lb: '구난동의서', src: 'glass' } ],
    2: [ { lb: '유튜브', src: 'glass' }, { lb: '레키 TV', src: 'glass' }, { lb: '노래방', src: 'glass' }, { lb: '레키 숏폼', short: '레키 숏폼', src: 'glass' }, { lb: '날씨', src: 'glass' } ],
    3: [ { lb: '내 차 등록', src: 'glass' }, { lb: '내 차 정보', src: 'glass' }, { lb: '생활편의 통합', short: '생활편의', src: 'glass' }, { lb: '업체 검색', src: 'glass' }, { lb: '가족·모임방', short: '가족·모임방', src: 'glass' } ]
  };
  var ARC_POS = [[50, 22], [26, 31], [74, 31], [12.5, 64], [87.5, 64]];   /* v811b — 25% 낮춘 컴팩트 부채꼴 좌표 */
  var arcState = { open: false, folder: null, items: [] };
  function arcItemsOf(fi) {
    var core = ARC_CORE[fi]; if (!core) return [];
    var out = [];
    core.forEach(function (c) {
      if (c.src === 'pf') {
        var pf = PF_INDEX[c.key]; if (!pf) return;
        var m1 = pf.grad.match(/#[0-9a-fA-F]{3,6}/g) || ['#60a5fa', '#2563eb'];
        out.push({ lb: pf.label, short: c.short || pf.label, ico: pf.ico, g1: m1[0], g2: m1[1] || m1[0], act: pf.act });
        return;
      }
      var it = GLASS_ITEM[c.lb]; if (!it) return;
      var m = GLASS_META[c.lb] || ['i-doc', 'slate'];
      var g = GLASS_G[m[1]] || GLASS_G.blue;
      out.push({ lb: c.lb, short: c.short || c.lb, ico: m[0], g1: g[0], g2: g[1], act: it[2] });
    });
    return out;
  }
  function openFolderArc(fi, byTap) {
    if (!folderArc || !folderArcItems) return false;
    fi = Number(fi);
    var list = arcItemsOf(fi);
    if (!list.length || !GLASS_FOLDERS[fi]) return false;
    arcState.open = true; arcState.folder = fi; arcState.items = list;
    if (folderArcMoreTx) folderArcMoreTx.textContent = GLASS_FOLDERS[fi].name + ' · 더보기';
    if (folderArcMore) folderArcMore.setAttribute('aria-label', GLASS_FOLDERS[fi].name + ' 폴더 전체 목록 더보기');
    if (folderArcPanel) folderArcPanel.setAttribute('aria-label', GLASS_FOLDERS[fi].name + ' 반원 메뉴 — 핵심 5개');
    folderArcItems.innerHTML = list.map(function (it, i) {
      var pos = ARC_POS[i] || [50, 50];
      return '<button type="button" class="tr-arc-item' + (i === 0 ? ' is-main' : '') + '" data-arc="' + i + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%" aria-label="' + esc(it.lb) + '">'
        + '<span class="tr-arc-ico" style="--g1:' + it.g1 + ';--g2:' + it.g2 + '"><svg class="tr-ic" aria-hidden="true"><use href="#' + it.ico + '"/></svg></span>'
        + '<span class="tr-arc-lb">' + esc(it.short || it.lb) + '</span></button>';
    }).join('');
    try { syncDockMetrics(); } catch (eAm0) {}
    folderArc.hidden = false;
    try { root.classList.add('arc-open'); } catch (eArO) {}   /* v811b — 뒤 채팅 말풍선 페이드 */
    try { void folderArc.offsetWidth; folderArc.classList.add('is-open'); } catch (eAm1) {}
    try { window.__talkArc = { open: true, folder: fi, name: GLASS_FOLDERS[fi].name, items: list.map(function (x) { return x.lb; }), more: GLASS_FOLDERS[fi].name + ' · 더보기' }; } catch (eAm2) {}
    try { console.log('[talk] folder arc ' + fi + ' (' + GLASS_FOLDERS[fi].name + ')'); } catch (eAm3) {}
    syncHistory();
    return true;
  }
  function closeFolderArc(silent) {
    if (!arcState.open) return false;
    arcState.open = false;
    if (folderArc) { folderArc.classList.remove('is-open'); folderArc.hidden = true; }
    try { root.classList.remove('arc-open'); } catch (eArC) {}   /* v811b — 채팅 말풍선 0.2s 원상 복귀 */
    try { window.__talkArc = { open: false, folder: null, name: '', items: [], more: '' }; } catch (e0) {}
    if (!silent) syncHistory();
    return true;
  }
  function initFolderArc() {
    if (!folderArc) return;
    folderArc.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#folderArcBd') || t.closest('#folderArcX')) { e.preventDefault(); closeFolderArc(); return; }
      if (t.closest('#folderArcMore')) {
        e.preventDefault();
        var fi = arcState.folder;
        closeFolderArc(true);
        if (fi != null) openGlassPanel(fi, true);
        return;
      }
      var b = t.closest('.tr-arc-item');
      if (b) {
        e.preventDefault();
        var idx = Number(b.getAttribute('data-arc'));
        var it = arcState.items[idx]; if (!it) return;
        closeFolderArc(true);
        if (state.rec) stopRec('cancel');
        if (state.speaking) stopSpeak(false);
        noteActivity();
        runAction(it.act, it.lb);
        updateAuto();
        syncHistory();
        try { window.__talkArcRun = { lb: it.lb, act: it.act }; } catch (eAr) {}
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && arcState.open) closeFolderArc(); });
    /* 반원 아크 좌우 스와이프 → 옆 유리 폴더로 전환(관리자 4 제외) */
    var arcSw = { x: 0, y: 0, ok: false }, arcSwipedAt = 0;
    folderArc.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) { arcSw.ok = false; return; }
      arcSw.x = e.touches[0].clientX; arcSw.y = e.touches[0].clientY; arcSw.ok = true;
    }, { passive: true });
    folderArc.addEventListener('touchend', function (e) {
      if (!arcSw.ok) return; arcSw.ok = false;
      var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
      var dx = tt.clientX - arcSw.x, dy = tt.clientY - arcSw.y;
      if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      var cur = Number(arcState.folder) || 0;
      var nxt = Math.max(0, Math.min(3, cur + (dx < 0 ? 1 : -1)));
      arcSwipedAt = Date.now();
      if (nxt !== cur) openFolderArc(nxt, true);
      try { window.__talkArcSwipe = { dir: dx < 0 ? 'left' : 'right', from: cur, to: nxt }; } catch (eAs) {}
    }, { passive: true });
    folderArc.addEventListener('touchcancel', function () { arcSw.ok = false; }, { passive: true });
    folderArc.addEventListener('click', function (e) { if (Date.now() - arcSwipedAt < 380) { try { e.preventDefault(); e.stopPropagation(); } catch (eAsw) {} } }, true);
    try { window.__talkArcState = arcState; } catch (e0) {}
  }
  function glassFolderChipHtml(f, fi) {
    return '<button type="button" class="tr-mqf" data-folder="' + fi + '" aria-label="' + esc(f.name) + ' 유리 폴더 열기 — ' + f.total + '개">'
      + '<span class="tr-fico tr-fico-sm" aria-hidden="true">' + glassMiniSet(f.preview) + '</span>'
      + '<b>' + esc(f.name) + '</b></button>';
  }
  /* v804 (steering) — 빨간 띠 안에 유리 폴더 5개와 나란히 항상 있는 [💬 피드백·개선 문의] 버튼 */
  function feedbackChipHtml() {
    return '<button type="button" class="tr-mqf tr-mqf-fb" data-fb="1" aria-label="💬 피드백·개선 문의 — 불편한 점·개선할 점 보내기">'
      + '<span class="tr-fico tr-fico-sm tr-fico-fb" aria-hidden="true">💬</span>'
      + '<b>피드백·개선 문의</b></button>';
  }
  /* v804 — 유리 폴더 5개를 홈의 「내 바탕」 줄에서 아래 옅은 빨간 테두리 띠(#menuMarquee)로 내려
     부드럽게 자동 흐름(marquee, 3벌 이어 붙여 끊김 없음 · scrollLeft 를 JS 가 흘리고 양끝에서 감싼다) */
  function renderGlassFolders() {
    var host = marqueeTrack || $('#marqueeTrack'); if (!host) return;
    var one = '<span class="tr-mq-set">'
      + GLASS_FOLDERS.map(function (f, fi) { return glassFolderChipHtml(f, fi); }).join('')
      + '<button type="button" class="tr-mqf tr-mqf-adm is-admin" data-folder="4" aria-label="🔒 관리자 유리 폴더 열기 — 비밀번호 4자리 필요">'
      + '<span class="tr-fico tr-fico-sm tr-fico-adm" aria-hidden="true">' + GLASS_ADMIN.preview.map(glassMini).join('') + '</span>'
      + '<b>🔒 관리자</b></button>'
      + feedbackChipHtml()
      + '</span>';
    host.innerHTML = one + one + one;
    try { window.__talkMarqueeSets = 3; } catch (eMq) {}
  }
  function glassHead(iconHtml, title, sub, opts) {
    opts = opts || {};
    var h = '<span class="tr-fpop-hico" aria-hidden="true">' + iconHtml + '</span>'
      + '<div class="tr-fpop-ttl"><b>' + esc(title) + '</b><i>' + esc(sub) + '</i></div>';
    if (opts.lockbtn) h += '<button type="button" class="tr-fpop-lockbtn" data-glock="1">잠그기</button>';
    h += '<button type="button" class="tr-fpop-x" data-gpclose="1" aria-label="유리 폴더 닫기">✕</button>';
    return h;
  }
  function glassTabs(active) {
    var h = '<button type="button" class="tr-fptab tr-fptab-fav' + (active === 'fav' ? ' on' : '') + '" data-gtab="fav" role="tab" aria-selected="' + (active === 'fav' ? 'true' : 'false') + '">★ 내 모음</button>';
    GLASS_FOLDERS.forEach(function (f, fi) {
      h += '<button type="button" class="tr-fptab' + (active === fi ? ' on' : '') + '" data-gtab="' + fi + '" role="tab" aria-selected="' + (active === fi ? 'true' : 'false') + '">' + esc(f.name) + '</button>';
    });
    h += '<button type="button" class="tr-fptab tr-fptab-adm' + (active === 4 ? ' on' : '') + '" data-gtab="4" role="tab" aria-selected="' + (active === 4 ? 'true' : 'false') + '">🔒 관리자</button>';
    return h;
  }
  function glassItemBtn(it) {
    var m = GLASS_META[it[0]] || ['i-doc', 'slate'];
    var g = GLASS_G[m[1]] || GLASS_G.blue;
    return '<button type="button" class="tr-gitem" data-gl="' + esc(it[0]) + '" aria-label="' + esc(it[0]) + ' — ' + esc(it[1]) + '">'
      + '<span class="tr-gico" style="--g1:' + g[0] + ';--g2:' + g[1] + '"><svg class="tr-ic" aria-hidden="true"><use href="#' + m[0] + '"/></svg></span>'
      + '<b>' + esc(it[0]) + '</b></button>';
  }
  function glassGrid(items) { return '<div class="tr-ggrid">' + items.map(glassItemBtn).join('') + '</div>'; }
  function glassVisibleItems(items) {
    return (items || []).filter(function (it) { return it && (!GLASS_ADMIN_ONLY[it[0]] || isOwnerAdmin()); });
  }
  function glassSectionsHtml(f) {
    return f.groups.map(function (g) {
      var its = glassVisibleItems(g.items);
      if (!its.length) return '';
      return '<div class="tr-gsect"><div class="tr-gsect-hd"><b>' + esc(g.name) + '</b><span>' + its.length + '</span></div>'
        + glassGrid(its) + '</div>';
    }).join('');
  }
  function glassAdminLockHtml() {
    return '<div class="tr-adm-lock" id="admLock">'
      + '<div class="tr-adm-lock-ico" aria-hidden="true">🔒</div>'
      + '<b>관리자 전용 메뉴</b>'
      + '<p>비밀번호 4자리를 입력하거나 말씀해 주세요.</p>'
      + '<form class="tr-adm-lock-form" id="admLockForm" autocomplete="off">'
      + '<input id="admLockInput" type="password" inputmode="numeric" maxlength="4" placeholder="비밀번호 4자리" aria-label="관리자 비밀번호">'
      + '<button type="submit">열기</button></form>'
      + '<p class="tr-adm-lock-err" id="admLockErr" hidden>비밀번호가 맞지 않아요. 다시 넣어 주세요.</p>'
      + '</div>'
      + '<p class="tr-adm-note">🔒 출동 관제 · 청구·견적 · 정산·서류함 · 광고현황은<br>비밀번호 확인 뒤에만 열려요.</p>';
  }
  function glassAdminGridHtml() {
    var h = '<div class="tr-adm-bar"><span>🔓 관리자 모드 · 비밀번호 확인됨</span></div>';
    /* v807 — 고객·업체·물류 2단계 빠른 등록: 승인 대기 건수 + 1터치 승인·반려 */
    try {
      var rp = regLoad ? regLoad() : [];
      var pn = rp.filter(function (x) { return x && x.status === 'pending'; }).length;
      h += '<div class="tr-gsect" data-adm-group="reg"><div class="tr-gsect-hd"><b>빠른 등록 승인</b><span>' + pn + '</span></div>'
        + '<button type="button" class="tr-pfld-btn" data-regadm="1" style="width:100%;height:36px">' + (pn ? ('승인 대기 ' + pn + '건 — 1터치 승인·반려 ›') : '빠른 등록 승인함 열기 ›') + '</button></div>';
    } catch (eRgA) {}
    ADMIN_MENU.forEach(function (g, gi) {
      h += '<div class="tr-gsect" data-adm-group="' + gi + '"><div class="tr-gsect-hd"><b>' + esc(g.name) + '</b><span>' + g.items.length + '</span></div>'
        + glassGrid(g.items) + '</div>';
    });
    return h;
  }
  function renderGlassPanel(which) {
    if (!glassPopHd || !glassPopTabs || !glassPopBody) return;
    try { if (favBtn) favBtn.classList.toggle('is-on', which === 'fav'); } catch (eFv0) {}   /* v813d — 내 모음 활성 형광 불빛 */
    /* v804 — ★ 내 모음(찜한 메뉴만 모인 깔끔한 팝업) */
    if (which === 'fav') {
      glass.folder = 'fav';
      glassPopTabs.hidden = false;
      glassPopTabs.innerHTML = glassTabs('fav');
      var fitems = pfFavs.map(function (k) { return PF_INDEX[k]; }).filter(Boolean);
      glassPopHd.innerHTML = glassHead('<span class="tr-favhead-ico">★</span>', '★ 내 모음',
        fitems.length ? (fitems.length + '개 · 찜한 메뉴만 모았어요') : '아직 찜한 메뉴가 없어요', {});
      glassPopBody.innerHTML = fitems.length ? favGridHtml(fitems) : favEmptyHtml();
      try { glassPopBody.scrollTop = 0; } catch (eGfav) {}
      try { window.__talkFavPanel = { n: fitems.length, keys: fitems.map(function (x) { return x.key; }) }; } catch (eGfav2) {}
      return;
    }
    var isAll = (which === 'all' || which === null || which === undefined);
    var fi = isAll ? null : Number(which);
    glass.folder = fi;
    glassPopTabs.hidden = false;
    glassPopTabs.innerHTML = glassTabs(fi == null ? -1 : fi);
    if (isAll) {
      glassPopHd.innerHTML = glassHead(glassMiniSet(GLASS_FOLDERS[0].preview), '전체 메뉴',
        '유리 폴더 ' + GLASS_FOLDERS.length + '개 · ' + allMenuTotal() + '개 + 🔒 관리자 ' + adminTotal() + '개', {});
      var body = '';
      GLASS_FOLDERS.forEach(function (f, i) {
        var fits = glassVisibleItems([].concat.apply([], f.groups.map(function (g) { return g.items; })));
        body += '<div class="tr-gfold" data-gfold="' + i + '"><div class="tr-gfold-hd"><b>' + esc(f.name) + '</b><span>' + fits.length + '</span><em>' + esc(f.sub) + '</em></div>'
          + glassGrid(fits) + '</div>';
      });
      body += '<button type="button" class="tr-gadmteaser" data-gtab="4">'
        + '<span class="tr-gico" aria-hidden="true" style="--g1:#64748b;--g2:#0f172a"><svg class="tr-ic" aria-hidden="true"><use href="#i-lock"/></svg></span>'
        + '<span><b>🔒 관리자</b><i>' + (state.adminUnlocked ? '비밀번호 확인됨 · 출동 관제·청구·견적·정산·광고현황 ' : '비밀번호 확인 뒤 열려요 · ') + adminTotal() + '개</i></span>'
        + '<em>' + (state.adminUnlocked ? '열기 ›' : '잠금 ›') + '</em></button>';
      glassPopBody.innerHTML = body;
    } else if (GLASS_FOLDERS[fi]) {
      var f = GLASS_FOLDERS[fi];
      glassPopHd.innerHTML = glassHead(glassMiniSet(f.preview), f.name, f.total + '개 · ' + f.sub, {});
      glassPopBody.innerHTML = glassSectionsHtml(f);
    } else {
      /* fi === 4 🔒 관리자 */
      if (!state.adminUnlocked) {
        glassPopHd.innerHTML = glassHead(GLASS_ADMIN.preview.map(glassMini).join(''), '🔒 관리자', '관리자 전용 · 비밀번호 4자리', {});
        glassPopBody.innerHTML = glassAdminLockHtml();
        setTimeout(function () { try { var inp = $('#admLockInput'); if (inp && glass.open && !inp.value) inp.focus({ preventScroll: true }); } catch (eAf) {} }, 60);
      } else {
        glassPopHd.innerHTML = glassHead(GLASS_ADMIN.preview.map(glassMini).join(''), '🔓 관리자', '관리자 모드 · ' + adminTotal() + '개 · 출동 관제·청구·견적·정산·서류함·광고현황', { lockbtn: true });
        glassPopBody.innerHTML = glassAdminGridHtml();
      }
    }
    try { glassPopBody.scrollTop = 0; } catch (eGs) {}
  }
  /* v808 — 유리 폴더 탭 좌우 스와이프 전환 (★ 내 모음 ↔ 출동·CCTV ↔ 만능·서류 ↔ 방송·정보 ↔ 생활·내차 ↔ 🔒 관리자) */
  var GLASS_TAB_ORDER = ['fav', 0, 1, 2, 3, 4];
  function glassGoTab(dir) {
    var curKey = glass.folder === 'fav' ? 'fav' : (glass.folder == null ? -1 : Number(glass.folder));
    var i = GLASS_TAB_ORDER.indexOf(curKey);
    if (i < 0) i = 1;
    var nxt = (i + (dir === 'left' ? 1 : -1) + GLASS_TAB_ORDER.length) % GLASS_TAB_ORDER.length;
    var nv = GLASS_TAB_ORDER[nxt];
    renderGlassPanel(nv === 'fav' ? 'fav' : Number(nv));
    try { window.__talkGlassSwipe = { dir: dir, tab: nv, idx: nxt }; window.__talkGlassSwipes = (window.__talkGlassSwipes || 0) + 1; } catch (e0) {}
    return nv;
  }
  function openGlassPanel(which, byTap) {
    if (!glassPop) return;
    try { if (arcState.open) closeFolderArc(true); } catch (eArcG) {}
    glass.open = true;
    glassPop.hidden = false;
    renderGlassPanel(which);
    /* v802 — 유리 폴더가 펼쳐지는 동안 위 화면은 기본 높이(58%)로 펼친 채 유지(자동 말림 29% 금지) */
    try { ensureViewExpanded('glass'); if (!state.sizeLock && !state.pin) setMode('expanded'); } catch (eGx) {}
    syncHistory();   /* v803 — 유리 폴더/관리자 모달 열림 = 뒤로가기 1단계 */
    try { console.log('[talk] glass panel ' + (which === 'all' || which == null ? 'all' : which) + (byTap ? ' (tap)' : '')); } catch (eGp) {}
  }
  function closeGlassPanel(silent) {
    if (!glassPop) return;
    glass.open = false; glass.folder = null;
    try { if (favBtn) favBtn.classList.remove('is-on'); } catch (eFv1) {}   /* v813d — 내 모음 활성 불빛 해소 */
    if (glassPop.hidden) return;
    glassPop.hidden = true;
    if (!silent) { holdViewExpanded(); updateAuto(); syncHistory(); try { console.log('[talk] glass panel closed'); } catch (eGc) {} }
  }
  function glassTryAdmin(v) {
    v = String(v || '').replace(/\D/g, '');
    var inp = $('#admLockInput'), err = $('#admLockErr');
    if (v === ADMIN_PASS) {
      unlockAdmin();
      renderGlassPanel(4);
      setStatus('관리자 열림 · 4세트');
      try { window.__talkGlassAdminUnlocked = true; } catch (eGA) {}
      return true;
    }
    if (err) err.hidden = false;
    if (inp) { inp.value = ''; try { inp.focus(); } catch (eGA2) {} }
    return false;
  }
  function initGlassHome() {
    glassResolveFolders();
    renderGlassFolders();
    initPfDeck();
    /* v804 — 유리 폴더 아이콘은 아래 빨간 띠(#menuMarquee) 안에 있고, 클릭·멈춤·드래그는 initMarquee 가 받는다 */
    if (!glassPop) return;
    glassPop.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-gpclose]') || t.id === 'glassPopBd') { closeGlassPanel(); return; }
      var lk = t.closest('[data-glock]');
      if (lk) { lockAdmin(); renderGlassPanel(4); setStatus('관리자 다시 잠금'); return; }
      var tab = t.closest('[data-gtab]');
      if (tab) { var gv = tab.getAttribute('data-gtab'); renderGlassPanel(gv === 'fav' ? 'fav' : Number(gv)); return; }
      var rgadm = t.closest('[data-regadm]');
      if (rgadm) { closeGlassPanel(true); closeQuickPanels(true); openRegPanel('admin'); return; }
      var frm = t.closest('[data-favrm]');
      if (frm) { togglePfFav(frm.getAttribute('data-favrm')); return; }
      var frun = t.closest('[data-favrun]');
      if (frun) {
        var fit = PF_INDEX[frun.getAttribute('data-favrun')];
        if (!fit) return;
        halBatch++;
        try {
          closeGlassPanel(true);
          if (state.rec) stopRec('cancel');
          if (state.speaking) stopSpeak(false);
          noteActivity();
          runAction(fit.act, fit.label);
          updateAuto();
        } finally { halBatch--; }
        syncHistory();
        try { console.log('[talk] fav -> ' + fit.key + ' (' + fit.act + ')'); } catch (eGfr) {}
        return;
      }
      var item = t.closest('.tr-gitem');
      if (item) {
        var lb = item.getAttribute('data-gl');
        var it = GLASS_ITEM[lb]; if (!it) return;
        halBatch++;
        try {
          closeGlassPanel(true);
          if (state.rec) stopRec('cancel');
          if (state.speaking) stopSpeak(false);
          noteActivity();
          runAction(it[2], it[0]);
          updateAuto();
        } finally { halBatch--; }
        syncHistory();   /* v803 — 폴더 닫힘 + 새 화면 열림을 한 번에(깊이 유지) */
        try { console.log('[talk] glass -> ' + lb + ' (' + it[2] + ')'); } catch (eGi) {}
      }
    });
    /* v808 — 유리 폴더 탭 좌우 스와이프(50px+ · 세로보다 가로가 클 때만 · 입력칸·가로 스크롤 표 제외) */
    (function () {
      var gsw = { x: 0, y: 0, ok: false };
      function glassSwipeExcluded(tg) {
        if (!tg || !tg.closest) return true;
        if (tg.closest('input, textarea, select, [contenteditable]')) return true;
        var el = tg;
        while (el && el !== glassPop && el.nodeType === 1) {
          var cs = null; try { cs = getComputedStyle(el); } catch (eCs) {}
          if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
          el = el.parentElement;
        }
        return false;
      }
      glassPop.addEventListener('touchstart', function (e) {
        if (!glass.open || !e.touches || e.touches.length !== 1) { gsw.ok = false; return; }
        if (glassSwipeExcluded(e.target)) { gsw.ok = false; return; }
        gsw.x = e.touches[0].clientX; gsw.y = e.touches[0].clientY; gsw.ok = true;
      }, { passive: true });
      glassPop.addEventListener('touchend', function (e) {
        if (!gsw.ok) return; gsw.ok = false;
        var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
        var dx = tt.clientX - gsw.x, dy = tt.clientY - gsw.y;
        if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
        glassGoTab(dx < 0 ? 'left' : 'right');
      }, { passive: true });
      glassPop.addEventListener('touchcancel', function () { gsw.ok = false; }, { passive: true });
    })();
    glassPop.addEventListener('submit', function (e) {
      if (!e.target || e.target.id !== 'admLockForm') return;
      e.preventDefault();
      var inp = $('#admLockInput');
      glassTryAdmin(inp ? inp.value : '');
    });
    glassPop.addEventListener('input', function (e) {
      var inp = e.target;
      if (!inp || inp.id !== 'admLockInput') return;
      var err = $('#admLockErr'); if (err) err.hidden = true;
      var v = String(inp.value || '').replace(/\D/g, '');
      if (v !== inp.value) { try { inp.value = v; } catch (eI0) {} }
      if (v.length === 4) glassTryAdmin(v);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && glass.open) closeGlassPanel();
    });
  }

  /* v803 — 말로: “만능 카메라 열어줘” · “사진 찍어줘” → talk.html 만능 카메라 오버레이 (세부 메뉴는 본 앱 카메라로 양보) */
  function matchCamTalkCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(번역|스캔|첨부|갤러리|명함|등록증|번호판\s*읽|계기판|타이어|유가|부품\s*가격|4컷|사고\s*부위|차량\s*특장|손글씨)/.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    if (/^(만능)?카메라(를|좀|한번|한번만)?(열어|열어줘|열어주세요|열어봐|켜|켜줘|켜주세요|보여|보여줘|보여주세요|실행|찍어|찍어줘|찍어주세요)$/.test(t)) return { kind: 'open' };
    if (/^(사진|현장사진|사진기)(를|좀|한번|한번만)?(찍어|찍어줘|찍어주세요|찍어봐|찍자|촬영해|촬영해줘|촬영|켜|켜줘|열어|열어줘)$/.test(t)) return { kind: 'open' };
    if (/^(만능카메라|카메라|사진찍기|사진찍어)$/.test(t)) return { kind: 'open' };
    return null;
  }

  /* v802 — “전체 메뉴 보여줘” · “유리 폴더 보여줘” · “메뉴 보여줘” → 유리 폴더/아이콘 화면 */
  function matchGlassMenuCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|요금표|까지|본\s*앱|지도|경로|전화|문자|노래방|카메라)/i.test(s)) return null;
    if (/(글씨|글자|폰트|화면|창|닫|지워|지우|삭제|비워|초기화|원래|늘려|줄여|키워|접어|꺼|켜\s*줘)/.test(s) && !/(전체\s*메뉴|유리\s*폴더|메뉴판|메뉴\s*한눈|한눈에\s*보기)/.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    if (/^(전체메뉴|메뉴전체|모든메뉴|메뉴모음|앱전체|전체아이콘|아이콘전체|유리폴더|폴더|내바탕|메뉴판|메뉴)(를|을|좀|다|모두|전부|한번|한눈에)?(보여|보여줘|보여주세요|보여줘라|열어|열어줘|열어주세요|켜|켜줘|봐|봐줘|펼쳐|펼쳐줘|펼쳐주세요|다)?$/.test(t)) return { kind: 'glassmenu' };
    if (/^(전체메뉴|모든메뉴|메뉴전체|앱전체|전체아이콘|아이콘전체|유리폴더|메뉴판|메뉴한눈에|한눈에보기|메뉴한눈에보기)/.test(t) && /(보여|열어|켜|봐|펼쳐|줘|다|전체|보기)/.test(t) && t.length <= 24) return { kind: 'glassmenu' };
    return null;
  }

  /* ── 본 앱 화면 연결: 톡방 위 화면을 본 앱(main iframe)으로 바꾸고 해당 기능을 부른다 ── */
  function openFullApp(spec, label) {
    spec = spec || {}; label = label || '본 앱 화면';
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    if (state.view !== 'main') openView('main', { raw: '' });
    var tk = showLoading('본 앱에서 ' + label + ' 여는 중이에요...', 300);
    var t0 = Date.now(), done = false;
    function finish(ok) {
      if (done) return; done = true;
      hideLoading(tk);
      try { if (ok) window.__talkFullOk = label; else window.__talkFullFail = label; } catch (e0) {}
      if (!ok) { setStatus('본 앱 화면을 찾지 못했어요'); addBubble('sys', label + ' 화면을 본 앱에서 찾지 못했어요. 잠시 뒤 다시 눌러 주세요.'); }
    }
    function tryRun() {
      if (done) return;
      var w = null; try { w = mainFrame.contentWindow; } catch (e1) {}
      var ok = false;
      if (w) {
        try {
          if (spec.key) {
            if (typeof w.rkMenuRunKey === 'function') ok = !!w.rkMenuRunKey(spec.key, FULL_SRC[spec.key] || 'gate');
          } else if (spec.adm) {
            if (typeof w.openAdminSheet === 'function') { try { w.openAdminSheet(); ok = true; } catch (eAs) {} }
            if (typeof w.admTab === 'function') { try { w.admTab(spec.adm); ok = true; } catch (eAt) {} }
            if (!ok && typeof w.rkMenuRunKey === 'function') ok = !!w.rkMenuRunKey('bill', 'gate');
          } else if (spec.tv) {
            if (typeof w.rkVsOpen === 'function') {
              w.rkVsOpen();
              var n = 0, tim = setInterval(function () {
                n++;
                var o = false;
                try { o = !!(w.rkTvOpen && w.rkTvOpen(spec.tv)); } catch (eTv) {}
                if (o || n > 12) clearInterval(tim);
              }, 250);
              ok = true;
            }
          } else if (spec.fn) {
            var f = w[spec.fn];
            if (typeof f === 'function') { var r = f.apply(w, spec.args || []); ok = (r !== false); }
          }
        } catch (e2) { ok = false; }
      }
      if (ok) { finish(true); return; }
      if (Date.now() - t0 > 15000) { finish(false); return; }
      setTimeout(tryRun, 300);
    }
    tryRun();
  }

  function openAllMenu(which) {
    /* v802 — 유리 폴더/아이콘 화면으로 연결: 'admin'(또는 4) → 🔒 관리자 폴더 · 숫자 → 그 폴더 · 그 외 → 전체 보기 */
    if (state.view !== 'home') openView('home', { raw: '' });
    var fi = null;
    if (which === 'admin' || which === ADMIN_CAT) fi = 4;
    else if (typeof which === 'number' && which >= 0 && which <= 4) fi = which;
    /* v802 — “전체 메뉴 보여줘” 로 열 때 화면이 접혀 있거나 너무 작으면 기본 크기로 되돌린다 */
    if (state.sizeLock === 'hide' || state.sizeLock === 'small') { try { applySize('normal'); } catch (eGa) {} }
    openGlassPanel(fi === null ? 'all' : fi);
  }
  function closeAllMenu() { closeGlassPanel(); }
  function runGlassItem(label) {
    var it = GLASS_ITEM[label]; if (!it) return false;
    closeGlassPanel(true);
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    runAction(it[2], it[0]);
    noteActivity(); updateAuto();
    return true;
  }
  function runAction(act, name) {
    /* v805 — 레키 AI 카드 톡 → 60초 v2 풀버전(소리 ON) 재생 */
    if (act === 'reel:ad') { openReelAd(); return; }
    /* v805 (P0) — 고객용 gate/fn/calc/box/docscan/tv 는 talk.html 직통 패널(0.1초) · 무거운 iframe 0 */
    if (act && act.indexOf('adm:') !== 0 && act.indexOf('view:') !== 0 && openDirectAction(act, name)) return;
    if (act.indexOf('view:') === 0) {
      var v = act.slice(5);
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      openViewFrom(v, 'right');
      try { if (v === 'cctv') openGenuineCctv(''); } catch (eGcA) {}   /* v809 — 도로 CCTV 카드·칩·아크 → 정품 4+1 실시간 CCTV */
      return;
    }
    if (act.indexOf('gate:') === 0) {
      var gk = act.slice(5);
      /* v803 — 만능 카메라(cam)는 talk.html 유리 카메라 오버레이로 */
      if (gk === 'cam' && openTalkCam()) return;
      openFullApp({ key: gk }, name); return;
    }
    if (act.indexOf('adm:') === 0) { openFullApp({ adm: act.slice(4) }, name); return; }
    if (act === 'calc') { openFullApp({ fn: 'rkDocCenter', args: ['calc'] }, name); return; }
    if (act === 'box') { openFullApp({ fn: 'rkDocCenter', args: ['box'] }, name); return; }
    if (act === 'docscan') { openFullApp({ fn: 'rkDocScan', args: ['note'] }, name); return; }
    if (act.indexOf('fn:') === 0) { openFullApp({ fn: act.slice(3), args: [] }, name); return; }
    if (act.indexOf('tv:') === 0) { openFullApp({ tv: act.slice(3) }, name); return; }
  }

  /* ══ 13. v801q — ① 포개기 스택(+× 닫기·메인으로 끌어오기) ② 좌우 끝 꾹 넘기기·말로 넘기기
     ③ 옅은 빨간 테두리 전체 메뉴 조합 마퀴 띠 ④ 우측 벽면 볼륨·음소거 바 ⑤ 🤫 쉿 자막 모드 ══ */

  /* ── ① 포개기 스택: 닫기 · 메인으로 끌어오기 ─────────────────────── */
  function closeCardByKey(key) {
    key = String(key || '');
    var wasCur = (key === state.view);
    var si = state.stack.indexOf(key);
    var inStack = si >= 0;
    if (inStack) state.stack.splice(si, 1);
    if (state.leftSlot === key) state.leftSlot = 'guide';
    if (state.rightSlot === key) state.rightSlot = null;
    /* 스택에 없던 ‘우측 기본 연관’ 화면을 닫으면 그 칸을 비워 둔다 */
    if (!inStack && key && key === (DEFAULT_RIGHT[state.view] || '')) state.rightSlot = 'none';
    var remaining = state.stack.length;
    var res = { key: key, wasCur: wasCur, remaining: remaining, home: false, centered: null, tidy: false };
    if (remaining === 0) {
      /* 마지막 창을 닫음 → 처음 화면으로 */
      state.pane = 'center';
      state.leftSlot = 'guide'; state.rightSlot = null;
      openView('home');
      res.home = true;
      return res;
    }
    if (wasCur) {
      /* 닫은 창이 가운데에 있던 창 → 남은 이웃 창을 가운데로 */
      var nx = state.stack[Math.min(Math.max(si, 0), remaining - 1)];
      openView(nx, { raw: '' });
      res.centered = nx;
    }
    if (remaining === 1) {
      /* v801q — 1칸만 남으면 자동으로 정중앙 메인 1화면으로 깔끔히 정리 */
      if (state.view !== state.stack[0]) openView(state.stack[0], { raw: '' });
      state.pane = 'center';
      root.setAttribute('data-pane', 'center');
      state.leftSlot = 'guide';
      if (DEFAULT_RIGHT[state.view] === key) state.rightSlot = 'none';
      else state.rightSlot = null;
      res.tidy = true;
      res.centered = state.stack[0];
    } else if (state.pane !== 'center') {
      if (state.pane === 'left') renderGuide(); else renderRight();
    }
    state.stackIdx = state.stack.indexOf(state.view);
    state.centerSlot = state.view;
    renderSlots();
    noteActivity(); updateAuto();
    try { console.log('[talk] close ' + key + ' → stack [' + state.stack.join(',') + '] view=' + state.view + ' pane=' + state.pane); } catch (eCl) {}
    return res;
  }
  function applyCardClose(side) {
    var key = null;
    if (side === 'left') key = resolveLeftKey();
    else if (side === 'right') key = resolveRightKey();
    else if (state.pane === 'left') key = resolveLeftKey();
    else if (state.pane === 'right') key = resolveRightKey();
    else key = state.view;
    /* 가이드/연관 안내(rel:)·빈 칸은 닫을 카드가 없음 → 옆 칸에 있으면 가운데로 복귀 */
    if (!key || key === 'guide' || key === 'none' || String(key).indexOf('rel:') === 0 || !isSlotView(key)) {
      if (state.pane !== 'center') { showPane('center'); return { key: null, none: true, back: true, remaining: state.stack.length }; }
      return { key: null, none: true, remaining: state.stack.length };
    }
    return closeCardByKey(key);
  }
  function closeReplyText(res) {
    if (!res) return '네!';
    if (res.none) return res.back ? '네, 가운데 화면으로 돌아왔어요.' : '닫을 창이 없어요.';
    var nm = slotLabel(res.key);
    if (res.home) return '네, ' + nm + ' 창을 닫았어요. 열려 있던 창이 없어 처음 화면으로 돌아왔어요.';
    if (res.tidy) return '네, ' + nm + ' 창을 닫았어요. 이제 ' + slotLabel(res.centered || res.key) + ' 한 창만 남아 정중앙 메인으로 정리했어요.';
    if (res.wasCur) return '네, ' + nm + ' 창을 닫았어요. ' + slotLabel(res.centered || '') + ' 창을 가운데로 가져왔어요.';
    return '네, ' + nm + ' 창을 닫았어요.';
  }
  function matchCardCloseCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(끌어|가져|메인으로|가운데로|중앙으로)/.test(s.replace(/\s+/g, ''))) return null;
    if (!/(닫|버려|버리|치워|치우|없애|지워|지우|빼|제거|꺼)/.test(s.replace(/\s+/g, ''))) return null;
    if (/(오른쪽|오른편|우측|우편)\s*(창|화면|카드|거|것|칸|쪽|탭)?.*(닫|버리|버려|치우|치워|없애|지워|지우|빼|제거|꺼)/.test(s)) return { kind: 'close', side: 'right' };
    if (/(왼쪽|왼편|좌측|좌편)\s*(창|화면|카드|거|것|칸|쪽|탭)?.*(닫|버리|버려|치우|치워|없애|지워|지우|빼|제거|꺼)/.test(s)) return { kind: 'close', side: 'left' };
    var t = s.replace(/\s+/g, '');
    if (/^(이|그|저|요|이거|이것|현재|지금)(창|화면|카드|거|것|탭)?(을|를|좀|그냥|다|하나)?(닫아|닫|버려|버리|치워|치우|없애|지워|지우|빼|제거|꺼)(줘|줘요|주세요|봐|버려|줘라)?$/.test(t)) return { kind: 'close', side: 'center' };
    if (/^(창|카드)(을|를|좀|그냥|다|하나)?(닫아|닫|버려|버리|치워|치우|없애|지워|지우|빼|제거|꺼)(줘|줘요|주세요|봐|버려|줘라)?$/.test(t)) return { kind: 'close', side: 'center' };
    if (/(창|카드).{0,3}(닫|버려|치워|없애|지워|빼)/.test(t) && t.length <= 16) return { kind: 'close', side: 'center' };
    return null;
  }

  function matchPullCenterCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(닫|버려|치워|없애|지워)/.test(t)) return null;
    var hasCenter = /(메인|가운데|중앙|정중앙|센터)/.test(t);
    if (!hasCenter) return null;
    var verb = /(끌어|끌고|끌|당겨|당기|가져|가져와|올려|올리|옮겨|옮기|보내|집어|데려|넘겨)/.test(t);
    var side = null;
    if (/(오른쪽|오른편|우측|우편)/.test(t)) side = 'right';
    else if (/(왼쪽|왼편|좌측|좌편)/.test(t)) side = 'left';
    if (!verb && !side) return null;
    if (t.length > 30) return null;
    return { kind: 'pull', side: side };
  }
  function applyPullCenter(side) {
    var from = null, key = null;
    if (state.pane === 'left' || state.pane === 'right') {
      from = (side && side !== state.pane) ? side : state.pane;
      key = from === 'left' ? resolveLeftKey() : resolveRightKey();
    } else {
      from = side || 'right';
      key = from === 'left' ? resolveLeftKey() : resolveRightKey();
      if (!isSlotView(key)) {
        var other = from === 'left' ? 'right' : 'left';
        var k2 = other === 'left' ? resolveLeftKey() : resolveRightKey();
        if (isSlotView(k2)) { key = k2; from = other; }
      }
    }
    if (key === 'guide') return { ok: false, reason: 'guide', side: from, remaining: state.stack.length };
    if (!key || key === 'none') return { ok: false, reason: 'none', side: from, remaining: state.stack.length };
    if (String(key).indexOf('rel:') === 0) return { ok: false, reason: 'rel', side: from, key: key, remaining: state.stack.length };
    if (!isSlotView(key)) return { ok: false, reason: 'none', side: from, remaining: state.stack.length };
    if (state.view === key && state.pane === 'center') return { ok: true, already: true, view: key, side: from, remaining: state.stack.length };
    /* 스택에 없으면 포개어 넣고, 정중앙 메인 자리(state.centerSlot)로 끌어온다 */
    if (state.stack.indexOf(key) < 0) state.stack.push(key);
    openView(key, { raw: '' });
    state.centerSlot = key;
    state.stackIdx = state.stack.indexOf(key);
    state.pane = 'center';
    root.setAttribute('data-pane', 'center');
    renderSlots();
    noteActivity(); updateAuto();
    try { console.log('[talk] pull ' + key + ' from ' + from + ' -> centerSlot=' + state.centerSlot); } catch (ePl) {}
    return { ok: true, view: key, side: from, remaining: state.stack.length, already: false };
  }
  function pullReplyText(res) {
    if (!res) return '네!';
    if (res.ok && !res.already) return '네, 방금 보시던 화면을 정중앙 메인으로 끌어왔어요!';
    if (res.ok && res.already) return '지금 보고 있는 화면이 이미 정중앙 메인이에요.';
    if (res.reason === 'guide') return '사용법 안내 카드는 메인으로 끌어올 화면이 아니에요. “오른쪽”·“왼쪽”이라고 하면 옆 칸 화면 카드를 꺼내 드려요.';
    if (res.reason === 'rel') return '그 칸은 연관 화면 안내예요. 안의 버튼으로 열거나 “표준 요금표 보여줘”처럼 말해 주세요.';
    return '끌어올 화면이 없어요. “오른쪽”·“왼쪽”이라고 해서 옆 칸 화면 카드를 먼저 꺼내 주세요.';
  }

  /* ── ② 말로 좌우 순환: “오른쪽”·“오른쪽 화면”·“우측”·“다음 화면” / “왼쪽”·“좌측”·“이전 화면” ── */
  function matchCycleCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(닫|버려|치워|메인|가운데|중앙|준비|넣어|깔아|띄워|올려|틀어|검색|찾아|까지|cctv|씨씨티브이|유튜브|유투브|네이버|요금표|요금|지도|노래방|카메라|전체|늘려|줄여|원래)/i.test(s)) return null;
    var tail = '(화면|창|칸|카드|쪽|거|것|페이지|탭)?(으로|로|에|쪽)?(가|보여줘|보여|넘겨줘|넘겨|전환해|전환|이동해|이동|해줘|해봐|해|줘요|주세요|줘|봐|열어줘|열어|줄래|볼래|움직여|밀어줘|밀어)?';
    if (new RegExp('^(오른쪽|오른편|우측|우편|다음)' + tail + '$').test(t)) return { kind: 'cycle', dir: 'right' };
    if (new RegExp('^(왼쪽|왼편|좌측|좌편|이전|앞)' + tail + '$').test(t)) return { kind: 'cycle', dir: 'left' };
    return null;
  }
  function applyCycle(dir) {
    var w = ringStep(dir);
    var key = w === 'left' ? resolveLeftKey() : (w === 'right' ? resolveRightKey() : state.view);
    return { dir: dir, pane: w, view: state.view, key: key, remaining: state.stack.length };
  }
  function cycleReplyText(res) {
    if (!res) return '네!';
    if (res.pane === 'center') return '네, 가운데 화면으로 돌아왔어요. ' + slotLabel(state.view) + ' 메인이에요.';
    var k = res.key;
    var sideKo = res.pane === 'left' ? '왼쪽' : '오른쪽';
    if (k === 'guide') return '네, ' + sideKo + ' 칸은 사용법 안내예요.';
    if (k && String(k).indexOf('rel:') === 0) return '네, ' + sideKo + ' 칸은 ' + slotLabel(k) + ' 연관 안내예요.';
    return '네, ' + sideKo + ' 칸에 ' + slotLabel(k) + ' 카드예요. 메인으로 올리려면 “메인 화면으로 끌어줘”라고 말해 주세요.';
  }

  /* ── ⑤ 🤫 쉿 자막 모드 · 음악 정지 ─────────────────────────────────── */
  function isYoutubeLoaded() {
    return !!(ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1' && !ytFrame.hidden);
  }
  var lastMainMediaCheck = 0, mainMediaPlayingCache = false;
  function isMainMediaPlaying() {
    var t = Date.now();
    if (t - lastMainMediaCheck < 800) return mainMediaPlayingCache;
    lastMainMediaCheck = t;
    mainMediaPlayingCache = false;
    try {
      var d = mainFrame && mainFrame.contentDocument;
      if (d) {
        mainMediaPlayingCache = $$('video,audio', d).some(function (m) { return !m.paused && !m.ended && !m.muted && (m.volume || 1) > 0; });
      }
    } catch (eMm) {}
    return mainMediaPlayingCache;
  }
  function isMusicPlaying() {
    if (isYoutubeLoaded() || isMainMediaPlaying()) return true;
    /* v804 — 멀티 모니터 타일(유튜브 · 뉴스 · 영상)이 소리 재생 중이면 음악 재생으로 본다(쉿 모드) */
    try { if (mmPlaying()) return true; } catch (eMp) {}
    return false;
  }
  function matchStopMusicCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    /* v804 (steering) — “소리 꺼 줘 · 음소거 · 볼륨 0” 은 음악 정지가 아니라 볼륨 0% (matchVolumeCmd) 몫 */
    if (/(볼륨|음량|음소거|무음)/.test(s)) return null;
    if (/(음악|노래|유튜브|유투브|영상|미디어)/i.test(s) && /(꺼|끄|꺼줘|꺼버려|정지|멈춰|멈춰줘|멈춤|스톱|중지|그만)/.test(s)) return { kind: 'stopmusic' };
    if (/^\s*(소리|음악)?\s*(꺼|끄|꺼줘|정지|멈춰)(\s*줘)?\s*$/.test(s) && !/소리|볼륨|음량/.test(s)) return { kind: 'stopmusic' };
    return null;
  }
  function stopMusic() {
    try {
      if (ytFrame) {
        try { ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch (eS1) {}
        try { ytFrame.src = 'about:blank'; } catch (eS2) {}
        ytFrame.setAttribute('data-blank', '1');
        ytFrame.hidden = true;
        ytFrame.removeAttribute('data-vid');
      }
      /* v811 — 2분할 두 번째 칸도 함께 정지·숨김 */
      if (ytFrame2) {
        try { ytFramePost(ytFrame2, 'pauseVideo', []); } catch (eS2c) {}
        try { ytFrame2.src = 'about:blank'; } catch (eS2d) {}
        ytFrame2.setAttribute('data-blank', '1'); ytFrame2.hidden = true; ytFrame2.removeAttribute('data-vid');
      }
    } catch (eS3) {}
    try {
      var d = mainFrame && mainFrame.contentDocument;
      if (d) $$('video,audio', d).forEach(function (m) { try { if (!m.paused) m.pause(); } catch (eS4) {} });
    } catch (eS5) {}
    /* v810 — 음악이 멈추면 연속 대화 음악 잠금 해제 → 핸즈프리 자동 듣기 재개 */
    try { setTimeout(function () { try { unlockContinuousIfMediaStopped('stop-music'); } catch (eS6) {} }, 180); } catch (eS7) {}
    exitShush('stop');
  }
  function showShushCaption(text) {
    if (!shushCap || !shushCapText) return;
    shushCapText.textContent = String(text || '');
    shushCap.hidden = false;
    shushCap.classList.remove('out');
    clearTimeout(showShushCaption._t);
    clearTimeout(showShushCaption._h);
    showShushCaption._t = setTimeout(function () {
      shushCap.classList.add('out');
      showShushCaption._h = setTimeout(function () { shushCap.hidden = true; }, 320);
    }, Math.min(5200, Math.max(2400, String(text || '').length * 62)));
  }
  function enterShush(text) {
    state.shush = true;
    state.voiceForce = false;
    updateShushUI();
    showShushCaption(text);
    setStatus('🤫 조용히 글씨로만 답해요');
    try { console.log('[talk] shush on'); } catch (eSh) {}
  }
  function exitShush(reason) {
    if (!state.shush && !root.classList.contains('is-shush')) return;
    state.shush = false; state.voiceForce = false;
    clearTimeout(showShushCaption._t); clearTimeout(showShushCaption._h);
    if (shushCap) { shushCap.classList.add('out'); shushCap.hidden = true; }
    updateShushUI();
    setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '준비됐어요 · 말씀해 보세요');
    try { console.log('[talk] shush off (' + reason + ')'); } catch (eSh2) {}
  }

  /* ── ④ 우측 벽면 볼륨·음소거 바 ────────────────────────────────────── */
  function renderVol() {
    var p = Math.round(state.vol * 100);
    var eff = state.muted ? 0 : p;
    if (volFill) volFill.style.height = eff + '%';   /* v814b — 음소거 = 0% 게이지 */
    if (volKnob) volKnob.style.bottom = 'calc(' + eff + '% - 5px)';
    if (volTrack) volTrack.setAttribute('aria-valuenow', String(eff));
    if (volMute) {
      volMute.textContent = eff === 0 ? '🔇' : (p < 50 ? '🔉' : '🔊');
      volMute.classList.toggle('on', state.muted || eff === 0);
      volMute.setAttribute('aria-pressed', (state.muted || eff === 0) ? 'true' : 'false');
      volMute.setAttribute('aria-label', state.muted ? '음소거 해제' : '음소거');
      volMute.title = state.muted ? '음소거 해제' : '음소거';
    }
    if (volVoice) {
      volVoice.textContent = state.voiceForce ? '🔊' : '🤫';
      volVoice.classList.toggle('on', !!state.voiceForce);
      volVoice.setAttribute('aria-pressed', state.voiceForce ? 'true' : 'false');
      volVoice.title = state.voiceForce ? '쉿 모드로 돌아가기(자막만)' : '소리 낭독 강제 켜기';
      volVoice.setAttribute('aria-label', volVoice.title);
    }
    root.classList.toggle('is-muted', !!state.muted);
    root.classList.toggle('is-voice-force', !!state.voiceForce);
    /* v807c — 스피커 파장 아이콘 상태(음소거면 파장 정지·회색) */
    if (volBar) volBar.setAttribute('data-vol', eff === 0 ? 'mute' : (p < 50 ? 'low' : 'high'));
    if (volFab) {
      volFab.setAttribute('aria-label', state.muted || eff === 0 ? '소리 조절 — 음소거됨' : ('소리 조절 ' + p + '%'));
      volFab.title = '소리 조절 ' + p + '%' + ((state.muted || eff === 0) ? ' (음소거)' : '');
    }
    /* v814b ④ — 우측 벽 밀착 초슬림 통합 막대 세로 볼륨 게이지: 실제 들리는 볼륨(eff · 음소거=0%) 1:1 */
    try {
      var gEl = document.getElementById('musicBarGauge'), gFill = document.getElementById('musicBarFill'), gKnob = document.getElementById('musicBarKnob');
      if (gFill) gFill.style.height = eff + '%';
      if (gKnob) gKnob.style.bottom = 'calc(' + eff + '% - 5px)';
      if (gEl) {
        gEl.setAttribute('aria-valuenow', String(eff));
        gEl.setAttribute('aria-valuetext', eff + '%' + (state.muted ? ' 음소거' : ''));
        gEl.setAttribute('data-vol', eff === 0 ? 'mute' : (eff < 50 ? 'low' : 'high'));
      }
      try { window.__talkVolState = { pct: p, eff: eff, vol: state.vol, muted: !!state.muted }; } catch (eVs0) {}
    } catch (eGauge0) {}
    /* v811b — 우측 슬림 통합 막대 [🔊/🔇] 도 같은 음소거 상태 1:1 동기화 */
    try {
      var mbv = document.getElementById('musicBarVol');
      if (mbv) {
        var dead = !!(state.muted || eff === 0);
        mbv.textContent = dead ? '🔇' : '🔊';
        mbv.classList.toggle('is-muted', dead);
        mbv.setAttribute('aria-label', state.muted ? '음소거 해제' : '음소거');
        mbv.setAttribute('aria-pressed', dead ? 'true' : 'false');
        mbv.title = state.muted ? '음소거 해제' : '음소거';
      }
    } catch (eMbv0) {}
  }
  function updateShushUI() {
    var on = !!state.shush;
    root.classList.toggle('is-shush', on);
    if (shushBadge) shushBadge.hidden = !on;
    if (volVoice) volVoice.hidden = true;   /* v804 (steering) — 음악·영상 재생 중에는 소리 낭독(force) 없음: 🤫 자막만 */
    if (shushCap) shushCap.classList.toggle('is-voice', !!state.voiceForce);
    renderVol();
  }
  function applyVolume() {
    try { if (audioEl) audioEl.volume = state.muted ? 0 : state.vol; } catch (eV1) {}
    /* v807g ④ — 레키 60초 영상(#reelVideo) 볼륨·음소거 동기화 (그동안 여기만 빠져서 볼륨 조절이 먹통이었음) */
    try {
      if (reelVideo) {
        reelVideo.volume = state.muted ? 0 : Math.max(0, Math.min(1, state.vol));
        reelVideo.muted = !!state.muted;
      }
    } catch (eVr0) {}
    try {
      if (ytState.split) {
        /* v811 — 2분할: 활성 1칸만 소리 ON, 나머지 자동 음소거(볼륨·음소거 변경도 두 칸에 반영) */
        try { ytSplitApplySound(); } catch (eSp0) {}
      } else if (ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1') {
        ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: state.muted ? 'mute' : 'unMute', args: [] }), '*');
        ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [Math.round((state.muted ? 0 : state.vol) * 100)] }), '*');
      }
    } catch (eV2) {}
    try {
      var d = mainFrame && mainFrame.contentDocument;
      if (d) $$('video,audio', d).forEach(function (m) { try { m.volume = state.muted ? 0 : state.vol; } catch (eV3) {} });
    } catch (eV4) {}
    try { if (state.view === 'multi') mmApplyAudio(); } catch (eV5) {}
    renderVol();
  }
  function setVol(v) {
    state.vol = Math.max(0, Math.min(1, Number(v)));
    if (state.vol > 0 && state.muted) state.muted = false;
    /* v804 (steering) — 음악·영상 재생 중에는 볼륨을 만져도 소리 낭독(force)을 켜지 않는다: 🤫 조용히 글씨로만 답해요 */
    if (state.shush) state.voiceForce = false;
    applyVolume();
  }
  function setMuted(on) {
    state.muted = !!on;
    state.voiceForce = false;   /* v804 — 쉿 모드에서는 음소거 해제로도 TTS 를 켜지 않는다 */
    applyVolume();
  }
  function toggleVoiceForce() {
    /* v804 (steering) — 음악·영상 재생 중에는 TTS 를 절대 내보내지 않는다(🤫 자막만) */
    if (state.shush || isMusicPlaying()) {
      state.voiceForce = false;
      renderVol();
      setStatus('🤫 조용히 글씨로만 답해요');
      try { console.log('[talk] voiceForce blocked (shush/music)'); } catch (eTvf0) {}
      return;
    }
    state.voiceForce = !state.voiceForce;
    renderVol();
    try { console.log('[talk] voiceForce ' + state.voiceForce); } catch (eTvf) {}
  }

  /* ══ v804 (steering) — 볼륨 단계 조절: 대(100%) → 중(45%) → 소(12% · 아주 미세) → 0%(무음) ══
     · “소리 줄여 줘”: 100 → 45 → 12 → 0    · “소리 키워 줘”: 0 → 12 → 45 → 100
     · “아주 작게 / 소리로만 살짝” → 즉시 12%  · “소리 꺼 줘 / 음소거” → 즉시 0%
     · 우측 슬림 볼륨 바 슬라이더(applyVolume → renderVol · 유튜브·본 앱·멀티 타일)와 1:1 동기화 */
  var VOL_STEPS = [1, 0.45, 0.12, 0];
  function matchVolumeCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(글씨|글자|폰트)/.test(t)) return null;
    if (/(화면|창|앱)(을|를|이|가)?(크게|작게|줄여|키워|줄이|키우|늘려|넓혀|낮춰)/.test(t)) return null;   /* 화면 크기 명령은 양보 */
    if (/^(음소거|무음)(해줘|해|로|해줘요|요)?$/.test(t) || /(소리|볼륨|음량|음소거|무음).{0,4}(꺼|끄|꺼줘|끄어|꺼봐|제로|0|영으로|죽여|꺼버려)/.test(t)) return { kind: 'vol', action: 'mute' };
    if (/(아주|엄청|되게|매우|최대로)\s*(작게|조용히|조용하게|살짝)/.test(t) || /소리로만|살짝만|미세하게|아주미세|아주살짝|아주작게/.test(t)) return { kind: 'vol', action: 'tiny' };
    if (/(소리|볼륨|음량|음악|영상|유튜브).{0,4}(최대|맥스|풀로|가득|제일크게)/.test(t)) return { kind: 'vol', action: 'max' };
    if (/(소리|볼륨|음량|음악|영상|유튜브).{0,5}(줄여|줄이|작게|낮춰|낮추|내려|내리|다운)/.test(t)) return { kind: 'vol', action: 'down' };
    if (/(소리|볼륨|음량|음악|영상|유튜브).{0,5}(키워|키우|크게|올려|올리|높여|높이|업)/.test(t)) return { kind: 'vol', action: 'up' };
    return null;
  }
  function volumeStepDown(cur) {
    if (cur > 0.6) return 0.45;    /* 100% → 45%(중) */
    if (cur > 0.2) return 0.12;    /* 45%  → 12%(소 · 아주 미세하게) */
    return 0;                      /* 12%  → 0%(무음) */
  }
  function volumeStepUp(cur) {
    if (cur < 0.05) return 0.12;   /* 0%   → 12% */
    if (cur < 0.3) return 0.45;    /* 12%  → 45%(중) */
    return 1;                      /* 45%  → 100% */
  }
  function applyVolumeCmd(cmd) {
    if (!cmd) return null;
    var cur = state.muted ? 0 : state.vol;
    var next = cur, act = cmd.action;
    if (act === 'mute') next = 0;
    else if (act === 'max') next = 1;
    else if (act === 'tiny') next = 0.12;
    else if (act === 'down') next = volumeStepDown(cur);
    else if (act === 'up') next = volumeStepUp(cur);
    if (next <= 0) { state.vol = 0; state.muted = true; }
    else { state.vol = next; state.muted = false; }
    if (state.shush) state.voiceForce = false;
    applyVolume();   /* 우측 슬림 볼륨 바 + 유튜브·본 앱·멀티 타일 + TTS 1:1 동기화 */
    var pct = next <= 0 ? 0 : Math.round(next * 100);
    var reply;
    if (pct === 0) reply = '네! 소리를 껐어요(0%).';
    else if (pct >= 100) reply = '네! 소리를 최대(100%)로 키웠어요.';
    else if (pct <= 12) reply = '네! 소리를 아주 작게(' + pct + '%)로 맞췄어요.';
    else reply = '네! 소리를 중간(' + pct + '%)' + (act === 'up' ? '으로 키웠어요' : '으로 줄였어요') + '.';
    try { window.__talkVol = { pct: pct, vol: state.vol, muted: state.muted, action: act }; } catch (eV) {}
    try { console.log('[talk] volume -> ' + pct + '% (' + act + ')'); } catch (eV2) {}
    return { action: act, pct: pct, reply: reply };
  }

  /* ══ v807c ③ — 스피커 파장 아이콘 톡 → 세로 슬라이더 펼침 · 터치 멈춘 뒤 2.8초 자동 접힘 ══
     · 소리 나는 화면(유튜브 · 60초 영상 · 홍보 영상 · TV · 라디오 · 노래방 · 숏폼 · 멀티 · 본 앱)에서만 표시
     · 소리 없는 화면(홈 포트폴리오 · 경로 지도 · 표준 요금표 · 구난동의서 · 계산서 · CCTV · 네이버)은 통째로 숨김 */
  var volUi = { open: false, hideT: 0 };
  var VOL_AUTO_HIDE_MS = 2800;
  function volAllowedView(v) {
    /* v807g — 일상대화 무대·문서 스캔은 소리 없는 화면 → 볼륨 아이콘 숨김 */
    /* v813b — 멀티 모니터 화면의 둥둥 뜨는 회색 스피커 동그라미(#volFab) 완전 삭제(각 칸 개별 스피커·입력칸 타건음 토글로 중복 · 겹침 0) */
    return !(v === 'home' || v === 'route' || v === 'fee' || v === 'docset' || v === 'cctv' || v === 'naver' || v === 'daily' || v === 'docscan' || v === 'multi');
  }
  function touchVolAuto(ms) {
    clearTimeout(volUi.hideT); volUi.hideT = 0;
    if (!volUi.open) return;
    volUi.hideT = setTimeout(function () { volUi.hideT = 0; setVolOpen(false); }, (typeof ms === 'number' ? ms : VOL_AUTO_HIDE_MS));
  }
  function setVolOpen(on) {
    on = !!on;
    if (volUi.open === on) { if (on) touchVolAuto(); return; }
    volUi.open = on;
    if (volBar) { volBar.setAttribute('data-open', on ? '1' : '0'); volBar.classList.toggle('is-open', on); }
    if (volFab) volFab.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) touchVolAuto(); else { clearTimeout(volUi.hideT); volUi.hideT = 0; }
    try { window.__talkVolOpen = on; } catch (e0) {}
  }
  function initVolBar() {
    renderVol();
    if (!volBar) return;
    if (volFab) volFab.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      setVolOpen(!volUi.open);
    });
    if (volMute) volMute.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setMuted(!state.muted); touchVolAuto(); });
    if (volVoice) volVoice.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleVoiceForce(); touchVolAuto(); });
    if (volTrack) {
      var dragV = false;
      var fromY = function (cy) {
        var r = volTrack.getBoundingClientRect();
        var f = 1 - (cy - r.top) / Math.max(1, r.height);
        return Math.max(0, Math.min(1, f));
      };
      volTrack.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        dragV = true;
        clearTimeout(volUi.hideT); volUi.hideT = 0;
        try { volTrack.setPointerCapture(e.pointerId); } catch (e0) {}
        setVol(fromY(e.clientY));
      });
      volTrack.addEventListener('pointermove', function (e) { if (!dragV) return; e.preventDefault(); setVol(fromY(e.clientY)); });
      var endV = function (e) { dragV = false; try { volTrack.releasePointerCapture(e.pointerId); } catch (e0) {} touchVolAuto(); };
      volTrack.addEventListener('pointerup', endV);
      volTrack.addEventListener('pointercancel', endV);
      volTrack.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setVol(state.vol + 0.05); touchVolAuto(); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setVol(state.vol - 0.05); touchVolAuto(); }
        else if (e.key === 'Home') { e.preventDefault(); setVol(0); touchVolAuto(); }
        else if (e.key === 'End') { e.preventDefault(); setVol(1); touchVolAuto(); }
      });
    }
    try { syncVolBar(); } catch (e1) {}
    try { initMusicGauge(); } catch (eMg0) {}
  }

  /* ══ v814b ④ — 우측 벽 밀착 초슬림 통합 막대(26~28px) 세로 볼륨 게이지 │ 실제 터치·드래그 0~100% ══
     · pointerdown/pointermove (touch-action:none) 위아래 끌기 → setVol(0~1) 실시간 · 시안/파랑 불빛 게이지로 채움
     · 🔊 음소거 탭 → 0% / 다시 탭 → 이전 볼륨 복원 · 음소거 중 드래그하면 즉시 해제하고 그 볼륨으로 */
  var mbGaugeDrag = { on: false };
  function mbGaugeFrac(cy) {
    var g = document.getElementById('musicBarGauge');
    if (!g) return 0;
    var r = g.getBoundingClientRect();
    var f = 1 - (cy - r.top) / Math.max(1, r.height);
    return Math.max(0, Math.min(1, f));
  }
  function initMusicGauge() {
    var g = document.getElementById('musicBarGauge');
    if (!g || g.__rkBound) return;
    g.__rkBound = 1;
    g.addEventListener('pointerdown', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      mbGaugeDrag.on = true;
      try { g.classList.add('is-drag'); } catch (eD0) {}
      try { if (g.parentNode && g.parentNode.classList) g.parentNode.classList.add('is-touch'); } catch (eD1) {}
      try { g.setPointerCapture(e.pointerId); } catch (e1) {}
      setVol(mbGaugeFrac(e.clientY));
      try { window.__talkMusicGaugeDrags = (window.__talkMusicGaugeDrags || 0) + 1; } catch (e2) {}
    });
    g.addEventListener('pointermove', function (e) {
      if (!mbGaugeDrag.on) return;
      try { e.preventDefault(); } catch (e0) {}
      setVol(mbGaugeFrac(e.clientY));
    });
    var end = function (e) {
      if (!mbGaugeDrag.on) return;
      mbGaugeDrag.on = false;
      try { g.classList.remove('is-drag'); } catch (eD2) {}
      try { if (g.parentNode && g.parentNode.classList) g.parentNode.classList.remove('is-touch'); } catch (eD3) {}
      try { g.releasePointerCapture(e.pointerId); } catch (e0) {}
      try { window.__talkMusicGaugeEnds = (window.__talkMusicGaugeEnds || 0) + 1; } catch (e1) {}
    };
    g.addEventListener('pointerup', end);
    g.addEventListener('pointercancel', end);
    g.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setVol(state.vol + 0.05); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setVol(state.vol - 0.05); }
      else if (e.key === 'Home') { e.preventDefault(); setVol(0); }
      else if (e.key === 'End') { e.preventDefault(); setVol(1); }
    });
  }

  /* ── ② 좌·우 끝 20% 0.35초 꾹 누르기 ───────────────────────────────── */
  var lp = { timer: 0, side: null, sx: 0, sy: 0, swallow: false };
  var EDGE_HOLD_MS = 350;
  function lpCancel() {
    if (lp.timer) { clearTimeout(lp.timer); lp.timer = 0; }
    lp.side = null;
    root.classList.remove('is-edge-holding', 'is-edge-l', 'is-edge-r');
  }
  function lpFire() {
    var side = lp.side;
    lp.timer = 0; lp.side = null;
    root.classList.remove('is-edge-holding', 'is-edge-l', 'is-edge-r');
    if (!side) return;
    lp.swallow = true;
    setTimeout(function () { lp.swallow = false; }, 650);
    ringStep(side === 'left' ? 'left' : 'right');
    try { window.__talkLastEdge = side; } catch (eL1) {}
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (eL2) {}
    try { console.log('[talk] edge-hold ' + side); } catch (eL3) {}
  }
  function initEdgeHold() {
    appPane.addEventListener('pointerdown', function (e) {
      if (!isFeatureView(state.view)) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, .tr-pilltabs, .tr-appbar, .tr-grabber, .tr-volbar, .tr-marquee, .tr-menu-sheet, .tr-fpop, .tr-app-loading')) return;
      var r = appPane.getBoundingClientRect();
      var x = e.clientX - r.left;
      var side = x <= r.width * 0.20 ? 'left' : (x >= r.width * 0.80 ? 'right' : null);
      if (!side) return;
      lp.side = side; lp.sx = e.clientX; lp.sy = e.clientY;
      root.classList.add('is-edge-holding', side === 'left' ? 'is-edge-l' : 'is-edge-r');
      clearTimeout(lp.timer);
      lp.timer = setTimeout(lpFire, EDGE_HOLD_MS);
    });
    appPane.addEventListener('pointermove', function (e) {
      if (!lp.timer) return;
      if (Math.abs(e.clientX - lp.sx) > 10 || Math.abs(e.clientY - lp.sy) > 10) lpCancel();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      appPane.addEventListener(ev, function () { lpCancel(); });
    });
    appPane.addEventListener('contextmenu', function (e) { if (lp.timer) e.preventDefault(); });
    appPane.addEventListener('click', function (e) {
      if (!lp.swallow) return;
      lp.swallow = false;
      e.preventDefault(); e.stopPropagation();
    }, true);
  }

  /* ── ③ 옅은 빨간 테두리 트랙 전체 메뉴 조합 마퀴 띠 ─────────────────── */
  /* v804 — 아래 옅은 빨간 테두리 띠(#menuMarquee)는 이제 유리 폴더 5개가 부드럽게 자동 흐름(marquee).
     · scrollLeft 를 rAF 로 흘리고(한 세트 폭 만큼 3벌 이어 붙여 양끝에서 감싼다) → 끊김 없는 무한 흐름
     · 손가락을 대거나 드래그하면 즉시 멈추고 좌우로 자유롭게 밀기(터치는 네이티브 가로 스크롤 · 마우스는 직접 scrollLeft)
     · 아이콘을 톡 하면 기존 유리 폴더 모달(#glassPop · 🔒 관리자 4984 잠금 유지) */
  var mq = { raf: 0, speed: 22, paused: false, resumeT: 0, down: null, swallowUntil: 0, setW: 0, last: 0, inited: false, auto: true };
  function mqWrap() {
    var tr = marqueeTrack; if (!tr) return;
    var sw = mq.setW; if (!sw) return;
    if (tr.scrollLeft >= sw * 2) tr.scrollLeft -= sw;
    else if (tr.scrollLeft < sw * 0.5) tr.scrollLeft += sw;
  }
  function mqStep(ts) {
    var tr = marqueeTrack;
    if (tr && mq.auto && !mq.paused && !mq.down && !document.hidden) {
      var dt = mq.last ? Math.min(64, Math.max(0, ts - mq.last)) : 16;
      tr.scrollLeft += mq.speed * dt / 1000;
      mqWrap();
    }
    mq.last = ts;
    try { mq.raf = requestAnimationFrame(mqStep); } catch (eMqS) {}
  }
  function mqRecalc() {
    if (!marqueeTrack) return;
    var sets = $$('.tr-mq-set', marqueeTrack);
    mq.setW = sets.length ? sets[0].getBoundingClientRect().width : 0;
    if (mq.setW > 0 && !mq.inited) { mq.inited = true; try { marqueeTrack.scrollLeft = mq.setW; } catch (eMqR) {} }
    else if (mq.setW > 0) { try { if (marqueeTrack.scrollLeft > mq.setW * 2) marqueeTrack.scrollLeft = mq.setW; } catch (eMqR2) {} }
    try { window.__talkMarqueeW = mq.setW; } catch (eMqW) {}
  }
  function runMarqueeAction(act) { return runAction(String(act || ''), ''); }
  function initMarquee() {
    renderGlassFolders();
    if (!menuMarquee) return;
    var track = marqueeTrack;
    mqRecalc();
    setTimeout(mqRecalc, 60);
    setTimeout(mqRecalc, 400);
    try { if (mq.raf) cancelAnimationFrame(mq.raf); mq.raf = requestAnimationFrame(mqStep); } catch (eMqR0) {}
    window.addEventListener('resize', function () { mqRecalc(); });
    var pause = function () { mq.paused = true; clearTimeout(mq.resumeT); menuMarquee.classList.add('is-paused'); };
    var resume = function (delay) {
      clearTimeout(mq.resumeT);
      mq.resumeT = setTimeout(function () { mq.paused = false; menuMarquee.classList.remove('is-paused'); }, typeof delay === 'number' ? delay : 0);
    };
    menuMarquee.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pause();
      mq.down = { id: e.pointerId, x: e.clientX, y: e.clientY, sl: track.scrollLeft, mouse: e.pointerType !== 'touch', moved: false };
      if (mq.down.mouse) { try { menuMarquee.setPointerCapture(e.pointerId); } catch (eMqC) {} }
    });
    menuMarquee.addEventListener('pointermove', function (e) {
      if (!mq.down || e.pointerId !== mq.down.id) return;
      var dx = e.clientX - mq.down.x, dy = e.clientY - mq.down.y;
      if (!mq.down.moved && Math.abs(dx) > 5 && Math.abs(dx) >= Math.abs(dy)) mq.down.moved = true;
      if (mq.down.mouse && mq.down.moved) {
        track.scrollLeft = mq.down.sl - dx;
        mqWrap();
        if (e.cancelable) { try { e.preventDefault(); } catch (eMqP) {} }
      }
    });
    function mqEnd(e) {
      if (!mq.down || (e && e.pointerId !== undefined && e.pointerId !== mq.down.id)) return;
      var moved = mq.down.moved; mq.down = null;
      if (moved) mq.swallowUntil = Date.now() + 500;
      try { menuMarquee.releasePointerCapture && menuMarquee.hasPointerCapture && menuMarquee.hasPointerCapture(e.pointerId) && menuMarquee.releasePointerCapture(e.pointerId); } catch (eMqRl) {}
      resume(moved ? 900 : 500);
    }
    window.addEventListener('pointerup', mqEnd);
    window.addEventListener('pointercancel', mqEnd);
    menuMarquee.addEventListener('touchstart', function () { pause(); }, { passive: true });
    menuMarquee.addEventListener('touchend', function () { resume(900); }, { passive: true });
    menuMarquee.addEventListener('touchcancel', function () { resume(400); }, { passive: true });
    menuMarquee.addEventListener('wheel', function () { pause(); resume(800); }, { passive: true });
    menuMarquee.addEventListener('scroll', function () { try { window.__talkMarqueeScroll = track.scrollLeft; } catch (eMqSc) {} }, { passive: true });
    menuMarquee.addEventListener('click', function (e) {
      if (Date.now() < mq.swallowUntil) { e.preventDefault(); e.stopPropagation(); return; }
      /* v804 (steering) — [💬 피드백·개선 문의] 버튼 → 개선 의견 입력 창(/api/learn/log kind:feedback) */
      var fb = e.target && e.target.closest ? e.target.closest('[data-fb]') : null;
      if (fb) {
        e.preventDefault(); e.stopPropagation();
        if (state.rec) stopRec('cancel');
        if (state.speaking) stopSpeak(false);
        openFeedback();
        resume(900);
        try { window.__talkFeedbackChip = true; } catch (eFbC) {}
        return;
      }
      var b = e.target && e.target.closest ? e.target.closest('[data-folder]') : null;
      if (!b) return;
      /* v808 — 유리 폴더 칩 톡 → 2안 하단 유리 반원 아크 메뉴(상단 모니터 가림 0 · 입력창 위 클리핑) · 🔒 관리자(4)는 기존 잠금 모달 */
      var fi = Number(b.getAttribute('data-folder'));
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (fi >= 0 && fi <= 3) {
        if (arcState.open && arcState.folder === fi) closeFolderArc(); else openFolderArc(fi, true);
        resume(900);
        try { window.__talkGlassFolder = fi; } catch (eGf) {}
        return;
      }
      openGlassPanel(fi, true);
      resume(900);
      try { window.__talkGlassFolder = fi; } catch (eGf) {}
    });
    try { window.__talkMarquee = mq; } catch (eMqX) {}
  }

  /* ══ 14. v801q+ 전화/문자 문맥 유지 + 실제 tel:/sms: 연결 ══
     “전화 걸어줘(번호 없음)” → pendingPhoneAction='call' → “어떤 번호로 전화 걸어드릴까요?”
     다음 발화가 번호(“010-5194-4972”·“1599-4984”·“112”·“119”) → 로컬 즉시 tel:<digits> 이동 +
     말풍선 안 큰 [📞 … 바로 전화 걸기] 링크 버튼. “문자 보내줘”도 sms: 로 같은 흐름. */
  function phoneFormat(d) {
    d = String(d || '').replace(/[^0-9]/g, '');
    if (d.length === 11 && /^01/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10 && /^01/.test(d)) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    if (d.length === 10 && /^02/.test(d)) return '02-' + d.slice(2, 6) + '-' + d.slice(6);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 8) return d.slice(0, 4) + '-' + d.slice(4);
    return d;
  }
  function phoneDigitsOf(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    /* 010-5194-4972 · 1599-4984 · 02-1234-5678 같은 전화번호 모양 우선 */
    var m = s.match(/(?:^|[^0-9])(0\d{1,2}[\s\-.]?\d{3,4}[\s\-.]?\d{4}|1[5-9]\d{2}[\s\-.]?\d{4})(?=$|[^0-9])/);
    if (m) { var d = m[1].replace(/[^0-9]/g, ''); if (d.length >= 8 && d.length <= 12) return { digits: d, raw: m[1] }; }
    /* 112 · 119 · 1599-4984 · 01094(미완성 앞자리) 처럼 짧은 숫자만 달랑 말한 경우 (3~8자리) */
    var only = s.replace(/번|이요|요|입니다|이에요|입니당/g, '').replace(/[^0-9\s\-.]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[\s\-.]/g, '');
    if (/^\d{3,8}$/.test(only)) return { digits: only, raw: only, incomplete: phoneIncomplete(only) };
    /* 발화 안에 또렷한 7~11자리 숫자 덩어리 (예: “01051944972요”) */
    var m2 = s.match(/(?:^|[^0-9])(\d{3,4}[\s\-]\d{4}|\d{7,11})(?=$|[^0-9])/);
    if (m2) { var d2 = m2[1].replace(/[^0-9]/g, ''); if (d2.length >= 7 && d2.length <= 12) return { digits: d2, raw: m2[1], incomplete: phoneIncomplete(d2) }; }
    return null;
  }
  /* v804 (steering) — 불완전 전화번호 방지: 010 으로 시작하는데 10~11자리가 아니면(예: 01094) 아직 불완전.
     대표번호 1599-4984(8자리) · 지역번호 02/031(9~11자리) · 112/119(짧은 번호)는 정상으로 본다. */
  function phoneIncomplete(d) {
    d = String(d || '').replace(/\D/g, '');
    if (!d) return true;
    if (/^01/.test(d)) return !(d.length === 10 || d.length === 11);
    if (/^0/.test(d)) return (d.length < 9 || d.length > 11);
    if (/^1[5-9]\d{2}/.test(d)) return d.length !== 8;
    return !(d.length >= 3 && d.length <= 8);
  }
  function phonePartialFormat(d) {
    d = String(d || '').replace(/\D/g, '');
    if (/^01/.test(d)) return d.length > 3 ? (d.slice(0, 3) + '-' + d.slice(3)) : d;
    if (/^02/.test(d)) return d.length > 2 ? ('02-' + d.slice(2)) : d;
    if (/^0\d{2}/.test(d)) return d.length > 3 ? (d.slice(0, 3) + '-' + d.slice(3)) : d;
    if (d.length > 4) return d.slice(0, 4) + '-' + d.slice(4);
    return d;
  }
  /* ══ v813 — 내 연락처(rk-my-contacts-v1) · .vcf 백업/불러오기 · 3×3 단축번호 · «OOO 전화 걸어» 이름만 말해 바로 전화 ══
     · index.html 에 이미 있는 저장 키·함수(rk-my-contacts-v1 · rkExportContactsVcf · rkVcfPick · rkMyContactFind)와
       같은 형식으로 직통 연결(톡방에서 0.1초 · 외부 모듈 로딩 0)
     · .vcf 는 이 폰 브라우저에만 저장(서버 전송 없음) */
  var RK_MY_CONTACTS_KEY = 'rk-my-contacts-v1';
  var RK_SPEED_KEY = 'rk-speed-dial-v1';
  var RK_VCF_AUTO_KEY = 'rk-contact-autobackup';
  function rkTel8To010(d) {
    d = String(d || '').replace(/[^0-9]/g, '');
    if (d.length === 8 && d.charAt(0) !== '0' && !/^(?:15|16|18)/.test(d)) return '010' + d;
    return d;
  }
  function rkMyContacts() {
    try {
      var o = JSON.parse(localStorage.getItem(RK_MY_CONTACTS_KEY) || '{}');
      if (!o || typeof o !== 'object' || (o instanceof Array)) o = {};
      return o;
    } catch (e) { return {}; }
  }
  function rkMyNameKey(name) { return String(name || '').replace(/\s+/g, '').replace(/(?:님|씨|군|양)$/g, '').trim(); }
  function rkMyNameNorm(w) {
    return String(w || '').replace(/[\s.,!?~'"“”‘’()\[\]·…]/g, '')
      .replace(/(?:한테|에게|께|님|씨)$/, '').replace(/이$/, '').trim();
  }
  function rkMyContactSave(name, num) {
    var k = rkMyNameKey(name), d = rkTel8To010(String(num || '').replace(/[^0-9]/g, ''));
    if (!k || k.length < 2 || d.length < 4) return false;
    var o = rkMyContacts(); o[k] = d;
    try { localStorage.setItem(RK_MY_CONTACTS_KEY, JSON.stringify(o)); } catch (e) { return false; }
    return true;
  }
  function rkMyContactFind(q) {
    var o = rkMyContacts(), key = rkMyNameNorm(q), out = [], seen = {}, i;
    if (!key) return out;
    var ks = Object.keys(o);
    for (i = 0; i < ks.length; i++) {
      var nm = String(ks[i] || ''), kn = rkMyNameNorm(nm);
      if (!kn || seen[nm]) continue;
      var rank = (kn === key) ? 2 : ((kn.indexOf(key) >= 0 || key.indexOf(kn) >= 0) ? 1 : 0);
      if (!rank) continue;
      seen[nm] = 1;
      out.push({ name: nm, num: String(o[nm] || ''), rank: rank });
    }
    out.sort(function (a, b) { return (b.rank - a.rank) || (a.name.length - b.name.length); });
    return out.slice(0, 4);
  }
  function rkVcfUnfold(s) { return String(s || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, ''); }
  function rkVcfQP(v, charset) {
    var bytes = [], i = 0;
    while (i < v.length) {
      var ch = v.charAt(i);
      if (ch === '=') {
        var h = v.substr(i + 1, 2);
        if (/^[0-9A-Fa-f]{2}$/.test(h)) { bytes.push(parseInt(h, 16)); i += 3; continue; }
        if (h === '\n') { i += 3; continue; }
        if (h === '\r') { i += 4; continue; }
      }
      bytes.push(ch.charCodeAt(0) & 0xff); i++;
    }
    var cs = String(charset || 'utf-8').toLowerCase().replace(/[^a-z0-9\-]/g, '');
    if (cs === 'ks_c_5601-1987' || cs === 'ksc5601' || cs === 'euckr') cs = 'euc-kr';
    try { return new TextDecoder(cs).decode(new Uint8Array(bytes)); } catch (e) {}
    try { return new TextDecoder('utf-8').decode(new Uint8Array(bytes)); } catch (e2) {}
    return v;
  }
  function rkVcfNum(v) {
    var d = String(v || '').replace(/[^0-9+]/g, '');
    if (/^\+?82/.test(d)) d = '0' + d.replace(/^\+?82/, '');
    d = d.replace(/\D/g, '');
    if (d.length < 8 || d.length > 11) return '';
    return rkTel8To010(d);
  }
  function rkVcfParse(text) {
    var s = rkVcfUnfold(text), out = [], blocks = s.split(/BEGIN:VCARD/i);
    for (var b = 1; b < blocks.length; b++) {
      var body = blocks[b].split(/END:VCARD/i)[0];
      var lines = body.split('\n'), name = '', fam = '', giv = '', tels = [], cell = '';
      for (var j = 0; j < lines.length; j++) {
        var ln = String(lines[j] || '').replace(/^[\s\uFEFF]+|[\s]+$/g, '');
        if (!ln) continue;
        var c = ln.indexOf(':');
        if (c < 0) continue;
        var meta = ln.slice(0, c).toUpperCase(), val = ln.slice(c + 1);
        var cs = (meta.match(/CHARSET=([^;:]+)/) || [])[1] || 'utf-8';
        if (/ENCODING=QUOTED-PRINTABLE/.test(meta)) val = rkVcfQP(val, cs);
        val = val.replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\s+/g, ' ').trim();
        var key = meta.replace(/^ITEM\d+\./, '').replace(/^[A-Z]+\./, '').split(';')[0];
        if (key === 'FN') { if (!name) name = val; }
        else if (key === 'N') {
          if (!fam && !giv) { var p2 = val.split(';'); fam = (p2[0] || '').trim(); giv = (p2[1] || '').trim(); }
        } else if (key === 'TEL') {
          var dn = rkVcfNum(val);
          if (dn) { tels.push(dn); if (/CELL|MOBILE|휴대/i.test(meta) && !cell) cell = dn; }
        }
      }
      if (!name && (fam || giv)) name = (fam + giv).trim();
      name = String(name || '').replace(/\s+/g, ' ').trim();
      var num = cell || tels[0] || '';
      if (name && num) out.push({ name: name, num: num });
    }
    return out;
  }
  function rkVcfMerge(list) {
    var o = rkMyContacts(), added = 0, same = 0, diff = 0;
    for (var i = 0; i < list.length; i++) {
      var nm = String(list[i].name || '').replace(/\s+/g, ' ').trim();
      var k = rkMyNameKey(nm), d = String(list[i].num || '').replace(/\D/g, '');
      if (!k || !d) continue;
      if (o[k]) { if (String(o[k]).replace(/\D/g, '') === d) same++; else diff++; continue; }
      o[k] = d; added++;
    }
    try { localStorage.setItem(RK_MY_CONTACTS_KEY, JSON.stringify(o)); }
    catch (e) { return { added: 0, same: same, diff: diff, total: Object.keys(rkMyContacts()).length, fail: true }; }
    return { added: added, same: same, diff: diff, total: Object.keys(o).length, fail: false };
  }
  function rkContactAutoBackupOn() {
    try { return localStorage.getItem(RK_VCF_AUTO_KEY) !== '0'; } catch (e) { return true; }
  }
  function rkExportContactsVcf(manual) {
    var o = rkMyContacts(), keys = Object.keys(o || {});
    if (!keys.length) {
      if (manual) { try { setStatus('아직 저장된 연락처가 없어요 — 먼저 .vcf 파일을 불러와 주세요.'); } catch (e0) {} }
      return false;
    }
    var lines = [];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], num = String(o[k] || '').trim();
      if (!k || !num) continue;
      lines.push('BEGIN:VCARD', 'VERSION:3.0', 'FN:' + k, 'TEL;TYPE=CELL:' + num, 'END:VCARD');
    }
    if (!lines.length) return false;
    try {
      var blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/vcard;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = '렉카연대_연락처백업.vcf'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2500);
      try { setStatus('연락처 ' + keys.length + '명 백업 파일(렉카연대_연락처백업.vcf)을 내려받았어요.'); } catch (e1) {}
      try { window.__talkVcfExport = { n: keys.length, file: '렉카연대_연락처백업.vcf', at: Date.now() }; } catch (e2) {}
      return true;
    } catch (e) { return false; }
  }
  function rkVcfPick() {
    var i = document.getElementById('rk-vcf-input');
    if (!i) { try { setStatus('이 화면에서는 연락처 파일을 열 수 없어요.'); } catch (e) {} return false; }
    try { i.value = ''; i.click(); return true; } catch (e) { return false; }
  }
  function rkVcfDone(list) {
    if (!list || !list.length) {
      sdState.note = '연락처 파일에서 이름·번호를 읽지 못했어요. 연락처 앱에서 내보낸 .vcf 파일인지 확인해 주세요.';
      renderSpeedDial(); return;
    }
    var r = rkVcfMerge(list);
    if (r.fail) { sdState.note = '연락처를 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.'; renderSpeedDial(); return; }
    if (r.added > 0 && rkContactAutoBackupOn()) setTimeout(function () { try { rkExportContactsVcf(false); } catch (e) {} }, 350);
    sdState.note = '내 폰 연락처를 불러왔어요 · 읽은 ' + list.length + '명 · 새로 ' + r.added + '명 · 모두 ' + r.total + '명';
    try { window.__talkVcf = { read: list.length, added: r.added, same: r.same, diff: r.diff, total: r.total, fail: false, at: Date.now() }; } catch (e0) {}
    try { addBubble('ai', '📥 내 폰 연락처(.vcf)를 불러왔어요.\n· 파일에서 읽은 연락처: ' + list.length + '명\n· 새로 저장: ' + r.added + '명\n· 이 폰에 저장된 연락처: 모두 ' + r.total + '명\n\n이제 “김철수 전화 걸어”처럼 이름만 말해도 [📞 바로 전화] 버튼이 나와요.'); } catch (e1) {}
    renderSpeedDial();
  }
  function rkVcfFiles(files) {
    if (!files || !files.length) return;
    var left = files.length, all = [];
    for (var i = 0; i < files.length; i++) {
      (function (f) {
        try {
          var rd = new FileReader();
          rd.onload = function () {
            try { all = all.concat(rkVcfParse(String(rd.result || ''))); } catch (e) {}
            if (--left === 0) rkVcfDone(all);
          };
          rd.onerror = function () { if (--left === 0) rkVcfDone(all); };
          rd.readAsText(f, 'utf-8');
        } catch (e) { if (--left === 0) rkVcfDone(all); }
      })(files[i]);
    }
  }

  /* ── 3×3 단축번호 키패드 + .vcf 백업/불러오기 + 1줄 안내 시트 ── */
  var sdEl = null, sdState = { pick: 0, note: '', addName: '', addPhone: '' };
  function sdLoadMap() { try { var o = JSON.parse(localStorage.getItem(RK_SPEED_KEY) || '{}'); return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {}; } catch (e) { return {}; } }
  function sdSaveMap(o) { try { localStorage.setItem(RK_SPEED_KEY, JSON.stringify(o || {})); } catch (e) {} }
  function sdSlots() {
    var my = rkMyContacts(), names = Object.keys(my).filter(function (k) { return k && String(my[k] || '').trim(); });
    var map = sdLoadMap(), out = [], used = {};
    out.push({ slot: 1, name: '렉카연대', num: '1599-4984', tel: '15994984', sub: '대표번호 · 24시', fixed: true });
    out.push({ slot: 2, name: '119', num: '119', tel: '119', sub: '긴급 긴급콜', fixed: true });
    for (var s = 3; s <= 9; s++) {
      var nm = map[String(s)];
      if (nm && my[nm]) { used[nm] = 1; out.push({ slot: s, name: nm, tel: String(my[nm]).replace(/\D/g, ''), num: String(my[nm]), mapped: true }); }
      else out.push({ slot: s, name: '', tel: '', num: '', empty: true });
    }
    var rest = names.filter(function (n) { return !used[n]; }), ri = 0;
    for (var i = 2; i < out.length; i++) {
      if (!out[i].empty) continue;
      while (ri < rest.length && used[rest[ri]]) ri++;
      if (ri < rest.length) { var n2 = rest[ri++]; used[n2] = 1; out[i] = { slot: out[i].slot, name: n2, tel: String(my[n2]).replace(/\D/g, ''), num: String(my[n2]), auto: true }; }
    }
    return out;
  }
  function ensureSdDom() {
    if (sdEl) return sdEl;
    sdEl = document.createElement('div');
    sdEl.className = 'tr-pfld tr-sd'; sdEl.id = 'speedDialPanel'; sdEl.hidden = true;
    sdEl.innerHTML = '<div class="tr-pfld-bd" data-sdx="1"></div><div class="tr-pfld-card tr-sd-card">'
      + '<div class="tr-pfld-hd"><b id="sdTitle">전화 · 비상콜</b><span id="sdSub">단축번호 3×3 · 연락처 백업</span><button type="button" class="tr-pfld-x" data-sdx="1" aria-label="닫기">✕</button></div>'
      + '<div class="tr-pfld-body tr-sd-body" id="sdBody"></div></div>';
    root.appendChild(sdEl);
    sdEl.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-sdx]')) { closeSpeedDial(); return; }
      var pk = t.closest('[data-sd-pick]');
      if (pk) { sdState.pick = Number(pk.getAttribute('data-sd-pick')) || 0; renderSpeedDial(); return; }
      var clr = t.closest('[data-sd-pickclear]');
      if (clr) { var mp = sdLoadMap(); delete mp[String(sdState.pick)]; sdSaveMap(mp); sdState.pick = 0; renderSpeedDial(); return; }
      var use = t.closest('[data-sd-use]');
      if (use) {
        var nm = use.getAttribute('data-sd-use'); var mp2 = sdLoadMap(); mp2[String(sdState.pick || 3)] = nm; sdSaveMap(mp2);
        sdState.pick = 0; sdState.note = nm + ' → 단축번호 ' + (sdState.lastPick || '') + ' 지정'; renderSpeedDial(); return;
      }
      var emp = t.closest('[data-sd-empty]');
      if (emp) { sdState.pick = Number(emp.getAttribute('data-sd-empty')) || 3; renderSpeedDial(); return; }
      if (t.closest('#sdVcfPick')) { rkVcfPick(); return; }
      if (t.closest('#sdVcfSave')) { rkExportContactsVcf(true); return; }
      if (t.closest('#sdAddSave')) {
        var nI = sdEl.querySelector('#sdAddName'), pI = sdEl.querySelector('#sdAddPhone');
        var nv = nI ? nI.value : '', pv = pI ? pI.value : '';
        if (!rkMyContactSave(nv, pv)) { sdState.note = '이름(2자 이상)과 전화번호를 정확히 적어 주세요. 예) 김철수 010-1234-5678'; renderSpeedDial(); return; }
        sdState.note = '연락처에 저장했어요 · ' + nv + ' ' + phoneFormat(String(pv).replace(/\D/g, ''));
        renderSpeedDial(); return;
      }
    });
    sdEl.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.id === 'sdAutoBk') { try { localStorage.setItem(RK_VCF_AUTO_KEY, t.checked ? '1' : '0'); } catch (e0) {} }
    });
    /* 단축번호 꾹 누르기(0.55초) → 그 칸 연락처 바꾸기 */
    var lp = { t: 0, slot: 0, fired: 0 };
    sdEl.addEventListener('pointerdown', function (e) {
      var k = e.target && e.target.closest ? e.target.closest('[data-sd-slot]') : null; if (!k) return;
      var slot = Number(k.getAttribute('data-sd-slot')) || 0; if (slot < 3) return;
      lp.slot = slot; lp.fired = 0;
      clearTimeout(lp.t);
      lp.t = setTimeout(function () { lp.fired = 1; sdState.lastPick = slot; sdState.pick = slot; renderSpeedDial(); }, 550);
    });
    sdEl.addEventListener('pointerup', function () { clearTimeout(lp.t); });
    sdEl.addEventListener('pointercancel', function () { clearTimeout(lp.t); });
    sdEl.addEventListener('click', function (e) {
      var k = e.target && e.target.closest ? e.target.closest('a[data-sd-slot]') : null;
      if (k && lp.fired) { try { e.preventDefault(); } catch (e0) {} lp.fired = 0; }
    }, true);
    return sdEl;
  }
  function renderSpeedDial() {
    ensureSdDom();
    var slots = sdSlots(), my = rkMyContacts(), names = Object.keys(my);
    var title = sdEl.querySelector('#sdTitle'), sub = sdEl.querySelector('#sdSub');
    if (title) title.textContent = '전화 · 비상콜';
    if (sub) sub.textContent = '단축번호 3×3 · 저장 연락처 ' + names.length + '명';
    var h = '<p class="tr-sd-guide"><svg class="rk-ico" width="13" height="13" aria-hidden="true"><use href="#i-phone"/></svg>폰 연락처를 .vcf로 백업해 두면 이름만 말해도 바로 전화 연결!</p>';
    h += '<div class="tr-sd-pad" id="sdPad" role="group" aria-label="단축번호 3×3 — 1번 1599-4984 · 2번 119 고정 · 3~9 내 연락처">';
    slots.forEach(function (it) {
      var cls = 'tr-sd-key' + (it.fixed ? ' is-fixed' : '') + (it.empty ? ' is-empty' : '') + (it.slot === 1 ? ' k1' : (it.slot === 2 ? ' k2' : ''));
      var inner = '<span class="tr-sd-n" aria-hidden="true">' + it.slot + '</span>'
        + (it.empty ? '<b class="tr-sd-nm">빈 칸</b><i class="tr-sd-sub">톡 → 연락처 지정</i>'
                    : '<b class="tr-sd-nm">' + esc(it.name) + '</b><i class="tr-sd-sub">' + esc(phoneFormat(it.tel)) + '</i>');
      if (!it.empty) h += '<a class="' + cls + '" href="tel:' + esc(it.tel) + '" data-sd-slot="' + it.slot + '" data-sd-tel="' + esc(it.tel) + '" aria-label="' + esc(it.name) + ' ' + esc(phoneFormat(it.tel)) + ' 바로 전화">' + inner + '</a>';
      else h += '<button type="button" class="' + cls + '" data-sd-slot="' + it.slot + '" data-sd-empty="' + it.slot + '" aria-label="단축번호 ' + it.slot + ' — 연락처 지정">' + inner + '</button>';
    });
    h += '</div>';
    if (sdState.pick) {
      h += '<div class="tr-sd-pick" role="group" aria-label="단축번호 ' + sdState.pick + '번에 연결할 연락처 고르기">'
        + '<div class="tr-sd-pick-hd"><b>' + (sdState.lastPick || sdState.pick) + '번 칸에 연결할 연락처</b><button type="button" class="tr-sd-pick-x" data-sd-pick="0">닫기</button></div>';
      if (!names.length) h += '<p class="tr-sd-pick-empty">저장된 연락처가 없어요. 아래 [.vcf 불러오기]나 [연락처 추가]로 먼저 저장해 주세요.</p>';
      else h += '<div class="tr-sd-pick-list">' + names.slice(0, 24).map(function (n) {
        return '<button type="button" class="tr-sd-pick-it" data-sd-use="' + esc(n) + '" data-sd-pickuse="' + esc(n) + '"><b>' + esc(n) + '</b><span>' + esc(phoneFormat(String(my[n]).replace(/\D/g, ''))) + '</span></button>';
      }).join('') + '</div>';
      h += '<button type="button" class="tr-sd-pick-clr" data-sd-pickclear="1">이 칸 비우기(자동 배치로 되돌리기)</button>';
      h += '</div>';
    }
    h += '<div class="tr-sd-vcf">'
      + '<input type="file" id="sdVcfFile" accept=".vcf,text/vcard,text/x-vcard,text/directory" hidden>'
      + '<button type="button" class="tr-sd-vbtn pick" id="sdVcfPick" aria-label="연락처 .vcf 파일 불러오기"><svg class="rk-ico" width="14" height="14" aria-hidden="true"><use href="#i-folder"/></svg>연락처(.vcf) 불러오기</button>'
      + '<button type="button" class="tr-sd-vbtn save" id="sdVcfSave" aria-label="지금 내 연락처를 .vcf 파일로 백업 내려받기"><svg class="rk-ico" width="14" height="14" aria-hidden="true"><use href="#i-download"/></svg>지금 백업 내려받기</button>'
      + '<label class="tr-sd-auto"><input type="checkbox" id="sdAutoBk"' + (rkContactAutoBackupOn() ? ' checked' : '') + '><span>가입·등록 시 연락처 자동백업 내려받기 (기본 켜짐)</span></label>'
      + '</div>';
    h += '<div class="tr-sd-add"><div class="tr-sd-add-hd"><b>연락처 추가</b><span>“OOO 저장해줘”처럼 말해도 돼요</span></div>'
      + '<div class="tr-sd-add-row"><input id="sdAddName" type="text" placeholder="이름 (예: 김철수)" autocomplete="off" aria-label="연락처 이름"><input id="sdAddPhone" type="tel" inputmode="tel" placeholder="010-0000-0000" autocomplete="off" aria-label="연락처 전화번호">'
      + '<button type="button" class="tr-sd-add-btn" id="sdAddSave">저장</button></div></div>';
    if (sdState.note) h += '<p class="tr-sd-note" id="sdNote" role="status" aria-live="polite">' + esc(sdState.note) + '</p>';
    h += '<p class="tr-sd-tip">1번 1599-4984 · 2번 119 는 고정이에요 · 3~9번 칸을 꾹 누르면 다른 연락처로 바꿀 수 있어요 · 연락처는 이 폰에만 저장됩니다.</p>';
    var body = sdEl.querySelector('#sdBody');
    if (body) body.innerHTML = h;
    var fi = sdEl.querySelector('#sdVcfFile');
    if (fi) fi.addEventListener('change', function () { try { rkVcfFiles(fi.files); } catch (e) {} });
    try { window.__talkSpeedDial = { open: true, slots: slots.map(function (x) { return { slot: x.slot, name: x.name, tel: x.tel, fixed: !!x.fixed }; }), contacts: names.length }; } catch (e2) {}
    return true;
  }
  function openSpeedDial(sos) {
    ensureSdDom();
    sdState.pick = 0; sdState.note = ''; sdState.lastPick = '';
    sdEl.hidden = false;
    renderSpeedDial();
    try { window.__talkSpeedDialOpen = true; window.__talkSpeedDialSos = !!sos; } catch (e0) {}
    try { syncHistory(); } catch (e1) {}
    return true;
  }
  function closeSpeedDial() {
    if (!sdEl || sdEl.hidden) return;
    sdEl.hidden = true; sdState.pick = 0;
    try { window.__talkSpeedDialOpen = false; } catch (e0) {}
    try { syncHistory(); } catch (e1) {}
  }
  function speedDialIsOpen() { return !!(sdEl && !sdEl.hidden); }
  try {
    window.rkMyContacts = rkMyContacts; window.rkMyContactSave = rkMyContactSave; window.rkMyContactFind = rkMyContactFind;
    window.rkVcfPick = rkVcfPick; window.rkPickVcfFile = rkVcfPick; window.rkExportContactsVcf = rkExportContactsVcf;
    window.rkContactAutoBackupOn = rkContactAutoBackupOn; window.rkVcfParse = rkVcfParse; window.rkVcfMerge = rkVcfMerge;
    window.__talkOpenSpeedDial = openSpeedDial; window.__talkCloseSpeedDial = closeSpeedDial; window.__talkSpeedDialRender = renderSpeedDial;
  } catch (eW813c) {}

  /* v813 — “OOO 전화 걸어”에서 사람 이름만 뽑아낸다 (번호·장소 단어 제외) */
  function phoneContactQuery(s) {
    var t = String(s || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    t = t.replace(/^(레키야|레키)[,，]?\s*/, '');
    t = t.replace(/(한테|에게|께)?\s*(전화(를)?\s*(걸어|걸|연결|해줘|해봐|해|줘|주세요|부탁|대줘|대|놔|놓아)?|통화(를)?\s*(해줘|해봐|해|연결|걸어|걸|줘|주세요)?|콜\s*(해줘|해|걸어|줘)?|다이얼|연결해\s*줘?)\s*(줘|주세요|해|해줘|해봐|부탁해?)?\s*$/, '');
    t = t.replace(/[?!.,~'"“”‘’]/g, '').replace(/\s+/g, ' ').trim();
    t = t.replace(/(한테|에게|께)$/, '').replace(/(님|씨)$/, '').trim();
    if (!t || t.length < 2 || t.length > 12) return '';
    if (/\d/.test(t)) return '';
    if (/^(지금|빨리|바로|좀|전화|통화|콜|문자|연락|번호|폰|내|우리|대표|비상)\b/.test(t) && t.length <= 3) return '';
    return t;
  }
  function matchPhoneActionCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var num = phoneDigitsOf(s);
    var isCall = /(전화(를)?(걸어|걸|연결|해줘|해봐|해|줘|주세요|부탁)|통화(를)?(해줘|해봐|해|연결|걸어|걸|줘|주세요)?|콜(해줘|해|걸어|줘)|다이얼|tel:)/.test(t);
    var isSms = /(문자(를)?(보내줘|보내봐|보내|발송|전송|해줘|해|줘|주세요)|sms:)/.test(t);
    if (isCall && !isSms) {
      if (num) return { kind: 'phone', action: 'call', digits: num.digits, raw: num.raw };
      /* v813 — “OOO 전화 걸어” → 저장 연락처(rk-my-contacts-v1)에서 이름으로 찾아 [📞 OOO 바로 전화] 즉시 노출 */
      var cq = phoneContactQuery(s);
      if (cq) {
        var hits = rkMyContactFind(cq);
        if (hits && hits.length) return { kind: 'phone', action: 'call', digits: hits[0].num, raw: hits[0].num, name: hits[0].name, fromContact: true, cands: hits };
        state._phoneMissingName = cq;
      }
      return { kind: 'phone', action: 'call', digits: null };
    }
    if (isSms && !isCall) {
      if (num) return { kind: 'phone', action: 'sms', digits: num.digits, raw: num.raw };
      return { kind: 'phone', action: 'sms', digits: null };
    }
    /* 번호만 달랑 말한 경우 — 직전이 전화/문자 대기 상태면 그 동작으로 이어서 */
    if (num && state.pendingPhoneAction && !isCall && !isSms) {
      return { kind: 'phone', action: state.pendingPhoneAction, digits: num.digits, raw: num.raw };
    }
    return null;
  }
  function applyPhoneAction(cmd) {
    if (!cmd) return { pending: true, reply: '네!' };
    if (!cmd.digits) {
      state.pendingPhoneAction = cmd.action;
      state.phonePrefix = '';
      var miss = state._phoneMissingName || ''; state._phoneMissingName = '';
      var ask = cmd.action === 'sms' ? '어떤 번호로 문자 보내드릴까요?' : '어떤 번호로 전화 걸어드릴까요?';
      if (miss) ask = '저장된 연락처에서 ‘' + miss + '’ 님을 찾지 못했어요. 다른 이름이나 전화번호를 말씀해 주세요. (전화·비상콜 시트의 .vcf 불러오기로 연락처를 한 번에 넣을 수 있어요)';
      return { pending: true, action: cmd.action, reply: ask };
    }
    var digits = String(cmd.digits).replace(/\D/g, '');
    /* v804 — 앞서 들은 앞자리 버퍼(예: 01094)에 이어 붙여 10~11자리 완성을 기다린다 */
    var pref = state.phonePrefix || '';
    if (pref) {
      var fullNew = !phoneIncomplete(digits) && /^01/.test(digits);
      if (!fullNew && !/^0/.test(digits)) {
        var comb = pref + digits;
        if (/^01/.test(comb) && comb.length > 11) comb = comb.slice(0, 11);
        if (comb.length <= 12) digits = comb;
      } else if (!fullNew && /^0/.test(digits) && pref.length < 3) {
        digits = pref + digits;
      }
    }
    if (phoneIncomplete(digits)) {
      /* v804 (steering) — 불완전 전화번호(01094 등)는 tel: 버튼·자동 연결 금지!
         앞자리 버퍼와 pendingPhoneAction 을 유지한 채 뒷자리를 이어서 말하게 한다 */
      state.phonePrefix = digits;
      state.pendingPhoneAction = cmd.action;
      var pfmt = phonePartialFormat(digits);
      try { window.__talkPhonePartial = digits; } catch (ePp) {}
      return { pending: true, action: cmd.action, partial: true, digits: digits, disp: pfmt,
        reply: pfmt + '…까지 들었어요! 뒷자리 번호 이어서 말씀해 주세요.' };
    }
    state.phonePrefix = '';
    state.pendingPhoneAction = null;
    var disp = phoneFormat(digits);
    var isSms = cmd.action === 'sms';
    var scheme = (isSms ? 'sms:' : 'tel:') + digits;
    /* 말풍선 안 큰 1터치 버튼 — 브라우저·앱이 자동 전화 팝업을 막아도 눌러서 바로 연결 */
    var dom = document.createElement('a');
    dom.className = 'tr-tel-btn ' + (isSms ? 'is-sms' : 'is-call');
    dom.href = scheme;
    dom.setAttribute('data-phone-action', cmd.action);
    dom.setAttribute('data-phone-digits', digits);
    if (cmd.name) dom.setAttribute('data-phone-name', cmd.name);
    var domLabel = cmd.name ? (cmd.name + (isSms ? ' 바로 문자' : ' 바로 전화')) : (disp + (isSms ? ' 바로 문자 보내기' : ' 바로 전화 걸기'));
    dom.innerHTML = '<span class="tr-tel-ico" aria-hidden="true">' + (isSms ? '✉️' : '📞') + '</span><span>' + esc(domLabel) + '</span>';
    var reply = (cmd.name ? cmd.name + ' 님(' + disp + ') 번호로 ' : disp + ' 번호로 ') + (isSms ? '문자' : '전화') + '를 연결할게요! 바로 안 뜨면 아래 버튼을 눌러 주세요.';
    try { window.__talkLastTel = scheme; window.__talkLastTelName = cmd.name || ''; } catch (eP1) {}
    /* tel:/sms: 이동 시도 — 자동으로 안 열리면 말풍선 안 버튼으로 1터치
       v813 — 이름으로 찾은 연락처(“OOO 전화 걸어”)는 말풍선 아래 [📞 OOO 바로 전화] 버튼만 즉시 노출(자동 점프 없음) */
    if (!cmd.fromContact) {
      setTimeout(function () {
        try { window.location.href = scheme; } catch (eP2) {}
      }, 60);
    }
    return { pending: false, action: cmd.action, digits: digits, disp: disp, scheme: scheme, reply: reply, dom: dom };
  }

  /* 주기 점검: 4.5초 무입력 복귀 · 레키 터치 크기 복귀 */
  var lastExtSync = 0;
  function extSelfClosed(id) {
    /* 모듈이 스스로 닫았을 때(✕·대문으로 버튼) talk 히스토리 스택에서도 1겹 빼기 → 뒤로가기 역순 유지 */
    try {
      if (id === 'rkyo') { if (typeof window.rkYtIsOpen === 'function' && !window.rkYtIsOpen()) return true; }
      else if (id === 'rks') { var sh = window.RKSHORTS736; if (sh && typeof sh.state === 'function' && sh.state() && !sh.state().open) return true; }
      else if (id === 'cctv-sheet') { var cs = document.getElementById('cctv-sheet'); if (cs && cs.hidden) return true; }
      else if (id === 'group-loc-sheet') { var gl = document.getElementById('group-loc-sheet'); if (gl && gl.hidden) return true; }
    } catch (e0) {}
    return false;
  }
  function syncExtClosed() {
    if (!hal.ready || hal.reverting > 0) return;
    if (!talkExt.length) return;
    var now = Date.now(), dead = [];
    talkExt.forEach(function (x) { if (x && x.at && now - x.at > 900 && extSelfClosed(x.id)) dead.push(x.id); });
    if (!dead.length) return;
    dead.forEach(function (id) { extRemove(id); });
  }
  setInterval(function () {
    updateAuto();
    if (Date.now() - lastExtSync > 450) { lastExtSync = Date.now(); try { syncExtClosed(); } catch (eSx) {} }
    if (state.touchUntil && Date.now() >= state.touchUntil) { state.touchUntil = 0; updateRekki(); }
    updateGrabLabel();
    /* v801q — 🤫 쉿 모드: 음악·유튜브가 멈추면 자동 해제 */
    if (state.shush && !isMusicPlaying()) exitShush('media-ended');
    try { syncMusicBar(); } catch (eMbr0) {}   /* v809 — 우측 반투명 음악 세로 막대 표시/숨김·⏸/▶ 갱신 */
  }, 200);

  /* ══ 15. v801r — 대문 [말로 바로 물어보기] 직통(?auto=1) ══════════════
     URL 에 auto=1 이 있으면 첫 진입 시 자동으로 [레키와 대화] 연속 대화(state.continuous = true)를 켜고
     startRec() 을 시작한다. 마이크 권한이 거부되면 startRec 의 catch 에서 안내 말풍선만 띄우고 안전하게 해제한다. */
  function autoParamOn() {
    try { if (new URLSearchParams(location.search).get('auto') === '1') return true; } catch (e0) {}
    try { return /(?:^|[?&])auto=1(?:&|$)/.test(location.search || ''); } catch (e1) { return false; }
  }
  function initAutoTalk() {
    if (!autoParamOn()) return;
    try { window.__talkAutoParam = 1; } catch (eAp) {}
    setTimeout(function () {
      if (state.continuous) return;
      state.continuous = true;
      state.contSilent = 0;
      clearContTimer();
      syncContUI();
      noteActivity();
      updateRekki(); updateAuto();
      setStatus(CONT_ON_TXT);
      try { startRec(); } catch (eSr) {}
    }, 350);
  }

  /* ══ 16. v803 — 안드로이드 뒤로가기(‹) 앱 이탈 방지: history.pushState + popstate 1단계씩 역순 복귀 ══
     · 화면 진입마다 history 상태를 쌓는다: 도로 CCTV·경로 지도·표준 요금표·네이버·유튜브·본 앱(뷰) ·
       CCTV 1칸 확대(1+5) · 옆 칸(사용법/연관) 열림 · 유리 폴더/관리자 모달 열림.
     · 뒤로가기(popstate)는 한 번에 한 단계씩: 1칸 확대 → 6분할 · 폴더/모달/옆칸 → 닫기 · 뷰 → 톡방 홈(포트폴리오).
     · 톡방 홈(맨 밑)에서 뒤로가기를 눌러도 앱 밖으로 나가지 않는다 — 가드 엔트리를 다시 쌓는다. */
  var hal = { path: [], ready: false, reverting: 0, expect: 0, pendingReplace: null, pendingSync: false };
  var halBatch = 0;
  /* v804 — 겹쳐 열린 것의 '열린 순서'를 기억해 뒤로가기가 항상 마지막에 열린 것부터(LIFO 역순) 닫는다.
     v812 — 모든 겹(전체 확장 z · 카드/뷰 v: · CCTV 1칸 f · 아크 a · 유리폴더 g · 카메라 cam · 피드백 fb · 안내 gd · 퀵 qd ·
            정품 모듈 x: · 바로출동 gn/gns)을 «열린 시각» 하나로 정렬 → 무조건 가장 최근에 연 것부터 딱 1겹씩.
     · 홈(맨 밑)에서 뒤로가기를 눌러도 앱 밖으로 나가지 않는다(가드 엔트리 재적재). */
  var ovSeq = 0, ovT = { p: 0, g: 0, fb: 0, cam: 0, v: 0, f: 0, z: 0, a: 0, gd: 0, qd: 0, gn: 0, gns: 0, mf: 0, ks: 0 };
  function ovTouch(key, isOpen) {
    if (isOpen) { if (!ovT[key]) ovT[key] = ++ovSeq; }
    else ovT[key] = 0;
  }
  function halDesired() {
    var ents = [];
    var viewOn = state.view !== 'home';
    ovTouch('v', viewOn);
    if (viewOn) {
      ents.push({ s: 'v:' + state.view, t: ovT.v });
      var focOn = (state.view === 'cctv' && cctvState.focus >= 0);
      ovTouch('f', focOn);
      if (focOn) ents.push({ s: 'f', t: ovT.f });
    } else { ovTouch('f', false); }
    /* v812 — 전체 확장(깊은 확장 is-deep): 가장 최근에 펼친 한 겹 → 뒤로가기 1번에 기본 틀로 복귀 */
    var deepOn = root.classList.contains('is-deep') && state.mode !== 'collapsed' && state.mode !== 'fresh';
    ovTouch('z', deepOn);
    if (deepOn) ents.push({ s: 'z', t: ovT.z });
    var camOpen = false;
    try { camOpen = !!(window.__talkCam && typeof window.__talkCam.isOpen === 'function' && window.__talkCam.isOpen()); } catch (eCh) {}
    var fbOpen = !!(fbEl && !fbEl.hidden);
    var gdOpen = guideIsOpen();
    var qdOpen = quickPanelIsOpen();
    /* v813 — CCTV 지도 톡 확대(#cctv-map.full): 뒤로가기 1번에 정확히 원래 4+1 화면으로 */
    var mfOn = false;
    try { var mfEl = document.getElementById('cctv-map'); mfOn = !!(mfEl && mfEl.classList.contains('full')); } catch (eMf) {}
    ovTouch('mf', mfOn);
    if (mfOn) ents.push({ s: 'mf', t: ovT.mf });
    var paneOpen = !!(state.pane && state.pane !== 'center' && state.view !== 'home');
    var arcOpen = !!(typeof arcState !== 'undefined' && arcState.open);
    ovTouch('p', paneOpen); ovTouch('a', arcOpen); ovTouch('g', !!glass.open); ovTouch('fb', fbOpen); ovTouch('cam', camOpen); ovTouch('gd', gdOpen); ovTouch('qd', qdOpen);
    if (paneOpen) ents.push({ s: 'p', t: ovT.p });
    if (arcOpen) ents.push({ s: 'a', t: ovT.a });
    if (glass.open) ents.push({ s: 'g', t: ovT.g });
    if (fbOpen) ents.push({ s: 'fb', t: ovT.fb });
    if (camOpen) ents.push({ s: 'cam', t: ovT.cam });
    if (gdOpen) ents.push({ s: 'gd', t: ovT.gd });
    if (qdOpen) ents.push({ s: 'qd', t: ovT.qd });
    /* v809 — 정품 모듈 오버레이(전국관제·CCTV·원링크·단톡방·노래방) — extPush 가 기록한 열린 시각 */
    (talkExt || []).forEach(function (x) { ents.push({ s: 'x:' + x.id, t: (x && x.t) || (ovSeq + 0.5) }); });
    /* v813b — 레키 노래방 검색 결과·재생 중 1겹: 뒤로가기 → 메인으로 튕김 0 · 노래방 무대로 1겹 복귀(LIFO) */
    var karaLayer = false;
    try { karaLayer = !!(window.rkKaraokeLayerOpen && window.rkKaraokeLayerOpen()); } catch (eKl) {}
    ovTouch('ks', karaLayer);
    if (karaLayer) ents.push({ s: 'ks', t: ovT.ks });
    /* v811 — 바로출동 풀스크린 · 접수 카드 */
    var gnOpen = !!(typeof GN !== 'undefined' && GN && GN.open);
    ovTouch('gn', gnOpen);
    if (gnOpen) {
      ents.push({ s: 'gn', t: ovT.gn });
      var gnsOn = !!GN.sheetOpen;
      ovTouch('gns', gnsOn);
      if (gnsOn) ents.push({ s: 'gns', t: ovT.gns });
    } else { ovTouch('gns', false); }
    /* v814b — AR 사진 판독 1화면 집중 뷰: 뒤로가기 1번 = 분석 자막만 숨김(pac) → 2번 = 닫고 홈(pa) */
    var paOpen = !!(typeof photoAr !== 'undefined' && photoAr && photoAr.open);
    var paCap = paOpen && !!photoAr.capOn;
    ovTouch('pa', paOpen);
    if (paOpen) {
      ents.push({ s: 'pa', t: ovT.pa });
      if (paCap) { ovTouch('pac', paCap); ents.push({ s: 'pac', t: ovT.pac }); }
      else { ovTouch('pac', false); }
    } else { ovTouch('pac', false); }
    ents.sort(function (a, b) { return (a.t - b.t); });   /* 먼저 연 것부터 쌓고, 뒤로가기는 끝에서부터 */
    return ents.map(function (e) { return e.s; });
  }
  function halPushState(d, path) {
    try { history.pushState({ rkTalk: 1, d: d, path: path }, '', location.href); } catch (e) {}
  }
  function halReplaceState(d, path) {
    try { history.replaceState({ rkTalk: 1, d: d, path: path }, '', location.href); } catch (e) {}
  }
  function halSame(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  /* 지금 화면 상태(halDesired)와 히스토리 깊이(hal.path)를 맞춘다. 화면 변경 함수들이 끝날 때마다 부른다. */
  function syncHistory() {
    if (!hal.ready || hal.reverting > 0 || halBatch > 0) return;
    /* v814b — history.go(-1) 복귀가 끝나기 전(expect>0)에 새 단계를 push 하면 엔트리가 어긋난다(예: 카메라 닫힘 직후 AR 사진 판독 열림) → 복귀가 끝난 뒤 다시 맞춘다 */
    if (hal.expect > 0) { hal.pendingSync = true; return; }
    var want = halDesired();
    var cur = hal.path;
    if (halSame(want, cur)) return;
    var wasDepth = cur.length;
    var wantDepth = want.length;
    if (wantDepth > wasDepth && halSame(want.slice(0, wasDepth), cur)) {
      /* 깊어짐 — 새 단계를 pushState 로 쌓는다 */
      hal.path = want.slice();
      for (var i = wasDepth; i < wantDepth; i++) halPushState(i + 1, hal.path.slice(0, i + 1));
    } else if (wantDepth === wasDepth) {
      /* 같은 깊이에서 내용만 바뀜(예: 도로 CCTV → 경로 지도 전환) — 현재 칸을 replaceState */
      hal.path = want.slice();
      halReplaceState(wantDepth, hal.path.slice());
    } else if (wantDepth < wasDepth) {
      /* 얕아짐 — 브라우저 히스토리도 그만큼 되돌린다(이미 화면은 바뀐 뒤라 popstate 에서 다시 되돌리지 않는다) */
      hal.path = want.slice();
      var restore = null;
      if (!halSame(want, cur.slice(0, wantDepth))) restore = want.slice();
      hal.pendingReplace = restore;
      hal.expect++;
      hal.expectD = wantDepth;   /* v804 — 우리가 되돌린 목표 깊이(다른 popstate 를 잘못 삼키지 않게) */
      try { history.go(-(wasDepth - wantDepth)); } catch (e) {}
    } else {
      /* 앞부분이 서로 다른데 깊어짐(드묾) — 새로 쌓는다 */
      hal.path = want.slice();
      for (var j = 0; j < wantDepth; j++) {
        if (j < wasDepth) halReplaceState(j + 1, hal.path.slice(0, j + 1));
        else halPushState(j + 1, hal.path.slice(0, j + 1));
      }
    }
    try { window.__talkNavDepth = hal.path.length; window.__talkNavPath = hal.path.slice(); } catch (e2) {}
    try { console.log('[talk] nav ' + JSON.stringify(hal.path)); } catch (e3) {}
  }
  function halRevertSeg(seg) {
    var t = seg.charAt(0);
    /* v812 — 전체 확장(깊은 확장) → 기본 틀로 1단계 복귀 */
    if (seg === 'z') { try { if (typeof restoreDefaultFrame === 'function') restoreDefaultFrame(); else { state.pin = false; root.setAttribute('data-pin', '0'); appPane.style.height = ''; syncDeepClass(); } } catch (eZrev) {} return; }
    /* v811 — 바로출동 접수 카드 → 바로출동 풀스크린 순서로 닫힘 */
    if (seg === 'gns') { try { if (GN.sheetOpen) gnCloseSheet(); } catch (eGns) {} return; }
    if (seg === 'gn') { try { closeGoNow(true); } catch (eGn) {} return; }
    /* v814b — AR 사진 판독: 뒤로가기 1번 = 분석 자막만 쓱 사라지고 원본 사진만 · 2번 = 닫고 홈 복귀 */
    if (seg === 'pac') { try { photoArHideCap(false); } catch (ePacR) {} return; }
    if (seg === 'pa') { try { closePhotoAr(true); } catch (ePaR) {} return; }
    /* v813 — 지도 톡 확대 → 뒤로가기 1번에 4+1 CCTV 화면으로 복귀 */
    if (seg === 'mf') { try { if (typeof window.rkCmapFull === 'function') window.rkCmapFull(false); } catch (eMfR) {} try { syncHistory(); } catch (eMfR2) {} return; }
    /* v813b — 레키 노래방 검색 결과·재생 → 노래방 무대(대기)로 1겹 복귀 */
    if (seg === 'ks') { try { if (window.rkKaraokeBackStage) window.rkKaraokeBackStage(); } catch (eKsB) {} return; }
    /* v813 — 레키 숏폼(모듈 자체 popstate 사용) 1겹 닫기 */
    if (seg === 'x:rks') { try { if (typeof window.rkShortsClose === 'function') window.rkShortsClose(); } catch (eRks) {} return; }
    /* v809 — 정품 모듈 오버레이(외부 창) 한 단계 닫기 */
    if (seg.indexOf('x:') === 0) { try { extCloseById(seg.slice(2), true); } catch (eHx0) {} return; }
    /* v804 — 💬 피드백 창 · 📸 카메라 오버레이 (한 글자 'f'(CCTV 1칸 확대)보다 먼저 확인) */
    if (seg === 'fb') { if (fbEl && !fbEl.hidden) closeFeedback(); return; }
    if (seg === 'gd') { if (guideIsOpen()) closeGuide(true); return; }
    if (seg === 'qd') { if (quickPanelIsOpen()) closeQuickPanels(true); return; }
    if (seg === 'cam') { try { if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) window.__talkCam.close(); } catch (eC) {} return; }
    if (t === 'a') { if (arcState.open) closeFolderArc(true); return; }
    if (t === 'g') { if (glass.open) closeGlassPanel(true); return; }
    if (t === 'f') { if (cctvState.focus >= 0) setCctvFocusUI(-1); return; }
    if (t === 'p') { if (state.pane !== 'center') showPane('center'); return; }
    if (t === 'v') { openView('home', { raw: '' }); noteActivity(); updateAuto(); return; }
  }
  function halOnPop(e) {
    if (!hal.ready) return;
    var st = e.state;
    if (hal.expect > 0) {
      var tdExp = st && st.rkTalk ? (st.d | 0) : -1;
      /* v804 — 우리가 history.go 로 되돌린 그 목표(d === hal.expectD)일 때만 삼킨다.
         사용자가 < 뒤로가기로 누른 다른 단계는 그대로 한 단계 복귀시킨다(뒤로가기 먹힘 방지). */
      if (tdExp === (hal.expectD == null ? hal.path.length : hal.expectD)) {
        hal.expect--;
        hal.expectD = null;
        if (st && st.rkTalk && hal.pendingReplace) { halReplaceState(hal.path.length, hal.pendingReplace.slice()); }
        hal.pendingReplace = null;
        try { window.__talkNavDepth = hal.path.length; window.__talkNavPath = hal.path.slice(); } catch (e0) {}
        if (hal.expect <= 0 && hal.pendingSync) { hal.pendingSync = false; try { syncHistory(); } catch (ePs0) {} }
        return;
      }
      hal.expect = 0; hal.expectD = null; hal.pendingReplace = null;
      if (hal.pendingSync) { hal.pendingSync = false; try { syncHistory(); } catch (ePs1) {} }
    }
    if (st && st.rkTalk) {
      var td = st.d | 0;
      if (td < hal.path.length) {
        /* 뒤로가기 — 한 단계씩 역순 복귀 */
        hal.reverting++;
        try {
          while (hal.path.length > td) {
            var seg = hal.path.pop();
            halRevertSeg(seg);
          }
        } finally { hal.reverting--; }
        try { window.__talkNavDepth = hal.path.length; window.__talkNavPath = hal.path.slice(); } catch (e1) {}
        try { syncHistory(); } catch (eHs2) {}   /* v813b — 한 단계 복귀 뒤 실제 화면 상태와 히스토리 깊이를 다시 맞춤(노래방 무대 복귀 등) */
        try { console.log('[talk] back -> ' + JSON.stringify(hal.path)); } catch (e2) {}
        return;
      }
      if (td === hal.path.length && td === 0) {
        /* 홈(맨 밑)에서 뒤로가기 → 앱 밖으로 나가지 않게 가드 엔트리 다시 쌓기 */
        halPushState(0, []);
        return;
      }
      return;
    }
    /* 우리 스택 바깥(처음 로드된 엔트리)까지 왔다 → 앱 안에 머물도록 가드 엔트리 다시 쌓기 */
    hal.path = [];
    halPushState(0, []);
    try { window.__talkNavDepth = 0; window.__talkNavPath = []; } catch (e3) {}
  }
  function initTalkHistory() {
    hal.path = []; hal.ready = true;
    try { history.replaceState(null, '', location.href); } catch (e0) {}
    try { history.pushState({ rkTalk: 1, d: 0, path: [] }, '', location.href); } catch (e1) {}
    try { window.__talkNavDepth = 0; window.__talkNavPath = []; } catch (e2) {}
  }
  window.addEventListener('popstate', halOnPop);
  try { window.__talkSyncHistory = syncHistory; } catch (eSh0) {}

  function init() {
    syncViewportH();
    state.mode = 'fresh';   /* v805 — 첫 화면 42~45% */
    root.setAttribute('data-mode', 'fresh');
    root.setAttribute('data-pin', '0');
    root.setAttribute('data-view', state.view);
    root.setAttribute('data-pane', 'center');
    chips.forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-view') === state.view); });
    viewEls.home.classList.add('is-on');
    syncMicBtn();
    syncContUI();
    renderSlots();
    initGlassHome();   /* v802 — 홈 포트폴리오 무대 카드 3장 + 유리 폴더 5개 */
    initPeeks();       /* v802 (steering) — 포트폴리오 모서리 겹침(peek) 톡 → 정중앙으로 쓱 */
    initMarquee();
    initFolderArc();   /* v808 — 2안 하단 유리 반원 아크 메뉴 */
    initVolBar();
    initEdgeHold();
    initBgFx();       /* v804 — 배경 날씨·계절 효과(비·눈·계절 틴트·폭염·크리스마스) */
    try { initMulti(); } catch (eMmI) {}   /* v804 — 멀티 모니터 */
    try { initChatTrans(); } catch (eCtI) {}   /* v813c — 채팅창 투명 모드 [투명] */
    try { initGlassKb(); } catch (eGkbI) {}   /* v814 — 투명 모드 전용 반투명 유리 자판(천지인·두벌식) */
    try { bindRouteSum(); bindRoutePinPop(); } catch (eRtI) {}   /* v814 — 거리계산 요약 탭 박스 · 경로 핀 팝업 */
    try { zeroModeLoad(); } catch (eZmI) {}   /* v811 — 0원 무료 음성 모드 상태 복원 */
    try { initGoNow(); } catch (eGnI) {}      /* v811 — 바로출동 풀스크린 오버레이 */
    initFeedback();   /* v804 — 💬 피드백·개선 문의 입력 창 */
    try { initHomeSets(); } catch (eHs0) {}   /* v813 — 홈 원터치 세트 4종 */
    try { var vcfIn = document.getElementById('rk-vcf-input'); if (vcfIn) vcfIn.addEventListener('change', function () { try { rkVcfFiles(vcfIn.files); } catch (eVF) {} }); } catch (eVF0) {}
    initGuide();      /* v805 — 사용 설명서 초경량 5장 카드 */
    initLangToggle(); /* v805 — 외국인 음성 자동 감지 토글 */
    loadChatScale();
    initChatPinch();
    typeSndLoad();       /* v808 — 타건음 저장값/야간 기본 OFF */
    try { syncDockMetrics(); syncDeepClass(); } catch (eDkI) {}
    initTalkHistory();   /* v803 — 뒤로가기 앱 이탈 방지 히스토리 가드 */
    greeting();
    updateRekki();
    try { syncDaily(); } catch (eDyI0) {}
    updateGrabLabel();
    try { applyViewGuide(); } catch (eGvI) {}
    try { updateAuto(); } catch (eAuI) {}
    /* v805 — 채팅방 스크롤 = 사용자 활동 → 첫 화면(fresh) 종료 · 자동 말림 */
    try {
      /* v805 — 첫 화면에서 스크롤하면 대화 시작(자동 말림으로 전환). 시작 후에는 스크롤마다 noteActivity 하지 않는다(프로그램 스크롤로 말림이 되살아나는 것 방지) */
      chatPane.addEventListener('scroll', function () { if (!state.started) { state.started = true; noteActivity(); updateAuto(); } }, { passive: true });
      bubbles.addEventListener('scroll', function () { if (!state.started) { state.started = true; noteActivity(); updateAuto(); } }, { passive: true });
    } catch (eScI) {}
    /* 콜드 스타트 없이 두 번째 전환은 즉시 — 요금표는 지금 만들어 둔다 */
    setTimeout(buildFee, 300);
    prefetch();
    initAutoTalk();
    try { pfLoad(); regLoad(); } catch (ePfI) {}
    try { syncVolBar(); } catch (eSvI) {}
    try { filmApply(); requestAnimationFrame(filmApply); } catch (eFmI) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v804 — ① 배경 날씨·계절 효과(assets/rkb-eager.js #gt-rain · #gt-snow · gt-snowcap 이식)
            ② 멀티 모니터 2·3·4·5·6분할 + 꾹 눌러 자리 바꾸기
     ══════════════════════════════════════════════════════════════════════════ */

  /* ── ① 배경 날씨·계절 효과 ────────────────────────────────────────────
     · #talkWx 는 body 맨 뒤 배경 레이어(position:fixed · z-index:-1 · pointer-events:none) —
       흰 말풍선·진한 글씨 위로 절대 올라가지 않는다(가독성 100% 고정).
     · 은은함: 비 18% · 눈 22% · 눈캡 22% · 크리스마스 보케 20% (전부 25% 이하)
     · 계절 자동 틴트: 봄 벚꽃 파스텔 / 여름 바다 스카이·민트 / 가을 노을 크림 / 겨울 아이스 블루
     · 폭염(33°C+) 은은한 햇빛 무리 · 크리스마스 시즌(12/20~26) 따뜻한 보케·전구 포인트
     · 말/글: “눈 오는 느낌 보여줘” · “비 오는 느낌 보여줘” · “크리스마스 분위기” ·
              “배경 효과 꺼 줘” · “배경 효과 켜 줘” */
  var wxEl = $('#talkWx'), gtRain = $('#gt-rain'), gtSnow = $('#gt-snow'), wxBokeh = $('#wxBokeh');
  var BG_FX_KEY = 'rk_talk_bgfx_v1';
  var bgFx = { enabled: true, manual: '', temp: null, code: null, fetchedAt: 0 };
  function bgFxSeed() {
    /* rkb-eager.js seedWeatherFx 와 같은 방식(같은 개수·같은 낙하 애니메이션) */
    if (gtRain && !gtRain.getAttribute('data-on')) {
      gtRain.setAttribute('data-on', '1');
      var h1 = '';
      for (var i = 0; i < 32; i++) h1 += '<i style="left:' + ((i * 53 + 7) % 98) + '%;animation-duration:' + (0.78 + (i % 5) * 0.11).toFixed(2) + 's;animation-delay:' + ((i % 9) * 0.13).toFixed(2) + 's"></i>';
      gtRain.innerHTML = h1;
    }
    if (gtSnow && !gtSnow.getAttribute('data-on')) {
      gtSnow.setAttribute('data-on', '1');
      var h2 = '';
      for (var j = 0; j < 28; j++) h2 += '<i style="left:' + ((j * 47 + 11) % 97) + '%;animation-duration:' + (6.8 + (j % 4) * 1.5).toFixed(1) + 's;animation-delay:' + ((j % 7) * 0.7).toFixed(1) + 's"></i>';
      gtSnow.innerHTML = h2;
    }
    if (wxBokeh && !wxBokeh.getAttribute('data-on')) {
      wxBokeh.setAttribute('data-on', '1');
      var cols = ['#fde68a', '#fca5a5', '#86efac', '#93c5fd', '#fbcfe8', '#fdba74'];
      var h3 = '';
      for (var k = 0; k < 14; k++) {
        var sz = 7 + ((k * 7) % 10);
        h3 += '<i style="left:' + ((k * 37 + 5) % 94) + '%;top:' + ((k * 29 + 8) % 86) + '%;width:' + sz + 'px;height:' + sz + 'px;--bx:' + cols[k % cols.length] + ';animation-delay:' + ((k % 8) * 0.55).toFixed(2) + 's;animation-duration:' + (4.8 + (k % 5) * 0.7).toFixed(1) + 's"></i>';
      }
      wxBokeh.innerHTML = h3;
    }
  }
  function bgFxSeason(d) {
    var m = (d || new Date()).getMonth() + 1;
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }
  function bgFxIsXmas(d) {
    d = d || new Date();
    return d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26;
  }
  function bgFxSnowCode(c) { c = Number(c); return c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86; }
  function bgFxRainCode(c) { c = Number(c); return (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95; }
  function bgFxRender() {
    if (!wxEl) return;
    var on = !!bgFx.enabled;
    var season = bgFxSeason();
    var xmas = on && (bgFx.manual === 'xmas' || (!bgFx.manual && bgFxIsXmas()));
    var fx = '';
    if (on) {
      if (bgFx.manual === 'snow' || bgFx.manual === 'rain') fx = bgFx.manual;
      else if (!bgFx.manual && bgFx.code != null) {
        if (bgFxSnowCode(bgFx.code)) fx = 'snow';
        else if (bgFxRainCode(bgFx.code)) fx = 'rain';
      }
    }
    var heat = on && !bgFx.manual && bgFx.temp != null && Number(bgFx.temp) >= 33;
    wxEl.classList.toggle('is-off', !on);
    wxEl.setAttribute('data-season', on ? season : 'off');
    wxEl.setAttribute('data-fx', on ? fx : '');
    wxEl.setAttribute('data-xmas', xmas ? '1' : '0');
    wxEl.setAttribute('data-heat', heat ? '1' : '0');
    wxEl.setAttribute('data-manual', bgFx.manual || '');
    try {
      window.__talkBgFx = { enabled: on, manual: bgFx.manual || '', season: season, fx: on ? fx : '', xmas: xmas, heat: heat, temp: bgFx.temp, code: bgFx.code };
    } catch (eBfx) {}
  }
  function bgFxSave() { try { localStorage.setItem(BG_FX_KEY, JSON.stringify({ enabled: bgFx.enabled !== false })); } catch (e) {} }
  function bgFxLoad() {
    try {
      var j = JSON.parse(localStorage.getItem(BG_FX_KEY) || 'null');
      if (j && typeof j.enabled === 'boolean') bgFx.enabled = j.enabled;
    } catch (e) {}
  }
  function bgFxFetch(force) {
    var now = Date.now();
    if (!force && bgFx.fetchedAt && (now - bgFx.fetchedAt) < 600000) return;
    bgFx.fetchedAt = now;
    var lat = DEFAULT_LOC.lat, lng = DEFAULT_LOC.lng;
    try {
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lng + '&current=temperature_2m,weather_code&timezone=auto', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var c = j && j.current;
          if (!c || typeof c.temperature_2m === 'undefined') return;
          bgFx.temp = Math.round(Number(c.temperature_2m));
          bgFx.code = (typeof c.weather_code !== 'undefined') ? Number(c.weather_code) : null;
          bgFxRender();
          try { console.log('[talk] bgfx weather temp=' + bgFx.temp + ' code=' + bgFx.code); } catch (eBfxL) {}
        }).catch(function () {});
    } catch (e) {}
  }
  function matchBgFxCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var hasBg = /(배경|효과|분위기|테마|이펙트)/.test(t);
    if (/(배경|효과|분위기|테마|이펙트).{0,6}(꺼|끄|오프|off|없애|숨겨|정지|중지)/.test(t)) return { kind: 'bgfx', action: 'off' };
    if (/^효과(를|좀)?(꺼|끄|켜)(줘|봐|요)?$/.test(t)) return { kind: 'bgfx', action: (t.indexOf('꺼') >= 0 || t.indexOf('끄') >= 0) ? 'off' : 'on' };
    if (/(크리스마스|성탄|산타|캐롤)/.test(t) && !/(노래|틀어|재생|듣)/.test(t)) return { kind: 'bgfx', action: 'xmas' };
    /* v807h ⑥ — «비»·«눈» 글자 오매칭 차단: CCTV(시씨티비)·비용·비교·비상·비번·비고·비밀·비행기·준비·한눈(에 보여줘) 같은 비-날씨 단어가 있으면 날씨 효과로 잡지 않는다 */
    var NONWX_RAIN = /(시씨티비|씨씨티비|씨티비|시티비|cctv|비디오|비용|비교|비상|비번|비고|비밀|비행기|비닐|비누|비타민|준비|비품|비율|비중|비공개|비활성|비어|비워|비우|비켜|비키|비하|비판|비난|비웃|비춰|비추|비슷|비하면|비롯|비해|비할|비뚤|비대|비만|비기|비법|비책|비결|비서|빗나)/;
    var NONWX_SNOW = /(한눈|맨눈|눈금|눈높이|눈썹|눈가|눈동자|눈물|화면|늘려|줄여|눈에)/;
    /* 날씨 «비» 효과는 명시적 표현만: «비 오는 …» «비 내리게» «비 효과» «비 분위기» «비 배경» «비 틀어» «비 와줘» */
    var isRain = !NONWX_RAIN.test(t) && /(비(?:오는|오게|내리는|내리게|내려|효과|분위기|테마|배경|틀어|와줘|와|소리|느낌)|빗(?:소리|방울|효과|느낌)|장마(?:분위기|효과|느낌|배경)|우천(?:분위기|효과|느낌))/.test(t);
    if (isRain && !/(알려|어때|오는지|오나|왔|예보|올까|올지|[?？])/.test(t)) return { kind: 'bgfx', action: 'rain' };
    var isSnow = !NONWX_SNOW.test(t) && /(눈|폭설|함박눈|눈꽃|겨울).{0,10}(느낌|분위기|효과|테마|배경|보여|꾸미|내려|와|와줘)/.test(t);
    if (isSnow && !/(알려|어때|오는지|오나|왔|예보|올까|올지|[?？])/.test(t)) return { kind: 'bgfx', action: 'snow' };
    if (hasBg && /(눈|snow)/i.test(t) && !NONWX_SNOW.test(t)) return { kind: 'bgfx', action: 'snow' };
    if (hasBg && /(비|rain)/i.test(t) && !NONWX_RAIN.test(t)) return { kind: 'bgfx', action: 'rain' };
    if (/(배경|효과|분위기|테마|이펙트).{0,6}(켜|온|on|보여|나와|다시|살려)/.test(t)) return { kind: 'bgfx', action: 'on' };
    return null;
  }
  function applyBgFxCmd(cmd) {
    if (!cmd) return { action: 'on', reply: '네!' };
    bgFxSeed();
    if (cmd.action === 'off') {
      bgFx.enabled = false; bgFx.manual = '';
      bgFxSave(); bgFxRender();
      try { window.__talkBgFxLast = { action: 'off' }; } catch (e1) {}
      return { action: 'off', reply: '네! 배경 효과를 껐어요. 흰 말풍선과 글씨는 그대로 또렷해요.' };
    }
    if (cmd.action === 'on') {
      bgFx.enabled = true; bgFx.manual = '';
      bgFxSave(); bgFxFetch(true); bgFxRender();
      try { window.__talkBgFxLast = { action: 'on' }; } catch (e2) {}
      return { action: 'on', reply: '네! 배경 효과를 다시 켰어요. 계절에 맞는 은은한 배경으로 보여 드릴게요.' };
    }
    if (cmd.action === 'snow') {
      bgFx.enabled = true; bgFx.manual = 'snow'; bgFxSave(); bgFxRender();
      try { window.__talkBgFxLast = { action: 'snow' }; } catch (e3) {}
      return { action: 'snow', reply: '네! 눈 내리는 느낌으로 은은하게 꾸며 드렸어요. 말풍선 글씨는 그대로 선명해요.' };
    }
    if (cmd.action === 'rain') {
      bgFx.enabled = true; bgFx.manual = 'rain'; bgFxSave(); bgFxRender();
      try { window.__talkBgFxLast = { action: 'rain' }; } catch (e4) {}
      return { action: 'rain', reply: '네! 비 오는 느낌으로 은은하게 꾸며 드렸어요. 말풍선 글씨는 그대로 선명해요.' };
    }
    if (cmd.action === 'xmas') {
      bgFx.enabled = true; bgFx.manual = 'xmas'; bgFxSave(); bgFxRender();
      try { window.__talkBgFxLast = { action: 'xmas' }; } catch (e5) {}
      return { action: 'xmas', reply: '네! 크리스마스 분위기 — 은은한 전구 보케로 따뜻하게 꾸며 드렸어요.' };
    }
    return { action: 'on', reply: '네!' };
  }
  var bgFxTimer = 0;
  function initBgFx() {
    bgFxSeed(); bgFxLoad(); bgFxRender();
    bgFxFetch(false);
    clearInterval(bgFxTimer);
    bgFxTimer = setInterval(function () {
      try { bgFxFetch(false); if (bgFx.enabled) bgFxRender(); } catch (e) {}
    }, 600000);
  }

  /* ── ② 멀티 모니터: 2·3·4·5·6분할 + 꾹 눌러 자리 바꾸기 ────────────────
     · 말로: “2분할/3분할/4분할/5분할/6분할 해 줘” · “유튜브 4분할 해 줘”(4채널 멀티: 유튜브·뉴스·CCTV·영상)
             · “유튜브 쪼개 줘”(비디오월) · “CCTV 6분할”(전용 6분할) · “멀티 모니터 보여줘”
     · 혼합 추천 배치: 2 [지도·CCTV] / 3 [지도·CCTV·유튜브] / 4 [지도·CCTV·유튜브·요금표] / 5·6 추가
     · 소리 1칸만 ON(🔊 버튼으로 옮김 · CCTV 는 늘 무음) · 안 보이는 칸은 자동 일시정지(IntersectionObserver + 화면 전환) */
  var mmGrid = $('#mmGrid'), mmSub = $('#mmSub'), mmNote = $('#mmNote'), mmHomeBtn = $('#mmHomeBtn');
  var mm = { n: 4, layout: [], audio: 0, wall: false, keepOpen: false, pair: '', drag: null, pressTimer: 0, pressStart: null, swallowUntil: 0, io: null, tiles: [] };
  var MM_KINDS = {
    youtube: { label: '유튜브', ico: '▶', view: 'youtube' },
    news:    { label: '뉴스',   ico: '📰', view: null },
    cctv:    { label: 'CCTV',   ico: '📹', view: 'cctv' },
    video:   { label: '영상',   ico: '🎬', view: null },
    route:   { label: '경로·지도', ico: '🗺️', view: 'route' },
    fee:     { label: '표준 요금표', ico: '🧾', view: 'fee' },
    naver:   { label: '네이버', ico: '🟢', view: 'naver' },
    /* v813 — 뷔페집 원터치 세트 4종 전용 칸 */
    gonow:   { label: '바로출동 지도', ico: '🚨', view: null, special: 1 },
    consent: { label: '구난동의서', ico: '📄', view: null, special: 1 },
    invoice: { label: '표준요금 계산서', ico: '🧾', view: null, special: 1 },
    shorts:  { label: '레키 숏폼', ico: '🎬', view: null, special: 1 },
    karaoke: { label: '노래방', ico: '🎤', view: null, special: 1 },
    life:    { label: '보험사·휴게소', ico: '🏪', view: null, special: 1 }
  };
  /* v813 — 원터치 세트 4종 정의 + «+ 분할» 추가 순서(최대 6칸) */
  var HOME_SETS = {
    dispatch: { label: '출동', layout: ['gonow', 'cctv', 'consent'] },
    docs:     { label: '서류', layout: null },
    move:     { label: '이동', layout: ['route', 'cctv', 'life'] },
    rest:     { label: '휴식', layout: ['youtube', 'shorts', 'karaoke'] }
  };
  var MM_SET_ADD = {
    dispatch: ['cctv', 'route', 'consent', 'gonow', 'fee', 'youtube'],
    move:     ['cctv', 'route', 'life', 'youtube', 'consent', 'fee'],
    rest:     ['youtube', 'shorts', 'karaoke', 'video', 'news', 'route'],
    docs:     ['consent', 'fee', 'invoice', 'route', 'youtube', 'cctv']
  };
  var MM_PRESET = {
    2: ['route', 'cctv'],
    3: ['route', 'cctv', 'youtube'],
    4: ['route', 'cctv', 'youtube', 'fee'],
    5: ['route', 'cctv', 'youtube', 'fee', 'news'],
    6: ['route', 'cctv', 'youtube', 'fee', 'news', 'naver']
  };
  var MM_YT4 = ['youtube', 'news', 'cctv', 'video'];
  var mmYtIdCache = {};
  function mmYtId(kind) {
    if (kind === 'youtube' || kind === 'wall') {
      if (ytState.items && ytState.items[0] && ytState.items[0].id) return Promise.resolve(ytState.items[0].id);
    }
    var key = (kind === 'news') ? 'news' : 'youtube';
    if (mmYtIdCache[key]) return mmYtIdCache[key];
    var q = key === 'news' ? 'YTN 뉴스' : '긴급출동 렉카';
    mmYtIdCache[key] = fetchJSON(W + '/api/yt-search?q=' + encodeURIComponent(q) + '&n=1', { method: 'GET', cache: 'no-store' }, 8000)
      .then(function (j) { return (j && j.ok && j.items && j.items[0] && j.items[0].id) ? j.items[0].id : ''; })
      .catch(function () { return ''; });
    return mmYtIdCache[key];
  }
  function mmAfterResize() {
    /* v814 — 멀티 모니터 높이 변경(고무줄 고정/자동) 뒤: 가로 100% 유지 확인 + 내부 지도/리사이즈 반영 */
    try {
      var host = mmGrid || document.getElementById('mmGrid');
      var vw = document.querySelector('.tr-app-views > .tr-view[data-view="multi"]');
      if (vw) vw.style.removeProperty('transform');
      if (host) host.style.removeProperty('transform');
      try { if (window.rkCmap && rkCmap.map && rkCmap.map.invalidateSize) rkCmap.map.invalidateSize(); } catch (e0) {}
      try { var lmaps = document.querySelectorAll('.leaflet-container'); for (var i = 0; i < lmaps.length; i++) { var lf = lmaps[i]; if (lf && lf._leaflet_id && window.L) { /* leaflet 컨테이너는 자체 크기 추적 */ } } } catch (e1) {}
      if (host) { var r = host.getBoundingClientRect(); window.__talkMultiFit = { w: Math.round(r.width), h: Math.round(r.height), vw: Math.round(vw ? vw.getBoundingClientRect().width : 0), t: Date.now() }; }
    } catch (e) {}
  }
  function mmMiniMapHtml() {
    var lat = DEFAULT_LOC.lat, lng = DEFAULT_LOC.lng, z = 12, world = 256 * Math.pow(2, z);
    var cx = (lng + 180) / 360 * world;
    var s = Math.sin(lat * Math.PI / 180); s = Math.max(-0.9999, Math.min(0.9999, s));
    var cy = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world;
    var tx = Math.floor(cx / 256), ty = Math.floor(cy / 256);
    var h = '<div class="tr-mm-map">';
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      h += '<img alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + (tx + dx) + '/' + (ty + dy) + '.png" style="left:calc(50% + ' + Math.round((tx + dx) * 256 - cx) + 'px);top:calc(50% + ' + Math.round((ty + dy) * 256 - cy) + 'px)">';
    }
    h += '<span class="tr-mm-pin" aria-hidden="true"><img src="' + REKKI_PIN_IMG + '" alt=""></span></div>';
    return h;
  }
  function mmFeeHtml() {
    var h = '<div class="tr-mm-mini-fee"><table><thead><tr><th>km</th><th>1구간</th><th>2구간</th><th>3구간</th><th>4구간</th><th>5구간</th></tr></thead><tbody>';
    for (var i = 0; i < FEE_ROWS.length && i < 12; i++) {
      var r = FEE_ROWS[i];
      h += '<tr><td>' + r[0] + '</td>' + r[1].map(function (v) { return '<td>' + (v / 10000).toFixed(1) + '</td>'; }).join('') + '</tr>';
    }
    return h + '</tbody></table></div>';
  }
  function mmTileHtml(kind, i) {
    var k = MM_KINDS[kind] || MM_KINDS.youtube;
    var body = '<div class="tr-mm-ph">불러오는 중…</div>';
    if (kind === 'fee') body = mmFeeHtml();
    else if (kind === 'route') body = mmMiniMapHtml();
    else if (kind === 'naver') body = '<div class="tr-mm-naver"><span>네이버</span><button type="button" data-mm-full="' + i + '">열기</button></div>';
    else if (kind === 'video') body = '<video class="tr-mm-vid" muted playsinline loop preload="none" poster="assets/rekki-60s-ad-poster.jpg?v=805"></video>';   /* v811 — 정지 포스터 썸네일(활성/터치 1칸만 라이브) */
    else if (kind === 'cctv') body = '<div class="tr-mm-ph">CCTV 찾는 중…</div>';
    else if (kind === 'gonow') body = mmMiniMapHtml() + '<span class="tr-mm-sp-badge">🚨 바로출동 지도 · 톡 하면 열려요</span>';
    else if (kind === 'consent') body = '<div class="tr-mm-sp"><i aria-hidden="true">📄</i><b>구난동의서</b><span>별지 제15호 · <i class="tr-mm-nw">서명·저장</i></span><em>톡 하면 열려요</em></div>';
    else if (kind === 'invoice') body = '<div class="tr-mm-sp"><i aria-hidden="true">🧾</i><b>표준요금 계산서</b><span>공식 양식 · 1원 단위</span><em>톡 하면 열려요</em></div>';
    else if (kind === 'shorts') body = '<div class="tr-mm-sp"><i aria-hidden="true">🎬</i><b>레키 숏폼</b><span>60초 광고 · 숏폼 영상</span><em>톡 하면 열려요</em></div>';
    else if (kind === 'karaoke') body = '<div class="tr-mm-sp"><i aria-hidden="true">🎤</i><b>노래방</b><span>유튜브·가요 검색</span><em>톡 하면 열려요</em></div>';
    else if (kind === 'life') body = '<div class="tr-mm-sp"><i aria-hidden="true">🏪</i><b>보험사 · 휴게소</b><span>보험사 전화 · 졸음쉼터</span><em>톡 하면 열려요</em></div>';
    return '<div class="tr-mm-tile' + (i === mm.audio ? ' is-audio' : '') + '" data-kind="' + kind + '" data-i="' + i + '">'
      + '<div class="tr-mm-cap"><span class="tr-mm-ico" aria-hidden="true">' + k.ico + '</span><b>' + esc(k.label) + '</b>'
      + '<button type="button" class="tr-mm-snd" data-mm-snd="' + i + '" aria-pressed="' + (i === mm.audio ? 'true' : 'false') + '" aria-label="' + esc(k.label) + ' 소리 켜기·끄기">' + (i === mm.audio ? '🔊' : '🔇') + '</button>'
      + '<button type="button" class="tr-mm-full" data-mm-full="' + i + '" aria-label="' + esc(k.label) + ' 크게 보기">⤢</button></div>'
      + '<div class="tr-mm-body" data-mm-body="' + i + '">' + body + '</div></div>';
  }
  function mmYtCmd(tile, func, args) {
    var f = tile ? $('iframe.tr-mm-yt', tile) : null;
    if (!f || !f.contentWindow) return;
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e) {}
  }
  function mmApplyAudioTile(tile) {
    if (!tile) return;
    var i = Number(tile.getAttribute('data-i'));
    var on = i === mm.audio;
    var kind = tile.getAttribute('data-kind');
    tile.classList.toggle('is-audio', on);
    var snd = $('.tr-mm-snd', tile);
    if (snd) { snd.setAttribute('aria-pressed', on ? 'true' : 'false'); snd.textContent = on ? '🔊' : '🔇'; }
    if (kind === 'youtube' || kind === 'news') {
      mmYtCmd(tile, on ? 'unMute' : 'mute');
      if (on) { mmYtCmd(tile, 'setVolume', [Math.round((state.muted ? 0 : state.vol) * 100)]); }
    } else if (kind === 'video') {
      var v = $('video', tile);
      if (v) { try { v.muted = !on; if (on) v.volume = state.muted ? 0 : state.vol; } catch (e1) {} }
    } else if (kind === 'cctv') {
      var vc = $('video', tile);
      if (vc) { try { vc.muted = true; } catch (e2) {} }   /* CCTV 는 늘 무음 */
    }
    /* v811 — 활성(소리) 칸은 라이브로 전환 · 나머지는 정지 썸네일 유지(최대 2칸) */
    if (on && (kind === 'youtube' || kind === 'news' || kind === 'cctv' || kind === 'video')) {
      if (!mmIsLiveTile(tile)) { try { mmGoLive(tile); } catch (eGl) {} }
    }
  }
  function mmApplyAudio() { if (mmGrid) $$('.tr-mm-tile', mmGrid).forEach(mmApplyAudioTile); }

  /* ══ v811 — 멀티 모니터 0.1초 썸네일 속도전 ══════════════════════════════
     · 기본 로드: 모든 칸이 정지 썸네일(유튜브 i.ytimg · CCTV 스틸/안내 · 영상 포스터) 우선 — 즉시 표시
     · 활성(소리) 칸 + 터치한 칸, 최대 2칸만 라이브(iframe/HLS) 전환 → 구형폰 발열·지연 최소화 */
  function mmIsMediaKind(kind) { return kind === 'youtube' || kind === 'news' || kind === 'cctv' || kind === 'video'; }
  function mmIsLiveTile(tile) { return !!(tile && tile.classList.contains('is-live')); }
  function mmUpdateState() {
    try {
      var tiles = mmGrid ? $$('.tr-mm-tile', mmGrid) : [];
      window.__talkMulti = { n: mm.n, layout: mm.layout.slice(), audio: mm.audio, wall: !!mm.wall,
        live: tiles.filter(function (t) { return t.classList.contains('is-live'); }).map(function (t) { return Number(t.getAttribute('data-i')); }),
        thumbs: tiles.filter(function (t) { return t.classList.contains('is-thumb'); }).length, maxLive: 2 };
    } catch (e0) {}
  }
  function mmTrimLive(except) {
    /* 라이브 2칸 상한: 활성(audio) 칸은 유지, 터치 칸은 최근 것 우선 — 오래된 것부터 썸네일로 되돌린다 */
    if (!mmGrid) return;
    var tiles = $$('.tr-mm-tile.is-live', mmGrid);
    if (tiles.length <= 2) return;
    var audioTile = $('.tr-mm-tile.is-audio', mmGrid);
    var pool = tiles.filter(function (t) { return t !== except && t !== audioTile; }).sort(function (a, b) { return (a._mmLiveAt || 0) - (b._mmLiveAt || 0); });
    while (tiles.length > 2 && pool.length) {
      var t = pool.shift();
      if (t && !t.classList.contains('is-audio')) { mmReleaseLive(t); tiles = $$('.tr-mm-tile.is-live', mmGrid); }
      else break;
    }
  }
  function mmReleaseLive(tile) {
    if (!tile || tile.classList.contains('is-audio')) return;
    var kind = tile.getAttribute('data-kind');
    if (tile._mmHls) { try { tile._mmHls.destroy(); } catch (e0) {} tile._mmHls = null; }
    tile._mmLiveReady = false;
    tile.classList.remove('is-live'); tile.classList.add('is-thumb');
    var body = $('.tr-mm-body', tile);
    if (!body) return;
    if (kind === 'video') {
      var v = $('video', tile);
      if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e1) {} }
    } else if (kind === 'cctv') {
      var it = tile._mmIt;
      if (!(it && it.kind === 'img')) body.innerHTML = '<div class="tr-mm-thumbwrap tr-mm-cctvthumb"><span class="tr-mm-playbadge">📹</span><b>' + esc((it && it.name) || '도로 CCTV') + '</b><i>탭하면 실시간</i></div>';
    } else if (kind === 'youtube' || kind === 'news') {
      var id = tile.getAttribute('data-vid') || tile._mmId || '';
      if (id) body.innerHTML = '<div class="tr-mm-thumbwrap"><img class="tr-mm-thumb" alt="" src="https://i.ytimg.com/vi/' + esc(id) + '/mqdefault.jpg"><span class="tr-mm-playbadge">▶</span><i class="tr-mm-playtx">탭하면 재생</i></div>';
      else body.innerHTML = '<div class="tr-mm-ph">썸네일 준비 중…</div>';
    }
    mmUpdateState();
  }
  function mmGoLive(tile) {
    if (!tile || !tile.parentNode) return false;
    var kind = tile.getAttribute('data-kind');
    if (kind === 'route' || kind === 'fee' || kind === 'naver') return false;
    var body = $('.tr-mm-body', tile); if (!body) return false;
    if (kind === 'youtube' || kind === 'news') {
      var id = tile.getAttribute('data-vid') || tile._mmId || '';
      if (!id) {
        mmYtId(kind).then(function (id2) { if (!id2 || !tile.parentNode) return; tile._mmId = id2; tile.setAttribute('data-vid', id2); mmGoLive(tile); });
        return true;
      }
      tile.classList.add('is-live'); tile.classList.remove('is-thumb');
      if ($('iframe.tr-mm-yt', tile)) { tile._mmLiveReady = true; tile._mmLiveAt = Date.now(); mmYtCmd(tile, 'playVideo'); mmApplyAudioTile(tile); mmUpdateState(); return true; }
      var f = document.createElement('iframe');
      f.className = 'tr-mm-yt'; f.setAttribute('data-vid', id);
      f.setAttribute('title', (MM_KINDS[kind] && MM_KINDS[kind].label) || '영상');
      f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.src = 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&mute=1&playsinline=1&rel=0&loop=1&playlist=' + encodeURIComponent(id) + '&enablejsapi=1';
      body.innerHTML = ''; body.appendChild(f);
      tile._mmLiveReady = true; tile._mmLiveAt = Date.now();
      mmApplyAudioTile(tile);
      mmUpdateState();
      return true;
    }
    if (kind === 'video') {
      var v = $('video.tr-mm-vid', tile);
      if (!v) return false;
      tile.classList.add('is-live'); tile.classList.remove('is-thumb');
      if (!v.getAttribute('src')) v.setAttribute('src', 'assets/rekki-family-movie-v794.mp4');
      var isAud = Number(tile.getAttribute('data-i')) === mm.audio;
      try { v.muted = !isAud; v.volume = state.muted ? 0 : state.vol; } catch (e1) {}
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
      tile._mmLiveReady = true; tile._mmLiveAt = Date.now();
      mmApplyAudioTile(tile);
      mmUpdateState();
      return true;
    }
    if (kind === 'cctv') {
      var it = tile._mmIt;
      if (!it) {
        /* v813b — 목록이 비어도 캐시 → 부곡동 기본 좌표 폴백 → 자동 재시도로 라이브 영상까지 이어 간다 */
        var mmTryCctvGo = function (n) {
          fetchCctvDoc(n > 1).then(function (doc) {
            if (!tile.parentNode) return;
            var it0 = ((doc && doc.items) || [])[0];
            if (it0) { tile._mmIt = it0; mmGoLive(tile); return; }
            var c0 = cctvLastGoodDoc();
            if (c0 && c0.items && c0.items[0]) { tile._mmIt = c0.items[0]; mmGoLive(tile); return; }
            if (n === 1) {
              cctvFetchAt(DEFAULT_LOC, 12).then(function (j2) {
                if (!tile.parentNode) return;
                var it2 = ((j2 && j2.items) || [])[0];
                if (it2) { cctvState.doc = j2; cctvRememberDoc(j2); tile._mmIt = it2; mmGoLive(tile); return; }
                if (n < 4) setTimeout(function () { if (tile.parentNode) mmTryCctvGo(n + 1); }, 1300 * n);
              });
              return;
            }
            if (n < 4) setTimeout(function () { if (tile.parentNode) mmTryCctvGo(n + 1); }, 1300 * n);
          });
        };
        mmTryCctvGo(1);
        return true;
      }
      if (it.kind === 'img') {
        tile.classList.add('is-live'); tile.classList.remove('is-thumb');
        if (!$('img.tr-mm-vid', tile)) { var im = document.createElement('img'); im.className = 'tr-mm-vid'; im.alt = ''; body.innerHTML = ''; body.appendChild(im); }
        var im2 = $('img.tr-mm-vid', tile);
        if (im2) im2.src = it.stream + (it.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
        tile._mmLiveReady = true; tile._mmLiveAt = Date.now();
        mmUpdateState();
        return true;
      }
      tile.classList.add('is-live'); tile.classList.remove('is-thumb');
      var vv = makeVideo(); vv.className = 'tr-mm-vid';
      body.innerHTML = ''; body.appendChild(vv);
      try {
        if (window.Hls && window.Hls.isSupported()) {
          var h = new window.Hls({ lowLatencyMode: false, maxBufferLength: 6 });
          h.loadSource(it.stream); h.attachMedia(vv); tile._mmHls = h;
        } else { vv.src = it.stream; }
      } catch (eC) { try { vv.src = it.stream; } catch (eC2) {} }
      try { var pl = vv.play(); if (pl && pl.catch) pl.catch(function () {}); } catch (eC3) {}
      tile._mmLiveReady = true; tile._mmLiveAt = Date.now();
      mmUpdateState();
      return true;
    }
    return false;
  }
  function mmLoadTile(tile) {
    var kind = tile.getAttribute('data-kind');
    var body = $('.tr-mm-body', tile); if (!body) return;
    if (kind === 'gonow' || kind === 'consent' || kind === 'invoice' || kind === 'shorts' || kind === 'karaoke' || kind === 'life') return;
    if (kind === 'youtube' || kind === 'news') {
      mmYtId(kind).then(function (id) {
        if (!tile.parentNode) return;
        if (!id) { if (!mmIsLiveTile(tile)) body.innerHTML = '<div class="tr-mm-ph">영상을 찾지 못했어요</div>'; return; }
        tile._mmId = id; tile.setAttribute('data-vid', id);
        /* v811 — 0.1초 정지 썸네일 우선: 유튜브 iframe(플레이어)은 활성/터치한 칸만 */
        if (!mmIsLiveTile(tile)) {
          body.innerHTML = '<div class="tr-mm-thumbwrap"><img class="tr-mm-thumb" alt="" src="https://i.ytimg.com/vi/' + esc(id) + '/mqdefault.jpg"><span class="tr-mm-playbadge">▶</span><i class="tr-mm-playtx">탭하면 재생</i></div>';
          tile.classList.add('is-thumb');
        }
        mmUpdateState();
      });
    } else if (kind === 'cctv') {
      /* v813b — 위치 미획득/지연·일시 실패로 빈 목록이 와도 빈 화면으로 굳지 않는다:
         최근 성공 캐시 → 부곡동 기본 좌표(37.3345, 126.8636) 직접 조회 → 짧은 간격 자동 재시도(최대 4회) */
      var mmCctvApply = function (items) {
        if (!tile.parentNode || !items || !items.length) return false;
        var it = items[0];
        tile._mmIt = it;
        if (it.kind === 'img') {
          if (!$('img.tr-mm-vid, video.tr-mm-vid', tile)) {
            var im = document.createElement('img'); im.className = 'tr-mm-vid'; im.alt = ''; im.src = it.stream;
            body.innerHTML = ''; body.appendChild(im);
          }
          if (!mmIsLiveTile(tile)) tile.classList.add('is-thumb');
        } else if (!mmIsLiveTile(tile)) {
          body.innerHTML = '<div class="tr-mm-thumbwrap tr-mm-cctvthumb"><span class="tr-mm-playbadge">📹</span><b>' + esc(it.name || '도로 CCTV') + '</b><i>' + (it.distKm != null ? esc(it.distKm + 'km · ') : '') + '탭하면 실시간</i></div>';
          tile.classList.add('is-thumb');
        }
        tile.classList.remove('is-cctv-wait');
        mmUpdateState();
        try { window.__talkMmCctv = { tile: Number(tile.getAttribute('data-i')), tries: tile._mmCctvTries || 1, name: it.name || '', cached: !!tile._mmCctvCached }; } catch (eMc) {}
        return true;
      };
      var mmCctvLater = function () {
        if (!tile.parentNode) return;
        if ((tile._mmCctvTries || 0) >= 4) {
          body.innerHTML = '<div class="tr-mm-ph">주변 도로 CCTV가 없어요<em class="tr-mm-retry">톡 하면 다시 찾기</em></div>';
          tile.classList.add('is-cctv-wait');
          return;
        }
        tile.classList.add('is-cctv-wait');
        if (!mmIsLiveTile(tile)) body.innerHTML = '<div class="tr-mm-ph">CCTV 다시 찾는 중…</div>';
        clearTimeout(tile._mmCctvTimer);
        tile._mmCctvTimer = setTimeout(function () { if (tile.parentNode) mmCctvLoad(); }, 1200 * (tile._mmCctvTries || 1));
      };
      var mmCctvLoad = function () {
        tile._mmCctvTries = (tile._mmCctvTries || 0) + 1;
        var tr = tile._mmCctvTries;
        fetchCctvDoc(tr > 1).then(function (doc) {
          if (!tile.parentNode || mmIsLiveTile(tile)) return;
          var items = (doc && doc.items) || [];
          if (items.length) { mmCctvApply(items); return; }
          var cache = cctvLastGoodDoc();
          if (cache && cache.items && cache.items.length) { tile._mmCctvCached = true; mmCctvApply(cache.items); return; }
          if (tr === 1) {
            cctvFetchAt(DEFAULT_LOC, 12).then(function (j2) {
              if (!tile.parentNode || mmIsLiveTile(tile)) return;
              var it2 = (j2 && j2.items) || [];
              if (it2.length) { cctvState.doc = j2; cctvRememberDoc(j2); mmCctvApply(it2); return; }
              mmCctvLater();
            });
            return;
          }
          mmCctvLater();
        });
      };
      body.innerHTML = '<div class="tr-mm-ph">CCTV 찾는 중…</div>';
      mmCctvLoad();
    } else if (kind === 'video') {
      tile.classList.add('is-thumb');   /* 포스터만 있는 정지 썸네일 — 활성/터치한 칸만 실제 로드·재생 */
    }
  }
  function mmPauseTile(t) {
    if (!t) return;
    if (!mmIsLiveTile(t)) return;   /* v811 — 정지 썸네일은 건드리지 않는다 */
    var v = $('video', t);
    if (v) { try { v.pause(); } catch (e) {} }
    if (t._mmHls) { try { t._mmHls.stopLoad(); } catch (e2) {} }
    mmYtCmd(t, 'pauseVideo');
  }
  function mmResumeTile(t) {
    if (!t || state.view !== 'multi') return;
    if (!mmIsLiveTile(t)) return;   /* v811 — 정지 썸네일은 그대로(활성/터치 1~2칸만 라이브) */
    var v = $('video', t);
    if (v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    if (t._mmHls) { try { t._mmHls.startLoad(); } catch (e2) {} }
    mmYtCmd(t, 'playVideo');
    mmApplyAudioTile(t);
  }
  function mmPauseAll() {
    if (!mmGrid) return;
    $$('.tr-mm-tile', mmGrid).forEach(mmPauseTile);
    try { window.__talkMmPaused = (window.__talkMmPaused || 0) + 1; } catch (e) {}
  }
  function mmResumeVisible() {
    if (!mmGrid) return;
    $$('.tr-mm-tile', mmGrid).forEach(function (t) { if (!t.classList.contains('is-offscreen')) mmResumeTile(t); });
  }
  /* 멀티 타일이 소리·영상 재생 중인지 — 쉿 모드(무음 자막 응답) 판정에 쓰임 */
  function mmPlaying() {
    if (state.view !== 'multi' || !mmGrid) return false;
    var tiles = $$('.tr-mm-tile', mmGrid);
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      if (!t.classList.contains('is-audio')) continue;
      var f = $('iframe.tr-mm-yt', t);
      if (f && f.getAttribute('data-vid')) return true;
      var v = $('video', t);
      if (v && !v.paused && !v.muted) return true;
    }
    return false;
  }
  function mmObserve() {
    try {
      if (mm.io) { mm.io.disconnect(); mm.io = null; }
      if (!window.IntersectionObserver || !mmGrid) return;
      mm.io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var t = en.target && en.target.closest ? en.target.closest('.tr-mm-tile') : null;
          if (!t) return;
          t.classList.toggle('is-offscreen', !en.isIntersecting);
          if (en.isIntersecting && state.view === 'multi') mmResumeTile(t); else mmPauseTile(t);
        });
      }, { threshold: 0.15 });
      $$('.tr-mm-body', mmGrid).forEach(function (b) { mm.io.observe(b); });
    } catch (e) {}
  }
  function mmTileAtPoint(x, y, skip) {
    var best = null;
    $$('.tr-mm-tile', mmGrid).forEach(function (t) {
      if (t === skip) return;
      var r = t.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) best = t;
    });
    return best;
  }
  function mmSwapTiles(a, b) {
    if (!a || !b || a === b || !mmGrid) return;
    var ia = Number(a.getAttribute('data-i')), ib = Number(b.getAttribute('data-i'));
    var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    var ta = mm.layout[ia], tb = mm.layout[ib];
    mm.layout[ia] = tb; mm.layout[ib] = ta;
    var ph = document.createElement('span'); ph.style.display = 'none';
    a.parentNode.insertBefore(ph, a);
    b.parentNode.insertBefore(a, b);
    ph.parentNode.insertBefore(b, ph);
    ph.parentNode.removeChild(ph);
    a.setAttribute('data-i', String(ib)); b.setAttribute('data-i', String(ia));
    [[a, ib], [b, ia]].forEach(function (p) {
      $$('[data-mm-snd],[data-mm-full]', p[0]).forEach(function (btn) {
        if (btn.hasAttribute('data-mm-snd')) btn.setAttribute('data-mm-snd', String(p[1]));
        if (btn.hasAttribute('data-mm-full')) btn.setAttribute('data-mm-full', String(p[1]));
      });
    });
    if (mm.audio === ia) mm.audio = ib; else if (mm.audio === ib) mm.audio = ia;
    [[a, ra], [b, rb]].forEach(function (p) {
      var el = p[0], r0 = p[1], r1 = el.getBoundingClientRect();
      var dx = r0.left - r1.left, dy = r0.top - r1.top;
      if (!dx && !dy) return;
      el.style.transition = 'none';
      el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.04)';
      requestAnimationFrame(function () {
        el.style.transition = 'transform .42s cubic-bezier(.2,1.35,.3,1), box-shadow .2s ease';
        el.style.transform = '';
        setTimeout(function () { el.style.transition = ''; el.style.transform = ''; }, 470);
      });
    });
    mmApplyAudio();
    try { mmTrimLive(); } catch (eSwT) {}
    try { window.__talkMmLayout = mm.layout.slice(); } catch (eSwL) {}
    mmUpdateState();
  }
  function mmBindTiles() {
    if (!mmGrid) return;
    $$('.tr-mm-tile', mmGrid).forEach(function (tile) {
      tile.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('.tr-mm-snd, .tr-mm-full')) return;
        var st = { tile: tile, id: e.pointerId, x: e.clientX, y: e.clientY, dragging: false };
        mm.pressStart = st;
        clearTimeout(mm.pressTimer);
        mm.pressTimer = setTimeout(function () {
          if (mm.pressStart !== st) return;
          st.dragging = true; mm.drag = st;
          tile.classList.add('is-lift');
          try { if (navigator.vibrate) navigator.vibrate(14); } catch (e1) {}
          try { window.__talkMmDrag = true; } catch (e2) {}
        }, 420);
        try { tile.setPointerCapture(e.pointerId); } catch (e3) {}
      });
      tile.addEventListener('pointermove', function (e) {
        var st = mm.pressStart; if (!st || e.pointerId !== st.id) return;
        if (!st.dragging) {
          if (Math.abs(e.clientX - st.x) > 8 || Math.abs(e.clientY - st.y) > 8) { clearTimeout(mm.pressTimer); mm.pressStart = null; }
          return;
        }
        var over = mmTileAtPoint(e.clientX, e.clientY, st.tile);
        if (over) mmSwapTiles(st.tile, over);
      });
      function endTile(e) {
        var st = mm.pressStart;
        if (!st || (e.pointerId !== undefined && e.pointerId !== st.id)) return;
        clearTimeout(mm.pressTimer);
        if (st.dragging) {
          mm.swallowUntil = Date.now() + 350;
          try { window.__talkMmSwapped = (window.__talkMmSwapped || 0) + 1; } catch (e4) {}
        }
        st.tile.classList.remove('is-lift');
        if (mm.drag === st) mm.drag = null;
        mm.pressStart = null;
      }
      tile.addEventListener('pointerup', endTile);
      tile.addEventListener('pointercancel', endTile);
    });
    if (mmGrid._mmClickBound) return;
    mmGrid._mmClickBound = true;
    mmGrid.addEventListener('click', function (e) {
      if (Date.now() < mm.swallowUntil) { e.preventDefault(); e.stopPropagation(); return; }
      var t = e.target;
      if (!t || !t.closest) return;
      var snd = t.closest('.tr-mm-snd');
      var tile = t.closest('.tr-mm-tile');
      if (!tile) return;
      var i = Number(tile.getAttribute('data-i'));
      if (snd) {
        e.preventDefault(); e.stopPropagation();
        mm.audio = i;   /* 소리 1칸만 ON — 누른 칸으로 옮긴다 */
        mmApplyAudio();
        try { if (mmIsMediaKind(tile.getAttribute('data-kind'))) mmGoLive(tile); mmTrimLive(tile); } catch (eGl1) {}
        mmUpdateState();
        return;
      }
      var full = t.closest('.tr-mm-full');
      if (full) { e.preventDefault(); mmExpandTile(tile); return; }
      /* v811 — 정지 썸네일을 톡 → 그 칸만 라이브 전환(최대 2칸) · 라이브 칸을 톡 → 크게 보기
         (pointer capture 로 click 대상이 타일로 바뀌는 경우가 있어 좌표로 본문 판정) */
      var hitBody = t.closest('.tr-mm-body');
      if (!hitBody && typeof e.clientX === 'number' && e.clientX > 0) {
        try { var el0 = document.elementFromPoint(e.clientX, e.clientY); if (el0 && el0.closest && el0.closest('.tr-mm-body') && el0.closest('.tr-mm-tile') === tile) hitBody = el0.closest('.tr-mm-body'); } catch (eHp0) {}
      }
      if (t.closest('.tr-mm-naver button')) { e.preventDefault(); mmExpandTile(tile); return; }
      if (hitBody) {
        e.preventDefault();
        if (tile.classList.contains('is-thumb') && mmIsMediaKind(tile.getAttribute('data-kind'))) {
          mmGoLive(tile); mmTrimLive(tile);
          try { window.__talkMmGoLive = (window.__talkMmGoLive || 0) + 1; } catch (eGl0) {}
          return;
        }
        mmExpandTile(tile);
      }
    });
  }
  function mmExpandTile(tile) {
    var kind = tile ? tile.getAttribute('data-kind') : '';
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    /* v813 — 세트 전용 칸은 각각의 실제 화면으로 바로 */
    if (kind === 'gonow') { try { openGoNow({}); } catch (eG0) {} try { window.__talkMmExpand = kind; } catch (eG1) {} return; }
    if (kind === 'consent') { try { openDocSet('consent'); } catch (eC0) {} try { window.__talkMmExpand = kind; } catch (eC1) {} return; }
    if (kind === 'invoice') { try { openDocSet('invoice'); } catch (eI0) {} try { window.__talkMmExpand = kind; } catch (eI1) {} return; }
    if (kind === 'shorts') { try { openTalkBundle('tv', 'shorts'); } catch (eS0) {} try { window.__talkMmExpand = kind; } catch (eS1) {} return; }
    if (kind === 'karaoke') { try { openTalkBundle('karaoke'); } catch (eK0) {} try { window.__talkMmExpand = kind; } catch (eK1) {} return; }
    if (kind === 'life') { try { openTalkBundle('life'); } catch (eL0) {} try { window.__talkMmExpand = kind; } catch (eL1) {} return; }
    var v = (MM_KINDS[kind] && MM_KINDS[kind].view) || (kind === 'naver' ? 'naver' : '');
    if (!v) return;
    openViewFrom(v, 'right');
    noteActivity(); updateAuto();
    try { window.__talkMmExpand = kind; } catch (e) {}
  }
  /* v813 — 세트 실행 후 «＋ 분할» 셀프로 모니터 칸 추가(발열 방지 안전 상한 6칸) */
  function mmAddPane() {
    if (state.view !== 'multi') return false;
    if (mm.n >= 6) { try { showOverSixNotice('multi', 7); } catch (eN) {} try { window.__talkMmAddPane = { n: mm.n, max: 6, added: '', full: true }; } catch (eN2) {} return false; }
    var add = mm.addOrder || (mm.set && MM_SET_ADD[mm.set]) || MM_PRESET[mm.n + 1] || MM_PRESET[6];
    var pick = '';
    for (var i = 0; i < add.length; i++) { if (mm.layout.indexOf(add[i]) < 0) { pick = add[i]; break; } }
    if (!pick) pick = add[mm.n % add.length] || 'youtube';
    var nl = mm.layout.slice(); nl.push(pick);
    var n = Math.min(6, nl.length);
    mm.n = n; mm.layout = nl.slice(0, n);
    mm.audio = Math.max(0, Math.min(n - 1, mm.audio | 0));
    mmRender();
    try { window.__talkMmAddPane = { n: mm.n, max: 6, added: pick, layout: mm.layout.slice(), full: mm.n >= 6 }; } catch (eA) {}
    return true;
  }
  function mmSyncAddBtn() {
    var b = document.getElementById('mmAddPane'); if (!b) return;
    b.hidden = (state.view !== 'multi');
    b.textContent = mm.n >= 6 ? '＋ 분할 (최대 6칸)' : ('＋ 분할 ' + mm.n + '/6');
    b.disabled = mm.n >= 6;
    b.setAttribute('aria-disabled', mm.n >= 6 ? 'true' : 'false');
  }
  function initHomeSets() {
    var box = document.getElementById('homeSets');
    if (box && !box.__rkBound) {
      box.__rkBound = 1;
      box.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var b = t.closest('[data-hset]');
        if (b) { runHomeSet(b.getAttribute('data-hset')); return; }
        if (t.closest('#homeSetsMore')) {
          var hv = viewEls.home || document.querySelector('.tr-view-home');
          var on = !(hv && hv.classList.contains('is-more'));
          if (hv) hv.classList.toggle('is-more', on);
          var mb = document.getElementById('homeSetsMore');
          if (mb) { mb.textContent = on ? '세트 4개로 접기 ▴' : '전체 메뉴 16카드 더보기 ▾'; mb.setAttribute('aria-expanded', on ? 'true' : 'false'); }
          try { window.__talkHomeMore = on; } catch (eM) {}
          return;
        }
      });
    }
    var addB = document.getElementById('mmAddPane');
    if (addB && !addB.__rkBound) { addB.__rkBound = 1; addB.addEventListener('click', function () { mmAddPane(); }); }
    mmSyncAddBtn();
  }
  function runHomeSet(name) {
    if (!HOME_SETS[name]) return false;
    try { closeSpeedDial(); } catch (e0) {}
    try { closeSignup(true); } catch (e1) {}
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    if (name === 'docs') {
      openDocSet('fee');
      mm.set = 'docs'; mm.addOrder = MM_SET_ADD.docs.slice();
      setTimeout(function () { try { if (state.view === 'docset') dsAutoMax(); } catch (eD) {} }, 40);
      try { window.__talkHomeSet = { set: 'docs', label: '서류', view: 'docset', at: Date.now() }; } catch (e2) {}
      return true;
    }
    var l = HOME_SETS[name].layout;
    var r = openMulti(l.length, l.slice(), { set: name });
    noteActivity(); updateAuto();
    try { window.__talkHomeSet = { set: name, label: HOME_SETS[name].label, view: 'multi', n: r.n, layout: r.layout.slice(), at: Date.now() }; } catch (e3) {}
    return true;
  }
  function mmRender() {
    if (!mmGrid) return;
    var n = Math.max(2, Math.min(6, mm.n | 0));
    mm.n = n;
    mm.audio = Math.max(0, Math.min(n - 1, mm.audio | 0));
    mmGrid.setAttribute('data-n', String(n));
    mmGrid.innerHTML = mm.layout.map(function (k, i) { return mmTileHtml(k, i); }).join('');
    mm.tiles = $$('.tr-mm-tile', mmGrid);
    mm.tiles.forEach(function (t) { mmLoadTile(t); });
    mmBindTiles();
    mmApplyAudio();
    /* v811 — 기본 라이브 1~2칸: 활성(소리) 칸 + 첫 미디어 칸 (나머지 칸은 정지 썸네일로 즉시 표시) */
    var liveCands = [];
    mm.tiles.forEach(function (t) { if (t.classList.contains('is-audio') && mmIsMediaKind(t.getAttribute('data-kind'))) liveCands.push(t); });
    mm.tiles.forEach(function (t) { if (liveCands.length < 2 && mmIsMediaKind(t.getAttribute('data-kind')) && liveCands.indexOf(t) < 0) liveCands.push(t); });
    liveCands.forEach(function (t) { try { mmGoLive(t); } catch (eLc0) {} });
    mmObserve();
    if (mmSub) mmSub.textContent = (mm.wall ? '유튜브 비디오월 · ' : '') + n + '분할 · 꾹 눌러 자리 바꾸기 · 좌우로 넘기기';
    try { mmSyncAddBtn(); } catch (eAb) {}
    try { window.__talkMulti = { n: n, layout: mm.layout.slice(), audio: mm.audio, wall: !!mm.wall, set: mm.set || '', live: liveCands.map(function (t) { return Number(t.getAttribute('data-i')); }), thumbs: mm.tiles.length - liveCands.length, maxLive: 2 }; } catch (e) {}
  }
  /* v808 — 멀티 모니터 페이지(분할 수 2→3→4→5→6) 좌우 스와이프 전환 */
  var MM_PAGES = [2, 3, 4, 5, 6];
  function mmPageIdx() { var i = MM_PAGES.indexOf(mm.n | 0); return i < 0 ? 2 : i; }
  function mmGoPage(dir) {
    var i = mmPageIdx();
    var nxt = Math.max(0, Math.min(MM_PAGES.length - 1, i + (dir === 'left' ? 1 : -1)));
    if (nxt === i) return false;
    var n = MM_PAGES[nxt];
    var base = mm.layout.slice();
    var preset = MM_PRESET[n] || MM_PRESET[4];
    var nl = [];
    for (var j = 0; j < n; j++) nl.push(base[j] || preset[j % preset.length] || 'youtube');
    mm.layout = nl; mm.n = n; mm.wall = false;
    mm.audio = Math.max(0, Math.min(n - 1, mm.audio | 0));
    mmRender();
    try { window.__talkMultiPage = { page: nxt + 1, total: MM_PAGES.length, n: n, dir: dir }; } catch (e0) {}
    try { window.__talkMiniInfo = window.__talkMiniInfo; } catch (e1) {}
    return true;
  }
  function mmDefaultAudio(layout) {
    /* 소리 칸 기본값 = 첫 미디어 타일(유튜브·뉴스·영상). 지도·요금표만 있으면 0 */
    for (var i = 0; i < (layout || []).length; i++) {
      if (layout[i] === 'youtube' || layout[i] === 'news' || layout[i] === 'video') return i;
    }
    return 0;
  }
  function openMulti(n, layout, opts) {
    opts = opts || {};
    var reqN = Number(n) || 0;
    var overReq = !!opts.over || reqN > 6;
    if (overReq) opts.requested = Math.max(opts.requested || 0, reqN);
    n = Math.max(2, Math.min(6, reqN || 4));
    mm.n = n; mm.wall = !!opts.wall;
    mm.keepOpen = true; mm.pair = opts.pair || '';
    mm.set = opts.set || '';
    mm.addOrder = opts.set ? (MM_SET_ADD[opts.set] || null) : null;
    mm.layout = (layout && layout.length ? layout : (MM_PRESET[n] || MM_PRESET[4])).slice(0, n);
    while (mm.layout.length < n) mm.layout.push('youtube');
    mm.audio = mmDefaultAudio(mm.layout);
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openView('multi', { raw: '' });   /* openView 가 mmRender 를 부른다 */
    /* v814c (steering) — 영상·멀티 모니터는 열린 상태 그대로 유지(자동 말림 금지 · 위=CCTV 영상 / 아래=경로 지도) */
    try {
      if (state.mode !== 'expanded') {
        if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
        state.pin = false; root.setAttribute('data-pin', '0'); appPane.style.height = '';
        setMode('expanded');
      }
      holdViewExpanded(600000);
    } catch (eMkO) {}
    try { mmAfterResize(); requestAnimationFrame(function () { try { mmAfterResize(); } catch (e) {} }); } catch (eMmr) {}
    if (overReq) { try { showOverSixNotice('multi', opts.requested); } catch (eOv2) {} }
    noteActivity(); updateAuto();
    try { console.log('[talk] multi ' + n + ' → ' + mm.layout.join('+')); } catch (e) {}
    return { n: mm.n, layout: mm.layout.slice(), wall: !!mm.wall, audio: mm.audio, over: overReq, requested: opts.requested || n, pair: mm.pair, keepOpen: true };
  }
  function mmNumFromText(t) {
    /* v807 (steering) — 6개 초과 요청(8·10·20·30분할)도 숫자로 잡는다 → 6개만 열고 1줄 안내 */
    var mb = t.match(/(\d{1,2})\s*(?:분할|화면|채널|칸)/);
    if (mb) { var nb = Number(mb[1]); if (nb >= 2 && nb <= 99) return nb; }
    var m = t.match(/([2-6])\s*분할/); if (m) return Number(m[1]);
    if (/이분할|두분할|두화면/.test(t)) return 2;
    if (/삼분할|세분할|세화면/.test(t)) return 3;
    if (/사분할|네분할|네화면/.test(t)) return 4;
    if (/오분할|다섯분할/.test(t)) return 5;
    if (/육분할|여섯분할/.test(t)) return 6;
    var m2 = t.match(/([2-6])\s*(화면|채널|칸)/);
    if (m2 && /(분할|나눠|나누|멀티|쪼개|보여|틀어|켜)/.test(t)) return Number(m2[1]);
    return 0;
  }
  /* v814c (steering #510~#511) — “다보여줘·다보옂뎌·전부 보여줘·같이 보여줘” 를 다보탑으로 오해하지 않는다 */
  function matchShowAllCtxCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '').replace(/[.,!?~…。！？]+$/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    if (!/^(다|전부|모두|같이|함께|한꺼번에|한번에|다같이|싹)보[여옂](줘|줘요|주세요|죠|봐|뎌|여)$/.test(t)) return null;
    var hist = (state.history || []).slice(-10).map(function (h) { return String((h && h.content) || ''); }).join(' ');
    var ctx = s + ' ' + hist;
    var hasMap = /(지도|경로|노선|길\s*안내|길\s*찾기)/.test(ctx);
    var hasCctv = /(cctv|씨씨티비|씨시티비|시씨티비|씨씨티브이|씨티비|시티비)/i.test(ctx);
    if (hasMap && hasCctv) return { pair: true };
    if (state.view === 'multi') return { pair: true };
    return { ask: true };
  }
  function matchMultiCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var hasYt = /(유튜브|유투브|youtube)/i.test(t);
    var hasCctv = /(cctv|씨씨티브이|씨씨티비|씨시티비|시씨티비|씨티비|시티비|씨씨tv)/i.test(t);
    var hasMap = /(지도|경로|노선|길\s*안내|길\s*찾기)/.test(t);
    var hasSplit = /(분할|멀티|멀티뷰|멀티모니터|쪼개|비디오월|나눠|나누어|등분|스플릿)/.test(t);
    var pairStop = /(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t);
    /* v814c (steering) — “지도와 씨시티비 영상 보여줘” · “지도+CCTV” → 위=실시간 도로 CCTV / 아래=경로 지도 2분할 멀티 */
    if (hasCctv && hasMap && !hasYt && !pairStop && !/(설치|지역|위치|어디|핀|분포|장소|구역)/.test(t) && !/(동의서|계산서|요금표|운임표|단가표|가격표|청구서양식)/.test(t)) {
      var pairN = mmNumFromText(t);
      if (!pairN || pairN === 2) return { kind: 'multi', n: 2, layout: ['cctv', 'route'], pair: 'mapCctv', label: '지도 + 도로 CCTV 2분할' };
    }
    if (!hasSplit) return null;
    if (/(동의서|계산서|요금표|운임표|단가표|가격표|청구서양식)/.test(t)) return null;   /* v807 — 서류 세트 동의어(분할동의서 등)는 멀티로 안 잡는다 */
    if (hasYt && /(쪼개|비디오월|쪼갠|월)/.test(t) && !/\d/.test(t)) {
      return { kind: 'multi', n: 4, layout: ['youtube', 'youtube', 'youtube', 'youtube'], wall: true, label: '유튜브 비디오월' };
    }
    var n = mmNumFromText(t);
    if (!n && /(멀티|분할|나눠|스플릿)/.test(t)) n = 4;
    if (!n) return null;
    var overReq = (n > 6) ? n : 0;     /* v807 (steering) — 6개 초과 요청은 6개만 먼저 + 1줄 안내 */
    if (overReq) n = 6;
    if (hasCctv && n === 6) return { kind: 'multi', cctv6: true, n: 6, over: !!overReq, requested: overReq || 6, label: 'CCTV 6분할' };
    if (hasYt && n === 4) return { kind: 'multi', n: 4, layout: MM_YT4.slice(), label: '4채널 멀티', over: !!overReq, requested: overReq || 4 };
    if (hasYt && n === 2) return { kind: 'multi', n: 2, layout: ['youtube', 'news'], label: '유튜브 2분할', over: !!overReq, requested: overReq || 2 };
    if (hasCctv) {
      var l = ['cctv'], p = MM_PRESET[n] || MM_PRESET[4];
      for (var i = 1; i < n; i++) { var k = p[(i - 1) % p.length]; l.push(k === 'cctv' ? 'youtube' : k); }
      return { kind: 'multi', n: n, layout: l.slice(0, n), label: 'CCTV ' + n + '분할', over: !!overReq, requested: overReq || n };
    }
    return { kind: 'multi', n: n, layout: (MM_PRESET[n] || MM_PRESET[4]).slice(), label: n + '분할', over: !!overReq, requested: overReq || n };
  }
  var OVER_SIX_NOTICE = '한 번에 6개까지가 제일 쾌적해요! 많이 열면 폰이 뜨거워지거나 느려질 수 있어요.';
  function showOverSixNotice(where, requested) {
    where = (where === 'cctv') ? 'cctv' : 'multi';
    try { window.__talkOverSixNotice = { text: OVER_SIX_NOTICE, where: where, requested: requested || 0, at: Date.now() }; } catch (e0) {}
    var host = (where === 'cctv') ? document.querySelector('.tr-view-cctv') : document.querySelector('.tr-view-multi');
    if (!host) return false;
    var el = host.querySelector('.tr-oversix');
    if (!el) {
      el = document.createElement('div'); el.className = 'tr-oversix'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      var before = (where === 'cctv') ? host.querySelector('#cctvNote') : host.querySelector('#mmNote');
      var after = (where === 'cctv') ? host.querySelector('#cctvGrid') : host.querySelector('#mmGrid');
      var txt = '⚠️ ' + OVER_SIX_NOTICE + (requested && requested > 6 ? (' (' + requested + '개 요청 → 6개 먼저 · 나머지는 넘겨 보기/교체)') : ' (6개 먼저 · 나머지는 넘겨 보기/교체)');
      el.textContent = txt;
      if (before && before.parentNode) before.parentNode.insertBefore(el, before); else host.appendChild(el);
    } else {
      el.textContent = '⚠️ ' + OVER_SIX_NOTICE + (requested && requested > 6 ? (' (' + requested + '개 요청 → 6개 먼저 · 나머지는 넘겨 보기/교체)') : ' (6개 먼저 · 나머지는 넘겨 보기/교체)');
    }
    el.hidden = false;
    el.classList.add('is-on');
    return true;
  }
  function hideOverSixNotice(where) {
    var host = (where === 'cctv') ? document.querySelector('.tr-view-cctv') : document.querySelector('.tr-view-multi');
    if (!host) return;
    var el = host.querySelector('.tr-oversix'); if (el) el.hidden = true;
  }
  function applyMultiCmd(cmd) {
    if (!cmd) return null;
    if (cmd.over) { try { showOverSixNotice(cmd.cctv6 ? 'cctv' : 'multi', cmd.requested); } catch (eOv0) {} }
    if (cmd.cctv6) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      openView('cctv', { raw: '' });
      if (cmd.over) { try { showOverSixNotice('cctv', cmd.requested); } catch (eOv1) {} }
      noteActivity(); updateAuto();
      return { cctv6: true, n: 6, layout: ['cctv'], label: 'CCTV 6분할', over: !!cmd.over, requested: cmd.requested || 6 };
    }
    return openMulti(cmd.n, cmd.layout, { wall: !!cmd.wall, over: !!cmd.over, requested: cmd.requested || cmd.n, pair: cmd.pair || '' });
  }
  function multiReplyText(res) {
    if (!res) return '네!';
    var pre = res.over ? (OVER_SIX_NOTICE + '\n' + (res.requested ? res.requested + '개 요청 중 ' : '') + '6개만 먼저 열었어요 — 나머지는 넘겨 보기·칸 교체로 바꿔 보세요.\n') : '';
    if (res.cctv6) return pre + '네! 도로 CCTV 6분할 화면을 위 모니터에 펼쳤어요.';
    if (res.pair === 'mapCctv') return pre + '네! 지도와 도로 CCTV를 2분할로 열었어요! 위쪽은 실시간 도로 CCTV 영상, 아래쪽은 경로 지도예요.';
    var nm = res.wall ? '유튜브 비디오월' : (res.n + '분할 멀티 모니터');
    return pre + '네! ' + nm + '를 위 모니터에 펼쳤어요. 꾹 눌러 끌면 칸 자리를 바꿀 수 있고, 소리는 🔊 한 칸만 나와요.';
  }

  /* ══ v807h ⑥ — «상황실모니터 10개화면 띄어줘»: 말로 «띄워 드릴게요!» 하고 칩만 던지지 않고 실제 멀티 모니터를 즉시 연다
     · 요청 개수 10 → 6개 초과 1줄 안내 배너(발열·속도)와 함께 실제 6분할 멀티 로드 */
  function matchSituationMonitorCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var isSit = /(상황실|관제실|관제센터|지휘실).{0,8}(모니터|화면)/.test(t) || /(상황실|관제실).{0,4}모니터/.test(t);
    var m = t.match(/(\d{1,2})\s*(?:개|분할|화면|채널|칸)/);
    var n = m ? Number(m[1]) : 0;
    var verb = /(띄|보여|열|켜|틀|깔|펼|줘|화면)/.test(t);
    if (isSit) { if (!verb && !n && !/(모니터)/.test(t)) return null; }
    else if (!(/(모니터|화면|월)/.test(t) && n >= 2 && /(띄|보여|열|켜|펼|깔)/.test(t))) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t)) return null;
    var hasCctv = /(cctv|씨씨티브이|씨씨티비|시씨티비|씨티비|시티비)/i.test(t);
    return { kind: 'situation', n: n || 6, requested: (n > 6 ? n : (n || 6)), over: n > 6, hasCctv: hasCctv };
  }
  function applySituationMonitorCmd(cmd) {
    if (!cmd) return null;
    var n = Math.max(2, Math.min(6, cmd.n || 6));
    var req = Math.max(n, cmd.requested || n);
    var over = !!cmd.over || req > 6;
    if (cmd.hasCctv) {
      openView('cctv', { raw: '' });
      if (over) { try { showOverSixNotice('cctv', req); } catch (e0c) {} }
      noteActivity(); updateAuto();
      return { cctv6: true, n: 6, layout: ['cctv'], label: '상황실 CCTV', over: over, requested: req };
    }
    var pat = (n === 6) ? MM_PRESET[6] : (MM_PRESET[n] || MM_PRESET[4]);
    return openMulti(n, pat.slice(), { over: over, requested: req });
  }
  /* v807h ⑥ — CCTV·시씨티비·씨씨티비 발음 표기까지 직접 매칭 → 실제 도로 CCTV 화면 로드 */
  function matchCctvDirectCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (!/(cctv|씨씨티브이|씨씨티비|시씨티비|씨티비|시티비|씨씨tv)/i.test(t)) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t)) return null;
    if (!/(보여|틀어|켜|열어|띄|깔|펼|추가|영상|화면|줘)/.test(t)) return null;
    var m = t.match(/(\d{1,2})\s*(?:개|분할|화면|채널|칸)/);
    var n = m ? Number(m[1]) : 0;
    return { kind: 'cctv', n: n, over: n > 6, requested: n || 6 };
  }
  function applyCctvDirectCmd(cmd) {
    if (!cmd) return null;
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openView('cctv', { raw: '' });
    try { openGenuineCctv(''); } catch (eGcC) {}   /* v809 — 도로 CCTV 말귀 → 정품 4+1 실시간 CCTV */
    if (cmd.over) { try { showOverSixNotice('cctv', cmd.requested); } catch (e0) {} }
    noteActivity(); updateAuto();
    return { cctv6: true, n: 6, layout: ['cctv'], label: '도로 CCTV', over: !!cmd.over, requested: cmd.requested || 6 };
  }
  function initMulti() {
    if (mmHomeBtn) mmHomeBtn.addEventListener('click', function () { openView('home'); });
    /* v808 — 멀티 모니터 페이지 좌우 스와이프(가로 50px+ · 세로보다 가로가 클 때만 · 가로 스크롤 표·입력칸 제외) */
    if (mmGrid) {
      var mmSw = { x: 0, y: 0, ok: false, id: null };
      mmGrid.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 1) { mmSw.ok = false; return; }
        var tg = e.target;
        if (tg && tg.closest && tg.closest('input, textarea, select, .tr-mm-mini-fee')) { mmSw.ok = false; return; }
        mmSw.x = e.touches[0].clientX; mmSw.y = e.touches[0].clientY; mmSw.ok = true;
      }, { passive: true });
      mmGrid.addEventListener('touchend', function (e) {
        if (!mmSw.ok) return; mmSw.ok = false;
        var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
        var dx = tt.clientX - mmSw.x, dy = tt.clientY - mmSw.y;
        if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
        var moved = mmGoPage(dx < 0 ? 'left' : 'right');
        try { window.__talkMultiSwipes = (window.__talkMultiSwipes || 0) + (moved ? 1 : 0); window.__talkMultiSwipeLast = { dx: Math.round(dx), dy: Math.round(dy), moved: moved, n: mm.n }; } catch (e2) {}
      }, { passive: true });
      mmGrid.addEventListener('touchcancel', function () { mmSw.ok = false; }, { passive: true });
    }
  }

  /* ══ v813c — 채팅창 투명 모드 ([투명] 토글 · localStorage rk_chat_trans_v1)
     · OFF(기본): 기존 그대로 (위 화면 + 아래 톡방)
     · ON: 뒤 화면(.tr-app)이 폰 세로 끝까지 100% 깔리고, 그 위에 [고정/자동/말림] · 입력칸 ·
           바닥 3버튼(만능 카메라·톡으로 말하기·말로 다 한다) · 말풍선이 옅은 반투명 유리
           (rgba(8,20,40,.34~.48) + rgba(255,255,255,.26) 테두리 + 흰 글씨 text-shadow)로 떠 있는
           「화면 위에 화면」 · blur 과용 0(발열 0) · 빈 채팅 배경은 뒤 화면 터치 통과 */
  var CHAT_TRANS_KEY = 'rk_chat_trans_v1';
  var chatTrans = { on: false };
  function isChatTrans() { return !!chatTrans.on; }
  function applyChatTrans(on, save) {
    on = !!on;
    chatTrans.on = on;
    try { root.setAttribute('data-chat-trans', on ? '1' : '0'); } catch (e0) {}
    try { root.classList.toggle('tr-chat-trans', on); } catch (e1) {}
    var b = document.getElementById('chatTransBtn');
    if (b) {
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? '채팅창 투명 모드 끄기 — 일반 모드로' : '채팅창 투명 모드 켜기 — 뒤 화면이 비치는 반투명 유리');
    }
    if (save !== false) { try { localStorage.setItem(CHAT_TRANS_KEY, on ? '1' : '0'); } catch (e2) {} }
    if (on) {
      /* 투명 모드: 위 화면은 항상 100% (접기·미니·필름 없음) */
      try { setMiniMode(false); } catch (e3) {}
      try { gkbSyncInputMode(); } catch (e3a) {}
      try { bubFadePoke(); } catch (e3b) {}
      try { bgLumStart(); } catch (e3g) {}   /* v814b ⑤ — 배경 밝기(휘도) 연동 글씨색 1.2초 판단 */
    } else {
      try { gkbHide(); } catch (e3c) {}
      try { gkbSetNative(false); } catch (e3d) {}
      try { bubFadeOff(); } catch (e3e) {}
      try { gkbSetInputMode(false); } catch (e3f) {}
      try { bgLumStop(); } catch (e3h) {}
    }
    try { hudLayout(); } catch (e4) {}
    try { syncDeepClass(); } catch (e5) {}
    try { noteActivity(); updateAuto(); updateGrabLabel(); } catch (e6) {}
    try { window.__talkChatTrans = { on: on, at: Date.now() }; } catch (e7) {}
    try { console.log('[talk] chat-trans -> ' + (on ? 'ON' : 'OFF')); } catch (e8) {}
    return on;
  }
  function toggleChatTrans(on) { return applyChatTrans(on == null ? !chatTrans.on : !!on, true); }
  function initChatTrans() {
    var b = document.getElementById('chatTransBtn');
    if (b && !b.__rkBound) {
      b.__rkBound = 1;
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        toggleChatTrans();
        try { window.__talkChatTransClicks = (window.__talkChatTransClicks || 0) + 1; } catch (e1) {}
      });
    }
    var saved = '0';
    try { saved = localStorage.getItem(CHAT_TRANS_KEY) || '0'; } catch (e2) {}
    applyChatTrans(saved === '1', false);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v814 ① — [투명] 모드 전용 반투명 유리 자판 2종(천지인 · 두벌식) + [기본 자판] 전환
       · 투명 ON 에서 입력칸을 톡 누르면 시스템 하얀 자판 대신 앱 자체 반투명 유리 자판이 화면 하단에 뜬다
         (inputmode=none 으로 시스템 키보드 억제 · backdrop-filter:none 발열 0)
       · 상단 미니 바: [천지인] [두벌식] (localStorage rk_glass_kb_layout_v1) [기본 자판] [✕ 닫기]
       · 실행 키 불빛 점 ● — 전송/확인/실행 = 파랑 #38bdf8 · 지우기/닫기 = 빨강 #ef4444
       · 한글 조합: 천지인(ㅣ·ㆍ·ㅡ + ㄱㅋ/ㄴㄹ/ㄷㅌ/ㅂㅍ/ㅅㅎ/ㅈㅊ/ㅇㅁ 두 번 톡 = 둘째 글자) · 두벌식 쿼티
     ══════════════════════════════════════════════════════════════════════════ */
  var GKB_KEY = 'rk_glass_kb_layout_v1';
  var GKB_CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  var GKB_JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'];
  var GKB_JONG = ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  var GKB_JONG2 = { 'ㄱㅅ':'ㄳ','ㄴㅈ':'ㄵ','ㄴㅎ':'ㄶ','ㄹㄱ':'ㄺ','ㄹㅁ':'ㄻ','ㄹㅂ':'ㄼ','ㄹㅅ':'ㄽ','ㄹㅌ':'ㄾ','ㄹㅍ':'ㄿ','ㄹㅎ':'ㅀ','ㅂㅅ':'ㅄ' };
  var GKB_JONG_SPLIT = { 'ㄳ':['ㄱ','ㅅ'],'ㄵ':['ㄴ','ㅈ'],'ㄶ':['ㄴ','ㅎ'],'ㄺ':['ㄹ','ㄱ'],'ㄻ':['ㄹ','ㅁ'],'ㄼ':['ㄹ','ㅂ'],'ㄽ':['ㄹ','ㅅ'],'ㄾ':['ㄹ','ㅌ'],'ㄿ':['ㄹ','ㅍ'],'ㅀ':['ㄹ','ㅎ'],'ㅄ':['ㅂ','ㅅ'] };
  var GKB_JUNG2 = { 'ㅗㅏ':'ㅘ','ㅗㅐ':'ㅙ','ㅗㅣ':'ㅚ','ㅜㅓ':'ㅝ','ㅜㅔ':'ㅞ','ㅜㅣ':'ㅟ','ㅡㅣ':'ㅢ' };
  var GKB_JUNG_SPLIT = { 'ㅘ':['ㅗ','ㅏ'],'ㅙ':['ㅗ','ㅐ'],'ㅚ':['ㅗ','ㅣ'],'ㅝ':['ㅜ','ㅓ'],'ㅞ':['ㅜ','ㅔ'],'ㅟ':['ㅜ','ㅣ'],'ㅢ':['ㅡ','ㅣ'] };
  var GKB_DUB = { q:'ㅂ', w:'ㅈ', e:'ㄷ', r:'ㄱ', t:'ㅅ', y:'ㅛ', u:'ㅕ', i:'ㅑ', o:'ㅐ', p:'ㅔ',
    a:'ㅁ', s:'ㄴ', d:'ㅇ', f:'ㄹ', g:'ㅎ', h:'ㅗ', j:'ㅓ', k:'ㅏ', l:'ㅣ',
    z:'ㅋ', x:'ㅌ', c:'ㅊ', v:'ㅍ', b:'ㅠ', n:'ㅜ', m:'ㅡ',
    Q:'ㅃ', W:'ㅉ', E:'ㄸ', R:'ㄲ', T:'ㅆ', O:'ㅒ', P:'ㅖ' };
  var GKB_DUB_LB = { q:['ㅂ','Q'], w:['ㅈ','W'], e:['ㄷ','E'], r:['ㄱ','R'], t:['ㅅ','T'], y:['ㅛ','Y'], u:['ㅕ','U'], i:['ㅑ','I'], o:['ㅐ','O'], p:['ㅔ','P'],
    a:['ㅁ','A'], s:['ㄴ','S'], d:['ㅇ','D'], f:['ㄹ','F'], g:['ㅎ','G'], h:['ㅗ','H'], j:['ㅓ','J'], k:['ㅏ','K'], l:['ㅣ','L'],
    z:['ㅋ','Z'], x:['ㅌ','X'], c:['ㅊ','C'], v:['ㅍ','V'], b:['ㅠ','B'], n:['ㅜ','N'], m:['ㅡ','M'] };
  /* v814c ① — 삼성 천지인 3연타 쌍자음: ㄱ·ㅋ·ㄲ / ㄷ·ㅌ·ㄸ / ㅂ·ㅍ·ㅃ / ㅅ·ㅎ·ㅆ / ㅈ·ㅊ·ㅉ (ㅇ·ㅁ · ㄴ·ㄹ 은 2연타) */
  var GKB_CJ_GROUPS = [
    { id:'g', lb:'ㄱㅋ', keys:['ㄱ','ㅋ','ㄲ'] }, { id:'n', lb:'ㄴㄹ', keys:['ㄴ','ㄹ'] }, { id:'d', lb:'ㄷㅌ', keys:['ㄷ','ㅌ','ㄸ'] },
    { id:'b', lb:'ㅂㅍ', keys:['ㅂ','ㅍ','ㅃ'] }, { id:'s', lb:'ㅅㅎ', keys:['ㅅ','ㅎ','ㅆ'] }, { id:'j', lb:'ㅈㅊ', keys:['ㅈ','ㅊ','ㅉ'] }, { id:'m', lb:'ㅇㅁ', keys:['ㅇ','ㅁ'] }
  ];
  var GKB_CJ_SEQ = { 'ㅣ':'ㅣ','ㅡ':'ㅡ','ㅣㆍ':'ㅏ','ㆍㅣ':'ㅓ','ㅣㆍㆍ':'ㅑ','ㆍㆍㅣ':'ㅕ','ㆍㅡ':'ㅗ','ㅡㆍ':'ㅜ','ㆍㆍㅡ':'ㅛ','ㅡㆍㆍ':'ㅠ','ㅣㆍㅣ':'ㅐ','ㆍㅣㅣ':'ㅔ','ㅣㆍㆍㅣ':'ㅒ','ㆍㆍㅣㅣ':'ㅖ','ㆍㅡㅣ':'ㅚ','ㆍㅡㅣㆍ':'ㅘ','ㆍㅡㅣㆍㅣ':'ㅙ','ㅡㆍㆍㅣ':'ㅝ','ㅡㆍㆍㅣㅣ':'ㅞ','ㅡㆍㅣ':'ㅟ','ㅡㅣ':'ㅢ' };
  var GKB = { built:0, el:null, keys:null, on:false, layout:'cheonji', layer:'han', native:false, buf:'', syl:null, shift:false, engShift:false, symPage:0, lastKo:'cheonji', lastGroup:'', lastAt:0, lastCycle:0, selfSet:false, prevVal:'', openedAt:0 };
  var GKB_LAYOUTS = ['cheonji','dubeol','num','sym','eng'];

  function gkbLoadLayout() { try { var v = localStorage.getItem(GKB_KEY) || ''; return GKB_LAYOUTS.indexOf(v) >= 0 ? v : 'cheonji'; } catch (e) { return 'cheonji'; } }
  function gkbSaveLayout(v) { try { localStorage.setItem(GKB_KEY, GKB_LAYOUTS.indexOf(v) >= 0 ? v : 'cheonji'); } catch (e) {} }
  function gkbSylText(s) {
    if (!s) return '';
    if (s.cho && s.jung) {
      var ci = GKB_CHO.indexOf(s.cho), vi = GKB_JUNG.indexOf(s.jung), ti = s.jong ? GKB_JONG.indexOf(s.jong) : 0;
      if (ci >= 0 && vi >= 0 && ti >= 0) return String.fromCharCode(0xAC00 + (ci * 21 + vi) * 28 + ti);
    }
    return (s.cho || '') + (s.jung || (s.parts ? s.parts.join('') : '')) + (s.jong || '');
  }
  function gkbText() { return GKB.buf + gkbSylText(GKB.syl); }
  function gkbCommit() { if (GKB.syl) { GKB.buf += gkbSylText(GKB.syl); GKB.syl = null; } }
  function gkbReset(val) { GKB.buf = String(val == null ? '' : val); GKB.syl = null; GKB.lastGroup = ''; GKB.lastCycle = 0; GKB.prevVal = GKB.buf; }
  function gkbSyncToInput() {
    if (!textInput) return;
    var v = gkbText();
    try { GKB.selfSet = true; textInput.value = v; } catch (e0) {}
    GKB.prevVal = v;
    try { textInput.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
    GKB.selfSet = false;
    try { if (document.activeElement === textInput) textInput.setSelectionRange(v.length, v.length); } catch (e2) {}
    try { window.__talkGkbVal = v; } catch (e3) {}
    try { bubFadePoke(); } catch (e4) {}
    try { gkbCaretSync(); } catch (e5) {}
  }
  /* v814b (steering) — 유리 자판 입력 중 입력칸 끝에 깜빡이는 커서 | (readOnly + blur 로 OS 자판을 막아도 실제 입력 감각 유지) */
  function gkbCaretSync() {
    try {
      var caret = document.getElementById('gkbCaret');
      if (!caret || !textInput) return;
      var cs = getComputedStyle(textInput);
      var cv = caret.__cv || (caret.__cv = document.createElement('canvas').getContext('2d'));
      cv.font = (cs.fontWeight || '700') + ' ' + (cs.fontSize || '13px') + ' ' + (cs.fontFamily || 'sans-serif');
      var tw = cv.measureText(String(textInput.value || '')).width;
      var ir = textInput.getBoundingClientRect(), tr = textInput.parentElement.getBoundingClientRect();
      var padL = parseFloat(cs.paddingLeft) || 12, padR = parseFloat(cs.paddingRight) || 44;
      var maxX = Math.max(padL + 2, ir.width - padR - 3);
      var x = Math.min(maxX, padL + tw + 1);
      var left = Math.round(ir.left - tr.left + x);
      caret.style.left = left + 'px';
      try { window.__talkGkbCaret = { left: left, shown: root.classList.contains('gkb-open'), blink: true, w: 2, h: 18 }; } catch (e0) {}
    } catch (e1) {}
  }
  function gkbCjPrefix(np) {
    for (var k in GKB_CJ_SEQ) { if (k.indexOf(np) === 0) return true; }
    return false;
  }
  function gkbDeriveJung(s) {
    var seq = (s.parts || []).join('');
    var m = GKB_CJ_SEQ[seq];
    if (m) { s.jung = m; return; }
    /* 아직 모음이 안 된 짧은 낱자열(ㆍㆍ 등) — 다음 낱자를 기다린다 */
    if (seq === 'ㆍ' || gkbCjPrefix(seq)) { s.jung = ''; return; }
    if ((s.parts || []).length > 1) {
      s.parts = [s.parts[s.parts.length - 1]];
      seq = s.parts.join('');
      s.jung = GKB_CJ_SEQ[seq] || '';
    } else s.jung = '';
  }
  function gkbVowelStroke(st) {   /* 천지인 모음 낱자 ㅣ ㆍ ㅡ */
    var s = GKB.syl;
    if (s && s.jong) {
      var mv = s.jong, keep = '';
      if (GKB_JONG_SPLIT[s.jong]) { keep = GKB_JONG_SPLIT[s.jong][0]; mv = GKB_JONG_SPLIT[s.jong][1]; }
      s.jong = keep; gkbCommit();
      GKB.syl = { cho: mv, jung: '', jong: '', parts: [st] };
      gkbDeriveJung(GKB.syl);
      return;
    }
    if (s && s.parts) {
      var np = s.parts.concat([st]).join('');
      if (GKB_CJ_SEQ[np] || gkbCjPrefix(np)) { s.parts.push(st); gkbDeriveJung(s); return; }
      gkbCommit();
      GKB.syl = { cho: '', jung: '', jong: '', parts: [st] };
      gkbDeriveJung(GKB.syl);
      return;
    }
    if (s && s.cho && !s.jung) { s.parts = [st]; gkbDeriveJung(s); return; }
    GKB.syl = { cho: '', jung: '', jong: '', parts: [st] };
    gkbDeriveJung(GKB.syl);
  }
  function gkbVowelDubeol(v) {
    var s = GKB.syl;
    if (s && s.jong) {
      var mv = s.jong, keep = '';
      if (GKB_JONG_SPLIT[s.jong]) { keep = GKB_JONG_SPLIT[s.jong][0]; mv = GKB_JONG_SPLIT[s.jong][1]; }
      s.jong = keep; gkbCommit();
      GKB.syl = { cho: mv, jung: v, jong: '', parts: [v] };
      return;
    }
    if (s && s.jung) {
      if (!s.cho) { gkbCommit(); GKB.syl = { cho: '', jung: v, jong: '', parts: [v] }; return; }
      var comb = GKB_JUNG2[s.jung + v];
      if (comb) { s.jung = comb; s.parts = [comb]; return; }
      gkbCommit(); GKB.syl = { cho: '', jung: v, jong: '', parts: [v] }; return;
    }
    if (s && s.cho) { s.jung = v; s.parts = [v]; return; }
    GKB.syl = { cho: '', jung: v, jong: '', parts: [v] };
  }
  function gkbConsonant(j, cycSame) {
    var s = GKB.syl;
    if (!s) { GKB.syl = { cho: j, jung: '', jong: '' }; return; }
    if (s.cho && !s.jung) {
      if (cycSame) { s.cho = j; return; }
      gkbCommit(); GKB.syl = { cho: j, jung: '', jong: '' }; return;
    }
    if (!s.cho) { gkbCommit(); GKB.syl = { cho: j, jung: '', jong: '' }; return; }
    if (s.jung && !s.jong) {
      if (GKB_JONG.indexOf(j) > 0) { s.jong = j; return; }
      gkbCommit(); GKB.syl = { cho: j, jung: '', jong: '' }; return;
    }
    if (s.jong) {
      if (cycSame) { s.jong = j; return; }
      var comb = GKB_JONG2[s.jong + j];
      if (comb) { s.jong = comb; return; }
      gkbCommit(); GKB.syl = { cho: j, jung: '', jong: '' }; return;
    }
  }
  function gkbBack() {
    var s = GKB.syl;
    if (s) {
      if (s.jong) { s.jong = GKB_JONG_SPLIT[s.jong] ? GKB_JONG_SPLIT[s.jong][0] : ''; return; }
      if (s.parts && s.parts.length > 1) { s.parts.pop(); gkbDeriveJung(s); return; }
      if (s.jung) {
        if (GKB_JUNG_SPLIT[s.jung]) { s.jung = GKB_JUNG_SPLIT[s.jung][0]; s.parts = [s.jung]; return; }
        s.jung = ''; s.parts = []; return;
      }
      if (s.cho) { s.cho = ''; GKB.syl = null; return; }
      GKB.syl = null; return;
    }
    var arr = Array.from(GKB.buf); if (arr.length) arr.pop();
    GKB.buf = arr.join('');
  }
  function gkbSpace() { gkbCommit(); GKB.buf += ' '; GKB.lastGroup = ''; gkbSyncToInput(); }
  function gkbEnter() {
    gkbCommit(); gkbSyncToInput();
    try { var sb = document.getElementById('sendBtn'); if (sb) sb.click(); } catch (e0) {}
  }
  function gkbChar(ch) { gkbCommit(); GKB.buf += ch; GKB.lastGroup = ''; gkbSyncToInput(); }
  function gkbKey(act, val) {
    if (act === 'v') { gkbVowelStroke(val); GKB.lastGroup = ''; }
    else if (act === 'cj') {
      var g = null; for (var i = 0; i < GKB_CJ_GROUPS.length; i++) if (GKB_CJ_GROUPS[i].id === val) g = GKB_CJ_GROUPS[i];
      if (!g) return;
      var now = Date.now(), same = (GKB.lastGroup === g.id && (now - GKB.lastAt) < 700);
      var idx = same ? (GKB.lastCycle + 1) % g.keys.length : 0;
      GKB.lastGroup = g.id; GKB.lastAt = now; GKB.lastCycle = idx;
      gkbConsonant(g.keys[idx], same);
    }
    else if (act === 'dub') {
      var sh = GKB.shift; GKB.shift = false;
      var jamo = sh && GKB_DUB[String(val).toUpperCase()] ? GKB_DUB[String(val).toUpperCase()] : GKB_DUB[val];
      if (!jamo) return;
      GKB.lastGroup = '';
      if (GKB_JUNG.indexOf(jamo) >= 0) gkbVowelDubeol(jamo); else gkbConsonant(jamo, false);
      try { gkbRender(); } catch (eR0) {}
    }
    else if (act === 'shift') { if (GKB.layout === 'eng') GKB.engShift = !GKB.engShift; else GKB.shift = !GKB.shift; try { gkbRender(); } catch (eR1) {} return; }
    else if (act === 'bs') gkbBack();
    else if (act === 'space') gkbSpace();
    else if (act === 'enter') { gkbEnter(); return; }
    else if (act === 'sym') { GKB.lastGroup = ''; gkbGoLayout('sym', true); return; }
    else if (act === 'num') { GKB.lastGroup = ''; gkbGoLayout('num', true); return; }
    else if (act === 'han') { GKB.lastGroup = ''; gkbGoLayout(GKB.lastKo || 'cheonji', true); return; }
    else if (act === 'eng') { GKB.lastGroup = ''; gkbGoLayout('eng', true); return; }
    else if (act === 'page') { GKB.symPage = ((GKB.symPage || 0) + 1) % 3; gkbRender(); return; }
    else if (act === 'char') gkbChar(val);
    else return;
    gkbSyncToInput();
  }
  function gkbKHtml(act, val, label, sub, cls) {
    return '<button type="button" class="tr-gkb-k' + (cls ? ' ' + cls : '') + '" data-gkba="' + act + '" data-gkbv="' + esc(val || '') + '" aria-label="' + esc(String(label).replace(/<[^>]+>/g, '')) + '">' + label + (sub ? '<small>' + sub + '</small>' : '') + '</button>';
  }
  /* v814d ① — "띄어쓰기" 텍스트 + 큰 ⎵ 막대 아이콘(작은 ␣ 점 대신 한눈에 식별) */
  function gkbSpaceHtml(cls) {
    return '<button type="button" class="tr-gkb-k tr-gkb-space' + (cls ? ' ' + cls : '') + '" data-gkba="space" data-gkbv="" aria-label="띄어쓰기"><span class="tr-gkb-sp-tx">띄어쓰기</span><span class="tr-gkb-sp-ic" aria-hidden="true">⎵</span></button>';
  }
  /* v814c — 삼성 자판 소형 숫자·영문 보조 라벨은 ::before(data-sub) 로 그려 버튼 textContent 는 글자 그대로 유지 */
  function gkbK2Html(act, val, label, sub, cls) {
    return '<button type="button" class="tr-gkb-k' + (cls ? ' ' + cls : '') + '" data-gkba="' + act + '" data-gkbv="' + esc(val || '') + '"' + (sub ? ' data-sub="' + esc(sub) + '"' : '') + ' aria-label="' + esc(String(label).replace(/<[^>]+>/g, '')) + (sub ? ' (' + esc(sub) + ')' : '') + '">' + label + '</button>';
  }
  function gkbRender() {
    if (!GKB.keys) return;
    var h = '', i, g;
    try { if (window.__talkGkb) { window.__talkGkb.layout = GKB.layout; window.__talkGkb.layer = GKB.layer; } } catch (eGkl) {}
    try {
      var tbs = GKB.el ? GKB.el.querySelectorAll('.tr-gkb-tab') : [];
      for (i = 0; i < tbs.length; i++) {
        var onL = tbs[i].getAttribute('data-gkbl') === GKB.layout;
        tbs[i].classList.toggle('on', onL);
        tbs[i].setAttribute('aria-pressed', onL ? 'true' : 'false');
      }
    } catch (eTb) {}
    /* v814c ① — 반투명 유리 자판 5종: 천지인 · 두벌식 · 123 숫자패드 · 기호(1/3~3/3) · 영문(대/소문자) — 삼성 배열 */
    if (GKB.layout === 'cheonji') {
      GKB.keys.className = 'tr-gkb-keys is-pad is-cj';
      h = '<div class="tr-gkb-grid g4 tr-gkb-top">'
        + gkbK2Html('v', 'ㅣ', 'ㅣ', '1') + gkbK2Html('v', 'ㆍ', 'ㆍ', '2') + gkbK2Html('v', 'ㅡ', 'ㅡ', '3')
        + gkbK2Html('bs', '', '⌫', '', 'is-fn is-back red')
        + gkbK2Html('cj', 'g', 'ㄱㅋ', '4', 'is-fn') + gkbK2Html('cj', 'n', 'ㄴㄹ', '5', 'is-fn') + gkbK2Html('cj', 'd', 'ㄷㅌ', '6', 'is-fn')
        + gkbK2Html('enter', '', '보내기', '', 'is-fn is-enter blue tr-gkb-tall')
        + gkbK2Html('cj', 'b', 'ㅂㅍ', '7', 'is-fn') + gkbK2Html('cj', 's', 'ㅅㅎ', '8', 'is-fn') + gkbK2Html('cj', 'j', 'ㅈㅊ', '9', 'is-fn')
        + gkbK2Html('sym', '', '.,?!', '', 'is-fn tr-gkb-c4r3')
        + '</div><div class="tr-gkb-row g24">'
        + gkbK2Html('sym', '', '!#1', '', 'is-fn sp3') + gkbK2Html('eng', '', '한/영', '', 'is-fn sp3')
        + gkbK2Html('cj', 'm', 'ㅇㅁ', '0', 'is-fn sp6') + gkbSpaceHtml('sp6') + gkbK2Html('char', '!', '!', '', 'is-fn sp6')
        + '</div>';
      GKB.keys.innerHTML = h;
      return;
    }
    if (GKB.layout === 'num') {
      GKB.keys.className = 'tr-gkb-keys is-pad is-num';
      h = '<div class="tr-gkb-grid g4 tr-gkb-top">'
        + gkbK2Html('char', '1', '1') + gkbK2Html('char', '2', '2') + gkbK2Html('char', '3', '3')
        + gkbK2Html('bs', '', '⌫', '', 'is-fn is-back red')
        + gkbK2Html('char', '4', '4') + gkbK2Html('char', '5', '5') + gkbK2Html('char', '6', '6')
        + gkbK2Html('enter', '', '보내기', '', 'is-fn is-enter blue tr-gkb-tall')
        + gkbK2Html('char', '7', '7') + gkbK2Html('char', '8', '8') + gkbK2Html('char', '9', '9')
        + gkbK2Html('sym', '', '.,-/', '', 'is-fn tr-gkb-c4r3')
        + '</div><div class="tr-gkb-row g24">'
        + gkbK2Html('sym', '', '!@#', '', 'is-fn sp3') + gkbK2Html('han', '', '가', '', 'is-fn sp3')
        + gkbK2Html('char', '0', '0', '', 'sp6') + gkbSpaceHtml('sp6') + gkbK2Html('char', '!', '!', '', 'is-fn sp6')
        + '</div>';
      GKB.keys.innerHTML = h;
      return;
    }
    if (GKB.layout === 'sym') {
      var pg = ((GKB.symPage | 0) % 3 + 3) % 3;
      var SYM_PAGES = [
        ['!','?','.',',','(',')','@',':',';','/','-','♥','*','_','%','~','^','#'],
        ['"','\'','[',']','{','}','+','=', '<','>','|','\\','€','£','¥','°','•','·'],
        ['※','…','‘','’','“','”','〈','〉','《','》','–','—','¢','₩','℃','㎞','㎏','㎡']
      ];
      var spg = SYM_PAGES[pg];
      GKB.keys.className = 'tr-gkb-keys is-pad is-sym';
      h = '<div class="tr-gkb-grid g7 tr-gkb-top">';
      for (i = 0; i < 6; i++) h += gkbK2Html('char', spg[i], esc(spg[i]), '', 'is-symk');
      h += gkbK2Html('bs', '', '⌫', '', 'is-fn is-back red');
      for (i = 6; i < 12; i++) h += gkbK2Html('char', spg[i], esc(spg[i]), '', 'is-symk');
      h += gkbK2Html('enter', '', '보내기', '', 'is-fn is-enter blue tr-gkb-tall tr-gkb-tall7');
      for (i = 12; i < 18; i++) h += gkbK2Html('char', spg[i], esc(spg[i]), '', 'is-symk');
      h += gkbK2Html('sym', '', '.,?!', '', 'is-fn tr-gkb-c7r3');
      h += '</div><div class="tr-gkb-row g7">'
        + gkbK2Html('num', '', '123', '', 'is-fn') + gkbK2Html('han', '', '가', '', 'is-fn')
        + gkbK2Html('page', '', (pg + 1) + '/3', '', 'is-fn sp2')
        + gkbSpaceHtml('sp2') + gkbK2Html('char', '!', '!', '', 'is-fn')
        + '</div>';
      GKB.keys.innerHTML = h;
      return;
    }
    if (GKB.layout === 'eng') {
      var up = !!GKB.engShift;
      var r0 = '1234567890', r1 = 'QWERTYUIOP', r2 = 'ASDFGHJKL', r3 = 'ZXCVBNM';
      GKB.keys.className = 'tr-gkb-keys is-pad is-eng';
      h = '<div class="tr-gkb-row g10">';
      for (i = 0; i < r0.length; i++) h += gkbK2Html('char', r0[i], r0[i], '', 'is-engnum');
      h += '</div><div class="tr-gkb-row g10">';
      for (i = 0; i < r1.length; i++) { var c1 = up ? r1[i] : r1[i].toLowerCase(); h += gkbK2Html('char', c1, c1, '', 'is-engk'); }
      h += '</div><div class="tr-gkb-row g9">';
      for (i = 0; i < r2.length; i++) { var c2 = up ? r2[i] : r2[i].toLowerCase(); h += gkbK2Html('char', c2, c2, '', 'is-engk'); }
      h += '</div><div class="tr-gkb-row g-shift">'
        + gkbK2Html('shift', '', '⇧', '', 'is-fn tr-gkb-shift' + (up ? ' on' : '')) + '';
      for (i = 0; i < r3.length; i++) { var c3 = up ? r3[i] : r3[i].toLowerCase(); h += gkbK2Html('char', c3, c3, '', 'is-engk'); }
      h += gkbK2Html('bs', '', '⌫', '', 'is-fn is-back red') + '</div>';
      h += '<div class="tr-gkb-row g10 tr-gkb-engbot">'
        + gkbK2Html('sym', '', '!#1', '', 'is-fn sp1') + gkbK2Html('han', '', '한/영', '', 'is-fn sp1')
        + gkbK2Html('char', '!', '!', '', 'is-fn sp1') + gkbSpaceHtml('sp4')
        + gkbK2Html('char', '.', '.', '', 'is-fn sp1') + gkbK2Html('enter', '', '보내기', '', 'is-fn is-enter blue sp2')
        + '</div>';
      GKB.keys.innerHTML = h;
      return;
    }
    /* 두벌식(쿼티) — 기존 유지 */
    GKB.keys.className = 'tr-gkb-keys is-dub';
    var r1d = 'qwertyuiop', r2d = 'asdfghjkl';
    for (i = 0; i < r1d.length; i++) { var lb1 = GKB_DUB_LB[r1d[i]]; h += gkbKHtml('dub', r1d[i], lb1[0], lb1[1]); }
    for (i = 0; i < r2d.length; i++) { var lb2 = GKB_DUB_LB[r2d[i]]; h += gkbKHtml('dub', r2d[i], lb2[0], lb2[1]); }
    h += gkbKHtml('bs', '', '⌫', '', 'is-fn is-back red');
    h += gkbKHtml('shift', '', GKB.shift ? '⇧ ON' : '⇧', '', 'is-fn' + (GKB.shift ? ' on' : ''));
    var r3d = 'zxcvbnm';
    for (i = 0; i < r3d.length; i++) { var lb3 = GKB_DUB_LB[r3d[i]]; h += gkbKHtml('dub', r3d[i], lb3[0], lb3[1]); }
    h += gkbKHtml('char', '.', '.', '', 'is-fn') + gkbKHtml('enter', '', '⏎', '', 'is-fn is-enter blue');
    h += gkbKHtml('sym', '', '!#1', '', 'is-fn span2') + gkbSpaceHtml('span8');
    GKB.keys.innerHTML = h;
  }
  function gkbGoLayout(v, resetPage) {
    gkbCommit();
    if (GKB.layout === 'cheonji' || GKB.layout === 'dubeol') GKB.lastKo = GKB.layout;
    if (GKB_LAYOUTS.indexOf(v) < 0) v = 'cheonji';
    GKB.layout = v;
    GKB.layer = (v === 'sym') ? 'sym' : 'han';
    if (v === 'sym' && resetPage === true) GKB.symPage = 0;
    if (v === 'eng') GKB.engShift = false;
    gkbSaveLayout(v);
    gkbReset(textInput ? textInput.value : '');
    gkbRender();
    try { if (GKB.el) root.style.setProperty('--gkb-h', (GKB.el.offsetHeight || 300) + 'px'); } catch (e0) {}
    try { window.__talkGkbLayout = GKB.layout; window.__talkGkbLayer = GKB.layout; if (window.__talkGkb) { window.__talkGkb.layout = GKB.layout; window.__talkGkb.layer = GKB.layer; } } catch (e1) {}
  }
  function gkbSetLayout(v) {
    gkbGoLayout(GKB_LAYOUTS.indexOf(v) >= 0 ? v : 'cheonji', true);
  }
  function gkbBuild() {
    if (GKB.built) return;
    GKB.built = 1;
    var el = document.createElement('div');
    el.id = 'glassKb'; el.className = 'tr-gkb'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '유리 자판 — 천지인 · 두벌식 · 123 · 기호 · 영문');
    el.innerHTML = '<div class="tr-gkb-bar">'
      + '<button type="button" class="tr-gkb-tab" data-gkbl="cheonji">천지인</button>'
      + '<button type="button" class="tr-gkb-tab" data-gkbl="dubeol">두벌식</button>'
      + '<button type="button" class="tr-gkb-tab" data-gkbl="num">123</button>'
      + '<button type="button" class="tr-gkb-tab" data-gkbl="sym">기호</button>'
      + '<button type="button" class="tr-gkb-tab" data-gkbl="eng">영문</button>'
      + '<span class="tr-gkb-sp"></span>'
      + '<button type="button" class="tr-gkb-mini" id="gkbNative" aria-label="삼성 기본 자판으로 전환">기본 자판</button>'
      + '<button type="button" class="tr-gkb-mini red" id="gkbClose" aria-label="유리 자판 닫기">✕</button>'
      + '</div><div class="tr-gkb-keys is-pad is-cj" id="gkbKeys"></div>';
    root.appendChild(el);
    GKB.el = el; GKB.keys = el.querySelector('#gkbKeys');
    el.addEventListener('mousedown', function (e) { try { e.preventDefault(); } catch (e0) {} });
    /* v814b ② — 반투명 유리 자판 키 탭(pointerdown)마다 기존 채팅 타건음(keyClickSound) 연결
       · [🔊/🔇] 토글(typeSnd.on) · 야간 22:00~07:00 자동 무음(typeSndLoad) · 🤫/음악 재생 중 무음 100% 동일 */
    el.addEventListener('pointerdown', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('.tr-gkb-k') || t.closest('.tr-gkb-tab') || t.closest('.tr-gkb-mini')) {
        try { keyClickSound(); } catch (eSnd0) {}
        try { window.__talkGkbKeySnd = (window.__talkGkbKeySnd || 0) + 1; } catch (eSnd1) {}
      }
    }, true);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var lbtn = t.closest('[data-gkbl]');
      if (lbtn) { e.preventDefault(); gkbSetLayout(lbtn.getAttribute('data-gkbl')); return; }
      if (t.closest('#gkbNative')) { e.preventDefault(); gkbToNative(); return; }
      if (t.closest('#gkbClose')) { e.preventDefault(); gkbClose(); return; }
      var kb = t.closest('.tr-gkb-k');
      if (kb) { e.preventDefault(); gkbKey(kb.getAttribute('data-gkba') || '', kb.getAttribute('data-gkbv') || ''); }
    });
    gkbRender();
  }
  function gkbSetInputMode(glassOn) {
    if (!textInput) return;
    try {
      if (glassOn) {
        textInput.setAttribute('inputmode', 'none');
        textInput.readOnly = true;    /* v814b (steering) — 유리 자판 모드에선 OS(삼성) 기본 자판 이중 오픈 원천 차단 */
      } else {
        textInput.removeAttribute('inputmode');
        textInput.readOnly = false;
      }
    } catch (e) {}
  }
  function gkbSyncInputMode() { gkbSetInputMode(!!chatTrans.on && !GKB.native); }
  function ensureGkbBackBtn() {
    var b = document.getElementById('gkbBackBtn');
    if (b) return b;
    var barTop = document.querySelector('.tr-bar-top'); if (!barTop) return null;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'gkbBackBtn'; b.className = 'tr-gkbbtn'; b.hidden = true;
    b.textContent = '⌨ 유리'; b.setAttribute('aria-label', '유리 자판으로 돌아가기');
    b.addEventListener('click', function (e) { e.preventDefault(); gkbBackToGlass(); });
    var sb = document.getElementById('sendBtn');
    if (sb && sb.parentNode === barTop) barTop.insertBefore(b, sb); else barTop.appendChild(b);
    return b;
  }
  function showGkbBack(on) {
    var b = ensureGkbBackBtn();
    if (b) b.hidden = !on;
  }
  function gkbShow() {
    if (!isChatTrans() || GKB.native) return false;
    gkbBuild();
    GKB.on = true; GKB.layer = (GKB.layout === 'sym') ? 'sym' : 'han';
    GKB.openedAt = Date.now();
    gkbRender();
    GKB.el.hidden = false;
    root.classList.add('gkb-open');
    try { gkbSetInputMode(true); } catch (eIm0) {}
    /* v814b (steering) — 유리 자판이 열리면 입력칸은 readOnly + 즉시 blur → 삼성 기본 자판 동시 오픈 0 */
    try { if (textInput) textInput.blur(); } catch (eBl0) {}
    try { root.style.setProperty('--gkb-h', (GKB.el.offsetHeight || 300) + 'px'); } catch (e0) {}
    try { if (isChatTrans()) bgLumKick(); } catch (eBs) {}
    try { if (textInput) gkbReset(textInput.value); } catch (e1) {}
    try { bubFadePoke(); } catch (e2) {}
    try { gkbCaretSync(); } catch (eCs0) {}
    try { requestAnimationFrame(function () { try { gkbCaretSync(); } catch (eCs1) {} }); } catch (eCs2) {}
    setTimeout(function () { try { if (GKB.on) gkbCaretSync(); } catch (eCs3) {} }, 80);
    try { window.__talkGkb = { on: true, layout: GKB.layout, layer: GKB.layer, native: false, h: GKB.el.offsetHeight, readOnly: !!(textInput && textInput.readOnly), blurred: document.activeElement !== textInput }; } catch (e3) {}
    return true;
  }
  function gkbHide() {
    GKB.on = false;
    if (GKB.el) GKB.el.hidden = true;
    try { root.classList.remove('gkb-open'); } catch (e0) {}
    try { root.style.removeProperty('--gkb-h'); } catch (e1) {}
    try { window.__talkGkb = { on: false, layout: GKB.layout, layer: GKB.layer, native: !!GKB.native }; } catch (e2) {}
  }
  function gkbClose() {
    gkbHide();
    try { if (textInput) textInput.blur(); } catch (e0) {}
  }
  function gkbSetNative(on) {
    GKB.native = !!on;
    try { root.classList.toggle('gkb-native', !!on); } catch (e0) {}
    try { window.__talkGkbNative = !!on; if (window.__talkGkb) window.__talkGkb.native = !!on; } catch (e1) {}
    showGkbBack(!!on && !!chatTrans.on);
  }
  function gkbToNative() {
    gkbHide();
    gkbSetNative(true);
    /* v814b (steering) — [기본 자판]을 눌렀을 때만 readOnly 해제 + inputmode=text + focus → 삼성 기본 자판 */
    try { if (textInput) { textInput.readOnly = false; textInput.setAttribute('inputmode', 'text'); } } catch (eNt0) {}
    try { if (textInput) { setTimeout(function () { try { if (GKB.native) textInput.focus(); } catch (eNt1) {} }, 30); } } catch (e1) {}
    try { window.__talkGkbNativeClicks = (window.__talkGkbNativeClicks || 0) + 1; } catch (e2) {}
  }
  function gkbBackToGlass() {
    gkbSetNative(false);
    try { if (textInput) textInput.blur(); } catch (e1) {}
    gkbSetInputMode(true);
    setTimeout(function () { try { gkbShow(); } catch (e2) {} }, 40);
  }
  function initGlassKb() {
    GKB.layout = gkbLoadLayout();
    try { gkbBuild(); } catch (e0) {}
    ensureGkbBackBtn();
    gkbSyncInputMode();
    if (textInput) {
      textInput.addEventListener('focus', function () {
        try { root.classList.add('gkb-focus'); } catch (e0) {}
        if (isChatTrans() && !GKB.native) { try { if (!GKB.on) gkbShow(); else textInput.blur(); } catch (e1) {} }
        else if (isChatTrans() && GKB.native) { showGkbBack(true); }
      });
      /* v814b (steering) — 안드로이드 크롬 "투명자판 안 열림" 방어: focus 만 기다리지 않고
         입력칸 실제 탭(pointerdown·touchstart·touchend·click)에서도 유리 자판을 확실히 연다
         · 유리 자판 모드에선 입력칸을 readOnly + blur 로 두어 OS(삼성) 기본 자판이 절대 안 올라온다 */
      var gkbTapOpen = function (e) {
        try {
          if (!isChatTrans()) return;
          if (GKB.native) { showGkbBack(true); return; }
          if (!GKB.on) gkbShow();
          try { root.classList.add('gkb-focus'); } catch (e0) {}
          try { if (textInput && document.activeElement === textInput) textInput.blur(); } catch (eB0) {}
          try { window.__talkGkbTapOpens = (window.__talkGkbTapOpens || 0) + 1; } catch (e3) {}
        } catch (e4) {}
      };
      ['pointerdown', 'touchstart', 'touchend', 'click'].forEach(function (evn) {
        try { textInput.addEventListener(evn, gkbTapOpen, true); } catch (e5) {}
      });
      textInput.addEventListener('blur', function () { try { root.classList.remove('gkb-focus'); } catch (e0) {} });
      textInput.addEventListener('input', function () {
        if (!GKB.selfSet && textInput.value !== gkbText()) gkbReset(textInput.value);
        try { bubFadePoke(); } catch (e2) {}
      });
    }
    var bubEl = document.getElementById('bubbles');
    if (bubEl) bubEl.addEventListener('pointerdown', function () { try { bubFadePoke(); } catch (e0) {} }, true);
    /* 유리 자판 바깥을 톡 — click 단계에서 닫아 다른 버튼([톡으로 말하기] 등)의 첫 톡이 레이아웃 이동에 먹히지 않게 */
    document.addEventListener('click', function (e) {
      if (!GKB.on) return;
      /* v814b (steering) — 탭한 자리에서 유리 자판이 열리면 같은 손가락의 click 대상이 입력칸 밖(공통 조상)으로 바뀌어
         방금 연 자판이 곧바로 닫히던 버그 방지(연 직후 500ms 보호) */
      if (Date.now() - (GKB.openedAt || 0) < 500) return;
      var t = e.target;
      if (t && t.closest && (t.closest('#glassKb') || t.closest('#textInput') || t.closest('#gkbBackBtn'))) return;
      gkbHide();
    }, true);   /* capture — 두벌식은 키 처리 중 키판을 다시 그려 e.target 이 분리되므로 먼저 확인 */
  }

  /* ── v814 ② — 투명 ON 말풍선 5~6초 무움직임 자동 페이드아웃(새 입력·응답 시 재등장) ── */
  var BUB_FADE_MS = 5500;
  var bubFade = { t: 0, on: false };
  function bubFadeOff() {
    if (bubFade.t) { try { clearTimeout(bubFade.t); } catch (e0) {} bubFade.t = 0; }
    if (bubFade.on || root.classList.contains('tr-bub-fade')) {
      bubFade.on = false;
      try { root.classList.remove('tr-bub-fade'); } catch (e1) {}
      try { window.__talkBubFade = { on: false, at: Date.now() }; } catch (e2) {}
    }
  }
  function bubFadePoke() {
    bubFadeOff();
    if (!isChatTrans()) return;
    bubFade.t = setTimeout(function () {
      bubFade.t = 0;
      if (!isChatTrans()) return;
      try { if (state.busy || state.speaking || state.rec) { bubFadePoke(); return; } } catch (e0) {}
      var bubEl = document.getElementById('bubbles');
      if (!bubEl || !bubEl.querySelector('.tr-msg')) return;
      bubFade.on = true;
      root.classList.add('tr-bub-fade');
      try { window.__talkBubFade = { on: true, at: Date.now(), idleMs: BUB_FADE_MS }; } catch (e1) {}
    }, BUB_FADE_MS);
  }

  /* ══ v804 (steering) — 💬 피드백·개선 문의 입력 창 (빨간 띠 전용 버튼 → 개선 의견 접수) ══════
     제출: Worker /api/learn/log (kind: "feedback") · 응답이 없으면 /api/learn/logs 로 한 번 더 시도 */
  var fbEl = null;
  function initFeedback() {
    if (fbEl) return;
    fbEl = document.createElement('div');
    fbEl.className = 'tr-fb'; fbEl.id = 'talkFb'; fbEl.hidden = true;
    fbEl.setAttribute('role', 'dialog'); fbEl.setAttribute('aria-modal', 'true'); fbEl.setAttribute('aria-label', '피드백·개선 문의');
    fbEl.innerHTML = '<div class="tr-fb-bd" data-fbx="1"></div>'
      + '<div class="tr-fb-card">'
      + '<div class="tr-fb-hd"><span class="tr-fb-ico" aria-hidden="true">💬</span><b>피드백·개선 문의</b>'
      + '<button type="button" class="tr-fb-x" data-fbx="1" aria-label="닫기">✕</button></div>'
      + '<p class="tr-fb-sub">불편한 점이나 개선할 점을 편하게 적어 주세요. 사장님께 바로 접수돼요.</p>'
      + '<textarea id="talkFbText" class="tr-fb-ta" rows="4" maxlength="600" placeholder="예: 유리 폴더 글씨가 조금 작아요 · 이 버튼이 안 눌러져요"></textarea>'
      + '<div class="tr-fb-chips">'
      + '<button type="button" class="tr-fb-chip" data-fbq="화면 글씨가 작아요">글씨 작아요</button>'
      + '<button type="button" class="tr-fb-chip" data-fbq="버튼이 안 눌러져요">버튼 안 눌림</button>'
      + '<button type="button" class="tr-fb-chip" data-fbq="소리가 안 나와요">소리 안 남</button>'
      + '<button type="button" class="tr-fb-chip" data-fbq="화면이 잘려요">화면 잘림</button>'
      + '</div>'
      + '<div class="tr-fb-foot"><span class="tr-fb-msg" id="talkFbMsg" aria-live="polite"></span>'
      + '<button type="button" class="tr-fb-send" id="talkFbSend">보내기</button></div>'
      + '</div>';
    (document.getElementById('talkRoot') || document.body).appendChild(fbEl);
    fbEl.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-fbx]')) { closeFeedback(); return; }
      var chip = t.closest('[data-fbq]');
      if (chip) {
        var ta = $('#talkFbText');
        if (ta) { var q = chip.getAttribute('data-fbq') || ''; ta.value = (ta.value ? ta.value.replace(/\s+$/, '') + ' ' : '') + q; try { ta.focus(); } catch (e0) {} }
        return;
      }
      if (t.closest('#talkFbSend')) { submitFeedback(); return; }
    });
    fbEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFeedback(); });
    /* v813 — 키보드 오픈 시 모달이 키보드 뒤로 가려지던 버그: textarea 포커스/visualViewport 축소 감지 → 상단 고정 */
    try {
      fbEl.addEventListener('focusin', function () { setTimeout(syncFbKb, 60); setTimeout(syncFbKb, 260); });
      fbEl.addEventListener('focusout', function () { setTimeout(syncFbKb, 140); });
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', syncFbKb);
        window.visualViewport.addEventListener('scroll', syncFbKb);
      }
      window.addEventListener('resize', syncFbKb);
    } catch (eKbFb) {}
  }
  function syncFbKb() {
    if (!fbEl || fbEl.hidden) return;
    var up = false, vv = window.visualViewport;
    try {
      var ae = document.activeElement;
      var focusIn = !!(ae && fbEl.contains(ae) && ae.closest && ae.closest('input,textarea,select'));
      var ih = window.innerHeight || document.documentElement.clientHeight || 0;
      var vh = (vv && vv.height) ? Math.round(vv.height) : ih;
      up = focusIn && (ih - vh > 110);
      fbEl.classList.toggle('kb-up', up);
      var card = fbEl.querySelector('.tr-fb-card');
      var box = card ? card.getBoundingClientRect() : null;
      try { window.__talkFbKb = { up: up, ih: ih, vh: vh, top: box ? Math.round(box.top) : null, bottom: box ? Math.round(box.bottom) : null, vhNow: vh, inView: box ? (box.top >= 0 && box.bottom <= vh + 1) : false }; } catch (eW) {}
    } catch (e) {}
  }
  function openFeedback() {
    initFeedback();
    if (!fbEl) return false;
    fbEl.hidden = false;
    try { fbEl.classList.add('is-on'); fbEl.classList.remove('kb-up'); } catch (e) {}
    try { window.__talkFeedbackOpen = true; } catch (e2) {}
    try { syncHistory(); } catch (eH1) {}   /* v804 — 뒤로가기 1단계 */
    setTimeout(function () { try { syncFbKb(); } catch (eK0) {} }, 250);
    setTimeout(function () { try { var ta = $('#talkFbText'); if (ta && !ta.value) ta.focus({ preventScroll: true }); } catch (e3) {} }, 80);
    try { console.log('[talk] feedback open'); } catch (e4) {}
    return true;
  }
  function closeFeedback() {
    if (!fbEl || fbEl.hidden) return;
    fbEl.hidden = true;
    try { fbEl.classList.remove('is-on'); } catch (e) {}
    try { window.__talkFeedbackOpen = false; } catch (e2) {}
    try { syncHistory(); } catch (eH2) {}
  }
  function submitFeedback() {
    var ta = $('#talkFbText'); if (!ta) return false;
    var txt = String(ta.value || '').replace(/\s+$/, '').trim();
    var msg = $('#talkFbMsg');
    if (!txt) { if (msg) { msg.textContent = '보낼 내용을 먼저 적어 주세요.'; msg.classList.add('is-err'); } return false; }
    var ev = { ts: Date.now(), kind: 'feedback', raw: ('[레키톡 피드백] ' + txt).slice(0, 600), fixed: '', context: 'talk.html v804 ' + (window.innerWidth || 0) + 'x' + (window.innerHeight || 0), ver: 'v804' };
    var body = JSON.stringify({ ver: 'v81', events: [ev] });
    var done = false;
    function ok() {
      if (done) return; done = true;
      try { localStorage.setItem('rk_talk_fb_last_v1', JSON.stringify({ text: txt, at: Date.now() })); } catch (e1) {}
      try { window.__talkFeedbackSent = { text: txt, at: Date.now() }; } catch (e2) {}
      if (msg) { msg.textContent = '접수됐어요! 소중한 의견 감사합니다.'; msg.classList.remove('is-err'); }
      try { ta.value = ''; } catch (e3) {}
      setTimeout(closeFeedback, 1300);
      try { setStatus('피드백 접수됨 · 고맙습니다'); } catch (e4) {}
      try { console.log('[talk] feedback sent'); } catch (e5) {}
    }
    function fail() { if (msg) { msg.textContent = '연결이 잠시 흔들렸어요. 다시 보내 주세요.'; msg.classList.add('is-err'); } }
    if (msg) { msg.textContent = '보내는 중…'; msg.classList.remove('is-err'); }
    var opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: body };
    fetch(W + '/api/learn/log', opts).then(function (r) {
      if (r && r.ok) { ok(); return; }
      return fetch(W + '/api/learn/logs', opts).then(function (r2) { if (r2 && r2.ok) ok(); else fail(); });
    }).catch(function () {
      fetch(W + '/api/learn/logs', opts).then(function (r2) { if (r2 && r2.ok) ok(); else fail(); }).catch(fail);
    });
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v805 — ① 60초 v2 쌍(무음 루프 카드 ↔ 소리 ON 풀버전) · 첫 화면 42~45% 자동 변신
            ② 상단 [사용 설명서] 초경량 5장 카드 + 홈페이지 연결
            ③ 하단 통합 입력창: 탭별 타자기 예시(무음) + 탭 꼬리표 + 숨쉬는 테두리 · 탭별 바로 검색
            ④ 경로 지도: 누르면 즉시 라이브 지도 · 위치 권한 배너 · 상단 중복 검색창/예시 자막 제거
            ⑤ 외국인 음성 자동 감지 토글(한국어 고정 ↔ 🌍 다국어 자동)
     ══════════════════════════════════════════════════════════════════════════ */

  /* ── ① 첫 화면(fresh) 표시 기준: 대화 없이 첫 인사만 있을 때 ── */
  function isFreshScreen() {
    return !state.started && state.turns === 0 && state.view === 'home' && !state.sizeLock && !state.pin;
  }

  /* ── ② 60초 v2 풀버전 재생(소리 ON) ── */
  function matchReelCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(60\s*초|육십\s*초|레키\s*영상|광고\s*영상|풀\s*영상|전체\s*영상|풀\s*버전)/.test(s) && /(보여|틀어|재생|켜|열어|크게|봐|보자|들려|줘)/.test(s)) return { kind: 'reel' };
    if (/(영상|동영상|광고)\s*(를|좀)?\s*(크게|전체로|풀로|소리\s*켜고)\s*(보여|틀어|재생|봐|켜|열어)/.test(s)) return { kind: 'reel' };
    if (/(소리\s*(를)?\s*켜고|소리\s*키고)\s*(보여|틀어|재생|봐|켜|열어)/.test(s)) return { kind: 'reel' };
    return null;
  }
  function hideReelSoundBtn() {
    try { var b = document.getElementById('reelSoundOn'); if (b) b.hidden = true; } catch (eHs0) {}
  }
  function showReelSoundBtn() {
    /* v807i — 모바일 자동재생 정책으로 무음 재생으로 떨어진 경우: 누르면 바로 소리를 켜고 이어 재생 */
    try {
      var host = document.getElementById('reelWrap') || (reelVideo && reelVideo.parentNode);
      if (!host) return;
      var b = document.getElementById('reelSoundOn');
      if (!b) {
        b = document.createElement('button');
        b.id = 'reelSoundOn'; b.type = 'button';
        b.textContent = '\uD83D\uDD0A 소리 켜기';
        b.setAttribute('aria-label', '영상 소리 켜기');
        b.style.cssText = 'position:absolute;left:10px;bottom:10px;z-index:9;height:32px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.7);background:rgba(8,47,73,.82);color:#fff;font-family:inherit;font-size:11.5px;font-weight:900;letter-spacing:-.2px;box-shadow:0 4px 12px rgba(2,16,32,.35);cursor:pointer';
        b.addEventListener('click', function (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (eHs1) {}
          try {
            if (state.muted || state.vol <= 0) { state.muted = false; if (!(state.vol > 0)) state.vol = 0.85; }
            reelVideo.muted = false; reelVideo.volume = Math.max(0, Math.min(1, state.vol));
            var pr = reelVideo.play(); if (pr && pr.catch) pr.catch(function () {});
            hideReelSoundBtn();
          } catch (eHs2) {}
        });
        host.appendChild(b);
      }
      b.hidden = false;
    } catch (eHs3) {}
  }
  function openReelAd() {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    state.nationwide = false;
    openView('reel', { raw: '' });
    ensureViewExpanded('reel');
    if (reelVideo) {
      try { reelVideo.currentTime = 0; } catch (eRv0) {}
      try { reelVideo.muted = !!state.muted; reelVideo.volume = state.muted ? 0 : Math.max(0, Math.min(1, state.vol)); } catch (eRv1) {}
      hideReelSoundBtn();
      try {
        var p = reelVideo.play();
        if (p && p.catch) p.catch(function () {
          /* v807i — 소리 켠 자동재생이 막히면 무음으로 먼저 틀고 [🔊 소리 켜기] 버튼을 띄운다 */
          try {
            reelVideo.muted = true; var p2 = reelVideo.play();
            if (p2 && p2.catch) p2.catch(function () {});
            if (!state.muted) showReelSoundBtn();
          } catch (eRv2) {}
        });
      } catch (eRv3) {}
    }
    if (reelSub) reelSub.textContent = '소리 켜고 전체 버전으로 재생 중';
    /* v807c — 비율·틀 높이를 열자마자 맞추고(0.18s 전환) 첫 프레임 색감을 샘플 */
    try { syncReelAspect(); } catch (eRv6) {}
    setTimeout(function () { try { syncReelAspect(); sampleReelColors(); } catch (eRv7) {} }, 80);
    setTimeout(function () { try { syncReelAspect(); sampleReelColors(); } catch (eRv8) {} }, 520);
    noteActivity(); updateAuto();
    try { window.__talkReelOpen = true; } catch (eRv4) {}
    try { console.log('[talk] reel ad open'); } catch (eRv5) {}
  }
  function closeReelAd() {
    if (reelVideo) { try { reelVideo.pause(); } catch (eRc0) {} }
    hideReelSoundBtn();
    try { window.__talkReelOpen = false; } catch (eRc1) {}
    if (state.view === 'reel') openView('home', { raw: '' });
    noteActivity(); updateAuto();
  }
  if (reelVideo) {
    reelVideo.addEventListener('ended', function () { closeReelAd(); });
    /* v807c — 공용 홍보 영상 자동 비율: 영상 원본 비율(16:9 / 1:1 / 9:16)을 재고 기본틀 높이를 16:9 딱 맞춤으로 조절 */
    ['loadedmetadata', 'loadeddata', 'resize', 'canplay'].forEach(function (ev) {
      try { reelVideo.addEventListener(ev, function () { try { syncReelAspect(); } catch (e0) {} if (ev === 'loadeddata' || ev === 'canplay') { try { sampleReelColors(); } catch (e1) {} } }); } catch (e2) {}
    });
  }
  /* v807c — 공용 홍보 영상 자동 비율 맞춤(향후 모든 광고주 홍보 영상 공통):
     · 가로 16:9 → 기본틀 높이 = 앱바+헤드+영상(화면폭×9/16)+메뉴띠 (위아래 검은 띠 0 · 양옆 잘림 0 · 채팅 넓게)
     · 정사각 1:1 · 세로 9:16 → 상단 틀 최대 높이(58%) 안에서 contain 중앙 + 양옆은 영상 색감 은은한 그라데이션(실시간 블러 금지) */
  function syncReelAspect() {
    if (!reelVideo) return;
    var vw = reelVideo.videoWidth || 0, vh = reelVideo.videoHeight || 0;
    var ratio = '16x9';
    if (vw && vh) {
      var r = vw / vh;
      if (r >= 1.45) ratio = '16x9';
      else if (r >= 0.88 && r <= 1.15) ratio = '1x1';
      else if (r < 0.88) ratio = '9x16';
      else ratio = '16x9';
    }
    root.setAttribute('data-reel-ratio', ratio);
    var appW = appPane.clientWidth || root.clientWidth || 412;
    var vidH = Math.round(appW * 9 / 16);
    var appbarH = appBarEl ? Math.round(appBarEl.getBoundingClientRect().height) : 34;
    /* 앱바 + 투명 탭 줄(자리 예약 포함) = #appViews 의 offsetTop 을 그대로 쓴다 */
    var topChrome = (viewsHost && viewsHost.offsetTop) ? viewsHost.offsetTop : appbarH;
    var headH = (reelHeadEl && reelHeadEl.getBoundingClientRect().height) ? Math.round(reelHeadEl.getBoundingClientRect().height) : 28;
    var marqH = 0;
    if (menuMarquee) {
      var cs = getComputedStyle(menuMarquee);
      if (cs.display !== 'none' && cs.visibility !== 'hidden') {
        marqH = Math.round(menuMarquee.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0));
      }
    }
    var fitH = topChrome + headH + vidH + marqH;
    root.style.setProperty('--reel-fit-h', fitH + 'px');
    root.style.setProperty('--reel-vh', vidH + 'px');
    try { window.__talkReelFit = { ratio: ratio, appW: appW, vidH: vidH, appbarH: appbarH, topChrome: topChrome, headH: headH, marqH: marqH, fitH: fitH, vw: vw, vh: vh }; } catch (eRlF) {}
    return window.__talkReelFit;
  }
  function sampleReelColors() {
    try {
      if (!reelVideo || !reelVideo.videoWidth) return;
      var c = document.createElement('canvas'); c.width = 2; c.height = 1;
      var x = c.getContext('2d');
      try { x.drawImage(reelVideo, 0, 0, 2, 1); } catch (e0) { return; }
      var d = x.getImageData(0, 0, 2, 1).data;
      function tone(i) {
        var r = Math.round(d[i] * 0.62 + 10), g = Math.round(d[i + 1] * 0.62 + 16), b = Math.round(d[i + 2] * 0.62 + 26);
        return 'rgba(' + r + ',' + g + ',' + b + ',.92)';
      }
      var g1 = tone(0), g2 = tone(4);
      root.style.setProperty('--reel-g1', g1);
      root.style.setProperty('--reel-g2', g2);
      try { window.__talkReelColors = [g1, g2]; } catch (e1) {}
    } catch (e2) {}
  }
  if (reelClose) reelClose.addEventListener('click', function (e) { e.preventDefault(); closeReelAd(); });

  /* ── ③ 사용 설명서 초경량 5장 카드 ── */
  var GUIDE_CARDS = [
    { key: 'talk', ico: 'i-mic', title: '말로 다 하기', desc: '「말로 다 한다」를 켜면 말이 끝나면 자동으로 다시 들어요. 「톡으로 말하기」는 한 번씩 눌러 말해요.', tip: '예: “매송 IC에서 천안 IC까지”', act: 'talk' },
    { key: 'cam', ico: 'i-camera', title: '만능 카메라', desc: '번호판·차종·부품·문서를 찍으면 바로 판독. [계속 말로]로 “찍어! 분석해봐! 플래시 켜!”를 연속으로 시켜요.', tip: '⚡ 자동 플래시가 어두우면 저절로 켜져요', act: 'cam' },
    { key: 'cctv', ico: 'i-cctv', title: 'CCTV · 지도', desc: '내 주변 도로 6분할·1+5 확대. 경로 지도는 아래 입력창에 “매송IC 천안IC”만 적어도 바로 찾아요.', tip: '하단 입력창 하나로 검색·음성·카메라를 다 해요', act: 'cctv' },
    { key: 'fee', ico: 'i-receipt', title: '표준 요금표 · 서류', desc: '국토교통부 구난요금표와 견적·구난동의서 서류. 아래 입력창에 톤수·거리를 적으면 계산해요.', tip: '카드 모서리 ☆를 누르면 ★ 내 모음에 담겨요', act: 'fee' },
    { key: 'fav', ico: 'i-dispatch', title: '즐겨찾기 · 멀티', desc: '마음에 드는 카드는 ☆로 ★ 내 모음에 모으고, 멀티 모니터는 2~6분할·꾹 눌러 자리 바꾸기를 해요.', tip: '홈 카드를 좌우로 넘기고 가운데 카드를 톡 하면 열려요', act: 'fav' }
  ];
  function renderGuide() {
    if (!guideList) return;
    guideList.innerHTML = GUIDE_CARDS.map(function (c) {
      return '<button type="button" class="tr-gd-item" data-gd="' + c.key + '">'
        + '<span class="tr-gd-ic" aria-hidden="true"><svg><use href="#' + c.ico + '"/></svg></span>'
        + '<span class="tr-gd-tx"><b>' + esc(c.title) + '</b><span>' + esc(c.desc) + '</span><em>' + esc(c.tip) + '</em></span>'
        + '<span class="tr-gd-go" aria-hidden="true">›</span></button>';
    }).join('');
  }
  function guideIsOpen() { return !!(guideEl && !guideEl.hidden); }
  function openGuide() {
    if (!guideEl) return false;
    renderGuide();
    guideEl.hidden = false;
    try { window.__talkGuideOpen = true; } catch (eGd0) {}
    try { syncHistory(); } catch (eGd1) {}
    try { console.log('[talk] guide open'); } catch (eGd2) {}
    return true;
  }
  function closeGuide(silent) {
    if (!guideEl || guideEl.hidden) return;
    guideEl.hidden = true;
    try { window.__talkGuideOpen = false; } catch (eGd3) {}
    if (!silent) try { syncHistory(); } catch (eGd4) {}
  }
  function guideActionByKey(k) {
    var c = null;
    for (var i = 0; i < GUIDE_CARDS.length; i++) if (GUIDE_CARDS[i].key === k) c = GUIDE_CARDS[i];
    if (!c) return;
    closeGuide(true);
    if (c.act === 'talk') {
      if (state.rec) stopRec('cancel');
      if (!state.continuous) setContinuous(true);
      setStatus('말로 다 한다 · 말해 보세요');
      setTimeout(function () { try { if (!state.rec && !state.busy && !state.speaking) startRec(); } catch (eAs0) {} }, 120);
    } else if (c.act === 'cam') {
      openTalkCam();
    } else if (c.act === 'cctv') {
      openView('cctv', { raw: '' });
    } else if (c.act === 'fee') {
      openView('fee', { raw: '' });
    } else if (c.act === 'fav') {
      openGlassPanel('fav', true);
    }
    noteActivity(); updateAuto();
    try { window.__talkGuideAct = c.act; } catch (eGd5) {}
  }
  function initGuide() {
    renderGuide();
    if (guideBtn) guideBtn.addEventListener('click', function (e) { e.preventDefault(); openGuide(); });
    if (guideEl) {
      guideEl.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('[data-gdx]')) { closeGuide(); return; }
        var it = t.closest('[data-gd]');
        if (it) { guideActionByKey(it.getAttribute('data-gd')); return; }
      });
    }
    if (guideMore) guideMore.addEventListener('click', function (e) {
      e.preventDefault();
      try { window.open('https://rekka24h.kr/', '_blank', 'noopener'); } catch (eGm0) {}
      try { window.__talkGuideMore = 'https://rekka24h.kr/'; } catch (eGm1) {}
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && guideIsOpen()) { try { e.preventDefault(); } catch (eGk0) {} closeGuide(); } });
  }

  /* ── ④ 하단 통합 입력창: 탭별 안내 문구 · 타자기 예시(무음) · 탭 꼬리표 ── */
  var VIEW_GUIDE = {
    home:    { tag: '',       ph: '글로 적어도 됩니다', ex: ['안양에서 오산 5톤 견적', '사진 찍어 부품 분석해줘', '오늘 날씨 어때?'] },
    daily:   { tag: '일상대화', ph: '편하게 말 걸어 보세요 — 상담·수다 모두 OK', ex: ['오늘 날씨 어때?', '안양에서 오산 5톤 견적', '이번 주에 뭐가 좋아?'] },
    route:   { tag: '지도',   ph: '여기에 출발지·도착지를 적거나 말씀하세요', ex: ['매송 IC에서 천안 IC까지', '수원역 가는 길'] },
    youtube: { tag: '유튜브', ph: '듣고 싶은 노래·영상을 적거나 말씀하세요', ex: ['이선희 소녀의 기도 틀어줘', '트로트 신나는 노래'] },
    naver:   { tag: '네이버', ph: '네이버에서 찾을 내용을 적거나 말씀하세요', ex: ['안산 대형렉카 검색해줘', '주변 정비소 찾아줘'] },
    cctv:    { tag: 'CCTV',   ph: '보고 싶은 도로를 적거나 말씀하세요', ex: ['경부고속도로 CCTV 보여줘', '6분할로 열어줘'] },
    fee:     { tag: '요금표', ph: '톤수와 거리를 적거나 말씀하세요', ex: ['5톤 30km 요금 얼마야', '야간 할증 포함 견적'] },
    docset:  { tag: '요금표', ph: '예: 350km 5구간 · 인력 2명 30만원', ex: ['350km 5구간', '인력 2명 30만원', '기타 깔깔이 4만원'] }
  };
  function guideCfg() { return VIEW_GUIDE[state.view] || VIEW_GUIDE.home; }
  function phGuide() { return guideCfg().ph || '글로 적어도 됩니다'; }
  var typeState = { timer: 0, view: 'home', idx: 0, text: '', phase: 'type', stopped: false, done: {} };
  function typePhHide() {
    if (typePh) typePh.hidden = true;
    if (typeWrap) typeWrap.classList.remove('is-live');
  }
  function typePhShow() {
    if (!typePh) return;
    if (document.activeElement === textInput || (textInput && textInput.value) || state.rec) { typePhHide(); return; }
    typePh.hidden = false;
    if (typeWrap) typeWrap.classList.add('is-live');
  }
  function typePhStop(markDone) {
    clearTimeout(typeState.timer); typeState.timer = 0;
    typeState.stopped = true;
    if (markDone) typeState.done[state.view] = true;
    typePhHide();
    try { if (textInput) textInput.placeholder = phGuide(); } catch (eTp0) {}
    try { window.__talkTypeOn = false; } catch (eTp1) {}
  }
  function typePhStart(view) {
    clearTimeout(typeState.timer); typeState.timer = 0;
    var cfg = VIEW_GUIDE[view] || VIEW_GUIDE.home;
    typeState.view = view; typeState.idx = 0; typeState.text = ''; typeState.phase = 'type'; typeState.stopped = false;
    if (typeTag) { typeTag.textContent = cfg.tag ? ('[' + cfg.tag + ']') : ''; typeTag.hidden = !cfg.tag; }
    if (typeText) typeText.textContent = '';
    if (!typePh) return;
    /* 사용자가 이 탭에서 이미 한 번 입력·발화했거나 입력칸에 글씨가 있으면 타자기는 자동 정지 */
    if (typeState.done[view] || (textInput && (textInput.value || document.activeElement === textInput))) {
      typePhHide();
      try { if (textInput) textInput.placeholder = cfg.ph || '글로 적어도 됩니다'; } catch (eTp2) {}
      return;
    }
    try { if (textInput) textInput.placeholder = ''; } catch (eTp3) {}
    typePhShow();
    try { window.__talkTypeOn = true; window.__talkTypeView = view; } catch (eTp4) {}
    step();
    function step() {
      if (typeState.stopped || typeState.view !== state.view) return;
      if (document.activeElement === textInput || (textInput && textInput.value) || state.rec) { typePhStop(true); return; }
      var cfg2 = VIEW_GUIDE[typeState.view] || VIEW_GUIDE.home;
      var ex = cfg2.ex || [];
      if (!ex.length) { typePhHide(); return; }
      var full = ex[typeState.idx % ex.length];
      if (typeState.phase === 'type') {
        if (typeState.text.length < full.length) {
          typeState.text = full.slice(0, typeState.text.length + 1);
          if (typeText) typeText.textContent = typeState.text;
          typeState.timer = setTimeout(step, 75);
        } else {
          typeState.phase = 'hold';
          typeState.timer = setTimeout(step, 2500);   /* 완성 후 2.5초 넉넉히 정지(완전 무음) */
        }
      } else if (typeState.phase === 'hold') {
        typeState.phase = 'erase';
        typeState.timer = setTimeout(step, 40);
      } else if (typeState.phase === 'erase') {
        if (typeState.text.length > 0) {
          typeState.text = typeState.text.slice(0, -1);
          if (typeText) typeText.textContent = typeState.text;
          typeState.timer = setTimeout(step, 32);
        } else {
          typeState.idx++; typeState.phase = 'type';
          typeState.timer = setTimeout(step, 320);
        }
      }
    }
  }
  if (textInput) {
    textInput.addEventListener('focus', function () { typePhStop(true); state.started = true; });
    textInput.addEventListener('input', function () {
      typePhStop(true);
      state.started = true; noteActivity(); updateAuto();
    });
  }
  /* v808 — 입력칸 빈 우측 [🔊/🔇] 1터치 타건음 음소거 토글 · localStorage 기억 + 야간(22:00~07:00) 기본 OFF(사용자가 켜면 저장값 존중) */
  var TYPE_SND_KEY = 'rk_type_snd_v1';
  var typeSnd = { on: true, explicit: false };
  function typeSndIsNight(d) { var h = (typeof window.__talkFakeHour === 'number') ? window.__talkFakeHour : (d || new Date()).getHours(); return h >= 22 || h < 7; }
  function typeSndRender() {
    if (!typeSndBtn) return;
    typeSndBtn.textContent = typeSnd.on ? '🔊' : '🔇';
    typeSndBtn.classList.toggle('is-muted', !typeSnd.on);
    typeSndBtn.setAttribute('aria-pressed', typeSnd.on ? 'true' : 'false');
    typeSndBtn.setAttribute('aria-label', typeSnd.on ? '타건음 켜짐 — 누르면 무음' : '타건음 꺼짐 — 누르면 켜기');
    typeSndBtn.title = typeSnd.on ? '타건음 켜짐 · 누르면 무음' : '타건음 무음 · 누르면 켜기';
    try { window.__talkTypeSnd = { on: !!typeSnd.on, explicit: !!typeSnd.explicit, night: typeSndIsNight() }; } catch (e0) {}
  }
  function typeSndLoad() {
    var sv = null;
    try { sv = localStorage.getItem(TYPE_SND_KEY); } catch (e) {}
    if (sv === '1' || sv === '0') { typeSnd.on = (sv === '1'); typeSnd.explicit = true; }
    else { typeSnd.on = !typeSndIsNight(); typeSnd.explicit = false; }
    typeSndRender();
  }
  function setTypeSnd(on, fromUser) {
    typeSnd.on = !!on; typeSnd.explicit = true;
    try { localStorage.setItem(TYPE_SND_KEY, typeSnd.on ? '1' : '0'); } catch (e) {}
    typeSndRender();
    if (typeSnd.on) { try { keyClickSound(); } catch (e1) {} }
    try { window.__talkTypeSndSet = (window.__talkTypeSndSet || 0) + 1; } catch (e2) {}
    return typeSnd.on;
  }
  function syncTypeSndBtn() {
    if (!typeSndBtn) return;
    var hasText = !!(textInput && textInput.value.trim().length > 0);
    var showToggle = !hasText && !state.rec;
    typeSndBtn.classList.toggle('is-off', !showToggle);
  }
  function matchTypeSoundCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var mentionsType = /(타건|타자|타이핑|글쓸때|긇쓸때|글씨쓸때|입력할때|입력소리|키보드소리|키보드|야간무음|무음)/.test(t);
    if (!mentionsType) return null;
    /* 다른 주제(음악·영상 볼륨 등)는 양보 — 타건음/야간무음/단독 무음만 이 명령 몫 */
    if (/(볼륨|음량|유튜브|유투브|음악|노래|영상|티비|라디오)/i.test(t) && !/(타건|타자|타이핑|글쓸때|긇쓸때|글씨쓸때|입력|키보드|야간)/.test(t)) return null;
    if (/(화면|창|카드|앱)(을|를|이|가)?(꺼|닫|치워|없애)/.test(t)) return null;
    /* 켜기: «무음 해제» · «타건음 켜줘» · «글 쓸 때 소리 켜줘» */
    if (/(해제|풀어|풀기|취소|다시켜|다시켜줘|원래대로|원복)/.test(t)) return { kind: 'typesnd', on: true, action: 'on' };
    if (/(타건|타자|타이핑|글쓸때|긇쓸때|글씨쓸때|입력|키보드)/.test(t) && /(켜|켜줘|켜기|소리켜|사운드켜|on)/i.test(t) && !/(꺼|꺼줘|끄|무음|off|해제)/i.test(t)) return { kind: 'typesnd', on: true, action: 'on' };
    /* 끄기: «타건음 꺼줘» · «야간 무음» · «글 쓸 때 소리 꺼줘» · «무음» */
    if (/(타건|타자|타이핑|글쓸때|긇쓸때|글씨쓸때|입력|키보드|야간)/.test(t) && /(꺼|꺼줘|끄|꺼버려|무음|off|중지|정지|없애|조용)/i.test(t)) return { kind: 'typesnd', on: false, action: 'off' };
    if (/^무음(으로)?(해줘|해|요)?$/.test(t)) return { kind: 'typesnd', on: false, action: 'off' };
    if (/^야간무음(으로)?(해줘|해|요)?$/.test(t)) return { kind: 'typesnd', on: false, action: 'off' };
    return null;
  }
  function applyTypeSoundCmd(cmd) {
    if (!cmd) return null;
    var on = !!cmd.on;
    setTypeSnd(on, true);
    var reply = on ? '네! 타건음 켰어요. 이제 글을 쓰면 탁탁 소리가 나요.'
      : '네! 타건음 꺼 드렸어요. 이제 글을 써도 조용해요. 다시 켜려면 “타건음 켜줘” 또는 “무음 해제”라고 말해 주세요.';
    try { console.log('[talk] type sound -> ' + (on ? 'on' : 'off')); } catch (e) {}
    return { on: on, action: on ? '타건음 켜기' : '타건음 무음', reply: reply };
  }
  /* v805 — 사용자가 직접 입력칸에 타이핑할 때만 미세 '탁탁탁' 타건음(Web Audio · 외부 파일 0KB · 쉿/음악 재생 중 자동 무음) */
  var keySndCtx = null;
  function keyClickSound() {
    try {
      if (!typeSnd.on) return;   /* v808 — 1터치 무음 토글 · 야간 기본 OFF */
      if (state.shush) return;
      if (typeof isMusicPlaying === 'function' && isMusicPlaying()) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!keySndCtx) keySndCtx = new AC();
      if (keySndCtx.state === 'suspended') { try { keySndCtx.resume(); } catch (eKs0) {} }
      var t = keySndCtx.currentTime;
      var o = keySndCtx.createOscillator(), g = keySndCtx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(2100 + Math.random() * 500, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);
      o.connect(g); g.connect(keySndCtx.destination);
      o.start(t); o.stop(t + 0.035);
      try { window.__talkKeySound = (window.__talkKeySound || 0) + 1; } catch (eKs1) {}
    } catch (eKs) {}
  }
  if (textInput) {
    /* v814b ② — 유리 자판 탭은 pointerdown 에서 한 번만 타건음(합성 input 이벤트로 두 번 재생 방지) */
    textInput.addEventListener('input', function () { try { if (GKB && GKB.selfSet) return; } catch (eGs0) {} if (textInput.value) keyClickSound(); });
    textInput.addEventListener('keydown', function (e) { if (e.key && e.key.length === 1) keyClickSound(); });
  }
  function applyViewGuide() {
    var cfg = guideCfg();
    try { if (textInput && document.activeElement !== textInput && !textInput.value) textInput.placeholder = typeState.done[state.view] ? cfg.ph : ''; } catch (eGv0) {}
    typePhStart(state.view);
    try { window.__talkGuide = { view: state.view, tag: cfg.tag, ph: cfg.ph, ex: cfg.ex.slice() }; } catch (eGv1) {}
  }

  /* ── ⑤ 경로 지도: 누르면 즉시 라이브 지도 · 위치 권한 배너 · 동사 없이도 입력창에서 바로 검색 ── */
  function cleanPlaceWord(x) {
    return String(x || '').replace(/\s+/g, ' ').trim()
      .replace(/^(레키야|레키|야)\s*[,，]?\s*/, '')
      .replace(/\s*(까지|에서|부터|가는\s*길|가\s*줘|가자|까지의\s*길)$/g, '').trim();
  }
  function isOtherTopicQ(s) {
    return /(날씨|미세먼지|대기질|시간|뉴스|요금|견적|얼마|뭐야|뭔가|무엇|어때|어떤|왜|어떻게|가능할까|궁금|누구|언제|몇\s|틀어|재생해|검색해|cctv|씨씨티브이|유튜브|유투브|네이버|카메라|사진|볼륨|소리|화면|지워|관리자|메뉴|멀티|분할|배경\s*효과|문자|전화)/i.test(String(s || ''));
  }
  function parseRouteLoose(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim().replace(/^["“'‘]|["”'’]$/g, '');
    if (!s) return null;
    var hasStrong = /(까지|에서|부터|→|->|=>)/.test(s);
    if (!hasStrong && isOtherTopicQ(s)) return null;
    if (/[?？]$/.test(s) && !hasStrong) return null;
    var p = parseRoute(s);
    if (p) return p;
    var m = s.match(/^(.+?)\s*(?:에서|부터)\s*(.+)$/);
    if (m) { var a = cleanPlaceWord(m[1]), b = cleanPlaceWord(m[2]); if (a && b) return { from: a, to: b }; }
    var m2 = s.match(/^(.+?)\s*(?:→|->|=>|~)\s*(.+)$/);
    if (m2) { var a2 = cleanPlaceWord(m2[1]), b2 = cleanPlaceWord(m2[2]); if (a2 && b2) return { from: a2, to: b2 }; }
    var t = s.replace(/\s*(까지|가는\s*길|가\s*줘|가자|경로|안내해\s*줘|찾아\s*줘|보여\s*줘|열어\s*줘|알려\s*줘)$/g, '').trim();
    if (!t) return null;
    var parts = t.split(' ');
    if (parts.length === 2 && parts[0].length >= 2 && parts[1].length >= 2) {
      var a3 = cleanPlaceWord(parts[0]), b3 = cleanPlaceWord(parts[1]);
      if (a3 && b3) return { from: a3, to: b3 };
    }
    var one = cleanPlaceWord(t);
    if (parts.length === 1 && one.length >= 2 && one.length <= 16 && /(역|IC|아이씨|나들목|톨게이트|터미널|공항|휴게소|요금소|분기점|JC|대학교|병원|마트|시|군|구|동|읍|면|로|길|대로|산|강|섬|항|항구|해수욕장)$/.test(one)) {
      return { from: '현재 위치', to: one };
    }
    return null;
  }
  function drawBaseMap(lat, lng, z) {
    var host = routeMap; if (!host) return;
    var Wd = host.clientWidth, Ht = host.clientHeight;
    if (Wd < 40 || Ht < 40) { setTimeout(function () { if (state.view === 'route' && !state.route && !state.nationwide) drawBaseMap(lat, lng, z); }, 140); return; }
    lat = (typeof lat === 'number' && isFinite(lat)) ? lat : DEFAULT_LOC.lat;
    lng = (typeof lng === 'number' && isFinite(lng)) ? lng : DEFAULT_LOC.lng;
    z = z || 11;
    var world = 256 * Math.pow(2, z);
    var cx = mercX(lng, world);
    var sn = Math.sin(lat * Math.PI / 180); sn = Math.max(-0.9999, Math.min(0.9999, sn));
    var cy = (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * world;
    var left = cx - Wd / 2, top = cy - Ht / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + Wd) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Ht) / 256);
    var n = Math.pow(2, z);
    var html = '<div class="tr-map-inner">';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += mapTileHtml(tx, ty, wx, z, left, top);
      }
    }
    /* v813d — 내 위치 = 4+1 CCTV 지도와 같은 동그란 파란 «레키 핀»(흰 테두리·원형·깔끔한 그림자) */
    html += '<span class="tr-map-here tr-map-pin" aria-hidden="true"><img src="' + REKKI_PIN_IMG + '" alt=""></span>';
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
    state.baseMap = { lat: lat, lng: lng, z: z };
    updateMapCoord(lat, lng);
    try { window.__talkBaseMap = { lat: lat, lng: lng, z: z, tiles: (html.match(/tr-tile/g) || []).length }; } catch (eBm0) {}
  }
  /* v806 (steering) — 지도 좌표 배지 · 클립보드 복사 · 지도 내부 핀치 확대(페이지 확대와 분리) */
  var nwZ = 7;
  function updateMapCoord(lat, lng) {
    try {
      if (typeof lat !== 'number' || !isFinite(lat) || typeof lng !== 'number' || !isFinite(lng)) { var mp = state.mapPos || DEFAULT_LOC; lat = mp.lat; lng = mp.lng; }
      var nm = (state.mapPos && state.mapPos.name) || '';
      state.mapPos = { lat: lat, lng: lng, name: nm };
      var tx = document.getElementById('routeCoordTx');
      if (tx) tx.textContent = lat.toFixed(4) + ', ' + lng.toFixed(4);
      try { window.__talkMapCoord = { lat: lat, lng: lng }; } catch (e0) {}
    } catch (e1) {}
  }
  function copyMapCoord() {
    var mp = state.mapPos || DEFAULT_LOC;
    var txt = Number(mp.lat).toFixed(5) + ', ' + Number(mp.lng).toFixed(5);
    function done() { try { showRouteToast('좌표 복사됨 · ' + txt); } catch (e0) {} try { window.__talkMapCoordCopied = txt; } catch (e1) {} }
    function fb() { try { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); } catch (e2) {} }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done).catch(fb); return txt; } } catch (e3) {}
    fb(); return txt;
  }
  function mapTouchDist(e) { try { var a = e.touches[0], b = e.touches[1]; if (!a || !b) return 0; return Math.sqrt(Math.pow(a.clientX - b.clientX, 2) + Math.pow(a.clientY - b.clientY, 2)); } catch (e0) { return 0; } }
  /* v809 — 지도 핀치·+/−·드래그 공통(전국 관제 · 경로 지도 · 내 위치 지도) */
  function mapCurZoom() {
    if (state.nationwide) return (typeof nwZ === 'number' ? nwZ : 7);
    if (state.route) return (state.routeView && state.routeView.z) || (state.routeFit && state.routeFit.z) || 11;
    var bm = state.baseMap || state.mapPos || DEFAULT_LOC; return bm.z || 11;
  }
  function mapCurCenter() {
    if (state.nationwide) return state.nwCenter || { lat: 36.35, lng: 127.8 };
    if (state.route) {
      if (state.routeView) return { lat: state.routeView.lat, lng: state.routeView.lng };
      if (state.routeFit) return { lat: state.routeFit.lat, lng: state.routeFit.lng };
    }
    var bm = state.baseMap || state.mapPos || DEFAULT_LOC; return { lat: bm.lat, lng: bm.lng };
  }
  function mapApplyCenter(lat, lng, z) {
    if (!isFinite(lat) || !isFinite(lng)) return;
    lat = Math.max(-80, Math.min(80, lat)); lng = Math.max(-180, Math.min(180, lng));
    if (state.nationwide) {
      state.nwCenter = { lat: lat, lng: lng };
      if (typeof z === 'number' && isFinite(z)) nwZ = Math.max(6, Math.min(10, Math.round(z)));
      drawNationwideMap(); return;
    }
    if (state.route) {
      if (!state.route.coords) return;
      var fz = (state.routeFit && state.routeFit.z) || 11;
      if (!state.routeView) state.routeView = { lat: lat, lng: lng, z: (typeof z === 'number' ? Math.round(z) : fz) };
      else { state.routeView.lat = lat; state.routeView.lng = lng; if (typeof z === 'number' && isFinite(z)) state.routeView.z = Math.max(6, Math.min(17, Math.round(z))); }
      drawRouteMap(); return;
    }
    drawBaseMap(lat, lng, (typeof z === 'number' && isFinite(z) ? Math.round(z) : ((state.baseMap && state.baseMap.z) || 11)));
    try { window.__talkBaseMap = state.baseMap; } catch (e0) {}
  }
  function mapPanPx(dx, dy) {
    try {
      var z = mapCurZoom(), world = 256 * Math.pow(2, z), c = mapCurCenter();
      var cx = mercX(c.lng, world) + dx, cy = mercY(c.lat, world) + dy;
      var lng = cx / world * 360 - 180;
      var sn = Math.PI - 2 * Math.PI * cy / world;
      var lat = Math.atan(Math.sinh(sn)) * 180 / Math.PI;
      mapApplyCenter(lat, lng, z);
    } catch (ePp0) {}
  }
  function mapZoomStep(d) {
    if (state.nationwide) {
      nwZ = Math.max(6, Math.min(10, (typeof nwZ === 'number' ? nwZ : 7) + d)); drawNationwideMap();
      try { window.__talkMapZoom = nwZ; window.__talkMapZoomMode = 'nationwide'; } catch (e0n) {}
      return nwZ;
    }
    if (state.route) {
      if (!state.route.coords) return null;
      var fz = (state.routeFit && state.routeFit.z) || 11;
      var rc = mapCurCenter();
      var rv = state.routeView || { lat: rc.lat, lng: rc.lng, z: fz };   /* state.routeFit 중심에서 시작 */
      rv.z = Math.max(6, Math.min(17, (rv.z || fz) + d));
      state.routeView = rv;
      drawRouteMap();
      try { window.__talkMapZoom = rv.z; window.__talkMapZoomMode = 'route'; } catch (e1r) {}
      return rv.z;
    }
    var bm = state.baseMap || state.mapPos || DEFAULT_LOC;
    var z = Math.max(9, Math.min(16, (bm.z || 11) + d));
    drawBaseMap(bm.lat, bm.lng, z);
    try { window.__talkMapZoom = z; window.__talkMapZoomMode = 'base'; } catch (e1) {}
    return z;
  }
  function showRouteLocBanner(show) { if (routeLocBanner) routeLocBanner.hidden = !show; try { window.__talkRouteLocBanner = !!show; } catch (eRb0) {} }
  var routeToastT = 0;
  function showRouteToast(msg) {
    if (!routeToast) return;
    routeToast.textContent = msg;
    routeToast.hidden = false;
    clearTimeout(routeToastT);
    routeToastT = setTimeout(function () { routeToast.hidden = true; }, 3800);
    try { window.__talkRouteToast = msg; } catch (eRt0) {}
  }
  function geoPermState() {
    return new Promise(function (res) {
      try {
        if (!navigator.geolocation) return res('unavailable');
        if (!navigator.permissions || !navigator.permissions.query) return res('prompt');
        navigator.permissions.query({ name: 'geolocation' }).then(function (st) { res((st && st.state) || 'prompt'); }).catch(function () { res('prompt'); });
      } catch (eGp0) { res('unavailable'); }
    });
  }
  function showRouteBaseMap() {
    state.nationwide = false;
    if (routeSum) { routeSum.hidden = true; routeSum.textContent = ''; }
    if (routeLinks) routeLinks.innerHTML = '';
    var obsChip0 = document.getElementById('routeBarObs'); if (obsChip0) obsChip0.classList.remove('on');
    if (routeSub) routeSub.textContent = '내 위치 주변 지도';
    drawBaseMap(DEFAULT_LOC.lat, DEFAULT_LOC.lng, 11);   /* 먼저 수도권 기본 지도 즉시(빈 회색 칸 0) */
    geoPermState().then(function (pm) {
      if (state.view !== 'route' || state.route || state.nationwide) return;
      if (pm === 'granted') {
        showRouteLocBanner(false);
        getPos().then(function (p) {
          if (state.view !== 'route' || state.route || state.nationwide) return;
          if (p && typeof p.lat === 'number' && isFinite(p.lat)) drawBaseMap(p.lat, p.lng, 12);   /* GPS 위치 중심 */
        }).catch(function () {});
      } else {
        showRouteLocBanner(true);   /* 위치 권한 꺼짐/미허용 → 기본 지도 + 📍 배너 */
      }
    });
  }
  if (routeLocOn) routeLocOn.addEventListener('click', function (e) {
    e.preventDefault();
    if (!navigator.geolocation) { showRouteToast('이 브라우저에서는 위치를 쓸 수 없어요'); return; }
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        showRouteLocBanner(false);
        if (state.view === 'route' && !state.route && !state.nationwide) drawBaseMap(p.coords.latitude, p.coords.longitude, 12);
      }, function () {
        geoPermState().then(function (pm) {
          if (pm === 'denied') showRouteToast('브라우저 주소창 왼쪽 아이콘 → 권한 → 위치를 ‘허용’으로 바꿔 주세요');
          else showRouteToast('위치 권한을 허용해 주세요 · 주소창 왼쪽 아이콘 → 권한 → 위치 ‘허용’');
        });
      }, { enableHighAccuracy: false, timeout: 4000, maximumAge: 0 });
    } catch (eRl1) { showRouteToast('위치를 요청하지 못했어요 · 잠시 뒤 다시 눌러 주세요'); }
  });

  /* v806 (steering) — 좌표 배지 탭 → 복사 · 지도 내부만 핀치 확대(페이지 300% 확대 차단) */
  var mapMouseDrag = null;
  (function initMapExtras() {
    var cb = document.getElementById('routeCoord');
    if (cb) cb.addEventListener('click', function (e) { e.preventDefault(); copyMapCoord(); });
    var host = routeMap; if (!host || host.__mapPinch) return; host.__mapPinch = 1;
    var pd = 0, drag = null, moved = false;
    host.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length === 2) { pd = mapTouchDist(e); drag = null; }
      else if (e.touches && e.touches.length === 1) { pd = 0; drag = { x: e.touches[0].clientX, y: e.touches[0].clientY }; moved = false; }
    }, { passive: true });
    host.addEventListener('touchmove', function (e) {
      if (e.touches && e.touches.length === 2) {
        try { e.preventDefault(); } catch (e0) {}
        var nd = mapTouchDist(e);
        if (pd && nd) {
          /* v809 — 벌리면(≥1.28배) 한 단 확대 · 모으면(≤0.78배) 한 단 축소를 계속 따라간다(연속 핀치) */
          var steps = 0;
          while (steps < 4 && nd / pd >= 1.28) { mapZoomStep(1); pd = nd; steps++; }
          while (steps < 4 && nd / pd <= 0.78) { mapZoomStep(-1); pd = nd; steps++; }
          if (steps) { try { window.__talkMapPinchSteps = (window.__talkMapPinchSteps || 0) + steps; } catch (eSt0) {} }
        }
        drag = null;
        return;
      }
      if (drag && e.touches && e.touches.length === 1) {
        var t = e.touches[0];
        var dx = t.clientX - drag.x, dy = t.clientY - drag.y;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 7) return;
        moved = true;
        try { e.preventDefault(); } catch (e1) {}
        drag.x = t.clientX; drag.y = t.clientY;
        mapPanPx(dx, dy);
        try { window.__talkMapPans = (window.__talkMapPans || 0) + 1; } catch (eP1) {}
      }
    }, { passive: false });
    host.addEventListener('touchend', function (e) {
      if (pd) {
        var nd = mapTouchDist(e);
        if (nd && pd) { if (nd / pd > 1.25) mapZoomStep(1); else if (nd / pd < 0.8) mapZoomStep(-1); }
      }
      if (!e.touches || e.touches.length < 2) pd = 0;
      if (!e.touches || e.touches.length === 0) drag = null;
    }, { passive: true });
    /* 마우스 드래그(PC·자동검증) */
    host.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      mapMouseDrag = { x: e.clientX, y: e.clientY, on: true };
    });
    window.addEventListener('pointermove', function (e) {
      if (!mapMouseDrag || !mapMouseDrag.on || e.pointerType !== 'mouse') return;
      var dx = e.clientX - mapMouseDrag.x, dy = e.clientY - mapMouseDrag.y;
      if (Math.abs(dx) + Math.abs(dy) < 4) return;
      mapMouseDrag.x = e.clientX; mapMouseDrag.y = e.clientY;
      mapPanPx(dx, dy);
      try { window.__talkMapPans = (window.__talkMapPans || 0) + 1; } catch (eP2) {}
    });
    window.addEventListener('pointerup', function () { mapMouseDrag = null; });
    /* 지도 위 +/− 버튼(지도 안쪽 우하단) */
    var zin = document.getElementById('mapZoomIn'), zout = document.getElementById('mapZoomOut');
    if (zin) zin.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); mapZoomStep(1); try { window.__talkMapZoomClicks = (window.__talkMapZoomClicks || 0) + 1; } catch (eZ0) {} });
    if (zout) zout.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); mapZoomStep(-1); try { window.__talkMapZoomClicks = (window.__talkMapZoomClicks || 0) + 1; } catch (eZ1) {} });
  })();

  async function handleViewQuickInput(text) {
    var v = state.view;
    /* 경로 지도 탭: “매송IC 천안IC” · “서울역에서 부산역” · “수원역” 만 적어도 바로 경로 검색 */
    if (v === 'route') {
      var pr = parseRouteLoose(text);
      if (!pr) return false;
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return true; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text); state.history.push({ role: 'user', content: text });
      setStatus('경로를 찾는 중…'); showTyping('경로 찾는 중');
      var pPromise = runRouteFromText(pr.from + '에서 ' + pr.to + '까지');
      var replyR = await actionReply({ kind: 'route', promise: pPromise });
      finishWithReply(replyR, { intent: 'route', command: text }, null);
      return true;
    }
    /* 네이버 탭: 동사 없이 검색어만 적어도 네이버 검색 준비 */
    if (v === 'naver') {
      if (/네이버/i.test(text)) return false;
      if (/[?？]$/.test(text) && !/(검색|찾아|알려)/.test(text)) return false;
      if (isOtherTopicQ(text) && !/(검색|찾아)/.test(text)) return false;
      var pk = parseNaverQuery(text, 'naver');
      if (!pk.kw) return false;
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return true; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text); state.history.push({ role: 'user', content: text });
      setSearchPanel(text, 'naver');
      finishWithReply('네! 네이버에서 ‘' + pk.kw + '’ 검색을 준비했어요. 위 화면의 초록 [네이버 열기] 버튼을 누르면 바로 열려요.', { intent: 'naver', command: text }, null);
      return true;
    }
    /* 유튜브 탭: 재생 동사 없이 제목만 적어도 바로 검색·재생 */
    if (v === 'youtube') {
      if (isOtherTopicQ(text) && !/(틀어|재생|노래|영상|들려|듣|찾아)/.test(text)) return false;
      if (/(cctv|씨씨티브이|네이버|요금표|표준\s*요금|까지|본\s*앱|전화|문자|카메라|사진|지도|경로|관제|멀티|분할|볼륨|소리|화면|지워|관리자)/i.test(text)) return false;
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      if (state.busy) { addBubble('sys', '레키가 아직 답하고 있어요'); return true; }
      state.contSilent = 0; state.busy = true; state.thinking = true; state.turns++;
      noteActivity(); updateAuto(); updateRekki();
      addBubble('user', text); state.history.push({ role: 'user', content: text });
      setStatus('레키가 생각 중…'); showTyping('유튜브에서 찾는 중');
      var ytSrc = '유튜브에서 ' + text + ' 틀어줘';
      openView('youtube', { query: ytSrc, raw: text });
      var yr = await actionReply({ kind: 'youtube', q: ytState.q || '', promise: state.ytPromise || null });
      finishWithReply(yr, { intent: 'youtube', command: ytState.kw || text }, null);
      return true;
    }
    return false;
  }

  /* ── ⑥ 외국인 음성 자동 감지 토글(한국어 고정 ↔ 🌍 다국어 자동) ── */
  function syncLangBtn() {
    var b = $('#langBtn'); if (!b) return;
    b.classList.toggle('on', !!state.langAuto);
    b.setAttribute('aria-pressed', state.langAuto ? 'true' : 'false');
    b.textContent = state.langAuto ? '🌍 자동' : '한국어';
    b.setAttribute('aria-label', state.langAuto ? '음성 인식 언어: 다국어 자동 (눌러서 한국어 고정)' : '음성 인식 언어: 한국어 고정 (눌러서 다국어 자동)');
    try { window.__talkLang = state.langAuto ? 'auto' : 'ko'; } catch (eLb0) {}
  }
  function setLangAuto(on) {
    state.langAuto = !!on;
    try { localStorage.setItem('rk_talk_lang_auto_v1', state.langAuto ? '1' : '0'); } catch (eLb1) {}
    syncLangBtn();
    setStatus(state.langAuto ? '🌍 다국어 자동 인식 · 아무 언어로나 말해 보세요' : '준비됐어요 · 말씀해 보세요');
  }
  function initLangToggle() {
    var b = $('#langBtn');
    try { state.langAuto = localStorage.getItem('rk_talk_lang_auto_v1') === '1'; } catch (eLb2) {}
    if (b) b.addEventListener('click', function (e) { e.preventDefault(); setLangAuto(!state.langAuto); });
    syncLangBtn();
  }
  function matchLangCmd(text) {
    var t = String(text || '').replace(/\s+/g, '');
    if (/(다국어|외국어|영어로|자동감지|자동인식)/.test(t) && /(켜|자동|인식|모드|로|해)/.test(t)) {
      if (/(꺼|끄|해제|정지)/.test(t)) return { auto: false };
      return { auto: true };
    }
    if (/(한국어|한글)(로|만)?\s*(고정|인식|듣|모드|변경|바꿔|돌려)/.test(t)) return { auto: false };
    return null;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v805 (P0) — 고객용 메뉴 직통 패널: 구난동의서 [별지 제15호서식] · 요금 계산기 · 빠른 안내
     · talk.html 안에서 0.1초에 열린다 · 무거운 index.html iframe 경유 0 · "본 앱에서 찾지 못했어요" 0
     · 구난동의서는 기존 [별지 제15호서식] 양식(오션 블루 헤더 · 5항목 · 업체 정보 · 요금 내역 · 동의 문구 · 서명)
     ══════════════════════════════════════════════════════════════════════════ */
  var qdEl = null, qdKind = '';
  /* v807c — 공용 양식 개인·사업자 실정보 전면 제거: 업체 정보 자리는 가상 예시(향후 등록 업체 정보가 자동 주입될 자리) */
  var QD_BIZ = { name: '○○렉카', ceo: '홍길동', no: '000-00-00000', tel: '010-0000-0000', addr: '○○시 ○○구 ○○로 00' };
  var DS_BIZ_EG_LINE = '예: ○○렉카 · 대표 홍길동 · 사업자등록번호 000-00-00000 · 연락처 010-0000-0000';
  var DS_BIZ_EG_ADDR = '주소: ○○시 ○○구 ○○로 00';
  /* 국가법령정보센터(law.go.kr · 현행 시행규칙 2026.6.30 시행)에서 확인한 근거 법조항 */
  var DS_LAW_FEE = '근거 법령: 「화물자동차 운수사업법」 제5조제1항 · 같은 법 시행규칙 제15조제1항·제2항제2호(운임·요금 신고, 구난장비 사용료 포함) · 제21조제5호·제6호(부당 운임 금지·환급)';
  var DS_LAW_CONSENT = '근거 법령: 「화물자동차 운수사업법」 제11조제1항·제12조제2항 · 같은 법 시행규칙 제21조제20호·제21호 · 제22조제4호·제5호 · [별지 제15호서식](사전 구난동의)';
  var QD_CONSENT_TEXT = '상기인은 위 차량의 구난을 위해 위 업체에서 구난하는 것에 동의하며, 현장 여건(특수작업·장비·대기·적재물 수습 등)에 따라 국토교통부 표준요금 외에 추가적인 요금이 발생될 수 있음을 안내받았고, 이 추가 요금에 대해 동의합니다.';
  var QD_CONSENT_NOTE = '※ 차량 소유자·운전자가 사망·중상·119 병원 이송·현장 이탈 등으로 의사를 표현할 수 없는 경우에는 안내와 구난동의를 생략할 수 있으며, 현장 사진·경찰/119 확인 기록을 남깁니다.';
  var qdState = { sigInk: false, drawing: false, last: null, lastPng: '' };

  /* v807g ③ — 일반 고객용 [본 앱 새 창에서 열기] 완전 제거(관리자 4984 전용 본 앱으로 새는 구멍 0)
     · talk.html 안 기능(만능 카메라·표준 요금표·2단계 빠른 등록)은 바로 직통
     · 아직 미연결 항목은 “오픈 준비 중 · 곧 톡방 안에서 바로 열려요” 안내 + [닫기]로 안전 마감 */
  var QUICK_SOON_TXT = '오픈 준비 중 · 곧 톡방 안에서 바로 열려요';
  var QUICK_INFO = {
    docs: { t: '만능 문서·동의서', d: '현장에서 바로 쓰는 서류를 골라 주세요.', btns: [['구난동의서 열기', 'consent'], ['요금 계산기 열기', 'fee'], ['표준 요금표 보기', 'feeview']] },
    box: { t: '만능 문서함(서류함)', d: '현장에서 바로 쓰는 서류를 골라 주세요.', btns: [['구난동의서 열기', 'consent'], ['요금 계산기 열기', 'fee'], ['표준 요금표 보기', 'feeview']] },
    reg: { t: '업체·고객 등록', d: '업체·고객·물류회사를 10초 입력으로 접수하고 사장님 1터치 승인으로 연결해요.', btns: [['업체·고객 등록 열기', 'reg']] },
    carreg: { t: '내 차 등록', d: '내 차 등록은 오픈 준비 중이에요. 지금은 요금 계산기로 바로 견적을 내 볼 수 있어요.', soon: true, btns: [['요금 계산기 열기', 'fee']] },
    carinfo: { t: '내 차 정보', d: '내 차 정보는 오픈 준비 중이에요. 지금은 요금 계산기로 바로 견적을 내 볼 수 있어요.', soon: true, btns: [['요금 계산기 열기', 'fee']] },
    grp: { t: '가족·모임방', d: '가족·모임방은 준비하고 있어요.', soon: true, btns: [] },
    card: { t: '명함 저장', d: '명함을 찍으면 이름·전화·이메일을 읽어 저장해요.', btns: [['만능 카메라로 명함 찍기', 'cam']] },
    call: { t: '전화·비상콜', d: '고객센터 1599-4984 · 긴급 상황이면 119.', btns: [['1599-4984 전화 걸기', 'tel:15994984'], ['119 전화 걸기', 'tel:119']] },
    sos: { t: '긴급 비상콜', d: '지금 긴급 상황이면 바로 전화해 주세요.', btns: [['1599-4984 전화 걸기', 'tel:15994984'], ['119 전화 걸기', 'tel:119']] },
    promo: { t: '광고·제휴 안내', d: '렉카연대 광고·제휴 문의는 1599-4984로 연락해 주세요.', btns: [['1599-4984 전화 걸기', 'tel:15994984']] },
    radio: { t: '라디오·음악', d: '유튜브에서 음악·라디오를 바로 틀어 드려요.', btns: [['유튜브 열기', 'youtube']] },
    'fn:rkMsgOpen': { t: '레키 메신저', d: '레키 메신저는 준비하고 있어요.', soon: true, btns: [] },
    mainapp: { t: '본 앱', d: '본 앱은 사장님 전용 화면이에요. 고객은 톡방 안에서 바로 쓸 수 있어요.', soon: true, btns: [] },
    karaoke: { t: '레키 노래방', d: '노래방 무대 오픈 준비 중이에요. 곧 톡방 안에서 바로 열려요.', soon: false, btns: [] },
    'fn:rkShortsOpen': { t: '레키 숏폼', d: '짧은 현장 영상을 유튜브에서 바로 볼 수 있어요.', btns: [['유튜브 열기', 'youtube']] }
  };
  function quickPanelIsOpen() { return !!(qdEl && !qdEl.hidden); }
  function ensureQuickDom() {
    if (qdEl) return;
    qdEl = document.createElement('div');
    qdEl.className = 'tr-qd'; qdEl.id = 'talkQuick'; qdEl.hidden = true;
    qdEl.innerHTML = '<div class="tr-qd-bd" data-qdx="1" aria-hidden="true"></div><div class="tr-qd-card" id="qdCard" role="dialog" aria-modal="true" aria-label="빠른 메뉴"></div>';
    (document.getElementById('talkRoot') || document.body).appendChild(qdEl);
    qdEl.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-qdx]')) { closeQuickPanels(); return; }
      var a = t.closest('[data-qdact]');
      if (a) { qdAction(a.getAttribute('data-qdact')); return; }
      if (t.closest('#cnSignClear')) { clearConsentSign(); return; }
      if (t.closest('#consentPngBtn')) { consentPngOpen(); return; }
      if (t.closest('#feeCalcToConsent')) { feeCalcToConsent(); return; }
    });
  }
  function qdShow(kind) {
    ensureQuickDom();
    qdKind = kind;
    qdEl.hidden = false;
    try { window.__talkQuick = kind; } catch (eQd0) {}
    try { syncHistory(); } catch (eQd1) {}
  }
  function closeQuickPanels(silent) {
    if (!quickPanelIsOpen()) return;
    qdEl.hidden = true; qdKind = '';
    try { window.__talkQuick = ''; } catch (eQd2) {}
    if (!silent) try { syncHistory(); } catch (eQd3) {}
  }
  function qdAction(k) {
    k = String(k || '');
    if (k === 'consent') { openConsentPanel(); return; }
    if (k === 'fee') { openFeeCalcPanel(); return; }
    if (k === 'feeview') { closeQuickPanels(true); openView('fee', { raw: '' }); return; }
    if (k === 'cam') { closeQuickPanels(true); openTalkCam(); return; }
    if (k === 'youtube') { closeQuickPanels(true); openView('youtube', { raw: '' }); return; }
    if (k === 'reg') { closeQuickPanels(true); openSignup('customer'); return; }
    /* v807g ③ — «본 앱 새 창에서 열기»는 관리자(4984) 잠금 해제 상태에서만 허용(일반 고객 누출 0) */
    if (k === 'openapp') { if (!state.adminUnlocked) return; try { window.open('./index.html?app=1', '_blank', 'noopener'); } catch (eQa0) {} try { window.__talkOpenApp = (window.__talkOpenApp || 0) + 1; } catch (eQa1) {} return; }
    if (k.indexOf('tel:') === 0) { try { window.location.href = k; } catch (eQa2) {} return; }
  }

  /* ── v806: v805 직통 패널(구난동의서·요금 계산기)은 3장 컬러 서류 세트(표준 요금표 가운데 장)로 통합됐다 ── */
  var FEE_SEC_NAME = ['2.5톤 미만', '2.5~4톤', '4~8톤 · 5톤 공차', '8~12톤 · 5톤 적재', '12톤 이상 · 트레일러'];
  function feeBaseFor(km, secIdx) { return dsTowFor(km, secIdx).total; }
  function feeCalcRead() { var c = dsCalc(); return { km: ds.km, sec: ds.seg + 1, base: c.tow.base, pct: c.pctSum, sur: c.surAmt, total: c.total }; }
  function openFeeCalcPanel() { return openDocSet('fee'); }
  function feeCalcToConsent() { return openDocSet('invoice'); }

  /* ── v806: 구난동의서 [별지 제15호서식]은 3장 컬러 서류 세트 왼쪽 장으로 통합 (법정 문구 100% 유지 · 오션 블루 헤더 + 4색 태그 · 서명 · PNG) ── */
  function qdPad2(n) { return (n < 10 ? '0' : '') + n; }
  function qdNowStamp() { return dsStamp(); }
  function qdVal(id) { return dsVal(id); }
  function openConsentPanel() { return openDocSet('consent'); }
  function consentCanvasDraw() { return dsConsentCanvas(dsCalc()); }
  function consentPngOpen() { dsPreview('consent'); return true; }

  /* ── 빠른 안내 시트(나머지 고객용 gate/fn) ── */
  function openQuickSheet(key, name) {
    ensureQuickDom();
    var info = QUICK_INFO[key] || { t: name || '빠른 메뉴', d: '이 메뉴는 준비하고 있어요.', btns: [], soon: true };
    var card = document.getElementById('qdCard');
    if (!card) return false;
    var bhtml = (info.btns || []).filter(function (b) { return b && b[1] !== 'openapp'; }).map(function (b) {
      var act = b[1];
      if (act.indexOf('tel:') === 0) return '<a class="tr-qd-go" href="' + act + '">' + esc(b[0]) + '</a>';
      return '<button type="button" class="tr-qd-go" data-qdact="' + act + '">' + esc(b[0]) + '</button>';
    }).join('');
    card.innerHTML = '<div class="tr-qd-hd"><b>' + esc(info.t) + '</b><span>렉카연대 24시</span><button type="button" class="tr-qd-x" data-qdx="1" aria-label="닫기">✕</button></div>'
      + '<div class="tr-qd-body"><p class="tr-qd-desc">' + esc(info.d) + '</p>'
      + (info.soon ? '<p class="tr-qd-soon">' + esc(QUICK_SOON_TXT) + '</p>' : '')
      + '<p class="tr-qd-tel">고객센터 <b>1599-4984</b> · 24시간</p></div>'
      + '<div class="tr-qd-ft tr-qd-btns">' + bhtml
      + '<button type="button" class="tr-qd-ghost" data-qdx="1">닫기</button></div>';
    qdShow('quick:' + key);
    try { window.__talkQuickKey = key; } catch (eQk0) {}
    try { console.log('[talk] quick gate ' + key); } catch (eQk1) {}
    return true;
  }

  /* 고객용 gate/fn/calc/box/docscan/tv → talk.html 직통 라우터 (adm:* 는 관리자 본 앱 그대로) */
  function openDirectAction(act, name) {
    act = String(act || '');
    var key = '';
    if (act.indexOf('gate:') === 0) key = act.slice(5);
    else if (act.indexOf('fn:') === 0) key = 'fn:' + act.slice(3);
    else if (act.indexOf('tv:') === 0) key = 'tv:' + act.slice(3);
    else if (act === 'calc') key = 'calc';
    else if (act === 'box') key = 'box';
    else if (act === 'docscan') key = 'docscan';
    else return false;
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    if (key === 'cam') return openTalkCam();
    if (key === 'consent') return openConsentPanel();
    if (key === 'fee' || key === 'calc') return openFeeCalcPanel();
    if (key === 'docs' || key === 'box') return openQuickSheet('docs', name);
    if (key === 'cctv') { openView('cctv', { raw: '' }); openGenuineCctv(''); return true; }
    if (key === 'now') { return openGoNow({}); }   /* v811 — «내 위치» 버튼 → 바로출동 풀스크린(위치기반 CCTV 관제) */
    if (key === 'life') { openView('naver', { query: '네이버에서 날씨 검색해 줘', raw: '날씨' }); return true; }
    if (key === 'faq') return openGuide();
    if (key === 'talk') {
      closeGlassPanel(true);
      /* v807g ① — 「레키와 대화」 = 레키와 일상대화: 상단 개방형 무대를 열고 바로 듣기 시작 */
      try { openView('daily', { raw: '' }); } catch (eDaV) {}
      if (!state.continuous) setContinuous(true);
      else setTimeout(function () { try { if (!state.rec && !state.busy && !state.speaking) startRec(); } catch (eDa0) {} }, 120);
      setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '말로 다 한다 · 말해 보세요');
      return true;
    }
    if (key === 'obs' || key === 'fn:rkPublicOpen') { openPublicBoard(key === 'obs' && name && /4\s*\+\s*1|4종/.test(String(name))); return true; }
    /* v809 — 정품(index.html) 모듈 직통 지연 로딩 */
    if (key === 'fn:rkMsgOpen') { openTalkBundle('messenger'); return true; }
    if (key === 'onelink' || key === 'fn:rkOlOpen') { return openOnelink('cust'); }
    if (key === 'driver' || key === 'fn:rkOlDriver') { return openOnelink('drv'); }
    if (key === 'nc' || key === 'fn:rkNcOpen') { return openOnelink('nc'); }
    if (key === 'cctvroom' || key === 'fn:rkCctvOpen') { return openGenuineCctv(''); }
    if (key === 'cctvarch') { return openGenuineCctv('arch'); }
    if (key === 'cctvmap') { return openGenuineCctv('map'); }
    /* v807 — 남은 5묶음은 누를 때만 동적 로드(첫 화면 부팅 부담 0) */
    if (key === 'fn:rkTrOpen') { openTalkBundle('life', 'tr'); return true; }
    if (key === 'docscan') { openTalkBundle('docscan'); return true; }
    if (key === 'fn:rkKaraokeOpen') { openTalkBundle('karaoke'); return true; }
    if (key === 'fn:rkShortsOpen') { openTalkBundle('tv', 'shorts'); return true; }
    if (key === 'radio') { openTalkBundle('tv', 'radio'); return true; }
    if (key === 'fn:rkLifeOpen') { openTalkBundle('life'); return true; }
    if (key === 'grp') { openTalkBundle('room'); return true; }   /* v809 — 가족·모임방 정품(m76033) 직통 지연 로드 */
    /* v807 — 고객·업체·물류회사 2단계 빠른 등록(10초 입력 → 승인 대기 → 관리자 1터치 승인) */
    if (key === 'reg') { openSignup('shop'); return true; }
    /* v813 — 내 차 등록/내 차 정보 · 전화·비상콜 → 실제 가입 절차·단축번호 시트로 직통 */
    if (key === 'carreg') { openSignup('customer', {}); return true; }
    if (key === 'carinfo') { openSignup('customer', { info: true }); return true; }
    if (key === 'call' || key === 'sos') { openSpeedDial(key === 'sos'); return true; }
    if (key === 'search') { openView('naver', { query: '네이버에서 주변 정비소 검색해 줘', raw: '업체 검색' }); return true; }
    if (key.indexOf('tv:') === 0) { openTalkBundle('tv', 'live'); return true; }
    return openQuickSheet(key, name);
  }


  /* ══════════════════════════════════════════════════════════════════════════
     v806 — 3장 컬러 서류 원스톱 세트
       ← 구난동의서 [별지 제15호서식]  ↔  2페이지 인터랙티브 표준 요금표  ↔  컬러 표준요금 계산서 →
     · talk.html 직통 뷰(data-view="docset") · iframe 0 · 입력값·선택·차량번호/차종·총액 3장 실시간 1:1 동기화
     · 공식 요금표(국토교통부 「구난형 특수자동차 운임·요금표」 원본 이미지 1원 단위 전수 대조) 100%
     · 4색 카테고리: 🔵 견인 운임(단일) · 🟠 크레인·윈치·돌리 · 🟢 하체·보관 · 🔴 할증 · 🟣 추가 실비
     · 스마트 자동 별첨: 1차 자동 맞춤(word-break:keep-all + 글씨 미세 축소 하한 10.5px) →
       7줄 이상·영수증 첨부·하한 초과 시에만 2장째 [별첨] 자동 생성
     · 현장 볼륨 타건음(Web Audio · 기본 ON · 🤫 쉿/음악 재생 중 자동 무음 · 1터치 토글)
     ══════════════════════════════════════════════════════════════════════════ */
  var DS_BIZ = QD_BIZ;   /* v807c — 실정보 제거 · 공급자 자리는 가상 예시(DS_BIZ_EG_LINE/DS_BIZ_EG_ADDR)로만 표기 */
  var DS_SEGS = [
    { n: 1, label: '1구간', cap: '2.5톤 미만' },
    { n: 2, label: '2구간', cap: '2.5~4톤' },
    { n: 3, label: '3구간', cap: '4~8톤' },
    { n: 4, label: '4구간', cap: '8~12톤' },
    { n: 5, label: '5구간', cap: '12톤 이상' }
  ];
  var DS_KMS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
  /* 원본 공식 요금표 이미지(2026-12-19 23:01 접수) — 1원 단위 전수 대조 완료 */
  var DS_TOW = [
    [72200, 100300, 128000, 154400, 174500],
    [84000, 117000, 154600, 188300, 216200],
    [95600, 133800, 171300, 209600, 242500],
    [107400, 150500, 191500, 235300, 274100],
    [119100, 167200, 211600, 261000, 305700],
    [130900, 184000, 228700, 282800, 332600],
    [142700, 200700, 250000, 310000, 366000],
    [154400, 217500, 271200, 337100, 399400],
    [166200, 234200, 287600, 357900, 425100],
    [177900, 250900, 311500, 388500, 462600],
    [189700, 267700, 324400, 405000, 482900],
    [201500, 284300, 347200, 434000, 518700],
    [213200, 301000, 366600, 458800, 549200],
    [225000, 317800, 384400, 481500, 577200],
    [236700, 334500, 407200, 510600, 613000],
    [245000, 351200, 420500, 527600, 633900],
    [256600, 368000, 443300, 556700, 669700],
    [266400, 384700, 457400, 574600, 691800],
    [277800, 401500, 480500, 604200, 728200]
  ];
  var DS_TOW_INC = [23500, 33500, 39200, 50000, 61500];   /* 100km 초과 10km마다 가산 */
  var DS_CRANE = [163200, 243600, 374400, 528000, 804800];      /* 구난장비(크레인) 기본 4시간 */
  var DS_CRANE_OT = [40800, 60900, 93600, 132000, 201200];      /* 크레인 초과 매 1시간 */
  var DS_WINCH = [65300, 97400, 149800, 211200, 321900];        /* 윈치(크레인의 40%) */
  var DS_DOLLY = 77000;                                          /* 견인장비(돌리) 1회 */
  var DS_BODY = [36800, 47700, 66100, 80600, 104000];           /* 하체작업비 */
  var DS_STORE = [41600, 55500, 69400, 97100, 124800];          /* 보관료 1일당 (72시간 이상) */
  var DS_STORE_CAP = 500000;                                     /* 1회 보관료 총액 상한 */
  var DS_SURS = [
    { k: 'wx', label: '기상특보', short: '기상특보', pct: 30, kind: 'pct' },
    { k: 'night', label: '야간(20:00~06:00)', short: '야간', pct: 30, kind: 'pct' },
    { k: 'holi', label: '휴일·법정공휴일', short: '휴일', pct: 30, kind: 'pct' },
    { k: 'special', label: '특수용도형화물차', short: '특수용도형', pct: 30, kind: 'pct' },
    { k: 'hwy', label: '고속도로 본선', short: '고속도로 본선', pct: 10, kind: 'pct' },
    { k: 'turn', label: '회차비(하체+10km 운임 50%)', short: '회차비', pct: 0, kind: 'turn' },
    { k: 'haz', label: '위험물 100%', short: '위험물', pct: 100, kind: 'haz' },
    { k: 'exp', label: '화약류 200%', short: '화약류', pct: 200, kind: 'haz' },
    { k: 'rad', label: '방사선 물질 300%', short: '방사선', pct: 300, kind: 'haz' }
  ];
  var DS_EXTRAS = [
    { cat: 'special', label: '특수장비', ph: '예: 에어백' },
    { cat: 'cargo', label: '적재물·하역', ph: '예: 하역' },
    { cat: 'manpower', label: '인력 투입', ph: '예: 인력 2명' },
    { cat: 'etc', label: '기타 실비', ph: '예: 깔깔이·삽·도선료·통행료' }
  ];
  var DS_BODY_CHIPS = ['액슬샤프트', '쪼인트 탈착', '에어 챔버', '에어 단도리', '기타 작업'];   /* v808 — 하체작업 체크 시에만 펼쳐지는 1줄 세부 칩 */
  var DS_FT = '"Pretendard","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var DS_EXTRA_SEQ = 1;

  var ds = {
    built: false, page: 1, feeTab: 1,
    carNo: '', carType: '', owner: '', place: '', truck: '', when: '',
    /* v807d — 공식 11쪽 표준계산서 추가 입력칸(접기 패널 · 비우면 기본값) */
    insCo: '', insNo: '', towDate: '', ownerTel: '', worker: '', towFrom: '', via: '', towTo: '', towStart: '', towEnd: '',
    weight: '', bodyMemo: '', safetyMemo: '', craneState: '', winchMemo: '', dollyType: '', storeIn: '',
    seg: 0, km: 0, towOn: false,
    crane: { on: false, qty: 1 }, craneOt: { on: false, qty: 1 }, winch: { on: false, qty: 1 }, dolly: { on: false, qty: 1 },
    bodyOn: false, store: { on: false, days: 1 },
    safetyOn: false, safetyFlame: false,   /* v807d — 안전조치비 15,000원 / 불꽃신호기 +15,000원 */
    sur: {}, extras: [], note: '',
    sndOn: true, guideSeen: false,
    attach: false, attachReasons: [], fitInv: null, fitCons: null,
    lastExport: null, sigInit: false
  };
  var dsEls = null, dsPlatePending = false, dsLogoImg = null, dsLogoReady = false, dsLogoP = null;
  var dsSw = { x: 0, y: 0, ok: false };

  function dsVal(id) { var e = document.getElementById(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
  function cvMoney(n) { try { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); } catch (e) { return String(Math.round(Number(n) || 0)); } }
  function dsPad2(n) { return (n < 10 ? '0' : '') + n; }
  function dsStamp() { var d = new Date(); return d.getFullYear() + '.' + dsPad2(d.getMonth() + 1) + '.' + dsPad2(d.getDate()) + ' ' + dsPad2(d.getHours()) + ':' + dsPad2(d.getMinutes()); }
  function dsFileBase(prefix) {
    var d = new Date();
    return prefix + '_' + (String(ds.carNo || '').replace(/\s+/g, '') || '차량') + '_' + d.getFullYear() + dsPad2(d.getMonth() + 1) + dsPad2(d.getDate());
  }
  function dsExtraLabel(cat) {
    var m = { special: '특수장비', cargo: '적재물·하역', manpower: '인력 투입', etc: '기타 실비' };
    return m[cat] || '추가 실비';
  }
  function dsParseAmt(v) {
    var s = String(v == null ? '' : v).replace(/,/g, '').replace(/\s+/g, '');
    var man = /만/.test(s);
    s = s.replace(/[^0-9.]/g, '');
    var n = parseFloat(s) || 0;
    if (man) n *= 10000;
    return Math.max(0, Math.round(n));
  }

  /* ── 거리 올림 공식 ─────────────────────────────────────────────────────
     ≤100km : 무조건 5km 단위 올림 (≤10 → 10, 11~15 → 15, 16~20 → 20, 21~25 → 25 …)
     >100km : 100km 요금 + ceil((거리-100)/10) × 구간별 10km당 가산 (무조건 10km 단위 올림) */
  function dsTowFor(km, seg) {
    km = Number(km) || 0; seg = Math.max(0, Math.min(4, Number(seg) || 0));
    if (km <= 0) return { base: 0, incAmt: 0, units: 0, total: 0, rounded: 0, row: -1 };
    if (km <= 100) {
      var rk = Math.max(10, Math.ceil(km / 5) * 5); if (rk > 100) rk = 100;
      var r = Math.round(rk / 5) - 2; if (r < 0) r = 0; if (r > 18) r = 18;
      var b = DS_TOW[r][seg];
      return { base: b, incAmt: 0, units: 0, total: b, rounded: rk, row: r };
    }
    var units = Math.ceil((km - 100) / 10); if (units < 1) units = 1;
    var top = DS_TOW[18][seg], inc = DS_TOW_INC[seg] * units;
    return { base: top, incAmt: inc, units: units, total: top + inc, rounded: 100 + units * 10, row: 19 };
  }

  function dsCalc() {
    var seg = Math.max(0, Math.min(4, ds.seg | 0));
    var sg = DS_SEGS[seg];
    var c = { seg: seg, segLabel: sg.label + ' · ' + sg.cap };
    var tow = { on: !!ds.towOn && Number(ds.km) > 0, km: Number(ds.km) || 0, rounded: 0, base: 0, incAmt: 0, units: 0, amount: 0, row: -1 };
    if (tow.on) { var t = dsTowFor(tow.km, seg); tow.rounded = t.rounded; tow.base = t.base; tow.incAmt = t.incAmt; tow.units = t.units; tow.amount = t.total; tow.row = t.row; }
    c.tow = tow;
    c.body = { on: !!ds.bodyOn, unit: DS_BODY[seg], amount: ds.bodyOn ? DS_BODY[seg] : 0 };
    c.turn = { on: !!ds.sur.turn, amount: ds.sur.turn ? Math.round((c.body.amount + DS_TOW[0][seg]) * 0.5) : 0 };
    function qv(o) { var q = Number(o && o.qty) || 1; if (q < 1) q = 1; if (q > 99) q = 99; return q; }
    var cq = qv(ds.crane), oq = qv(ds.craneOt), wq = qv(ds.winch), dq = qv(ds.dolly);
    c.crane = { on: !!ds.crane.on, qty: cq, unit: DS_CRANE[seg], amount: ds.crane.on ? DS_CRANE[seg] * cq : 0 };
    c.craneOt = { on: !!ds.craneOt.on, qty: oq, unit: DS_CRANE_OT[seg], amount: ds.craneOt.on ? DS_CRANE_OT[seg] * oq : 0 };
    c.winch = { on: !!ds.winch.on, qty: wq, unit: DS_WINCH[seg], amount: ds.winch.on ? DS_WINCH[seg] * wq : 0 };
    c.dolly = { on: !!ds.dolly.on, qty: dq, unit: DS_DOLLY, amount: ds.dolly.on ? DS_DOLLY * dq : 0 };
    var days = Number(ds.store.days) || 1; if (days < 1) days = 1; if (days > 365) days = 365;
    var sraw = DS_STORE[seg] * days;
    c.store = { on: !!ds.store.on, days: days, unit: DS_STORE[seg], raw: sraw, amount: ds.store.on ? Math.min(sraw, DS_STORE_CAP) : 0, capped: !!ds.store.on && sraw > DS_STORE_CAP };
    c.surList = []; c.pctSum = 0;
    DS_SURS.forEach(function (s) {
      if (!ds.sur[s.k]) return;
      if (s.kind === 'pct' || s.kind === 'haz') { c.pctSum += s.pct; c.surList.push({ k: s.k, short: s.short, pct: s.pct }); }
    });
    c.surBase = c.tow.amount + c.body.amount;
    c.surAmt = Math.round(c.surBase * c.pctSum / 100);
    var ex = [];
    ds.extras.forEach(function (e) { ex.push({ id: e.id, cat: e.cat, name: e.name || '', amount: Math.max(0, Number(e.amount) || 0), receipt: e.receipt || '' }); });
    c.extras = ex;
    c.extrasTotal = ex.reduce(function (a, e) { return a + (e.amount || 0); }, 0);
    c.safety = { on: !!ds.safetyOn, flame: !!ds.safetyFlame, amount: ds.safetyOn ? (15000 + (ds.safetyFlame ? 15000 : 0)) : 0 };
    c.sub1 = c.surBase + c.surAmt + c.turn.amount + c.safety.amount;
    c.sub2 = c.crane.amount + c.craneOt.amount + c.winch.amount + c.dolly.amount + c.store.amount + c.extrasTotal;
    c.total = c.sub1 + c.sub2;
    return c;
  }

  function dsNoteLines() {
    var memo = String(ds.note || '').trim(); if (!memo) return 0;
    var n = 0; memo.split(/\n/).forEach(function (l) { n += Math.max(1, Math.ceil(Array.from(l).length / 32)); });
    return n;
  }
  function dsAttachInfo() {
    var extraRows = 0;
    ds.extras.forEach(function (e) { if (e.name || e.amount > 0 || e.receipt) extraRows++; });
    var memoLines = dsNoteLines();
    var receipts = ds.extras.filter(function (e) { return !!e.receipt; }).length;
    var lines = extraRows + memoLines;
    var reasons = [];
    if (lines >= 7) reasons.push('추가·특이사항 ' + lines + '줄');
    if (receipts > 0) reasons.push('영수증 ' + receipts + '장');
    return { lines: lines, extraRows: extraRows, memoLines: memoLines, receipts: receipts, attach: reasons.length > 0, reasons: reasons };
  }

  /* ── 내역 문구 ── */
  function dsKmText(c) {
    var t = c.tow; if (!t.on) return '—';
    if (t.km <= 100) return t.km + 'km' + (t.rounded !== t.km ? ' → ' + t.rounded + 'km 올림' : '');
    return t.km + 'km (100km + ' + t.units + '×10km)';
  }
  function dsTowDetail(c) {
    var s = DS_SEGS[c.seg], t = c.tow;
    if (!t.on) return '미선택';
    if (t.km <= 100) return s.label + '(' + s.cap + ') · ' + t.km + 'km' + (t.rounded !== t.km ? ' → ' + t.rounded + 'km 기준' : '') + ' · 기본요금';
    return s.label + '(' + s.cap + ') · ' + t.km + 'km = 100km ' + cvMoney(t.base) + '원 + 10km당 ' + cvMoney(DS_TOW_INC[c.seg]) + '원 × ' + t.units + '회';
  }
  function dsSummaryLines(c) {
    var L = [];
    if (c.tow.on) L.push('견인운임 · ' + c.segLabel + ' · ' + dsKmText(c) + ' — ' + won(c.tow.amount));
    if (c.body.on) L.push('하체작업비 — ' + won(c.body.amount));
    if (c.safety && c.safety.on) L.push('안전조치비' + (c.safety.flame ? '(불꽃신호기)' : '') + ' — ' + won(c.safety.amount));
    if (c.turn.on) L.push('회차비(하체+10km 운임 50%) — ' + won(c.turn.amount));
    if (c.surAmt > 0) L.push('할증료 ' + c.surList.map(function (q) { return q.short + ' ' + q.pct + '%'; }).join('·') + ' — ' + won(c.surAmt));
    if (c.crane.on) L.push('크레인(기본 4시간) × ' + c.crane.qty + ' — ' + won(c.crane.amount));
    if (c.craneOt.on) L.push('크레인 초과 × ' + c.craneOt.qty + '시간 — ' + won(c.craneOt.amount));
    if (c.winch.on) L.push('윈치(크레인의 40%) × ' + c.winch.qty + ' — ' + won(c.winch.amount));
    if (c.dolly.on) L.push('돌리 × ' + c.dolly.qty + '회 — ' + won(c.dolly.amount));
    if (c.store.on) L.push('보관료 ' + c.store.days + '일' + (c.store.capped ? ' (500,000원 상한)' : '') + ' — ' + won(c.store.amount));
    c.extras.forEach(function (e) { if (e.name || e.amount) L.push((e.name || dsExtraLabel(e.cat)) + ' — ' + won(e.amount) + (e.receipt ? ' (영수증 첨부)' : '')); });
    if (!L.length) L.push('요금표에서 금액 칸을 톡 눌러 선택하면 여기에 자동으로 들어와요.');
    return L;
  }

  /* ══ v807d — 공식 11쪽 표준요금 계산서 1:1 행 데이터 ═══════════════════════ */
  function dsInvWeight() {
    var w = String(ds.weight || '').trim();
    if (w) return w.replace(/[^0-9.]/g, '');
    var m = String(ds.carType || '').match(/(\d+(?:\.\d+)?)\s*톤/);
    return m ? m[1] : '';
  }
  function dsInvBodyMemo(c) { return String(ds.bodyMemo || '').trim() || (c.body.on ? '하체작업' : ''); }
  function dsInvSafetyMemo(c) { return String(ds.safetyMemo || '').trim() || (c.safety.on ? (c.safety.flame ? '불꽃신호기' : '안전조치') : ''); }
  function dsInvWinchMemo(c) { return String(ds.winchMemo || '').trim() || (c.winch.on ? '윈치 작업' : ''); }
  function dsInvExtrasDetail(c, att) {
    var xe = [];
    c.extras.forEach(function (e) { if (e.name || e.amount > 0 || e.receipt) xe.push(e); });
    if (!xe.length) return '';
    if (att && att.attach && xe.length > 2) {
      var head = xe.slice(0, 2).map(function (e) { return (e.name || dsExtraLabel(e.cat)) + ' ' + cvMoney(e.amount) + '원'; }).join(' · ');
      return head + ' … 외 ' + (xe.length - 2) + '건 ([별첨] 2장 참조)';
    }
    return xe.map(function (e) { return (e.name || dsExtraLabel(e.cat)) + ' ' + cvMoney(e.amount) + '원' + (e.receipt ? ' (영수증 첨부)' : ''); }).join(' · ');
  }
  function dsInvOpt(c) {
    var when = ds.towDate || ds.when || dsStamp();
    return {
      car: ds.carNo || '', carType: ds.carType || '', carName: ds.carType || '', kmText: dsKmText(c),
      truck: dsVal('cn-truck') || ds.truck || '', insCo: ds.insCo || '', insNo: ds.insNo || '', towDate: when,
      ownerTel: ds.ownerTel || '', worker: ds.worker || '', towFrom: ds.towFrom || ds.place || '',
      via: ds.via || '', towTo: ds.towTo || '', towStart: ds.towStart || '', towEnd: ds.towEnd || '',
      weight: dsInvWeight(), craneState: ds.craneState || '', storeIn: ds.storeIn || ds.when || dsStamp(),
      dollyType: ds.dollyType || ''
    };
  }
  function dsInvoiceRows(c, att) {
    var seg = DS_SEGS[c.seg];
    var wt = dsInvWeight();
    var kmTxt = c.tow.on ? String(c.tow.rounded || c.tow.km) : '';
    var when = ds.towDate || ds.when || dsStamp();
    var storeIn = ds.storeIn || ds.when || dsStamp();
    var g1 = [];
    g1.push({ cat: 'blue', name: '견인운임', nameLines: ['견인운임'],
      detail: '○ 피견인차 차량중량(공차상태) : ' + (wt ? wt + ' t' : '') + ' (구간 : ' + seg.label + ')\n○ 견인거리 : ' + (kmTxt ? kmTxt + ' km' : ''),
      amount: c.tow.amount, note: '' });
    g1.push({ cat: 'green', name: '하체작업비', nameLines: ['하체작업비'],
      detail: '○ 작업내용 : ' + dsInvBodyMemo(c), amount: c.body.amount, note: '' });
    g1.push({ cat: 'green', name: '안전조치비', nameLines: ['안전조치비'],
      detail: '○ 내용 : ' + dsInvSafetyMemo(c), amount: c.safety ? c.safety.amount : 0, note: '' });
    var surNames = c.surList.map(function (q) { return q.short; });
    if (c.turn.on) surNames.push('회차비');
    g1.push({ cat: 'red', name: '할증료', nameLines: ['할증료'],
      detail: '○ 할증 항목 : ' + surNames.join(' · ') + '\n○ 할증률 : ' + (c.pctSum ? c.pctSum + '%' : ''),
      amount: c.surAmt + c.turn.amount, note: '' });
    var g2 = [];
    var craneHrs = c.crane.on ? ((4 * c.crane.qty) + '시간' + (c.craneOt.on ? ' 외 초과 ' + c.craneOt.qty + '시간' : '')) : '';
    g2.push({ cat: 'orange', name: '구난장비사용료(기본 4시간)', nameLines: ['구난장비사용료', '(기본 4시간)'],
      detail: '○ 구난상태 : [전복, 전도, 추락]' + (ds.craneState ? ' → ' + ds.craneState : '') + '\n○ 사용시간 : ' + craneHrs,
      amount: c.crane.amount + c.craneOt.amount, note: '해당사항 체크' });
    g2.push({ cat: 'orange', name: '윈치사용료(구난장비사용료의 40%)', nameLines: ['윈치사용료', '(구난장비사용료의 40%)'],
      detail: '○ 작업내용 : ' + dsInvWinchMemo(c), amount: c.winch.amount, note: '' });
    g2.push({ cat: 'orange', name: '견인장비사용료(돌리)', nameLines: ['견인장비사용료', '(돌리)'],
      detail: '○ 적용기준 : [4륜, 전륜, 후륜, 전자브레이크]' + (ds.dollyType ? ' → ' + ds.dollyType : ''),
      amount: c.dolly.amount, note: '해당사항 체크' });
    g2.push({ cat: 'green', name: '보관료(일당)', nameLines: ['보관료', '(일당)'],
      detail: '○ 입고일시 : ' + storeIn + '\n○ 총 (' + (c.store.on ? c.store.days : '') + ')일간 보관' + (c.store.capped ? ' · 1회 최대 500,000원 상한' : ''),
      amount: c.store.amount, note: '' });
    g2.push({ cat: 'purple', name: '기타 신고요금', nameLines: ['기타 신고요금'],
      detail: dsInvExtrasDetail(c, att), amount: c.extrasTotal, note: '' });
    return {
      rows: [
        { group: '할증적용', tone: 'blue', items: g1, sub: { label: '소계 ①', amount: c.sub1 } },
        { group: '할증미적용', tone: 'orange', items: g2, sub: { label: '소계 ②', amount: c.sub2 } }
      ],
      total: c.total, sub1: c.sub1, sub2: c.sub2,
      info: { when: when, storeIn: storeIn, weight: wt, km: kmTxt }
    };
  }

  /* ── 타건음 (현장 볼륨 · Web Audio · 기본 ON · 🤫/음악 재생 중 자동 무음) ── */
  var dsSndCtx = null;
  function dsSoundAllowed() {
    if (!ds.sndOn) return false;
    if (state.shush) return false;
    try { if (typeof isMusicPlaying === 'function' && isMusicPlaying()) return false; } catch (e0) {}
    return true;
  }
  function dsClick(kind) {
    if (!dsSoundAllowed()) return false;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      if (!dsSndCtx) dsSndCtx = new AC();
      if (dsSndCtx.state === 'suspended') { try { dsSndCtx.resume(); } catch (e1) {} }
      var t = dsSndCtx.currentTime;
      if (kind === 'tak') {
        var o2 = dsSndCtx.createOscillator(), g2 = dsSndCtx.createGain();
        o2.type = 'square'; o2.frequency.setValueAtTime(1850 + Math.random() * 500, t);
        g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.17, t + 0.003); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
        o2.connect(g2); g2.connect(dsSndCtx.destination); o2.start(t); o2.stop(t + 0.046);
      } else {
        var o = dsSndCtx.createOscillator(), g = dsSndCtx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(1200, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.045);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.24, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        o.connect(g); g.connect(dsSndCtx.destination); o.start(t); o.stop(t + 0.075);
      }
      try { window.__talkDSSnd = (window.__talkDSSnd || 0) + 1; } catch (e2) {}
      return true;
    } catch (e) { return false; }
  }

  function dsToast(msg) {
    var t = document.getElementById('dsToast'); if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(dsToast._tm); dsToast._tm = setTimeout(function () { t.classList.remove('is-on'); }, 2200);
  }

  /* ══ DOM 빌드 ═════════════════════════════════════════════════════════ */
  function dsInitEls() {
    function g(id) { return document.getElementById(id); }
    dsEls = {
      wrap: g('dsWrap'), total: g('dsTotal'), close: g('dsClose'), carNo: g('dsCarNo'), carType: g('dsCarType'), plateBtn: g('dsPlateBtn'), sndBtn: g('dsSndBtn'),
      track: g('dsTrack'), consentScroll: g('dsConsentScroll'), consPaper: g('dsConsentPaper'), feeScroll: g('dsFeeScroll'), feeBody: g('dsFeeBody'),
      invoiceScroll: g('dsInvoiceScroll'), invPaper: g('dsInvoicePaper'), attachBar: g('dsAttachBar'), hint: g('dsHint'),
      actsDoc: g('dsActsDoc'), actsFee: g('dsActsFee'), prev: g('dsPrev'), prevBody: g('dsPrevBody'), prevTitle: g('dsPrevTitle'), prevSub: g('dsPrevSub'),
      sheet: g('dsSheet'), toast: g('dsToast'), km: g('dsKm'), feeTab1: g('dsFeeTab1'), feeTab2: g('dsFeeTab2'),
      consSum: g('dsConsentSum'), invSum: g('dsInvSum'), full: g('dsFull'), fullBody: g('dsFullBody'), fullSlot: g('dsFullSlot'),
      fullTitle: g('dsFullTitle'), fullSub: g('dsFullSub'), fullZoom: g('dsFullZoom'), fullX: g('dsFullX')
    };
    return dsEls;
  }
  function dsBuildFee() {
    var h = dsTowTableHtml() + dsFee2Html();
    if (dsEls && dsEls.feeBody) dsEls.feeBody.innerHTML = h;
  }
  function dsItemCard(key, name, sub) {
    return '<div class="ds-card" data-dsitem="' + key + '">'
      + '<button type="button" class="ds-cardmain" data-dstoggle="' + key + '"><i class="ds-ck">□</i><span class="ds-cn">' + name + ' <small>' + sub + '</small></span><b class="ds-cp" id="dsP_' + key + '">0원</b></button>'
      + '<div class="ds-qty"><button type="button" data-dsqty="' + key + ':-1" aria-label="' + name + ' 줄이기">−</button><span id="dsQ_' + key + '">1</span><button type="button" data-dsqty="' + key + ':1" aria-label="' + name + ' 늘리기">+</button><em id="dsU_' + key + '"></em></div></div>';
  }
  function dsTowTableHtml() {
    var h = '<div class="ds-fee-pane" data-dsepane="1">';
    /* v807f — 거리 막대바 1줄(깔끔한 둥근 테두리 박스 안): 거리 [-] [25] [+]  |  235,300원 · 금액을 막대바 안으로
       + 바로 아래 1터치 3칩: [□하체작업] [□특수용도형] [□회차비] (각각 1:1 양방향 동기화 · 360/412 무잘림) */
    h += '<div class="ds-kmbar"><span class="ds-kmlb">거리</span>'
      + '<button type="button" class="ds-kmstep ds-kmsym" data-dskm="-1" id="dsKmMinus" aria-label="5km 줄이기">−</button>'
      + '<input id="dsKm" class="ds-kmin" type="text" inputmode="numeric" placeholder="km" aria-label="견인 거리 km" autocomplete="off">'
      + '<button type="button" class="ds-kmstep ds-kmsym" data-dskm="1" id="dsKmPlus" aria-label="5km 늘리기">+</button>'
      /* v813d — + 버튼 오른쪽에 뜨던 얇은 세로 막대 «|»(ds-kmdiv) 제거 → 거리 컨트롤과 금액만 깔끔히 */
      + '<b class="ds-kmamt" id="dsKmAmt" aria-live="polite">0원</b></div>';
    h += '<div class="ds-kmchips" role="group" aria-label="1터치 요금 항목 — 하체작업·특수용도형·회차비">'
      + '<button type="button" class="ds-kmchip" id="dsBodyBtn" data-dsbody="1" aria-pressed="false" aria-label="하체작업비 (하체작업비 체크와 1:1 동기화)" title="하체작업비 — 하체작업비 체크와 1:1 동기화"><i class="ds-ck">□</i>하체작업</button>'
      + '<button type="button" class="ds-kmchip" id="dsSpecialBtn" data-dssur="special" aria-pressed="false" aria-label="특수용도형화물차 할증 (할증 박스와 1:1 동기화)" title="특수용도형화물차 할증 — 할증 박스와 1:1 동기화"><i class="ds-ck">□</i>특수용도형</button>'
      + '<button type="button" class="ds-kmchip" id="dsTurnBtn" data-dssur="turn" aria-pressed="false" aria-label="회차비 (할증 박스 회차비와 1:1 동기화)" title="회차비(하체+10km 운임 50%) — 할증 박스와 1:1 동기화"><i class="ds-ck">□</i>회차비</button>'
      + '</div>';
    /* v808 — 하체작업 체크 시에만 펼쳐지는 1줄 세부 칩(액슬샤프트·쪼인트 탈착·에어 챔버·에어 단도리·기타 작업 → 계산서 하체작업비 ○ 작업내용 자동 동기화) */
    h += '<div class="ds-bodychips" id="dsBodyChips" role="group" aria-label="하체작업 세부 작업내용" hidden>'
      + DS_BODY_CHIPS.map(function (lb) { return '<button type="button" class="ds-bodychip" data-dsbodychip="' + esc(lb) + '" aria-pressed="false"><i class="ds-ck">□</i>' + esc(lb) + '</button>'; }).join('')
      + '</div>';
    h += '<div class="ds-tblwrap"><table class="ds-tbl" id="dsTowTbl"><thead><tr><th class="ds-kmh">거리</th>';
    DS_SEGS.forEach(function (s, i) {
      h += '<th class="ds-segh" data-dsseg="' + i + '" role="button" tabindex="0"><i class="ds-ck">□</i><b>' + s.label + '</b><small>' + s.cap + '</small></th>';
    });
    h += '</tr></thead><tbody>';
    DS_KMS.forEach(function (km, r) {
      h += '<tr><th class="ds-kmh">' + km + 'km<small>까지</small></th>';
      for (var s = 0; s < 5; s++) {
        h += '<td class="ds-cell" data-dskmrow="' + r + '" data-dskm="' + km + '" data-dsseg="' + s + '" role="button" tabindex="0"><i class="ds-ck">□</i><b>' + cvMoney(DS_TOW[r][s]) + '</b></td>';
      }
      h += '</tr>';
    });
    h += '<tr class="ds-over-row"><th class="ds-kmh">100km 초과<small>10km마다 가산</small></th>';
    for (var s2 = 0; s2 < 5; s2++) {
      h += '<td class="ds-cell ds-over" data-dskm="101" data-dsover="1" data-dsseg="' + s2 + '" role="button" tabindex="0"><i class="ds-ck">□</i><b>+' + cvMoney(DS_TOW_INC[s2]) + '</b></td>';
    }
    h += '</tr></tbody></table></div>';
    h += '<div class="ds-pick" id="dsPickSum" aria-live="polite">할증적용 소계 ①: 0원</div>';
    h += '<div class="ds-bodyq"><button type="button" class="ds-q" data-dsbody="1" id="dsBodyQuick"><i class="ds-ck">□</i><span>하체작업비</span><b id="dsBodyQuickAmt">36,800원</b></button><span class="ds-bodyq-note">🟢 2페이지와 연계</span></div>';
    /* v807e — 할증 박스: 2 구난·실비 → 1 견인 이동(견인요금표 · 하체작업비 바로 아래) · 할증적용(소계 ①) 흐름 */
    h += '<section class="ds-cat ds-cat-red ds-surbox" id="dsSurBox"><h4 class="ds-surhd"><i class="ds-dot"></i>할증적용 · 소계 ①</h4>'
      + '<p class="ds-surdesc">견인운임 + 하체작업비 + 안전조치비 + 할증</p><div class="ds-chips">';
    DS_SURS.forEach(function (s) {
      h += '<button type="button" class="ds-chip red" data-dssur="' + s.k + '"><i class="ds-ck">□</i><span>' + s.label + '</span><em class="ds-camt" data-dssuramt="' + s.k + '"></em></button>';
    });
    h += '</div></section>';
    h += '<div class="ds-nextwrap"><button type="button" class="ds-nexttab" id="dsNextTab2">2 구난·실비 →</button></div>';
    h += '<p class="ds-official-note">※ 국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준</p><p class="ds-law center ds-fee-law" id="dsFeeLaw">' + esc(DS_LAW_FEE) + '</p>';
    h += '</div>';
    return h;
  }
  function dsFee2Html() {
    var h = '<div class="ds-fee-pane" data-dsepane="2" hidden>';
    /* v807e — 할증은 1 견인(할증적용)으로 이동 → 2 구난·실비는 할증 미적용 안내 1줄 */
    h += '<div class="ds-nosur" id="dsNoSur">구난·윈치·돌리·보관료·추가 실비는 할증 미적용(협의 영역)</div>';
    h += '<section class="ds-cat ds-cat-orange"><h4><i class="ds-dot"></i>크레인 · 윈치 · 돌리</h4>';
    h += dsItemCard('crane', '크레인', '구난장비 기본 4시간');
    h += dsItemCard('craneOt', '크레인 초과', '매 1시간마다 가산');
    h += dsItemCard('winch', '윈치', '크레인의 40%');
    h += dsItemCard('dolly', '돌리', '견인장비 · 1회 77,000원');
    h += '</section>';
    h += '<section class="ds-cat ds-cat-green"><h4><i class="ds-dot"></i>하체작업 · 보관료</h4>';
    h += '<div class="ds-card" id="dsBodyCard"><button type="button" class="ds-cardmain" data-dstoggle="body"><i class="ds-ck">□</i><span class="ds-cn">하체작업비 <small>톤급별 일률 · 1페이지와 연계</small></span><b class="ds-cp" id="dsP_body">36,800원</b></button></div>';
    h += '<div class="ds-card" id="dsSafetyCard"><button type="button" class="ds-cardmain" data-dstoggle="safety"><i class="ds-ck">□</i><span class="ds-cn">안전조치비 <small>15,000원 · 불꽃신호기 +15,000원</small></span><b class="ds-cp" id="dsP_safety">0원</b></button>'
      + '<div class="ds-qty"><button type="button" class="ds-sflame" id="dsSafetyFlame" data-dssafetyflame="1" aria-pressed="false"><i class="ds-ck">□</i><span>불꽃신호기 +15,000원</span></button></div></div>';
    h += '<div class="ds-card" id="dsStoreCard"><button type="button" class="ds-cardmain" data-dstoggle="store"><i class="ds-ck">□</i><span class="ds-cn">보관료 <small>72시간 이상 · 1일당 · 1회 최대 500,000원</small></span><b class="ds-cp" id="dsP_store">0원</b></button>'
      + '<div class="ds-qty"><button type="button" data-dsqty="store:-1" aria-label="보관일 줄이기">−</button><span id="dsQ_store">1일</span><button type="button" data-dsqty="store:1" aria-label="보관일 늘리기">+</button><em id="dsU_store"></em></div></div>';
    h += '</section>';
    h += '<section class="ds-cat ds-cat-purple"><h4><i class="ds-dot"></i>추가 실비</h4><div class="ds-xadds">';
    DS_EXTRAS.forEach(function (x) { h += '<button type="button" class="ds-xadd" data-dsxadd="' + x.cat + '">＋ ' + x.label + '</button>'; });
    h += '</div><div class="ds-xlist" id="dsXList"></div></section>';
    h += '<section class="ds-note"><h4>특이사항 메모</h4><textarea id="dsNote" rows="3" placeholder="예: 후방 추돌 · 핸들 잠김 윈치 작업 · 고객 요청 대기 30분" autocomplete="off"></textarea><div class="ds-notec" id="dsNoteCount">0줄 · 7줄 이상 또는 영수증 첨부 시 [별첨] 2장 자동</div></section>';
    h += '<p class="ds-official-note">※ 국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준</p><p class="ds-law center ds-fee-law" id="dsFeeLaw">' + esc(DS_LAW_FEE) + '</p>';
    h += '</div>';
    return h;
  }
  function dsConsentHtml(truck) {
    if (!ds.when) ds.when = dsStamp();
    var h = '';
    h += '<div class="ds-ph"><div class="ds-ph-l"><div><i>국토교통부 표준요금 기준 · 차량 구난</i><b>구 난 동 의 서</b></div></div>'
      + '<div class="ds-ph-r"><em>[별지 제15호서식]</em><small id="csWhen">' + esc(ds.when) + '</small></div></div>';
    h += '<div class="ds-tags4"><span class="t blue"><i></i>견인 운임</span><span class="t orange"><i></i>구난장비</span><span class="t green"><i></i>하체·보관</span><span class="t red"><i></i>할증</span><span class="t purple"><i></i>추가 실비</span></div>';
    h += '<table class="ds-cinfo"><tbody>'
      + '<tr><th>사고 차량 번호</th><td><input id="cn-car" class="ds-ci" data-dssync="carNo" type="text" placeholder="예: 12가3456" autocomplete="off"></td></tr>'
      + '<tr><th>차종</th><td><input id="cn-cartype" class="ds-ci" data-dssync="carType" type="text" placeholder="예: 5톤 윙" autocomplete="off"></td></tr>'
      + '<tr><th>차주(운전자) 성명</th><td><input id="cn-owner" class="ds-ci" type="text" placeholder="성명" autocomplete="off"></td></tr>'
      + '<tr><th>사고 장소</th><td><input id="cn-place" class="ds-ci" type="text" placeholder="사고 장소" autocomplete="off"></td></tr>'
      + '<tr><th>구난 일시</th><td><input id="cn-when" class="ds-ci" type="text" autocomplete="off" value="' + esc(ds.when) + '"></td></tr>'
      + '<tr><th>구난형 차량 번호</th><td><input id="cn-truck" class="ds-ci" type="text" placeholder="예: 82가0291" autocomplete="off" value="' + esc(truck || '') + '"></td></tr>'
      + '</tbody></table>';
    h += '<section class="ds-csec"><h4>구난 업체 정보</h4><p><span class="ds-eg" id="dsConsentBiz">' + esc(DS_BIZ_EG_LINE) + '<br>' + esc(DS_BIZ_EG_ADDR) + '</span></p></section>';
    h += '<section class="ds-csec"><h4>구난 요금 및 세부 내역 <span class="ds-csync">요금표와 실시간 자동 동기화</span></h4>'
      + '<div class="ds-cfeerow"><span>총 금액</span><input id="cs-total" class="ds-ctotal" type="text" readonly tabindex="-1" aria-label="구난 요금 총액"></div>'
      + '<textarea id="cs-fee" class="ds-cfee" rows="3" readonly tabindex="-1" aria-label="구난 요금 세부 내역"></textarea></section>';
    h += '<section class="ds-csec"><h4>동의 문구</h4><p class="ds-cagree">' + esc(QD_CONSENT_TEXT) + '</p><p class="ds-cnote">' + esc(QD_CONSENT_NOTE) + '</p></section>';
    /* v807f — 서명란을 톡 하면 큰 가로 서명 패드 모달 · 서명 지우기는 연분홍 바탕 + 부드러운 빨간 테두리(서명 없으면 연하게 비활성) */
    h += '<section class="ds-csec"><h4>차주(운전자) 서명 <span class="ds-csig-tip">탭하면 큰 서명 패드</span></h4><button type="button" class="ds-signwrap" id="cnSignWrap" aria-label="차주 서명란 — 탭하면 큰 가로 서명 패드가 열려요"><canvas id="cnSign" class="ds-sign" aria-hidden="true"></canvas><span class="ds-sigph" id="cnSignPh">탭해서 큰 서명 패드로 서명해 주세요</span></button><button type="button" class="ds-signclear is-off" id="cnSignClear" disabled aria-label="서명 지우기">서명 지우기</button></section>';
    /* v814 — 정품 현장 동의 녹음(assets/boot/m56854.js · consentRecToggle / #cs-rec-btn / #cs-said 받아쓰기 / ▶ 재생 / 파일 저장·공유 / PNG 완료 시각) 복원 */
    h += '<section class="ds-csec ds-rec" id="dsConsentRec"><h4>현장 동의 녹음 <span class="ds-csync">구두 동의 · 차주 목소리</span></h4>'
      + '<p class="ds-rec-guide" id="cs-rec-guide">차량번호 · 협의비용(합의 금액) · 목적지를 함께 말씀해 주세요</p>'
      + '<button type="button" class="ds-rec-btn" id="cs-rec-btn" onclick="consentRecToggle()">🎙 현장 동의 녹음 시작</button>'
      + '<div class="ds-rec-live" id="cs-rec-live" aria-live="polite"></div>'
      + '<audio class="ds-rec-audio" id="cs-rec-audio" controls playsinline hidden></audio>'
      + '<span class="ds-rec-cap" id="cs-rec-cap" hidden>▶ 재생 — 방금 받은 현장 동의 녹음</span>'
      + '<div class="ds-rec-said" id="cs-rec-said" hidden><textarea id="cs-said" rows="3" placeholder="말한 내용이 자동으로 받아써집니다 — 직접 고칠 수도 있어요" autocomplete="off"></textarea></div>'
      + '<div class="ds-rec-acts">'
        + '<button type="button" class="ds-rec-act save" id="cs-rec-save" onclick="consentRecDownload()">녹음 파일 저장</button>'
        + '<button type="button" class="ds-rec-act share" id="cs-rec-share" onclick="consentRecShare()">녹음 공유</button>'
        + '<button type="button" class="ds-rec-act say" id="cs-rec-dict" onclick="consentDictate()">말한 내용 받아쓰기</button>'
      + '</div>'
      + '<div class="ds-rec-state" id="cs-state" aria-live="polite"></div></section>';
    h += '<div class="ds-ifoot ds-cfoot" id="dsConsentFoot"><p>본 동의서는 국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1 시행 · 부가세 포함) 기준으로 작성했습니다.</p><p class="ds-law" id="dsConsentLaw">' + esc(DS_LAW_CONSENT) + '</p></div>';
    return h;
  }
  function dsInvoiceHtml(c, att) {
    var rd = dsInvoiceRows(c, att);
    var seg = DS_SEGS[c.seg];
    var wt = dsInvWeight(), kmN = c.tow.on ? String(c.tow.rounded || c.tow.km) : '';
    var when = rd.info.when, storeIn = rd.info.storeIn;
    var truck = ds.truck || dsVal('cn-truck') || '';
    var h = '';
    /* v807j (steering) — 파란 헤더: 오른쪽 중복 배지 «표준요금 계산서» 제거(왼쪽 제목·상단 바에 이미 있음) · 제목 한 줄(nowrap) */
    h += '<div class="ds-ph ds-ph-inv"><div class="ds-ph-l"><div><i>국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준</i><b>차량 견인·구난 운임 요금 표준계산서</b></div></div></div>';
    h += '<div class="ds-tags4"><span class="t blue"><i></i>견인 운임</span><span class="t orange"><i></i>구난장비</span><span class="t green"><i></i>하체·보관</span><span class="t red"><i></i>할증</span><span class="t purple"><i></i>추가 실비</span></div>';
    /* v807d — 보험사 / 접수 번호 */
    h += '<div class="ds-iins"><span>보험사 : <b>' + esc(ds.insCo || '') + '</b></span><span>접수 번호 : <b>' + esc(ds.insNo || '') + '</b></span></div>';
    /* v807d — 피견인차(견인일자·차명·차량번호·연락처) | 공급자(등록번호·상호·대표자·사업장소재지·업태·종목 — 가상 예시) */
    h += '<div class="ds-iobx2">'
      + '<table class="ds-iob" id="dsInvOwnBox"><tbody>'
      + '<tr><th class="v" rowspan="4">피견인차</th><th class="k">견인일자 :</th><td class="vl">' + esc(when) + '</td></tr>'
      + '<tr><th class="k">차    명 :</th><td class="vl">' + esc(ds.carType || '') + '</td></tr>'
      + '<tr><th class="k">차량번호 :</th><td class="vl">' + esc(ds.carNo || '') + '</td></tr>'
      + '<tr><th class="k">연  락  처 :</th><td class="vl">' + esc(ds.ownerTel || '') + '</td></tr>'
      + '</tbody></table>'
      + '<table class="ds-iob" id="dsInvSupBox"><colgroup><col class="cv"><col class="ck1"><col class="c3"><col class="ck2"><col class="c5"></colgroup><tbody>'
      + '<tr><th class="v" rowspan="4">공급자</th><th class="k">등록번호</th><td colspan="3" class="vl">000-00-00000</td></tr>'
      + '<tr><th class="k">상  호</th><td class="vl nw">○○렉카</td><th class="k">대표자</th><td class="vl nw">홍길동</td></tr>'
      + '<tr><th class="k">사업장소재지</th><td colspan="3" class="vl nw">○○시 ○○구 ○○로 00</td></tr>'
      + '<tr><th class="k">업  태</th><td class="vl nw">운송업</td><th class="k">종목</th><td class="vl bizj">구난형 특수자동차</td></tr>'
      + '</tbody></table>'
      /* v807j (steering) — 예시 문구 2줄 고정 정렬(맨 끝 «로 00» 3줄째 낙하 방지) */
      + '<div class="ds-iex" id="dsInvBiz"><span>예: ○○렉카 · 대표 홍길동 · 사업자등록번호 000-00-00000</span><span>연락처 010-0000-0000 · 주소: ○○시 ○○구 ○○로 00</span></div>'
      + '</div>';
    /* v807d — 견인차(차량번호·작업자(운송종사자)명·견인지·경유지·도착지·견인시작일시·견인도착일시) */
    h += '<table class="ds-iob ds-iob-truck" id="dsInvTruckBox"><tbody>'
      + '<tr><th class="v" rowspan="3">견인차</th><td>○ 차량번호 : <b>' + esc(truck) + '</b> &nbsp; ○ 작업자(운송종사자)명 : <b>' + esc(ds.worker || '') + '</b></td></tr>'
      + '<tr><td>○ 견인지 : <b>' + esc(ds.towFrom || ds.place || '') + '</b> &nbsp; ○ 경유지 : <b>' + esc(ds.via || '') + '</b> &nbsp; ○ 도착지 : <b>' + esc(ds.towTo || '') + '</b></td></tr>'
      + '<tr><td>○ 견인시작일시 : <b>' + esc(ds.towStart || '') + '</b> &nbsp; ○ 견인도착일시 : <b>' + esc(ds.towEnd || '') + '</b></td></tr>'
      + '</tbody></table>';
    /* v807d — 공식 11쪽 표: 구분 | 산출내역 | 금액 | 비고 (할증적용 → 소계① → 할증미적용 → 소계② → 청구 합계) */
    h += '<table class="ds-itbl ds-ioff" id="dsInvTbl"><colgroup><col class="cv"><col class="cg"><col class="cd"><col class="ca"><col class="cr"></colgroup>'
      + '<thead><tr><th class="cv"></th><th>구분</th><th>산출내역</th><th>금액</th><th>비고</th></tr></thead><tbody>';
    rd.rows.forEach(function (g) {
      var n = g.items.length + 1;
      g.items.forEach(function (it, i) {
        h += '<tr class="it ' + it.cat + '">';
        if (i === 0) h += '<th class="v ' + g.tone + '" rowspan="' + n + '">' + g.group + '</th>';
        h += '<th class="nm">' + it.nameLines.join('<br>') + '</th>'
          + '<td class="dt">' + esc(it.detail || '').replace(/\n/g, '<br>') + '</td>'
          + '<td class="am' + (it.amount ? '' : ' zero') + '">' + (it.amount ? won(it.amount) : '') + '</td>'
          + '<td class="rm">' + esc(it.note || '') + '</td></tr>';
      });
      h += '<tr class="sub"><td class="sub-l" colspan="2">' + g.sub.label + '</td><td class="am">' + cvMoney(g.sub.amount) + '원</td><td class="rm"></td></tr>';
    });
    h += '<tr class="grand"><td class="nm" colspan="3">청구 합계 <small>(소계 ①+②)</small></td><td class="am">' + cvMoney(rd.total) + '원</td><td class="rm"></td></tr>';
    h += '</tbody></table>';
    var memo = String(ds.note || '').trim();
    if (att.attach && memo) {
      var ml = memo.split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (ml.length > 2) memo = ml.slice(0, 2).join('\n') + '\n… (세부 특이사항은 [별첨] 2장 참조)';
    }
    h += '<div class="ds-inote"><b>특이사항</b><p>' + (memo ? esc(memo) : '없음') + '</p>';
    if (att.attach) h += '<div class="ds-iref">📎 추가·특이사항 ' + att.lines + '줄' + (att.receipts ? ' · 영수증 ' + att.receipts + '장' : '') + ' — 세부 내역과 영수증은 <b>[별첨] 2장</b>을 참조하세요.</div>';
    h += '</div>';
    h += '<div class="ds-ifoot"><p>국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준</p><p class="ds-law" id="dsInvoiceLaw">' + esc(DS_LAW_FEE) + '</p></div>';
    return h;
  }

  /* ══ 1차 자동 맞춤: word-break:keep-all + 글씨 미세 축소(하한 10.5px) ══ */
  function dsFitPaper(paper, basePx, floorPx) {
    if (!paper) return { fs: 0, fits: true, a4: 0, h: 0, w: 0 };
    basePx = basePx || 12.2; floorPx = floorPx || 10.5;
    var w = paper.clientWidth || Math.round(paper.getBoundingClientRect().width) || 0;
    if (w < 40) return { fs: basePx, fits: true, a4: 0, h: 0, w: w };
    var a4 = w * 1.4142;
    var fs = basePx;
    paper.style.setProperty('--dsf', fs + 'px');
    /* v807h — 계산서 하단 «근거 법령:» 이 «환급)» 만 4번째 줄로 떨어지지 않게 미세 폰트·자간 조정으로 3줄 정렬 */
    try { Array.prototype.forEach.call(paper.querySelectorAll('.ds-law'), dsFitLaw3); } catch (eLaw0) {}
    var guard = 0, h = paper.getBoundingClientRect().height;
    while (guard++ < 26 && h > a4 + 1 && fs > floorPx + 0.001) {
      fs = Math.round((fs - 0.4) * 10) / 10; if (fs < floorPx) fs = floorPx;
      paper.style.setProperty('--dsf', fs + 'px');
      h = paper.getBoundingClientRect().height;
    }
    var fits = h <= a4 + 2;
    paper.setAttribute('data-fitpx', String(fs));
    paper.setAttribute('data-fits', fits ? '1' : '0');
    paper.setAttribute('data-h', String(Math.round(h)));
    paper.setAttribute('data-a4', String(Math.round(a4)));
    return { fs: fs, fits: fits, a4: Math.round(a4), h: Math.round(h), w: Math.round(w) };
  }
  function dsFitAll() {
    if (!dsEls) return null;
    var fullPaper = dsf.open ? dsFullPaperOf(dsf.kind) : null;
    ds.fitCons = (fullPaper === dsEls.consPaper) ? dsFitFullPaper(dsEls.consPaper) : dsFitPaper(dsEls.consPaper, 11.8, 10.5);
    ds.fitInv = (fullPaper === dsEls.invPaper) ? dsFitFullPaper(dsEls.invPaper) : dsFitPaper(dsEls.invPaper, 12.2, 10.5);
    try { window.__talkDSFit = { consent: ds.fitCons, invoice: ds.fitInv }; } catch (e0) {}
    return window.__talkDSFit;
  }

  /* ══ 화면 갱신 ═════════════════════════════════════════════════════════ */
  function dsPaintTow(c) {
    var tbl = document.getElementById('dsTowTbl'); if (!tbl) return;
    $$$(tbl, '.ds-cell').forEach(function (td) {
      var s = Number(td.getAttribute('data-dsseg')), over = td.getAttribute('data-dsover') === '1';
      var sel = false, base = false;
      if (over) sel = c.tow.on && c.tow.km > 100 && c.seg === s;
      else {
        var r = Number(td.getAttribute('data-dskmrow'));
        sel = c.tow.on && c.tow.km <= 100 && c.seg === s && c.tow.row === r;
      }
      if (!over && c.tow.on && c.tow.km > 100 && c.seg === s && Number(td.getAttribute('data-dskmrow')) === 18) base = true;
      td.classList.toggle('is-sel', !!sel);
      td.classList.toggle('is-base', !!base);
      var ck = td.querySelector('.ds-ck'); if (ck) ck.textContent = sel ? '☑' : '□';
    });
    $$$(tbl, '.ds-segh').forEach(function (th) {
      var s = Number(th.getAttribute('data-dsseg'));
      var sel = s === c.seg;
      th.classList.toggle('is-sel', !!sel);
      var ck = th.querySelector('.ds-ck'); if (ck) ck.textContent = sel ? '☑' : '□';
    });
    /* 거리 바 */
    if (dsEls.km && document.activeElement !== dsEls.km) dsEls.km.value = ds.km > 0 ? String(ds.km) : '';
    var minus = document.getElementById('dsKmMinus'), plus = document.getElementById('dsKmPlus');
    var over100 = ds.km > 100;
    if (minus) { minus.textContent = '−'; minus.setAttribute('aria-label', over100 ? '10km 줄이기' : '5km 줄이기'); }
    if (plus) { plus.textContent = '+'; plus.setAttribute('aria-label', over100 ? '10km 늘리기' : '5km 늘리기'); }
    /* v807e — 거리 줄 오른쪽: 중복 문구 대신 현재 계산 금액(견인운임) 짧고 굵게 · tabular-nums */
    var kmAmt = document.getElementById('dsKmAmt');
    if (kmAmt) {
      var amtNow = c.tow.on ? c.tow.amount : 0;
      kmAmt.textContent = won(amtNow);
      kmAmt.classList.toggle('is-zero', !amtNow);
      kmAmt.setAttribute('data-tow', String(amtNow));
      kmAmt.setAttribute('data-total', String(c.total));
    }
    /* 선택 요약 — 1줄: 할증적용 소계 ① */
    var pick = document.getElementById('dsPickSum');
    if (pick) {
      pick.classList.toggle('is-zero', !c.sub1);
      pick.textContent = '할증적용 소계 ①: ' + won(c.sub1);
    }
    var bq = document.getElementById('dsBodyQuick'), bqa = document.getElementById('dsBodyQuickAmt');
    if (bq) { bq.classList.toggle('is-on', !!ds.bodyOn); var ck2 = bq.querySelector('.ds-ck'); if (ck2) ck2.textContent = ds.bodyOn ? '☑' : '□'; }
    if (bqa) bqa.textContent = won(DS_BODY[c.seg]);
  }
  function dsPaintFee2(c, att) {
    function card(key, on, unit, qty, kind) {
      var cardEl = document.querySelector('.ds-card[data-dsitem="' + key + '"]');
      if (cardEl) { cardEl.classList.toggle('is-on', !!on); var ck = cardEl.querySelector('.ds-ck'); if (ck) ck.textContent = on ? '☑' : '□'; }
      var p = document.getElementById('dsP_' + key); if (p) p.textContent = on ? won(unit * qty) : won(unit) + '~';
      var q = document.getElementById('dsQ_' + key); if (q) q.textContent = String(qty);
      var u = document.getElementById('dsU_' + key); if (u) u.textContent = (kind === 'dolly' ? '1회 77,000원' : '단가 ' + cvMoney(unit) + '원') + ' × ' + qty + (kind === 'hour' ? '시간' : (kind === 'dolly' ? '회' : ''));
    }
    card('crane', c.crane.on, c.crane.unit, c.crane.qty, 'unit');
    card('craneOt', c.craneOt.on, c.craneOt.unit, c.craneOt.qty, 'hour');
    card('winch', c.winch.on, c.winch.unit, c.winch.qty, 'unit');
    card('dolly', c.dolly.on, c.dolly.unit, c.dolly.qty, 'dolly');
    var bcard = document.getElementById('dsBodyCard');
    if (bcard) { bcard.classList.toggle('is-on', !!c.body.on); var ckb = bcard.querySelector('.ds-ck'); if (ckb) ckb.textContent = c.body.on ? '☑' : '□'; }
    var pb = document.getElementById('dsP_body'); if (pb) pb.textContent = won(c.body.unit);
    /* v807d — 안전조치비 15,000원 / 불꽃신호기 +15,000원 */
    var sfcard = document.getElementById('dsSafetyCard');
    if (sfcard) { sfcard.classList.toggle('is-on', !!c.safety.on); var cksf = sfcard.querySelector('.ds-cardmain .ds-ck'); if (cksf) cksf.textContent = c.safety.on ? '☑' : '□'; }
    var psf = document.getElementById('dsP_safety'); if (psf) psf.textContent = won(c.safety.amount);
    var sfb = document.getElementById('dsSafetyFlame');
    if (sfb) { sfb.classList.toggle('is-on', !!c.safety.flame); sfb.setAttribute('aria-pressed', c.safety.flame ? 'true' : 'false'); var ckf = sfb.querySelector('.ds-ck'); if (ckf) ckf.textContent = c.safety.flame ? '☑' : '□'; }
    var scard = document.getElementById('dsStoreCard');
    if (scard) { scard.classList.toggle('is-on', !!c.store.on); var cks = scard.querySelector('.ds-ck'); if (cks) cks.textContent = c.store.on ? '☑' : '□'; }
    var ps = document.getElementById('dsP_store'); if (ps) ps.textContent = c.store.on ? won(c.store.amount) : won(c.store.unit) + '~';
    var qs = document.getElementById('dsQ_store'); if (qs) qs.textContent = c.store.days + '일';
    var us = document.getElementById('dsU_store'); if (us) us.textContent = c.store.days + '일 × ' + cvMoney(c.store.unit) + '원' + (c.store.capped ? ' · 상한 500,000원' : ' · 최대 500,000원');
    /* 할증 칩 */
    DS_SURS.forEach(function (s) {
      var chip = document.querySelector('.ds-chip[data-dssur="' + s.k + '"]'); if (!chip) return;
      var on = !!ds.sur[s.k];
      chip.classList.toggle('is-on', on);
      var ck = chip.querySelector('.ds-ck'); if (ck) ck.textContent = on ? '☑' : '□';
      var am = chip.querySelector('.ds-camt');
      if (am) {
        if (!on) am.textContent = '';
        else if (s.kind === 'turn') am.textContent = '+' + cvMoney(c.turn.amount) + '원';
        else if (s.kind === 'haz') am.textContent = '+' + cvMoney(Math.round(c.surBase * s.pct / 100)) + '원';
        else am.textContent = '+' + cvMoney(Math.round(c.surBase * s.pct / 100)) + '원';
      }
    });
    /* v807e — 거리 줄 1터치 버튼: [특수용도형화물차] ↔ 할증 special · [하체작업] ↔ 하체작업비(body) 1:1 양방향 동기화 */
    var spBtn = document.getElementById('dsSpecialBtn');
    if (spBtn) {
      var spOn = !!ds.sur.special;
      spBtn.classList.toggle('is-on', spOn);
      spBtn.setAttribute('aria-pressed', spOn ? 'true' : 'false');
      var spCk = spBtn.querySelector('.ds-ck'); if (spCk) spCk.textContent = spOn ? '☑' : '□';
    }
    var bdBtn = document.getElementById('dsBodyBtn');
    if (bdBtn) {
      var bdOn = !!c.body.on;
      bdBtn.classList.toggle('is-on', bdOn);
      bdBtn.setAttribute('aria-pressed', bdOn ? 'true' : 'false');
      var bdCk = bdBtn.querySelector('.ds-ck'); if (bdCk) bdCk.textContent = bdOn ? '☑' : '□';
    }
    /* v808 — 하체작업 체크 시에만 1줄 세부 칩 펼침 · 선택 항목 = 계산서 하체작업비 ○ 작업내용 줄 자동 동기화 */
    var bchips = document.getElementById('dsBodyChips');
    var curMemo = String(ds.bodyMemo || '').trim();
    if (bchips) {
      bchips.hidden = !c.body.on;
      $$$(bchips, '.ds-bodychip').forEach(function (ch) {
        var lb = ch.getAttribute('data-dsbodychip');
        var on = !!curMemo && curMemo.indexOf(lb) >= 0;
        ch.classList.toggle('is-on', on);
        ch.setAttribute('aria-pressed', on ? 'true' : 'false');
        var ck = ch.querySelector('.ds-ck'); if (ck) ck.textContent = on ? '☑' : '□';
      });
    }
    var bmIn = document.getElementById('dsBodyMemo');
    if (bmIn && document.activeElement !== bmIn && bmIn.value !== curMemo) bmIn.value = curMemo;
    try { window.__talkDSBodyChips = { shown: !!(bchips && !bchips.hidden), memo: curMemo, bodyOn: !!c.body.on, labels: DS_BODY_CHIPS.slice() }; } catch (eBc0) {}
    /* v807f — 1터치 3칩: [□회차비] ↔ 할증 박스 회차비(하체+10km 운임 50%) 1:1 양방향 · ON/OFF 즉시 재계산 */
    var trBtn = document.getElementById('dsTurnBtn');
    if (trBtn) {
      var trOn = !!ds.sur.turn;
      trBtn.classList.toggle('is-on', trOn);
      trBtn.setAttribute('aria-pressed', trOn ? 'true' : 'false');
      var trCk = trBtn.querySelector('.ds-ck'); if (trCk) trCk.textContent = trOn ? '☑' : '□';
    }
    /* 특이사항 줄 수 */
    var nc = document.getElementById('dsNoteCount');
    if (nc) {
      var lines = att.extraRows + att.memoLines;
      nc.textContent = lines + '줄' + (att.receipts ? ' · 영수증 ' + att.receipts + '장' : '') + (att.attach ? ' → [별첨] 2장 자동 생성' : ' · 7줄 이상 또는 영수증 첨부 시 [별첨] 2장 자동');
      nc.classList.toggle('is-attach', !!att.attach);
    }
    /* 별첨 바 */
    var ab = dsEls.attachBar;
    if (ab) {
      var att2 = ds.attachReasons.length ? ds.attachReasons : att.reasons;
      ab.hidden = !ds.attach;
      if (ds.attach) ab.textContent = '📎 [별첨] 2장 자동 생성 — ' + att2.join(' · ') + ' (1장은 요약 + [별첨 참조])';
    }
  }
  function dsRenderExtras() {
    var list = document.getElementById('dsXList'); if (!list) return;
    var h = '';
    ds.extras.forEach(function (e) {
      h += '<div class="ds-xrow" data-dsxid="' + e.id + '">'
        + '<div class="ds-xr1"><input class="ds-xname" data-dsxf="name" type="text" placeholder="' + esc((dsExtraPh(e.cat) || '항목명')) + '" value="' + esc(e.name || '') + '" autocomplete="off">'
        + '<input class="ds-xamt" data-dsxf="amount" type="text" inputmode="numeric" placeholder="금액" value="' + (e.amount ? cvMoney(e.amount) : '') + '" autocomplete="off">'
        + '<button type="button" class="ds-xdel" data-dsxdel="' + e.id + '" aria-label="이 실비 행 삭제">×</button></div>'
        + '<div class="ds-xr2"><button type="button" class="ds-xrcpt" data-dsxrcpt="' + e.id + '">📷 영수증 첨부</button><input type="file" accept="image/*" data-dsxfile="' + e.id + '" hidden><span class="ds-xrtag">🟣 ' + esc(dsExtraLabel(e.cat)) + '</span></div>'
        + (e.receipt ? '<div class="ds-xrimg"><img src="' + e.receipt + '" alt="영수증 사진"><button type="button" data-dsxrmrcpt="' + e.id + '">영수증 빼기</button></div>' : '')
        + '</div>';
    });
    list.innerHTML = h;
  }
  function dsExtraPh(cat) { var m = {}; DS_EXTRAS.forEach(function (x) { m[x.cat] = x.ph; }); return m[cat] || '항목명'; }
  function dsFindExtra(id) { id = Number(id); for (var i = 0; i < ds.extras.length; i++) if (ds.extras[i].id === id) return ds.extras[i]; return null; }

  function dsSyncConsent(c) {
    if (!dsEls || !dsEls.consPaper) return;
    var setv = function (id, v) { var e = document.getElementById(id); if (e && document.activeElement !== e && e.value !== v) e.value = v; };
    setv('cn-car', ds.carNo || ''); setv('cn-cartype', ds.carType || '');
    var sw = document.getElementById('csWhen'); if (sw) sw.textContent = ds.when || dsStamp();
    var tot = document.getElementById('cs-total');
    if (tot) { var tv = c.total ? won(c.total) : ''; if (tot.value !== tv) tot.value = tv; tot.setAttribute('data-total', String(c.total)); }
    var fee = document.getElementById('cs-fee');
    if (fee) {
      var lines = dsSummaryLines(c);
      if (lines.length > 4) lines = lines.slice(0, 4).concat(['… 외 ' + (lines.length - 4) + '건 (표준요금 계산서 참조)']);   /* v807c — 동의서 A4 한 장 유지(근거 법령 각주 포함) */
      if (c.total) { lines = lines.concat(['────────────', '총 금액 (부가세 포함) — ' + won(c.total)]); }
      var txt = lines.join('\n');
      if (fee.value !== txt) fee.value = txt;
      try { fee.rows = Math.max(2, Math.min(9, lines.length)); } catch (e0) {}
    }
  }
  function dsRenderInvoice(c, att) {
    if (!dsEls || !dsEls.invPaper) return;
    dsEls.invPaper.innerHTML = dsInvoiceHtml(c, att);
  }

  /* ══ v807c steering — 아주 가벼운 1줄 부당요금 참고 경고(차단·강제수정 절대 금지 · 추가 API 0원) ══
     차량·차종 입력칸(또는 기존 판독 요약)의 명백한 톤급·차종 단서를 읽어 현재 구간(1~5)과 비교한다.
     불일치가 보여도 선택을 바꾸지 않고 얇은 빨간 1줄 참고 경고만 표시(미리보기·저장·공유 시 짧은 1문장 음성 안내 가능) */
  function dsOverWarnInfo() {
    var raw = String(ds.carType || dsVal('dsCarType') || dsVal('cn-cartype') || '').trim();
    try { if (window.__talkCamLabelInfo && window.__talkCamLabelInfo.text && !/\d\s*톤/.test(raw)) raw = (raw + ' ' + window.__talkCamLabelInfo.text).trim(); } catch (e0) {}
    if (!raw) return null;
    var seg = Math.max(0, Math.min(4, ds.seg | 0));
    var m = raw.match(/(\d+(?:\.\d+)?)\s*톤/);
    var nat = -1, who = '';
    if (m) {
      var ton = Number(m[1]); if (!(ton > 0)) ton = 0;
      if (ton > 0) {
        nat = ton < 2.5 ? 0 : (ton <= 4 ? 1 : (ton <= 8 ? 2 : (ton <= 12 ? 3 : 4)));
        who = m[1] + '톤';
      }
    }
    if (nat < 0) {
      var mk1 = raw.match(/(승용|경차|SUV|에스유브이|세단|12인승|11인승|9인승|승합|모닝|아반떼|소나타|그랜저|카니발|스타리아|싼타페|투싼|K5|K7|K8|G80|제네시스)/i);
      if (mk1) { nat = 0; who = mk1[0]; }
      else {
        var mk2 = raw.match(/(라보|다마스|포터|봉고|1\.5톤|1톤)/);
        if (mk2) { nat = 0; who = mk2[0]; }
      }
    }
    if (nat < 0) return null;
    if (seg > nat) return { who: who, nat: nat, seg: seg };
    return null;
  }
  var dsWarnLast = null;
  function dsUpdateOverWarn() {
    var el = document.getElementById('dsOverWarn');
    var info = dsOverWarnInfo();
    dsWarnLast = info;
    if (el) {
      if (!info) { el.hidden = true; el.textContent = ''; }
      else {
        var txt = '⚠ 참고 경고: 차종 ' + info.who + ' ↔ ' + DS_SEGS[info.seg].label + ' · 부당요금(제21조제5호) 확인 · 적재 시 송장·계량증명서 첨부';
        if (el.textContent !== txt) el.textContent = txt;
        el.hidden = false;
      }
    }
    try { window.__talkDSOverWarn = info ? { who: info.who, nat: info.nat, seg: info.seg, text: el ? el.textContent : '' } : null; } catch (e1) {}
    return info;
  }
  function dsWarnVoice() {
    try {
      if (!dsWarnLast) return false;
      if (state.muted || state.vol <= 0 || state.shush) return false;
      if (typeof isMusicPlaying === 'function' && isMusicPlaying()) return false;
      var msg = '참고로 입력 차종 ' + dsWarnLast.who + ' 대비 ' + DS_SEGS[dsWarnLast.seg].label + '이 선택됐어요. 부당요금 여부를 확인해 주세요.';
      speak(msg);
      try { window.__talkDSWarnVoice = msg; window.__talkDSWarnVoiceCount = (window.__talkDSWarnVoiceCount || 0) + 1; } catch (e1) {}
      return true;
    } catch (e0) { return false; }
  }

  function dsSync() {
    if (!dsEls) dsInitEls();
    if (!dsEls || !dsEls.wrap) return null;
    var c = dsCalc();
    var att = dsAttachInfo();
    if (dsEls.total) dsEls.total.textContent = won(c.total);
    dsPaintTow(c);
    dsPaintFee2(c, att);
    dsRenderInvoice(c, att);
    var fitInv = null;
    var fullPaperNow = dsf.open ? dsFullPaperOf(dsf.kind) : null;
    if (state.view === 'docset') fitInv = (fullPaperNow === dsEls.invPaper) ? dsFitFullPaper(dsEls.invPaper) : dsFitPaper(dsEls.invPaper, 12.2, 10.5);
    if (fitInv && !fitInv.fits && !att.attach && fullPaperNow !== dsEls.invPaper) {
      att.attach = true; att.reasons = att.reasons.concat(['하한 글씨(10.5px)에서도 1장 초과']);
      dsRenderInvoice(c, att);
      if (state.view === 'docset') fitInv = dsFitPaper(dsEls.invPaper, 12.2, 10.5);
    }
    ds.attach = !!att.attach; ds.attachReasons = att.reasons.slice(); ds.fitInv = fitInv;
    dsPaintFee2(c, att);
    dsSyncConsent(c);
    try { dsUpdateOverWarn(); } catch (eOW0) {}
    if (state.view === 'docset') {
      if (fullPaperNow === dsEls.consPaper) dsFitFullPaper(dsEls.consPaper); else dsFitPaper(dsEls.consPaper, 11.8, 10.5);
    }
    try { dsRenderSums(c); } catch (eSum0) {}
    try { window.__talkDSState = { page: ds.page, feeTab: ds.feeTab, total: c.total, sub1: c.sub1, sub2: c.sub2, attach: ds.attach, reasons: ds.attachReasons, seg: c.seg, km: ds.km, towOn: ds.towOn, rounded: c.tow.rounded, towAmount: c.tow.amount, carNo: ds.carNo, carType: ds.carType, lines: att.lines, receipts: att.receipts }; } catch (e1) {}
    return c;
  }
  function $$$(r, sel) { return Array.prototype.slice.call(r.querySelectorAll(sel)); }

  /* ══ 페이지 전환 · 탭 ══════════════════════════════════════════════════ */
  function dsSetPage(p) {
    p = Number(p); if (isNaN(p)) p = 1; p = Math.max(0, Math.min(2, p));
    try { if (dsf.open && dsf.kind !== (p === 0 ? 'consent' : (p === 2 ? 'invoice' : ''))) dsCloseFull(true); } catch (eDsf1) {}
    ds.page = p;
    if (dsEls && dsEls.wrap) dsEls.wrap.setAttribute('data-dspage', String(p));
    if (dsEls && dsEls.track) $$$(dsEls.track, '.ds-slide').forEach(function (sl, i) { sl.style.transform = 'translateX(' + ((i - p) * 100) + '%)'; });
    for (var i = 0; i < 3; i++) {
      var tb = document.getElementById('dsTab' + i);
      if (tb) { tb.classList.toggle('on', i === p); tb.setAttribute('aria-selected', i === p ? 'true' : 'false'); }
    }
    /* v807f — 페이지 표시(1/3 · 2/3 · 3/3) + 좌우 책장 힌트 화살표(첫 장 ‹ 흐림 · 마지막 장 › 흐림) */
    var pgNum = document.getElementById('dsPgNum'); if (pgNum) pgNum.textContent = (p + 1) + '/3';
    var pgPrev = document.getElementById('dsPgPrev'), pgNext = document.getElementById('dsPgNext');
    if (pgPrev) { var offL = p <= 0; pgPrev.classList.toggle('is-off', offL); pgPrev.setAttribute('aria-disabled', offL ? 'true' : 'false'); }
    if (pgNext) { var offR = p >= 2; pgNext.classList.toggle('is-off', offR); pgNext.setAttribute('aria-disabled', offR ? 'true' : 'false'); }
    if (dsEls) {
      if (dsEls.actsDoc) dsEls.actsDoc.hidden = (p === 1);
      if (dsEls.actsFee) dsEls.actsFee.hidden = (p !== 1);
      if (p === 0) dsInitSign();
      if (state.view === 'docset') { try { dsFitAll(); } catch (e0) {} }
    }
    try { window.__talkDSPage = p; window.__talkDSPager = { page: p, num: (p + 1) + '/3', prevOff: p <= 0, nextOff: p >= 2 }; } catch (e1) {}
    return p;
  }
  function dsSetFeeTab(t) {
    t = Number(t) === 2 ? 2 : 1;
    ds.feeTab = t;
    var p1 = document.querySelector('.ds-fee-pane[data-dsepane="1"]'), p2 = document.querySelector('.ds-fee-pane[data-dsepane="2"]');
    if (p1) p1.hidden = (t !== 1);
    if (p2) p2.hidden = (t !== 2);
    [1, 2].forEach(function (n) {
      var b = document.getElementById('dsFeeTab' + n);
      if (b) { b.classList.toggle('on', n === t); b.setAttribute('aria-selected', n === t ? 'true' : 'false'); }
    });
    if (dsEls && dsEls.feeScroll) dsEls.feeScroll.scrollTop = 0;
    try { window.__talkDSFeeTab = t; } catch (e2) {}
    return t;
  }
  function dsPulseNext() {
    var b = document.getElementById('dsNextTab2'); if (!b) return;
    b.classList.remove('is-shimmer'); void b.offsetWidth; b.classList.add('is-shimmer');
    try { window.__talkDSShimmer2 = (window.__talkDSShimmer2 || 0) + 1; } catch (e0) {}
    clearTimeout(dsPulseNext._t); dsPulseNext._t = setTimeout(function () { b.classList.remove('is-shimmer'); }, 2300);
  }

  /* ══ 안내 3종 (첫 방문 1회) ═══════════════════════════════════════════ */
  function dsGuideInit() {
    var hint = dsEls && dsEls.hint; if (hint) { hint.hidden = !!ds.guideSeen; hint.classList.toggle('is-gone', !!ds.guideSeen); }
    if (ds.guideSeen) return;
    var cell = document.querySelector('#dsTowTbl .ds-cell[data-dskmrow="0"][data-dsseg="0"]');
    if (cell) {
      cell.classList.remove('ds-shimmer'); void cell.offsetWidth; cell.classList.add('ds-shimmer');
      clearTimeout(dsGuideInit._t); dsGuideInit._t = setTimeout(function () { cell.classList.remove('ds-shimmer'); }, 2200);
      try { window.__talkDSGuide = { shimmered: 1, seen: false }; } catch (e0) {}
    }
  }
  function dsGuideFirstTap() {
    if (ds.guideSeen) return;
    ds.guideSeen = true;
    try { localStorage.setItem('rk_ds_guide_v1', '1'); } catch (e0) {}
    var hint = dsEls && dsEls.hint;
    if (hint) { hint.classList.add('is-gone'); setTimeout(function () { hint.hidden = true; }, 520); }
    try { window.__talkDSGuide = { shimmered: 1, seen: true }; } catch (e1) {}
  }

  /* ══ 선택 동작 ═════════════════════════════════════════════════════════ */
  function dsSelectCell(seg, km, isOver) {
    seg = Math.max(0, Math.min(4, Number(seg) || 0)); km = Number(km) || 0;
    if (isOver) {
      if (ds.towOn && ds.km > 100 && ds.seg === seg) ds.towOn = false;
      else { ds.seg = seg; ds.towOn = true; if (ds.km <= 100) ds.km = 101; }
    } else {
      var same = ds.towOn && ds.seg === seg && ds.km === km;
      if (same) ds.towOn = false;
      else { ds.seg = seg; ds.km = km; ds.towOn = true; }
    }
    dsGuideFirstTap(); dsClick('tok'); dsPulseNext();
    return dsSync();
  }
  function dsSelectSeg(seg) {
    seg = Math.max(0, Math.min(4, Number(seg) || 0));
    ds.seg = seg;
    if (!ds.km) { ds.km = 10; ds.towOn = true; }
    dsGuideFirstTap(); dsClick('tok');
    return dsSync();
  }
  function dsStepKm(dir) {
    var cur = Number(ds.km) || 0;
    var nxt;
    if (dir > 0) {
      if (cur <= 0) nxt = 10;
      else if (cur < 100) nxt = Math.min(100, cur + 5);
      else nxt = cur + 10;
    } else {
      if (cur <= 0) return null;
      if (cur > 110) nxt = cur - 10;
      else if (cur > 100) nxt = 100;
      else nxt = Math.max(10, cur - 5);
    }
    ds.km = nxt; ds.towOn = true;
    dsGuideFirstTap(); dsClick('tok');
    return dsSync();
  }
  function dsSetKm(v) {
    var km = Math.round(Number(String(v).replace(/[^0-9.]/g, '')) || 0);
    if (km > 5000) km = 5000;
    if (km > 0) { ds.km = km; ds.towOn = true; } else { ds.km = 0; ds.towOn = false; }
    return dsSync();
  }
  function dsToggleItem(k) {
    if (k === 'body') {
      ds.bodyOn = !ds.bodyOn;
      if (!ds.bodyOn && ds.bodyMemo) {
        var _onlyChip = DS_BODY_CHIPS.indexOf(String(ds.bodyMemo).trim()) >= 0;
        if (_onlyChip) { ds.bodyMemo = ''; var _bmi = document.getElementById('dsBodyMemo'); if (_bmi) _bmi.value = ''; }
      }
    }
    else if (k === 'safety') ds.safetyOn = !ds.safetyOn;
    else if (k === 'store') { ds.store.on = !ds.store.on; if (ds.store.on && !ds.store.days) ds.store.days = 1; }
    else if (ds[k]) { ds[k].on = !ds[k].on; if (ds[k].on && !ds[k].qty) ds[k].qty = 1; }
    dsClick('tok'); dsGuideFirstTap();
    return dsSync();
  }
  function dsQtyStep(k, d) {
    if (k === 'store') {
      if (!ds.store.on) ds.store.on = true;
      ds.store.days = Math.max(1, Math.min(365, (Number(ds.store.days) || 1) + d));
    } else if (ds[k]) {
      if (!ds[k].on) ds[k].on = true;
      ds[k].qty = Math.max(1, Math.min(99, (Number(ds[k].qty) || 1) + d));
    }
    dsClick('tok'); dsGuideFirstTap();
    return dsSync();
  }
  function dsToggleSur(k) {
    var s = null; DS_SURS.forEach(function (x) { if (x.k === k) s = x; }); if (!s) return null;
    if (s.kind === 'haz' && !ds.sur[k]) { ['haz', 'exp', 'rad'].forEach(function (x) { ds.sur[x] = false; }); }
    ds.sur[k] = !ds.sur[k];
    if (ds.sur[k] && s.kind === 'turn' && !ds.bodyOn) { /* 회차비는 하체작업 없이도 계산 가능 */ }
    dsClick('tok'); dsGuideFirstTap();
    return dsSync();
  }
  function dsAddExtra(cat, name, amount, receipt) {
    var e = { id: DS_EXTRA_SEQ++, cat: cat || 'etc', name: name || '', amount: Math.max(0, Number(amount) || 0), receipt: receipt || '' };
    ds.extras.push(e);
    dsRenderExtras(); dsClick('tok'); dsGuideFirstTap();
    dsSync();
    return e;
  }
  function dsDelExtra(id) {
    ds.extras = ds.extras.filter(function (e) { return e.id !== Number(id); });
    dsRenderExtras(); dsClick('tok'); dsSync();
  }
  function dsSetReceipt(id, dataURL) {
    var e = dsFindExtra(id); if (!e) return;
    e.receipt = dataURL || '';
    dsRenderExtras(); dsSync();
  }
  function dsReceiptRead(file, id) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var url = String(fr.result || '');
      try {
        var im = new Image();
        im.onload = function () {
          try {
            var mw = 900, sc = Math.min(1, mw / Math.max(im.width, im.height));
            var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
            cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
            dsSetReceipt(id, cv.toDataURL('image/jpeg', 0.82));
          } catch (e0) { dsSetReceipt(id, url); }
        };
        im.onerror = function () { dsSetReceipt(id, url); };
        im.src = url;
      } catch (e1) { dsSetReceipt(id, url); }
    };
    fr.readAsDataURL(file);
  }
  function dsSetField(name, val) {
    ds[name] = String(val == null ? '' : val);
    $$$(document, '[data-dssync="' + name + '"]').forEach(function (el) {
      if (el !== document.activeElement && el.value !== ds[name]) el.value = ds[name];
    });
    if (name === 'carNo' || name === 'carType') { try { localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carNo: ds.carNo, carType: ds.carType })); } catch (e0) {} }
    return dsSync();
  }
  function dsToggleSound() {
    ds.sndOn = !ds.sndOn;
    try { localStorage.setItem('rk_ds_snd_v1', ds.sndOn ? '1' : '0'); } catch (e0) {}
    var b = dsEls && dsEls.sndBtn;
    if (b) { b.classList.toggle('on', ds.sndOn); b.setAttribute('aria-pressed', ds.sndOn ? 'true' : 'false'); b.textContent = ds.sndOn ? '🔊' : '🔇'; b.setAttribute('aria-label', ds.sndOn ? '타건음 켜짐 — 누르면 끄기' : '타건음 꺼짐 — 누르면 켜기'); }
    if (ds.sndOn) dsClick('tok');
    return ds.sndOn;
  }
  function dsPlateCapture() {
    dsPlatePending = true;
    dsClick('tok');
    var ok = false;
    try { ok = openTalkCam(); } catch (e0) { ok = false; }
    if (!ok) { dsPlatePending = false; dsToast('만능 카메라를 열지 못했어요'); }
    try { window.__talkDSPlatePending = dsPlatePending; } catch (e1) {}
    return ok;
  }
  window.__talkCamOnResult = function (res) {
    if (!dsPlatePending) return;
    dsPlatePending = false;
    try {
      var plate = String((res && (res.plateNumber || res.plate || res.carNumber)) || '').replace(/\s+/g, '');
      var ct = res && (res.carType || '');
      var tier = Number(res && res.tier) || 0;
      if (plate) dsSetField('carNo', plate);
      if (ct) dsSetField('carType', ct);
      if (tier >= 1 && tier <= 5) { ds.seg = tier - 1; }
      if (plate || ct || tier) {
        try { addBubble('sys', '📷 번호판 판독 → ' + [plate, ct].filter(Boolean).join(' · ') + ' — 차량번호·차종을 3장 서류에 자동 입력했어요.'); } catch (e1) {}
        dsSync();
      }
      try { window.__talkDSPlate = { plate: plate, carType: ct, tier: tier }; } catch (e2) {}
    } catch (e3) {}
  };

  /* ══ 서명판 (v807f — 서명란은 표시용 · 톡 하면 큰 가로 서명 패드 모달) ═══════ */
  var sigModal = { open: false, ink: false, drawing: false, last: null, padW: 0, padH: 0, bound: false, savedPad: '' };

  function dsUpdateSignUI() {
    var btn = document.getElementById('cnSignClear');
    var ink = !!qdState.sigInk;
    if (btn) {
      btn.disabled = !ink;
      btn.classList.toggle('is-off', !ink);
      btn.classList.toggle('is-on', ink);
      btn.setAttribute('aria-disabled', ink ? 'false' : 'true');
    }
    var wrap = document.getElementById('cnSignWrap');
    if (wrap) wrap.classList.toggle('has-ink', ink);
    try {
      window.__talkDSInk = ink;
      window.__talkDSSignBtn = btn ? { disabled: !!btn.disabled, cls: btn.className, alpha: getComputedStyle(btn).opacity } : null;
    } catch (e0) {}
    try { dsRenderSums(); } catch (eSumS) {}
  }

  function dsInitSign(force) {
    var cv = document.getElementById('cnSign'); if (!cv) return;
    if (ds.sigInit && !force) return;   /* v807f — 한 번만 크기 잡음(서명은 모달에서 그린 뒤 이 캔버스로 복사) */
    var rect = cv.getBoundingClientRect();
    var w = Math.max(220, Math.round(rect.width || 300)), h = Math.max(80, Math.round(rect.height || 120));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var old = null;
    if (cv.width > 0 && cv.height > 0 && qdState.sigInk) { try { old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.getContext('2d').drawImage(cv, 0, 0); } catch (eOld) {} }
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2d4d';
    if (old) { try { ctx.drawImage(old, 0, 0, w, h); } catch (eOld2) {} }
    ds.sigInit = true;
    var ph = document.getElementById('cnSignPh'); if (ph) ph.style.display = qdState.sigInk ? 'none' : '';
    dsUpdateSignUI();
  }
  function dsClearSign() {
    var cv = document.getElementById('cnSign'); if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
    qdState.sigInk = false; sigModal.ink = false; try { sigModal.savedPad = ''; } catch (eSp0) {}
    var ph = document.getElementById('cnSignPh'); if (ph) ph.style.display = '';
    dsUpdateSignUI();
  }
  /* ── 큰 가로 서명 패드 모달 ── */
  function dsSigPadReset() {
    var cv = document.getElementById('dsSigPad'); if (!cv) return null;
    var wrap = cv.parentElement; var r = (wrap || cv).getBoundingClientRect();
    var w = Math.max(260, Math.round(r.width || 380)), h = Math.max(150, Math.round(r.height || 220));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    sigModal.padW = w; sigModal.padH = h; cv._sw = w; cv._sh = h;
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 3.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2d4d';
    return { cv: cv, ctx: ctx, w: w, h: h };
  }
  function dsSigPadInit(bind) {
    var g = dsSigPadReset(); if (!g) return null;
    var cv = g.cv, ctx = g.ctx, w = g.w, h = g.h;
    var dpr2 = Math.min(2, window.devicePixelRatio || 1);
    if (!sigModal.bound) {
      function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv._sw / Math.max(1, r.width)), y: (e.clientY - r.top) * (cv._sh / Math.max(1, r.height)) }; }
      cv.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        sigModal.drawing = true; sigModal.last = pt(e);
        try { cv.setPointerCapture(e.pointerId); } catch (e0) {}
      });
      cv.addEventListener('pointermove', function (e) {
        if (!sigModal.drawing) return; e.preventDefault();
        var p = pt(e); if (sigModal.last) { ctx.beginPath(); ctx.moveTo(sigModal.last.x, sigModal.last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
        sigModal.last = p; sigModal.ink = true; sigModal.userDrew = true;
        var ph = document.getElementById('dsSigPadPh'); if (ph) ph.style.display = 'none';
        try { window.__talkDSSigModal = { open: true, ink: true }; window.__talkDSSigPad = { ink: true }; } catch (eS0) {}
      });
      function endPad() { sigModal.drawing = false; sigModal.last = null; }
      cv.addEventListener('pointerup', endPad); cv.addEventListener('pointercancel', endPad); cv.addEventListener('pointerleave', endPad);
      sigModal.bound = true;
    }
    /* 기존 서명 이어 쓰기: 직전 패드 원본(savedPad)을 그대로 복원(비율 유지) · 없으면 동의서 서명란에서 복사 · 서명 없으면 패드 비움 */
    if (qdState.sigInk && sigModal.savedPad) {
      try {
        var im = new Image();
        im.onload = function () { try { if (!sigModal.drawing && !sigModal.userDrew) { ctx.save(); ctx.setTransform(dpr2, 0, 0, dpr2, 0, 0); ctx.clearRect(0, 0, w, h); ctx.drawImage(im, 0, 0, w, h); ctx.restore(); } } catch (e2) {} };
        im.src = sigModal.savedPad;
      } catch (e1b) {}
    } else if (qdState.sigInk) {
      var src = document.getElementById('cnSign');
      if (src) { try { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(dpr2, 0, 0, dpr2, 0, 0); ctx.drawImage(src, 0, 0, w, h); ctx.restore(); } catch (e1) {} }
    } else {
      try { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); } catch (e1c) {}
    }
    return g;
  }
  function dsSigModalIsOpen() { var m = document.getElementById('dsSigModal'); return !!(m && !m.hidden); }
  function dsOpenSigModal() {
    var m = document.getElementById('dsSigModal'); if (!m) return false;
    sigModal.open = true; sigModal.drawing = false; sigModal.last = null; sigModal.userDrew = false; sigModal.ink = !!qdState.sigInk;
    m.hidden = false;
    try { dsSigPadInit(true); } catch (e0) {}
    var ph = document.getElementById('dsSigPadPh'); if (ph) ph.style.display = sigModal.ink ? 'none' : '';
    try { window.__talkDSSigModal = { open: true, ink: sigModal.ink }; } catch (e1) {}
    return true;
  }
  function dsCloseSigModal() {
    var m = document.getElementById('dsSigModal'); if (m) m.hidden = true;
    sigModal.open = false; sigModal.drawing = false; sigModal.last = null;
    try { window.__talkDSSigModal = { open: false }; } catch (e0) {}
  }
  function dsSigPadClear() {
    var g = dsSigPadReset(); if (!g) return;
    g.ctx.save(); g.ctx.setTransform(1, 0, 0, 1, 0, 0); g.ctx.clearRect(0, 0, g.cv.width, g.cv.height); g.ctx.restore();
    sigModal.ink = false;
    var ph = document.getElementById('dsSigPadPh'); if (ph) ph.style.display = '';
    try { window.__talkDSSigPad = { ink: false }; window.__talkDSSigModal = { open: sigModal.open, ink: false }; } catch (e0) {}
  }
  function dsSigPadDone() {
    var pad = document.getElementById('dsSigPad'), cv = document.getElementById('cnSign');
    if (pad && cv) {
      if (!ds.sigInit) dsInitSign(true);
      var ctx = cv.getContext('2d');
      var cssW = pad._sw || pad.width, cssH = pad._sh || pad.height;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
      if (sigModal.ink) {
        /* v807f-fix — 패드 전체를 동의서 서명란 캔버스 전체에 꽉 채워 그림(잘림·위치 어긋남 수정) + 패드 원본 저장 */
        try { ctx.drawImage(pad, 0, 0, cv.width, cv.height); } catch (e0) {}
        try { sigModal.savedPad = pad.toDataURL('image/png'); } catch (eSp) {}
        qdState.sigInk = true;
      } else {
        qdState.sigInk = false; sigModal.savedPad = '';
      }
      var ph = document.getElementById('cnSignPh'); if (ph) ph.style.display = qdState.sigInk ? 'none' : '';
      try { window.__talkDSSigDone = { ink: !!qdState.sigInk, padW: sigModal.padW, padH: sigModal.padH, cnW: cv.width, cnH: cv.height }; } catch (e1) {}
    }
    dsUpdateSignUI();
    dsCloseSigModal();
    return !!qdState.sigInk;
  }

  /* ══ 캔버스 렌더(미리보기·저장·공유·PDF 공통 완성본) ═══════════════════ */
  function dsLoadLogo() {
    if (dsLogoReady && dsLogoImg) return Promise.resolve(dsLogoImg);
    if (dsLogoP) return dsLogoP;
    dsLogoP = new Promise(function (res) {
      try {
        var im = new Image();
        im.onload = function () { dsLogoImg = im; dsLogoReady = true; res(im); };
        im.onerror = function () { res(null); };
        im.src = 'assets/logo-orb.png';
      } catch (e0) { res(null); }
    });
    return dsLogoP;
  }
  function dsLoadImg(src) {
    return new Promise(function (res) {
      try { var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; } catch (e0) { res(null); }
    });
  }
  function cvRR(x, bx, by, bw, bh, r) { r = Math.min(r, bw / 2, bh / 2); x.beginPath(); x.moveTo(bx + r, by); x.arcTo(bx + bw, by, bx + bw, by + bh, r); x.arcTo(bx + bw, by + bh, bx, by + bh, r); x.arcTo(bx, by + bh, bx, by, r); x.arcTo(bx, by, bx + bw, by, r); x.closePath(); }
  function cvWrap(x, text, maxW) {
    var out = [];
    String(text == null ? '' : text).split('\n').forEach(function (line) {
      if (!line) { out.push(''); return; }
      var words = line.split(' '), cur = '';
      words.forEach(function (wd) {
        var t = cur ? (cur + ' ' + wd) : wd;
        if (x.measureText(t).width <= maxW) { cur = t; return; }
        if (cur) { out.push(cur); cur = ''; }
        if (x.measureText(wd).width <= maxW) { cur = wd; return; }
        var piece = '';
        Array.from(wd).forEach(function (ch) {
          if (piece && x.measureText(piece + ch).width > maxW) { out.push(piece); piece = ch; }
          else piece += ch;
        });
        cur = piece;
      });
      if (cur !== '' || !out.length) out.push(cur);
    });
    return out;
  }
  function cvTagPills(x, bx, by, maxW, fsz) {
    var tags = [['견인 운임', '#2563eb', '#eff6ff', '#bfdbfe'], ['구난장비', '#f97316', '#fff7ed', '#fed7aa'], ['하체·보관', '#16a34a', '#f0fdf4', '#bbf7d0'], ['할증', '#dc2626', '#fef2f2', '#fecaca'], ['추가 실비', '#9333ea', '#faf5ff', '#e9d5ff']];
    var cx = bx; var hgt = Math.round(fsz + 8);
    x.textBaseline = 'middle';
    tags.forEach(function (t) {
      x.font = '900 ' + Math.round(fsz) + 'px ' + DS_FT;
      var tw = x.measureText(t[0]).width + fsz * 1.1 + 14;
      if (cx + tw > bx + maxW) return;
      cvRR(x, cx, by, tw, hgt, hgt / 2); x.fillStyle = t[2]; x.fill(); x.strokeStyle = t[3]; x.lineWidth = 1.2; x.stroke();
      x.fillStyle = t[1]; x.beginPath(); x.arc(cx + fsz * 0.55 + 3, by + hgt / 2, fsz * 0.26, 0, Math.PI * 2); x.fill();
      x.fillText(t[0], cx + fsz * 1.05 + 5, by + hgt / 2 + 0.5);
      cx += tw + 6;
    });
    x.textBaseline = 'alphabetic';
    return hgt;
  }
  function cvHeader(x, W, P, title, small, rightEm, rightSpan, rightSmall, logoImg) {
    var hh = 96;
    var g = x.createLinearGradient(P, P, P + W * 0.78, P + hh);
    g.addColorStop(0, '#1d4ed8'); g.addColorStop(0.52, '#1f66d8'); g.addColorStop(1, '#0284c7');
    cvRR(x, P, P, W - P * 2, hh, 18); x.fillStyle = g; x.fill();
    /* v807c — 공용 양식: 좌상단 로고 이미지 제거(실제 업체 로고·정보는 등록 업체가 들어올 자리) · 오른쪽 글은 값이 있을 때만 */
    var tx = P + 18;
    var rightW = (rightEm || rightSpan || rightSmall) ? 176 : 14;
    var tFsz = 32; x.font = '900 ' + tFsz + 'px ' + DS_FT;
    var tMaxW = W - P - 18 - tx - rightW;
    while (tFsz > 20 && x.measureText(title).width > tMaxW) { tFsz -= 1; x.font = '900 ' + tFsz + 'px ' + DS_FT; }
    x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '700 17px ' + DS_FT; x.fillText(small, tx, P + 34);
    x.fillStyle = '#ffffff'; x.font = '900 ' + tFsz + 'px ' + DS_FT; x.fillText(title, tx, P + 76);
    /* 오른쪽 글 */
    x.textAlign = 'right';
    if (rightEm) { x.fillStyle = 'rgba(255,255,255,.95)'; x.font = '900 18px ' + DS_FT; x.fillText(rightEm, W - P - 18, P + 30); }
    if (rightSpan) { x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '700 14px ' + DS_FT; x.fillText(rightSpan, W - P - 18, P + 52); }
    if (rightSmall) { x.fillStyle = '#d9f6ff'; x.font = '900 16px ' + DS_FT; x.fillText(rightSmall, W - P - 18, P + 78); }
    x.textAlign = 'left';
    return hh;
  }
  function cvInfoGrid(x, W, P, y, cells, f) {
    var gap = 6, cw = (W - P * 2 - gap) / 2, ch = Math.round(f * 1.12), i;
    x.textBaseline = 'alphabetic';
    for (i = 0; i < cells.length; i++) {
      var cx = P + (i % 2) * (cw + gap), cy = y + Math.floor(i / 2) * (ch + gap);
      cvRR(x, cx, cy, cw, ch, 7); x.fillStyle = '#f8fbff'; x.fill(); x.strokeStyle = '#dbeafe'; x.lineWidth = 1.1; x.stroke();
      x.fillStyle = '#64748b'; x.font = '800 ' + Math.round(f * 0.58) + 'px ' + DS_FT; x.fillText(cells[i][0], cx + 8, cy + ch * 0.68);
      var lw = x.measureText(cells[i][0]).width;
      x.fillStyle = '#0b2d4d'; x.font = '900 ' + Math.round(f * 0.7) + 'px ' + DS_FT; x.textAlign = 'right';
      var vv = cells[i][1] || '—'; var maxVW = cw - lw - 22;
      var ls = cvWrap(x, vv, maxVW); x.fillText(ls[0] || '—', cx + cw - 8, cy + ch * 0.68); x.textAlign = 'left';
    }
    var rows = Math.ceil(cells.length / 2);
    return rows * ch + Math.max(0, rows - 1) * gap;
  }
  function cvFooter(x, W, P, H, lines, fsz) {
    x.font = '700 ' + Math.round(fsz) + 'px ' + DS_FT; x.fillStyle = '#64748b';
    var all = [];
    lines.forEach(function (l) { cvWrap(x, l, W - P * 2 - 12).forEach(function (t) { all.push(t); }); });
    var lh = fsz + 4;
    /* v807g (steering) — A4 맨 끝줄(하단 여백 최소)까지 바짝 내려 배치(글씨 크기·스타일은 그대로) */
    var yy = H - 7 - (all.length - 1) * lh;
    x.textAlign = 'center';
    all.forEach(function (l, i) { x.fillText(l, W / 2, yy + i * lh); });
    x.textAlign = 'left';
  }
  function cvConsentDraw(ctx, W, P, f, c, opt) {
    /* ctx == null 이면 높이만 측정(dry run) */
    var x = ctx || opt.dryCtx, dry = !ctx;
    var y = P, FT = DS_FT, h;
    /* v807g (steering) — A4 900×1273 안에 서명 박스·잉크까지 100% 들어오도록 세로 여백·행 높이를 vk(<=1 압축 / >=1 확대) 배율로 자동 조정 */
    var vk = (opt && opt.vk) ? opt.vk : 1;
    var gy = Math.max(4, Math.round(10 * vk));
    var logo = opt.logo, when = opt.when || dsStamp();
    /* 헤더 */
    if (!dry) cvHeader(x, W, P, '구 난 동 의 서', '국토교통부 표준요금 기준 · 차량 구난', '[별지 제15호서식]', '', when, null);
    y += 104 + gy;
    /* 4색 태그 */
    if (!dry) { h = cvTagPills(x, P, y, W - P * 2, f * 0.62); } else h = Math.round(f * 0.62 + 8);   /* v807g — 실제 알약 높이와 dry 측정 일치(오차 0) */
    y += h + gy;
    /* 정보 표 */
    var rows = [['사고 차량 번호', opt.car || '—'], ['차종', opt.carType || '—'], ['차주(운전자) 성명', opt.owner || '—'], ['사고 장소', opt.place || '—'], ['구난 일시', when], ['구난형 차량 번호', opt.truck || '—']];
    var labW = 178, valW = W - P * 2 - labW - 20, rowHs = [], lineH = f * 1.28;
    x.font = '800 ' + Math.round(f * 0.86) + 'px ' + FT;
    rows.forEach(function (r) { rowHs.push(Math.max(Math.round(f * 1.86 * vk), cvWrap(x, r[1], valW).length * lineH + 16)); });
    var tblH = rowHs.reduce(function (a, b) { return a + b; }, 0);
    if (!dry) {
      cvRR(x, P, y, W - P * 2, tblH, 12); x.fillStyle = '#f8fbff'; x.fill(); x.strokeStyle = '#d7e6fb'; x.lineWidth = 1.5; x.stroke();
      var ry = y;
      rows.forEach(function (r, i) {
        if (i > 0) { x.strokeStyle = '#e6effb'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(P + 12, ry); x.lineTo(W - P - 12, ry); x.stroke(); }
        x.fillStyle = '#54688a'; x.font = '800 ' + Math.round(f * 0.72) + 'px ' + FT; x.fillText(r[0], P + 14, ry + rowHs[i] / 2 + f * 0.26);
        x.fillStyle = '#171122'; x.font = '800 ' + Math.round(f * 0.86) + 'px ' + FT;
        var ls = cvWrap(x, r[1], valW);
        ls.forEach(function (ln, j) { x.fillText(ln, P + labW + 10, ry + rowHs[i] / 2 + f * 0.3 + (j - (ls.length - 1) / 2) * lineH); });
        ry += rowHs[i];
      });
      x.strokeStyle = '#d7e6fb'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(P + labW, y + 8); x.lineTo(P + labW, y + tblH - 8); x.stroke();
    }
    y += tblH + gy;
    /* 업체 정보 — 예시 문구·주소 줄바꿈 모두 그려 잘림 0% (v807g: 둘째 줄 «010-0000-0000» 잘림 수정) */
    var bizLineH = Math.round(f * 0.78);
    x.font = '700 ' + Math.round(f * 0.8) + 'px ' + FT;
    var egLs = cvWrap(x, DS_BIZ_EG_LINE, W - P * 2 - 28);
    x.font = '700 ' + Math.round(f * 0.72) + 'px ' + FT;
    var adLs = cvWrap(x, DS_BIZ_EG_ADDR, W - P * 2 - 28);
    var bizTop = Math.round(f * 1.55 * vk);           /* 제목 줄 높이 */
    var bizHs = bizTop + bizLineH * (egLs.length + adLs.length) + 14;
    if (!dry) {
      cvRR(x, P, y, W - P * 2, bizHs, 12); x.fillStyle = '#fffdfe'; x.fill(); x.strokeStyle = '#f2d3e0'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = '#9d174d'; x.font = '900 ' + Math.round(f * 0.7) + 'px ' + FT; x.fillText('구난 업체 정보', P + 14, y + Math.round(f * 0.95));
      /* v807c — 실정보 대신 가상 예시(옅은 회색) */
      x.fillStyle = '#94a3b8'; x.font = '700 ' + Math.round(f * 0.8) + 'px ' + FT;
      var egY0 = y + bizTop + Math.round(f * 0.3);
      egLs.forEach(function (ln, i) { x.fillText(ln, P + 14, egY0 + i * bizLineH); });
      x.fillStyle = '#94a3b8'; x.font = '700 ' + Math.round(f * 0.72) + 'px ' + FT;
      adLs.forEach(function (ln, i) { x.fillText(ln, P + 14, egY0 + (egLs.length + i) * bizLineH); });
    }
    y += bizHs + gy;
    /* 요금 및 세부 내역 */
    var sumLines = opt.summary || [];
    var feeLineH = f * 1.28 * vk, feeMax = Math.min(sumLines.length, 8);
    var feeRows = feeMax + (sumLines.length > 8 ? 1 : 0);
    var feeH = Math.round(f * 2.1 * vk) + feeRows * feeLineH + 14;
    if (!dry) {
      cvRR(x, P, y, W - P * 2, feeH, 12); x.fillStyle = '#f8fbff'; x.fill(); x.strokeStyle = '#d7e6fb'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = '#0b2d4d'; x.font = '900 ' + Math.round(f * 0.7) + 'px ' + FT; x.fillText('구난 요금 및 세부 내역', P + 14, y + f * 1.05);
      x.textAlign = 'right'; x.fillStyle = c.total ? '#1d4ed8' : '#94a3b8'; x.font = '900 ' + Math.round(f * 0.96) + 'px ' + FT;
      x.fillText(c.total ? cvMoney(c.total) + '원' : '금액 미선택', W - P - 14, y + f * 1.08);
      x.textAlign = 'left'; x.fillStyle = '#3b4a63'; x.font = '700 ' + Math.round(f * 0.74) + 'px ' + FT;
      var fl = sumLines.slice(0, 8);
      if (sumLines.length > 8) fl.push('… 외 ' + (sumLines.length - 8) + '건 (계산서 참조)');
      fl.forEach(function (ln, i) { var t = cvWrap(x, ln, W - P * 2 - 28)[0]; x.fillText(t, P + 14, y + Math.round(f * 1.56 * Math.max(vk, 0.9)) + (i + 1) * feeLineH - 4); });
    }
    y += feeH + gy;
    /* 동의 문구 */
    x.font = '700 ' + Math.round(f * 0.78) + 'px ' + FT;
    var agLs = cvWrap(x, QD_CONSENT_TEXT, W - P * 2 - 28);
    x.font = '700 ' + Math.round(f * 0.68) + 'px ' + FT;
    var ntLs = cvWrap(x, QD_CONSENT_NOTE, W - P * 2 - 28);
    var agLH = f * 1.3 * vk, ntLH = f * 1.14 * vk;
    var agH = Math.round(f * 1.6) + agLs.length * agLH + ntLs.length * ntLH + 12;
    if (!dry) {
      cvRR(x, P, y, W - P * 2, agH, 12); x.fillStyle = '#f8fafc'; x.fill(); x.strokeStyle = '#dbe6f2'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = '#0b2d4d'; x.font = '900 ' + Math.round(f * 0.7) + 'px ' + FT; x.fillText('동의 문구', P + 14, y + f * 1.05);
      x.fillStyle = '#1f2937'; x.font = '700 ' + Math.round(f * 0.78) + 'px ' + FT;
      agLs.forEach(function (ln, i) { x.fillText(ln, P + 14, y + Math.round(f * 1.6) + (i + 1) * agLH - 5); });
      x.fillStyle = '#64748b'; x.font = '700 ' + Math.round(f * 0.68) + 'px ' + FT;
      var ny0 = y + Math.round(f * 1.6) + agLs.length * agLH + ntLH - 5;
      ntLs.forEach(function (ln, i) { x.fillText(ln, P + 14, ny0 + i * ntLH); });
    }
    y += agH + gy;
    /* 서명 — v807g: A4 안에 서명 박스 전체 + 잉크가 잘리지 않게 signH 도 vk 로 조정 */
    var signH = Math.round(f * 6.6 * vk);
    if (!dry) {
      cvRR(x, P, y, W - P * 2, signH, 12); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = '#cbd5e1'; x.lineWidth = 1.4; x.stroke();
      x.strokeStyle = '#94a3b8'; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(P + 14, y + 14); x.lineTo(W - P - 14, y + 14); x.lineTo(W - P - 14, y + signH - 14); x.lineTo(P + 14, y + signH - 14); x.closePath(); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#54688a'; x.font = '900 ' + Math.round(f * 0.7) + 'px ' + FT; x.fillText('차주(운전자) 서명', P + 16, y + f * 1.3);
      var scv = document.getElementById('cnSign');
      if (qdState.sigInk && scv) { try { x.drawImage(scv, P + 250, y + 22, W - P * 2 - 290, signH - 40); } catch (e2) {} }
      else { x.fillStyle = '#94a3b8'; x.font = '800 ' + Math.round(f * 0.76) + 'px ' + FT; x.textAlign = 'center'; x.fillText('서명 미완료 — 서명판에서 차주 서명을 받아 주세요', W / 2, y + signH / 2 + f * 0.3); x.textAlign = 'left'; }
      /* v814 — 현장 동의 녹음 완료 시각 각인(정품 m56854 cnRec.endedAt) */
      if (opt.recAt) {
        x.fillStyle = '#0369a1'; x.font = '800 ' + Math.round(f * 0.66) + 'px ' + FT;
        x.textAlign = 'left'; x.fillText('● 현장 동의 녹음 완료: ' + opt.recAt, P + 16, y + signH - Math.max(14, Math.round(f * 0.5)));
      }
    }
    y += signH + gy;
    return y;
  }
  function dsConsentCanvas(c) {
    c = c || dsCalc();
    var W = 900, H = 1273, P = 34;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    var paperCss = (dsEls && dsEls.consPaper && dsEls.consPaper.clientWidth) || 356;
    var k = W / Math.max(300, Math.min(520, paperCss));
    var baseF = Math.round(11.8 * k), minF = Math.round(10.5 * k);
    var floorF = Math.max(17, Math.round(9.4 * k));   /* v807g — 글씨를 더 줄여야 하면 여기까지 내려간다 */
    var summary = dsSummaryLines(c);
    var recAtNow = ''; try { recAtNow = (window.cnRec && window.cnRec.endedAt) || ''; } catch (eRa) {}
    var opt = { logo: dsLogoImg, when: dsVal('cn-when') || ds.when || dsStamp(), car: ds.carNo, carType: ds.carType, owner: dsVal('cn-owner'), place: dsVal('cn-place'), truck: dsVal('cn-truck') || ds.truck, summary: summary, recAt: recAtNow };
    try { window.__talkConsentRecStamp = recAtNow || ''; } catch (eRb) {}
    var FT1 = '본 동의서는 국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1 시행 · 부가세 포함) 기준으로 작성했습니다.';
    /* v807g (steering) — 바닥글(고시 기준 + 근거 법령)은 지금 글씨 크기 그대로 A4 맨 끝줄에, 내용(서명 박스·잉크 포함)은 그 위까지만.
       바닥글 높이를 먼저 재서 «내용 한계선(limit)» 을 잡고, f 를 내려가며 맞춘 뒤 모자라면 vk 로 여백·행 높이를 균형 압축/확대한다. */
    function ftMetrics(f) {
      x.font = '700 ' + Math.round(f * 0.62) + 'px ' + DS_FT;
      var a = cvWrap(x, FT1, W - P * 2 - 8);
      x.font = '700 ' + Math.round(f * 0.56) + 'px ' + DS_FT;
      var b = cvWrap(x, DS_LAW_CONSENT, W - P * 2 - 8);
      var lh = f * 0.78, n = a.length + b.length;
      var lastBase = H - 20;
      var firstBase = lastBase - (n - 1) * lh;
      var topInk = firstBase - Math.round(f * 0.62) * 0.9;
      return { a: a, b: b, lh: lh, firstBase: firstBase, topInk: topInk, limit: topInk - 12 };
    }
    var useF = floorF, useVk = 1, fits = false, fm = null;
    /* 1단계: 글씨 크기(baseF..minF)는 지키고, 모자라면 0.78 배까지 행 높이·여백을 먼저 압축 */
    for (var f = baseF; f >= minF && !fits; f -= 1) {
      opt.dryCtx = x;
      for (var vkA = 1; vkA >= 0.78; vkA -= 0.02) {
        opt.vk = vkA; fm = ftMetrics(f);
        if (cvConsentDraw(null, W, P, f, c, opt) <= fm.limit) { useF = f; useVk = vkA; fits = true; break; }
      }
    }
    /* 2단계: 그래도 안 되면 글씨를 floorF 까지 더 줄여가며 0.68 배까지 압축 */
    for (var f2 = minF - 1; f2 >= floorF && !fits; f2 -= 1) {
      opt.dryCtx = x;
      for (var vkB = 1; vkB >= 0.68; vkB -= 0.02) {
        opt.vk = vkB; fm = ftMetrics(f2);
        if (cvConsentDraw(null, W, P, f2, c, opt) <= fm.limit) { useF = f2; useVk = vkB; fits = true; break; }
      }
    }
    if (!fits) { useF = floorF; useVk = 0.68; }
    /* 남는 공간이 있으면 1.2 배까지 살짝 늘려 A4 에 균형 있게 채운다 */
    if (fits) {
      for (var vk3 = useVk + 0.02; vk3 <= 1.2; vk3 += 0.02) {
        opt.vk = vk3; fm = ftMetrics(useF);
        if (cvConsentDraw(null, W, P, useF, c, opt) <= fm.limit) useVk = vk3; else break;
      }
    }
    opt.vk = useVk;
    var endYFinal = cvConsentDraw(x, W, P, useF, c, opt);
    /* 바닥글 — 줄바꿈으로 잘림 0% · v807c 실정보(업체명·전화) 제거 → 근거 법령 얇은 회색 각주 */
    fm = ftMetrics(useF);
    cv.__dsEndY = Math.round(endYFinal);
    x.fillStyle = '#64748b'; x.font = '700 ' + Math.round(useF * 0.62) + 'px ' + DS_FT;
    fm.a.forEach(function (ln, i) { x.fillText(ln, P + 4, fm.firstBase + i * fm.lh); });
    x.fillStyle = '#7b8794'; x.font = '700 ' + Math.round(useF * 0.56) + 'px ' + DS_FT;
    fm.b.forEach(function (ln, i) { x.fillText(ln, P + 4, fm.firstBase + (fm.a.length + i) * fm.lh); });
    cv.__dsF = useF; cv.__dsVk = useVk; cv.__dsFits = fits; cv.__dsFootTop = Math.round(fm.topInk); cv.__dsFirstFoot = Math.round(fm.firstBase);
    try { window.__talkDSInk = !!qdState.sigInk; } catch (eInk) {}
    return cv;
  }
  /* 바닥글 줄바꿈 검증용: 동의서·계산서 캔버스 바닥글 줄이 페이지 폭 안에 들어오는지 */
  function dsFooterCheck() {
    var W = 900, P = 34;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = 1273;
    var x = cv.getContext('2d');
    var f = 26;
    var texts = ['본 동의서는 국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1 시행 · 부가세 포함) 기준으로 작성했습니다.', '국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준'];
    var out = [];
    texts.forEach(function (t) {
      x.font = '700 ' + Math.round(f * 0.6) + 'px ' + DS_FT;
      var ls = cvWrap(x, t, W - P * 2 - 12);
      var mx = 0; ls.forEach(function (l) { mx = Math.max(mx, x.measureText(l).width); });
      out.push({ lines: ls.length, maxW: Math.round(mx), limit: W - P * 2 - 12, fits: mx <= W - P * 2 - 12 + 1 });
    });
    return out;
  }

  /* ══ v807d — 공식 11쪽 표준계산서 캔버스 1:1 드로잉 ═══════════════════════ */
  function cvInvoiceDraw(ctx, W, P, f, c, att, opt) {
    var x = ctx || opt.dryCtx, dry = !ctx, y = P, FT = DS_FT;
    /* v807g (steering) — A4 하단 빈 공간 없이 꽉 채우기: 행 높이·여백을 vk(>=1) 배율로 시원하게 늘린다 */
    var vk = (opt && opt.vk) ? opt.vk : 1;
    var gy = Math.round(8 * (1 + (vk - 1) * 0.45));
    if (!dry) cvHeader(x, W, P, '차량 견인·구난 운임 요금 표준계산서', '국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준', '', '', '', null);
    y += 96 + 6;
    var rd = opt.rowsData;
    var valF = Math.round(f * 0.62), labF = Math.round(f * 0.52);
    var avail = W - P * 2, gap = 8;
    var lw = Math.round(avail * 0.40), rw = avail - gap - lw;
    var vw = Math.round(valF * 1.55), kw = Math.round(valF * 4.6);

    /* 보험사 / 접수 번호 */
    if (!dry) {
      x.fillStyle = '#0b2d4d'; x.font = '800 ' + valF + 'px ' + FT;
      x.fillText('보험사 : ' + (opt.insCo || ''), P + 2, y + valF);
      x.fillText('접수 번호 : ' + (opt.insNo || ''), P + Math.round(avail * 0.5), y + valF);
    }
    y += Math.round(valF * 1.36);

    function boxCell(bx, by, bw, bh, fill) {
      if (dry) return;
      x.fillStyle = fill || '#ffffff'; x.fillRect(bx, by, bw, bh);
      x.strokeStyle = '#a9cbe8'; x.lineWidth = 1; x.strokeRect(bx, by, bw, bh);
    }
    function vLabel(txt, bx, by, bw, bh) {
      if (dry) return;
      x.save(); x.fillStyle = '#0b3f6e'; x.font = '900 ' + Math.round(valF * 0.92) + 'px ' + FT;
      x.textAlign = 'center'; x.textBaseline = 'middle';
      var chars = Array.from(txt); var sp = Math.min(bh / (chars.length + 0.5), valF * 1.25);
      var y0 = by + bh / 2 - (chars.length - 1) * sp / 2;
      chars.forEach(function (ch, i) { x.fillText(ch, bx + bw / 2, y0 + i * sp); });
      x.restore();
    }

    /* ── 박스 1: 피견인차 | 공급자 ── */
    var rows1 = 4, rh1 = Math.round(valF * 1.5 * vk), bh1 = rows1 * rh1;
    var when = opt.towDate || dsStamp();
    var lrows = [['견인일자 :', when], ['차    명 :', opt.carName || ''], ['차량번호 :', opt.car || ''], ['연  락  처 :', opt.ownerTel || '']];
    var supRows = [
      { k: '등록번호', v: '000-00-00000' },
      { k: '상  호', v: '○○렉카', k2: '대표자', v2: '홍길동' },
      { k: '사업장소재지', v: '○○시 ○○구 ○○로 00' },
      { k: '업  태', v: '운송업', k2: '종목', v2: '구난형 특수자동차' }
    ];
    if (!dry) {
      var lx = P, rx = P + lw + gap;
      boxCell(lx, y, lw, bh1); boxCell(rx, y, rw, bh1);
      /* 왼쪽: 피견인차 */
      x.strokeStyle = '#b7d4ec'; x.lineWidth = 1;
      for (var i = 1; i < rows1; i++) { x.beginPath(); x.moveTo(lx, y + i * rh1); x.lineTo(lx + lw, y + i * rh1); x.stroke(); }
      x.beginPath(); x.moveTo(lx + vw, y); x.lineTo(lx + vw, y + bh1); x.stroke();
      x.beginPath(); x.moveTo(lx + vw + kw, y); x.lineTo(lx + vw + kw, y + bh1); x.stroke();
      vLabel('피견인차', lx, y, vw, bh1);
      x.textBaseline = 'middle';
      lrows.forEach(function (r, j) {
        var ry = y + j * rh1;
        x.fillStyle = '#3a6084'; x.font = '800 ' + labF + 'px ' + FT; x.fillText(r[0], lx + vw + 5, ry + rh1 / 2);
        x.fillStyle = '#0b2d4d'; x.font = '900 ' + valF + 'px ' + FT;
        var vs = cvWrap(x, r[1] || '', lw - vw - kw - 10);
        x.fillText(vs[0] || '', lx + vw + kw + 4, ry + rh1 / 2);
      });
      /* 오른쪽: 공급자 */
      var kwS = Math.round(valF * 6.1), kwS2 = Math.round(valF * 2.7);
      var innerW = rw - vw;
      var rv1W = Math.round((innerW - kwS - kwS2) * 0.44), rv2W = innerW - kwS - rv1W - kwS2;
      x.strokeStyle = '#b7d4ec';
      for (var i2 = 1; i2 < rows1; i2++) { x.beginPath(); x.moveTo(rx, y + i2 * rh1); x.lineTo(rx + rw, y + i2 * rh1); x.stroke(); }
      x.beginPath(); x.moveTo(rx + vw, y); x.lineTo(rx + vw, y + bh1); x.stroke();
      x.beginPath(); x.moveTo(rx + vw + kwS, y); x.lineTo(rx + vw + kwS, y + bh1); x.stroke();
      /* 두 쌍 행(1·3행)의 추가 세로선 */
      [1, 3].forEach(function (ri) {
        var ty = y + ri * rh1;
        x.beginPath(); x.moveTo(rx + vw + kwS + rv1W, y); x.lineTo(rx + rw, y); x.stroke();
        x.strokeRect(rx + vw + kwS, ty, rv1W, rh1); x.strokeRect(rx + vw + kwS + rv1W, ty, kwS2, rh1); x.strokeRect(rx + vw + kwS + rv1W + kwS2, ty, rv2W, rh1);
      });
      vLabel('공급자', rx, y, vw, bh1);
      supRows.forEach(function (r, j) {
        var ry = y + j * rh1, cy = ry + rh1 / 2;
        x.fillStyle = '#3a6084'; x.font = '800 ' + labF + 'px ' + FT; x.fillText(r.k, rx + vw + 4, cy);
        x.fillStyle = '#0b2d4d'; x.font = '900 ' + Math.round(valF * 0.92) + 'px ' + FT;
        if (r.k2) {
          x.fillText(cvWrap(x, r.v, rv1W - 8)[0], rx + vw + kwS + 4, cy);
          x.fillStyle = '#3a6084'; x.font = '800 ' + labF + 'px ' + FT; x.fillText(r.k2, rx + vw + kwS + rv1W + 4, cy);
          x.fillStyle = '#0b2d4d'; x.font = '900 ' + Math.round(valF * 0.92) + 'px ' + FT;
          x.fillText(cvWrap(x, r.v2, rv2W - 6)[0], rx + vw + kwS + rv1W + kwS2 + 4, cy);
        } else {
          x.fillText(cvWrap(x, r.v, innerW - kwS - 8)[0], rx + vw + kwS + 4, cy);
        }
      });
      x.textBaseline = 'alphabetic';
    }
    /* 공급자 가상 예시 줄 */
    var exF = Math.round(valF * 0.6);
    x.font = '700 ' + exF + 'px ' + FT;
    var exTxt = '예: ○○렉카 · 대표 홍길동 · 사업자등록번호 000-00-00000 · 연락처 010-0000-0000 · 주소: ○○시 ○○구 ○○로 00';
    var exLs = cvWrap(x, exTxt, rw - 4);
    if (!dry) {
      x.fillStyle = '#94a3b8'; x.font = '700 ' + exF + 'px ' + FT;
      exLs.forEach(function (ln, j) { x.fillText(ln, P + lw + gap, y + bh1 + exF + j * Math.round(exF * 1.25)); });
    }
    y += bh1 + exLs.length * Math.round(exF * 1.25) + gy;

    /* ── 박스 2: 견인차 ── */
    var tF = Math.round(valF * 0.88);
    x.font = '800 ' + tF + 'px ' + FT;
    var tw = avail - vw - 12;
    var trows = [
      '○ 차량번호 : ' + (opt.truck || '') + '     ○ 작업자(운송종사자)명 : ' + (opt.worker || ''),
      '○ 견인지 : ' + (opt.towFrom || '') + '     ○ 경유지 : ' + (opt.via || '') + '     ○ 도착지 : ' + (opt.towTo || ''),
      '○ 견인시작일시 : ' + (opt.towStart || '') + '     ○ 견인도착일시 : ' + (opt.towEnd || '')
    ];
    var tlines = trows.map(function (t) { x.font = '800 ' + tF + 'px ' + FT; return cvWrap(x, t, tw); });
    var tlh = Math.round(tF * 1.3);
    var trhs = tlines.map(function (ls) { return Math.max(Math.round(valF * 1.5 * vk), ls.length * tlh + 8); });
    var bh2 = trhs.reduce(function (a, b) { return a + b; }, 0);
    if (!dry) {
      boxCell(P, y, avail, bh2);
      x.strokeStyle = '#b7d4ec'; x.lineWidth = 1;
      x.beginPath(); x.moveTo(P + vw, y); x.lineTo(P + vw, y + bh2); x.stroke();
      var ty2 = y;
      trhs.forEach(function (rh, j) { if (j > 0) { x.beginPath(); x.moveTo(P, ty2); x.lineTo(P + avail, ty2); x.stroke(); } ty2 += rh; });
      vLabel('견인차', P, y, vw, bh2);
      ty2 = y;
      x.fillStyle = '#27496b'; x.textBaseline = 'middle';
      tlines.forEach(function (ls, j) {
        x.font = '800 ' + tF + 'px ' + FT;
        var ny = ty2 + trhs[j] / 2 - (ls.length - 1) * tlh / 2;
        ls.forEach(function (ln, k) { x.fillText(ln, P + vw + 6, ny + k * tlh); });
        ty2 += trhs[j];
      });
      x.textBaseline = 'alphabetic';
    }
    y += bh2 + gy;

    /* ── 본 표: 구분 | 산출내역 | 금액 | 비고 ──
       v807g (steering) — 글자 크기를 키워도 산출내역 칸이 좁아져 줄바꿈되지 않게, 칸 너비 기준은 기본 크기(colF)로 고정 */
    var cf = (opt && opt.colF) ? opt.colF : f;
    var vcol = Math.round(valF * 1.55), cg = Math.round(cf * 7.2), ca = Math.round(cf * 4.1), cr = Math.round(cf * 2.5);
    var cd = avail - vcol - cg - ca - cr;
    var nameF = Math.min(Math.round(f * 0.56), Math.round(cf * 0.62)), detF = Math.round(f * 0.48);   /* v807g — 구분 칸 글씨는 칸 너비를 넘지 않게 상한 */
    var lhN = Math.round(nameF * 1.2), lhD = Math.round(detF * 1.22);
    var hh = Math.round(valF * 1.4 * vk);
    var subH = Math.round(valF * 1.34 * vk), grandH = Math.round(valF * 1.62 * vk);

    /* 1차 측정: 각 행 높이 */
    var groups = rd.rows.map(function (g) {
      var items = g.items.map(function (it) {
        x.font = '900 ' + nameF + 'px ' + FT;
        var nl = [];
        (it.nameLines || [it.name]).forEach(function (ln) { cvWrap(x, ln, cg - 8).forEach(function (w) { nl.push(w); }); });
        x.font = '700 ' + detF + 'px ' + FT;
        var dl = [];
        String(it.detail || '').split('\n').forEach(function (ln) { if (ln !== '') cvWrap(x, ln, cd - 10).forEach(function (w) { dl.push(w); }); else dl.push(''); });
        var rh = Math.max(Math.round(valF * 1.42 * vk), Math.max(nl.length * lhN, dl.length * lhD) + 8);
        return { it: it, nl: nl, dl: dl, rh: rh };
      });
      var top = y;   /* placeholder — 실제 y 는 아래에서 계산 */
      var gh = items.reduce(function (a, b) { return a + b.rh; }, 0) + subH;
      return { g: g, items: items, gh: gh };
    });

    if (!dry) {
      /* 헤더 행 */
      x.fillStyle = '#0d4a7a'; x.fillRect(P, y, avail, hh);
      x.fillStyle = '#e8f4ff'; x.fillRect(P, y, vcol, hh);
      x.strokeStyle = '#0d4a7a'; x.lineWidth = 1; x.strokeRect(P, y, avail, hh);
      x.strokeStyle = '#a9cbe8'; x.strokeRect(P, y, vcol, hh);
      x.fillStyle = '#ffffff'; x.font = '900 ' + Math.round(valF * 0.86) + 'px ' + FT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('구분', P + vcol + cg / 2, y + hh / 2);
      x.fillText('산출내역', P + vcol + cg + cd / 2, y + hh / 2);
      x.fillText('금액', P + vcol + cg + cd + ca / 2, y + hh / 2);
      x.fillText('비고', P + vcol + cg + cd + ca + cr / 2, y + hh / 2);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    }
    y += hh;

    groups.forEach(function (gr, gi) {
      var topY = y;
      gr.items.forEach(function (row, ri) {
        var it = row.it, rh = row.rh;
        if (!dry) {
          x.fillStyle = ri % 2 ? '#fbfdff' : '#ffffff'; x.fillRect(P + vcol, y, avail - vcol, rh);
          x.strokeStyle = '#c7def5'; x.lineWidth = 1; x.strokeRect(P + vcol, y, cg, rh); x.strokeRect(P + vcol + cg, y, cd, rh);
          x.strokeRect(P + vcol + cg + cd, y, ca, rh); x.strokeRect(P + vcol + cg + cd + ca, y, cr, rh);
          /* 구분(이름) */
          x.fillStyle = '#10233f'; x.font = '900 ' + nameF + 'px ' + FT; x.textBaseline = 'middle';
          var ny = y + rh / 2 - (row.nl.length - 1) * lhN / 2;
          row.nl.forEach(function (ln, k) { x.fillText(ln, P + vcol + 4, ny + k * lhN); });
          /* 산출내역 */
          x.fillStyle = '#33506b'; x.font = '700 ' + detF + 'px ' + FT;
          var dy = y + rh / 2 - (row.dl.length - 1) * lhD / 2;
          row.dl.forEach(function (ln, k) { x.fillText(ln, P + vcol + cg + 5, dy + k * lhD); });
          /* 금액 */
          x.fillStyle = it.amount ? '#0b2d4d' : '#b6c4d4'; x.font = '900 ' + Math.round(valF * 0.9) + 'px ' + FT; x.textAlign = 'right';
          x.fillText(it.amount ? cvMoney(it.amount) + '원' : '', P + vcol + cg + cd + ca - 4, y + rh / 2);
          /* 비고 */
          x.fillStyle = '#64748b'; x.font = '800 ' + Math.round(valF * 0.62) + 'px ' + FT; x.textAlign = 'center';
          var nt = String(it.note || '').split(' ');
          if (nt.join('').length > 5) { x.fillText(nt.slice(0, 2).join(' '), P + vcol + cg + cd + ca + cr / 2, y + rh / 2 - valF * 0.34); x.fillText(nt.slice(2).join(' '), P + vcol + cg + cd + ca + cr / 2, y + rh / 2 + valF * 0.34); }
          else if (it.note) x.fillText(it.note, P + vcol + cg + cd + ca + cr / 2, y + rh / 2);
          x.textAlign = 'left'; x.textBaseline = 'alphabetic';
        }
        y += rh;
      });
      /* 소계 행 (구분+산출내역 병합) */
      if (!dry) {
        x.fillStyle = '#eef7ff'; x.fillRect(P + vcol, y, cg + cd + ca + cr, subH);
        x.strokeStyle = '#c7def5'; x.lineWidth = 1; x.strokeRect(P + vcol, y, cg + cd, subH); x.strokeRect(P + vcol + cg + cd, y, ca, subH); x.strokeRect(P + vcol + cg + cd + ca, y, cr, subH);
        x.fillStyle = '#0b3f6e'; x.font = '900 ' + Math.round(valF * 0.86) + 'px ' + FT; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(gr.g.sub.label, P + vcol + (cg + cd) / 2, y + subH / 2);
        x.textAlign = 'right'; x.fillText(cvMoney(gr.g.sub.amount) + '원', P + vcol + cg + cd + ca - 4, y + subH / 2);
        x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      }
      y += subH;
      /* 구분 병합 셀(할증적용 / 할증미적용) */
      if (!dry) {
        x.fillStyle = '#e8f4ff'; x.fillRect(P, topY, vcol, gr.gh);
        x.strokeStyle = '#a9cbe8'; x.lineWidth = 1; x.strokeRect(P, topY, vcol, gr.gh);
        x.fillStyle = gi === 0 ? '#2563eb' : '#f97316'; x.fillRect(P, topY, 4, gr.gh);
        vLabel(gr.g.group, P, topY, vcol, gr.gh);
      }
    });

    /* 청구 합계 (소계 ①+②) */
    if (!dry) {
      x.fillStyle = '#e8f4ff'; x.fillRect(P, y, avail, grandH);
      x.strokeStyle = '#a9cbe8'; x.lineWidth = 1.2; x.strokeRect(P, y, avail, grandH);
      x.beginPath(); x.moveTo(P + vcol + cg + cd, y); x.lineTo(P + vcol + cg + cd, y + grandH); x.stroke();
      x.beginPath(); x.moveTo(P + vcol + cg + cd + ca, y); x.lineTo(P + vcol + cg + cd + ca, y + grandH); x.stroke();
      x.fillStyle = '#0b3f6e'; x.font = '900 ' + Math.round(valF * 0.9) + 'px ' + FT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('청구 합계 (소계 ①+②)', P + (vcol + cg + cd) / 2, y + grandH / 2);
      x.fillStyle = '#1d4ed8'; x.font = '900 ' + Math.round(valF * 1.18) + 'px ' + FT; x.textAlign = 'right';
      x.fillText(cvMoney(rd.total) + '원', P + vcol + cg + cd + ca - 4, y + grandH / 2);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    }
    y += grandH + gy;

    /* 특이사항 — v807e: 제목 '특이사항' 줄과 본문('없음') 첫 줄 사이 여유 확보(겹침 제거) */
    var memo = String(ds.note || '').trim() || '없음';
    var noteF = Math.round(f * 0.64);
    x.font = '700 ' + noteF + 'px ' + FT;
    var mLs = cvWrap(x, memo, W - P * 2 - 24);
    if (att.attach) { mLs = mLs.slice(0, 2); if (String(ds.note || '').trim().length > 30) mLs.push('… (세부 특이사항은 [별첨] 2장 참조)'); }
    var refLs = att.attach ? cvWrap(x, '📎 추가·특이사항 ' + att.lines + '줄' + (att.receipts ? ' · 영수증 ' + att.receipts + '장' : '') + ' — 세부 내역과 영수증은 [별첨] 2장을 참조하세요.', W - P * 2 - 24) : [];
    var noteLH = Math.round(noteF * 1.26);
    var noteHeadY = Math.round(noteF * 1.28);
    var noteTop = Math.round(noteF * 2.56);
    var memoLastY = noteTop + Math.max(0, mLs.length - 1) * noteLH;
    var refStartY = memoLastY + Math.round(noteF * 1.62);
    var noteH = refLs.length ? (refStartY + Math.max(0, refLs.length - 1) * Math.round(noteF * 1.05) + Math.round(noteF * 0.72)) : (memoLastY + Math.round(noteF * 0.72));
    if (!dry) {
      cvRR(x, P, y, W - P * 2, noteH, 8); x.fillStyle = '#f8fbff'; x.fill(); x.strokeStyle = '#dbeafe'; x.lineWidth = 1.2; x.stroke();
      x.fillStyle = '#0d4c74'; x.font = '900 ' + Math.round(noteF * 0.94) + 'px ' + FT; x.fillText('특이사항', P + 12, y + noteHeadY);
      x.fillStyle = '#1f2937'; x.font = '700 ' + noteF + 'px ' + FT;
      mLs.forEach(function (ln, i) { x.fillText(ln, P + 12, y + noteTop + i * noteLH); });
      if (refLs.length) {
        x.fillStyle = '#b45309'; x.font = '900 ' + Math.round(noteF * 0.94) + 'px ' + FT;
        var ry = y + refStartY;
        refLs.forEach(function (ln, i) { x.fillText(ln, P + 12, ry + i * Math.round(noteF * 1.05)); });
      }
    }
    y += noteH + gy;
    return y;
  }
  function dsInvoiceDry(c, att, f) {
    c = c || dsCalc(); att = att || dsAttachInfo();
    var cv = document.createElement('canvas'); cv.width = 900; cv.height = 1273;
    var x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 900, 1273);
    var paperCss = (dsEls && dsEls.invPaper && dsEls.invPaper.clientWidth) || 356;
    var k = 900 / Math.max(300, Math.min(520, paperCss));
    var rd = dsInvoiceRows(c, att);
    var opt = dsInvOpt(c); opt.rowsData = rd; opt.dryCtx = x;
    return { endY: cvInvoiceDraw(null, 900, 34, f, c, att, opt), baseF: Math.round(12.2 * k), minF: Math.round(10.5 * k), H: 1273 };
  }
  function dsInvoiceCanvasPage1(c, att) {
    c = c || dsCalc(); att = att || dsAttachInfo();
    var W = 900, H = 1273, P = 34;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    var paperCss = (dsEls && dsEls.invPaper && dsEls.invPaper.clientWidth) || 356;
    var k = W / Math.max(300, Math.min(520, paperCss));
    var baseF = Math.round(12.2 * k), minF = Math.round(10.5 * k);
    var rd = dsInvoiceRows(c, att);
    var opt = dsInvOpt(c); opt.rowsData = rd;
    var useF = minF, fits = false, useVk = 1;
    var ftLines = ['국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준', DS_LAW_FEE];
    /* v807g (steering) — «※ 계산방법 : …» 삭제로 생긴 하단 빈 공간까지 꽉 채우기:
       글자 크기를 baseF 위(maxF)까지 키워 보고, 남는 공간은 행 높이·여백 배율(vk)로 균형 있게 늘려 A4 한 장에 딱 맞춘다.
       (2줄 이상 메모가 들어와도 H - ftH 안에 들어오는 가장 큰 조합을 고르므로 fits=true · 무잘림 유지) */
    var maxF = Math.max(baseF, Math.round(14.0 * k));
    opt.colF = baseF;   /* 표 칸 너비 기준은 기본 크기로 고정(글자만 시원하게 커진다) */
    for (var f = maxF; f >= minF; f -= 1) {
      opt.dryCtx = x; opt.vk = 1;
      x.font = '700 ' + Math.round(f * 0.56) + 'px ' + DS_FT;
      var fn = 0; ftLines.forEach(function (l) { fn += cvWrap(x, l, W - P * 2 - 12).length; });
      var ftH = fn * (Math.round(f * 0.56) + 4) + 16;
      var endY = cvInvoiceDraw(null, W, P, f, c, att, opt);
      if (endY > H - ftH) continue;
      var bestVk = 1;
      for (var vk2 = 1.01; vk2 <= 2.0; vk2 += 0.01) {
        opt.vk = vk2;
        var e2 = cvInvoiceDraw(null, W, P, f, c, att, opt);
        if (e2 <= H - ftH) bestVk = vk2; else break;
      }
      opt.vk = bestVk; useVk = bestVk; useF = f; fits = true; break;
    }
    opt.vk = useVk;
    cvInvoiceDraw(x, W, P, useF, c, att, opt);
    cvFooter(x, W, P, H, ['국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준', DS_LAW_FEE], useF * 0.58);
    cv.__dsF = useF; cv.__dsFits = fits; cv.__dsVk = useVk;
    return cv;
  }
  async function dsInvoiceCanvasAttach(c, att) {
    c = c || dsCalc(); att = att || dsAttachInfo();
    if (!att.attach) return null;
    var W = 900, H = 1273, P = 34;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    var f = 26, FT = DS_FT, y = P;
    /* 헤더 */
    var g = x.createLinearGradient(P, P, P + W * 0.78, P + 84);
    g.addColorStop(0, '#1d4ed8'); g.addColorStop(0.52, '#1f66d8'); g.addColorStop(1, '#0284c7');
    cvRR(x, P, P, W - P * 2, 84, 16); x.fillStyle = g; x.fill();
    x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '700 17px ' + FT; x.fillText('표준요금 계산서 [별첨]', P + 18, P + 30);
    x.fillStyle = '#ffffff'; x.font = '900 31px ' + FT; x.fillText('[별첨] 특이사항 · 세부 내역 · 영수증 사진', P + 18, P + 68);
    x.textAlign = 'right'; x.fillStyle = '#d9f6ff'; x.font = '900 19px ' + FT;
    x.fillText((ds.carNo || '차량') + (ds.carType ? ' · ' + ds.carType : ''), W - P - 16, P + 34);
    x.fillStyle = 'rgba(255,255,255,.88)'; x.font = '700 16px ' + FT; x.fillText(ds.when || dsStamp(), W - P - 16, P + 62);
    x.textAlign = 'left';
    y += 84 + 12;
    /* 1. 특이사항 */
    var memo = String(ds.note || '').trim() || '없음';
    x.font = '700 ' + f + 'px ' + FT;
    var mLs = cvWrap(x, memo, W - P * 2 - 28);
    var mLH = f * 1.36, secH = Math.round(f * 1.9) + mLs.length * mLH + 12;
    cvRR(x, P, y, W - P * 2, secH, 12); x.fillStyle = '#f8fbff'; x.fill(); x.strokeStyle = '#dbeafe'; x.lineWidth = 1.4; x.stroke();
    x.fillStyle = '#0d4c74'; x.font = '900 22px ' + FT; x.fillText('① 특이사항', P + 14, y + 30);
    x.fillStyle = '#1f2937'; x.font = '700 ' + f + 'px ' + FT;
    mLs.forEach(function (ln, i) { x.fillText(ln, P + 14, y + 54 + i * mLH); });
    y += secH + 12;
    /* 2. 세부 내역 */
    var details = [];
    c.extras.forEach(function (e) { if (e.name || e.amount || e.receipt) details.push({ cat: 'purple', nm: e.name || dsExtraLabel(e.cat), dt: dsExtraLabel(e.cat) + (e.receipt ? ' · 영수증 첨부' : ''), am: e.amount }); });
    c.extras.forEach(function (e) { if (e.receipt) { /* 영수증 캡션용은 아래에서 */ } });
    var allLines = dsSummaryLines(c);
    var dF = 24, dLH = dF * 1.3;
    var dHeadH = 38, dRowH = Math.max(30, Math.round(dLH + 10)), dFootH = 42;
    var detH = dHeadH + allLines.length * dRowH + 16;
    if (y + detH + 150 + 40 > H - 30) { /* 공간 부족 시 폰트 축소 */
      var room = (H - 30 - y - 150 - dHeadH - 60);
      dRowH = Math.max(24, Math.floor(room / Math.max(1, allLines.length)));
    }
    cvRR(x, P, y, W - P * 2, detH, 12); x.fillStyle = '#ffffff'; x.fill(); x.strokeStyle = '#dbeafe'; x.lineWidth = 1.4; x.stroke();
    x.fillStyle = '#0d4c74'; x.font = '900 22px ' + FT; x.fillText('② 세부 내역 (요금표 선택 항목 전체)', P + 14, y + 30);
    allLines.forEach(function (ln, i) {
      var ry = y + dHeadH + i * dRowH;
      x.fillStyle = i % 2 ? '#f8fbff' : '#ffffff'; x.fillRect(P + 8, ry, W - P * 2 - 16, dRowH - 1);
      x.strokeStyle = '#e6effb'; x.lineWidth = 1; x.beginPath(); x.moveTo(P + 8, ry + dRowH - 1); x.lineTo(W - P - 8, ry + dRowH - 1); x.stroke();
      x.fillStyle = '#17324f'; x.font = '700 ' + Math.min(24, dRowH - 10) + 'px ' + FT;
      var t = cvWrap(x, ln, W - P * 2 - 32)[0];
      x.fillText(t, P + 14, ry + dRowH * 0.68);
    });
    y += detH + 12;
    /* 3. 영수증 사진 */
    var rc = c.extras.filter(function (e) { return e.receipt; });
    var rHeadH = 40;
    var avail = H - 34 - y;
    if (avail < 120) avail = 120;
    cvRR(x, P, y, W - P * 2, avail, 12); x.fillStyle = '#fbf7ff'; x.fill(); x.strokeStyle = '#e9d5ff'; x.lineWidth = 1.4; x.stroke();
    x.fillStyle = '#6b21a8'; x.font = '900 22px ' + FT; x.fillText('③ 영수증 사진 (' + rc.length + '장)', P + 14, y + 30);
    if (!rc.length) {
      x.fillStyle = '#8b5cf6'; x.font = '700 23px ' + FT; x.fillText('첨부된 영수증 사진이 없습니다.', P + 14, y + 74);
    } else {
      var cols = rc.length === 1 ? 1 : 2, rows = Math.ceil(rc.length / cols);
      var gap = 10, boxW = (W - P * 2 - 28 - gap * (cols - 1)) / cols;
      var boxH = Math.min(300, Math.floor((avail - rHeadH - 16 - gap * (rows - 1)) / Math.max(1, rows)));
      for (var i = 0; i < rc.length; i++) {
        var e2 = rc[i];
        var bx = P + 14 + (i % cols) * (boxW + gap), by = y + rHeadH + Math.floor(i / cols) * (boxH + gap);
        cvRR(x, bx, by, boxW, boxH, 10); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#d8b4fe'; x.lineWidth = 1.2; x.stroke();
        var im = await dsLoadImg(e2.receipt);
        if (im) {
          var sc = Math.min((boxW - 16) / im.width, (boxH - 40) / im.height);
          var dw = im.width * sc, dh = im.height * sc;
          try { x.drawImage(im, bx + (boxW - dw) / 2, by + 8 + (boxH - 40 - dh) / 2, dw, dh); } catch (e3) {}
        }
        x.fillStyle = '#6b21a8'; x.font = '900 19px ' + FT;
        var cap = ((e2.name || dsExtraLabel(e2.cat)) + ' · ' + cvMoney(e2.amount) + '원');
        x.fillText(cvWrap(x, cap, boxW - 14)[0], bx + 8, by + boxH - 12);
      }
    }
    cvFooter(x, W, P, H, [DS_LAW_FEE + ' · 표준요금 계산서 [별첨]'], 15);
    return cv;
  }

  /* ══ v807f — 미리보기 전체 A4 뷰어 핀치 줌(1~4배) · 더블탭 확대/복귀 · 드래그 이동 · 100% 칩 ══ */
  var pvz = { scale: 1, tx: 0, ty: 0, pinch: null, drag: null, lastTap: 0, bound: false };

  function dsPrevZoomUi() {
    var chip = document.getElementById('dsPrevZoom');
    var pct = Math.round(pvz.scale * 100);
    if (chip) { chip.textContent = pct + '%'; chip.classList.toggle('is-zoom', pvz.scale > 1.01); chip.setAttribute('aria-label', '현재 배율 ' + pct + '% — 누르면 100%로 되돌리기'); }
    var body = document.getElementById('dsPrevBody');
    if (body) body.classList.toggle('is-zoomed', pvz.scale > 1.01);
    var stage = document.getElementById('dsPrevStage');
    if (stage) stage.style.transform = (pvz.scale > 1.0001 || Math.abs(pvz.tx) > 0.5 || Math.abs(pvz.ty) > 0.5)
      ? ('translate(' + pvz.tx.toFixed(1) + 'px,' + pvz.ty.toFixed(1) + 'px) scale(' + pvz.scale.toFixed(3) + ')') : '';
    try { window.__talkDSPrevZoom = { scale: Number(pvz.scale.toFixed(3)), tx: Math.round(pvz.tx), ty: Math.round(pvz.ty), pct: pct, zoomed: pvz.scale > 1.01 }; } catch (e0) {}
  }
  function dsPrevZoomMetrics() {
    var body = document.getElementById('dsPrevBody'), stage = document.getElementById('dsPrevStage');
    if (!body || !stage) return null;
    return { body: body, stage: stage, bw: body.clientWidth, bh: body.clientHeight, sw: stage.offsetWidth, sh: stage.offsetHeight, padTop: 8 };
  }
  function dsPrevClampXY() {
    var m = dsPrevZoomMetrics(); if (!m) return;
    var baseX = (m.bw - m.sw) / 2, baseY = m.padTop;
    var w = m.sw * pvz.scale, h = m.sh * pvz.scale;
    if (w <= m.bw) pvz.tx = (m.bw - w) / 2 - baseX;
    else pvz.tx = Math.max(m.bw - w - baseX, Math.min(-baseX, pvz.tx));
    if (h <= m.bh) pvz.ty = (m.bh - h) / 2 - baseY;
    else pvz.ty = Math.max(m.bh - h - baseY, Math.min(-baseY, pvz.ty));
  }
  function dsPrevZoomAt(newScale, mx, my) {
    /* mx,my = #dsPrevBody 기준 좌표 */
    var m = dsPrevZoomMetrics(); if (!m) return;
    newScale = Math.max(1, Math.min(4, newScale));
    var baseX = (m.bw - m.sw) / 2, baseY = m.padTop;
    if (pvz.scale <= 1.0001 && newScale > 1.0001) {
      /* 1배(스크롤 상태)에서 처음 확대: 현재 스크롤 위치를 이동값으로 흡수 */
      pvz.tx = 0; pvz.ty = -(m.body.scrollTop || 0);
      m.body.scrollTop = 0;
    }
    var ux = (mx - baseX - pvz.tx) / pvz.scale;
    var uy = (my - baseY - pvz.ty) / pvz.scale;
    pvz.scale = newScale;
    pvz.tx = mx - baseX - ux * newScale;
    pvz.ty = my - baseY - uy * newScale;
    if (newScale <= 1.0001) { pvz.tx = 0; pvz.ty = 0; }
    else dsPrevClampXY();
    dsPrevZoomUi();
  }
  function dsPrevZoomReset() {
    var m = dsPrevZoomMetrics();
    var restore = pvz.scale > 1.0001 ? (-pvz.ty) : null;
    pvz.scale = 1; pvz.tx = 0; pvz.ty = 0;
    dsPrevZoomUi();
    if (m && restore != null) { try { m.body.scrollTop = Math.max(0, restore); } catch (e1) {} }
    return true;
  }
  function dsPrevZoomInit() {
    var body = document.getElementById('dsPrevBody'), stage = document.getElementById('dsPrevStage');
    if (!body || !stage) return;
    if (pvz.bound) return; pvz.bound = true;
    function rel(e) { var r = body.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy) || 1; }
    function mid(t) { var r = body.getBoundingClientRect(); return { x: ((t[0].clientX + t[1].clientX) / 2) - r.left, y: ((t[0].clientY + t[1].clientY) / 2) - r.top }; }
    body.addEventListener('touchstart', function (e) {
      if (e.target && e.target.closest && e.target.closest('.ds-prev-ft')) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        if (pvz.scale <= 1.0001) { var m = dsPrevZoomMetrics(); if (m) { pvz.tx = 0; pvz.ty = -(m.body.scrollTop || 0); m.body.scrollTop = 0; } }
        pvz.pinch = { d0: dist(e.touches), s0: pvz.scale, mid0: mid(e.touches), tx0: pvz.tx, ty0: pvz.ty };
        pvz.drag = null;
        body.classList.add('is-pinching');
      } else if (e.touches.length === 1 && pvz.scale > 1.0001) {
        pvz.drag = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx0: pvz.tx, ty0: pvz.ty, moved: false };
      }
    }, { passive: false });
    body.addEventListener('touchmove', function (e) {
      if (pvz.pinch && e.touches.length === 2) {
        e.preventDefault();
        var p = pvz.pinch, ratio = dist(e.touches) / p.d0;
        var ns = Math.max(1, Math.min(4, p.s0 * ratio));
        var mm = mid(e.touches);
        var m = dsPrevZoomMetrics(); if (!m) return;
        var baseX = (m.bw - m.sw) / 2, baseY = m.padTop;
        var ux = (p.mid0.x - baseX - p.tx0) / p.s0;
        var uy = (p.mid0.y - baseY - p.ty0) / p.s0;
        pvz.scale = ns;
        pvz.tx = mm.x - baseX - ux * ns;
        pvz.ty = mm.y - baseY - uy * ns;
        if (ns > 1.0001) dsPrevClampXY();
        dsPrevZoomUi();
        return;
      }
      if (pvz.drag && e.touches.length === 1 && pvz.scale > 1.0001) {
        e.preventDefault();
        var t = e.touches[0], dx = t.clientX - pvz.drag.x0, dy = t.clientY - pvz.drag.y0;
        if (Math.abs(dx) + Math.abs(dy) > 3) { pvz.drag.moved = true; pvz.lastTap = 0; }
        pvz.tx = pvz.drag.tx0 + dx; pvz.ty = pvz.drag.ty0 + dy;
        dsPrevClampXY(); dsPrevZoomUi();
      }
    }, { passive: false });
    function touchEnd(e) {
      body.classList.remove('is-pinching');
      if (pvz.pinch) {
        if (!e.touches || e.touches.length === 0) {
          pvz.pinch = null;
          if (pvz.scale <= 1.0001) { var sc = Math.max(0, -pvz.ty); pvz.tx = 0; pvz.ty = 0; pvz.scale = 1; dsPrevZoomUi(); try { body.scrollTop = sc; } catch (e0) {} }
        } else if (e.touches.length === 1 && pvz.scale > 1.0001) {
          pvz.drag = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx0: pvz.tx, ty0: pvz.ty, moved: true };
          pvz.pinch = null;
        }
        pvz.lastTap = 0;
        return;
      }
      if (pvz.drag) {
        var wasDrag = pvz.drag.moved; pvz.drag = null;
        if (wasDrag) return;
      }
      /* 두 번 탭(더블탭) → 2배 확대 ↔ 100% 복귀 */
      if (e.changedTouches && e.changedTouches.length === 1) {
        var tt = e.changedTouches[0], now = Date.now();
        if (now - pvz.lastTap <= 340) {
          pvz.lastTap = 0;
          if (pvz.scale > 1.05) { dsPrevZoomReset(); return; }
          var pt = rel(tt); dsPrevZoomAt(2, pt.x, pt.y);
        } else pvz.lastTap = now;
      }
    }
    body.addEventListener('touchend', touchEnd, { passive: true });
    body.addEventListener('touchcancel', function () { pvz.pinch = null; pvz.drag = null; body.classList.remove('is-pinching'); }, { passive: true });
    body.addEventListener('dblclick', function (e) {
      var pt = rel(e);
      if (pvz.scale > 1.05) dsPrevZoomReset(); else dsPrevZoomAt(2, pt.x, pt.y);
    });
    /* 데스크톱 휠 + Ctrl 확대/축소 */
    body.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      var pt = rel(e);
      dsPrevZoomAt(pvz.scale * (e.deltaY < 0 ? 1.12 : 0.89), pt.x, pt.y);
    }, { passive: false });
    body.addEventListener('mousedown', function (e) {
      if (pvz.scale <= 1.0001 || e.button !== 0) return;
      pvz.drag = { x0: e.clientX, y0: e.clientY, tx0: pvz.tx, ty0: pvz.ty, moved: false, mouse: true };
      e.preventDefault();
    });
    window.addEventListener('mousemove', function (e) {
      if (!pvz.drag || !pvz.drag.mouse) return;
      pvz.tx = pvz.drag.tx0 + (e.clientX - pvz.drag.x0); pvz.ty = pvz.drag.ty0 + (e.clientY - pvz.drag.y0);
      if (Math.abs(e.clientX - pvz.drag.x0) + Math.abs(e.clientY - pvz.drag.y0) > 3) pvz.drag.moved = true;
      dsPrevClampXY(); dsPrevZoomUi();
    });
    window.addEventListener('mouseup', function () { if (pvz.drag && pvz.drag.mouse) pvz.drag = null; });
  }

  /* ══ 미리보기 · 저장 · 공유 ════════════════════════════════════════════ */
  function dsKindForPage() { return ds.page === 0 ? 'consent' : 'invoice'; }
  async function dsRenderCanvases(kind) {
    await dsLoadLogo();
    var c = dsCalc(), att = dsAttachInfo();
    if (kind === 'consent') {
      var cv0 = dsConsentCanvas(c);
      return [{ canvas: cv0, url: cv0.toDataURL('image/png'), name: dsFileBase('구난동의서') + '.png' }];
    }
    var pages = [];
    var c1 = dsInvoiceCanvasPage1(c, att);
    pages.push({ canvas: c1, url: c1.toDataURL('image/png'), name: dsFileBase('표준요금계산서') + '.png' });
    if (att.attach) {
      var c2 = await dsInvoiceCanvasAttach(c, att);
      if (c2) pages.push({ canvas: c2, url: c2.toDataURL('image/png'), name: dsFileBase('표준요금계산서') + '_별첨.png' });
    }
    return pages;
  }
  async function dsPreview(kind) {
    kind = kind || dsKindForPage();
    var pages = await dsRenderCanvases(kind);
    var stage = document.getElementById('dsPrevStage');
    var body = document.getElementById('dsPrevBody');
    if (stage) stage.innerHTML = pages.map(function (p, i) {
      return '<div class="ds-pvpage"><span class="ds-pvno">' + (pages.length > 1 ? (i === 0 ? '1장 · 요약' : '2장 · [별첨]') : 'A4 완성본') + '</span><img src="' + p.url + '" alt="' + esc(p.name) + '"></div>';
    }).join('');
    else if (body) body.innerHTML = pages.map(function (p, i) {
      return '<div class="ds-pvpage"><span class="ds-pvno">' + (pages.length > 1 ? (i === 0 ? '1장 · 요약' : '2장 · [별첨]') : 'A4 완성본') + '</span><img src="' + p.url + '" alt="' + esc(p.name) + '"></div>';
    }).join('');
    var ttl = document.getElementById('dsPrevTitle');
    if (ttl) ttl.textContent = (kind === 'consent' ? '구난동의서 [별지 제15호서식]' : '표준요금 계산서') + ' 미리보기';
    var sub = document.getElementById('dsPrevSub');
    if (sub) sub.textContent = pages.length + '장 · ' + pages[0].canvas.width + '×' + pages[0].canvas.height + 'px · A4 · 핀치로 확대';
    var pv = document.getElementById('dsPrev'); if (pv) pv.hidden = false;
    /* v807f — 미리보기를 열 때마다 100%로 초기화하고 핀치/더블탭/드래그를 붙인다 */
    pvz.scale = 1; pvz.tx = 0; pvz.ty = 0; pvz.pinch = null; pvz.drag = null; pvz.lastTap = 0;
    if (body) { try { body.scrollTop = 0; } catch (e0) {} }
    dsPrevZoomInit();
    dsPrevZoomUi();
    window.__talkDSPrev = { kind: kind, pages: pages.length, w: pages[0].canvas.width, h: pages[0].canvas.height };
    return window.__talkDSPrev;
  }
  function dsClosePreview() {
    var pv = document.getElementById('dsPrev'); if (pv) pv.hidden = true;
    pvz.scale = 1; pvz.tx = 0; pvz.ty = 0; pvz.pinch = null; pvz.drag = null; dsPrevZoomUi();
  }

  /* ══ v807h — 작성 화면 전면 개방(동의서·계산서) ═══════════════════════════
     · 평소: 핵심 요약 카드 + 검정 반투명 [⤢ 크게 열어 보기] · 문서 본문을 톡 해도 즉시 열린다
     · 전면 개방: 실제 입력·서명 화면을 100% 가로 폭으로 맞추고 --dsf 15px(14~16 범위) 큰 글씨로 작성
       · A4 세로 배율 축소 없음(세로 스크롤) · 표 오른쪽 끝(청구금액/비고) 잘림 0
     · 핀치 줌 100~400% · 더블탭 2배/복귀 · 확대 시 한 손가락 이동 · [100%] 칩 */
  var dsf = { open: false, kind: '', zoom: { scale: 1, tx: 0, ty: 0, pinch: null, drag: null, lastTap: 0, bound: false } };

  /* ══ v813 — 서류 3장 자동 100% 확장 ═══════════════════════════════════════
     · 서류 세트(동의서·요금표·계산서)가 열리면 상단 모니터를 «입력창 바로 위 경계»까지 자동 확장
       (1~5구간 행이 잘리지 않고 한눈에 · 스크롤 192px → 600px+)
     · 대화/입력칸을 누르면 잠시 접혔다가, 끝나면 자동으로 다시 100%
     · 닫기 · 다른 화면 · 뒤로가기로 나가면 열기 전 높이·고정 상태를 그대로 복원
     · 손으로 손잡이를 끌거나 [고정]/[말림]을 누르면 자동 확장은 해제(사용자 선택 존중) */
  var dsAuto = { active: false, prev: null };
  function dsAutoCancel() { if (dsAuto.active) { dsAuto.active = false; try { window.__talkDsAuto = { active: false }; } catch (e0) {} } }
  function dsAutoMax() {
    if (state.view !== 'docset') return false;
    var tot = root.clientHeight || window.innerHeight || 900, maxH = dragMaxPx();
    var pctS = (maxH / tot * 100).toFixed(2) + '%';
    var same = (state.mode === 'expanded' && !state.pin && !state.sizeLock && appPane.style.height === pctS && root.classList.contains('is-deep'));
    if (same) {
      try { window.__talkDsAuto = { active: true, h: Math.round(appPane.getBoundingClientRect().height), max: maxH, pct: Math.round(maxH / tot * 1000) / 10, view: state.view }; } catch (eD2s) {}
      return true;
    }
    state.mode = 'expanded'; root.setAttribute('data-mode', 'expanded');
    state.pin = false; root.setAttribute('data-pin', '0');
    state.sizeLock = ''; root.setAttribute('data-size', '');
    try { setMiniMode(false); } catch (eM0) {}
    appPane.style.height = pctS;
    try { syncDeepClass(); } catch (eD0) {}
    filmAnimUntil = Date.now() + 340;
    try { filmApply(); filmFollow(340); } catch (eD1) {}
    updateGrabLabel();
    var nowH = Math.round(appPane.getBoundingClientRect().height);
    try { window.__talkDsAuto = { active: true, h: nowH, max: maxH, pct: Math.round(nowH / tot * 1000) / 10, view: state.view }; } catch (eD2) {}
    return true;
  }
  function dsAutoExpand() {
    if (state.view !== 'docset') return false;
    if (!dsAuto.active) {
      dsAuto.prev = { pin: !!state.pin, sizeLock: state.sizeLock || '', mode: state.mode || 'expanded', h: appPane.style.height || '' };
    }
    dsAuto.active = true;
    noteActivity();
    try { console.log('[talk] docset auto 100% expand'); } catch (eL) {}
    return dsAutoMax();
  }
  function dsAutoRestore() {
    if (!dsAuto.active) return false;
    dsAuto.active = false;
    var p = dsAuto.prev || {}; dsAuto.prev = null;
    state.pin = !!p.pin; root.setAttribute('data-pin', state.pin ? '1' : '0');
    state.sizeLock = p.sizeLock || ''; root.setAttribute('data-size', state.sizeLock);
    state.mode = p.mode || 'expanded'; root.setAttribute('data-mode', state.mode);
    appPane.style.height = p.h || '';
    try { setMiniMode(state.mode === 'collapsed'); } catch (eR0) {}
    try { syncDeepClass(); } catch (eR1) {}
    filmAnimUntil = Date.now() + 340;
    try { filmApply(); filmFollow(340); } catch (eR2) {}
    updateGrabLabel();
    try { updateAuto(); } catch (eR3) {}
    try { window.__talkDsAuto = { active: false, restored: true, h: Math.round(appPane.getBoundingClientRect().height), mode: state.mode, pin: state.pin }; } catch (eR4) {}
    try { console.log('[talk] docset auto restore'); } catch (eL2) {}
    return true;
  }

  function dsLawLines(el) {
    if (!el) return 0;
    try {
      var rg = document.createRange(); rg.selectNodeContents(el);
      var rs = Array.prototype.slice.call(rg.getClientRects()).filter(function (x) { return x.width > 0.5 && x.height > 0.5; });
      var tops = [];
      rs.forEach(function (x) { if (!tops.some(function (t) { return Math.abs(t - x.top) < 2; })) tops.push(x.top); });
      return tops.length;
    } catch (e0) { return 0; }
  }
  /* v807h — 계산서 하단 «근거 법령:» 이 «환급)» 만 4번째 줄로 떨어지지 않게 미세 폰트·자간 조정으로 3줄 정렬(8.0~8.8px 유지) */
  function dsFitLaw3(el) {
    if (!el) return 0;
    if (!el.__lawBase) {
      try { el.__lawBase = parseFloat(getComputedStyle(el).fontSize) || 8.8; } catch (e0) { el.__lawBase = 8.8; }
      try { el.__lawLS = parseFloat(getComputedStyle(el).letterSpacing) || -0.15; } catch (e1) { el.__lawLS = -0.15; }
    }
    var fs = Math.max(8.0, Math.min(10, el.__lawBase));
    var ls = el.__lawLS;
    el.style.fontSize = fs.toFixed(2) + 'px'; el.style.letterSpacing = ls.toFixed(2) + 'px';
    var lines = dsLawLines(el), guard = 0;
    while (lines > 3 && fs > 8.001 && guard++ < 12) {
      fs = Math.round((fs - 0.2) * 100) / 100; if (fs < 8) fs = 8;
      ls = Math.round((ls - 0.05) * 100) / 100;
      el.style.fontSize = fs.toFixed(2) + 'px'; el.style.letterSpacing = ls.toFixed(2) + 'px';
      lines = dsLawLines(el);
    }
    el.setAttribute('data-law-lines', String(lines)); el.setAttribute('data-law-fs', fs.toFixed(2));
    try { window.__talkDSLaw = { lines: lines, fs: fs, ls: ls, max: 3 }; } catch (e2) {}
    return lines;
  }

  function dsFullIsOpen() { return !!dsf.open; }
  function dsFullPaperOf(kind) { return kind === 'consent' ? (dsEls && dsEls.consPaper) : (dsEls && dsEls.invPaper); }
  function dsFullTexts(kind) {
    if (kind === 'consent') return { title: '구난동의서 · 별지 제15호서식', sub: '100% 가로 폭 · 14~16px 큰 글씨 입력·서명 · 핀치 100~400%' };
    return { title: '표준요금 계산서', sub: '100% 가로 폭 · 14~16px 큰 글씨 · 핀치 100~400%' };
  }
  /* 전면 개방 작성: --dsf 15px(14~16) · 가로 넘침은 14px 하한까지 미세 축소 · 세로는 A4 제한 없이 스크롤 */
  function dsFitFullPaper(paper) {
    if (!paper) return null;
    var fs = 15;
    paper.style.setProperty('--dsf', fs + 'px');
    var w = Math.round(paper.getBoundingClientRect().width) || paper.clientWidth || 0;
    var limit = window.__dsFullRightLimit || 9999;
    function overX() {
      try {
        if (paper.scrollWidth > paper.clientWidth + 1) return true;
        var pr = paper.getBoundingClientRect().right;
        if (pr > limit + 0.5) return true;
        var els = paper.querySelectorAll('#dsInvTbl, #dsInvOwnBox, #dsInvSupBox, #dsInvTruckBox, .ds-cinfo, #dsInvoiceLaw, #dsConsentLaw, .ds-cagree, .ds-cnote');
        for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.width > 0 && r.right > pr + 1) return true; }
        var ams = paper.querySelectorAll('#dsInvTbl td, #dsInvTbl th');
        for (var j = 0; j < ams.length; j++) { var ra = ams[j].getBoundingClientRect(); if (ra.width > 0 && ra.right > pr + 1) return true; }
      } catch (e0) { return false; }
      return false;
    }
    var guard = 0;
    while (overX() && fs > 14.001 && guard++ < 8) { fs = Math.round((fs - 0.5) * 10) / 10; paper.style.setProperty('--dsf', fs + 'px'); }
    try { Array.prototype.forEach.call(paper.querySelectorAll('.ds-law'), dsFitLaw3); } catch (eLaw1) {}
    var h = Math.round(paper.getBoundingClientRect().height);
    paper.setAttribute('data-fullpx', String(fs));
    paper.setAttribute('data-fitpx', String(fs));
    paper.setAttribute('data-fits', '1');
    paper.setAttribute('data-h', String(h));
    paper.setAttribute('data-a4', String(Math.round(w * 1.4142)));
    var ovx = overX();
    try { window.__talkDSFullFit = { fs: fs, w: w, h: h, overflowX: ovx }; } catch (e1) {}
    return { fs: fs, w: w, h: h, fits: true, a4: Math.round(w * 1.4142), overflowX: ovx };
  }

  function dsRenderSums(c) {
    if (!dsEls) return;
    if (!c) { try { c = dsCalc(); } catch (e0) {} }
    if (!c) return;
    /* v808 — 핵심 요약 1줄 압축 · «차량 차량번호» 중복 제거 · [⤢ 크게 보기] 같은 줄 */
    function dsSumCar() {
      var cn = String(ds.carNo || '').trim(), ct = String(ds.carType || '').trim();
      if (!cn) return '차량 미입력';
      return cn + (ct ? ' ' + ct : '');
    }
    var cs = document.getElementById('dsConsentSum');
    if (cs) {
      var car = dsSumCar();
      var ink = !!qdState.sigInk;
      cs.innerHTML = '<span class="ds-sumttl">구난동의서</span>'
        + '<span class="ds-sumtxt"><b>' + esc(car) + '</b> · <b>' + won(c.total) + '</b> · 서명 ' + (ink ? '완료' : '전') + '</span>'
        + '<button type="button" class="ds-openbig" data-dsopenfull="0" aria-label="구난동의서 크게 보기">⤢ 크게 보기</button>';
    }
    var is = document.getElementById('dsInvSum');
    if (is) {
      var car2 = dsSumCar();
      is.innerHTML = '<span class="ds-sumttl">계산서</span>'
        + '<span class="ds-sumtxt"><b>' + esc(car2) + '</b> · <b>' + won(c.total) + '</b> · ' + esc(DS_SEGS[Math.max(0, Math.min(4, c.seg | 0))].label) + '</span>'
        + '<button type="button" class="ds-openbig" data-dsopenfull="2" aria-label="표준요금 계산서 크게 보기">⤢ 크게 보기</button>';
    }
  }

  function dsOpenFull(kind) {
    if (!dsEls) dsInitEls();
    if (!dsEls || !dsEls.wrap) return false;
    if (kind !== 'consent' && kind !== 'invoice') kind = (ds.page === 0 ? 'consent' : (ds.page === 2 ? 'invoice' : ''));
    if (kind !== 'consent' && kind !== 'invoice') return false;
    if (dsf.open && dsf.kind === kind) return true;
    if (dsf.open) dsCloseFull(true);
    var pv = document.getElementById('dsPrev'); if (pv) pv.hidden = true;
    var paper = dsFullPaperOf(kind), slot = dsEls.fullSlot, full = dsEls.full;
    if (!paper || !slot || !full) return false;
    paper.__dsHome = paper.parentNode;
    slot.appendChild(paper);
    dsf.open = true; dsf.kind = kind;
    var tx = dsFullTexts(kind);
    if (dsEls.fullTitle) dsEls.fullTitle.textContent = tx.title;
    if (dsEls.fullSub) dsEls.fullSub.textContent = tx.sub;
    full.hidden = false;
    dsEls.wrap.classList.add('ds-full-open');
    try { root.classList.add('ds-full'); } catch (e0) {}
    var body = dsEls.fullBody; if (body) body.scrollTop = 0;
    window.__dsFullRightLimit = body ? (body.clientWidth - 8) : 9999;
    dsFitFullPaper(paper);
    if (kind === 'consent') { try { dsInitSign(true); } catch (e1) {} }
    var z = dsf.zoom; z.scale = 1; z.tx = 0; z.ty = 0; z.pinch = null; z.drag = null; z.lastTap = 0;
    dsFullZoomInit(); dsFullZoomUi();
    try { window.__talkDSFull = { open: true, kind: kind, page: ds.page, big: true, fs: Number(paper.getAttribute('data-fullpx')) || 0 }; } catch (e2) {}
    try { console.log('[talk] dsFull open ' + kind); } catch (e3) {}
    return true;
  }
  function dsCloseFull(silent) {
    if (!dsf.open) return false;
    var kind = dsf.kind, paper = dsFullPaperOf(kind), full = dsEls && dsEls.full;
    if (paper) {
      if (paper.__dsHome) { try { paper.__dsHome.appendChild(paper); } catch (e0) {} }
      try { paper.style.removeProperty('--dsf'); } catch (e0b) {}
      try { paper.removeAttribute('data-fullpx'); } catch (e0c) {}
    }
    if (full) full.hidden = true;
    if (dsEls && dsEls.wrap) dsEls.wrap.classList.remove('ds-full-open');
    try { root.classList.remove('ds-full'); } catch (e1) {}
    dsf.open = false; dsf.kind = '';
    var z = dsf.zoom; z.scale = 1; z.tx = 0; z.ty = 0; z.pinch = null; z.drag = null;
    if (dsEls && dsEls.fullSlot) dsEls.fullSlot.style.transform = '';
    window.__dsFullRightLimit = 9999;
    try { dsFitAll(); } catch (e2) {}
    if (kind === 'consent') { try { dsInitSign(true); } catch (e3) {} }
    try { window.__talkDSFull = { open: false, kind: kind }; window.__talkDSFullZoom = { scale: 1, tx: 0, ty: 0, pct: 100, zoomed: false }; } catch (e4) {}
    return true;
  }

  /* ── 전면 개방 뷰어 핀치 줌(1~4배) · 더블탭 · 드래그 이동 · 100% 칩 (dsPrev 줌과 같은 손맛) ── */
  function dsFullZoomUi() {
    var z = dsf.zoom, chip = document.getElementById('dsFullZoom');
    var pct = Math.round(z.scale * 100);
    if (chip) { chip.textContent = pct + '%'; chip.classList.toggle('is-zoom', z.scale > 1.01); chip.setAttribute('aria-label', '현재 배율 ' + pct + '% — 누르면 100%로 되돌리기'); }
    var body = document.getElementById('dsFullBody'); if (body) body.classList.toggle('is-zoomed', z.scale > 1.01);
    var slot = document.getElementById('dsFullSlot');
    if (slot) slot.style.transform = (z.scale > 1.0001 || Math.abs(z.tx) > 0.5 || Math.abs(z.ty) > 0.5)
      ? ('translate(' + z.tx.toFixed(1) + 'px,' + z.ty.toFixed(1) + 'px) scale(' + z.scale.toFixed(3) + ')') : '';
    try { window.__talkDSFullZoom = { scale: Number(z.scale.toFixed(3)), tx: Math.round(z.tx), ty: Math.round(z.ty), pct: pct, zoomed: z.scale > 1.01 }; } catch (e0) {}
  }
  function dsFullZoomMetrics() {
    var body = document.getElementById('dsFullBody'), slot = document.getElementById('dsFullSlot');
    if (!body || !slot) return null;
    return { body: body, slot: slot, bw: body.clientWidth, bh: body.clientHeight, sw: slot.offsetWidth, sh: slot.offsetHeight, padTop: 8 };
  }
  function dsFullClampXY() {
    var z = dsf.zoom, m = dsFullZoomMetrics(); if (!m) return;
    var baseX = 8, baseY = m.padTop, w = m.sw * z.scale, h = m.sh * z.scale;
    if (w <= m.bw) z.tx = (m.bw - w) / 2 - baseX;
    else z.tx = Math.max(m.bw - w - baseX, Math.min(-baseX, z.tx));
    if (h <= m.bh) z.ty = (m.bh - h) / 2 - baseY;
    else z.ty = Math.max(m.bh - h - baseY, Math.min(-baseY, z.ty));
  }
  function dsFullZoomAt(newScale, mx, my) {
    var z = dsf.zoom, m = dsFullZoomMetrics(); if (!m) return;
    newScale = Math.max(1, Math.min(4, newScale));
    var baseX = 8, baseY = m.padTop;
    if (z.scale <= 1.0001 && newScale > 1.0001) { z.tx = 0; z.ty = -(m.body.scrollTop || 0); m.body.scrollTop = 0; }
    var ux = (mx - baseX - z.tx) / z.scale, uy = (my - baseY - z.ty) / z.scale;
    z.scale = newScale;
    z.tx = mx - baseX - ux * newScale; z.ty = my - baseY - uy * newScale;
    if (newScale <= 1.0001) { z.tx = 0; z.ty = 0; } else dsFullClampXY();
    dsFullZoomUi();
  }
  function dsFullZoomReset() {
    var z = dsf.zoom, m = dsFullZoomMetrics();
    var restore = z.scale > 1.0001 ? (-z.ty) : null;
    z.scale = 1; z.tx = 0; z.ty = 0; dsFullZoomUi();
    if (m && restore != null) { try { m.body.scrollTop = Math.max(0, restore); } catch (e1) {} }
    return true;
  }
  function dsFullZoomInit() {
    var body = document.getElementById('dsFullBody'), slot = document.getElementById('dsFullSlot'), z = dsf.zoom;
    if (!body || !slot || z.bound) return;
    z.bound = true;
    function rel(e) { var r = body.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy) || 1; }
    function mid(t) { var r = body.getBoundingClientRect(); return { x: ((t[0].clientX + t[1].clientX) / 2) - r.left, y: ((t[0].clientY + t[1].clientY) / 2) - r.top }; }
    body.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        e.preventDefault();
        if (z.scale <= 1.0001) { var m = dsFullZoomMetrics(); if (m) { z.tx = 0; z.ty = -(m.body.scrollTop || 0); m.body.scrollTop = 0; } }
        z.pinch = { d0: dist(e.touches), s0: z.scale, mid0: mid(e.touches), tx0: z.tx, ty0: z.ty };
        z.drag = null; body.classList.add('is-pinching');
      } else if (e.touches.length === 1 && z.scale > 1.0001) {
        z.drag = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx0: z.tx, ty0: z.ty, moved: false };
      }
    }, { passive: false });
    body.addEventListener('touchmove', function (e) {
      if (z.pinch && e.touches.length === 2) {
        e.preventDefault();
        var p = z.pinch, ratio = dist(e.touches) / p.d0;
        var ns = Math.max(1, Math.min(4, p.s0 * ratio));
        var mm = mid(e.touches);
        var m = dsFullZoomMetrics(); if (!m) return;
        var baseX = 8, baseY = m.padTop;
        var ux = (p.mid0.x - baseX - p.tx0) / p.s0, uy = (p.mid0.y - baseY - p.ty0) / p.s0;
        z.scale = ns; z.tx = mm.x - baseX - ux * ns; z.ty = mm.y - baseY - uy * ns;
        if (ns > 1.0001) dsFullClampXY();
        dsFullZoomUi();
        return;
      }
      if (z.drag && e.touches.length === 1 && z.scale > 1.0001) {
        e.preventDefault();
        var t = e.touches[0], dx = t.clientX - z.drag.x0, dy = t.clientY - z.drag.y0;
        if (Math.abs(dx) + Math.abs(dy) > 3) { z.drag.moved = true; z.lastTap = 0; }
        z.tx = z.drag.tx0 + dx; z.ty = z.drag.ty0 + dy;
        dsFullClampXY(); dsFullZoomUi();
      }
    }, { passive: false });
    function touchEnd(e) {
      body.classList.remove('is-pinching');
      if (z.pinch) {
        if (!e.touches || e.touches.length === 0) {
          z.pinch = null;
          if (z.scale <= 1.0001) { var sc = Math.max(0, -z.ty); z.tx = 0; z.ty = 0; z.scale = 1; dsFullZoomUi(); try { body.scrollTop = sc; } catch (e0) {} }
        } else if (e.touches.length === 1 && z.scale > 1.0001) {
          z.drag = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, tx0: z.tx, ty0: z.ty, moved: true };
          z.pinch = null;
        }
        z.lastTap = 0;
        return;
      }
      if (z.drag) { var wasDrag = z.drag.moved; z.drag = null; if (wasDrag) return; }
      /* 두 번 탭(더블탭) → 2배 확대 ↔ 100% 복귀 (입력칸 안에서 시작한 탭은 제외) */
      if (e.changedTouches && e.changedTouches.length === 1) {
        var tg = e.target;
        if (tg && tg.closest && tg.closest('input, textarea, select')) { z.lastTap = 0; return; }
        var tt = e.changedTouches[0], now = Date.now();
        if (now - z.lastTap <= 340) {
          z.lastTap = 0;
          if (z.scale > 1.05) { dsFullZoomReset(); return; }
          var pt = rel(tt); dsFullZoomAt(2, pt.x, pt.y);
        } else z.lastTap = now;
      }
    }
    body.addEventListener('touchend', touchEnd, { passive: true });
    body.addEventListener('touchcancel', function () { z.pinch = null; z.drag = null; body.classList.remove('is-pinching'); }, { passive: true });
    body.addEventListener('dblclick', function (e) {
      var tg = e.target; if (tg && tg.closest && tg.closest('input, textarea, select')) return;
      var pt = rel(e); if (z.scale > 1.05) dsFullZoomReset(); else dsFullZoomAt(2, pt.x, pt.y);
    });
    body.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault(); var pt = rel(e);
      dsFullZoomAt(z.scale * (e.deltaY < 0 ? 1.12 : 0.89), pt.x, pt.y);
    }, { passive: false });
    body.addEventListener('mousedown', function (e) {
      if (z.scale <= 1.0001 || e.button !== 0) return;
      z.drag = { x0: e.clientX, y0: e.clientY, tx0: z.tx, ty0: z.ty, moved: false, mouse: true };
      e.preventDefault();
    });
    window.addEventListener('mousemove', function (e) {
      if (!z.drag || !z.drag.mouse) return;
      z.tx = z.drag.tx0 + (e.clientX - z.drag.x0); z.ty = z.drag.ty0 + (e.clientY - z.drag.y0);
      if (Math.abs(e.clientX - z.drag.x0) + Math.abs(e.clientY - z.drag.y0) > 3) z.drag.moved = true;
      dsFullClampXY(); dsFullZoomUi();
    });
    window.addEventListener('mouseup', function () { if (z.drag && z.drag.mouse) z.drag = null; });
  }
  function dsOpenSaveSheet(kind) {
    kind = kind || dsKindForPage();
    var sh = document.getElementById('dsSheet'); if (!sh) return null;
    var t = document.getElementById('dsSheetTitle'), s = document.getElementById('dsSheetSub');
    if (t) t.textContent = (kind === 'consent' ? '구난동의서' : '표준요금 계산서') + ' 저장';
    if (s) s.textContent = (kind === 'invoice' && ds.attach) ? '1장 요약 + 2장 [별첨] 이 함께 저장돼요' : 'A4 고해상도 PNG · PDF 인쇄';
    sh.hidden = false; sh.setAttribute('data-dskind', kind);
    window.__talkDSSheet = kind;
    return kind;
  }
  function dsCloseSheet() { var sh = document.getElementById('dsSheet'); if (sh) sh.hidden = true; }
  async function dsSavePng(kind) {
    kind = kind || dsKindForPage();
    var pages = await dsRenderCanvases(kind);
    var first = pages[0];
    var a = document.createElement('a'); a.href = first.url; a.download = first.name; a.rel = 'noopener';
    a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e0) {} }, 600);
    ds.lastExport = { kind: kind, fmt: 'png', name: first.name, len: first.url.length, w: first.canvas.width, h: first.canvas.height, pages: pages.length };
    window.__talkDSLast = ds.lastExport;
    dsToast('PNG 저장 — ' + first.name + (pages.length > 1 ? ' (별첨 2장 저장은 미리보기·공유에서)' : ''));
    return ds.lastExport;
  }
  async function dsSavePdf(kind) {
    kind = kind || dsKindForPage();
    var pages = await dsRenderCanvases(kind);
    var title = dsFileBase(kind === 'consent' ? '구난동의서' : '표준요금계산서');
    var html = '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>'
      + '@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}img{display:block;width:210mm;height:297mm;object-fit:contain;page-break-after:always}img:last-child{page-break-after:auto}'
      + '</style></head><body>' + pages.map(function (p) { return '<img src="' + p.url + '" alt="">'; }).join('') + '</body></html>';
    var w = null;
    try { window.__talkDSPdfHtml = html; } catch (eH) {}
    try { w = window.open('', '_blank'); } catch (e0) { w = null; }
    if (w) {
      try {
        w.document.open(); w.document.write(html); w.document.close();
        setTimeout(function () { try { w.focus(); w.print(); } catch (e1) {} }, 420);
        try { window.__talkDSPdfVia = 'window'; } catch (eW) {}
      } catch (e2) {}
    } else {
      try {
        var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0';
        document.body.appendChild(f); f.srcdoc = html;
        f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e3) {} setTimeout(function () { try { f.parentNode.removeChild(f); } catch (e4) {} }, 60000); }, 300); };
        try { window.__talkDSPdfVia = 'iframe'; } catch (eI) {}
      } catch (e5) {}
    }
    ds.lastExport = { kind: kind, fmt: 'pdf', pages: pages.length, name: title + '.pdf', printed: !!w };
    window.__talkDSLast = ds.lastExport;
    dsToast('PDF 인쇄 창을 열었어요 — 인쇄 대화상자에서 「PDF로 저장」을 고르세요');
    return ds.lastExport;
  }
  async function dsShare(kind) {
    kind = kind || dsKindForPage();
    var pages = await dsRenderCanvases(kind);
    var first = pages[0];
    try {
      var blob = await (await fetch(first.url)).blob();
      var file = new File([blob], first.name, { type: 'image/png' });
      if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: kind === 'consent' ? '구난동의서' : '표준요금 계산서', text: kind === 'consent' ? '구난동의서' : '표준요금 계산서' });
        ds.lastExport = { kind: kind, fmt: 'share', pages: pages.length, name: first.name };
        window.__talkDSLast = ds.lastExport;
        return ds.lastExport;
      }
    } catch (e0) { if (e0 && e0.name === 'AbortError') return { kind: kind, fmt: 'share-cancel' }; }
    var r = await dsSavePng(kind);
    r.fallback = 'share'; window.__talkDSLast = r;
    dsToast('이 기기는 공유를 지원하지 않아 PNG로 저장했어요');
    return r;
  }

  /* ══ 채팅 연동 — "350km 5구간" · "인력 2명 30만원" · "기타 깔깔이 4만원" … ══ */
  function matchDocSetCmd(text) {
    var raw = String(text || '').replace(/\s+/g, ' ').trim();
    if (!raw) return null;
    var s = raw.replace(/^(레키야|레키)\s*[,，]?\s*/, '');
    /* ① 거리 + 구간: "350km 5구간" · "5구간 350km" · "5톤 30km" */
    var m = s.match(/(\d+(?:\.\d+)?)\s*(?:km|키로미터|키로)\s*(?:에)?\s*([1-5])\s*구간/) || s.match(/([1-5])\s*구간\s*(\d+(?:\.\d+)?)\s*(?:km|키로미터|키로)/);
    var km = 0, seg = -1;
    if (m) { if (/구간/.test(m[1]) === false && /\d/.test(m[1]) && Number(m[1]) <= 5 && m[0].indexOf(m[1] + '구간') >= 0) { seg = Number(m[1]) - 1; km = Number(m[2]); } else { km = Number(m[1]); seg = Number(m[2]) - 1; } }
    if (!km) {
      var m2 = s.match(/(\d+(?:\.\d+)?)\s*톤/) || s.match(/(2\.5|3|4|5|8|10|11|12|15|20|25)\s*톤/);
      var mk = s.match(/(\d+(?:\.\d+)?)\s*(?:km|키로미터|키로)/);
      if (mk) {
        km = Number(mk[1]);
        if (seg < 0 && m2) { var t = Number(m2[1]); seg = t < 2.5 ? 0 : (t <= 4 ? 1 : (t <= 8 ? 2 : (t <= 12 ? 3 : 4))); }
      }
    }
    if (km > 0) { if (seg < 0) seg = ds.seg; return { type: 'tow', km: km, seg: Math.max(0, Math.min(4, seg)) }; }
    /* ② 추가 실비: "인력 2명 30만원" · "기타 깔깔이 4만원" · "특수장비 에어백 20만원" · "적재물 하역 25만원" */
    var mx = s.match(/^(특수\s*장비|적재물|적재물\s*하역|하역|인력\s*투입|인력|기타\s*실비|기타)\s*(.*?)\s*(\d[\d,]*(?:\.\d+)?)\s*(만\s*원?|원)?\s*$/);
    if (mx) {
      var cat = /특수/.test(mx[1]) ? 'special' : (/적재|하역/.test(mx[1]) ? 'cargo' : (/인력/.test(mx[1]) ? 'manpower' : 'etc'));
      var nm = mx[2].replace(/^(은|는|이|가|을|를)?\s*/, '').trim();
      if (!nm) nm = dsExtraLabel(cat);
      if (cat === 'manpower' && nm && !/^인력/.test(nm)) nm = '인력 ' + nm;
      var am = Number(String(mx[3]).replace(/,/g, ''));
      if (/만/.test(mx[4] || '')) am *= 10000;
      if (am > 0) return { type: 'extra', cat: cat, name: nm, amount: Math.round(am) };
    }
    /* ③ 할증·장비 토글 */
    var toks = s.replace(/\s+/g, '');
    if (/^(야간|야간할증)$/.test(toks) || /야간\s*(할증)?\s*(켜|추가|넣)/.test(s)) return { type: 'sur', k: 'night' };
    if (/^(기상특보|악천후)/.test(toks)) return { type: 'sur', k: 'wx' };
    if (/^(휴일|공휴일)/.test(toks)) return { type: 'sur', k: 'holi' };
    if (/^(고속도로|고속도로본선)/.test(toks)) return { type: 'sur', k: 'hwy' };
    if (/^(회차비)/.test(toks)) return { type: 'sur', k: 'turn' };
    if (/^(위험물)/.test(toks)) return { type: 'sur', k: 'haz' };
    if (/^(화약류)/.test(toks)) return { type: 'sur', k: 'exp' };
    if (/^(방사선)/.test(toks)) return { type: 'sur', k: 'rad' };
    var mb = s.match(/^(크레인|윈치|돌리|보관료|하체작업(비)?)\s*(\d+\s*(시간|일|회|대)?)?\s*$/);
    if (mb) {
      var k = /크레인/.test(mb[1]) ? 'crane' : (/윈치/.test(mb[1]) ? 'winch' : (/돌리/.test(mb[1]) ? 'dolly' : (/보관/.test(mb[1]) ? 'store' : 'body')));
      var num = mb[3] ? parseInt(mb[3], 10) : 0;
      return { type: 'item', k: k, n: num };
    }
    return null;
  }
  function applyDocSetCmd(cmd) {
    if (!cmd) return '';
    if (cmd.type === 'tow') {
      ds.seg = cmd.seg; ds.km = cmd.km; ds.towOn = true;
      dsGuideFirstTap();
      var c = dsSync();
      dsSetPage(1); dsSetFeeTab(1);
      var extra = c.tow.km > 100 ? (' (100km ' + cvMoney(c.tow.base) + '원 + 10km당 ' + cvMoney(DS_TOW_INC[cmd.seg]) + '원 × ' + c.tow.units + '회)') : (c.tow.rounded !== c.tow.km ? (' (' + c.tow.km + 'km → ' + c.tow.rounded + 'km 올림)') : '');
      return '네! ' + DS_SEGS[cmd.seg].label + '(' + DS_SEGS[cmd.seg].cap + ') ' + cmd.km + 'km — 견인운임 ' + won(c.tow.amount) + extra + '. 요금표에 체크하고 계산서·동의서까지 바로 채웠어요.';
    }
    if (cmd.type === 'extra') {
      dsAddExtra(cmd.cat, cmd.name, cmd.amount);
      var c2 = dsCalc();
      return '네! 추가 실비 「' + cmd.name + ' · ' + won(cmd.amount) + '」을 넣었어요. 총액 ' + won(c2.total) + '원 — 계산서·별첨에 바로 반영됩니다.';
    }
    if (cmd.type === 'sur') {
      if (!ds.sur[cmd.k]) dsToggleSur(cmd.k); else dsSync();
      var c3 = dsCalc();
      return '네! 할증 항목을 반영했어요. 할증 ' + c3.pctSum + '% ' + won(c3.surAmt) + ' · 총액 ' + won(c3.total) + '원.';
    }
    if (cmd.type === 'item') {
      var k = cmd.k;
      if (k === 'body') ds.bodyOn = true;
      else if (k === 'store') { ds.store.on = true; if (cmd.n) ds.store.days = cmd.n; }
      else { ds[k].on = true; if (cmd.n) ds[k].qty = Math.max(1, Math.min(99, cmd.n)); }
      var c4 = dsSync();
      return '네! ' + ({ crane: '크레인(기본 4시간)', winch: '윈치', dolly: '돌리', store: '보관료', body: '하체작업비' }[k]) + ' 반영 — 총액 ' + won(c4.total) + '원.';
    }
    return '';
  }

  /* ══ 이벤트 바인딩 ═════════════════════════════════════════════════════ */
  function dsBindOnce() {
    var wrap = dsEls.wrap; if (!wrap || wrap.__dsBound) return; wrap.__dsBound = true;
    wrap.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b;
      if ((b = t.closest('[data-dsopenfull]'))) { dsClick('tok'); dsOpenFull(String(b.getAttribute('data-dsopenfull')) === '0' ? 'consent' : 'invoice'); return; }
      if (t.closest('#dsFullX')) { dsCloseFull(); return; }
      if (t.closest('#dsFullZoom')) { if (dsf.zoom.scale > 1.0001) dsFullZoomReset(); return; }
      if (!dsf.open && (t.closest('#dsConsentPaper') || t.closest('#dsInvoicePaper'))
          && !t.closest('input, textarea, select, button, a, label, canvas, audio, .ds-signwrap, #cnSignWrap, #cnSignClear')) {
        dsClick('tok'); dsOpenFull(t.closest('#dsConsentPaper') ? 'consent' : 'invoice'); return;
      }
      if ((b = t.closest('button[data-dspage]'))) { dsClick('tok'); dsSetPage(b.getAttribute('data-dspage')); return; }
      if (t.closest('#dsBack')) { dsBack(); return; }
      if (t.closest('#dsPgPrev')) { if (ds.page > 0) { dsClick('tok'); dsSetPage(ds.page - 1); } return; }
      if (t.closest('#dsPgNext')) { if (ds.page < 2) { dsClick('tok'); dsSetPage(ds.page + 1); } return; }
      if (t.closest('#dsClose')) { dsClosePreview(); dsCloseSheet(); dsCloseSigModal(); openView('home', { raw: '' }); noteActivity(); updateAuto(); return; }
      if ((b = t.closest('[data-dsfeetab]'))) { dsClick('tok'); dsSetFeeTab(b.getAttribute('data-dsfeetab')); return; }
      if (t.closest('#dsNextTab2')) { dsClick('tok'); dsSetFeeTab(2); return; }
      if ((b = t.closest('.ds-cell[data-dskm]'))) { dsSelectCell(b.getAttribute('data-dsseg'), b.getAttribute('data-dskm'), b.getAttribute('data-dsover') === '1'); return; }
      if ((b = t.closest('.ds-segh[data-dsseg]'))) { dsSelectSeg(b.getAttribute('data-dsseg')); return; }
      if ((b = t.closest('.ds-kmstep'))) { dsStepKm(Number(b.getAttribute('data-dskm')) || 1); return; }
      if (t.closest('#dsBodyQuick') || t.closest('#dsBodyBtn')) { dsToggleItem('body'); return; }
      if ((b = t.closest('[data-dsbodychip]'))) {
        var blb = b.getAttribute('data-dsbodychip');
        ds.bodyMemo = (String(ds.bodyMemo || '').trim() === blb) ? '' : blb;
        if (!ds.bodyOn) ds.bodyOn = true;
        var bmi = document.getElementById('dsBodyMemo'); if (bmi) bmi.value = ds.bodyMemo;
        dsClick('tok'); dsGuideFirstTap(); dsSync(); return;
      }
      if ((b = t.closest('[data-dstoggle]'))) { dsToggleItem(b.getAttribute('data-dstoggle')); return; }
      if ((b = t.closest('[data-dsqty]'))) { var q = String(b.getAttribute('data-dsqty')).split(':'); dsQtyStep(q[0], Number(q[1]) || 1); return; }
      if ((b = t.closest('[data-dssur]'))) { dsToggleSur(b.getAttribute('data-dssur')); return; }
      if (t.closest('[data-dssafetyflame]')) { ds.safetyFlame = !ds.safetyFlame; if (ds.safetyFlame) ds.safetyOn = true; dsClick('tok'); dsSync(); return; }
      if ((b = t.closest('[data-dscstate]'))) { var cst = b.getAttribute('data-dscstate'); ds.craneState = (ds.craneState === cst ? '' : cst); dsClick('tok'); dsSync(); return; }
      if ((b = t.closest('[data-dsdtype]'))) { var dty = b.getAttribute('data-dsdtype'); ds.dollyType = (ds.dollyType === dty ? '' : dty); dsClick('tok'); dsSync(); return; }
      if ((b = t.closest('[data-dsxadd]'))) { var cat = b.getAttribute('data-dsxadd'); dsAddExtra(cat, '', 0); return; }
      if ((b = t.closest('[data-dsxdel]'))) { dsDelExtra(b.getAttribute('data-dsxdel')); return; }
      if ((b = t.closest('[data-dsxrcpt]'))) { var fi = wrap.querySelector('input[data-dsxfile="' + b.getAttribute('data-dsxrcpt') + '"]'); if (fi) { dsClick('tok'); fi.click(); } return; }
      if ((b = t.closest('[data-dsxrmrcpt]'))) { dsSetReceipt(b.getAttribute('data-dsxrmrcpt'), ''); return; }
      if (t.closest('#cnSignClear')) { dsClearSign(); dsClick('tok'); return; }
      if (t.closest('#cnSignWrap') || t.closest('.ds-signwrap')) { dsOpenSigModal(); return; }
      if (t.closest('#dsSigCancel') || t.closest('#dsSigBd')) { dsCloseSigModal(); return; }
      if (t.closest('#dsSigClear')) { dsClick('tok'); dsSigPadClear(); return; }
      if (t.closest('#dsSigDone')) { dsClick('tok'); dsSigPadDone(); return; }
      if (t.closest('#dsSndBtn')) { dsToggleSound(); return; }
      if (t.closest('#dsPlateBtn')) { dsPlateCapture(); return; }
      if ((b = t.closest('[data-dsact]'))) {
        var act = b.getAttribute('data-dsact'); dsClick('tok');
        try { dsWarnVoice(); } catch (eOW1) {}
        if (act === 'preview') dsPreview(dsKindForPage());
        else if (act === 'save') dsOpenSaveSheet(dsKindForPage());
        else if (act === 'share') dsShare(dsKindForPage());
        return;
      }
      if (t.closest('#dsPrevZoom')) { if (pvz.scale > 1.0001) dsPrevZoomReset(); return; }
      if (t.closest('#dsPrevX')) { dsClosePreview(); return; }
      if (t.closest('#dsPrevSave')) { dsOpenSaveSheet(window.__talkDSPrev ? window.__talkDSPrev.kind : dsKindForPage()); return; }
      if (t.closest('#dsPrevShare')) { dsShare(window.__talkDSPrev ? window.__talkDSPrev.kind : dsKindForPage()); return; }
      if (t.closest('#dsSheetPng')) { dsSavePng(dsEls.sheet.getAttribute('data-dskind') || dsKindForPage()); dsCloseSheet(); return; }
      if (t.closest('#dsSheetPdf')) { dsSavePdf(dsEls.sheet.getAttribute('data-dskind') || dsKindForPage()); dsCloseSheet(); return; }
      if (t.closest('#dsSheetX') || t.closest('#dsSheetBd')) { dsCloseSheet(); return; }
    });
    wrap.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var sync = t.getAttribute('data-dssync');
      if (sync) { dsSetField(sync, t.value); dsClick('tak'); return; }
      if (t.id === 'dsKm') { dsSetKm(t.value); return; }
      if (t.id === 'dsNote') { ds.note = t.value; dsClick('tak'); dsSync(); return; }
      if (t.id === 'cn-owner') { ds.owner = t.value; dsClick('tak'); dsSync(); return; }
      if (t.id === 'cn-place') { ds.place = t.value; dsClick('tak'); dsSync(); return; }
      if (t.id === 'cn-when') { ds.when = t.value; var sw = document.getElementById('csWhen'); if (sw) sw.textContent = t.value; dsClick('tak'); dsSync(); return; }
      if (t.id === 'cn-truck') { ds.truck = t.value; try { localStorage.setItem('rk_consent_truck_v1', t.value); } catch (e1) {} dsClick('tak'); dsSync(); return; }
      if (t.id === 'cs-said') { try { ds.note = t.value; } catch (eCsN0) {} dsSync(); return; }
      var xf = t.getAttribute('data-dsxf');
      if (xf) {
        var row = t.closest('.ds-xrow'); if (!row) return;
        var ex = dsFindExtra(row.getAttribute('data-dsxid')); if (!ex) return;
        if (xf === 'name') { ex.name = t.value; }
        else if (xf === 'amount') {
          var am = dsParseAmt(t.value); ex.amount = am;
          var vv = am ? cvMoney(am) : '';
          if (t.value !== vv) t.value = vv;
        }
        dsClick('tak'); dsSync();
        return;
      }
    });
    wrap.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var fId = t.getAttribute('data-dsxfile');
      if (fId && t.files && t.files[0]) { dsReceiptRead(t.files[0], fId); try { t.value = ''; } catch (e0) {} }
    });
    wrap.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target; if (!t || !t.closest) return;
      if (t.matches('.ds-cell, .ds-segh')) { e.preventDefault(); t.click(); }
    });
    /* v807f — 좌우 책장 스와이프: 3장(동의서↔요금표↔계산서) · |dx|≥50 & |dx|>|dy|*1.4 일 때만
       · 서명란(canvas)·입력칸(input/textarea/select)·가로 스크롤 표·미리보기 줌 뷰어·거리 조절 바에서 시작한 터치는 제외 */
    var tr = dsEls.track;
    function dsSwipeExcluded(tg) {
      if (!tg || !tg.closest) return true;
      if (tg.closest('input, textarea, select, #cnSign, #cnSignWrap, .ds-signwrap, #cnSignClear, .ds-kmbar, .ds-kmchips, .ds-pgedge, #dsPrev, #dsSigModal, #dsSheet, #dsPrevZoom')) return true;
      var el = tg;
      while (el && el !== tr) {
        if (el.nodeType === 1) {
          var cs = null; try { cs = getComputedStyle(el); } catch (eCs) {}
          if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
        }
        el = el.parentElement;
      }
      return false;
    }
    tr.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) { dsSw.ok = false; return; }
      var tg = e.target;
      if (dsSwipeExcluded(tg)) { dsSw.ok = false; return; }
      dsSw.x = e.touches[0].clientX; dsSw.y = e.touches[0].clientY; dsSw.ok = true;
      try { window.__talkDSSwipeStart = { x: Math.round(dsSw.x), y: Math.round(dsSw.y), id: (tg && tg.id) || '', cls: (tg && tg.className && String(tg.className).slice(0, 48)) || '' }; } catch (e0) {}
    }, { passive: true });
    tr.addEventListener('touchend', function (e) {
      if (!dsSw.ok) return; dsSw.ok = false;
      var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
      var dx = tt.clientX - dsSw.x, dy = tt.clientY - dsSw.y;
      if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      if (dx < 0) { if (ds.page < 2) dsSetPage(ds.page + 1); }
      else { if (ds.page > 0) dsSetPage(ds.page - 1); }
      try { window.__talkDSSwipes = (window.__talkDSSwipes || 0) + 1; window.__talkDSSwipeLast = { dx: Math.round(dx), dy: Math.round(dy), page: ds.page }; } catch (e0) {}
    }, { passive: true });
    tr.addEventListener('touchcancel', function () { dsSw.ok = false; }, { passive: true });
  }

  function dsBuild() {
    if (!dsEls) dsInitEls();
    if (!dsEls || !dsEls.wrap) return false;
    if (!ds.built) {
      try { ds.sndOn = localStorage.getItem('rk_ds_snd_v1') !== '0'; } catch (e0) {}
      try { ds.guideSeen = localStorage.getItem('rk_ds_guide_v1') === '1'; } catch (e1) {}
      try { var cv = JSON.parse(localStorage.getItem('rk_ds_car_v1') || '{}'); if (cv.carNo) ds.carNo = cv.carNo; if (cv.carType) ds.carType = cv.carType; } catch (e2) {}
      try { ds.truck = localStorage.getItem('rk_consent_truck_v1') || ''; } catch (e3) {}
      if (!ds.when) ds.when = dsStamp();
      /* 차량번호·차종·연결 입력칸 */
      if (dsEls.carNo) dsEls.carNo.value = ds.carNo || '';
      if (dsEls.carType) dsEls.carType.value = ds.carType || '';
      if (dsEls.sndBtn) { dsEls.sndBtn.classList.toggle('on', ds.sndOn); dsEls.sndBtn.setAttribute('aria-pressed', ds.sndOn ? 'true' : 'false'); dsEls.sndBtn.textContent = ds.sndOn ? '🔊' : '🔇'; }
      dsBuildFee();
      if (dsEls.consPaper) { dsEls.consPaper.innerHTML = dsConsentHtml(ds.truck); }
      dsRenderExtras();
      dsBindOnce();
      ds.built = true;
      dsInitEls();   /* dsBuildFee 로 새로 생긴 #dsKm·#dsHint 등 재수집 */
      dsLoadLogo();
    }
    return true;
  }
  function dsOnOpen(opts) {
    opts = opts || {};
    if (!dsBuild()) return false;
    var pg = opts.dsPage;
    if (pg === 'consent' || pg === 0) pg = 0; else if (pg === 'invoice' || pg === 2) pg = 2; else if (pg === 'fee' || pg === 1) pg = 1; else pg = ds.page;
    dsSetPage(pg);
    dsSetFeeTab(ds.feeTab || 1);
    dsSync();
    try { dsFitAll(); } catch (e0) {}
    /* v813 — 열리자마자 자동 100% 확장(입력창 위 경계) */
    try { dsAutoExpand(); } catch (eAuto) {}
    setTimeout(function () { try { if (state.view === 'docset' && dsAuto.active) dsAutoMax(); } catch (eAuto2) {} }, 30);
    setTimeout(function () { try { if (state.view === 'docset') { dsFitAll(); dsInitSign(); } } catch (e1) {} }, 60);
    setTimeout(function () { try { if (state.view === 'docset') dsGuideInit(); } catch (e2) {} }, 90);
    /* 밀려 있던 이전 '구난동의서·요금 계산기' 호환 플래그 */
    try { window.__talkDocSet = { page: ds.page }; } catch (e3) {}
    return true;
  }
  function openDocSet(page) {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    closeQuickPanels(true);
    if (typeof closeGlassPanel === 'function') closeGlassPanel(true);
    var pg = page;
    if (pg === 'consent' || pg === 0) pg = 'consent'; else if (pg === 'invoice' || pg === 2) pg = 'invoice'; else pg = 'fee';
    openView('docset', { raw: '', dsPage: pg });
    return true;
  }
  function dsClose() { openView('home', { raw: '' }); }
  /* v807f — 상단 [←] 뒤로가기: 열린 모달/미리보기/저장시트 → 닫고, 이전 장 → 한 장 뒤로, 첫 장이면 히스토리 뒤로(홈으로) */
  function dsBack() {
    if (dsSigModalIsOpen()) { dsCloseSigModal(); return; }
    if (dsf.open) { dsCloseFull(); return; }
    var pv = document.getElementById('dsPrev'); if (pv && !pv.hidden) { dsClosePreview(); return; }
    var sh = document.getElementById('dsSheet'); if (sh && !sh.hidden) { dsCloseSheet(); return; }
    if (ds.page > 0) { dsClick('tok'); dsSetPage(ds.page - 1); return; }
    try { if (hal && hal.path && hal.path.length > 0) { history.back(); return; } } catch (e0) {}
    openView('home', { raw: '' }); noteActivity(); updateAuto();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v807 — ① 3단 공통 프레임(최저 미니 바 ↔ 기본 고정 ↔ 확장 ≤58% · 볼륨 바 연동)
            ② 옆 칸(좌·우) 지금 보는 1칸 실제 화면 즉시 실행
            ③ 키보드 집중 모드(kb-open) ④ 차량번호별 촬영 폴더(rk_photo_folders)
            ⑤ 남은 5묶음 지연 로딩 · 고객·업체·물류 2단계 빠른 등록
     ══════════════════════════════════════════════════════════════════════════ */
  var miniState = { on: false };

  function syncMiniFrame() {
    if (!miniState.on) return;
    var rw = Math.round(root.clientWidth || 412) || 412;
    var sw = Math.min(160, Math.round(rw * 0.40));
    var sh = Math.round(sw * 9 / 16);
    var baseH = state.lastViewsH || Math.round(((root.clientHeight || 900) * 0.51) - 100);
    if (baseH < 180) baseH = 300;
    root.style.setProperty('--mini-sw', sw + 'px');
    root.style.setProperty('--mini-sh', sh + 'px');
    root.style.setProperty('--mini-w', rw + 'px');
    root.style.setProperty('--mini-h-def', baseH + 'px');
    root.style.setProperty('--mini-s', (sw / rw).toFixed(4));
  }
  /* v807 (steering) — 글 답변은 키보드 유지 · 화면/영상/사진을 열 때만 키보드를 자동으로 내리고 기본 규격으로 펼친다 */
  function blurInputForScreen(reason) {
    try {
      var ae = document.activeElement;
      if (ae && ae.id === 'textInput') { ae.blur(); try { window.__talkKbAutoBlur = (window.__talkKbAutoBlur || 0) + 1; window.__talkKbAutoBlurWhy = reason || ''; } catch (e0) {} }
    } catch (e1) {}
  }
  function miniViewTitle() {
    var v = state.view;
    if (v === 'youtube') {
      var it = ytState.items && ytState.items[ytState.idx];
      return (it && it.title) ? String(it.title).slice(0, 40) : '유튜브';
    }
    if (v === 'reel') return '레키 60초 영상';
    if (v === 'route') return state.nationwide ? '전국 관제 지도' : '경로 지도';
    return VIEW_LABEL[v] || '화면';
  }
  function miniViewSub() {
    var v = state.view;
    if (v === 'youtube') { var it = ytState.items && ytState.items[ytState.idx]; return (it && it.ch) ? (it.ch + ' · 톡 하면 기본 크기') : '톡 하면 기본 크기로 돌아와요'; }
    if (v === 'docset') return '구난동의서 · 요금표 · 계산서';
    if (v === 'cctv') return '내 주변 도로 실시간 CCTV';
    if (v === 'home') return '포트폴리오 · 톡 하면 기본 크기';
    return '톡 하면 기본 크기로 돌아와요';
  }
  function updateMiniInfo() {
    if (!miniBar) return;
    if (miniTitle) miniTitle.textContent = miniViewTitle();
    if (miniSub) miniSub.textContent = miniViewSub();
    if (miniPlayBtn) {
      var paused = (state.view === 'reel' && reelVideo && reelVideo.paused) || !!window.__talkMiniPaused;
      miniPlayBtn.textContent = (paused ? '▶' : '⏸') + ' 재생/정지';
    }
    try { window.__talkMiniInfo = { title: miniViewTitle(), sub: miniViewSub() }; } catch (e0) {}
  }
  function toggleMiniPlay() {
    var v = state.view, playing = null;
    try {
      if (v === 'reel' && reelVideo) { if (reelVideo.paused) { try { reelVideo.play(); } catch (e) {} playing = true; } else { reelVideo.pause(); playing = false; } }
      else if (v === 'youtube' && ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1') {
        var toPause = !window.__talkMiniPaused;
        window.__talkMiniPaused = toPause;
        ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: toPause ? 'pauseVideo' : 'playVideo', args: [] }), '*');
        playing = !toPause;
      } else if (v === 'cctv') {
        var vs = $$('video', cctvGrid);
        if (vs.length) { var anyP = vs.some(function (x) { return x.paused; }); vs.forEach(function (x) { try { if (anyP) x.play(); else x.pause(); } catch (e) {} }); playing = anyP; }
      } else if (v === 'main' && mainFrame) {
        var d = mainFrame.contentDocument;
        if (d) { var ms = $$('video,audio', d); var anyp = ms.some(function (x) { return x.paused; }); ms.forEach(function (x) { try { if (anyp) x.play(); else x.pause(); } catch (e) {} }); playing = anyp; }
      }
    } catch (e1) {}
    if (miniPlayBtn) miniPlayBtn.textContent = (playing === false ? '▶' : '⏸') + ' 재생/정지';
    try { window.__talkMiniPlayToggled = (window.__talkMiniPlayToggled || 0) + 1; window.__talkMiniPlaying = playing; } catch (e2) {}
  }
  function setMiniMode(on) {
    /* v807c — ② 홈 포트폴리오(home)에서는 미니 바·[⏸ 재생/정지]·[⤢ 크게] 없이 5장 입체 카드 그대로 (자동 말림 29%만)
       실제로 영상·유튜브·TV·라디오·CCTV·지도·서류를 열었을 때만 미니 바 사용 */
    on = !!on && state.mode === 'collapsed' && state.view !== 'home' && !isChatTrans();   /* v813c — 투명 모드에서는 미니 바로 접지 않음 */
    if (miniState.on === on) { if (on) { try { syncMiniFrame(); updateMiniInfo(); } catch (e0) {} } return; }
    miniState.on = on;
    root.classList.toggle('tr-mini', on);
    if (miniBar) miniBar.hidden = !on;
    try { hudLayout(); } catch (eHudM) {}   /* v813d — 미니 바 전환 순간 HUD 위치도 바로 재계산(미니 바 아래) */
    if (on) {
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h'); root.style.removeProperty('--film-s');
      syncMiniFrame(); updateMiniInfo();
    }
    try { syncVolBar(); } catch (e1) {}
    try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (ePipMini) {}
    try { window.__talkMini = miniState.on; } catch (e2) {}
  }
  /* 최저(미니 바) → 기본 고정 복귀 · 바 전체 톡 · 0.2초 */
  function restoreDefaultFrame() {
    try { dsAutoCancel(); } catch (eDAR) {}
    state.pin = true; root.setAttribute('data-pin', '1');
    state.sizeLock = ''; root.setAttribute('data-size', '');
    state.mode = 'expanded'; root.setAttribute('data-mode', 'expanded');
    appPane.style.height = '';
    root.classList.add('tr-fast');
    setTimeout(function () { root.classList.remove('tr-fast'); }, 260);
    setMiniMode(false);
    try { syncDeepClass(); } catch (eDeepR) {}
    filmAnimUntil = Date.now() + 340;
    try { filmApply(); filmFollow(340); } catch (e0) {}
    updateGrabLabel(); noteActivity(); updateAuto();
    try { window.__talkFrameRestores = (window.__talkFrameRestores || 0) + 1; } catch (e1) {}
    try { console.log('[talk] frame -> default fixed'); } catch (e2) {}
  }
  /* 크게 ⤢ → 확장 규격 고정 (v808 — 서류·지도·영상 모두 입력창 바로 위 경계까지 · 약 88~90%) */
  function expandFrameMax() {
    try { dsAutoCancel(); } catch (eDAE) {}
    state.pin = true; root.setAttribute('data-pin', '1');
    state.sizeLock = ''; root.setAttribute('data-size', '');
    state.mode = 'expanded'; root.setAttribute('data-mode', 'expanded');
    var totE = root.clientHeight || window.innerHeight || 900, maxE = dragMaxPx();
    appPane.style.height = (maxE / totE * 100).toFixed(2) + '%';
    syncDeepClass();
    root.classList.add('tr-fast');
    setTimeout(function () { root.classList.remove('tr-fast'); }, 260);
    setMiniMode(false);
    filmAnimUntil = Date.now() + 340;
    try { filmApply(); filmFollow(340); } catch (e0) {}
    updateGrabLabel(); noteActivity(); updateAuto();
    try { window.__talkFrameExpands = (window.__talkFrameExpands || 0) + 1; } catch (e1) {}
  }
  if (miniBar) miniBar.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#miniPlay')) { e.preventDefault(); e.stopPropagation(); toggleMiniPlay(); return; }
    if (t && t.closest && t.closest('#miniBig')) { e.preventDefault(); e.stopPropagation(); expandFrameMax(); return; }
    e.preventDefault(); restoreDefaultFrame();
  });
  /* v807f — 홈 컴팩트 바: 바 또는 [크게 ⤢] 톡 → 입체 5장 포트폴리오로 부드럽게 복귀 */
  var homeMiniEl = document.getElementById('homeMini');
  if (homeMiniEl) homeMiniEl.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    try { window.__talkHomeMiniTap = (window.__talkHomeMiniTap || 0) + 1; } catch (eH0) {}
    var tg = e.target;
    if (tg && tg.closest && tg.closest('#hmBig')) { expandFrameMax(); return; }   /* v812 — [크게 ⤢] = 입력창 위 경계까지 100% 확장 */
    restoreDefaultFrame();
  });
  appPane.addEventListener('click', function (e) {
    if (!miniState.on) return;
    var t = e.target;
    if (t && t.closest && (t.closest('#miniPlay') || t.closest('#miniBig'))) return;
    restoreDefaultFrame();
  });

  /* ── 우측 스피커 파장 아이콘 — 프레임(뷰) 높이 연동 · 헤드 줄([닫기]·⋮) 아래로 당겨 펼침 겹침 0 ── */
  function syncVolBar() {
    if (!volBar || !viewsHost) return;
    try {
      /* v811b — 우측 통합 미디어 막대([🔊·🎵·⏸/▶·✕])가 떠 있을 땐 별도 #volFab 통째로 숨김(겹침 0) */
      if (root.classList.contains('has-media-bar')) {
        volBar.hidden = true;
        try { setVolOpen(false); } catch (eUm0) {}
        try { window.__talkVolBarBox = { allow: false, hidden: true, unified: true }; } catch (eUm1) {}
        return;
      }
      var allow = volAllowedView(state.view) && root.getAttribute('data-size') !== 'hide';
      volBar.hidden = !allow;
      if (!allow) { try { setVolOpen(false); } catch (e0) {} try { window.__talkVolBarBox = { allow: false, hidden: true }; } catch (e1) {} return; }
      var top, h, sz = 38;
      if (miniState.on) {
        top = 4; h = 112;
      } else if (state.view === 'youtube') {
        /* v810 — 유튜브 뷰: 영상 오른쪽 위 ⚙️ 설정 아이콘·우측 반투명 음악 막대와 겹치지 않게
           헤드 줄(유튜브 · 부제) 오른쪽 끝 예약 자리(.tr-view-head padding-right:26px) 안에 26px 로 얹는다 */
        sz = 26;
        var ytHead = null;
        try { ytHead = viewsHost.querySelector('.tr-view-youtube.is-on .tr-view-head') || viewsHost.querySelector('.tr-view-youtube .tr-view-head'); } catch (eYh0) {}
        var ytHeadH = (ytHead && ytHead.getBoundingClientRect && ytHead.getBoundingClientRect().height) ? Math.round(ytHead.getBoundingClientRect().height) : 26;
        top = viewsHost.offsetTop + Math.max(0, Math.round((ytHeadH - sz) / 2));
        var ytvh = viewsHost.clientHeight;
        if (top + sz > viewsHost.offsetTop + ytvh - 2) top = viewsHost.offsetTop + Math.max(2, ytvh - sz - 2);
        h = viewsHost.offsetTop + ytvh - top;
      } else {
        /* 헤드 줄 높이(~30px) 아래 40px 부터 시작 — [닫기]·⋮ 버튼과 절대 안 겹침 */
        top = viewsHost.offsetTop + 40;
        var vh = viewsHost.clientHeight;
        if (top + 38 > viewsHost.offsetTop + vh - 4) top = viewsHost.offsetTop + Math.max(4, vh - 42);
        h = viewsHost.offsetTop + vh - top;
      }
      /* v807g ④ — 펼치면 스피커 아이콘 자리에 그대로(아이콘은 숨김) → 겹침 0 · 접히면 아이콘 복귀 */
      var popTop = 0;
      var popPad = (state.view === 'youtube' && !miniState.on) ? 34 : 6;
      var popH = Math.max(62, Math.min(230, h - popPad));
      volBar.style.top = top + 'px';
      volBar.style.setProperty('--vol-pop-h', popH + 'px');
      window.__talkVolBarBox = { allow: true, top: top, h: h, viewH: viewsHost.clientHeight, popH: popH, popTop: popTop, size: sz, fabBottom: top + sz, popBottom: top + popTop + popH };
    } catch (e0) {}
  }

  /* ── 키보드 집중 모드 (visualViewport) ── */
  var kbState = false, vvMaxH = 0;
  function applyKbOpen(on) {
    on = !!on;
    if (kbState === on) return;
    kbState = on;
    root.classList.toggle('kb-open', on);
    try { window.__talkKbOpen = on; } catch (e0) {}
    try { syncKbFilm(on); } catch (eKbF) {}   /* v813b — kb-open 시 위 화면을 1줄 미니 필름 바(44px)로 말아 남김 */
    try { hudLayout(); } catch (eKbH) {}
    if (on) { try { chatPane.classList.remove('is-palm'); } catch (e1) {} try { scrollBottom(); } catch (e2) {} }
    else { try { updateRekki(); } catch (e3) {} }
  }
  function detectKbMode(vh) {
    var base = Math.max(vvMaxH || 0, (window.innerHeight || 0), vh || 0);
    if (base > 200) vvMaxH = Math.max(vvMaxH, base);
    var ih = (window.innerHeight || base);
    var height = (vh || ih);
    var diff = ih - height;
    var vv = window.visualViewport;
    var vvh = vv && vv.height ? Math.round(vv.height) : height;
    if (vvh < height) height = vvh;
    if (ih - height > diff) diff = ih - height;
    var ae = document.activeElement;
    var focused = !!(ae && ae.id === 'textInput');
    /* v807j — 상단 앱(.tr-app) 안 입력칸(특이사항 메모 #dsNote · 동의서/계산서 입력 · 전면 개방 #dsFull · 서명 모달)에
       포커스가 있으면 kb-open(.tr-app 전체 display:none)을 켜지 않는다 — 키보드가 올라와도 입력 화면이 그대로 보이고 글이 써진다 */
    if (!focused && ae && ae !== document.body && ae !== document.documentElement) {
      try {
        var inAppEdit = !!(ae.closest && ae.closest('.tr-app, .ds-full, #dsFull, .ds-sigmodal, .ds-sigmodal-card, [data-in-app-input]'))
          && (ae.isContentEditable || !!(ae.closest && ae.closest('input, textarea, select, [contenteditable]')));
        if (inAppEdit) { applyKbOpen(false); return; }
      } catch (eKbApp) {}
    }
    /* v807j — kb-open 은 채팅 입력칸(#textInput)에 포커스가 있고 키보드가 올라왔을 때만 켠다 */
    var on = focused && ((diff > 120) || (height > 0 && height < base * 0.74));
    applyKbOpen(on);
  }
  window.addEventListener('focusin', function () { setTimeout(function () { try { detectKbMode(Math.round((window.visualViewport && window.visualViewport.height) || window.innerHeight)); } catch (e) {} }, 120); });
  window.addEventListener('focusout', function () { setTimeout(function () { try { detectKbMode(Math.round((window.visualViewport && window.visualViewport.height) || window.innerHeight)); } catch (e) {} }, 160); });

  /* ── ② 옆 칸(좌·우) 지금 보는 1칸 실제 화면 즉시 실행 ── */
  var sideMountedKey = null, sideMountedSide = null;
  function pauseViewMedia(k) {
    var el = viewEls[k]; if (!el) return;
    try { $$('video', el).forEach(function (v) { try { v.pause(); } catch (e) {} }); } catch (e0) {}
    if (k === 'youtube' && ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1' && !(state.shush && isMusicPlaying())) {
      try { ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch (e1) {}
    }
    if (k === 'main' && mainFrame) { try { if (!(state.shush && isMusicPlaying())) pauseIframeMedia(); } catch (e2) {} }
  }
  function resumeViewMedia(k) {
    if (k === 'cctv') { try { $$('video', cctvGrid).forEach(function (v) { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }); } catch (e0) {} }
    if (k === 'youtube' && ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1' && !window.__talkMiniPaused) {
      try { ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); } catch (e1) {}
    }
  }
  function pauseAllExcept(activeKey) {
    Object.keys(viewEls).forEach(function (k) { if (k === activeKey) return; try { pauseViewMedia(k); } catch (e) {} });
  }
  function unmountSideView() {
    if (!sideMountedKey) return;
    var key = sideMountedKey;
    var el = viewEls[key];
    try { if (el && el.parentNode && el.parentNode.classList && el.parentNode.classList.contains('tr-pane-host')) viewsHost.appendChild(el); } catch (e0) {}
    if (el) {
      el.classList.remove('tr-view-in-pane');
      el.classList.toggle('is-on', key === state.view && state.pane === 'center');
    }
    try { pauseViewMedia(key); } catch (e1) {}
    sideMountedKey = null; sideMountedSide = null;
    try { root.removeAttribute('data-side-view'); } catch (e2) {}
    try { window.__talkSideView = { side: null, key: null, mounted: false }; } catch (e3) {}
  }
  function runSideView(key) {
    try {
      if (key === 'cctv') { onShowCctv({}); }
      else if (key === 'route') { if (state.route) drawRouteMap(); else if (state.nationwide) drawNationwideMap(); else showRouteBaseMap(); }
      else if (key === 'youtube') { if (ytState.items.length && ytFrame && ytFrame.getAttribute('data-blank') === '1') playYoutube(ytState.idx); else cancelLoading(); }
      else if (key === 'naver') { setSearchPanel(state.naverKw || '', 'naver'); }
      else if (key === 'fee') { buildFee(); }
    } catch (e0) {}
  }
  function mountSideView(side) {
    if (!isFeatureView(state.view)) return;
    if (state.pane !== side) return;
    var key = side === 'left' ? resolveLeftKey() : resolveRightKey();
    if (!isSlotView(key) || !viewEls[key]) return;
    var host = side === 'left' ? paneLeftIn.querySelector('#paneLeftView') : paneRightIn.querySelector('#paneRightView');
    if (!host) return;
    if (sideMountedKey === key && sideMountedSide === side && viewEls[key].parentNode === host) { runSideView(key); return; }
    unmountSideView();
    var el = viewEls[key];
    el.classList.add('tr-view-in-pane', 'is-on');
    host.appendChild(el);
    sideMountedKey = key; sideMountedSide = side;
    try { root.setAttribute('data-side-view', key); } catch (e0) {}
    try { pauseAllExcept(key); } catch (e1) {}
    runSideView(key);
    try { window.__talkSideView = { side: side, key: key, mounted: true }; } catch (e2) {}
    try { console.log('[talk] side view ' + side + ' -> ' + key + ' (1칸 즉시 실행)'); } catch (e3) {}
  }
  function renderSlotPane(key, side) {
    var hostIn = side === 'left' ? paneLeftIn : paneRightIn;
    if (!hostIn) return;
    var hostId = side === 'left' ? 'paneLeftView' : 'paneRightView';
    hostIn.classList.add('is-view');
    hostIn.innerHTML = '<div class="tr-pane-bar"><button type="button" class="tr-pane-pull" data-pull-center="1">메인으로 끌어오기</button><b>'
      + esc(slotLabel(key)) + '</b><span class="tr-pane-live">● 실행 중</span></div><div class="tr-pane-host" id="' + hostId + '"></div>';
    if (state.pane === side) { try { mountSideView(side); } catch (e0) {} }
  }

  /* ── ③ 카메라 판독 결과 [📷 한 장 더 찍기] 버튼 ── */
  function addCamReshoot(folderInfo) {
    var bubs = $$('#bubbles .tr-msg.ai .tr-bub');
    var last = bubs[bubs.length - 1]; if (!last) return false;
    if (last.querySelector('.tr-cam-again')) return true;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tr-cam-again'; b.setAttribute('data-cam-again', '1');
    b.textContent = '📷 한 장 더 찍기';
    last.appendChild(b);
    if (folderInfo && folderInfo.folder) {
      var fl = document.createElement('span'); fl.className = 'tr-cam-folderline';
      fl.textContent = '📁 ' + (folderInfo.folder.plate || '번호판 없음') + ' 폴더에 저장 · ' + folderInfo.folder.items.length + '장';
      last.appendChild(fl);
    }
    try { scrollBottom(); } catch (e0) {}
    try { window.__talkCamAgainBtn = true; } catch (e1) {}
    return true;
  }
  bubbles.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('[data-cam-again]')) { e.preventDefault(); try { if (window.__talkCam && window.__talkCam.reshoot) window.__talkCam.reshoot(); } catch (e0) {} }
  });

  /* ── ④ 차량번호별 현장 촬영 요약 자동 폴더 — localStorage rk_photo_folders (원본 사진 미저장 · 7일 자동 정리) ── */
  var PHOTO_FOLDER_KEY = 'rk_photo_folders';
  var PHOTO_FOLDER_TTL = 7 * 24 * 3600 * 1000;
  var PHOTO_FOLDER_RECENT = 30 * 60 * 1000;
  var photoFolders = [];
  function pfSave() {
    try {
      photoFolders.forEach(function (f) { if (f.items && f.items.length > 20) f.items = f.items.slice(-20); });
      if (photoFolders.length > 20) photoFolders = photoFolders.slice(-20);
      localStorage.setItem(PHOTO_FOLDER_KEY, JSON.stringify({ v: 1, folders: photoFolders }));
      window.__talkPhotoFoldersSize = (localStorage.getItem(PHOTO_FOLDER_KEY) || '').length;
    } catch (e) {}
  }
  function pfPurge(silent) {
    var cut = Date.now() - PHOTO_FOLDER_TTL, changed = false;
    photoFolders.forEach(function (f) {
      var before = (f.items || []).length;
      f.items = (f.items || []).filter(function (it) { return it && (it.t || f.last || 0) >= cut; });
      if (f.items.length !== before) changed = true;
      if (f.items.length) f.last = f.items[f.items.length - 1].t || f.last;
    });
    var n0 = photoFolders.length;
    photoFolders = photoFolders.filter(function (f) { return f.items && f.items.length; });
    if (photoFolders.length !== n0) changed = true;
    if (changed && !silent) pfSave();
    return changed;
  }
  function pfLoad() {
    try {
      var j = JSON.parse(localStorage.getItem(PHOTO_FOLDER_KEY) || 'null');
      photoFolders = (j && Array.isArray(j.folders)) ? j.folders : (Array.isArray(j) ? j : []);
    } catch (e) { photoFolders = []; }
    if (pfPurge(true)) pfSave();   /* v807 — 불러올 때 7일 지난 요약을 정리하고 바로 저장 */
    return photoFolders;
  }
  function pfKey4(p) { var d = String(p || '').replace(/[^0-9]/g, ''); return d.length >= 4 ? d.slice(-4) : d; }
  function pfNormPlate(p) { return String(p || '').replace(/\s+/g, '').trim(); }
  function pfTimeHM(t) { var d = new Date(t || Date.now()); var a = d.getHours(), b = d.getMinutes(); return (a < 10 ? '0' : '') + a + ':' + (b < 10 ? '0' : '') + b; }
  function pfNewId() { return 'pf' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function extractPlateText(s) {
    var m = String(s || '').match(/([가-힣]{0,2})\s?(\d{2,4})\s?([가-힣])\s?(\d{4})/);
    return m ? m[0].replace(/\s+/g, '') : '';
  }
  function recordPhotoFolder(res) {
    if (!res) return null;
    if (!photoFolders.length) pfLoad();
    pfPurge(true);
    var now = Date.now();
    var plate = pfNormPlate(res.plateNumber || res.plate || '');
    var k4 = pfKey4(plate);
    var hit = null;
    if (plate) {
      for (var i = 0; i < photoFolders.length; i++) { var f = photoFolders[i]; if ((f.k4 && f.k4 === k4) || (f.plate && pfKey4(f.plate) === k4)) { hit = f; break; } }
    } else {
      var rec = photoFolders.filter(function (x) { return (now - (x.last || 0)) <= PHOTO_FOLDER_RECENT; }).sort(function (a, b) { return (b.last || 0) - (a.last || 0); })[0];
      if (rec) hit = rec;
    }
    if (!hit) { hit = { id: pfNewId(), plate: plate, k4: k4, carType: '', created: now, last: now, items: [] }; photoFolders.push(hit); }
    if (plate) { hit.plate = plate; hit.k4 = k4; }
    if (res.carType) hit.carType = res.carType;
    var parts = [];
    if (res.workType) parts.push(String(res.workType).slice(0, 16));
    if (res.undercar || res.airSupply) parts.push(String(res.undercarDetail || (res.airSupply ? '에어공급' : '하체작업')).slice(0, 20));
    else if (res.summary) parts.push(String(res.summary).slice(0, 28));
    var l2 = (plate ? plate + ' · ' : '') + (res.carType || hit.carType || '차종 확인 필요') + (parts.length ? ' · ' + parts.join(' · ') : '') + ' · ' + pfTimeHM(now);
    var it = { id: 'pi' + now.toString(36) + Math.random().toString(36).slice(2, 5), t: now, plate: plate, l1: plate || '번호판 없음', l2: l2.slice(0, 90) };
    hit.items.push(it);
    hit.last = now;
    pfSave();
    var out = { folder: hit, item: it };
    try { window.__talkPhotoFolderLast = { folderId: hit.id, plate: hit.plate, count: hit.items.length }; } catch (e0) {}
    return out;
  }
  function pfFindByPlate(q) {
    var d = String(q || '').replace(/[^0-9가-힣]/g, '');
    var k4 = pfKey4(q);
    return photoFolders.filter(function (f) {
      if (!f.plate) return false;
      if (k4 && k4.length >= 3 && pfKey4(f.plate) === k4) return true;
      return !!d && f.plate.indexOf(d) >= 0;
    });
  }
  function mergePhotoFolders(toId, fromId) {
    var a = null, b = null;
    photoFolders.forEach(function (f) { if (f.id === toId) a = f; if (f.id === fromId) b = f; });
    if (!a || !b || a === b) return null;
    (b.items || []).forEach(function (it) { a.items.push(it); });
    if (!a.plate && b.plate) { a.plate = b.plate; a.k4 = b.k4; }
    if (!a.carType && b.carType) a.carType = b.carType;
    a.last = Math.max(a.last || 0, b.last || 0);
    a.items.sort(function (x, y) { return (x.t || 0) - (y.t || 0); });
    photoFolders = photoFolders.filter(function (f) { return f !== b; });
    pfSave();
    try { window.__talkPhotoFolderMerges = (window.__talkPhotoFolderMerges || 0) + 1; } catch (e0) {}
    return a;
  }
  function movePhotoItem(itemId, toId) {
    var it = null, from = null, to = null;
    photoFolders.forEach(function (f) { if (f.id === toId) to = f; (f.items || []).forEach(function (x) { if (x.id === itemId) { it = x; from = f; } }); });
    if (!it || !to || !from || from === to) return false;
    from.items = from.items.filter(function (x) { return x !== it; });
    it.movedFrom = from.id;
    to.items.push(it);
    to.last = Math.max(to.last || 0, it.t || Date.now());
    if (!from.items.length) photoFolders = photoFolders.filter(function (f) { return f !== from; });
    pfSave();
    return true;
  }
  function pfSummaryLines() {
    return photoFolders.map(function (f) {
      return '📁 ' + (f.plate || ('번호판 없음 · ' + pfTimeHM(f.created))) + (f.carType ? ' · ' + f.carType : '') + ' — 사진 ' + f.items.length + '장';
    });
  }
  var pfldEl = null;
  function ensurePhotoFoldersDom() {
    if (pfldEl) return pfldEl;
    pfldEl = document.createElement('div'); pfldEl.className = 'tr-pfld'; pfldEl.id = 'photoFolders'; pfldEl.hidden = true;
    pfldEl.innerHTML = '<div class="tr-pfld-bd" data-pfldx="1"></div><div class="tr-pfld-card"><div class="tr-pfld-hd"><b>📁 차량번호별 촬영 폴더</b><span>기기 안에 2줄 요약만 · 7일 뒤 자동 삭제</span><button type="button" class="tr-pfld-x" data-pfldx="1" aria-label="닫기">✕</button></div><div class="tr-pfld-body" id="photoFolderBody"></div></div>';
    root.appendChild(pfldEl);
    pfldEl.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-pfldx]')) { closePhotoFolders(); return; }
      var b;
      if ((b = t.closest('[data-pfmerge]'))) {
        var fromId = b.getAttribute('data-pfmerge');
        var sel = pfldEl.querySelector('select[data-pfmerge-from="' + fromId + '"]');
        var toId = sel ? sel.value : (b.getAttribute('data-pfmerge-to') || '');
        if (toId) { mergePhotoFolders(toId, fromId); renderPhotoFolders(); }
        return;
      }
      if ((b = t.closest('[data-pfmove-item]'))) {
        var iid = b.getAttribute('data-pfmove-item');
        var s2 = pfldEl.querySelector('select[data-pfmove-sel="' + iid + '"]');
        if (s2 && s2.value) { movePhotoItem(iid, s2.value); renderPhotoFolders(); }
        return;
      }
      if ((b = t.closest('[data-pfquote]'))) {
        var fid = b.getAttribute('data-pfquote');
        var f = photoFolders.filter(function (x) { return x.id === fid; })[0];
        if (f) quoteFromFolder(f);
        return;
      }
      if ((b = t.closest('[data-pfdelitem]'))) {
        var di = b.getAttribute('data-pfdelitem');
        photoFolders.forEach(function (f) { f.items = f.items.filter(function (x) { return x.id !== di; }); });
        photoFolders = photoFolders.filter(function (f) { return f.items.length; });
        pfSave(); renderPhotoFolders();
        return;
      }
    });
    return pfldEl;
  }
  function renderPhotoFolders() {
    ensurePhotoFoldersDom();
    var body = pfldEl.querySelector('#photoFolderBody'); if (!body) return;
    pfPurge(true);
    if (!photoFolders.length) {
      body.innerHTML = '<div class="tr-pfld-empty">아직 저장된 촬영 요약이 없어요.<br>만능 카메라로 사진을 찍으면 차량번호 뒤 4자리 기준으로 폴더에 자동 정리돼요.<br>사진 원본은 저장하지 않고 2줄 요약만 기기에 남아요.</div>';
      return;
    }
    var h = '';
    photoFolders.slice().sort(function (a, b) { return (b.last || 0) - (a.last || 0); }).forEach(function (f) {
      var others = photoFolders.filter(function (x) { return x.id !== f.id; });
      h += '<div class="tr-pfld-card2" data-pfid="' + esc(f.id) + '">'
        + '<div class="tr-pfld-top"><b>' + esc(f.plate || '번호판 없음') + '</b>'
        + (f.carType ? '<i>' + esc(f.carType) + '</i>' : '')
        + '<em>사진 ' + f.items.length + '장 · ' + esc(pfTimeHM(f.last)) + '</em></div>';
      f.items.forEach(function (it) {
        h += '<div class="tr-pfld-item" data-pfitem="' + esc(it.id) + '"><div class="tr-pfld-item-tx"><b>' + esc(it.l1) + '</b><span>' + esc(it.l2) + '</span></div>';
        if (others.length) h += '<select class="tr-pfld-mini" data-pfmove-sel="' + esc(it.id) + '" aria-label="다른 차로 옮기기"><option value="">다른 차로…</option>' + others.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.plate || '번호판 없음') + '</option>'; }).join('') + '</select><button type="button" class="tr-pfld-mini" data-pfmove-item="' + esc(it.id) + '">옮기기</button>';
        h += '</div>';
      });
      h += '<div class="tr-pfld-acts"><button type="button" class="tr-pfld-btn" data-pfquote="' + esc(f.id) + '">3장 컬러 서류 세트로 견적</button>';
      if (others.length) h += '<select class="tr-pfld-mini" data-pfmerge-from="' + esc(f.id) + '"><option value="">합치기…</option>' + others.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.plate || '번호판 없음') + ' (' + o.items.length + ')</option>'; }).join('') + '</select><button type="button" class="tr-pfld-btn alt" data-pfmerge="' + esc(f.id) + '">합치기</button>';
      h += '</div></div>';
    });
    body.innerHTML = h;
  }
  function openPhotoFolders() { ensurePhotoFoldersDom(); renderPhotoFolders(); pfldEl.hidden = false; try { syncHistory(); } catch (e0) {} try { window.__talkPhotoFoldersOpen = true; } catch (e1) {} return true; }
  function closePhotoFolders() { if (pfldEl) pfldEl.hidden = true; try { window.__talkPhotoFoldersOpen = false; } catch (e0) {} }
  function quoteFromFolder(f) {
    if (!f) return;
    try { closePhotoFolders(); } catch (e0) {}
    try { openView('docset', { raw: '', dsPage: 'fee' }); } catch (e1) {}
    try {
      if (f.plate) dsSetField('carNo', f.plate);
      if (f.carType) dsSetField('carType', f.carType);
    } catch (e2) {}
    try { window.__talkQuoteFromFolder = { id: f.id, plate: f.plate, count: f.items.length }; } catch (e3) {}
  }
  function matchPhotoFolderCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(촬영|사진)(묶음|폴더|모음|목록|정리)/.test(t) && /(보여|열어|뭐|있|확인|알려|정리|싹)/.test(t)) return { kind: 'folders' };
    if (/(오늘|현장|차량별).{0,4}(촬영|사진).{0,4}(묶음|폴더|모음)/.test(t)) return { kind: 'folders' };
    if (/폴더.{0,4}(보여|열어|합쳐|합치)/.test(t)) return { kind: 'folders' };
    if (/찍은.{0,8}(합쳐|합치|모아|묶어).{0,8}(견적|요금|계산서|서류|뽑)/.test(t) || /(합쳐|합치|모아|묶어).{0,4}(서)?(견적|요금|계산서|서류)/.test(t)) {
      return { kind: 'merge_quote', plate: extractPlateText(s) };
    }
    return null;
  }
  function applyPhotoFolderCmd(cmd) {
    if (!cmd) return '네!';
    if (!photoFolders.length) pfLoad();
    if (cmd.kind === 'folders') {
      openPhotoFolders();
      if (!photoFolders.length) return '오늘 저장된 촬영 요약이 아직 없어요. 만능 카메라로 사진을 찍으면 차량번호 뒤 4자리 기준으로 폴더에 자동 정리돼요.';
      return '오늘 촬영 묶음 ' + photoFolders.length + '대예요.\n' + pfSummaryLines().join('\n') + '\n폴더를 열었어요 — 원하는 차의 [3장 컬러 서류 세트로 견적]을 누르면 바로 이어져요.';
    }
    if (cmd.kind === 'merge_quote') {
      var hits = cmd.plate ? pfFindByPlate(cmd.plate) : [];
      if (!hits.length && photoFolders.length) hits = [photoFolders.slice().sort(function (a, b) { return (b.last || 0) - (a.last || 0); })[0]];
      if (!hits.length) { openPhotoFolders(); return '아직 저장된 촬영 요약이 없어요. 만능 카메라로 먼저 사진을 찍어 주세요.'; }
      var main = hits[0];
      for (var i = 1; i < hits.length; i++) main = mergePhotoFolders(main.id, hits[i].id) || main;
      quoteFromFolder(main);
      var ls = main.items.slice(-4).map(function (it) { return '· ' + it.l2; }).join('\n');
      return '네! ' + (main.plate || '해당 차량') + ' 촬영 ' + main.items.length + '장을 한 폴더로 합쳤어요.\n' + ls + '\n3장 컬러 서류 세트를 열어 차량번호를 채워 뒀어요 — 거리·작업만 확인하면 견적 끝이에요.';
    }
    return '네!';
  }

  /* ── ⑤ 고객·업체·물류회사 2단계 빠른 등록 — 승인 대기 → 🔒 관리자 1터치 승인·반려 (허위·스팸 방어 · 개인정보 최소) ── */
  var REG_PENDING_KEY = 'rk_reg_pending_v1';
  var REG_APPROVED_KEY = 'rk_reg_approved_v1';
  var REG_KINDS = { customer: '고객', shop: '업체', logistics: '물류회사' };
  var regPending = [], regApproved = [], regState = { kind: 'customer', mode: 'form', msg: '' }, regEl = null;
  function regLoad() {
    try { regPending = JSON.parse(localStorage.getItem(REG_PENDING_KEY) || '[]') || []; } catch (e) { regPending = []; }
    try { regApproved = JSON.parse(localStorage.getItem(REG_APPROVED_KEY) || '[]') || []; } catch (e) { regApproved = []; }
    if (!Array.isArray(regPending)) regPending = [];
    if (!Array.isArray(regApproved)) regApproved = [];
    return regPending;
  }
  function regSave() {
    try { localStorage.setItem(REG_PENDING_KEY, JSON.stringify(regPending)); localStorage.setItem(REG_APPROVED_KEY, JSON.stringify(regApproved)); } catch (e) {}
  }
  function regSubmit(o) {
    o = o || {};
    var name = String(o.name || '').trim().slice(0, 40);
    var phone = String(o.phone || '').replace(/[^0-9\-]/g, '').slice(0, 20);
    var region = String(o.region || '').trim().slice(0, 30);
    var kind = REG_KINDS[o.kind] ? o.kind : 'customer';
    if (!name || phone.replace(/[^0-9]/g, '').length < 8) return { ok: false, msg: '이름(상호)과 연락처를 정확히 적어 주세요.' };
    var it = { id: 'rg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind: kind, name: name, phone: phone, region: region, t: Date.now(), status: 'pending' };
    regPending.push(it); regSave();
    try { window.__talkRegLast = it; } catch (e0) {}
    return { ok: true, item: it };
  }
  function regApprove(id) {
    if (!state.adminUnlocked) return false;
    var it = null;
    regPending = regPending.filter(function (x) { if (x.id === id) { it = x; return false; } return true; });
    if (!it) return false;
    it.status = 'approved'; it.by = 'admin'; it.approvedAt = Date.now();
    regApproved.push(it); regSave();
    try { window.__talkRegLastAction = { action: 'approve', id: id }; } catch (e0) {}
    return true;
  }
  function regReject(id) {
    if (!state.adminUnlocked) return false;
    var n0 = regPending.length;
    regPending = regPending.filter(function (x) { return x.id !== id; });
    if (regPending.length === n0) return false;
    regSave();
    try { window.__talkRegLastAction = { action: 'reject', id: id }; } catch (e0) {}
    return true;
  }
  function ensureRegDom() {
    if (regEl) return regEl;
    regEl = document.createElement('div'); regEl.className = 'tr-pfld tr-reg'; regEl.id = 'regPanel'; regEl.hidden = true;
    regEl.innerHTML = '<div class="tr-pfld-bd" data-regx="1"></div><div class="tr-pfld-card"><div class="tr-pfld-hd"><b id="regTitle">빠른 등록</b><span id="regSub">10초 입력 → 승인 대기 → 관리자 1터치 승인</span><button type="button" class="tr-pfld-x" data-regx="1" aria-label="닫기">✕</button></div><div class="tr-pfld-body" id="regBody"></div></div>';
    root.appendChild(regEl);
    regEl.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-regx]')) { closeRegPanel(); return; }
      var k = t.closest('[data-regkind]');
      if (k) { regState.kind = k.getAttribute('data-regkind'); renderRegPanel(); return; }
      if (t.closest('#regSubmit')) {
        var nm = regEl.querySelector('#regName'), ph = regEl.querySelector('#regPhone'), rg = regEl.querySelector('#regRegion');
        var r = regSubmit({ kind: regState.kind, name: nm ? nm.value : '', phone: ph ? ph.value : '', region: rg ? rg.value : '' });
        regState.msg = r.ok ? '접수됐어요 — 승인 대기 중입니다. 사장님 확인 뒤 1터치로 승인돼요.' : r.msg;
        renderRegPanel();
        try { window.__talkRegSubmit = r; } catch (e0) {}
        return;
      }
      var okb = t.closest('[data-regok]'); if (okb) { if (regApprove(okb.getAttribute('data-regok'))) renderRegPanel(); return; }
      var nob = t.closest('[data-regno]'); if (nob) { if (regReject(nob.getAttribute('data-regno'))) renderRegPanel(); return; }
    });
    return regEl;
  }
  function renderRegPanel() {
    ensureRegDom(); regLoad();
    var body = regEl.querySelector('#regBody'); var title = regEl.querySelector('#regTitle'); var sub = regEl.querySelector('#regSub');
    if (!body) return;
    if (regState.mode === 'admin') {
      if (title) title.textContent = '🔒 빠른 등록 승인';
      if (sub) sub.textContent = '승인 대기 ' + regPending.length + '건 · 1터치 승인·반려';
      var h = '';
      h += '<div class="tr-pfld-card2"><div class="tr-pfld-top"><b>승인 대기</b><em>' + regPending.length + '건</em></div>';
      if (!regPending.length) h += '<p class="tr-pfld-note">승인 대기 중인 등록이 없어요. 고객·업체·물류회사가 [업체·고객 등록]에서 접수하면 여기에 모여요.</p>';
      regPending.forEach(function (r) {
        h += '<div class="tr-reg-row" data-regid="' + esc(r.id) + '"><div class="tx"><b>' + esc(r.name) + ' · ' + esc(REG_KINDS[r.kind] || '고객') + '</b><span>' + esc(r.phone) + (r.region ? ' · ' + esc(r.region) : '') + ' · ' + esc(pfTimeHM(r.t)) + '</span></div><span class="tr-reg-badge">승인 대기</span><button type="button" class="tr-reg-ok" data-regok="' + esc(r.id) + '">승인</button><button type="button" class="tr-reg-no" data-regno="' + esc(r.id) + '">반려</button></div>';
      });
      h += '</div>';
      h += '<div class="tr-pfld-card2"><div class="tr-pfld-top"><b>승인 완료</b><em>' + regApproved.length + '건</em></div>';
      if (!regApproved.length) h += '<p class="tr-pfld-note">아직 승인된 등록이 없어요.</p>';
      regApproved.slice(-8).reverse().forEach(function (r) {
        h += '<div class="tr-reg-row"><div class="tx"><b>' + esc(r.name) + ' · ' + esc(REG_KINDS[r.kind] || '고객') + '</b><span>' + esc(r.phone) + (r.region ? ' · ' + esc(r.region) : '') + ' · ' + esc(pfTimeHM(r.approvedAt || r.t)) + '</span></div><span class="tr-reg-badge ok">승인됨</span></div>';
      });
      h += '</div><p class="tr-pfld-note">개인정보 최소 수집 — 이름(상호)·연락처·지역·종류만 이 기기에 저장돼요. 승인 전에는 아무에게도 노출되지 않아요.</p>';
      body.innerHTML = h;
      return;
    }
    if (title) title.textContent = '빠른 등록 — ' + (REG_KINDS[regState.kind] || '고객');
    if (sub) sub.textContent = '10초 입력 → 승인 대기 → 사장님 1터치 승인';
    var hf = '<div class="tr-pfld-card2"><div class="tr-pfld-top"><b>1단계 · 내 정보 입력</b><em>10초</em></div>'
      + '<div class="tr-reg-kinds">' + ['customer', 'shop', 'logistics'].map(function (k) { return '<button type="button" class="tr-reg-kind' + (regState.kind === k ? ' on' : '') + '" data-regkind="' + k + '">' + REG_KINDS[k] + '</button>'; }).join('') + '</div>'
      + '<label class="tr-reg-field">이름(상호)<input id="regName" type="text" placeholder="예: 홍길동 / 행복렉카" autocomplete="off"></label>'
      + '<label class="tr-reg-field">연락처<input id="regPhone" type="tel" placeholder="010-0000-0000" autocomplete="off"></label>'
      + '<label class="tr-reg-field">지역 (선택)<input id="regRegion" type="text" placeholder="예: 안산·화성" autocomplete="off"></label>'
      + '<div class="tr-pfld-acts"><button type="button" class="tr-pfld-btn" id="regSubmit">승인 요청 보내기</button></div>'
      + (regState.msg ? '<p class="tr-pfld-note"><b>' + esc(regState.msg) + '</b></p>' : '')
      + '</div>';
    var my = regPending.filter(function (r) { return r.status === 'pending'; });
    hf += '<div class="tr-pfld-card2"><div class="tr-pfld-top"><b>2단계 · 승인 대기</b><em>' + my.length + '건</em></div>';
    if (!my.length) hf += '<p class="tr-pfld-note">접수한 등록이 오면 여기에 [승인 대기]로 표시돼요. 사장님이 확인하고 1터치로 승인·반려해요.</p>';
    my.forEach(function (r) {
      hf += '<div class="tr-reg-row" data-regid="' + esc(r.id) + '"><div class="tx"><b>' + esc(r.name) + ' · ' + esc(REG_KINDS[r.kind] || '고객') + '</b><span>' + esc(r.phone) + (r.region ? ' · ' + esc(r.region) : '') + ' · ' + esc(pfTimeHM(r.t)) + '</span></div><span class="tr-reg-badge">승인 대기</span></div>';
    });
    hf += '</div><p class="tr-pfld-note">승인 전에는 아무에게도 노출되지 않아요 · 이름(상호)·연락처·지역만 이 기기에 저장돼요.</p>';
    body.innerHTML = hf;
  }
  function openRegPanel(mode) {
    regState.mode = (mode === 'admin') ? 'admin' : 'form'; regState.msg = '';
    ensureRegDom(); renderRegPanel(); regEl.hidden = false;
    try { syncHistory(); } catch (e0) {}
    try { window.__talkRegOpen = regState.mode; } catch (e1) {}
    return true;
  }
  function closeRegPanel() { if (regEl) regEl.hidden = true; try { window.__talkRegOpen = ''; } catch (e0) {} }

  /* ══ v813 — 4갈래 가입 세트 (고객 · 차주/기사 · 견인 업체 · 물류/법인) ══════════════════
     · index.html 의 가입 절차와 같은 3단계: 1) 📷 카메라 / 🖼️ 갤러리 → 2) 누락 칸 빨간 강조·안내
       → 3) 저장 확인 카드 + 로컬(이 폰)·서버(/api/reg/save) 저장 검증
     · 저장 키도 본 앱과 같은 키 사용: 고객 rk_cust_car_v1 · 업체 rk-partner-last-v1
       · 차주/기사 rk_driver_reg_v1 · 물류/법인 rk_fleet_reg_v1 (+ 승인 대기 rk_reg_pending_v1) */
  var SU_KINDS = {
    customer: { label: '고객', sub: '내 차 등록', ico: 'i-car', hint: '자동차등록증을 찍으면 더 빨라요', photo: '자동차등록증 · 내 차 사진',
      fields: [
        { id: 'name', label: '성함', req: false, ph: '예) 홍길동', ac: 'name' },
        { id: 'tel', label: '연락처(전화번호)', req: true, type: 'tel', ph: '010-0000-0000', ac: 'tel' },
        { id: 'car', label: '차량번호', req: false, ph: '예) 12가3456' },
        { id: 'model', label: '차종 / 톤수', req: false, ph: '예) 5톤 메가트럭' },
        { id: 'area', label: '운행 지역', req: false, ph: '예) 경기 안산·시흥' }
      ] },
    driver: { label: '차주·기사', sub: '출동기사 가입', ico: 'i-truck', hint: '자동차등록증·자격증을 찍으면 더 빨라요', photo: '자동차등록증 · 자격·면허',
      fields: [
        { id: 'name', label: '성함', req: true, ph: '예) 홍길동', ac: 'name' },
        { id: 'tel', label: '연락처(전화번호)', req: true, type: 'tel', ph: '010-0000-0000', ac: 'tel' },
        { id: 'car', label: '차량번호', req: true, ph: '예) 12가3456' },
        { id: 'model', label: '차종 / 톤수', req: false, ph: '예) 5톤 윙바디' },
        { id: 'lic', label: '자격·면허 정보(선택)', req: false, ph: '예) 화물운송자격증' },
        { id: 'area', label: '활동 지역', req: true, ph: '예) 경기 안산·시흥' }
      ] },
    shop: { label: '견인 업체', sub: '사업자·견인업체 가입', ico: 'i-shop', hint: '사업자등록증을 찍으면 더 빨라요', photo: '사업자등록증 · 자동차등록증',
      fields: [
        { id: 'name', label: '업체명(상호)', req: true, ph: '예) 행복렉카' },
        { id: 'ceo', label: '대표자·담당자', req: true, ph: '예) 홍길동' },
        { id: 'tel', label: '대표 연락처', req: true, type: 'tel', ph: '010-0000-0000', ac: 'tel' },
        { id: 'area', label: '지역', req: true, ph: '예) 경기 안산·화성' },
        { id: 'no', label: '사업자등록번호(선택)', req: false, ph: '000-00-00000' },
        { id: 'kind', label: '업종(선택)', req: false, ph: '예) 렉카·견인' }
      ] },
    fleet: { label: '물류·법인', sub: '법인·물류 가입', ico: 'i-fleet-map', hint: '사업자등록증을 찍으면 더 빨라요', photo: '사업자등록증 · 차량 목록',
      fields: [
        { id: 'name', label: '회사명', req: true, ph: '예) 한진물류' },
        { id: 'ceo', label: '담당자', req: true, ph: '예) 홍길동' },
        { id: 'tel', label: '담당자 연락처', req: true, type: 'tel', ph: '010-0000-0000', ac: 'tel' },
        { id: 'area', label: '본사·지역', req: true, ph: '예) 경기 안산' },
        { id: 'cars', label: '보유 차량 수(선택)', req: false, ph: '예) 12대' },
        { id: 'email', label: '세금계산서 이메일(선택)', req: false, type: 'email', ph: 'billing@company.kr' }
      ] }
  };
  var SU_KEYS = { customer: 'rk_cust_car_v1', driver: 'rk_driver_reg_v1', shop: 'rk-partner-last-v1', fleet: 'rk_fleet_reg_v1' };
  var suEl = null, suState = { kind: 'customer', info: false, photo: '', photoName: '', vals: {}, miss: [], msg: '', saved: null, server: 'idle' };
  function suLoadSaved(kind) {
    try { var j = JSON.parse(localStorage.getItem(SU_KEYS[kind]) || 'null'); return (j && typeof j === 'object') ? j : null; } catch (e) { return null; }
  }
  function suValsFromSaved(kind) {
    var j = suLoadSaved(kind); if (!j) return {};
    if (kind === 'customer') return { name: j.name || '', tel: j.tel || '', car: j.car || '', model: j.model || '', area: j.area || '' };
    if (kind === 'driver') return { name: j.name || '', tel: j.tel || '', car: j.car || '', model: j.model || '', lic: j.lic || '', area: j.area || '' };
    if (kind === 'shop') return { name: j.name || '', ceo: j.ceo || j.mgr || '', tel: j.tel || j.mobile || '', area: j.area || j.addr || '', no: j.no || '', kind: j.type || j.kind || '' };
    return { name: j.company || j.name || '', ceo: j.mgr || j.ceo || '', tel: j.tel || '', area: j.area || '', cars: j.cars || '', email: j.email || '' };
  }
  function ensureSuDom() {
    if (suEl) return suEl;
    suEl = document.createElement('div');
    suEl.className = 'tr-pfld tr-su'; suEl.id = 'signupPanel'; suEl.hidden = true;
    suEl.innerHTML = '<div class="tr-pfld-bd" data-sux="1"></div><div class="tr-pfld-card tr-su-card">'
      + '<div class="tr-pfld-hd"><b id="suTitle">가입 · 등록</b><span id="suSub">4갈래 가입 세트</span><button type="button" class="tr-pfld-x" data-sux="1" aria-label="닫기">✕</button></div>'
      + '<div class="tr-pfld-body tr-su-body" id="suBody"></div></div>';
    root.appendChild(suEl);
    suEl.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-sux]')) { closeSignup(); return; }
      var k = t.closest('[data-sukind]');
      if (k) { suState.kind = k.getAttribute('data-sukind'); suState.miss = []; suState.msg = ''; suState.saved = null; suState.server = 'idle'; suState.photo = ''; suState.photoName = ''; suState.vals = suValsFromSaved(suState.kind); renderSignup(); return; }
      if (t.closest('#suCamBtn')) { var fc = suEl.querySelector('#suCamFile'); if (fc) { fc.value = ''; fc.click(); } return; }
      if (t.closest('#suGalBtn')) { var fg = suEl.querySelector('#suGalFile'); if (fg) { fg.value = ''; fg.click(); } return; }
      if (t.closest('#suSave')) { suSubmit(); return; }
      if (t.closest('#suEdit')) { suState.saved = null; renderSignup(); return; }
      if (t.closest('#suGoNow')) { closeSignup(true); try { openGoNow({}); } catch (eG0) {} return; }
      if (t.closest('#suConsent')) { closeSignup(true); try { openDocSet('consent'); } catch (eG1) {} return; }
      if (t.closest('#suPhotoX')) { suState.photo = ''; suState.photoName = ''; renderSignup(); return; }
    });
    suEl.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'suCamFile' || t.id === 'suGalFile') {
        var f = t.files && t.files[0]; if (!f) return;
        try {
          var rd = new FileReader();
          rd.onload = function () { suState.photo = String(rd.result || ''); suState.photoName = String(f.name || '사진'); suState.msg = ''; renderSignup(); try { window.__talkSignupPhoto = { size: f.size, name: f.name, at: Date.now() }; } catch (eP0) {} };
          rd.readAsDataURL(f);
        } catch (eR) {}
      }
    });
    suEl.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.getAttribute) return;
      var fid = t.getAttribute('data-suf'); if (!fid) return;
      suState.vals[fid] = t.value;
      if (suState.miss.indexOf(fid) >= 0 && String(t.value || '').trim()) { t.classList.remove('is-miss'); }
    });
    return suEl;
  }
  function renderSignup() {
    ensureSuDom();
    var body = suEl.querySelector('#suBody'); if (!body) return;
    var kind = suState.kind, def = SU_KINDS[kind] || SU_KINDS.customer;
    var title = suEl.querySelector('#suTitle'), sub = suEl.querySelector('#suSub');
    if (title) title.textContent = (suState.info ? '내 차 정보' : '가입 · 등록');
    if (sub) sub.textContent = '4갈래 가입 세트 · ' + def.label + ' — ' + def.sub;
    var h = '<div class="tr-su-tabs" role="tablist" aria-label="4갈래 가입 세트 — 고객 · 차주/기사 · 견인 업체 · 물류/법인">';
    Object.keys(SU_KINDS).forEach(function (k) {
      var d = SU_KINDS[k];
      h += '<button type="button" class="tr-su-tab' + (k === kind ? ' on' : '') + '" role="tab" aria-selected="' + (k === kind ? 'true' : 'false') + '" data-sukind="' + k + '" aria-label="' + esc(d.label) + ' — ' + esc(d.sub) + '">'
        + '<svg class="rk-ico" width="13" height="13" aria-hidden="true"><use href="#' + d.ico + '"/></svg><b>' + esc(d.label) + '</b></button>';
    });
    h += '</div>';
    h += '<ol class="tr-su-steps" aria-label="가입 3단계"><li class="on"><i>1</i>📷 카메라 / 🖼️ 갤러리</li><li class="on"><i>2</i>빠진 칸 빨간 안내</li><li class="on"><i>3</i>저장 확인</li></ol>';
    if (suState.saved) {
      var s = suState.saved, v = s.vals;
      var sumRows = [];
      sumRows.push(['사진', suState.photo ? '1장 첨부됨' : '첨부 안 함']);
      def.fields.forEach(function (f) { if (v[f.id] != null && String(v[f.id]).trim()) sumRows.push([f.label.replace(/\(선택\)$/, '').trim(), String(v[f.id]).trim()]); });
      var srvTxt = suState.server === 'ok' ? '✓ 서버 저장 확인됨' : (suState.server === 'fail' ? '· 서버는 지금 연결이 안 돼 이 폰에만 저장했어요' : '… 서버 저장 확인 중');
      h += '<div class="tr-su-done" id="suDone" role="status" aria-live="polite">'
        + '<div class="tr-su-done-hd"><span class="tr-su-check" aria-hidden="true">✓</span><b>저장했어요 · 이 폰에 보관합니다</b></div>'
        + '<div class="tr-su-done-rows">' + sumRows.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') + '</div>'
        + '<div class="tr-su-verify"><span class="ok">✓ 이 폰(브라우저) 저장 확인</span><span class="' + (suState.server === 'ok' ? 'ok' : 'wait') + '" id="suSrvState">' + esc(srvTxt) + '</span></div>'
        + '<div class="tr-su-done-acts"><button type="button" class="tr-su-btn main" id="suGoNow">🚨 지금 바로 출동 요청</button><button type="button" class="tr-su-btn" id="suConsent">📄 구난동의서</button><button type="button" class="tr-su-btn ghost" id="suEdit">✏️ 내용 수정</button></div>'
        + '<p class="tr-su-priv">입력한 정보는 이 폰에 저장되고, 가입 확인을 위해서만 서버로 전송됩니다.</p>'
        + '</div>';
      body.innerHTML = h;
      try { window.__talkSignup = { open: true, kind: kind, saved: true, local: !!s.local, server: suState.server, vals: v, missing: [] }; } catch (eW0) {}
      return;
    }
    var savedOld = suLoadSaved(kind);
    if (savedOld && !suState.msg) {
      h += '<div class="tr-su-saved" role="status"><b>이미 저장된 정보가 있어요</b><span>' + esc(savedOld.savedAt || '이 폰에 저장됨') + ' · 아래에서 고쳐 저장할 수 있어요</span></div>';
    }
    h += '<div class="tr-su-photo">'
      + '<div class="tr-su-photo-txt"><b>1. 사진으로 빠르게</b><span>' + esc(def.photo) + ' — ' + esc(def.hint) + '</span></div>'
      + '<div class="tr-su-photo-btns">'
      + '<button type="button" class="tr-su-pbtn cam" id="suCamBtn" aria-label="카메라로 촬영"><svg class="rk-ico" width="15" height="15" aria-hidden="true"><use href="#i-camera"/></svg>카메라</button>'
      + '<button type="button" class="tr-su-pbtn gal" id="suGalBtn" aria-label="갤러리에서 사진 고르기"><svg class="rk-ico" width="15" height="15" aria-hidden="true"><use href="#i-image"/></svg>갤러리</button>'
      + '</div>'
      + '<input type="file" id="suCamFile" accept="image/*" capture="environment" hidden aria-label="카메라 촬영 사진">'
      + '<input type="file" id="suGalFile" accept="image/*" hidden aria-label="갤러리 사진">'
      + (suState.photo ? '<div class="tr-su-prev"><img src="' + esc(suState.photo) + '" alt="첨부한 사진 미리보기"><button type="button" id="suPhotoX" aria-label="첨부 사진 빼기">✕</button><span>사진 1장 준비됨</span></div>' : '')
      + '</div>';
    h += '<div class="tr-su-fields">';
    def.fields.forEach(function (f) {
      var miss = suState.miss.indexOf(f.id) >= 0;
      var val = (suState.vals[f.id] != null ? suState.vals[f.id] : '');
      h += '<label class="tr-su-f' + (miss ? ' is-miss' : '') + '" data-suf-l="' + f.id + '"><span class="tr-su-lb">' + esc(f.label) + (f.req ? ' <em class="tr-su-req">필수</em>' : '') + '</span>'
        + '<input id="su-' + f.id + '" data-suf="' + f.id + '" type="' + (f.type || 'text') + '"' + (f.type === 'tel' ? ' inputmode="tel"' : '') + (f.ac ? ' autocomplete="' + f.ac + '"' : ' autocomplete="off"') + ' placeholder="' + esc(f.ph || '') + '" value="' + esc(val) + '"' + (miss ? ' aria-invalid="true"' : '') + '></label>';
    });
    h += '</div>';
    if (suState.miss.length || suState.msg) {
      var missNames = suState.miss.map(function (id) { var f = def.fields.filter(function (x) { return x.id === id; })[0]; return f ? f.label.replace(/\(.*\)/, '').trim() : id; });
      h += '<p class="tr-su-miss" id="suMissNote" role="alert">' + (suState.msg ? esc(suState.msg) : ('빠진 항목: ' + missNames.join(' · ') + ' — 빨간 칸을 채워 주세요.')) + '</p>';
    }
    h += '<div class="tr-su-acts"><button type="button" class="tr-su-btn main" id="suSave"><svg class="rk-ico" width="15" height="15" aria-hidden="true"><use href="#i-save"/></svg>정보 저장하기</button></div>';
    h += '<p class="tr-su-priv">계정 없이 바로 가입 · 입력한 정보는 이 폰에만 보관하고, 가입 확인에만 서버로 보냅니다.</p>';
    body.innerHTML = h;
    try { window.__talkSignup = { open: true, kind: kind, saved: false, local: false, server: 'idle', vals: suState.vals, missing: suState.miss.slice() }; } catch (eW1) {}
    if (suState.miss.length) { setTimeout(function () { try { var f0 = suEl.querySelector('.tr-su-f.is-miss input'); if (f0) { f0.focus({ preventScroll: false }); } } catch (eF0) {} }, 30); }
  }
  function suSubmit() {
    var kind = suState.kind, def = SU_KINDS[kind];
    var vals = {}; try { suEl.querySelectorAll('[data-suf]').forEach(function (i) { vals[i.getAttribute('data-suf')] = String(i.value || '').trim(); }); } catch (e0) {}
    suState.vals = vals;
    var miss = [];
    def.fields.forEach(function (f) { if (f.req && !String(vals[f.id] || '').replace(/\s/g, '')) miss.push(f.id); });
    if (vals.tel && String(vals.tel).replace(/\D/g, '').length < 8) { if (miss.indexOf('tel') < 0) miss.push('tel'); }
    if (miss.length) {
      suState.miss = miss;
      var first = def.fields.filter(function (f) { return miss.indexOf(f.id) >= 0; })[0];
      suState.msg = (first ? first.label.replace(/\(.*\)/, '').trim() + ' 필수 칸이 비어 있어요' : '필수 칸이 비어 있어요') + ' — 빨간 칸을 채워 주세요.';
      renderSignup();
      try { window.__talkSignupMiss = { kind: kind, missing: miss.slice(), msg: suState.msg }; } catch (eM0) {}
      return false;
    }
    suState.miss = []; suState.msg = '';
    var now = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var stamp = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()) + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes());
    var obj, localKey = SU_KEYS[kind], pendingKind = 'customer';
    if (kind === 'customer') { obj = { name: vals.name || '', tel: vals.tel || '', car: (vals.car || '').replace(/\s+/g, ''), model: vals.model || '', area: vals.area || '', memo: '', savedAt: stamp }; pendingKind = 'customer'; }
    else if (kind === 'driver') { obj = { name: vals.name || '', tel: vals.tel || '', car: (vals.car || '').replace(/\s+/g, ''), model: vals.model || '', lic: vals.lic || '', area: vals.area || '', savedAt: stamp }; pendingKind = 'customer'; }
    else if (kind === 'shop') { obj = { name: vals.name || '', ceo: vals.ceo || '', mgr: vals.ceo || '', tel: vals.tel || '', area: vals.area || '', no: vals.no || '', type: vals.kind || '', savedAt: stamp }; pendingKind = 'shop'; }
    else { obj = { company: vals.name || '', name: vals.name || '', mgr: vals.ceo || '', ceo: vals.ceo || '', tel: vals.tel || '', area: vals.area || '', cars: vals.cars || '', email: vals.email || '', savedAt: stamp }; pendingKind = 'logistics'; }
    var localOk = false;
    try { localStorage.setItem(localKey, JSON.stringify(obj)); var rb = JSON.parse(localStorage.getItem(localKey) || 'null'); localOk = !!(rb && rb.savedAt === stamp); } catch (eL) { localOk = false; }
    try { regLoad(); regSubmit({ kind: pendingKind, name: vals.name || vals.car || (def.label + ' 가입'), phone: vals.tel || '', region: vals.area || '' }); } catch (eP) {}
    try { if (rkContactAutoBackupOn() && String(vals.tel || '').replace(/\D/g, '').length >= 8) { rkMyContactSave(vals.name || vals.ceo || vals.car || (def.label + ' 고객'), vals.tel); } } catch (eC) {}
    suState.saved = { kind: kind, vals: vals, local: localOk, key: localKey, at: Date.now() };
    suState.server = 'pending';
    renderSignup();
    var payload = { type: (kind === 'shop' ? 'partner' : kind), name: (vals.ceo || vals.name || ''), phone: vals.tel || '', company: (kind === 'shop' || kind === 'fleet') ? (vals.name || '') : '', car: String(vals.car || '').replace(/\s+/g, ''), area: vals.area || '', model: vals.model || '', kind: vals.kind || '', savedAt: stamp, branch: kind };
    try {
      fetch(W + '/api/reg/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.ok ? r.json().catch(function () { return { ok: r.ok }; }) : null; })
        .then(function (j) { suState.server = (j && j.ok !== false) ? 'ok' : 'fail'; if (suState.saved) renderSignupServer(); try { window.__talkSignupServer = { ok: suState.server === 'ok', at: Date.now() }; } catch (eS0) {} })
        .catch(function () { suState.server = 'fail'; if (suState.saved) renderSignupServer(); try { window.__talkSignupServer = { ok: false, at: Date.now() }; } catch (eS1) {} });
    } catch (eF) { suState.server = 'fail'; try { window.__talkSignupServer = { ok: false, at: Date.now() }; } catch (eS2) {} }
    try { window.__talkSignupLast = { kind: kind, key: localKey, local: localOk, vals: vals, at: Date.now() }; } catch (eS3) {}
    return localOk;
  }
  function renderSignupServer() {
    try {
      var el = suEl && suEl.querySelector('#suSrvState'); if (!el) return;
      el.textContent = suState.server === 'ok' ? '✓ 서버 저장 확인됨' : '· 서버는 지금 연결이 안 돼 이 폰에만 저장했어요';
      el.className = suState.server === 'ok' ? 'ok' : 'wait';
      window.__talkSignup = { open: true, kind: suState.kind, saved: true, local: true, server: suState.server, vals: suState.vals, missing: [] };
    } catch (e0) {}
  }
  function openSignup(kind, opts) {
    opts = opts || {};
    ensureSuDom();
    suState.kind = SU_KINDS[kind] ? kind : 'customer';
    suState.info = !!opts.info;
    suState.photo = ''; suState.photoName = ''; suState.miss = []; suState.msg = ''; suState.saved = null; suState.server = 'idle';
    suState.vals = suValsFromSaved(suState.kind);
    suEl.hidden = false;
    renderSignup();
    try { window.__talkSignupOpen = suState.kind; } catch (eO0) {}
    try { syncHistory(); } catch (eO1) {}
    return true;
  }
  function closeSignup(silent) {
    if (suEl) suEl.hidden = true;
    try { window.__talkSignupOpen = ''; } catch (eC0) {}
    if (!silent) { try { syncHistory(); } catch (eC1) {} }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v809 — 정품(index.html) 모듈 직통 지연 로딩 브리지 + UX 5종
       ① 공개 라이브 전국관제(rk-pub-v780)  ② 4+1 실시간 CCTV·녹화·15km 카메라 지도(m73327+rk-room-v773)
       ③ 단톡방(레키 메신저·가족·모임방)     ④ 원링크 출동 상황실·기사 관제(onelink-v614)  ⑤ 노래방(yt-official+rk-karaoke)
       ⑥ 우측 반투명 음악 세로 막대  ⑦ 사진 판독 슬림 레키 + 반투명 안내 띠
     · 첫 화면 부팅 0ms 유지(누를 때만 로드) · 닫기/뒤로가기 시 잔상 0 · 4984 관리자 PIN 노출 0 */
  var talkExt = [];                 /* 열린 정품 오버레이 스택 [{id, close}] — hal 뒤로가기와 연동 */
  window.__talkExt = talkExt;
  /* v809b — 정품 오버레이가 하나라도 열려 있을 때만 body.talk-ext-open.
     talk.html 메인 대화 화면에서 🌐 ENG 알약(#rkpb-lang-btn)이 입력바·[🔊/🔇]를 덮지 않게(talk-mode.css) */
  function syncExtCls() {
    try { document.body.classList.toggle('talk-ext-open', talkExt.length > 0); } catch (e0) {}
  }
  /* v809b — View Transitions API: 정품 오버레이 열기·닫기를 부드럽게 교차 전환(지원 브라우저 + 모션 허용 시에만).
     · 업데이트는 VT 콜백(다음 프레임)에서 실행 · 미지원/reduced-motion/예외 시에는 기존처럼 즉시 실행
     · 세대 번호로 오래된 콜백을 취소하고, 모든 프로미스 거부를 삼켜 오류 0 */
  var __vtGen = 0;
  function vtCan() {
    try {
      return !!(document.startViewTransition && document.visibilityState !== 'hidden'
        && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches));
    } catch (e0) { return false; }
  }
  function vtRun(update) {
    if (!vtCan()) { try { update(); } catch (e1) {} return false; }
    var gen = ++__vtGen;
    try {
      try { window.__talkVTRuns = (window.__talkVTRuns || 0) + 1; } catch (eC) {}
      var tr = document.startViewTransition(function () {
        if (gen !== __vtGen) return;
        try { update(); } catch (e2) {}
      });
      if (tr) {
        try { if (tr.ready && tr.ready.catch) tr.ready.catch(function () {}); } catch (e3) {}
        try { if (tr.finished && tr.finished.catch) tr.finished.catch(function () {}); } catch (e4) {}
      }
      return true;
    } catch (e5) { try { update(); } catch (e6) {} return false; }
  }
  function extPush(id, closeFn) {
    id = String(id);
    talkExt = talkExt.filter(function (x) { return x.id !== id; });
    talkExt.push({ id: id, close: closeFn, t: ++ovSeq, at: Date.now() });
    try { window.__talkExt = talkExt; } catch (e0) {}
    syncExtCls();
    syncHistory();
  }
  function extCloseById(id, silent) {
    id = String(id);
    var found = null;
    var next = [];
    talkExt.forEach(function (x) { if (x.id === id && !found) found = x; else next.push(x); });
    talkExt = next;
    try { window.__talkExt = talkExt; } catch (e0) {}
    if (found && found.close) {
      if (silent) { try { found.close(); } catch (e1) {} syncExtCls(); }
      else { vtRun(function () { try { found.close(); } catch (e1) {} syncExtCls(); }); }
    } else { syncExtCls(); }
    if (!silent) { try { syncHistory(); } catch (e2) {} }
    return !!found;
  }
  function extRemove(id) {   /* 모듈이 스스로 닫았을 때(✕) — 히스토리는 syncHistory 가 되돌린다 */
    id = String(id);
    var n0 = talkExt.length;
    talkExt = talkExt.filter(function (x) { return x.id !== id; });
    try { window.__talkExt = talkExt; } catch (e0) {}
    syncExtCls();
    if (talkExt.length !== n0) { try { if (halBatch > 0) { /* batch 중엔 나중에 한번에 */ } else syncHistory(); } catch (e1) {} }
  }
  function extCloseTop() {
    if (!talkExt.length) return false;
    var top = talkExt[talkExt.length - 1];
    extCloseById(top.id, false);
    return true;
  }
  function extCloseAll(silent) {
    if (!talkExt.length) return;
    var list = talkExt.slice().reverse();
    talkExt = []; try { window.__talkExt = talkExt; } catch (eX) {}
    var run = function () { list.forEach(function (x) { try { x.close && x.close(); } catch (e) {} }); syncExtCls(); };
    if (silent) { halBatch++; try { run(); } finally { halBatch--; } }
    else { vtRun(function () { halBatch++; try { run(); } finally { halBatch--; } }); }
    if (!silent) { try { syncHistory(); } catch (e2) {} }
  }
  function extIdOfClose(id) {
    if (id === 'rkpb-root') return function () { try { if (window.RK_PUB && window.RK_PUB.close) window.RK_PUB.close(); } catch (e) {} };
    /* v814 — CCTV 개별 타일 100% 확대([✕]/뒤로가기 역순 복귀) · 생활편의 허브 */
    if (id === 'cctv-tile-fs') return function () { try { if (typeof window.rkCctvTileFsClose === 'function') window.rkCctvTileFsClose(); } catch (e) {} };
    if (id === 'rkl-hub') return function () { try { if (typeof window.rkLifeClose === 'function') window.rkLifeClose(); } catch (e) {} };
    return function () {};
  }
  try { window.rkHistPush = function (id) { extPush(String(id), extIdOfClose(String(id))); }; } catch (eHp0) {}
  try { window.rkHistPushFn = function (id, closeFn) { extPush(String(id), typeof closeFn === 'function' ? closeFn : extIdOfClose(String(id))); }; } catch (eHp1) {}
  try { window.rkHistWithdraw = function (id) { extRemove(String(id)); }; } catch (eHw0) {}
  try { window.rkHistForget = function (id) { talkExt = talkExt.filter(function (x) { return x.id !== String(id); }); try { window.__talkExt = talkExt; } catch (e0) {} syncExtCls(); }; } catch (eHf0) {}

  /* ── 정품 모듈이 부르는 공용 브리지(talk.html 에 없던 것) ── */
  var __leafletState = 0, __leafletWait = [];
  try {
    if (typeof window.setToast !== 'function') {
      window.setToast = function (msg) {
        var s = String(msg == null ? '' : msg);
        try { showRouteToast(s); } catch (e0) {}
        try { window.__talkToastLast = s; } catch (e1) {}
        try { console.log('[talk] toast ' + s.slice(0, 140)); } catch (e2) {}
      };
    }
    window.toast = window.toast || window.setToast;
    /* v814 — 정품 구난동의서 녹음(m56854.js) 브리지: 마이크 제약 · 계산칸 조회 */
    if (typeof window.rkMicAudio !== 'function') window.rkMicAudio = function () { try { return { audio: recAudioConstraints() }; } catch (e0) { return { audio: true }; } };
    if (typeof window.calcGet !== 'function') window.calcGet = function (id) { return document.getElementById(id); };
    if (typeof window.calcRender !== 'function') window.calcRender = function () {};
    window.admKey = function () { try { return isOwnerAdmin() ? ADMIN_PASS : ''; } catch (e0) { return ''; } };
    /* rkAdminWarn 은 정품 rk-admin-warn-v789.js 가 직접 정의하므로 덮지 않는다(있으면 return 하는 가드 때문) */
    window.rkCamOpen = function () { try { return openTalkCam(); } catch (e0) { return false; } };
    window.rkCctvOpen = function (o) { try { return openGenuineCctv((o && o.sub) ? o.sub : ''); } catch (e0) { return false; } };
    window.rkCctvHls = function (cb) {
      try { if (window.Hls) { cb && cb(); return; } } catch (e0) {}
      try {
        var s = document.createElement('script'); s.src = 'assets/hls.min.js?v=557';
        s.onload = function () { try { cb && cb(); } catch (e1) {} };
        s.onerror = function () { try { cb && cb(); } catch (e2) {} };
        document.head.appendChild(s);
      } catch (e3) { try { cb && cb(); } catch (e4) {} }
    };
    window.dspLeaflet = function (cb) {
      if (window.L && window.L.map) { try { cb && cb(true); } catch (e0) {} return; }
      if (cb) __leafletWait.push(cb);
      if (__leafletState === 1) return;
      __leafletState = 1;
      try {
        if (!document.getElementById('rk-leaflet-css')) {
          var lc = document.createElement('link'); lc.id = 'rk-leaflet-css'; lc.rel = 'stylesheet';
          lc.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(lc);
        }
      } catch (e1) {}
      var finL = function (ok) {
        __leafletState = ok ? 2 : 0;
        var w = __leafletWait; __leafletWait = [];
        w.forEach(function (f) { try { f(!!(ok && window.L && window.L.map)); } catch (e2) {} });
      };
      try {
        var sc = document.createElement('script'); sc.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; sc.async = true;
        sc.onload = function () { finL(!!(window.L && window.L.map)); };
        sc.onerror = function () { finL(false); };
        document.head.appendChild(sc);
        setTimeout(function () { if (__leafletState === 1) finL(!!(window.L && window.L.map)); }, 8000);
      } catch (e3) { finL(false); }
    };
    window.rkSpeakLang = function (txt) { try { speak(String(txt || '')); } catch (e0) {} };
    window.rkGateHide = window.rkGateHide || function () {};
    window.rkGateRestoreSoon = window.rkGateRestoreSoon || function () {};
    window.rkCloseOtherSheets = function () {
      try { if (typeof closeQuickPanels === 'function') closeQuickPanels(true); } catch (e0) {}
      try { if (typeof guideIsOpen === 'function' && guideIsOpen()) closeGuide(true); } catch (e1) {}
      try { if (typeof closeGlassPanel === 'function') closeGlassPanel(true); } catch (e2) {}
      try { if (arcState.open) closeFolderArc(true); } catch (e3) {}
    };
    window.closePhotoMenu = window.closePhotoMenu || function () {};
    window.rkCloseWindowsNow = window.rkCloseWindowsNow || function () {};
    window.rkStageSync = window.rkStageSync || function () {};
  } catch (eBr0) {}

  /* ── 정품 모듈 직통 열기 ── */
  function openPublicBoard(quad) {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    try { if (!(state.view === 'route' && state.nationwide)) openNationwideMap(); } catch (e0) {}   /* 아래 내장 지도는 폴백 유지 */
    openTalkBundle('pub', quad ? 'quad' : '');
    return true;
  }
  function openGenuineCctv(sub) {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openTalkBundle('cctvroom', sub || '');
    return true;
  }
  function openOnelink(role) {
    role = (role === 'drv' || role === 'nc') ? role : 'cust';
    if (role === 'nc' && !isOwnerAdmin()) {
      try { openGlassPanel(4); } catch (e0) {}
      try { window.__talkNcBlocked = (window.__talkNcBlocked || 0) + 1; } catch (e1) {}
      return true;
    }
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openTalkBundle('onelink', role);
    return true;
  }

  /* ── ⑥ 우측 반투명 음악 세로 막대 [🎵 · ⏸/▶ · ✕] ── */
  var musicBar = document.getElementById('musicBar');
  var musicBarVolBtn = document.getElementById('musicBarVol');   /* v811b — 통합 막대 [🔊/🔇] */
  var musicBarToggleBtn = document.getElementById('musicBarToggle');
  var musicBarNoteBtn = document.getElementById('musicBarNote');
  var musicBarCloseBtn = document.getElementById('musicBarClose');
  function isReelPlaying() { try { return !!(state.view === 'reel' && reelVideo && !reelVideo.paused && !reelVideo.ended); } catch (e0) { return false; } }
  function musicBarActive() {
    try { if (isMusicPlaying() || isReelPlaying()) return true; } catch (e0) {}
    return false;
  }
  function musicBarPausedState() {
    try {
      if (isReelPlaying() || (state.view === 'reel' && reelVideo && reelVideo.paused)) return !!(reelVideo && reelVideo.paused);
      if (ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1') return !!window.__talkMiniPaused;
    } catch (e0) {}
    return false;
  }
  function syncMusicBar() {
    if (!musicBar) return;
    var on = musicBarActive();
    var cls = root.classList.contains('has-media-bar');
    if (on !== !!state.musicBarOn) {
      state.musicBarOn = on;
      try { musicBar.hidden = !on; } catch (e0) {}
    }
    /* v811b — 통합 막대 표시 상태를 루트에 반영(별도 #volFab 숨김·표시 1:1) */
    if (on !== cls) {
      root.classList.toggle('has-media-bar', on);
      try { syncVolBar(); } catch (eSvb) {}
    }
    if (!on) { try { window.__talkMusicBar = { shown: false }; } catch (e1) {} return; }
    var paused = musicBarPausedState();
    if (musicBarToggleBtn) {
      musicBarToggleBtn.textContent = paused ? '▶' : '⏸';
      musicBarToggleBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      musicBarToggleBtn.setAttribute('aria-label', paused ? '음악 다시 재생' : '음악 일시정지');
    }
    if (musicBarNoteBtn) musicBarNoteBtn.setAttribute('aria-label', paused ? '음악 다시 재생' : '음악 일시정지');
    try {
      var mbv2 = document.getElementById('musicBarVol');
      if (mbv2) {
        var dead2 = !!(state.muted || state.vol <= 0);
        mbv2.textContent = dead2 ? '🔇' : '🔊';
        mbv2.classList.toggle('is-muted', dead2);
        mbv2.setAttribute('aria-label', state.muted ? '음소거 해제' : '음소거');
        mbv2.setAttribute('aria-pressed', dead2 ? 'true' : 'false');
      }
    } catch (eMbv2) {}
    try { window.__talkMusicBar = { shown: true, paused: paused, view: state.view, unified: true }; } catch (e2) {}
  }
  function toggleMusicBarPlay() {
    var paused = false;
    try {
      if (state.view === 'reel' && reelVideo) {
        if (reelVideo.paused) { reelVideo.play(); paused = false; } else { reelVideo.pause(); paused = true; }
      } else if (ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1') {
        var toPause = !window.__talkMiniPaused;
        window.__talkMiniPaused = toPause;
        try { ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: toPause ? 'pauseVideo' : 'playVideo', args: [] }), '*'); } catch (e1) {}
        paused = toPause;
      } else if (typeof toggleMiniPlay === 'function') {
        toggleMiniPlay();
        paused = !!window.__talkMiniPaused;
      }
    } catch (e2) {}
    try { window.__talkMusicBarToggles = (window.__talkMusicBarToggles || 0) + 1; window.__talkMusicBarLastPaused = paused; } catch (e3) {}
    syncMusicBar();
    return paused;
  }
  function closeMusicBar() {
    try { stopMusic(); } catch (e0) {}
    try { if (reelVideo && !reelVideo.paused) reelVideo.pause(); } catch (e1) {}
    try { window.__talkMiniPaused = false; } catch (e2) {}
    state.musicBarOn = true;   /* 강제로 갱신되게 */
    syncMusicBar();
    try { window.__talkMusicBarClosed = (window.__talkMusicBarClosed || 0) + 1; } catch (e3) {}
    return true;
  }
  if (musicBarToggleBtn) musicBarToggleBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleMusicBarPlay(); });
  if (musicBarNoteBtn) musicBarNoteBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleMusicBarPlay(); });
  if (musicBarVolBtn) musicBarVolBtn.addEventListener('click', function (e) {
    e.preventDefault(); e.stopPropagation();
    setMuted(!state.muted);   /* v811b — 통합 막대 [🔊/🔇] 1탭 음소거 토글(기존 applyVolume 1:1) */
    try {
      if (reelVideo) { reelVideo.volume = state.muted ? 0 : Math.max(0, Math.min(1, state.vol)); reelVideo.muted = !!state.muted; }
    } catch (eMbv3) {}
    renderVol();
    syncMusicBar();
  });
  if (musicBarCloseBtn) musicBarCloseBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeMusicBar(); });

  /* ── ⑦ 사진 판독 답변 중 레키 슬림 고정 + 사진 위 반투명 검정 유리 띠 ── */
  function setPhotoAnswer(on, info) {
    state.photoAnswer = !!on;
    try { chatPane.classList.toggle('is-photo-answer', state.photoAnswer); } catch (e0) {}
    try { window.__talkPhotoAnswer = state.photoAnswer ? { on: true, overlay: !!(info && info.overlay) } : null; } catch (e1) {}
    try { updateRekki(); } catch (e2) {}
    return state.photoAnswer;
  }
  function togglePhotoNote(bub) {
    if (!bub) return false;
    var note = bub.querySelector('[data-photo-note]');
    if (!note) return false;
    var hid = note.classList.toggle('is-hidden');
    try { note.hidden = hid; } catch (e0) {}
    try { window.__talkPhotoNoteHidden = hid; window.__talkPhotoNoteToggles = (window.__talkPhotoNoteToggles || 0) + 1; } catch (e1) {}
    return hid;
  }
  try {
    bubbles.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var rs = t.closest('[data-photo-reshoot]');
      if (rs) { e.preventDefault(); try { if (window.__talkCam && typeof window.__talkCam.reshoot === 'function') window.__talkCam.reshoot(); } catch (e0) {} return; }
      var bg = t.closest('[data-photo-big]');
      if (bg) {
        e.preventDefault();
        try {
          var b0 = bg.closest('.tr-bub-photo');
          var im0 = b0 ? b0.querySelector('img.tr-bub-img') : null;
          var cv0 = b0 ? b0.querySelector('canvas.tr-cam-labelcv') : null;
          if (im0 && im0.src) openPhotoViewer(im0.src);
          else if (cv0 && cv0.toDataURL) openPhotoViewer(cv0.toDataURL('image/png'));
        } catch (e1) {}
        return;
      }
      if (t.closest('canvas.tr-cam-labelcv')) {
        var b2 = t.closest('.tr-bub-photo');
        if (b2 && b2.querySelector('[data-photo-note]')) { try { e.preventDefault(); } catch (e2) {} togglePhotoNote(b2); }
        return;
      }
    });
  } catch (ePb0) {}

  /* ── ⑤ 묶음 지연 로딩(첫 화면 부팅 부담 0 · 누를 때만 동적 로드)
     v809 — index.html 정품 모듈 그대로 직통 이식(간이 화면 0):
       · pub       공개 라이브 전국관제 (rk-pub-geo-v780 + rk-pub-v780)
       · cctvroom  4+1 실시간 CCTV · 지난 녹화 검색 · 반경 15km 카메라 지도 (m73327 + m85025 + m85914 + rk-cctv-v783 + rk-cctv-more-v789 + rk-cctv-fix-v787 + rk-room-v773)
       · messenger 레키 메신저 (rk-messenger-v736) / room 가족·모임방 (m76033)
       · onelink   원링크 고객 출동 상황실 · 기사 관제 (onelink-v614)
       · karaoke   레키 노래방 (yt-official-v622 + rk-karaoke-v730 + rk-kara-v796) */
  var TALK_BUNDLES = {
    karaoke: { name: '레키 노래방', css: ['assets/rk-karaoke-v730.css?v=813c', 'assets/rk-kara-v796.css?v=813c'],
      js: ['assets/yt-official-v622.js?v=813c', 'assets/rk-karaoke-v730.js?v=813c', 'assets/rk-kara-v796.js?v=813c'] },
    tv: { name: '실시간 TV · 숏폼 · 라디오', css: ['assets/rk-shorts-v736.css?v=813'], js: ['assets/rk-shorts-v736.js?v=813'] },
    life: { name: '생활 · 편의 · 번역', css: ['assets/rk-life-v731.css?v=814d'], js: ['assets/rk-life-v731.js?v=814d'] },
    docscan: { name: '문서 스캔 · 내 서류함', css: ['assets/rk-clean-v655.css?v=807'], js: ['assets/rk-docscan-v655.js?v=807h'] },
    pub: { name: '공개 라이브 전국관제', css: ['assets/rk-pub-v780.css?v=809'],
      js: ['assets/rk-pub-geo-v780.js?v=809', 'assets/rk-pub-v780.js?v=809'] },
    messenger: { name: '레키 메신저', css: ['assets/rk-messenger-v736.css?v=743'], js: ['assets/rk-messenger-v736.js?v=809'] },
    room: { name: '가족·모임방', css: ['assets/rk-group-v809.css?v=809'], js: ['assets/boot/m76033.js?v=809'],
      html: { url: 'assets/boot/h/group-loc-sheet.html?v=809', id: 'group-loc-sheet', cls: 'reg-sheet' } },
    onelink: { name: '원링크 출동 상황실 · 기사 관제', css: ['assets/onelink-v614.css?v=809'], js: ['assets/onelink-v614.js?v=809'] },
    cctvroom: { name: '4+1 실시간 CCTV · 녹화 검색 · 카메라 지도', css: ['assets/rk-cctv-v809.css?v=814d', 'assets/rk-cctv-v812.css?v=814d', 'assets/rk-cctv-v813.css?v=814d'],
      js: ['assets/boot/m73327.js?v=814d', 'assets/boot/m85025.js?v=814d', 'assets/boot/m85914.js?v=814d', 'assets/boot/m85303.js?v=814d',
        'assets/rk-cctv-v783.js?v=814d', 'assets/rk-cctv-more-v789.js?v=814d', 'assets/rk-cctv-fix-v787.js?v=814d', 'assets/rk-room-v773.js?v=814d',
        'assets/rk-cctv-v812.js?v=814d', 'assets/rk-cctv-v813.js?v=814d'],
      html: { url: 'assets/boot/h/cctv-sheet.html?v=814d', id: 'cctv-sheet', cls: 'reg-sheet' } }
  };
  var talkBundleState = {};
  window.__talkLazyBundles = {};
  function talkBundleIsLoaded(key) { return !!(talkBundleState[key] && talkBundleState[key].loaded); }
  function talkBundleLoadPromise(key) {
    var b = TALK_BUNDLES[key]; if (!b) return Promise.resolve(false);
    if (talkBundleState[key] && talkBundleState[key].p) return talkBundleState[key].p;
    var st = { key: key, css: 0, js: 0, loaded: false, done: false };
    talkBundleState[key] = st;
    st.p = new Promise(function (resolve) {
      var tasks = [];
      (b.css || []).forEach(function (href) {
        tasks.push(new Promise(function (res) {
          try {
            var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.setAttribute('data-talk-bundle', key);
            l.onload = function () { st.css++; res(); }; l.onerror = function () { res(); };
            document.head.appendChild(l); setTimeout(res, 2500);
          } catch (e) { res(); }
        }));
      });
      var jsChain = (b.js || []).reduce(function (chain, src) {
        return chain.then(function () {
          return new Promise(function (res) {
            try {
              var sc = document.createElement('script'); sc.src = src; sc.setAttribute('data-talk-bundle', key);
              sc.onload = function () { st.js++; res(); }; sc.onerror = function () { res(); };
              document.head.appendChild(sc); setTimeout(res, 2500);
            } catch (e) { res(); }
          });
        });
      }, Promise.resolve());
      /* v809 — 정품 HTML 조각(예: cctv-sheet.html · group-loc-sheet.html) 호스트에 주입 */
      var htmlP = Promise.resolve();
      if (b.html) {
        htmlP = new Promise(function (resH) {
          try {
            var host = document.getElementById(b.html.id);
            if (!host) {
              host = document.createElement('div'); host.id = b.html.id; if (b.html.cls) host.className = b.html.cls;
              host.hidden = true; document.body.appendChild(host);
            }
            if (host.getAttribute('data-talk-html-done') === '1') { resH(); return; }
            fetch(b.html.url, { cache: 'force-cache' }).then(function (rH) { return rH.text(); }).then(function (tH) {
              host.innerHTML = tH; host.setAttribute('data-talk-html-done', '1'); st.html = 1; resH();
            }).catch(function () { resH(); });
            setTimeout(resH, 4000);
          } catch (eH) { resH(); }
        });
      }
      Promise.all(tasks.concat([jsChain, htmlP])).then(function () {
        st.loaded = true; st.done = true;
        window.__talkLazyBundles[key] = { loaded: true, css: st.css, js: st.js, html: st.html || 0, at: Date.now() };
        try { console.log('[talk] lazy bundle ' + key + ' loaded (css ' + st.css + ', js ' + st.js + ')'); } catch (e0) {}
        resolve(true);
      });
    });
    return st.p;
  }
  /* ══ v807g ⑥ — 문서 스캔: 상단 모니터 영역 안(docscan 뷰 · overflow:hidden)에서만 렌더 ══
     · rk-docscan-v655.js 는 본 앱용이라 document.body 에 #rkd-scan 을 붙이고(position:fixed 스타일도 talk.html 엔 없음)
       → talk.html 에서는 #docscanHost 안으로 옮겨 가두고, 화면 전환·홈 복귀·닫기 시 즉시 hidden + 정리(채팅방 잔상 0) */
  var docscanHost = $('#docscanHost'), docscanMO = null;
  function docscanIsOpen() {
    var d = document.getElementById('rkd-scan');
    return !!(d && !d.hidden && state.view === 'docscan');
  }
  function closeDocScan(silent) {
    try { if (typeof window.rkDocScanClose === 'function') window.rkDocScanClose(); } catch (eDc0) {}
    var d = document.getElementById('rkd-scan');
    if (d && d.parentNode === docscanHost) { try { docscanHost.removeChild(d); } catch (eDc5) {} }
    if (d) { try { d.hidden = true; } catch (eDc1) {} }
    try { document.body.classList.remove('rkd-open'); } catch (eDc2) {}
    try { window.__talkDocScanOpen = false; } catch (eDc4) {}
    if (state.view === 'docscan' && !silent) { try { openView('home', { raw: '' }); } catch (eDc3) {} }
  }
  function mountDocScanPanel() {
    var d = document.getElementById('rkd-scan');
    if (!d || !docscanHost) return false;
    if (d.parentElement !== docscanHost) { try { docscanHost.appendChild(d); } catch (eDm0) { return false; } }
    if (!d.__trMounted) {
      d.__trMounted = 1;
      /* 패널의 ✕·바깥 톡 → 모듈 close() 가 hidden=true 로 바꾸면 문서 스캔 화면도 홈으로 즉시 복귀 */
      try {
        docscanMO = new MutationObserver(function () {
          if (d.hidden && state.view === 'docscan') { try { openView('home', { raw: '' }); } catch (eDo0) {} }
          try { window.__talkDocScanOpen = !d.hidden && state.view === 'docscan'; } catch (eDo1) {}
        });
        docscanMO.observe(d, { attributes: true, attributeFilter: ['hidden'] });
      } catch (eDm2) {}
    }
    try { window.__talkDocScanOpen = !d.hidden && state.view === 'docscan'; } catch (eDm3) {}
    return true;
  }
  function openDocScanView(kind) {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openView('docscan', { raw: '' });
    var ok = false;
    try { if (typeof window.rkDocScan === 'function') ok = !!window.rkDocScan(kind || 'note'); } catch (eDsV0) {}
    if (!ok || !mountDocScanPanel()) { try { openQuickSheet('docs', '문서 스캔'); } catch (eDsV1) {} return false; }
    try { window.__talkBundleOpened = { key: 'docscan', via: 'docscan-view' }; } catch (eDsV2) {}
    return true;
  }
  /* v809b — 오버레이 열기: View Transitions 교차 전환(미지원·reduced-motion 이면 즉시 실행) */
  function talkBundleOpenNow(key, sub) {
    return vtRun(function () { talkBundleOpenNowRun(key, sub); });
  }
  function talkBundleOpenNowRun(key, sub) {
    /* ══ v809 — 정품 모듈 직통 열기(지연 로딩 완료 뒤 호출) ══ */
    if (key === 'karaoke') {
      if (typeof window.rkKaraokeOpen === 'function') {
        try {
          window.rkKaraokeOpen(sub ? { q: String(sub) } : {});
          extPush('rkyo', function () { try { if (typeof window.rkKaraokeClose === 'function') window.rkKaraokeClose(); } catch (eKc) {} try { if (typeof window.rkYtClose === 'function') window.rkYtClose(); } catch (eKc2) {} });
          try { window.__talkBundleOpened = { key: key, sub: sub || '', via: 'module' }; } catch (e1k) {}
          return;
        } catch (e1) {}
      }
      openQuickSheet('karaoke', '레키 노래방');
      try { window.__talkBundleOpened = { key: key, sub: sub, via: 'notice' }; } catch (e1n) {}
      return;
    }
    if (key === 'pub') {
      if (typeof window.rkPublicOpen === 'function') {
        try {
          window.rkPublicOpen(sub === 'quad' ? { quad: true } : {});
          extPush('rkpb-root', function () { try { if (window.RK_PUB && typeof window.RK_PUB.close === 'function') window.RK_PUB.close(); } catch (ePc) {} });
          try { window.__talkBundleOpened = { key: key, via: 'module' }; } catch (e2) {}
          return;
        } catch (e2x) {}
      }
      try { window.__talkBundleOpened = { key: key, via: 'fallback' }; } catch (e2f) {}
      return;
    }
    if (key === 'messenger') {
      if (typeof window.rkMsgOpen === 'function') {
        try {
          window.rkMsgOpen();
          extPush('rkmsg', function () { try { if (window.rkMessenger && typeof window.rkMessenger.close === 'function') window.rkMessenger.close(); } catch (eMc) {} });
          try { window.__talkBundleOpened = { key: key, via: 'module' }; } catch (e3) {}
          return;
        } catch (e3x) {}
      }
      openQuickSheet('fn:rkMsgOpen', '레키 메신저');
      try { window.__talkBundleOpened = { key: key, via: 'notice' }; } catch (e3n) {}
      return;
    }
    if (key === 'room') {
      if (typeof window.rkGrpOpen === 'function') {
        try {
          window.rkGrpOpen();
          extPush('group-loc-sheet', function () { try { if (typeof window.rkGrpClose === 'function') window.rkGrpClose(); } catch (eGc) {} });
          try { window.__talkBundleOpened = { key: key, via: 'module' }; } catch (e4) {}
          return;
        } catch (e4x) {}
      }
      openQuickSheet('grp', '가족·모임방');
      try { window.__talkBundleOpened = { key: key, via: 'quick' }; } catch (e4q) {}
      return;
    }
    if (key === 'onelink') {
      var role = (sub === 'drv' || sub === 'nc') ? sub : 'cust';
      if (typeof window.rkOlOpen === 'function') {
        try {
          var mic0 = document.getElementById('rk-all-mic');
          if (mic0) { mic0.style.display = 'none'; mic0.setAttribute('aria-hidden', 'true'); }
          if (role === 'nc') {
            if (!isOwnerAdmin()) {
              try { openGlassPanel(4); } catch (eNcLock) {}
              try { window.__talkBundleOpened = { key: key, sub: 'nc', via: 'locked' }; } catch (e5l) {}
              return;
            }
            try { window.rkNcOpen(); } catch (eNcO) {}
            extPush('rk-nc', function () { try { if (typeof window.rkNcClose === 'function') window.rkNcClose(); } catch (eNcC) {} });
          } else if (role === 'drv') {
            window.rkOlOpen('drv');
            extPush('rk-ol', function () { try { if (typeof window.rkOlClose === 'function') window.rkOlClose(); } catch (eOlC) {} });
          } else {
            window.rkOlOpen('cust');
            extPush('rk-ol', function () { try { if (typeof window.rkOlClose === 'function') window.rkOlClose(); } catch (eOlC2) {} });
          }
          try { window.__talkBundleOpened = { key: key, sub: role, via: 'module' }; } catch (e5) {}
          return;
        } catch (e5x) {}
      }
      openQuickSheet('onelink', '출동 상황실');
      try { window.__talkBundleOpened = { key: key, sub: role, via: 'notice' }; } catch (e5n) {}
      return;
    }
    if (key === 'cctvroom') {
      if (typeof window.rkCctvOpen === 'function') {
        try {
          window.rkCctvOpen({});
          extPush('cctv-sheet', function () { try { if (typeof window.rkCctvClose === 'function') window.rkCctvClose(); } catch (eCc) {} });
          if (sub === 'arch') { try { if (typeof window.rkArchTab === 'function') window.rkArchTab(1); } catch (eAr1) {} }
          if (sub === 'map') { try { if (typeof window.rkCmapOpen === 'function') window.rkCmapOpen(); } catch (eCm1) {} }
          try { window.__talkBundleOpened = { key: key, sub: sub || '', via: 'module' }; } catch (e6) {}
          return;
        } catch (e6x) {}
      }
      openQuickSheet('cctv', '도로 CCTV');
      try { window.__talkBundleOpened = { key: key, via: 'notice' }; } catch (e6n) {}
      return;
    }
    if (key === 'tv') {
      if (sub === 'shorts' || !sub) {
        if (typeof window.rkShortsOpen === 'function') {
          try {
            window.rkShortsOpen({});
            extPush('rks', function () { try { if (typeof window.rkShortsClose === 'function') window.rkShortsClose(); } catch (eKs) {} });
            window.__talkBundleOpened = { key: key, sub: 'shorts', via: 'module' };
            return;
          } catch (e2) {}
        }
        openView('youtube', { query: '유튜브에서 렉카연대 숏폼 틀어줘', raw: '레키 숏폼' });
        return;
      }
      if (sub === 'radio') {
        openView('youtube', { query: '유튜브에서 KBS 라디오 음악 들려줘', raw: '라디오' });
        try { window.__talkBundleOpened = { key: key, sub: 'radio', via: 'youtube' }; } catch (e4) {}
        return;
      }
      openView('youtube', { query: '유튜브에서 YTN 연합뉴스TV KBS 뉴스 라이브 틀어줘', raw: '실시간 TV' });
      try { window.__talkBundleOpened = { key: key, sub: sub || 'live', via: 'youtube' }; } catch (e5) {}
      return;
    }
    if (key === 'life') {
      if (sub === 'tr') { try { openTalkCam(); window.__talkBundleOpened = { key: key, sub: 'tr', via: 'cam' }; } catch (e6) {} return; }
      if (typeof window.rkLifeOpen === 'function') { try { window.rkLifeOpen({}); window.__talkBundleOpened = { key: key, sub: sub, via: 'module' }; return; } catch (e7) {} }
      openQuickSheet('life', '생활편의');
      return;
    }
    if (key === 'docscan') {
      /* v807g ⑥ — 문서 스캔은 상단 모니터 안(docscan 뷰)에서만 열린다 */
      if (typeof window.rkDocScan === 'function') { try { openDocScanView('note'); return; } catch (e8) {} }
      openQuickSheet('docs', '문서 스캔');
      return;
    }
  }
  function openTalkBundle(key, sub) {
    /* v809 — 노래방도 포함해 모든 정품 묶음은 누를 때만 지연 로딩(첫 화면 0ms 유지) */
    if (!TALK_BUNDLES[key]) return false;
    var p = talkBundleLoadPromise(key);
    try { window.__talkBundleLast = { key: key, sub: sub || '' }; } catch (e0) {}
    p.then(function () { try { talkBundleOpenNow(key, sub || ''); } catch (e1) { try { console.log('[talk] bundle open err ' + e1.message); } catch (e2) {} } });
    return true;
  }
  /* ══ v807b — 내장 경로 지도 직통 매칭: 노선지도 · 위치노선 · 위치 노선 · 경로 · 길안내 · 길 안내 · 길찾기 ══ */
  function matchRouteMapCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(유튜브|유투브|youtube)/i.test(s)) return null;
    if (/(견인|구난|요금|견적|비용|얼마|적재|\d+\s*톤)/.test(s)) return null;   /* 견적·요금 계산이 우선 */
    var t = s.replace(/\s+/g, '').replace(/^(?:레키야|레키|렉키야|렉키)[,]?/, '');
    var hasPlace = /(?:에서|부터)\s*.+?\s*까지/.test(s);
    /* v807i — “경로가 안 보여 화면에” · “경로 화면 보여줘” · “경로 다시 보여줘” → 내장 경로 지도 즉시 */
    if (/(경로|노선|지도)\s*(?:가|이)?\s*(?:안\s*보|안보|안\s*떠|안떠|안\s*나와|안나와|안\s*나오|안나오)/.test(s) && !hasPlace) return { cmd: '경로 지도 열어줘', hasPlace: false, reshow: true };
    if (/(?:경로|노선)\s*(?:화면|지도|창)?\s*(?:를|좀|다시)?\s*(?:보여|열어|띄워|켜|봐)(?:줘|봐|라)?$/.test(s) && !hasPlace) return { cmd: '경로 지도 열어줘', hasPlace: false, reshow: true, show: true };
    if (hasPlace && /(경로|지도|길\s*안내|길안내|길찾기|노선|화면)/.test(s)) return { cmd: s, hasPlace: true };
    if (/^(?:노선지도|노선도|위치노선|위치노선경로|위치노선경로보여줘|경로|경로지도|경로화면|길안내|길찾기|내비|내비게이션)(?:보여줘|보여|열어줘|열어|켜줘|켜|해줘|해|알려줘|좀|줘)?$/.test(t)) return { cmd: '경로 지도 열어줘', hasPlace: false };
    if (/(노선\s*지도|위치\s*노선|경로\s*지도|길\s*안내|길찾기)/.test(s)) return { cmd: hasPlace ? s : '경로 지도 열어줘', hasPlace: hasPlace };
    return null;
  }
  /* ══ v807i — 경유지(“매송 경유”) 매칭: 출발·도착이 있으면 바로 경유 경로, 없으면 맥락(직전 경로/대화) 확인 ══ */
  function matchViaCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s || !/경유/.test(s)) return null;
    if (/(유튜브|유투브|노래|요금표|견적서|서류|계산서|동의서|정산|청구)/.test(s)) return null;
    var pr = parseRoute(s);
    var via = (pr && pr.via) ? pr.via : '';
    if (!via) { var vm = s.match(/(?:^|\s)([가-힣A-Za-z0-9]+)\s*(?:을|를)?\s*경유/); if (vm) via = vm[1]; }
    if (!via) return null;
    via = via.replace(/(을|를)$/, '');
    return { via: via, from: (pr && pr.from) || '', to: (pr && pr.to) || '' };
  }
  /* ══ v807i — “CCTV 카메라 설치되어 있는 지역” → 내 주변 CCTV 지도 핀 뷰 ══ */
  function matchCctvMapCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (!/(cctv|씨씨티브이|씨씨티비|시씨티비|씨티비|시티비|씨씨tv)/i.test(t)) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t)) return null;
    /* v814c (steering) — “지도와 씨시티비 영상 보여줘” 처럼 지도+CCTV 함께 보기는 설치 위치 핀 지도가 아니라 2분할 멀티 몫 */
    if (/(지도|경로)/.test(t) && /(보여|틀어|켜|열어|띄|같이|함께|영상|2분할)/.test(t) && !/(설치|지역|위치|어디|핀|분포|장소|구역)/.test(t)) return null;
    var loc = /(설치|지역|위치|어디|핀|구역|장소|분포)/.test(s) || (/(지도|맵)/.test(s) && !/(영상\s*지도|영상.*지도)/.test(s));
    if (!loc) return null;
    return { kind: 'cctvmap' };
  }
  function drawCctvPinsMap(pos, items) {
    var host = routeMap; if (!host) return;
    var Wd = host.clientWidth, Ht = host.clientHeight;
    if (Wd < 40 || Ht < 40) { setTimeout(function () { if (state.view === 'route' && state.cctvPins) drawCctvPinsMap(pos, items); }, 160); return; }
    pos = pos || state.mapPos || DEFAULT_LOC;
    var minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    var all = [{ lat: pos.lat, lng: pos.lng }].concat(items || []);
    all.forEach(function (c) { var la = Number(c && c.lat), ln = Number(c && c.lng); if (!isFinite(la) || !isFinite(ln)) return; if (la < minLat) minLat = la; if (la > maxLat) maxLat = la; if (ln < minLng) minLng = ln; if (ln > maxLng) maxLng = ln; });
    var cLat = (minLat + maxLat) / 2, cLng = (minLng + maxLng) / 2;
    var spanLat = Math.max(0.045, (maxLat - minLat) * 1.3), spanLng = Math.max(0.055, (maxLng - minLng) * 1.3);
    minLat = cLat - spanLat / 2; maxLat = cLat + spanLat / 2; minLng = cLng - spanLng / 2; maxLng = cLng + spanLng / 2;
    var z = 15, world = 256 * Math.pow(2, z);
    for (; z >= 6; z--) {
      world = 256 * Math.pow(2, z);
      var sx = mercX(maxLng, world) - mercX(minLng, world), sy = mercY(minLat, world) - mercY(maxLat, world);
      if (sx <= Wd - 12 && sy <= Ht - 34) break;
    }
    if (z < 6) z = 6;
    world = 256 * Math.pow(2, z);
    var cx = (mercX(minLng, world) + mercX(maxLng, world)) / 2, cy = (mercY(minLat, world) + mercY(maxLat, world)) / 2;
    var left = cx - Wd / 2, top = cy - Ht / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + Wd) / 256), ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Ht) / 256), n = Math.pow(2, z);
    var html = '<div class="tr-map-inner">';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) html += mapTileHtml(tx, ty, ((tx % n) + n) % n, z, left, top);
    }
    var mx = mercX(pos.lng, world) - left, my = mercY(pos.lat, world) - top;
    html += '<span class="tr-map-pin tr-map-here" aria-hidden="true"><img src="' + REKKI_PIN_IMG + '" alt=""></span>';
    var shown = 0;
    (items || []).forEach(function (it, ii) {
      var la = Number(it && it.lat), ln = Number(it && it.lng);
      if (!isFinite(la) || !isFinite(ln)) return;
      var x = Math.max(10, Math.min(Wd - 10, mercX(ln, world) - left)), y = Math.max(12, Math.min(Ht - 24, mercY(la, world) - top));
      html += '<span class="tr-map-cpin" data-ci="' + ii + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px" title="' + esc(it.name || 'CCTV') + '">📹</span>';
      shown++;
    });
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
    state.baseMap = { lat: cLat, lng: cLng, z: z };
    updateMapCoord(pos.lat, pos.lng);
    try { window.__talkCctvPins = { n: shown, z: z, lat: pos.lat, lng: pos.lng }; } catch (e0) {}
  }
  function openCctvMapPins() {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    state.nationwide = false; state.route = null; state.cctvPins = true;
    openView('route', { raw: '' });
    if (routeSub) routeSub.textContent = '내 주변 CCTV 카메라 설치 지역';
    if (routeSum) { routeSum.hidden = false; routeSum.innerHTML = '<b>CCTV 카메라 설치 지역</b> — 내 주변 도로 CCTV를 지도에 핀으로 표시해요.'; }
    if (routeLinks) routeLinks.innerHTML = '';
    if (routeMap) routeMap.innerHTML = '<div class="tr-map-msg">내 주변 CCTV 위치를 찾는 중…</div>';
    state.cctvPinsPromise = fetchCctvDoc(true).then(function (doc) {
      var items = (doc && doc.items) || [];
      state.cctvPinItems = items;
      var pos = cctvState.pos || state.mapPos || DEFAULT_LOC;
      drawCctvPinsMap(pos, items);
      if (routeSum) routeSum.innerHTML = '<b>CCTV 카메라 설치 지역</b> — ' + (items.length ? ('내 주변 ' + items.length + '곳을 지도 핀으로 표시했어요. 핀을 누르면 카메라 이름과 거리를 알려 드려요.') : '주변 CCTV 목록이 비어 있어요. [전국 관제] 지도에서 내 위치를 확인할 수 있어요.');
      try { window.__talkCctvMap = { n: items.length, pos: { lat: pos.lat, lng: pos.lng } }; } catch (e0) {}
      return items;
    }).catch(function () { state.cctvPinItems = []; drawCctvPinsMap(cctvState.pos || state.mapPos || DEFAULT_LOC, []); return []; });
    noteActivity(); updateAuto();
    try { window.__talkCctvMapOpen = true; } catch (e1) {}
  }
  try {
    if (routeMap) routeMap.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.tr-map-cpin') : null;
      if (!c) return;
      var it = (state.cctvPinItems || [])[Number(c.getAttribute('data-ci'))];
      if (!it) return;
      var msg = 'CCTV · ' + (it.name || '도로 CCTV') + (typeof it.distKm === 'number' ? ' · 내 위치에서 약 ' + it.distKm + 'km' : '');
      try { showRouteToast(msg); } catch (e2) {}
      try { window.__talkCctvPinTap = msg; } catch (e3) {}
    });
  } catch (eMapPin) {}

  /* ══ v807i — 날씨 질문(오늘·내일·모레·미세먼지): 내 위치(GPS, 없으면 기본 안산 부곡동) 기준 open-meteo 실시간 ══ */
  var WX_CODE_KO_807I = {0:'맑음',1:'대체로 맑음',2:'구름 조금',3:'흐림',45:'안개',48:'안개',51:'이슬비',53:'이슬비',55:'이슬비',61:'비',63:'비',65:'강한 비',66:'언 비',67:'언 비',71:'눈',73:'눈',75:'강한 눈',77:'싸락눈',80:'소나기',81:'소나기',82:'강한 소나기',85:'눈 소나기',86:'강한 눈 소나기',95:'뇌우',96:'뇌우',99:'뇌우'};
  function wxKo807i(c) { return WX_CODE_KO_807I[c] || '기상 확인 중'; }
  function matchWeatherCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(분위기|효과|테마|배경|느낌|시씨티비|씨씨티비|씨티비|시티비|cctv|비교|비용|비상|비번|비밀|비고|준비|비율|비중|비키|비춰|비추|한눈|눈금|눈높이|눈썹|눈물|적재|견적|요금|캠프|견인|구난|출동|사고|고장|할증|보험)/i.test(s)) return null;
    var isDust = /(미세\s*먼지|초미세|황사|대기질)/.test(s);
    var isWx = isDust || /(날씨|날씬|기온|온도|몇\s*도|강수|예보|습도|우산|비\s*(?:와|오|올|오나|올까)|눈\s*(?:와|오|올|오나|올까))/.test(s);
    if (!isWx) return null;
    if (!isDust && !/(어때|어떄|어떤가|알려|온다|온대|오나|와\?|올까|올지|예보|기온|온도|몇\s*도|습도|우산|추워|더워|춥|덥|날씨)/.test(s)) return null;
    var day = 'today';
    if (/모레/.test(s)) day = 'after';
    else if (/내일|낼\s*날씨|명일/.test(s)) day = 'tomorrow';
    else if (/주말|이번\s*주|일주일/.test(s)) day = 'week';
    else if (/오늘|지금|현재|밖에/.test(s)) day = 'today';
    if (isDust && !/(날씨|기온|온도|비\s|눈\s)/.test(s.replace(/미세\s*먼지|초미세|황사|대기질/g, ''))) day = 'dust';
    return { day: day, dust: isDust };
  }
  function fetchWeather807i(posOverride) {
    return (posOverride ? Promise.resolve(posOverride) : getPos()).then(function (pos) {
      pos = pos || DEFAULT_LOC;
      var lat = Number(pos.lat), lng = Number(pos.lng);
      if (!isFinite(lat) || !isFinite(lng)) { lat = DEFAULT_LOC.lat; lng = DEFAULT_LOC.lng; }
      var isDefault = (Math.abs(lat - DEFAULT_LOC.lat) < 0.0006 && Math.abs(lng - DEFAULT_LOC.lng) < 0.0006);
      var locLabel = isDefault ? ('기본 위치(' + DEFAULT_LOC.name + ')') : '내 위치';
      var tq = '&timezone=auto&forecast_days=5';
      var pWx = fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(4) + '&longitude=' + lng.toFixed(4)
        + '&current=temperature_2m,apparent_temperature,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' + tq, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      var pAir = fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + lat.toFixed(4) + '&longitude=' + lng.toFixed(4) + '&current=us_aqi,pm10,pm2_5&timezone=auto', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      return Promise.all([pWx, pAir]).then(function (pair) { return { j: pair[0], air: pair[1] && pair[1].current, locLabel: locLabel }; });
    });
  }
  function buildWeatherReply807i(wr, cmd) {
    if (!wr || !wr.j) return null;
    var j = wr.j, cur = j.current || {}, dd = j.daily || {};
    var hi = dd.temperature_2m_max || [], lo = dd.temperature_2m_min || [], pop = dd.precipitation_probability_max || [], cd = dd.weather_code || [], tm = dd.time || [];
    function dn(i) { var ds = String(tm[i] || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(ds)) { var p = ds.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; } return i === 0 ? '오늘' : (i === 1 ? '내일' : '모레'); }
    function line(i, label) {
      if (typeof hi[i] !== 'number' || typeof lo[i] !== 'number') return '';
      var tx = label + (cd[i] != null ? ' ' + wxKo807i(Number(cd[i])) : '') + ', 최고 ' + Math.round(hi[i]) + '℃ / 최저 ' + Math.round(lo[i]) + '℃';
      if (typeof pop[i] === 'number') tx += ', 강수확률 ' + Math.round(pop[i]) + '%';
      return tx;
    }
    var airTxt = '';
    if (wr.air && typeof wr.air.us_aqi === 'number') {
      var g = wr.air.us_aqi <= 50 ? '좋음' : (wr.air.us_aqi <= 100 ? '보통' : (wr.air.us_aqi <= 200 ? '나쁨' : '매우나쁨'));
      airTxt = '미세먼지는 ' + g + '이에요' + (typeof wr.air.pm10 === 'number' ? ' (PM10 ' + Math.round(wr.air.pm10) + ')' : '') + '.';
    }
    var loc = wr.locLabel + ' 기준으로 ';
    if (cmd.day === 'dust') {
      if (!airTxt) return null;
      return loc + airTxt;
    }
    if (cmd.day === 'tomorrow') {
      var l1 = line(1, '내일(' + dn(1) + ')');
      if (!l1) return null;
      return loc + l1 + '예요. ' + airTxt;
    }
    if (cmd.day === 'after') {
      var l2 = line(2, '모레(' + dn(2) + ')');
      if (!l2) return null;
      return loc + l2 + '예요. ' + airTxt;
    }
    if (cmd.day === 'week') {
      var arr = [];
      for (var i = 0; i < Math.min(hi.length, 7); i++) { var ll = line(i, i === 0 ? ('오늘(' + dn(0) + ')') : dn(i)); if (ll) arr.push(ll); }
      if (!arr.length) return null;
      return loc + '이번 주 날씨는 ' + arr.join(' / ') + '예요. ' + airTxt;
    }
    var l0 = line(0, '오늘(' + dn(0) + ')');
    if (!l0) return null;
    var nowTxt = '';
    if (typeof cur.temperature_2m === 'number') nowTxt = '지금 ' + Math.round(cur.temperature_2m) + '℃ ' + wxKo807i(Number(cur.weather_code));
    return loc + (nowTxt ? nowTxt + ' · ' : '') + l0 + '예요. ' + airTxt;
  }
  /* 자연어 동사 분기(명사 우선) — “노래/가요/음악 틀어줘·들려줘” → 유튜브 바로 */
  function matchMusicPlayVerb(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (matchNationwideCmd(s)) return null;
    if (/(cctv|씨씨티브이|네이버|요금표|표준\s*요금|구난|동의서|까지|본\s*앱|전화|문자|통화|노래방|카메라|사진|정산|청구|견적|날씨|지도|경로|고속도로|라디오|티비|TV|관제)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    if (/^(노래|가요|음악|뮤직|팝송|트로트|발라드|동요|찬송|가요방송|인기가요)(좀|한번|하나)?(틀어|틀어줘|틀어봐|들려|들려줘|들려봐|들어|들어줘|재생|재생해|재생해줘|켜|켜줘|해줘)$/.test(t)) return { kind: 'youtube', q: s };
    return null;
  }

  /* ══ v807 (steering #456) — “5톤견인 평택 아이씨까지 적재5톤 특장차 견인비용” 같은 견적 질문을
     표준 요금표로 바로 계산해 금액까지 안내. 5톤 차량 자체는 3구간(4~8톤), 적재물 합산 총중량 8~12톤일 때만 4구간 ══ */
  function feeAmountFor(km, seg) {
    var kmc = Math.max(10, Math.ceil(km / 5) * 5);
    if (kmc <= 100) {
      for (var i = 0; i < FEE_ROWS.length; i++) {
        if (FEE_ROWS[i][0] >= kmc) return { km: FEE_ROWS[i][0], base: FEE_ROWS[i][1][seg], extra: 0, amount: FEE_ROWS[i][1][seg] };
      }
    }
    var base = FEE_ROWS[FEE_ROWS.length - 1][1][seg];
    var units = Math.ceil((km - 100) / 10);
    return { km: kmc, base: base, extra: units * DS_TOW_INC[seg], units: units, amount: base + units * DS_TOW_INC[seg] };
  }
  function cleanQuotePlace(x) {
    return String(x || '')
      .replace(/적재(?:물)?\s*\d+(?:\.\d+)?\s*톤?/g, ' ')
      .replace(/\d+(?:\.\d+)?\s*톤/g, ' ')
      .replace(/긴급출동|견인요금|견인비용|구난요금|견인|구난|특수용도형|특장차|특장|차량|요금|견적|비용|얼마|좀/g, ' ')
      .replace(/아이씨/g, 'IC').replace(/\bic\b/gi, 'IC')
      .replace(/\s+/g, ' ').trim();
  }
  function matchQuoteEstimateCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (state.view === 'docset') return null;    /* 서류 세트가 열려 있으면 기존 “350km 5구간” 입력이 우선 */
    if (!/(견인|구난|요금|견적|비용|얼마)/.test(s)) return null;
    var mt = s.match(/(\d+(?:\.\d+)?)\s*톤/);
    if (!mt) return null;
    if (/(촬영|사진|문서|스캔|접수|전화|문자)/.test(s)) return null;
    var ton = Number(mt[1]);
    if (!(ton > 0) || ton > 50) return null;
    var ml = s.match(/적재\s*(\d+(?:\.\d+)?)\s*톤/);
    var load = ml ? Number(ml[1]) : 0;
    var mk = s.match(/(\d+(?:\.\d+)?)\s*(?:km|키로미터|키로)/i);
    var km = mk ? Number(mk[1]) : 0;
    var specialPct = /(특장|특수용도형|크레인|윙바디|탑차|냉동탑|덤프|트레일러|버스)/.test(s) ? 30 : 0;
    var from = '', dest = '';
    var mf = s.match(/(.+?)\s*(?:에서|부터)\s*(?:경유\s*\S+\s*)?(.+?)\s*까지/);
    if (mf) {
      from = cleanQuotePlace(mf[1]);
      dest = cleanQuotePlace(mf[2]);
    } else {
      var md = s.match(/(?:에서|부터)?\s*(.+?)\s*까지/);
      if (md) dest = cleanQuotePlace(md[1]);
    }
    if (!from && !dest && !km) return null;
    return { kind: 'quote_est', ton: ton, load: load, km: km, specialPct: specialPct, from: from, dest: dest };
  }
  /* v814c ③ — 현재 시각(Asia/Seoul) 기준 오늘의 휴일(일요일·법정공휴일) 30% · 야간(20:00~06:00) 30% 자동 안내 */
  var KR_HOLIDAYS = {
    '2026-01-01':'신정', '2026-02-16':'설날 연휴', '2026-02-17':'설날', '2026-02-18':'설날 연휴',
    '2026-03-01':'삼일절', '2026-03-02':'대체공휴일', '2026-05-01':'노동절', '2026-05-05':'어린이날',
    '2026-05-24':'부처님오신날', '2026-05-25':'대체공휴일', '2026-06-03':'지방선거일', '2026-06-06':'현충일',
    '2026-07-17':'제헌절', '2026-08-15':'광복절', '2026-08-17':'대체공휴일', '2026-09-24':'추석 연휴',
    '2026-09-25':'추석', '2026-09-26':'추석 연휴', '2026-10-03':'개천절', '2026-10-05':'대체공휴일',
    '2026-10-09':'한글날', '2026-12-25':'성탄절'
  };
  function qPad2(n) { return (n < 10 ? '0' : '') + n; }
  function quoteSeoulNow() {
    var now = Date.now();
    try {
      var f = window.__talkFakeNow;
      if (typeof f === 'string' && f) { var t = Date.parse(f); if (isFinite(t)) now = t; }
      else if (typeof f === 'number' && isFinite(f)) now = f;
      else if (f && typeof f === 'object' && f.y != null) {
        now = Date.UTC(Number(f.y), Number(f.m || 1) - 1, Number(f.d || 1), Number(f.h || 0) - 9, Number(f.min || 0));
      }
    } catch (e0) {}
    var d = new Date(now + 9 * 3600 * 1000);
    var h = d.getUTCHours();
    try { if (typeof window.__talkFakeHour === 'number' && !window.__talkFakeNow) h = window.__talkFakeHour; } catch (e1) {}
    var ds = d.getUTCFullYear() + '-' + qPad2(d.getUTCMonth() + 1) + '-' + qPad2(d.getUTCDate());
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: h, min: d.getUTCMinutes(), dow: d.getUTCDay(), ds: ds };
  }
  function quoteSurchargeLine(base, specialPct) {
    var n = quoteSeoulNow();
    if (!(base > 0)) return { text: '', night: false, holiday: false, pct: 0, totalPct: 0, amount: 0, info: n };
    var isNight = (n.h >= 20 || n.h < 6);
    var holName = KR_HOLIDAYS[n.ds] || '';
    var isHoliday = (n.dow === 0) || !!holName;
    if (!isNight && !isHoliday) return { text: '', night: false, holiday: false, pct: 0, totalPct: 0, amount: 0, info: n };
    var parts = [], pct = 0;
    if (isHoliday) { parts.push('휴일 30%'); pct += 30; }
    if (isNight) { parts.push('야간 30%'); pct += 30; }
    var sp = Number(specialPct || 0);
    var totalPct = pct + sp;
    var amount = Math.round(base * (1 + totalPct / 100));
    var dayLabel = (n.dow === 0) ? '일요일' : (holName || (isNight ? '야간' : '휴일'));
    if (n.dow === 0 && isNight) dayLabel = '일요일 야간';
    var cond = parts.slice();
    if (sp) cond.push('특장차 ' + sp + '%');
    var tx = '오늘(' + dayLabel + ') ' + cond.join(' + ') + ((parts.length > 1 || sp) ? ' 합산 ' + totalPct + '%' : '') + ' 적용 시 약 ' + won(amount);
    return { text: tx, night: isNight, holiday: isHoliday, pct: pct, totalPct: totalPct, amount: amount, info: n, dayLabel: dayLabel, specialPct: sp };
  }
  function quoteEstimateReply(q, rt) {
    var seg = q.ton < 2.5 ? 0 : (q.ton <= 4 ? 1 : (q.ton <= 8 ? 2 : (q.ton <= 12 ? 3 : 4)));
    var head = '네! ' + q.ton + '톤 차량은 ' + DS_SEGS[seg].label + '(' + DS_SEGS[seg].cap + ') 기준이에요.';
    if (seg === 2) head += ' ' + q.ton + '톤 차량 자체는 3구간(4~8톤)이고, 적재물까지 합친 총중량이 8~12톤일 때만 4구간이에요.';
    var km = q.km || (rt && rt.ok ? rt.km : 0);
    var src = '';
    if (rt && rt.ok) src = rt.o.name + ' → ' + (rt.via ? rt.via.name + ' 경유 → ' : '') + rt.d.name + ' 약 ' + rt.km + 'km(약 ' + rt.min + '분)';
    else if (q.km) src = '거리 ' + q.km + 'km';
    var lines = [head];
    function fmt(base, label) {
      var f = feeAmountFor(km, base);
      var t = label + ' ' + won(f.amount);
      if (f.extra) t += ' (100km ' + won(f.base) + ' + 10km당 ' + won(DS_TOW_INC[base]) + ' × ' + f.units + '회)';
      if (q.specialPct) t += ' · 특장차 ' + q.specialPct + '% 할증 시 ' + won(Math.round(f.amount * (1 + q.specialPct / 100)));
      return t;
    }
    /* v807i — 대형차(3~5구간 · 4톤 이상)는 10km 기본운임 + 하체작업비(고정핀) 기본 포함을 빠뜨리지 않는다 */
    var RK807I_BODY = [36800, 47700, 66100, 80600, 104000];
    function bodyLine(base) {
      var f = feeAmountFor(km, base), bAmt = RK807I_BODY[base], sub = f.amount + bAmt;
      var t = '· 하체작업비(고정핀) 기본 포함: ' + won(bAmt) + ' → 견인운임 + 하체작업비 = ' + won(sub);
      if (q.specialPct) t += ' · 특장차 ' + q.specialPct + '% 할증 시 ' + won(Math.round(sub * (1 + q.specialPct / 100)));
      t += ' (하체작업 미실시·후방견인 시 제외)';
      return t;
    }
    if (km > 0) {
      lines.push((src ? src + ' · ' : '') + '표준 견인요금(부가세 포함):');
      lines.push('· ' + fmt(seg, DS_SEGS[seg].label + '(' + DS_SEGS[seg].cap + ')'));
      if (seg >= 2) lines.push(bodyLine(seg));
      if (seg === 2 && q.load > 0 && (q.ton + q.load) > 8 && (q.ton + q.load) <= 12) {
        lines.push('· 적재 ' + q.load + '톤 포함 총중량 ' + (q.ton + q.load) + '톤 → ' + fmt(3, '4구간(8~12톤)'));
        lines.push(bodyLine(3));
      } else if (seg === 2) {
        lines.push('· 적재물이 포함돼 총중량이 8~12톤이면 ' + fmt(3, '4구간(8~12톤)'));
      }
      if (seg >= 2) lines.push('대형차(4톤 이상)는 전방 견인 시 액슬샤프트(조인트) 탈착이 기본이에요.');
      /* v814c ③ — 오늘(일요일/공휴일) 또는 야간이면 현재 시점 할증 반영 참고 금액을 함께 명확히 */
      var qBaseNow = feeAmountFor(km, seg).amount + (seg >= 2 ? RK807I_BODY[seg] : 0);
      var qCur = quoteSurchargeLine(qBaseNow, q.specialPct);
      if (qCur && qCur.text) lines.push('· ' + qCur.text);
      lines.push('야간(20~06시)·휴일 각각 30%, 고속도로 본선 작업 10%, 악천후 30% 할증이 더해질 수 있어요. 최종 금액은 현장에서 기사님과 합의해요.');
    } else {
      lines.push('거리(km)만 알려주시면 금액을 바로 계산해 드려요. 예) 40km → 3구간 ' + won(feeAmountFor(40, 2).amount) + ' · 4구간 ' + won(feeAmountFor(40, 3).amount) + (q.specialPct ? ' (특장차 30% 할증 시 각각 ' + won(Math.round(feeAmountFor(40, 2).amount * 1.3)) + ' · ' + won(Math.round(feeAmountFor(40, 3).amount * 1.3)) + ')' : '') + '.');
      lines.push('“5톤 40km 견적”처럼 말해 주시면 표준 요금표로 바로 계산해 드려요. 출동 접수 1599-4984.');
    }
    return lines.join('\n');
  }


  /* ══ v807 (steering) — 3장 서류 세트 자연어 동의어 직통 오픈 (띄어쓰기/조사/어미 무시 · 포함 매칭) ══
     표준 요금표(fee) · 구난동의서(consent) · 표준요금 계산서(invoice) */
  function matchDocSetOpenCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|라디오|티비|tv|관제|지도|경로|날씨|노래방|카메라|사진|볼륨|소리)/i.test(t)) return null;
    if (/^(닫|꺼|끄|지워|치워)/.test(t)) return null;
    /* 구난동의서 */
    if (/(견인|구난|분할)?동의서/.test(t)) return { page: 'consent', label: '구난동의서' };
    /* 표준요금 계산서 */
    if (/(견인|구난|표준요금|표준)?계산서|청구서양식/.test(t)) return { page: 'invoice', label: '표준요금 계산서' };
    /* 표준 요금표 */
    if (/(견인구난표준요금표|표준요금표|견인요금표|구난요금표|요금표|운임표|단가표|가격표|요금양식)/.test(t)) return { page: 'fee', label: '표준 요금표' };
    return null;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v811 — 「바로출동」 위치기반 CCTV 관제: 풀스크린(100%) + 반투명 미니 채팅 오버레이
       · 전체 바탕(100%): 내 위치 핀 지도(직전 캐시 즉시 → 새 GPS 수신 시 부드럽게 갱신 · 핀치 줌 · +/−)
       · 상단 슬림 바: [←](0.1초 레키 톡방 복귀) · 바로출동 / 위치기반 CCTV 관제 · [📞 1599-4984]
       · 하단 가벼운 반투명 오버레이(rgba 유리 · 과한 blur 없음):
           ① 주변 도로 CCTV 2칸(거리순 · 정지 썸네일 즉시 → 톡 = 라이브)
           ② 증상 1줄 칩(견인·사고·구난·빵구·방전·정비)
           ③ 반투명 미니 레키·마이크 바(톡 = 채팅창 슬쩍 펼침 / 다시 톡 = 접힘 · 지도 안 닫고 말로 질문)
       · 접수 카드(원링크 3칸): 증상 칩 선택 시 스르륵 —
           ① 고객 연락처(tel · 필수 · 비면 [바로 접수] 차단 + 숫자 키패드 포커스 안내)
           ② 차종/번호판(말했거나 사진 찍었으면 자동 채움) ③ 선택 현장 사진 1장 + 개인정보 이용 동의 1줄 필수
           (동의 문구: 배정된 담당 기사님 연락 연결에만 실번호 사용 · 외부 비공개 — 050 안심번호 안 씀)
       · 접수 완료 후: [구난동의서] · [표준 요금표] 조용히 표시 + 배정 기사 전용 연결 안내
           (고객 대표전화 1599-4984 1터치 유지 · 접수 알림 문자 010-8753-4982)
     ══════════════════════════════════════════════════════════════════════════ */
  var GN_SYMS = ['견인', '사고', '구난', '빵구', '방전', '정비'];
  var GN_POS_KEY = 'rk_gonow_pos_v1', GN_PHONE_KEY = 'rk_gonow_phone_v1', GN_CONSENT_KEY = 'rk_gonow_consent_v1', GN_REC_KEY = 'rk_gonow_receipt_v1';
  var GN_SMS = '01087534982', GN_TEL = '1599-4984';
  var GN = { open: false, lat: DEFAULT_LOC.lat, lng: DEFAULT_LOC.lng, z: 15, source: 'default', fromCache: true, sym: '', cctvItems: [], cctvLive: 0, photoData: '', receipt: null, chatOpen: false, sheetOpen: false, watchId: 0, userMoved: false };
  var gnRoot = document.getElementById('goNow'), gnMap = document.getElementById('gnMap'), gnBack = document.getElementById('gnBack');
  var gnZoomIn = document.getElementById('gnZoomIn'), gnZoomOut = document.getElementById('gnZoomOut');
  var gnCctv = document.getElementById('gnCctv'), gnChips = document.getElementById('gnChips');
  var gnMini = document.getElementById('gnMini'), gnMiniBar = document.getElementById('gnMiniBar'), gnMiniSub = document.getElementById('gnMiniSub'), gnMiniMic = document.getElementById('gnMiniMic');
  var gnChat = document.getElementById('gnChat'), gnChatLog = document.getElementById('gnChatLog'), gnChatForm = document.getElementById('gnChatForm'), gnChatInput = document.getElementById('gnChatInput'), gnChatMic = document.getElementById('gnChatMic');
  var gnSheetBd = document.getElementById('gnSheetBd'), gnSheet = document.getElementById('gnSheet'), gnSheetSym = document.getElementById('gnSheetSym'), gnSheetTitle = document.getElementById('gnSheetTitle'), gnSheetX = document.getElementById('gnSheetX'), gnSheetBody = document.getElementById('gnSheetBody');
  var gnPhone = document.getElementById('gnPhone'), gnCar = document.getElementById('gnCar'), gnPhotoBtn = document.getElementById('gnPhotoBtn'), gnPhoto = document.getElementById('gnPhoto'), gnPhotoInfo = document.getElementById('gnPhotoInfo'), gnPhotoThumb = document.getElementById('gnPhotoThumb');
  var gnConsent = document.getElementById('gnConsent'), gnHintEl = document.getElementById('gnHint'), gnSubmitBtn = document.getElementById('gnSubmit');
  var gnDone = document.getElementById('gnDone'), gnDoneCode = document.getElementById('gnDoneCode'), gnDoneTx = document.getElementById('gnDoneTx'), gnDocConsent = document.getElementById('gnDocConsent'), gnDocFee = document.getElementById('gnDocFee'), gnDoneSms = document.getElementById('gnDoneSms');

  /* ── 말귀: 내 위치·출동·견인·사고·구난·정비·긴출·빵구·펑크·방전 → 0.1초 즉시 풀스크린 직통 ── */
  function matchGoNowCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    if (/(유튜브|유투브|youtube|노래|음악|틀어|들려)/i.test(s)) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(s) && !/(열어|보여|켜|띄|불러|요청)/.test(s)) return null;
    /* 다른 정품 직통은 그대로 양보(원링크 출동 상황실·기사 관제·전국 관제·메신저·모임방) */
    if (/(원링크|출동\s*접수|고객\s*출동|출동\s*상황실|출동\s*상황|온링크|기사\s*관제|기사관제|전국\s*관제|관제\s*지도|관제\s*화면|메신저|가족\s*모임|모임방|단톡방)/.test(s)) return null;
    var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    /* 요금·견적·서류·정비소(업체 검색) 질문은 양보 */
    if (/(비용|요금|견적|얼마|계산|구간|단가|운임|할증|동의서|계산서|요금표|견적서|서류|정비소|공업사|업체)/.test(t)) return null;
    if (/내위치.*(알려|좌표|주소)/.test(t) || /(좌표|위도|경도)/.test(t)) return null;
    if (/(내위치|내위치보여|현위치|지금위치|지금내위치)/.test(t)) return { sym: '' };
    if (/(바로출동|출동불러|출동요청|출동해|출동줘|출동)/.test(t)) return { sym: /사고/.test(t) ? '사고' : (/구난/.test(t) ? '구난' : (/방전/.test(t) ? '방전' : (/빵구|펑크/.test(t) ? '빵구' : (/정비/.test(t) ? '정비' : '견인')))) };
    var sym = '';
    if (/(빵구|펑크)/.test(t)) sym = '빵구';
    else if (/(방전|배터리)/.test(t)) sym = '방전';
    else if (/(사고|추돌|접촉사고)/.test(t)) sym = '사고';
    else if (/(구난|끼었|빠졌|수렁|고립)/.test(t)) sym = '구난';
    else if (/(정비|수리|고장|점검)/.test(t)) sym = '정비';
    else if (/(견인|긴출|끌어|옮겨|시동)/.test(t)) sym = '견인';
    if (sym) {
      if (/(불러|요청|접수|해줘|해주세요|주세요|줄래|필요|났|났어|났어요|됐|됐어|됐어요|돼|이야|이에요|예요|입니다|했어|했어요|걸려|걸렸|터졌|연결|출동|바로|좀|줘|긴급)/.test(t) || /^(레키)?(견인|긴출|사고|구난|빵구|펑크|방전|정비)(불러|요청|접수|해|줘)?$/.test(t)) return { sym: sym };
    }
    return null;
  }

  /* ── 지도(내 위치 핀) ── */
  function gnTileHtml(z, tx, ty, wx, left, top) {
    return '<img class="gn-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + Math.round(tx * 256 - left) + 'px;top:' + Math.round(ty * 256 - top) + 'px">';
  }
  function gnDrawMap() {
    if (!gnMap) return;
    var Wd = gnMap.clientWidth, Ht = gnMap.clientHeight;
    if (Wd < 20 || Ht < 20) { setTimeout(function () { if (GN.open) gnDrawMap(); }, 120); return; }
    var lat = GN.lat, lng = GN.lng, z = GN.z;
    var world = 256 * Math.pow(2, z);
    var cx = mercX(lng, world), cy = mercY(lat, world);
    var left = cx - Wd / 2, top = cy - Ht / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + Wd) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Ht) / 256);
    var n = Math.pow(2, z);
    var html = '<div class="gn-map-inner">';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += gnTileHtml(z, tx, ty, wx, left, top);
      }
    }
    html += '<span class="gn-map-pin" id="gnPin" aria-hidden="true"><img src="' + REKKI_IMG + '" alt=""></span>';
    html += '<span class="gn-map-tag" id="gnMapTag">레키 · 내 위치</span>';
    html += '</div>';
    var old = gnMap.querySelector('.gn-map-inner');
    if (old && !GN._gnFirst) {
      try {
        gnMap.insertAdjacentHTML('beforeend', html);
        var cur = gnMap.querySelector('.gn-map-inner:last-child');
        if (cur) {
          cur.style.opacity = '0'; cur.style.transition = 'opacity .35s ease';
          requestAnimationFrame(function () { try { cur.style.opacity = '1'; old.style.transition = 'opacity .35s ease'; old.style.opacity = '0'; } catch (e0) {} });
          setTimeout(function () { try { old.remove(); } catch (e1) {} try { cur.style.opacity = ''; cur.style.transition = ''; } catch (e2) {} }, 400);
        }
      } catch (e3) { gnMap.innerHTML = html; }
    } else { gnMap.innerHTML = html; }
    GN._gnFirst = false;
    try { window.__goNowMap = { lat: lat, lng: lng, z: GN.z, source: GN.source, tiles: (html.match(/gn-tile/g) || []).length, at: Date.now() }; } catch (e4) {}
  }
  function gnPanPx(dx, dy) {
    try {
      var z = GN.z, world = 256 * Math.pow(2, z);
      var cx = mercX(GN.lng, world) + dx, cy = mercY(GN.lat, world) + dy;
      var lng = cx / world * 360 - 180;
      var sn = Math.PI - 2 * Math.PI * cy / world;
      var lat = Math.atan(Math.sinh(sn)) * 180 / Math.PI;
      GN.lat = Math.max(-80, Math.min(80, lat)); GN.lng = Math.max(-180, Math.min(180, lng));
      GN.source = 'pan';
      gnDrawMap();
      try { window.__goNowPans = (window.__goNowPans || 0) + 1; } catch (e0) {}
    } catch (e1) {}
  }
  function gnCachedPos() {
    try {
      var j = JSON.parse(localStorage.getItem(GN_POS_KEY) || 'null');
      if (j && isFinite(j.lat) && isFinite(j.lng) && Math.abs(j.lat) > 0.001 && Math.abs(j.lng) > 0.001) return { lat: Number(j.lat), lng: Number(j.lng), source: 'cache' };
    } catch (e0) {}
    try { if (cctvState.lastPos && isFinite(cctvState.lastPos.lat) && isFinite(cctvState.lastPos.lng)) return { lat: Number(cctvState.lastPos.lat), lng: Number(cctvState.lastPos.lng), source: 'last' }; } catch (e1) {}
    try { if (state.mapPos && isFinite(state.mapPos.lat) && isFinite(state.mapPos.lng)) return { lat: Number(state.mapPos.lat), lng: Number(state.mapPos.lng), source: 'mapPos' }; } catch (e2) {}
    return { lat: DEFAULT_LOC.lat, lng: DEFAULT_LOC.lng, source: 'default' };
  }
  function gnSavePos(lat, lng) {
    try { localStorage.setItem(GN_POS_KEY, JSON.stringify({ lat: lat, lng: lng, at: Date.now() })); } catch (e0) {}
    try { cctvRememberPos({ lat: lat, lng: lng, name: '내 위치 주변' }); } catch (e1) {}
    try { state.mapPos = { lat: lat, lng: lng, name: (state.mapPos && state.mapPos.name) || '' }; } catch (e2) {}
  }
  function gnSetGpsPos(lat, lng, src) {
    if (!isFinite(lat) || !isFinite(lng)) return false;
    var moved = Math.abs(lat - GN.lat) > 0.00004 || Math.abs(lng - GN.lng) > 0.00004;
    GN.lat = lat; GN.lng = lng; GN.source = src || 'gps'; GN.fromCache = false;
    gnSavePos(lat, lng);
    try { if (!window.__goNowGpsSeen) { window.__goNowGpsSeen = true; window.__goNowFirstGps = { lat: lat, lng: lng, moved: moved, source: src || 'gps', at: Date.now() }; } } catch (eGf) {}
    if (moved && GN.open) {
      gnDrawMap();
      try { cctvState.doc = null; gnFetchCctv(); } catch (e0) {}
    }
    try { window.__goNowPos = { lat: lat, lng: lng, source: GN.source, moved: moved, at: Date.now() }; } catch (e1) {}
    return moved;
  }
  function gnStopGps() {
    try { if (GN.watchId && navigator.geolocation && navigator.geolocation.clearWatch) navigator.geolocation.clearWatch(GN.watchId); } catch (e0) {}
    GN.watchId = 0;
  }
  function gnStartGps() {
    gnStopGps();
    try { window.__goNowPosPending = true; } catch (e0) {}
    if (!navigator.geolocation) return;
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        try { window.__goNowPosPending = false; } catch (e1) {}
        gnSetGpsPos(p.coords.latitude, p.coords.longitude, 'gps');
      }, function () { try { window.__goNowPosPending = false; window.__goNowPosErr = true; } catch (e2) {} }, { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 });
    } catch (e3) {}
    try {
      GN.watchId = navigator.geolocation.watchPosition(function (p) {
        if (!GN.open || GN.userMoved) return;
        gnSetGpsPos(p.coords.latitude, p.coords.longitude, 'gps-watch');
      }, function () {}, { enableHighAccuracy: false, maximumAge: 30000, timeout: 20000 });
    } catch (e4) {}
  }

  /* ── 주변 도로 CCTV 2칸(거리순 · 정지 썸네일 즉시 → 톡 = 라이브) ── */
  function gnFetchCctv() {
    if (!GN.open) return;
    var p = (cctvState.doc && cctvState.doc.items && cctvState.doc.items.length) ? Promise.resolve(cctvState.doc) : fetchCctvDoc(false);
    p.then(function (doc) {
      if (!GN.open) return;
      var items = ((doc && doc.items) || []).slice().sort(function (a, b) { return (Number(a.distKm) || 999) - (Number(b.distKm) || 999); });
      GN.cctvItems = items.slice(0, 2);
      gnRenderCctv();
    })['catch'](function () { if (GN.open) gnRenderCctv(); });
  }
  function gnCctvCardHtml(it, i) {
    var media = (it.kind === 'img')
      ? '<img class="gn-cctv-img" alt="" src="' + esc(it.stream) + '">'
      : '<span class="gn-cctv-ph"><b>📹</b>' + esc(String(it.name || '도로 CCTV').slice(0, 12)) + '<i>탭하면 라이브</i></span>';
    return '<button type="button" class="gn-cctv-card is-thumb" data-gnc="' + i + '" aria-label="' + esc(it.name || '도로 CCTV') + ' — 톡 하면 라이브">'
      + '<span class="gn-cctv-media">' + media + '</span>'
      + '<span class="gn-cctv-grad"></span>'
      + '<span class="gn-cctv-live"><i></i>LIVE</span>'
      + '<span class="gn-cctv-tap">탭 = 라이브</span>'
      + '<span class="gn-cctv-cap"><span class="gn-cctv-name">' + esc(it.name || '도로 CCTV') + '</span><span class="gn-cctv-d">' + (it.distKm != null ? esc(it.distKm) + 'km' : '') + '</span></span>'
      + '</button>';
  }
  function gnRenderCctv() {
    if (!gnCctv) return;
    GN.cctvLive = 0;
    if (!GN.cctvItems.length) {
      gnCctv.innerHTML = '<div class="gn-cctv-empty">주변 도로 CCTV를 찾고 있어요…</div>';
      try { window.__goNowCctv = { count: 0, live: 0, names: [] }; } catch (e0) {}
      return;
    }
    gnCctv.innerHTML = GN.cctvItems.map(gnCctvCardHtml).join('');
    try { window.__goNowCctv = { count: GN.cctvItems.length, live: 0, names: GN.cctvItems.map(function (x) { return x.name || ''; }), sortedByDist: true }; } catch (e1) {}
  }
  function gnCctvGoLive(card) {
    if (!card || card.classList.contains('is-live')) return false;
    var i = Number(card.getAttribute('data-gnc')) || 0;
    var it = GN.cctvItems[i]; if (!it) return false;
    var media = card.querySelector('.gn-cctv-media'); if (!media) return false;
    if (it.kind === 'img') {
      var img = media.querySelector('img.gn-cctv-img');
      if (!img) { img = document.createElement('img'); img.className = 'gn-cctv-img'; img.alt = ''; media.innerHTML = ''; media.appendChild(img); }
      img.src = it.stream + (it.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
      card._gnTimer = setInterval(function () { try { if (GN.open) img.src = it.stream + (it.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now(); } catch (e0) {} }, 5000);
    } else {
      var v = document.createElement('video'); v.className = 'gn-cctv-vid'; v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true; v.preload = 'auto';
      media.innerHTML = ''; media.appendChild(v);
      try {
        if (window.Hls && window.Hls.isSupported()) {
          var h = new window.Hls({ lowLatencyMode: false, maxBufferLength: 6 });
          h.loadSource(it.stream); h.attachMedia(v); card._gnHls = h;
        } else { v.src = it.stream; }
      } catch (e1) { try { v.src = it.stream; } catch (e2) {} }
      try { var pl = v.play(); if (pl && pl.catch) pl.catch(function () {}); } catch (e3) {}
    }
    card.classList.remove('is-thumb'); card.classList.add('is-live');
    var tapb = card.querySelector('.gn-cctv-tap'); if (tapb) tapb.style.display = 'none';
    GN.cctvLive = (GN.cctvLive || 0) + 1;
    try { window.__goNowCctv = { count: GN.cctvItems.length, live: GN.cctvLive, names: GN.cctvItems.map(function (x) { return x.name || ''; }), liveIdx: i }; } catch (e4) {}
    return true;
  }
  function gnCctvStopAll() {
    if (!gnCctv) return;
    $$('.gn-cctv-card', gnCctv).forEach(function (c) {
      if (c._gnTimer) { clearInterval(c._gnTimer); c._gnTimer = 0; }
      if (c._gnHls) { try { c._gnHls.destroy(); } catch (e0) {} c._gnHls = null; }
      var v = c.querySelector('video.gn-cctv-vid'); if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e1) {} try { v.remove(); } catch (e1b) {} }
      if (!c.classList.contains('is-live')) return;
      c.classList.add('is-thumb'); c.classList.remove('is-live');
      var tapb = c.querySelector('.gn-cctv-tap'); if (tapb) tapb.style.display = '';
      var i = Number(c.getAttribute('data-gnc')) || 0, it = GN.cctvItems[i];
      if (it && it.kind !== 'img') { var media = c.querySelector('.gn-cctv-media'); if (media) media.innerHTML = '<span class="gn-cctv-ph"><b>📹</b>' + esc(String(it.name || '도로 CCTV').slice(0, 12)) + '<i>탭하면 라이브</i></span>'; }
    });
    GN.cctvLive = 0;
  }

  /* ── 접수 카드(원링크 3칸) ── */
  function gnHint(msg) {
    if (!gnHintEl) return;
    if (!msg) { gnHintEl.hidden = true; gnHintEl.textContent = ''; return; }
    gnHintEl.textContent = msg; gnHintEl.hidden = false;
    try { gnHintEl.style.animation = 'none'; void gnHintEl.offsetWidth; gnHintEl.style.animation = ''; } catch (e0) {}
    try { window.__goNowHint = msg; } catch (e1) {}
  }
  function gnAutoCar() {
    var parts = [];
    try {
      if (state.lastUserText) {
        var pt = extractPlateText(state.lastUserText); if (!pt) pt = state.lastPlate || '';
        if (pt) parts.push(pt);
        var tm = state.lastUserText.match(/(\d+(?:\.\d+)?)\s*톤/); if (tm) parts.push(tm[1] + '톤');
        var cm = state.lastUserText.match(/(견인|구난|화물|트럭|버스|승용|SUV|트레일러|윈치|크레인)/i); if (cm) parts.push(cm[1]);
      }
    } catch (e0) {}
    try { var f = (photoFolders && photoFolders[0]) || null; if (f) { if (f.plate && parts.indexOf(f.plate) < 0) parts.unshift(f.plate); if (f.carType) parts.push(f.carType); } } catch (e1) {}
    try { if (window.__talkPhotoFolderLast && window.__talkPhotoFolderLast.plate && parts.indexOf(window.__talkPhotoFolderLast.plate) < 0) parts.push(window.__talkPhotoFolderLast.plate); } catch (e2) {}
    try { if (state.lastPlate && parts.indexOf(state.lastPlate) < 0) parts.push(state.lastPlate); } catch (e3) {}
    return parts.filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(' · ');
  }
  function gnOpenSheet(sym) {
    sym = String(sym || GN.sym || '');
    if (GN_SYMS.indexOf(sym) < 0) return false;
    GN.sym = sym;
    $$('.gn-chip', gnChips).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-sym') === sym); });
    if (gnSheetSym) gnSheetSym.textContent = sym;
    if (gnSheetTitle) gnSheetTitle.textContent = sym + ' 접수';
    try {
      if (gnPhone && !gnPhone.value) { try { gnPhone.value = localStorage.getItem(GN_PHONE_KEY) || ''; } catch (e0) {} }
      if (gnConsent) { try { if (!gnConsent.checked && localStorage.getItem(GN_CONSENT_KEY) === '1') gnConsent.checked = true; } catch (e1) {} }
      if (gnCar && !gnCar.value) { var car = gnAutoCar(); if (car) gnCar.value = car; }
    } catch (e2) {}
    if (gnDone) gnDone.hidden = true;
    if (gnSheetBody) gnSheetBody.hidden = false;
    gnHint('');
    if (gnSheetBd) gnSheetBd.hidden = false;
    if (gnSheet) { gnSheet.hidden = false; try { gnSheet.style.animation = 'none'; void gnSheet.offsetWidth; gnSheet.style.animation = ''; } catch (e3) {} }
    GN.sheetOpen = true;
    try { window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { sym: GN.sym, open: true, phone: gnPhone ? gnPhone.value : '', car: gnCar ? gnCar.value : '', consent: !!(gnConsent && gnConsent.checked), photo: !!GN.photoData }); } catch (e4) {}
    try { syncHistory(); } catch (e5) {}
    try { window.__goNowSheetAt = Date.now(); } catch (e6) {}
    return true;
  }
  function gnCloseSheet() {
    if (gnSheetBd) gnSheetBd.hidden = true;
    if (gnSheet) gnSheet.hidden = true;
    GN.sheetOpen = false;
    try { window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { open: false }); } catch (e0) {}
    try { syncHistory(); } catch (e1) {}
  }
  function gnDigits(s) { return String(s || '').replace(/\D/g, ''); }
  function goNowSubmit() {
    var phone = gnPhone ? String(gnPhone.value || '').trim() : '';
    var digits = gnDigits(phone);
    var consent = !!(gnConsent && gnConsent.checked);
    try {
      window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { sym: GN.sym, phone: phone, car: gnCar ? gnCar.value : '', consent: consent, photo: !!GN.photoData, tries: ((window.__goNowReceipt && window.__goNowReceipt.tries) || 0) + 1 });
    } catch (e0) {}
    /* ① 고객 연락처(tel · 필수!) — 비어 있으면 [바로 접수] 차단 + 숫자 키패드 포커스 안내 */
    if (digits.length < 8) {
      gnHint('연락처를 먼저 넣어 주세요 · 배정된 담당 기사님이 연락드려요. 숫자 키패드가 열려요.');
      try { if (gnPhone) { gnPhone.focus(); try { gnPhone.setSelectionRange(phone.length, phone.length); } catch (e1) {} } } catch (e2) {}
      try { window.__goNowBlocked = { reason: digits ? 'phone-short' : 'phone-empty', at: Date.now(), count: ((window.__goNowBlocked && window.__goNowBlocked.count) || 0) + 1 }; window.__goNowReceipt.blocked = window.__goNowBlocked.reason; window.__goNowSubmitBlocked = (window.__goNowSubmitBlocked || 0) + 1; } catch (e3) {}
      return false;
    }
    /* 개인정보 이용 동의(출동 연결용) 체크 1줄 필수 */
    if (!consent) {
      gnHint('개인정보 이용 동의(출동 연결용)에 체크해 주세요 — 배정된 담당 기사님 연락 연결에만 실번호를 씁니다.');
      try { if (gnConsent) gnConsent.focus(); } catch (e4) {}
      try { window.__goNowBlocked = { reason: 'consent', at: Date.now(), count: ((window.__goNowBlocked && window.__goNowBlocked.count) || 0) + 1 }; window.__goNowReceipt.blocked = 'consent'; window.__goNowSubmitBlocked = (window.__goNowSubmitBlocked || 0) + 1; } catch (e5) {}
      return false;
    }
    gnHint('');
    try { localStorage.setItem(GN_PHONE_KEY, phone); localStorage.setItem(GN_CONSENT_KEY, '1'); } catch (e6) {}
    var car = gnCar ? String(gnCar.value || '').trim() : '';
    var payload = { name: '', phone: phone, service: GN.sym, symptom: GN.sym, car: car, lat: GN.lat, lng: GN.lng, addr: '', member: 0, src: 'gonow' };
    if (gnSubmitBtn) { gnSubmitBtn.disabled = true; gnSubmitBtn.textContent = '접수 중…'; }
    function finish(code, okNet) {
      if (gnSubmitBtn) { gnSubmitBtn.disabled = false; gnSubmitBtn.textContent = '바로 접수'; }
      GN.receipt = { sym: GN.sym, phone: phone, car: car, code: code || '', ok: !!okNet, at: Date.now() };
      try { localStorage.setItem(GN_REC_KEY, JSON.stringify(GN.receipt)); } catch (e7) {}
      if (gnSheetBody) gnSheetBody.hidden = true;
      if (gnDone) gnDone.hidden = false;
      if (gnDoneCode) gnDoneCode.textContent = code ? ('· 접수번호 ' + code) : '';
      if (gnDoneTx) gnDoneTx.innerHTML = okNet
        ? '접수됐어요. 배정된 담당 기사님이 <b>' + GN_TEL + '</b>로 연락드려요. 접수 알림 문자는 <b>010-8753-4982</b>로 보낼 수 있어요.'
        : '접수 연결이 잠시 안 됐어요. <b>' + GN_TEL + '</b>로 바로 전화 주시면 담당 기사님을 배정해 드려요. 접수 알림 문자는 <b>010-8753-4982</b>로 보낼 수 있어요.';
      if (gnDoneSms) {
        var smsBody = '[' + (GN.sym || '출동') + ' 접수] 연락처 ' + phone + (car ? ' · ' + car : '') + ' · 위치 ' + Number(GN.lat).toFixed(4) + ',' + Number(GN.lng).toFixed(4);
        gnDoneSms.href = 'sms:' + GN_SMS + '?body=' + encodeURIComponent(smsBody);
      }
      try { window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { done: true, ok: !!okNet, code: code || '', at: Date.now(), smsHref: gnDoneSms ? gnDoneSms.getAttribute('href') : '', telHref: 'tel:' + GN_TEL.replace(/\D/g, '') }); } catch (e8) {}
      try { window.__goNowDone = GN.receipt; } catch (e9) {}
    }
    /* 원링크 접수 API — 실패해도 1599-4984 1터치 안내로 바로 잇는다 */
    try {
      fetchJSONSt('https://rekka-fleet.mokis6440.workers.dev/api/dispatch/onelink', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }, 9000).then(function (res) {
        var j = res.ok ? res.j : null;
        if (j && j.ok) finish(String(j.code || ''), true);
        else finish('', false);
      })['catch'](function () { finish('', false); });
    } catch (e10) { finish('', false); }
    return true;
  }

  /* ── 반투명 미니 레키·마이크 바 ↔ 미니 채팅 ── */
  function gnToggleChat(force) {
    GN.chatOpen = (typeof force === 'boolean') ? force : !GN.chatOpen;
    if (gnChat) gnChat.hidden = !GN.chatOpen;
    if (gnMini) gnMini.classList.toggle('open', GN.chatOpen);
    if (gnMiniBar) gnMiniBar.setAttribute('aria-expanded', GN.chatOpen ? 'true' : 'false');
    if (GN.chatOpen) { gnSyncChatLog(); try { if (gnChatLog) gnChatLog.scrollTop = gnChatLog.scrollHeight; } catch (e0) {} }
    try { window.__goNowChat = { open: !!GN.chatOpen }; } catch (e1) {}
    return GN.chatOpen;
  }
  function gnMicTap() {
    try {
      if (state.rec) { stopRec('tap'); return true; }
      if (!GN.chatOpen) gnToggleChat(true);
      startRec();
      try { window.__goNowMic = (window.__goNowMic || 0) + 1; } catch (e0) {}
      return true;
    } catch (e1) { return false; }
  }
  function gnSyncMiniState() {
    try {
      var rec = !!state.rec;
      if (gnMiniMic) { gnMiniMic.classList.toggle('rec', rec); gnMiniMic.setAttribute('aria-pressed', rec ? 'true' : 'false'); gnMiniMic.textContent = rec ? '⏺' : '🎙️'; }
      if (gnChatMic) gnChatMic.classList.toggle('rec', rec);
      if (gnMiniSub) {
        var tx = rec ? '듣고 있어요… 다시 누르면 끝내요' : ((state.thinking || state.busy) ? '레키가 생각 중…' : (state.speaking ? '레키가 말하고 있어요' : '지도 그대로 두고 계속 물어보세요'));
        if (gnMiniSub.textContent !== tx) gnMiniSub.textContent = tx;
      }
    } catch (e0) {}
  }
  function gnSyncChatLog() {
    if (!GN.open || !gnChatLog) return;
    var rows = $$('#bubbles .tr-msg');
    if (!rows.length) { if (gnChatLog.getAttribute('data-init') !== '1') { gnChatLog.setAttribute('data-init', '1'); gnChatLog.innerHTML = '<div class="gn-chat-empty">예: “견인 비용 얼마야?” · “주변 CCTV 보여줘”</div>'; } return; }
    var start = Math.max(0, rows.length - 16);
    var html = '';
    for (var i = start; i < rows.length; i++) {
      var r = rows[i];
      var who = r.classList.contains('user') ? 'user' : (r.classList.contains('sys') ? 'sys' : 'ai');
      var tx = String(r.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!tx) continue;
      html += '<div class="gn-msg ' + who + '">' + esc(tx) + '</div>';
    }
    if (!html) return;
    if (gnChatLog.__last !== html) {
      gnChatLog.__last = html;
      gnChatLog.innerHTML = html;
      try { gnChatLog.scrollTop = gnChatLog.scrollHeight; } catch (e0) {}
      try { window.__goNowChatSynced = (window.__goNowChatSynced || 0) + 1; } catch (e1) {}
    }
  }

  /* ── 열기 / 닫기 ── */
  function openGoNow(opts) {
    opts = opts || {};
    if (!gnRoot) return false;
    if (state.rec) { try { stopRec('cancel'); } catch (e0) {} }
    if (state.speaking) { try { stopSpeak(false); } catch (e1) {} }
    try { closeGlassPanel(true); } catch (e2) {}
    try { if (arcState.open) closeFolderArc(true); } catch (e3) {}
    try { if (quickPanelIsOpen()) closeQuickPanels(true); } catch (e4) {}
    try { if (typeof closeFeedback === 'function' && fbEl && !fbEl.hidden) closeFeedback(true); } catch (e4b) {}
    GN.open = true; GN.userMoved = false; GN.photoData = ''; GN._gnFirst = true;
    GN.chatOpen = false; GN.sheetOpen = false;
    if (gnRoot.hidden) gnRoot.hidden = false;
    /* 직전 캐시 위치 즉시 표시 → 새 GPS 좌표 수신 시 부드럽게 갱신 */
    var cp = gnCachedPos();
    GN.lat = cp.lat; GN.lng = cp.lng; GN.source = cp.source; GN.z = 15;
    gnDrawMap();
    gnRenderCctv();
    gnFetchCctv();
    if (gnDone) gnDone.hidden = true;
    if (gnSheetBody) gnSheetBody.hidden = false;
    if (gnSheet) gnSheet.hidden = true;
    if (gnSheetBd) gnSheetBd.hidden = true;
    GN.sym = '';
    $$('.gn-chip', gnChips).forEach(function (c) { c.classList.remove('on'); });
    try { if (gnPhone) gnPhone.value = localStorage.getItem(GN_PHONE_KEY) || ''; } catch (e5) {}
    try { if (gnConsent) gnConsent.checked = localStorage.getItem(GN_CONSENT_KEY) === '1'; } catch (e6) {}
    if (gnCar) gnCar.value = '';
    if (gnPhoto) { try { gnPhoto.value = ''; } catch (e7) {} }
    if (gnPhotoThumb) { gnPhotoThumb.hidden = true; gnPhotoThumb.removeAttribute('src'); }
    if (gnPhotoInfo) gnPhotoInfo.textContent = '0장';
    gnHint('');
    if (gnChat) gnChat.hidden = true;
    if (gnMini) gnMini.classList.remove('open');
    if (gnMiniBar) gnMiniBar.setAttribute('aria-expanded', 'false');
    gnSyncChatLog();
    gnStartGps();
    try { window.__goNow = { open: true, sym: GN.sym, at: Date.now(), lat: GN.lat, lng: GN.lng, source: GN.source }; window.__goNowOpenedAt = Date.now(); } catch (e8) {}
    if (opts.sym) { try { gnOpenSheet(opts.sym); } catch (e9) {} }
    try { syncHistory(); } catch (e10) {}
    try { console.log('[talk] goNow open'); } catch (e11) {}
    return true;
  }
  function closeGoNow(silent) {
    if (!GN.open) return false;
    GN.open = false;
    gnStopGps();
    gnCctvStopAll();
    if (state.rec) { try { stopRec('cancel'); } catch (e0) {} }
    if (gnRoot) gnRoot.hidden = true;
    GN.sheetOpen = false;
    try { window.__goNow = { open: false, at: Date.now() }; } catch (e1) {}
    if (!silent) { try { syncHistory(); } catch (e2) {} try { noteActivity(); updateAuto(); } catch (e3) {} }
    try { console.log('[talk] goNow close'); } catch (e4) {}
    return true;
  }
  function goNowState() {
    try {
      var b = gnRoot ? gnRoot.getBoundingClientRect() : null;
      return { open: !!GN.open, sym: GN.sym, lat: GN.lat, lng: GN.lng, z: GN.z, source: GN.source, chatOpen: !!GN.chatOpen, sheetOpen: !!GN.sheetOpen,
        cctvLive: GN.cctvLive || 0, cctvCount: (GN.cctvItems || []).length, receipt: window.__goNowReceipt || null,
        full: b ? { w: Math.round(b.width), h: Math.round(b.height), vw: window.innerWidth, vh: window.innerHeight } : null };
    } catch (e1) { return { open: false }; }
  }
  function initGoNow() {
    if (!gnRoot || gnRoot.__gnBound) return;
    gnRoot.__gnBound = 1;
    if (gnBack) gnBack.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeGoNow(); try { window.__goNowBack = (window.__goNowBack || 0) + 1; } catch (e0) {} });
    if (gnZoomIn) gnZoomIn.addEventListener('click', function (e) { e.preventDefault(); GN.z = Math.min(17, GN.z + 1); GN.userMoved = true; gnDrawMap(); try { window.__goNowZoom = GN.z; window.__goNowZoomClicks = (window.__goNowZoomClicks || 0) + 1; } catch (e0) {} });
    if (gnZoomOut) gnZoomOut.addEventListener('click', function (e) { e.preventDefault(); GN.z = Math.max(10, GN.z - 1); GN.userMoved = true; gnDrawMap(); try { window.__goNowZoom = GN.z; window.__goNowZoomClicks = (window.__goNowZoomClicks || 0) + 1; } catch (e1) {} });
    if (gnChips) gnChips.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.gn-chip') : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      gnOpenSheet(b.getAttribute('data-sym'));
    });
    if (gnCctv) gnCctv.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.gn-cctv-card') : null; if (!c) return;
      e.preventDefault(); e.stopPropagation();
      gnCctvGoLive(c);
    });
    if (gnSheetX) gnSheetX.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); gnCloseSheet(); });
    if (gnSheetBd) gnSheetBd.addEventListener('click', function (e) { e.preventDefault(); gnCloseSheet(); });
    if (gnPhotoBtn && gnPhoto) gnPhotoBtn.addEventListener('click', function (e) { e.preventDefault(); try { gnPhoto.click(); } catch (e0) {} });
    if (gnPhoto) gnPhoto.addEventListener('change', function () {
      var f = gnPhoto.files && gnPhoto.files[0]; if (!f) return;
      try {
        var fr = new FileReader();
        fr.onload = function () {
          GN.photoData = String(fr.result || '');
          if (gnPhotoThumb) { gnPhotoThumb.src = GN.photoData; gnPhotoThumb.hidden = false; }
          if (gnPhotoInfo) gnPhotoInfo.textContent = '1장';
          try { window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { photo: true, photoName: f.name || '' }); } catch (e0) {}
        };
        fr.readAsDataURL(f);
      } catch (e1) {}
      try { window.__goNowPhotoPicks = (window.__goNowPhotoPicks || 0) + 1; } catch (e2) {}
    });
    if (gnConsent) gnConsent.addEventListener('change', function () {
      try { window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { consent: !!gnConsent.checked }); } catch (e0) {}
      if (gnConsent.checked) gnHint('');
    });
    if (gnPhone) gnPhone.addEventListener('input', function () { try { window.__goNowReceipt = Object.assign(window.__goNowReceipt || {}, { phone: gnPhone.value }); } catch (e0) {} if (gnDigits(gnPhone.value).length >= 8) gnHint(''); });
    if (gnSubmitBtn) gnSubmitBtn.addEventListener('click', function (e) { e.preventDefault(); goNowSubmit(); });
    if (gnDocConsent) gnDocConsent.addEventListener('click', function (e) { e.preventDefault(); closeGoNow(true); try { openDocSet('consent'); } catch (e0) {} });
    if (gnDocFee) gnDocFee.addEventListener('click', function (e) { e.preventDefault(); closeGoNow(true); try { openDocSet('fee'); } catch (e1) {} });
    if (gnMiniBar) gnMiniBar.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); gnToggleChat(); });
    if (gnMiniMic) gnMiniMic.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); gnMicTap(); });
    if (gnChatMic) gnChatMic.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); gnMicTap(); });
    if (gnChatForm) gnChatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = gnChatInput ? gnChatInput.value.trim() : '';
      if (!v) { gnMicTap(); return; }
      if (gnChatInput) gnChatInput.value = '';
      try { handleUserText(v, { via: 'text' }); } catch (e2) {}
    });
    /* 지도 핀치 줌 · 드래그 */
    var pd = 0, drag = null, moved = false;
    if (gnMap) {
      gnMap.addEventListener('touchstart', function (e) {
        if (e.touches && e.touches.length === 2) { pd = mapTouchDist(e); drag = null; }
        else if (e.touches && e.touches.length === 1) { pd = 0; drag = { x: e.touches[0].clientX, y: e.touches[0].clientY }; moved = false; }
      }, { passive: true });
      gnMap.addEventListener('touchmove', function (e) {
        if (e.touches && e.touches.length === 2) {
          try { e.preventDefault(); } catch (e0) {}
          var nd = mapTouchDist(e);
          if (pd && nd) {
            var steps = 0;
            while (steps < 4 && nd / pd >= 1.28) { GN.z = Math.min(17, GN.z + 1); pd = nd; steps++; }
            while (steps < 4 && nd / pd <= 0.78) { GN.z = Math.max(10, GN.z - 1); pd = nd; steps++; }
            if (steps) { GN.userMoved = true; gnDrawMap(); try { window.__goNowPinch = (window.__goNowPinch || 0) + steps; } catch (e1) {} }
          }
          drag = null; return;
        }
        if (drag && e.touches && e.touches.length === 1) {
          var tt = e.touches[0]; var dx = tt.clientX - drag.x, dy = tt.clientY - drag.y;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 7) return;
          moved = true; try { e.preventDefault(); } catch (e2) {}
          drag.x = tt.clientX; drag.y = tt.clientY;
          GN.userMoved = true; gnPanPx(dx, dy);
        }
      }, { passive: false });
      gnMap.addEventListener('touchend', function (e) { if (!e.touches || e.touches.length < 2) pd = 0; if (!e.touches || e.touches.length === 0) drag = null; }, { passive: true });
      gnMap.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, mouse: true }; moved = false; });
      window.addEventListener('pointermove', function (e) {
        if (!drag || !drag.mouse || e.pointerType !== 'mouse' || !GN.open) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        moved = true; drag.x = e.clientX; drag.y = e.clientY; GN.userMoved = true; gnPanPx(dx, dy);
      });
      window.addEventListener('pointerup', function () { if (drag && drag.mouse) drag = null; });
    }
    try {
      var mo = new MutationObserver(function () { gnSyncChatLog(); });
      if (bubbles) mo.observe(bubbles, { childList: true, subtree: true, characterData: true });
    } catch (e3) {}
    setInterval(function () { if (!GN.open) return; gnSyncMiniState(); }, 220);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v813b ① — 자동차 앞유리 HUD 반투명 반사 글씨 자막
       · 위 화면(유튜브 · CCTV · 지도 · 멀티 등)을 열어 둔 채 입력 · 발화 · 답변 받을 때
         창을 올리고 내릴 필요 없이 위 화면 하단 가장자리에 은은한 유리 띠 + 흰/하늘빛 반사 글씨
       · 입력/말하기 중: 내 실시간 글씨 → 레키 답변: 내 글씨 페이드아웃 + 레키 답변 같은 자리
         → 답변 종료 후 5초 뒤 서서히 페이드아웃 · 다시 입력하면 재등장
       · pointer-events:none (터치 방해 0) · rgba 유리 톤만(blur 0 · GPU opacity/transform)
     v813b ② — kb-open 1줄 미니 필름 바(44px) — 썸네일/제목 · [⏸/▶] · [✕]
     ══════════════════════════════════════════════════════════════════════ */
  var HUD_FADE_MS = 5000;
  function hudViewOK() {
    try {
      var v = state && state.view;
      if (!v || v === 'home' || v === 'daily' || v === 'docset' || v === 'docscan') return false;
      if (root.getAttribute('data-size') === 'hide') return false;
      if (isChatTrans()) return false;   /* v813c — 투명 모드에서는 말풍선이 이미 위 화면 위에 떠 있어 HUD 자막을 겹치지 않는다 */
      return true;
    } catch (e0) { return false; }
  }
  function hudLayout() {
    if (!hudSub) return;
    var on = !!(hudState.shown && hudViewOK());
    root.classList.toggle('hud-visible', on);
    if (!on) { hudSub.hidden = true; return; }
    hudSub.hidden = false;
    try {
      var rr = root.getBoundingClientRect(), ar = appPane.getBoundingClientRect();
      var vr = (viewsHost && viewsHost.getBoundingClientRect) ? viewsHost.getBoundingClientRect() : ar;
      var kbOn = root.classList.contains('kb-open');
      var transOn = root.getAttribute('data-chat-trans') === '1';
      /* v813d — 자동 모드 말림 미니 바(tr-mini): HUD 를 미니 바 «위»(버튼·제목 덮음)가 아니라 미니 바 바로 아래에 띄운다 */
      var miniOn = root.classList.contains('tr-mini') && !transOn;
      var h = hudSub.offsetHeight || 36;
      var top, base;
      if (kbOn) { top = Math.round(ar.bottom - rr.top + 3); base = Math.round(ar.bottom - rr.top); }
      else if (miniOn) {
        base = Math.round(ar.bottom - rr.top);
        top = base + 6;   /* 미니 바 bottom + 6px — [⏸ 재생/정지]·[⤢ 크게] 버튼 절대 안 가림 */
        root.classList.add('hud-mini');
      }
      else {
        /* v813c — 투명 모드에서는 바닥 독(고정/자동/말림 줄·입력칸) 바로 위에 띄운다(입력칸 뒤로 숨지 않게) */
        var dockTop = null;
        if (transOn) {
          var gzR = gzBarEl ? gzBarEl.getBoundingClientRect() : null;
          var ibR = inputBarEl ? inputBarEl.getBoundingClientRect() : null;
          dockTop = (gzR && gzR.height > 4) ? gzR.top : (ibR ? ibR.top : vr.bottom);
        }
        /* v813c — 유튜브는 «영상 하단 가장자리»에 얹는다 */
        var anchorBottom = vr.bottom;
        var fixedTop = null, hudLay = 'edge', ytBottom = 0;
        /* v814d ④ (steering) — 유튜브 노래 가사(영상 내부 하단) 절대 가림 0: HUD 를 <iframe> 바깥「영상 바로 아래」경계로 내린다 */
        if (state.view === 'youtube') {
          var ytw = document.getElementById('ytPlayerWrap');
          if (ytw && ytw.getBoundingClientRect) {
            var yr = ytw.getBoundingClientRect();
            if (yr.height > 20) { ytBottom = Math.round(yr.bottom - rr.top); fixedTop = ytBottom + 5; hudLay = 'yt-below'; }
          }
        }
        /* v814d ④ — 멀티 2분할(지도+CCTV 등): 지도 중앙 레키 핀을 가리지 않게 HUD 를 «지도 타일 바깥» 아래 경계(앱 화면 맨 아래)로 */
        if (state.view === 'multi') {
          var arb = appPane.getBoundingClientRect();
          if (arb.height > 40) { fixedTop = Math.round(arb.bottom - rr.top - h - 2); hudLay = 'multi-below'; }
        }
        if (fixedTop != null) {
          top = Math.max(4, fixedTop);
          if (transOn && dockTop != null) top = Math.min(top, Math.round(dockTop - rr.top - h - 6));
          base = Math.round(appPane.getBoundingClientRect().bottom - rr.top);
          if (state.view === 'youtube' && ytBottom) base = ytBottom;
        } else {
          if (transOn && dockTop != null) anchorBottom = Math.min(anchorBottom, dockTop);
          base = Math.round(anchorBottom - rr.top);
          top = Math.round(base - h - 6); if (top < 4) top = 4;
        }
      }
      hudSub.style.top = top + 'px';
      if (!miniOn) { try { root.classList.remove('hud-mini'); } catch (eHm0) {} }
      try { window.__talkHudBox = { on: on, top: top, h: h, appBottom: base, appTop: Math.round(ar.top - rr.top), kb: kbOn, mini: miniOn, phase: hudState.phase, lay: hudLay }; } catch (e0) {}
    } catch (e1) {}
  }
  function hudApply(phase, text) {
    if (!hudSub) return;
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (phase === 'user') { if (hudUTx) hudUTx.textContent = t; }
    else { if (hudATx) hudATx.textContent = t; }
    hudSub.setAttribute('data-phase', phase);
    hudSub.hidden = false;
    hudSub.classList.add('on');
    hudState.phase = phase; hudState.text = t; hudState.shown = true;
    hudLayout();
    try { window.__talkHud = { shown: true, phase: phase, text: t.slice(0, 120), at: Date.now(), fadeMs: HUD_FADE_MS, fadeAt: hudState.fadeAt || 0 }; } catch (e2) {}
  }
  function hudShow(phase, text) {
    if (!hudSub) return;
    if (!hudViewOK()) return;   /* 위 화면(유튜브·CCTV·지도 등)을 열어 둔 때만 — 홈·서류·일상대화 무대에서는 숨김 */
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (t.length > 180) t = t.slice(0, 179) + '…';
    if (!t) return;
    clearTimeout(hudState.hideT); hudState.hideT = 0;
    if (hudState.shown && hudState.phase && hudState.phase !== phase) {
      /* 사용자 자막 → 레키 답변: 같은 자리에서 부드럽게 교차 페이드 */
      hudSub.classList.add('is-swap');
      clearTimeout(hudState.swapT);
      hudState.pending = { phase: phase, text: t };
      hudState.swapT = setTimeout(function () {
        hudState.swapT = 0;
        var p = hudState.pending; hudState.pending = null;
        if (!p) return;
        hudApply(p.phase, p.text);
        try { hudSub.classList.remove('is-swap'); } catch (e0) {}
      }, 160);
      return;
    }
    clearTimeout(hudState.swapT); hudState.swapT = 0; hudState.pending = null;
    hudSub.classList.remove('is-swap');
    hudApply(phase, t);
  }
  function hudInput(text) {
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!t) { if (hudState.phase === 'user') hudHide(); return; }
    hudShow('user', t);
  }
  function hudUserTurn(text) { hudShow('user', text); }
  function hudAnswer(text) {
    hudShow('ai', text);
    if (!state.busy && !state.speaking && !state.thinking) hudAnswerDone();
  }
  function hudAnswerDone() {
    if (!hudState.shown) return;
    clearTimeout(hudState.hideT);
    hudState.fadeAt = Date.now() + HUD_FADE_MS;
    hudState.hideT = setTimeout(function () {
      hudState.hideT = 0;
      if (hudState.phase === 'ai' && !state.busy && !state.speaking) hudHide();
    }, HUD_FADE_MS);
    try { if (window.__talkHud) window.__talkHud.fadeAt = hudState.fadeAt; } catch (e1) {}
  }
  function hudHide() {
    clearTimeout(hudState.hideT); hudState.hideT = 0;
    clearTimeout(hudState.swapT); hudState.swapT = 0; hudState.pending = null;
    hudState.shown = false; hudState.phase = ''; hudState.text = ''; hudState.fadeAt = 0;
    try { if (hudSub) { hudSub.classList.remove('on', 'is-swap'); hudSub.setAttribute('data-phase', ''); } } catch (e0) {}
    try { root.classList.remove('hud-visible'); } catch (e1) {}
    clearTimeout(hudState.offT);
    hudState.offT = setTimeout(function () { if (!hudState.shown && hudSub) hudSub.hidden = true; }, 320);
    try { window.__talkHud = { shown: false, phase: '', text: '', at: Date.now() }; } catch (e2) {}
  }
  /* ── kb-open 미니 필름 바 ── */
  function syncKbFilm(on) {
    var film = !!on && state.view !== 'home' && !isChatTrans();   /* v813c — 투명 모드에서는 필름 바로 말지 않고 100% 뒤 화면 유지 */
    root.classList.toggle('kb-film', film);
    if (film) syncMiniFilm();
  }
  function syncMiniFilm() {
    if (!miniFilm) return;
    var v = state.view, ico = '#i-play', thumb = '', title = '', sub = '', canPlay = false, paused = false;
    try {
      if (v === 'youtube') {
        var vid = (ytFrame && ytFrame.getAttribute('data-vid')) || '';
        var ready = !!(vid && ytFrame.getAttribute('data-blank') !== '1');
        if (ready) thumb = 'https://i.ytimg.com/vi/' + encodeURIComponent(vid) + '/default.jpg';
        title = miniViewTitle() || '유튜브';
        var it = ytState.items && ytState.items[ytState.idx];
        var chNm = (it && (it.ch || it.channel)) ? (it.ch || it.channel) : '';
        canPlay = true; paused = !!window.__talkMiniPaused;
        sub = ready ? ((paused ? '일시정지' : '재생 중') + (chNm ? (' · ' + chNm) : '')) : '유튜브';
      } else if (v === 'reel') {
        ico = '#i-film'; title = '레키 60초 영상'; canPlay = true; paused = !!(reelVideo && reelVideo.paused);
      } else if (v === 'cctv') {
        ico = '#i-cctv'; title = '도로 CCTV'; sub = '내 주변 실시간';
        var vs = $$('video', cctvGrid); canPlay = vs.length > 0; paused = vs.length ? vs.some(function (x) { return x.paused; }) : false;
      } else if (v === 'route') {
        ico = '#i-route'; title = state.nationwide ? '전국 관제 지도' : '경로 지도';
      } else if (v === 'naver') {
        ico = '#i-search'; title = '네이버';
      } else if (v === 'main') {
        ico = '#i-home'; title = '본 앱'; canPlay = true;
      } else if (v === 'multi') {
        ico = '#i-cctv'; title = '멀티 모니터'; sub = (typeof mm !== 'undefined' && mm && mm.layout && mm.layout.length ? (mm.layout.length + '분할') : ''); canPlay = true;
      } else {
        title = miniViewTitle() || '화면';
      }
      if (!sub) sub = paused ? '일시정지' : (canPlay ? (paused ? '일시정지' : '재생 중') : '보는 중');
      if (filmTitle) filmTitle.textContent = title;
      if (filmState) filmState.textContent = sub;
      if (filmIcoUse) filmIcoUse.setAttribute('href', ico);
      if (filmThumbImg) {
        if (thumb) {
          if (filmThumbImg.getAttribute('src') !== thumb) filmThumbImg.setAttribute('src', thumb);
          filmThumbImg.hidden = false;
        } else { filmThumbImg.hidden = true; filmThumbImg.removeAttribute('src'); }
      }
      if (filmPlayBtn) {
        filmPlayBtn.hidden = !canPlay;
        filmPlayBtn.textContent = paused ? '▶' : '⏸';
        filmPlayBtn.setAttribute('aria-label', paused ? '재생' : '일시정지');
      }
      try { window.__talkMiniFilm = { on: root.classList.contains('kb-film'), view: v, title: title, sub: sub, paused: paused, canPlay: canPlay, thumb: !!thumb }; } catch (e0) {}
    } catch (e1) {}
  }
  function filmCloseView() {
    try {
      if (state.view === 'youtube') stopMusic();
      else if (state.view === 'reel' && reelVideo) { try { reelVideo.pause(); } catch (e0) {} }
      else if (state.view === 'cctv') { $$('video', cctvGrid).forEach(function (x) { try { x.pause(); } catch (e1) {} }); }
    } catch (e2) {}
    try { openView('home', { raw: '' }); } catch (e3) {}
    try { window.__talkFilmClosed = (window.__talkFilmClosed || 0) + 1; } catch (e4) {}
  }
  /* v813b — 필름 바 버튼을 눌러도 입력칸 포커스(키보드·kb-open)가 풀리지 않게 pointerdown 기본 포커스 이동을 막는다 */
  if (miniFilm) miniFilm.addEventListener('pointerdown', function (e) { if (e.target && e.target.closest && e.target.closest('.tr-film-btn')) { try { e.preventDefault(); } catch (e0) {} } });
  if (filmPlayBtn) filmPlayBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
  if (filmCloseBtn) filmCloseBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
  if (filmPlayBtn) filmPlayBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { toggleMiniPlay(); } catch (e0) {} syncMiniFilm(); try { window.__talkFilmPlay = (window.__talkFilmPlay || 0) + 1; } catch (e1) {} });
  if (filmCloseBtn) filmCloseBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); filmCloseView(); });
  if (textInput) textInput.addEventListener('input', function () { try { hudInput(textInput.value); } catch (eHi0) {} });
  if (textInput) textInput.addEventListener('focus', function () { try { if (textInput.value) hudInput(textInput.value); } catch (eHi1) {} });
  try { window.addEventListener('resize', function () { try { hudLayout(); } catch (eHr0) {} try { if (kbState) syncMiniFilm(); } catch (eHr1) {} }); } catch (eHr2) {}
  try { if (window.ResizeObserver && appPane) new ResizeObserver(function () { try { hudLayout(); } catch (eHro) {} }).observe(appPane); } catch (eHro2) {}
  try { setInterval(function () { if (kbState && root.classList.contains('kb-film')) { try { syncMiniFilm(); } catch (eHti) {} } }, 450); } catch (eHti2) {}

  /* ══════════════════════════════════════════════════════════════════════════════
     v814b — 2026-12-20 마감 패치
       ③ AR 안경식 사진 판독 1화면 집중 뷰 (#photoAr)
          · 판독 중/완료 시 상단 부채꼴·중복 말풍선을 덮고 원본 사진 풀 화면(100% · contain · 잘림 0)
          · 우측 상단에서 아래로 흐르는 작은 반투명 유리 자막 — 순수 분석 글 + 판독 시각 YYYY.MM.DD HH:MM
            (주간 06~18시 화이트 / 야간 18~06시 아이스 블루 · transition color .2s ease)
          · 하단 1줄 [📷 한 장 더 찍기] · [저장] · [공유] · [✕ 닫기]
          · 저장·공유 = 원본 사진 + 우측 상단 반투명 분석 글 Canvas 합성 1장
          · 뒤로가기 1번 = 자막만 사라지고 원본 사진만 · 2번 = 닫고 홈 복귀 (history LIFO)
       ⑤ 반투명 배경 밝기(휘도) 연동 글씨색 — 8×8 샘플 캔버스 + 뷰/시간대 폴백 · 1.2초 간격 · blur 0
          · 어두운 배경 = 흰 글씨 / 밝은 배경 = 짙은 네이비 글씨 (transition: color .2s ease)
     ══════════════════════════════════════════════════════════════════════════════ */

  /* ── ⑤ 반투명 배경 밝기(휘도) 연동 글씨색 ───────────────────────────────── */
  var BG_LUM_MS = 1200;
  var bgLum = { timer: 0, kick: 0, last: '', lum: 0.5, src: 'init', at: 0, on: false, canvas: null };
  function bgLumIsNight(d) {
    var h = (typeof window.__talkFakeHour === 'number') ? window.__talkFakeHour : (d || new Date()).getHours();
    return h < 6 || h >= 18;
  }
  function bgLumCtx8() {
    if (!bgLum.canvas) { bgLum.canvas = document.createElement('canvas'); bgLum.canvas.width = 8; bgLum.canvas.height = 8; }
    return bgLum.canvas.getContext('2d', { willReadFrequently: true });
  }
  /* 8×8 drawImage → 평균 휘도(0~1) · 교차 출처(taint)/미준비/숨김 → null */
  function bgLumEl(el) {
    try {
      if (!el) return null;
      var w = el.videoWidth || el.naturalWidth || el.width || 0;
      var h = el.videoHeight || el.naturalHeight || el.height || 0;
      if (!w || !h) return null;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null;
      var r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24 || r.bottom <= 0 || r.top >= (window.innerHeight || 0)) return null;
      var ctx = bgLumCtx8();
      ctx.drawImage(el, 0, 0, 8, 8);
      var d = ctx.getImageData(0, 0, 8, 8).data, sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) {
        sum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255; n++;
      }
      return n ? (sum / n) : null;
    } catch (e) { return null; }
  }
  function bgLumViewFallback() {
    var v = state.view || 'home';
    /* 밝은 배경: 홈 하늘·흰 카드 / 경로 지도 / 흰 서류 / 네이버 / 일상대화 무대 */
    if (v === 'home' || v === 'route' || v === 'fee' || v === 'docset' || v === 'docscan' || v === 'naver' || v === 'daily') return 0.82;
    /* 어두운 배경: 도로 CCTV·유튜브·영상·멀티 모니터·본 앱 */
    if (v === 'cctv' || v === 'youtube' || v === 'reel' || v === 'multi' || v === 'main') return 0.14;
    return bgLumIsNight() ? 0.14 : 0.82;
  }
  function bgLumSample(forceEl) {
    try {
      var lums = [], i, els, el, lv;
      if (forceEl) {
        lv = bgLumEl(forceEl);
        if (lv != null) return { lum: lv, src: 'el' };
      }
      /* 홈 하늘·흰 카드·지도·흰 서류·네이버·일상대화 무대는 밝은 배경(뷰 기준) — 카드 안 영상에 흔들리지 않게 고정 */
      var vvName = state.view || 'home';
      if (vvName === 'home' || vvName === 'route' || vvName === 'fee' || vvName === 'docset' || vvName === 'docscan' || vvName === 'naver' || vvName === 'daily') {
        return { lum: bgLumViewFallback(), src: 'view' };
      }
      var scope = null;
      try { scope = (viewEls && viewEls[state.view]) || null; } catch (eVs) {}
      var rootEl = scope || document.getElementById('appViews') || document.body;
      els = rootEl.querySelectorAll('video');
      for (i = 0; i < els.length; i++) {
        el = els[i];
        if (el.classList && el.classList.contains('tr-rv')) continue;   /* 레키 아바타 영상 제외 */
        lv = bgLumEl(el);
        if (lv != null) lums.push(lv);
      }
      if (!lums.length) {
        els = rootEl.querySelectorAll('img');
        for (i = 0; i < els.length && i < 12; i++) {
          el = els[i];
          if (el.closest && el.closest('.tr-bubbles')) continue;
          lv = bgLumEl(el);
          if (lv != null) { lums.push(lv); if (lums.length >= 3) break; }
        }
      }
      if (!lums.length) {
        els = rootEl.querySelectorAll('canvas');
        for (i = 0; i < els.length && i < 4; i++) { lv = bgLumEl(els[i]); if (lv != null) { lums.push(lv); break; } }
      }
      if (lums.length) {
        var avg = lums.reduce(function (a, b) { return a + b; }, 0) / lums.length;
        return { lum: avg, src: 'sample' };
      }
      return { lum: bgLumViewFallback(), src: 'view' };
    } catch (e) { return { lum: bgLumViewFallback(), src: 'fallback' }; }
  }
  function bgLumNow(forceEl) {
    var r = bgLumSample(forceEl);
    var lum = r.lum;
    var cur = bgLum.last;
    var level;
    if (lum >= 0.56) level = 'light';
    else if (lum <= 0.44) level = 'dark';
    else level = cur || (bgLumIsNight() ? 'dark' : 'light');   /* 중간 밝기 — 직전 값 유지(히스테리시스) */
    bgLum.last = level; bgLum.lum = lum; bgLum.src = r.src; bgLum.at = Date.now();
    try { root.setAttribute('data-bg-lum', level); } catch (e0) {}
    try { window.__talkBgLum = { level: level, lum: Math.round(lum * 100) / 100, src: r.src, at: bgLum.at, on: bgLum.on, ms: BG_LUM_MS }; } catch (e1) {}
    return { level: level, lum: lum, src: r.src };
  }
  function bgLumKick() {
    if (bgLum.kick) { try { clearTimeout(bgLum.kick); } catch (e0) {} }
    bgLum.kick = setTimeout(function () { bgLum.kick = 0; try { bgLumNow(); } catch (e1) {} }, 260);
  }
  function bgLumStart() {
    bgLum.on = true;
    try { root.setAttribute('data-bg-lum', bgLum.last || (bgLumIsNight() ? 'dark' : 'light')); } catch (e0) {}
    try { bgLumNow(); } catch (e1) {}
    if (bgLum.timer) { try { clearInterval(bgLum.timer); } catch (e2) {} }
    bgLum.timer = setInterval(function () {
      try { if (document.hidden) return; bgLumNow(); } catch (e3) {}
    }, BG_LUM_MS);
    try { window.__talkBgLumOn = true; } catch (e4) {}
  }
  function bgLumStop() {
    bgLum.on = false;
    if (bgLum.timer) { try { clearInterval(bgLum.timer); } catch (e0) {} bgLum.timer = 0; }
    if (bgLum.kick) { try { clearTimeout(bgLum.kick); } catch (e1) {} bgLum.kick = 0; }
    try { root.removeAttribute('data-bg-lum'); } catch (e2) {}
    try { window.__talkBgLumOn = false; } catch (e3) {}
  }

  /* ── ③ AR 안경식 사진 판독 1화면 집중 뷰 ─────────────────────────────────── */
  var photoAr = { open: false, capOn: false, dataUrl: '', res: null, lines: [], status: 'idle', at: 0, el: null };
  window.__photoArOpen = false;
  function paPad2(n) { return (n < 10 ? '0' : '') + n; }
  function paHourNow() {
    return (typeof window.__talkFakeHour === 'number') ? window.__talkFakeHour : (new Date()).getHours();
  }
  function paIsNight() { var h = paHourNow(); return h >= 18 || h < 6; }
  function paStamp(d) {
    d = d || new Date();
    var h = (typeof window.__talkFakeHour === 'number') ? window.__talkFakeHour : d.getHours();
    return d.getFullYear() + '.' + paPad2(d.getMonth() + 1) + '.' + paPad2(d.getDate()) + ' ' + paPad2(h) + ':' + paPad2(d.getMinutes());
  }
  function paAnalysisLines(res) {
    var lines = [];
    try {
      if (res) {
        var auto = null;
        try { if (window.__talkCam && typeof window.__talkCam.camLabelAuto === 'function') auto = window.__talkCam.camLabelAuto(res); } catch (e0) {}
        if (auto && auto.text) {
          lines = String(auto.text).split(/\n+/).map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); }).filter(Boolean);
        }
      }
    } catch (e1) {}
    if (!lines.length && res) {
      var cand = [res.summary, res.answer, res.notes, res.name, res.docTitle].filter(Boolean);
      if (cand.length) lines = [String(cand[0]).replace(/\s+/g, ' ').trim()];
    }
    return lines.slice(0, 8);
  }
  function paSetRootAttr() {
    try { root.classList.toggle('photo-ar-open', !!photoAr.open); } catch (e0) {}
    try { window.__photoArOpen = !!photoAr.open; } catch (e1) {}
  }
  function paBuild() {
    if (photoAr.el) return photoAr.el;
    var el = document.createElement('div');
    el.id = 'photoAr'; el.className = 'tr-par'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '사진 판독 집중 보기');
    el.innerHTML = ''
      + '<div class="tr-par-stage"><img id="photoArImg" class="tr-par-img" alt="판독한 원본 사진" draggable="false"></div>'
      + '<div class="tr-par-cap" id="photoArCap" data-mode="day" aria-live="polite">'
      + '<div class="tr-par-cap-hd"><i class="tr-par-dot" aria-hidden="true"></i><b>판독 시각 <span id="photoArTime"></span></b></div>'
      + '<div class="tr-par-lines" id="photoArLines"></div></div>'
      + '<div class="tr-par-bot" role="group" aria-label="사진 판독 마무리">'
      + '<button type="button" class="tr-par-btn tr-par-again" id="photoArAgain" aria-label="한 장 더 찍기">📷 한 장 더 찍기</button>'
      + '<button type="button" class="tr-par-btn" id="photoArSave" aria-label="사진 판독 이미지 저장">저장</button>'
      + '<button type="button" class="tr-par-btn" id="photoArShare" aria-label="사진 판독 이미지 공유">공유</button>'
      + '<button type="button" class="tr-par-btn tr-par-close" id="photoArClose" aria-label="닫고 홈으로">✕ 닫기</button>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#photoArAgain')) { e.preventDefault(); paAgain(); return; }
      if (t.closest('#photoArSave')) { e.preventDefault(); paSave(); return; }
      if (t.closest('#photoArShare')) { e.preventDefault(); paShare(); return; }
      if (t.closest('#photoArClose')) { e.preventDefault(); closePhotoAr(false); return; }
    });
    photoAr.el = el;
    return el;
  }
  function paRenderCaption() {
    var el = photoAr.el; if (!el) return;
    var cap = el.querySelector('#photoArCap');
    var timeEl = el.querySelector('#photoArTime');
    var linesEl = el.querySelector('#photoArLines');
    if (timeEl) timeEl.textContent = paStamp(photoAr.at ? new Date(photoAr.at) : new Date());
    if (cap) cap.setAttribute('data-mode', paIsNight() ? 'night' : 'day');
    if (linesEl) {
      var src = photoAr.lines.slice();
      if (photoAr.status === 'reading') src = ['판독 중…'];
      else if (photoAr.status === 'error') src = ['판독하지 못했어요 · 다시 찍어 주세요'];
      else if (!src.length) src = ['판독 결과를 정리하고 있어요'];
      linesEl.innerHTML = src.map(function (t, i) { return '<span class="tr-par-line" style="--i:' + i + '">' + esc(t) + '</span>'; }).join('');
    }
    try {
      window.__photoAr = {
        open: !!photoAr.open, cap: !!photoAr.capOn, status: photoAr.status,
        mode: paIsNight() ? 'night' : 'day', time: timeEl ? timeEl.textContent : '',
        lines: photoAr.lines.slice(), hasImage: !!photoAr.dataUrl, at: photoAr.at
      };
    } catch (e0) {}
  }
  function openPhotoAr(dataUrl, opts) {
    opts = opts || {};
    var el = paBuild();
    var wasOpen = photoAr.open;
    photoAr.open = true;
    photoAr.capOn = true;
    photoAr.dataUrl = dataUrl || photoAr.dataUrl || '';
    photoAr.res = opts.res || null;
    photoAr.status = opts.res ? 'done' : 'reading';
    photoAr.lines = opts.res ? paAnalysisLines(opts.res) : (opts.lines || []);
    if (!wasOpen || !photoAr.at) photoAr.at = Date.now();
    var img = el.querySelector('#photoArImg');
    if (img) {
      try { if (photoAr.dataUrl && img.src !== photoAr.dataUrl) img.src = photoAr.dataUrl; } catch (e0) {}
      img.hidden = !photoAr.dataUrl;
    }
    el.hidden = false;
    var cap = el.querySelector('#photoArCap');
    if (cap) { cap.hidden = false; try { cap.classList.remove('is-off'); } catch (e1) {} }
    paRenderCaption();
    paSetRootAttr();
    try { syncHistory(); } catch (eH0) {}
    try { window.__talkPhotoArOpens = (window.__talkPhotoArOpens || 0) + 1; } catch (e2) {}
    return true;
  }
  function updatePhotoAr(res) {
    if (!photoAr.open) return false;
    photoAr.res = res || null;
    photoAr.lines = paAnalysisLines(res);
    photoAr.status = res ? 'done' : 'error';
    photoAr.at = Date.now();
    paRenderCaption();
    return true;
  }
  function failPhotoAr() {
    if (!photoAr.open) return false;
    photoAr.status = 'error';
    paRenderCaption();
    return true;
  }
  function photoArHideCap(silent) {
    if (!photoAr.open || !photoAr.capOn) return false;
    photoAr.capOn = false;
    var el = photoAr.el, cap = el ? el.querySelector('#photoArCap') : null;
    if (cap) {
      try { cap.classList.add('is-off'); } catch (e0) {}
      if (silent) cap.hidden = true;
      else setTimeout(function () { try { if (!photoAr.capOn) cap.hidden = true; } catch (e1) {} }, 260);
    }
    paRenderCaption();
    return true;
  }
  function closePhotoAr(fromBack) {
    if (!photoAr.open) return false;
    photoAr.open = false; photoAr.capOn = false; photoAr.status = 'idle'; photoAr.at = 0;
    var el = photoAr.el;
    if (el) {
      el.hidden = true;
      var img = el.querySelector('#photoArImg'); if (img) { try { img.removeAttribute('src'); } catch (e0) {} }
      var cap = el.querySelector('#photoArCap'); if (cap) cap.hidden = false;
    }
    paSetRootAttr();
    try { window.__photoAr = null; } catch (e1) {}
    try { if (state.view !== 'home') openView('home', { raw: '' }); } catch (e2) {}
    if (!fromBack) { try { syncHistory(); } catch (e3) {} }
    try { window.__talkPhotoArCloses = (window.__talkPhotoArCloses || 0) + 1; } catch (e4) {}
    return true;
  }
  function paAgain() {
    try { closePhotoAr(false); } catch (e0) {}
    try { if (window.__talkCam && typeof window.__talkCam.reshoot === 'function') window.__talkCam.reshoot(); } catch (e1) {}
    try { window.__photoArAgain = (window.__photoArAgain || 0) + 1; } catch (e2) {}
    return true;
  }
  function paWrapText(ctx, txt, maxW) {
    var out = [], cur = '';
    for (var i = 0; i < txt.length; i++) {
      var ch = txt.charAt(i);
      if (cur && ctx.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  /* 원본 사진 + 우측 상단 반투명 분석 글 합성 1장 (Canvas) — 저장·공유 공통 */
  function paCanvasCompose(cb) {
    if (!photoAr.dataUrl) { cb && cb(null); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var W = img.naturalWidth || img.width || 1280, H = img.naturalHeight || img.height || 720;
        var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, W, H);
        var lines = photoAr.lines.slice();
        if (photoAr.status === 'reading') lines = ['판독 중…'];
        else if (photoAr.status === 'error') lines = ['판독하지 못했어요 · 다시 찍어 주세요'];
        var night = paIsNight();
        var capW = Math.round(W * 0.46), padX = Math.round(W * 0.026), padY = Math.round(W * 0.022);
        var fT = Math.max(13, Math.round(W * 0.019)), fL = Math.max(15, Math.round(W * 0.024));
        var lineH = Math.round(fL * 1.38), headH = Math.round(fT * 1.72);
        var maxTx = capW - padX * 2;
        var fntT = '900 ' + fT + 'px Pretendard, "Noto Sans KR", sans-serif';
        var fntL = '800 ' + fL + 'px Pretendard, "Noto Sans KR", sans-serif';
        var tStamp = '판독 시각 ' + paStamp(photoAr.at ? new Date(photoAr.at) : new Date());
        ctx.font = fntT;
        var tl = paWrapText(ctx, tStamp, maxTx);
        var wrapped = [];
        lines.slice(0, 8).forEach(function (ln) {
          ctx.font = fntL;
          paWrapText(ctx, ln, maxTx).forEach(function (x) { wrapped.push(x); });
        });
        /* 합성 글은 최대 14줄 · 캔버스 높이 안에 들어오게 제한 */
        var maxLines = Math.max(2, Math.floor((H * 0.62 - padY * 2 - fT * 2 - fL) / lineH));
        if (wrapped.length > maxLines) wrapped = wrapped.slice(0, maxLines);
        var capH = padY + tl.length * headH + Math.round(fL * 0.45) + wrapped.length * lineH + padY;
        var x = W - capW - Math.round(W * 0.022), y = Math.round(H * 0.026);
        var rad = Math.round(W * 0.014);
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, capW, capH, rad); else ctx.rect(x, y, capW, capH);
        ctx.fillStyle = 'rgba(6,18,36,.58)'; ctx.fill();
        ctx.lineWidth = Math.max(1, Math.round(W * 0.0012)); ctx.strokeStyle = 'rgba(255,255,255,.30)'; ctx.stroke();
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = night ? '#bfe6ff' : '#ffffff';
        ctx.font = fntT;
        var yy = y + padY + fT;
        tl.forEach(function (t) { ctx.fillText(t, x + padX, yy); yy += headH; });
        yy += Math.round(fL * 0.35);
        ctx.font = fntL;
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = Math.max(2, Math.round(W * 0.003));
        wrapped.forEach(function (t) { ctx.fillText(t, x + padX, yy); yy += lineH; });
        ctx.restore();
        var url = cv.toDataURL('image/jpeg', 0.92);
        cb && cb({ url: url, w: W, h: H, night: night, lines: lines.slice(), time: tStamp, capW: capW, capH: capH, x: x, y: y });
      } catch (e) { cb && cb(null); }
    };
    img.onerror = function () { cb && cb(null); };
    img.src = photoAr.dataUrl;
  }
  function paFileName() {
    var d = new Date(), p = paPad2;
    return '렉카연대_사진판독_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.jpg';
  }
  function paDownload(out, kind) {
    var name = paFileName();
    var a = document.createElement('a'); a.href = out.url; a.download = name; a.rel = 'noopener';
    a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { try { a.parentNode && a.parentNode.removeChild(a); } catch (e0) {} }, 600);
    var rec = { kind: kind || 'save', name: name, w: out.w, h: out.h, len: out.url.length, time: out.time, lines: out.lines, night: out.night, capW: out.capW, capH: out.capH, x: out.x, y: out.y };
    try { window.__photoArLast = rec; } catch (e1) {}
    try { window.__talkPhotoArSave = rec; } catch (e2) {}
    return rec;
  }
  function paSave() {
    paCanvasCompose(function (out) { if (out) paDownload(out, 'save'); });
    return true;
  }
  function paShare() {
    paCanvasCompose(function (out) {
      if (!out) return;
      var name = paFileName();
      try {
        if (navigator.canShare && navigator.share) {
          (async function () {
            try {
              var blob = await (await fetch(out.url)).blob();
              var file = new File([blob], name, { type: 'image/jpeg' });
              if (!navigator.canShare({ files: [file] })) throw new Error('nofile');
              await navigator.share({ files: [file], title: '렉카연대 24시 사진 판독', text: out.time });
              try { window.__photoArLast = { kind: 'share-ok', name: name, w: out.w, h: out.h, time: out.time, lines: out.lines }; } catch (e1) {}
            } catch (e) {
              if (e && e.name === 'AbortError') { try { window.__photoArLast = { kind: 'share-cancel', name: name }; } catch (e2) {} return; }
              paDownload(out, 'share-fallback');   /* 공유 미지원 → 저장 폴백 */
            }
          })();
          return;
        }
      } catch (e0) {}
      paDownload(out, 'share-fallback');
    });
    return true;
  }

  /* 검증용(읽기 전용 성격의 디버그 핸들) */
  window.__talk = {
    state: state, openView: openView, handleUserText: handleUserText,
    addBubble: addBubble, showTyping: showTyping, hideTyping: hideTyping, showUserTyping: showUserTyping, hideUserTyping: hideUserTyping, setStatus: setStatus,
    filmApply: filmApply, ensureViewExpanded: ensureViewExpanded, holdViewExpanded: holdViewExpanded,
    finishTurn: finishTurn, noteActivity: noteActivity, updateAuto: updateAuto, updateRekki: updateRekki, updateGrabLabel: updateGrabLabel,
    openTalkCam: openTalkCam, matchCamTalkCmd: matchCamTalkCmd,
    openFeedback: openFeedback, closeFeedback: closeFeedback, submitFeedback: submitFeedback,
    cctvState: cctvState, parseRoute: parseRoute, runRouteFromText: runRouteFromText,
    /* v814 — 유리 자판 · 거리계산 탭 박스 · 경로 핀 팝업 · 멀티 화면 맞춤 */
    gkbOpen: gkbShow, gkbClose: gkbClose, gkbLayout: function () { return GKB.layout; }, gkbState: function () { return { on: GKB.on, layout: GKB.layout, layer: GKB.layer, native: !!GKB.native, value: gkbText() }; },
    routeHist: function () { return routeHist.slice(); }, routeApplyFee: routeApplyFee, routeHistActivate: routeHistActivate,
    mmAfterResize: mmAfterResize,
    ytState: ytState, parseYoutubeQuery: parseYoutubeQuery, runYoutubeFromText: runYoutubeFromText,
    /* v806 — 유튜브 임베드 차단 대응 · 지도 좌표/핀치 · 내 위치 좌표 안내 · 칩 필터 */
    typePhRestart: function () { try { typeState.done = {}; typePhStart(state.view); } catch (eTpR) {} },
    ytOnPlayerError: ytOnPlayerError, ytBlocked: ytBlocked, playYoutube: playYoutube, showYoutubeFallback: showYoutubeFallback,
    updateMapCoord: updateMapCoord, copyMapCoord: copyMapCoord, mapZoomStep: mapZoomStep, matchLocCoordCmd: matchLocCoordCmd,
    recState: recState,
    startRec: startRec, stopRec: stopRec, speak: speak, stopSpeak: stopSpeak,
    setContinuous: setContinuous, matchScreenCmd: matchScreenCmd, applyScreenCmd: applyScreenCmd,
    applySize: applySize,
    matchChatClearCmd: matchChatClearCmd, clearChatRoom: clearChatRoom, clearChatStorage: clearChatStorage,
    matchChatRestoreCmd: matchChatRestoreCmd, restoreChatBackup: restoreChatBackup, saveChatBackup: saveChatBackup, CHAT_UNDO_KEY: CHAT_UNDO_KEY,
    transcribe: transcribe, isSttHallucination: isSttHallucination,
    matchSlotAssignCmd: matchSlotAssignCmd, applySlotAssign: applySlotAssign, slotReplyText: slotReplyText,
    renderSlots: renderSlots, showPane: showPane, activateSlot: activateSlot, handleSwipe: handleSwipe,
    openViewFrom: openViewFrom, openFullApp: openFullApp,
    openAllMenu: openAllMenu, closeAllMenu: closeAllMenu, renderAllMenu: function () { renderGlassPanel(glass.folder == null ? 'all' : glass.folder); }, ALL_MENU: ALL_MENU,
    /* v802 — 홈 포트폴리오 무대·유리 폴더 */
    GLASS_FOLDERS: GLASS_FOLDERS, GLASS_ADMIN: GLASS_ADMIN, GLASS_META: GLASS_META, GLASS_G: GLASS_G,
    glassState: glass, openGlassPanel: openGlassPanel, closeGlassPanel: closeGlassPanel, renderGlassPanel: renderGlassPanel,
    glassTryAdmin: glassTryAdmin, runGlassItem: runGlassItem, matchGlassMenuCmd: matchGlassMenuCmd,
    setPfIdx: setPfIdx, openPfCard: openPfCard, renderPf: renderPf,
    /* v802 steering — 연관 세트 자동 세팅 · 포트폴리오 모서리 겹침(peek) */
    autoPairStack: autoPairStack, VIEW_PAIR: VIEW_PAIR, renderPeeks: renderPeeks, PEEK_STYLE: PEEK_STYLE,
    /* v813c — 채팅창 투명 모드 [투명] 토글 */
    applyChatTrans: applyChatTrans, toggleChatTrans: toggleChatTrans, isChatTrans: isChatTrans,
    CHAT_TRANS_KEY: CHAT_TRANS_KEY,
    /* v801q */
    stackNeighbors: stackNeighbors, resolveLeftKey: resolveLeftKey, resolveRightKey: resolveRightKey,
    closeCardByKey: closeCardByKey, applyCardClose: applyCardClose, closeReplyText: closeReplyText,
    matchCardCloseCmd: matchCardCloseCmd, matchPullCenterCmd: matchPullCenterCmd, applyPullCenter: applyPullCenter,
    pullReplyText: pullReplyText, matchCycleCmd: matchCycleCmd, applyCycle: applyCycle, cycleReplyText: cycleReplyText,
    ringStep: ringStep, matchStopMusicCmd: matchStopMusicCmd, stopMusic: stopMusic,
    isMusicPlaying: isMusicPlaying, exitShush: exitShush, showShushCaption: showShushCaption,
    setVol: setVol, setMuted: setMuted, toggleVoiceForce: toggleVoiceForce, applyVolume: applyVolume,
    MARQUEE: null, runMarqueeAction: runMarqueeAction, mq: mq,
    matchPhoneActionCmd: matchPhoneActionCmd, applyPhoneAction: applyPhoneAction, phoneDigitsOf: phoneDigitsOf,
    phoneIncomplete: phoneIncomplete, phonePartialFormat: phonePartialFormat,
    startLivePreview: startLivePreview, stopLivePreview: stopLivePreview, showLivePreview: showLivePreview,
    parseNaverQuery: parseNaverQuery, setSearchPanel: setSearchPanel, scrollBottom: scrollBottom,
    parseAdminCmd: matchAdminCmd, matchAdminCmd: matchAdminCmd, ADMIN_MENU: ADMIN_MENU, ADMIN_PASS: ADMIN_PASS,
    unlockAdmin: unlockAdmin, lockAdmin: lockAdmin, adminTotal: adminTotal,
    matchYtListCmd: matchYtListCmd, applyYtListCmd: applyYtListCmd,
    matchYoutubePlayCmd: matchYoutubePlayCmd, isYoutubeInViewCmd: isYoutubeInViewCmd,
    matchChatFontCmd: matchChatFontCmd, applyChatFontCmd: applyChatFontCmd, applyChatScale: applyChatScale,
    chatFontReplyText: chatFontReplyText, clampChatScale: clampChatScale,
    ensureViewExpanded: ensureViewExpanded, holdViewExpanded: holdViewExpanded, VIEW_HOLD_MS: VIEW_HOLD_MS,
    CHAT_SCALE_MIN: CHAT_SCALE_MIN, CHAT_SCALE_MAX: CHAT_SCALE_MAX, CHAT_SCALE_KEY: CHAT_SCALE_KEY,
    /* v803 — 도로 CCTV 1+5 확대 · 뒤로가기 히스토리 */
    hal: hal, syncHistory: syncHistory, toggleCctvFocus: toggleCctvFocus, setCctvFocusUI: setCctvFocusUI,
    startCctvStream: startCctvStream,
    /* v804 — 포트폴리오 전메뉴·★즐겨찾기·배경효과·멀티모니터·전국관제지도·전화번호 보호 */
    PF_ITEMS: PF_ITEMS, PF_INDEX: PF_INDEX, PF_ORDER: PF_ORDER, FAV_KEY: FAV_KEY,
    /* v813b — 부채꼴 홈 캐러셀(정중앙 레키 AI 60초 · 왼쪽 출동·서류 · 오른쪽 이동·휴식 · 기존 16카드) */
    HOME_SET_CARDS: HOME_SET_CARDS, PF_DECK_ITEMS: PF_DECK_ITEMS, PF_DECK_ORDER: PF_DECK_ORDER, PF_DECK_INDEX: PF_DECK_INDEX,
    loadPfFavs: loadPfFavs, togglePfFav: togglePfFav, isPfFav: isPfFav, syncPfFavs: syncPfFavs,
    getPfFavs: function () { return pfFavs.slice(); }, favGridHtml: favGridHtml,
    matchBgFxCmd: matchBgFxCmd, applyBgFxCmd: applyBgFxCmd, bgFx: bgFx, bgFxRender: bgFxRender, bgFxSeason: bgFxSeason, bgFxIsXmas: bgFxIsXmas,
    matchMultiCmd: matchMultiCmd, applyMultiCmd: applyMultiCmd, openMulti: openMulti, multiReplyText: multiReplyText,
    matchShowAllCtxCmd: matchShowAllCtxCmd, rangeSpeakText: rangeSpeakText, rangeHourKo: rangeHourKo,
    quoteSurchargeLine: quoteSurchargeLine, quoteSeoulNow: quoteSeoulNow, icNormKey: icNormKey, IC_FIX: IC_FIX,
    matchSituationMonitorCmd: matchSituationMonitorCmd, applySituationMonitorCmd: applySituationMonitorCmd,
    matchCctvDirectCmd: matchCctvDirectCmd, applyCctvDirectCmd: applyCctvDirectCmd,
    mm: mm, mmRender: mmRender, mmSwapTiles: mmSwapTiles, mmPauseAll: mmPauseAll, mmResumeVisible: mmResumeVisible, mmPlaying: mmPlaying,
    matchNationwideCmd: matchNationwideCmd, openNationwideMap: openNationwideMap, drawNationwideMap: drawNationwideMap,
    matchVolumeCmd: matchVolumeCmd, applyVolumeCmd: applyVolumeCmd, VOL_STEPS: VOL_STEPS, volumeStepDown: volumeStepDown, volumeStepUp: volumeStepUp,
    recAudioConstraints: recAudioConstraints, releaseKeptMic: releaseKeptMic, micStreamLive: micStreamLive,
    mediaSnapshot: mediaSnapshot, mediaRestore: mediaRestore,
    setUserTypingText: setUserTypingText, showRecListening: showRecListening,
    /* v805 — 60초 v2 쌍·사용 설명서 5장·타자기 안내·탭별 바로 검색·라이브 지도·다국어 토글 */
    GUIDE_CARDS: GUIDE_CARDS, openGuide: openGuide, closeGuide: closeGuide, guideIsOpen: guideIsOpen, guideActionByKey: guideActionByKey,
    matchReelCmd: matchReelCmd, openReelAd: openReelAd, closeReelAd: closeReelAd,
    VIEW_GUIDE: VIEW_GUIDE, applyViewGuide: applyViewGuide, parseRouteLoose: parseRouteLoose,
    drawBaseMap: drawBaseMap, showRouteBaseMap: showRouteBaseMap, showRouteLocBanner: showRouteLocBanner,
    matchLangCmd: matchLangCmd, setLangAuto: setLangAuto,
    handleViewQuickInput: handleViewQuickInput, typeState: typeState,
    openDirectAction: openDirectAction, openConsentPanel: openConsentPanel, openFeeCalcPanel: openFeeCalcPanel,
    openQuickSheet: openQuickSheet, closeQuickPanels: closeQuickPanels, quickPanelIsOpen: quickPanelIsOpen,
    consentCanvasDraw: consentCanvasDraw, consentPngOpen: consentPngOpen, feeCalcRead: feeCalcRead, qdAction: qdAction,
    /* v806 — 3장 컬러 서류 원스톱 세트(구난동의서 ↔ 표준 요금표 ↔ 표준요금 계산서) */
    openDocSet: openDocSet, dsSync: dsSync, dsCalc: dsCalc, dsTowFor: dsTowFor, dsSelectCell: dsSelectCell, dsSelectSeg: dsSelectSeg,
    dsStepKm: dsStepKm, dsSetKm: dsSetKm, dsToggleItem: dsToggleItem, dsQtyStep: dsQtyStep, dsToggleSur: dsToggleSur, dsAddExtra: dsAddExtra,
    dsDelExtra: dsDelExtra, dsSetReceipt: dsSetReceipt, dsSetField: dsSetField, dsSetPage: dsSetPage, dsSetFeeTab: dsSetFeeTab,
    dsToggleSound: dsToggleSound, dsAttachInfo: dsAttachInfo, dsFitAll: dsFitAll, dsPreview: dsPreview, dsSavePng: dsSavePng,
    dsSavePdf: dsSavePdf, dsShare: dsShare, dsConsentCanvas: dsConsentCanvas, dsInvoiceCanvasPage1: dsInvoiceCanvasPage1,
    dsInvoiceCanvasAttach: dsInvoiceCanvasAttach, dsRenderCanvases: dsRenderCanvases, dsInvoiceRows: dsInvoiceRows,
    dsSummaryLines: dsSummaryLines, matchDocSetCmd: matchDocSetCmd, applyDocSetCmd: applyDocSetCmd, dsFileBase: dsFileBase, dsInvoiceDry: dsInvoiceDry, dsFooterCheck: dsFooterCheck,
    DS_BODY_CHIPS: DS_BODY_CHIPS, openFolderArc: openFolderArc, closeFolderArc: closeFolderArc, glassGoTab: glassGoTab, mmGoPage: mmGoPage, MM_PAGES: MM_PAGES,
    /* v807f — 뒤로가기 · 큰 서명 패드 모달 · 미리보기 핀치 줌 · 홈 컴팩트 바 */
    dsBack: dsBack, dsOpenSigModal: dsOpenSigModal, dsCloseSigModal: dsCloseSigModal, dsSigModalIsOpen: dsSigModalIsOpen,
    /* v807h — 작성 화면 전면 개방(100% 가로 폭 · 14~16px 입력·서명 · 핀치 줌 100~400% · 더블탭) */
    dsOpenFull: dsOpenFull, dsCloseFull: dsCloseFull, dsFullIsOpen: dsFullIsOpen, dsFullZoomReset: dsFullZoomReset, dsFullZoomAt: dsFullZoomAt,
    dsFullZoomUi: dsFullZoomUi, dsFitLaw3: dsFitLaw3, dsLawLines: dsLawLines, dsRenderSums: dsRenderSums,
    dsAutoState: function () { return { active: dsAuto.active, h: Math.round(appPane.getBoundingClientRect().height), max: dragMaxPx(), prev: dsAuto.prev }; },
    dsAutoExpand: dsAutoExpand, dsAutoRestore: dsAutoRestore, dsAutoMax: dsAutoMax,
    dsFullZoomState: function () { var z = dsf.zoom; return { scale: z.scale, tx: z.tx, ty: z.ty, pinch: !!z.pinch, drag: !!z.drag }; },
    dsSigPadClear: dsSigPadClear, dsSigPadDone: dsSigPadDone, dsUpdateSignUI: dsUpdateSignUI, dsClearSign: dsClearSign,
    dsPrevZoomReset: dsPrevZoomReset, dsPrevZoomAt: dsPrevZoomAt, dsPrevZoomUi: dsPrevZoomUi, dsPrevZoomState: function () { return { scale: pvz.scale, tx: pvz.tx, ty: pvz.ty, pinch: !!pvz.pinch, drag: !!pvz.drag }; },
    updateHomeMini: updateHomeMini,
    DS_TOW: DS_TOW, DS_KMS: DS_KMS, DS_TOW_INC: DS_TOW_INC, DS_CRANE: DS_CRANE, DS_CRANE_OT: DS_CRANE_OT, DS_WINCH: DS_WINCH,
    DS_DOLLY: DS_DOLLY, DS_BODY: DS_BODY, DS_STORE: DS_STORE, DS_SURS: DS_SURS, DS_SEGS: DS_SEGS, dsState: ds,
    SID: SID,
    /* v807 — 3단 공통 프레임 · 옆 칸 즉시 실행 · 키보드 집중 · 촬영 폴더 · 5묶음 지연 로딩 · 2단계 등록 */
    setMode: setMode, setMiniMode: setMiniMode, restoreDefaultFrame: restoreDefaultFrame, expandFrameMax: expandFrameMax,
    toggleMiniPlay: toggleMiniPlay, updateMiniInfo: updateMiniInfo, syncMiniFrame: syncMiniFrame, syncVolBar: syncVolBar,
    detectKbMode: detectKbMode, applyKbOpen: applyKbOpen,
    mountSideView: mountSideView, unmountSideView: unmountSideView, renderSlotPane: renderSlotPane, runSideView: runSideView,
    addCamReshoot: addCamReshoot,
    PHOTO_FOLDER_KEY: PHOTO_FOLDER_KEY, PHOTO_FOLDER_TTL: PHOTO_FOLDER_TTL, PHOTO_FOLDER_RECENT: PHOTO_FOLDER_RECENT,
    photoFolders: function () { return photoFolders; }, pfLoad: pfLoad, pfSave: pfSave, pfPurge: pfPurge, pfKey4: pfKey4,
    recordPhotoFolder: recordPhotoFolder, mergePhotoFolders: mergePhotoFolders, movePhotoItem: movePhotoItem,
    openPhotoFolders: openPhotoFolders, closePhotoFolders: closePhotoFolders, renderPhotoFolders: renderPhotoFolders,
    quoteFromFolder: quoteFromFolder, matchPhotoFolderCmd: matchPhotoFolderCmd, applyPhotoFolderCmd: applyPhotoFolderCmd,
    regLoad: regLoad, regSubmit: regSubmit, regApprove: regApprove, regReject: regReject, openRegPanel: openRegPanel, closeRegPanel: closeRegPanel,
    REG_PENDING_KEY: REG_PENDING_KEY, REG_APPROVED_KEY: REG_APPROVED_KEY,
    TALK_BUNDLES: TALK_BUNDLES, openTalkBundle: openTalkBundle, talkBundleIsLoaded: talkBundleIsLoaded, talkBundleLoadPromise: talkBundleLoadPromise,
    matchMusicPlayVerb: matchMusicPlayVerb,
    matchQuoteEstimateCmd: matchQuoteEstimateCmd, quoteEstimateReply: quoteEstimateReply, feeAmountFor: feeAmountFor,
    fixPlaceNames: fixPlaceNames, matchRouteMapCmd: matchRouteMapCmd,
    matchDocSetOpenCmd: matchDocSetOpenCmd, showOverSixNotice: showOverSixNotice, hideOverSixNotice: hideOverSixNotice, OVER_SIX_NOTICE: OVER_SIX_NOTICE,
    /* v807c — 홍보 영상 자동 비율 · 스피커 파장 자동 숨김 볼륨 · 지도 타일 겹침 · 서류 근거 법령 */
    syncReelAspect: syncReelAspect, sampleReelColors: sampleReelColors, setVolOpen: setVolOpen, touchVolAuto: touchVolAuto,
    volAllowedView: volAllowedView, VOL_AUTO_HIDE_MS: VOL_AUTO_HIDE_MS, dragMaxFrac: dragMaxFrac, mapTileHtml: mapTileHtml,
    DS_LAW_FEE: DS_LAW_FEE, DS_LAW_CONSENT: DS_LAW_CONSENT, DS_BIZ_EG_LINE: DS_BIZ_EG_LINE, DS_BIZ_EG_ADDR: DS_BIZ_EG_ADDR, QD_BIZ: QD_BIZ,
    QD_CONSENT_TEXT: QD_CONSENT_TEXT, QD_CONSENT_NOTE: QD_CONSENT_NOTE,
    dsOverWarnInfo: dsOverWarnInfo, dsUpdateOverWarn: dsUpdateOverWarn, dsWarnVoice: dsWarnVoice,
    /* v807d — 공식 11쪽 표준계산서 · 안전조치비 · 고장 부위 카메라 버튼 */
    dsInvWeight: dsInvWeight, dsInvExtrasDetail: dsInvExtrasDetail, dsInvOpt: dsInvOpt,
    matchFaultReply: matchFaultReply, openFaultCam: openFaultCam, FAULT_CAM_SAFETY: FAULT_CAM_SAFETY, FAULT_CAM_GUIDE: FAULT_CAM_GUIDE,
    /* v807g — 레키와 일상대화 무대 · 양방 대화 막힘 유도 · 문서 스캔 모니터 안 가둠 */
    isOwnerAdmin: isOwnerAdmin, mainAppBlockedNotice: mainAppBlockedNotice,
    syncDaily: syncDaily, dailyMotion: dailyMotion,
    voiceFallback: voiceFallback, vfbHide: vfbHide, VOICE_FALLBACK_TXT: VOICE_FALLBACK_TXT, VOICE_STALL_MS: VOICE_STALL_MS,
    QUICK_SOON_TXT: QUICK_SOON_TXT, openDocScanView: openDocScanView, closeDocScan: closeDocScan, docscanIsOpen: docscanIsOpen,
    /* v807i — 3분할 손잡이 · TTS 금액 읽기 · 경유/경로 화면/CCTV 설치 지역 지도 핀 · 날씨 */
    applyGrabZone: applyGrabZone, koreanMoneyText: koreanMoneyText,
    /* v808 — 타건음 토글 · 순환 인사 · 반원 아크 · 확장 상한 */
    matchTypeSoundCmd: matchTypeSoundCmd, applyTypeSoundCmd: applyTypeSoundCmd, setTypeSnd: setTypeSnd, typeSnd: typeSnd, typeSndLoad: typeSndLoad, keyClickSound: keyClickSound, applyIntent: applyIntent, applyLocalOnly: applyLocalOnly,
    GREET_LINES: GREET_LINES, GREET_MS: GREET_MS, stopGreetingRotate: stopGreetingRotate,
    syncDockMetrics: syncDockMetrics, dragMaxPx: dragMaxPx, syncDeepClass: syncDeepClass,
    voiceYtDuck: voiceYtDuck, ytIsActive: ytIsActive, talkLogTurn: talkLogTurn, vfbState: vfbState, foldForChat: foldForChat, vfbWatchArm: vfbWatchArm, vfbWatchClear: vfbWatchClear, isMusicPlaying: isMusicPlaying,
    matchViaCmd: matchViaCmd, routeContextRoute: routeContextRoute, matchCctvMapCmd: matchCctvMapCmd, openCctvMapPins: openCctvMapPins, drawCctvPinsMap: drawCctvPinsMap,
    matchWeatherCmd: matchWeatherCmd, fetchWeather807i: fetchWeather807i, buildWeatherReply807i: buildWeatherReply807i,
    hasReelSoundBtn: function () { try { var b = document.getElementById('reelSoundOn'); return !!(b && !b.hidden); } catch (e0) { return false; } },
    /* v809 — 정품 5종 직통 연결 · 음악 세로 막대 · 사진 반투명 띠 · 지도 핀치/줌 · 말귀 #484~486 · TTS 1599-4984 */
    phoneSpeakText: phoneSpeakText, fixTalkTypos: fixTalkTypos, logActText: logActText,
    matchBackViewCmd: matchBackViewCmd, matchYoutubeBackCmd: matchYoutubeBackCmd, matchDirectModuleCmd: matchDirectModuleCmd, goBackView: goBackView, extCloseTop: extCloseTop,
    extCloseAll: extCloseAll, extState: function () { return (talkExt || []).map(function (x) { return x.id; }); },
    openPublicBoard: openPublicBoard, openGenuineCctv: openGenuineCctv, openOnelink: openOnelink,
    syncMusicBar: syncMusicBar, toggleMusicBarPlay: toggleMusicBarPlay, closeMusicBar: closeMusicBar,
    setPhotoAnswer: setPhotoAnswer, togglePhotoNote: togglePhotoNote,
    mapZoomStep: mapZoomStep, mapPanPx: mapPanPx, mapCurZoom: mapCurZoom, mapCurCenter: mapCurCenter,
    talkBundleOpenNow: talkBundleOpenNow,
    /* v810 — 상단 [↻] 새로고침 · 하이브리드 음성(음악 잠금·빈 인식 2회 종료·듣고 있어요 가드·유튜브 복구) · SSE 스트리밍 */
    hardRefreshNow: hardRefreshNow, refreshDisarm: refreshDisarm, aiChatFetch: aiChatFetch, setTypingPreview: setTypingPreview,
    streamSupported: streamSupported, mediaPlayingForVoice: mediaPlayingForVoice, contEmptyFail: contEmptyFail,
    lockContinuousForMedia: lockContinuousForMedia, unlockContinuousIfMediaStopped: unlockContinuousIfMediaStopped,
    voiceYtResume: voiceYtResume, armListenGuard: armListenGuard, clearListenGuard: clearListenGuard,
    startSrOnlyFallback: startSrOnlyFallback, LISTEN_GUARD_MS: LISTEN_GUARD_MS, CONT_MAX_SILENT: CONT_MAX_SILENT,
    /* v811 — 유튜브 2분할 · 숏폼 직통 말귀 · VAD/0원 무료 음성 모드 · 멀티 썸네일 우선 · 바로출동 */
    ytSplitSet: ytSplitSet, ytSplitActivate: ytSplitActivate, ytSplitSyncUI: ytSplitSyncUI,
    matchShortsCmd: matchShortsCmd, zeroModeRule: zeroModeRule, finishZeroRule: finishZeroRule,
    enterZeroCost: enterZeroCost, exitZeroCost: exitZeroCost, zeroModeLoad: zeroModeLoad, ZERO_TXT: ZERO_TXT,
    fetchJSONSt: fetchJSONSt, isQuotaFailure: isQuotaFailure,
    mmGoLive: mmGoLive, mmReleaseLive: mmReleaseLive, mmTrimLive: mmTrimLive, mmUpdateState: mmUpdateState,
    openGoNow: openGoNow, closeGoNow: closeGoNow, matchGoNowCmd: matchGoNowCmd, goNowSubmit: goNowSubmit,
    goNowState: goNowState, GO_NOW_SMS: '01087534982', GO_NOW_TEL: '1599-4984',
    /* v812 — 캐릭터 'blue' 라이브 모션 슬롯 · 말풍선 파장 통합 · 전체 확장 */
    RK_CHARACTERS: RK_CHARACTERS, setCharacterState: setCharacterState, syncBlueChar: syncBlueChar,
    /* v813 — 뷔페집 원터치 세트 4종 · 4갈래 가입 · 단축번호/.vcf · 피드백 키보드 안전 · 지도 뒤로가기 */
    runHomeSet: runHomeSet, signupOpen: openSignup, signupClose: closeSignup, speedDialOpen: openSpeedDial, speedDialClose: closeSpeedDial,
    speedDialIsOpen: speedDialIsOpen, syncFbKb: syncFbKb, syncHistory: syncHistory,
    charState: function () { return window.__talkChar || null; }, attachBubbleEq: attachBubbleEq, refreshEqBars: refreshEqBars,
    /* v813b — HUD 반투명 반사 글씨 자막 · kb-open 1줄 미니 필름 바 */
    hudLayout: hudLayout, hudShow: hudShow, hudInput: hudInput, hudAnswer: hudAnswer, hudAnswerDone: hudAnswerDone, hudHide: hudHide, HUD_FADE_MS: HUD_FADE_MS,
    syncMiniFilm: syncMiniFilm, syncKbFilm: syncKbFilm, filmCloseView: filmCloseView,
    /* v814b — AR 사진 판독 집중 뷰 · 배경 밝기 연동 글씨색 · 세로 볼륨 게이지 */
    openPhotoAr: openPhotoAr, updatePhotoAr: updatePhotoAr, failPhotoAr: failPhotoAr, closePhotoAr: closePhotoAr,
    refreshPhotoAr: paRenderCaption, photoArHideCap: photoArHideCap, photoArSave: paSave, photoArShare: paShare, photoArAgain: paAgain,
    photoArCompose: paCanvasCompose, photoArState: function () { return { open: !!photoAr.open, cap: !!photoAr.capOn, status: photoAr.status, lines: photoAr.lines.slice(), at: photoAr.at, night: paIsNight() }; },
    bgLumNow: bgLumNow, bgLumSample: bgLumSample, bgLumEl: bgLumEl, bgLumStart: bgLumStart, bgLumStop: bgLumStop, BG_LUM_MS: BG_LUM_MS,
    bgLumState: function () { return { level: bgLum.last, lum: Math.round(bgLum.lum * 100) / 100, src: bgLum.src, on: bgLum.on, ms: BG_LUM_MS, timer: !!bgLum.timer }; },
    initMusicGauge: initMusicGauge, gkbRefresh: function () { try { gkbCaretSync(); } catch (e0) {} return true; }, gkbCaretSync: gkbCaretSync
  };

  init();
})();
