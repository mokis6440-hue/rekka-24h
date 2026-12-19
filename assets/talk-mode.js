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
  var rekkiBadge = $('#rekkiBadge');
  var rekkiVids = $$('#rekkiBadge video.tr-rv');
  var rekkiStatus = $('#rekkiStatus');
  var textInput = $('#textInput');
  var micBtn = $('#micBtn');
  var micLabel = $('#micLabel');
  var icoMic = $('#icoMic'), icoStop = $('#icoStop'), icoSend = $('#icoSend');
  var sendBtn = $('#sendBtn');   /* v802 — 입력칸 오른쪽 작은 [보내기] */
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
  var ytEmpty = $('#ytEmpty'), ytList = $('#ytList'), ytFallback = $('#ytFallback'), ytFallbackLink = $('#ytFallbackLink'), ytPlayerWrap = $('#ytPlayerWrap');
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
  var shushCap = $('#shushCap'), shushCapText = $('#shushCapText'), shushBadge = $('#shushBadge');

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

  /* ── state ────────────────────────────────────────────────────────────── */
  var state = {
    mode: 'fresh', pin: false, view: 'home', started: false, langAuto: false, naverKw: '', baseMap: null,
    rec: false, thinking: false, speaking: false, busy: false,
    lastActivity: 0, turns: 0, history: [],
    touchUntil: 0, route: null, pendingImage: null,
    speakSeq: 0, recStart: 0,
    continuous: false, contSilent: 0, contTimer: 0,   /* v801m — 연속 대화(핸즈프리) */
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
    adminUnlocked: false,                            /* v801r — 관리자(4984) 탭 잠금 해제(이 화면 세션) */
    chatScale: 1,                                    /* v801s — 채팅방 말풍선 글씨 배율(0.8~1.5) */
    viewHold: 0,                                     /* v801y — 새 화면·새 영상을 열어 펼친 뒤, 자동 말림이 잠깐 덮지 않게 잡아 두는 시각 */
    pfIdx: 2                                         /* v803fix — 홈 포트폴리오 5장 입체 커버플로우 가운데 카드(0 CCTV · 1 TV·숏폼 · 2 레키 AI · 3 경로·지도 · 4 요금표·서류) */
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
  var filmBaseH = 0, filmAnimUntil = 0, filmRO = null, filmRaf = 0;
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
    filmAnimUntil = Date.now() + 560;   /* 높이 전환(.46s) 동안에는 기준 높이를 중간값으로 잡지 않는다 */
    try { filmApply(); filmFollow(560); } catch (eFm0) {}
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
    if (state.mode === 'fresh') {
      root.classList.remove('tr-film-shrink');
      root.style.removeProperty('--film-h');
      root.style.removeProperty('--film-s');
      try { window.__talkFilm = { base: filmBaseH || h, h: h, s: 1, shrink: false, fresh: true }; } catch (eFf) {}
      try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eFf2) {}
      return;
    }
    var sizeAttr = root.getAttribute('data-size') || '';
    var standard = (state.mode === 'expanded' && !state.sizeLock && !state.pin && (!sizeAttr || sizeAttr === 'normal'));
    var now = Date.now();
    if (standard) {
      /* 펼친 상태의 뷰 영역 높이가 표준 규격 프레임(유튜브 실행 때와 동일) */
      if (!filmBaseH) filmBaseH = h;
      else if (now > filmAnimUntil) filmBaseH = h;     /* 안정된 펼침 = 표준 프레임 실측값 */
      else if (h > filmBaseH) filmBaseH = h;            /* 펼쳐지는 중에는 커지는 최종값 쪽으로 */
    }
    if (!filmBaseH) filmBaseH = h;
    var base = filmBaseH;
    var s = Math.min(1, h / base);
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
    try { if (window.__talkCam && window.__talkCam.syncPipBox) window.__talkCam.syncPipBox(); } catch (eFc) {}
  }
  try {
    if (window.ResizeObserver && viewsHost) {
      filmRO = new ResizeObserver(function () { filmApply(); });
      filmRO.observe(viewsHost);
    }
  } catch (eFRO) {}
  window.addEventListener('resize', function () { filmApply(); });
  window.addEventListener('orientationchange', function () { setTimeout(filmApply, 360); });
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
    if (state.sizeLock || state.pin || drag) return;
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
    if (state.sizeLock) {
      grabLabel.textContent = SIZE_LABEL[state.sizeLock] || '말로 크기 조절';
    } else if (state.pin) {
      grabLabel.textContent = '고정됨 · 톡하면 자동 말림';
    } else {
      grabLabel.textContent = state.mode === 'collapsed' ? '자동 말림 · 잠시 뒤 내려와요' : '자동 말림';
    }
  }

  var drag = null;
  function dragMoveH(clientY) {
    var r = root.getBoundingClientRect();
    var total = root.clientHeight || window.innerHeight;
    var h = Math.max(total * 0.18, Math.min(total * 0.80, clientY - r.top));
    appPane.style.height = (h / total * 100).toFixed(2) + '%';
  }
  grabber.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    drag = { y0: e.clientY, moved: false, pointerId: e.pointerId };
    try { grabber.setPointerCapture(e.pointerId); } catch (e0) {}
    e.preventDefault();
  });
  grabber.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.clientY - drag.y0) > 6) {
      drag.moved = true;
      /* 말로 잠근 크기에서 손으로 끌면 그 크기 잠금은 풀고 손이 잡은 높이를 따른다 */
      if (state.sizeLock) { state.sizeLock = ''; root.setAttribute('data-size', ''); }
      root.classList.add('is-dragging');
    }
    if (!drag.moved) return;
    dragMoveH(e.clientY);
  });
  function endDrag(e) {
    if (!drag) return;
    var moved = drag.moved;
    try { grabber.releasePointerCapture(drag.pointerId); } catch (e0) {}
    drag = null;
    root.classList.remove('is-dragging');
    if (moved) {
      /* 드래그로 높이를 잡으면 수동 고정 */
      state.pin = true; root.setAttribute('data-pin', '1');
      noteActivity();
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
  grabber.addEventListener('pointerup', endDrag);
  grabber.addEventListener('pointercancel', endDrag);
  grabber.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    var total = root.clientHeight || window.innerHeight;
    var cur = appPane.getBoundingClientRect().height;
    var h = Math.max(total * 0.18, Math.min(total * 0.80, cur + (e.key === 'ArrowDown' ? 24 : -24)));
    appPane.style.height = (h / total * 100).toFixed(2) + '%';
    state.pin = true; root.setAttribute('data-pin', '1'); updateGrabLabel();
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
  }
  function updateRekki() {
    var palm = state.speaking || Date.now() < state.touchUntil;
    rekkiBadge.classList.toggle('is-palm', !!palm);
    rekkiBadge.setAttribute('aria-pressed', palm ? 'true' : 'false');
    /* v804 (steering) — 큰 레키 원(144px) 확장 상태를 머리줄에 알려 상태줄 “레키가 …” 잘림을 막는다(2줄 정리) */
    try { chatPane.classList.toggle('is-palm', !!palm); } catch (ePalm) {}
    /* 입뻥긋 모션 — 레키가 말할 때 speaking · 생각/로딩 중 thinking · 그 외(대기·듣기) idle */
    setRekkiMotion(state.speaking ? 'speaking' : state.thinking ? 'thinking' : 'idle');
  }
  rekkiBadge.addEventListener('click', function () {
    state.touchUntil = Date.now() + 3000;
    noteActivity(); updateRekki(); updateAuto();
    try { rekkiBadge.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); } catch (e) {}
    setTimeout(updateRekki, 3100);
  });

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
    if (!viewEls[name]) return;
    var t0 = nowMs();
    var changed = state.view !== name;
    /* v801y — 새 화면을 열거나 새 유튜브 영상을 틀면 위 화면을 기본 높이로 펼친다(자동 말림 29% 해소) */
    if (changed || opts.query != null) ensureViewExpanded('open:' + name);
    var raw = opts.raw || '';
    if (changed) {
      if (name !== 'cctv' && cctvState.focus >= 0) setCctvFocusUI(-1);   /* v803 — 다른 화면으로 가면 1칸 확대 해제 */
      if (typeof closeGlassPanel === 'function') closeGlassPanel(true);   /* v802 — 다른 화면으로 넘어가면 유리 폴더 팝오버는 닫는다 */
      Object.keys(viewEls).forEach(function (k) { viewEls[k].classList.toggle('is-on', k === name); });
      chips.forEach(function (c) {
        var on = c.getAttribute('data-view') === name;
        c.classList.toggle('on', on);
        c.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      state.view = name;
      root.setAttribute('data-view', name);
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
      else { cancelLoading(); showRouteBaseMap(); }   /* v805 — 빈 회색 칸 대신 즉시 라이브 지도(위치 중심) */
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
    } else if (name === 'main') ensureMainFrame(raw);
    else if (name === 'multi') {
      /* v804 — 멀티 모니터 화면 진입: 아직 배치가 없으면 기본 4분할(혼합 추천 배치)로 */
      if (!mm.layout.length) { mm.n = 4; mm.layout = (MM_PRESET[4] || ['route', 'cctv', 'youtube', 'fee']).slice(); mm.audio = mmDefaultAudio(mm.layout); }
      try { mmRender(); } catch (eMmO) {}
    }
    else cancelLoading();

    var ms = Math.round((nowMs() - t0) * 10) / 10;
    window.__talkLastSwitchMs = ms;
    syncHistory();   /* v803 — 화면 진입을 히스토리에 쌓아 뒤로가기로 1단계씩 복귀 */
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
  function ensureMainFrame(raw) {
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
    });
  });
  $('#homeBtn').addEventListener('click', function () { openView('home'); });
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

  function fetchCctvDoc(force) {
    if (cctvState.doc && !force) return Promise.resolve(cctvState.doc);
    if (cctvState.loading && cctvState.loadingP) return cctvState.loadingP;
    cctvState.loading = true;
    var p = getPos().then(function (pos) {
      cctvState.pos = pos;
      var url = W + '/api/cctv?lat=' + pos.lat.toFixed(5) + '&lng=' + pos.lng.toFixed(5) + '&radiusKm=15&limit=12';
      return fetchJSON(url, { method: 'GET' }, 18000);
    }).then(function (j) {
      cctvState.loading = false; cctvState.loadingP = null;
      cctvState.doc = (j && j.ok) ? j : { ok: false, items: [] };
      return cctvState.doc;
    }).catch(function () {
      cctvState.loading = false; cctvState.loadingP = null;
      return cctvState.doc || { ok: false, items: [] };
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
    if (cctvState.rendered) { cancelLoading(); resumeVideos(); if (opts && opts.refresh) refreshCctv(opts.raw); return; }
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
  cctvRefresh.addEventListener('click', function (e) { e.stopPropagation(); refreshCctv(''); });

  /* ══ 5. 경로 지도 (Nominatim + OSRM + OSM 타일 직접 그리기) ═══════════ */
  function parseRoute(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    /* STT 오인식 보정: 명송/메송 → 매송 */
    s = s.replace(/명송\s*아이씨|명송\s*IC/gi, '매송IC').replace(/메송\s*아이씨|메송\s*IC/gi, '매송IC');
    s = s.replace(/\s*(경로|안내해\s*줘|안내해|알려\s*줘|찾아\s*줘|보여\s*줘|열어\s*줘)$/g, '').trim();
    var from = '', to = '';
    var m = s.match(/(.+?)\s*(?:에서|부터)\s*(?:경유\s*.+?\s*)?(.+?)\s*까지/);
    if (m) { from = m[1]; to = m[2]; }
    else {
      var m2 = s.match(/(.+?)\s*까지\s*(?:가는\s*길|경로|거리|얼마나|몇\s*킬로|몇\s*k?m|요금)/i);
      if (m2) { from = '현재 위치'; to = m2[1]; }
    }
    if (!to) return null;
    from = from.replace(/^(레키야|레키|야)\s*/, '').trim();
    to = to.replace(/^(레키야|레키|야)\s*/, '').trim();
    return { from: from || '현재 위치', to: to };
  }

  function fetchNominatim(qq) {
    var u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=ko&countrycodes=kr&q=' + encodeURIComponent(qq);
    return fetch(u, { headers: { 'Accept': 'application/json' } }).then(function (r) {
      if (!r.ok) return null;
      return r.json();
    }).then(function (arr) {
      if (arr && arr.length) {
        var b = arr[0];
        var nm = String(b.display_name || qq).split(',')[0].trim().replace(/\s*하차전용$/, '');
        return { lat: parseFloat(b.lat), lng: parseFloat(b.lon), name: nm || qq };
      }
      return null;
    }).catch(function () { return null; });
  }
  function geocodePlace(q) {
    var clean = String(q || '').replace(/\s+/g, ' ').trim();
    if (!clean) return Promise.resolve(null);
    if (/^(현재\s*위치|내\s*위치|여기|현위치)$/.test(clean)) {
      return getPos().then(function (p) { return { lat: p.lat, lng: p.lng, name: '현재 위치' }; });
    }
    var tries = [clean, clean.replace(/\s*(?:IC|나들목|톨게이트)\s*/ig, ' ').trim(), clean + ' 대한민국'];
    var uniq = tries.filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    var chain = Promise.resolve(null);
    uniq.forEach(function (qq) {
      chain = chain.then(function (found) { return found || fetchNominatim(qq); });
    });
    return chain;
  }
  function computeRoute(from, to) {
    return Promise.all([geocodePlace(from), geocodePlace(to)]).then(function (pair) {
      var o = pair[0], d = pair[1];
      if (!o || !d) return { ok: false, error: 'geocode', o: o, d: d };
      var u = 'https://router.project-osrm.org/route/v1/driving/' + o.lng + ',' + o.lat + ';' + d.lng + ',' + d.lat + '?overview=full&geometries=geojson&alternatives=false&steps=false';
      return fetch(u).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.routes && j.routes[0]) {
          var rt = j.routes[0];
          return { ok: true, o: o, d: d, km: Math.round(rt.distance / 100) / 10, min: Math.round((rt.duration || 0) / 60), coords: (rt.geometry && rt.geometry.coordinates) || [] };
        }
        return { ok: false, error: 'route', o: o, d: d };
      }).catch(function () { return { ok: false, error: 'route', o: o, d: d }; });
    });
  }

  function mercX(lng, world) { return (lng + 180) / 360 * world; }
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

    var z = 15, world = 256 * Math.pow(2, z);
    for (; z >= 6; z--) {
      world = 256 * Math.pow(2, z);
      var spanX = mercX(maxLng, world) - mercX(minLng, world);
      var spanY = mercY(minLat, world) - mercY(maxLat, world);
      if (spanX <= Wd - 10 && spanY <= Ht - 22) break;
    }
    if (z < 6) z = 6;
    world = 256 * Math.pow(2, z);
    var cx = (mercX(minLng, world) + mercX(maxLng, world)) / 2;
    var cy = (mercY(minLat, world) + mercY(maxLat, world)) / 2;
    var left = cx - Wd / 2, top = cy - Ht / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + Wd) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Ht) / 256);
    var n = Math.pow(2, z);

    var html = '<div class="tr-map-inner">';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        html += '<img class="tr-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + (tx * 256 - left).toFixed(0) + 'px;top:' + (ty * 256 - top).toFixed(0) + 'px">';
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
    html += '<circle cx="' + ox.toFixed(1) + '" cy="' + oy.toFixed(1) + '" r="7" fill="#0ea5e9" stroke="#fff" stroke-width="2.5"/>';
    html += '<circle cx="' + dx.toFixed(1) + '" cy="' + dy.toFixed(1) + '" r="7" fill="#e11d48" stroke="#fff" stroke-width="2.5"/>';
    html += '</svg>';
    html += '<span class="tr-map-tag' + (oy < 28 ? ' low' : '') + '" style="left:' + ox.toFixed(0) + 'px;top:' + oy.toFixed(0) + 'px">' + esc(R.o.name) + '</span>';
    html += '<span class="tr-map-tag end' + (dy < 28 ? ' low' : '') + '" style="left:' + dx.toFixed(0) + 'px;top:' + dy.toFixed(0) + 'px">' + esc(R.d.name) + '</span>';
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
  }

  function naverDirUrl(R) {
    return 'https://map.naver.com/v5/directions/' + encodeURIComponent(R.o.lng + ',' + R.o.lat + ',' + R.o.name) + '/' + encodeURIComponent(R.d.lng + ',' + R.d.lat + ',' + R.d.name) + '/-/car';
  }
  function tmapUrl(R) {
    return 'https://apis.openapi.sk.com/tmap/app/routes?appKey=&goalname=' + encodeURIComponent(R.d.name) + '&goalx=' + R.d.lng + '&goaly=' + R.d.lat;
  }

  function runRouteFromText(text) {
    state.nationwide = false;   /* v804 — 실제 경로 찾기로 들어오면 전국 관제 지도 모드 해제 */
    var parsed = parseRoute(text);
    if (!parsed) {
      cancelLoading();
      /* v805 — 상단 예시 자막 제거: 지도 탭은 즉시 라이브 지도(위치 중심) */
      state.routePromise = Promise.resolve(null);
      showRouteBaseMap();
      return state.routePromise;
    }
    var key = parsed.from + '>' + parsed.to;
    routeSub.textContent = parsed.from + ' → ' + parsed.to;
    if (routeInput) routeInput.value = parsed.from + '에서 ' + parsed.to + '까지';
    if (state.route && state.route.key === key) { cancelLoading(); if (routeSum) routeSum.hidden = false; drawRouteMap(); state.routePromise = Promise.resolve(state.route); return state.routePromise; }
    var tk = showLoading(loadingLabel('route', text), 320);
    if (routeSum) { routeSum.hidden = false; routeSum.textContent = '경로를 확인하고 있어요…'; }
    routeMap.innerHTML = '<div class="tr-map-msg">경로를 찾는 중…</div>';
    routeLinks.innerHTML = '';
    state.routePromise = computeRoute(parsed.from, parsed.to).then(function (R) {
      if (!R.ok) {
        if (routeSum) { routeSum.hidden = false; routeSum.textContent = R.error === 'geocode' ? '출발지나 도착지 위치를 찾지 못했어요. 지명을 조금 더 정확히 말씀해 주세요.' : '경로를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'; }
        routeMap.innerHTML = '<div class="tr-map-msg">지도를 불러오지 못했어요</div>';
        hideLoading(tk);
        return R;
      }
      R.key = key; state.route = R;
      if (routeSum) { routeSum.hidden = false; routeSum.innerHTML = '<b>' + esc(R.o.name) + '</b>에서 <b>' + esc(R.d.name) + '</b>까지 약 <b>' + R.km + 'km</b> · 약 <b>' + R.min + '분</b>'; }
      routeLinks.innerHTML = '<a class="nv" target="_blank" rel="noopener" href="' + naverDirUrl(R) + '">네이버 지도에서 보기</a>'
        + '<a class="tm" target="_blank" rel="noopener" href="' + tmapUrl(R) + '">티맵으로 길안내</a>';
      drawRouteMap();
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
    var lat = 36.35, lng = 127.8, z = 7, world = 256 * Math.pow(2, z);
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
        html += '<img class="tr-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + (tx * 256 - left).toFixed(0) + 'px;top:' + (ty * 256 - top).toFixed(0) + 'px">';
      }
    }
    html += '<span class="tr-map-tag" style="left:50%;top:48%;transform:translate(-50%,-50%)">대한민국 전국 관제</span>';
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
    try { window.__talkNationwide = true; } catch (eNw) {}
  }
  function openNationwideMap() {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    state.nationwide = true;
    if (state.view !== 'route') openView('route', { raw: '' });
    if (routeSub) routeSub.textContent = '전국 관제 지도 — 전국을 한눈에';
    if (routeSum) routeSum.innerHTML = '<b>전국 관제 지도</b> — 전국을 한눈에 보고, 도로 CCTV로 바로 이어서 볼 수 있어요.';
    if (routeLinks) routeLinks.innerHTML = '<a class="nv" href="#" data-nw="cctv">도로 CCTV 열기</a><a class="tm" href="#" data-nw="obs">본 앱 전국 관제</a>';
    drawNationwideMap();
    noteActivity(); updateAuto();
    try { window.__talkNationwideOpen = true; } catch (eNw2) {}
  }
  if (routeLinks) routeLinks.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-nw]') : null;
    if (!a) return;
    e.preventDefault();
    var k = a.getAttribute('data-nw');
    if (k === 'cctv') openView('cctv', { raw: '' });
    else if (k === 'obs') openNationwideMap();   /* v805 (P0) — 본 앱 iframe 없이 내장 전국 관제 지도 */
  });

  /* ══ 6. 표준 요금표 (한 번 만들어 두고 재사용) ═════════════════════════ */
  var FEE_ROWS = [[10, [72200, 100300, 128000, 154400, 174500]], [15, [84000, 117000, 154600, 188300, 216200]], [20, [95600, 133800, 171300, 209600, 242500]], [25, [107400, 150500, 191500, 235300, 274100]], [30, [119100, 167200, 212600, 261100, 304100]], [35, [130800, 184000, 233800, 287000, 334200]], [40, [142500, 200700, 254900, 312900, 364300]], [45, [154200, 217500, 276100, 338800, 394500]], [50, [165900, 234200, 297200, 364700, 424600]], [55, [177600, 251000, 318400, 390600, 454700]], [60, [189300, 267700, 339500, 416500, 484800]], [65, [201000, 284400, 360600, 442400, 514900]], [70, [212700, 301200, 381800, 468300, 545100]], [75, [224400, 317900, 402900, 494200, 575200]], [80, [236100, 334600, 424000, 520100, 605300]], [85, [247800, 351400, 445200, 546000, 635400]], [90, [259500, 368100, 466300, 571900, 665600]], [95, [271200, 384800, 487400, 597800, 695700]], [100, [282900, 401600, 508600, 623700, 725800]]];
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
      + '<p class="tr-fee-foot">※ 최종 금액은 현장에서 기사님과 합의 · 출동 접수 1599-4984 · 이 화면은 소리를 내지 않습니다.</p>';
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

  var ytState = { q: '', kw: '', items: [], idx: 0, seq: 0, listHidden: false };   /* v801r — listHidden: “영상만 보여줘” 목록 숨김 */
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
    ensureViewExpanded('play:' + it.id);   /* v801y — 새 영상을 틀면 위 화면을 펼쳐서 */
    ytState.idx = i;
    if (ytEmpty) ytEmpty.hidden = true;
    if (ytFallback) ytFallback.hidden = true;
    if (ytPlayerWrap) ytPlayerWrap.hidden = false;
    ytFrame.hidden = false;
    ytFrame.removeAttribute('data-blank');
    ytFrame.setAttribute('data-vid', String(it.id));
    ytFrame.src = ytEmbedUrl(it.id);
    renderYoutubeList();
    /* v801s — 가로 1줄 카드 띠에서 지금 재생 중인 카드가 가운데로 오게 스크롤 */
    try {
      var onCard = ytList && ytList.querySelector ? ytList.querySelector('.tr-yt-item.on') : null;
      if (onCard) {
        var cr = onCard.getBoundingClientRect(), lr = ytList.getBoundingClientRect();
        var target = ytList.scrollLeft + (cr.left - lr.left) - Math.max(0, (lr.width - cr.width) / 2);
        target = Math.max(0, target);
        if (ytList.scrollTo) ytList.scrollTo({ left: target, behavior: 'smooth' }); else ytList.scrollLeft = target;
      }
    } catch (eYsc) {}
    if (ytSub) ytSub.textContent = (it.ch ? it.ch + ' · ' : '') + (it.title || '');
    /* v801q — 우측 볼륨 바 설정(음소거·볼륨)을 유튜브 플레이어에도 적용 */
    try { applyVolume(); setTimeout(applyVolume, 700); setTimeout(applyVolume, 1600); } catch (eYv) {}
    noteActivity(); updateAuto();
  }
  function showYoutubeFallback(q) {
    if (ytFrame) { try { ytFrame.src = 'about:blank'; } catch (eYf) {} ytFrame.removeAttribute('data-vid'); ytFrame.removeAttribute('data-blank'); ytFrame.hidden = true; }
    if (ytPlayerWrap) ytPlayerWrap.hidden = true;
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
    if (ytFallback) ytFallback.hidden = true;
    if (ytSub) ytSub.textContent = '‘' + q + '’ 영상 찾는 중…';
    var tk = showLoading(loadingLabel('youtube', kw ? q : ''), 280);
    var j = await fetchJSON(W + '/api/yt-search?q=' + encodeURIComponent(q) + '&n=6', { method: 'GET', cache: 'no-store' }, 9000);
    if (seq !== ytState.seq) return { ok: false, stale: true, q: q, kw: kw, empty: !kw };
    var items = (j && j.ok && Array.isArray(j.items)) ? j.items.slice(0, 6) : [];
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
      im.addEventListener('click', function (e) { e.preventDefault(); openPhotoViewer(opts.image); });
      b.appendChild(im);
    }
    if (opts.dom) b.appendChild(opts.dom);
    if (text) { var sp = document.createElement('span'); sp.textContent = text; b.appendChild(sp); }
    if (opts.domAfter) b.appendChild(opts.domAfter);
    row.appendChild(b);
    bubbles.appendChild(row);
    scrollBottom();
    return row;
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
    if (s) { s.textContent = txt; return true; }
    return false;
  }
  /* v804 (steering) — 말하는 동안 입력칸 · 오른쪽 점선 말풍선에 “🎙️ 듣고 있어요…” 즉시 표시(음량 반응) */
  function showRecListening() {
    try {
      if (!userTypingEl || !userTypingEl.parentNode) showUserTyping('🎙️ 듣고 있어요…');
      else setUserTypingText('🎙️ 듣고 있어요…');
      if (userTypingEl) userTypingEl.classList.add('is-live');
      if (textInput && document.activeElement !== textInput) textInput.placeholder = '🎙️ 듣고 있어요…';
      try { window.__talkListenShown = true; } catch (eLs) {}
    } catch (e) {}
  }
  function endRecListeningUI() {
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
    var wrap = document.createElement('div'); wrap.className = 'tr-qchips';
    items.slice(0, 4).forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tr-qchip'; b.textContent = t;
      b.addEventListener('click', function () { if (!state.busy) handleUserText(t, { via: 'chip' }); });
      wrap.appendChild(b);
    });
    bubbles.appendChild(wrap); scrollBottom();
  }
  function setStatus(txt) { try { rekkiStatus.textContent = txt; } catch (e) {} }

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
    /* v804 — 배경 효과 · 멀티 모니터 (모델이 의도를 되짚어 준 경우에도 로컬 처리) */
    var bgI = matchBgFxCmd(q) || matchBgFxCmd(raw);
    if (bgI) return { kind: 'bgfx', res: applyBgFxCmd(bgI) };
    var mmI = matchMultiCmd(q) || matchMultiCmd(raw);
    if (mmI) { var mmIR = applyMultiCmd(mmI); return { kind: 'multi', res: mmIR }; }
    var nwI = matchNationwideCmd(q) || matchNationwideCmd(raw);
    if (nwI) { openNationwideMap(); return { kind: 'nationwide' }; }
    /* v804 (steering) — 볼륨 단계(모델 경로에도 로컬 처리) */
    var volI = matchVolumeCmd(q) || matchVolumeCmd(raw);
    if (volI) return { kind: 'vol', res: applyVolumeCmd(volI) };
    /* v804 (steering #438) — 서버가 intent:'help' · action:'전국관제 사용법' 을 내려보내도 유튜브 탭에 머물지 않고
       무조건 내장 경로·지도/관제 뷰로 직통 전환 */
    if (/관제/.test(actStr + ' ' + all) && !/(유튜브|유투브|틀어|재생|노래\s*틀|음악\s*틀)/.test(q + ' ' + raw)) {
      openNationwideMap();
      return { kind: 'nationwide' };
    }
    /* CCTV */
    if (it === 'cctv' || tool === 'cctv' || /^(cctv|씨씨티브이)/i.test(raw)) { openView('cctv', { raw: raw || q }); return { kind: 'cctv' }; }
    /* 경로 지도 */
    if (it === 'route_map' || tool === 'route_map' || /(에서|부터).*까지/.test(all)) {
      if (/(본\s*앱|앱\s*열어)/.test(all)) { openView('main', { raw: raw || q }); return { kind: 'main' }; }
      openView('route', { cmd: raw || q, raw: q });
      return { kind: 'route', cmd: raw || q, promise: state.routePromise || null };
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
    var bgL = matchBgFxCmd(s);
    if (bgL) return { kind: 'bgfx', res: applyBgFxCmd(bgL) };
    var mmL = matchMultiCmd(s);
    if (mmL) { var mmLR = applyMultiCmd(mmL); return { kind: 'multi', res: mmLR }; }
    var nwL = matchNationwideCmd(s);
    if (nwL) { openNationwideMap(); return { kind: 'nationwide' }; }
    var volL = matchVolumeCmd(s);
    if (volL) return { kind: 'vol', res: applyVolumeCmd(volL) };
    if (isYoutubeCommand(s)) {
      openView('youtube', { query: s, raw: s });
      return { kind: 'youtube', q: ytState.q || '', promise: state.ytPromise || null };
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
      body: JSON.stringify({ sid: SID, user: user, assistant: assistant, intent: intent || '', command: command || '' })
    }, 6000).catch(function () {});
  }
  async function actionReply(act) {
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
      if (R && R.ok) return '네! ' + R.o.name + '에서 ' + R.d.name + '까지 약 ' + R.km + '킬로미터, 약 ' + R.min + '분 걸려요. 위 화면 지도에 띄웠어요.';
      return '경로를 찾지 못했어요. 출발지와 도착지를 조금 더 정확히 말씀해 주세요.';
    }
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
    if (act.kind === 'main') return '네! 본 앱을 위 화면에 열게요.';
    if (act.kind === 'home') return '네, 처음 화면으로 돌아왔어요.';
    if (act.kind === 'glassmenu') return '네! 유리 폴더 전체 메뉴를 폈어요. 폴더를 톡 하면 그 자리에서 아이콘이 펼쳐져요.';
    if (act.kind === 'bgfx') return act.res && act.res.reply ? act.res.reply : '네!';
    if (act.kind === 'multi') return multiReplyText(act.res);
    if (act.kind === 'nationwide') return '네! 전국 관제 지도를 위 모니터에 바로 열었어요. 지도에서 전국을 한눈에 보고, 도로 CCTV도 바로 이어서 볼 수 있어요.';
    if (act.kind === 'vol') return act.res && act.res.reply ? act.res.reply : '네!';
    return '네!';
  }
  function finishWithReply(reply, intent, ai, extra) {
    hideTyping();
    state.thinking = false; state.busy = false;
    addBubble('ai', reply, (extra && extra.dom) ? { dom: extra.dom } : undefined);
    state.history.push({ role: 'assistant', content: reply });
    if (state.history.length > 24) state.history = state.history.slice(-24);
    saveMem(state.history[state.history.length - 2] ? state.history[state.history.length - 2].content : '', reply,
      (intent && intent.intent) || (ai && ai.intent) || '', (intent && intent.command) || (ai && ai.command) || '');
    speak(reply, { onDone: finishTurn });
  }

  async function handleUserText(text, opts) {
    opts = opts || {};
    text = String(text || '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    state.started = true;   /* v805 — 첫 화면(fresh 43%) 종료 → 대화 시작 */
    /* v803 — 만능 카메라 오버레이가 열려 있으면 “사진 찍어”·사진에 대한 질문을 카메라 모듈이 먼저 받는다 */
    try { if (window.__talkCam && typeof window.__talkCam.handleTalkText === 'function' && window.__talkCam.handleTalkText(text)) return; } catch (eCam) {}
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
      openNationwideMap();
      finishWithReply('네! 전국 관제 지도를 위 모니터에 바로 열었어요. 지도에서 전국을 한눈에 보고, 도로 CCTV도 바로 이어서 볼 수 있어요.', { intent: 'nationwide', command: nwCmd }, null);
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
        admReply = '네! 비밀번호 4984 확인됐어요. 관리자 세트 — 출동 관제·청구·견적·정산·서류함·광고현황을 열었어요.';
      } else if (state.adminUnlocked) {
        openAllMenu('admin');
        setStatus('관리자 열림');
        admReply = '네! 관리자 세트 — 출동 관제·청구·견적·정산·서류함·광고현황이에요.';
      } else {
        openAllMenu('admin');
        setStatus('비밀번호 기다리는 중');
        admReply = '네! 관리자 메뉴는 비밀번호 4984가 필요해요. “4984”라고 말하거나 화면에 넣어 주세요.';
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
      finishWithReply(phRes.reply, { intent: 'phone', command: phCmd }, null, phRes.dom ? { dom: phRes.dom } : null);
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
    var preemptTk = preemptLoading(text);
    var prior = state.history.slice(0, -1).slice(-12).map(function (h) { return { role: h.role, content: h.content }; });

    var pIntent = fetchJSON(W + '/api/intent', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text, sid: SID, openApp: state.view, locationName: DEFAULT_LOC.name })
    }, 8000);
    /* 분명한 앱 명령이면 레키 AI 호출을 건너뛰어 더 빠르게, 아니면 미리 병렬로 불러 둔다 */
    var pAi = preemptTk ? null : fetchJSON(W + '/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: text, sid: SID, ver: 'talk-test-801', locationName: DEFAULT_LOC.name, history: prior })
    }, 32000);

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
      /* 일반 대화 · 견적 · 되묻기 → 레키 AI 답변 (교정된 문장으로) */
      var qCorrected = (intent && intent.ok && intent.corrected) ? intent.corrected : text;
      if (!pAi) pAi = fetchJSON(W + '/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: qCorrected, sid: SID, ver: 'talk-test-801', locationName: DEFAULT_LOC.name, history: prior })
      }, 32000);
      var ai = await pAi;
      if (gen !== state.chatGen) { if (preemptTk && loading.token === preemptTk) cancelLoading(); return; }
      hideTyping();
      if (ai && ai.intent && ai.intent !== 'chat' && ai.intent !== 'unknown') {
        applyIntent({ intent: ai.intent, tool: ai.intent, command: ai.command }, text);
      } else if (ai && ai.command) {
        applyIntent({ intent: 'chat', tool: 'none', command: ai.command }, text);
      }
      if (preemptTk && loading.token === preemptTk) cancelLoading();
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
    if (state.shush) setStatus('🤫 조용히 글씨로만 답해요');
    else setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '준비됐어요 · 말씀해 보세요');
    state.lastActivity = Date.now();     /* 대화가 끝난 시점부터 4.5초 무입력 카운트 */
    updateRekki(); updateAuto(); updateGrabLabel();
    /* v801m — 연속 대화 ON 이면 레키 목소리 잔향을 피해 450ms 뒤 자동으로 다시 듣기 */
    if (state.continuous) scheduleContinuous(450);
  }

  /* ══ 9-b. 연속 대화(핸즈프리) — 버튼 한 번으로 켜고 끄기 (v801m) ═══════ */
  var CONT_IDLE_TXT = '켜면 말이 끝나도 자동으로 다시 들어요';
  var CONT_ON_TXT = '연속 대화 중 · 말하면 바로 이어져요';
  var CONT_MAX_SILENT = 3;               /* 8초 무음 3회(24초 이상)면 잠시 멈춤 */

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
  function scheduleContinuous(delay) {
    if (!state.continuous) return;
    clearContTimer();
    state.contTimer = setTimeout(function () {
      state.contTimer = 0;
      if (!state.continuous) return;
      if (state.rec || state.thinking || state.busy || state.speaking) return;
      if (recState.stopping) { scheduleContinuous(180); return; }
      if (document.activeElement === textInput) return;   /* 글자 입력 중엔 방해하지 않는다 */
      startRec();
    }, typeof delay === 'number' ? delay : 450);
  }
  function setContinuous(on, opts) {
    on = !!on;
    if (state.continuous === on) return;
    state.continuous = on;
    state.contSilent = 0;
    clearContTimer();
    syncContUI();
    if (on) {
      noteActivity();
      if (!state.rec && !state.thinking && !state.busy && !state.speaking && !recState.stopping) startRec();
      else setStatus(CONT_ON_TXT);
      updateRekki(); updateAuto();
    } else {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      setStatus('준비됐어요 · 말씀해 보세요');
      updateRekki(); updateAuto(); updateGrabLabel();
      /* v804 — 연속 대화를 끄면 keep-alive 로 잡아 둔 마이크 스트림을 바로 놓아 준다 */
      setTimeout(function () { if (!state.continuous) releaseKeptMic('continuous-off'); }, 500);
    }
  }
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
    state.sizeLock = kind;
    state.pin = false;
    root.setAttribute('data-pin', '0');
    appPane.style.height = '';
    root.setAttribute('data-size', kind);
    filmAnimUntil = Date.now() + 560;
    try { filmApply(); filmFollow(560); } catch (eFmS) {}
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
      if (cur === 'full' || frac >= 0.76) { applySize('full'); return 'full'; }
      applySize('big'); return 'big';
    }
    if (kind === 'shrink') {
      if (cur === 'big' || cur === 'full' || cur === 'hide' || frac >= 0.68) { applySize('normal'); return 'normal'; }
      if (cur === 'normal' || cur === 'small' || frac <= 0.585) { applySize('small'); return 'small'; }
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
  function cleanSpeech(t) {
    return String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/[*#`>_~]/g, '').replace(/\[(\d+)\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 900);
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
  function speak(text, opts) {
    opts = opts || {};
    var clean = cleanSpeech(text);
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
      /* 침묵 감지 — v801h: 문턱 0.045→0.014(작은 목소리·원거리 발화) · 끝 침묵 1150→1650ms(숨 고르기에서 끊기지 않게) */
      var t = Date.now();
      if (rms > 0.014) { recState.heard = true; recState.lastLoud = t; }
      recState.level = rms;
      if (rms > (recState.maxRms || 0)) recState.maxRms = rms;
      /* v804 — 듣는 중 점선 말풍선의 점·파장이 음량에 반응(--mic-lv) */
      try { if (userTypingEl && userTypingEl.parentNode) userTypingEl.style.setProperty('--mic-lv', Math.min(1, rms * 7).toFixed(2)); } catch (eLv) {}
      if (recState.heard && t - recState.lastLoud > 1650) { stopRec('silence'); }
      else if (!recState.heard && t - recState.startAt > 8000) { stopRec('nospeech'); }
      else if (t - recState.startAt > 22000) { stopRec('max'); }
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
  var recState = { mr: null, stream: null, chunks: [], mime: '', startAt: 0, heard: false, lastLoud: 0, level: 0, maxRms: 0, reason: '', stopping: false, tailTimer: 0 };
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
          textInput.placeholder = t || (livePrevState.placeholder != null ? livePrevState.placeholder : phGuide());
        } else {
          textInput.value = t;
          livePrevState.mirrored = !!t;
          textInput.placeholder = livePrevState.placeholder != null ? livePrevState.placeholder : phGuide();
        }
      } else {
        textInput.placeholder = livePrevState.placeholder != null ? livePrevState.placeholder : phGuide();
      }
    } catch (eLp0) {}
    /* v804 (steering) — 오른쪽 점선 말풍선에도 같은 실시간 글씨(없으면 안내 문구 유지) */
    try { setUserTypingText(t || (state.rec ? '🎙️ 듣고 있어요…' : '')); } catch (eLp0c) {}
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

  async function startRec() {
    if (state.rec || state.thinking || recState.stopping) return;
    state.started = true;   /* v805 — 발화 시작 = 첫 화면 종료 · 타자기 정지 */
    try { typePhStop(true); } catch (eTpR) {}
    if (state.speaking) stopSpeak(false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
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
      mr.start(120);
      state.rec = true; state.recStart = nowMs();
      recState.startAt = Date.now(); recState.heard = false; recState.lastLoud = 0; recState.level = 0; recState.maxRms = 0; recState.reason = '';
      chatPane.classList.add('is-rec');
      syncMicBtn();
      setStatus(state.continuous ? '연속 대화 중 · 듣고 있어요' : '듣고 있어요 · 말 끝나면 잠시 뒤 자동으로 끝나요');
      noteActivity(); updateAuto(); updateRekki(); startEq();
      startLivePreview();   /* v801q — 말하는 중 실시간 글씨 미리보기(보조 · 실패해도 녹음 계속) */
      /* v804 (steering) — interimResults 가 0.8초 안에 안 들어오거나 미지원·충돌이어도 무반응 방치 금지:
         입력칸·오른쪽 점선 말풍선에 “🎙️ 듣고 있어요…” 를 즉시 보여 주고, 0.8초 뒤에도 그대로 켜 둔다 */
      livePrevState.gotInterim = false;
      showRecListening();
      clearTimeout(livePrevState.watchdog);
      livePrevState.watchdog = setTimeout(function () {
        if (!state.rec) return;
        if (!livePrevState.last) showRecListening();
        try { window.__talkListenFallback = !livePrevState.last; } catch (eWd) {}
      }, 800);
    } catch (err) {
      stopLivePreview();
      stopStream();
      addBubble('ai', '마이크를 켤 수 없어요. 주소창의 마이크 권한을 허용해 주세요.');
      if (state.continuous) {
        state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI(); try { releaseKeptMic('cont-auto-off'); } catch (eRel) {}
        setStatus('준비됐어요 · 말씀해 보세요'); updateAuto(); updateRekki(); updateGrabLabel();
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
    stopStream();
    if (reason === 'cancel') { endRecListeningUI(); return; }
    var blob = new Blob(chunks, { type: mime });
    /* v801n2 — 무음 과다 전송 방지: v801h 의 «maxRms ≥ 0.006 이면 강제 전송»을 뺄다.
       reason === 'nospeech'(8초 무음)이거나 실제로 rms > 0.014 로 말이 잡힌(recState.heard) 적이 없는
       녹음은 /api/stt 로 보내지 않고 조용히 무음으로 처리한다(무음 환각 프롬프트 되읽기 방지). */
    var silent = (reason === 'nospeech') || !recState.heard;
    /* v801m — 연속 대화 중 무음: 말풍선을 도배하지 않고 조용히 다시 듣기(최대 3회 = 24초) */
    if (silent && state.continuous) {
      state.contSilent++;
      if (state.contSilent >= CONT_MAX_SILENT) {
        state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI(); try { releaseKeptMic('cont-auto-off'); } catch (eRel) {}
        addBubble('sys', '아무 말씀이 없어 연속 대화를 잠시 멈췄어요. 다시 누르면 이어져요.');
        setStatus('준비됐어요 · 말씀해 보세요');
        updateRekki(); updateAuto(); updateGrabLabel();
      } else {
        setStatus('연속 대화 중 · 다시 듣고 있어요');
        updateRekki(); updateAuto();
        scheduleContinuous(300);
      }
      endRecListeningUI();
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
      var j = await fetchJSON(W + '/api/stt', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: sttAudio, mime: cleanMime, language: state.langAuto ? 'auto' : 'ko', lang: state.langAuto ? 'auto' : 'ko', rms: recRms })
      }, 32000);
      window.__talkLastStt = j || null;
      hideUserTyping();
      state.thinking = false; state.busy = false;
      if (gen !== state.chatGen) return;     /* v801n — 받아쓰는 사이 채팅방을 지웠으면 버린다 */
      var sttText = (j && j.ok && j.text) ? String(j.text).trim() : '';
      if (sttText && isSttHallucination(sttText)) {
        /* v801n2 — 무음/소음에 프롬프트를 되읽은 환각: 진짜 발화로 처리하지 않는다 */
        try { window.__talkLastStt = Object.assign({}, j, { hallucination: true }); } catch (eH) { window.__talkLastStt = j || null; }
        if (state.continuous) {
          /* 연속 대화 중: 말풍선 없이 조용히 다음 듣기로만 복귀 */
          setStatus('연속 대화 중 · 다시 듣고 있어요');
          updateRekki(); updateAuto();
          scheduleContinuous(300);
        } else {
          addBubble('ai', '잘 못 들었어요. 다시 한 번 말씀해 주시겠어요?');
          finishTurn();
        }
        return;
      }
      if (sttText) {
        await handleUserText(sttText, { via: 'voice' });
      } else {
        addBubble('ai', '잘 못 들었어요. 다시 한 번 말씀해 주시겠어요?');
        finishTurn();
      }
    } catch (e) {
      if (gen !== state.chatGen) return;
      hideUserTyping();
      state.thinking = false; state.busy = false;
      addBubble('ai', '받아쓰기 연결이 잠시 흔들렸어요. 다시 말씀해 주세요.');
      finishTurn();
    }
  }

  /* ══ 12. 입력바 · 사진 첨부 ═════════════════════════════════════════ */
  function syncMicBtn() {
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
      sendBtn.textContent = state.rec ? '끝내기' : '보내기';
      sendBtn.setAttribute('aria-label', state.rec ? '녹음 끝내기' : '보내기');
    }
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
  function greeting() {
    /* v802 (steering) — 첫 진입은 깔끔하게 한 줄만: 3칸 안내 카드·예시 칩 없이 인사말 하나 */
    addBubble('ai', '안녕하세요, 레키예요! 무엇을 도와드릴까요?');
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
        if (!state.route && !state.nationwide) return;
        clearTimeout(roT);
        roT = setTimeout(function () { if (state.nationwide) drawNationwideMap(); else drawRouteMap(); }, 160);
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
  var VIEW_LABEL = { home: '처음', cctv: '도로 CCTV', route: '경로 지도', fee: '표준 요금표', youtube: '유튜브', naver: '네이버', main: '본 앱', reel: '레키 60초 영상' };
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
    if (which === 'left') renderGuide();
    if (which === 'right') renderRight();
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
    /* v801q — 왼쪽 칸에 화면 카드(스택 이전 창 또는 말로 장전한 화면)가 있으면 카드로 보여 준다 */
    var lk = resolveLeftKey();
    if (isSlotView(lk)) { renderViewCard(lk, 'left'); return; }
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
    /* v801q — 오른쪽 칸에 화면 카드(다음 창·연관 화면·말로 장전한 화면)가 있으면 카드로 보여 준다
       (탭·스와이프·꾹 누르기로 넘어가면 이 칸을 보고, “메인 화면으로 끌어줘”로 정중앙 메인에 올린다) */
    if (isSlotView(rk)) { renderViewCard(rk, 'right'); return; }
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
  function openTalkCam() {
    try {
      if (window.__talkCam && typeof window.__talkCam.open === 'function') { window.__talkCam.open(); return true; }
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
  var GLASS_ADMIN = { key:'admin', name:'🔒 관리자', sub:'관리자 전용 · 비밀번호 4984',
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
  var PF_ITEMS = [
    { key:'cctv',    label:'실시간 CCTV',  sub:'내 주변 도로 영상', tag:'전국 관제',  ico:'i-cctv',    grad:'linear-gradient(160deg,#60a5fa 0%,#2563eb 60%,#1d4ed8 100%)', act:'view:cctv' },
    { key:'tv',      label:'레키 TV·숏폼', sub:'유튜브 · TV · 노래방', tag:'방송·숏폼', ico:'i-play',    grad:'linear-gradient(160deg,#fb8fb4 0%,#e0447c 58%,#be185d 100%)', act:'view:youtube' },
    /* v805 — 중앙 «레키 AI» 카드 = 레키 60초 v2 무음 루프 · 톡(또는 “영상 크게 보여줘”) → 위 모니터에 소리 ON 풀버전 */
    { key:'ai',      label:'레키 AI',      sub:'60초 사계절 영상', tag:'레키 60초 v2', ico:'i-camera',  grad:'linear-gradient(165deg,#7dd3fc 0%,#38bdf8 46%,#0ea5e9 100%)', act:'reel:ad', video:'assets/rekki-60s-silent.mp4?v=805', poster:'assets/rekki-60s-silent-poster.jpg?v=805' },
    { key:'route',   label:'경로·지도',    sub:'IC 경로 · 내 위치', tag:'경로 안내',  ico:'i-route',   grad:'linear-gradient(160deg,#fde68a 0%,#fbbf24 58%,#f59e0b 100%)', act:'view:route' },
    { key:'fee',     label:'표준 요금표',  sub:'표준 요금표 · 계산서', tag:'요금·서류', ico:'i-receipt', grad:'linear-gradient(160deg,#60a5fa 0%,#3b82f6 55%,#1d4ed8 100%)', act:'view:fee' },
    { key:'youtube', label:'유튜브',       sub:'영상 검색·재생', tag:'말로 틀어요', ico:'i-play',    grad:'linear-gradient(160deg,#f87171 0%,#dc2626 58%,#991b1b 100%)', act:'view:youtube' },
    { key:'karaoke', label:'노래방',       sub:'반주 · 가사 무대', tag:'레키 노래방', ico:'i-music',   grad:'linear-gradient(160deg,#c084fc 0%,#7c3aed 58%,#5b21b6 100%)', act:'fn:rkKaraokeOpen' },
    { key:'consent', label:'구난동의서',   sub:'현장 서명 · 저장', tag:'현장 서류',  ico:'i-pen',     grad:'linear-gradient(160deg,#fdba74 0%,#ea580c 58%,#9a3412 100%)', act:'gate:consent' },
    { key:'naver',   label:'네이버',       sub:'검색 · 지도 · 날씨', tag:'검색·지도', ico:'i-globe',   grad:'linear-gradient(160deg,#4ade80 0%,#16a34a 58%,#15803d 100%)', act:'view:naver' },
    { key:'cam',     label:'만능 카메라',  sub:'사진 판독 · 번역', tag:'AI 판독',   ico:'i-camera-plus', grad:'linear-gradient(160deg,#a78bfa 0%,#6d28d9 58%,#4c1d95 100%)', act:'gate:cam' },
    { key:'weather', label:'날씨',         sub:'기상 · 미세먼지', tag:'생활 기상',  ico:'i-cloud',   grad:'linear-gradient(160deg,#7dd3fc 0%,#0ea5e9 58%,#0369a1 100%)', act:'gate:life' },
    { key:'car',     label:'내 차·편의',   sub:'내 차 정보 · 편의', tag:'내 차',    ico:'i-car',     grad:'linear-gradient(160deg,#34d399 0%,#0d9488 58%,#115e59 100%)', act:'gate:carinfo' },
    { key:'calc',    label:'요금 계산기',  sub:'거리 · 톤수 계산', tag:'요금 계산',  ico:'i-calc',    grad:'linear-gradient(160deg,#fbbf24 0%,#d97706 58%,#92400e 100%)', act:'gate:fee' },
    { key:'scan',    label:'문서 스캔',    sub:'문서 · 번호판 인식', tag:'스캔·인식', ico:'i-doc-up',  grad:'linear-gradient(160deg,#818cf8 0%,#4f46e5 58%,#3730a3 100%)', act:'docscan' },
    { key:'life',    label:'생활편의',     sub:'생활편의 통합', tag:'편리함을 내 손에', ico:'i-home',    grad:'linear-gradient(160deg,#4ade80 0%,#059669 58%,#065f46 100%)', act:'fn:rkLifeOpen' },
    { key:'multi',   label:'멀티 모니터',  sub:'2·3·4·5·6분할', tag:'분할 화면',  ico:'i-dispatch', grad:'linear-gradient(160deg,#22d3ee 0%,#0369a1 58%,#0c4a6e 100%)', act:'view:multi' },
    { key:'guide',   label:'사용설명서',   sub:'이용안내 · FAQ', tag:'안내',      ico:'i-book',    grad:'linear-gradient(160deg,#fbbf24 0%,#b45309 58%,#78350f 100%)', act:'gate:faq' },
    { key:'talk',    label:'레키와 대화',  sub:'음성으로 말로 다 한다', tag:'음성 대화', ico:'i-mic',     grad:'linear-gradient(160deg,#60a5fa 0%,#2563eb 58%,#1e3a8a 100%)', act:'gate:talk' }
  ];
  var PF_INDEX = {}, PF_ORDER = [];
  PF_ITEMS.forEach(function (it, i) { PF_INDEX[it.key] = it; PF_ORDER.push(it.key); });
  var FAV_KEY = 'rk_talk_favs_v1';
  var pfFavs = [];
  var pfStage = $('#pfStage'), pfDeck = $('#pfDeck'), pfDots = $('#pfDots'), pfCount = $('#pfCount'), favBtn = $('#favBtn');
  var pfDrag = null, pfSwallowUntil = 0, pfOpenTimer = 0;

  /* ── ☆/★ 즐겨찾기 — localStorage 'rk_talk_favs_v1' ── */
  function loadPfFavs() {
    try {
      var a = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      pfFavs = Array.isArray(a) ? a.filter(function (k, i) { return PF_INDEX[k] && a.indexOf(k) === i; }) : [];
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
    if (it.video) {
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
    return '<div class="tr-pf-card" role="button" tabindex="-1" data-pf="' + it.key + '" aria-label="' + esc(it.label) + ' — 톡 하면 ' + esc(it.sub) + '">'
      + art
      + '<span class="tr-pf-lb"><em>' + esc(it.tag) + '</em><b>' + esc(it.label) + '</b><span>' + esc(it.sub) + '</span><i class="tr-pf-tap" aria-hidden="true">터치하면 앞으로</i></span>'
      + '<button type="button" class="tr-pf-fav" data-pf="' + it.key + '" aria-pressed="false" aria-label="' + esc(it.label) + ' 즐겨찾기">☆</button>'
      + '</div>';
  }
  function renderPf() {
    if (!pfDeck) return;
    var n = PF_ORDER.length, idx = Math.max(0, Math.min(n - 1, state.pfIdx | 0));
    $$('.tr-pf-card', pfDeck).forEach(function (b) {
      var i = PF_ORDER.indexOf(b.getAttribute('data-pf')); if (i < 0) return;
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
    if (pfStage) pfStage.setAttribute('data-active', PF_ORDER[idx]);
    if (pfDeck && !pfDeck.classList.contains('is-ready')) {
      /* 처음 배치가 끝난 뒤에만 전환 애니메이션을 켠다(첫 화면에서 카드가 날아 들어오지 않게) */
      requestAnimationFrame(function () { requestAnimationFrame(function () { try { pfDeck.classList.add('is-ready'); } catch (eRf) {} }); });
    }
  }
  function setPfIdx(i) {
    var n = PF_ORDER.length;
    state.pfIdx = (((Number(i) || 0) % n) + n) % n;
    renderPf();
    try { console.log('[talk] portfolio card -> ' + PF_ORDER[state.pfIdx]); } catch (ePf) {}
  }
  function openPfCard(key) {
    var it = PF_INDEX[key]; if (!it) return;
    setPfIdx(PF_ORDER.indexOf(key));
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    noteActivity();
    runAction(it.act, it.label);
    updateAuto();
    try { window.__talkPfOpen = key; } catch (ePfo) {}
  }
  function initPfDeck() {
    if (!pfDeck) return;
    pfDeck.innerHTML = PF_ITEMS.map(pfCardHtml).join('');
    if (pfDots) pfDots.innerHTML = PF_ITEMS.map(function () { return '<i></i>'; }).join('');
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
        var next = (state.pfIdx + (dx < 0 ? 1 : -1) + PF_ORDER.length) % PF_ORDER.length;
        setPfIdx(next);
        try { window.__talkPfSwipe = PF_ORDER[next]; } catch (eP3) {}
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
      if (!b.classList.contains('is-c')) { setPfIdx(PF_ORDER.indexOf(key)); return; }
      openPfCard(key);
    });
    pfDeck.addEventListener('keydown', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.tr-pf-card') : null;
      if (e.key === 'Enter' || e.key === ' ') { if (b) { e.preventDefault(); if (b.classList.contains('is-c')) openPfCard(b.getAttribute('data-pf')); else setPfIdx(PF_ORDER.indexOf(b.getAttribute('data-pf'))); } }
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
    ALL_MENU.forEach(function (c) { c.items.forEach(function (it) { var n = seen[it[0]] || 0; if (!n) missing.push(it[0]); else if (n > 1) dup.push(it[0]); }); });
    window.__talkGlassCoverage = { total: allMenuTotal(), placed: Object.keys(seen).length, missing: missing, dup: dup };
    if (missing.length || dup.length) { try { console.warn('[talk] glass folder coverage', missing, dup); } catch (eGc) {} }
  }
  function glassMini(meta) {
    var g = GLASS_G[(meta && meta[1]) || 'blue'] || GLASS_G.blue;
    return '<i style="--g1:' + g[0] + ';--g2:' + g[1] + '"><svg class="tr-ic" aria-hidden="true"><use href="#' + ((meta && meta[0]) || 'i-doc') + '"/></svg></i>';
  }
  function glassMiniSet(labels) { return labels.map(function (lb) { return glassMini(GLASS_META[lb] || ['i-doc', 'slate']); }).join(''); }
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
      + '<button type="button" class="tr-mqf tr-mqf-adm is-admin" data-folder="4" aria-label="🔒 관리자 유리 폴더 열기 — 비밀번호 4984 필요">'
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
  function glassSectionsHtml(f) {
    return f.groups.map(function (g) {
      return '<div class="tr-gsect"><div class="tr-gsect-hd"><b>' + esc(g.name) + '</b><span>' + g.items.length + '</span></div>'
        + glassGrid(g.items) + '</div>';
    }).join('');
  }
  function glassAdminLockHtml() {
    return '<div class="tr-adm-lock" id="admLock">'
      + '<div class="tr-adm-lock-ico" aria-hidden="true">🔒</div>'
      + '<b>관리자 전용 메뉴</b>'
      + '<p>비밀번호 4자리를 넣거나 “4984”라고 말해 주세요.</p>'
      + '<form class="tr-adm-lock-form" id="admLockForm" autocomplete="off">'
      + '<input id="admLockInput" type="password" inputmode="numeric" maxlength="4" placeholder="비밀번호 4자리" aria-label="관리자 비밀번호">'
      + '<button type="submit">열기</button></form>'
      + '<p class="tr-adm-lock-err" id="admLockErr" hidden>비밀번호가 맞지 않아요. 다시 넣어 주세요.</p>'
      + '</div>'
      + '<p class="tr-adm-note">🔒 출동 관제 · 청구·견적 · 정산·서류함 · 광고현황은<br>비밀번호 4984 확인 뒤에만 열려요.</p>';
  }
  function glassAdminGridHtml() {
    var h = '<div class="tr-adm-bar"><span>🔓 관리자 모드 · 비밀번호 확인됨</span></div>';
    ADMIN_MENU.forEach(function (g, gi) {
      h += '<div class="tr-gsect" data-adm-group="' + gi + '"><div class="tr-gsect-hd"><b>' + esc(g.name) + '</b><span>' + g.items.length + '</span></div>'
        + glassGrid(g.items) + '</div>';
    });
    return h;
  }
  function renderGlassPanel(which) {
    if (!glassPopHd || !glassPopTabs || !glassPopBody) return;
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
        body += '<div class="tr-gfold" data-gfold="' + i + '"><div class="tr-gfold-hd"><b>' + esc(f.name) + '</b><span>' + f.total + '</span><em>' + esc(f.sub) + '</em></div>'
          + glassGrid([].concat.apply([], f.groups.map(function (g) { return g.items; }))) + '</div>';
      });
      body += '<button type="button" class="tr-gadmteaser" data-gtab="4">'
        + '<span class="tr-gico" aria-hidden="true" style="--g1:#64748b;--g2:#0f172a"><svg class="tr-ic" aria-hidden="true"><use href="#i-lock"/></svg></span>'
        + '<span><b>🔒 관리자</b><i>' + (state.adminUnlocked ? '비밀번호 확인됨 · 출동 관제·청구·견적·정산·광고현황 ' : '비밀번호 4984 확인 뒤 열려요 · ') + adminTotal() + '개</i></span>'
        + '<em>' + (state.adminUnlocked ? '열기 ›' : '잠금 ›') + '</em></button>';
      glassPopBody.innerHTML = body;
    } else if (GLASS_FOLDERS[fi]) {
      var f = GLASS_FOLDERS[fi];
      glassPopHd.innerHTML = glassHead(glassMiniSet(f.preview), f.name, f.total + '개 · ' + f.sub, {});
      glassPopBody.innerHTML = glassSectionsHtml(f);
    } else {
      /* fi === 4 🔒 관리자 */
      if (!state.adminUnlocked) {
        glassPopHd.innerHTML = glassHead(GLASS_ADMIN.preview.map(glassMini).join(''), '🔒 관리자', '관리자 전용 · 비밀번호 4자리(4984)', {});
        glassPopBody.innerHTML = glassAdminLockHtml();
        setTimeout(function () { try { var inp = $('#admLockInput'); if (inp && glass.open && !inp.value) inp.focus({ preventScroll: true }); } catch (eAf) {} }, 60);
      } else {
        glassPopHd.innerHTML = glassHead(GLASS_ADMIN.preview.map(glassMini).join(''), '🔓 관리자', '관리자 모드 · ' + adminTotal() + '개 · 출동 관제·청구·견적·정산·서류함·광고현황', { lockbtn: true });
        glassPopBody.innerHTML = glassAdminGridHtml();
      }
    }
    try { glassPopBody.scrollTop = 0; } catch (eGs) {}
  }
  function openGlassPanel(which, byTap) {
    if (!glassPop) return;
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
    } catch (eS3) {}
    try {
      var d = mainFrame && mainFrame.contentDocument;
      if (d) $$('video,audio', d).forEach(function (m) { try { if (!m.paused) m.pause(); } catch (eS4) {} });
    } catch (eS5) {}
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
    if (volFill) volFill.style.height = p + '%';
    if (volKnob) volKnob.style.bottom = 'calc(' + p + '% - 5px)';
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
    try {
      if (ytFrame && ytFrame.getAttribute('data-vid') && ytFrame.getAttribute('data-blank') !== '1') {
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

  function initVolBar() {
    renderVol();
    if (!volBar) return;
    if (volMute) volMute.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setMuted(!state.muted); });
    if (volVoice) volVoice.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleVoiceForce(); });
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
        try { volTrack.setPointerCapture(e.pointerId); } catch (e0) {}
        setVol(fromY(e.clientY));
      });
      volTrack.addEventListener('pointermove', function (e) { if (!dragV) return; e.preventDefault(); setVol(fromY(e.clientY)); });
      var endV = function (e) { dragV = false; try { volTrack.releasePointerCapture(e.pointerId); } catch (e0) {} };
      volTrack.addEventListener('pointerup', endV);
      volTrack.addEventListener('pointercancel', endV);
      volTrack.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setVol(state.vol + 0.05); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setVol(state.vol - 0.05); }
        else if (e.key === 'Home') { e.preventDefault(); setVol(0); }
        else if (e.key === 'End') { e.preventDefault(); setVol(1); }
      });
    }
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
      /* 유리 폴더 아이콘 톡 → 기존 유리 폴더 모달(그 자리에서 펼침 · 🔒 관리자 4984 잠금 그대로) */
      var fi = Number(b.getAttribute('data-folder'));
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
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
  function matchPhoneActionCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var num = phoneDigitsOf(s);
    var isCall = /(전화(를)?(걸어|걸|연결|해줘|해봐|해|줘|주세요|부탁)|통화(를)?(해줘|해봐|해|연결|걸어|걸|줘|주세요)?|콜(해줘|해|걸어|줘)|다이얼|tel:)/.test(t);
    var isSms = /(문자(를)?(보내줘|보내봐|보내|발송|전송|해줘|해|줘|주세요)|sms:)/.test(t);
    if (isCall && !isSms) {
      if (num) return { kind: 'phone', action: 'call', digits: num.digits, raw: num.raw };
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
      var ask = cmd.action === 'sms' ? '어떤 번호로 문자 보내드릴까요?' : '어떤 번호로 전화 걸어드릴까요?';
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
    dom.innerHTML = '<span class="tr-tel-ico" aria-hidden="true">' + (isSms ? '✉️' : '📞') + '</span><span>' + esc(disp) + (isSms ? ' 바로 문자 보내기' : ' 바로 전화 걸기') + '</span>';
    var reply = disp + ' 번호로 ' + (isSms ? '문자' : '전화') + '를 연결할게요! 바로 안 뜨면 아래 버튼을 눌러 주세요.';
    try { window.__talkLastTel = scheme; } catch (eP1) {}
    /* tel:/sms: 이동 시도 — 자동으로 안 열리면 말풍선 안 버튼으로 1터치 */
    setTimeout(function () {
      try { window.location.href = scheme; } catch (eP2) {}
    }, 60);
    return { pending: false, action: cmd.action, digits: digits, disp: disp, scheme: scheme, reply: reply, dom: dom };
  }

  /* 주기 점검: 4.5초 무입력 복귀 · 레키 터치 크기 복귀 */
  setInterval(function () {
    updateAuto();
    if (state.touchUntil && Date.now() >= state.touchUntil) { state.touchUntil = 0; updateRekki(); }
    updateGrabLabel();
    /* v801q — 🤫 쉿 모드: 음악·유튜브가 멈추면 자동 해제 */
    if (state.shush && !isMusicPlaying()) exitShush('media-ended');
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
  var hal = { path: [], ready: false, reverting: 0, expect: 0, pendingReplace: null };
  var halBatch = 0;
  /* v804 — 겹쳐 열린 것(옆 칸 · 유리 폴더/★내 모음 · 💬 피드백 · 📸 카메라)의 '열린 순서'를 기억해
     뒤로가기가 항상 마지막에 열린 것부터(LIFO 역순) 한 단계씩 닫도록 만든다. */
  var ovSeq = 0, ovT = { p: 0, g: 0, fb: 0, cam: 0 };
  function ovTouch(key, isOpen) {
    if (isOpen) { if (!ovT[key]) ovT[key] = ++ovSeq; }
    else ovT[key] = 0;
  }
  function halDesired() {
    var p = [];
    if (state.view !== 'home') {
      p.push('v:' + state.view);
      if (state.view === 'cctv' && cctvState.focus >= 0) p.push('f');
    }
    var camOpen = false;
    try { camOpen = !!(window.__talkCam && typeof window.__talkCam.isOpen === 'function' && window.__talkCam.isOpen()); } catch (eCh) {}
    var fbOpen = !!(fbEl && !fbEl.hidden);
    var gdOpen = guideIsOpen();
    var qdOpen = quickPanelIsOpen();
    var paneOpen = !!(state.pane && state.pane !== 'center' && state.view !== 'home');
    ovTouch('p', paneOpen); ovTouch('g', !!glass.open); ovTouch('fb', fbOpen); ovTouch('cam', camOpen); ovTouch('gd', gdOpen); ovTouch('qd', qdOpen);
    var overlays = [];
    if (paneOpen) overlays.push({ k: 'p', t: ovT.p });
    if (glass.open) overlays.push({ k: 'g', t: ovT.g });
    if (fbOpen) overlays.push({ k: 'fb', t: ovT.fb });
    if (camOpen) overlays.push({ k: 'cam', t: ovT.cam });
    if (gdOpen) overlays.push({ k: 'gd', t: ovT.gd });
    if (qdOpen) overlays.push({ k: 'qd', t: ovT.qd });
    overlays.sort(function (a, b) { return a.t - b.t; });   /* 먼저 연 것부터 쌓고, 뒤로가기는 끝에서부터 */
    overlays.forEach(function (o) { p.push(o.k); });
    return p;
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
    /* v804 — 💬 피드백 창 · 📸 카메라 오버레이 (한 글자 'f'(CCTV 1칸 확대)보다 먼저 확인) */
    if (seg === 'fb') { if (fbEl && !fbEl.hidden) closeFeedback(); return; }
    if (seg === 'gd') { if (guideIsOpen()) closeGuide(true); return; }
    if (seg === 'qd') { if (quickPanelIsOpen()) closeQuickPanels(true); return; }
    if (seg === 'cam') { try { if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) window.__talkCam.close(); } catch (eC) {} return; }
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
        return;
      }
      hal.expect = 0; hal.expectD = null; hal.pendingReplace = null;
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
    initVolBar();
    initEdgeHold();
    initBgFx();       /* v804 — 배경 날씨·계절 효과(비·눈·계절 틴트·폭염·크리스마스) */
    initMulti();      /* v804 — 멀티 모니터 */
    initFeedback();   /* v804 — 💬 피드백·개선 문의 입력 창 */
    initGuide();      /* v805 — 사용 설명서 초경량 5장 카드 */
    initLangToggle(); /* v805 — 외국인 음성 자동 감지 토글 */
    loadChatScale();
    initChatPinch();
    initTalkHistory();   /* v803 — 뒤로가기 앱 이탈 방지 히스토리 가드 */
    greeting();
    updateRekki();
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
    if (/(배경|효과|분위기|테마|이펙트).{0,6}(켜|온|on|보여|나와|다시|살려)/.test(t)) return { kind: 'bgfx', action: 'on' };
    if (/^효과(를|좀)?(꺼|끄|켜)(줘|봐|요)?$/.test(t)) return { kind: 'bgfx', action: (t.indexOf('꺼') >= 0 || t.indexOf('끄') >= 0) ? 'off' : 'on' };
    if (/(크리스마스|성탄|산타|캐롤)/.test(t) && !/(노래|틀어|재생|듣)/.test(t)) return { kind: 'bgfx', action: 'xmas' };
    var isSnow = /(눈|폭설|함박눈|눈꽃|겨울).{0,10}(느낌|분위기|효과|테마|배경|보여|꾸미|내려|와|와줘)/.test(t);
    if (isSnow && !/(알려|어때|오는지|오나|왔|예보)/.test(t)) return { kind: 'bgfx', action: 'snow' };
    var isRain = /(비|빗|장마|우천).{0,10}(느낌|분위기|효과|테마|배경|보여|꾸미|내려|와|와줘)/.test(t);
    if (isRain && !/(알려|어때|오는지|오나|왔|예보)/.test(t)) return { kind: 'bgfx', action: 'rain' };
    if (hasBg && /(눈|snow)/i.test(t)) return { kind: 'bgfx', action: 'snow' };
    if (hasBg && /(비|rain)/i.test(t)) return { kind: 'bgfx', action: 'rain' };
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
  var mm = { n: 4, layout: [], audio: 0, wall: false, drag: null, pressTimer: 0, pressStart: null, swallowUntil: 0, io: null, tiles: [] };
  var MM_KINDS = {
    youtube: { label: '유튜브', ico: '▶', view: 'youtube' },
    news:    { label: '뉴스',   ico: '📰', view: null },
    cctv:    { label: 'CCTV',   ico: '📹', view: 'cctv' },
    video:   { label: '영상',   ico: '🎬', view: null },
    route:   { label: '경로·지도', ico: '🗺️', view: 'route' },
    fee:     { label: '표준 요금표', ico: '🧾', view: 'fee' },
    naver:   { label: '네이버', ico: '🟢', view: 'naver' }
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
    h += '<span class="pin" aria-hidden="true">📍</span></div>';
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
    else if (kind === 'video') body = '<video class="tr-mm-vid" muted playsinline loop autoplay preload="metadata" src="assets/rekki-family-movie-v794.mp4"></video>';
    else if (kind === 'cctv') body = '<div class="tr-mm-ph">CCTV 찾는 중…</div>';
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
  }
  function mmApplyAudio() { if (mmGrid) $$('.tr-mm-tile', mmGrid).forEach(mmApplyAudioTile); }
  function mmLoadTile(tile) {
    var kind = tile.getAttribute('data-kind');
    var body = $('.tr-mm-body', tile); if (!body) return;
    if (kind === 'youtube' || kind === 'news') {
      mmYtId(kind).then(function (id) {
        if (!tile.parentNode) return;
        if (!id) { body.innerHTML = '<div class="tr-mm-ph">영상을 찾지 못했어요</div>'; return; }
        var f = document.createElement('iframe');
        f.className = 'tr-mm-yt'; f.setAttribute('data-vid', id);
        f.setAttribute('title', (MM_KINDS[kind] && MM_KINDS[kind].label) || '영상');
        f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
        f.setAttribute('allowfullscreen', '');
        f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        f.src = 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&mute=1&playsinline=1&rel=0&loop=1&playlist=' + encodeURIComponent(id) + '&enablejsapi=1';
        body.innerHTML = ''; body.appendChild(f);
        mmApplyAudioTile(tile);
        if (state.view === 'multi' && !tile.classList.contains('is-offscreen')) mmResumeTile(tile);
      });
    } else if (kind === 'cctv') {
      fetchCctvDoc(false).then(function (doc) {
        if (!tile.parentNode) return;
        var items = (doc && doc.items) || [];
        var it = items[0];
        if (!it) { body.innerHTML = '<div class="tr-mm-ph">주변 도로 CCTV가 없어요</div>'; return; }
        if (it.kind === 'img') {
          var im = document.createElement('img'); im.className = 'tr-mm-vid'; im.src = it.stream; im.alt = '';
          body.innerHTML = ''; body.appendChild(im); return;
        }
        var v = makeVideo();
        v.className = 'tr-mm-vid';
        body.innerHTML = ''; body.appendChild(v);
        try {
          if (window.Hls && window.Hls.isSupported()) {
            var h = new window.Hls({ lowLatencyMode: false, maxBufferLength: 6 });
            h.loadSource(it.stream); h.attachMedia(v); tile._mmHls = h;
          } else { v.src = it.stream; }
        } catch (eC) { try { v.src = it.stream; } catch (eC2) {} }
        try { var pl = v.play(); if (pl && pl.catch) pl.catch(function () {}); } catch (eC3) {}
      });
    }
  }
  function mmPauseTile(t) {
    if (!t) return;
    var v = $('video', t);
    if (v) { try { v.pause(); } catch (e) {} }
    if (t._mmHls) { try { t._mmHls.stopLoad(); } catch (e2) {} }
    mmYtCmd(t, 'pauseVideo');
  }
  function mmResumeTile(t) {
    if (!t || state.view !== 'multi') return;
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
    try { window.__talkMmLayout = mm.layout.slice(); window.__talkMulti = { n: mm.n, layout: mm.layout.slice(), audio: mm.audio, wall: !!mm.wall }; } catch (eSwap) {}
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
        try { window.__talkMulti.audio = mm.audio; } catch (e0) {}
        return;
      }
      var full = t.closest('.tr-mm-full');
      if (full || t.closest('.tr-mm-naver button') || t.closest('.tr-mm-body')) {
        e.preventDefault();
        mmExpandTile(tile);
      }
    });
  }
  function mmExpandTile(tile) {
    var kind = tile ? tile.getAttribute('data-kind') : '';
    var v = (MM_KINDS[kind] && MM_KINDS[kind].view) || (kind === 'naver' ? 'naver' : '');
    if (!v) return;
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openViewFrom(v, 'right');
    noteActivity(); updateAuto();
    try { window.__talkMmExpand = kind; } catch (e) {}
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
    mmObserve();
    if (mmSub) mmSub.textContent = (mm.wall ? '유튜브 비디오월 · ' : '') + n + '분할 · 꾹 눌러 자리 바꾸기';
    try { window.__talkMulti = { n: n, layout: mm.layout.slice(), audio: mm.audio, wall: !!mm.wall }; } catch (e) {}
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
    n = Math.max(2, Math.min(6, Number(n) || 4));
    mm.n = n; mm.wall = !!opts.wall;
    mm.layout = (layout && layout.length ? layout : (MM_PRESET[n] || MM_PRESET[4])).slice(0, n);
    while (mm.layout.length < n) mm.layout.push('youtube');
    mm.audio = mmDefaultAudio(mm.layout);
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    openView('multi', { raw: '' });   /* openView 가 mmRender 를 부른다 */
    noteActivity(); updateAuto();
    try { console.log('[talk] multi ' + n + ' → ' + mm.layout.join('+')); } catch (e) {}
    return { n: mm.n, layout: mm.layout.slice(), wall: !!mm.wall, audio: mm.audio };
  }
  function mmNumFromText(t) {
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
  function matchMultiCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var hasYt = /(유튜브|유투브|youtube)/i.test(t);
    var hasCctv = /(cctv|씨씨티브이)/i.test(t);
    var hasSplit = /(분할|멀티|멀티뷰|멀티모니터|쪼개|비디오월|나눠|나누어|등분|스플릿)/.test(t);
    if (!hasSplit) return null;
    if (hasYt && /(쪼개|비디오월|쪼갠|월)/.test(t) && !/\d/.test(t)) {
      return { kind: 'multi', n: 4, layout: ['youtube', 'youtube', 'youtube', 'youtube'], wall: true, label: '유튜브 비디오월' };
    }
    var n = mmNumFromText(t);
    if (!n && /(멀티|분할|나눠|스플릿)/.test(t)) n = 4;
    if (!n) return null;
    if (hasCctv && n === 6) return { kind: 'multi', cctv6: true, n: 6, label: 'CCTV 6분할' };
    if (hasYt && n === 4) return { kind: 'multi', n: 4, layout: MM_YT4.slice(), label: '4채널 멀티' };
    if (hasYt && n === 2) return { kind: 'multi', n: 2, layout: ['youtube', 'news'], label: '유튜브 2분할' };
    if (hasCctv) {
      var l = ['cctv'], p = MM_PRESET[n] || MM_PRESET[4];
      for (var i = 1; i < n; i++) { var k = p[(i - 1) % p.length]; l.push(k === 'cctv' ? 'youtube' : k); }
      return { kind: 'multi', n: n, layout: l.slice(0, n), label: 'CCTV ' + n + '분할' };
    }
    return { kind: 'multi', n: n, layout: (MM_PRESET[n] || MM_PRESET[4]).slice(), label: n + '분할' };
  }
  function applyMultiCmd(cmd) {
    if (!cmd) return null;
    if (cmd.cctv6) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      openView('cctv', { raw: '' });
      noteActivity(); updateAuto();
      return { cctv6: true, n: 6, layout: ['cctv'], label: 'CCTV 6분할' };
    }
    return openMulti(cmd.n, cmd.layout, { wall: !!cmd.wall });
  }
  function multiReplyText(res) {
    if (!res) return '네!';
    if (res.cctv6) return '네! 도로 CCTV 6분할 화면을 위 모니터에 펼쳤어요.';
    var nm = res.wall ? '유튜브 비디오월' : (res.n + '분할 멀티 모니터');
    return '네! ' + nm + '를 위 모니터에 펼쳤어요. 꾹 눌러 끌면 칸 자리를 바꿀 수 있고, 소리는 🔊 한 칸만 나와요.';
  }
  function initMulti() {
    if (mmHomeBtn) mmHomeBtn.addEventListener('click', function () { openView('home'); });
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
  }
  function openFeedback() {
    initFeedback();
    if (!fbEl) return false;
    fbEl.hidden = false;
    try { fbEl.classList.add('is-on'); } catch (e) {}
    try { window.__talkFeedbackOpen = true; } catch (e2) {}
    try { syncHistory(); } catch (eH1) {}   /* v804 — 뒤로가기 1단계 */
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
  function openReelAd() {
    if (state.rec) stopRec('cancel');
    if (state.speaking) stopSpeak(false);
    state.nationwide = false;
    openView('reel', { raw: '' });
    ensureViewExpanded('reel');
    if (reelVideo) {
      try { reelVideo.currentTime = 0; } catch (eRv0) {}
      try { reelVideo.muted = !!state.muted; reelVideo.volume = state.muted ? 0 : Math.max(0, Math.min(1, state.vol)); } catch (eRv1) {}
      try {
        var p = reelVideo.play();
        if (p && p.catch) p.catch(function () { try { reelVideo.muted = true; reelVideo.play(); } catch (eRv2) {} });
      } catch (eRv3) {}
    }
    if (reelSub) reelSub.textContent = '소리 켜고 전체 버전으로 재생 중';
    noteActivity(); updateAuto();
    try { window.__talkReelOpen = true; } catch (eRv4) {}
    try { console.log('[talk] reel ad open'); } catch (eRv5) {}
  }
  function closeReelAd() {
    if (reelVideo) { try { reelVideo.pause(); } catch (eRc0) {} }
    try { window.__talkReelOpen = false; } catch (eRc1) {}
    if (state.view === 'reel') openView('home', { raw: '' });
    noteActivity(); updateAuto();
  }
  if (reelVideo) {
    reelVideo.addEventListener('ended', function () { closeReelAd(); });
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
    route:   { tag: '지도',   ph: '여기에 출발지·도착지를 적거나 말씀하세요', ex: ['매송 IC에서 천안 IC까지', '수원역 가는 길'] },
    youtube: { tag: '유튜브', ph: '듣고 싶은 노래·영상을 적거나 말씀하세요', ex: ['이선희 소녀의 기도 틀어줘', '트로트 신나는 노래'] },
    naver:   { tag: '네이버', ph: '네이버에서 찾을 내용을 적거나 말씀하세요', ex: ['안산 대형렉카 검색해줘', '주변 정비소 찾아줘'] },
    cctv:    { tag: 'CCTV',   ph: '보고 싶은 도로를 적거나 말씀하세요', ex: ['경부고속도로 CCTV 보여줘', '6분할로 열어줘'] },
    fee:     { tag: '요금표', ph: '톤수와 거리를 적거나 말씀하세요', ex: ['5톤 30km 요금 얼마야', '야간 할증 포함 견적'] }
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
  /* v805 — 사용자가 직접 입력칸에 타이핑할 때만 미세 '탁탁탁' 타건음(Web Audio · 외부 파일 0KB · 쉿/음악 재생 중 자동 무음) */
  var keySndCtx = null;
  function keyClickSound() {
    try {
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
    textInput.addEventListener('input', function () { if (textInput.value) keyClickSound(); });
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
        html += '<img class="tr-tile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + wx + '/' + ty + '.png" style="left:' + (tx * 256 - left).toFixed(0) + 'px;top:' + (ty * 256 - top).toFixed(0) + 'px">';
      }
    }
    html += '<span class="tr-map-here" aria-hidden="true"></span>';
    html += '<span class="tr-map-attr">© OpenStreetMap</span></div>';
    host.innerHTML = html;
    state.baseMap = { lat: lat, lng: lng, z: z };
    try { window.__talkBaseMap = { lat: lat, lng: lng, z: z, tiles: (html.match(/tr-tile/g) || []).length }; } catch (eBm0) {}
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
  var QD_BIZ = { name: '렉카연대 긴급출동 서비스', ceo: '목인수', no: '348-12-03479', tel: '1599-4984', addr: '경기도 안산시 상록구 정재로1길 14, 402호' };
  var QD_CONSENT_TEXT = '상기인은 위 차량의 구난을 위해 렉카연대 업체에서 구난하는 것에 동의하며, 현장 여건(특수작업·장비·대기·적재물 수습 등)에 따라 국토교통부 표준요금 외에 추가적인 요금이 발생될 수 있음을 안내받았고, 이 추가 요금에 대해 동의합니다.';
  var qdState = { sigInk: false, drawing: false, last: null, lastPng: '' };

  var QUICK_INFO = {
    docs: { t: '만능 문서·동의서', d: '현장에서 바로 쓰는 서류를 골라 주세요.', btns: [['구난동의서 열기', 'consent'], ['요금 계산기 열기', 'fee'], ['표준 요금표 보기', 'feeview']] },
    box: { t: '만능 문서함(서류함)', d: '현장에서 바로 쓰는 서류를 골라 주세요.', btns: [['구난동의서 열기', 'consent'], ['요금 계산기 열기', 'fee'], ['표준 요금표 보기', 'feeview']] },
    reg: { t: '업체·고객 등록', d: '업체·고객 등록은 사업자등록증 한 장으로 자동 입력할 수 있어요. 지금 바로 본 앱에서 열어 드려요.', btns: [['본 앱 새 창에서 열기', 'openapp']] },
    carreg: { t: '내 차 등록', d: '내 차 정보를 등록하면 요금 계산·견적이 빨라져요.', btns: [['요금 계산기 열기', 'fee'], ['본 앱 새 창에서 열기', 'openapp']] },
    carinfo: { t: '내 차 정보', d: '등록된 내 차 정보를 확인해요.', btns: [['요금 계산기 열기', 'fee'], ['본 앱 새 창에서 열기', 'openapp']] },
    grp: { t: '가족·모임방', d: '가족·모임방은 본 앱에서 초대로 함께 쓸 수 있어요.', btns: [['본 앱 새 창에서 열기', 'openapp']] },
    card: { t: '명함 저장', d: '명함을 찍으면 이름·전화·이메일을 읽어 저장해요.', btns: [['만능 카메라로 명함 찍기', 'cam'], ['본 앱 새 창에서 열기', 'openapp']] },
    call: { t: '전화·비상콜', d: '고객센터 1599-4984 · 긴급 상황이면 119.', btns: [['1599-4984 전화 걸기', 'tel:15994984'], ['119 전화 걸기', 'tel:119']] },
    sos: { t: '긴급 비상콜', d: '지금 긴급 상황이면 바로 전화해 주세요.', btns: [['1599-4984 전화 걸기', 'tel:15994984'], ['119 전화 걸기', 'tel:119']] },
    promo: { t: '광고·제휴 안내', d: '렉카연대 광고·제휴 문의는 1599-4984로 연락해 주세요.', btns: [['1599-4984 전화 걸기', 'tel:15994984']] },
    radio: { t: '라디오·음악', d: '유튜브에서 음악·라디오를 바로 틀어 드려요.', btns: [['유튜브 열기', 'youtube']] },
    'fn:rkMsgOpen': { t: '레키 메신저', d: '레키 메신저는 본 앱에서 가족·모임과 함께 대화해요.', btns: [['본 앱 새 창에서 열기', 'openapp']] },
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
    if (k === 'openapp') { try { window.open('./index.html?app=1', '_blank', 'noopener'); } catch (eQa0) {} try { window.__talkOpenApp = (window.__talkOpenApp || 0) + 1; } catch (eQa1) {} return; }
    if (k.indexOf('tel:') === 0) { try { window.location.href = k; } catch (eQa2) {} return; }
  }

  /* ── 요금 계산기 (표준요금표 FEE_ROWS 기반 · 초경량 직통) ── */
  var FEE_SEC_NAME = ['2.5톤 미만', '2.5~4톤', '4~8톤 · 5톤 공차', '8~12톤 · 5톤 적재', '12톤 이상 · 트레일러'];
  function feeBaseFor(km, secIdx) {
    km = Number(km) || 0; if (km < 10) km = 10;
    if (km <= 100) {
      var r = Math.min(19, Math.max(0, Math.ceil(km / 5) - 1));
      return FEE_ROWS[r][1][secIdx] || 0;
    }
    var top = FEE_ROWS[19][1][secIdx] || 0, inc5 = (FEE_ROWS[19][1][secIdx] || 0) - (FEE_ROWS[18][1][secIdx] || 0);
    var extra = Math.ceil((km - 100) / 10) * inc5 * 2;
    return top + extra;
  }
  function feeCalcRead() {
    var $ = function (id) { return document.getElementById(id); };
    var sec = Number(($('feeSec') || {}).value || 1) - 1; if (sec < 0 || sec > 4) sec = 0;
    var km = Number(String(($('feeKm') || {}).value || '10').replace(/[^\d.]/g, '')) || 10;
    var base = feeBaseFor(km, sec);
    var pct = 0, items = [];
    [['feeNight', 30, '야간 30%'], ['feeHoli', 30, '휴일 30%'], ['feeHwy', 10, '고속도로 본선 10%'], ['feeWx', 30, '악천후 30%'], ['feeSpecial', 30, '특수용도형 30%'], ['feeLoad', 30, '적재 12톤+ 30%']].forEach(function (a) {
      var el = $(a[0]); if (el && el.checked) { pct += a[1]; items.push(a[2]); }
    });
    var sur = Math.round(base * pct / 100);
    var total = base + sur;
    var out = $('feeCalcOut');
    if (out) {
      out.innerHTML = '<div class="tr-fc-row"><span>기본 요금 (' + FEE_SEC_NAME[sec] + ' · ' + km + 'km)</span><b>' + won(base) + '</b></div>'
        + '<div class="tr-fc-row"><span>할증 ' + pct + '%' + (items.length ? ' · ' + items.join(' · ') : '') + '</span><b>' + won(sur) + '</b></div>'
        + '<div class="tr-fc-row total"><span>합계 (부가세 포함)</span><b>' + won(total) + '</b></div>'
        + '<p class="tr-fc-note">참고용 · 최종 금액은 현장에서 기사님과 합의해 주세요. (야간·휴일 합산 최대 60%)</p>';
    }
    try { window.__talkFeeCalc = { km: km, sec: sec + 1, base: base, pct: pct, sur: sur, total: total }; } catch (eFc0) {}
    return { km: km, sec: sec + 1, base: base, pct: pct, sur: sur, total: total };
  }
  function openFeeCalcPanel() {
    ensureQuickDom();
    var card = document.getElementById('qdCard');
    if (!card) return false;
    card.innerHTML = '<div class="tr-qd-hd"><b>표준요금 계산기</b><span>국토교통부 구난요금 (부가세 포함)</span><button type="button" class="tr-qd-x" data-qdx="1" aria-label="닫기">✕</button></div>'
      + '<div class="tr-fc-body">'
      + '<label class="tr-fc-f"><span>구간 (톤수)</span><select id="feeSec">' + FEE_SEC_NAME.map(function (n, i) { return '<option value="' + (i + 1) + '">' + (i + 1) + '구간 · ' + n + '</option>'; }).join('') + '</select></label>'
      + '<label class="tr-fc-f"><span>견인 거리 (km)</span><input id="feeKm" type="number" inputmode="decimal" min="1" max="500" value="10"></label>'
      + '<div class="tr-fc-chks">' + [['feeNight', '야간 30%'], ['feeHoli', '휴일 30%'], ['feeHwy', '고속도로 10%'], ['feeWx', '악천후 30%'], ['feeSpecial', '특수용도형 30%'], ['feeLoad', '적재 12톤+ 30%']].map(function (a) { return '<label><input type="checkbox" id="' + a[0] + '">' + a[1] + '</label>'; }).join('') + '</div>'
      + '<div class="tr-fc-out" id="feeCalcOut" aria-live="polite"></div>'
      + '</div>'
      + '<div class="tr-qd-ft"><button type="button" class="tr-qd-go" id="feeCalcToConsent">구난동의서에 넣기</button><button type="button" class="tr-qd-ghost" data-qdx="1">닫기</button></div>';
    ['feeSec', 'feeKm', 'feeNight', 'feeHoli', 'feeHwy', 'feeWx', 'feeSpecial', 'feeLoad'].forEach(function (id) {
      var el = document.getElementById(id); if (el) { el.addEventListener('input', feeCalcRead); el.addEventListener('change', feeCalcRead); }
    });
    qdShow('fee');
    feeCalcRead();
    try { console.log('[talk] fee calc direct'); } catch (eFc1) {}
    return true;
  }
  function feeCalcToConsent() {
    var r = feeCalcRead();
    openConsentPanel();
    var tot = document.getElementById('cs-total'); if (tot) tot.value = String(r.total);
    var fee = document.getElementById('cs-fee');
    if (fee) fee.value = FEE_SEC_NAME[r.sec - 1] + ' · ' + r.km + 'km\n기본 ' + won(r.base) + ' + 할증 ' + r.pct + '% ' + won(r.sur) + ' = ' + won(r.total);
  }

  /* ── 구난동의서 [별지 제15호서식] — 초경량 직통 패널 + 서명 + PNG ── */
  function qdPad2(n) { return (n < 10 ? '0' : '') + n; }
  function qdNowStamp() { var d = new Date(); return d.getFullYear() + '.' + qdPad2(d.getMonth() + 1) + '.' + qdPad2(d.getDate()) + ' ' + qdPad2(d.getHours()) + ':' + qdPad2(d.getMinutes()); }
  function qdVal(id) { var e = document.getElementById(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
  function openConsentPanel() {
    ensureQuickDom();
    var card = document.getElementById('qdCard');
    if (!card) return false;
    var lastTruck = ''; try { lastTruck = localStorage.getItem('rk_consent_truck_v1') || ''; } catch (eC0) {}
    card.innerHTML = '<div class="tr-cs-head">'
      + '<div class="tr-cs-ht"><i>국토교통부 표준요금 기준 · 차량 구난</i><b>구 난 동 의 서</b></div>'
      + '<div class="tr-cs-hr"><em>[별지 제15호서식]</em><span>' + QD_BIZ.name + ' ' + QD_BIZ.tel + '</span><small id="csWhen">' + qdNowStamp() + '</small></div>'
      + '<button type="button" class="tr-qd-x tr-cs-x" data-qdx="1" aria-label="닫기">✕</button></div>'
      + '<div class="tr-cs-body">'
      + '<div class="tr-cs-grid">'
      + '<label><span>사고 차량 번호</span><input id="cn-car" placeholder="예: 12가3456" autocomplete="off"></label>'
      + '<label><span>차주(운전자) 성명</span><input id="cn-owner" placeholder="성명" autocomplete="off"></label>'
      + '<label><span>사고 장소</span><input id="cn-place" placeholder="사고 장소" autocomplete="off"></label>'
      + '<label><span>구난형 차량 번호</span><input id="cn-truck" placeholder="예: 82가0291" value="' + esc(lastTruck) + '" autocomplete="off"></label>'
      + '<label><span>구난 일시</span><input id="cn-when" value="' + esc(qdNowStamp()) + '" autocomplete="off"></label>'
      + '</div>'
      + '<section class="tr-cs-sec"><h4>구난 업체 정보</h4><p>' + QD_BIZ.name + ' · 대표 ' + QD_BIZ.ceo + ' · 사업자등록번호 ' + QD_BIZ.no + '<br>대표전화 ' + QD_BIZ.tel + ' · ' + QD_BIZ.addr + '</p></section>'
      + '<section class="tr-cs-sec"><h4>구난 요금 및 세부 내역</h4>'
      + '<div class="tr-cs-fee"><input id="cs-total" inputmode="numeric" placeholder="총 금액(원)"><textarea id="cs-fee" rows="2" placeholder="예: 5톤 · 30km · 기본 119,100 + 야간 30% = 154,830원"></textarea></div></section>'
      + '<section class="tr-cs-sec"><h4>동의 문구</h4><p class="tr-cs-agree">' + esc(QD_CONSENT_TEXT) + '</p></section>'
      + '<section class="tr-cs-sec"><h4>차주(운전자) 서명</h4>'
      + '<div class="tr-cs-signwrap"><canvas id="cnSign" class="tr-cs-sign" aria-label="차주 서명판"></canvas><span class="tr-cs-sigph" id="cnSignPh">손가락으로 서명해 주세요</span></div>'
      + '<button type="button" class="tr-cs-clear" id="cnSignClear">서명 지우기</button></section>'
      + '</div>'
      + '<div class="tr-qd-ft"><button type="button" class="tr-qd-go" id="consentPngBtn">이미지로 저장 (PNG)</button><button type="button" class="tr-qd-ghost" data-qdx="1">닫기</button></div>'
      + '<div class="tr-cs-prev" id="cnPngPrev" hidden></div>';
    qdShow('consent');
    initConsentSign();
    try { window.__talkConsentOpen = true; } catch (eC1) {}
    try { console.log('[talk] consent direct'); } catch (eC2) {}
    return true;
  }
  function initConsentSign() {
    var cv = document.getElementById('cnSign'); if (!cv) return;
    qdState.sigInk = false; qdState.drawing = false; qdState.last = null;
    var rect = cv.getBoundingClientRect(); var w = Math.max(260, Math.round(rect.width || 320)), h = Math.max(110, Math.round(rect.height || 120));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2d4d';
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left), y: (e.clientY - r.top) }; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); qdState.drawing = true; qdState.last = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (eCv0) {} });
    cv.addEventListener('pointermove', function (e) {
      if (!qdState.drawing) return; var p = pt(e);
      ctx.beginPath(); ctx.moveTo(qdState.last.x, qdState.last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      qdState.last = p; qdState.sigInk = true;
      var ph = document.getElementById('cnSignPh'); if (ph) ph.style.display = 'none';
    });
    function end() { qdState.drawing = false; }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
  }
  function clearConsentSign() {
    var cv = document.getElementById('cnSign'); if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
    qdState.sigInk = false; var ph = document.getElementById('cnSignPh'); if (ph) ph.style.display = '';
  }
  function qdWrap(ctx, text, maxW) {
    var out = [], cur = '';
    String(text || '').split(/\n/).forEach(function (line) {
      var words = line.split(' ');
      var s0 = '';
      words.forEach(function (wd) {
        var tryS = s0 ? (s0 + ' ' + wd) : wd;
        if (ctx.measureText(tryS).width > maxW && s0) { out.push(s0); s0 = wd; }
        else s0 = tryS;
      });
      out.push(s0);
    });
    return out;
  }
  function consentCanvasDraw() {
    var W = 900, H = 1240, P = 40;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
    var FT = '"Pretendard","Noto Sans KR","Malgun Gothic",sans-serif';
    function rr(bx, by, bw, bh, r) { x.beginPath(); x.moveTo(bx + r, by); x.arcTo(bx + bw, by, bx + bw, by + bh, r); x.arcTo(bx + bw, by + bh, bx, by + bh, r); x.arcTo(bx, by + bh, bx, by, r); x.arcTo(bx, by, bx + bw, by, r); x.closePath(); }
    var when = qdVal('cn-when') || qdNowStamp();
    /* 헤더 — 기존 [별지 제15호서식] 오션 블루 그라데이션 */
    var headH = 150, g = x.createLinearGradient(P, P, P + W * 0.78, P + headH);
    g.addColorStop(0, '#1d4ed8'); g.addColorStop(0.52, '#1f66d8'); g.addColorStop(1, '#0284c7');
    x.fillStyle = g; rr(P, P, W - P * 2, headH, 22); x.fill();
    x.fillStyle = 'rgba(255,255,255,.72)'; x.font = '700 21px ' + FT; x.fillText('국토교통부 표준요금 기준 · 차량 구난', P + 30, P + 44);
    x.fillStyle = '#ffffff'; x.font = '900 46px ' + FT; x.fillText('구 난 동 의 서', P + 30, P + 102);
    x.textAlign = 'right';
    x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '800 22px ' + FT; x.fillText('[별지 제15호서식]', W - P - 30, P + 42);
    x.fillStyle = 'rgba(255,255,255,.9)'; x.font = '700 19px ' + FT; x.fillText(QD_BIZ.name + ' ' + QD_BIZ.tel, W - P - 30, P + 78);
    x.fillStyle = '#d9f6ff'; x.font = '900 21px ' + FT; x.fillText(when, W - P - 30, P + 112);
    x.textAlign = 'left';
    var y = P + headH + 26;
    /* 정보 표 — 사고 차량 번호 · 차주 · 사고 장소 · 구난 일시 · 구난형 차량 번호 */
    var rows = [['사고 차량 번호', qdVal('cn-car') || '—'], ['차주(운전자) 성명', qdVal('cn-owner') || '—'], ['사고 장소', qdVal('cn-place') || '—'], ['구난 일시', when], ['구난형 차량 번호', qdVal('cn-truck') || '—']];
    var vx = P + 276, vW = W - P - 30 - vx, rowH = [];
    x.font = '800 23px ' + FT;
    rows.forEach(function (r) { rowH.push(Math.max(58, qdWrap(x, r[1], vW).length * 32 + 26)); });
    var tblH = rowH.reduce(function (a, b) { return a + b; }, 0);
    x.fillStyle = '#f8fbff'; x.strokeStyle = '#d7e6fb'; x.lineWidth = 1.6; rr(P, y, W - P * 2, tblH, 16); x.fill(); x.stroke();
    var ry = y;
    rows.forEach(function (r, i) {
      if (i > 0) { x.strokeStyle = '#e6effb'; x.beginPath(); x.moveTo(P + 18, ry); x.lineTo(W - P - 18, ry); x.stroke(); }
      x.fillStyle = '#54688a'; x.font = '800 20px ' + FT; x.fillText(r[0], P + 26, ry + rowH[i] / 2 + 7);
      x.fillStyle = '#171122'; x.font = '800 23px ' + FT;
      var ls = qdWrap(x, r[1], vW); ls.forEach(function (ln, j) { x.fillText(ln, vx, ry + rowH[i] / 2 + 8 + (j - (ls.length - 1) / 2) * 32); });
      ry += rowH[i];
    });
    x.strokeStyle = '#e3eefc'; x.beginPath(); x.moveTo(vx - 18, y + 10); x.lineTo(vx - 18, y + tblH - 10); x.stroke();
    y += tblH + 22;
    /* 구난 업체 정보 */
    var bizH = 118; x.fillStyle = '#fffdfe'; x.strokeStyle = '#f2d3e0'; rr(P, y, W - P * 2, bizH, 16); x.fill(); x.stroke();
    x.fillStyle = '#9d174d'; x.font = '900 18px ' + FT; x.fillText('구난 업체 정보', P + 30, y + 32);
    x.fillStyle = '#171122'; x.font = '900 23px ' + FT; x.fillText(QD_BIZ.name + ' · 대표 ' + QD_BIZ.ceo, P + 30, y + 64);
    x.fillStyle = '#4a4453'; x.font = '700 19px ' + FT; x.fillText('사업자등록번호 ' + QD_BIZ.no + ' · 대표전화 ' + QD_BIZ.tel, P + 30, y + 90);
    x.fillText(QD_BIZ.addr, P + 30, y + 112);
    y += bizH + 20;
    /* 구난 요금 및 세부 내역 */
    var tot = qdVal('cs-total'), feeTxt = qdVal('cs-fee') || '요금 내역을 입력하면 여기에 표시됩니다.';
    x.font = '700 20px ' + FT; var feeLines = qdWrap(x, feeTxt, W - P * 2 - 60).slice(0, 5);
    var feeH = 74 + feeLines.length * 30 + 22;
    x.fillStyle = '#f8fbff'; x.strokeStyle = '#d7e6fb'; rr(P, y, W - P * 2, feeH, 16); x.fill(); x.stroke();
    x.fillStyle = '#0b2d4d'; x.font = '900 19px ' + FT; x.fillText('구난 요금 및 세부 내역', P + 30, y + 32);
    x.textAlign = 'right'; x.fillStyle = '#1d4ed8'; x.font = '900 26px ' + FT;
    x.fillText(tot ? (/[원]/.test(tot) ? tot : (Number(String(tot).replace(/[^\d]/g, '')) ? Number(String(tot).replace(/[^\d]/g, '')).toLocaleString('ko-KR') + '원' : tot)) : '금액 미입력', W - P - 30, y + 34);
    x.textAlign = 'left'; x.fillStyle = '#3b4a63'; x.font = '700 20px ' + FT;
    feeLines.forEach(function (ln, i) { x.fillText(ln, P + 30, y + 64 + i * 30); });
    y += feeH + 20;
    /* 동의 문구 */
    x.font = '700 21px ' + FT; var agLines = qdWrap(x, QD_CONSENT_TEXT, W - P * 2 - 60);
    var agH = 70 + agLines.length * 34 + 18;
    x.fillStyle = '#f8fafc'; x.strokeStyle = '#dbe6f2'; rr(P, y, W - P * 2, agH, 16); x.fill(); x.stroke();
    x.fillStyle = '#0b2d4d'; x.font = '900 19px ' + FT; x.fillText('동의 문구', P + 30, y + 32);
    x.fillStyle = '#1f2937'; x.font = '700 21px ' + FT;
    agLines.forEach(function (ln, i) { x.fillText(ln, P + 30, y + 66 + i * 34); });
    y += agH + 20;
    /* 서명 */
    var signH = 190; x.fillStyle = '#ffffff'; x.strokeStyle = '#cbd5e1'; rr(P, y, W - P * 2, signH, 16); x.fill();
    x.strokeStyle = '#94a3b8'; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(P + 18, y + 18); x.lineTo(W - P - 18, y + 18); x.lineTo(W - P - 18, y + signH - 18); x.lineTo(P + 18, y + signH - 18); x.closePath(); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#54688a'; x.font = '900 19px ' + FT; x.fillText('차주(운전자) 서명', P + 30, y + 38);
    var scv = document.getElementById('cnSign');
    if (qdState.sigInk && scv) {
      try { x.drawImage(scv, P + 200, y + 30, W - P * 2 - 230, signH - 50); } catch (eCg0) {}
    } else {
      x.fillStyle = '#94a3b8'; x.font = '800 22px ' + FT; x.textAlign = 'center'; x.fillText('서명 미완료 — 서명판에서 차주 서명을 받아 주세요', W / 2, y + signH / 2 + 8); x.textAlign = 'left';
    }
    y += signH + 24;
    /* 바닥글 */
    x.fillStyle = '#64748b'; x.font = '700 17px ' + FT;
    x.fillText('본 동의서는 국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1 시행 · 부가세 포함) 기준으로 작성했습니다.', P + 4, H - 62);
    x.fillStyle = '#0b2d4d'; x.font = '900 18px ' + FT; x.fillText('렉카연대 긴급출동 서비스 · 전국 24시간 구난 | 견인 · 1599-4984', P + 4, H - 34);
    return cv;
  }
  function consentPngOpen() {
    var cv = null;
    try { cv = consentCanvasDraw(); } catch (eCp0) { cv = null; }
    if (!cv) { showToast('동의서 이미지를 만들지 못했어요'); return false; }
    var url = cv.toDataURL('image/png');
    qdState.lastPng = url;
    var car = qdVal('cn-car') || '차량';
    var d = new Date();
    var fn = '구난동의서_' + car.replace(/\s+/g, '') + '_' + d.getFullYear() + qdPad2(d.getMonth() + 1) + qdPad2(d.getDate()) + '.png';
    var prev = document.getElementById('cnPngPrev');
    if (prev) {
      prev.hidden = false;
      prev.innerHTML = '<img src="' + url + '" alt="구난동의서 미리보기"><div class="tr-cs-prevft"><a class="tr-qd-go" id="cnPngDl" download="' + esc(fn) + '" href="' + url + '">내 폰에 저장 (PNG)</a><button type="button" class="tr-qd-ghost" id="cnPngClose">미리보기 닫기</button></div>';
      var cl = document.getElementById('cnPngClose'); if (cl) cl.addEventListener('click', function () { prev.hidden = true; });
      prev.scrollIntoView({ block: 'end' });
    }
    try { window.__talkConsentPng = { len: url.length, w: cv.width, h: cv.height, name: fn, hasInk: !!qdState.sigInk }; } catch (eCp1) {}
    try { console.log('[talk] consent png'); } catch (eCp2) {}
    return true;
  }

  /* ── 빠른 안내 시트(나머지 고객용 gate/fn) ── */
  function openQuickSheet(key, name) {
    ensureQuickDom();
    var info = QUICK_INFO[key] || { t: name || '빠른 메뉴', d: '지금 바로 아래 버튼으로 이어서 열 수 있어요.', btns: [['본 앱 새 창에서 열기', 'openapp']] };
    var card = document.getElementById('qdCard');
    if (!card) return false;
    card.innerHTML = '<div class="tr-qd-hd"><b>' + esc(info.t) + '</b><span>렉카연대 24시</span><button type="button" class="tr-qd-x" data-qdx="1" aria-label="닫기">✕</button></div>'
      + '<div class="tr-qd-body"><p class="tr-qd-desc">' + esc(info.d) + '</p><p class="tr-qd-tel">고객센터 <b>1599-4984</b> · 24시간</p></div>'
      + '<div class="tr-qd-ft tr-qd-btns">' + (info.btns || []).map(function (b) {
        var act = b[1];
        if (act.indexOf('tel:') === 0) return '<a class="tr-qd-go" href="' + act + '">' + esc(b[0]) + '</a>';
        return '<button type="button" class="' + (act === 'openapp' ? 'tr-qd-ghost' : 'tr-qd-go') + '" data-qdact="' + act + '">' + esc(b[0]) + '</button>';
      }).join('') + '</div>';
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
    if (key === 'cctv') { openView('cctv', { raw: '' }); return true; }
    if (key === 'now') { state.nationwide = false; openView('route', { raw: '' }); return true; }
    if (key === 'life') { openView('naver', { query: '네이버에서 날씨 검색해 줘', raw: '날씨' }); return true; }
    if (key === 'faq') return openGuide();
    if (key === 'talk') { closeGlassPanel(true); if (!state.continuous) setContinuous(true); setStatus('말로 다 한다 · 말해 보세요'); setTimeout(function () { try { if (!state.rec && !state.busy && !state.speaking) startRec(); } catch (eDa0) {} }, 120); return true; }
    if (key === 'obs' || key === 'fn:rkPublicOpen') { openNationwideMap(); return true; }
    if (key === 'fn:rkTrOpen' || key === 'docscan') return openTalkCam();
    if (key === 'fn:rkKaraokeOpen') { openView('youtube', { query: '유튜브에서 노래방 인기 트로트 메들리 틀어줘', raw: '노래방' }); return true; }
    if (key === 'fn:rkShortsOpen') { openView('youtube', { query: '유튜브에서 렉카연대 숏폼 틀어줘', raw: '레키 숏폼' }); return true; }
    if (key === 'fn:rkLifeOpen') { openQuickSheet('life', name); return true; }
    if (key === 'search') { openView('naver', { query: '네이버에서 주변 정비소 검색해 줘', raw: '업체 검색' }); return true; }
    if (key.indexOf('tv:') === 0) { openView('youtube', { raw: '' }); return true; }
    return openQuickSheet(key, name);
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
    ytState: ytState, parseYoutubeQuery: parseYoutubeQuery, runYoutubeFromText: runYoutubeFromText,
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
    loadPfFavs: loadPfFavs, togglePfFav: togglePfFav, isPfFav: isPfFav, syncPfFavs: syncPfFavs,
    getPfFavs: function () { return pfFavs.slice(); }, favGridHtml: favGridHtml,
    matchBgFxCmd: matchBgFxCmd, applyBgFxCmd: applyBgFxCmd, bgFx: bgFx, bgFxRender: bgFxRender, bgFxSeason: bgFxSeason, bgFxIsXmas: bgFxIsXmas,
    matchMultiCmd: matchMultiCmd, applyMultiCmd: applyMultiCmd, openMulti: openMulti, multiReplyText: multiReplyText,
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
    SID: SID
  };

  init();
})();
