/*! rk-v860w.js — v860w 「50 · 51 · 52번 + 실폰 제보(#201255·#201294·#201306)」 로컬 미리보기 전용
    커밋·푸시·배포 금지 · sw.js 승격 없음 · worker.js 수정 없음 · HEAD 8e2564c(v860v) 위 로컬 레이어

    50) 홈 대문 입력창 우측 원형 레키 → 최신 3D 투명 알파 webm(rekki-3d-perk-up: 손 흔들기·눈 크고 깜빡·입 움직임)
        + 원형 밖으로 손·경광등이 살짝 나오는 연출 + 전조등 번쩍임 + 경광등 회전 빛(또는 CSS 깜빡임)
        · 미지원/오류·reduced-motion → 최신 투명 PNG(rekki-mascot/rekki_hair_official.webp) 폴백 · 탭 → 레키 톡대화
    51) 홈 캐러셀 «사용설명서» → 맨 뒤(9/9) 이동 (PF_DECK_ORDER·PF_VISIBLE_ORDER·PF_DECK_ITEMS·DOM·점 런타임 재배열)
    52) 도로 CCTV 전체화면 전 경로(#rk826Fs 타일 · #cctv-player.rk-fs · #rk814-tilefs · #rk860sVfs) 통일:
        · 100dvh 세로 꽉 채움(object-fit: cover) · 위·아래 검은 여백 0%
        · 확대(scale > 1.0) 시 이름·거리 띠 숨김
        · 맨 밑 중앙 작은 반투명 [● 녹화] 알약 1개 → 누르면 그 자리에서 바로 녹화(화면 전환 없음)
        · 녹화 중엔 다른 HUD·이름·화살표 전부 숨기고 빨간 [■ MM:SS] 정지 알약만
        · 정지 → 자동 저장(보관함) + 3초 토스트 «저장됨 · [보기] [삭제]» ([삭제] = 방금 녹화분 즉시 삭제)
        · 최장 녹화(시간 제한 없음 · 메모리/저장 한도에만 자동 저장 후 종료) · 뒤로가기 LIFO(녹화 → 줌 → 전체화면)
    실폰 제보) «레키 · 꺼내는 중…» 알약이 도로 탭을 덮지 않게 상단 여백 정리 · 꺼내는 중 원형 레키/로딩 작은 레키
        둘 다 움직이는 알파 webm(rk-alpha-earmuffs-20261227) · 4+1 시내도로 빈 타일 첫 줄 잘림 0 ·
        #cctv-player.rk-fs 상단 겹침(뒤로가기↔회전 · 탭 흰 띠 · 앱바 덮임) 0 ·
        도로 CCTV 상단 바 홈과 같은 5칸(날씨 포함)
*/
(function () {
  'use strict';
  if (window.__rk860w) return;

  var V = '860w';
  var H = document.documentElement;
  try { H.setAttribute('data-rk860w', V); } catch (e0) {}

  var REKKI_HOME_WEBM = 'assets/rekki-mascot/01_wave_greet.webm?v=860w';
  var REKKI_HOME_PNG  = 'assets/rekki-mascot/rekki_hair_official.webp?v=860w';
  var REKKI_MINI_WEBM = 'assets/rekki-mascot/01_wave_greet.webm?v=860w';
  var MINI_FALLBACK_IMG = 'assets/rekki-mascot/rekki_hair_official.webp';

  var REC_BYTE_LIMIT = 850 * 1024 * 1024;   /* 메모리/저장 안전 한도(약 850MB) — 이때만 자동 저장 후 종료 */
  var REG = 6600;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function setAttr(k, v) { try { if (v) { if (H.getAttribute(k) !== v) H.setAttribute(k, v); } else if (H.hasAttribute(k)) H.removeAttribute(k); } catch (e) {} }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function tstate() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { return tstate().view || ''; }
  function px(v) { return Math.round(Number(v) || 0); }
  function rectOf(e) { if (!e) return null; var r = e.getBoundingClientRect(); return { l: px(r.left), t: px(r.top), w: px(r.width), h: px(r.height), r: px(r.right), b: px(r.bottom) }; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function hms(sec) { sec = Math.max(0, Math.floor(sec)); var m = Math.floor(sec / 60), s = sec % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }

  var S = {
    ticks: 0, reorders: 0, homeVok: false, miniVok: 0,
    fs: '', fsPrev: '', zoomHist: false, recHist: false,
    recStarts: 0, recStops: 0, recSaved: 0, recDeleted: 0, lastRec: null,
    errors: [], appbar: false, pillAttr: false, pipFix: 0, alphaTested: 0
  };
  function logErr(where, e) { try { S.errors.push(where + ': ' + String(e && e.message || e).slice(0, 120)); if (S.errors.length > 20) S.errors.shift(); } catch (e0) {} }

  /* ── 알파(투명) 지원 확인 — VP9 alpha webm 을 그리면 모서리가 투명한지 ───────── */
  function alphaOk(v) {
    try {
      var vw = v.videoWidth | 0, vh = v.videoHeight | 0;
      if (!vw || !vh) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true });
      if (!x) return false;
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(0, 0, 1, 1).data, d2 = x.getImageData(23, 23, 1, 1).data, d3 = x.getImageData(23, 0, 1, 1).data, d4 = x.getImageData(0, 23, 1, 1).data;
      var a = Math.max(d[3], d2[3], d3[3], d4[3]);
      return a <= 16;
    } catch (e) { return false; }
  }
  function tryPlay(v) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }

  /* ══════════════════════════════════════════════════════════════════════════
     50) 홈 원형 레키 — 최신 3D 알파 webm + 원형 밖 손/경광등 + 라이트·경광등
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureHomeRekki() {
    var b = id('rk860vRekki'); if (!b) return;
    var stage = q('.rk860w-rk-stage', b);
    if (!stage) {
      b.innerHTML = '<span class="rk860w-rk-stage" aria-hidden="true">'
        + '<img class="rk860w-rk-fb" src="' + REKKI_HOME_PNG + '" alt="" draggable="false">'
        + '<video class="rk860w-rk-vid" muted loop playsinline autoplay preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true">'
        + '<source src="' + REKKI_HOME_WEBM + '" type="video/webm">'
        + '</video>'
        + '<span class="rk860w-siren"></span><span class="rk860w-beam b1"></span><span class="rk860w-beam b2"></span>'
        + '</span>';
      stage = q('.rk860w-rk-stage', b);
      var v0 = q('.rk860w-rk-vid', b);
      if (v0) {
        v0.addEventListener('loadeddata', function () { checkHomeVideo(b, v0); });
        v0.addEventListener('playing', function () { checkHomeVideo(b, v0); });
        v0.addEventListener('error', function () { b.classList.remove('rk860w-vok'); }, true);
      }
      S.homeBuilt = (S.homeBuilt || 0) + 1;
    }
    var v = q('.rk860w-rk-vid', b);
    if (v && !b.classList.contains('rk860w-vok') && !reduced() && v.readyState >= 2) checkHomeVideo(b, v);
  }
  function checkHomeVideo(b, v) {
    if (reduced()) { b.classList.remove('rk860w-vok'); return; }
    if (b.classList.contains('rk860w-vok')) return;
    if (alphaOk(v)) {
      b.classList.add('rk860w-vok'); S.homeVok = true; S.alphaTested++;
      tryPlay(v);
    } else {
      S.alphaTested++;
      /* 첫 프레임이 아직 안 그려졌거나 알파 미지원 — 다음 tick 에서 다시(최대 몇 번만) */
      S.homeAlphaTry = (S.homeAlphaTry || 0) + 1;
    }
  }

  /* ══ 실폰 #201255 — «꺼내는 중…» 원형 아바타 + 로딩 작은 레키 둘 다 움직이는 알파 webm ══ */
  function upgradeMiniHost(host, vidCls, src) {
    if (!host) return;
    if (host.__rk860wUp) { var v1 = q('.' + vidCls, host); if (v1 && !host.classList.contains('rk860w-vok') && v1.readyState >= 2) checkMiniVideo(host, v1); return; }
    host.__rk860wUp = 1;
    var v = document.createElement('video');
    v.className = vidCls; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('autoplay', ''); v.setAttribute('loop', '');
    v.preload = 'auto'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true;
    v.setAttribute('disablepictureinpicture', '');
    var s = document.createElement('source'); s.src = src; s.type = 'video/webm';
    v.appendChild(s);
    host.appendChild(v);
    v.addEventListener('loadeddata', function () { checkMiniVideo(host, v); });
    v.addEventListener('playing', function () { checkMiniVideo(host, v); });
    v.addEventListener('error', function () { host.classList.remove('rk860w-vok'); }, true);
  }
  function checkMiniVideo(host, v) {
    if (reduced()) { host.classList.remove('rk860w-vok'); return; }
    if (host.classList.contains('rk860w-vok')) return;
    if (alphaOk(v)) { host.classList.add('rk860w-vok'); S.miniVok++; tryPlay(v); }
  }
  function ensureMiniVideos() {
    try {
      var ava = q('#rk860gPill .rk860g-ava');
      if (ava) {
        if (!ava.querySelector('img')) {
          var im = document.createElement('img'); im.src = 'assets/rekki-mascot/rekki_hair_official.webp?v=860g'; im.alt = ''; im.draggable = false;
          ava.appendChild(im);
        }
        upgradeMiniHost(ava, 'rk860w-ava-v', REKKI_MINI_WEBM);
      }
      var ws = qa('.rk-ld-walk');
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i];
        if (!w.querySelector('img')) {
          var fi = document.createElement('img'); fi.src = MINI_FALLBACK_IMG; fi.alt = ''; fi.draggable = false;
          w.appendChild(fi);
        }
        upgradeMiniHost(w, 'rk860w-ld-v', REKKI_MINI_WEBM);
      }
    } catch (e) { logErr('mini', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     51) 홈 캐러셀 «사용설명서» → 맨 뒤(9/9)
     ══════════════════════════════════════════════════════════════════════════ */
  function keyOf(x) { return (x && typeof x === 'object') ? String(x.key || '') : String(x == null ? '' : x); }
  function idxOfKey(arr, key) { if (!arr) return -1; for (var i = 0; i < arr.length; i++) if (keyOf(arr[i]) === key) return i; return -1; }
  function moveToEnd(arr, key) {
    if (!arr || !arr.length) return false;
    var i = idxOfKey(arr, key); if (i < 0) return false;
    if (i === arr.length - 1) return false;
    var el = arr.splice(i, 1)[0]; arr.push(el); return true;
  }
  function ensureGuideLast() {
    try {
      var T = window.__talk; if (!T || !T.PF_DECK_ORDER || !T.PF_VISIBLE_ORDER) return;
      var ord = T.PF_DECK_ORDER, vis = T.PF_VISIBLE_ORDER, items = T.PF_DECK_ITEMS || null;
      var visOk = vis[vis.length - 1] === 'guide' && vis.indexOf('guide') === vis.length - 1;
      var ordOk = ord[ord.length - 1] === 'guide';
      var itemsOk = !items || keyOf(items[items.length - 1]) === 'guide';
      if (visOk && ordOk && itemsOk) return;
      var st = tstate(); var curKey = ord[st.pfIdx | 0] || null;
      var oldIdx = items ? idxOfKey(items, 'guide') : -1;
      moveToEnd(ord, 'guide'); moveToEnd(vis, 'guide');
      if (items) moveToEnd(items, 'guide');
      /* 카드 DOM 도 같은 순서로 */
      var deck = id('pfDeck');
      if (deck) { var card = q('.tr-pf-card[data-pf="guide"]', deck); if (card && card.parentNode === deck && card.nextElementSibling) deck.appendChild(card); }
      /* 점(dot) DOM — PF_DECK_ITEMS 와 같은 순번의 점을 맨 뒤로 */
      var dots = id('pfDots');
      if (dots && oldIdx >= 0) { var dd = dots.children[oldIdx]; if (dd && dd.parentNode === dots && dd.nextElementSibling) dots.appendChild(dd); }
      try {
        if (curKey) { var ni = ord.indexOf(curKey); if (ni >= 0 && typeof T.setPfIdx === 'function') T.setPfIdx(ni); else if (typeof T.renderPf === 'function') T.renderPf(); }
        else if (typeof T.renderPf === 'function') T.renderPf();
      } catch (e1) { try { T.renderPf(); } catch (e2) {} }
      S.reorders++;
    } catch (e) { logErr('guide', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     52) CCTV 전체화면 — 경로 감지 · 상태 속성 · 줌/녹화 LIFO · PIP 위치
     ══════════════════════════════════════════════════════════════════════════ */
  function fsInfo() {
    var ov = id('rk826Fs');
    if (ov && !ov.hidden) {
      var t = q('.rk826-fs-top > .tr-cctv-card.rk826-fs-tile', ov) || q('.tr-cctv-card.rk826-fs-tile', ov);
      if (t) {
        var v = q('video', t), im = q('img', t);
        var nmEl = q('.tr-cctv-name', t);
        var nm = (nmEl && nmEl.textContent) || (id('rk826FsTtl') && id('rk826FsTtl').textContent) || '도로 CCTV';
        return { kind: 'tile', root: t, media: (v && (v.currentSrc || v.src || v.readyState >= 1)) ? v : (v || im), video: !!v, name: String(nm).trim() };
      }
    }
    var cp = id('cctv-player');
    if (cp && cp.classList.contains('rk-fs')) {
      var v2 = id('cctv-video'), im2 = id('cctv-video2');
      var n2 = id('cctv-now-name');
      return { kind: 'cctvfs', root: cp, media: v2 || im2, video: !!v2, name: String((n2 && n2.textContent) || '도로 CCTV').trim() };
    }
    var tf = id('rk814-tilefs');
    if (tf && !tf.hidden) {
      var tile = q('#cctv-room .rkc-rt.rk814-in-fs') || q('.rkc-rt.rk814-in-fs') || q('.rk860-tfs-tile');
      var v3 = tile ? q('.rkc-rt-v', tile) : null, i3 = tile ? q('.rkc-rt-img', tile) : null;
      var n3 = tile ? q('.rkc-rt-nm', tile) : null;
      return { kind: 'room', root: tf, media: v3 || i3, video: !!v3, name: String((n3 && n3.textContent) || '도로 CCTV').trim() };
    }
    var vf = id('rk860sVfs');
    if (vf && !vf.hidden) {
      var stg = id('rk860sVfsStage');
      var m4 = stg ? q('video, img', stg) : null;
      var n4 = id('rk860sVfsTtl');
      return { kind: 'vfs', root: vf, media: m4, video: !!(m4 && m4.tagName === 'VIDEO'), name: String((n4 && n4.textContent) || '도로 CCTV').trim() };
    }
    return null;
  }
  function zoomOf(fs) {
    if (!fs) return 1;
    try {
      if (fs.kind === 'tile') { var st = window.__rk847 && window.__rk847.state && window.__rk847.state(); return Number(st && st.cctv && st.cctv.zoom) || 1; }
      if (fs.kind === 'cctvfs') { var v = id('cctv-video'); var z = v && v.__rk860Zoom; return z ? Number(z.z) || 1 : 1; }
      if (fs.kind === 'room') { var m = q('#cctv-room .rkc-rt.rk814-in-fs .rkc-rt-v, #cctv-room .rkc-rt.rk814-in-fs .rkc-rt-img, .rkc-rt.rk814-in-fs .rkc-rt-v, .rkc-rt.rk814-in-fs .rkc-rt-img'); var z2 = m && m.__rk860Zoom; return z2 ? Number(z2.z) || 1 : 1; }
      if (fs.kind === 'vfs') { var m2 = q('#rk860sVfsStage > video, #rk860sVfsStage > img'); var z3 = m2 && m2.__rk860Zoom; return z3 ? Number(z3.z) || 1 : 1; }
    } catch (e0) {}
    return 1;
  }
  function resetZoomOf(fs) {
    if (!fs) return;
    try {
      if (fs.kind === 'tile') { if (window.__rk847 && window.__rk847.cctvSetZoom) window.__rk847.cctvSetZoom(1); }
      else { var z = fs.media && fs.media.__rk860Zoom; if (z && z.reset) z.reset(); }
    } catch (e0) {}
  }
  function placePip(kind) {
    var pb = id('rk857PipBtn'); if (!pb) return;
    try {
      if (kind === 'cctvfs') {
        if (pb.style.getPropertyValue('right') !== '44px' || pb.style.getPropertyValue('top') !== '8px' || pb.style.getPropertyValue('left') !== 'auto') {
          pb.style.setProperty('left', 'auto', 'important');
          pb.style.setProperty('right', '44px', 'important');
          pb.style.setProperty('top', '8px', 'important');
          S.pipFix++;
        }
      } else if (kind === 'tile') {
        if (pb.style.getPropertyValue('right') !== 'auto' || pb.style.getPropertyValue('top') !== '54px' || pb.style.getPropertyValue('left') !== '8px') {
          pb.style.setProperty('left', '8px', 'important');
          pb.style.setProperty('top', '54px', 'important');
          pb.style.setProperty('right', 'auto', 'important');
          S.pipFix++;
        }
      }
    } catch (e0) {}
  }
  function ensurePipObserver() {
    var pb = id('rk857PipBtn');
    if (pb && !pb.__rk860wObs) {
      pb.__rk860wObs = 1;
      try {
        new MutationObserver(function () {
          var fs = fsInfo();
          if (fs && (fs.kind === 'cctvfs' || fs.kind === 'tile') && !REC.on) placePip(fs.kind);
        }).observe(pb, { attributes: true, attributeFilter: ['style'] });
      } catch (e0) {}
    }
  }

  /* ── 기록 알약(하단 중앙) · 저장 토스트 · 보기 모달 ─────────────────────── */
  function ensureDom() {
    if (!id('rk860wRecPill')) {
      var p = document.createElement('button');
      p.type = 'button'; p.id = 'rk860wRecPill'; p.className = 'rk860w-pill'; p.hidden = true;
      p.setAttribute('aria-label', '이 CCTV 영상 녹화 시작');
      p.innerHTML = '<i class="rk860w-rec-dot" aria-hidden="true"></i><span class="rk860w-rec-tx" id="rk860wRecTx">녹화</span><span class="rk860w-rec-time" id="rk860wRecTime" hidden></span>';
      p.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        recPillClick();
      });
      (document.body || H).appendChild(p);
    }
    if (!id('rk860wRecToast')) {
      var t = document.createElement('div');
      t.id = 'rk860wRecToast'; t.hidden = true; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      t.innerHTML = '<span class="rk860w-tt" id="rk860wToastTx">저장됨</span><i class="rk860w-sep" aria-hidden="true">·</i>'
        + '<button type="button" data-rk860w-act="view">보기</button><button type="button" data-rk860w-act="del">삭제</button>';
      t.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk860w-act]') : null; if (!b) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        var act = b.getAttribute('data-rk860w-act');
        if (act === 'view') { if (REC.lastSavedId) openRecView(REC.lastSavedId); hideToast(); }
        else if (act === 'del') { deleteLastRec(); }
      });
      (document.body || H).appendChild(t);
    }
    if (!id('rk860wView')) {
      var v = document.createElement('div');
      v.id = 'rk860wView'; v.hidden = true;
      v.innerHTML = '<div class="rk860w-view-hd"><b id="rk860wViewTtl">지난 녹화 보기</b><button type="button" class="rk860w-view-x" id="rk860wViewX">✕ 닫기</button></div>'
        + '<div class="rk860w-view-stage"><video id="rk860wViewVid" controls playsinline></video></div>';
      v.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('#rk860wViewX')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeRecView(true); }
      });
      (document.body || H).appendChild(v);
    }
  }
  function recToast(msg, showBtns) {
    var t = id('rk860wRecToast'); if (!t) return;
    var tx = id('rk860wToastTx'); if (tx) tx.textContent = msg || '저장됨';
    var btns = qa('[data-rk860w-act]', t);
    for (var i = 0; i < btns.length; i++) btns[i].hidden = !showBtns;
    var sep = q('.rk860w-sep', t); if (sep) sep.hidden = !showBtns;
    t.hidden = false;
    try { clearTimeout(t._rk860wt); t._rk860wt = setTimeout(function () { t.hidden = true; }, showBtns ? 3000 : 1400); } catch (e0) {}
  }
  function hideToast() { var t = id('rk860wRecToast'); if (t) { try { clearTimeout(t._rk860wt); } catch (e0) {} t.hidden = true; } }

  /* ══════════════════════════════════════════════════════════════════════════
     녹화기 — 전체화면 영상 1개 · 시간 제한 없음 · 정지 시 자동 저장
     ══════════════════════════════════════════════════════════════════════════ */
  var REC = {
    on: false, mr: null, chunks: [], bytes: 0, t0: 0, at: 0, dur: 0,
    timer: 0, drawTimer: 0, cv: null, ctx: null, media: null, stream: null,
    kind: '', name: '', mime: '', drew: 0, drawErr: '', limit: false,
    lastSavedId: '', lastBlob: null, lastBlobUrl: '', lastMeta: null, saving: false
  };

  function pickMime() {
    try {
      if (!window.MediaRecorder || !window.MediaRecorder.isTypeSupported) return '';
      var list = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
      for (var i = 0; i < list.length; i++) { if (window.MediaRecorder.isTypeSupported(list[i])) return list[i]; }
    } catch (e0) {}
    return '';
  }
  function drawFrame() {
    var cv = REC.cv, cx = REC.ctx, m = REC.media;
    if (!cv || !cx || !m) return;
    try {
      if (m.tagName === 'VIDEO') {
        if (m.videoWidth && m.videoHeight && m.readyState >= 2) { cx.drawImage(m, 0, 0, cv.width, cv.height); REC.drew++; }
      } else if (m.tagName === 'IMG') {
        if (m.naturalWidth) { cx.drawImage(m, 0, 0, cv.width, cv.height); REC.drew++; }
      }
    } catch (e) { REC.drawErr = String(e && e.message || e).slice(0, 90); }
  }
  function recPillClick() {
    if (REC.on) { stopRec('user'); return; }
    startRec();
  }
  function startRec() {
    if (REC.on) return false;
    var fs = fsInfo(); if (!fs || !fs.media) { try { setToast('녹화할 영상이 아직 준비되지 않았어요.'); } catch (e0) {} return false; }
    if (!window.MediaRecorder) { try { setToast('이 브라우저는 영상 녹화를 지원하지 않아요.'); } catch (e1) {} return false; }
    var m = fs.media;
    var w = (m.tagName === 'VIDEO' ? m.videoWidth : m.naturalWidth) || 0;
    var h = (m.tagName === 'VIDEO' ? m.videoHeight : m.naturalHeight) || 0;
    if (!w || !h) { w = 640; h = 360; }
    var maxW = 1280;
    if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var cx = cv.getContext('2d');
    if (!cx) { try { setToast('녹화를 시작할 수 없어요.'); } catch (e2) {} return false; }
    var stream = null;
    try { stream = cv.captureStream(15); } catch (e3) { stream = null; }
    if (!stream) { try { if (typeof m.captureStream === 'function') stream = m.captureStream(); } catch (e4) { stream = null; } }
    if (!stream) { try { setToast('이 영상은 녹화할 수 없어요.'); } catch (e5) {} return false; }

    REC.cv = cv; REC.ctx = cx; REC.media = m; REC.stream = stream; REC.drew = 0; REC.drawErr = '';
    REC.chunks = []; REC.bytes = 0; REC.limit = false; REC.saving = false;
    REC.at = now(); REC.t0 = REC.at; REC.kind = fs.kind; REC.name = fs.name || '도로 CCTV';
    var mime = pickMime();
    var opts = { videoBitsPerSecond: 2000000 };
    if (mime) opts.mimeType = mime;
    var mr;
    try { mr = new window.MediaRecorder(stream, opts); }
    catch (e6) { try { mr = new window.MediaRecorder(stream); } catch (e7) { try { setToast('녹화를 시작할 수 없어요.'); } catch (e8) {} return false; } }
    REC.mr = mr; REC.mime = mr.mimeType || mime || 'video/webm';
    mr.ondataavailable = function (ev) {
      try {
        if (ev.data && ev.data.size) { REC.chunks.push(ev.data); REC.bytes += ev.data.size; }
      } catch (e0) {}
    };
    mr.onerror = function () { REC.limit = true; try { stopRec('error'); } catch (e0) {} };
    mr.onstop = function () { try { finishRec(); } catch (e0) { logErr('finishRec', e0); } };
    try { mr.start(1000); } catch (e9) { try { setToast('녹화를 시작할 수 없어요.'); } catch (e10) {} return false; }

    drawFrame();
    REC.drawTimer = setInterval(drawFrame, 66);
    REC.on = true; S.recStarts++; S.lastRec = { at: REC.at, kind: REC.kind, name: REC.name };
    REC.timer = setInterval(recTick, 250);
    setAttr('data-rk860w-rec', '1');
    paintRecPill();
    /* LIFO — 녹화 1겹: 뒤로가기 → 녹화 정지(자동 저장) 후 전체화면 유지 */
    try {
      if (window.rkHistPushFn) window.rkHistPushFn('rk860w-rec', function () { stopRec('back'); });
      REC.hist = true;
    } catch (e11) {}
    return true;
  }
  function recTick() {
    if (!REC.on) return;
    var el = id('rk860wRecTime');
    if (el) { var tx = hms((now() - REC.t0) / 1000); if (el.textContent !== tx) el.textContent = tx; }
    /* 메모리/저장 안전 한도 — 이때만 자동 저장 후 종료 */
    if (REC.bytes >= REC_BYTE_LIMIT) {
      REC.limit = true; REC.limitMsg = '메모리 한도에 도달해 지금까지 녹화를 자동 저장했어요';
      try { stopRec('limit'); } catch (e0) {}
    }
  }
  function stopRec(why) {
    if (!REC.on) return;
    REC.on = false;
    REC.why = why || 'user';
    try { clearInterval(REC.timer); } catch (e0) {}
    try { clearInterval(REC.drawTimer); } catch (e1) {}
    try { if (REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); } catch (e2) { try { finishRec(); } catch (e3) {} }
    try { setAttr('data-rk860w-rec', ''); } catch (e4) {}
    if (REC.hist) { REC.hist = false; try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk860w-rec'); } catch (e5) {} }
    paintRecPill();
    S.recStops++;
  }
  function finishRec() {
    var chunks = REC.chunks; REC.chunks = [];
    var dur = Math.max(1, Math.round((now() - REC.t0) / 1000));
    var at = REC.at, kind = REC.kind, name = REC.name;
    try { if (REC.mr) { REC.mr.ondataavailable = null; REC.mr.onstop = null; REC.mr.onerror = null; } } catch (e0) {}
    REC.mr = null;
    if (!chunks.length) {
      if (REC.why !== 'limit') recToast('녹화된 내용이 없어요', false);
      return;
    }
    var type = chunks[0] && chunks[0].type ? chunks[0].type : REC.mime || 'video/webm';
    var blob = null;
    try { blob = new Blob(chunks, { type: type }); } catch (e1) { blob = chunks[0]; }
    REC.lastBlob = blob; REC.lastMeta = { at: at, dur: dur, name: name, kind: kind, size: blob.size || 0, mime: type };
    REC.dur = dur;
    REC.lastSavedId = '';
    REC.saving = true;
    /* 보관함(rkArchSave) 기본 토스트는 잠시 끄고 우리 «저장됨 · [보기] [삭제]» 토스트만 3초 표시 */
    window.__rk860wMuteToast = 1;
    var tmr = setTimeout(function () { window.__rk860wMuteToast = 0; }, 6000);
    var done = function (ok) {
      try { clearTimeout(tmr); } catch (e2) {}
      REC.saving = false; window.__rk860wMuteToast = 0;
      var rec = null;
      try { var mt = (window.rkArch && window.rkArch.meta) || []; for (var i = 0; i < mt.length; i++) { if (mt[i] && mt[i].at === at) { rec = mt[i]; break; } } } catch (e3) {}
      if (rec) REC.lastSavedId = rec.id;
      if (ok && rec) S.recSaved++;
      REC.lastOk = !!ok;
      if (REC.why === 'limit' && REC.limitMsg) { recToast(REC.limitMsg, true); }
      else recToast(ok ? '저장됨' : '저장 실패', !!ok);
    };
    try {
      if (window.rkArchSave) window.rkArchSave(blob, { at: at, dur: dur, name: name.slice(0, 60), slot: 1, kind: 'manual' }, done);
      else { done(false); }
    } catch (e4) { logErr('save', e4); done(false); }
  }
  function deleteLastRec() {
    var rid = REC.lastSavedId;
    if (!rid) { hideToast(); return; }
    REC.lastSavedId = '';
    try {
      if (id('rk860wView') && !id('rk860wView').hidden) closeRecView(false);
      if (window.rkArchDelIds) window.rkArchDelIds([rid], function () {
        try { if (window.rkArchLoad) window.rkArchLoad(function () { try { if (window.rkArchRender) window.rkArchRender(); } catch (e0) {} }); } catch (e1) {}
      });
    } catch (e2) {}
    S.recDeleted++;
    recToast('삭제됨', false);
  }
  function openRecView(rid) {
    var v = id('rk860wView'), vv = id('rk860wViewVid');
    if (!v || !vv) return;
    try { if (REC.lastBlobUrl) URL.revokeObjectURL(REC.lastBlobUrl); } catch (e0) {}
    REC.lastBlobUrl = '';
    var ttl = id('rk860wViewTtl');
    if (ttl) ttl.textContent = (REC.lastMeta && REC.lastMeta.name ? REC.lastMeta.name : '지난 녹화') + ' — ' + hms((REC.lastMeta && REC.lastMeta.dur) || 0);
    var play = function (blob) {
      if (!blob) return;
      try { REC.lastBlobUrl = URL.createObjectURL(blob); } catch (e1) { return; }
      vv.src = REC.lastBlobUrl;
      v.hidden = false;
      try { var p = vv.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    };
    if (REC.lastBlob && REC.lastMeta && rid === REC.lastSavedId) play(REC.lastBlob);
    else if (window.rkArchBlob) window.rkArchBlob(rid, play);
    if (!v.__rk860wHist) {
      v.__rk860wHist = 1;
      try { if (window.rkHistPushFn) window.rkHistPushFn('rk860w-view', function () { closeRecView(false); }); } catch (e3) {}
    }
  }
  function closeRecView(withHist) {
    var v = id('rk860wView'), vv = id('rk860wViewVid');
    if (!v || v.hidden) return;
    v.hidden = true;
    try { if (vv) { vv.pause(); vv.removeAttribute('src'); try { vv.load(); } catch (e0) {} } } catch (e1) {}
    try { if (REC.lastBlobUrl) { URL.revokeObjectURL(REC.lastBlobUrl); REC.lastBlobUrl = ''; } } catch (e2) {}
    if (v.__rk860wHist) { v.__rk860wHist = 0; if (withHist) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk860w-view'); } catch (e3) {} } }
  }
  function paintRecPill() {
    var p = id('rk860wRecPill'); if (!p) return;
    var tx = id('rk860wRecTx'), tm = id('rk860wRecTime');
    if (REC.on) {
      p.classList.add('is-rec'); p.setAttribute('aria-label', '녹화 중지 — 지금까지 녹화를 저장합니다');
      if (tx) tx.hidden = true;
      if (tm) { tm.hidden = false; tm.textContent = hms((now() - REC.t0) / 1000); }
    } else {
      p.classList.remove('is-rec'); p.setAttribute('aria-label', '이 CCTV 영상 녹화 시작');
      if (tx) tx.hidden = false;
      if (tm) { tm.hidden = true; tm.textContent = ''; }
    }
  }

  /* ── 전체화면 상태 동기(속성 · 알약 표시 · 줌/녹화 LIFO 겹) ─────────────── */
  function syncFs() {
    ensurePipObserver();
    var fs = fsInfo();
    var kind = fs ? fs.kind : '';
    if (kind !== S.fs) { S.fsPrev = S.fs; S.fs = kind; }
    setAttr('data-rk860w-fs', kind);

    /* 녹화 중에 전체화면이 닫히면(예: 외부 스크립트가 닫음) 자동 정지·저장 */
    if (REC.on && kind !== REC.kind) { try { stopRec('closed'); } catch (e0) {} }

    var z = fs ? zoomOf(fs) : 1;
    var zoomed = z > 1.001;
    setAttr('data-rk860w-zoom', zoomed ? '1' : '');

    /* 줌 1겹 LIFO — 확대 상태에서 뒤로가기 → 먼저 1.0× 로 복귀 */
    if (zoomed && !S.zoomHist) {
      S.zoomHist = true;
      try { if (window.rkHistPushFn) window.rkHistPushFn('rk860w-zoom', function () { resetZoomOf(fsInfo() || fs); }); } catch (e1) {}
    } else if (!zoomed && S.zoomHist) {
      S.zoomHist = false;
      try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk860w-zoom'); } catch (e2) {}
    }
    if (!fs && REC.on) { try { stopRec('closed'); } catch (e3) {} }

    /* 하단 [● 녹화] 알약 */
    var pill = id('rk860wRecPill');
    if (pill) {
      var show = !!fs && (fs.kind === 'tile' || fs.kind === 'cctvfs' || fs.kind === 'room' || fs.kind === 'vfs');
      if (pill.hidden === show) pill.hidden = !show;
      if (show && !REC.on) paintRecPill();
      if (show && fs && fs.kind === 'cctvfs') placePip('cctvfs');
      if (show && fs && fs.kind === 'tile') placePip('tile');
    }
  }

  /* ── 상단 바(앱바) 5칸 — 도로 CCTV 시트 열림 상태 ───────────────────────── */
  function syncAppbar() {
    var cp = id('cctv-player');
    var sheet = id('cctv-sheet');
    var sheetOn = !!(sheet && !sheet.hidden);
    var want = (viewNow() === 'cctv' || H.getAttribute('data-rko') === 'cctvfull') && sheetOn && !(cp && cp.classList.contains('rk-fs')) && !S.fs;
    if (want !== S.appbar) { S.appbar = want; setAttr('data-rk860w-appbar', want ? '1' : ''); }
  }
  /* ── «레키 · 꺼내는 중…» 알약이 떠 있을 때 상단 여백 정리 ─────────────────── */
  function syncPillAttr() {
    var pl = id('rk860gPill');
    if (pl && !pl.__rk860wObs) {
      pl.__rk860wObs = 1;
      try { new MutationObserver(function () { syncPillAttr(); }).observe(pl, { attributes: true, attributeFilter: ['class'] }); } catch (e0) {}
    }
    var on = !!(pl && pl.classList.contains('is-on'));
    if (on) {
      S.pillOffAt = 0;
      if (!S.pillAttr) { S.pillAttr = true; setAttr('data-rk860w-pill', '1'); }
    } else {
      /* 꺼지자마자 여백이 되돌아가면 페이드아웃 중인 알약이 탭을 덮는 순간이 생긴다 → 450ms 유지 */
      if (!S.pillOffAt) S.pillOffAt = now();
      if (S.pillAttr && (now() - S.pillOffAt) > 450) { S.pillAttr = false; setAttr('data-rk860w-pill', ''); }
    }
  }

  /* ── 실폰 #201306 ① 관심 CCTV 버튼 글자 노드 1개로 고정(svg·span 재작성 깜빡임 원인 제거 보조) ── */
  function ensureFavBtn() {
    var fav = id('cctv-favadd');
    if (!fav) return;
    if (fav.querySelector('.rk860w-fav-tx')) return;
    var tx = String(fav.textContent || '').trim();
    if (!tx) return;
    fav.innerHTML = '<span class="rk860w-fav-tx">' + esc(tx) + '</span>';
  }

  /* ── 4+1 «시내도로» 빈 타일 첫 줄 잘림 보정(측정) ───────────────────────── */
  function fixCityWait() {
    var tiles = qa('#cctv-room .rkc-rt.rkc-city-wait');
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i], hd = q('.rkc-rt-hd', t), st = q('.rkc-rt-st', t);
      if (!hd || !st) continue;
      var hr = hd.getBoundingClientRect(), sr = st.getBoundingClientRect();
      var need = Math.ceil(hr.height) + 8;
      if (sr.top < hr.bottom + 2) {
        st.style.setProperty('top', need + 'px', 'important');
        st.style.setProperty('bottom', '4px', 'important');
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { ensureHomeRekki(); } catch (e0) { logErr('home', e0); }
    try { ensureGuideLast(); } catch (e1) { logErr('guide', e1); }
    try { ensureDom(); } catch (e2) { logErr('dom', e2); }
    try { ensureMiniVideos(); } catch (e3) { logErr('mini', e3); }
    try { syncFs(); } catch (e4) { logErr('fs', e4); }
    try { syncAppbar(); } catch (e5) { logErr('appbar', e5); }
    try { syncPillAttr(); } catch (e6) { logErr('pill', e6); }
    try { ensureFavBtn(); } catch (e7) { logErr('fav', e7); }
    try { fixCityWait(); } catch (e8) { logErr('city', e8); }
  }

  /* setToast 래퍼 — 우리 저장 토스트가 뜰 때 기본 토스트를 잠시 끈다 */
  function wrapToast() {
    try {
      if (typeof window.setToast !== 'function' || window.setToast.__rk860w) return;
      var orig = window.setToast;
      var w = function () { if (window.__rk860wMuteToast) return; return orig.apply(this, arguments); };
      w.__rk860w = 1; w.__orig = orig;
      window.setToast = w;
    } catch (e0) {}
  }

  function boot() {
    try { wrapToast(); } catch (e0) {}
    try { ensureDom(); } catch (e1) {}
    tick();
    setInterval(tick, 150);
    setTimeout(wrapToast, 800);
    setTimeout(wrapToast, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ── 검증 API ─────────────────────────────────────────────────────────── */
  window.__rk860w = {
    ver: V,
    tick: tick,
    guideLast: ensureGuideLast,
    state: function () {
      var b = id('rk860vRekki');
      var v = b ? q('.rk860w-rk-vid', b) : null;
      var fb = b ? q('.rk860w-rk-fb', b) : null;
      var fs = fsInfo();
      var z = fs ? zoomOf(fs) : 1;
      var T = window.__talk || {};
      var vis = (T.PF_VISIBLE_ORDER || []).slice(), ord = (T.PF_DECK_ORDER || []).slice();
      var st = tstate();
      var curKey = ord[st.pfIdx | 0] || '';
      var vi = vis.indexOf(curKey);
      return {
        ver: V, ticks: S.ticks, reorders: S.reorders, errors: S.errors.slice(),
        home: {
          btn: !!b, vok: !!(b && b.classList.contains('rk860w-vok')),
          vidSrc: v ? String(v.currentSrc || (v.querySelector('source') || {}).src || '') : null,
          vidReady: v ? v.readyState : -1, vidPaused: v ? v.paused : null, vidW: v ? v.videoWidth : 0, vidH: v ? v.videoHeight : 0,
          vidTime: v ? Math.round((v.currentTime || 0) * 100) / 100 : null,
          fbSrc: fb ? fb.getAttribute('src') : null,
          btnRect: rectOf(b), sirenAnim: b && q('.rk860w-siren', b) ? getComputedStyle(q('.rk860w-siren', b)).animationName : null,
          beamAnim: b && q('.rk860w-beam', b) ? getComputedStyle(q('.rk860w-beam', b)).animationName : null,
          beforeAnim: b ? getComputedStyle(b, '::before').animationName : null,
          typed: H.getAttribute('data-rk860v-typed')
        },
        mini: {
          avaVok: !!(q('#rk860gPill .rk860g-ava') && q('#rk860gPill .rk860g-ava').classList.contains('rk860w-vok')),
          avaSrc: (q('#rk860gPill .rk860g-ava video source') || {}).src || null,
          ldCount: qa('.rk-ld-walk').length, ldVok: qa('.rk-ld-walk.rk860w-vok').length,
          ldSrc: (q('.rk-ld-walk video source') || {}).src || null
        },
        carousel: {
          order: ord, visible: vis, curKey: curKey, visIdx: vi + 1, visCount: vis.length, guideLast: vis[vis.length - 1] === 'guide',
          count: (id('pfCount') || {}).textContent || '',
          deckDomLast: (function () { var d = id('pfDeck'); return d && d.lastElementChild ? d.lastElementChild.getAttribute('data-pf') : null; })()
        },
        fs: {
          kind: S.fs, zoom: Math.round(z * 100) / 100, zoomed: z > 1.001,
          attrs: { fs: H.getAttribute('data-rk860w-fs') || '', zoom: H.getAttribute('data-rk860w-zoom') || '', rec: H.getAttribute('data-rk860w-rec') || '', appbar: H.getAttribute('data-rk860w-appbar') || '', pill: H.getAttribute('data-rk860w-pill') || '' },
          pill: (function () { var p = id('rk860wRecPill'); if (!p) return null; return { hidden: p.hidden, cls: p.className, tx: p.innerText.replace(/\s+/g, ' ').trim(), rect: rectOf(p) }; })(),
          toast: (function () { var t = id('rk860wRecToast'); if (!t) return null; return { hidden: t.hidden, tx: t.innerText.replace(/\s+/g, ' ').trim(), rect: rectOf(t), btns: qa('[data-rk860w-act]', t).map(function (b) { return { act: b.getAttribute('data-rk860w-act'), hidden: b.hidden, rect: rectOf(b) }; }) }; })(),
          view: (function () { var v = id('rk860wView'); if (!v) return null; var vv = id('rk860wViewVid'); return { hidden: v.hidden, src: vv ? (vv.currentSrc || vv.src || '') : '', dur: vv ? vv.duration : 0 }; })()
        },
        rec: {
          on: REC.on, chunks: REC.chunks.length, bytes: REC.bytes, drew: REC.drew, drawErr: REC.drawErr, t0: REC.t0, dur: REC.dur,
          why: REC.why || '', lastSavedId: REC.lastSavedId, lastOk: REC.lastOk === undefined ? null : REC.lastOk, kind: REC.kind, name: REC.name,
          limit: REC_BYTE_LIMIT, hist: !!REC.hist, saved: S.recSaved, deleted: S.recDeleted, starts: S.recStarts, stops: S.recStops
        },
        histStack: (function () { try { return (window.__talk && window.__talk.stack) ? window.__talk.stack() : null; } catch (e) { return null; } })()
      };
    },
    /* 녹화 시작/정지 직접 호출(테스트용) */
    startRec: startRec, stopRec: stopRec,
    resetZoom: function () { resetZoomOf(fsInfo()); },
    toast: recToast
  };
})();
