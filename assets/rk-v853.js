/* ══════════════════════════════════════════════════════════════════════════════
   rk-v853.js — v853 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정)
   외부 전송 호출 0 — 이 파일은 기존 앱 기능만 조율한다.

   [0] 공통 가드 — #micBtn 영구 숨김 · 하단 2버튼 · 라벨 «말로 다 한다» / «톡 마이크»
   [1] 만능 카메라 — 슬림 상단 · 반투명 유리 · 좌우 공백 0 · 모드 4탭 · 접이식 [분석] 패널
       · 찍는 순간 자동 분석 · [분석 · 다음] · 메모 바 [‹ 뒤로|입력|저장 완료] · 더보기 5칸 · ⚡ 1개 자동
   [2] 도로 CCTV — 10곳(2×5) 유지 · 상단 최소화 · 투명 레이더 · 3개씩 순차 로딩 · 8초 지연 · 4버튼 1줄
   [3] 전국 CCTV(모니터 #cctv-sheet) — [실시간][녹화 0][고속도로][국도] 4버튼 1줄
   [4] 바로출동 — 상단 1줄 합침 · ③ 실시간 출동위치 · 원터치 4버튼 접수 훅(Solapi 발송 없음)
   [5] 표준요금 계산서 → 피견인차 → 견인일자 자동 입력 + 즉시 수정 커서
   [6] 구난동의서 하단 말하기 바 좌우 대칭
   [7] 유튜브 반반 가드(좌우 0) · 로딩 6초 지연 안내 · 통화/듣는 중 영상 유지
   [8] «말로 다 한다» 연속 양방향 자동 재개 가드

   검증 API: window.__rk853.state() · camera() · cctv() · dispatch() · fee() · yt() · voice()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk853) return;
  var V = '853';
  var H = document.documentElement;
  H.setAttribute('data-rk853', V);

  var S = {
    cam: { active: false, init: false, mode: 'photo', shots: 0, lastAutoId: '', autoN: 0, autoBusy: false, autoAt: 0,
           anaOpen: false, anaAuto: 0, anaTab: 0, lum: -1, autoFlashOn: false, flashN: 0, reAna: 0, saveLabel: '' },
    cctv: { bar: false, seq: 0, queue: [], lastRelease: 0, batch: 3, batchMs: 650, timeouts: 0, released: 0,
            chipClosed: false, chipShown: false, swipes: 0, tab: 'hw', timers: {} },
    room: { tabs: false },
    dv: { line: false, quick: false, step3: false, last: null, hook: null },
    fee: { fills: 0, value: '', focused: false, autoOpened: false, touched: false },
    yt: { loadSince: 0, delayed: false, widthFixN: 0, banbanFixN: 0 },
    voice: { wanted: false, resumes: 0, nudges: 0, idle: 0, clicks: 0 },
    mic: 0, ticks: 0, log: {}
  };
  window.__rk853_log = S.log;
  function log(k, v) { try { S.log[k] = v; } catch (e) {} }

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); var c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden'; }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { return String(talkState().view || ''); }
  function setImp(el, prop, val) { try { if (el && el.style.getPropertyValue(prop) !== val) el.style.setProperty(prop, val, 'important'); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function stampNow(d) {
    d = d || new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function toast(msg) {
    var el = id('ctCamToast');
    if (el) { el.textContent = String(msg || ''); el.classList.add('is-on'); setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, 1800); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [0] 공통 가드 — #micBtn 영구 숨김 · 하단 2버튼 · 라벨
     ══════════════════════════════════════════════════════════════════════════ */
  function micGuard() {
    var m = id('micBtn');
    if (m) {
      if (m.style.getPropertyValue('display') !== 'none') { m.style.setProperty('display', 'none', 'important'); S.mic++; }
      if (m.getAttribute('aria-hidden') !== 'true') m.setAttribute('aria-hidden', 'true');
      if (m.tabIndex !== -1) m.tabIndex = -1;
    }
    /* #contLabel 글씨는 CSS(::after «말로 다 한다»)로 교체 — rk-v850 의 텍스트 되돌리기와 충돌하지 않게 DOM 미수정 */
    var cb = id('contBtn');
    if (cb) {
      var on = !!talkState().continuous;
      var lb = on ? '말로 다 한다 — 연속 대화 끄기' : '말로 다 한다 — 연속 대화 켜기';
      if (cb.getAttribute('aria-label') !== lb) cb.setAttribute('aria-label', lb);
    }
    /* 입력칸 옆 동그란 버튼 — 빈칸이면 «톡 마이크 (1회 말로 글 쓰기)» */
    var sb = id('sendBtn');
    if (sb) {
      var send = H.getAttribute('data-rk850-send');
      var micMode = send !== '1';
      var want = micMode ? '톡 마이크 (1회 말로 글 쓰기)' : '보내기';
      if (sb.getAttribute('aria-label') !== want) { sb.setAttribute('aria-label', want); sb.setAttribute('title', want); }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [1] 만능 카메라
     ══════════════════════════════════════════════════════════════════════════ */
  function camShots() { try { return (window.__talkCam && window.__talkCam.getShots && window.__talkCam.getShots()) || []; } catch (e) { return []; } }
  function camEl() { return id('ctCam'); }
  function camIsOpen() { var c = camEl(); return !!(c && !c.hidden); }

  function camBuildTabs() {
    var ct = camEl(); if (!ct) return;
    if (!id('rk853ModeTabs')) {
      var bar = document.createElement('div'); bar.id = 'rk853ModeTabs'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '만능 카메라 모드 — 사진 · 영상 · 문서 · 도장');
      bar.innerHTML = '<button type="button" role="tab" data-rk853-cam="photo">사진</button>'
        + '<button type="button" role="tab" data-rk853-cam="video">영상</button>'
        + '<button type="button" role="tab" data-rk853-cam="doc">문서</button>'
        + '<button type="button" role="tab" data-rk853-cam="stamp">도장</button>';
      (id('ctCamFrame') || ct).appendChild(bar);
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk853-cam]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        camSetMode(b.getAttribute('data-rk853-cam'));
      });
    }
    if (!id('rk853AnaTab')) {
      var tab = document.createElement('button'); tab.type = 'button'; tab.id = 'rk853AnaTab'; tab.setAttribute('aria-expanded', 'false');
      tab.setAttribute('aria-label', '사진 분석 결과 패널 열기·닫기'); tab.textContent = '분석';
      (id('ctCamFrame') || ct).appendChild(tab);
      tab.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); camToggleAna(); });
    }
    var panel = ensureAnaPanel();
    if (panel && !id('rk853ReAna')) {
      var hd = q('.ct-ana-hd', panel) || panel;
      var ra = document.createElement('button'); ra.type = 'button'; ra.id = 'rk853ReAna'; ra.textContent = '재분석';
      ra.setAttribute('aria-label', '사진 다시 분석');
      ra.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); camReanalyze(); });
      hd.appendChild(ra);
    }
    if (panel && !panel.__rk853Obs) {
      panel.__rk853Obs = 1;
      try {
        var mo = new MutationObserver(function () {
          if (!panel.hidden && !S.cam.anaOpen) { S.cam.anaOpen = true; S.cam.anaAuto++; log('AnaAutoOpen', { n: S.cam.anaAuto, at: now() }); camSyncAna(); }
        });
        mo.observe(panel, { attributes: true, attributeFilter: ['hidden', 'class'] });
      } catch (e) {}
    }
    /* 메모 바([‹ 뒤로]·[저장 완료])는 camMemoSync 가 전담한다 */
  }
  function ensureAnaPanel() { return id('ctCamAnaPanel'); }
  function camMemoSync() {
    var open = H.getAttribute('data-rk853-memo-closed') === '1';
    var inp0 = id('rk845CamTextInput');
    if (open) {
      if (!inp0 || now() - (S.cam.memoClosedAt || 0) > 3500) { H.removeAttribute('data-rk853-memo-closed'); }
      else { var cb0 = camEl(); if (cb0) cb0.classList.remove('rk847-memo'); return; }
    }
    var inp = inp0; if (!inp) return;
    var frame = id('ctCamFrame') || camEl(); if (!frame) return;
    var bar = id('rk847MemoBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'rk847MemoBar'; bar.setAttribute('role', 'group');
      var dn0 = document.createElement('button'); dn0.type = 'button'; dn0.id = 'rk847MemoDone'; dn0.textContent = '저장 완료';
      bar.appendChild(dn0); frame.appendChild(bar);
      dn0.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        var i2 = id('rk845CamTextInput');
        try { if (window.__talkCam && window.__talkCam.setPhotoMemo) window.__talkCam.setPhotoMemo(String((i2 && i2.value) || '')); } catch (e1) {}
        if (i2) { try { i2.blur(); i2.remove(); } catch (e2) {} }
        var c = camEl(); if (c) c.classList.remove('rk847-memo');
        log('MemoDone', { v: String((i2 && i2.value) || '').slice(0, 40), at: now() });
      });
    }
    if (!id('rk853MemoBack')) {
      var bk = document.createElement('button'); bk.type = 'button'; bk.id = 'rk853MemoBack'; bk.textContent = '‹ 뒤로';
      bk.setAttribute('aria-label', '사진 메모 닫고 카메라로 돌아가기');
      bar.insertBefore(bk, bar.firstChild);
      bk.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var c = camEl(); if (c) c.classList.remove('rk847-memo');
        S.cam.memoClosedAt = now(); H.setAttribute('data-rk853-memo-closed', '1');
        log('MemoBack', { at: now() });
      });
    }
    if (inp.parentNode !== bar) bar.insertBefore(inp, id('rk847MemoDone') || null);
    var dn = id('rk847MemoDone'); if (dn && dn.textContent !== '저장 완료') dn.textContent = '저장 완료';
    var c0 = camEl(); if (c0 && !c0.classList.contains('rk847-memo')) c0.classList.add('rk847-memo');
  }
  function camSyncAna() {
    var panel = ensureAnaPanel(), tab = id('rk853AnaTab');
    if (panel) { panel.classList.toggle('rk853-open', !!S.cam.anaOpen); if (S.cam.anaOpen && panel.hidden) panel.hidden = false; }
    if (tab) tab.setAttribute('aria-expanded', S.cam.anaOpen ? 'true' : 'false');
  }
  function camOpenAna() {
    S.cam.anaOpen = true;
    var panel = ensureAnaPanel();
    if (!panel) {
      /* 아직 판독 전(패널 미생성) — 기본 패널을 먼저 만든 뒤 내용을 채운다 */
      try { if (window.__talkCam && window.__talkCam.showAnaPanel) window.__talkCam.showAnaPanel('idle'); } catch (e0) {}
      panel = ensureAnaPanel();
      var b0 = panel ? q('.ct-ana-body', panel) : null;
      if (b0 && !camShots().length) b0.innerHTML = '<div class="ct-ana-ln">아직 분석한 사진이 없어요. 촬영하면 자동으로 분석해 여기에 보여 드려요.</div>';
      camBuildTabs();
    }
    if (panel) { panel.hidden = false; if (!q('.ct-ana-body', panel) || !txt(q('.ct-ana-body', panel))) { var b = q('.ct-ana-body', panel); if (b) b.innerHTML = '<div class="ct-ana-ln">아직 분석한 사진이 없어요. 촬영하면 자동으로 분석해 여기에 보여 드려요.</div>'; } }
    camSyncAna();
  }
  function camCloseAna() {
    S.cam.anaOpen = false;
    var panel = ensureAnaPanel(); if (panel) panel.hidden = true;
    camSyncAna();
  }
  function camToggleAna() {
    if (S.cam.anaOpen) camCloseAna(); else camOpenAna();
    S.cam.anaTab++;
    log('AnaTab', { open: S.cam.anaOpen, n: S.cam.anaTab, at: now() });
  }
  function camReanalyze() {
    var shots = camShots(); var last = shots[shots.length - 1];
    var T = window.__talkCam;
    if (!T || !last || !last.dataUrl) { toast('먼저 사진을 찍어 주세요'); return false; }
    S.cam.reAna++;
    log('ReAnalyze', { n: S.cam.reAna, at: now() });
    try { T.analyzeShot(last.dataUrl, true); return true; } catch (e) { return false; }
  }
  function camSetMode(mode) {
    var T = window.__talkCam;
    if (mode === 'stamp') {
      var b = id('rk844MStamp'); if (b) { try { b.click(); } catch (e) {} }
      log('Mode', { mode: 'stamp', at: now() }); return true;
    }
    if (mode === 'doc') {
      /* 문서 선택 → 자동 테두리 인식 · 스캔 자동 ON */
      try { if (T && T.setDocAuto) T.setDocAuto(true, false); } catch (e0) {}
      var b817 = window.__rk817b;
      if (b817 && typeof b817.camTab === 'function') { try { b817.camTab('doc'); } catch (e1) {} }
      S.cam.mode = 'doc'; log('Mode', { mode: 'doc', docAuto: !!(T && T.getDocAuto && T.getDocAuto()), at: now() });
      return true;
    }
    if (mode === 'video' || mode === 'photo') {
      var b8 = window.__rk817b;
      if (b8 && typeof b8.camTab === 'function') { try { b8.camTab(mode === 'video' ? 'video' : 'photo'); } catch (e2) {} }
      S.cam.mode = mode; log('Mode', { mode: mode, at: now() }); return true;
    }
    return false;
  }
  function camAutoAnalyze(shot) {
    var T = window.__talkCam; if (!T || typeof T.analyzeShot !== 'function' || !shot || !shot.dataUrl) return false;
    S.cam.autoN++; S.cam.autoAt = now(); S.cam.autoBusy = true; S.cam.lastAutoId = shot.id || String(shot.at || now());
    window.__rk853_autoAnalyze = { n: S.cam.autoN, id: S.cam.lastAutoId, at: S.cam.autoAt };
    log('AutoAnalyze', { n: S.cam.autoN, id: S.cam.lastAutoId, at: S.cam.autoAt });
    /* 카메라 화면을 유지하기 위해 이번 호출 동안만 AR 사진 판독 화면 열기를 잠근다 */
    var Tk = window.__talk, origPA, held = false;
    try { if (Tk && typeof Tk.openPhotoAr === 'function' && !S.cam._paHold) { origPA = Tk.openPhotoAr; Tk.openPhotoAr = function () { return false; }; held = true; S.cam._paHold = 1; } } catch (ePA) {}
    try { T.analyzeShot(shot.dataUrl, true); } catch (e) { S.cam.autoBusy = false; }
    if (held) { setTimeout(function () { try { if (Tk && origPA) Tk.openPhotoAr = origPA; } catch (eR) {} S.cam._paHold = 0; }, 160); }
    return true;
  }
  function camAutoFlashTick() {
    var T = window.__talkCam; if (!T || !T.state || !T.state.stream || T.state.streamOff) return;
    if (typeof T.measureLum !== 'function') return;
    var lum = -1; try { lum = T.measureLum(); } catch (e) { lum = -1; }
    if (!(lum >= 0)) return;
    S.cam.lum = Math.round(lum);
    var mode = ''; try { mode = (T.getFlashMode && T.getFlashMode()) || ''; } catch (e1) {}
    if (mode === 'off') return;
    var dark = lum < 60;
    if (dark && !S.cam.autoFlashOn) {
      try { if (T.state.track && T.state.track.getCapabilities && T.state.track.getCapabilities().torch) { T.toggleTorch(); S.cam.autoFlashOn = true; S.cam.flashN++; log('AutoFlash', { lum: S.cam.lum, on: true, at: now() }); } } catch (e2) {}
    } else if (!dark && S.cam.autoFlashOn && lum > 95) {
      try { T.toggleTorch(); } catch (e3) {}
      S.cam.autoFlashOn = false; log('AutoFlash', { lum: S.cam.lum, on: false, at: now() });
    }
  }
  function camTick() {
    var open = camIsOpen();
    S.cam.active = open;
    if (H.getAttribute('data-rk853-cam') !== (open ? '1' : '0')) H.setAttribute('data-rk853-cam', open ? '1' : '0');
    if (!open) {
      /* 자동 분석 직후 앱이 카메라를 닫아 버리면(사진 판독 완료 흐름) 카메라로 자동 복귀 —
         단 [분석·다음] 저장처럼 촬영 버퍼가 비워진 경우·사용자가 ✕ 로 닫은 경우는 제외 */
      var leftShots = camShots().length;
      log('CamClosed', { w: S.cam.wantOpen, u: !!S.cam.userClosed, n: leftShots, at: now() });
      if (S.cam.wantOpen && !S.cam.userClosed && leftShots > 0) {
        S.cam.reopens = (S.cam.reopens || 0) + 1;
        log('CamReopen', { n: S.cam.reopens, at: now() });
        try { var Tc = window.__talkCam; if (Tc && Tc.open) Tc.open(); } catch (eRo) {}
        S.cam.wantOpen = true;
        return;
      }
      if (S.cam.anaOpen) { S.cam.anaOpen = false; camSyncAna(); }
      S.cam.autoFlashOn = false;
      if (S.cam.userClosed) { S.cam.userClosed = false; S.cam.wantOpen = false; }
      return;
    }
    S.cam.wantOpen = true;
    if (!S.cam.init) { S.cam.init = true; camBuildTabs(); }
    camBuildTabs();
    var back0 = id('ctCamBack');
    if (back0 && !back0.__rk853Bound) { back0.__rk853Bound = 1; back0.addEventListener('click', function () { S.cam.userClosed = true; S.cam.wantOpen = false; }, true); }
    /* 상단 × 텍스트 정리 · 저장 버튼명 */
    var back = id('ctCamBack'); if (back && back.textContent !== '✕') back.textContent = '✕';
    var shots = camShots(); var n = shots.length;
    var svTx = id('ctCamSaveTx');
    var wantTx = n >= 1 ? '분석 · 다음' : '저장/다음';
    if (svTx && svTx.textContent !== wantTx) { svTx.textContent = wantTx; S.cam.saveLabel = wantTx; }
    var sv = id('ctCamSave'); if (sv) { var al = '사진 분석하고 다음 — 사진 ' + n + '장'; if (sv.getAttribute('aria-label') !== al) sv.setAttribute('aria-label', al); }
    /* 찍는 순간 자동 AI 분석 */
    if (n > S.cam.shots) {
      var last = shots[n - 1];
      if (last && (last.id || String(last.at)) !== S.cam.lastAutoId) camAutoAnalyze(last);
    }
    S.cam.shots = n;
    var T = window.__talkCam;
    if (S.cam.autoBusy && T && T.state && !T.state.analyzing) {
      S.cam.autoBusy = false;
      if (camIsOpen() && T.state.streamOff) { try { if (T.reshoot) T.reshoot(); } catch (eRs) {} }
    }
    /* 분석 패널 열림 상태 동기 */
    var panel = ensureAnaPanel();
    if (panel && !panel.hidden && !S.cam.anaOpen) { S.cam.anaOpen = true; S.cam.anaAuto++; }
    camSyncAna();
    /* 자동 플래시(밝기 측정 기반) */
    if (!camAutoFlashTick._t || now() - camAutoFlashTick._t > 1500) { camAutoFlashTick._t = now(); camAutoFlashTick(); }
    /* 모드 탭 활성 표시 */
    var cur = S.cam.mode;
    try { if (window.__rk817b && window.__rk817b.camState) { var cs = window.__rk817b.camState(); if (cs && cs.mode) cur = cs.mode === 'video' ? 'video' : 'photo'; } } catch (e0) {}
    qa('#rk853ModeTabs [data-rk853-cam]').forEach(function (b) {
      var k = b.getAttribute('data-rk853-cam');
      var on = (k === cur) || (cur === 'doc' && k === 'doc');
      if (b.classList.contains('is-on') !== on) { b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }
    });
    /* 메모 바 뒤로 버튼 */
    var mb = id('rk847MemoBar'); if (mb && !id('rk853MemoBack')) camBuildTabs();
    try { camMemoSync(); } catch (eM) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [2] 도로 CCTV — 10곳(2×5) 유지 · 상단 최소화 · 투명 레이더 · 3개씩 순차 · 8초 지연
     ══════════════════════════════════════════════════════════════════════════ */
  function cctvBarBuild() {
    var host = q('.tr-view-cctv'); if (!host) return;
    if (!id('rk853CctvBar')) {
      var bar = document.createElement('div'); bar.id = 'rk853CctvBar'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '전국 CCTV — 실시간 · 녹화 · 고속도로 · 국도');
      bar.innerHTML = '<button type="button" data-rk853-cb="live">실시간</button>'
        + '<button type="button" data-rk853-cb="arch">녹화 0</button>'
        + '<button type="button" data-rk853-cb="hw">고속도로</button>'
        + '<button type="button" data-rk853-cb="rd">국도</button>';
      host.insertBefore(bar, host.firstChild);
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk853-cb]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        cctvBarAct(b.getAttribute('data-rk853-cb'));
      });
      if (!host.__rk853Swipe) {
        host.__rk853Swipe = 1;
        var sx = 0, sy = 0, st = 0;
        host.addEventListener('touchstart', function (e) { var t = e.touches && e.touches[0]; if (!t) return; sx = t.clientX; sy = t.clientY; st = now(); }, { passive: true });
        host.addEventListener('touchend', function (e) {
          var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
          var dx = t.clientX - sx, dy = t.clientY - sy;
          if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.4 || now() - st > 800) return;
          if (e.target && e.target.closest && e.target.closest('.rk847-act, button:not(.tr-cctv-card)')) return;
          cctvSwipe(dx < 0 ? 1 : -1);
        }, { passive: true });
      }
    }
    if (!id('rk853CctvChip')) {
      var chip = document.createElement('div'); chip.id = 'rk853CctvChip'; chip.hidden = true; chip.setAttribute('role', 'status'); chip.setAttribute('aria-live', 'polite');
      chip.innerHTML = '<span id="rk853CctvChipTx">연결 지연 · 다시 시도</span><button type="button" id="rk853ChipRe" aria-label="CCTV 다시 시도">↻</button><button type="button" id="rk853ChipX" aria-label="안내 닫기">✕</button>';
      /* 1열 타일을 덮지 않게 그리드 «위» 얇은 줄(흐름 배치)로 넣는다 */
      var bar0 = id('rk853CctvBar'), grid0 = id('cctvGrid');
      if (bar0 && bar0.nextSibling) host.insertBefore(chip, bar0.nextSibling);
      else if (grid0) host.insertBefore(chip, grid0);
      else host.appendChild(chip);
      chip.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target : null; if (!t) return;
        e.preventDefault(); e.stopPropagation();
        if (t.closest('#rk853ChipX')) { S.cctv.chipClosed = true; chip.hidden = true; return; }
        if (t.closest('#rk853ChipRe')) { cctvRetryAll(); }
      });
    }
    S.cctv.bar = true;
  }
  function cctvBarAct(k) {
    if (k === 'hw' || k === 'rd') {
      if (viewNow() !== 'cctv') { try { window.__talk.openView('cctv'); } catch (e) {} }
      setTimeout(function () { var b = q('[data-rk847-tab="' + k + '"]'); if (b) { try { b.click(); } catch (e) {} } S.cctv.tab = k; }, 60);
      log('CctvTab', { tab: k, at: now() });
      return;
    }
    if (k === 'live') { try { if (window.rkCctvOpen) window.rkCctvOpen({}); } catch (e0) {} log('CctvTab', { tab: 'live', at: now() }); return; }
    if (k === 'arch') {
      try { if (window.rkCctvOpen) window.rkCctvOpen({}); } catch (e1) {}
      setTimeout(function () { var a = id('cctv-tab-arch'); if (a) { try { a.click(); } catch (e2) {} } }, 700);
      log('CctvTab', { tab: 'arch', at: now() });
    }
  }
  function cctvSwipe(dir) {
    var tab = (id('cctvGrid') && id('cctvGrid').getAttribute('data-rk847-tab')) || S.cctv.tab || 'hw';
    S.cctv.swipes++; log('CctvSwipe', { dir: dir, tab: tab, n: S.cctv.swipes, at: now() });
    if (dir > 0) {
      if (tab === 'hw') cctvBarAct('rd');
      else cctvBarAct('arch');   /* 국도 → 녹화 검색 */
    } else {
      if (tab === 'rd') cctvBarAct('hw');
      else cctvBarAct('live');   /* 고속도로 → 모니터 */
    }
  }
  function cctvCardRelease(card) {
    if (!card || !card.isConnected) return;
    var it = card._rk847It || {};
    var v = q('video', card), im = q('img', card);
    if (v) {
      if (it.kind === 'hls' && window.Hls && window.Hls.isSupported()) {
        if (!card._rk847Hls) {
          try { var h = new window.Hls({ capLevelToPlayerSize: true }); h.loadSource(it.stream); h.attachMedia(v); card._rk847Hls = h; }
          catch (e0) { try { v.src = it.stream; } catch (e1) {} }
        }
      } else {
        var s = v.getAttribute('data-rk853-src') || it.stream;
        if (s && v.getAttribute('src') !== s) { try { v.src = s; } catch (e2) {} }
      }
      try { v.load(); } catch (e3) {}
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e4) {}
    }
    if (im) { var si = im.getAttribute('data-rk853-src') || it.stream; if (si && im.getAttribute('src') !== si) im.setAttribute('src', si); }
    card.classList.remove('rk853-wait');
    card.setAttribute('data-rk853-released', '1');
    S.cctv.released++;
  }
  function cctvCardScan(card) {
    if (!card || card.__rk853) return;
    card.__rk853 = 1;
    var seq = ++S.cctv.seq; card.setAttribute('data-rk853-seq', String(seq));
    if (!q('.rk853-radar', card)) { var r = document.createElement('span'); r.className = 'rk853-radar'; r.setAttribute('aria-hidden', 'true'); (q('.tr-cctv-media', card) || card).appendChild(r); }
    /* 순차 로딩 — 처음엔 보류(대기) */
    card.classList.add('rk853-wait');
    var v = q('video', card), im = q('img', card);
    if (v) {
      try { if (card._rk847Hls) { try { card._rk847Hls.destroy(); } catch (e0) {} card._rk847Hls = null; } } catch (e1) {}
      var src = v.getAttribute('src');
      if (src) { v.setAttribute('data-rk853-src', src); v.removeAttribute('src'); try { v.load(); } catch (e2) {} }
      try { v.pause(); } catch (e3) {}
    }
    if (im) { var s2 = im.getAttribute('src'); if (s2) { im.setAttribute('data-rk853-src', s2); im.removeAttribute('src'); } }
    S.cctv.queue.push(card);
    S.cctv.timers[seq] = setTimeout(function () { cctvCardTimeout(card); }, 8000);
    /* 지연 타일 탭 = 재시도 */
    card.addEventListener('click', function (e) {
      if (!card.classList.contains('rk853-timeout')) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      cctvCardRetry(card);
    }, true);
  }
  function cctvCardTimeout(card) {
    if (!card || !card.isConnected) return;
    if (card.classList.contains('is-ready') || card.classList.contains('is-dead')) return;
    card.classList.add('rk853-timeout');
    var lx = q('.tr-cctv-loadtx', card); if (lx) lx.textContent = '연결 지연 · 탭해서 재시도';
    S.cctv.timeouts++;
    log('CctvTimeout', { n: S.cctv.timeouts, at: now() });
    cctvChipSync();
  }
  function cctvCardRetry(card) {
    card.classList.remove('rk853-timeout');
    var lx = q('.tr-cctv-loadtx', card); if (lx) lx.textContent = '불러오는 중...';
    try { if (card._rk847Hls) { card._rk847Hls.destroy(); card._rk847Hls = null; } } catch (e0) {}
    cctvCardRelease(card);
    var seq = card.getAttribute('data-rk853-seq');
    clearTimeout(S.cctv.timers[seq]);
    S.cctv.timers[seq] = setTimeout(function () { cctvCardTimeout(card); }, 8000);
    log('CctvRetry', { seq: seq, at: now() });
  }
  function cctvRetryAll() {
    qa('#cctvGrid .tr-cctv-card').forEach(function (c) { if (c.classList.contains('rk853-timeout') || c.classList.contains('rk853-wait')) cctvCardRetry(c); });
    var rf = id('cctvRefresh'); if (rf) { try { rf.click(); } catch (e0) {} }
  }
  function cctvChipSync() {
    var chip = id('rk853CctvChip'); if (!chip) return;
    var anyDelay = qa('#cctvGrid .tr-cctv-card.rk853-timeout').length > 0;
    var lb = q('.tr-view-cctv .rk829-locbar');
    var lbDelay = !!(lb && !lb.hidden && /늦게|지연/.test(txt(lb)));
    var show = (anyDelay || lbDelay) && !S.cctv.chipClosed;
    if (chip.hidden === show) chip.hidden = !show;
    if (show !== S.cctv.chipShown) { S.cctv.chipShown = show; log('Chip', { show: show, anyDelay: anyDelay, lbDelay: lbDelay, at: now() }); }
  }
  function cctvTick() {
    if (viewNow() !== 'cctv') { S.cctv.bar = false; return; }
    cctvBarBuild();
    var grid = id('cctvGrid'); if (!grid) return;
    if (!grid.__rk853Obs) {
      grid.__rk853Obs = 1;
      try { new MutationObserver(function () { try { qa('.tr-cctv-card', grid).forEach(cctvCardScan); } catch (e0) {} }).observe(grid, { childList: true }); } catch (e1) {}
    }
    qa('.tr-cctv-card', grid).forEach(cctvCardScan);
    /* 끝난 카드 타이머 정리 — 대기(rk853-wait) 중인 카드는 순차 로딩 큐가 풀어 줄 때까지 건드리지 않는다 */
    qa('#cctvGrid .tr-cctv-card.is-ready').forEach(function (c) {
      var seq = c.getAttribute('data-rk853-seq');
      if (seq && S.cctv.timers[seq]) { clearTimeout(S.cctv.timers[seq]); S.cctv.timers[seq] = 0; }
      if (c.classList.contains('rk853-timeout')) c.classList.remove('rk853-timeout');
    });
    /* 3개씩 순차 로딩 */
    S.cctv.queue = S.cctv.queue.filter(function (c) { return c && c.isConnected && c.classList.contains('rk853-wait'); });
    if (S.cctv.queue.length && now() - S.cctv.lastRelease >= S.cctv.batchMs) {
      S.cctv.lastRelease = now();
      var n = 0;
      while (S.cctv.queue.length && n < S.cctv.batch) { var c = S.cctv.queue.shift(); if (c && c.isConnected) { cctvCardRelease(c); n++; } }
    }
    /* 4버튼 활성 */
    var tab = grid.getAttribute('data-rk847-tab') || S.cctv.tab;
    qa('#rk853CctvBar [data-rk853-cb]').forEach(function (b) {
      var k = b.getAttribute('data-rk853-cb');
      var on = (k === tab);
      if (b.classList.contains('is-on') !== on) b.classList.toggle('is-on', on);
      if (k === 'arch') { var t = '녹화 0'; if (b.textContent !== t) b.textContent = t; }
    });
    cctvChipSync();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [3] 전국 CCTV(모니터 · #cctv-sheet) — 4버튼 1줄
     ══════════════════════════════════════════════════════════════════════════ */
  function roomTick() {
    var sh = id('cctv-sheet'); if (!sh || !vis(sh)) return;
    var live = id('cctv-tab-live'); if (!live || !live.parentNode) return;
    var host = live.parentNode;
    if (!id('rk853CctvHw')) {
      var hw = document.createElement('button'); hw.type = 'button'; hw.id = 'rk853CctvHw'; hw.className = 'cctv-tab rk853-ctab'; hw.textContent = '고속도로';
      var rd = document.createElement('button'); rd.type = 'button'; rd.id = 'rk853CctvRd'; rd.className = 'cctv-tab rk853-ctab'; rd.textContent = '국도';
      host.appendChild(hw); host.appendChild(rd);
      hw.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { if (window.rkCctvClose) window.rkCctvClose(); } catch (e0) {} cctvBarAct('hw'); });
      rd.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); try { if (window.rkCctvClose) window.rkCctvClose(); } catch (e1) {} cctvBarAct('rd'); });
      S.room.tabs = true;
    }
    var arch = id('cctv-tab-arch');
    if (arch) { var t = txt(arch); if (!/녹화 0$/.test(t)) { var n = (t.match(/\d+/) || ['0'])[0]; if (arch.textContent.indexOf('0') < 0) arch.textContent = '녹화 0'; } }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [4] 바로출동 — 상단 1줄 · ③ 실시간 출동위치 · 원터치 4버튼
     ══════════════════════════════════════════════════════════════════════════ */
  var PROFILE_KEY = 'rk853_profile_v1';
  function dvProfile() {
    try { var j = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); if (j && j.phone) return j; } catch (e) {}
    return { name: '목인수', phone: '', car: '2016 링컨 MKX', plate: '' };
  }
  function dvBuildLine() {
    var gn = id('goNow'); if (!gn) return;
    /* rk-v845 가 [전국 관제] · [● 5km 관제 중] 를 #rk845GnTop 한 줄로 모아 둔다 → 그 줄을
       [일반|위성] 토글(#rk834SatGo) 바로 오른편 같은 높이에 붙여 «1줄»로 만든다 */
    var top = id('rk845GnTop');
    if (!top) { S.dv.line = false; return; }
    var tog = id('rk834SatGo');
    if (tog && vis(tog)) {
      var tr = tog.getBoundingClientRect();
      var nl = Math.round(tr.right + 5);
      S.dv.togR = [Math.round(tr.left), Math.round(tr.top), Math.round(tr.width), Math.round(tr.height)];
      if (nl > 4 && nl < 170 && top.style.getPropertyValue('left') !== nl + 'px') setImp(top, 'left', nl + 'px');
    }
    var nat = id('rk840Nation'), st = id('dvRadarStatus');
    if (st && st.hidden) st.hidden = false;
    var kids = [nat, st].filter(function (e) { return e && e.parentNode === top; });
    S.dv.line = kids.length === 2 && !!tog;
  }
  function dvBuildQuick() {
    var gn = id('goNow'); if (!gn) return;
    if (!id('rk853DvQuick')) {
      var box = document.createElement('div'); box.id = 'rk853DvQuick'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '원터치 출동 접수 — 사고 · 고장 · 배터리 · 타이어');
      box.innerHTML = '<div id="rk853DvQuickHd"><b>원터치 출동 접수</b><span id="rk853DvQuickSub">전화·차종 자동 · 1탭</span></div>'
        + '<button type="button" data-rk853-q="사고"><img class="rk914-qimg" src="assets/rekki-mascot/accident_scene.webp?v=914" alt="" draggable="false" decoding="async"><span>사고</span></button>'
        + '<button type="button" data-rk853-q="고장"><img class="rk914-qimg" src="assets/rekki-mascot/engine_repair.webp?v=914" alt="" draggable="false" decoding="async"><span>고장</span></button>'
        + '<button type="button" data-rk853-q="배터리"><img class="rk914-qimg" src="assets/rekki-mascot/svc_battery.webp?v=904" alt="" draggable="false" decoding="async"><span>배터리</span></button>'
        + '<button type="button" data-rk853-q="타이어"><img class="rk914-qimg" src="assets/rekki-mascot/tire_puncture.webp?v=904" alt="" draggable="false" decoding="async"><span>타이어</span></button>';
      gn.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk853-q]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        dvQuickGo(b.getAttribute('data-rk853-q'));
      });
    }
    S.dv.quick = true;
  }
  function dvQuickGo(type) {
    var p = dvProfile();
    var phone = id('gnPhone'), car = id('gnCar');
    if (phone && !phone.value) { phone.value = p.phone || ''; }
    if (car && !car.value) { car.value = ((p.car || '') + (p.plate ? ' · ' + p.plate : '')).trim(); }
    qa('#rk853DvQuick [data-rk853-q]').forEach(function (b) { b.classList.toggle('rk853-q-on', b.getAttribute('data-rk853-q') === type); });
    var sub = id('rk853DvQuickSub'); if (sub) sub.textContent = type + ' 접수 준비';
    var hook = { ver: V, type: type, name: p.name, phone: p.phone, car: p.car, plate: p.plate || '', lat: null, lng: null, at: now(), sent: false, channel: 'sheet-2mode' };
    try { var mp = talkState().mapPos; if (mp && isFinite(mp.lat)) { hook.lat = Number(mp.lat); hook.lng = Number(mp.lng); } } catch (e1) {}
    try {
      if (navigator.geolocation) navigator.geolocation.getCurrentPosition(function (pos) {
        if (pos && pos.coords) { hook.lat = pos.coords.latitude; hook.lng = pos.coords.longitude; window.__rk853DispatchHook = hook; }
      }, function () {}, { timeout: 4000, maximumAge: 30000 });
    } catch (e2) {}
    S.dv.last = { type: type, at: now() }; S.dv.hook = hook; window.__rk853DispatchHook = hook;
    /* v859 — 사장님 지시(#187161): 4버튼 탭 → «[개인 (비회원)] · [등록 고객]» 2모드 전체화면 접수 시트 */
    try { window.__rk859QuickTap = { type: type, at: Date.now() }; } catch (e3) {}
    try { if (window.__rk815tOpenSheet) { window.__rk815tOpenSheet(type); log('QuickDispatchSheet', { type: type }); return; } } catch (e4) {}
    toast(type + ' 접수 준비 — 실시간 출동위치 관제로 연결했어요');
  }
  function dvTick() {
    var gn = id('goNow');
    if (!gn || gn.hidden) { S.dv.line = false; S.dv.quick = false; if (H.getAttribute('data-rk853-dv')) H.removeAttribute('data-rk853-dv'); return; }
    dvBuildLine(); dvBuildQuick();
    if (H.getAttribute('data-rk853-dv') !== '1') H.setAttribute('data-rk853-dv', '1');
    var s3 = q('#dvSteps [data-dvstep="3"]');
    if (s3) {
      var sp = q('span', s3) || s3;
      var t = txt(sp);
      if (/실시간 관제/.test(t)) { sp.textContent = t.replace('실시간 관제', '실시간 출동위치'); S.dv.step3 = true; log('Step3', { text: sp.textContent, at: now() }); }
      else if (/실시간 출동위치/.test(t)) { S.dv.step3 = true; }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [5] 표준요금 계산서 → 피견인차 → 견인일자 자동 입력 + 즉시 수정 커서
     ══════════════════════════════════════════════════════════════════════════ */
  function feeTick() {
    var d = id('r819OwnDate');
    if (!d) { S.fee.autoOpened = false; return; }
    if (S.fee.touched && d.getAttribute('data-rk853-touched') !== '1') d.setAttribute('data-rk853-touched', '1');
    var open = vis(d);
    if (!open) {
      /* 피견인차 접힘 → 계산서 화면이면 한 번 자동으로 펼쳐 견인일자에 바로 닿게 */
      var big = q('.r819-big[data-r819big="own"]');
      if (big && !S.fee.autoOpened) {
        var bb = q('.bb', big);
        if (bb && !vis(bb)) { S.fee.autoOpened = true; var bh = q('.bh', big); if (bh) { try { bh.click(); } catch (e0) {} } }
      }
      return;
    }
    if (!d.value && d.getAttribute('data-rk853-touched') !== '1' && d.getAttribute('data-rk853-filled') !== '1') {
      var v = stampNow();
      d.value = v; d.setAttribute('data-rk853-filled', '1'); d.classList.add('rk853-autofill');
      S.fee.fills++; S.fee.value = v;
      try { d.focus(); try { d.setSelectionRange(v.length, v.length); } catch (e1) {} S.fee.focused = (document.activeElement === d); } catch (e2) {}
      log('TowDate', { value: v, fills: S.fee.fills, at: now() });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [6] 구난동의서 — 하단 말하기 바 좌우 대칭
     ══════════════════════════════════════════════════════════════════════════ */
  function consentTick() {
    var t = id('rk827Talk'); if (!t) return;
    var ds = !!q('.r819-big[data-r819big="own"]') || viewNow() === 'docset';
    var on = t.classList.contains('is-open') && ds;
    if (t.classList.contains('rk853-dsbar') !== on) t.classList.toggle('rk853-dsbar', on);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [7] 유튜브 반반 가드 · 로딩 6초 지연 안내
     ══════════════════════════════════════════════════════════════════════════ */
  function ytTick() {
    var banban = H.getAttribute('data-rk848-yt') === 'banban';
    var wrap = id('ytPlayerWrap');
    if (banban && wrap) {
      if (wrap.style.getPropertyValue('width') !== '100%') { setImp(wrap, 'width', '100%'); setImp(wrap, 'max-width', '100%'); setImp(wrap, 'left', '0'); setImp(wrap, 'right', '0'); setImp(wrap, 'margin-left', '0'); setImp(wrap, 'margin-right', '0'); S.yt.widthFixN++; }
      qa('iframe', wrap).forEach(function (f) {
        if (f.style.getPropertyValue('width') !== '100%') { setImp(f, 'width', '100%'); setImp(f, 'max-width', '100%'); setImp(f, 'left', '0'); setImp(f, 'right', '0'); setImp(f, 'margin-left', '0'); setImp(f, 'margin-right', '0'); }
      });
      qa('.rk852-panefb', wrap).forEach(function (fb) {
        if (fb.style.getPropertyValue('width') !== '100%') { setImp(fb, 'width', '100%'); setImp(fb, 'left', '0'); setImp(fb, 'right', '0'); setImp(fb, 'margin-left', '0'); setImp(fb, 'margin-right', '0'); }
      });
      var app = id('appPane');
      if (app) { setImp(app, 'display', 'flex'); setImp(app, 'visibility', 'visible'); setImp(app, 'opacity', '1'); S.yt.banbanFixN++; }
    }
    /* 로딩(영상을 찾는 중입니다…) 6초 초과 → 연결 지연 · 다시 시도 */
    var al = id('appLoading');
    var loadOn = !!(al && !al.hidden && !al.classList.contains('out'));
    if (loadOn) {
      if (!S.yt.loadSince) S.yt.loadSince = now();
      var ms = now() - S.yt.loadSince;
      var delayed = ms > 6000;
      if (delayed !== S.yt.delayed) { S.yt.delayed = delayed; al.classList.toggle('rk853-load-delay', delayed); log('YtLoad', { ms: ms, delayed: delayed, at: now() }); }
      if (delayed) {
        var card = q('#appLoading .tr-load-card');
        if (card && !id('rk853LoadDelay')) { var dl = document.createElement('b'); dl.id = 'rk853LoadDelay'; dl.setAttribute('role', 'status'); dl.textContent = '연결 지연 · 다시 시도'; card.appendChild(dl); }
      }
    } else if (S.yt.loadSince) { S.yt.loadSince = 0; S.yt.delayed = false; if (al) al.classList.remove('rk853-load-delay'); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [8] «말로 다 한다» 연속 양방향 자동 재개 가드
     ══════════════════════════════════════════════════════════════════════════ */
  function voiceInit() {
    if (voiceInit._b) return; voiceInit._b = 1;
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#contBtn') : null; if (!t) return;
      var before = !!talkState().continuous;
      S.voice.clicks++;
      /* 사용자 의도: 꺼져 있을 때 눌렀으면 켜기(연속 대화), 켜져 있을 때 눌렀으면 끄기 */
      if (!before) { S.voice.wanted = true; S.voice.idle = 0; S.voice.fails = 0; S.voice.nextAt = 0; }
      else { S.voice.wanted = false; }
      setTimeout(function () { log('VoiceClick', { before: before, after: !!talkState().continuous, wanted: S.voice.wanted, at: now() }); }, 30);
    }, true);
    document.addEventListener('input', function (e) {
      var t = e.target; if (!t || t.id !== 'r819OwnDate') return;
      S.fee.touched = true; t.setAttribute('data-rk853-touched', '1'); t.classList.remove('rk853-autofill');
    }, true);
  }
  function voiceTick() {
    if (!S.voice.wanted) return;
    var st = talkState(), t = now();
    var cb = id('contBtn'); if (!cb) return;
    /* v942 — 만능 카메라 전체 화면 동안에는 «말로 다 한다»를 건드리지 않는다.
       (전에는 카메라를 보는 동안 듣기가 멈춰 2.8초 뒤 「무음」으로 오인해 #contBtn 을 눌러 연속 대화를 꺼 버렸다
        → 음성방이 닫혀 카메라를 닫으면 음성방으로 돌아가지 못했음. 닫으면 카메라 close 가 resumeCont 로 이어 듣는다) */
    try { var _ct942v = id('ctCam'); if (_ct942v && !_ct942v.hidden && _ct942v.getAttribute('data-mode') === 'full') { S.voice.idle = 0; return; } } catch (eCam942v) {}
    if (!st.continuous) {
      if (t < (S.voice.nextAt || 0)) return;           /* 시도 직후·실패 백오프 */
      S.voice.nextAt = t + 800;
      S.voice.resumes++;
      log('VoiceResume', { n: S.voice.resumes, fails: S.voice.fails || 0, at: t });
      try { cb.click(); } catch (e) {}
      setTimeout(function () {
        if (S.voice.wanted && talkState().continuous) { S.voice.sawOn = now(); }
        else if (S.voice.wanted) {
          S.voice.fails = Math.min(5, (S.voice.fails || 0) + 1);
          S.voice.nextAt = now() + Math.min(15000, 900 * Math.pow(2, S.voice.fails));
          log('VoiceBackoff', { fails: S.voice.fails, at: now() });
        }
      }, 500);
      return;
    }
    if (S.voice.sawOn && t - S.voice.sawOn > 1200) { S.voice.fails = 0; S.voice.nextAt = 0; }
    var idle = !st.rec && !st.speaking && !st.thinking && !st.busy;
    if (idle) {
      S.voice.idle += 400;
      if (S.voice.idle > 2800 && t >= (S.voice.nextAt || 0)) {
        S.voice.idle = 0; S.voice.nudges++; S.voice.nextAt = t + 3000;
        log('VoiceNudge', { n: S.voice.nudges, at: t });
        try { cb.click(); } catch (e0) {}
        setTimeout(function () { if (S.voice.wanted) { try { cb.click(); } catch (e1) {} } }, 220);
      }
    } else S.voice.idle = 0;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { micGuard(); } catch (e0) { log('Err0', String(e0)); }
    try { camTick(); } catch (e1) { log('Err1', String(e1)); }
    try { cctvTick(); } catch (e2) { log('Err2', String(e2)); }
    try { roomTick(); } catch (e3) { log('Err3', String(e3)); }
    try { dvTick(); } catch (e4) { log('Err4', String(e4)); }
    try { feeTick(); } catch (e5) { log('Err5', String(e5)); }
    try { consentTick(); } catch (e6) { log('Err6', String(e6)); }
    try { ytTick(); } catch (e7) { log('Err7', String(e7)); }
    try { voiceTick(); } catch (e8) { log('Err8', String(e8)); }
  }
  window.__rk853 = {
    ver: V,
    tick: tick,
    state: function () {
      return { ver: V, ticks: S.ticks, micHidden: (function () { var m = id('micBtn'); if (!m) return true; return getComputedStyle(m).display === 'none'; })(),
        contLabel: (function () { try { var cl = id('contLabel'); if (!cl) return ''; return String(getComputedStyle(cl, '::after').content || '').replace(/^"|"$/g, ''); } catch (e) { return ''; } })(), view: viewNow(), log: S.log };
    },
    camera: function () {
      var ct = camEl(), panel = ensureAnaPanel(), tab = id('rk853AnaTab'), bar = id('rk844Bar'), top = id('ctCamTop');
      var cs = function (e) { return e ? getComputedStyle(e) : null; };
      var modeTabs = qa('#rk853ModeTabs [data-rk853-cam]').map(function (b) { return { k: b.getAttribute('data-rk853-cam'), on: b.classList.contains('is-on'), tx: txt(b) }; });
      var moreIds = qa('#rk844More .rk844-mbtn').filter(function (b) { return vis(b); }).map(function (b) { return b.id; });
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var v = id('ctCamVideo');
      return {
        open: camIsOpen(), modeTabs: modeTabs, moreIds: moreIds,
        crumbHidden: !vis(id('rkOCrumb')) && !vis(id('ctCamPurpose')),
        topBg: cs(top) ? cs(top).backgroundColor : '', topH: top ? Math.round(top.getBoundingClientRect().height) : 0,
        barBg: cs(bar) ? cs(bar).backgroundColor : '', barBlur: cs(bar) ? (cs(bar).backdropFilter || cs(bar).webkitBackdropFilter || '') : '',
        backTx: txt(id('ctCamBack')),
        flashR: R(id('ctCamFlash')), flashTxHidden: !vis(id('ctCamFlashTx')), zoomR: R(id('rk846ZoomNum')),
        videoR: R(v), videoFit: cs(v) ? cs(v).objectFit : '', videoLeft: v ? Math.round(v.getBoundingClientRect().left) : null,
        anaTab: !!tab, anaOpen: S.cam.anaOpen, anaAutoN: S.cam.anaAuto, anaPanelCls: panel ? panel.className : '', anaPanelR: R(panel),
        reAna: !!id('rk853ReAna'),
        shots: S.cam.shots, autoN: S.cam.autoN, autoBusy: S.cam.autoBusy, saveLabel: txt(id('ctCamSaveTx')),
        memoBack: !!id('rk853MemoBack'), memoTx: txt(id('rk847MemoDone')),
        lum: S.cam.lum, autoFlashOn: S.cam.autoFlashOn, flashN: S.cam.flashN,
        reAnaN: S.cam.reAna, mode: S.cam.mode, docAuto: (function () { try { return window.__talkCam.getDocAuto ? window.__talkCam.getDocAuto() : null; } catch (e) { return null; } })()
      };
    },
    cameraMode: camSetMode,
    cameraAna: camToggleAna,
    cctv: function () {
      var grid = id('cctvGrid');
      var cards = qa('#cctvGrid .tr-cctv-card');
      var bar = qa('#rk853CctvBar [data-rk853-cb]').map(function (b) { return { k: b.getAttribute('data-rk853-cb'), tx: txt(b), on: b.classList.contains('is-on') }; });
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return {
        view: viewNow(), n: cards.length, bar: bar, barR: R(id('rk853CctvBar')), gridR: R(grid),
        released: cards.filter(function (c) { return c.classList.contains('rk853-wait') === false && c.getAttribute('data-rk853-released') === '1'; }).length,
        waiting: cards.filter(function (c) { return c.classList.contains('rk853-wait'); }).length,
        ready: cards.filter(function (c) { return c.classList.contains('is-ready'); }).length,
        radar: qa('#cctvGrid .rk853-radar').length, radarVisible: qa('#cctvGrid .rk853-radar').filter(vis).length,
        timeout: cards.filter(function (c) { return c.classList.contains('rk853-timeout'); }).length,
        timeouts: S.cctv.timeouts, batch: S.cctv.batch, batchMs: S.cctv.batchMs,
        chipShown: (id('rk853CctvChip') && !id('rk853CctvChip').hidden), chipClosed: S.cctv.chipClosed,
        yellowHidden: (function () { var lb = q('.tr-view-cctv .rk829-locbar'); return !lb || !vis(lb); })(),
        headHidden: (function () { var h = q('.tr-view-cctv .tr-view-head'); return !h || !vis(h); })(),
        capBg: (function () { var c = q('#cctvGrid .tr-cctv-cap'); return c ? getComputedStyle(c).backgroundColor : ''; })(),
        actBg: (function () { var c = q('#cctvGrid .rk847-act button'); return c ? getComputedStyle(c).backgroundColor : ''; })(),
        swipes: S.cctv.swipes, tab: grid ? grid.getAttribute('data-rk847-tab') : '', gridL: grid ? Math.round(grid.getBoundingClientRect().left) : null, gridR2: grid ? Math.round(grid.getBoundingClientRect().right) : null,
        iw: innerWidth
      };
    },
    cctvSetBatch: function (n, ms) { S.cctv.batch = Math.max(1, Number(n) || 3); if (ms) S.cctv.batchMs = Number(ms); return S.cctv.batch; },
    cctvSwipe: cctvSwipe,
    room: function () {
      var hw = id('rk853CctvHw'), rd = id('rk853CctvRd'), lv = id('cctv-tab-live'), ar = id('cctv-tab-arch');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return { hw: !!hw, rd: !!rd, live: R(lv), arch: R(ar), hwR: R(hw), rdR: R(rd), sameRow: (lv && hw) ? Math.abs(lv.getBoundingClientRect().top - hw.getBoundingClientRect().top) < 3 : false };
    },
    dispatch: function () {
      var gn = id('goNow'); var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var line = id('rk845GnTop');
      var lc = line ? Array.prototype.slice.call(line.children).filter(function (e) { return e.id !== 'rk816fInboxBtn'; }).map(function (e) { return { tx: txt(e).slice(0, 20), r: R(e), bd: getComputedStyle(e).borderTopColor, bdW: getComputedStyle(e).borderTopWidth }; }) : [];
      var q4 = qa('#rk853DvQuick [data-rk853-q]').map(function (b) { return { t: b.getAttribute('data-rk853-q'), r: R(b), on: b.classList.contains('rk853-q-on') }; });
      var bd = function (e) { return e ? { c: getComputedStyle(e).borderTopColor, w: getComputedStyle(e).borderTopWidth, r: R(e) } : null; };
      return {
        open: !!(gn && !gn.hidden), line: S.dv.line, lineR: R(line), lineKids: lc, togR: S.dv.togR || null,
        sameRow: (function () { var rs = (S.dv.togR ? [S.dv.togR] : []).concat(lc.map(function (k) { return k.r; })); if (rs.length < 3) return false; return Math.max.apply(null, rs.map(function (k) { return k[1]; })) - Math.min.apply(null, rs.map(function (k) { return k[1]; })) < 6; })(),
        step3: txt(q('#dvSteps [data-dvstep="3"]')), stepsR: R(id('dvSteps')),
        friend: bd(id('rk830GnFriend')), share: bd(id('rk830GnShare')), nav: bd(id('dvNavBtn')),
        quick: q4, hook: window.__rk853DispatchHook || null, inboxHidden: (function () { var b = id('rk816fInboxBtn'); return !b || !vis(b); })()
      };
    },
    dispatchQuick: dvQuickGo,
    fee: function () {
      var d = id('r819OwnDate');
      return { exists: !!d, visible: vis(d), value: d ? d.value : '', fills: S.fee.fills, focused: !!(d && document.activeElement === d), autofill: !!(d && d.classList.contains('rk853-autofill')), touched: S.fee.touched, autoOpened: S.fee.autoOpened };
    },
    consent: function () {
      var t = id('rk827Talk'), p = q('#rk827Talk .rk827-talk-panel');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return { open: !!(t && t.classList.contains('is-open')), dsbar: !!(t && t.classList.contains('rk853-dsbar')), panelR: R(p), iw: innerWidth };
    },
    yt: function () {
      var wrap = id('ytPlayerWrap'), app = id('appPane'), al = id('appLoading');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var fr = wrap ? q('iframe', wrap) : null;
      return { mode: H.getAttribute('data-rk848-yt'), wrapR: R(wrap), appR: R(app), appDisp: app ? getComputedStyle(app).display : '', iframeR: R(fr),
        frameR: fr ? (function () { try { return fr.contentWindow ? null : null; } catch (e) { return null; } })() : null,
        loadOn: !!(al && !al.hidden && !al.classList.contains('out')), loadMs: S.yt.loadSince ? now() - S.yt.loadSince : 0, delayed: S.yt.delayed, loadTitle: (S.yt.delayed && vis(id('rk853LoadDelay'))) ? txt(id('rk853LoadDelay')) : txt(id('loadTitle')),
        widthFixN: S.yt.widthFixN, banbanFixN: S.yt.banbanFixN };
    },
    voice: function () {
      var st = talkState();
      return { wanted: S.voice.wanted, continuous: !!st.continuous, rec: !!st.rec, speaking: !!st.speaking, thinking: !!st.thinking, busy: !!st.busy, resumes: S.voice.resumes, nudges: S.voice.nudges, clicks: S.voice.clicks, fails: S.voice.fails || 0, backoff: Math.max(0, (S.voice.nextAt || 0) - now()) };
    },
    voiceSetWanted: function (v) { S.voice.wanted = !!v; if (!v) { S.voice.idle = 0; S.voice.nextAt = 0; S.voice.fails = 0; } return S.voice.wanted; }
  };

  voiceInit();
  tick();
  try { setInterval(tick, 400); } catch (e) {}
  try {
    var mo = new MutationObserver(function () { /* 다음 tick 에서 반영 (과부하 방지) */ });
    mo.observe(document.body || H, { childList: true, subtree: true });
  } catch (e2) {}
})();
