/*! rk-v926-polish.js — v926 로컬 완성본 (톡방 다이어트 · 문패 · 도장 · 1km · 파스텔 · 카메라 분석글)
   로컬 전용 · 푸시/배포 없음 · 실발송/실과금 0 · 외부 서버 쓰기 0
   · 211 만능 카메라: 얇은 «분석 칩» + LED(8px) · 탭 → 오른쪽 세로 반투명 «분석글»(자동 높이·내부 스크롤) · 썸네일 포개 배치 → 전면 확대(LIFO)
   · 212 출동 화면(#rk67) 위치 미연결 → «위치 미연결» · LIVE/주소 숨김 (rk-v859 위치 폴백 제거 + 여기서 표시)
   · 213 «레키 외출 중» 문패 + 기존 빼꼼 영상(03_peek_a_boo.webm) · 원으로 돌아오면 전신 레키
   · 215·220·221 톡방 머리/입력 1줄 · 상태 연출 4단(경광등·라이트·눈빛·모션) · 사진 묶음 격자 · 음성 오인식 교정은 talk-mode
   · 217 «+» 서랍 내 도장(직인/서명) 시트 · 동의서 4/4 서명에 원터치 찍기
   · 218 연락처 010- 자동 입력
   검증 API: window.__rkV926 = { ver, state(), openStamp(), closeStamp(), saveStamp(), stampInfo(), setStampType(), setStampName(),
              toggleAna(), closeAna(), isAnaOpen(), anaText(), openShotZoom(src), closeShotZoom(), geoSet(v), homeSign(on),
              bundleInfo(), tick() } */
