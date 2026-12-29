/*! rk-cam112.js — 📸 112번 만능 카메라 «원핸드 촬영 UI + 음성 초고속 1단계 기본 모드» (로컬 미리보기 전용 · 커밋·푸시·배포 전용 아님)
    · 하단 4버튼 탭 줄 제거 → [좌하단 둥근 사각 갤러리] · [중앙 원형 셔터] · [우측 동영상] · [셔터 위 메뉴 =] · [셔터 바로 위 레키 원형 파동 링]
    · 중앙 셔터: 탭 = 사진 촬영(흰/파랑) / 오른쪽으로 슬라이드(→ 동영상) = 동영상 녹화(빨간 셔터 + 시간/정지) / 우측 [동영상] 보조 버튼 직접 탭도 같은 전환
    · 좌하단 갤러리 칩 = border-radius 12px 둥근 사각(중앙 원형 셔터와 모양 대비) — 기존 #rk860zGal 재배치
    · 레키(rk-camrekki-v884 자산 그대로): 평소엔 잔잔한 대기 링, [음성] ON 이면 셔터 바로 위 중앙에서 파동 링 · 탭 = 음성 ON/OFF
    · 음성 1단계 기본 모드(0.05초 로컬 직행 · 서버 왕복 0):
        ① 카메라가 닫혀 있을 때  "사진 좀 찍어 봐" · "사진 찍어" · "카메라 열어" · "카메라 켜" · "비춰 봐" · "찍어"
           → 즉시 만능 카메라 오픈(+ 계속 말로 자동 ON) · 멘트는 짧게 "바로 열었어요!"
        ② 카메라가 이미 열려 있을 때  "찍어" · "촬영" · "찰칵"
           → 안내 멘트 없이 즉시 셔터 클릭(사진 촬영) · 중복 발화 방지
        ③ "닫아" · "창 닫아" · "분석창 닫아" · "그만"
           → 분석결과 시트 → 메뉴 → 기타 분석 패널 → 만능 카메라 순으로 0ms 즉시 닫기
        ④ STT 오인식 "분석 좀 받" 계열 → 안전 안내
      2단계 연동 포인트: rk-command-router-v848.js parseCameraCommand(짧은 멘트) · /api/intent (복합 명령)
      3단계 연동 포인트: /api/vision 판독(분석결과 시트) · AI 대화 — 고속엔진 실패/소진/타임아웃 시 talk-mode 의 applyLocalOnly 로 즉시 1단계 폴백(기존 경로 유지)
    검증 API: window.__rkCam112 = { version, state(), fastVoice(text), runFast(fv,text), camCont(text), closeTop(), enterVideo(), exitVideo(), toggleRec() } */
