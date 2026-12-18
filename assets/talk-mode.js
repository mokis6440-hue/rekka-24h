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
  var REKKI_IMG = 'assets/rekki-fam-son-v799.webp?v=799b';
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
  var photoBtn = $('#photoBtn'), photoInput = $('#photoInput');
  var attachRow = $('#attachRow'), attachThumb = $('#attachThumb'), attachX = $('#attachX');
  var cctvGrid = $('#cctvGrid'), cctvSub = $('#cctvSub'), cctvNote = $('#cctvNote'), cctvRefresh = $('#cctvRefresh');
  var routeForm = $('#routeForm'), routeInput = $('#routeInput'), routeSum = $('#routeSum'), routeMap = $('#routeMap'), routeLinks = $('#routeLinks'), routeSub = $('#routeSub'), routeDemo = $('#routeDemo');
  var feeBody = $('#feeBody');
  var naverForm = $('#naverForm'), naverInput = $('#naverInput'), naverOpen = $('#naverOpen');
  var ytForm = $('#ytForm'), ytInput = $('#ytInput'), ytSub = $('#ytSub'), ytFrame = $('#ytFrame');
  var ytEmpty = $('#ytEmpty'), ytList = $('#ytList'), ytFallback = $('#ytFallback'), ytFallbackLink = $('#ytFallbackLink'), ytPlayerWrap = $('#ytPlayerWrap');
  var mainFrame = $('#mainFrame');
  var appLoading = $('#appLoading'), loadTitle = $('#loadTitle'), loadSub = $('#loadSub');
  var contBtn = $('#contBtn'), contLabel = $('#contLabel'), contState = $('#contState');
  var clearChatBtn = $('#clearChatBtn');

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
    mode: 'expanded', pin: false, view: 'home',
    rec: false, thinking: false, speaking: false, busy: false,
    lastActivity: 0, turns: 0, history: [],
    touchUntil: 0, route: null, pendingImage: null,
    speakSeq: 0, recStart: 0,
    continuous: false, contSilent: 0, contTimer: 0,   /* v801m — 연속 대화(핸즈프리) */
    sizeLock: '',                                    /* v801m — 말로 위 화면 크기 조절('' 자동 | full/big/normal/small/hide) */
    chatGen: 0,                                      /* v801n — 채팅방 지우기 세대(지우기 전 요청의 늦은 답이 다시 뜨지 않게) */
    pane: 'center',                                  /* v801p — 위 화면 3칸: center | left(사용법) | right(연관) */
    leftSlot: 'guide',                               /* v801p — 왼쪽 칸 장전(기본 ? 사용법 / 말로 교체) */
    rightSlot: null                                  /* v801p — 오른쪽 칸 장전(null = 화면별 기본 연관 화면) */
  };

  /* ══ 1. 위 화면 자동 말림 + 손잡이 드래그/고정 ═══════════════════════ */
  function setMode(mode) {
    state.mode = mode;
    root.setAttribute('data-mode', mode);
    appPane.style.height = '';
  }
  function noteActivity() { state.lastActivity = Date.now(); }
  function updateAuto() {
    if (state.sizeLock || state.pin || drag) return;
    var talking = state.rec || state.thinking || state.speaking || state.busy;
    var recent = state.lastActivity && (Date.now() - state.lastActivity) < IDLE_MS;
    var want = (talking || recent) ? 'collapsed' : 'expanded';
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
    var raw = opts.raw || '';
    if (changed) {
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
    } else if (state.pane !== 'center') {
      state.pane = 'center'; root.setAttribute('data-pane', 'center'); renderSlots();
    }
    if (name === 'cctv') onShowCctv(opts);
    else if (name === 'route') {
      if (opts.cmd) runRouteFromText(opts.cmd);
      else if (state.route) { cancelLoading(); drawRouteMap(); }
      else { var tkr = showLoading(loadingLabel('route', raw), 260); hideLoading(tkr); }
    } else if (name === 'youtube') {
      if (opts.query != null) state.ytPromise = runYoutubeFromText(opts.query, raw);
      else if (ytState.items.length) {
        if (ytFrame && ytFrame.getAttribute('data-blank') === '1') playYoutube(ytState.idx);
        cancelLoading();
      } else cancelLoading();
    } else if (name === 'naver') {
      if (opts.query != null) setSearchPanel(opts.query, opts.engine);
      if (!naverReady) { naverReady = true; var tkn = showLoading(loadingLabel('naver', raw || opts.query || ''), 260); hideLoading(tkn); }
      else cancelLoading();
    } else if (name === 'fee') {
      if (!feeBuilt) { buildFee(); var tkf = showLoading(loadingLabel('fee', raw), 280); hideLoading(tkf); }
      else cancelLoading();
    } else if (name === 'main') ensureMainFrame(raw);
    else cancelLoading();

    var ms = Math.round((nowMs() - t0) * 10) / 10;
    window.__talkLastSwitchMs = ms;
    try { console.log('[talk] view -> ' + name + ' (' + ms + 'ms' + (changed ? '' : ', cached') + ')'); } catch (e) {}
  }

  function pauseHiddenMedia(active) {
    /* CCTV 는 화면을 떠나면 잠시 멈춤, 돌아오면 다시 재생 (소리는 원래 muted) */
    if (active !== 'cctv') {
      $$('video', cctvGrid).forEach(function (v) { try { v.pause(); } catch (e) {} });
    }
    /* 유튜브 — 다른 화면으로 갈 때 소리가 겹치지 않게 멈추고 비워 둔다(돌아오면 이어서 재생) */
    if (active !== 'youtube' && ytFrame && ytFrame.getAttribute('data-vid') && !ytFrame.hidden) {
      try { ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch (eYp) {}
      try { ytFrame.src = 'about:blank'; } catch (eYb) {}
      ytFrame.setAttribute('data-blank', '1');
      ytFrame.hidden = true;
    }
    /* 본 앱 iframe 은 같은 출처라 숨길 때 안의 미디어를 조용히 정지시킨다 */
    if (active !== 'main') pauseIframeMedia();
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
    mainFrame.setAttribute('src', 'index.html?from=talk');
    setTimeout(function () { if (mainFrame.getAttribute('data-ready') !== '1') fin(); }, 9000);
  }

  chips.forEach(function (c) {
    c.addEventListener('click', function () { openView(c.getAttribute('data-view'), { raw: '' }); noteActivity(); updateAuto(); });
  });
  $('#homeBtn').addEventListener('click', function () { openView('home'); });
  $$('.tr-tile').forEach(function (t) {
    t.addEventListener('click', function () { openView(t.getAttribute('data-goto'), { raw: '' }); });
  });

  /* ══ 4. 도로 CCTV (실제 Worker /api/cctv + HLS 재생) ═════════════════ */
  var cctvState = { doc: null, pos: null, rendered: false, hls: [], loading: false, focus: -1 };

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

  function destroyHls() {
    cctvState.hls.forEach(function (h) { try { h.destroy(); } catch (e) {} });
    cctvState.hls = [];
  }

  function makeVideo() {
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true;
    v.setAttribute('playsinline', ''); v.autoplay = true; v.preload = 'auto';
    return v;
  }

  function attachStream(v, it, onFail) {
    var failed = false;
    function fail() { if (failed) return; failed = true; if (onFail) onFail(); }
    if (it.kind === 'img') {
      var img = document.createElement('img');
      img.className = 'tr-cctv-img'; img.alt = it.name || 'CCTV'; img.src = it.stream;
      img.onerror = fail;
      if (v.parentNode) v.parentNode.replaceChild(img, v);
      return;
    }
    if (it.kind === 'hls' && window.Hls && window.Hls.isSupported()) {
      try {
        var h = new window.Hls({ enableWorker: true, capLevelToPlayerSize: true, lowLatencyMode: false, manifestLoadingTimeOut: 9000, levelLoadingTimeOut: 9000, fragLoadingTimeOut: 12000, manifestLoadingMaxRetry: 3, manifestLoadingRetryDelay: 700, levelLoadingMaxRetry: 4, levelLoadingRetryDelay: 700, fragLoadingMaxRetry: 4, fragLoadingRetryDelay: 800 });
        h.loadSource(it.stream); h.attachMedia(v);
        h.on(window.Hls.Events.ERROR, function (ev, data) {
          if (!data || !data.fatal) return;
          if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR) { try { h.recoverMediaError(); return; } catch (eR) {} }
          try { h.destroy(); } catch (e) {}
          var hi = cctvState.hls.indexOf(h); if (hi >= 0) cctvState.hls.splice(hi, 1);
          fail();
        });
        cctvState.hls.push(h);
      } catch (e) { try { v.src = it.stream; } catch (e2) {} }
    } else {
      try { v.src = it.stream; } catch (e) {}
      v.addEventListener('error', fail, { once: true });
    }
    try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }

  function buildCctvCard(it, i) {
    var card = document.createElement('button');
    card.type = 'button'; card.className = 'tr-cctv-card'; card.setAttribute('data-idx', i);
    var v = makeVideo();
    var nm = document.createElement('span'); nm.className = 'tr-cctv-name'; nm.textContent = it.name || '도로 CCTV';
    var d = document.createElement('span'); d.className = 'tr-cctv-d'; d.textContent = (it.distKm != null ? it.distKm : '') + 'km';
    card.appendChild(v); card.appendChild(nm); card.appendChild(d);
    card.addEventListener('click', function () { toggleCctvFocus(Number(card.getAttribute('data-idx'))); });
    cctvGrid.appendChild(card);
    attachStream(v, it, function () { swapCctvCard(card); });
    return card;
  }
  /* 연결이 끊기거나 403·504가 잦은 카메라는 목록의 다음 카메라로 조용히 바꿔 끼운다 */
  function swapCctvCard(card) {
    if (!card || !card.parentNode) return;
    if (cctvState.nextIdx < cctvState.all.length) {
      var it = cctvState.all[cctvState.nextIdx++];
      var old = card.querySelector('video,img');
      var v = makeVideo();
      if (old && old.parentNode) old.parentNode.replaceChild(v, old);
      var nm = card.querySelector('.tr-cctv-name'); if (nm) nm.textContent = it.name || '도로 CCTV';
      var d = card.querySelector('.tr-cctv-d'); if (d) d.textContent = (it.distKm != null ? it.distKm : '') + 'km';
      card.classList.remove('is-dead');
      attachStream(v, it, function () { swapCctvCard(card); });
    } else {
      card.classList.add('is-dead');
      var nm2 = card.querySelector('.tr-cctv-name'); if (nm2) nm2.textContent = (nm2.textContent || 'CCTV') + ' · 연결 지연';
      var allDead = $$('.tr-cctv-card', cctvGrid).every(function (c) { return c.classList.contains('is-dead'); });
      if (allDead) {
        cctvNote.textContent = '국토부 ITS 영상 서버가 지금 응답이 느려요 · 잠시 뒤 [새로고침]을 눌러 주세요';
        cctvNote.classList.add('warn');
      }
    }
  }

  function renderCctv(j) {
    destroyHls();
    cctvGrid.innerHTML = '';
    cctvGrid.classList.remove('focus');
    cctvState.focus = -1;
    var all = (j && j.items ? j.items : []);
    var items = all.slice(0, 6);
    cctvState.all = all;
    cctvState.nextIdx = items.length;
    if (!items.length) {
      cctvGrid.innerHTML = '<div class="tr-cctv-empty">주변 도로 CCTV가 없어요. 잠시 뒤 [새로고침]을 눌러 주세요.</div>';
      cctvNote.textContent = '국토부 ITS 실시간 · 소리는 나오지 않아요';
      cctvState.rendered = true;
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
  }

  function toggleCctvFocus(i) {
    var cards = $$('.tr-cctv-card', cctvGrid);
    if (cctvState.focus === i) {
      cctvState.focus = -1; cctvGrid.classList.remove('focus');
      cards.forEach(function (c) { c.classList.remove('focused'); });
      return;
    }
    cctvState.focus = i; cctvGrid.classList.add('focus');
    cards.forEach(function (c) { c.classList.toggle('focused', c.getAttribute('data-idx') === String(i)); });
    if (cards[i]) { var v = cards[i].querySelector('video'); if (v) { try { v.play().catch(function () {}); } catch (e) {} } }
    cctvGrid.scrollTop = 0;
  }

  function resumeVideos() {
    $$('video', cctvGrid).forEach(function (v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} });
  }

  function showCctvLoading() {
    cctvGrid.classList.remove('focus');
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
    var parsed = parseRoute(text);
    if (!parsed) {
      cancelLoading();
      routeSum.textContent = '말로 “매송 IC에서 천안 IC까지”처럼 출발지와 도착지를 알려 주세요.';
      routeMap.innerHTML = '<div class="tr-map-empty">지도가 여기에 펼쳐져요</div>';
      state.routePromise = Promise.resolve(null);
      return state.routePromise;
    }
    var key = parsed.from + '>' + parsed.to;
    routeSub.textContent = parsed.from + ' → ' + parsed.to;
    routeInput.value = parsed.from + '에서 ' + parsed.to + '까지';
    if (state.route && state.route.key === key) { cancelLoading(); drawRouteMap(); state.routePromise = Promise.resolve(state.route); return state.routePromise; }
    var tk = showLoading(loadingLabel('route', text), 320);
    routeSum.textContent = '경로를 확인하고 있어요…';
    routeMap.innerHTML = '<div class="tr-map-msg">경로를 찾는 중…</div>';
    routeLinks.innerHTML = '';
    state.routePromise = computeRoute(parsed.from, parsed.to).then(function (R) {
      if (!R.ok) {
        routeSum.textContent = R.error === 'geocode' ? '출발지나 도착지 위치를 찾지 못했어요. 지명을 조금 더 정확히 말씀해 주세요.' : '경로를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
        routeMap.innerHTML = '<div class="tr-map-msg">지도를 불러오지 못했어요</div>';
        hideLoading(tk);
        return R;
      }
      R.key = key; state.route = R;
      routeSum.innerHTML = '<b>' + esc(R.o.name) + '</b>에서 <b>' + esc(R.d.name) + '</b>까지 약 <b>' + R.km + 'km</b> · 약 <b>' + R.min + '분</b>';
      routeLinks.innerHTML = '<a class="nv" target="_blank" rel="noopener" href="' + naverDirUrl(R) + '">네이버 지도에서 보기</a>'
        + '<a class="tm" target="_blank" rel="noopener" href="' + tmapUrl(R) + '">티맵으로 길안내</a>';
      drawRouteMap();
      waitMapTiles(routeMap, 1600).then(function () { hideLoading(tk); });
      return R;
    });
    return state.routePromise;
  }
  routeForm.addEventListener('submit', function (e) { e.preventDefault(); var v = routeInput.value.trim(); if (v) runRouteFromText(v); });
  routeDemo.addEventListener('click', function () { routeInput.value = '매송IC에서 천안IC까지'; runRouteFromText('매송IC에서 천안IC까지'); });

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
  function setSearchPanel(text, engine) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    var eng = engine || (/유튜브|youtube/i.test(s) ? 'youtube' : 'naver');
    var kw = s.replace(/^(?:레키야|레키)\s*/, '')
      .replace(new RegExp('^(?:' + (eng === 'youtube' ? '유튜브에서|유튜브에|유튜브로|유튜브' : '네이버에서|네이버에|네이버로|네이버') + ')\\s*'), '')
      .replace(/\s*(?:검색해\s*줘|검색해|검색|찾아\s*줘|찾아|틀어\s*줘|틀어|보여\s*줘|보여|열어\s*줘|열어)(?:\s*(?:줘|줘요))?$/, '')
      .trim();
    if (!kw && s) { kw = s.replace(/^(네이버|유튜브)\s*/, '').trim(); }
    naverInput.value = kw;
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
  }
  naverForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var kw = naverInput.value.trim();
    setSearchPanel(kw ? ('네이버에서 ' + kw + ' 검색') : '', 'naver');
    try { window.open(naverOpen.href, '_blank', 'noopener'); } catch (e0) {}
  });

  /* ══ 7-b. 유튜브 — 말하면 위 화면에 바로 임베드 재생 (v801h) ═══════════
     "유튜브 열어줘" · "유튜브 틀어줘" · "유튜브에서 임영웅 노래 틀어줘"
     → 유튜브/youtube 와 명령 동사를 걷어내고 검색어(q)만 남긴다. */
  var YT_HEAD_RE = /(?:^|\s)(?:유튜브|유투브|youtube)(?:에서|에다가|에다|에|로는|로|쪽으로|쪽|검색창)?(?=\s|$)/gi;
  var YT_VERB_RE = /(?:^|\s)(?:검색해\s*줘요?|검색해\s*줘|검색해|검색|찾아\s*줘요?|찾아\s*줘|찾아봐\s*줘?|찾아봐|찾아|틀어\s*줘요?|틀어\s*줘|틀어봐|틀어볼래|틀어|열어\s*줘요?|열어\s*줘|열어봐|열어|보여\s*줘요?|보여\s*줘|보여줄래|보여봐|보여|켜\s*줘요?|켜\s*줘|켜봐|켜|재생해\s*줘요?|재생해\s*줘|재생해|재생|들려\s*줘요?|들려\s*줘|들려줘|들려|시작해\s*줘요?|시작해|시작|해\s*줘요?|해\s*줘|줘요?|볼래|볼까|보자|좀|한번|빨리|제발)(?=\s|$)/g;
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
    if (/(cctv|씨씨티브이|유튜브|유투브|youtube|네이버|요금표|표준\s*요금|까지|본\s*앱|전화|문자|노래방|카메라|사진|정산|청구|견적|날씨|지도|경로)/i.test(t)) return false;
    if (matchScreenCmd(t)) return false;
    if (/^(닫아|닫아줘|그만|치워|홈|처음|처음으로)$/.test(t.replace(/\s+/g, ''))) return false;
    return /(틀어|재생|들려|검색|찾아|켜|보여|열어|불러|들어|노래|곡|뮤직|음악|모음|영상|반주|MR|메들리|라이브|무대|가수|발라드|트로트|팝송|동요|찬송)/i.test(t);
  }

  var ytState = { q: '', kw: '', items: [], idx: 0, seq: 0 };
  function ytEmbedUrl(id) {
    return 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1&rel=0';
  }
  function renderYoutubeList() {
    if (!ytList) return;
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
    ytState.idx = i;
    if (ytEmpty) ytEmpty.hidden = true;
    if (ytFallback) ytFallback.hidden = true;
    if (ytPlayerWrap) ytPlayerWrap.hidden = false;
    ytFrame.hidden = false;
    ytFrame.removeAttribute('data-blank');
    ytFrame.setAttribute('data-vid', String(it.id));
    ytFrame.src = ytEmbedUrl(it.id);
    renderYoutubeList();
    if (ytSub) ytSub.textContent = (it.ch ? it.ch + ' · ' : '') + (it.title || '');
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
    try { bubbles.scrollTop = max; } catch (e) {}
    setTimeout(function () {
      var m = bubbles.scrollHeight - bubbles.clientHeight;
      try { bubbles.scrollTop = m > 0 ? m : 0; } catch (e) {}
    }, 60);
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
    if (opts.image) { var im = document.createElement('img'); im.className = 'tr-bub-img'; im.src = opts.image; im.alt = '첨부 사진'; b.appendChild(im); }
    if (opts.dom) b.appendChild(opts.dom);
    if (text) { var sp = document.createElement('span'); sp.textContent = text; b.appendChild(sp); }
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
  function clearChatRoom() {
    state.chatGen = (state.chatGen || 0) + 1;
    hideTyping();
    clearAttach();
    state.history = [];
    state.turns = 0;
    state.thinking = false; state.busy = false;
    clearChatStorage();
    try { bubbles.innerHTML = ''; bubbles.scrollTop = 0; } catch (e) {}
    addBubble('ai', CLEAR_NOTICE);
    addChips(DEFAULT_CHIPS);
    noteActivity();
    updateRekki(); updateAuto(); updateGrabLabel();
  }

  /* ══ 9. 말 걸기 → /api/intent(2단계 이해) + / (레키 답변) + /api/tts ═══ */
  function applyIntent(intent, q) {
    if (!intent) return null;
    var it = String(intent.intent || ''), tool = String(intent.tool || '');
    var cmd = String(intent.command || '').trim();
    var raw = (cmd || q || '').trim();
    var all = (cmd + ' ' + q).trim();
    /* 말로 좌·우 칸에 화면 준비 (v801p) */
    var slotI = matchSlotAssignCmd(raw) || matchSlotAssignCmd(q);
    if (slotI) { var slotR = applySlotAssign(slotI); return { kind: 'slot', side: slotR.side, view: slotR.view, label: slotR.label }; }
    /* 말로 화면 크기 조절 (v801m) */
    var szI = matchScreenCmd(raw) || matchScreenCmd(q);
    if (szI) { var szR = applyScreenCmd(szI); return { kind: 'screen', size: szR }; }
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
      return { kind: 'naver', kw: naverInput.value || '', engine: 'naver' };
    }
    /* 본 앱 */
    if (/(본\s*앱|앱\s*열어|앱\s*화면|24시\s*앱)/.test(all)) { openView('main', { raw: raw || q }); return { kind: 'main' }; }
    /* 닫기 · 처음 */
    if (/^(닫아|닫아줘|그만|치워|홈|처음|처음으로)$/.test(String(q || '').replace(/\s+/g, ''))) { openView('home'); return { kind: 'home' }; }
    return null;
  }
  function applyLocalOnly(q) {
    /* 모델 없이도 분명한 말은 바로 (속도) */
    var s = String(q || '').replace(/\s+/g, ' ').trim();
    var slotL = matchSlotAssignCmd(s);
    if (slotL) { var slotLR = applySlotAssign(slotL); return { kind: 'slot', side: slotLR.side, view: slotLR.view, label: slotLR.label }; }
    var szL = matchScreenCmd(s);
    if (szL) { var szLR = applyScreenCmd(szL); return { kind: 'screen', size: szLR }; }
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
    if (act.kind === 'slot') return slotReplyText(act);
    if (act.kind === 'screen') return sizeReplyText(act.size);
    if (act.kind === 'route') {
      var R = null;
      try { R = act.promise ? await act.promise : null; } catch (e) {}
      if (R && R.ok) return '네, 사장님! ' + R.o.name + '에서 ' + R.d.name + '까지 약 ' + R.km + '킬로미터, 약 ' + R.min + '분 걸려요. 위 화면 지도에 띄웠어요.';
      return '경로를 찾지 못했어요. 출발지와 도착지를 조금 더 정확히 말씀해 주세요.';
    }
    if (act.kind === 'cctv') return '네, 사장님! 내 주변 도로 CCTV 영상을 위 화면에 깔았어요. 카드를 톡 하면 크게 볼 수 있어요.';
    if (act.kind === 'fee') return '네, 사장님! 표준 요금표를 위 화면에 띄웠어요. 톤수와 거리를 말씀하시면 요금을 계산해 드릴게요.';
    if (act.kind === 'youtube') {
      var yres = null;
      try { yres = act.promise ? await act.promise : null; } catch (eYt) {}
      if (yres && yres.ok) {
        if (yres.empty) return '네, 사장님! 위 화면에 유튜브를 바로 열었어요!';
        return '네, 사장님! ‘' + yres.q + '’ 영상을 위 화면에 틀었어요!';
      }
      if (yres && yres.stale) return '네, 사장님! 위 화면에 유튜브를 열었어요.';
      return '유튜브 영상을 찾지 못했어요. 위 화면의 버튼으로 유튜브를 열어 드릴게요.';
    }
    if (act.kind === 'naver') {
      var kw = act.kw || '';
      var nm = (act.engine === 'youtube') ? '유튜브' : '네이버';
      if (kw) return '네, 사장님! ' + nm + '에서 ‘' + kw + '’ 검색을 준비했어요. 위 화면의 버튼을 누르면 바로 열려요.';
      return '네, 사장님! ' + nm + ' 화면을 위에 열었어요.';
    }
    if (act.kind === 'main') return '네, 사장님! 본 앱을 위 화면에 열게요.';
    if (act.kind === 'home') return '네, 처음 화면으로 돌아왔어요.';
    return '네, 사장님!';
  }
  function finishWithReply(reply, intent, ai) {
    hideTyping();
    state.thinking = false; state.busy = false;
    addBubble('ai', reply);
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
    /* v801n — 말로 채팅방 글 지우기: 네트워크 지연 없이 즉시 (생각·말하기 중에도 바로 비움) */
    if (matchChatClearCmd(text)) {
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      clearContTimer();
      clearChatRoom();
      finishTurn();
      setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '채팅방을 비웠어요 · 말하거나 눌러 보세요');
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
    /* v801m — 위 화면이 유튜브면 “임영웅 노래 틀어줘”처럼 유튜브를 안 붙여도 바로 그 화면에서 검색·재생 */
    if (state.view === 'youtube' && isYoutubeInViewCmd(text)) {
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
      if (!reply) reply = '연결이 잠시 흔들렸어요. 다시 한 번 말씀해 주세요.';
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
    setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '준비됐어요 · 말하거나 눌러 보세요');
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
      contBtn.setAttribute('aria-label', on ? '연속 대화 끄기' : '연속 대화 켜기');
    }
    if (contLabel) contLabel.textContent = on ? '대화 중' : '레키와 대화';
    if (contBtn) contBtn.setAttribute('title', on ? '레키와 대화 중 — 누르면 연속 대화 끄기' : '레키와 대화 — 말이 끝나면 자동으로 다시 들어요');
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
      setStatus('준비됐어요 · 말하거나 눌러 보세요');
      updateRekki(); updateAuto(); updateGrabLabel();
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
    if (res === 'full') return '네, 사장님! 위 화면을 전체 창으로 꽉 채웠어요. “화면 줄여 줘”라고 하면 다시 줄여 드려요.';
    if (res === 'big') return '네, 사장님! 위 화면을 크게 키웠어요.';
    if (res === 'small') return '네, 사장님! 위 화면을 작게 줄였어요.';
    if (res === 'hide') return '네, 사장님! 위 화면을 접었어요. “화면 켜 줘”라고 하면 다시 열려요.';
    if (res === 'normal') return '네, 사장님! 위 화면을 기본 크기로 맞췄어요.';
    return '네, 사장님!';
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
    state.speaking = true; state.thinking = false;
    chatPane.classList.add('is-speaking'); updateRekki(); setStatus('레키가 말하고 있어요'); startEq();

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
        u.lang = 'ko-KR'; u.rate = 1.06; u.pitch = 1.1;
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
        instructions: '렉카연대 24시 사장님께 말하는 또렷하고 다정한 한국어 여성 목소리. 카리스마 있고 쉽게, 또박또박.'
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('tts_http_' + r.status);
      return r.blob();
    }).then(function (blob) {
      if (seq !== state.speakSeq) return;
      if (!blob || blob.size < 200) throw new Error('tts_empty');
      var url = URL.createObjectURL(blob);
      var a = new Audio(); a.src = url; a.preload = 'auto';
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

  async function startRec() {
    if (state.rec || state.thinking || recState.stopping) return;
    if (state.speaking) stopSpeak(false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      addBubble('ai', '이 브라우저에서는 녹음을 할 수 없어요. 글로 적어 주세요.');
      return;
    }
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      recState.stream = stream; recState.chunks = [];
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
    } catch (err) {
      stopStream();
      addBubble('ai', '마이크를 켤 수 없어요. 주소창의 마이크 권한을 허용해 주세요.');
      if (state.continuous) {
        state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI();
        setStatus('준비됐어요 · 말하거나 눌러 보세요'); updateAuto(); updateRekki(); updateGrabLabel();
      }
      syncMicBtn();
    }
  }
  function stopStream() {
    try { if (recState.stream) recState.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
    recState.stream = null; recState.mr = null;
    try { if (micSrc) micSrc.disconnect(); } catch (e) {}
    micSrc = null; micAnalyser = null;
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
    if (reason === 'cancel') return;
    var blob = new Blob(chunks, { type: mime });
    /* v801n2 — 무음 과다 전송 방지: v801h 의 «maxRms ≥ 0.006 이면 강제 전송»을 뺄다.
       reason === 'nospeech'(8초 무음)이거나 실제로 rms > 0.014 로 말이 잡힌(recState.heard) 적이 없는
       녹음은 /api/stt 로 보내지 않고 조용히 무음으로 처리한다(무음 환각 프롬프트 되읽기 방지). */
    var silent = (reason === 'nospeech') || !recState.heard;
    /* v801m — 연속 대화 중 무음: 말풍선을 도배하지 않고 조용히 다시 듣기(최대 3회 = 24초) */
    if (silent && state.continuous) {
      state.contSilent++;
      if (state.contSilent >= CONT_MAX_SILENT) {
        state.continuous = false; state.contSilent = 0; clearContTimer(); syncContUI();
        addBubble('sys', '아무 말씀이 없어 연속 대화를 잠시 멈췄어요. 다시 누르면 이어져요.');
        setStatus('준비됐어요 · 말하거나 눌러 보세요');
        updateRekki(); updateAuto(); updateGrabLabel();
      } else {
        setStatus('연속 대화 중 · 다시 듣고 있어요');
        updateRekki(); updateAuto();
        scheduleContinuous(300);
      }
      return;
    }
    if (silent || reason === 'cancel' || !chunks.length || blob.size < 600) {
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
    showTyping('받아쓰는 중');
    try {
      var dataUrl = await blobToDataURL(blob);
      /* Worker /api/stt 는 data:<mime>;base64, 형식만 받는다 — codecs=opus 같은 인자는 뗀다 */
      var cleanMime = (blob.type || 'audio/webm').split(';')[0].trim() || 'audio/webm';
      var b64only = dataUrl.indexOf(',') >= 0 ? dataUrl.slice(dataUrl.indexOf(',') + 1) : '';
      var sttAudio = b64only ? ('data:' + cleanMime + ';base64,' + b64only) : dataUrl;
      var recRms = Math.round((recState.maxRms || recState.level || 0) * 10000) / 10000;
      var j = await fetchJSON(W + '/api/stt', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: sttAudio, mime: cleanMime, language: 'ko', rms: recRms })
      }, 32000);
      window.__talkLastStt = j || null;
      hideTyping();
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
      hideTyping();
      state.thinking = false; state.busy = false;
      addBubble('ai', '받아쓰기 연결이 잠시 흔들렸어요. 다시 말씀해 주세요.');
      finishTurn();
    }
  }

  /* ══ 12. 입력바 · 사진 첨부 ═════════════════════════════════════════ */
  function syncMicBtn() {
    var hasText = textInput.value.trim().length > 0;
    micBtn.classList.toggle('rec', !!state.rec);
    micBtn.classList.toggle('send', hasText && !state.rec);
    icoMic.style.display = state.rec ? 'none' : (hasText ? 'none' : 'block');
    icoStop.style.display = state.rec ? 'block' : 'none';
    icoSend.style.display = (hasText && !state.rec) ? 'block' : 'none';
    micLabel.textContent = state.rec ? '듣는 중' : (hasText ? '보내기' : '말하기');
    micBtn.setAttribute('aria-label', state.rec ? '녹음 끝내기' : (hasText ? '보내기' : '말하기'));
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
    if (state.rec) { stopRec('tap'); return; }
    var v = textInput.value.trim();
    if (v) { submitInput(); } else { startRec(); }
  });
  $('#inputBar').addEventListener('submit', function (e) { e.preventDefault(); submitInput(); });
  photoBtn.addEventListener('click', function () { try { photoInput.click(); } catch (e) {} });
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
    setStatus(state.continuous ? '연속 대화 중 · 말하면 바로 이어져요' : '채팅방을 비웠어요 · 말하거나 눌러 보세요');
    try { clearChatBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' }); } catch (e0) {}
  });

  /* ══ 13. 처음 인사 + 준비 ═════════════════════════════════════════= */
  function greeting() {
    addBubble('ai', '안녕하세요 사장님, 레키예요!\n위 화면은 앱(CCTV·지도·요금표), 아래는 우리 톡방이에요. 말씀하시거나 아래를 눌러 보세요.');
    addChips(DEFAULT_CHIPS);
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
        if (!state.route || state.view !== 'route') return;
        clearTimeout(roT);
        roT = setTimeout(function () { drawRouteMap(); }, 160);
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
  var VIEW_LABEL = { home: '처음', cctv: '도로 CCTV', route: '경로 지도', fee: '표준 요금표', youtube: '유튜브', naver: '네이버', main: '본 앱' };
  var DEFAULT_RIGHT = { cctv: 'route', route: 'cctv', naver: 'youtube', fee: 'rel:fee', youtube: 'rel:youtube' };
  var REL_LABEL = { 'rel:fee': '요금 계산기·동의서', 'rel:youtube': '레키 TV·노래방', guide: '사용법' };
  var FULL_SRC = { consent: 'apps', obs: 'apps', promo: 'apps', radio: 'apps', sos: 'apps' };
  var pillTabs = $('#pillTabs'), ptabLeft = $('#ptabLeft'), ptabCenter = $('#ptabCenter'), ptabRight = $('#ptabRight');
  var paneLeftIn = $('#paneLeftIn'), paneRightIn = $('#paneRightIn');
  var allMenuSheet = $('#allMenuSheet'), allMenuCats = $('#allMenuCats'), allMenuList = $('#allMenuList'), allMenuCount = $('#allMenuCount'), allMenuBtn = $('#allMenuBtn');
  var menuCat = 0;

  function isFeatureView(v) { return FEATURE_VIEWS.indexOf(v) >= 0; }
  function slotLabel(key) { return REL_LABEL[key] || VIEW_LABEL[key] || key; }
  function currentRightSlot() {
    if (state.rightSlot) return state.rightSlot;
    return DEFAULT_RIGHT[state.view] || 'youtube';
  }

  /* ── 투명 탭 줄 라벨·활성 표시 ── */
  function renderSlots() {
    var f = isFeatureView(state.view);
    if (pillTabs) pillTabs.hidden = !f;
    root.classList.toggle('tr-p3', f);
    if (!f) return;
    var lk = state.leftSlot || 'guide';
    var rk = currentRightSlot();
    if (ptabLeft) ptabLeft.textContent = '‹ ' + (lk === 'guide' ? '? 사용법' : slotLabel(lk));
    if (ptabCenter) ptabCenter.textContent = '● ' + (VIEW_LABEL[state.view] || '메인');
    if (ptabRight) ptabRight.textContent = slotLabel(rk) + ' ›';
    [[ptabLeft, 'left'], [ptabCenter, 'center'], [ptabRight, 'right']].forEach(function (pr) {
      var b = pr[0]; if (!b) return;
      var on = state.pane === pr[1];
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function onViewChanged(name) {
    state.leftSlot = 'guide';
    state.rightSlot = null;
    state.pane = 'center';
    root.setAttribute('data-pane', 'center');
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
      sub: '이렇게 말하면 네이버가 바로 열려요',
      tips: [
        ['네이버에서 화성 렉카 검색해줘', '검색어를 말하면 바로'],
        ['네이버 열어줘', '네이버 첫 화면'],
        ['오른쪽에 유튜브 준비해 줘', '오른쪽 칸에 장전'],
        ['전체 창 열어', '위 화면 크게']
      ],
      note: '네이버는 새 탭에서 열리고 이 톡방 화면은 그대로 남아 있어요.'
    }
  };

  function renderGuide() {
    if (!paneLeftIn) return;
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
    var rk = currentRightSlot();
    var h = '';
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

  /* ── 칸 활성화(탭 누름 / 스와이프) ── */
  function openViewFrom(name, dir) {
    if (!viewEls[name]) return;
    openView(name, { raw: '' });
    var el = viewEls[name];
    if (el) {
      el.classList.remove('tr-slide-l', 'tr-slide-r');
      void el.offsetWidth;
      el.classList.add(dir === 'left' ? 'tr-slide-l' : 'tr-slide-r');
      setTimeout(function () { el.classList.remove('tr-slide-l', 'tr-slide-r'); }, 420);
    }
    noteActivity(); updateAuto();
  }
  function activateSlot(side) {
    if (!isFeatureView(state.view)) return;
    if (side === 'left') {
      var lk = state.leftSlot || 'guide';
      if (lk === 'guide') { showPane('left'); return; }
      openViewFrom(lk, 'left');
      return;
    }
    var rk = currentRightSlot();
    if (rk === 'rel:fee' || rk === 'rel:youtube') { showPane('right'); return; }
    if (rk === 'guide') { showPane('left'); return; }
    openViewFrom(rk, 'right');
  }

  /* ── 좌우 터치 스와이프: 상단 바·투명 탭 줄·비지도 패널에서만 (≥45px) ── */
  var swipeSt = { x: 0, y: 0, ok: false };
  function swipeBlocked(t) {
    if (!t || !t.closest) return false;
    if (t.closest('iframe, .tr-route-map, .tr-yt-player-wrap, .tr-cctv-grid, input, textarea, select, .tr-app-loading')) return true;
    return false;
  }
  function handleSwipe(dir) {
    /* dir = 손가락이 간 방향: 'left' = 왼쪽으로 밀어 오른쪽 칸 보기, 'right' = 오른쪽으로 밀어 왼쪽 칸 보기 */
    if (!isFeatureView(state.view)) return;
    if (dir === 'left') {
      if (state.pane === 'right') return;
      if (state.pane === 'left') { showPane('center'); return; }
      activateSlot('right');
    } else if (dir === 'right') {
      if (state.pane === 'left') return;
      if (state.pane === 'right') { showPane('center'); return; }
      activateSlot('left');
    }
    try { console.log('[talk] swipe ' + dir + ' -> pane ' + state.pane); } catch (e) {}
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

  /* ── 투명 탭 줄 클릭 · 좌우 판 안의 버튼들 ── */
  if (ptabLeft) ptabLeft.addEventListener('click', function () { if (state.pane === 'left') showPane('center'); else activateSlot('left'); });
  if (ptabCenter) ptabCenter.addEventListener('click', function () { showPane('center'); });
  if (ptabRight) ptabRight.addEventListener('click', function () { if (state.pane === 'right') showPane('center'); else activateSlot('right'); });
  if (paneLeftIn) paneLeftIn.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.tr-gchip, [data-pane-back]') : null;
    if (!b) return;
    if (b.hasAttribute('data-pane-back')) { showPane('center'); return; }
    var say = b.getAttribute('data-say') || '';
    if (say && !state.busy) { handleUserText(say, { via: 'guide' }); }
  });
  if (paneRightIn) paneRightIn.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-full], [data-pane-back], [data-open-view], [data-pane-left-here]') : null;
    if (!b) return;
    if (b.hasAttribute('data-pane-back')) { showPane('center'); return; }
    if (b.hasAttribute('data-pane-left-here')) { showPane('left'); return; }
    var ov = b.getAttribute('data-open-view');
    if (ov) { openViewFrom(ov, 'right'); return; }
    var fk = b.getAttribute('data-full');
    if (fk === 'fee') { openFullApp({ key: 'fee' }, '요금 계산기'); return; }
    if (fk === 'consent') { openFullApp({ key: 'consent' }, '구난동의서'); return; }
    if (fk === 'tv') { openFullApp({ tv: 'youtube' }, '레키 TV'); return; }
    if (fk === 'karaoke') { openFullApp({ fn: 'rkKaraokeOpen', args: [{}] }, '노래방'); return; }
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
    if (!cmd) return '네, 사장님!';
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

  /* ── [전체 메뉴 한눈에 보기 (60+)] 4분야 서랍 (70개 항목) ──
     각 항목: [이름, 말로 부르는 법, 동작]
       view:<톡방 뷰> · gate:<본 앱 메뉴 키> · fn:<본 앱 함수> · tv:<채널> · calc / box */
  var ALL_MENU = [
    { cat: '① 출동·요금·서류', items: [
      ['표준 요금표', '요금표 열어줘', 'view:fee'],
      ['요금 계산기', '요금 계산기 열어줘', 'gate:fee'],
      ['표준요금계산서', '표준요금계산서 만들어줘', 'calc'],
      ['구난동의서', '구난동의서 열어줘', 'gate:consent'],
      ['만능 문서·동의서', '문서 만들기 열어줘', 'gate:docs'],
      ['만능 문서함', '문서함 열어줘', 'box'],
      ['세금계산서', '세금계산서 열어줘', 'gate:tax'],
      ['전국 관제', '전국 관제 열어줘', 'gate:obs'],
      ['공개 라이브 전국관제', '공개 관제 보여줘', 'fn:rkPublicOpen'],
      ['청구·견적', '청구 견적 열어줘', 'gate:bill'],
      ['라이드 청구·정산', '라이드 청구 열어줘', 'gate:bill'],
      ['물류 관제', '물류 관제 열어줘', 'gate:meet'],
      ['법인·물류 ERS', '물류 ERS 열어줘', 'gate:erp'],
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
      ['네이버', '네이버 열어줘', 'view:naver'],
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
  function allMenuTotal() { var n = 0; ALL_MENU.forEach(function (c) { n += c.items.length; }); return n; }

  function renderAllMenu() {
    if (!allMenuList) return;
    var cat = ALL_MENU[menuCat] || ALL_MENU[0];
    if (allMenuCats) $$('.tr-ms-cat', allMenuCats).forEach(function (b, i) {
      var on = i === menuCat; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (allMenuCount) allMenuCount.textContent = allMenuTotal() + '개';
    var h = '';
    cat.items.forEach(function (it, i) {
      var who = it[2].indexOf('view:') === 0 ? '톡방 화면에서 바로 열려요' : '본 앱 화면으로 이어져요';
      h += '<button type="button" class="tr-ms-item" data-ci="' + menuCat + '" data-ii="' + i + '">'
        + '<span class="tr-ms-tx"><b>' + esc(it[0]) + '</b><i>' + esc(who) + '</i></span>'
        + '<span class="tr-ms-say">말로: “' + esc(it[1]) + '”</span></button>';
    });
    allMenuList.innerHTML = h;
    try { allMenuList.scrollTop = 0; } catch (e0) {}
  }
  function openAllMenu() {
    if (!allMenuSheet) return;
    allMenuSheet.hidden = false;
    renderAllMenu();
    noteActivity();
    try { console.log('[talk] all menu open'); } catch (e1) {}
  }
  function closeAllMenu() { if (allMenuSheet) allMenuSheet.hidden = true; }
  function runMenuItem(ci, ii) {
    var cat = ALL_MENU[ci]; if (!cat) return;
    var it = cat.items[ii]; if (!it) return;
    var act = it[2], name = it[0];
    closeAllMenu();
    if (act.indexOf('view:') === 0) {
      var v = act.slice(5);
      if (state.rec) stopRec('cancel');
      if (state.speaking) stopSpeak(false);
      openViewFrom(v, 'right');
      return;
    }
    if (act.indexOf('gate:') === 0) { openFullApp({ key: act.slice(5) }, name); return; }
    if (act === 'calc') { openFullApp({ fn: 'rkDocCenter', args: ['calc'] }, name); return; }
    if (act === 'box') { openFullApp({ fn: 'rkDocCenter', args: ['box'] }, name); return; }
    if (act === 'docscan') { openFullApp({ fn: 'rkDocScan', args: ['note'] }, name); return; }
    if (act.indexOf('fn:') === 0) { openFullApp({ fn: act.slice(3), args: [] }, name); return; }
    if (act.indexOf('tv:') === 0) { openFullApp({ tv: act.slice(3) }, name); return; }
  }
  function initAllMenu() {
    if (allMenuBtn) allMenuBtn.addEventListener('click', openAllMenu);
    if (allMenuCats) allMenuCats.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.tr-ms-cat') : null;
      if (!b) return;
      menuCat = Number(b.getAttribute('data-cat')) || 0;
      renderAllMenu();
    });
    if (allMenuList) allMenuList.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.tr-ms-item') : null;
      if (!b) return;
      runMenuItem(Number(b.getAttribute('data-ci')), Number(b.getAttribute('data-ii')));
    });
    if (allMenuSheet) {
      var bk = $('#allMenuBack'), x = $('#allMenuClose');
      if (bk) bk.addEventListener('click', closeAllMenu);
      if (x) x.addEventListener('click', closeAllMenu);
    }
  }

  /* 주기 점검: 4.5초 무입력 복귀 · 레키 터치 크기 복귀 */
  setInterval(function () {
    updateAuto();
    if (state.touchUntil && Date.now() >= state.touchUntil) { state.touchUntil = 0; updateRekki(); }
    updateGrabLabel();
  }, 200);

  function init() {
    syncViewportH();
    root.setAttribute('data-pin', '0');
    root.setAttribute('data-view', state.view);
    root.setAttribute('data-pane', 'center');
    chips.forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-view') === state.view); });
    viewEls.home.classList.add('is-on');
    syncMicBtn();
    syncContUI();
    renderSlots();
    initAllMenu();
    greeting();
    updateRekki();
    updateGrabLabel();
    /* 콜드 스타트 없이 두 번째 전환은 즉시 — 요금표는 지금 만들어 둔다 */
    setTimeout(buildFee, 300);
    prefetch();
  }

  /* 검증용(읽기 전용 성격의 디버그 핸들) */
  window.__talk = {
    state: state, openView: openView, handleUserText: handleUserText,
    cctvState: cctvState, parseRoute: parseRoute, runRouteFromText: runRouteFromText,
    ytState: ytState, parseYoutubeQuery: parseYoutubeQuery, runYoutubeFromText: runYoutubeFromText,
    recState: recState,
    startRec: startRec, stopRec: stopRec, speak: speak, stopSpeak: stopSpeak,
    setContinuous: setContinuous, matchScreenCmd: matchScreenCmd, applyScreenCmd: applyScreenCmd,
    applySize: applySize,
    matchChatClearCmd: matchChatClearCmd, clearChatRoom: clearChatRoom, clearChatStorage: clearChatStorage,
    transcribe: transcribe, isSttHallucination: isSttHallucination,
    matchSlotAssignCmd: matchSlotAssignCmd, applySlotAssign: applySlotAssign, slotReplyText: slotReplyText,
    renderSlots: renderSlots, showPane: showPane, activateSlot: activateSlot, handleSwipe: handleSwipe,
    openViewFrom: openViewFrom, openFullApp: openFullApp,
    openAllMenu: openAllMenu, closeAllMenu: closeAllMenu, renderAllMenu: renderAllMenu, ALL_MENU: ALL_MENU,
    SID: SID
  };

  init();
})();