(function () {
  'use strict';
  if (window.__rkV926 && window.__rkV926.ver === '926') return;
  var V = '926';
  var H = document.documentElement;
  try { H.setAttribute('data-rk926', '1'); } catch (e0) {}

  var S = {
    ticks: 0, err: '',
    st: '', prevBusyKey: '', doneUntil: 0,
    noLoc: false, geoOverride: null,
    ana: { open: false, opens: 0, closes: 0, analyzes: 0 },
    zoom: { open: false, opens: 0, closes: 0, via: '' },
    bundle: { grids: 0, shares: 0 },
    stamp: { open: false, type: 'seal', name: '', saves: 0, applied: 0 },
    homeSignOn: false,
    peekPlays: 0, placeholderSets: 0, phoneFocus: 0, errors: []
  };
  var K_STAMP = 'rk926_stamp_v1';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function clamp(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return true; } catch (e) { return null; } }

  /* ══════════════════════════════════════════════════════════════════════════
     213 — «레키 집» 원 안 빼꼼 영상 + «레키 외출 중» 문패
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureHeadExtras() {
    var idb = q('.rk71-head .rk71-id'); if (!idb) return;
    if (!id('rk926Peek')) {
      var v = document.createElement('video');
      v.id = 'rk926Peek'; v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'auto'; v.src = 'assets/rekki-mascot/03_peek_a_boo.webm';
      idb.insertBefore(v, idb.firstChild);
      /* 빼꼼 구간(0~1.02초)만 반복 — 큰 눈·파란 앞머리·주황 경광등만 빼꼼 내미는 장면 */
      v.addEventListener('timeupdate', function () { try { if (v.currentTime > 1.02) v.currentTime = 0; } catch (e1) {} });
    }
    var tx = q('.rk71-head .rk71-id-tx');
    if (tx && !q('.rk926-awaytx', tx)) {
      var s = document.createElement('span'); s.className = 'rk926-awaytx';
      /* v938 — 옛 그림 이모지 🪧 제거 → 컬러 SVG 문패 아이콘 + 텍스트 */
      s.innerHTML = '<svg class="rk926-awic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false" style="width:12px;height:12px;flex:0 0 auto;display:block"><rect x="3" y="4" width="18" height="12" rx="3" fill="#f59e0b"/><path d="M12 16v3.4M8.4 20.4h7.2" fill="none" stroke="#b45309" stroke-width="2.2" stroke-linecap="round"/><path d="M7 8h10M7 12h6" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/></svg><span>레키 외출 중</span>';
      tx.appendChild(s);
    }
    var away = idb.classList.contains('is-away');
    var v2 = id('rk926Peek');
    if (v2) {
      if (away) { if (v2.paused) { try { v2.play(); S.peekPlays++; } catch (e2) {} } }
      else if (!v2.paused) { try { v2.pause(); v2.currentTime = 0; } catch (e3) {} }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     220 — 상태 연출 4단: 듣기(파란 숨결) · 생각(주황 느린 점등) · 실행(빠른 점등) · 완료(초록 반짝)
     ══════════════════════════════════════════════════════════════════════════ */
  var ST_MAP = { listen: 'listen', think: 'think', fetch: 'think', file: 'think', answer: 'run' };
  function tickStatus() {
    var st = 'idle';
    try { if (window.__rk855 && window.__rk855.state) { var s = window.__rk855.state(); if (s && s.status) st = s.status; } } catch (e0) {}
    var key = ST_MAP[st] || '';
    if (S.prevBusyKey && !key) S.doneUntil = now() + 1100;
    S.prevBusyKey = key;
    var out = key || (now() < S.doneUntil ? 'done' : '');
    if (out !== S.st) {
      S.st = out;
      try { if (out) H.setAttribute('data-rk926-st', out); else H.removeAttribute('data-rk926-st'); } catch (e1) {}
    }
    /* 220 — 텍스트 라벨은 숨기고 접근성 aria-label 만 내부 유지 */
    var p = id('rk856Status');
    if (p) { var t = String(p.textContent || '').replace(/\s+/g, ' ').trim(); if (t && p.getAttribute('aria-label') !== t) p.setAttribute('aria-label', t); }
    var stg = id('rk855StgTx'); if (stg) { var t2 = String(stg.textContent || '').trim(); if (t2) stg.setAttribute('aria-label', t2); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     212 — 출동 화면(#rk67): 위치 미연결이면 주소·LIVE 제거 → «위치 미연결»
     ══════════════════════════════════════════════════════════════════════════ */
  function geoOk() {
    if (S.geoOverride != null) return !!S.geoOverride;
    try { var gp = window.__goNowPos; return !!(gp && isFinite(gp.lat) && isFinite(gp.lng)); } catch (e0) {}
    return false;
  }
  function tickGeo() {
    var el = id('rk67'); if (!el) return;
    var open = !el.hidden && (H.getAttribute('data-rk67') === '1' || el.offsetParent !== null || el.getClientRects().length > 0);
    if (!open) { if (S.noLoc) { S.noLoc = false; el.classList.remove('rk926-noloc'); } return; }
    var no = !geoOk();
    if (no !== S.noLoc) {
      S.noLoc = no;
      try { el.classList.toggle('rk926-noloc', no); H.setAttribute('data-rk926-noloc', no ? '1' : '0'); } catch (e1) {}
    }
    if (no) {
      var loc = id('rk67Loc');
      if (loc) {
        var tx = loc.querySelector('.rk86-loc-tx') || loc;
        if (tx && String(tx.textContent || '').trim() !== '위치 미연결') tx.textContent = '위치 미연결';
        if (loc.getAttribute('data-rk926-noloc') !== '1') {
          loc.setAttribute('data-rk926-noloc', '1');
          loc.setAttribute('aria-label', '위치 미연결 — 탭하면 위치를 다시 잡아요');
        }
      }
    } else if (S.lastNoLoc !== false) {
      var loc2 = id('rk67Loc'); if (loc2) loc2.removeAttribute('data-rk926-noloc');
    }
    S.lastNoLoc = no;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     211 — 만능 카메라 분석글 패널 + 썸네일 전면 확대
     ══════════════════════════════════════════════════════════════════════════ */
  function camOpen() { try { return !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); } catch (e) { return false; } }
  function shotsNow() { try { return (window.__talkCam && window.__talkCam.getShots && window.__talkCam.getShots()) || []; } catch (e) { return []; } }
  /* 자동 저장 뒤 카메라 트레이가 비어도 «분석글»·썸네일이 이어지도록 최근 사진 기억 */
  function curShots() { var s0 = shotsNow(); if (s0.length) { S.lastShots = s0.slice(); S.lastShotsAuto = false; return s0; } return S.lastShots || []; }
  function pad2(n) { n = Number(n) || 0; return (n < 10 ? '0' : '') + n; }
  function hhmm(ts) { try { var d = new Date(Number(ts) || now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function dimOf(sh, cb) {
    try {
      var im = new Image();
      im.onload = function () { cb(im.naturalWidth || 0, im.naturalHeight || 0); };
      im.onerror = function () { cb(0, 0); };
      im.src = sh.dataUrl || '';
    } catch (e) { cb(0, 0); }
  }
  function anaText() {
    var shots = curShots();
    if (!shots.length) return '아직 담긴 사진이 없어요.\n갤러리에서 고르거나 촬영하면 여기에 분석글이 차곡차곡 쌓여요.';
    var lines = [];
    lines.push('📷 사진 ' + shots.length + '장 · ' + (shots.length === 1 ? '낱장 판독' : (shots.length <= 4 ? '2×2 묶음 판독' : '3×3 묶음 판독')));
    for (var i = 0; i < shots.length; i++) {
      var sh = shots[i] || {};
      var ln = '• 사진 ' + (i + 1) + ' · ' + hhmm(sh.at || now());
      try { if (sh.w && sh.h) ln += ' · ' + sh.w + '×' + sh.h; } catch (e1) {}
      try { if (sh.loc) ln += ' · ' + String(sh.loc).slice(0, 26); } catch (e2) {}
      lines.push(ln);
    }
    lines.push('');
    lines.push('🔎 번호판 · 차량 손상 · 경고등은 «지금 분석»을 누르면 레키가 바로 판독해요.');
    lines.push('💾 찍은 사진과 갤러리 사진은 톡방과 내 정보 갤러리(보관함)에 함께 자동 저장돼요.');
    lines.push('👆 아래 썸네일을 누르면 사진을 전체 화면으로 크게 볼 수 있어요 — 뒤로 1번이면 이 분석글 그대로 돌아와요.');
    /* 글 길이에 따라 세로 자동 확장 — 패널 max-height 를 넘으면 위·아래 내부 스크롤(CSS overflow-y:auto) */
    try {
      var last = window.__talkCamLastAnalyze || null;
      if (last && last.summary) lines.unshift('🧠 최근 판독: ' + String(last.summary).slice(0, 120));
    } catch (e3) {}
    return lines.join('\n');
  }
  function ensureStrip() {
    var st = id('rk926Strip');
    if (st) return st;
    st = document.createElement('div'); st.id = 'rk926Strip'; st.className = 'ct-shotstrip rk926-strip'; st.hidden = true;
    st.setAttribute('role', 'list'); st.setAttribute('aria-label', '담은 사진 썸네일 — 누르면 크게 보기');
    (document.body || H).appendChild(st);
    return st;
  }
  function renderStrip() {
    var st = ensureStrip();
    var live = shotsNow();
    var show = camOpen() && !live.length && (S.lastShots || []).length > 0;
    if (!show) { if (!st.hidden) st.hidden = true; return; }
    var sig = S.lastShots.length + '|' + (S.lastShots[0] && S.lastShots[0].at || 0);
    if (st.getAttribute('data-sig') !== sig) {
      st.setAttribute('data-sig', sig);
      var h = '';
      for (var i = 0; i < S.lastShots.length && i < 12; i++) {
        var sh = S.lastShots[i] || {};
        h += '<div class="ct-shot-thumb rk926-th" role="listitem" data-ri="' + i + '"><img src="' + (sh.dataUrl || '') + '" alt="사진 ' + (i + 1) + '번째 — 누르면 크게 보기" draggable="false"><b>' + (i + 1) + '</b></div>';
      }
      st.innerHTML = h;
    }
    st.hidden = false;
  }
  function ensureAnaPanel() {
    var p = id('rk926AnaPanel');
    if (p) return p;
    p = document.createElement('div');
    p.id = 'rk926AnaPanel'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', '분석글');
    p.innerHTML = '<div class="rk926-ana-hd"><i></i><span>분석글</span></div>'
      + '<div class="rk926-ana-body" id="rk926AnaBody"></div>'
      + '<div class="rk926-ana-acts"><button type="button" class="rk926-ana-go" id="rk926AnaGo">지금 분석</button><button type="button" id="rk926AnaClose">접기</button></div>';
    (document.body || H).appendChild(p);
    try {
      p.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk926AnaClose')) { e.preventDefault(); e.stopPropagation(); closeAna('btn'); }
        else if (t.closest('#rk926AnaGo')) { e.preventDefault(); e.stopPropagation(); runAnalyze(); }
      });
    } catch (e0) {}
    return p;
  }
  function layoutAnaAnchor() {
    try {
      var p = id('rk926AnaPanel'); if (!p || p.hidden) return;
      var r = p.getBoundingClientRect(); if (r.width < 10) return;
      H.style.setProperty('--rk926-ana-b', Math.round(r.bottom) + 'px');
      H.style.setProperty('--rk926-ana-l', Math.round(r.left) + 'px');
      H.style.setProperty('--rk926-ana-r', Math.round(r.right) + 'px');
    } catch (e0) {}
  }
  function paintAna() {
    var p = ensureAnaPanel();
    var b = id('rk926AnaBody'); if (b) b.innerHTML = esc(anaText());
    p.hidden = !(S.ana.open && camOpen());
    try { H.classList.toggle('rk926-ana-open', !!(S.ana.open && camOpen())); } catch (e1) {}
    layoutAnaAnchor();
    try { requestAnimationFrame(layoutAnaAnchor); setTimeout(layoutAnaAnchor, 80); } catch (e2) {}
  }
  function openAna(why) {
    if (!camOpen()) return false;
    S.ana.open = true; S.ana.opens++;
    paintAna();
    try { window.__rkV926Ana = { open: true, why: why || 'tap', at: now() }; } catch (e0) {}
    return true;
  }
  function closeAna(why) {
    S.ana.open = false; S.ana.closes++;
    paintAna();
    try { window.__rkV926Ana = { open: false, why: why || 'tap', at: now() }; } catch (e1) {}
    return true;
  }
  function toggleAna() { if (S.ana.open) return closeAna('tap'); return openAna('tap'); }
  function isAnaOpen() { return !!(S.ana.open && camOpen()); }
  function runAnalyze() {
    if (!camOpen()) return false;
    S.ana.analyzes++;
    try { if (window.__rk917 && typeof window.__rk917.chipAnalyze === 'function') { window.__rk917.chipAnalyze(); } } catch (e0) {}
    S.ana.open = false; paintAna();
    /* rk917 chipAnalyze 가 칩을 숨기므로 «분석 모드» 상태는 기존 흐름에 맡긴다 */
    return true;
  }
  /* 칩 텍스트를 얇은 막대용으로 유지 — 탭하면 분석글이 펼쳐진다(기존 분석 직행은 패널의 «지금 분석») */
  function tickCam() {
    var frame = id('ctCamFrame') || id('ctCam');
    if (!frame || !camOpen()) {
      if (S.ana.open) { S.ana.open = false; }
      if (H.classList.contains('rk926-ana-open')) { try { H.classList.remove('rk926-ana-open'); } catch (e0) {} }
      var pp = id('rk926AnaPanel'); if (pp && !pp.hidden) pp.hidden = true;
      var st0 = id('rk926Strip'); if (st0 && !st0.hidden) st0.hidden = true;
      S.lastShots = []; return;
    }
    var live = shotsNow();
    if (live.length) { S.lastShots = live.slice(); }
    ensureAnaPanel();
    renderStrip();
    if (S.ana.open) paintAna();
  }

  /* 전면 확대 오버레이 (211 · 215④ 공용) */
  function ensureZoom() {
    var z = id('rk926ShotZoom');
    if (z) return z;
    z = document.createElement('div'); z.id = 'rk926ShotZoom'; z.hidden = true;
    z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', '사진 크게 보기');
    z.innerHTML = '<img id="rk926ZoomImg" alt="사진 크게 보기"><button type="button" class="rk926-zx" id="rk926ZoomX" aria-label="사진 크게 보기 닫기">×</button>'
      + '<span class="rk926-zcap">화면을 터치하거나 뒤로 1번 — 보던 화면·분석글 상태 그대로 돌아와요</span>';
    (document.body || H).appendChild(z);
    z.addEventListener('click', function (e) {
      var t = e.target; if (t && t.closest && t.closest('#rk926ZoomX')) { e.preventDefault(); e.stopPropagation(); closeShotZoom('btn'); }
      else { e.preventDefault(); e.stopPropagation(); closeShotZoom('tap'); }
    });
    return z;
  }
  function openShotZoom(src, why) {
    if (!src) return false;
    var z = ensureZoom(); var im = id('rk926ZoomImg'); if (im) im.src = src;
    z.hidden = false; S.zoom.open = true; S.zoom.opens++; S.zoom.via = why || '';
    try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rk926-zoom', function () { closeShotZoom('back'); }); } catch (e0) {}
    try { window.__rkV926Zoom = { open: true, why: why || '', at: now() }; } catch (e1) {}
    return true;
  }
  function closeShotZoom(from) {
    if (!S.zoom.open) return false;
    S.zoom.open = false; S.zoom.closes++;
    var z = id('rk926ShotZoom'); if (z) z.hidden = true;
    if (from !== 'back') { try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rk926-zoom'); } catch (e0) {} }
    try { window.__rkV926Zoom = { open: false, from: from || '', at: now() }; } catch (e1) {}
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     215④ — 여러 장 사진 묶음: 격자 + 옆 작은 공유 아이콘 + 터치 확대
     ══════════════════════════════════════════════════════════════════════════ */
  var SHARE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  function dataUrlToFile(dataUrl, name) {
    try {
      var p = String(dataUrl || '').split(',');
      var mime = (p[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
      var bin = atob(p[1] || ''); var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], name || ('photo_' + now() + '.jpg'), { type: mime });
    } catch (e) { return null; }
  }
  function shareBundle(g) {
    var imgs = qa('.tr-bundle-th img', g); var n = imgs.length;
    S.bundle.shares++;
    var files = [];
    try { if (navigator.canShare && imgs[0]) { var f = dataUrlToFile(imgs[0].src, '현장사진.jpg'); if (f && navigator.canShare({ files: [f] })) files = [f]; } } catch (e0) {}
    var text = '[렉카연대] 현장 사진 ' + n + '장 묶음';
    var done = function (how) { try { window.__rkV926Share = { n: n, how: how, at: now() }; } catch (e1) {} try { toast926('사진 ' + n + '장 묶음 공유 준비 완료'); } catch (e2) {} };
    try {
      if (navigator.share) {
        var payload = files.length ? { files: files, text: text } : { title: '현장 사진 묶음', text: text };
        navigator.share(payload).then(function () { done('share'); })['catch'](function () { copyShare(n, text, done); });
        return true;
      }
    } catch (e3) {}
    copyShare(n, text, done);
    return true;
  }
  function copyShare(n, text, done) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { done('copy'); })['catch'](function () { done('none'); }); return; }
    } catch (e0) {}
    done('none');
  }
  function toast926(msg) {
    try {
      var t = id('rk926Toast');
      if (!t) { t = document.createElement('div'); t.id = 'rk926Toast'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147482700;padding:8px 14px;border-radius:999px;background:rgba(15,23,42,.86);color:#fff;font:800 12.5px/1.2 Pretendard,"Noto Sans KR",sans-serif;pointer-events:none;box-shadow:0 8px 20px -10px rgba(2,6,23,.6);max-width:88vw;text-align:center;'; document.body.appendChild(t); }
      t.textContent = msg; t.style.display = 'block';
      clearTimeout(toast926._t); toast926._t = setTimeout(function () { try { t.style.display = 'none'; } catch (e0) {} }, 2200);
    } catch (e1) {}
  }
  function enhanceBundles() {
    var grids = qa('#bubbles .tr-bundle-grid');
    S.bundle.grids = grids.length;
    for (var i = 0; i < grids.length; i++) {
      (function (g) {
        var n = g.querySelectorAll('.tr-bundle-th').length;
        if (g.getAttribute('data-n') !== String(n)) g.setAttribute('data-n', String(n));
        if (!g.__rk926w) {
          g.__rk926w = 1;
          g.addEventListener('click', function (e) {
            var th = e.target && e.target.closest ? e.target.closest('.tr-bundle-th') : null; if (!th) return;
            var im = th.querySelector('img'); if (!im || !im.src) return;
            e.preventDefault(); e.stopPropagation();
            openShotZoom(im.src, 'bundle');
          }, true);
        }
        if (!g.__rk926wrap) {
          g.__rk926wrap = 1;
          var wrap = document.createElement('div'); wrap.className = 'rk926-bwrap';
          g.parentNode.insertBefore(wrap, g); wrap.appendChild(g);
          var b = document.createElement('button'); b.type = 'button'; b.className = 'rk926-bshare';
          b.setAttribute('aria-label', '사진 묶음 공유 — 링크·앱으로 보내기');
          b.innerHTML = SHARE_SVG;
          b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); shareBundle(g); });
          wrap.appendChild(b);
        }
      })(grids[i]);
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     217 — 내 도장(직인/서명) 시트
     ══════════════════════════════════════════════════════════════════════════ */
  function stampInfo() {
    try { var j = JSON.parse(ls(K_STAMP) || 'null'); return (j && j.dataUrl) ? j : null; } catch (e) { return null; }
  }
  function makeSeal(name) {
    var c = document.createElement('canvas'); c.width = 240; c.height = 240; var g = c.getContext('2d');
    g.clearRect(0, 0, 240, 240);
    g.strokeStyle = '#dc2626'; g.fillStyle = '#dc2626';
    g.lineWidth = 14; g.beginPath(); g.arc(120, 120, 102, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(120, 120, 84, 0, Math.PI * 2); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var nm = String(name || '목인수').replace(/\s+/g, '').slice(0, 4) || '목인수';
    if (nm.length <= 2) { g.font = '900 96px "Noto Serif KR", "Nanum Myeongjo", serif'; g.fillText(nm, 120, 126); }
    else { g.font = '900 66px "Noto Serif KR", "Nanum Myeongjo", serif'; g.fillText(nm.slice(0, 2), 120, 88); g.fillText(nm.slice(2, 4), 120, 168); }
    return c.toDataURL('image/png');
  }
  var ST = { el: null, cv: null, drawing: false, last: null, sigData: '' };
  function buildStampSheet() {
    if (id('rk926Stamp')) return id('rk926Stamp');
    var d = document.createElement('div'); d.id = 'rk926Stamp'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '내 도장 — 직인·서명');
    d.innerHTML = '<div class="rk926-st-card">'
      + '<div class="rk926-st-hd"><b>🪪 내 도장 (직인 · 서명)</b><button type="button" class="rk926-st-x" id="rk926StX" aria-label="내 도장 닫기">×</button></div>'
      + '<div class="rk926-st-tabs" role="tablist"><button type="button" data-sttab="seal" class="is-on" role="tab" aria-selected="true">직인(도장)</button><button type="button" data-sttab="sign" role="tab" aria-selected="false">손글씨 서명</button></div>'
      + '<div id="rk926StSeal"><input class="rk926-st-inp" id="rk926StName" type="text" maxlength="4" placeholder="도장에 새길 이름 (예: 목인수)" autocomplete="off" aria-label="도장 이름"></div>'
      + '<div id="rk926StSign" hidden><canvas class="rk926-st-cv" id="rk926StCv" aria-label="서명 그리는 칸 — 손가락으로 서명하세요"></canvas></div>'
      + '<div class="rk926-st-prev" id="rk926StPrev"><span class="rk926-st-none">아직 저장한 도장이 없어요</span></div>'
      + '<div class="rk926-st-acts"><button type="button" id="rk926StClose">닫기</button><button type="button" class="rk926-st-save" id="rk926StSave">내 도장으로 저장</button></div>'
      + '<p class="rk926-st-note">저장하면 구난동의서 4/4 서명란에 «🪪 내 도장 찍기» 버튼이 생겨 투명 배경 도장을 원터치로 찍을 수 있어요. (이 폰에만 저장 · 외부 전송 없음)</p>'
      + '</div>';
    (document.body || H).appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === d || t.closest('#rk926StX') || t.closest('#rk926StClose')) { e.preventDefault(); e.stopPropagation(); closeStamp(); return; }
      var tb = t.closest('[data-sttab]');
      if (tb) { e.preventDefault(); e.stopPropagation(); setStampType(tb.getAttribute('data-sttab')); return; }
      if (t.closest('#rk926StSave')) { e.preventDefault(); e.stopPropagation(); saveStamp(); return; }
    });
    var nameI = q('#rk926StName', d);
    if (nameI) {
      nameI.value = S.stamp.name || (function () { try { var p = JSON.parse(ls('rk101_profile_v1') || 'null') || {}; return String(p.name || '').slice(0, 4); } catch (e) { return ''; } })();
      nameI.addEventListener('input', function () { S.stamp.name = String(nameI.value || '').slice(0, 4); paintStampPrev(); });
    }
    var cv = q('#rk926StCv', d);
    if (cv) bindSigCanvas(cv);
    paintStampPrev();
    return d;
  }
  function bindSigCanvas(cv) {
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / Math.max(1, r.width)), y: (e.clientY - r.top) * (cv.height / Math.max(1, r.height)) }; }
    cv.addEventListener('pointerdown', function (e) { try { e.preventDefault(); cv.setPointerCapture(e.pointerId); } catch (e0) {} ST.drawing = true; ST.last = pos(e); var g = cv.getContext('2d'); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#0b2a45'; g.beginPath(); g.moveTo(ST.last.x, ST.last.y); g.lineTo(ST.last.x + .1, ST.last.y + .1); g.stroke(); });
    cv.addEventListener('pointermove', function (e) { if (!ST.drawing) return; try { e.preventDefault(); } catch (e1) {} var p = pos(e); var g = cv.getContext('2d'); g.beginPath(); g.moveTo(ST.last.x, ST.last.y); g.lineTo(p.x, p.y); g.stroke(); ST.last = p; });
    var end = function () { if (!ST.drawing) return; ST.drawing = false; ST.last = null; try { ST.sigData = cv.toDataURL('image/png'); } catch (e2) {} paintStampPrev(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
  }
  function paintStampPrev() {
    var pv = id('rk926StPrev'); if (!pv) return;
    var cur = null;
    if (S.stamp.type === 'seal') { var nm = String((id('rk926StName') || {}).value || S.stamp.name || '목인수').trim() || '목인수'; cur = makeSeal(nm); S.stamp.name = nm; }
    else if (ST.sigData) cur = ST.sigData;
    S.stamp.preview = cur;
    var saved = stampInfo();
    var show = cur || (saved && saved.dataUrl);
    if (show) pv.innerHTML = '<img id="rk926StImg" src="' + show + '" alt="내 도장 미리보기">';
    else pv.innerHTML = '<span class="rk926-st-none">아직 저장한 도장이 없어요</span>';
  }
  function setStampType(t) {
    S.stamp.type = (t === 'sign') ? 'sign' : 'seal';
    var d = id('rk926Stamp'); if (!d) return S.stamp.type;
    qa('[data-sttab]', d).forEach(function (b) { var on = b.getAttribute('data-sttab') === S.stamp.type; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var se = id('rk926StSeal'), sg = id('rk926StSign');
    if (se) se.hidden = S.stamp.type !== 'seal';
    if (sg) sg.hidden = S.stamp.type !== 'sign';
    if (S.stamp.type === 'sign') initSigCv();
    paintStampPrev();
    return S.stamp.type;
  }
  function initSigCv() {
    var cv = id('rk926StCv'); if (!cv) return;
    var w = cv.clientWidth || 320, h = cv.clientHeight || 150;
    if (cv.width !== w * 2 || cv.height !== h * 2) { cv.width = w * 2; cv.height = h * 2; try { var g = cv.getContext('2d'); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#0b2a45'; } catch (e0) {} }
  }
  function setStampName(n) { S.stamp.name = String(n || '').slice(0, 4); var i = id('rk926StName'); if (i) i.value = S.stamp.name; paintStampPrev(); return S.stamp.name; }
  function openStamp() {
    var d = buildStampSheet(); d.hidden = false; S.stamp.open = true;
    closePlusPop();
    setStampType(S.stamp.type);
    try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rk926-stamp', function () { closeStamp('back'); }); } catch (e0) {}
    return true;
  }
  function closeStamp(from) {
    var d = id('rk926Stamp'); if (!d || d.hidden) { S.stamp.open = false; return false; }
    d.hidden = true; S.stamp.open = false;
    if (from !== 'back') { try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rk926-stamp'); } catch (e0) {} }
    return true;
  }
  function closePlusPop() { try { if (window.__rk71Chat && typeof window.__rk71Chat.closePlus === 'function') window.__rk71Chat.closePlus(); } catch (e0) { try { var p = id('rk71PlusPop'); if (p) p.classList.remove('is-on'); } catch (e1) {} } }
  function saveStamp() {
    if (S.stamp.type === 'seal') { var nm = String((id('rk926StName') || {}).value || S.stamp.name || '목인수').trim() || '목인수'; S.stamp.preview = makeSeal(nm); S.stamp.name = nm; }
    else if (!ST.sigData) { toast926('서명 칸에 손가락으로 먼저 서명해 주세요'); return null; }
    else S.stamp.preview = ST.sigData;
    var rec = { type: S.stamp.type, name: S.stamp.name || '', dataUrl: S.stamp.preview, at: now() };
    try { ls(K_STAMP, JSON.stringify(rec)); } catch (e0) {}
    S.stamp.saves++;
    paintStampPrev();
    toast926('내 도장을 저장했어요 — 동의서 서명란에 원터치로 찍혀요');
    try { window.__rkV926Stamp = { at: rec.at, type: rec.type, name: rec.name, len: rec.dataUrl.length }; } catch (e1) {}
    return rec;
  }
  function applyStamp() {
    var st = stampInfo(); if (!st) return false;
    var cv = id('rk122Sig'); if (!cv) return false;
    var img = new Image();
    img.onload = function () {
      try {
        var g = cv.getContext('2d'); var w = cv.width, h = cv.height;
        var size = Math.min(w * 0.46, h * 0.8); var x = (w - size) / 2, y = (h - size) / 2;
        g.drawImage(img, x, y, size, size);
        var r = cv.getBoundingClientRect();
        var mkc = function (type, x0, y0) { try { return new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x0, clientY: y0, pointerId: 926 }); } catch (e0) { return null; } };
        var d1 = mkc('pointerdown', r.left + 3, r.top + 3), d2 = mkc('pointerup', r.left + 3, r.top + 3);
        if (d1) cv.dispatchEvent(d1); if (d2) cv.dispatchEvent(d2);
        var hint = id('rk122SigHint'); if (hint) hint.style.display = 'none';
        S.stamp.applied++;
        try { window.__rkV926StampApplied = { at: now(), type: st.type, name: st.name, applied: S.stamp.applied }; } catch (e1) {}
        toast926('내 도장을 서명란에 찍었어요');
      } catch (e2) { logErr('applyStamp', e2); }
    };
    img.onerror = function () { logErr('applyStamp', 'img load'); };
    img.src = st.dataUrl;
    return true;
  }
  function ensureStampBtn() {
    if (H.getAttribute('data-rk122-open') !== '1') return;
    var wrap = id('rk122SigWrap'); if (!wrap) return;
    if (!stampInfo()) return;
    if (id('rk926StampBtn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'rk926StampBtn'; b.textContent = '🪪 내 도장 찍기';
    b.setAttribute('aria-label', '내 도장 찍기 — 저장한 직인·서명을 서명란에 원터치로 찍기');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); applyStamp(); });
    wrap.appendChild(b);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     218 — 연락처 «010-» 자동 입력(포커스) · 그 밖의 잔손질
     ══════════════════════════════════════════════════════════════════════════ */
  function onFocusIn(e) {
    var t = e.target;
    if (t && t.id === 'rk122Phone' && !t.value) { t.value = '010-'; S.phoneFocus++; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     215 · 221 — 입력칸 플레이스홀더 «메시지 보내기» · «+» 배너 🎨 1개 · 홈 도크 문패 클래스
     ══════════════════════════════════════════════════════════════════════════ */
  function tickChatBits() {
    var ti = id('textInput');
    if (ti && ti.placeholder === '메시지 입력') { ti.placeholder = '메시지 보내기'; S.placeholderSets++; }
    /* 통합 제작소 배너 — 팔레트 🎨 는 왼쪽 아이콘 1개만 */
    var bt = q('#rk71PlusPop .rk920-plusrow-tx b');
    if (bt && bt.textContent.indexOf('🎨') >= 0) { bt.textContent = bt.textContent.replace(/🎨\s*/g, '').trim() || '통합 제작소'; }
    /* 홈 대문 빈 원 — 문패 옵션 클래스(옵션: homeSign(true)) */
    var b = id('rk103Badge');
    if (b) { var aw = b.classList.contains('rk906-away'); if (aw !== !!S.awaySig) { S.awaySig = aw; b.classList.toggle('rk906-away', aw); } if (S.homeSignOn && aw) { if (!b.classList.contains('rk926-away-sign')) b.classList.add('rk926-away-sign'); } else if (b.classList.contains('rk926-away-sign')) b.classList.remove('rk926-away-sign'); }
  }
  function homeSign(on) { S.homeSignOn = !!on; tickChatBits(); return S.homeSignOn; }

  /* ══════════════════════════════════════════════════════════════════════════
     이벤트 (캡처) — 카메라 칩 탭 = 분석글 토글 · 썸네일 탭 = 전면 확대
     ══════════════════════════════════════════════════════════════════════════ */
  try {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk917AnaChip') && camOpen()) {
        e.preventDefault(); e.stopPropagation();
        try { e.stopImmediatePropagation(); } catch (e0) {}
        toggleAna(); return;
      }
      if (t.closest('#rk926Strip .ct-shot-thumb') && camOpen()) {
        var im0 = t.closest('.ct-shot-thumb').querySelector('img');
        if (im0 && im0.src) { e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e1b) {} openShotZoom(im0.src, 'camera'); return; }
      }
      if (t.closest('#ctShotStrip .ct-shot-thumb') && !t.closest('.ct-shot-x') && camOpen()) {
        var im = t.closest('.ct-shot-thumb').querySelector('img');
        if (im && im.src) { e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (e1) {} openShotZoom(im.src, 'camera'); return; }
      }
      if (t.closest('#rk926StampBtn')) { e.preventDefault(); e.stopPropagation(); applyStamp(); return; }
    }, true);
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (S.zoom.open) { e.preventDefault(); closeShotZoom('esc'); }
      else if (S.stamp.open) { e.preventDefault(); closeStamp('esc'); }
      else if (S.ana.open) { e.preventDefault(); closeAna('esc'); }
    }, true);
  } catch (eEv) { logErr('events', eEv); }

  /* ══════════════════════════════════════════════════════════════════════════
     tick
     ══════════════════════════════════════════════════════════════════════════ */
  var busy = false;
  function tick() {
    if (busy) return; busy = true;
    S.ticks++;
    try { ensureHeadExtras(); } catch (e1) { logErr('head', e1); }
    try { tickStatus(); } catch (e2) { logErr('status', e2); }
    try { tickGeo(); } catch (e3) { logErr('geo', e3); }
    try { tickCam(); } catch (e4) { logErr('cam', e4); }
    try { enhanceBundles(); } catch (e5) { logErr('bundle', e5); }
    try { ensureStampBtn(); } catch (e6) { logErr('stampbtn', e6); }
    try { tickChatBits(); } catch (e7) { logErr('chatbits', e7); }
    busy = false;
  }
  try { setInterval(tick, 260); } catch (eT) {}
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick, { once: true }); else tick(); } catch (eD) {}
  try { document.addEventListener('click', function () { setTimeout(tick, 80); }, true); } catch (eC) {}

  window.__rkV926 = {
    ver: V,
    tick: tick,
    state: function () {
      var orb = null; try { orb = window.__rkOrb ? window.__rkOrb.state() : null; } catch (e0) {}
      var peek = id('rk926Peek');
      return {
        ver: V, ticks: S.ticks, err: S.err, errors: S.errors.slice(),
        away: !!(orb && orb.chatAway), orbView: orb ? orb.view : '', orbMode: orb ? orb.mode : '', orbD: orb && orb.rect ? Math.round(orb.rect.w * 10) / 10 : 0,
        orbAtDock: orb ? !!orb.atDock : null,
        peek: peek ? { present: true, paused: !!peek.paused, t: +Number(peek.currentTime || 0).toFixed(2), src: peek.getAttribute('src') || '', w: Math.round(peek.getBoundingClientRect().width), clip: getComputedStyle(peek).clipPath, disp: getComputedStyle(peek).display } : null,
        st: S.st || 'idle',
        noLoc: S.noLoc, geoOverride: S.geoOverride,
        ana: { open: S.ana.open, openNow: isAnaOpen(), opens: S.ana.opens, closes: S.ana.closes, analyzes: S.ana.analyzes, panel: !!(id('rk926AnaPanel') && !id('rk926AnaPanel').hidden), textLen: (anaText() || '').length },
        zoom: { open: S.zoom.open, opens: S.zoom.opens, closes: S.zoom.closes, via: S.zoom.via },
        bundle: { grids: S.bundle.grids, shares: S.bundle.shares },
        stamp: { open: S.stamp.open, type: S.stamp.type, name: S.stamp.name, saves: S.stamp.saves, applied: S.stamp.applied, saved: !!stampInfo() },
        homeSign: S.homeSignOn,
        placeholderSets: S.placeholderSets, phoneFocus: S.phoneFocus
      };
    },
    peek: function () { return id('rk926Peek'); },
    toggleAna: toggleAna, openAna: openAna, closeAna: closeAna, isAnaOpen: isAnaOpen, anaText: anaText, runAnalyze: runAnalyze,
    openShotZoom: openShotZoom, closeShotZoom: closeShotZoom,
    shareBundleNow: function () { var g = q('#bubbles .tr-bundle-grid'); return g ? shareBundle(g) : false; },
    bundleInfo: function () { return qa('#bubbles .tr-bundle-grid').map(function (g) { var w = g.closest ? g.closest('.rk926-bwrap') : null; return { n: g.getAttribute('data-n'), thumbs: g.querySelectorAll('.tr-bundle-th').length, wrap: !!w, share: !!(w && w.querySelector('.rk926-bshare')) }; }); },
    geoSet: function (v) { S.geoOverride = (v === null || v === undefined) ? null : !!v; try { tickGeo(); } catch (e0) {} return S.geoOverride; },
    homeSign: homeSign,
    openStamp: openStamp, closeStamp: closeStamp, saveStamp: saveStamp, stampInfo: stampInfo,
    setStampType: setStampType, setStampName: setStampName, paintStampPrev: paintStampPrev, applyStamp: applyStamp
  };
})();