(function () {
  'use strict';
  if (window.__rkCam112 && window.__rkCam112.version === '112') return;
  var VER = '112';
  var H = document.documentElement;
  var S = {
    built: 0, ticks: 0, mode: 'photo', rec: false,
    swipes: 0, videoTaps: 0, rekkiTaps: 0, recToggles: 0,
    suppressClick: 0, lastDup: null, dedupes: 0,
    log: [], toasts: 0, fastCount: 0, fastLast: null, misheard: 0,
    rekkiBound: false, shutterBound: false
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function perf() { try { return (window.performance && performance.now) ? performance.now() : now(); } catch (e) { return now(); } }
  function log(k, v) {
    try { S.log.push({ k: k, v: v || null, at: now() }); if (S.log.length > 60) S.log.shift(); window.__rkCam112Log = S.log; } catch (e) {}
  }
  function vpVis(el) {
    if (!el) return false;
    try {
      if (el.hidden) return false;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    } catch (e) { return false; }
  }

  /* ── 상태 읽기 ─────────────────────────────────────────────────────────── */
  function camOpen() {
    try { return !!(window.__talkCam && typeof window.__talkCam.isOpen === 'function' && window.__talkCam.isOpen()); } catch (e) { return false; }
  }
  function sheetOpen() {
    var s = id('rk860zSheet');
    return !!(s && !s.hidden && s.classList && s.classList.contains('is-open'));
  }
  function menuOpen() {
    var m = id('rk860zMenu');
    return !!(m && !m.hidden);
  }
  function anaOpen() {
    var a = id('ctCamAnaPanel');
    return vpVis(a);
  }
  function rk817() { try { return window.__rk817b || null; } catch (e) { return null; } }
  function curMode() {
    try { var c = rk817(); if (c && typeof c.camState === 'function') return c.camState().mode === 'video' ? 'video' : 'photo'; } catch (e) {}
    return S.mode === 'video' ? 'video' : 'photo';
  }
  function isRec() {
    try { var c = rk817(); if (c && typeof c.camState === 'function') return !!c.camState().rec; } catch (e) {}
    return !!S.rec;
  }
  function voiceOn() {
    try { return !!(window.__talkCam && typeof window.__talkCam.getCont === 'function' && window.__talkCam.getCont()); } catch (e) { return false; }
  }

  /* ── 토스트(#ctCamToast — cam112.css 가 다시 표시) ───────────────────────── */
  function toast(msg) {
    try {
      var el = id('ctCamToast');
      if (!el) return;
      el.textContent = String(msg || '');
      el.classList.add('is-on');
      S.toasts++;
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, 2000);
    } catch (e) {}
  }

  /* ── 영상 모드 (rk817b MediaRecorder 엔진 재사용 · UI 만 112번) ─────────── */
  function enterVideo(startRec) {
    var c = rk817();
    try { if (c && typeof c.camTab === 'function') c.camTab('video'); } catch (e0) {}
    S.videoTaps++;
    sync();
    if (startRec) {
      setTimeout(function () {
        if (!camOpen()) return;
        if (!isRec()) {
          try { if (c && typeof c.startRec === 'function') c.startRec(); } catch (e1) {}
        }
        sync();
      }, 30);
    }
    log('video-enter', { startRec: !!startRec });
    return true;
  }
  function exitVideo() {
    var c = rk817();
    try { if (c && isRec()) c.stopRec(true); } catch (e0) {}
    try { if (c && typeof c.camTab === 'function') c.camTab('photo'); } catch (e1) {}
    sync();
    log('video-exit', null);
    return true;
  }
  function stopRec(silent) {
    var c = rk817();
    try { if (c && typeof c.stopRec === 'function') c.stopRec(!!silent); } catch (e0) {}
    sync();
  }
  function toggleRec() {
    S.recToggles++;
    if (isRec()) stopRec(false); else { try { var c = rk817(); if (c && typeof c.startRec === 'function') c.startRec(); } catch (e0) {} }
    sync();
    return isRec();
  }

  /* ── #217822 · #217833 — 112번 카메라 화면 미니멀 라인 SVG 아이콘 (v883 계열 · stroke 1.8 · currentColor) ── */
  function svgIco(path, cls, vb) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + path + '</svg>';
  }
  var ICON_PATHS = {
    gal:   '<rect x="3" y="4.5" width="18" height="15" rx="3.5"/><circle cx="8.2" cy="9.4" r="1.5"/><path d="M4.6 17.2l4.3-4.3 3 3 3.4-3.4 3.9 3.9"/>',
    vid:   '<rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="M15.5 10.3l4.2-2.4a.8.8 0 011.3.7v6.8a.8.8 0 01-1.3.7l-4.2-2.4z"/>',
    photo: '<path d="M4 8.5A2.5 2.5 0 016.5 6h1.2l1.1-1.7h6.4L16.3 6h1.2A2.5 2.5 0 0120 8.5v8A2.5 2.5 0 0117.5 19h-11A2.5 2.5 0 014 16.5z"/><circle cx="12" cy="12.5" r="3.3"/>',
    menu:  '<path d="M4 7h16M4 12h16M4 17h11"/>',
    x:     '<path d="M6 6l12 12M18 6L6 18"/>',
    chev:  '<path d="M6 9l6 6 6-6"/>',
    camoff:'<path d="M3 8.5A2.5 2.5 0 015.5 6h2.2L8.5 4.5h7L16.3 6h2.2A2.5 2.5 0 0121 8.5v8A2.5 2.5 0 0118.5 19h-13A2.5 2.5 0 013 16.5z"/><path d="M4 4l16 16"/>'
  };
  var TILE_ICONS = {
    auto:      '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><circle cx="18.6" cy="17.4" r="1.2"/>',
    accident:  '<path d="M12 4.2l8.6 15.2H3.4z"/><path d="M12 9.4v4.4"/><circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none"/>',
    tow:       '<rect x="2.5" y="7" width="11.5" height="9" rx="2"/><path d="M14 10h4l2.8 3.2V16H14"/><circle cx="7" cy="17.5" r="1.7"/><circle cx="17" cy="17.5" r="1.7"/>',
    plate:     '<rect x="3" y="7" width="18" height="10" rx="2.6"/><path d="M7 12h3.5M13.5 12h3.5"/>',
    warning:   '<path d="M4.5 16.5a7.5 7.5 0 1115 0"/><path d="M12 13.2l3.4-3.4"/><circle cx="12" cy="13.4" r="1.1"/>',
    tire:      '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="2.8"/><path d="M12 3.8v5.4M12 14.8v5.4M3.8 12h5.4M14.8 12h5.4"/>',
    partprice: '<path d="M14.6 4.8a4.4 4.4 0 00-5.7 5.7L4 15.4V20h4.6l4.9-4.9a4.4 4.4 0 005.7-5.7l-2.7 2.7-2.4-2.4z"/>',
    carreg:    '<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    bizreg:    '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h4M8 13h8M8 16.5h5"/><circle cx="16" cy="8.6" r="1.3"/>',
    card:      '<rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M6.5 10h4M6.5 13.5h7M15.5 10h2"/>',
    hand:      '<path d="M4 20l4-1 10.5-10.5-3-3L5 16z"/><path d="M14 7l3 3"/>',
    bundle4:   '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
    doc:       '<path d="M6 3.5h12V20l-2-1.4L14 20l-2-1.4L10 20l-2-1.4L6 20z"/><path d="M9 8h6M9 11.5h6M9 15h4"/>',
    scan:      '<path d="M4 8.5V6a2 2 0 012-2h2.5M15.5 4H18a2 2 0 012 2v2.5M20 15.5V18a2 2 0 01-2 2h-2.5M8.5 20H6a2 2 0 01-2-2v-2.5"/><path d="M4.5 12h15"/>',
    tr:        '<circle cx="12" cy="12" r="8.3"/><path d="M3.7 12h16.6M12 3.7c2.4 2.3 3.7 5.2 3.7 8.3s-1.3 6-3.7 8.3c-2.4-2.3-3.7-5.2-3.7-8.3S9.6 6 12 3.7z"/>',
    voice:     '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v2.6"/>'
  };
  function ensureIcons112() {
    if (!id('rk860zBar')) return;
    var gal = id('rk860zGal');
    if (gal && gal.getAttribute('data-rk112-ico') !== '1') {
      gal.innerHTML = svgIco(ICON_PATHS.gal) + '<span>갤러리</span>';
      gal.setAttribute('data-rk112-ico', '1');
      gal.setAttribute('data-rkcr-icon', '1');   /* v884 컬러 스프라이트 재주입 차단 */
      S.icons = (S.icons || 0) + 1;
      log('ico-gal', null);
    }
    var vb = id('rkCam112VideoBtn');
    if (vb && vb.getAttribute('data-rk112-ico') !== '1') {
      vb.innerHTML = svgIco(ICON_PATHS.vid, 'rk112-ico-vid') + svgIco(ICON_PATHS.photo, 'rk112-ico-photo') + '<span id="rkCam112VideoTx">동영상</span>';
      vb.setAttribute('data-rk112-ico', '1');
      S.icons = (S.icons || 0) + 1;
    }
    var mb = id('rk860zMenuBtn');
    if (mb && mb.getAttribute('data-rk112-ico') !== '1') {
      mb.innerHTML = svgIco(ICON_PATHS.menu) + '<span>메뉴</span>';
      mb.setAttribute('data-rk112-ico', '1');
      mb.setAttribute('data-rkcr-icon', '1');   /* v884 컬러 스프라이트 재주입 차단 */
      S.icons = (S.icons || 0) + 1;
    }
    var cl = id('rk860zCamClose');
    if (cl && cl.getAttribute('data-rk112-ico') !== '1') {
      cl.innerHTML = svgIco(ICON_PATHS.x);
      cl.setAttribute('data-rk112-ico', '1');
      S.icons = (S.icons || 0) + 1;
    }
    var mx = id('rk860zMenuX');
    if (mx && mx.getAttribute('data-rk112-ico') !== '1') {
      mx.innerHTML = svgIco(ICON_PATHS.x);
      mx.setAttribute('data-rk112-ico', '1');
      S.icons = (S.icons || 0) + 1;
    }
    try {
      var tiles = document.querySelectorAll('#rk860zMenuGrid [data-zcode]');
      for (var i = 0; i < tiles.length; i++) {
        var code = tiles[i].getAttribute('data-zcode');
        var ic = tiles[i].querySelector('i');
        if (ic && ic.getAttribute('data-rk112-ico') !== '1') {
          ic.innerHTML = svgIco(TILE_ICONS[code] || TILE_ICONS.auto);
          ic.setAttribute('data-rk112-ico', '1');
          S.icons = (S.icons || 0) + 1;
        }
      }
      var ei = document.querySelector('#rk860zCamErr .z-err-ic');
      if (ei && ei.getAttribute('data-rk112-ico') !== '1') {
        ei.innerHTML = svgIco(ICON_PATHS.camoff);
        ei.setAttribute('data-rk112-ico', '1');
        S.icons = (S.icons || 0) + 1;
      }
    } catch (eIco) {}
  }

  /* ── #217777~#217811 — 분석결과 = 상단 우측 6:4 말풍선 + 탭 확장(100%) 토글 ── */
  function setExpanded(on) {
    var sh = id('rk860zSheet'); if (!sh) return false;
    on = !!on;
    if (sh.classList.contains('is-expanded') === on) return on;
    sh.classList.toggle('is-expanded', on);
    var ex = id('rkCam112Expand');
    if (ex) { ex.setAttribute('aria-expanded', on ? 'true' : 'false'); ex.setAttribute('aria-label', on ? '분석결과 말풍선으로 축소' : '분석결과 전체 펼치기'); }
    var bub = id('rkCam112Bubble');
    if (bub) bub.setAttribute('aria-label', on ? '분석결과 전체 카드 — 누르면 말풍선으로 축소' : '분석결과 말풍선 — 누르면 전체 펼치기');
    try { var bd = id('rk860zSheetBody'); if (bd) bd.scrollTop = 0; } catch (e0) {}
    try { window.__rkCam112Expand = { expanded: on, at: now() }; } catch (e1) {}
    log('expand', { on: on });
    return on;
  }
  function toggleExpanded() {
    var sh = id('rk860zSheet');
    return setExpanded(!(sh && sh.classList.contains('is-expanded')));
  }
  var bubDown = null;
  function bindBubble(bub) {
    if (bub.__rk112Bound) return;
    bub.__rk112Bound = 1;
    bub.addEventListener('pointerdown', function (e) { bubDown = { x: e.clientX, y: e.clientY }; }, true);
    bub.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk860zTts') || t.closest('#rkCam112Expand')) return;   /* 음성 토글·확장 버튼은 자기 일만 */
      if (bubDown && (Math.abs((e.clientX || 0) - bubDown.x) > 8 || Math.abs((e.clientY || 0) - bubDown.y) > 8)) return;  /* 스크롤 드래그는 토글 아님 */
      try { e.preventDefault(); } catch (e0) {}
      toggleExpanded();
    });
  }
  function ensureSheetBubble() {
    var sh = id('rk860zSheet'); if (!sh) return;
    if (!id('rkCam112Bubble')) {
      var hd = sh.querySelector('.z-sheet-hd'), bd = sh.querySelector('.z-sheet-body');
      if (!hd || !bd) return;
      var bub = document.createElement('div');
      bub.id = 'rkCam112Bubble';
      bub.setAttribute('role', 'group');
      bub.setAttribute('aria-label', '분석결과 말풍선 — 누르면 전체 펼치기');
      sh.insertBefore(bub, hd);
      bub.appendChild(hd); bub.appendChild(bd);
      bindBubble(bub);
      S.bubbleBuilt = (S.bubbleBuilt || 0) + 1;
    }
    var hd2 = sh.querySelector('.z-sheet-hd');
    if (hd2 && !id('rkCam112Expand')) {
      var ex = document.createElement('button');
      ex.type = 'button'; ex.id = 'rkCam112Expand';
      ex.setAttribute('aria-expanded', 'false'); ex.setAttribute('aria-label', '분석결과 전체 펼치기');
      ex.innerHTML = svgIco(ICON_PATHS.chev);
      ex.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} toggleExpanded(); }, true);
      hd2.appendChild(ex);
      S.icons = (S.icons || 0) + 1;
    }
  }

  /* ── UI 만들기/동기화 ───────────────────────────────────────────────────── */
  function ensure() {
    var bar = id('rk860zBar');
    if (!bar) return;
    var frame = id('ctCamFrame');
    if (!id('rkCam112VideoBtn')) {
      var vb = document.createElement('button');
      vb.type = 'button'; vb.id = 'rkCam112VideoBtn'; vb.setAttribute('aria-pressed', 'false');
      vb.setAttribute('aria-label', '동영상 — 눌러서 바로 녹화');
      vb.innerHTML = svgIco(ICON_PATHS.vid, 'rk112-ico-vid') + svgIco(ICON_PATHS.photo, 'rk112-ico-photo') + '<span id="rkCam112VideoTx">동영상</span>';
      vb.setAttribute('data-rk112-ico', '1');
      bar.appendChild(vb);
      vb.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        if (curMode() === 'video') exitVideo(); else enterVideo(true);
      }, true);
      S.built++;
    }
    if (frame && !id('rkCam112Rec')) {
      var rc = document.createElement('div');
      rc.id = 'rkCam112Rec'; rc.hidden = true; rc.setAttribute('role', 'status'); rc.setAttribute('aria-live', 'polite');
      rc.innerHTML = '<i aria-hidden="true"></i><span id="rkCam112RecTx"></span>';
      frame.appendChild(rc);
      S.built++;
    }
    /* 아이콘 전수 교체(#217822·#217833) + 분석결과 말풍선 래퍼(#217789·#217811) */
    ensureIcons112();
    ensureSheetBubble();
    /* 셔터 제스처 (한 번만) */
    var sh = id('rk860zShoot');
    if (sh && !sh.__rk112) { sh.__rk112 = 1; bindShutter(sh); S.shutterBound = true; }
    /* 레키 탭 = 음성 ON/OFF (한 번만) */
    var rk = id('rkCamRekki');
    if (rk && !rk.__rk112) {
      rk.__rk112 = 1;
      rk.addEventListener('click', function (e) {
        if (!camOpen()) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        S.rekkiTaps++;
        try { if (window.__talkCam && typeof window.__talkCam.toggleCont === 'function') window.__talkCam.toggleCont(); } catch (e1) {}
        sync();
        log('rekki-tap', { on: voiceOn(), n: S.rekkiTaps });
      }, true);
      S.rekkiBound = true;
    }
  }

  var drag = null;
  function bindShutter(sh) {
    sh.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
      try { sh.classList.add('is-press'); } catch (e0) {}
      try { if (sh.setPointerCapture && e.pointerId != null) sh.setPointerCapture(e.pointerId); } catch (e1) {}
    }, { passive: true });
    sh.addEventListener('pointermove', function (e) {
      if (!drag || drag.moved || (drag.id != null && e.pointerId != null && e.pointerId !== drag.id)) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (dx > 36 && dx > Math.abs(dy) * 1.15) {
        drag.moved = true;
        S.swipes++;
        /* → 동영상 : 오른쪽으로 밀면 영상 모드 + 바로 녹화 시작(빨간 셔터 · 시간) */
        if (curMode() !== 'video' || !isRec()) enterVideo(true);
        try { sh.classList.add('is-swiped'); setTimeout(function () { try { sh.classList.remove('is-swiped'); } catch (e2) {} }, 420); } catch (e3) {}
        log('slide-video', { dx: Math.round(dx), dy: Math.round(dy), n: S.swipes });
      }
    }, { passive: true });
    function endDrag(e) {
      if (!drag) return;
      if (drag.moved) { S.suppressClick = now() + 520; }
      drag = null;
      try { sh.classList.remove('is-press'); } catch (e0) {}
    }
    sh.addEventListener('pointerup', endDrag, { passive: true });
    sh.addEventListener('pointercancel', endDrag, { passive: true });
    sh.addEventListener('click', function (e) {
      if (now() < S.suppressClick) {
        try { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e0) {}
        return;
      }
      if (curMode() === 'video') {
        try { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e1) {}
        toggleRec();
        return;
      }
      /* 사진 모드 = 기존 v860z 버블 핸들러(__talkCam.shoot) 그대로 */
    }, true);
  }

  function recLabel() {
    var rec = isRec(), md = curMode();
    if (md !== 'video') return '';
    if (!rec) return '동영상 모드 · 셔터를 누르면 녹화';
    var ms = 0;
    try { var c = rk817(); if (c && c.camState) ms = c.camState().ms || 0; } catch (e) {}
    var sec = Math.max(0, Math.floor(ms / 1000));
    var mm = Math.floor(sec / 60), ss = sec % 60;
    return 'REC ' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss + ' · 셔터 누르면 정지';
  }

  function sync() {
    var open = camOpen();
    var md = open ? curMode() : 'photo';
    var rec = open && md === 'video' ? isRec() : false;
    S.mode = md; S.rec = rec;
    try { H.setAttribute('data-rk-cam112', open ? '1' : ''); } catch (e0) {}
    var ct = id('ctCam');
    if (ct) {
      ct.setAttribute('data-rk-cam112-mode', md);
      ct.setAttribute('data-rk-cam112-rec', rec ? '1' : '0');
    }
    var sh = id('rk860zShoot');
    if (sh) {
      var lb = md === 'video' ? (rec ? '녹화 정지' : '동영상 녹화 시작') : '사진 찍기 — 오른쪽으로 밀면 동영상';
      if (sh.getAttribute('aria-label') !== lb) sh.setAttribute('aria-label', lb);
    }
    var vtx = id('rkCam112VideoTx');
    if (vtx) { var t = md === 'video' ? '사진' : '동영상'; if (vtx.textContent !== t) vtx.textContent = t; }
    var vb = id('rkCam112VideoBtn');
    if (vb) {
      vb.classList.toggle('is-video', md === 'video');
      vb.setAttribute('aria-pressed', md === 'video' ? 'true' : 'false');
    }
    var rc = id('rkCam112Rec'), rtx = id('rkCam112RecTx');
    if (rc) {
      if (md === 'video' && open) {
        rc.hidden = false;
        rc.classList.toggle('is-rec', rec);
        rc.setAttribute('data-sec', rec ? String(Math.floor(((rk817() && rk817().camState().ms) || 0) / 1000)) : '0');
        var tx = recLabel();
        if (rtx && rtx.textContent !== tx) rtx.textContent = tx;
      } else if (!rc.hidden) { rc.hidden = true; }
    }
    /* 분석결과(말풍선) 열림 상태 attr + 열림/닫힘·새 결과마다 확장 상태 초기화 */
    var so = sheetOpen();
    try { if (so) H.setAttribute('data-rk-cam112-sheet', '1'); else H.removeAttribute('data-rk-cam112-sheet'); } catch (eSo) {}
    if (so) {
      var curSid = ''; try { curSid = (window.__rk860zSheet || {}).id || ''; } catch (eSid) {}
      if (curSid && curSid !== S.lastSheetId) {
        S.lastSheetId = curSid;
        var shN = id('rk860zSheet'); if (shN && shN.classList.contains('is-expanded')) setExpanded(false);
        try { var bdN = id('rk860zSheetBody'); if (bdN) bdN.scrollTop = 0; } catch (eBd) {}
      }
    }

    /* 레키 접근성 라벨 + 오버레이(분석결과·메뉴·트레이·오류) 위에서는 자동 숨김
       (v884 paint 은 음성 OFF 일 때 조기 반환해 is-hide 를 관리하지 않으므로 여기서 대기 링까지 함께 숨긴다) */
    var rk = id('rkCamRekki');
    if (rk) {
      var hideWhy = '';
      if (open) {
        if (sheetOpen()) hideWhy = 'sheet';
        else if (menuOpen()) hideWhy = 'menu';
        else if (vpVis(id('ctShotStrip'))) hideWhy = 'strip';
        else if (vpVis(id('rk860zCamErr'))) hideWhy = 'err';
        else if (anaOpen()) hideWhy = 'ana';
      }
      if (hideWhy) rk.classList.add('is-hide');
      else rk.classList.remove('is-hide');
      var al = voiceOn() ? '레키 — 음성 듣는 중 · 누르면 음성 끄기' : '레키 — 누르면 음성으로 찍기';
      if (rk.getAttribute('aria-label') !== al) rk.setAttribute('aria-label', al);
      if (rk.getAttribute('data-rk112-hide') !== hideWhy) rk.setAttribute('data-rk112-hide', hideWhy);
    }
  }

  /* ── 닫기 스택 (분석결과 → 메뉴 → 기타 분석 패널 → 만능 카메라) ─────────── */
  function topLayer() {
    if (sheetOpen()) return 'sheet';
    if (menuOpen()) return 'menu';
    if (anaOpen()) return 'ana';
    if (camOpen()) return isRec() ? 'rec' : 'cam';
    return '';
  }
  function doClose(what) {
    what = what || topLayer();
    if (what === 'sheet') { var c = id('rk860zClose'); if (c) { c.click(); return 'sheet'; } }
    if (what === 'menu') { var x = id('rk860zMenuX'); if (x) { x.click(); return 'menu'; } }
    if (what === 'ana') { try { if (window.__talkCam && window.__talkCam.hideAnaPanel) window.__talkCam.hideAnaPanel(); } catch (e0) {} return 'ana'; }
    if (what === 'rec') { stopRec(false); return 'rec'; }
    if (what === 'cam') {
      if (isRec()) stopRec(true);
      var cl = id('rk860zCamClose');
      if (cl) { cl.click(); return 'cam'; }
      try { if (window.__talkCam && window.__talkCam.close) window.__talkCam.close(); return 'cam'; } catch (e1) {}
    }
    return '';
  }
  function closeTop() { var w = doClose(topLayer()); log('close', { what: w }); return w; }

  /* ── 음성 1단계 기본 모드 (0ms 로컬 · 서버 호출 0) ─────────────────────── */
  function norm(s) {
    return String(s || '').replace(/\s+/g, '').replace(/[!！?？.。~∼…"'“”‘’]+/g, '').replace(/^(레키야|레키|렉키야|렉키),?/, '');
  }
  function isShootPhrase(t) {
    if (/(뭐|무엇|어때|어떄|분석|판독|확인|질문|얼마|왜|어디|어느|앨범|갤러리|저장|지워|삭제|초기화|음성|플래시|동영상|영상|녹화)/.test(t)) return false;
    if (/^(사진|촬영|찰칵|스냅|한컷|한장)?(좀|빨리|어서|바로|다시|한번|한번더|또)?(찍어|찍자|촬영|촬영해|찰칵|스냅|스냅해|한컷|한장)(줘|줘요|주세요|줘라|라|봐|봐라|뷰|요|해|해줘|해라)?$/.test(t)) return true;
    if (/^(한장더|한컷더|하나더|하나더찍어|더찍어|또찍어)(줘|봐|요)?$/.test(t)) return true;
    return false;
  }
  function isOpenPhrase(t) {
    if (/(닫|꺼|끄|종료|정지|멈춰|그만|지워|삭제)/.test(t)) return false;
    if (/^(카메라|사진기|캠|만능카메라|사진)(를|좀)?(열어|열어줘|열어봐|켜|켜줘|켜라|온|온해|실행|실행해|오픈|오픈해|보여|보여줘|준비)(줘|요|줘요)?$/.test(t)) return true;
    if (/^(카메라|사진기|캠)(좀)?(열어|켜|켜줘|열어줘|실행|오픈)(줘|요)?$/.test(t)) return true;
    if (/^(비춰|비춰봐|비춰줘|비춰봐라|비추|비춰요|비쳐|비쳐봐|한번비춰봐|카메라비춰|카메라비춰봐)(줘|봐|요)?$/.test(t)) return true;
    if (/^(사진|카메라|만능카메라)(를|좀|으로)?(비춰|비춰봐|비춰줘|찍어|찍어봐|찍어줘|찍자)(줘|봐|요)?$/.test(t)) return true;
    if (/^(사진|만능카메라|카메라)?(판독|분석|스캔)(해|해줘|해봐|시작|켜|열어)(줘|요)?$/.test(t)) return true;
    if (/^(만능카메라|사진판독|분석카메라)$/.test(t)) return true;
    if (/^(찍어|찍어봐|찍어줘|찍자|촬영|촬영해|찰칵)(줘|봐|요|라)?$/.test(t)) return true;
    return false;
  }
  function isClosePhrase(t) {
    if (/(닫아|닫어|닫기|닫자|닫아라|닫아봐|닫아줘|닫아요|닫어줘|닫아주세요|닫아줘요)(줘|요|주세요|줘요|주라|봐|라)?$/.test(t)) return true;
    if (/^닫/.test(t)) return true;
    if (/^(창|화면|시트|패널|결과|분석창|분석결과|저거|이거|그거|요거|그것|이것|카메라|캠|영상|동영상|시트창|창닫아|저거닫아|이거닫아)(좀|그냥|다)?(닫(아|어|아줘|아라|기|아봐|여)|꺼(줘|라|버려)?|끄기|종료(해)?|치워(줘)?|없애(줘)?)$/.test(t)) return true;
    if (t.length <= 14 && /^(창|화면|시트|패널)?(좀)?(닫아|닫아줘|닫아라|닫아봐|닫기|닫어|닫어줘|닫아주세요)/.test(t)) return true;
    if (/^(그만|그만해|그만해줘|그만둬|그만하자|중지|정지|스톱|멈춰|멈춰줘|멈춤|녹화정지|녹화그만|촬영정지|영상정지)$/.test(t)) return true;
    if (/^(꺼|꺼줘|꺼라|꺼버려|꺼줄래|끄기|종료|종료해|종료해줘|나가기|나가|돌아가기|돌아가|뒤로|뒤로가기)$/.test(t)) return true;
    return false;
  }
  function isVideoStartPhrase(t) {
    if (/(정지|그만|멈춰|중지|스톱|꺼|끄기)/.test(t)) return false;
    if (/^(동영상|영상|비디오)(모드|으로|로|전환|전환해|켜|켜줘|녹화|녹화시작|찍어|찍자|시작|해|해줘|시작해)$/.test(t)) return true;
    if (/^(녹화|녹화시작|녹화해|녹화해줘|영상찍어|영상찍자|동영상찍어|동영상찍자)$/.test(t)) return true;
    return false;
  }
  function isVideoStopPhrase(t) {
    return /^(녹화정지|녹화그만|녹화중지|영상정지|영상그만|녹화멈춰|녹화스톱|동영상정지|동영상그만)$/.test(t);
  }
  function isPhotoModePhrase(t) {
    return /^(사진모드|사진으로|사진으로전환|사진찍기로|사진모드로)$/.test(t);
  }

  function dedupe(fv, t) {
    var win = fv.act === 'close' ? 1200 : (fv.act === 'shoot' ? 450 : 800);
    /* 같은 발화가 연속으로 들어오면 (대상 레이어가 바뀌었어도) 같은 명령으로 보고 무시 — 예: “분석창 닫아” 두 번에 카메라까지 닫히는 것 방지 */
    var key = fv.act + '|' + t;
    var ts = now();
    if (S.lastDup && S.lastDup.key === key && (ts - S.lastDup.at) < win) { fv.dup = true; S.dedupes++; return true; }
    S.lastDup = { key: key, at: ts };
    return false;
  }

  function fastVoice(text) {
    var raw = String(text || '').trim();
    var t = norm(raw);
    if (!t) return null;
    var fv = null;
    /* 0) STT 오인식 «분석 좀 받» 계열 — 서버 왕복 없이 안전 안내 */
    if (/분석(좀)?받|분석창받|분석좀바/.test(t)) { fv = { act: 'mishear', raw: raw }; S.misheard++; }
    /* 1) 닫기 (분석결과 → 메뉴 → 기타 패널 → 카메라) */
    if (!fv && isClosePhrase(t)) {
      var top = topLayer();
      if (top) fv = { act: 'close', what: top, raw: raw };
    }
    /* 2) 카메라가 열려 있을 때: 찍어 = 즉시 셔터 */
    if (!fv && camOpen() && !isRec() && isShootPhrase(t)) fv = { act: 'shoot', raw: raw };
    /* 3) 카메라가 닫혀 있을 때: 열어 계열 = 즉시 오픈 */
    if (!fv && !camOpen() && isOpenPhrase(t)) fv = { act: 'open', raw: raw };
    /* 4) 카메라가 열려 있을 때: 영상 모드 전환 / 정지 / 사진 모드 */
    if (!fv && camOpen()) {
      if (isVideoStopPhrase(t)) fv = { act: 'rec-stop', raw: raw };
      else if (isRec() && /^(정지|그만|멈춰|중지|스톱)$/.test(t)) fv = { act: 'rec-stop', raw: raw };
      else if (isPhotoModePhrase(t)) fv = { act: 'photo-mode', raw: raw };
      else if (isVideoStartPhrase(t)) fv = { act: 'video', raw: raw };
    }
    if (!fv) return null;
    dedupe(fv, t);
    return fv;
  }

  function triggerShoot() {
    if (!camOpen() || isRec()) return false;
    if (sheetOpen()) { try { var c = id('rk860zClose'); if (c) c.click(); } catch (e0) {} }
    var sh = id('rk860zShoot');
    if (sh) { try { sh.click(); return true; } catch (e1) {} }
    try { if (window.__talkCam && window.__talkCam.shoot && window.__talkCam.shoot()) return true; } catch (e2) {}
    return false;
  }

  function runFast(fv, raw) {
    var t0 = perf();
    var out = { ok: false, act: fv ? fv.act : '', what: (fv && fv.what) || '', reply: '', dup: !!(fv && fv.dup) };
    if (!fv) return out;
    if (fv.dup) { out.ok = true; log('fast-dup', { act: fv.act, raw: raw }); return out; }
    try {
      if (fv.act === 'open') {
        var ok = false;
        try { ok = !!(window.__talk && typeof window.__talk.openTalkCam === 'function' && window.__talk.openTalkCam()); } catch (e0) {}
        if (!ok) { try { window.__talkCam.open(); ok = true; } catch (e1) {} }
        /* 음성으로 열었으면 ② 다음 "찍어!" 를 위해 계속 말로 자동 ON */
        if (ok) { try { if (window.__talkCam && typeof window.__talkCam.setCamCont === 'function') window.__talkCam.setCamCont(true); } catch (e2) {} }
        out.ok = ok; out.reply = ok ? '바로 열었어요!' : '카메라를 열지 못했어요. 아래 [만능 카메라] 버튼을 눌러 주세요.';
      } else if (fv.act === 'shoot') {
        out.ok = triggerShoot(); out.reply = '';
      } else if (fv.act === 'close') {
        var w = doClose(fv.what);
        out.what = w || out.what; out.ok = !!w;
        out.reply = w === 'cam' ? '카메라 닫았어요.' : (w ? '닫았어요.' : '');
      } else if (fv.act === 'video') {
        enterVideo(true); out.ok = true; out.reply = '동영상 녹화 시작할게요.';
      } else if (fv.act === 'rec-stop') {
        stopRec(false); out.ok = true; out.reply = '녹화 멈췄어요.';
      } else if (fv.act === 'photo-mode') {
        exitVideo(); out.ok = true; out.reply = '사진 모드로 돌아왔어요.';
      } else if (fv.act === 'mishear') {
        out.ok = true;
        out.reply = sheetOpen()
          ? '분석 결과는 지금 화면에 떠 있어요. 닫으려면 “창 닫아”라고 말해 주세요.'
          : '지금은 분석할 사진이 없어요. 카메라로 한 장 찍어 주세요.';
      }
    } catch (eF) { log('fast-err', String(eF && eF.message || eF)); }
    out.ms = Math.round((perf() - t0) * 10) / 10;
    S.fastCount++; S.fastLast = { act: out.act, what: out.what, ms: out.ms, dup: out.dup, ok: out.ok, raw: String(raw || '').slice(0, 60), at: now() };
    sync();
    log('fast', S.fastLast);
    return out;
  }

  /* 카메라 «계속 말로»(camContHandle) 훅 — rk-talk-cam-v803.js 가 먼저 호출 */
  function camCont(text) {
    if (!camOpen()) return false;
    var fv = fastVoice(text);
    if (!fv) return false;
    if (fv.act === 'mishear') {
      toast(sheetOpen() ? '분석 결과는 화면에 떠 있어요 · 닫으려면 “창 닫아”' : '분석할 사진이 없어요 · 카메라로 먼저 찍어 주세요');
      return true;
    }
    if (fv.dup) return true;
    runFast(fv, text);
    return true;
  }

  /* ── 틱 ─────────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    var open = camOpen();
    if (open) ensure();
    sync();
  }

  function init() {
    try { window.__rkCam112Hook = { ver: VER }; } catch (e0) {}
    tick();
    try { setInterval(tick, 130); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rkCam112 = {
    version: VER,
    setExpanded: setExpanded,
    toggleExpanded: toggleExpanded,
    state: function () {
      var shE = id('rk860zSheet');
      return {
        version: VER, ticks: S.ticks, mode: S.mode, rec: S.rec, curMode: curMode(), isRec: isRec(),
        expanded: !!(shE && shE.classList.contains('is-expanded')), bubbleBuilt: S.bubbleBuilt || 0, icons: S.icons || 0,
        camOpen: camOpen(), sheetOpen: sheetOpen(), menuOpen: menuOpen(), voiceOn: voiceOn(),
        swipes: S.swipes, videoTaps: S.videoTaps, rekkiTaps: S.rekkiTaps, recToggles: S.recToggles,
        dedupes: S.dedupes, misheard: S.misheard, built: S.built,
        fastCount: S.fastCount, fastLast: S.fastLast, log: S.log.slice(-12)
      };
    },
    fastVoice: fastVoice,
    runFast: runFast,
    camCont: camCont,
    closeTop: closeTop,
    topLayer: topLayer,
    enterVideo: enterVideo,
    exitVideo: exitVideo,
    toggleRec: toggleRec,
    stopRec: stopRec,
    triggerShoot: triggerShoot,
    norm: norm
  };
})();
