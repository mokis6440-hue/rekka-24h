/* ══════════════════════════════════════════════════════════════════════════════
   v803 — 📸 talk.html 만능 카메라 (반투명 유리 오버레이 · 2단계 흐름)
   · 열기: 홈 포트폴리오 [레키 AI] 카드 · 아래 [만능 카메라] 버튼 · 말로
     “만능 카메라 열어줘 / 사진 찍어줘” · 유리 폴더·메뉴·마퀴의 만능 카메라(gate:cam)
   · ① 촬영 중(전체 카메라): 방금 보던 톡방·지도 위에 은은한 블러 →
     카메라 피드가 부드럽게 열림 · 하단 톡방·입력바·빨간 메뉴 띠 숨김(시야 최대)
     · 상단 유리 한 줄 [← 돌아가기 · 실시간 타임마크(날짜·시각·위치) · 플래시]
     · 하단 유리 한 줄 [사진 찍기(셔터 파동) · 말로(파장) · 작게 보기]
     · 권한 대기·로딩 중에도 얇은 유리 안내
       “카메라 준비 중 · 현장/번호판/부품/문서 자동 판독”
   · ② 촬영 직후(분석 중·결과): 방금 찍은 사진이 자동으로 위쪽 [작게 보기](PiP)로 올라가고
     아래 talk.html 톡방·입력바가 자동으로 다시 열린다 → 바로 이어서 말하거나 질문
     (질문하면 찍은 사진을 함께 보며 /api/vision mode:ask 로 답한다)
   · [작게 보기] 토글: 카메라를 켠 채로 위쪽 작은 창으로 접어 톡방·요금·지도를 동시에
   · 플래시: torch 지원 기기는 실제 제어 · 미지원 환경은 깔끔한 안내만
   이모지 없이 SVG/도형만 쓴다. talk-mode.js(본 앱 아님)와 분리된 새 파일.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__talkCam) return;

  var VISION_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/vision';
  var GEO_URL = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var DEFAULT_LOC = { lat: 37.3345, lng: 126.8636, name: '경기 안산시 상록구 부곡동' };
  var LOAD_TXT = '카메라 준비 중 · 현장/번호판/부품/문서 자동 판독';
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
  function fmtDate(d) { return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' (' + WEEK[d.getDay()] + ')'; }
  function one(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 200); }

  /* ── DOM ──────────────────────────────────────────────────────────────── */
  var ctCam = $('ctCam'), frame = $('ctCamFrame'), video = $('ctCamVideo'), shotImg = $('ctCamShot');
  var flashFx = $('ctCamFlashFx'), loadBox = $('ctCamLoad'), loadTx = $('ctCamLoadTx'), albumBtn = $('ctCamAlbum');
  var fileInput = $('ctCamFile');
  var topBar = $('ctCamTop'), botBar = $('ctCamBot');
  var backBtn = $('ctCamBack'), stampEl = $('ctCamStamp'), stampLoc = $('ctCamStampLoc');
  var flashBtn = $('ctCamFlash'), flashTx = $('ctCamFlashTx');
  var shutterBtn = $('ctCamShutter'), voiceBtn = $('ctCamVoice'), pipBtn = $('ctCamPipBtn');
  var pipFull = $('ctPipFull'), pipClose = $('ctPipClose');
  var pipBadge = $('ctPipBadge'), pipBadgeTx = $('ctPipBadgeTx');
  var toastEl = $('ctCamToast');
  /* v807d — 고장 부위 비춰 보기 안내 한 줄 */
  var guideEl = $('ctCamGuide'), guideTx = $('ctCamGuideTx');
  /* v803hud — 전체 HUD 텔레메트리 + 촬영 직후 PiP 스캔 HUD */
  var hudFps = $('ctHudFps'), hudEv = $('ctHudEv'), hudOcr = $('ctHudOcr'), hudSeg = $('ctHudSeg'), hudGps = $('ctHudGps');
  var pipScanTx = $('ctPipScanTx'), pipScanOk = $('ctPipScanOk');
  var PIP_CODES = ['OCR.DECODE', 'PART.SCAN', 'DMG.CHECK', 'FEE.SYNC'];

  if (!ctCam || !frame || !video || !shutterBtn) return;

  /* ── state ────────────────────────────────────────────────────────────── */
  var S = {
    open: false, mode: null,           /* 'full' | 'pip' */
    stream: null, track: null,
    torch: null, torchOn: false,       /* null = 아직 확인 전 · false = 미지원 · true = 지원 */
    flashMode: 'auto',                 /* v805 — ⚡ 자동(기본) → ⚡ ON → ⚡ OFF 3단계 */
    autoDark: 0, autoBright: 0, lumTimer: 0, autoNoteShown: false,
    cont: false, contSR: null, contTimer: 0, contRetry: 0,   /* v805 — [계속 말로] 연속 듣기 ON/OFF */
    shotData: null, shotAt: 0,
    analyzing: false, analyzeSeq: 0, sess: 0,
    locName: '', tsTimer: 0, toastTimer: 0, fallbackOnce: 0,
    geo: null, hudTimer: 0, pipCycle: 0, pipSettle: 0, pipIdx: 0, hudState: 'idle',
    /* v807 — 판독 후 자동 OFF(발열·배터리 0) · 60초 무동작 자동 절전 종료 */
    idleLimit: 60000, idleTimer: 0, streamOff: false,
    /* v807b — 사진 하단 반투명 라벨(캔버스 합성 · 원본 훼손 없음) */
    labelRes: null, labelText: '', labelMed: false, labelMode: 'label', labelCanvas: null, labelShot: '',
    guide: ''                                 /* v807d — 카메라 위 한 줄 안내(고장 부위 비춰 보기) */
  };

  /* ── 타임마크(날짜·시각·위치 요약) ────────────────────────────────────── */
  function tick() {
    var d = new Date();
    if (stampEl) stampEl.textContent = fmtDate(d) + ' ' + fmtTime(d);
  }
  function setLoc(name) { if (stampLoc) stampLoc.textContent = name || DEFAULT_LOC.name; }

  /* ── v803hud — 사이버 HUD 텔레메트리(전체) + PiP 레이더 스캔 ───────────── */
  function fmtGeo(g) {
    if (!g) g = DEFAULT_LOC;
    var la = Math.abs(Number(g.lat)).toFixed(2), lo = Math.abs(Number(g.lng)).toFixed(2);
    return la + '°' + (Number(g.lat) >= 0 ? 'N' : 'S') + ' ' + lo + '°' + (Number(g.lng) >= 0 ? 'E' : 'W');
  }
  function setHudState(st) {
    S.hudState = st;
    try { ctCam.setAttribute('data-hud', st); } catch (e) {}
  }
  function pickOther(list, cur) {
    var out = list.filter(function (x) { return String(x) !== String(cur); });
    return out[Math.floor(Math.random() * out.length)];
  }
  function hudJitter() {
    if (!S.open || S.mode !== 'full') return;
    if (hudFps) hudFps.textContent = pickOther(['29', '30', '31'], hudFps.textContent);
    if (hudEv) hudEv.textContent = pickOther(['+1.6', '+1.7', '+1.8', '+1.9', '+2.0'], hudEv.textContent);
    if (hudOcr) hudOcr.textContent = pickOther(['94', '95', '96', '97', '98', '99'], hudOcr.textContent);
    if (hudSeg) {
      var s = Number(hudSeg.textContent) || 1;
      hudSeg.textContent = pad2(((s + Math.floor(Math.random() * 29)) % 30) + 1);
    }
    clearTimeout(S.hudTimer);
    S.hudTimer = setTimeout(hudJitter, 1200 + Math.floor(Math.random() * 600)); /* 1.2~1.8초마다 숫자 살짝 변동 */
  }
  function hudStart() {
    clearTimeout(S.hudTimer); S.hudTimer = 0;
    if (!S.open || S.mode !== 'full') return;
    if (hudGps) hudGps.textContent = fmtGeo(S.geo);
    hudJitter();
  }
  function hudStop() { clearTimeout(S.hudTimer); S.hudTimer = 0; }

  function pipScanApply() { if (pipScanTx) pipScanTx.textContent = PIP_CODES[S.pipIdx % PIP_CODES.length]; }
  function pipScanStop() {
    clearInterval(S.pipCycle); S.pipCycle = 0;
    clearTimeout(S.pipSettle); S.pipSettle = 0;
  }
  function pipScanRun() {
    pipScanStop();
    S.pipIdx = 0;
    setHudState('scan');
    pipScanApply();
    S.pipCycle = setInterval(function () {
      if (!S.open || S.mode !== 'pip') { clearInterval(S.pipCycle); S.pipCycle = 0; return; }
      S.pipIdx = (S.pipIdx + 1) % PIP_CODES.length;
      pipScanApply();
    }, 420);
  }
  function pipScanFinish(ok) {
    pipScanStop();
    if (!S.open) return;
    if (!S.shotData) { setHudState('idle'); return; }
    if (pipScanOk) pipScanOk.textContent = ok ? 'OK · MATCHED' : 'ERR · NO MATCH';
    setHudState(ok ? 'done' : 'err');
    S.pipSettle = setTimeout(function () {
      S.pipSettle = 0;
      if (!S.open || S.hudState !== (ok ? 'done' : 'err')) return;
      setHudState(ok ? 'settle' : 'idle'); /* 짧게 전환 후 잔잔히 유지 */
    }, 1600);
  }

  function locate() {
    S.locName = '';
    if (stampLoc) stampLoc.textContent = '위치 확인 중…';
    var done = false;
    function applyName(n) {
      if (done) return; done = true;
      S.locName = n; setLoc(n);
    }
    var tm = setTimeout(function () { applyName(DEFAULT_LOC.name); }, 2800);
    try {
      if (!navigator.geolocation) { clearTimeout(tm); applyName(DEFAULT_LOC.name); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        var lat = p.coords.latitude, lng = p.coords.longitude;
        S.geo = { lat: lat, lng: lng };
        if (hudGps) hudGps.textContent = fmtGeo(S.geo);
        try {
          fetch(GEO_URL + '?lat=' + Number(lat).toFixed(5) + '&lng=' + Number(lng).toFixed(5), { cache: 'no-store' })
            .then(function (r) { return r.json(); }).then(function (j) {
              clearTimeout(tm);
              if (j && j.ok) {
                var parts = [];
                [j.city, j.gu, j.name].forEach(function (x) { x = String(x || '').trim(); if (x && parts.indexOf(x) < 0) parts.push(x); });
                if (parts.length) { applyName(parts.join(' ')); return; }
              }
              applyName(DEFAULT_LOC.name);
            }).catch(function () { clearTimeout(tm); applyName(DEFAULT_LOC.name); });
        } catch (e1) { clearTimeout(tm); applyName(DEFAULT_LOC.name); }
      }, function () { clearTimeout(tm); applyName(DEFAULT_LOC.name); }, { timeout: 2200, maximumAge: 300000 });
    } catch (e2) { clearTimeout(tm); applyName(DEFAULT_LOC.name); }
  }

  /* ── 유리 토스트 ──────────────────────────────────────────────────────── */
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2800);
  }
  function hideToast() { clearTimeout(S.toastTimer); if (toastEl) toastEl.classList.remove('is-on'); }

  /* ── 플래시(torch) ────────────────────────────────────────────────────── */
  /* v805 — ⚡ 자동(기본) → ⚡ ON → ⚡ OFF 3단계 플래시 */
  function flashModeLabel(m) { return m === 'on' ? '⚡ ON' : (m === 'off' ? '⚡ OFF' : '⚡ 자동'); }
  function syncFlashBtn() {
    if (!flashBtn) return;
    var mode = S.flashMode || 'auto';
    flashBtn.setAttribute('data-flash', mode);
    try { ctCam.setAttribute('data-flash', mode); } catch (eF0) {}
    flashBtn.setAttribute('aria-pressed', S.torchOn ? 'true' : 'false');
    if (flashTx) flashTx.textContent = flashModeLabel(mode);
    flashBtn.setAttribute('aria-label', '플래시 ' + flashModeLabel(mode).replace('⚡ ', '')
      + (S.torch === false ? ' — 이 기기는 손전등 제어를 지원하지 않아요' : ' — 누르면 자동 → ON → OFF'));
    try { window.__talkFlashMode = mode; window.__talkTorchOn = !!S.torchOn; } catch (eF1) {}
  }
  function readTorchCap() {
    S.torch = false;
    try {
      if (S.track && typeof S.track.getCapabilities === 'function') {
        var c = S.track.getCapabilities() || {};
        if (c.torch === true) S.torch = true;
      }
      if (!S.torch && S.track && typeof S.track.getSettings === 'function') {
        var st = S.track.getSettings() || {};
        if (typeof st.torch === 'boolean') S.torch = true;
      }
    } catch (e) { S.torch = false; }
    syncFlashBtn();
  }
  function applyTorch(want) {
    want = !!want;
    if (!S.track || S.torch !== true) return false;
    if (S.torchOn === want) { syncFlashBtn(); return true; }
    try {
      var pr = S.track.applyConstraints({ advanced: [{ torch: want }] });
      S.torchOn = want;
      syncFlashBtn();
      try { window.__talkTorchApplied = want; window.__talkTorchCalls = (window.__talkTorchCalls || 0) + 1; } catch (eT0) {}
      if (pr && typeof pr.then === 'function') {
        pr.catch(function () { showToast('플래시를 켜지 못했어요 · 잠시 뒤 다시 눌러 주세요'); });
      }
      return true;
    } catch (e) { showToast('플래시를 켜지 못했어요 · 잠시 뒤 다시 눌러 주세요'); return false; }
  }
  function stopAutoFlashLoop() { clearInterval(S.lumTimer); S.lumTimer = 0; }
  var lumCanvas = null, lumCtx = null;
  function measureLum() {
    try {
      if (!video.videoWidth || !video.videoHeight) return -1;
      if (!lumCanvas) {
        lumCanvas = document.createElement('canvas'); lumCanvas.width = 32; lumCanvas.height = 24;
        lumCtx = lumCanvas.getContext('2d', { willReadFrequently: true });
      }
      if (!lumCtx) return -1;
      lumCtx.drawImage(video, 0, 0, 32, 24);
      var d = lumCtx.getImageData(0, 0, 32, 24).data;
      var sum = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) { sum += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114); n++; }
      var lum = n ? (sum / n) : -1;
      try { window.__talkLastLum = Math.round(lum); } catch (eL0) {}
      return lum;
    } catch (e) { return -1; }
  }
  /* 자동 플래시 히스테리시스: <52 2회 연속 → 켜기 · >105 3회 연속 → 끄기 (깜빡임 방지) */
  function autoFlashStep(lum) {
    if (S.flashMode !== 'auto' || typeof lum !== 'number' || !isFinite(lum) || lum < 0) return null;
    if (lum < 52) {
      S.autoDark = (S.autoDark || 0) + 1; S.autoBright = 0;
      if (S.autoDark >= 2 && !S.torchOn) { applyTorch(true); return 'on'; }
    } else if (lum > 105) {
      S.autoBright = (S.autoBright || 0) + 1; S.autoDark = 0;
      if (S.autoBright >= 3 && S.torchOn) { applyTorch(false); return 'off'; }
    } else { S.autoDark = 0; S.autoBright = 0; }
    return S.torchOn ? 'on' : 'off';
  }
  function startAutoFlashLoop() {
    stopAutoFlashLoop();
    if (!S.open || S.flashMode !== 'auto' || !S.stream) return;
    if (S.torch !== true) {
      if (!S.autoNoteShown) { S.autoNoteShown = true; showToast('이 기기는 자동 플래시 미지원 · 수동(ON/OFF)으로 바꿔 주세요'); }
      return;
    }
    S.lumTimer = setInterval(function () {
      if (!S.open || S.flashMode !== 'auto' || !S.stream) { stopAutoFlashLoop(); return; }
      if (S.torch !== true) return;
      var lum = measureLum();
      if (lum >= 0) autoFlashStep(lum);
    }, 500);
  }
  function setFlashMode(mode, byUser) {
    mode = (mode === 'on' || mode === 'off') ? mode : 'auto';
    S.flashMode = mode;
    S.autoDark = 0; S.autoBright = 0;
    syncFlashBtn();
    if (!S.open) return;
    if (mode === 'auto') {
      if (S.torch === false) {
        if (!S.autoNoteShown) { S.autoNoteShown = true; showToast('이 기기는 자동 플래시 미지원 · 수동(ON/OFF)으로 바꿔 주세요'); }
        startAutoFlashLoop();
      } else {
        startAutoFlashLoop();
        if (byUser) showToast('⚡ 자동 플래시 · 어두우면 저절로 켜져요');
      }
    } else {
      stopAutoFlashLoop();
      if (S.torch !== true) {
        showToast('이 기기는 플래시(손전등) 제어를 지원하지 않아요 · 화면 밝기를 올려 주세요');
      } else {
        applyTorch(mode === 'on');
      }
    }
    try { console.log('[talk][cam] flash ' + mode); } catch (eFm) {}
  }
  function cycleFlashMode() {
    var next = S.flashMode === 'auto' ? 'on' : (S.flashMode === 'on' ? 'off' : 'auto');
    setFlashMode(next, true);
    return next;
  }
  /* 기존 API 호환: 토글 */
  function toggleTorch() { return setFlashMode(S.torchOn ? 'off' : 'on', true) || true; }

  /* ── 카메라 시작 / 정지 ───────────────────────────────────────────────── */
  function stopStream(st) {
    try { if (st && st.getTracks) st.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
  }
  function setLoad(msg, err) {
    if (loadTx) loadTx.textContent = msg || LOAD_TXT;
    if (loadBox) loadBox.classList.toggle('is-err', !!err);
  }
  function msgFor(err) {
    var n = String((err && err.name) || '');
    if (n === 'NotAllowedError' || n === 'SecurityError') return '카메라 권한이 필요해요 · 주소창의 카메라 권한을 허용하거나 앨범에서 고르기';
    if (n === 'NotFoundError' || n === 'DevicesNotFoundError') return '카메라를 찾지 못했어요 · 앨범에서 고르기';
    if (n === 'NotReadableError') return '다른 앱이 카메라를 쓰고 있어요 · 잠시 뒤 다시 열거나 앨범에서 고르기';
    return '카메라를 열지 못했어요 · 앨범에서 고르기';
  }
  function camFail(msg) {
    ctCam.classList.remove('is-live');
    ctCam.classList.add('is-err');
    setLoad(msg, true);
    if (albumBtn) albumBtn.hidden = false;
  }
  function onLive() {
    if (!S.open) return;
    ctCam.classList.add('is-live');
    ctCam.classList.remove('is-err');
    readTorchCap();
    if (S.flashMode === 'auto') startAutoFlashLoop();   /* v805 — ⚡ 자동이면 0.5초마다 밝기 감지 */
    updatePipBadge(S.mode === 'pip' ? (S.shotData ? 'analyzing' : 'live') : 'live');
  }
  function attachStream(st) {
    S.stream = st;
    try { S.track = (st.getVideoTracks && st.getVideoTracks()[0]) || null; } catch (e) { S.track = null; }
    try { video.srcObject = st; } catch (e) { }
    try { var p = video.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    var went = false;
    function go() { if (went || !S.open) return; went = true; onLive(); }
    try {
      video.addEventListener('loadeddata', go, { once: true });
      video.addEventListener('playing', go, { once: true });
    } catch (e) {}
    setTimeout(function () { try { if (S.open && video.readyState >= 2 && video.videoWidth > 0) go(); } catch (e) {} }, 500);
    readTorchCap();
  }
  function startCamera() {
    ctCam.classList.remove('is-live', 'is-err');
    if (albumBtn) albumBtn.hidden = true;
    setLoad(LOAD_TXT, false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camFail('이 브라우저에서는 카메라를 열 수 없어요 · 앨범에서 고르기'); return;
    }
    var sess = ++S.sess;
    var cons = { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } };
    navigator.mediaDevices.getUserMedia(cons).then(function (st) {
      if (!S.open || sess !== S.sess) { stopStream(st); return; }
      attachStream(st);
    }).catch(function (err) {
      if (!S.open || sess !== S.sess || sess === S.fallbackOnce) { camFail(msgFor(err)); return; }
      /* facingMode 제약을 못 받는 기기 → 일반 카메라로 한 번만 다시 시도 */
      S.fallbackOnce = sess;
      navigator.mediaDevices.getUserMedia({ audio: false, video: true }).then(function (st) {
        if (!S.open || sess !== S.sess) { stopStream(st); return; }
        attachStream(st);
      }).catch(function (e2) { camFail(msgFor(e2)); });
    });
  }

  /* ── v807 — 배터리/발열 절전: 판독 완료 시 스트림 자동 OFF · 60초 무동작 자동 종료 ── */
  function camGlobalToast(msg) {
    try {
      var el = document.getElementById('ctCamGToast');
      if (!el) { el = document.createElement('div'); el.id = 'ctCamGToast'; el.className = 'ct-cam-gtoast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
      el.textContent = String(msg || '');
      el.classList.add('is-on');
      clearTimeout(camGlobalToast._t);
      camGlobalToast._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e0) {} }, 2800);
      try { window.__talkCamGlobalToast = String(msg || ''); } catch (e1) {}
    } catch (e) {}
  }
  function armIdle() {
    clearTimeout(S.idleTimer); S.idleTimer = 0;
    if (!S.open) return;
    S.idleTimer = setTimeout(function () {
      S.idleTimer = 0;
      if (!S.open) return;
      try { stopCamCont(); } catch (e0) {}
      try { close(); } catch (e1) {}
      try { window.__talkCamIdleClosed = (window.__talkCamIdleClosed || 0) + 1; } catch (e2) {}
      camGlobalToast('배터리 절약을 위해 카메라를 닫았어요');
      try { console.log('[talk][cam] 60s idle -> auto close'); } catch (e3) {}
    }, S.idleLimit || 60000);
  }
  function sleepStream() {
    if (S.streamOff) return true;
    try {
      if (S.torchOn && S.track && S.track.applyConstraints) { try { S.track.applyConstraints({ advanced: [{ torch: false }] }); } catch (e0) {} }
    } catch (e) {}
    try { stopStream(S.stream); } catch (e2) {}
    S.stream = null; S.track = null;
    try { video.pause(); } catch (e3) {}
    try { video.srcObject = null; } catch (e4) {}
    S.streamOff = true; S.torchOn = false; S.torch = null;
    try { ctCam.classList.add('is-sleep'); } catch (e5) {}
    try { window.__talkCamSleeps = (window.__talkCamSleeps || 0) + 1; } catch (e6) {}
    try { console.log('[talk][cam] stream auto OFF (판독 완료)'); } catch (e7) {}
    return true;
  }
  function reshoot() {
    try { ctCam.classList.remove('is-sleep'); } catch (e0) {}
    try { window.__talkCamReshoots = (window.__talkCamReshoots || 0) + 1; } catch (e9) {}
    if (!S.open) { var ok = open(); armIdle(); return ok; }
    S.streamOff = false;
    toFull(true);
    if (!S.stream) startCamera();
    armIdle();
    return true;
  }

  /* ── 모드 전환(전체 ↔ 위쪽 작게 보기) ─────────────────────────────────── */
  function updatePipBadge(kind) {
    if (!pipBadge || !pipBadgeTx) return;
    pipBadge.classList.remove('is-spin', 'is-done', 'is-err');
    if (kind === 'analyzing') { pipBadgeTx.textContent = '분석 중…'; pipBadge.classList.add('is-spin'); }
    else if (kind === 'ask') { pipBadgeTx.textContent = '질문 확인 중…'; pipBadge.classList.add('is-spin'); }
    else if (kind === 'done') { pipBadgeTx.textContent = '판독 완료'; pipBadge.classList.add('is-done'); }
    else if (kind === 'err') { pipBadgeTx.textContent = '판독 실패 · 다시 찍기'; pipBadge.classList.add('is-err'); }
    else { pipBadgeTx.textContent = '실시간'; }
    /* v803hud — 배지 상태에 맞춰 PiP 레이더 스캔 HUD 제어 */
    try {
      if (kind === 'analyzing' || kind === 'ask') pipScanRun();
      else if (kind === 'done') pipScanFinish(true);
      else if (kind === 'err') pipScanFinish(false);
      else { pipScanStop(); if (S.hudState !== 'settle') setHudState('idle'); }
    } catch (e) {}
  }
  /* ── v803fix — 촬영 후 위쪽 카메라 화면을 상단 메인 모니터(앱 뷰) 규격에 꽉 맞춘다 ──
     다른 패널(도로 CCTV · 경로 지도 · 유튜브)과 같은 전체 폭 · 표준 높이 · 둥근 모서리 */
  var pipRO = null;
  function syncPipBox() {
    if (!S.open || S.mode !== 'pip') return;
    var av = $('appViews');
    if (!av) return;
    var r = av.getBoundingClientRect();
    if (!r || r.width < 40 || r.height < 40) return;
    var root = $('talkRoot');
    var s = 1;
    try { if (root && root.classList.contains('tr-film-shrink')) s = parseFloat(root.style.getPropertyValue('--film-s')) || 1; } catch (eFs) {}
    var w = Math.round(r.width), left = Math.round(r.left);
    /* v803fix — 필름 높이 전환: 자동 말림으로 상단 모니터가 작아지면 카메라 화면도 잘리지 않고
       비율 그대로 같은 배율로 작게 줄어든다(다른 뷰와 동일한 필름 물리) */
    if (s < 0.999) { w = Math.round(r.width * s); left = Math.round(r.left + (r.width - w) / 2); }
    ctCam.style.setProperty('--ct-pip-l', left + 'px');
    ctCam.style.setProperty('--ct-pip-t', Math.round(r.top) + 'px');
    ctCam.style.setProperty('--ct-pip-w', w + 'px');
    ctCam.style.setProperty('--ct-pip-h', Math.round(r.height) + 'px');
    /* v807b — 미니 바(160×90)처럼 작은 PiP 이면 오버레이 버튼·배지를 컴팩트 모드로 */
    try {
      if (w <= 240 || Math.round(r.height) <= 140) ctCam.setAttribute('data-compact', '1');
      else ctCam.removeAttribute('data-compact');
    } catch (eCp) {}
  }
  function watchPipBox() {
    try {
      if (!pipRO && window.ResizeObserver) {
        var av = $('appViews');
        if (!av) return;
        pipRO = new ResizeObserver(function () { syncPipBox(); });
        pipRO.observe(av);
      }
    } catch (e) {}
  }
  watchPipBox();
  window.addEventListener('resize', function () { syncPipBox(); });
  window.addEventListener('orientationchange', function () { setTimeout(syncPipBox, 350); });
  try { if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { syncPipBox(); }); } catch (eVV) {}

  function setMode(m) {
    S.mode = m;
    if (m === 'pip') hideToast();
    ctCam.setAttribute('data-mode', m);
    if (m === 'full') { try { ctCam.removeAttribute('data-compact'); } catch (eCmp) {} }
    var r = $('talkRoot');
    if (r) {
      if (m === 'full') { r.classList.add('ct-cam-full'); r.classList.remove('ct-cam-pip'); }
      else { r.classList.remove('ct-cam-full'); r.classList.add('ct-cam-pip'); }
    }
    if (pipBtn) pipBtn.setAttribute('aria-pressed', m === 'pip' ? 'true' : 'false');
    /* v803hud — 전체 촬영 중에만 텔레메트리 숫자 타이머 가동(닫히면 즉시 정지) */
    if (m === 'full') hudStart(); else hudStop();
    /* v803fix — PiP 로 접힐 때 바로 앱 뷰 규격에 맞춘다(높이 전환 중에도 ResizeObserver 가 따라옴) */
    if (m === 'pip') { syncPipBox(); try { requestAnimationFrame(syncPipBox); } catch (eRf) {} setTimeout(syncPipBox, 80); setTimeout(syncPipBox, 420); }
  }
  function toPip() {
    if (!S.open || S.mode === 'pip') return false;
    setMode('pip');
    updatePipBadge(S.shotData ? 'analyzing' : 'live');
    var t = talk(); if (t) { try { t.ensureViewExpanded && t.ensureViewExpanded('cam-pip'); t.noteActivity && t.noteActivity(); t.updateAuto && t.updateAuto(); } catch (e) {} }
    syncPipBox();
    return true;
  }
  function toFull(resetShot) {
    if (!S.open) return false;
    if (resetShot && S.shotData) {
      S.analyzeSeq++;
      S.shotData = null; S.shotAt = 0;
      if (shotImg) { shotImg.hidden = true; try { shotImg.removeAttribute('src'); } catch (e) {} }
      ctCam.setAttribute('data-shot', '0');
      pipScanStop(); setHudState('idle');
    }
    S.streamOff = false; try { ctCam.classList.remove('is-sleep'); } catch (eSl0) {}
    setMode('full');
    if (!S.stream) startCamera();
    armIdle();
    var t = talk(); if (t) { try { t.noteActivity && t.noteActivity(); t.updateAuto && t.updateAuto(); } catch (e) {} }
    return true;
  }

  /* ── 열기 / 닫기 ──────────────────────────────────────────────────────── */
  /* v807d — 카메라 위 한 줄 안내(빈 값이면 숨김) */
  function setGuide(txt) {
    S.guide = String(txt == null ? '' : txt).replace(/\s+/g, ' ').trim();
    if (guideEl) guideEl.hidden = !S.guide;
    if (guideTx && S.guide) guideTx.textContent = S.guide;
    try { window.__talkCamGuide = S.guide; } catch (e0) {}
    return S.guide;
  }
  function open(guide) {
    if (S.open) { if (guide) setGuide(guide); if (S.mode === 'pip') toFull(false); return true; }
    var t = talk();
    if (t) { try { if (t.state && t.state.rec) t.stopRec('cancel'); } catch (e) {} try { t.stopSpeak && t.stopSpeak(false); } catch (e) {} }
    S.open = true; S.mode = 'full'; S.shotData = null; S.shotAt = 0; S.analyzing = false; S.analyzeSeq++;
    setGuide(typeof guide === 'string' ? guide : '');
    S.labelShot = ''; S.labelText = ''; S.labelMed = false; S.labelMode = 'label'; S.labelCanvas = null; S.labelRes = null;
    S.photoRow = null; S.photoMedia = null;
    S.torchOn = false; S.torch = null;
    S.flashMode = 'auto'; S.autoDark = 0; S.autoBright = 0; S.autoNoteShown = false; S.lumTimer = 0;
    S.cont = false; S.contSR = null; stopCamCont(true);
    S.geo = null; if (hudGps) hudGps.textContent = fmtGeo(null);
    pipScanStop(); setHudState('idle');
    ctCam.hidden = false;
    ctCam.setAttribute('data-shot', '0');
    if (shotImg) shotImg.hidden = true;
    setMode('full');
    tick();
    clearInterval(S.tsTimer); S.tsTimer = setInterval(tick, 1000);
    setLoc('위치 확인 중…'); locate();
    updatePipBadge('live');
    S.streamOff = false;
    try { ctCam.classList.remove('is-sleep'); } catch (eSl1) {}
    startCamera();
    syncFlashBtn();
    armIdle();
    /* v804 — 📸 카메라 오버레이도 뒤로가기 1단계(다른 것과 겹쳐 열렸어도 열린 순서대로 복귀) */
    try { if (t && t.syncHistory) t.syncHistory(); } catch (eHc) {}
    return true;
  }
  function close() {
    if (!S.open) return;
    S.sess++;
    S.open = false; S.mode = null; S.analyzeSeq++;
    setGuide('');
    try {
      if (S.torchOn && S.track && S.track.applyConstraints) {
        try { S.track.applyConstraints({ advanced: [{ torch: false }] }); } catch (e) {}
      }
    } catch (e) {}
    stopStream(S.stream);
    S.stream = null; S.track = null;
    try { video.pause(); } catch (e) {}
    try { video.srcObject = null; } catch (e) {}
    ctCam.hidden = true;
    ctCam.classList.remove('is-live', 'is-err');
    ctCam.setAttribute('data-mode', 'full');
    ctCam.setAttribute('data-shot', '0');
    if (shotImg) { shotImg.hidden = true; try { shotImg.removeAttribute('src'); } catch (e) {} }
    if (loadBox) loadBox.classList.remove('is-err');
    if (albumBtn) albumBtn.hidden = true;
    S.shotData = null; S.torchOn = false; S.torch = null;
    stopAutoFlashLoop(); S.autoDark = 0; S.autoBright = 0;
    S.cont = false; stopCamCont(true);
    clearInterval(S.tsTimer); S.tsTimer = 0;
    clearTimeout(S.idleTimer); S.idleTimer = 0;
    S.streamOff = false;
    try { ctCam.classList.remove('is-sleep'); } catch (eSl2) {}
    hudStop(); pipScanStop(); setHudState('idle');
    hideToast();
    var r = $('talkRoot');
    if (r) r.classList.remove('ct-cam-full', 'ct-cam-pip');
    var t = talk();
    if (t) { try { t.noteActivity && t.noteActivity(); t.updateAuto && t.updateAuto(); } catch (e) {} }
    try { if (t && t.syncHistory) t.syncHistory(); } catch (eHc2) {}   /* v804 — 카메라 닫힘 = 뒤로가기 단계 정리 */
  }

  /* ── 촬영: 현재 카메라 화면을 그림으로 → 타임마크 각인 ─────────────────── */
  function burnStamp(ctx, w, h) {
    try {
      var d = new Date();
      var l1 = fmtDate(d) + ' ' + fmtTime(d);
      var loc = (S.locName || DEFAULT_LOC.name);
      var f1 = Math.max(15, Math.round(w * 0.027)), f2 = Math.max(12, Math.round(w * 0.020));
      var pad = Math.round(w * 0.022), gap = Math.round(f1 * 0.3);
      var panelH = Math.round(f1 + f2 + gap + pad * 1.5);
      ctx.save();
      var g = ctx.createLinearGradient(0, h - panelH - pad, 0, h);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)');
      ctx.fillStyle = g; ctx.fillRect(0, h - panelH - pad, w, panelH + pad);
      ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1;
      ctx.font = '900 ' + f1 + 'px Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillText(l1, pad, h - pad - f2 - gap * 0.5);
      ctx.font = '700 ' + f2 + 'px Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.fillText(loc + ' · 렉카연대 24시 타임마크', pad, h - pad);
      ctx.restore();
    } catch (e) {}
  }
  function captureDataUrl() {
    try {
      var vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return '';
      var scale = Math.min(1, 1280 / vw);
      var cw = Math.round(vw * scale), ch = Math.round(vh * scale);
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var ctx = cv.getContext('2d');
      ctx.drawImage(video, 0, 0, cw, ch);
      burnStamp(ctx, cw, ch);
      return cv.toDataURL('image/jpeg', 0.86);
    } catch (e) { return ''; }
  }
  function flashOnce() {
    if (!flashFx) return;
    try {
      flashFx.classList.remove('go'); void flashFx.offsetWidth; flashFx.classList.add('go');
    } catch (e) {}
  }
  function shoot() {
    if (!S.open) return false;
    if (!S.stream || !S.track) { showToast('카메라가 아직 준비 중이에요 · 잠시 뒤 다시 눌러 주세요'); return false; }
    if (!video.videoWidth || !video.videoHeight) { showToast('카메라 화면이 아직 준비 중이에요 · 잠시 뒤 다시 눌러 주세요'); return false; }
    var dataUrl = captureDataUrl();
    if (!dataUrl || dataUrl.length < 200) { showToast('사진을 찍지 못했어요 · 한 번 더 눌러 주세요'); return false; }
    flashOnce();
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}
    S.shotData = dataUrl; S.shotAt = Date.now();
    if (shotImg) { shotImg.src = dataUrl; shotImg.hidden = false; }
    ctCam.setAttribute('data-shot', '1');
    /* v807b 1안 — 안정된 일반 촬영이면 상단 PiP 오버레이를 자동으로 닫고(위 화면은 원래 보던 화면 유지),
       판독·스캔 HUD·반투명 라벨은 아래 채팅창 파란 사진 말풍선 위에서 진행한다.
       단, [계속 말로]로 카메라 스트림이 살아 있는 실시간 감시 중일 때만 기존 카메라 PiP 를 쓴다. */
    var keepCam = !!S.cont;
    if (keepCam) {
      setMode('pip');
      try { var tc = talk(); if (tc && tc.ensureViewExpanded) tc.ensureViewExpanded('cam-shot'); } catch (eTc) {}
      updatePipBadge('analyzing');
      armIdle();
    } else {
      try { closeAfterShotDetached(); } catch (eCl) {}
    }
    analyzeShot(dataUrl, keepCam);
    return true;
  }
  /* v807b 1안 — 촬영 직후 상단 PiP 오버레이만 조용히 닫는다(판독 진행 중인 채팅 분석은 취소하지 않는다) */
  function closeAfterShotDetached() {
    S.sess++;
    S.open = false; S.mode = null;
    try {
      if (S.torchOn && S.track && S.track.applyConstraints) { try { S.track.applyConstraints({ advanced: [{ torch: false }] }); } catch (e0) {} }
    } catch (e1) {}
    try { stopStream(S.stream); } catch (e2) {}
    S.stream = null; S.track = null;
    try { video.pause(); } catch (e3) {}
    try { video.srcObject = null; } catch (e4) {}
    try { ctCam.hidden = true; } catch (e5) {}
    try { ctCam.classList.remove('is-live', 'is-err'); ctCam.setAttribute('data-mode', 'full'); ctCam.setAttribute('data-shot', '0'); } catch (e6) {}
    try { if (shotImg) { shotImg.hidden = true; shotImg.removeAttribute('src'); } } catch (e7) {}
    try { if (loadBox) loadBox.classList.remove('is-err'); if (albumBtn) albumBtn.hidden = true; } catch (e8) {}
    S.torchOn = false; S.torch = null;
    try { stopAutoFlashLoop(); } catch (e9) {}
    S.autoDark = 0; S.autoBright = 0;
    try { clearInterval(S.tsTimer); S.tsTimer = 0; clearTimeout(S.idleTimer); S.idleTimer = 0; } catch (e10) {}
    S.streamOff = false;
    try { ctCam.classList.remove('is-sleep'); } catch (e11) {}
    try { hudStop(); pipScanStop(); setHudState('idle'); hideToast(); } catch (e12) {}
    try { var r = $('talkRoot'); if (r) r.classList.remove('ct-cam-full', 'ct-cam-pip'); } catch (e13) {}
    try { window.__talkCamDetached = (window.__talkCamDetached || 0) + 1; } catch (e14) {}
    try { window.__talkCamLastShotDetached = true; } catch (e15) {}
    var t = talk();
    if (t) { try { t.noteActivity && t.noteActivity(); t.updateAuto && t.updateAuto(); } catch (e16) {} try { t.syncHistory && t.syncHistory(); } catch (e17) {} }
  }

  /* ── 자동 판독(/api/vision) → talk 톡방 말풍선 ─────────────────────────── */
  function visionPost(payload, timeoutMs) {
    return new Promise(function (resolve, reject) {
      var ctl = null; try { ctl = new AbortController(); } catch (e) {}
      var tm = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} reject(new Error('timeout')); }, timeoutMs || 45000);
      fetch(VISION_URL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined
      }).then(function (r) { return r.json(); })
        .then(function (j) { clearTimeout(tm); resolve(j); })
        .catch(function (e) { clearTimeout(tm); reject(e); });
    });
  }
  function formatVision(res) {
    if (!res) return '';
    if (res.answer) return one(res.answer, 1200);
    var cat = String(res.category || '').toLowerCase();
    var out = [];
    var isDoc = cat === 'document' || res.docTitle || res.docAmount || (res.docItems && res.docItems.length);
    var isBuilding = !isDoc && (cat === 'building' || res.signText || res.businessName);
    var isCard = !isDoc && !isBuilding && (cat === 'card' || res.cardName || res.cardCompany);
    var isVeh = !isDoc && !isBuilding && !isCard && (cat === 'vehicle' || Number(res.tier) > 0 || res.carType || res.towedVehicle || res.plateNumber || res.workType || res.undercar || res.airSupply);
    if (isDoc) {
      out.push('문서 정리 결과');
      if (res.docTitle) out.push('• 문서: ' + one(res.docTitle, 60) + (res.docDate ? ' · ' + one(res.docDate, 30) : ''));
      if (res.docAmount) out.push('• 금액: ' + one(res.docAmount, 40));
      if (Array.isArray(res.docItems)) {
        res.docItems.filter(function (x) { return x && (x.k || x.v); }).slice(0, 8).forEach(function (x) {
          out.push('• ' + one(x.k, 30) + ': ' + one(x.v, 80));
        });
      }
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
      if (Array.isArray(res.docTodo)) res.docTodo.filter(Boolean).slice(0, 4).forEach(function (x) { out.push('→ ' + one(x, 90)); });
    } else if (isBuilding) {
      out.push('간판·건물 분석');
      if (res.signText) out.push('• 간판 글자: ' + one(res.signText, 120));
      if (res.businessName || res.businessKind) out.push('• 상호·업종: ' + [res.businessName, res.businessKind].filter(Boolean).join(' · '));
      if (res.phone) out.push('• 전화: ' + one(res.phone, 30));
      if (res.addressHint) out.push('• 주소 단서: ' + one(res.addressHint, 80));
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
    } else if (isCard) {
      out.push('명함·연락처 정리');
      if (res.cardName || res.cardCompany) out.push('• 이름·상호: ' + [res.cardName, res.cardCompany].filter(Boolean).join(' · '));
      if (res.cardPhone || res.phone) out.push('• 전화: ' + one(res.cardPhone || res.phone, 30));
      if (res.cardEmail) out.push('• 이메일: ' + one(res.cardEmail, 60));
      if (res.cardAddress || res.addressHint) out.push('• 주소: ' + one(res.cardAddress || res.addressHint, 100));
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
    } else if (isVeh) {
      out.push('현장 사진 레키 판독 결과');
      if (res.towedVehicle) out.push('• 피견인 차량: ' + one(res.towedVehicle, 80));
      if (res.carType) out.push('• 추정 차종·톤수: ' + one(res.carType, 60) + ((Number(res.tier) >= 1 && Number(res.tier) <= 5) ? (' (' + res.tier + '구간)') : ''));
      if (res.plateNumber) out.push('• 번호판: ' + one(res.plateNumber, 20));
      if (res.workType) out.push('• 작업 형태: ' + one(res.workType, 40) + (res.workDetail ? ' — ' + one(res.workDetail, 80) : ''));
      var under = !!res.undercar || !!res.airSupply;
      out.push('• 하체작업: ' + (under ? ('필요/감지 — ' + one(res.undercarDetail || (res.airSupply ? '에어공급(에어호스 연결)' : '하체작업'), 80)) : '특이 부위 미감지'));
      if (Array.isArray(res.warning_lights) && res.warning_lights.length) out.push('• 경고등: ' + res.warning_lights.slice(0, 6).join(', '));
      if (Array.isArray(res.fault_codes) && res.fault_codes.length) out.push('• 고장 코드: ' + res.fault_codes.slice(0, 6).join(', '));
      if (res.summary) out.push('• 현장 요약: ' + one(res.summary, 300));
    } else {
      out.push('사진 판독 결과');
      if (res.name || res.kind) out.push('• 이름: ' + one(res.name || res.kind, 60) + ((res.name && res.kind) ? (' (' + one(res.kind, 30) + ')') : ''));
      if (Array.isArray(res.features) && res.features.length) {
        out.push('• 눈에 보이는 특징');
        res.features.filter(Boolean).slice(0, 5).forEach(function (x) { out.push('   · ' + one(x, 110)); });
      }
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
      else if (res.notes) out.push('참고: ' + one(res.notes, 220));
    }
    if (out.length <= 1) {
      var fb = one(res.summary || res.notes || res.description || '', 400);
      out = [fb ? ((out[0] ? out[0] + '\n' : '') + '요약: ' + fb) : ''];
    }
    /* v807b — 일상 사진(거실·TV·음식·꽃·약·서류 등)이나 불확실한 결과에는 📚 부품 도감 줄을 붙이지 않는다(구버전 응답 방어) */
    if (!camPartsAllowed(res)) {
      out = out.map(function (x) { return String(x).replace(/📚\s*부품\s*도감:[^\n]*/g, '').replace(/\n{2,}/g, '\n').trim(); }).filter(Boolean);
    }
    return out.join('\n');
  }
  /* ── v807b — 📚 부품 도감 오매칭 가드(worker 와 같은 기준 · 클라이언트 방어) ── */
  var CAM_DAILY_RE = /(거실|침실|주방|화장실|베란다|가구|서랍|옷장|장롱|침대|소파|식탁|의자|카펫|러그|매트|커튼|블라인드|텔레비전|TV|티비|모니터|시계|벽시계|탁상시계|조명|전등|스탠드|화분|식물|꽃|음식|반찬|과일|야채|커피|컵|머그|접시|그릇|냄비|프라이팬|상자|바구니|인형|액자|책|노트|문서|영수증|약|알약|의약품|영양제|건강식품|화장품|로션|샴푸|수건|옷|신발|가방|장난감)/;
  var CAM_PART_RE = /(스타터|시동모터|발전기|알터네이터|제네레다|챔버|브레이크|패드|라이닝|캘리퍼|드럼|프로펠러|액슬|샤프트|디퍼렌셜|데후|판스프링|리프\s*스프링|에어호스|커플러|에어\s*드라이어|에어컴프|휠|타이어|허브|베어링|램프|헤드램프|라이트|범퍼|그릴|휀더|펜더|본네트|후드|라디에이터|라지에타|인터쿨러|워터펌프|오일펌프|오일팬|클러치|미션|변속기|엔진|실린더|가스켓|피스톤|터보|인젝터|DPF|요소수|머플러|마후라|쇼바|쇼크업소버|스트럿|스프링|조향|핸들|기어|PTO|리타더|킹핀|클램프|브래킷|마운트|센서|밸브|솔레노이드|릴레이|휴즈|하네스|커넥터|배터리|밧데리|점화\s*플러그|점화\s*코일|크레인|붐|윈치|후크|와이어로프|아웃트리거|플랫폼|베드|경사판|리프트\s*게이트|윙\s*바디|윙바디|프레임|차대|부품)/i;
  function camPartsAllowed(res) {
    if (!res) return false;
    if (res.unclearReason) return false;
    var cat = String(res.category || '').toLowerCase();
    var nm = String(res.name || '') + ' ' + String(res.kind || '');
    if (/확인\s*어려움/.test(nm)) return false;
    if (cat === 'vehicle') return true;
    if (cat === 'document' || cat === 'building' || cat === 'card') return false;
    var all = [nm, res.summary || '', (res.features || []).join(' '), (res.clues || []).join(' '), (res.damaged_parts || []).join(' ')].join(' ');
    if (CAM_DAILY_RE.test(nm)) return false;
    if (CAM_DAILY_RE.test(all) && !/(부품|파편|파손|자동차|차량)/.test(nm)) return false;
    return CAM_PART_RE.test(all) && /(부품|파편|파손|자동차|차량|정비|교체)/.test(all);
  }
  /* ── v807b — 사진 하단 반투명 라벨(캔버스 합성 · 원본 훼손 없음) ── */
  var CAM_LABEL_FOOT = 'AI 참고용 · 최종 확인 필요';
  var CAM_LABEL_MED = '복용 전 약사·의사 확인';
  function camMedCheck(res) {
    if (!res) return false;
    var cat = String(res.category || '').toLowerCase();
    if (cat && cat !== 'general') return false;
    var blob = [res.name, res.kind, res.summary, res.notes,
      Array.isArray(res.care) ? res.care.join(' ') : (res.care || ''),
      Array.isArray(res.features) ? res.features.join(' ') : ''].join(' ');
    if (/(의약품|처방약|일반의약품|알약|정제|캡슐|연고|시럽|안약|점안액|파스|약\s*봉투|약봉투|약병|약통|영양제|건강식품|건강기능식품|비타민|유산균|프로바이오틱스|오메가|홍삼|콜라겐|루테인|마그네슘|아연|철분|단백질\s*보충제|보충제|어린이\s*약|감기약|진통제|소염제|항생제|소화제|제산제|혈압약|당뇨약)/.test(blob)) return true;
    if (/^(약|의약품|영양제|건강식품)$/.test(String(res.kind || '').trim())) return true;
    if (/(타이레놀|아스피린|이부프로펜|아세트아미노펜|판콜|판피린|지르텍|알레그라|비타민[CDB]?|유산균|홍삼정)/.test(String(res.name || ''))) return true;
    if (/(복용\s*전.*(약사|의사)|약사.*의사.*확인)/.test(blob)) return true;
    return false;
  }
  function camLabelAuto(res) {
    if (!res) return { text: '사진 판독 결과', med: false };
    var med = camMedCheck(res);
    var cat = String(res.category || '').toLowerCase();
    /* v807b — 일상 사진이면 요약에 섞여 온 📚 부품 도감 줄을 라벨에도 넣지 않는다 */
    var sumClean = String(res.summary || '');
    if (!camPartsAllowed(res)) sumClean = sumClean.replace(/📚\s*부품\s*도감:[^\n]*/g, '').replace(/\s+/g, ' ').trim();
    var resS = {}; for (var k in res) { try { resS[k] = res[k]; } catch (e0) {} } resS.summary = sumClean;
    res = resS;
    var l1 = '', l2 = '', l1f = '', l2f = '';
    if (cat === 'document' || res.docTitle || res.docAmount) {
      l1 = [res.docTitle && one(res.docTitle, 28), res.docAmount && one(res.docAmount, 20)].filter(Boolean).join(' · ') || '문서';
      l2 = one(res.summary || '', 50); l2f = one(res.summary || '', 420);
    } else if (cat === 'building' || res.signText || res.businessName) {
      l1 = [res.businessName, res.businessKind].filter(Boolean).join(' · ') || one(res.signText || '', 30) || '간판·건물';
      l2 = [res.phone ? '☎ ' + one(res.phone, 20) : '', one(res.summary || '', 40)].filter(Boolean).join(' · ');
      l2f = [res.phone ? '☎ ' + one(res.phone, 30) : '', one(res.summary || '', 420)].filter(Boolean).join(' · ');
    } else if (cat === 'card' || res.cardName || res.cardCompany) {
      l1 = [res.cardName, res.cardCompany].filter(Boolean).join(' · ') || '명함';
      l2 = [res.cardPhone || res.phone || '', one(res.cardTitle || '', 20)].filter(Boolean).join(' · ');
      l2f = l2;
    } else if (cat === 'vehicle' || Number(res.tier) > 0 || res.carType || res.plateNumber || res.towedVehicle || res.workType) {
      l1 = [res.carType || one(res.towedVehicle || '', 22), res.plateNumber].filter(Boolean).join(' · ') || '현장 차량';
      l2 = [res.workType, one(res.summary || res.workDetail || '', 42)].filter(Boolean).join(' · ');
      l2f = [res.workType, one(res.summary || res.workDetail || '', 420)].filter(Boolean).join(' · ');
    } else {
      l1 = [res.name || res.kind, (res.name && res.kind) ? res.kind : ''].filter(Boolean).join(' · ') || '사진 판독 결과';
      l2 = one(res.summary || res.notes || '', 50); l2f = one(res.summary || res.notes || '', 420);
    }
    l1f = one(l1, 58); if (!l2f) l2f = l2;
    l1 = one(l1, 58); l2 = one(l2, 66);
    var lines = [];
    if (l1) lines.push(l1);
    if (l2 && l2 !== l1) lines.push(l2);
    var flines = [];
    if (l1f) flines.push(l1f);
    if (l2f && l2f !== l1f) flines.push(l2f);
    /* v814f — fullText: AR 분석 박스·Canvas 저장용 전체 문장(라벨용 42/66자 잘림 없음) */
    return { text: lines.join('\n'), med: med, fullText: flines.join('\n'), fullLines: flines };
  }
  function camLabelWrap(ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (raw) {
      var ln = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!ln) return;
      var cur = '';
      for (var i = 0; i < ln.length; i++) {
        var ch = ln.charAt(i);
        if (cur && ctx.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; }
        else cur += ch;
      }
      if (cur) out.push(cur);
    });
    return out;
  }
  function camLabelRender(cv, dataUrl, text, med, showLabel, cb) {
    if (!cv || !dataUrl) { if (cb) cb(null); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var W = img.naturalWidth || img.width || 1280, H = img.naturalHeight || img.height || 720;
        cv.width = W; cv.height = H;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, W, H);
        var info = { w: W, h: H, labeled: !!showLabel, text: String(text || ''), med: !!med, footer: CAM_LABEL_FOOT, warning: med ? CAM_LABEL_MED : '', lines: [] };
        if (showLabel) {
          var fs = Math.max(15, Math.round(W * 0.031));
          var fs2 = Math.max(11, Math.round(W * 0.021));
          var pad = Math.round(W * 0.028);
          var padB = Math.max(8, Math.round(pad * 0.55));
          var maxW = W - pad * 2 - 4;
          ctx.font = '800 ' + fs + 'px Pretendard, "Noto Sans KR", sans-serif';
          var lines = camLabelWrap(ctx, text, maxW);
          var lineH = Math.round(fs * 1.32);
          var footY = H - padB;                              /* 각주 베이스라인 — 밴드 맨 아래 안쪽 */
          var footTop = footY - fs2;
          var warnH = med ? Math.round(fs2 * 1.75) : 0;
          var maxBand = Math.round(H * 0.58);
          /* v814b — 하단 줄 잘림 0: 본문·주의·각주가 모두 밴드 안에 들어오게 줄 수를 먼저 맞춘다 */
          var bottomLimit = footTop - Math.round(fs * 0.42) - warnH;   /* 마지막 본문 줄의 하한 */
          var maxLines = Math.max(1, Math.floor((bottomLimit - (H - maxBand) - pad - fs) / lineH) + 1);
          if (lines.length > maxLines) {
            lines = lines.slice(0, maxLines);
            if (lines.length) {
              var lastL = lines[lines.length - 1];
              while (lastL.length > 1 && ctx.measureText(lastL + '…').width > maxW) lastL = lastL.slice(0, -1);
              lines[lines.length - 1] = lastL + '…';
            }
          }
          if (!lines.length) lines = [''];
          info.lines = lines;
          var lastBase = bottomLimit;
          var firstBase = lastBase - (lines.length - 1) * lineH;
          var bandTop = Math.max(0, firstBase - fs - pad);
          var bandH = H - bandTop;
          var g = ctx.createLinearGradient(0, bandTop, 0, H);
          g.addColorStop(0, 'rgba(0,0,0,.72)'); g.addColorStop(0.45, 'rgba(0,0,0,.84)'); g.addColorStop(1, 'rgba(0,0,0,.91)');
          ctx.fillStyle = g; ctx.fillRect(0, bandTop, W, bandH);
          ctx.textBaseline = 'alphabetic';
          ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = 4;
          ctx.fillStyle = '#ffffff'; ctx.font = '800 ' + fs + 'px Pretendard, "Noto Sans KR", sans-serif';
          for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], pad, firstBase + i * lineH);
          info.lastLineBottom = lastBase;
          if (med) {
            var warnBase = footTop - Math.round(fs2 * 0.45);
            ctx.fillStyle = '#fde68a'; ctx.font = '900 ' + fs2 + 'px Pretendard, "Noto Sans KR", sans-serif';
            ctx.fillText('⚠ ' + CAM_LABEL_MED, pad, warnBase);
            info.warnBase = warnBase;
          }
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.font = '700 ' + fs2 + 'px Pretendard, "Noto Sans KR", sans-serif';
          ctx.fillText(CAM_LABEL_FOOT, pad, footY);
          info.bandH = bandH; info.bandTop = bandTop; info.footY = footY; info.fs = fs; info.fs2 = fs2;
          info.allInside = (bandTop >= 0) && (bandH <= maxBand + 1) && (footY <= H - 2) && (lastBase < footY - fs2 * 0.6);
        }
        try { window.__talkCamLabelInfo = info; } catch (e0) {}
        if (cb) cb(cv);
      } catch (e) { if (cb) cb(null); }
    };
    img.onerror = function () { if (cb) cb(null); };
    img.src = dataUrl;
  }
  function camLabelCardEl() { return document.querySelector('#bubbles .tr-cam-labelcard'); }
  function camLabelRedraw() {
    var cv = (S.labelCanvas && document.body.contains(S.labelCanvas)) ? S.labelCanvas : document.querySelector('#bubbles .tr-cam-labelcv');
    if (!cv || !S.labelShot) return;
    S.labelCanvas = cv;
    camLabelRender(cv, S.labelShot, S.labelText, S.labelMed, S.labelMode !== 'orig');
  }
  function camLabelSetMode(mode) {
    S.labelMode = (mode === 'orig') ? 'orig' : 'label';
    var card = camLabelCardEl(); if (!card) return S.labelMode;
    Array.prototype.forEach.call(card.querySelectorAll('[data-cam-labelmode]'), function (b) {
      var on = b.getAttribute('data-cam-labelmode') === S.labelMode;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { card.setAttribute('data-mode', S.labelMode); } catch (e) {}
    camLabelRedraw();
    try { window.__talkCamLabelMode = S.labelMode; } catch (e1) {}
    return S.labelMode;
  }
  function camLabelSetText(txt) {
    S.labelText = String(txt == null ? '' : txt).replace(/\r/g, '').slice(0, 240);
    var inp = document.querySelector('#bubbles .tr-cam-labelin');
    if (inp && inp.value !== S.labelText) inp.value = S.labelText;
    camLabelRedraw();
    try { window.__talkCamLabelText = S.labelText; } catch (e1) {}
    return S.labelText;
  }
  function camLabelDataUrl() {
    var cv = S.labelCanvas || document.querySelector('#bubbles .tr-cam-labelcv');
    if (!cv) return '';
    try { return cv.toDataURL('image/jpeg', 0.92); } catch (e) { return ''; }
  }
  function camLabelFileName() {
    var d = new Date(), y = d.getFullYear(), m = pad2(d.getMonth() + 1), dd = pad2(d.getDate());
    return '렉카연대_현장사진_' + y + m + dd + '.jpg';
  }
  function camLabelSave() {
    var url = camLabelDataUrl(); if (!url) return null;
    var name = camLabelFileName();
    var a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener';
    a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e0) {} }, 600);
    var r = { fmt: S.labelMode === 'orig' ? 'orig' : 'label', name: name, mode: S.labelMode, text: S.labelText, med: S.labelMed, len: url.length };
    try { window.__talkCamLabelLast = r; } catch (e1) {}
    showToast(S.labelMode === 'orig' ? '원본 사진을 저장했어요' : '라벨 포함 사진을 저장했어요');
    return r;
  }
  async function camLabelShare() {
    var url = camLabelDataUrl(); if (!url) return null;
    var name = camLabelFileName();
    try {
      var blob = await (await fetch(url)).blob();
      var file = new File([blob], name, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: '렉카연대 24시 현장 사진', text: CAM_LABEL_FOOT });
        var rs = { fmt: 'share', name: name, mode: S.labelMode, text: S.labelText, med: S.labelMed };
        try { window.__talkCamLabelLast = rs; } catch (e1) {}
        return rs;
      }
    } catch (e0) { if (e0 && e0.name === 'AbortError') return { fmt: 'share-cancel' }; }
    return camLabelSave();
  }
  /* ── v807b 1안 — 채팅창 파란 사진 말풍선 위 레이더 스캔 HUD ── */
  function attachPhotoHud(row) {
    try {
      var bub = row && row.querySelector ? row.querySelector('.tr-bub-photo') : null;
      if (!bub) return false;
      var img = bub.querySelector('.tr-bub-img'); if (!img) return false;
      var media = bub.querySelector('.tr-photo-media');
      if (!media) {
        media = document.createElement('div'); media.className = 'tr-photo-media';
        bub.insertBefore(media, img); media.appendChild(img);
      }
      Array.prototype.forEach.call(media.querySelectorAll('.tr-photo-hud, .tr-cam-labelcv'), function (e) { try { e.parentNode.removeChild(e); } catch (e0) {} });
      media.classList.remove('is-labeled');
      img.style.display = '';
      var hud = document.createElement('div');
      hud.className = 'tr-photo-hud'; hud.setAttribute('data-photo-hud', '1'); hud.setAttribute('aria-hidden', 'true');
      hud.innerHTML = '<div class="tr-photo-scanline"></div><div class="tr-photo-scanbar"></div><div class="tr-photo-reticle"></div><span class="tr-photo-badge"><i></i>분석 중...</span>';
      media.appendChild(hud);
      S.photoRow = row; S.photoMedia = media;
      try { window.__talkPhotoHud = { active: true, badge: '분석 중...', row: true }; } catch (e1) {}
      var t = talk(); try { t && t.scrollBottom && t.scrollBottom(); } catch (e2) {}
      return true;
    } catch (e) { return false; }
  }
  function removePhotoHud(row) {
    try {
      var r = row || S.photoRow;
      var hud = null;
      if (r && r.querySelector) hud = r.querySelector('.tr-photo-hud');
      if (!hud) hud = document.querySelector('#bubbles .tr-photo-hud');
      if (hud) {
        hud.classList.add('is-done');
        var h = hud;
        setTimeout(function () { try { h.parentNode && h.parentNode.removeChild(h); } catch (e0) {} }, 340);
      }
      try { window.__talkPhotoHud = { active: false, done: true }; } catch (e1) {}
    } catch (e) {}
  }
  function addCamLabelCard(shotData, res, rowOpt) {
    var t = talk();
    var row = rowOpt || S.photoRow || null;
    var bub = row && row.querySelector ? row.querySelector('.tr-bub-photo') : null;
    if (!bub) { var rows = document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo'); bub = rows[rows.length - 1] || null; }
    if (!bub) { var ab = document.querySelectorAll('#bubbles .tr-msg.ai .tr-bub'); bub = ab[ab.length - 1] || null; }   /* 폴백: 결과 말풍선 */
    if (!bub) return false;
    var prev = bub.querySelector('.tr-cam-labelcard'); if (prev) { try { prev.parentNode.removeChild(prev); } catch (e0) {} }
    var oldForce = document.querySelector('#bubbles > .tr-cam-labelforce'); if (oldForce) { try { oldForce.parentNode.removeChild(oldForce); } catch (e0b) {} }
    var auto = camLabelAuto(res);
    S.labelShot = shotData || S.shotData || '';
    S.labelRes = res || null;
    S.labelMed = !!auto.med;
    S.labelText = auto.text;
    S.labelMode = 'label';
    if (!S.labelShot) return false;
    /* 사진 위에 라벨 합성 캔버스(미리보기 = 사진 말풍선 그 자리) */
    var img = bub.querySelector('.tr-bub-img');
    var media = bub.querySelector('.tr-photo-media');
    if (img && !media) {
      media = document.createElement('div'); media.className = 'tr-photo-media';
      bub.insertBefore(media, img); media.appendChild(img);
    }
    if (media) {
      Array.prototype.forEach.call(media.querySelectorAll('.tr-photo-hud, .tr-cam-labelcv'), function (e) { try { e.parentNode.removeChild(e); } catch (e1) {} });
      var cv = document.createElement('canvas');
      cv.className = 'tr-cam-labelcv'; cv.setAttribute('data-cam-labelcv', '1'); cv.setAttribute('aria-label', '사진 라벨 미리보기');
      media.appendChild(cv);
      media.classList.add('is-labeled');
      S.labelCanvas = cv; S.photoMedia = media; S.photoRow = row || S.photoRow;
    }
    var card = document.createElement('div');
    card.className = 'tr-cam-labelcard'; card.setAttribute('data-cam-label', '1'); card.setAttribute('data-mode', 'label');
    /* v814f ① — 중복 흰 «사진 라벨» 박스는 숨김(요약·저장·공유는 사진 아래 어두운 유리 띠 4버튼으로 통합) · 핸들러·기능은 그대로 유지 */
    card.hidden = true; card.setAttribute('aria-hidden', 'true');
    card.innerHTML = '<div class="tr-cam-labelhd"><b>사진 라벨</b><span>' + CAM_LABEL_FOOT + '</span></div>'
      + '<div class="tr-cam-labeltog" role="group" aria-label="라벨 포함 또는 원본">'
      + '<button type="button" data-cam-labelmode="label" class="on" aria-pressed="true">라벨 포함(기본)</button>'
      + '<button type="button" data-cam-labelmode="orig" aria-pressed="false">원본</button></div>'
      + '<textarea class="tr-cam-labelin" rows="2" maxlength="240" aria-label="라벨 문구 수정" placeholder="라벨 문구를 눌러 바로 고칠 수 있어요"></textarea>'
      + (S.labelMed ? ('<div class="tr-cam-labelmed" data-cam-labelmed="1">⚠ ' + CAM_LABEL_MED + ' · 라벨에 자동 부착</div>') : '')
      + '<div class="tr-cam-labelacts"><button type="button" data-cam-labelsave="1">저장</button><button type="button" data-cam-labelshare="1">공유</button></div>';
    bub.appendChild(card);
    var inp = card.querySelector('.tr-cam-labelin');
    if (inp) inp.value = S.labelText;
    if (S.labelCanvas) camLabelRender(S.labelCanvas, S.labelShot, S.labelText, S.labelMed, true);
    if (inp) inp.addEventListener('input', function () { camLabelSetText(inp.value); });
    card.addEventListener('click', function (e) {
      var t2 = e.target; if (!t2 || !t2.closest) return;
      var mb = t2.closest('[data-cam-labelmode]');
      if (mb) { e.preventDefault(); camLabelSetMode(mb.getAttribute('data-cam-labelmode')); return; }
      if (t2.closest('[data-cam-labelsave]')) { e.preventDefault(); camLabelSave(); return; }
      if (t2.closest('[data-cam-labelshare]')) { e.preventDefault(); camLabelShare(); return; }
    });
    try { window.__talkCamLabelCard = { med: S.labelMed, auto: auto.text, mode: S.labelMode, text: S.labelText, where: 'photo', hidden: true }; } catch (e2) {}
    try { if (t && t.scrollBottom) t.scrollBottom(); } catch (e3) {}
    return true;
  }
  /* ── v809 — 사진 아래쪽 반투명 검정 유리 띠: 핵심 판독 요약 + [📷 한 장 더 찍기] + [⤢ 원본]
     · 레키는 판독 결과 표시 중 56~64px 슬림 고정(talk.setPhotoAnswer) → 사진을 위로 밀어 가리지 않음
     · 사진 톡 → 띠 숨김/다시 보기 (talk-mode togglePhotoNote) · 원본 크게 보기 [⤢ 원본] */
  function escPn(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function addPhotoNote(shotData, res, rowOpt) {
    var t = talk();
    var row = rowOpt || S.photoRow || null;
    var bub = row && row.querySelector ? row.querySelector('.tr-bub-photo') : null;
    if (!bub) { var rows = document.querySelectorAll('#bubbles .tr-msg.user .tr-bub-photo'); bub = rows[rows.length - 1] || null; }
    if (!bub) return false;
    var media = bub.querySelector('.tr-photo-media');
    if (!media) {
      var img0 = bub.querySelector('.tr-bub-img');
      if (!img0) return false;
      media = document.createElement('div'); media.className = 'tr-photo-media';
      bub.insertBefore(media, img0); media.appendChild(img0);
    }
    var old = media.querySelector('.tr-photo-note');
    if (old) { try { old.parentNode.removeChild(old); } catch (e0) {} }
    var auto = camLabelAuto(res);
    var sum = String(auto.text || '').replace(/\s*\n\s*/g, ' · ').replace(/\s+/g, ' ').trim();
    if (!sum) sum = '사진 판독을 마쳤어요.';
    var note = document.createElement('div');
    note.className = 'tr-photo-note'; note.setAttribute('data-photo-note', '1');
    note.innerHTML = '<div class="tr-photo-note-tx"><b>📷 판독 요약</b><span>' + escPn(sum) + '</span></div>'
      + '<div class="tr-photo-note-acts">'
      + '<button type="button" class="tr-pn-btn tr-pn-again" data-photo-reshoot="1" aria-label="한 장 더 찍기">📷 한 장 더 찍기</button>'
      + '<button type="button" class="tr-pn-btn tr-pn-big" data-photo-big="1" aria-label="원본 크게 보기">↗ 원본</button>'
      + '<button type="button" class="tr-pn-btn tr-pn-save" data-photo-save="1" aria-label="라벨 포함 사진 저장">💾 저장</button>'
      + '<button type="button" class="tr-pn-btn tr-pn-share" data-photo-share="1" aria-label="사진 공유">↗ 공유</button>'
      + '</div>';
    media.appendChild(note);
    try { window.__talkPhotoNote = { on: true, sum: sum, med: !!auto.med, btns: 4 }; } catch (e2) {}
    try { if (t && typeof t.setPhotoAnswer === 'function') t.setPhotoAnswer(true, { overlay: true }); else if (window.__talk && window.__talk.setPhotoAnswer) window.__talk.setPhotoAnswer(true, { overlay: true }); } catch (e3) {}
    try { if (t && t.scrollBottom) t.scrollBottom(); } catch (e4) {}
    return true;
  }
  function finishAi(t, reply, ok) {
    try { if (t && t.state) { t.state.thinking = false; t.state.busy = false; } } catch (e) {}
    try { if (t && t.addBubble) { t.addBubble('ai', reply); if (t.state && t.state.history) t.state.history.push({ role: 'assistant', content: reply }); } } catch (e) {}
    updatePipBadge(ok ? 'done' : 'err');
    if (ok) { try { if (S.open) sleepStream(); } catch (eSl3) {} }   /* v807 — 판독 완료 표시 시 카메라 스트림 즉시 자동 OFF(이미 닫힌 1안은 그대로) */
    try {
      if (t && t.speak) {
        t.speak(reply, { onDone: function () { try { t.finishTurn && t.finishTurn(); } catch (e) {} } });
      } else if (t && t.finishTurn) t.finishTurn();
    } catch (e) { try { t && t.finishTurn && t.finishTurn(); } catch (e2) {} }
  }
  var REPLY_FAIL = '사진 판독 응답이 잠시 지연됐어요. 다시 한 번 [사진 찍기]를 눌러 주세요.';
  function analyzeShot(dataURL, keepCam) {
    var t = talk() || {};
    var seq = ++S.analyzeSeq;
    S.analyzing = true;
    S.keepPipShot = !!keepCam;
    /* v814b — AR 안경식 사진 판독 1화면 집중 뷰: 찍은 원본 사진 풀 화면 + 우측 상단 반투명 분석 자막 */
    try { if (typeof t.openPhotoAr === 'function') t.openPhotoAr(dataURL); else if (window.__talk && window.__talk.openPhotoAr) window.__talk.openPhotoAr(dataURL); } catch (ePa0) {}
    try { if (t.state) { t.state.thinking = true; t.state.busy = true; } } catch (e) {}
    /* v807b 1안 — 채팅창 파란 사진 말풍선 위에서 레이더 스캔 HUD → 라벨 전환 */
    var row = null;
    try { row = t.addBubble ? t.addBubble('user', '사진을 찍었어요 — 레키 자동 판독', { image: dataURL }) : null; } catch (e) {}
    try { if (t.state && t.state.history) t.state.history.push({ role: 'user', content: '사진을 찍었어요 — 레키 자동 판독' }); } catch (e) {}
    try { attachPhotoHud(row); } catch (eHud) {}
    try { t.showTyping && t.showTyping('레키가 사진을 판독 중'); } catch (e) {}
    try { t.scrollBottom && t.scrollBottom(); } catch (eSb) {}
    updatePipBadge('analyzing');
    visionPost({ image: dataURL }, 45000).then(function (j) {
      if (seq !== S.analyzeSeq) return;
      S.analyzing = false;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      var res = (j && j.ok && j.result) ? j.result : null;
      /* v806 — 번호판 찍기([📷 번호판 찍기]) 등 외부 결과 훅 */
      try { if (window.__talkCamOnResult) window.__talkCamOnResult(res); } catch (eOr) {}
      var reply = res ? formatVision(res) : '';
      if (!reply) { try { if (t.failPhotoAr) t.failPhotoAr(); } catch (ePaF0) {} finishAi(t, REPLY_FAIL, false); try { removePhotoHud(row); } catch (eRh0) {} return; }
      finishAi(t, reply, true);
      try { if (typeof t.updatePhotoAr === 'function') t.updatePhotoAr(res); else if (window.__talk && window.__talk.updatePhotoAr) window.__talk.updatePhotoAr(res); } catch (ePa1) {}   /* v814b — AR 자막에 순수 분석 글 표시 */
      /* v807 — 차량번호별 촬영 요약 폴더(rk_photo_folders) + 결과 말풍선 [📷 한 장 더 찍기] */
      try {
        var pfOut = (res && window.__talk && typeof window.__talk.recordPhotoFolder === 'function') ? window.__talk.recordPhotoFolder(res) : null;
        if (window.__talk && typeof window.__talk.addCamReshoot === 'function') window.__talk.addCamReshoot(pfOut);
        try { removePhotoHud(row); } catch (eRh) {}
        try { addCamLabelCard(dataURL, res, row); } catch (eLb) {}
        try { addPhotoNote(dataURL, res, row); } catch (ePn) {}   /* v809 — 반투명 검정 유리 띠(요약 + 한 장 더 찍기) */
      } catch (ePf) {}
    }).catch(function () {
      if (seq !== S.analyzeSeq) return;
      S.analyzing = false;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      try { removePhotoHud(row); } catch (eRh1) {}
      try { if (t.failPhotoAr) t.failPhotoAr(); } catch (ePaF1) {}   /* v814b — AR 자막 실패 안내 */
      finishAi(t, REPLY_FAIL, false);
    });
  }
  /* 찍은 사진에 대한 이어지는 질문 → 사진과 함께 /api/vision mode:ask */
  function askPhoto(q) {
    var t = talk() || {};
    var seq = ++S.analyzeSeq;
    try { if (t.state) { t.state.thinking = true; t.state.busy = true; } } catch (e) {}
    try { t.addBubble && t.addBubble('user', q); } catch (e) {}
    try { if (t.state && t.state.history) t.state.history.push({ role: 'user', content: q }); } catch (e) {}
    try { t.showTyping && t.showTyping('사진을 보며 답을 찾는 중'); } catch (e) {}
    updatePipBadge('ask');
    visionPost({ image: S.shotData, mode: 'ask', q: q, appMode: 'tow' }, 45000).then(function (j) {
      if (seq !== S.analyzeSeq || !S.open) return;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      var ans = (j && j.ok && j.result && j.result.answer) ? String(j.result.answer).trim() : '';
      if (!ans) { finishAi(t, '답을 받지 못했어요. 잠시 뒤 다시 질문해 주세요.', false); return; }
      finishAi(t, ans, true);
    }).catch(function () {
      if (seq !== S.analyzeSeq || !S.open) return;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      finishAi(t, '인터넷 연결이 원활하지 않아 답을 받지 못했어요.', false);
    });
  }
  function replySimple(txt) {
    var t = talk() || {};
    try { t.addBubble && t.addBubble('ai', txt); if (t.state && t.state.history) t.state.history.push({ role: 'assistant', content: txt }); } catch (e) {}
    try {
      if (t.speak) t.speak(txt, { onDone: function () { try { t.finishTurn && t.finishTurn(); } catch (e) {} } });
      else if (t.finishTurn) t.finishTurn();
    } catch (e) {}
  }

  /* ── v805 — [계속 말로] 연속 듣기 ON/OFF: 한 번 누르면 ● 듣는 중 유지(침묵해도 자동 OFF 안 됨) ── */
  var voiceTx = $('ctCamVoiceTx');
  function syncContBtn() {
    if (voiceBtn) {
      voiceBtn.setAttribute('aria-pressed', S.cont ? 'true' : 'false');
      voiceBtn.setAttribute('aria-label', S.cont ? '계속 말로 켜짐 — 한 번 더 누르면 끄기' : '계속 말로 — 한 번 누르면 계속 듣고 명령을 이어서 수행해요');
      try { voiceBtn.classList.toggle('is-cont', !!S.cont); } catch (eCb0) {}
    }
    if (voiceTx) voiceTx.textContent = S.cont ? '● 듣는 중' : '계속 말로';
    try { ctCam.classList.toggle('is-cont', !!S.cont); window.__talkCamCont = !!S.cont; } catch (eCb1) {}
  }
  function stopCamContSR() {
    clearTimeout(S.contTimer); S.contTimer = 0;
    var sr = S.contSR; S.contSR = null;
    if (sr) { try { sr.onresult = null; sr.onerror = null; sr.onend = null; } catch (eC0) {} try { sr.abort(); } catch (eC1) { try { sr.stop(); } catch (eC2) {} } }
  }
  function stopCamCont(silent) {
    clearTimeout(S.contTimer); S.contTimer = 0;
    stopCamContSR();
    if (!silent) S.cont = false;
    if (silent) S.cont = false;
    syncContBtn();
  }
  /* v806 (steering) — 카메라 닫기 자연어 통일 매칭: “카메라 좀 꺼줘” · “카메라 꺼 달라고” · “사진기 꺼” · “카메라 종료” …
     계속 말로 · PiP · 전체(채팅창) 3곳 모두 같은 규칙 → stopCamCont() + close() 즉시 */
  function isCamCloseCmd(s, allowBare) {
    var t = String(s || '').replace(/\s+/g, ' ').trim().replace(/[!！?？.。~∼]+$/g, '');
    var c = t.replace(/\s+/g, '');
    if (!c) return false;
    if (/(카메라|사진기|캠).{0,6}(꺼|끄|닫|종료|중지|나가|치워|없애)/.test(c)) return true;
    if (/(꺼|끄|닫|종료|나가|치워|없애).{0,5}(카메라|사진기|캠)/.test(c)) return true;
    if (/^(닫아|닫아줘|닫기|끄기|종료|종료해|나가|나가기|돌아가기|돌아가|뒤로|뒤로가기|카메라닫아|카메라종료)$/.test(c)) return true;
    if (allowBare && /^(꺼|꺼줘|꺼라|꺼달라|끄기|끄|꺼버려|카메라꺼|카메라꺼줘|카메라끄기)$/.test(c)) return true;
    return false;
  }
  function camCloseNow(where) {
    try { stopCamCont(); } catch (eC0) {}
    try { close(); } catch (eC1) {}
    try { window.__talkCamClosed = (window.__talkCamClosed || 0) + 1; window.__talkCamLastClose = where || 'cmd'; } catch (eC2) {}
  }
  function camContHandle(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    var t = s.replace(/\s+/g, '').replace(/[!！?？.。~∼]+$/g, '');
    try { window.__talkCamLastCmd = s; } catch (eCh0) {}
    if (isCamCloseCmd(s, false) || /^(돌아가기|돌아가|뒤로|뒤로가기|닫아|닫아줘|카메라닫아|종료|나가기|나가)$/.test(t)) {
      camCloseNow('cont'); return true;
    }
    if (/^(계속말로)?(그만|꺼|꺼줘|중지|정지|멈춰|말로꺼|음성꺼|듣기꺼)$/.test(t)) { stopCamCont(); showToast('계속 말로 껐어요'); return true; }
    if (/(플래시|후레쉬|손전등|라이트|불)/.test(t)) {
      if (/(자동|오토|auto)/i.test(t)) { setFlashMode('auto', true); return true; }
      if (/(꺼|끄|오프|off|해제)/i.test(t)) { setFlashMode('off', true); return true; }
      if (/(켜|온|on|비춰)/i.test(t)) { setFlashMode('on', true); return true; }
      /* 그냥 “플래시” 한마디는 3단계 순환 */
      cycleFlashMode(); return true;
    }
    if (/(분석|판독|확인해|봐줘|읽어)/.test(t) && /(해봐|해줘|해|봐|시작|다시)?$/.test(t)) {
      if (S.shotData) { analyzeShot(S.shotData); return true; }
    }
    if (/(사진|촬영|찰칵|스냅)/.test(t) && /(찍|촬영|찰칵|스냅|해줘|해)/.test(t) && !/(분석|판독|뭐|무엇|어때)/.test(t)) {
      shoot(); return true;
    }
    if (/^(찍어|찍어줘|찍어라|찍자|찰칵|사진)$/.test(t) || /찍어/.test(t) && t.length <= 12) { shoot(); return true; }
    if (/(작게|피팝|pip)/i.test(t) && /(보기|접어|작게)/.test(t)) { toPip(); return true; }
    if (/(크게|전체로|펼쳐)/.test(t) && /(보기|펼쳐|크게)/.test(t)) { toFull(false); return true; }
    /* 찍은 사진에 대한 질문은 기존 사진 질문 흐름으로 */
    if (isPhotoQuestion(s) && !isAppCommand(s)) { askPhoto(s); return true; }
    return false;
  }
  function startCamCont() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { showToast('이 브라우저에서는 계속 말로를 쓸 수 없어요'); S.cont = false; syncContBtn(); return; }
    function spawn() {
      if (!S.cont || !S.open) return;
      var sr;
      try { sr = new SR(); } catch (eSp0) { return; }
      try { sr.lang = 'ko-KR'; sr.interimResults = false; sr.continuous = true; sr.maxAlternatives = 1; } catch (eSp1) {}
      S.contSR = sr;
      sr.onresult = function (ev) {
        if (S.contSR !== sr) return;
        try {
          var txt = '', res = (ev && ev.results) ? ev.results : [];
          var start = (ev && typeof ev.resultIndex === 'number') ? ev.resultIndex : 0;
          for (var i = start; i < res.length; i++) {
            if (res[i] && res[i][0] && res[i][0].transcript) txt += res[i][0].transcript + ' ';
          }
          txt = txt.replace(/\s+/g, ' ').trim();
          try { window.__talkCamContHeard = (window.__talkCamContHeard || 0) + 1; } catch (eSp2) {}
          if (txt) camContHandle(txt);
        } catch (eSp3) {}
      };
      sr.onerror = function (ev) {
        var er = String((ev && ev.error) || '');
        try { window.__talkCamContErr = er; } catch (eSp4) {}
        if (er === 'not-allowed' || er === 'service-not-allowed') {
          S.cont = false; syncContBtn(); showToast('마이크 권한이 필요해요 · 주소창의 마이크를 허용해 주세요');
        }
      };
      sr.onend = function () {
        if (S.contSR !== sr) return;
        S.contSR = null;
        /* v805 — 침묵해도 자동 OFF 되지 않는다: 계속 ON 이면 잠시 뒤 다시 듣는다 */
        if (S.cont && S.open) { clearTimeout(S.contTimer); S.contTimer = setTimeout(spawn, 220); }
      };
      try {
        sr.start();
        try { window.__talkCamContStarted = (window.__talkCamContStarted || 0) + 1; } catch (eSp5) {}
      } catch (eSp6) {
        S.contSR = null;
        if (S.cont && S.open) { clearTimeout(S.contTimer); S.contTimer = setTimeout(spawn, 420); }
      }
    }
    spawn();
  }
  function setCamCont(on) {
    on = !!on;
    if (on === S.cont) { syncContBtn(); return S.cont; }
    S.cont = on;
    if (on) {
      if (S.mode !== 'full') toFull(false);
      syncContBtn();
      startCamCont();
      showToast('● 계속 말로 · “찍어!”, “분석해봐!”, “플래시 켜!”, “돌아가기”');
    } else {
      stopCamCont();
      showToast('계속 말로 껐어요');
    }
    try { console.log('[talk][cam] cont ' + (on ? 'on' : 'off')); } catch (eSc0) {}
    return S.cont;
  }
  function toggleCont() { return setCamCont(!S.cont); }

  /* ── 말로 이어가기: 카메라가 열려 있을 때 talk 입력을 카메라가 먼저 받는다 ── */
  function isAppCommand(s) {
    return /(요금표|표준\s*요금|요금\s*계산|계산서|동의서|유튜브|유투브|youtube|cctv|씨씨티브이|네이버|지도|경로|까지|전화|문자|통화|노래방|화면|크기|말림|펼쳐|접어|지워|삭제|초기화|관리자|관제|메뉴|폴더)/i.test(s);
  }
  function isPhotoQuestion(s) {
    return /(이거|이것|이\s*사진|사진|뭐야|뭔지|뭐임|무슨|무엇|알려|읽어|판독|번역|몇\s*(톤|km|키로|원|대|개)?|어때|어떄|괜찮|상태|확인|고장|이름|종류|번호판|차종|톤수|요약|설명|맞아|같아|보여|있어|없어|돼|되나|가능)/.test(s);
  }
  function handleTalkText(text) {
    if (!S.open) return false;
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    try { armIdle(); } catch (eAi0) {}
    if (S.mode === 'pip' && !S.shotData) {
      /* 카메라를 켠 채 작게 보기(PiP) — 말로 촬영·닫기 (v806 steering: 자연어 닫기 통일) */
      if (isCamCloseCmd(s, true)) {
        camCloseNow('pip'); replySimple('네, 카메라를 닫았어요.'); return true;
      }
      if (/(사진|촬영|찰칵)/.test(s) && /(찍|촬영|찰칵|해줘|해)/.test(s) && s.length <= 22 && !/(요금|계산|질문|뭐|무엇|어때)/.test(s)) {
        shoot(); return true;
      }
      return false;
    }
    if (S.mode === 'pip' && S.shotData) {
      if (isCamCloseCmd(s, true)) {
        camCloseNow('pip'); replySimple('네, 카메라를 닫았어요.'); return true;
      }
      if (/(다시\s*찍|다시\s*촬영|재촬영|한\s*장\s*더|또\s*찍)/.test(s) || /^(사진|촬영|찰칵)?\s*(찍어|찍어줘|찍어주세요| 찍자)$/.test(s)) {
        if (S.stream && S.track && video.videoWidth) { shoot(); return true; }
        reshoot(); return true;   /* v807 — 판독 후 스트림 자동 OFF 상태에서도 1마디로 다시 찍기 */
      }
      /* v805 — pipl에서도 “분석해봐” · “플래시 켜/꺼/자동” · “돌아가기” */
      if (/^(분석해봐|분석해|분석|다시\s*분석|판독해봐|판독해|판독)$/.test(s.replace(/\s*[!！?？]$/, ''))) { if (S.shotData) { analyzeShot(S.shotData); return true; } }
      if (/플래시|후레쉬|손전등/.test(s)) {
        var pt = s.replace(/\s+/g, '');
        if (/자동/.test(pt)) { setFlashMode('auto', true); return true; }
        if (/꺼|끄|오프|off/i.test(pt)) { setFlashMode('off', true); return true; }
        if (/켜|온|on/i.test(pt)) { setFlashMode('on', true); return true; }
        cycleFlashMode(); return true;
      }
      if (/^(돌아가기|돌아가|뒤로|닫아|닫아줘)$/.test(s.replace(/\s*[!！]$/, ''))) { close(); return true; }
      if (isPhotoQuestion(s) && !isAppCommand(s)) { askPhoto(s); return true; }
      return false;
    }
    /* v806 (steering) — 전체 카메라 상태에서도 “카메라 좀 꺼줘”·“사진기 꺼”·“카메라 종료” → 즉시 닫기 */
    if (isCamCloseCmd(s, false)) { camCloseNow('full'); replySimple('네, 카메라를 닫았어요.'); return true; }
    return false;
  }

  /* ── 이벤트 ───────────────────────────────────────────────────────────── */
  if (backBtn) backBtn.addEventListener('click', function (e) { e.preventDefault(); close(); });
  if (shutterBtn) shutterBtn.addEventListener('click', function (e) { e.preventDefault(); shoot(); });
  if (flashBtn) flashBtn.addEventListener('click', function (e) { e.preventDefault(); cycleFlashMode(); });
  if (pipBtn) pipBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if (S.mode === 'full') toPip(); else toFull(false);
  });
  if (pipFull) pipFull.addEventListener('click', function (e) { e.preventDefault(); toFull(!!S.shotData); });
  if (pipClose) pipClose.addEventListener('click', function (e) { e.preventDefault(); close(); });
  if (voiceBtn) voiceBtn.addEventListener('click', function (e) {
    e.preventDefault();
    /* v805 — [계속 말로] 한 번 누르면 ● 듣는 중 연속 ON · 한 번 더 터치할 때만 OFF */
    toggleCont();
  });
  if (albumBtn) albumBtn.addEventListener('click', function (e) { e.preventDefault(); try { fileInput && fileInput.click(); } catch (e0) {} });
  if (fileInput) fileInput.addEventListener('change', function () {
    var f = fileInput.files && fileInput.files[0];
    if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      var u = String(fr.result || '');
      try { fileInput.value = ''; } catch (e) {}
      if (!u || !S.open) return;
      S.shotData = u; S.shotAt = Date.now();
      if (shotImg) { shotImg.src = u; shotImg.hidden = false; }
      ctCam.setAttribute('data-shot', '1');
      setMode('pip');
      try { var ta = talk(); if (ta && ta.ensureViewExpanded) ta.ensureViewExpanded('cam-album'); } catch (eTa) {}
      syncPipBox();
      updatePipBadge('analyzing');
      analyzeShot(u);
      armIdle();
    };
    fr.readAsDataURL(f);
  });
  document.addEventListener('keydown', function (e) {
    if (S.open && e.key === 'Escape' && S.mode === 'full') { try { e.preventDefault(); } catch (e0) {} close(); }
  });

  /* 검증용 핸들(읽기 성격) */
  window.__talkCam = {
    state: S,
    open: open, close: close, toPip: toPip, toFull: toFull, shoot: shoot,
    toggleTorch: toggleTorch, handleTalkText: handleTalkText, analyzeShot: analyzeShot,
    formatVision: formatVision, isOpen: function () { return !!S.open; }, getMode: function () { return S.mode; },
    getHudState: function () { return S.hudState; }, syncPipBox: syncPipBox,
    /* v805 — 계속 말로 · 자동 플래시 3단계 */
    toggleCont: toggleCont, setCamCont: setCamCont, camContHandle: camContHandle, isCamCloseCmd: isCamCloseCmd, camCloseNow: camCloseNow,
    setFlashMode: setFlashMode, cycleFlashMode: cycleFlashMode, autoFlashStep: autoFlashStep,
    measureLum: measureLum, getFlashMode: function () { return S.flashMode; }, getCont: function () { return !!S.cont; },
    /* v807 — 판독 후 자동 OFF · 60초 절전 · [한 장 더 찍기] */
    reshoot: reshoot, armIdle: armIdle, sleepStream: sleepStream,
    forceIdle: function () {
      clearTimeout(S.idleTimer); S.idleTimer = 0;
      if (!S.open) return false;
      try { stopCamCont(); } catch (e0) {}
      close();
      try { window.__talkCamIdleClosed = (window.__talkCamIdleClosed || 0) + 1; } catch (e1) {}
      camGlobalToast('배터리 절약을 위해 카메라를 닫았어요');
      return true;
    },
    isStreamOff: function () { return !!S.streamOff; },
    hasLiveStream: function () { try { return !!(S.stream && S.stream.getTracks && S.stream.getTracks().some(function (t) { return t.readyState === 'live'; })); } catch (e) { return false; } },
    /* v809 — 사진 아래쪽 반투명 안내 띠(요약 + 한 장 더 찍기 + 원본) */
    addPhotoNote: addPhotoNote,
    /* v807b — 사진 하단 반투명 라벨 */
    camLabelAuto: camLabelAuto, camMedCheck: camMedCheck, camPartsAllowed: camPartsAllowed,
    addCamLabelCard: addCamLabelCard, camLabelSetMode: camLabelSetMode, camLabelSetText: camLabelSetText,
    attachPhotoHud: attachPhotoHud, removePhotoHud: removePhotoHud, closeAfterShotDetached: closeAfterShotDetached,
    camLabelSave: camLabelSave, camLabelShare: camLabelShare, camLabelRender: camLabelRender,
    camLabelGet: function () { return { mode: S.labelMode, text: S.labelText, med: S.labelMed, hasShot: !!S.labelShot, canvas: !!S.labelCanvas }; },
    /* v807d — 카메라 위 한 줄 안내 */
    setGuide: setGuide, getGuide: function () { return S.guide; }
  };
})();
