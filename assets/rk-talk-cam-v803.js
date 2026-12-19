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
    shotData: null, shotAt: 0,
    analyzing: false, analyzeSeq: 0, sess: 0,
    locName: '', tsTimer: 0, toastTimer: 0, fallbackOnce: 0,
    geo: null, hudTimer: 0, pipCycle: 0, pipSettle: 0, pipIdx: 0, hudState: 'idle'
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
  function syncFlashBtn() {
    if (!flashBtn) return;
    flashBtn.setAttribute('aria-pressed', S.torchOn ? 'true' : 'false');
    if (flashTx) flashTx.textContent = S.torchOn ? '플래시 ON' : '플래시 OFF';
    flashBtn.setAttribute('aria-label', S.torch === false
      ? '플래시(손전등) — 이 기기는 지원하지 않아요'
      : ('플래시(손전등) ' + (S.torchOn ? '끄기' : '켜기')));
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
  function toggleTorch() {
    if (!S.track || S.torch !== true) {
      showToast('이 기기는 플래시(손전등) 제어를 지원하지 않아요 · 화면 밝기를 올려 주세요');
      return false;
    }
    var want = !S.torchOn;
    try {
      var pr = S.track.applyConstraints({ advanced: [{ torch: want }] });
      if (pr && typeof pr.then === 'function') {
        pr.then(function () { S.torchOn = want; syncFlashBtn(); })
          .catch(function () { showToast('플래시를 켜지 못했어요 · 잠시 뒤 다시 눌러 주세요'); });
      } else { S.torchOn = want; syncFlashBtn(); }
      return true;
    } catch (e) { showToast('플래시를 켜지 못했어요 · 잠시 뒤 다시 눌러 주세요'); return false; }
  }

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
    setMode('full');
    if (!S.stream) startCamera();
    var t = talk(); if (t) { try { t.noteActivity && t.noteActivity(); t.updateAuto && t.updateAuto(); } catch (e) {} }
    return true;
  }

  /* ── 열기 / 닫기 ──────────────────────────────────────────────────────── */
  function open() {
    if (S.open) { if (S.mode === 'pip') toFull(false); return true; }
    var t = talk();
    if (t) { try { if (t.state && t.state.rec) t.stopRec('cancel'); } catch (e) {} try { t.stopSpeak && t.stopSpeak(false); } catch (e) {} }
    S.open = true; S.mode = 'full'; S.shotData = null; S.shotAt = 0; S.analyzing = false; S.analyzeSeq++;
    S.torchOn = false; S.torch = null;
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
    startCamera();
    syncFlashBtn();
    /* v804 — 📸 카메라 오버레이도 뒤로가기 1단계(다른 것과 겹쳐 열렸어도 열린 순서대로 복귀) */
    try { if (t && t.syncHistory) t.syncHistory(); } catch (eHc) {}
    return true;
  }
  function close() {
    if (!S.open) return;
    S.sess++;
    S.open = false; S.mode = null; S.analyzeSeq++;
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
    clearInterval(S.tsTimer); S.tsTimer = 0;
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
    /* 촬영 직후 → 자동으로 위쪽 메인 모니터 규격(PiP) + 아래 톡방·입력바 복귀 */
    setMode('pip');
    /* v803fix — 촬영 직후에는 상단 모니터를 표준 규격으로 펼쳐 카메라 화면을 꽉 차게 보여 준다 */
    try { var tc = talk(); if (tc && tc.ensureViewExpanded) tc.ensureViewExpanded('cam-shot'); } catch (eTc) {}
    updatePipBadge('analyzing');
    analyzeShot(dataUrl);
    return true;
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
      return fb ? ((out[0] ? out[0] + '\n' : '') + '요약: ' + fb) : '';
    }
    return out.join('\n');
  }
  function finishAi(t, reply, ok) {
    try { if (t && t.state) { t.state.thinking = false; t.state.busy = false; } } catch (e) {}
    try { if (t && t.addBubble) { t.addBubble('ai', reply); if (t.state && t.state.history) t.state.history.push({ role: 'assistant', content: reply }); } } catch (e) {}
    updatePipBadge(ok ? 'done' : 'err');
    try {
      if (t && t.speak) {
        t.speak(reply, { onDone: function () { try { t.finishTurn && t.finishTurn(); } catch (e) {} } });
      } else if (t && t.finishTurn) t.finishTurn();
    } catch (e) { try { t && t.finishTurn && t.finishTurn(); } catch (e2) {} }
  }
  var REPLY_FAIL = '사진 판독 응답이 잠시 지연됐어요. 다시 한 번 [사진 찍기]를 눌러 주세요.';
  function analyzeShot(dataURL) {
    var t = talk() || {};
    var seq = ++S.analyzeSeq;
    S.analyzing = true;
    try { if (t.state) { t.state.thinking = true; t.state.busy = true; } } catch (e) {}
    try { t.addBubble && t.addBubble('user', '사진을 찍었어요 — 레키 자동 판독', { image: dataURL }); } catch (e) {}
    try { if (t.state && t.state.history) t.state.history.push({ role: 'user', content: '사진을 찍었어요 — 레키 자동 판독' }); } catch (e) {}
    try { t.showTyping && t.showTyping('레키가 사진을 판독 중'); } catch (e) {}
    updatePipBadge('analyzing');
    visionPost({ image: dataURL }, 45000).then(function (j) {
      if (seq !== S.analyzeSeq || !S.open) return;
      S.analyzing = false;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      var res = (j && j.ok && j.result) ? j.result : null;
      var reply = res ? formatVision(res) : '';
      if (!reply) { finishAi(t, REPLY_FAIL, false); return; }
      finishAi(t, reply, true);
    }).catch(function () {
      if (seq !== S.analyzeSeq || !S.open) return;
      S.analyzing = false;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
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
    if (S.mode === 'pip' && !S.shotData) {
      /* 카메라를 켠 채 작게 보기(PiP) — 말로 촬영·닫기 */
      if (/^(만능\s*)?카메라\s*(닫아|닫아줘|꺼|꺼줘|끄기|꺼버려)$/.test(s) || /^(닫아|닫아줘|꺼|꺼줘|끄기|꺼버려)$/.test(s)) {
        close(); replySimple('네, 카메라를 닫았어요.'); return true;
      }
      if (/(사진|촬영|찰칵)/.test(s) && /(찍|촬영|찰칵|해줘|해)/.test(s) && s.length <= 22 && !/(요금|계산|질문|뭐|무엇|어때)/.test(s)) {
        shoot(); return true;
      }
      return false;
    }
    if (S.mode === 'pip' && S.shotData) {
      if (/^(만능\s*)?(카메라|사진)\s*(닫아|닫아줘|꺼|꺼줘|끄기)$/.test(s) || /^(닫아|닫아줘|꺼|꺼줘|끄기)$/.test(s)) {
        close(); replySimple('네, 카메라를 닫았어요.'); return true;
      }
      if (/(다시\s*찍|다시\s*촬영|재촬영|한\s*장\s*더|또\s*찍)/.test(s) || /^(사진|촬영|찰칵)?\s*(찍어|찍어줘|찍어주세요| 찍자)$/.test(s)) {
        if (S.stream && S.track && video.videoWidth) { shoot(); return true; }
      }
      if (isPhotoQuestion(s) && !isAppCommand(s)) { askPhoto(s); return true; }
      return false;
    }
    return false;
  }

  /* ── 이벤트 ───────────────────────────────────────────────────────────── */
  if (backBtn) backBtn.addEventListener('click', function (e) { e.preventDefault(); close(); });
  if (shutterBtn) shutterBtn.addEventListener('click', function (e) { e.preventDefault(); shoot(); });
  if (flashBtn) flashBtn.addEventListener('click', function (e) { e.preventDefault(); toggleTorch(); });
  if (pipBtn) pipBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if (S.mode === 'full') toPip(); else toFull(false);
  });
  if (pipFull) pipFull.addEventListener('click', function (e) { e.preventDefault(); toFull(!!S.shotData); });
  if (pipClose) pipClose.addEventListener('click', function (e) { e.preventDefault(); close(); });
  if (voiceBtn) voiceBtn.addEventListener('click', function (e) {
    e.preventDefault();
    /* [말로] — 카메라를 위쪽 작게 보기(PiP)로 접고 talk.html 톡방 마이크를 바로 연다 */
    if (S.mode === 'full') toPip();
    setTimeout(function () {
      var t = talk();
      try { if (t && t.startRec) t.startRec(); } catch (e0) {}
    }, 260);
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
    getHudState: function () { return S.hudState; }, syncPipBox: syncPipBox
  };
})();
