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
  /* v815j ② — 옛 기본 위치 상수 폴백 제거: 신선한 GPS를 못 얻으면 «위치 확인 중 / 정확도 낮음»으로 솔직하게 표시 */
  var GEO_OPTS = { enableHighAccuracy: true, maximumAge: 0, timeout: 6000 };
  var GEO_FRESH_MS = 60000;
  var MAX_SHOTS = 30;
  var LOC_PENDING = '위치 확인 중';
  var PHOTO_MEMO_KEY = 'rk_photo_memo_v1';
  var LOAD_TXT = '카메라 준비 중 · 현장/번호판/부품/문서 자동 판독';
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtTime(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
  function fmtDate(d) { return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' (' + WEEK[d.getDay()] + ')'; }
  function one(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 200); }

  /* ══ v848 — 문서 자동 촬영 판정(순수 로직 · 단위 테스트 가능) ══
     차량·컵·배경은 자동 촬영하지 않는다. 밝고 채도 낮은 직사각형 종이 영역 +
     그 안의 글자 줄(어두운 픽셀 행) + 또렷한 가장자리가 함께 있을 때만 문서로 본다.
     흰 벽·하늘처럼 글자 없는 밝은 배경, 둥근 컵, 색이 진한 차량은 여기서 걸러진다. */
  function docAnalyzePixels(data, w, h) {
    var out = { isDoc: false, score: 0, areaFrac: 0, fill: 0, aspect: 0, darkFrac: 0, textRowRatio: 0, sharp: 0, sat: 0, box: null };
    if (!data || !w || !h || data.length < w * h * 4) return out;
    var lum = new Float32Array(w * h), satA = new Float32Array(w * h);
    var rowBright = new Int32Array(h), colBright = new Int32Array(w);
    var i, x, y, r, g, b, mx, mn, L;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = (y * w + x) * 4; r = data[i]; g = data[i + 1]; b = data[i + 2];
      L = r * 0.299 + g * 0.587 + b * 0.114;
      mx = Math.max(r, g, b); mn = Math.min(r, g, b);
      lum[y * w + x] = L; satA[y * w + x] = mx - mn;
      if (L > 165 && (mx - mn) < 72) { rowBright[y]++; colBright[x]++; }
    }
    var y0 = -1, y1 = -1, x0 = -1, x1 = -1;
    for (y = 0; y < h; y++) if (rowBright[y] > w * 0.28) { if (y0 < 0) y0 = y; y1 = y; }
    for (x = 0; x < w; x++) if (colBright[x] > h * 0.28) { if (x0 < 0) x0 = x; x1 = x; }
    if (y0 < 0 || x0 < 0) return out;
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (bw < w * 0.3 || bh < h * 0.3) return out;
    var brightIn = 0, darkIn = 0, satSum = 0, gradSum = 0, gradN = 0, textRows = 0;
    for (y = y0; y <= y1; y++) {
      var darkRow = 0;
      for (x = x0; x <= x1; x++) {
        var idx = y * w + x; L = lum[idx];
        if (L > 165 && satA[idx] < 72) brightIn++;
        if (L < 100) { darkIn++; darkRow++; }
        satSum += satA[idx];
        if (x > x0) { gradSum += Math.abs(L - lum[idx - 1]); gradN++; }
      }
      if (darkRow > bw * 0.012 && darkRow < bw * 0.6) textRows++;
    }
    var boxArea = bw * bh;
    out.areaFrac = boxArea / (w * h);
    out.fill = brightIn / boxArea;
    out.aspect = bw / bh;
    out.darkFrac = darkIn / boxArea;
    out.textRowRatio = textRows / bh;
    out.sat = satSum / boxArea;
    out.sharp = gradN ? gradSum / gradN : 0;
    out.box = { x: x0 / w, y: y0 / h, w: bw / w, h: bh / h };
    var score = 0;
    if (out.areaFrac >= 0.16 && out.areaFrac <= 0.94) score += 20;
    if (out.fill >= 0.72) score += 25; else if (out.fill >= 0.6) score += 10;
    if (out.aspect >= 0.42 && out.aspect <= 2.3) score += 15;
    if (out.darkFrac >= 0.008 && out.darkFrac <= 0.38) score += 15;
    if (out.textRowRatio >= 0.18) score += 20; else if (out.textRowRatio >= 0.1) score += 8;
    if (out.sat <= 85) score += 5;
    out.score = score;
    out.isDoc = score >= 85 && out.fill >= 0.72 && out.textRowRatio >= 0.18 && out.darkFrac >= 0.008;
    return out;
  }
  /* 문서 신호가 일정 시간 유지되고(연속 5회) 화면이 안정·또렷할 때만 ready.
     한 번 스친 문서 모양이나 흔들리는 화면으로는 자동 촬영하지 않는다. */
  function docAutoStep(st, m, now) {
    st = st || { hits: 0, stable: 0, lastBox: null, cooldownUntil: 0 };
    if (!m || !m.isDoc || m.score < 85) { st.hits = 0; st.stable = 0; st.lastBox = null; return { action: 'none', hits: 0, stable: 0 }; }
    if (now && st.cooldownUntil && now < st.cooldownUntil) return { action: 'cooldown', hits: st.hits, stable: st.stable };
    var moved = 1;
    if (st.lastBox && m.box) {
      moved = Math.abs(m.box.x - st.lastBox.x) + Math.abs(m.box.y - st.lastBox.y)
        + Math.abs(m.box.w - st.lastBox.w) + Math.abs(m.box.h - st.lastBox.h);
    }
    var frameDiff = (typeof m.diff === 'number') ? m.diff : 0;
    var steady = moved < 0.06 && frameDiff < 14;
    st.hits = (st.hits || 0) + 1;
    st.stable = steady ? (st.stable || 0) + 1 : 0;
    st.lastBox = m.box;
    var sharpOk = m.sharp >= 3.2;
    if (st.hits >= 5 && st.stable >= 3 && sharpOk) return { action: 'ready', hits: st.hits, stable: st.stable, sharp: m.sharp };
    return { action: st.hits >= 2 ? 'tracking' : 'none', hits: st.hits, stable: st.stable, sharp: m.sharp, sharpOk: sharpOk };
  }
  try { window.__talkCamDocAuto = { docAnalyzePixels: docAnalyzePixels, docAutoStep: docAutoStep }; } catch (eDoc0) {}

  /* ── DOM ──────────────────────────────────────────────────────────────── */
  var ctCam = $('ctCam'), frame = $('ctCamFrame'), video = $('ctCamVideo'), shotImg = $('ctCamShot');
  var flashFx = $('ctCamFlashFx'), loadBox = $('ctCamLoad'), loadTx = $('ctCamLoadTx'), albumBtn = $('ctCamAlbum');
  var fileInput = $('ctCamFile');
  var topBar = $('ctCamTop'), botBar = $('ctCamBot');
  var backBtn = $('ctCamBack'), stampEl = $('ctCamStamp'), stampLoc = $('ctCamStampLoc');
  var flashBtn = $('ctCamFlash'), flashTx = $('ctCamFlashTx');
  var shutterBtn = $('ctCamShutter'), voiceBtn = $('ctCamVoice'), pipBtn = $('ctCamPipBtn');
  var countEl = $('ctCamCount'), countN = $('ctCamCountN');
  var saveBtn = $('ctCamSave'), saveTx = $('ctCamSaveTx'), resetBtn = $('ctCamReset'), stripEl = $('ctShotStrip');
  var purposeMain = $('ctCamPurposeMain'), purposeSub = $('ctCamPurposeSub');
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
    /* v942 — 카메라 여는 순간·getUserMedia 요청 시각(실폰 카메라 준비 2~3초 유예) · 진행 중인 요청의 sess(중복 getUserMedia 경합 차단) */
    openedAt: 0, gumAt: 0, gumPending: 0,
    locName: '', tsTimer: 0, toastTimer: 0, fallbackOnce: 0,
    geo: null, hudTimer: 0, pipCycle: 0, pipSettle: 0, pipIdx: 0, hudState: 'idle',
    /* v807 — 판독 후 자동 OFF(발열·배터리 0) · 60초 무동작 자동 절전 종료 */
    idleLimit: 60000, idleTimer: 0, streamOff: false,
    /* v807b — 사진 하단 반투명 라벨(캔버스 합성 · 원본 훼손 없음) */
    labelRes: null, labelText: '', labelMed: false, labelMode: 'label', labelCanvas: null, labelShot: '',
    guide: '',                                 /* v807d — 카메라 위 한 줄 안내(고장 부위 비춰 보기) */
    /* v815j ① 연속 촬영 1~30장 버퍼 + ② 신선한 GPS 상태 */
    shots: [], capturing: false, bundleBusy: false,
    geoAt: 0, geoAcc: 0, geoName: null, geoStatus: 'idle', geoP: null,
    lastBundle: null, saves: 0,
    /* v848 — 문서 자동 촬영 */
    docAutoOn: true, docAutoTimer: 0, docAutoState: null, docAutoCount: 0, docAutoPrev: null, docSignal: '',
    /* v860 — 만능 카메라 판독 칩 mode (auto/accident/tow/plate/warning/card/carreg/bizreg/hand/tire/partprice/bundle4) */
    visionMode: 'auto', visionModeAt: 0
  };

  /* ── 타임마크(날짜·시각·위치 요약) ────────────────────────────────────── */
  function tick() {
    var d = new Date();
    if (stampEl) stampEl.textContent = fmtDate(d) + ' ' + fmtTime(d);
  }
  function setLoc(name) { if (stampLoc) stampLoc.textContent = name || (LOC_PENDING + '…'); }

  /* ── v803hud — 사이버 HUD 텔레메트리(전체) + PiP 레이더 스캔 ───────────── */
  function fmtGeo(g) {
    if (!g) return 'GPS 확인 중';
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

  /* ── v815j ② — 신선한 GPS만 사용: maximumAge:0 · enableHighAccuracy:true · timeout:6000 ──
     · 60초 넘은 캐시 좌표는 타임마크에 재사용하지 않고 촬영 직전에 새로 조회한다.
     · 새 좌표를 못 얻으면 «위치 확인 중 / 위치 확인 불가 · 정확도 낮음» 으로 표시(옛 동네 이름 절대 금지). */
  function geoFresh() { return !!(S.geo && S.geoAt && (Date.now() - S.geoAt) <= GEO_FRESH_MS); }
  function geoAccNote(acc) { acc = Number(acc); return (isFinite(acc) && acc > 100) ? ' · 정확도 낮음' : ''; }
  function geoStampName(name, acc, lat, lng) {
    var nm = String(name || '').trim();
    if (!nm && lat != null) nm = Number(lat).toFixed(4) + ', ' + Number(lng).toFixed(4);
    return (nm || LOC_PENDING) + geoAccNote(acc);
  }
  function fetchGeoName(lat, lng) {
    function legacy() {
      return fetch(GEO_URL + '?lat=' + Number(lat).toFixed(5) + '&lng=' + Number(lng).toFixed(5), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) {
            var parts = [];
            [j.city, j.gu, j.name].forEach(function (x) { x = String(x || '').trim(); if (x && parts.indexOf(x) < 0) parts.push(x); });
            if (parts.length) return parts.join(' ');
          }
          return '';
        }).catch(function () { return ''; });
    }
    /* v859 — 공용 역지오코딩(도로명 + 번지수) 우선 → 없으면 기존 fleet API */
    try {
      if (window.__rk859 && typeof window.__rk859.addrFetch === 'function') {
        return window.__rk859.addrFetch(lat, lng).then(function (a) {
          if (a && a.address) return String(a.address);
          return legacy();
        }).catch(function () { return legacy(); });
      }
    } catch (e0) {}
    return legacy();
  }
  function locate(force) {
    if (!force && geoFresh() && S.locName) return Promise.resolve({ ok: true, name: S.locName, geo: S.geo, cached: true });
    if (S.geoP) return S.geoP;
    S.geoStatus = 'pending';
    setLoc(LOC_PENDING + '…');
    S.geoP = new Promise(function (resolve) {
      var settled = false;
      function done(out) {
        if (settled) return; settled = true; S.geoP = null;
        try { window.__talkCamGeo = { lat: S.geo ? S.geo.lat : null, lng: S.geo ? S.geo.lng : null, acc: S.geoAcc || 0, at: S.geoAt || 0, age: S.geoAt ? (Date.now() - S.geoAt) : -1, fresh: geoFresh(), status: S.geoStatus, name: S.locName || '' }; } catch (eG) {}
        resolve(out);
      }
      var guardT = setTimeout(function () {
        if (geoFresh()) { done({ ok: true, name: S.locName, geo: S.geo }); return; }
        S.geoStatus = 'timeout'; S.locName = '위치 확인 불가 · 정확도 낮음'; setLoc(S.locName);
        done({ ok: false, name: S.locName, geo: null });
      }, 6400);
      try {
        if (!navigator.geolocation) {
          clearTimeout(guardT); S.geoStatus = 'unavailable'; S.locName = '위치 확인 불가 · 정확도 낮음'; setLoc(S.locName);
          done({ ok: false, name: S.locName, geo: null }); return;
        }
        navigator.geolocation.getCurrentPosition(function (p) {
          var lat = p.coords.latitude, lng = p.coords.longitude, acc = Number(p.coords.accuracy) || 0;
          S.geo = { lat: lat, lng: lng, acc: acc }; S.geoAt = Date.now(); S.geoAcc = acc; S.geoStatus = 'ok';
          if (hudGps) hudGps.textContent = fmtGeo(S.geo);
          fetchGeoName(lat, lng).then(function (nm) {
            clearTimeout(guardT);
            S.geoName = nm || '';
            S.locName = geoStampName(nm, acc, lat, lng);
            if (!nm || (isFinite(acc) && acc > 100)) S.geoStatus = 'low';
            setLoc(S.locName);
            try { window.__talkCamGeoFetch = (window.__talkCamGeoFetch || 0) + 1; } catch (eGf) {}
            done({ ok: true, name: S.locName, geo: S.geo, acc: acc });
          });
        }, function (err) {
          clearTimeout(guardT);
          var en = String((err && err.name) || '');
          S.geoStatus = 'err' + (en ? ':' + en : '');
          S.locName = (en === 'PERMISSION_DENIED') ? '위치 권한 없음 · 정확도 낮음' : '위치 확인 불가 · 정확도 낮음';
          setLoc(S.locName);
          done({ ok: false, name: S.locName, geo: null, err: en });
        }, GEO_OPTS);
      } catch (e) {
        clearTimeout(guardT); S.geoStatus = 'err'; S.locName = '위치 확인 불가 · 정확도 낮음'; setLoc(S.locName);
        done({ ok: false, name: S.locName, geo: null });
      }
    });
    return S.geoP;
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
  function flashModeLabel(m) { return m === 'on' ? 'ON' : (m === 'off' ? 'OFF' : '자동'); }   /* v816q — 버튼 안 번개 SVG 와 ⚡ 이모지 중복 제거(번개 1개) */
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

  /* v848 — 문서 자동초점: 지원 기기는 연속 자동초점, 화면 탭 시 그 지점 초점.
     별도 설정 없이 카메라 열 때 자동 적용. 미지원 기기는 기본 카메라 초점 + 안내. */
  function applyDocFocus() {
    try {
      if (!S.track || !S.track.getCapabilities || !S.track.applyConstraints) return false;
      var cap = S.track.getCapabilities() || {};
      var modes = cap.focusMode || [];
      if (modes.indexOf('continuous') >= 0) {
        S.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(function(){});
        try { window.__talkCamFocus = 'continuous'; } catch(e){}
        return true;
      }
      try { window.__talkCamFocus = 'default'; } catch(e2){}
    } catch (e) {}
    return false;
  }
  function tapFocus(ev) {
    try {
      if (!S.open || S.mode !== 'full') return;
      var r = video.getBoundingClientRect();
      var x = r.width ? (ev.clientX - r.left) / r.width : 0.5;
      var y = r.height ? (ev.clientY - r.top) / r.height : 0.5;
      var done = false;
      if (S.track && S.track.getCapabilities && S.track.applyConstraints) {
        var cap = S.track.getCapabilities() || {};
        var modes = cap.focusMode || [];
        var adv = {};
        if (modes.indexOf('single-shot') >= 0) adv.focusMode = 'single-shot';
        else if (modes.indexOf('continuous') >= 0) adv.focusMode = 'continuous';
        if (cap.pointsOfInterest) adv.pointsOfInterest = [{ x: Math.max(0,Math.min(1,x)), y: Math.max(0,Math.min(1,y)) }];
        if (Object.keys(adv).length) { S.track.applyConstraints({ advanced: [adv] }).catch(function(){}); done = true; }
      }
      showToast(done ? '초점을 맞추고 있어요 · 문서가 또렷해지면 찍어 주세요' : '문서를 테두리 안에 가득 채우고, 흔들리지 않게 잠시 멈춰 주세요');
      try { window.__talkCamTapFocus = { x: x, y: y, applied: done }; } catch(e){}
    } catch (e) {}
  }

  /* ══ v848 — 문서 자동 촬영 UI·루프 ══
     문서(등록증·명함·서류)를 감지하면 연속 자동초점을 걸고, 안정·또렷해지면
     안내 후 자동으로 찍어 판독(4모서리 원근 보정 포함)으로 넘긴다.
     차량·컵·배경 등 일반 장면은 자동 촬영 없이 수동 촬영 그대로. */
  var DOC_AUTO_KEY = 'rk_doc_auto_shot_v1';
  var docAutoBtn = null, docAutoBar = null, docAutoTx = null, docAutoCancelBtn = null, docAutoCanvas = null;
  function docAutoLoadPref() {
    try { var v = localStorage.getItem(DOC_AUTO_KEY); if (v === '0') S.docAutoOn = false; else if (v === '1') S.docAutoOn = true; } catch (e) {}
    return S.docAutoOn;
  }
  function ensureDocAutoUI() {
    if (docAutoBtn && docAutoBar) return;
    try {
      if (!document.getElementById('ctDocAutoStyle')) {
        var stEl = document.createElement('style'); stEl.id = 'ctDocAutoStyle';
        stEl.textContent = '.ct-docauto-bar{position:absolute;left:50%;transform:translateX(-50%);bottom:168px;z-index:70;display:flex;align-items:center;gap:10px;max-width:min(92vw,480px);padding:10px 12px;border-radius:16px;background:rgba(8,20,38,.82);color:#fff;font-size:15px;font-weight:700;line-height:1.35;box-shadow:0 8px 28px rgba(0,0,0,.35)}'
          + '.ct-docauto-bar[hidden]{display:none!important}'
          + '.ct-docauto-bar button{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.14);color:#fff;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer}'
          + '.ct-docauto-toggle{min-height:44px}';
        document.head.appendChild(stEl);
      }
      var tools = $('ctCamTools');
      if (tools && !docAutoBtn) {
        docAutoBtn = document.createElement('button');
        docAutoBtn.type = 'button'; docAutoBtn.className = 'ct-tool ct-gbtn ct-docauto-toggle'; docAutoBtn.id = 'ctCamDocAuto';
        docAutoBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setDocAuto(!S.docAutoOn, true); });
        tools.appendChild(docAutoBtn);
      }
      if (!docAutoBar) {
        docAutoBar = document.createElement('div');
        docAutoBar.className = 'ct-docauto-bar'; docAutoBar.id = 'ctCamDocAutoBar'; docAutoBar.hidden = true;
        docAutoBar.setAttribute('role', 'status'); docAutoBar.setAttribute('aria-live', 'polite');
        docAutoTx = document.createElement('span'); docAutoTx.id = 'ctCamDocAutoTx';
        docAutoCancelBtn = document.createElement('button');
        docAutoCancelBtn.type = 'button'; docAutoCancelBtn.textContent = '취소 · 수동으로';
        docAutoCancelBtn.setAttribute('aria-label', '문서 자동 촬영 취소하고 수동으로 찍기');
        docAutoCancelBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); cancelDocAuto(true); });
        docAutoBar.appendChild(docAutoTx); docAutoBar.appendChild(docAutoCancelBtn);
        ctCam.appendChild(docAutoBar);
      }
      syncDocAutoBtn();
    } catch (e) {}
  }
  function syncDocAutoBtn() {
    if (!docAutoBtn) return;
    docAutoBtn.textContent = S.docAutoOn ? '문서 자동촬영 켬' : '문서 자동촬영 끔';
    docAutoBtn.setAttribute('aria-pressed', S.docAutoOn ? 'true' : 'false');
    docAutoBtn.setAttribute('aria-label', S.docAutoOn ? '문서 자동 촬영 켜짐 — 누르면 끄고 수동으로만 찍어요' : '문서 자동 촬영 꺼짐 — 누르면 문서만 자동으로 찍어요');
    try { window.__talkCamDocAutoOn = !!S.docAutoOn; } catch (e) {}
  }
  function docAutoBanner(txt) {
    ensureDocAutoUI();
    if (!docAutoBar) return;
    if (!txt) { docAutoBar.hidden = true; return; }
    if (docAutoTx) docAutoTx.textContent = txt;
    docAutoBar.hidden = false;
  }
  function resetDocAutoState() {
    S.docAutoState = { hits: 0, stable: 0, lastBox: null, cooldownUntil: (S.docAutoState && S.docAutoState.cooldownUntil) || 0 };
    S.docAutoPrev = null;
  }
  function cancelDocAuto(byUser) {
    clearTimeout(S.docAutoCount); S.docAutoCount = 0;
    if (byUser) {
      if (!S.docAutoState) resetDocAutoState();
      S.docAutoState.cooldownUntil = Date.now() + 20000;
      S.docAutoState.hits = 0; S.docAutoState.stable = 0;
      showToast('자동 촬영을 취소했어요 · 촬영 버튼으로 직접 찍어 주세요');
      try { window.__talkCamDocAutoCancel = (window.__talkCamDocAutoCancel || 0) + 1; } catch (e) {}
    }
    docAutoBanner('');
  }
  function stopDocAutoLoop() {
    clearInterval(S.docAutoTimer); S.docAutoTimer = 0;
    clearTimeout(S.docAutoCount); S.docAutoCount = 0;
    if (docAutoBar) docAutoBar.hidden = true;
  }
  function setDocAuto(on, byUser) {
    S.docAutoOn = !!on;
    try { localStorage.setItem(DOC_AUTO_KEY, S.docAutoOn ? '1' : '0'); } catch (e) {}
    ensureDocAutoUI(); syncDocAutoBtn();
    if (!S.docAutoOn) { cancelDocAuto(false); stopDocAutoLoop(); if (byUser) showToast('문서 자동 촬영을 껐어요 · 수동으로만 찍어요'); }
    else { resetDocAutoState(); if (S.docAutoState) S.docAutoState.cooldownUntil = 0; startDocAutoLoop(); if (byUser) showToast('문서 자동 촬영을 켰어요 · 문서를 비추면 초점 맞춰 자동으로 찍어요'); }
    return S.docAutoOn;
  }
  function docAutoEligible() {
    return !!(S.docAutoOn && S.open && S.mode === 'full' && S.stream && S.track && !S.streamOff
      && !S.analyzing && !S.bundleBusy && !S.capturing && S.shots.length === 0 && video.videoWidth > 0);
  }
  function sampleDocFrame() {
    try {
      var vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return null;
      var w = 192, h = Math.max(72, Math.min(192, Math.round(192 * vh / vw)));
      if (!docAutoCanvas) docAutoCanvas = document.createElement('canvas');
      if (docAutoCanvas.width !== w || docAutoCanvas.height !== h) { docAutoCanvas.width = w; docAutoCanvas.height = h; S.docAutoPrev = null; }
      var ctx = docAutoCanvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, w, h);
      var img = ctx.getImageData(0, 0, w, h);
      var m = docAnalyzePixels(img.data, w, h);
      /* 프레임 차이(흔들림) — 이전 프레임 밝기와 비교 */
      var gray = new Float32Array(w * h), d = img.data, i;
      for (i = 0; i < w * h; i++) gray[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
      if (S.docAutoPrev && S.docAutoPrev.length === gray.length) {
        var sum = 0; for (i = 0; i < gray.length; i += 4) sum += Math.abs(gray[i] - S.docAutoPrev[i]);
        m.diff = sum / Math.ceil(gray.length / 4);
      } else m.diff = 0;
      S.docAutoPrev = gray;
      return m;
    } catch (e) { return null; }
  }
  function fireDocAuto() {
    S.docAutoCount = 0;
    if (!docAutoEligible()) { docAutoBanner(''); return; }
    docAutoBanner('');
    S.docSignal = 'auto';   /* analyzeShot 의 4모서리 원근 보정·판독 흐름과 연결 */
    try { window.__talkCamDocAutoFired = (window.__talkCamDocAutoFired || 0) + 1; } catch (e) {}
    showToast('문서를 자동으로 찍었어요 · 판독으로 넘길게요');
    var ok = shoot();
    if (!ok) { S.docSignal = ''; return; }
    /* 위치 확인으로 촬영이 늦어져도 찍힌 뒤 바로 판독으로 넘긴다 */
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (!S.open || tries > 28) { clearInterval(iv); return; }
      if (S.shots.length >= 1 && !S.capturing) { clearInterval(iv); saveAnalyze(); }
    }, 250);
  }
  function docAutoTick() {
    if (!S.open || S.mode !== 'full' || !S.docAutoOn) { stopDocAutoLoop(); return; }
    if (!docAutoEligible()) { if (!S.docAutoCount) docAutoBanner(''); return; }
    var m = sampleDocFrame();
    if (!m) return;
    if (!S.docAutoState) resetDocAutoState();
    var step = docAutoStep(S.docAutoState, m, Date.now());
    try { window.__talkCamDocAutoLast = { isDoc: m.isDoc, score: m.score, action: step.action, hits: step.hits, stable: step.stable, sharp: Math.round(m.sharp * 10) / 10, at: Date.now() }; } catch (e) {}
    if (S.docAutoCount) {
      if (!m.isDoc) cancelDocAuto(false);   /* 카운트다운 중 문서가 사라지면 취소 */
      return;
    }
    if (step.action === 'tracking') {
      applyDocFocus();   /* 문서 감지 시 연속 자동초점 */
      docAutoBanner(step.sharpOk === false ? '문서를 찾았어요 · 초점 맞추는 중이에요, 그대로 들고 계세요' : '문서를 찾았어요 · 그대로 들고 계시면 자동으로 찍어요');
    } else if (step.action === 'ready') {
      applyDocFocus();
      docAutoBanner('또렷해요 · 곧 자동으로 찍어요');
      S.docAutoCount = setTimeout(fireDocAuto, 900);
    } else if (step.action === 'none') {
      docAutoBanner('');
    }
  }
  function startDocAutoLoop() {
    ensureDocAutoUI(); syncDocAutoBtn();
    if (!S.docAutoOn || !S.open) return;
    if (S.docAutoTimer) return;
    if (!S.docAutoState) resetDocAutoState();
    S.docAutoTimer = setInterval(docAutoTick, 300);
  }
  function onLive() {
    if (!S.open) return;
    ctCam.classList.add('is-live');
    ctCam.classList.remove('is-err');
    readTorchCap(); applyDocFocus();
    docAutoLoadPref(); ensureDocAutoUI(); resetDocAutoState(); startDocAutoLoop();
    showToast(S.docAutoOn ? '문서는 비추면 초점 맞춰 자동으로 찍어요 · 차량·사물은 촬영 버튼으로 찍어 주세요' : '문서는 테두리 안에 가득 채워 주세요 · 화면을 누르면 그곳에 초점을 맞춰요');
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
    /* v942 — 같은 세션에서 getUserMedia 요청이 아직 진행 중이면 또 부르지 않는다.
       (전에는 reshoot → toFull → startCamera 가 연달아 불려 한 번 누를 때 getUserMedia 가 2~3개 동시에 걸려
        실폰에서 «다른 앱이 카메라를 쓰고 있어요 / cam_no_stream» 경합이 났다) */
    if (S.gumPending && S.gumPending === S.sess) return;
    ctCam.classList.remove('is-live', 'is-err');
    if (albumBtn) albumBtn.hidden = true;
    setLoad(LOAD_TXT, false);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camFail('이 브라우저에서는 카메라를 열 수 없어요 · 앨범에서 고르기'); return;
    }
    var sess = ++S.sess;
    S.gumPending = sess; S.gumAt = Date.now();
    var cons = { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } };
    navigator.mediaDevices.getUserMedia(cons).then(function (st) {
      if (S.gumPending === sess) S.gumPending = 0;
      if (!S.open || sess !== S.sess) { stopStream(st); return; }
      attachStream(st);
    }).catch(function (err) {
      if (S.gumPending === sess) S.gumPending = 0;
      if (!S.open || sess !== S.sess || sess === S.fallbackOnce) { camFail(msgFor(err)); return; }
      /* facingMode 제약을 못 받는 기기 → 일반 카메라로 한 번만 다시 시도 */
      S.fallbackOnce = sess;
      S.gumPending = sess; S.gumAt = Date.now();
      navigator.mediaDevices.getUserMedia({ audio: false, video: true }).then(function (st) {
        if (S.gumPending === sess) S.gumPending = 0;
        if (!S.open || sess !== S.sess) { stopStream(st); return; }
        attachStream(st);
      }).catch(function (e2) { if (S.gumPending === sess) S.gumPending = 0; camFail(msgFor(e2)); });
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
    stopDocAutoLoop();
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
    toFull(true);   /* v942 — toFull 이 스트림이 없으면 startCamera() 를 한 번만 부른다(전에는 여기서 또 불러 중복 요청) */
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
    cancelDocAuto(false); stopDocAutoLoop();
    setMode('pip');
    updatePipBadge(S.shotData ? 'analyzing' : 'live');
    var t = talk(); if (t) { try { t.ensureViewExpanded && t.ensureViewExpanded('cam-pip'); t.noteActivity && t.noteActivity(); t.updateAuto && t.updateAuto(); } catch (e) {} }
    syncPipBox();
    return true;
  }
  function toFull(resetShot) {
    if (!S.open) return false;
    if (resetShot && (S.shotData || S.shots.length)) {
      S.analyzeSeq++;
      S.shotData = null; S.shotAt = 0;
      if (S.shots.length) { S.shots = []; updateShotUI(); }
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
    /* v942 — 연 시각을 기록한다(전에는 openedAt 이 늘 0 이라 v925 camRecover 유예 2.2초가 듣지 않아
       여는 즉시 «복구»라는 이름으로 스트림을 끊고 getUserMedia 를 다시 걸었다 → cam_no_stream) */
    S.openedAt = Date.now(); S.gumAt = Date.now(); S.gumPending = 0;
    S.shots = []; S.capturing = false; S.bundleBusy = false; S.lastBundle = null;
    /* v860 — 대표 이름 «만능 카메라» + 안쪽 판독 칩(자동 분류 기본) */
    S.visionMode = 'auto';
    try { ctCam.setAttribute('data-vision-mode', 'auto'); } catch (eVm0) {}
    setPurpose('만능 카메라', '판독 칩을 고르거나 그냥 찍으면 자동 분류');
    setGuide(typeof guide === 'string' ? guide : '');
    S.labelShot = ''; S.labelText = ''; S.labelMed = false; S.labelMode = 'label'; S.labelCanvas = null; S.labelRes = null;
    S.photoRow = null; S.photoMedia = null;
    S.torchOn = false; S.torch = null;
    S.flashMode = 'auto'; S.autoDark = 0; S.autoBright = 0; S.autoNoteShown = false; S.lumTimer = 0;
    S.cont = false; S.contSR = null; stopCamCont(true);
    S.geo = null; S.geoAt = 0; S.geoAcc = 0; S.geoName = null; S.geoStatus = 'idle'; S.geoP = null;
    if (hudGps) hudGps.textContent = fmtGeo(null);
    pipScanStop(); setHudState('idle');
    ctCam.hidden = false;
    ctCam.setAttribute('data-shot', '0');
    if (shotImg) shotImg.hidden = true;
    setMode('full');
    updateShotUI();
    tick();
    clearInterval(S.tsTimer); S.tsTimer = setInterval(tick, 1000);
    setLoc(LOC_PENDING + '…'); locate(true);
    updatePipBadge('live');
    S.streamOff = false;
    try { ctCam.classList.remove('is-sleep'); } catch (eSl1) {}
    startCamera();
    syncFlashBtn();
    armIdle();
    /* v942 — 화면 상태 전환(rko=cam → 홈 큰화면·4탭·구술 숨김)을 «그 자리에서» 반영한다.
       (전에는 rk816o 동기화가 30~120ms 늦게 돌아 그 사이 홈 구술·아래 4탭이 카메라 위로 한두 프레임 비쳤다) */
    try { if (window.__rk816o && typeof window.__rk816o.sync === 'function') window.__rk816o.sync(); } catch (eSyncO942) {}
    /* v804 — 📸 카메라 오버레이도 뒤로가기 1단계(다른 것과 겹쳐 열렸어도 열린 순서대로 복귀) */
    try { if (t && t.syncHistory) t.syncHistory(); } catch (eHc) {}
    return true;
  }
  function close() {
    if (!S.open) return;
    S.sess++;
    S.gumPending = 0;
    S.open = false; S.mode = null; S.analyzeSeq++;
    S.shots = []; S.capturing = false; updateShotUI();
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
    stopAutoFlashLoop(); stopDocAutoLoop(); S.autoDark = 0; S.autoBright = 0;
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
    /* v942 — 닫는 순간 화면 상태를 «그 자리에서» 되돌린다(직전 화면 = 홈·톡방·음성방 그대로) */
    try { if (window.__rk816o && typeof window.__rk816o.sync === 'function') window.__rk816o.sync(); } catch (eSyncC942) {}
    /* v942 — 카메라 보는 동안 멈춰 둔 «말로 다 한다» 연속 듣기를 닫는 즉시 이어 듣는다(음성방 그대로 복귀) */
    try { if (t && t.state && t.state.continuous && typeof t.resumeCont === 'function') t.resumeCont(); } catch (eRc942) {}
    try { if (t && t.syncHistory) t.syncHistory(); } catch (eHc2) {}   /* v804 — 카메라 닫힘 = 뒤로가기 단계 정리 */
  }

  /* ── 촬영: 현재 카메라 화면을 그림으로 → 타임마크 각인 ─────────────────── */
  function burnStamp(ctx, w, h) {
    try {
      var d = new Date();
      var l1 = fmtDate(d) + ' ' + fmtTime(d);
      /* v815j ② — 옛 기본 동네 이름 폴백 금지: 신선한 위치가 없으면 솔직하게 «위치 확인 중» */
      var loc = (S.locName || LOC_PENDING);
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
  /* ══ v815j ① — 저장 없이 연속 촬영 1~30장: 셔터는 버퍼에 쌓고 [저장 · 분석]으로 한 번에 ══ */
  function setPurpose(main, sub) {
    if (purposeMain && main) purposeMain.textContent = main;
    if (purposeSub && sub) purposeSub.textContent = sub;
  }
  /* v860 — 2안: 만능 카메라 판독 칩 mode 분리 연결 — visionPost 가 /api/vision 본문에 mode(·camMode) 를 실어 보낸다 */
  var VISION_MODE_LABEL = { auto: '자동 분류', accident: '사고·부품', tow: '차량·특장', plate: '번호판', warning: '경고등', card: '명함', carreg: '차량등록증', bizreg: '사업자등록증', hand: '손글씨', tire: '타이어', partprice: '부품 가격', bundle4: '현장 4컷', fuel: '주변 유가' };
  var VISION_PRECISE = { accident: 1, tow: 1, plate: 1, doc: 1, bizreg: 1, carreg: 1, card: 1 };
  function setVisionMode(code, byUser) {
    code = String(code || 'auto').trim().toLowerCase();
    if (!VISION_MODE_LABEL[code]) code = 'auto';
    S.visionMode = code; S.visionModeAt = Date.now();
    var lb = VISION_MODE_LABEL[code] || '자동 분류';
    if (purposeMain) purposeMain.textContent = '만능 카메라';
    if (purposeSub) purposeSub.textContent = (code === 'auto') ? '판독 칩을 고르거나 그냥 찍으면 자동 분류' : ('판독 칩 · ' + lb + (VISION_PRECISE[code] ? ' · 정밀 판독' : ''));
    if (code === 'bundle4') setGuide('현장 4컷 — 여러 각도로 4장 찍고 [저장 · 분석]을 누르면 종합 판독해요');
    else if (S.guide && /^현장 4컷/.test(S.guide)) setGuide('');
    try { window.__talkCamMode = S.visionMode; window.__talkCamModeAt = S.visionModeAt; ctCam.setAttribute('data-vision-mode', code); } catch (e0) {}
    try { if (window.__rk860 && typeof window.__rk860.syncCamChips === 'function') window.__rk860.syncCamChips(); } catch (e1) {}
    return S.visionMode;
  }
  function getVisionMode() { return S.visionMode || 'auto'; }
  function loadPhotoMemo() { try { return String(localStorage.getItem(PHOTO_MEMO_KEY) || '').slice(0, 300); } catch (e) { return ''; } }
  function savePhotoMemo(v) { try { localStorage.setItem(PHOTO_MEMO_KEY, String(v == null ? '' : v).slice(0, 300)); } catch (e) {} }
  function updateShotUI() {
    var n = S.shots.length;
    if (countN) countN.textContent = String(n);
    if (countEl) countEl.setAttribute('data-live', S.open ? '1' : '0');
    try { ctCam.setAttribute('data-shots', String(n)); } catch (e0) {}
    /* v815l ⑤ — 연속 촬영 대기열이 1장 이상이거나 연속 촬영 모드가 켜지면 라이브 점이 빨강↔파랑 교대 점멸 */
    var _burst = n > 0 || window.__talkCamBurstMode === true;
    try { ctCam.setAttribute('data-burst', _burst ? '1' : '0'); } catch (eBst) {}
    try { window.__talkCamBurst = { on: _burst, n: n, mode: window.__talkCamBurstMode === true }; } catch (eBst2) {}
    if (saveBtn) {
      saveBtn.setAttribute('data-live', n > 0 ? '1' : '0');
      saveBtn.setAttribute('aria-disabled', n > 0 ? 'false' : 'true');
      saveBtn.classList.toggle('is-off', n <= 0);
    }
    if (resetBtn) { resetBtn.disabled = n <= 0; resetBtn.classList.toggle('is-off', n <= 0); }
    if (stripEl) {
      stripEl.hidden = n <= 0;
      if (n > 0) {
        var h = '';
        for (var i = 0; i < n; i++) {
          var sh = S.shots[i];
          h += '<div class="ct-shot-thumb" role="listitem" data-shot-idx="' + i + '"><img src="' + sh.dataUrl + '" alt="촬영 ' + (i + 1) + '번째 사진" draggable="false"><b>' + (i + 1) + '</b>'
            + '<button type="button" class="ct-shot-x" data-shot-x="' + i + '" aria-label="' + (i + 1) + '번째 사진 삭제">×</button></div>';
        }
        stripEl.innerHTML = h;
      } else { stripEl.innerHTML = ''; }
    }
    try { window.__talkCamShots = { n: n, max: MAX_SHOTS, locs: S.shots.map(function (x) { return x.loc; }), live: document.getElementById('ctCamSave') ? document.getElementById('ctCamSave').getAttribute('data-live') : null }; } catch (e1) {}
  }
  function removeShot(idx) {
    idx = Number(idx);
    if (!(idx >= 0 && idx < S.shots.length)) return false;
    var gone = S.shots.splice(idx, 1)[0];
    updateShotUI();
    showToast('사진 1장을 삭제했어요 · ' + S.shots.length + ' / ' + MAX_SHOTS);
    try { window.__talkCamRemoved = (window.__talkCamRemoved || 0) + 1; window.__talkCamLastRemoved = gone ? gone.id : ''; } catch (e) {}
    return true;
  }
  function clearShots() {
    if (!S.shots.length) { showToast('비울 사진이 없어요'); return false; }
    S.shots = []; updateShotUI();
    showToast('촬영한 사진을 모두 비웠어요');
    try { window.__talkCamClears = (window.__talkCamClears || 0) + 1; } catch (e) {}
    return true;
  }
  function doShoot() {
    if (!S.open) return false;
    if (S.shots.length >= MAX_SHOTS) { showToast('최대 ' + MAX_SHOTS + '장까지 찍었어요 — [저장 · 분석]을 눌러 주세요'); return false; }
    if (!video.videoWidth || !video.videoHeight) { showToast('카메라 화면이 아직 준비 중이에요 · 잠시 뒤 다시 눌러 주세요'); return false; }
    var dataUrl = captureDataUrl();
    if (!dataUrl || dataUrl.length < 200) { showToast('사진을 찍지 못했어요 · 한 번 더 눌러 주세요'); return false; }
    flashOnce();
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}
    var shot = {
      id: 's' + Date.now().toString(36) + S.shots.length, dataUrl: dataUrl, at: Date.now(),
      loc: (S.locName || LOC_PENDING), geo: S.geo ? { lat: S.geo.lat, lng: S.geo.lng, acc: S.geo.acc } : null
    };
    S.shots.push(shot);
    S.shotData = dataUrl; S.shotAt = shot.at;
    updateShotUI();
    armIdle();
    try { window.__talkCamLastShot = { id: shot.id, at: shot.at, loc: shot.loc, len: dataUrl.length }; window.__talkCamShoots = (window.__talkCamShoots || 0) + 1; } catch (e0) {}
    if (S.shots.length >= MAX_SHOTS) showToast(MAX_SHOTS + ' / ' + MAX_SHOTS + '장 가득 찼어요 — [저장 · 분석]을 눌러 주세요');
    else showToast('촬영 ' + S.shots.length + '/' + MAX_SHOTS + ' · 이어서 찍어도 돼요');   /* v840 — 1줄 줄바꿈 0 간결 문구 */
    return true;
  }
  function shoot() {
    if (!S.open) return false;
    if (!S.stream || !S.track) { showToast('카메라가 아직 준비 중이에요 · 잠시 뒤 다시 눌러 주세요'); return false; }
    if (S.shots.length >= MAX_SHOTS) { showToast('최대 ' + MAX_SHOTS + '장까지 찍었어요 — [저장 · 분석]을 눌러 주세요'); return false; }
    if (S.capturing) return true;
    /* v815j ② — 위치가 없거나 60초 넘은 캐시 좌표면 촬영 직전에 maximumAge:0 로 새로 조회 */
    if (geoFresh() && S.locName) return doShoot();
    S.capturing = true;
    setLoc(LOC_PENDING + '…');
    showToast('위치 확인 중…');
    armIdle();
    locate(true).then(function () { S.capturing = false; if (S.open) doShoot(); });
    return true;
  }
  /* [저장 · 분석]: 1장 = 기존 단일 분석+저장 · 2~30장 = 일괄 저장 + 여러 각도 종합 묶음 분석 */
  /* v816a — 톡방 입력칸 왼쪽 [사진(갤러리)]로 고른 사진 → 기존 사진 판독 파이프라인
     (1장: analyzeShot / 여러 장: analyzeBundle 종합 묶음 판독) — 카메라 앨범 선택과 같은 길 */
  function pickGallery(urls) {
    /* v943 (308번) — 비이미지(PDF 등)는 판독 파이프라인에 넣지 않는다: data:image/ 만 통과 */
    var list = (urls || []).filter(function (u) { return !!u && /^data:image\//i.test(String(u)); });
    if (!list.length) return false;
    var now = Date.now();
    var shots = list.slice(0, 10).map(function (u, i) { return { dataUrl: u, at: now + i }; });
    S.galleryLast = { dataUrl: list[list.length - 1], at: now + list.length };   /* v824 — 갤러리 사진 우선순위 */
    try { window.__talkGalleryPickStart = { n: shots.length, at: now }; } catch (eG0) {}
    if (shots.length === 1) {
      S.shotData = shots[0].dataUrl; S.shotAt = shots[0].at;
      analyzeShot(shots[0].dataUrl, false);
      return true;
    }
    analyzeBundle(shots, { fromGallery: true });
    return true;
  }
  function saveAnalyze() {
    if (!S.open) return false;
    if (S.bundleBusy) { showToast('판독 중이에요 · 잠시만 기다려 주세요'); return false; }
    if (!S.shots.length) { showToast('먼저 사진을 찍어 주세요'); return false; }
    if (S.capturing) { showToast('위치 확인 중이에요 · 잠시만 기다려 주세요'); return false; }
    var shots = S.shots.slice();
    S.shots = []; updateShotUI();
    S.saves = (S.saves || 0) + 1;
    try { window.__talkCamSaveAnalyze = { count: shots.length, at: Date.now(), mode: shots.length === 1 ? 'single' : 'bundle' }; } catch (e2) {}
    if (shots.length === 1) {
      /* v860x 61 — 낱장 비동기 연속 촬영: 카메라 스트림·미리보기 유지 + 백그라운드 판독 큐에 넣고 즉시 반환 */
      S.shotData = shots[0].dataUrl; S.shotAt = shots[0].at;
      enqueueBg(shots[0].dataUrl, shots[0].at);
      armIdle();
      showToast('판독은 뒤에서 — 이어서 찍어도 돼요 · [패스/취소]로 건너뛰기');
      return true;
    }
    try { stopCamCont(); } catch (e0) {}
    try { closeAfterShotDetached(); } catch (e1) {}
    analyzeBundle(shots);
    return true;
  }
  /* v818 (steering 22:32) — 촬영 원본은 기기 보관, 업로드·AI 판독 전엔 긴 변 1024px·JPEG 0.8 경량본으로 */
  function compressForSend(dataUrl, maxDim, quality) {
    return new Promise(function (resolve) {
      try {
        var img = new Image();
        img.onload = function () {
          try {
            var w = img.naturalWidth || img.width || 1024, h = img.naturalHeight || img.height || 768;
            var sc = Math.min(1, (maxDim || 1024) / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
            var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
            var out = cv.toDataURL('image/jpeg', quality || 0.8);
            resolve({ dataUrl: out, w: cw, h: ch, origLen: dataUrl.length, sendLen: out.length });
          } catch (e) { resolve({ dataUrl: dataUrl, w: 0, h: 0, origLen: dataUrl.length, sendLen: dataUrl.length }); }
        };
        img.onerror = function () { resolve({ dataUrl: dataUrl, w: 0, h: 0, origLen: dataUrl.length, sendLen: dataUrl.length }); };
        img.src = dataUrl;
      } catch (e) { resolve({ dataUrl: dataUrl, w: 0, h: 0, origLen: dataUrl.length, sendLen: dataUrl.length }); }
    });
  }
  function compressForApi(dataUrl, maxDim) {
    return new Promise(function (resolve) {
      try {
        var img = new Image();
        img.onload = function () {
          try {
            var w = img.naturalWidth || img.width || 640, h = img.naturalHeight || img.height || 480;
            var sc = Math.min(1, (maxDim || 784) / Math.max(w, h));
            var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
            var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
            resolve({ dataUrl: cv.toDataURL('image/jpeg', 0.72), w: cw, h: ch });
          } catch (e) { resolve({ dataUrl: dataUrl, w: 0, h: 0 }); }
        };
        img.onerror = function () { resolve({ dataUrl: dataUrl, w: 0, h: 0 }); };
        img.src = dataUrl;
      } catch (e) { resolve({ dataUrl: dataUrl, w: 0, h: 0 }); }
    });
  }
  function buildBundleBubble(shots, opts) {
    var t = talk() || {};
    var grid = document.createElement('div'); grid.className = 'tr-bundle-grid'; grid.setAttribute('data-bundle-grid', '1');
    var gh = '';
    for (var i = 0; i < shots.length; i++) gh += '<span class="tr-bundle-th"><img src="' + shots[i].dataUrl + '" alt="사진 ' + (i + 1) + '" draggable="false"><b>' + (i + 1) + '</b></span>';
    grid.innerHTML = gh;
    /* v943 (308번) — 갤러리에서 고른 사진은 «올렸어요» (카메라 촬영은 그대로 «찍었어요») */
    var btxt = '사진 ' + shots.length + '장을 ' + ((opts && opts.fromGallery) ? '올렸어요' : '찍었어요') + ' — 레키 종합 묶음 판독';
    try {
      var row = t.addBubble ? t.addBubble('user', btxt, { dom: grid }) : null;
      try { if (t.state && t.state.history) t.state.history.push({ role: 'user', content: btxt }); } catch (e1) {}
      return row;
    } catch (e2) { return null; }
  }
  function mergeBundleResults(results, total) {
    var outs = (results || []).filter(Boolean);
    if (!outs.length) return null;
    var base = {}; for (var k in outs[0]) { try { base[k] = outs[0][k]; } catch (e0) {} }
    function unionArr(key) {
      var a = [];
      outs.forEach(function (r) {
        (Array.isArray(r[key]) ? r[key] : []).forEach(function (x) {
          if (!x) return;
          var s = typeof x === 'string' ? x.trim() : x;
          if (!s) return;
          if (!a.some(function (y) { return JSON.stringify(y) === JSON.stringify(s); })) a.push(s);
        });
      });
      return a;
    }
    ['damaged_parts', 'warning_lights', 'fault_codes', 'underParts', 'rescueSignals', 'suggestions'].forEach(function (key) { base[key] = unionArr(key); });
    if (Array.isArray(base.suggestions)) base.suggestions = base.suggestions.slice(0, 4);
    var ritems = [];
    outs.forEach(function (r) {
      (Array.isArray(r.repair_items) ? r.repair_items : []).forEach(function (it) {
        if (!it) return;
        var key = String(it.part || '') + '|' + String(it.method || '');
        if (!ritems.some(function (x) { return (String(x.part || '') + '|' + String(x.method || '')) === key; })) ritems.push(it);
      });
    });
    base.repair_items = ritems;
    var mt = 0; outs.forEach(function (r) { var v = parseInt(r.tier, 10) || 0; if (v > mt) mt = v; });
    base.tier = mt;
    /* v815l ③ — 다중 차량(1~10대 · 소형~대형 혼재): 차종/톤수별로 vehicles 를 합쳐 «차량 1 · 차량 2 …» 로 구분 */
    function normVeh(v) {
      return {
        label: one(v.label || '', 20),
        carType: one(v.carType || v.name || '', 44),
        plate: camCleanPlate(v.plate || v.plateNumber || ''),
        workType: one(v.workType || v.status || '', 20),
        damaged_parts: (Array.isArray(v.damaged_parts) ? v.damaged_parts.filter(Boolean) : []).map(function (x) { return one(x, 30); }),
        repair_items: (Array.isArray(v.repair_items) ? v.repair_items.filter(Boolean) : []).map(function (it) {
          return { part: one(it.part || it.name || '', 26), damage: one(it.damage || '', 20), method: one(it.method || '정비', 12), cost: one(it.cost || '', 30) };
        }),
        cost_range: one(v.cost_range || '', 40)
      };
    }
    /* v859 — 다중 사진·청크에 «같은 차»가 여러 장 찍혀도 1대만 센다:
       번호판 있으면 번호판, 없으면 차종명(공백·«카고·트럭·차량» 꼬리 제거)으로 대조.
       단, 같은 청크 안에서 모델이 따로 나열한 차량은 다른 차로 보고 합치지 않는다. */
    function camVehKey(v) {
      var pl = String(v.plate || '').replace(/\s+/g, '').toLowerCase();
      if (pl) return 'p:' + pl;
      var ct = String(v.carType || '').replace(/\s+/g, '').toLowerCase()
        .replace(/(카고트럭|카고|화물차|화물트럭|트럭|차량|승용차|suv)$/g, '');
      return 'c:' + (ct || 'unknown');
    }
    var vmap = {}, vmerged = [], vseq = 0, vnumMax = 0;
    outs.forEach(function (r) {
      var vs = Array.isArray(r.vehicles) ? r.vehicles.filter(Boolean) : [];
      var chunk = [];
      if (vs.length) { vs.forEach(function (v) { if (v && typeof v === 'object') chunk.push(normVeh(v)); }); }
      else {
        var ct0 = one(r.carType || r.towedVehicle || '', 44);
        var hasD0 = (Array.isArray(r.damaged_parts) && r.damaged_parts.length) || (Array.isArray(r.repair_items) && r.repair_items.length);
        if (ct0 || hasD0) chunk.push(normVeh({ carType: ct0, plate: r.plateNumber, workType: r.workType, damaged_parts: r.damaged_parts, repair_items: r.repair_items, cost_range: r.cost_range }));
      }
      var localSeen = {}, chunkValid = 0;
      chunk.forEach(function (v) {
        if (!v.carType && !v.damaged_parts.length && !v.repair_items.length) return;
        chunkValid++;
        var key = camVehKey(v);
        if (localSeen[key]) key = key + '#' + (++vseq);   /* 같은 청크 안의 별도 차량은 유지(다른 차로 센다) */
        else localSeen[key] = 1;
        if (!vmap[key]) { vmap[key] = { label: '', carType: v.carType, plate: v.plate, workType: v.workType, damaged_parts: [], repair_items: [], cost_range: '' }; vmerged.push(vmap[key]); }
        var t = vmap[key];
        v.damaged_parts.forEach(function (x) { if (x && t.damaged_parts.indexOf(x) < 0) t.damaged_parts.push(x); });
        v.repair_items.forEach(function (it) {
          var kk = String(it.part || '') + '|' + String(it.damage || '');
          if (it.part && !t.repair_items.some(function (y) { return (String(y.part || '') + '|' + String(y.damage || '')) === kk; })) t.repair_items.push(it);
        });
        if (!t.cost_range && v.cost_range) t.cost_range = v.cost_range;
        if (!t.workType && v.workType) t.workType = v.workType;
        if (!t.plate && v.plate) t.plate = v.plate;
      });
      if (chunkValid > vnumMax) vnumMax = chunkValid;   /* v860f — 청크별 최대 대수(번호판 없는 차 상한) */
    });
    /* v860f — 번호판이 비어 있으면 청크마다 차종 문구가 조금씩 달라 같은 1대가 2~3대로 부풀려진다
       → 번호판 없는 항목은 «청크별 최대 대수»로 상한(번호판이 서로 다른 실제 차량은 그대로 유지). */
    var vplateN = 0; vmerged.forEach(function (v) { if (v.plate) vplateN++; });
    var vcap = Math.max(vnumMax, vplateN);
    if (vcap && vmerged.length > vcap) {
      var vkeep = vmerged.filter(function (v) { return !!v.plate; });
      for (var vj = 0; vj < vmerged.length && vkeep.length < vcap; vj++) { if (!vmerged[vj].plate) vkeep.push(vmerged[vj]); }
      vmerged = vkeep.slice(0, vcap);
    }
    vmerged.forEach(function (v, i) { v.label = '차량 ' + (i + 1); });
    base.vehicles = vmerged;
    /* v859 — 구난차·크레인 대수 중복 제거(여러 장·여러 청크에 같은 차가 찍혀도 1대만 센다) */
    function camCraneKey(c) {
      var pl = String(c.plate || '').replace(/\s+/g, '').toLowerCase();
      if (pl) return 'p:' + pl;
      var kd = String(c.kind || '').replace(/\s+/g, '').toLowerCase();
      var cue = String(c.cue || '').replace(/\s+/g, '').toLowerCase();
      return 'k:' + kd + '|' + cue;
    }
    var cmap = {}, cmerged = [], craneSeen = 0, craneDup = false;
    outs.forEach(function (r) {
      var cl = Array.isArray(r.craneList) ? r.craneList.filter(Boolean) : [];
      var localC = {};
      cl.forEach(function (c, ci) {
        var o = (typeof c === 'string') ? { kind: one(c, 30) } : {
          label: one(c.label || '', 16), kind: one(c.kind || '', 30), plate: camCleanPlate(c.plate || ''),
          cue: one(c.cue || '', 50), role: one(c.role || '', 70)
        };
        if (!o.kind && !o.plate && !o.cue) return;
        craneSeen++;
        var key = camCraneKey(o);
        if (localC[key]) key = key + '#' + (ci + 1);   /* 같은 청크에서 따로 센 유닛은 유지 */
        localC[key] = 1;
        if (cmap[key]) { if (!o.plate) craneDup = true; return; }   /* 다른 청크의 같은 차 → 1대만 센다 */
        cmap[key] = 1;
        cmerged.push({ label: '', kind: o.kind, plate: o.plate, cue: o.cue, role: o.role });
      });
    });
    /* v860f — 번호판이 비어 있으면 청크마다 cue 문구가 조금씩 달라 같은 크레인 1대가 2~3대로 부풀려진다
       → 번호판 없는 항목은 «청크별 최대 대수»로 상한(번호판이 서로 다른 실제 장비는 그대로 유지). */
    var cnumMax = 0;
    outs.forEach(function (r) {
      var v = parseInt(r.cranes, 10) || 0;
      var cln = Array.isArray(r.craneList) ? r.craneList.filter(Boolean).length : 0;
      var cc = Math.max(v, cln);
      if (cc > cnumMax) cnumMax = cc;
    });
    var cplateN = 0; cmerged.forEach(function (c) { if (c.plate) cplateN++; });
    var ccap = Math.max(cnumMax, cplateN);
    if (ccap && cmerged.length > ccap) {
      var ckeep = cmerged.filter(function (c) { return !!c.plate; });
      for (var cj = 0; cj < cmerged.length && ckeep.length < ccap; cj++) { if (!cmerged[cj].plate) ckeep.push(cmerged[cj]); }
      cmerged = ckeep.slice(0, 6);
    } else cmerged = cmerged.slice(0, 6);
    cmerged.forEach(function (c, i) { c.label = '구난차 ' + (i + 1); });
    base.craneList = cmerged;
    base.cranes = cmerged.length ? Math.min(cmerged.length, ccap || cmerged.length) : Math.min(6, cnumMax);
    if (craneDup) base.craneDupCheck = '중복 여부 확인 필요';
    if (!base.craneDupCheck) { for (var ci2 = 0; ci2 < outs.length; ci2++) { if (outs[ci2].craneDupCheck) { base.craneDupCheck = one(outs[ci2].craneDupCheck, 60); break; } } }
    /* v815l ③ — 이전 묶음(«사진 3장 종합 판독») 혼입 제거 · «정비소 실사 기준 추정…» 반복 제거 → 줄마다 깔끔하게 */
    var sums = [];
    outs.forEach(function (r) {
      var s0 = camStripRepairNote(camStripBundleTag(String(r.summary || '')));
      /* 묶음 안의 다른 묶음 접두(«사진 N장 종합 판독 —»)가 문장 중간에 섞인 경우도 제거 */
      s0 = String(s0).replace(/사진\s*\d+\s*장\s*(?:종합\s*)?(?:묶음\s*)?판독\s*[—\-:·]?\s*/g, '').replace(/\s+/g, ' ').trim();
      if (!s0) return;
      camSplitLines(s0).forEach(function (ln) { var t = one(ln, 320); if (t && sums.indexOf(t) < 0) sums.push(t); });
    });
    base.summary = sums.join('\n');
    base.bundleCount = total;
    var catAny = outs.map(function (r) { return camAutoCat(r); });
    base.category = (catAny.indexOf('car_accident') >= 0) ? 'car_accident' : ((catAny.indexOf('part_estimate') >= 0) ? 'part_estimate' : catAny[0]);
    base.categoryBadge = CAM_CAT_BADGE[base.category] || CAM_CAT_BADGE.everyday;
    base.towInProgress = outs.some(function (r) { return r.towInProgress === true || r.towInProgress === 'true'; });
    base.undercar = outs.some(function (r) { return r.undercar === true; });
    base.airSupply = outs.some(function (r) { return r.airSupply === true; });
    var cr = outs.map(function (r) { return String(r.cost_range || '').trim(); }).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    base.cost_range = cr[0] || '';
    base.repair_note = CAM_REPAIR_NOTE;
    /* v815l — 번호판이 없으면 억지로 채우지 않는다(가짜 예시 번호판 금지 · 생략) */
    base.plateNumber = camCleanPlate(outs.map(function (r) { return r.plateNumber || ''; }).filter(Boolean)[0] || '');
    ['carType', 'towedVehicle', 'workType', 'workDetail', 'drivable', 'name', 'kind'].forEach(function (f) {
      if (!base[f]) { for (var i = 0; i < outs.length; i++) { if (outs[i][f]) { base[f] = outs[i][f]; break; } } }
    });
    return base;
  }
  function addBundleNote(row, shots, res, reply) {
    var bub = row && row.querySelector ? row.querySelector('.tr-bub') : null;
    if (!bub) return false;
    var prev = bub.querySelector('.tr-bundle-note'); if (prev) { try { prev.parentNode.removeChild(prev); } catch (e0) {} }
    var note = document.createElement('div');
    note.className = 'tr-photo-note tr-bundle-note'; note.setAttribute('data-photo-note', '1'); note.setAttribute('data-bundle-note', '1');
    var bcat = camAutoCat(res);
    var bsum = camStripRepairNote(camStripBundleTag(String(res.summary || ''))).replace(/\s*\n\s*/g, ' · ');
    note.innerHTML = '<div class="tr-photo-note-tx"><b>📷 ' + shots.length + '장 종합 묶음 판독 <em class="tr-photo-cat" data-cat="' + bcat + '">' + (CAM_CAT_BADGE[bcat] || CAM_CAT_BADGE.everyday) + '</em></b><span>' + escPn(one(bsum, 140)) + '</span></div>'
      + '<div class="tr-photo-note-acts">'
      + '<button type="button" class="tr-pn-btn tr-pn-again" data-photo-reshoot="1" aria-label="한 장 더 찍기">📷 한 장 더 찍기</button>'
      + '</div>';
    bub.appendChild(note);
    try { if (window.__talk) window.__talk.scrollBottom && window.__talk.scrollBottom(); } catch (e1) {}
    return true;
  }
  function analyzeBundle(shots, opts) {
    var t = talk() || {};
    var seq = ++S.analyzeSeq;
    S.analyzing = true; S.bundleBusy = true; S.keepPipShot = false;
    var memo = loadPhotoMemo();
    try { if (typeof t.openPhotoAr === 'function') t.openPhotoAr(shots[0].dataUrl, { lines: ['사진 ' + shots.length + '장 종합 묶음 판독 중…'] }); } catch (ePa0) {}
    try { if (t.state) { t.state.thinking = true; t.state.busy = true; } } catch (e0) {}
    var row = buildBundleBubble(shots, opts);
    try { t.showTyping && t.showTyping('레키가 사진 ' + shots.length + '장을 종합 판독 중'); } catch (e1) {}
    try { t.scrollBottom && t.scrollBottom(); } catch (e2) {}
    try { updatePipBadge('analyzing'); } catch (e3) {}
    showAnaPanel('analyzing');
    var info = { count: shots.length, startedAt: Date.now(), chunks: 0, chunkSize: 4, compressed: [], requests: [], results: 0, memo: memo, ok: false };
    S.lastBundle = info;
    Promise.all(shots.map(function (s) { return compressForApi(s.dataUrl, 784); })).then(function (comp) {
      if (seq !== S.analyzeSeq) return [];
      info.compressed = comp.map(function (c) { return { w: c.w, h: c.h, len: c.dataUrl.length }; });
      var imgs = comp.map(function (c) { return c.dataUrl; });
      var CH = 4, chains = [];
      for (var i = 0; i < imgs.length; i += CH) chains.push(imgs.slice(i, i + CH));
      info.chunks = chains.length;
      var out = [];
      var p = Promise.resolve();
      chains.forEach(function (chunk, ci) {
        p = p.then(function () {
          if (seq !== S.analyzeSeq) return;
          var payload = { images: chunk, mode: 'bundle', chunk: ci + 1, chunks: chains.length, shotCount: shots.length, appMode: 'tow' };
          if (memo) payload.memo = memo;
          info.requests.push({ chunk: ci + 1, images: chunk.length, bytes: chunk.reduce(function (a, b) { return a + b.length; }, 0) });
          return visionPost(payload, 60000).then(function (j) {
            if (seq !== S.analyzeSeq) return;
            var r = (j && j.ok && j.result) ? j.result : null;
            if (r) { out.push(r); info.results++; }
          }).catch(function () {});
        });
      });
      return p.then(function () { return out; });
    }).then(function (outs) {
      if (seq !== S.analyzeSeq) return;
      S.analyzing = false; S.bundleBusy = false;
      try { t.hideTyping && t.hideTyping(); } catch (e4) {}
      var merged = mergeBundleResults(outs, shots.length);
      if (!merged) { try { if (t.failPhotoAr) t.failPhotoAr(); } catch (e5) {} showAnaPanel('fail'); finishAi(t, REPLY_FAIL, false); return; }
      try { if (window.__talkCamOnResult) window.__talkCamOnResult(merged); } catch (e6) {}
      try { if (window.__rk860 && window.__rk860.onVisionResult) window.__rk860.onVisionResult(merged, S.visionMode || 'auto'); } catch (eR860b) {}
      var reply = '📷 사진 ' + shots.length + '장 종합 묶음 판독\n' + formatVision(merged);
      if (memo) reply += '\n📝 기타 사항: ' + memo;
      showAnaPanel('done', merged, reply);
      finishAi(t, reply, true);
      try { if (typeof t.updatePhotoAr === 'function') t.updatePhotoAr(merged); } catch (e7) {}
      try {
        if (window.__talk && typeof window.__talk.recordPhotoFolder === 'function') window.__talk.recordPhotoFolder(merged);
        addBundleNote(row, shots, merged, reply);
        try {
          localStorage.setItem('rk_photo_bundle_v1', JSON.stringify({
            at: Date.now(), count: shots.length, memo: memo, chunks: info.chunks,
            shots: shots.map(function (s) { return { at: s.at, loc: s.loc }; }), summary: String(merged.summary || '').slice(0, 220)
          }));
        } catch (e8) {}
      } catch (e9) {}
      info.doneAt = Date.now(); info.ok = true;
      try { window.__talkBundleResult = { count: shots.length, chunks: info.chunks, requests: info.requests, res: merged, reply: reply, memo: memo, compressed: info.compressed }; } catch (e10) {}
    }).catch(function () {
      if (seq !== S.analyzeSeq) return;
      S.analyzing = false; S.bundleBusy = false;
      try { t.hideTyping && t.hideTyping(); } catch (e11) {}
      try { if (t.failPhotoAr) t.failPhotoAr(); } catch (e12) {}
      finishAi(t, REPLY_FAIL, false);
    });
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
    try { stopAutoFlashLoop(); stopDocAutoLoop(); } catch (e9) {}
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
    /* v860 — /api/vision 요청 본문에 판독 칩 mode 실기: 단일 촬영=visionMode · 묶음=bundle+camMode · ask/table/translate 는 그대로 */
    try {
      if (payload) {
        var m0 = String(payload.mode || '').trim();
        if (!m0) payload.mode = (S.visionMode && S.visionMode !== 'auto') ? S.visionMode : 'auto';
        else if (m0 !== 'ask' && m0 !== 'table' && m0 !== 'translate' && m0 !== 'bundle' && S.visionMode && S.visionMode !== 'auto') payload.mode = S.visionMode;
        if (m0 === 'bundle' || payload.mode === 'bundle') payload.camMode = S.visionMode || 'auto';
        try { window.__talkCamLastPayload = { mode: payload.mode, camMode: payload.camMode || '', at: Date.now() }; } catch (eM1) {}
      }
    } catch (eM0) {}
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
  /* ══ v815l ① — 사진 대상별 자동 분류 배지 · 가짜 예시 번호판 금지 · 안내문 1번 · 다중 차량 정리 ══ */
  var CAM_CAT_BADGE = { car_accident: '🚗 차량·사고', part_estimate: '🔧 부품·견적', document: '📄 서류', everyday: '🌿 일상·사물', building: '🏪 간판·장소' };
  var CAM_REPAIR_NOTE = '정비소 실사 기준 추정(차종·국산/수입·신품/중고·공임에 따라 변동)';
  function camAutoCat(res) {
    if (!res) return 'everyday';
    var c = String(res.category || '').toLowerCase();
    if (c === 'car_accident' || c === 'vehicle') return 'car_accident';
    if (c === 'part_estimate') return 'part_estimate';
    if (c === 'building' || res.signText || res.businessName) return 'building';
    if (c === 'document' || c === 'card' || res.docTitle || res.docAmount || (Array.isArray(res.docItems) && res.docItems.length) || res.cardName || res.cardCompany) return 'document';
    if (c === 'everyday' || c === 'general') return 'everyday';   /* v815l — everyday 로 판별된 사진은 차량 필드가 오염돼 있어도 일상·사물로 유지 */
    if (Number(res.tier) > 0 || res.carType || res.towedVehicle || res.plateNumber || res.workType || res.undercar) return 'car_accident';
    if (Array.isArray(res.repair_items) && res.repair_items.length) return 'part_estimate';
    return 'everyday';
  }
  function camCatBadge(res) { var c = camAutoCat(res); return CAM_CAT_BADGE[c] || CAM_CAT_BADGE.everyday; }
  function camIsExamplePlate(p) {
    var d = String(p == null ? '' : p).replace(/\s+/g, '');
    if (!d) return false;
    if (/^(?:경기40바1234|12가3456|123가4567|서울81배8091|경기96자1904|82바3764|강원12가3456|인천88바7788|00가0000|11가1111|99가9999)$/.test(d)) return true;
    return /\d{2,3}[가-힣](?:1234|2345|3456|4567|5678|0000|1111|9999)$/.test(d);
  }
  function camCleanPlate(p) { var x = String(p == null ? '' : p).replace(/\s+/g, '').trim(); if (!x || camIsExamplePlate(x)) return ''; return x; }
  function camStripRepairNote(v) {
    return String(v == null ? '' : v)
      .replace(/\s*(?:※\s*)?정비소\s*실사\s*기준\s*추정\s*\([^)]*\)\s*\.?/g, ' ')
      .replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  function camStripBundleTag(v) {
    return String(v == null ? '' : v)
      .replace(/사진\s*\d+\s*장\s*(?:종합\s*)?(?:묶음\s*)?판독\s*[—\-:·]?\s*/g, '')
      .replace(/^[\s—\-:·]+|[\s—\-:·]+$/g, '').replace(/[ \t]{2,}/g, ' ').trim();
  }
  function camIsBundle(res) { return !!(res && ((Number(res.bundleCount) || 0) > 1 || /^사진\s*\d+장\s*종합\s*판독/.test(String(res.summary || '').trim()) || (Array.isArray(res.vehicles) && res.vehicles.length > 1))); }
  function camSplitLines(txt) {
    return String(txt || '').replace(/\r/g, '').split(/\n+/).map(function (x) { return x.replace(/[ \t]+/g, ' ').trim(); }).filter(Boolean);
  }
  function camRepairLine(it) {
    var pn = one(it.part || it.name || '', 26), dmg = one(it.damage || '', 20), meth = one(it.method || '정비', 12), cst = one(it.cost || '', 30);
    return '  · ' + pn + (dmg ? ' (' + dmg + ')' : '') + ' — ' + meth + (cst ? ' · ' + cst : '');
  }
  function camVehicleLines(res) {
    var vs = (res && Array.isArray(res.vehicles)) ? res.vehicles.filter(Boolean) : [];
    var out = [];
    vs.slice(0, 10).forEach(function (v, i) {
      var ct = one(v.carType || v.name || '', 34);
      var pl = camCleanPlate(v.plate || v.plateNumber || '');
      var wt = one(v.workType || '', 16);
      out.push((v.label ? one(v.label, 16) : ('차량 ' + (i + 1))) + (ct ? ' · ' + ct : '') + (pl ? ' · ' + pl : '') + (wt ? ' · ' + wt : ''));
      var dp = Array.isArray(v.damaged_parts) ? v.damaged_parts.filter(Boolean).slice(0, 8) : [];
      if (dp.length) out.push('  · 파손: ' + dp.map(function (x) { return one(x, 24); }).join(', '));
      var ri = Array.isArray(v.repair_items) ? v.repair_items.filter(Boolean).slice(0, 8) : [];
      ri.forEach(function (it) { out.push(camRepairLine(it)); });
      if (v.cost_range) out.push('  · 예상 수리비: ' + one(v.cost_range, 40));
    });
    return out;
  }
  function camSuggestionLine(res) {
    var sg = Array.isArray(res && res.suggestions) ? res.suggestions.filter(Boolean).slice(0, 4) : [];
    return sg.length ? ('🔎 연관 검색: ' + sg.map(function (x) { return one(x, 24); }).join(' · ')) : '';
  }
  function formatVision(res) {
    if (!res) return '';
    if (res.answer) return one(res.answer, 1200);
    var auto = camAutoCat(res);
    var badge = CAM_CAT_BADGE[auto] || CAM_CAT_BADGE.everyday;
    var out = [badge];
    var isBundle = camIsBundle(res);
    if (auto === 'document') {
      out.push('문서 정리 결과');
      if (res.docTitle) out.push('• 문서: ' + one(res.docTitle, 60) + (res.docDate ? ' · ' + one(res.docDate, 30) : ''));
      if (res.docAmount) out.push('• 금액: ' + one(res.docAmount, 40));
      if (Array.isArray(res.docItems)) {
        res.docItems.filter(function (x) { return x && (x.k || x.v); }).slice(0, 8).forEach(function (x) { out.push('• ' + one(x.k, 30) + ': ' + one(x.v, 80)); });
      }
      if (res.cardName || res.cardCompany) out.push('• 이름·상호: ' + [res.cardName, res.cardCompany].filter(Boolean).join(' · '));
      if (res.cardTitle) out.push('• 직책: ' + one(res.cardTitle, 30));
      if (res.cardPhone || res.phone) out.push('• 전화: ' + one(res.cardPhone || res.phone, 30));
      if (res.cardEmail) out.push('• 이메일: ' + one(res.cardEmail, 60));
      if (res.cardAddress || res.addressHint) out.push('• 주소: ' + one(res.cardAddress || res.addressHint, 100));
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
      if (Array.isArray(res.docTodo)) res.docTodo.filter(Boolean).slice(0, 4).forEach(function (x) { out.push('→ ' + one(x, 90)); });
      var sgD = camSuggestionLine(res); if (sgD) out.push(sgD);
    } else if (auto === 'building') {
      out.push('간판·건물 분석');
      if (res.signText) out.push('• 간판 글자: ' + one(res.signText, 120));
      if (res.businessName || res.businessKind) out.push('• 상호·업종: ' + [res.businessName, res.businessKind].filter(Boolean).join(' · '));
      if (res.phone) out.push('• 전화: ' + one(res.phone, 30));
      if (res.addressHint) out.push('• 주소 단서: ' + one(res.addressHint, 80));
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
    } else if (auto === 'car_accident' || auto === 'part_estimate') {
      out.push(auto === 'part_estimate' ? '부품·정비 분석' : '현장 사진 레키 판독 결과');
      var vs = Array.isArray(res.vehicles) ? res.vehicles.filter(Boolean) : [];
      if (isBundle) out.push('사진 ' + (Number(res.bundleCount) || '') + '장 종합 판독' + (vs.length ? (' · 차량 ' + vs.length + '대') : ''));
      if (vs.length) camVehicleLines(res).forEach(function (ln) { out.push(ln); });
      /* v859 — 구난차·크레인 대수(중복 제거) · 피견인차/구난장비 구분 */
      var clV = Array.isArray(res.craneList) ? res.craneList.filter(Boolean) : [];
      var cnV = parseInt(res.cranes, 10) || 0;
      if (clV.length || cnV > 0) {
        out.push('🏗 구난차·크레인 ' + (clV.length || cnV) + '대 (여러 사진에 같은 차는 1대만 계산)');
        clV.slice(0, 6).forEach(function (c, i) {
          out.push('  · ' + one(c.label || ('구난차 ' + (i + 1)), 16) + (c.kind ? ' · ' + one(c.kind, 24) : '') + (c.plate ? ' · ' + one(c.plate, 14) : '') + (c.role ? ' — ' + one(c.role, 70) : '') + (c.cue ? ' (' + one(c.cue, 36) + ')' : ''));
        });
      }
      if (res.craneDupCheck) out.push('⚠ ' + one(res.craneDupCheck, 80));
      if (res.towedVehicle && !vs.length) out.push('• 피견인 차량: ' + one(res.towedVehicle, 80));
      if (res.carType && !vs.length) out.push('• 추정 차종·톤수: ' + one(res.carType, 60) + ((Number(res.tier) >= 1 && Number(res.tier) <= 5) ? (' (' + res.tier + '구간)') : ''));
      var plv = camCleanPlate(res.plateNumber);
      if (plv) out.push('• 번호판: ' + one(plv, 20));
      if (res.workType) out.push('• 작업 형태: ' + one(res.workType, 40) + (res.workDetail ? ' — ' + one(res.workDetail, 80) : ''));
      /* v815l — 구난·견인 진행 중은 직접 증거(부리·체인·고리·붐·에어호스)가 있을 때만 표시 */
      var towEv = /부리|체인|슬링|훅|고리|붐|인양\s*중|상차\s*중|플랫\s*베드|경사로|에어\s*호스|에어\s*공급|공중\s*인양/.test(String(res.workDetail || '') + ' ' + String(res.summary || '') + ' ' + String(res.towedVehicle || ''));
      if ((res.towInProgress === true || res.towInProgress === 'true') && towEv) out.push('• 진행 상태: 구난·견인 진행 중');
      if (auto === 'car_accident') {
        var under = !!res.undercar || !!res.airSupply;
        out.push('• 하체작업: ' + (under ? ('필요/감지 — ' + one(res.undercarDetail || (res.airSupply ? '에어공급(에어호스 연결)' : '하체작업'), 80)) : '특이 부위 미감지'));
      }
      if (Array.isArray(res.warning_lights) && res.warning_lights.length) out.push('• 경고등: ' + res.warning_lights.slice(0, 6).join(', '));
      if (Array.isArray(res.fault_codes) && res.fault_codes.length) out.push('• 고장 코드: ' + res.fault_codes.slice(0, 6).join(', '));
      var repItems = Array.isArray(res.repair_items) ? res.repair_items.filter(Boolean) : [];
      var dmgParts = Array.isArray(res.damaged_parts) ? res.damaged_parts.filter(Boolean) : [];
      if (repItems.length || dmgParts.length || res.cost_range) {
        out.push('🔧 파손 부품 · 예상 수리비');
        if (repItems.length) repItems.slice(0, 8).forEach(function (it) { out.push(camRepairLine(it)); });
        if (dmgParts.length && (!repItems.length || !vs.length)) out.push('  · 파손 부품: ' + dmgParts.slice(0, 6).map(function (p) { return one(p, 20); }).join(', '));
        if (res.cost_range) out.push('  • 총 예상 수리비: ' + one(res.cost_range, 40));
      }
      var sumClean = camStripRepairNote(camStripBundleTag(String(res.summary || '')));
      if (sumClean) { var sl = camSplitLines(sumClean); sl.forEach(function (ln, i) { out.push((i === 0 ? '• 현장 요약: ' : '  ') + one(ln, 300)); }); }
      out.push('  ※ ' + CAM_REPAIR_NOTE);
      var sgC = camSuggestionLine(res); if (sgC) out.push(sgC);
    } else {
      out.push('사진 판독 결과');
      if (res.name || res.kind) out.push('• 이름: ' + one(res.name || res.kind, 60) + ((res.name && res.kind) ? (' (' + one(res.kind, 30) + ')') : ''));
      if (Array.isArray(res.features) && res.features.length) {
        out.push('• 눈에 보이는 특징');
        res.features.filter(Boolean).slice(0, 5).forEach(function (x) { out.push('   · ' + one(x, 110)); });
      }
      if (Array.isArray(res.care) && res.care.length) {
        out.push('• 용도 · 관리법');
        res.care.filter(Boolean).slice(0, 5).forEach(function (x) { out.push('   · ' + one(x, 110)); });
      }
      if (res.price_range) out.push('• 대략 가격대: ' + one(res.price_range, 40));
      if (res.summary) out.push('요약: ' + one(res.summary, 300));
      if (res.notes) out.push('참고: ' + one(res.notes, 220));
      var sgE = camSuggestionLine(res); if (sgE) out.push(sgE);
    }
    if (out.length <= 1) {
      var fb = one(res.summary || res.notes || res.description || '', 400);
      out = [badge].concat(fb ? ['요약: ' + fb] : ['사진 판독 결과']);
    }
    /* v807b — 일상 사진에는 📚 부품 도감 줄을 붙이지 않는다 */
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
    if (!res) return { text: '사진 판독 결과', med: false, fullText: '사진 판독 결과', fullLines: ['사진 판독 결과'], badge: CAM_CAT_BADGE.everyday, cat: 'everyday' };
    var med = camMedCheck(res);
    var auto = camAutoCat(res);
    var badge = CAM_CAT_BADGE[auto] || CAM_CAT_BADGE.everyday;
    var sumClean = camStripRepairNote(camStripBundleTag(String(res.summary || '')));
    if (!camPartsAllowed(res)) sumClean = sumClean.replace(/📚\s*부품\s*도감:[^\n]*/g, '').replace(/\s+/g, ' ').trim();
    var lines = [badge];
    if (auto === 'document') {
      lines.push([res.docTitle && one(res.docTitle, 28), res.docAmount && one(res.docAmount, 20)].filter(Boolean).join(' · ') || [res.cardName, res.cardCompany].filter(Boolean).join(' · ') || '문서');
      if (res.cardPhone || res.phone) lines.push('☎ ' + one(res.cardPhone || res.phone, 30));
      if (sumClean) camSplitLines(sumClean).forEach(function (x) { lines.push(x); });
    } else if (auto === 'building') {
      lines.push([res.businessName, res.businessKind].filter(Boolean).join(' · ') || one(res.signText || '', 30) || '간판·건물');
      if (res.phone) lines.push('☎ ' + one(res.phone, 30));
      if (sumClean) camSplitLines(sumClean).forEach(function (x) { lines.push(x); });
    } else if (auto === 'car_accident' || auto === 'part_estimate') {
      var vs = Array.isArray(res.vehicles) ? res.vehicles.filter(Boolean) : [];
      if (vs.length) {
        /* v815l — 다중 차량: 차량 1~N 차종별 블록 + 안내문 1번(요약 줄은 답변 말풍선에 그대로, AR 캡션은 차량별로 깔끔하게) */
        camVehicleLines(res).forEach(function (x) { lines.push(x); });
        if (res.cost_range) lines.push('총 예상 수리비: ' + one(res.cost_range, 40));
        lines.push('※ ' + CAM_REPAIR_NOTE);
      } else {
        var ct = res.carType || one(res.towedVehicle || '', 22);
        var pl = camCleanPlate(res.plateNumber);
        lines.push([ct, pl].filter(Boolean).join(' · ') || (auto === 'part_estimate' ? '부품·정비' : '현장 차량'));
        if (res.workType) lines.push([res.workType, res.workDetail ? one(res.workDetail, 70) : ''].filter(Boolean).join(' · '));
        if (sumClean) camSplitLines(sumClean).forEach(function (x) { lines.push(x); });
        var ri3 = Array.isArray(res.repair_items) ? res.repair_items.filter(Boolean) : [];
        if (ri3.length || res.cost_range) {
          lines.push('🔧 파손 부품 · 예상 수리비');
          ri3.slice(0, 8).forEach(function (it) { lines.push(camRepairLine(it).trim()); });
          if (res.cost_range) lines.push('총 예상 수리비: ' + one(res.cost_range, 40));
        }
        lines.push('※ ' + CAM_REPAIR_NOTE);
      }
    } else {
      lines.push([res.name || res.kind, (res.name && res.kind) ? res.kind : ''].filter(Boolean).join(' · ') || '사진 판독 결과');
      if (Array.isArray(res.features) && res.features.length) res.features.filter(Boolean).slice(0, 4).forEach(function (x) { lines.push('· ' + one(x, 90)); });
      if (Array.isArray(res.care) && res.care.length) res.care.filter(Boolean).slice(0, 3).forEach(function (x) { lines.push('· ' + one(x, 90)); });
      if (res.price_range) lines.push('가격대: ' + one(res.price_range, 40));
      if (sumClean) camSplitLines(sumClean).forEach(function (x) { lines.push(x); });
      var sgl = camSuggestionLine(res); if (sgl) lines.push(sgl);
    }
    var uniq = []; lines.forEach(function (x) { var t = String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); if (t && uniq.indexOf(t) < 0) uniq.push(t); });
    /* v815l ③ — «정비소 실사 기준 추정…» 안내 문구는 맨 아래 정확히 1번만 */
    var noteLines = uniq.filter(function (x) { return x.indexOf(CAM_REPAIR_NOTE) >= 0; });
    if (noteLines.length) {
      uniq = uniq.filter(function (x) { return x.indexOf(CAM_REPAIR_NOTE) < 0; });
      uniq.push(noteLines[noteLines.length - 1]);
    }
    var fullLines = uniq.slice(0, 30);
    var fullText = fullLines.join('\n');
    var lines2 = fullLines.slice(0, 2).map(function (x) { return one(x, 66); });
    return { text: lines2.join('\n'), med: med, fullText: fullText, fullLines: fullLines, badge: badge, cat: auto };
  }
  /* v815m ① — 사진에 «선택한 항목만» 깔끔하게 표시(원본만=글자 0). 말풍선 사진·저장 캔버스 공통 */
  function camModeData(res, mode) {
    res = res || {}; mode = String(mode || 'orig');
    if (mode === 'orig') return { mode: 'orig', title: '', lines: [], text: '' };
    var auto = camLabelAuto(res);
    var badge = (auto && auto.badge) || '';
    var fullLines = (auto && auto.fullLines) ? auto.fullLines.slice() : [];
    var cat = (auto && auto.cat) || String(res.category || '');
    var isCar = (cat === 'car_accident' || cat === 'part_estimate');
    var title = '', lines = [];
    var dp = Array.isArray(res.damaged_parts) ? res.damaged_parts.filter(Boolean).map(function (x) { return String(x).trim(); }) : [];
    var ri = Array.isArray(res.repair_items) ? res.repair_items.filter(Boolean) : [];
    if (mode === 'part') {
      title = '🔧 부품만';
      var parts = dp.slice();
      ri.forEach(function (it) { var pt = String((it && (it.part || it.name)) || '').trim(); if (pt && parts.indexOf(pt) < 0) parts.push(pt); });
      if (!parts.length && res.name) parts.push(String(res.name).trim());
      if (parts.length) lines.push('· ' + parts.join(' · '));
      if (res.name && res.kind && cat !== 'car_accident') lines.push(String(res.name) + ' · ' + String(res.kind));
    } else if (mode === 'diag') {
      title = '🩺 고장진단만';
      var wt = String(res.workType || '').trim(), wd = String(res.workDetail || '').trim();
      if (wt || wd) lines.push([wt, wd].filter(Boolean).join(' · '));
      if (res.drivable) lines.push('주행: ' + String(res.drivable).trim());
      var sum = camStripRepairNote(String(res.summary || res.answer || ''));
      if (sum) lines.push(sum);
      if (!isCar && Array.isArray(res.care) && res.care.length) res.care.filter(Boolean).slice(0, 3).forEach(function (x) { lines.push('· ' + String(x)); });
    } else if (mode === 'estimate') {
      title = '💰 견적산출만';
      ri.slice(0, 6).forEach(function (it) { lines.push(camRepairLine(it).trim()); });
      if (res.cost_range) lines.push('총 예상 수리비: ' + String(res.cost_range).trim());
      if (res.price_range) lines.push('가격대: ' + String(res.price_range).trim());
      if (res.repair_note) lines.push('※ ' + String(res.repair_note).trim());
    } else if (mode === 'summary') {
      title = badge || '📋 전체 요약';
      lines = fullLines.filter(function (x) { return x && x !== badge; }).slice(0, 5);
    }
    if (!lines.length) lines.push('표시할 정보가 없어요');
    lines = lines.map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    return { mode: mode, title: title, lines: lines, text: title + '\n' + lines.join('\n') };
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
    camLabelRender(cv, S.labelShot, S.labelMode === 'orig' ? '' : S.labelText, S.labelMed, S.labelMode !== 'orig');
  }
  function camLabelSetMode(mode) {
    mode = String(mode || 'orig');
    if (mode === 'label') {
      S.labelMode = 'label'; S.labelText = S.labelFull || '';
    } else if (mode === 'part' || mode === 'diag' || mode === 'estimate' || mode === 'summary') {
      S.labelMode = mode;
      var md = camModeData(S.labelRes, mode);
      S.labelText = md.text;
    } else {
      S.labelMode = 'orig'; S.labelText = '';
    }
    var card = camLabelCardEl(); if (!card) return S.labelMode;
    Array.prototype.forEach.call(card.querySelectorAll('[data-cam-labelmode]'), function (b) {
      var on = b.getAttribute('data-cam-labelmode') === S.labelMode;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var inp = card.querySelector('.tr-cam-labelin');
    if (inp && S.labelMode !== 'orig') inp.value = S.labelText;
    try { card.setAttribute('data-mode', S.labelMode); } catch (e) {}
    camLabelRedraw();
    /* 말풍선 사진 아래 예시 버튼 5종 상태 동기화 */
    try {
      var note = document.querySelector('#bubbles .tr-photo-note');
      if (note) Array.prototype.forEach.call(note.querySelectorAll('[data-photo-mode]'), function (b) {
        var on = b.getAttribute('data-photo-mode') === S.labelMode;
        b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    } catch (eSm) {}
    try { window.__talkCamLabelMode = S.labelMode; window.__talkCamLabelModeSet = { mode: S.labelMode, text: S.labelText, full: S.labelFull || '', at: Date.now() }; if (window.__talkCamLabelCard) { window.__talkCamLabelCard.mode = S.labelMode; window.__talkCamLabelCard.text = S.labelText; } } catch (e1) {}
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
  /* v889(112c) — 하루 단위(YYYYMMDD) 파일명은 같은 날 두 번 저장하면 크롬 «다시 다운로드» 팝업이 뜬다
     → 초 + 순번(_YYYYMMDD_HHMMSS_NN)으로 중복 0건 */
  var _camLabelSeq = {};
  function camLabelFileName() {
    var d = new Date();
    var sec = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
    var n = (_camLabelSeq[sec] || 0) + 1;
    _camLabelSeq[sec] = n;
    return '렉카연대_현장사진_' + sec + '_' + (n < 10 ? ('0' + n) : String(n)) + '.jpg';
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
    S.labelFull = auto.fullText;          /* v815m ① — 분석 전체 글은 «분석» 탭에 보관 */
    S.labelText = '';                      /* v815m ① — 기본 상태 사진은 깨끗한 원본(오버레이 0) */
    S.labelMode = 'orig';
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
    card.className = 'tr-cam-labelcard'; card.setAttribute('data-cam-label', '1'); card.setAttribute('data-mode', 'orig');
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
    if (inp) inp.value = S.labelFull || S.labelText;
    if (S.labelCanvas) camLabelRender(S.labelCanvas, S.labelShot, '', S.labelMed, false);
    if (inp) inp.addEventListener('input', function () { camLabelSetText(inp.value); });
    card.addEventListener('click', function (e) {
      var t2 = e.target; if (!t2 || !t2.closest) return;
      var mb = t2.closest('[data-cam-labelmode]');
      if (mb) { e.preventDefault(); camLabelSetMode(mb.getAttribute('data-cam-labelmode')); return; }
      if (t2.closest('[data-cam-labelsave]')) { e.preventDefault(); camLabelSave(); return; }
      if (t2.closest('[data-cam-labelshare]')) { e.preventDefault(); camLabelShare(); return; }
    });
    try { window.__talkCamLabelCard = { med: S.labelMed, auto: auto.text, mode: S.labelMode, text: S.labelText, fullText: S.labelFull || '', where: 'photo', hidden: true }; } catch (e2) {}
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
    var _pbadge = (auto && auto.badge) || '';
    var sum = String(auto.text || '').split(/\n+/).filter(function (x) { return x && x !== _pbadge && x.indexOf(_pbadge) < 0; }).join(' · ').replace(/\s+/g, ' ').trim();
    if (!sum) sum = '사진 판독을 마쳤어요.';
    var note = document.createElement('div');
    note.className = 'tr-photo-note'; note.setAttribute('data-photo-note', '1');
    var pcat = camAutoCat(res);
    var pmModes = [['orig', '원본만'], ['part', '부품만 사진에'], ['diag', '고장진단만'], ['estimate', '견적산출만'], ['summary', '전체 요약']];
    var pmH = pmModes.map(function (x) { return '<button type="button" class="tr-pm-btn' + (x[0] === 'orig' ? ' is-on' : '') + '" data-photo-mode="' + x[0] + '" aria-pressed="' + (x[0] === 'orig' ? 'true' : 'false') + '">' + x[1] + '</button>'; }).join('');
    var fullLines = (auto && auto.fullLines) ? auto.fullLines : String(auto.fullText || '').split(/\n+/);
    var anaH = fullLines.filter(Boolean).map(function (x) { return '<span class="tr-pa-ln">' + escPn(x) + '</span>'; }).join('');
    note.innerHTML = '<div class="tr-photo-note-tx"><b>📷 원본 사진 <em class="tr-photo-cat" data-cat="' + pcat + '">' + (CAM_CAT_BADGE[pcat] || CAM_CAT_BADGE.everyday) + '</em></b><span>' + escPn(sum) + '</span></div>'
      + '<div class="tr-photo-modes" role="group" aria-label="사진에 표시할 항목 선택">' + pmH
      + '<button type="button" class="tr-pm-ana" data-photo-ana="1" aria-expanded="false">📋 분석</button></div>'
      + '<div class="tr-photo-analysis" data-photo-analysis="1" hidden>' + anaH + '</div>'
      + '<div class="tr-photo-note-acts">'
      + '<button type="button" class="tr-pn-btn tr-pn-again" data-photo-reshoot="1" aria-label="한 장 더 찍기">📷 한 장 더 찍기</button>'
      + '<button type="button" class="tr-pn-btn tr-pn-big" data-photo-big="1" aria-label="원본 크게 보기">↗ 원본</button>'
      + '<button type="button" class="tr-pn-btn tr-pn-save" data-photo-save="1" aria-label="선택 항목 포함 사진 저장">💾 저장</button>'
      + '<button type="button" class="tr-pn-btn tr-pn-share" data-photo-share="1" aria-label="사진 공유">↗ 공유</button>'
      + '</div>';
    media.appendChild(note);
    note.addEventListener('click', function (e) {
      var tg = e.target; if (!tg || !tg.closest) return;
      var mb = tg.closest('[data-photo-mode]');
      if (mb) { e.preventDefault(); camLabelSetMode(mb.getAttribute('data-photo-mode')); return; }
      var ab = tg.closest('[data-photo-ana]');
      if (ab) {
        e.preventDefault();
        var pnl = note.querySelector('[data-photo-analysis]'); if (!pnl) return;
        var op = pnl.hidden; pnl.hidden = !op;
        ab.setAttribute('aria-expanded', op ? 'true' : 'false'); ab.classList.toggle('is-on', op);
        try { window.__talkPhotoNoteAna = { open: op, at: Date.now() }; } catch (eAn0) {}
      }
    });
    try { window.__talkPhotoNote = { on: true, sum: sum, med: !!auto.med, btns: 4, cat: pcat, badge: (CAM_CAT_BADGE[pcat] || CAM_CAT_BADGE.everyday), mode: 'orig', modes: 5, anaTab: true }; } catch (e2) {}
    try { if (t && typeof t.setPhotoAnswer === 'function') t.setPhotoAnswer(true, { overlay: true }); else if (window.__talk && window.__talk.setPhotoAnswer) window.__talk.setPhotoAnswer(true, { overlay: true }); } catch (e3) {}
    try { if (t && t.scrollBottom) t.scrollBottom(); } catch (e4) {}
    return true;
  }
  function finishAi(t, reply, ok, keepStream) {
    try { if (t && t.state) { t.state.thinking = false; t.state.busy = false; } } catch (e) {}
    try { if (t && t.addBubble) { t.addBubble('ai', reply); if (t.state && t.state.history) t.state.history.push({ role: 'assistant', content: reply }); } } catch (e) {}
    updatePipBadge(ok ? 'done' : 'err');
    if (ok && !keepStream) { try { if (S.open) sleepStream(); } catch (eSl3) {} }   /* v807 — 판독 완료 표시 시 카메라 스트림 즉시 자동 OFF(이미 닫힌 1안은 그대로) · v860x 61 — 백그라운드 낱장 판독(bg)은 스트림 유지(연속 촬영) */
    try {
      if (t && t.speak) {
        t.speak(reply, { onDone: function () { try { t.finishTurn && t.finishTurn(); } catch (e) {} } });
      } else if (t && t.finishTurn) t.finishTurn();
    } catch (e) { try { t && t.finishTurn && t.finishTurn(); } catch (e2) {} }
  }
  var REPLY_FAIL = '사진 판독 응답이 잠시 지연됐어요. 다시 한 번 [사진 찍기]를 눌러 주세요.';
  /* v824 (#165550·#165559) — 자동 원근 보정은 «문서/명함 신호»가 있을 때만.
     차량·번호판·부품 사진을 문서로 잘못 펴는 오변형을 막는다. */
  var CAM_DOC_DEFAULT_MAIN = '렉카연대 24시 · 사진판독 카메라';
  var CAM_DOC_DEFAULT_SUB = '무엇이든 자동 분류 · 일상·사물 · 서류 · 차량·부품';
  var CAM_DOC_RE = /(문서|명함|서류|영수증|계약서|동의서|등록증|사업자|종이|고지서|청구서|견적서|세금계산서|신분증|카드)/;
  function camDocSignalNow() {
    try {
      var pm = (purposeMain && purposeMain.textContent) || '';
      var ps = (purposeSub && purposeSub.textContent) || '';
      if ((pm && pm !== CAM_DOC_DEFAULT_MAIN) || (ps && ps !== CAM_DOC_DEFAULT_SUB)) {
        if (CAM_DOC_RE.test(pm + ' ' + ps)) return 'purpose';
      }
      var gd = (guideEl && (guideEl.textContent || '')) || '';
      if (gd && CAM_DOC_RE.test(gd)) return 'guide';
      if (S && S.docSignal) return 'hint';
      var lr = null; try { lr = window.__talkCamLastRes || null; } catch (e0) {}
      if (lr && (/document|card/i.test(String(lr.category || '')) || lr.docTitle || lr.docAmount || lr.cardName || lr.cardCompany)) return 'lastres';
    } catch (e1) {}
    return '';
  }
  function camDocShapeOk(fr) {
    try {
      if (!fr || !fr.ok || !fr.det) return false;
      var a = Number(fr.det.aspect) || 0, f = Number(fr.det.areaFrac) || 0, sk = Number(fr.det.skew) || 0;
      if (!(a >= 0.5 && a <= 2.05)) return false;      /* 번호판 같은 긴 띠(>2.05) 제외 */
      if (!(f >= 0.045 && f <= 0.86)) return false;
      if (!(sk <= 1.35)) return false;
      return true;
    } catch (e0) { return false; }
  }
  function analyzeShot(dataURL, keepCam, opts) {
    opts = opts || {};
    /* v860x 61 — 백그라운드 낱장 판독(bg): 카메라 스트림 유지 · 포토 AR 안 엶 · 연속 촬영 큐 */
    var bg = !!opts.bg;
    /* v820 — 명함·문서 사진은 분석 전에 4모서리를 자동으로 펴서(원근 보정) 인식률을 높인다
       v824 — 단, 문서/명함 신호(document/card)일 때만 적용(차량·번호판 오변형 방지) */
    try {
      var zf = window.__rk816z;
      if (!analyzeShot._flat && zf && typeof zf.autoFlatten === 'function') {
        analyzeShot._flat = 1;
        var sig0 = camDocSignalNow();
        var flatDone = function (fr) {
          var useUrl = dataURL;
          try {
            var allow = !!(fr && fr.ok && fr.url && (sig0 || camDocShapeOk(fr)));
            if (fr && fr.ok && fr.url && !allow) {
              try { window.__talkCamAutoFlat = { ok: false, why: 'nodoc', sig: sig0, det: fr.det || null, at: Date.now() }; } catch (eN0) {}
            }
            if (allow) {
              useUrl = fr.url;
              var list = (S && S.shots) || [];
              for (var fi = 0; fi < list.length; fi++) {
                if (list[fi] && list[fi].dataUrl === dataURL) {
                  if (!list[fi].origDataUrl) list[fi].origDataUrl = list[fi].dataUrl;
                  list[fi].dataUrl = fr.url; list[fi].docFlat = true; list[fi].docAt = Date.now();
                }
              }
              if (S && S.shotData === dataURL) S.shotData = fr.url;
              try { var shImg = document.getElementById('ctCamShot'); if (shImg && !shImg.hidden && shImg.getAttribute('src') === dataURL) shImg.src = fr.url; } catch (eT0) {}
              try { showToast('문서 4모서리를 자동으로 펴서 분석했어요 · [원본] 되돌리기'); } catch (eS0) {}
              try { window.__talkCamAutoFlat = { ok: true, sig: sig0 || 'shape', w: fr.w, h: fr.h, det: fr.det, at: Date.now() }; } catch (eA0) {}
              try { S.docSignal = ''; } catch (eSg) {}
              try { if (typeof zf.showDocUndo === 'function') zf.showDocUndo(true); } catch (eU0) {}
            } else if (!(fr && fr.ok && fr.url)) {
              try { window.__talkCamAutoFlat = { ok: false, why: (fr && fr.why) || 'skip', sig: sig0, at: Date.now() }; } catch (eA1) {}
              if (fr && fr.why === 'weak') { try { showToast('문서가 기울어 보여요 · [문서 펴기]로 직접 맞춰 보세요'); } catch (eS1) {} }
            }
          } catch (e1) {}
          try { analyzeShot(useUrl, keepCam, opts); } finally { analyzeShot._flat = 0; }
        };
        try {
          zf.autoFlatten(dataURL).then(function (fr) { flatDone(fr); }, function () { flatDone(null); });
        } catch (eP0) { analyzeShot._flat = 0; }
        return;
      }
    } catch (e0) {}
    var t = talk() || {};
    var seq = bg ? 0 : (++S.analyzeSeq);
    var myCancel = S.cancelGen || 0;
    var bgSettled = false;
    function settleBg(ok) { if (!bg || bgSettled) return; bgSettled = true; bgJobEnd(ok); }
    if (bg) { S.bgActive = 1; try { window.__talkCamBg = { queued: (S.bgQueue || []).length, active: 1, done: S.bgDone || 0, failed: S.bgFailed || 0, cancelled: S.bgCancelled || 0, last: 'analyzing', at: Date.now() }; } catch (eBg0) {} }
    else S.analyzing = true;
    S.keepPipShot = !!keepCam;
    /* v814b — AR 안경식 사진 판독 1화면 집중 뷰: 찍은 원본 사진 풀 화면 + 우측 상단 반투명 분석 자막
       v860x 61 — 백그라운드 판독(bg)은 카메라 라이브 화면을 가리지 않는다(포토 AR 안 엶) */
    if (!bg) { try { if (typeof t.openPhotoAr === 'function') t.openPhotoAr(dataURL); else if (window.__talk && window.__talk.openPhotoAr) window.__talk.openPhotoAr(dataURL); } catch (ePa0) {} }
    try { if (t.state) { t.state.thinking = true; t.state.busy = true; } } catch (e) {}
    /* v807b 1안 — 채팅창 파란 사진 말풍선 위에서 레이더 스캔 HUD → 라벨 전환 */
    var row = null;
    try { row = t.addBubble ? t.addBubble('user', '사진을 찍었어요 — 레키 자동 판독', { image: dataURL }) : null; } catch (e) {}
    try { if (t.state && t.state.history) t.state.history.push({ role: 'user', content: '사진을 찍었어요 — 레키 자동 판독' }); } catch (e) {}
    try { attachPhotoHud(row); } catch (eHud) {}
    try { t.showTyping && t.showTyping('레키가 사진을 판독 중'); } catch (e) {}
    try { t.scrollBottom && t.scrollBottom(); } catch (eSb) {}
    updatePipBadge('analyzing');
    if (!bg) showAnaPanel('analyzing');   /* v848 — 오른쪽 분석 패널 자동 표시 (v860x 61 — bg 판독은 카메라 화면을 가리지 않게 생략) */
    /* v818 — 판독 전에 경량본(1024·0.8)으로 압축해 보낸다. 원본은 S.shotData 에 그대로 남는다
       v860 — 정밀 판독 칩(사고·부품·차량·번호판·정밀 문서)만 긴 변 1280px·0.82 로 올려 보낸다(max 1280px) */
    var vmd0 = S.visionMode || 'auto';
    var vPrec0 = !!(VISION_PRECISE[vmd0]);
    compressForSend(dataURL, vPrec0 ? 1280 : 1024, vPrec0 ? 0.82 : 0.8).then(function (comp) {
      try { window.__talkCamCompressed = { origLen: comp.origLen, sendLen: comp.sendLen, w: comp.w, h: comp.h, at: Date.now(), mode: vmd0, maxDim: vPrec0 ? 1280 : 1024 }; window.__talkCamOrig = { len: dataURL.length, at: Date.now() }; } catch (eC0) {}
      return visionPost({ image: comp.dataUrl }, 45000);
    }).then(function (j) {
      if (bg ? (myCancel !== (S.cancelGen || 0)) : (seq !== S.analyzeSeq)) { settleBg(null); return; }
      if (!bg) S.analyzing = false;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      var res = (j && j.ok && j.result) ? j.result : null;
      try { if (res) window.__talkCamLastRes = res; } catch (eR819) {}   /* v819 — 명함·문서 결과를 docscan 명함 패널이 그대로 이어받는다 */
      /* v806 — 번호판 찍기([📷 번호판 찍기]) 등 외부 결과 훅 */
      try { if (window.__talkCamOnResult) window.__talkCamOnResult(res); } catch (eOr) {}
      /* v860 — 서류 칸 자동삽입 확대(번호판·차량등록증·명함·사업자등록증 → 구난동의서·표준요금계산서·내 위치 전송) */
      try { if (window.__rk860 && window.__rk860.onVisionResult) window.__rk860.onVisionResult(res, S.visionMode || 'auto'); } catch (eR860) {}
      var reply = res ? formatVision(res) : '';
      if (reply) {
        var _memo = loadPhotoMemo();
        if (_memo) reply += '\n📝 기타 사항: ' + _memo;
      }
      if (!reply) { if (!bg) { try { if (t.failPhotoAr) t.failPhotoAr(); } catch (ePaF0) {} showAnaPanel('fail'); } finishAi(t, REPLY_FAIL, false, true); try { removePhotoHud(row); } catch (eRh0) {} settleBg(false); return; }
      if (!bg) showAnaPanel('done', res, reply);
      finishAi(t, reply, true, bg);
      try { if (typeof t.updatePhotoAr === 'function') t.updatePhotoAr(res); else if (window.__talk && window.__talk.updatePhotoAr) window.__talk.updatePhotoAr(res); } catch (ePa1) {}   /* v814b — AR 자막에 순수 분석 글 표시 */
      /* v807 — 차량번호별 촬영 요약 폴더(rk_photo_folders) + 결과 말풍선 [📷 한 장 더 찍기] */
      try {
        var pfOut = (res && window.__talk && typeof window.__talk.recordPhotoFolder === 'function') ? window.__talk.recordPhotoFolder(res) : null;
        if (window.__talk && typeof window.__talk.addCamReshoot === 'function') window.__talk.addCamReshoot(pfOut);
        try { removePhotoHud(row); } catch (eRh) {}
        try { addCamLabelCard(dataURL, res, row); } catch (eLb) {}
        try { addPhotoNote(dataURL, res, row); } catch (ePn) {}   /* v809 — 반투명 검정 유리 띠(요약 + 한 장 더 찍기) */
      } catch (ePf) {}
      settleBg(true);
    }).catch(function () {
      if (bg ? (myCancel !== (S.cancelGen || 0)) : (seq !== S.analyzeSeq)) { settleBg(null); return; }
      if (!bg) S.analyzing = false;
      try { t.hideTyping && t.hideTyping(); } catch (e) {}
      try { removePhotoHud(row); } catch (eRh1) {}
      try { if (t.failPhotoAr) t.failPhotoAr(); } catch (ePaF1) {}   /* v814b — AR 자막 실패 안내 */
      if (!bg) showAnaPanel('fail');
      finishAi(t, REPLY_FAIL, false, true);
      settleBg(false);
    });
  }

  /* ══ v860x 61 — 낱장 비동기 연속 촬영 큐 (백그라운드 판독 · 카메라 스트림 유지 · 패스/취소) ══ */
  function bgJobEnd(ok) {
    S.bgBusy = false; S.bgActive = 0;
    if (ok === true) { S.bgDone = (S.bgDone || 0) + 1; S.bgLast = 'done'; }
    else if (ok === false) { S.bgFailed = (S.bgFailed || 0) + 1; S.bgLast = 'fail'; }
    try { window.__talkCamBg = { queued: (S.bgQueue || []).length, active: 0, done: S.bgDone || 0, failed: S.bgFailed || 0, cancelled: S.bgCancelled || 0, last: ok === true ? 'done' : (ok === false ? 'fail' : (S.bgLast || '')), at: Date.now() }; } catch (eBgE) {}
    pumpBg();
  }
  function pumpBg() {
    if (S.bgBusy) return;
    var q = S.bgQueue || [];
    if (!q.length) {
      try { window.__talkCamBg = { queued: 0, active: 0, done: S.bgDone || 0, failed: S.bgFailed || 0, cancelled: S.bgCancelled || 0, last: S.bgLast || '', at: Date.now() }; } catch (eBgP0) {}
      return;
    }
    var job = q.shift();
    S.bgBusy = true; S.bgActive = 1;
    try { window.__talkCamBg = { queued: q.length, active: 1, done: S.bgDone || 0, failed: S.bgFailed || 0, cancelled: S.bgCancelled || 0, last: 'analyzing', at: Date.now() }; } catch (eBgP1) {}
    analyzeShot(job.dataUrl, true, { bg: true });
  }
  function enqueueBg(dataUrl, at) {
    if (!dataUrl) return false;
    S.bgQueue = S.bgQueue || [];
    S.bgQueue.push({ dataUrl: dataUrl, at: at || Date.now() });
    try { window.__talkCamBg = { queued: S.bgQueue.length, active: S.bgBusy ? 1 : 0, done: S.bgDone || 0, failed: S.bgFailed || 0, cancelled: S.bgCancelled || 0, last: S.bgLast || '', at: Date.now() }; } catch (eBgQ) {}
    pumpBg();
    return true;
  }
  /* [패스/취소] — 진행 중·대기 중 판독을 버리고 즉시 라이브 카메라로 복귀 (검은 화면 잠금 0) */
  function cancelPending(opt) {
    opt = opt || {};
    var qn = (S.bgQueue || []).length, act = S.bgBusy ? 1 : 0;
    S.bgQueue = [];
    S.cancelGen = (S.cancelGen || 0) + 1;
    S.bgCancelled = (S.bgCancelled || 0) + qn + act;
    S.bgBusy = false; S.bgActive = 0;
    S.analyzeSeq++;
    S.analyzing = false;
    try { hideAnaPanel(); } catch (eCn0) {}
    try { if (window.__talk && typeof window.__talk.closePhotoAr === 'function') window.__talk.closePhotoAr(false); } catch (eCn1) {}
    try { var ta = talk() || {}; if (ta.hideTyping) ta.hideTyping(); if (ta.state) { ta.state.thinking = false; ta.state.busy = false; } } catch (eCn2) {}
    try { if (S.shots && S.shots.length) { S.shots = []; updateShotUI(); } } catch (eCn3) {}
    try { if (!S.open) { var okOpen = open(); armIdle(); } else { reshoot(); } } catch (eCn4) {}
    try { window.__talkCamCancel = { at: Date.now(), dropped: qn + act, opt: opt.kind || '', open: !!S.open }; } catch (eCn5) {}
    try { window.__talkCamBg = { queued: 0, active: 0, done: S.bgDone || 0, failed: S.bgFailed || 0, cancelled: S.bgCancelled || 0, last: 'cancelled', at: Date.now() }; } catch (eCn6) {}
    return true;
  }

  /* ══ v848 — 오른쪽 분석 패널: 찍고 분석에 들어가면 자동으로 오른쪽 배경에 분석값 표시 ══
     넓은 화면은 오른쪽 패널, 좁은 화면(720px 이하)은 아래로 접혀 표시된다. */
  var anaPanel = null, anaPanelBody = null, anaPanelTitle = null;
  function ensureAnaPanel() {
    if (anaPanel) return anaPanel;
    try {
      if (!document.getElementById('ctAnaPanelStyle')) {
        var stEl = document.createElement('style'); stEl.id = 'ctAnaPanelStyle';
        stEl.textContent = '.ct-ana-panel{position:fixed;right:12px;top:84px;z-index:9990;width:min(340px,38vw);max-height:calc(100dvh - 190px);overflow:auto;border-radius:18px;background:rgba(7,22,44,.9);color:#fff;padding:14px 16px 16px;box-shadow:0 12px 36px rgba(0,0,0,.4);backdrop-filter:blur(8px)}'
          + '.ct-ana-panel[hidden]{display:none!important}'
          + '.ct-ana-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}'
          + '.ct-ana-hd b{font-size:17px;line-height:1.3}'
          + '.ct-ana-x{min-width:44px;min-height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.12);color:#fff;font-size:16px;font-weight:800;cursor:pointer}'
          + '.ct-ana-body{font-size:15px;line-height:1.55;word-break:keep-all}'
          + '.ct-ana-body .ct-ana-ln{padding:3px 0;border-bottom:1px solid rgba(255,255,255,.12)}'
          + '.ct-ana-body .ct-ana-ln:last-child{border-bottom:0}'
          + '.ct-ana-spin{display:inline-block;width:16px;height:16px;border-radius:50%;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;vertical-align:-3px;margin-right:8px;animation:ctAnaSpin .8s linear infinite}'
          + '@keyframes ctAnaSpin{to{transform:rotate(360deg)}}'
          + '@media (max-width:720px){.ct-ana-panel{left:12px;right:12px;top:auto;bottom:12px;width:auto;max-height:42dvh}}';
        document.head.appendChild(stEl);
      }
      anaPanel = document.createElement('aside');
      anaPanel.className = 'ct-ana-panel'; anaPanel.id = 'ctCamAnaPanel'; anaPanel.hidden = true;
      anaPanel.setAttribute('role', 'status'); anaPanel.setAttribute('aria-live', 'polite');
      anaPanel.setAttribute('aria-label', '사진 분석 결과');
      var hd = document.createElement('div'); hd.className = 'ct-ana-hd';
      anaPanelTitle = document.createElement('b'); anaPanelTitle.textContent = '분석 결과';
      var x = document.createElement('button'); x.type = 'button'; x.className = 'ct-ana-x'; x.textContent = '닫기';
      x.setAttribute('aria-label', '분석 결과 패널 닫기');
      x.addEventListener('click', function (e) { e.preventDefault(); hideAnaPanel(); });
      hd.appendChild(anaPanelTitle); hd.appendChild(x);
      anaPanelBody = document.createElement('div'); anaPanelBody.className = 'ct-ana-body';
      anaPanel.appendChild(hd); anaPanel.appendChild(anaPanelBody);
      document.body.appendChild(anaPanel);
    } catch (e) {}
    return anaPanel;
  }
  function hideAnaPanel() { if (anaPanel) anaPanel.hidden = true; try { window.__talkCamAnaPanel = { open: false }; } catch (e) {} }
  function anaPanelLines(res, reply) {
    var lines = [];
    try {
      if (res) {
        var vs = Array.isArray(res.vehicles) ? res.vehicles.filter(Boolean) : [];
        if (vs.length) lines.push('차량 대수: ' + vs.length + '대 (겹침·중복 구분 기준)');
        var clA = Array.isArray(res.craneList) ? res.craneList.filter(Boolean) : [];
        if (clA.length || (parseInt(res.cranes, 10) || 0) > 0) lines.push('구난차·크레인: ' + (clA.length || parseInt(res.cranes, 10)) + '대' + (res.craneDupCheck ? (' · ' + one(res.craneDupCheck, 40)) : ''));
        var dmg = Array.isArray(res.damaged_parts) ? res.damaged_parts.filter(Boolean) : [];
        if (dmg.length) lines.push('파손 부품: ' + dmg.slice(0, 6).join(', '));
        if (res.workType) lines.push('작업 형태: ' + one(res.workType, 60));
        if (res.carType) lines.push('요금 조건: ' + one(res.carType, 60) + ' · 표준요금표 기준');
        if (res.cost_range) lines.push('예상 비용: ' + one(res.cost_range, 40));
      }
    } catch (e0) {}
    String(reply || '').split(/\n+/).forEach(function (ln) {
      ln = ln.replace(/\s+/g, ' ').trim();
      if (ln && lines.indexOf(ln) < 0 && lines.length < 16) lines.push(ln);
    });
    return lines.slice(0, 16);
  }
  function showAnaPanel(state, res, reply) {
    ensureAnaPanel();
    if (!anaPanel || !anaPanelBody) return false;
    anaPanel.hidden = false;
    if (state === 'analyzing') {
      if (anaPanelTitle) anaPanelTitle.textContent = '분석 중';
      anaPanelBody.innerHTML = '<div class="ct-ana-ln"><span class="ct-ana-spin" aria-hidden="true"></span>레키가 사진을 판독하고 있어요…</div>'
        + '<div class="ct-ana-ln">문서 판독값 · 차량 대수 · 파손 · 요금 조건이 여기에 나와요.</div>';
    } else if (state === 'fail') {
      if (anaPanelTitle) anaPanelTitle.textContent = '분석 실패';
      anaPanelBody.innerHTML = '<div class="ct-ana-ln">판독 응답이 지연됐어요.</div>'
        + '<div class="ct-ana-ln">“사진 찍어줘”라고 말하거나 촬영 버튼을 눌러 다시 찍어 주세요. 문서는 비추면 자동으로 찍어요.</div>';
    } else {
      if (anaPanelTitle) anaPanelTitle.textContent = '분석 결과';
      var lines = anaPanelLines(res, reply);
      anaPanelBody.innerHTML = lines.map(function (ln) {
        return '<div class="ct-ana-ln">' + ln.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</div>';
      }).join('') || '<div class="ct-ana-ln">판독을 마쳤어요.</div>';
    }
    try { window.__talkCamAnaPanel = { open: true, state: state, at: Date.now() }; } catch (e) {}
    return true;
  }

  /* ══ v848 — 카메라 음성 명령 실행: 말로 다 한다 ══ */
  function whenCamReady(fn, tries) {
    tries = tries || 0;
    if (S.open && S.stream && video.videoWidth > 0) { fn(); return true; }
    if (tries > 40) { showToast('카메라가 아직 준비 중이에요 · 잠시 뒤 다시 말해 주세요'); return false; }
    setTimeout(function () { whenCamReady(fn, tries + 1); }, 250);
    return true;
  }
  function shootAndAnalyze() {
    cancelDocAuto(false);
    var before = S.shots.length;
    if (!shoot()) return false;
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (!S.open || tries > 28) { clearInterval(iv); return; }
      if (S.shots.length > before && !S.capturing) { clearInterval(iv); saveAnalyze(); }
    }, 250);
    return true;
  }
  function voiceCommand(cmd) {
    cmd = String(cmd || '');
    try { window.__talkCamVoiceCmd = { cmd: cmd, at: Date.now() }; } catch (e0) {}
    if (cmd === 'docauto-off') { if (!S.open) open(); setDocAuto(false, true); return true; }
    if (cmd === 'docauto-on') { if (!S.open) open(); setDocAuto(true, true); return true; }
    if (!S.open) open();
    else if (S.mode === 'pip') toFull(false);
    if (cmd === 'open') return true;
    if (cmd === 'photo' || cmd === 'timemark') {
      if (cmd === 'timemark') { S.timemarkOn = true; showToast('타임마크 실행 · 날짜·시각·위치를 찍어요'); }
      return whenCamReady(function () { shootAndAnalyze(); });
    }
    if (cmd === 'video-mode' || cmd === 'video') {
      return whenCamReady(function () {
        var b = window.__rk817b;
        if (b && typeof b.camTab === 'function') b.camTab('video');
        else { var tab = document.querySelector('#rk817bCamTabs [data-rk817b-cam="video"]'); if (tab) tab.click(); }
        if (cmd === 'video') setTimeout(function () {
          var bb = window.__rk817b;
          if (bb && typeof bb.startRec === 'function') bb.startRec();
          else if (shutterBtn) shutterBtn.click();
        }, 350);
      });
    }
    if (cmd === 'video-stop') {
      var b2 = window.__rk817b;
      if (b2 && typeof b2.stopRec === 'function') return b2.stopRec(false) !== false;
      showToast('녹화 중인 동영상이 없어요');
      return true;
    }
    return false;
  }
  /* v906 101번 — 사진 속 글자·문장을 묻는 말("첫 문장만 읽어 줘"·"이 문장 하나만 딱 가져와"·"딱 한 줄만") 판별 */
  function isTextAsk101(s) {
    var x = String(s || '').replace(/\s+/g, '');
    return /(한문장|첫문장|문장하나|문장만|그문장|한줄|첫줄|원문|그대로가져|그대로옮|그대로읽|읽어|가져와|글자|뭐라고|무슨글)/.test(x);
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
    /* v906 101번 — appMode:'tow' 고정 예외: 문서·문자 캡처·글자 질문은 일상(life)으로 보내
       견인차모드의 "일반 문서는 '현장 차량·부품 사진을 찍어 주세요.' 한 줄만" 규칙에 막히지 않고 문서를 정상 판독한다. */
    var lrA = null; try { lrA = window.__talkCamLastRes || null; } catch (eAa0) {}
    var catA = String((lrA && lrA.category) || '').toLowerCase();
    var docA = /document|everyday|building|card/.test(catA) || isTextAsk101(q);
    var aMode = docA ? 'life' : 'tow';
    visionPost({ image: S.shotData, mode: 'ask', q: q, appMode: aMode }, 45000).then(function (j) {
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
  /* v906 101번 — "다시 분석해/판독해/분석해줘" 처럼 재판독을 직접 요청한 말만 analyzeShot 으로 보낸다.
     "첫 문장만 읽어 줘"의 '읽어' 같은 질문성 말은 askPhoto 로(재판독 30초 멈춤 + 판독 카드 2장 중복 방지). */
  function isExplicitAnalyzeCmd(s) {
    var x = String(s || '').replace(/\s+/g, '').replace(/[!！?？.。~∼]+$/g, '');
    if (!x) return false;
    if (/^(다시|새로|한번더|재|빠르게|빨리)?(분석|판독)(해봐|해줘|해|시작|다시|하라|해라|해주세요|해봐요)?$/.test(x)) return true;
    if (/(다시|새로|한번더|재)(분석|판독)/.test(x)) return true;
    if (/^(확인해|확인해줘|확인해봐|봐줘|봐줘요|읽어)$/.test(x)) return true;
    return false;
  }
  function camContHandle(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    var t = s.replace(/\s+/g, '').replace(/[!！?？.。~∼]+$/g, '');
    try { window.__talkCamLastCmd = s; } catch (eCh0) {}
    /* 112번 — 초고속 1단계 기본 모드: 분석결과 닫기 → 즉시 셔터(찍어) → 카메라 닫기(닫아/그만) → 영상 녹화/정지 (0ms 로컬) */
    try { if (window.__rkCam112 && typeof window.__rkCam112.camCont === 'function' && window.__rkCam112.camCont(s)) return true; } catch (e112cc) {}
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
    if (/^(초기화|비워|비워줘|모두삭제|다지워|취소)$/.test(t)) { clearShots(); return true; }
    if (/^(저장|저장분석|저장해줘|저장하고분석|분석시작)$/.test(t)) { saveAnalyze(); return true; }
    /* v906 101번 — 사진 속 글자·문장 질문은 재판독(analyzeShot)이 아니라 askPhoto 로 보낸다(재판독 30초 멈춤·카드 중복 제거) */
    if (S.shotData && !isExplicitAnalyzeCmd(s) && isPhotoQuestion(s) && !isAppCommand(s)) { askPhoto(s); return true; }
    if (/(분석|판독|확인해|봐줘|읽어)/.test(t) && /(해봐|해줘|해|봐|시작|다시)?$/.test(t)) {
      if (S.shots.length) { saveAnalyze(); return true; }
      if (S.shotData) { analyzeShot(S.shotData); return true; }
    }
    var _vc = (window.RkCommandRouter && window.RkCommandRouter.parseCameraCommand) ? window.RkCommandRouter.parseCameraCommand(s) : null;
    if (_vc && _vc.camCmd !== 'open') { voiceCommand(_vc.camCmd); return true; }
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
    /* v906 101번 — 실제 말투 키워드 보강: 문장·가져와·줄만·원문·읽어·글자·그대로 */
    return /(이거|이것|이\s*사진|사진|뭐야|뭔지|뭐임|무슨|무엇|알려|읽어|판독|번역|몇\s*(톤|km|키로|원|대|개)?|어때|어떄|괜찮|상태|확인|고장|이름|종류|번호판|차종|톤수|요약|설명|맞아|같아|보여|있어|없어|돼|되나|가능|문장|가져와|줄만|원문|글자|첫\s*줄|한\s*줄|그대로)/.test(s);
  }
  function handleTalkText(text) {
    if (!S.open) return false;
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    /* 112번 — 1단계 기본 모드 훅(분석결과 닫기·즉시 셔터·카메라 닫기·영상) */
    try { if (window.__rkCam112 && typeof window.__rkCam112.camCont === 'function' && window.__rkCam112.camCont(s)) return true; } catch (e112ht) {}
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
    /* v815j ① — 전체 카메라 채팅 입력으로도 저장·분석 / 초기화 */
    var t2 = s.replace(/\s+/g, '');
    if (/^(초기화|비워|비워줘|모두삭제|다지워)$/.test(t2)) { clearShots(); return true; }
    if (/(저장.*분석|분석해|분석해줘|판독해|판독해줘|저장해줘)$/.test(t2)) { if (S.shots.length) { saveAnalyze(); return true; } }
    var _vc2 = (window.RkCommandRouter && window.RkCommandRouter.parseCameraCommand) ? window.RkCommandRouter.parseCameraCommand(s) : null;
    if (_vc2 && _vc2.camCmd !== 'open') { voiceCommand(_vc2.camCmd); return true; }
    return false;
  }

  /* ── 이벤트 ───────────────────────────────────────────────────────────── */
  if (backBtn) backBtn.addEventListener('click', function (e) { e.preventDefault(); close(); });
  if (shutterBtn) video.addEventListener('click', tapFocus);
  shutterBtn.addEventListener('click', function (e) { e.preventDefault(); cancelDocAuto(false); shoot(); });
  if (saveBtn) saveBtn.addEventListener('click', function (e) { e.preventDefault(); saveAnalyze(); });
  if (resetBtn) resetBtn.addEventListener('click', function (e) { e.preventDefault(); clearShots(); });
  if (stripEl) stripEl.addEventListener('click', function (e) {
    var xb = e.target && e.target.closest ? e.target.closest('[data-shot-x]') : null;
    if (xb) { e.preventDefault(); removeShot(xb.getAttribute('data-shot-x')); }
  });
  if (flashBtn) flashBtn.addEventListener('click', function (e) { e.preventDefault(); cycleFlashMode(); });
  if (pipBtn) pipBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if (S.mode === 'full') toPip(); else toFull(false);
  });
  if (pipFull) pipFull.addEventListener('click', function (e) { e.preventDefault(); toFull(false); });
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
      S.galleryLast = { dataUrl: u, at: Date.now() };   /* v824 — 문서 펴기(docScanStart)가 갤러리 사진을 우선 선택 */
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
    state: S, setVisionMode: setVisionMode, getVisionMode: getVisionMode,
    open: open, close: close, toPip: toPip, toFull: toFull, shoot: shoot,
    toggleTorch: toggleTorch, handleTalkText: handleTalkText, analyzeShot: analyzeShot,
    formatVision: formatVision, mergeBundleResults: mergeBundleResults, isOpen: function () { return !!S.open; }, getMode: function () { return S.mode; },
    camAutoCat: camAutoCat, camCatBadge: camCatBadge, camCleanPlate: camCleanPlate, camVehicleLines: camVehicleLines, CAM_CAT_BADGE: CAM_CAT_BADGE, CAM_REPAIR_NOTE: CAM_REPAIR_NOTE, camIsBundle: camIsBundle,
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
    camLabelAuto: camLabelAuto, camMedCheck: camMedCheck, camPartsAllowed: camPartsAllowed, camModeData: camModeData, camLabelSetMode: camLabelSetMode,
    addCamLabelCard: addCamLabelCard, camLabelSetMode: camLabelSetMode, camLabelSetText: camLabelSetText,
    attachPhotoHud: attachPhotoHud, removePhotoHud: removePhotoHud, closeAfterShotDetached: closeAfterShotDetached,
    camLabelSave: camLabelSave, camLabelShare: camLabelShare, camLabelRender: camLabelRender,
    camLabelGet: function () { return { mode: S.labelMode, text: S.labelText, full: S.labelFull || '', med: S.labelMed, hasShot: !!S.labelShot, canvas: !!S.labelCanvas }; },
    /* v807d — 카메라 위 한 줄 안내 */
    setGuide: setGuide, getGuide: function () { return S.guide; },
    /* v815j ① — 연속 촬영 1~30장 버퍼 · × 삭제 · 초기화 · [저장 · 분석] */
    saveAnalyze: saveAnalyze, removeShot: removeShot, clearShots: clearShots, doShoot: doShoot, pickGallery: pickGallery,
    enqueueBg: enqueueBg, cancelPending: cancelPending, pumpBg: pumpBg, cancelAnalysis: function () { return cancelPending({ kind: 'cancel' }); },
    getShots: function () { return S.shots.slice(); },
    getShotCount: function () { return S.shots.length; },
    getBundleInfo: function () { return S.lastBundle; },
    setPurpose: setPurpose,
    /* v815j ② — 신선한 GPS 상태 */
    locate: locate, geoInfo: function () { return { geo: S.geo, at: S.geoAt, acc: S.geoAcc, fresh: geoFresh(), status: S.geoStatus, name: S.locName || '' }; },
    getPhotoMemo: loadPhotoMemo, setPhotoMemo: savePhotoMemo,
    /* v848 — 문서 자동 촬영 */
    docAnalyzePixels: docAnalyzePixels, docAutoStep: docAutoStep,
    setDocAuto: setDocAuto, getDocAuto: function () { return !!S.docAutoOn; },
    cancelDocAuto: cancelDocAuto, docAutoTick: docAutoTick,
    /* v848 — 음성 명령·오른쪽 분석 패널 */
    voiceCommand: voiceCommand, showAnaPanel: showAnaPanel, hideAnaPanel: hideAnaPanel, anaPanelLines: anaPanelLines
  };
})();
