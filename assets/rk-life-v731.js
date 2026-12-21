/* ══════════════════════════════════════════════════════════════════════════
   v731 (사장님 지시) — 「생활편의」 통합 메뉴 + "만능" 두 글자 호출 + 스캔 레이저
   · ① 운전·차량 7종  ② 주부·생활·2040·매장 7종 — 메뉴탭(전체 메뉴) 배너 · 사용탭(이용설명서)
   · 말로 "만능"(두 글자) / "만능 켜" / "만능 열어" → AI 만능카메라 즉시 실행 + 레키 눈 크게(pope)
   · 사진/문서를 찍어 분석하는 동안 방금 찍은 사진 위로 레키 눈에서 나온 스캔 레이저 빔이
     좌우·상하로 훑고 지나가는 연출(#rklz)을 보여 준 뒤 결과를 출력한다.
   · 말로 "생활편의 열어줘" → 생활편의 통합 메뉴
   이모지 금지 — 그림문자 없이 앱의 SVG 아이콘(#i-...)만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkLife731) return;
  window.__rkLife731 = 1;

  var V = 'v731';
  var WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var K_LEDGER = 'rk-life-ledger-v731';
  var K_PILLAR = 'rk-life-pillar-v731';
  var K_VIEWS = 'rk-life-views-v731';

  /* ── 0. 작은 도구들 ───────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ico(id, w) {
    var z = w || 15;
    return '<svg class="rk-ico" width="' + z + '" height="' + z + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
      + '<use href="#' + id + '"/></svg>';
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); else if (typeof window.toast === 'function') window.toast(m); } catch (e) {} }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function won(n) { n = Math.round(Number(n) || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
  function hasRoom() { try { var v = $('rk-vs'); return !!(v && !v.hidden); } catch (e) { return false; } }

  /* TTS — 이 모듈 전용(앱 음성 상태를 건드리지 않는다) */
  function speakTxt(t) {
    var s = String(t || '').trim();
    if (!s) return;
    try {
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { toast('이 브라우저는 음성 읽기를 지원하지 않아요.'); return; }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(s.replace(/\s+/g, ' ').slice(0, 400));
      u.lang = 'ko-KR'; u.rate = 0.96; u.pitch = 1.05;
      window.speechSynthesis.speak(u);
    } catch (e) { toast('소리로 읽지 못했어요.'); }
  }
  function stopSpeak() { try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} }

  /* 음성 받아쓰기 한 번 */
  function micOnce(btn, cb) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('이 브라우저는 음성 입력을 지원하지 않아요.'); return; }
    try {
      var rec = new SR();
      rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
      var old = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = '듣는 중…'; }
      rec.onresult = function (ev) {
        var txt = String((ev && ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '').trim();
        if (txt) cb(txt);
      };
      rec.onerror = function () { toast('잘 듣지 못했어요 — 한 번 더 말해 주세요.'); };
      rec.onend = function () { if (btn) { btn.disabled = false; btn.textContent = old || '말로'; } };
      rec.start();
    } catch (e) { if (btn) { btn.disabled = false; } toast('마이크를 열지 못했어요.'); }
  }

  /* 사진 → 압축 JPEG dataURL */
  function compressPhoto(file, maxW, q, cb) {
    if (!file) { cb(''); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var src = String(rd.result || '');
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var mw = maxW || 1400;
          if (w > mw) { h = Math.round(h * mw / w); w = mw; }
          var cv = document.createElement('canvas'); cv.width = Math.max(1, w); cv.height = Math.max(1, h);
          var cx = cv.getContext('2d');
          cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, h);
          cx.drawImage(img, 0, 0, w, h);
          cb(cv.toDataURL('image/jpeg', q || 0.82));
        } catch (e) { cb(src); }
      };
      img.onerror = function () { cb(src); };
      img.src = src;
    };
    rd.onerror = function () { cb(''); };
    rd.readAsDataURL(file);
  }

  function photoInputs(pfx) {
    return '<input type="file" id="' + pfx + '-file-cam" accept="image/*" capture="environment" style="display:none">'
      + '<input type="file" id="' + pfx + '-file-gal" accept="image/*" multiple style="display:none">';
  }
  function photoButtons(pfx, camLabel, galLabel) {
    return '<div class="rklh-row">'
      + '<button type="button" class="rklh-btn pri" id="' + pfx + '-cam">' + ico('i-camera', 15) + ' ' + (camLabel || '사진 찍기') + '</button>'
      + '<button type="button" class="rklh-btn ghost" id="' + pfx + '-gal">' + ico('i-image', 15) + ' ' + (galLabel || '갤러리에서 고르기') + '</button>'
      + '</div>' + photoInputs(pfx);
  }
  function bindPhoto(pfx, cb, multi) {
    ['cam', 'gal'].forEach(function (t) {
      var b = $(pfx + '-' + t), f = $(pfx + '-file-' + t);
      if (!b || !f) return;
      b.addEventListener('click', function (ev) { if (ev) ev.preventDefault(); try { f.value = ''; f.click(); } catch (e) {} });
      f.addEventListener('change', function () {
        var fl = this.files ? [].slice.call(this.files) : [];
        if (!fl.length) return;
        if (multi) { cb(fl); return; }
        compressPhoto(fl[0], 1400, 0.82, function (d) { if (d) cb(d, fl[0]); });
      });
    });
  }

  function geoGet(cb) {
    try {
      if (!navigator.geolocation) { cb(null, '이 기기에서는 위치를 쓸 수 없어요.'); return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        cb({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }, '');
      }, function () { cb(null, '위치 권한이 꺼져 있어요 — 허용하면 도로명 주소가 자동으로 들어갑니다.'); }, { enableHighAccuracy: true, timeout: 7000, maximumAge: 60000 });
    } catch (e) { cb(null, '위치를 가져오지 못했어요.'); }
  }
  function reverseKo(lat, lng, cb) {
    var done = false;
    var fin = function (t) { if (done) return; done = true; cb(t || ''); };
    var fallback = function () { try { if (typeof window.rkNowPlaceName === 'function') { var p = window.rkNowPlaceName(); if (p) { fin(p); return; } } } catch (e) {} fin(''); };
    try {
      var ctl = window.AbortController ? new AbortController() : null;
      var tm = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} fallback(); }, 4500);
      fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + lat + '&lon=' + lng + '&accept-language=ko&zoom=18', ctl ? { signal: ctl.signal } : undefined)
        .then(function (r) { return r.json(); }).then(function (j) {
          clearTimeout(tm);
          var a = (j && j.address) || {};
          var road = String(a.road || '') + (a.house_number ? (' ' + a.house_number) : '');
          var tail = [a.city || a.province || a.state || '', a.borough || a.county || a.city_district || a.suburb || a.quarter || a.neighbourhood || a.village || a.town || ''].filter(Boolean).join(' ');
          var full = [tail, road].filter(Boolean).join(' ');
          if (!full) full = String((j && (j.display_name || j.name)) || '');
          if (!full) { fallback(); return; }
          fin(full);
        }).catch(function () { clearTimeout(tm); fallback(); });
    } catch (e) { fallback(); }
  }

  /* ── 1. 레키 스캔 레이저 연출 (#rklz) ─────────────────────────────────── */
  var SCAN = { on: false, raf: 0, t0: 0, t0d: 0, doneAt: 0, el: null, box: null, stage: null, img: null, cv: null, ctx: null, tx: null, pct: null, eye1: null, eye2: null, hideT: 0, endT: 0, label: '' };

  function buildScan() {
    if (SCAN.el) return;
    var d = document.createElement('div');
    d.id = 'rklz'; d.className = 'rklz'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '레키가 사진을 스캔하고 있어요');
    d.innerHTML = '<div class="rklz-box" id="rklz-box">'
      + '<div class="rklz-rekki" aria-hidden="true"><span class="rklz-eye" id="rklz-eye1"><i></i></span><span class="rklz-eye" id="rklz-eye2"><i></i></span></div>'
      + '<div class="rklz-stage" id="rklz-stage"><img id="rklz-img" alt="스캔 중인 사진"></div>'
      + '<canvas class="rklz-cv" id="rklz-cv" aria-hidden="true"></canvas>'
      + '<div class="rklz-status" aria-live="polite"><span class="rklz-dot" aria-hidden="true"></span><b id="rklz-tx">레키가 스캔하고 있어요</b><i id="rklz-pct">0%</i></div>'
      + '</div>';
    document.body.appendChild(d);
    SCAN.el = d; SCAN.box = $('rklz-box'); SCAN.stage = $('rklz-stage'); SCAN.img = $('rklz-img');
    SCAN.cv = $('rklz-cv'); SCAN.ctx = SCAN.cv.getContext('2d'); SCAN.tx = $('rklz-tx'); SCAN.pct = $('rklz-pct');
    SCAN.eye1 = $('rklz-eye1'); SCAN.eye2 = $('rklz-eye2');
  }

  function scanNow() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  function rkScanStart(src, label) {
    buildScan();
    clearTimeout(SCAN.hideT); clearTimeout(SCAN.endT);
    SCAN.on = true; SCAN.t0 = scanNow(); SCAN.t0d = Date.now(); SCAN.doneAt = 0;
    SCAN.label = label || '레키가 스캔하고 있어요';
    if (SCAN.tx) SCAN.tx.textContent = SCAN.label;
    if (SCAN.pct) SCAN.pct.textContent = '0%';
    try { SCAN.el.classList.remove('done'); } catch (e0) {}
    SCAN.el.hidden = false;
    try {
      SCAN.img.onload = function () { /* 크기는 CSS 가 맞춘다 */ };
      SCAN.img.src = src || '';
    } catch (e1) {}
    if (!SCAN.raf) SCAN.raf = requestAnimationFrame(loopScan);
    return true;
  }

  function loopScan(ts) {
    if (!SCAN.on) { SCAN.raf = 0; return; }
    try { drawScan(ts); } catch (e) {}
    SCAN.raf = requestAnimationFrame(loopScan);
  }

  function drawScan(ts) {
    var cv = SCAN.cv, ctx = SCAN.ctx;
    if (!cv || !ctx || !SCAN.box || !SCAN.stage) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = SCAN.box.clientWidth, H = SCAN.box.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var br = SCAN.box.getBoundingClientRect(), sr = SCAN.stage.getBoundingClientRect();
    var x0 = sr.left - br.left, y0 = sr.top - br.top, w = sr.width, h = sr.height;
    if (w <= 4 || h <= 4) return;
    var tnow = (window.performance && performance.now) ? performance.now() : Date.now();
    var el = tnow - SCAN.t0;
    var done = SCAN.doneAt > 0;
    var prog = done ? 1 : Math.min(0.99, el / 2400);
    if (SCAN.pct) SCAN.pct.textContent = (done ? 100 : Math.floor(prog * 100)) + '%';

    /* 은은한 스캔 격자 */
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, .16)'; ctx.lineWidth = 1;
    var gx, gy;
    for (gx = x0 + 3; gx < x0 + w; gx += 34) { ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + h); ctx.stroke(); }
    for (gy = y0 + 3; gy < y0 + h; gy += 34) { ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke(); }
    ctx.restore();

    /* 스캔 선 위치 — 세로 훑기(위→아래) → 가로 훑기(왼→오른) 반복 */
    var phase = done ? 0.28 : ((el % 2200) / 2200);
    var vertical = phase < 0.55;
    var t = vertical ? (phase / 0.55) : ((phase - 0.55) / 0.45);
    var lx1, ly1, lx2, ly2;
    if (vertical) {
      var yy = y0 + 5 + (h - 10) * t;
      lx1 = x0 + 4; ly1 = yy; lx2 = x0 + w - 4; ly2 = yy;
    } else {
      var xx = x0 + 5 + (w - 10) * t;
      lx1 = xx; ly1 = y0 + 4; lx2 = xx; ly2 = y0 + h - 4;
    }

    /* 레키 눈 → 스캔 선 양 끝 레이저 빔 */
    var e1 = { x: W / 2 - 12, y: y0 - 18 }, e2 = { x: W / 2 + 12, y: y0 - 18 };
    try {
      var r1 = SCAN.eye1.getBoundingClientRect(), r2 = SCAN.eye2.getBoundingClientRect();
      if (r1.width && r2.width) {
        e1 = { x: r1.left - br.left + r1.width / 2, y: r1.top - br.top + r1.height / 2 };
        e2 = { x: r2.left - br.left + r2.width / 2, y: r2.top - br.top + r2.height / 2 };
      }
    } catch (eE) {}
    var beam = function (a, bx, by) {
      try {
        var g = ctx.createLinearGradient(a.x, a.y, bx, by);
        g.addColorStop(0, 'rgba(186, 230, 253, .95)');
        g.addColorStop(0.45, 'rgba(56, 189, 248, .6)');
        g.addColorStop(1, 'rgba(34, 211, 238, .18)');
        ctx.save();
        ctx.strokeStyle = g; ctx.lineWidth = 3.2;
        ctx.shadowColor = 'rgba(34, 211, 238, .95)'; ctx.shadowBlur = 11;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bx, by); ctx.stroke();
        ctx.restore();
      } catch (eB) {}
    };
    beam(e1, lx1, ly1); beam(e2, lx2, ly2);

    /* 스캔 레이저 선 */
    try {
      var lg = vertical ? ctx.createLinearGradient(x0, 0, x0 + w, 0) : ctx.createLinearGradient(0, y0, 0, y0 + h);
      lg.addColorStop(0, 'rgba(56, 189, 248, 0)');
      lg.addColorStop(0.15, 'rgba(125, 211, 252, .92)');
      lg.addColorStop(0.5, '#ffffff');
      lg.addColorStop(0.85, 'rgba(125, 211, 252, .92)');
      lg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.save();
      ctx.strokeStyle = lg; ctx.lineWidth = done ? 4 : 3;
      ctx.shadowColor = 'rgba(34, 211, 238, 1)'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(lx1, ly1); ctx.lineTo(lx2, ly2); ctx.stroke();
      ctx.restore();
    } catch (eL) {}

    /* 모서리 스캔 틀 */
    try {
      var c = done ? 'rgba(74, 222, 128, .95)' : 'rgba(125, 211, 252, .95)';
      var L = 16;
      ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      [[x0 + 3, y0 + 3, 1, 1], [x0 + w - 3, y0 + 3, -1, 1], [x0 + 3, y0 + h - 3, 1, -1], [x0 + w - 3, y0 + h - 3, -1, -1]].forEach(function (k) {
        ctx.beginPath(); ctx.moveTo(k[0] + k[2] * L, k[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(k[0], k[1] + k[3] * L); ctx.stroke();
      });
      ctx.restore();
    } catch (eC) {}
  }

  function rkScanFinish() {
    if (!SCAN.on || SCAN.doneAt) return;
    SCAN.doneAt = Date.now();
    if (SCAN.tx) SCAN.tx.textContent = '스캔 완료!';
    try { SCAN.el.classList.add('done'); } catch (e) {}
    SCAN.hideT = setTimeout(rkScanHide, 420);
  }
  function rkScanEnd(minMs) {
    if (!SCAN.on) return;
    var el = Date.now() - (SCAN.t0d || Date.now());
    var wait = Math.max(0, (minMs || 0) - el);
    clearTimeout(SCAN.endT);
    if (wait > 0) SCAN.endT = setTimeout(rkScanFinish, wait);
    else rkScanFinish();
  }
  function rkScanHide() {
    clearTimeout(SCAN.hideT); clearTimeout(SCAN.endT);
    SCAN.on = false;
    if (SCAN.raf) { try { cancelAnimationFrame(SCAN.raf); } catch (e0) {} SCAN.raf = 0; }
    SCAN.doneAt = 0;
    if (SCAN.el) { try { SCAN.el.hidden = true; SCAN.el.classList.remove('done'); } catch (e1) {} }
  }

  function pickPhotoSrc() {
    try {
      var ds = $('rkd-scan');
      if (ds && !ds.hidden) { var im = $('rkscan-img'); if (im && im.src) return im.src; }
      var vs = $('vision-sheet');
      if (vs && !vs.hidden) { var t = document.querySelector('#vs-thumbs img'); if (t && t.src) return t.src; }
      var cs = $('cam-sheet');
      if (cs && !cs.hidden) {
        var cv = $('cam-shot-view');
        var ci = $('cam-shot-img');
        if (cv && !cv.hidden && ci && !ci.hidden && ci.src) return ci.src;
      }
    } catch (e) {}
    return '';
  }

  /* 앱의 사진 판독(/api/vision) 호출을 감싸 — 분석하는 동안 레이저 스캔 연출을 자동으로 보여 준다 */
  var origFetch = window.fetch;
  if (typeof origFetch === 'function' && !origFetch.__rkLife731) {
    var wrappedFetch = function (url, opt) {
      var u = typeof url === 'string' ? url : ((url && url.url) || '');
      var isVis = /\/api\/vision(\?|$)/.test(u);
      var auto = false;
      if (isVis && !SCAN.on) {
        var src = pickPhotoSrc();
        if (src) { rkScanStart(src, '레키가 사진을 스캔하며 분석하고 있어요'); auto = true; }
      }
      var p = origFetch.apply(window, arguments);
      if (auto) {
        try { p.then(function () { rkScanEnd(1500); }, function () { rkScanEnd(1500); }); } catch (e) {}
      }
      return p;
    };
    wrappedFetch.__rkLife731 = 1;
    try { window.fetch = wrappedFetch; } catch (eF) {}
  }

  /* ── 2. AI 호출 (레이저 스캔과 한 묶음) ──────────────────────────────── */
  function visionAsk(dataUrl, q, label, cb) {
    rkScanStart(dataUrl, label || '레키가 스캔하며 분석하고 있어요');
    fetch(WORKER + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'ask', q: q })
    }).then(function (r) { return r.json(); }).then(function (j) {
      rkScanEnd(1500);
      var ans = '';
      if (j && j.ok && j.result) ans = String(j.result.answer || j.result.summary || '').trim();
      cb(ans, j || {});
    })['catch'](function () {
      rkScanEnd(600);
      cb('', { ok: false, error: 'network' });
    });
  }
  function visionTranslate(dataUrl, cb) {
    rkScanStart(dataUrl, '표지판·메뉴판 글자를 번역하고 있어요');
    fetch(WORKER + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'translate' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      rkScanEnd(1500);
      cb((j && j.ok && j.result) || null, j || {});
    })['catch'](function () {
      rkScanEnd(600);
      cb(null, { ok: false, error: 'network' });
    });
  }
  function aiAsk(q, cb) {
    fetch(WORKER + '/api/ai', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ query: q, appVer: V })
    }).then(function (r) { return r.json(); }).then(function (j) {
      cb(String((j && j.reply) || '').trim(), j || {});
    })['catch'](function () { cb('', { ok: false, error: 'network' }); });
  }

  /* ── 3. 생활편의 허브 ─────────────────────────────────────────────────── */
  var FEATURES = {
    drive: [
      { k: 'proof', ico: 'i-shield-lock', t: '접촉사고 5초 증빙', s: '사진+시간·위치를 증빙 이미지·PDF 1장으로' },
      { k: 'sleep', ico: 'i-mic', t: '졸음운전 방지 레키 퀴즈', s: '끝말잇기·넌센스 퀴즈 · 가까운 휴게소·졸음쉼터' },
      { k: 'ledger', ico: 'i-receipt', t: '영수증 내 차 가계부', s: '주유·정비 영수증 찍으면 기름값·엔진오일 시기' },
      { k: 'sos', ico: 'i-siren', t: '사고·방전 15초 응급키트', s: '현재 도로명 주소 크게 + 보험사 긴급출동 원터치' },
      { k: 'ripoff', ico: 'i-wrench', t: '정비 견적서 바가지 체크', s: '견적서 찍으면 적정 시세와 비교해 짚어 드려요' },
      { k: 'inspect', ico: 'i-truck-check', t: '자동차 검사일·리콜·과태료', s: '다음 검사일 계산 · 공식 조회 바로가기' },
      { k: 'pillar', ico: 'i-pin', t: '지하주차장 기둥 사진 메모', s: '기둥 번호·사진으로 내 주차 위치 찾기' }
    ],
    home: [
      { k: 'dinner', ico: 'i-shop', t: '냉장고·영수증 → 저녁 메뉴', s: '재료 보고 메뉴 추천 + 유튜브 요리 PIP' },
      { k: 'medicine', ico: 'i-doc', t: '약 봉투·설명서 큰 글씨 읽기', s: '복용법을 큰 글씨로 · 음성으로 읽어 드려요' },
      { k: 'school', ico: 'i-note', t: '가정통신문 3초 요약', s: '준비물·마감일·금액·계좌만 쏙' },
      { k: 'translate', ico: 'i-globe', t: '메뉴판·해외표지판 1초 번역', s: '찍으면 바로 한국어로 번역' },
      { k: 'roulette', ico: 'i-sparkle', t: '오늘 뭐 먹지 룰렛·밸런스 게임', s: '룰렛 돌리기 · 레키 드립 · 밸런스 게임' },
      { k: 'contract', ico: 'i-doc-up', t: '계약서·고지서 3초 체크', s: '불리한 조건·과다 청구·납부 마감일만' },
      { k: 'biz', ico: 'i-mega', t: '사장님 홍보 문구·마감 장부', s: '매장 사진 → 홍보글 · 마감지 → 오늘 장부' }
    ]
  };
  var KEY2ITEM = {};
  Object.keys(FEATURES).forEach(function (tab) { FEATURES[tab].forEach(function (it) { it.tab = tab; KEY2ITEM[it.k] = it; }); });

  var HUB = { built: false, root: null, tab: 'drive', cur: '', timers: [], featSeq: 0, tabSeq: 0, featId: '', tabIds: [], hubId: '', managed: false };
  /* v814 — talk.html 역순 LIFO 히스토리 스택 연결(생활편의 열기 → 탭 전환 → 하위 도구 열기)
     · 하위 도구 열림 → 뒤로가기 1번: 하위 도구만 닫고 생활편의 목록 유지
     · 생활편의 목록 → 뒤로가기 1번: 생활편의만 닫고 직전 화면(홈/유리 폴더) 유지 */
  function lifePush(id, closeFn) {
    try {
      if (typeof window.rkHistPushFn === 'function') { window.rkHistPushFn(String(id), closeFn); HUB.managed = true; return true; }
      if (typeof window.rkHistPush === 'function') { window.rkHistPush(String(id)); HUB.managed = true; return true; }
    } catch (e0) {}
    return false;
  }
  function lifeWithdraw(id) {
    if (!id) return;
    try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw(String(id)); } catch (e0) {}
  }
  function later(fn, ms) { var t = setTimeout(fn, ms); HUB.timers.push(t); return t; }
  function clearTimers() { HUB.timers.forEach(function (t) { clearTimeout(t); }); HUB.timers = []; }

  function buildHub() {
    if (HUB.built) return;
    HUB.built = true;
    var root = document.createElement('section');
    root.id = 'rkl'; root.className = 'rkl'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '생활편의 — 운전·차량 · 주부·생활 · 2040 · 사장님');
    root.innerHTML = '<div class="rklh-card" role="document">'
      + '<div class="rklh-hd">'
        + '<button type="button" class="rklh-back" id="rklh-back" hidden aria-label="생활편의 목록으로">' + ico('i-exit', 13) + ' 목록</button>'
        + '<div class="rklh-title"><b id="rklh-ttl">생활편의</b><span id="rklh-sub">운전·차량 · 주부·생활 · 2040 · 사장님</span></div>'
        + '<button type="button" class="rklh-x" id="rklh-x" aria-label="생활편의 닫기">' + ico('i-x', 14) + '</button>'
      + '</div>'
      + '<div class="rklh-tabs" id="rklh-tabs" role="tablist" aria-label="생활편의 구분">'
        + '<button type="button" class="rklh-tab on" role="tab" data-tab="drive" id="rklh-tab-drive">' + ico('i-car', 14) + ' 운전·차량 7</button>'
        + '<button type="button" class="rklh-tab" role="tab" data-tab="home" id="rklh-tab-home">' + ico('i-home', 14) + ' 주부·생활·2040·매장 7</button>'
      + '</div>'
      + '<div class="rklh-body" id="rklh-body"></div>'
      + '</div>';
    document.body.appendChild(root);
    HUB.root = root;
    $('rklh-x').addEventListener('click', function (ev) { ev.preventDefault(); closeHub(); });
    $('rklh-back').addEventListener('click', function (ev) { ev.preventDefault(); showHome(); });
    var tabs = root.querySelectorAll('.rklh-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        var tb = this.getAttribute('data-tab');
        var next = tb === 'home' ? 'home' : 'drive';
        if (next === HUB.tab && !HUB.cur) return;
        var prev = HUB.tab;
        HUB.tab = next;
        if (HUB.cur) { if (HUB.featId) { lifeWithdraw(HUB.featId); HUB.featId = ''; } HUB.cur = ''; }
        var tid = 'rkl-tab-' + (++HUB.tabSeq);
        HUB.tabIds.push(tid);
        lifePush(tid, function () { if (HUB.root && !HUB.root.hidden) { HUB.tab = prev; showHome({ fromBack: true }); } });
        showHome({ fromBack: true });
      });
    }
  }

  function setHead(title, sub, isView) {
    var t = $('rklh-ttl'), s = $('rklh-sub'), b = $('rklh-back'), tb = $('rklh-tabs');
    if (t) t.textContent = title || '생활편의';
    if (s) s.textContent = sub || '';
    if (b) b.hidden = !isView;
    if (tb) tb.hidden = !!isView;
  }

  function showHome(opts) {
    opts = opts || {};
    clearTimers(); stopSpeak();
    if (!opts.fromBack && HUB.cur && HUB.featId) { lifeWithdraw(HUB.featId); HUB.featId = ''; }
    HUB.cur = '';
    setHead('생활편의', '운전·차량 · 주부·생활 · 2040 · 사장님', false);
    var tabs = HUB.root.querySelectorAll('.rklh-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === HUB.tab;
      tabs[i].classList.toggle('on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var body = $('rklh-body'); if (!body) return;
    var list = FEATURES[HUB.tab] || FEATURES.drive;
    var h = '<p class="rklh-lead">' + (HUB.tab === 'home'
      ? '주부·생활 · 40대 · 20~30대 · 사장님까지 — 매일 한 번씩 쓸 만한 7가지를 찍고 말로 해결해요.'
      : '운전·차량 — 접촉사고 증빙부터 졸음운전 방지, 기름값 가계부, 응급키트까지 7가지.') + '</p>'
      + '<div class="rklh-cards">';
    for (var j = 0; j < list.length; j++) {
      var it = list[j];
      h += '<button type="button" class="rklh-fcard" data-k="' + esc(it.k) + '" aria-label="' + esc(it.t) + ' — ' + esc(it.s) + '">'
        + '<span class="rklh-fico">' + ico(it.ico, 19) + '</span>'
        + '<span class="rklh-ftx"><b>' + esc(it.t) + '</b><i>' + esc(it.s) + '</i></span>'
        + '<span class="rklh-fgo" aria-hidden="true">›</span></button>';
    }
    h += '</div>';
    body.innerHTML = h;
    body.scrollTop = 0;
    var cs = body.querySelectorAll('.rklh-fcard');
    for (var c = 0; c < cs.length; c++) {
      cs[c].addEventListener('click', function (ev) { ev.preventDefault(); openFeature(this.getAttribute('data-k')); });
    }
  }

  function openHub(opts) {
    buildHub();
    var wasHidden = HUB.root.hidden;
    HUB.root.hidden = false;
    try { document.documentElement.classList.add('rk-gate-lock'); } catch (e0) {}
    if (wasHidden) {
      /* 새로 열림: 이전에 남은 레이어 흔적을 정리하고 «생활편의 허브» 레이어를 1겹 쌓는다 */
      HUB.featId = ''; HUB.tabIds = []; HUB.hubId = 'rkl-hub-' + (++HUB.featSeq);
      var hid = HUB.hubId;
      lifePush(hid, function () { try { closeHub(true); } catch (e0) {} });
    }
    if (opts && opts.feature && KEY2ITEM[opts.feature]) { if (KEY2ITEM[opts.feature].tab) HUB.tab = KEY2ITEM[opts.feature].tab; openFeature(opts.feature); }
    else showHome({ fromBack: true });
    return true;
  }
  function closeHub(fromBack) {
    clearTimers(); stopSpeak(); rkScanHide();
    if (!fromBack) {
      /* [✕] 등 스스로 닫기: 남은 탭·하위 도구·허브 레이어를 히스토리에서 모두 빼기 */
      if (HUB.featId) { lifeWithdraw(HUB.featId); HUB.featId = ''; }
      for (var i = 0; i < HUB.tabIds.length; i++) lifeWithdraw(HUB.tabIds[i]);
      HUB.tabIds = [];
      if (HUB.hubId) { lifeWithdraw(HUB.hubId); HUB.hubId = ''; }
    } else { HUB.tabIds = []; }
    if (HUB.root) HUB.root.hidden = true;
    try { document.documentElement.classList.remove('rk-gate-lock'); } catch (e0) {}
    HUB.prevCur = HUB.cur;
    HUB.cur = '';
    try { window.__rklState = { open: false, cur: '', tab: HUB.tab, at: Date.now() }; } catch (eSt) {}
    return false;
  }

  /* ── 4. 각 기능 화면 ──────────────────────────────────────────────────── */
  function viewHead(k) {
    var it = KEY2ITEM[k] || {};
    return '<div class="rklh-vhead"><span class="rklh-vico">' + ico(it.ico || 'i-sparkle', 18) + '</span>'
      + '<div><h3>' + esc(it.t || '') + '</h3><p>' + esc(it.s || '') + '</p></div></div>';
  }
  /* ══ v815x ③ — «사고·방전 15초 응급키트» → 1/15 긴급출동서비스 «④ 사고대응·보험사» 1탭 직통
     · 중복 화면 대신 talk.html 바로출동 마법사(dvP4)를 연다 · 실패하면 아래 기존 VIEWS.sos 화면이 안전 폴백 */
  function openSosDispatch() {
    try {
      if (!window.__talk || typeof window.__talk.openGoNow !== 'function') return false;
      if (!window.__rk815t || typeof window.__rk815t.setStep !== 'function') return false;
      if (!document.getElementById('dvP4')) return false;
      closeHub();
      window.__talk.openGoNow({});
      var go4 = function () { try { window.__rk815t.setStep(4); } catch (e0) {} };
      go4();
      setTimeout(go4, 60);
      setTimeout(go4, 220);
      try { window.__rklSosJump = { to: 'dvP4', at: Date.now() }; } catch (e1) {}
      return true;
    } catch (e) { return false; }
  }
  function openFeature(k) {
    var it = KEY2ITEM[k];
    if (!it) return false;
    if (k === 'sos' && openSosDispatch()) return true;   /* v815x ③ — 응급키트 → ④ 사고대응·보험사 1탭 */
    clearTimers(); stopSpeak();
    if (HUB.featId) { lifeWithdraw(HUB.featId); HUB.featId = ''; }
    HUB.cur = k;
    setHead(it.t, it.s, true);
    var body = $('rklh-body'); if (!body) return false;
    body.innerHTML = viewHead(k) + '<div id="lf-view"></div>';
    body.scrollTop = 0;
    var p = $('lf-view');
    var fn = VIEWS[k];
    if (fn) { try { fn(p); } catch (e) { p.innerHTML = '<div class="rklh-result err">화면을 여는 중 문제가 있었어요: ' + esc(e && e.message) + '</div>'; } }
    /* 하위 도구 열기 → 히스토리 1겹: 뒤로가기 1번이면 하위 도구만 닫고 생활편의 목록 유지 */
    var fid = 'rkl-feat-' + (++HUB.featSeq);
    HUB.featId = fid;
    lifePush(fid, function () { if (HUB.root && !HUB.root.hidden) { if (HUB.featId === fid) HUB.featId = ''; showHome({ fromBack: true }); } });
    try { window.__rklState = { open: true, cur: HUB.cur, tab: HUB.tab, at: Date.now() }; } catch (eSt0) {}
    return true;
  }

  var VIEWS = {};

  /* ══ 운전·차량 ① 접촉사고 5초 증빙 ═════════════════════════════════════ */
  var PROOF = { shots: [], geo: null, geoMsg: '' };
  VIEWS.proof = function (p) {
    p.innerHTML = '<div class="rklh-note">접촉사고·주차 긁힘 때 — 사진 1~3장에 <b>시간·위치(도로명 주소)</b>를 박아 <b>증빙 이미지(PNG)</b> 한 장으로 정리합니다. 보험사·상대방에게 그대로 보내세요.</div>'
      + '<div class="rklh-thumbs" id="lf-proof-thumbs"></div>'
      + photoButtons('lf-proof', '사진 찍기(최대 3장)', '갤러리에서 고르기')
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-pin', 13) + ' 현재 위치 · 시간</b>'
      + '<div class="rklh-info" id="lf-proof-geo" style="font-size:12.5px;font-weight:800;color:#0c4a6e;line-height:1.5;">위치·주소를 가져오는 중…</div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-proof-geo-btn">' + ico('i-refresh', 12) + ' 현재 위치 다시 잡기</button></div></div>'
      + '<label class="rklh-lab" for="lf-proof-memo">메모 — 상대 차량번호·연락처, 상황</label>'
      + '<input id="lf-proof-memo" class="rklh-in" type="text" placeholder="예: 상대 차량 12가3456, 후미 접촉, 상대 보험 삼성">'
      + '<div class="rklh-row"><button type="button" class="rklh-btn pri" id="lf-proof-save">' + ico('i-save', 15) + ' 증빙 이미지 저장</button>'
      + '<button type="button" class="rklh-btn ghost" id="lf-proof-print">' + ico('i-doc', 15) + ' PDF(인쇄)</button></div>'
      + '<div id="lf-proof-res"></div>';

    var thumbs = $('lf-proof-thumbs');
    function paintThumbs() {
      if (!thumbs) return;
      thumbs.innerHTML = PROOF.shots.map(function (d, i) {
        return '<span class="rklh-tshot"><img src="' + d + '" alt="증빙 사진 ' + (i + 1) + '"><button type="button" data-i="' + i + '" aria-label="사진 빼기">×</button></span>';
      }).join('');
      var bs = thumbs.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].addEventListener('click', function (ev) { ev.preventDefault(); var ix = parseInt(this.getAttribute('data-i'), 10); PROOF.shots.splice(ix, 1); paintThumbs(); });
    }
    function paintGeo() {
      var el = $('lf-proof-geo'); if (!el) return;
      var g = PROOF.geo;
      el.innerHTML = g ? ('<b>' + esc(g.addr || '주소 확인 중…') + '</b><br>위도 ' + g.lat + ' · 경도 ' + g.lng + ' · ' + esc(nowStr())) : esc(PROOF.geoMsg || '위치 권한을 허용하면 도로명 주소가 자동으로 들어갑니다.');
    }
    function grabGeo() {
      var el = $('lf-proof-geo'); if (el) el.textContent = '위치·주소를 가져오는 중…';
      geoGet(function (pos, msg) {
        if (!pos) { PROOF.geo = null; PROOF.geoMsg = msg || '위치를 가져오지 못했어요.'; paintGeo(); return; }
        PROOF.geo = { lat: pos.lat, lng: pos.lng, addr: '' };
        reverseKo(pos.lat, pos.lng, function (addr) { PROOF.geo.addr = addr || (pos.lat + ', ' + pos.lng); paintGeo(); });
        paintGeo();
      });
    }
    bindPhoto('lf-proof', function (dataUrl) {
      if (PROOF.shots.length >= 3) { toast('사진은 3장까지 넣을 수 있어요.'); return; }
      PROOF.shots.push(dataUrl); paintThumbs();
    });
    $('lf-proof-geo-btn').addEventListener('click', function (ev) { ev.preventDefault(); grabGeo(); });

    function drawProof(cb) {
      var g = PROOF.geo || {};
      var memo = String(($('lf-proof-memo') || {}).value || '').trim();
      var shots = PROOF.shots.slice(0, 3);
      var W = 1080, pad = 56;
      var photosTop = 300, cellW = (W - pad * 2 - 24) / 2, cellH = Math.round(cellW * 0.72);
      var rows = Math.max(1, Math.ceil(shots.length / 2));
      var H = photosTop + rows * (cellH + 16) + 180;
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, W, 14);
      ctx.fillStyle = '#0c4a6e'; ctx.font = '900 46px Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillText('접촉사고 현장 증빙 기록', pad, 104);
      ctx.fillStyle = '#0369a1'; ctx.font = '800 26px Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillText('렉카연대 24시 · 1599-4984', pad, 148);
      ctx.fillStyle = '#0f172a'; ctx.font = '800 28px Pretendard, "Noto Sans KR", sans-serif';
      ctx.fillText('시간  ' + nowStr(), pad, 208);
      var addr = String(g.addr || '위치 확인 안 됨');
      ctx.fillText('주소  ' + addr.slice(0, 34), pad, 250);
      if (addr.length > 34) ctx.fillText('        ' + addr.slice(34, 68), pad, 288);
      if (g.lat) { ctx.fillStyle = '#475569'; ctx.font = '700 22px Pretendard, "Noto Sans KR", sans-serif'; ctx.fillText('좌표  ' + g.lat + ', ' + g.lng, pad, addr.length > 34 ? 322 : 288); }
      var top = photosTop + 20;
      /* 사진을 모두 불러온 뒤 그린다 */
      var imgs = [];
      var left = shots.length;
      if (!left) { finish(); return; }
      shots.forEach(function (src, i) {
        var im = new Image();
        im.onload = im.onerror = function () {
          imgs[i] = im;
          if (--left === 0) finish();
        };
        im.src = src;
      });
      function finish() {
        var y0 = photosTop;
        for (var i = 0; i < shots.length; i++) {
          var r = Math.floor(i / 2), c = i % 2;
          var x = pad + c * (cellW + 24), y = y0 + r * (cellH + 16);
          ctx.fillStyle = '#e0f2fe'; ctx.fillRect(x, y, cellW, cellH);
          var im = imgs[i];
          if (im && im.width) {
            var sc = Math.max(cellW / im.width, cellH / im.height);
            var sw = cellW / sc, sh = cellH / sc;
            var sx = (im.width - sw) / 2, sy = (im.height - sh) / 2;
            try { ctx.drawImage(im, sx, sy, sw, sh, x, y, cellW, cellH); } catch (eD) {}
          }
          ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 3; ctx.strokeRect(x, y, cellW, cellH);
        }
        var my = y0 + rows * (cellH + 16) + 44;
        ctx.fillStyle = '#0f172a'; ctx.font = '800 27px Pretendard, "Noto Sans KR", sans-serif';
        ctx.fillText('메모  ' + (memo || '없음').slice(0, 44), pad, my);
        if (memo.length > 44) ctx.fillText('        ' + memo.slice(44, 88), pad, my + 36);
        ctx.fillStyle = '#64748b'; ctx.font = '700 21px Pretendard, "Noto Sans KR", sans-serif';
        ctx.fillText('※ 현장에서 찍은 사진과 시간·위치를 그대로 담은 참고 자료입니다.', pad, H - 52);
        try { cb(cv.toDataURL('image/png')); } catch (eT) { cb(''); }
      }
    }

    $('lf-proof-save').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (!PROOF.shots.length) { toast('먼저 사진을 1장 이상 찍어 주세요.'); return; }
      drawProof(function (url) {
        if (!url) { toast('증빙 이미지를 만들지 못했어요.'); return; }
        var res = $('lf-proof-res');
        var name = '접촉사고_증빙_' + todayStr().replace(/-/g, '') + '_' + pad2(new Date().getHours()) + pad2(new Date().getMinutes()) + '.png';
        try {
          var a = document.createElement('a'); a.href = url; a.download = name; a.style.display = 'none';
          document.body.appendChild(a); a.click();
          setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e0) {} }, 1200);
        } catch (e1) {}
        if (res) res.innerHTML = '<div class="rklh-result">증빙 이미지를 만들었어요 — <b>' + esc(name) + '</b><br>폰 갤러리·다운로드에 저장되었습니다. 아래 이미지를 길게 눌러 저장하거나 공유할 수도 있어요.</div>'
          + '<div class="rklh-prev"><img src="' + url + '" alt="접촉사고 증빙 이미지 미리보기"></div>'
          + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-proof-share">' + ico('i-send', 13) + ' 공유하기</button></div>';
        var sb = $('lf-proof-share');
        if (sb) sb.addEventListener('click', function (ev2) {
          ev2.preventDefault();
          try {
            var bin = atob(url.split(',')[1]); var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            var f = new File([arr], name, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: '접촉사고 증빙' });
            else if (navigator.share) navigator.share({ title: '접촉사고 증빙', text: '접촉사고 증빙 자료입니다.' });
            else toast('이 브라우저는 공유를 지원하지 않아요 — 이미지를 길게 눌러 저장해 주세요.');
          } catch (eS) { toast('이미지를 길게 눌러 저장해 주세요.'); }
        });
        toast('증빙 이미지 저장 완료!');
      });
    });
    $('lf-proof-print').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (!PROOF.shots.length) { toast('먼저 사진을 1장 이상 찍어 주세요.'); return; }
      drawProof(function (url) {
        if (!url) { toast('증빙 이미지를 만들지 못했어요.'); return; }
        try {
          var w = window.open('', '_blank');
          if (!w) { toast('팝업이 막혔어요 — [증빙 이미지 저장]을 눌러 이미지를 저장해 주세요.'); return; }
          w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>접촉사고 증빙</title><style>@page{margin:10mm}body{margin:0}img{width:100%;height:auto;display:block}</style></head><body><img src="' + url + '" onload="setTimeout(function(){window.print()},200)"></body></html>');
          w.document.close();
        } catch (e0) { toast('인쇄 창을 열지 못했어요 — [증빙 이미지 저장]을 사용해 주세요.'); }
      });
    });

    PROOF.shots = PROOF.shots.slice(0, 3);
    paintThumbs();
    if (PROOF.geo) paintGeo(); else grabGeo();
  };

  /* ══ 운전·차량 ② 졸음운전 방지 레키 퀴즈 · 끝말잇기 · 휴게소 ══════════ */
  var SLEEP = {
    mode: 'word', word: '자동차', used: {}, score: 0, log: [],
    quizIx: -1, quizShown: false,
    dict: {
      '차': ['차표', '차도', '차량', '차선', '차창', '차고'],
      '표': ['표범', '표정', '표지', '표시', '표고'],
      '범': ['범인', '범위', '범법'],
      '인': ['인삼', '인형', '인기', '인사', '인연', '인천'],
      '삼': ['삼각', '삼계탕', '삼십', '삼국'],
      '각': ['각도', '각자', '각시', '각오'],
      '도': ['도로', '도시', '도장', '도자기', '도끼', '도서관'],
      '로': ['로봇', '로프', '로션'],
      '봇': ['봇물', '봇짐'],
      '물': ['물고기', '물병', '물감', '물결', '물건'],
      '고': ['고기', '고구마', '고향', '고양이', '고추'],
      '기': ['기차', '기린', '기상', '기타', '기억'],
      '마': ['마차', '마음', '마을', '마늘', '마트'],
      '음': ['음악', '음식', '음료', '음력'],
      '악': ['악어', '악기', '악수'],
      '어': ['어른', '어부', '어항', '어깨'],
      '른': ['른?'],
      '부': ['부엌', '부산', '부자', '부품', '부채'],
      '항': ['항구', '항공', '항아리', '항상'],
      '구': ['구름', '구두', '구멍', '구급차', '구조'],
      '름': ['름?'],
      '두': ['두부', '두껍', '두통', '두루마리'],
      '통': ['통나무', '통신', '통장', '통닭'],
      '나': ['나무', '나비', '나라', '나침반', '나물'],
      '무': ['무지개', '무릎', '무인도', '무선'],
      '개': ['개미', '개나리', '개구리', '개장'],
      '미': ['미역', '미용실', '미소', '미술'],
      '역': ['역사', '역무원', '역전'],
      '사': ['사과', '사과나무', '사진', '사다리', '사전', '사자'],
      '과': ['과일', '과자', '과학', '과장'],
      '일': ['일기', '일요일', '일산', '일부러'],
      '자': ['자전거', '자동문', '자연', '자장면', '자물쇠'],
      '전': ['전화', '전기', '전철', '전통', '전단지'],
      '화': ['화분', '화장품', '화요일', '화재'],
      '분': ['분수', '분필', '분식', '분홍'],
      '식': ['식당', '식물', '식빵', '식탁'],
      '탁': ['탁구', '탁자', '탁한'],
      '구': ['구름', '구두', '구멍', '구급차', '구조'],
      '수': ['수박', '수도', '수첩', '수건', '수업'],
      '박': ['박스', '박수', '박물관'],
      '스': ['스킨', '스피커', '스마트폰', '스프'],
      '커': ['커피', '커튼', '커플'],
      '피': ['피자', '피아노', '피부', '피해'],
      '서': ['서울', '서랍', '서점', '서리'],
      '울': ['울타리', '울산', '울음'],
      '타': ['타이어', '타자기', '타조', '타월'],
      '조': ['조끼', '조개', '조명', '조용'],
      '명': ['명함', '명절', '명예', '명단'],
      '단': ['단추', '단풍', '단지', '단어'],
      '지': ['지도', '지갑', '지하철', '지붕'],
      '하': ['하늘', '하마', '하루', '하품'],
      '늘': ['늘보'],
      '다': ['다리', '다람쥐', '다이어트', '다행'],
      '리': ['리본', '리모컨', '리듬', '리터'],
      '본': ['본사', '본문', '본능'],
      '문': ['문구', '문장', '문어', '문'],
      '어': ['어른', '어부', '어항', '어깨'],
      '깨': ['깨소금', '깨끗'],
      '금': ['금요일', '금붕어', '금고'],
      '요': ['요리', '요가', '요금', '요즘'],
      '가': ['가방', '가수', '가위', '가을', '가게'],
      '방': ['방송', '방학', '방석', '방향'],
      '송': ['송아지', '송편', '송신'],
      '편': ['편지', '편의점', '편의', '편두통'],
      '점': ['점심', '점수', '점퍼', '점검'],
      '심': ['심장', '심부름', '심지'],
      '름': ['름?'],
      '장': ['장갑', '장미', '장난감', '장터'],
      '갑': ['갑자기', '갑옷'],
      '미': ['미역', '미용실', '미소', '미술'],
      '술': ['술집', '술잔'],
      '잔': ['잔디', '잔치'],
      '치': ['치약', '치킨', '치마', '치료'],
      '약': ['약국', '약속', '약초'],
      '국': ['국수', '국화', '국민', '국그릇'],
      '그릇': ['그릇장'],
      '맛': ['맛집', '맛살'],
      '집': ['집게', '집사', '집안'],
      '안': ['안경', '안개', '안내', '안전'],
      '경': ['경찰', '경기', '경치', '경고'],
      '찰': ['찰떡', '찰밥'],
      '떡': ['떡볶이', '떡국'],
      '볶이': ['볶음밥'],
      '밥': ['밥상', '밥솥'],
      '솥': ['솥뚜껑'],
      '껑': ['껑충'],
      '충': ['충전', '충격', '충고'],
      '전': ['전화', '전기', '전철', '전통', '전단지'],
      '기': ['기차', '기린', '기상', '기타', '기억'],
      '억': ['억울', '억지'],
      '지': ['지도', '지갑', '지하철', '지붕'],
      '붕': ['붕어빵', '붕대'],
      '어': ['어른', '어부', '어항', '어깨'],
      '빵': ['빵집', '빵가게']
    },
    quiz: [
      { q: '세상에서 가장 뜨거운 바다는?', a: '열 바다' },
      { q: '왕이 넘어지면 뭐라고 할까?', a: '킹콩' },
      { q: '소가 길을 건너간 이유는?', a: '소가 길을 건너가서' },
      { q: '개가 사람을 가르치면?', a: '개과천선' },
      { q: '물고기가 좋아하는 가수는?', a: '조용필(조용히 필)' },
      { q: '토끼가 싫어하는 약은?', a: '토끼약(토닥토닥)' },
      { q: '고양이가 좋아하는 소리는?', a: '야옹~ (냐옹)' },
      { q: '세상에서 가장 큰 코는?', a: '멕시코' },
      { q: '오리가 추우면 하는 말은?', a: '오리덥다' },
      { q: '소금이 죽으면?', a: '소금(죽어) 장례식' },
      { q: '자동차가 화나면?', a: '카(horn) 소리 내며 부릉' },
      { q: '가장 무서운 과일은?', a: '무서운 무(무서워)' },
      { q: '눈사람이 아플 때 하는 말은?', a: '차가워…' },
      { q: '기린이 목이 긴 이유는?', a: '키가 크니까' },
      { q: '하늘에서 떨어지는 것은?', a: '개구리(하늘의 별 따기)' }
    ]
  };

  function hangulLast(ch) { return ch || ''; }
  function pickDictWord(syl, avoid) {
    var list = SLEEP.dict[syl] || [];
    for (var i = 0; i < list.length; i++) {
      var w = list[i];
      if (w.length < 2 || /[?]/.test(w)) continue;
      if (avoid[w]) continue;
      return w;
    }
    return '';
  }
  function lastSyllable(w) { w = String(w || '').replace(/\s+/g, ''); return w.charAt(w.length - 1); }

  VIEWS.sleep = function (p) {
    p.innerHTML = '<div class="rklh-note">졸릴 때 레키와 말로 노세요. <b>끝말잇기</b>로 머리를 깨우고, <b>넌센스 퀴즈</b>로 웃고, <b>가까운 휴게소·졸음쉼터</b>까지 찾아 드려요. (정차할 수 있는 안전한 곳에서 사용하세요)</div>'
      + '<div class="rklh-chip-row" id="lf-sl-tabs">'
        + '<button type="button" class="rklh-chip on" data-m="word">' + ico('i-chat', 12) + ' 끝말잇기</button>'
        + '<button type="button" class="rklh-chip" data-m="quiz">' + ico('i-sparkle', 12) + ' 넌센스 퀴즈</button>'
        + '<button type="button" class="rklh-chip" data-m="rest">' + ico('i-fuel', 12) + ' 휴게소·졸음쉼터</button>'
      + '</div>'
      + '<div id="lf-sl-pane"></div>';

    var pane = $('lf-sl-pane');
    function renderPane() {
      var tabs = p.querySelectorAll('#lf-sl-tabs .rklh-chip');
      for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-m') === SLEEP.mode);
      if (SLEEP.mode === 'word') renderWord();
      else if (SLEEP.mode === 'quiz') renderQuiz();
      else renderRest();
    }
    p.querySelector('#lf-sl-tabs').addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rklh-chip') : null;
      if (!b) return; ev.preventDefault();
      SLEEP.mode = b.getAttribute('data-m'); renderPane();
    });

    function renderWord() {
      pane.innerHTML = '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-chat', 13) + ' 레키와 끝말잇기 <span class="rklh-score" id="lf-sl-score" style="margin-left:auto;">' + SLEEP.score + '점</span></b>'
        + '<div class="rklh-word" id="lf-sl-word">' + esc(SLEEP.word) + '</div>'
        + '<div class="rklh-muted" id="lf-sl-hint">끝 글자 <b>' + esc(lastSyllable(SLEEP.word)) + '</b>(으)로 시작하는 단어를 말하거나 적어 주세요.</div>'
        + '<div class="rklh-frow" style="margin-top:6px;"><input id="lf-sl-in" class="rklh-in grow" type="text" placeholder="예: 차표" autocomplete="off">'
        + '<button type="button" class="rklh-btn pri sm" id="lf-sl-go">보내기</button></div>'
        + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-sl-mic">' + ico('i-mic', 12) + ' 말로 하기</button>'
        + '<button type="button" class="rklh-btn ghost sm" id="lf-sl-new">' + ico('i-refresh', 12) + ' 새로 시작</button></div>'
        + '<div id="lf-sl-log"></div></div>';
      var log = $('lf-sl-log');
      function paintLog() {
        if (!log) return;
        log.innerHTML = SLEEP.log.slice(-4).map(function (l) { return '<div class="rklh-bubble' + (l.me ? ' me' : '') + '">' + (l.me ? '나: ' : '레키: ') + esc(l.t) + '</div>'; }).join('');
      }
      paintLog();
      function submit(txt) {
        var w = String(txt || '').replace(/[^가-힣a-zA-Z]/g, '');
        if (!w || w.length < 2) { toast('두 글자 이상 단어로 말해 주세요.'); return; }
        var need = lastSyllable(SLEEP.word);
        if (w.charAt(0) !== need) { toast('「' + need + '」(으)로 시작하는 단어여야 해요!'); return; }
        if (SLEEP.used[w]) { toast('이미 나온 단어예요 — 다른 단어로!'); return; }
        SLEEP.used[w] = 1; SLEEP.log.push({ me: true, t: w }); SLEEP.score++;
        var last = lastSyllable(w);
        var next = pickDictWord(last, SLEEP.used);
        if (next) {
          SLEEP.used[next] = 1; SLEEP.word = next;
          SLEEP.log.push({ me: false, t: next });
          setTimeout(function () { speakTxt('정답! 레키는 ' + next); }, 60);
        } else {
          SLEEP.log.push({ me: false, t: '인정! 레키가 막혔어요. 한 판 더 갑시다!' });
          SLEEP.word = '자동차'; SLEEP.used = {}; SLEEP.score = 0;
          setTimeout(function () { speakTxt('인정! 레키가 막혔어요. 다시 시작할게요.'); }, 60);
        }
        renderWord();
      }
      $('lf-sl-go').addEventListener('click', function (ev) { ev.preventDefault(); submit(($('lf-sl-in') || {}).value); });
      $('lf-sl-in').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); submit(this.value); } });
      $('lf-sl-mic').addEventListener('click', function (ev) { ev.preventDefault(); micOnce(this, function (txt) { submit(txt); }); });
      $('lf-sl-new').addEventListener('click', function (ev) { ev.preventDefault(); SLEEP.word = '자동차'; SLEEP.used = {}; SLEEP.score = 0; SLEEP.log = []; renderWord(); });
    }

    function renderQuiz() {
      if (SLEEP.quizIx < 0) SLEEP.quizIx = 0;
      var q = SLEEP.quiz[SLEEP.quizIx % SLEEP.quiz.length];
      pane.innerHTML = '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-sparkle', 13) + ' 넌센스 퀴즈 (' + ((SLEEP.quizIx % SLEEP.quiz.length) + 1) + ' / ' + SLEEP.quiz.length + ')</b>'
        + '<div class="rklh-bubble" id="lf-qz-q">Q. ' + esc(q.q) + '</div>'
        + '<div id="lf-qz-a"></div>'
        + '<div class="rklh-row"><button type="button" class="rklh-btn pri" id="lf-qz-show">' + ico('i-eye', 14) + ' 정답 보기</button>'
        + '<button type="button" class="rklh-btn ghost" id="lf-qz-next">' + ico('i-play', 14) + ' 다음 문제</button></div>'
        + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-qz-say">' + ico('i-sound', 12) + ' 문제 읽어 주기</button></div></div>';
      $('lf-qz-show').addEventListener('click', function (ev) {
        ev.preventDefault();
        var a = $('lf-qz-a'); if (!a) return;
        a.innerHTML = '<div class="rklh-bubble me">정답: ' + esc(q.a) + '</div>';
        speakTxt('정답은 ' + q.a);
      });
      $('lf-qz-next').addEventListener('click', function (ev) { ev.preventDefault(); SLEEP.quizIx = (SLEEP.quizIx + 1) % SLEEP.quiz.length; renderQuiz(); });
      $('lf-qz-say').addEventListener('click', function (ev) { ev.preventDefault(); speakTxt('퀴즈. ' + q.q); });
    }

    function renderRest() {
      pane.innerHTML = '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-fuel', 13) + ' 내 주변 휴게소 · 졸음쉼터</b>'
        + '<div id="lf-sl-rest" class="rklh-muted">현재 위치를 잡고 가까운 휴게소·졸음쉼터를 찾는 중…</div>'
        + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-sl-rest-btn">' + ico('i-refresh', 12) + ' 다시 찾기</button></div></div>';
      $('lf-sl-rest-btn').addEventListener('click', function (ev) { ev.preventDefault(); loadRest(); });
      loadRest();
      function loadRest() {
        var box = $('lf-sl-rest'); if (!box) return;
        geoGet(function (pos, msg) {
          if (!pos) { box.textContent = msg || '위치를 가져오지 못했어요.'; return; }
          var list = [];
          try { list = (typeof window.nearbyLocalList === 'function') ? window.nearbyLocalList('rest') : []; } catch (e) {}
          if (!list || !list.length) { box.textContent = '휴게소 목록을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'; return; }
          var arr = [];
          for (var i = 0; i < list.length; i++) {
            var d = haversine(pos.lat, pos.lng, list[i][1], list[i][2]);
            arr.push({ name: list[i][0], lat: list[i][1], lng: list[i][2], km: d });
          }
          arr.sort(function (a, b) { return a.km - b.km; });
          var top = arr.slice(0, 5);
          var h = '<div class="rklh-list">';
          for (var j = 0; j < top.length; j++) {
            var it = top[j];
            var dist = it.km < 1 ? (Math.max(10, Math.round(it.km * 1000 / 10) * 10) + 'm') : ((Math.round(it.km * 10) / 10) + 'km');
            h += '<div class="rklh-item"><div class="it-tx"><b>' + esc(it.name) + '</b><span>약 ' + dist + ' · ' + (it.name.indexOf('쉼터') >= 0 ? '졸음쉼터' : '휴게소') + '</span></div>'
              + '<a class="rklh-btn ghost sm" style="min-height:32px;padding:5px 8px;" target="_blank" rel="noopener" href="https://map.naver.com/p/search/' + encodeURIComponent(it.name) + '">지도</a></div>';
          }
          h += '</div><div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-sl-rest-say">' + ico('i-sound', 12) + ' 가까운 곳 읽어 주기</button></div>';
          box.className = ''; box.innerHTML = h;
          var sb = $('lf-sl-rest-say');
          if (sb) sb.addEventListener('click', function (ev) {
            ev.preventDefault();
            speakTxt('가까운 휴게소는 ' + top[0].name + ', 약 ' + (Math.round(top[0].km * 10) / 10) + '킬로미터입니다.');
          });
        });
      }
    }
    function haversine(la1, lo1, la2, lo2) {
      try { if (typeof window.haversineKm === 'function') return window.haversineKm(la1, lo1, la2, lo2); } catch (e) {}
      var R = 6371, rad = Math.PI / 180;
      var dLa = (la2 - la1) * rad, dLo = (lo2 - lo1) * rad;
      var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
      return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
    }

    renderPane();
  };

  /* ══ 운전·차량 ③ 영수증 내 차 가계부 ════════════════════════════════════ */
  function ledgerLoad() { var a = lsGet(K_LEDGER, []); return Object.prototype.toString.call(a) === '[object Array]' ? a : []; }
  function ledgerSave(a) { lsSet(K_LEDGER, a.slice(0, 200)); }

  VIEWS.ledger = function (p) {
    p.innerHTML = '<div class="rklh-note">주유·정비·세차 영수증을 찍으면 레키가 <b>날짜·상호·금액·항목</b>을 읽어 이 폰에 저장합니다. 이번 달 기름값과 <b>엔진오일 교체 시기</b>를 챙겨 드려요.</div>'
      + '<div id="lf-led-sum"></div>'
      + photoButtons('lf-led', '영수증 찍기', '영수증 사진 고르기')
      + '<div id="lf-led-res"></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-pen', 13) + ' 직접 적기</b>'
      + '<div class="rklh-frow"><select id="lf-led-kind" class="rklh-in" style="flex:1 1 40%;"><option>주유</option><option>정비</option><option>세차</option><option>주차·통행료</option><option>기타</option></select>'
      + '<input id="lf-led-amt" class="rklh-in grow" type="number" inputmode="numeric" placeholder="금액(원)"></div>'
      + '<div class="rklh-frow" style="margin-top:6px;"><input id="lf-led-date" class="rklh-in" type="date" style="flex:1 1 45%;">'
      + '<input id="lf-led-vendor" class="rklh-in grow" type="text" placeholder="주유소·정비소 이름"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn pri sm" id="lf-led-add">' + ico('i-plus', 12) + ' 추가</button></div></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-receipt', 13) + ' 내 차 가계부 기록</b><div id="lf-led-list"></div></div>';

    var dateEl = $('lf-led-date'); if (dateEl) dateEl.value = todayStr();
    var res = $('lf-led-res');

    function paint() {
      var arr = ledgerLoad();
      var now = new Date(); var ym = now.getFullYear() + '-' + pad2(now.getMonth() + 1);
      var mTotal = 0, mFuel = 0, lastOil = '';
      arr.forEach(function (e) {
        if (!e || !e.date) return;
        if (e.date.slice(0, 7) === ym) { mTotal += Number(e.amount) || 0; if (e.kind === '주유') mFuel += Number(e.amount) || 0; }
        if ((e.kind === '정비' || /오일|oil/i.test(String(e.vendor || '') + ' ' + String(e.memo || ''))) && /오일|engine|엔진/i.test(String(e.memo || '') + ' ' + String(e.vendor || ''))) {
          if (!lastOil || e.date > lastOil) lastOil = e.date;
        }
      });
      var sum = $('lf-led-sum');
      if (sum) {
        var oilLine = '엔진오일 기록이 없어요 — 정비 영수증을 찍으면 다음 교체 시기를 알려 드려요.';
        if (lastOil) {
          var d = new Date(lastOil + 'T00:00:00'); d.setMonth(d.getMonth() + 12);
          oilLine = '최근 엔진오일: ' + lastOil + ' · 다음 권장: ' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '경 (또는 1만km 이내)';
        }
        sum.innerHTML = '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-chart', 13) + ' ' + ym + ' 요약</b>'
          + '<div style="font-size:13.5px;font-weight:900;color:#0c4a6e;">이번 달 총 ' + won(mTotal) + ' · 주유 ' + won(mFuel) + '</div>'
          + '<div class="rklh-muted" style="margin-top:4px;">' + esc(oilLine) + '</div></div>';
      }
      var list = $('lf-led-list'); if (!list) return;
      if (!arr.length) { list.innerHTML = '<div class="rklh-muted">아직 기록이 없어요. 영수증을 찍거나 직접 적어 주세요.</div>'; return; }
      var sorted = arr.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) + (b.id || 0) - (a.id || 0); });
      var h = '<div class="rklh-list">';
      sorted.slice(0, 30).forEach(function (e) {
        h += '<div class="rklh-item"><div class="it-tx"><b>' + esc(e.kind || '기타') + ' · ' + won(e.amount) + '</b><span>' + esc(e.date || '') + (e.vendor ? ' · ' + esc(e.vendor) : '') + '</span></div>'
          + '<button type="button" class="rklh-btn ghost sm" data-del="' + e.id + '" aria-label="기록 삭제" style="min-height:32px;padding:5px 8px;">' + ico('i-trash', 12) + '</button></div>';
      });
      h += '</div>'; list.innerHTML = h;
      var ds = list.querySelectorAll('[data-del]');
      for (var i = 0; i < ds.length; i++) ds[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        var id = parseInt(this.getAttribute('data-del'), 10);
        var arr2 = ledgerLoad().filter(function (x) { return x.id !== id; });
        ledgerSave(arr2); paint();
      });
    }

    $('lf-led-add').addEventListener('click', function (ev) {
      ev.preventDefault();
      var amt = parseInt(String(($('lf-led-amt') || {}).value || '').replace(/[^0-9]/g, ''), 10);
      if (!(amt > 0)) { toast('금액을 숫자로 넣어 주세요.'); return; }
      var arr = ledgerLoad();
      arr.push({ id: Date.now(), date: ($('lf-led-date') || {}).value || todayStr(), kind: ($('lf-led-kind') || {}).value || '기타', amount: amt, vendor: String(($('lf-led-vendor') || {}).value || '').trim() });
      ledgerSave(arr);
      try { $('lf-led-amt').value = ''; $('lf-led-vendor').value = ''; } catch (e) {}
      paint(); toast('가계부에 저장했어요.');
    });

    bindPhoto('lf-led', function (dataUrl) {
      var prev = $('lf-led-prev');
      if (!prev) { prev = document.createElement('div'); prev.id = 'lf-led-prev'; prev.className = 'rklh-prev'; res.parentNode.insertBefore(prev, res); }
      prev.innerHTML = '<img src="' + dataUrl + '" alt="영수증 사진">';
      var q = '이 영수증(주유·정비·세차·주차 등)을 읽고 아래 JSON 한 줄로만 답하세요. {"date":"YYYY-MM-DD","vendor":"상호명","amount":숫자만,"kind":"주유|정비|세차|주차·통행료|기타","memo":"유종·품목 등 짧게"} — 금액은 원 단위 숫자만, 날짜가 없으면 오늘 날짜로. JSON 외 설명은 쓰지 마세요.';
      visionAsk(dataUrl, q, '영수증 금액·날짜를 읽고 있어요', function (ans, j) {
        var parsed = null;
        var m = ans && ans.match(/\{[\s\S]*\}/);
        if (m) { try { parsed = JSON.parse(m[0]); } catch (e0) {} }
        if (parsed && parsed.amount) {
          var amt = parseInt(String(parsed.amount).replace(/[^0-9]/g, ''), 10) || 0;
          var arr = ledgerLoad();
          arr.push({ id: Date.now(), date: String(parsed.date || todayStr()).slice(0, 10), kind: String(parsed.kind || '기타'), amount: amt, vendor: String(parsed.vendor || ''), memo: String(parsed.memo || '') });
          ledgerSave(arr); paint();
          res.innerHTML = '<div class="rklh-result">영수증을 가계부에 저장했어요 — <b>' + esc(parsed.kind || '기타') + ' ' + won(amt) + '</b>' + (parsed.vendor ? (' (' + esc(parsed.vendor) + ')') : '') + '</div>';
          speakTxt('영수증을 가계부에 저장했어요. ' + won(amt));
        } else if (ans) {
          res.innerHTML = '<div class="rklh-result">레키가 읽은 내용:<br>' + esc(ans) + '<br><span class="rklh-muted">금액을 못 읽었으면 아래 [직접 적기]로 넣어 주세요.</span></div>';
        } else {
          res.innerHTML = '<div class="rklh-result err">영수증을 읽지 못했어요 — 밝은 곳에서 반듯하게 다시 찍거나 [직접 적기]로 넣어 주세요.</div>';
        }
      });
    });
    paint();
  };

  /* ══ 운전·차량 ④ 사고·방전 15초 응급키트 ═══════════════════════════════ */
  VIEWS.sos = function (p) {
    p.innerHTML = '<div class="rklh-note warn">당황했을 때 — <b>내 현재 도로명 주소를 크게</b> 띄우고 읽어 드립니다. 보험사·119·렉카연대 긴급출동을 한 번에 누르세요.</div>'
      + '<div class="rklh-bigaddr" id="lf-sos-addr">현재 위치를 찾는 중…<small>위치 권한을 허용하면 도로명 주소가 크게 나옵니다</small></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn pri" id="lf-sos-say">' + ico('i-sound', 15) + ' 주소 소리로 듣기</button>'
      + '<button type="button" class="rklh-btn ghost" id="lf-sos-refresh">' + ico('i-refresh', 15) + ' 다시 잡기</button></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-phone', 13) + ' 한 번에 누르기</b>'
      + '<div class="rklh-telgrid">'
        + '<a class="rklh-tel" href="tel:119"><b>119</b><span>소방·구급</span></a>'
        + '<a class="rklh-tel" href="tel:112"><b>112</b><span>경찰</span></a>'
        + '<a class="rklh-tel blue" href="tel:15994984"><b>1599-4984</b><span>렉카연대 24시</span></a>'
        + '<a class="rklh-tel blue" href="tel:15882504"><b>1588-2504</b><span>고속도로 상황실</span></a>'
      + '</div></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-car', 13) + ' 보험사 긴급출동 원터치</b>'
      + '<div class="rklh-telgrid">'
        + '<a class="rklh-tel" href="tel:15885114"><b>삼성화재</b><span>1588-5114</span></a>'
        + '<a class="rklh-tel" href="tel:15885656"><b>현대해상</b><span>1588-5656</span></a>'
        + '<a class="rklh-tel" href="tel:15880100"><b>DB손해보험</b><span>1588-0100</span></a>'
        + '<a class="rklh-tel" href="tel:15440114"><b>KB손해보험</b><span>1544-0114</span></a>'
        + '<a class="rklh-tel" href="tel:15668000"><b>한화손해보험</b><span>1566-8000</span></a>'
        + '<a class="rklh-tel" href="tel:15667711"><b>메리츠화재</b><span>1566-7711</span></a>'
        + '<a class="rklh-tel" href="tel:15883344"><b>롯데손해보험</b><span>1588-3344</span></a>'
        + '<a class="rklh-tel" href="tel:16002323"><b>카카오페이손보</b><span>1600-2323</span></a>'
        + '<a class="rklh-tel" href="tel:16881688"><b>흥국화재</b><span>1688-1688</span></a>'
        + '<a class="rklh-tel" href="tel:15660300"><b>캐롯손해보험</b><span>1566-0300</span></a>'
        + '<a class="rklh-tel" href="tel:15663000"><b>하나손해보험</b><span>1566-3000</span></a>'
        + '<a class="rklh-tel" href="tel:15661566"><b>AXA손해보험</b><span>1566-1566</span></a>'
        + '<a class="rklh-tel" href="tel:15885959"><b>예별손해보험</b><span>1588-5959</span></a>'
        + '<a class="rklh-tel" href="tel:16449000"><b>농협손해보험</b><span>1644-9000</span></a>'
      + '</div></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-truck', 13) + ' 공제조합 긴급출동 원터치</b>'
      + '<div class="rklh-telgrid">'
        + '<a class="rklh-tel" href="tel:15778278"><b>화물공제조합</b><span>1577-8278</span></a>'
        + '<a class="rklh-tel" href="tel:15884499"><b>택시공제조합</b><span>1588-4499</span></a>'
        + '<a class="rklh-tel" href="tel:15883080"><b>전세버스공제조합</b><span>1588-3080</span></a>'
        + '<a class="rklh-tel" href="tel:16617977"><b>렌터카공제조합</b><span>1661-7977</span></a>'
      + '</div></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-check', 13) + ' 15초 안전 수칙</b>'
      + '<ol class="rklh-steps" style="margin:0;padding-left:18px;font-size:12px;font-weight:700;line-height:1.65;color:#0f172a;">'
        + '<li>비상등을 켜고 차를 갓길·안전한 곳으로 옮깁니다.</li>'
        + '<li>안전삼각대를 뒤쪽에 세우고 가드레일 밖으로 대피합니다.</li>'
        + '<li>이 화면의 주소를 읽거나 보험사·렉카연대에 알려 줍니다.</li>'
        + '<li>배터리 방전이면 보험사 긴급출동으로 점프 무료 서비스를 받으세요.</li>'
      + '</ol></div>';

    var addrEl = $('lf-sos-addr');
    var lastAddr = '';
    function grab() {
      addrEl.innerHTML = '현재 위치를 찾는 중…<small>위치 권한을 허용하면 도로명 주소가 크게 나옵니다</small>';
      geoGet(function (pos, msg) {
        if (!pos) { addrEl.innerHTML = '위치를 찾지 못했어요<small>' + esc(msg || '위치 권한을 허용해 주세요.') + '</small>'; return; }
        reverseKo(pos.lat, pos.lng, function (addr) {
          lastAddr = addr || (pos.lat + ', ' + pos.lng);
          addrEl.innerHTML = esc(lastAddr) + '<small>위도 ' + pos.lat + ' · 경도 ' + pos.lng + ' · ' + esc(nowStr()) + '</small>';
        });
      });
    }
    $('lf-sos-refresh').addEventListener('click', function (ev) { ev.preventDefault(); grab(); });
    $('lf-sos-say').addEventListener('click', function (ev) {
      ev.preventDefault();
      var t = String(addrEl.textContent || '').split('위도')[0].trim();
      speakTxt(t ? ('현재 위치는 ' + t + ' 입니다.') : '주소를 아직 찾지 못했어요.');
    });
    grab();
  };

  /* ══ 운전·차량 ⑤ 정비 견적서 바가지 체크 ═══════════════════════════════ */
  VIEWS.ripoff = function (p) {
    p.innerHTML = '<div class="rklh-note">정비소 견적서·정비 내역서를 찍으면 항목별 <b>적정 시세</b>와 <b>과다 청구가 의심되는 부분</b>을 짚어 드립니다. 가기 전에 "아반떼 엔진오일 보통 얼마야?"처럼 물어봐도 돼요.</div>'
      + photoButtons('lf-rip', '견적서 찍기', '견적서 사진 고르기')
      + '<div id="lf-rip-prev"></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-chat', 13) + ' 말·글로 시세 물어보기</b>'
      + '<div class="rklh-frow"><input id="lf-rip-q" class="rklh-in grow" type="text" placeholder="예: 아반떼 엔진오일 교체 보통 얼마야?">'
      + '<button type="button" class="rklh-btn pri sm" id="lf-rip-ask">물어보기</button></div></div>'
      + '<div id="lf-rip-res"></div>';

    var res = $('lf-rip-res');
    bindPhoto('lf-rip', function (dataUrl) {
      var prev = $('lf-rip-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + dataUrl + '" alt="정비 견적서 사진"></div>';
      var q = '정비소 견적서·정비 내역서 사진입니다. 각 항목을 읽고 ① 총평(적정한 편인지) ② 항목별로 적정 시세 범위와 비싼/적정 여부 ③ 바가지(과다 청구)가 의심되는 항목과 이유 ④ 정비소에 물어볼 질문 — 순서로 한국어 1~8줄로 짧고 쉽게 짚어 주세요. 차종·연식이 안 보이면 일반 승용차 기준으로 하되 그 점을 밝혀 주세요. 사진에서 읽히지 않는 항목은 지어내지 마세요.';
      visionAsk(dataUrl, q, '견적서 항목과 시세를 비교하고 있어요', function (ans) {
        res.innerHTML = ans ? ('<div class="rklh-result">' + esc(ans) + '</div>')
          : '<div class="rklh-result err">견적서를 읽지 못했어요 — 글자가 크게 보이게 다시 찍어 주세요.</div>';
        if (ans) speakTxt('견적서 체크 결과를 준비했어요. 화면을 확인해 주세요.');
      });
    });
    $('lf-rip-ask').addEventListener('click', function (ev) {
      ev.preventDefault();
      var q = String(($('lf-rip-q') || {}).value || '').trim();
      if (!q) { toast('궁금한 정비 항목과 차종을 적어 주세요.'); return; }
      res.innerHTML = '<div class="rklh-result">레키에게 물어보는 중…</div>';
      aiAsk('정비 시세 질문입니다. 간단히 3~5줄로 적정 부품값·공임 범위와 주의점을 답해 주세요: ' + q, function (reply) {
        res.innerHTML = reply ? ('<div class="rklh-result">' + esc(reply) + '</div>') : '<div class="rklh-result err">답을 받지 못했어요 — 잠시 뒤 다시 물어봐 주세요.</div>';
      });
    });
  };

  /* ══ 운전·차량 ⑥ 자동차 검사일 · 리콜 · 과태료 조회 연결 ═══════════════ */
  VIEWS.inspect = function (p) {
    p.innerHTML = '<div class="rklh-note">차량 최초등록일을 넣으면 <b>다음 정기검사 시기</b>를 계산해 드리고, 리콜·과태료 공식 조회로 바로 이어 드립니다. (자가용 승용 기준 · 화물·승합은 차령별 주기가 달라 공식 조회에서 확인하세요)</div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-truck-check', 13) + ' 내 차 정기검사 계산</b>'
      + '<div class="rklh-frow"><input id="lf-ins-car" class="rklh-in" type="text" placeholder="차량번호 (예: 12가3456)" style="flex:1 1 42%;">'
      + '<input id="lf-ins-date" class="rklh-in" type="date" style="flex:1 1 48%;"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn pri sm" id="lf-ins-go">' + ico('i-calc', 13) + ' 다음 검사일 계산</button></div>'
      + '<div id="lf-ins-res"></div></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-link', 13) + ' 공식 조회 바로가기</b>'
      + '<div class="rklh-row"><a class="rklh-btn ghost" href="https://www.car365.go.kr" target="_blank" rel="noopener">' + ico('i-car', 14) + ' 자동차365 검사예약</a></div>'
      + '<div class="rklh-row"><a class="rklh-btn ghost" href="https://koreanrc.or.kr" target="_blank" rel="noopener">' + ico('i-refresh', 14) + ' 자동차 리콜센터 조회</a></div>'
      + '<div class="rklh-row"><a class="rklh-btn ghost" href="https://www.efine.go.kr" target="_blank" rel="noopener">' + ico('i-receipt', 14) + ' 교통민원24 과태료·범칙금 조회</a></div>'
      + '<p class="rklh-muted" style="margin:6px 0 0;">공식 사이트가 새 창에서 열립니다. 차량번호·공동인증서로 본인 확인 후 조회하세요.</p></div>';

    $('lf-ins-go').addEventListener('click', function (ev) {
      ev.preventDefault();
      var d = String(($('lf-ins-date') || {}).value || '');
      var car = String(($('lf-ins-car') || {}).value || '').trim();
      var res = $('lf-ins-res'); if (!res) return;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { toast('최초등록일을 골라 주세요.'); return; }
      var reg = new Date(d + 'T00:00:00'); if (isNaN(reg.getTime())) { toast('날짜를 확인해 주세요.'); return; }
      var now = new Date();
      /* 자가용 승용: 최초 등록 4년 후 첫 검사(5년차), 이후 2년마다 */
      var due = new Date(reg.getTime()); due.setFullYear(reg.getFullYear() + 4);
      var list = [];
      for (var i = 0; i < 4; i++) {
        var x = new Date(due.getTime()); x.setFullYear(due.getFullYear() + i * 2);
        list.push(x);
      }
      var next = null, upcoming = [];
      for (var j = 0; j < list.length; j++) {
        if (list[j] >= now || !next) { if (!next) next = list[j]; upcoming.push(list[j]); }
      }
      var lines = [];
      if (car) lines.push('차량 ' + car + ' · 최초등록 ' + d);
      if (next) {
        var dday = Math.ceil((next.getTime() - now.getTime()) / 86400000);
        if (dday < 0) {
          /* 첫 검사 기한이 이미 지났으면 앞으로 다가오는 2년 주기를 다시 찾는다 */
          var k = list[list.length - 1];
          while (k < now) { k = new Date(k.getTime()); k.setFullYear(k.getFullYear() + 2); }
          next = k; dday = Math.ceil((next.getTime() - now.getTime()) / 86400000);
        }
        lines.push('다음 정기검사: ' + next.getFullYear() + '년 ' + (next.getMonth() + 1) + '월경 (D-' + dday + '일)');
        lines.push('검사 유효기간: ' + next.getFullYear() + '년 ' + (next.getMonth() + 1) + '월 ~ ' + (next.getMonth() + 2) + '월 말경');
        var nx = new Date(next.getTime()); nx.setFullYear(next.getFullYear() + 2);
        lines.push('그 다음: ' + nx.getFullYear() + '년 ' + (nx.getMonth() + 1) + '월경 (2년마다 · 자가용 승용 기준)');
      }
      lines.push('검사 전 자동차365에서 예약하고, 리콜·과태료도 함께 확인해 보세요.');
      res.innerHTML = '<div class="rklh-result">' + esc(lines.join('\n')) + '</div>';
    });
  };

  /* ══ 운전·차량 ⑦ 지하주차장 기둥 사진 메모 ═════════════════════════════ */
  function pillarLoad() { var a = lsGet(K_PILLAR, []); return Object.prototype.toString.call(a) === '[object Array]' ? a : []; }
  function pillarSave(a) { lsSet(K_PILLAR, a.slice(0, 12)); }

  VIEWS.pillar = function (p) {
    p.innerHTML = '<div class="rklh-note">마트·병원 지하주차장에서 <b>기둥 번호·층</b>과 사진을 찍어 두면 나올 때 헷갈리지 않고 바로 찾아갑니다. 위치(도로명 주소)도 함께 저장돼요.</div>'
      + photoButtons('lf-pil', '기둥·주차 위치 찍기', '사진 고르기')
      + '<div id="lf-pil-prev"></div>'
      + '<label class="rklh-lab" for="lf-pil-memo">기둥 번호 · 층 · 메모</label>'
      + '<input id="lf-pil-memo" class="rklh-in" type="text" placeholder="예: 지하3층 B3-G12 / 엘리베이터 근처">'
      + '<div class="rklh-row"><button type="button" class="rklh-btn pri" id="lf-pil-save">' + ico('i-save', 15) + ' 주차 위치 저장</button></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-pin', 13) + ' 저장한 주차 위치</b><div id="lf-pil-list"></div></div>';

    var shot = '';
    var geo = null;
    bindPhoto('lf-pil', function (d) {
      compressPhoto; /* noop */
      shot = d;
      var prev = $('lf-pil-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + d + '" alt="주차 기둥 사진"></div>';
    });
    geoGet(function (pos) { if (!pos) return; geo = { lat: pos.lat, lng: pos.lng, addr: '' }; reverseKo(pos.lat, pos.lng, function (a) { geo.addr = a || ''; }); });

    function paint() {
      var arr = pillarLoad(), list = $('lf-pil-list'); if (!list) return;
      if (!arr.length) { list.innerHTML = '<div class="rklh-muted">아직 저장한 주차 위치가 없어요.</div>'; return; }
      var h = '<div class="rklh-list">';
      arr.forEach(function (e) {
        h += '<div class="rklh-item">' + (e.thumb ? ('<img src="' + e.thumb + '" alt="주차 기둥">') : '')
          + '<div class="it-tx"><b>' + esc(e.memo || '주차 위치') + '</b><span>' + esc((e.addr || '') + ' · ' + nowStr(new Date(e.at || Date.now())).slice(5, 11)) + '</span></div>'
          + (e.lat ? ('<a class="rklh-btn ghost sm" style="min-height:32px;padding:5px 8px;" target="_blank" rel="noopener" href="https://map.naver.com/p/search/' + e.lat + ',' + e.lng + '">지도</a>') : '')
          + '<button type="button" class="rklh-btn ghost sm" data-pdel="' + e.id + '" aria-label="주차 메모 삭제" style="min-height:32px;padding:5px 8px;">' + ico('i-trash', 12) + '</button></div>';
      });
      h += '</div>'; list.innerHTML = h;
      var ds = list.querySelectorAll('[data-pdel]');
      for (var i = 0; i < ds.length; i++) ds[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        var id = parseInt(this.getAttribute('data-pdel'), 10);
        pillarSave(pillarLoad().filter(function (x) { return x.id !== id; })); paint();
      });
    }

    $('lf-pil-save').addEventListener('click', function (ev) {
      ev.preventDefault();
      var memo = String(($('lf-pil-memo') || {}).value || '').trim();
      if (!shot && !memo) { toast('기둥 사진을 찍거나 기둥 번호를 적어 주세요.'); return; }
      var arr = pillarLoad();
      arr.unshift({ id: Date.now(), memo: memo || '주차 위치', addr: (geo && geo.addr) || '', lat: geo && geo.lat, lng: geo && geo.lng, thumb: shot, at: Date.now() });
      /* 저장공간 절약 — 썸네일은 작게 다시 압축해 둔다 */
      function push(thumb) {
        arr[0].thumb = thumb || '';
        pillarSave(arr); paint();
        shot = ''; try { $('lf-pil-memo').value = ''; } catch (e0) {}
        var prev = $('lf-pil-prev'); if (prev) prev.innerHTML = '';
        toast('주차 위치를 저장했어요.');
      }
      if (shot) {
        var im = new Image();
        im.onload = function () {
          try {
            var w = 220, h = Math.round(im.height * w / Math.max(1, im.width));
            var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(im, 0, 0, w, h);
            push(cv.toDataURL('image/jpeg', 0.62));
          } catch (e1) { push(''); }
        };
        im.onerror = function () { push(''); };
        im.src = shot;
      } else push('');
    });
    paint();
  };

  /* ══ 주부·생활 ① 냉장고·장보기 영수증 → 저녁 메뉴 (+ 유튜브 요리 PIP) ═══ */
  function openYtPip(q) {
    q = String(q || '').trim();
    var run = function () {
      var ok = false;
      try { ok = !!(window.rkTvOpenYt && window.rkTvOpenYt(q)); } catch (e0) {}
      if (!ok) { try { ok = !!(window.rkTvOpen && window.rkTvOpen('youtube', { q: q })); } catch (e1) {} }
      if (!ok) { try { window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '_blank', 'noopener'); } catch (e2) {} }
    };
    if (!hasRoom()) {
      try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e3) {}
      later(run, 450); later(run, 1100);
    } else run();
  }
  function dishButtons(text, pfx) {
    var dishes = [];
    String(text || '').split(/\n+/).forEach(function (ln) {
      var m = ln.match(/^\s*(?:\d+[.)]|[-•*])\s*([^\n—\-:]{2,22})/);
      if (m && dishes.length < 3) {
        var d = m[1].replace(/추천|메뉴/g, '').trim();
        if (d && dishes.indexOf(d) < 0) dishes.push(d);
      }
    });
    var h = '<div class="rklh-chip-row">';
    h += '<button type="button" class="rklh-chip" data-yt="' + esc('저녁 메뉴 레시피') + '">' + ico('i-play', 12) + ' 유튜브 요리 PIP</button>';
    for (var i = 0; i < dishes.length; i++) h += '<button type="button" class="rklh-chip" data-yt="' + esc(dishes[i] + ' 레시피') + '">' + ico('i-play', 12) + ' ' + esc(dishes[i].slice(0, 12)) + ' 영상</button>';
    h += '</div>';
    return h;
  }
  function bindDishButtons(root) {
    if (!root) return;
    var bs = root.querySelectorAll('[data-yt]');
    for (var i = 0; i < bs.length; i++) bs[i].addEventListener('click', function (ev) {
      ev.preventDefault();
      openYtPip(this.getAttribute('data-yt'));
    });
  }

  VIEWS.dinner = function (p) {
    p.innerHTML = '<div class="rklh-note">냉장고 문을 열고 찍거나 <b>장보기 영수증</b>을 찍으면, 있는 재료로 만들 수 있는 <b>저녁 메뉴 3가지</b>를 추천해 드립니다. 마음에 들면 <b>유튜브 요리 영상 PIP</b>로 바로 따라 해요.</div>'
      + photoButtons('lf-din', '냉장고·영수증 찍기', '사진 고르기')
      + '<div id="lf-din-prev"></div>'
      + '<div id="lf-din-res"></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-play', 13) + ' 요리 영상 바로 찾기</b>'
      + '<div class="rklh-frow"><input id="lf-din-q" class="rklh-in grow" type="text" placeholder="예: 김치찌개 레시피">'
      + '<button type="button" class="rklh-btn pri sm" id="lf-din-yt">PIP 열기</button></div></div>';

    var res = $('lf-din-res');
    bindPhoto('lf-din', function (dataUrl) {
      var prev = $('lf-din-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + dataUrl + '" alt="냉장고·장보기 사진"></div>';
      var q = '냉장고 안의 재료 또는 장보기 영수증의 품목을 보고, 지금 바로 만들 수 있는 저녁 메뉴 3가지를 추천해 주세요. 각 줄은 "1. 메뉴명 — 필요한 재료와 한 줄 이유" 형식으로, 마지막 줄에 "오늘의 추천: OOO"을 넣어 한국어 5~7줄로 답하세요.';
      visionAsk(dataUrl, q, '재료를 보고 저녁 메뉴를 고르고 있어요', function (ans) {
        if (!ans) { res.innerHTML = '<div class="rklh-result err">재료를 읽지 못했어요 — 밝은 곳에서 다시 찍어 주세요.</div>'; return; }
        res.innerHTML = '<div class="rklh-result">' + esc(ans) + '</div>' + dishButtons(ans);
        bindDishButtons(res);
      });
    });
    $('lf-din-yt').addEventListener('click', function (ev) {
      ev.preventDefault();
      var q = String(($('lf-din-q') || {}).value || '').trim() || '간단 저녁 요리 레시피';
      openYtPip(q);
    });
  };

  /* ══ 주부·생활 ② 약 봉투·설명서 큰 글씨 / 음성 읽기 ═════════════════════ */
  var MED = { big: false };
  VIEWS.medicine = function (p) {
    p.innerHTML = '<div class="rklh-note">약 봉투·약 설명서·영양제·가전 설명서의 깨알 글씨를 찍으면 레키가 읽고 <b>큰 글씨와 음성</b>으로 알려 드립니다.</div>'
      + photoButtons('lf-med', '약 봉투·설명서 찍기', '사진 고르기')
      + '<div id="lf-med-prev"></div>'
      + '<div id="lf-med-res"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-med-say">' + ico('i-sound', 13) + ' 소리로 듣기</button>'
      + '<button type="button" class="rklh-btn ghost sm" id="lf-med-big">' + ico('i-expand', 13) + ' 글씨 더 크게</button>'
      + '<button type="button" class="rklh-btn ghost sm" id="lf-med-stop">' + ico('i-stop', 13) + ' 읽기 멈춤</button></div>'
      + '<div class="rklh-note warn">복용 전에는 꼭 약사·의사·설명서 원문을 확인하세요. 레키 설명은 읽어 드리는 참고 자료입니다.</div>';

    var res = $('lf-med-res'), lastTxt = '';
    bindPhoto('lf-med', function (dataUrl) {
      var prev = $('lf-med-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + dataUrl + '" alt="약 봉투·설명서 사진"></div>';
      var q = '약 봉투·약 설명서·영양제·생활용품/가전 설명서 사진입니다. 큰 글씨로 읽어 주기 위한 답이니 ① 무엇인지 ② 복용법·용법·용량·횟수(또는 사용법·해결법) ③ 주의사항·부작용을 아주 짧은 줄로 읽기 쉽게 정리해 주세요. 사진에 없는 내용은 지어내지 말고 "사진에서 확인되지 않음"이라고 적어 주세요. 4~7줄 한국어.';
      visionAsk(dataUrl, q, '약 봉투·설명서 글자를 읽고 있어요', function (ans) {
        if (!ans) { res.innerHTML = '<div class="rklh-result err">글자를 읽지 못했어요 — 반듯하게 다시 찍어 주세요.</div>'; lastTxt = ''; return; }
        lastTxt = ans;
        res.innerHTML = '<div class="rklh-result big' + (MED.big ? ' xl' : '') + '" id="lf-med-txt">' + esc(ans) + '</div>';
        speakTxt(ans);
      });
    });
    $('lf-med-say').addEventListener('click', function (ev) { ev.preventDefault(); if (lastTxt) speakTxt(lastTxt); else toast('먼저 사진을 찍어 주세요.'); });
    $('lf-med-big').addEventListener('click', function (ev) {
      ev.preventDefault(); MED.big = !MED.big;
      var t = $('lf-med-txt'); if (t) t.classList.toggle('xl', MED.big);
      this.textContent = MED.big ? '글씨 보통으로' : '글씨 더 크게';
    });
    $('lf-med-stop').addEventListener('click', function (ev) { ev.preventDefault(); stopSpeak(); });
  };

  /* ══ 주부·생활 ③ 가정통신문·안내문 3초 요약 ═════════════════════════════ */
  VIEWS.school = function (p) {
    p.innerHTML = '<div class="rklh-note">학교·학원 <b>가정통신문</b>, 아파트·행사 <b>안내문</b>을 찍으면 레키가 <b>준비물 · 마감일 · 금액·계좌 · 제출처</b>만 뽑아 정리해 줍니다.</div>'
      + photoButtons('lf-sch', '가정통신문 찍기', '사진 고르기')
      + '<div id="lf-sch-prev"></div>'
      + '<div id="lf-sch-res"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-sch-copy">' + ico('i-note', 13) + ' 정리 내용 복사</button>'
      + '<button type="button" class="rklh-btn ghost sm" id="lf-sch-say">' + ico('i-sound', 13) + ' 소리로 듣기</button></div>';

    var res = $('lf-sch-res'), lastTxt = '';
    bindPhoto('lf-sch', function (dataUrl) {
      var prev = $('lf-sch-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + dataUrl + '" alt="가정통신문 사진"></div>';
      var q = '가정통신문·학교/학원 안내문 사진입니다. 꼭 챙길 것만 ① 준비물 ② 마감일·일시 ③ 금액·입금 계좌 ④ 제출처·방법 순서로 정리해 주세요. 없는 항목은 "없음"으로, 각 줄은 아주 짧게. 한국어 4~7줄로만 답하세요.';
      visionAsk(dataUrl, q, '가정통신문 핵심만 뽑고 있어요', function (ans) {
        lastTxt = ans || '';
        res.innerHTML = ans ? ('<div class="rklh-result">' + esc(ans) + '</div>') : '<div class="rklh-result err">안내문을 읽지 못했어요 — 반듯하게 다시 찍어 주세요.</div>';
        if (ans) speakTxt(ans);
      });
    });
    $('lf-sch-copy').addEventListener('click', function (ev) {
      ev.preventDefault(); if (!lastTxt) { toast('먼저 찍어 주세요.'); return; }
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(lastTxt); toast('복사했어요.'); } else toast('길게 눌러 복사해 주세요.'); } catch (e) { toast('길게 눌러 복사해 주세요.'); }
    });
    $('lf-sch-say').addEventListener('click', function (ev) { ev.preventDefault(); if (lastTxt) speakTxt(lastTxt); else toast('먼저 찍어 주세요.'); });
  };

  /* ══ 주부·생활 ④ 메뉴판·해외표지판 1초 번역 ════════════════════════════ */
  VIEWS.translate = function (p) {
    p.innerHTML = '<div class="rklh-note">해외여행·외국 음식점·수입 부품 라벨 — <b>메뉴판·표지판</b>을 찍으면 1초 만에 한국어로 번역해 드립니다.</div>'
      + photoButtons('lf-tr', '메뉴판·표지판 찍기', '사진 고르기')
      + '<div id="lf-tr-prev"></div>'
      + '<div id="lf-tr-res"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-tr-say">' + ico('i-sound', 13) + ' 번역 소리로 듣기</button></div>';

    var res = $('lf-tr-res'), lastTxt = '';
    bindPhoto('lf-tr', function (dataUrl) {
      var prev = $('lf-tr-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + dataUrl + '" alt="메뉴판·표지판 사진"></div>';
      visionTranslate(dataUrl, function (r) {
        if (!r || (!r.translatedText && !r.originalText)) { res.innerHTML = '<div class="rklh-result err">글자를 읽지 못했어요 — 가까이서 반듯하게 다시 찍어 주세요.</div>'; return; }
        lastTxt = String(r.translatedText || '');
        res.innerHTML = '<div class="rklh-result big">'
          + (r.language ? ('<span class="rklh-muted">감지 언어: ' + esc(r.language) + '</span>\n') : '')
          + '<b>' + esc(r.translatedText || '') + '</b>'
          + (r.originalText ? ('\n<span class="rklh-muted">원문: ' + esc(r.originalText) + '</span>') : '') + '</div>';
        speakTxt(r.translatedText || '');
      });
    });
    $('lf-tr-say').addEventListener('click', function (ev) { ev.preventDefault(); if (lastTxt) speakTxt(lastTxt); else toast('먼저 찍어 주세요.'); });
  };

  /* ══ 주부·생활 ⑤ 오늘 뭐 먹지 룰렛 · 밸런스 게임 ═══════════════════════ */
  var GAME = { foods: ['김치찌개', '제육볶음', '짜장면', '돈가스', '국밥', '치킨', '비빔밥', '파스타'], rot: 0, spinning: false, vsIx: 0, vsPick: '', vsShown: false };
  var VS = [
    ['민트초코', '반민트초코'], ['탕수육 부먹', '탕수육 찍먹'], ['짜장면', '짬뽕'], ['치킨', '피자'],
    ['아이스 아메리카노', '따뜻한 아메리카노'], ['여름', '겨울'], ['산', '바다'], ['부먹 김치찌개', '국물 적은 김치찌개'],
    ['영화관 팝콘', '영화관 나초'], ['아침형', '저녁형']
  ];
  VIEWS.roulette = function (p) {
    p.innerHTML = '<div class="rklh-note">고민될 땐 레키한테 맡기세요. <b>룰렛</b>을 돌리면 오늘 메뉴를 정해 주고, <b>밸런스 게임</b>으로 한 판 놀 수도 있어요.</div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-sparkle', 13) + ' 오늘 뭐 먹지 룰렛</b>'
      + '<div class="rklh-wheel-wrap"><canvas id="lf-roulette-cv" width="472" height="472" aria-label="오늘 뭐 먹지 룰렛"></canvas>'
      + '<div class="rklh-wheel-res" id="lf-roulette-res">버튼을 눌러 룰렛을 돌려 보세요!</div>'
      + '<button type="button" class="rklh-btn pri" id="lf-roulette-go" style="min-width:180px;">' + ico('i-play', 15) + ' 룰렛 돌리기</button></div></div>'
      + '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-chat', 13) + ' 밸런스 게임</b>'
      + '<div id="lf-vs-q" class="rklh-bubble" style="text-align:center;">…</div>'
      + '<div class="rklh-row" style="flex-wrap:nowrap;"><button type="button" class="rklh-vs-btn" id="lf-vs-a">A</button><button type="button" class="rklh-vs-btn" id="lf-vs-b">B</button></div>'
      + '<div id="lf-vs-res"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-vs-next">' + ico('i-refresh', 12) + ' 다음 질문</button></div></div>';

    var cv = $('lf-roulette-cv'), ctx = cv ? cv.getContext('2d') : null;
    var COLORS = ['#0ea5e9', '#38bdf8', '#0369a1', '#7dd3fc', '#0284c7', '#bae6fd', '#075985', '#e0f2fe'];
    function drawWheel(rot) {
      if (!ctx) return;
      var S = 472, cx = S / 2, cy = S / 2, R = 220;
      ctx.clearRect(0, 0, S, S);
      var n = GAME.foods.length, step = Math.PI * 2 / n;
      for (var i = 0; i < n; i++) {
        var a0 = rot + i * step, a1 = a0 + step;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath();
        ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a0 + step / 2);
        ctx.fillStyle = i % 3 === 2 || i === 6 ? '#ffffff' : '#082f49';
        ctx.font = '900 30px Pretendard, "Noto Sans KR", sans-serif';
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText(GAME.foods[i], R - 20, 0);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = 7; ctx.stroke();
      /* 맨 위 포인터 */
      ctx.beginPath(); ctx.moveTo(cx - 18, 4); ctx.lineTo(cx + 18, 4); ctx.lineTo(cx, 46); ctx.closePath(); ctx.fillStyle = '#ef4444'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    }
    drawWheel(GAME.rot);
    $('lf-roulette-go').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (GAME.spinning) return;
      GAME.spinning = true;
      var btn = this; btn.disabled = true;
      var res = $('lf-roulette-res'); if (res) res.textContent = '룰렛이 도는 중…';
      var start = GAME.rot, extra = Math.PI * 2 * (5 + Math.random() * 2), dur = 2200, t0 = scanNow();
      var idx = Math.floor(Math.random() * GAME.foods.length);
      var n = GAME.foods.length, step = Math.PI * 2 / n;
      /* 포인터(맨 위, -90도)가 가리키는 칸이 idx 가 되도록 최종 각도를 맞춘다 */
      var target = (-Math.PI / 2) - (idx * step + step / 2) - extra;
      target = target + Math.ceil((start - target) / (Math.PI * 2)) * Math.PI * 2;
      function stepFn() {
        var el = scanNow() - t0, p = Math.min(1, el / dur);
        var e = 1 - Math.pow(1 - p, 3);
        GAME.rot = start + (target - start) * e;
        drawWheel(GAME.rot);
        if (p < 1) requestAnimationFrame(stepFn);
        else {
          GAME.spinning = false; btn.disabled = false;
          var pick = GAME.foods[idx];
          if (res) res.innerHTML = '오늘의 메뉴는 <b>' + esc(pick) + '</b>! 레키 추천!';
          speakTxt('오늘의 메뉴는 ' + pick + ' 입니다!');
        }
      }
      requestAnimationFrame(stepFn);
    });

    function renderVs() {
      var q = VS[GAME.vsIx % VS.length];
      GAME.vsPick = ''; GAME.vsShown = false;
      $('lf-vs-q').textContent = 'Q. ' + q[0] + ' vs ' + q[1] + ' — 당신의 선택은?';
      $('lf-vs-a').textContent = q[0]; $('lf-vs-b').textContent = q[1];
      $('lf-vs-a').classList.remove('picked'); $('lf-vs-b').classList.remove('picked');
      $('lf-vs-res').innerHTML = '';
    }
    function pickVs(which) {
      var q = VS[GAME.vsIx % VS.length];
      GAME.vsPick = which;
      $('lf-vs-a').classList.toggle('picked', which === 0);
      $('lf-vs-b').classList.toggle('picked', which === 1);
      var pct = 50 + (GAME.vsIx * 7 + which * 3) % 26;
      var name = q[which];
      $('lf-vs-res').innerHTML = '<div class="rklh-bubble me">레키: ' + esc(name) + ' 좋은 선택이에요! 요즘 ' + pct + '%가 같은 선택을 했어요.</div>';
      speakTxt(name + ' 좋은 선택이에요!');
    }
    $('lf-vs-a').addEventListener('click', function (ev) { ev.preventDefault(); pickVs(0); });
    $('lf-vs-b').addEventListener('click', function (ev) { ev.preventDefault(); pickVs(1); });
    $('lf-vs-next').addEventListener('click', function (ev) { ev.preventDefault(); GAME.vsIx = (GAME.vsIx + 1) % VS.length; renderVs(); });
    renderVs();
  };

  /* ══ 주부·생활 ⑥ 계약서·고지서 3초 체크 ═════════════════════════════════ */
  VIEWS.contract = function (p) {
    p.innerHTML = '<div class="rklh-note">전월세 계약서·정비 견적서·고지서를 찍으면 <b>불리한 조건 · 과다 청구 · 납부 마감일</b>만 레키가 짚어 드립니다.</div>'
      + photoButtons('lf-ct', '계약서·고지서 찍기', '사진 고르기')
      + '<div id="lf-ct-prev"></div>'
      + '<div id="lf-ct-res"></div>'
      + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-ct-say">' + ico('i-sound', 13) + ' 소리로 듣기</button>'
      + '<button type="button" class="rklh-btn ghost sm" id="lf-ct-copy">' + ico('i-note', 13) + ' 복사</button></div>'
      + '<div class="rklh-note warn">레키의 체크는 참고용이며 법률 자문이 아닙니다. 서명 전에는 원문과 전문가 확인을 권해요.</div>';

    var res = $('lf-ct-res'), lastTxt = '';
    bindPhoto('lf-ct', function (dataUrl) {
      var prev = $('lf-ct-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + dataUrl + '" alt="계약서·고지서 사진"></div>';
      var q = '계약서·고지서·청구서 사진입니다. ① 불리할 수 있는 조건·위험 조항 ② 과다 청구·이상한 항목 ③ 꼭 지켜야 할 날짜·납부 마감일 ④ 서명 전에 확인할 질문 — 네 가지로 한국어 4~8줄로 짚어 주세요. 사진에서 안 보이는 조항은 지어내지 말고 "사진에서 확인되지 않음"이라고 적어 주세요.';
      visionAsk(dataUrl, q, '계약서·고지서의 독소조항을 살피고 있어요', function (ans) {
        lastTxt = ans || '';
        res.innerHTML = ans ? ('<div class="rklh-result">' + esc(ans) + '</div>') : '<div class="rklh-result err">문서를 읽지 못했어요 — 글자가 크게 보이게 다시 찍어 주세요.</div>';
        if (ans) speakTxt(ans);
      });
    });
    $('lf-ct-say').addEventListener('click', function (ev) { ev.preventDefault(); if (lastTxt) speakTxt(lastTxt); else toast('먼저 찍어 주세요.'); });
    $('lf-ct-copy').addEventListener('click', function (ev) {
      ev.preventDefault(); if (!lastTxt) { toast('먼저 찍어 주세요.'); return; }
      try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(lastTxt); toast('복사했어요.'); } else toast('길게 눌러 복사해 주세요.'); } catch (e) { toast('길게 눌러 복사해 주세요.'); }
    });
  };

  /* ══ 주부·생활 ⑦ 사장님 홍보 문구 · 마감 장부 3초 정리 ═════════════════ */
  var BIZ = { mode: 'promo' };
  VIEWS.biz = function (p) {
    p.innerHTML = '<div class="rklh-note">사장님·매장 사장님용 — <b>매장·메뉴판 사진</b>으로 네이버·인스타 홍보 문구를 만들고, <b>마감지·거래명세표</b>를 찍으면 오늘 매출·지출을 3초 만에 정리해 드립니다.</div>'
      + '<div class="rklh-chip-row" id="lf-biz-tabs">'
        + '<button type="button" class="rklh-chip on" data-m="promo">' + ico('i-mega', 12) + ' 홍보 문구 만들기</button>'
        + '<button type="button" class="rklh-chip" data-m="close">' + ico('i-receipt', 12) + ' 마감 장부 정리</button>'
      + '</div>'
      + '<div id="lf-biz-pane"></div>';

    var pane = $('lf-biz-pane');
    p.querySelector('#lf-biz-tabs').addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rklh-chip') : null;
      if (!b) return; ev.preventDefault();
      BIZ.mode = b.getAttribute('data-m');
      var cs = p.querySelectorAll('#lf-biz-tabs .rklh-chip');
      for (var i = 0; i < cs.length; i++) cs[i].classList.toggle('on', cs[i].getAttribute('data-m') === BIZ.mode);
      render();
    });

    function render() {
      if (BIZ.mode === 'promo') {
        pane.innerHTML = '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-mega', 13) + ' 매장 사진 1장 → 홍보 문구</b>'
          + photoButtons('lf-bizp', '매장·메뉴판 찍기', '사진 고르기')
          + '<div id="lf-bizp-prev"></div>'
          + '<label class="rklh-lab" for="lf-bizp-in">가게 이름 · 업종 · 대표 메뉴 · 강점 (글로만 만들어도 돼요)</label>'
          + '<textarea id="lf-bizp-in" class="rklh-in" placeholder="예: 부곡동 할매순대국 / 순대국 전문 / 24시 / 국내산 돼지 / 포장 가능"></textarea>'
          + '<div class="rklh-row"><button type="button" class="rklh-btn pri" id="lf-bizp-go">' + ico('i-sparkle', 15) + ' 홍보 문구 만들기</button></div>'
          + '<div id="lf-bizp-res"></div>'
          + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-bizp-copy">' + ico('i-note', 13) + ' 복사</button></div></div>';
        var shot = '';
        bindPhoto('lf-bizp', function (d) {
          shot = d;
          var prev = $('lf-bizp-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + d + '" alt="매장·메뉴판 사진"></div>';
        });
        $('lf-bizp-go').addEventListener('click', function (ev) {
          ev.preventDefault();
          var info = String(($('lf-bizp-in') || {}).value || '').trim();
          var res = $('lf-bizp-res');
          if (!shot && !info) { toast('매장 사진을 찍거나 가게 정보를 적어 주세요.'); return; }
          if (shot) {
            var q = '매장·메뉴판 사진입니다. 네이버 블로그·인스타그램에 올릴 짧은 홍보 문구를 써 주세요: ① 제목(한 줄) ② 본문 4~6줄(친근하게, 과장 없이) ③ 해시태그 5개.' + (info ? (' 가게 정보: ' + info) : ' 사진에서 보이는 내용만 쓰세요.');
            visionAsk(shot, q, '매장 사진으로 홍보 문구를 쓰고 있어요', function (ans) {
              res.innerHTML = ans ? ('<div class="rklh-result">' + esc(ans) + '</div>') : '<div class="rklh-result err">홍보 문구를 만들지 못했어요 — 다시 시도해 주세요.</div>';
            });
          } else {
            res.innerHTML = '<div class="rklh-result">레키가 홍보 문구를 쓰고 있어요…</div>';
            aiAsk('가게 홍보 문구를 써 주세요. ① 제목 한 줄 ② 본문 4~6줄 ③ 해시태그 5개. 과장하지 말고 친근하게. 가게 정보: ' + info, function (r) {
              res.innerHTML = r ? ('<div class="rklh-result">' + esc(r) + '</div>') : '<div class="rklh-result err">문구를 만들지 못했어요.</div>';
            });
          }
        });
        $('lf-bizp-copy').addEventListener('click', function (ev) {
          ev.preventDefault();
          var t = String(($('lf-bizp-res') || {}).textContent || '').trim();
          if (!t) { toast('먼저 홍보 문구를 만들어 주세요.'); return; }
          try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); toast('복사했어요 — 네이버·인스타에 붙여 넣으세요.'); } else toast('길게 눌러 복사해 주세요.'); } catch (e) { toast('길게 눌러 복사해 주세요.'); }
        });
      } else {
        pane.innerHTML = '<div class="rklh-card2"><b class="rklh-ct">' + ico('i-receipt', 13) + ' 마감지·거래명세표 3초 정리</b>'
          + photoButtons('lf-bizc', '마감지·영수증 찍기', '사진 고르기')
          + '<div id="lf-bizc-prev"></div>'
          + '<div id="lf-bizc-res"></div>'
          + '<div class="rklh-row"><button type="button" class="rklh-btn ghost sm" id="lf-bizc-copy">' + ico('i-note', 13) + ' 복사</button>'
          + '<button type="button" class="rklh-btn ghost sm" id="lf-bizc-say">' + ico('i-sound', 13) + ' 소리로 듣기</button></div></div>';
        var last = '';
        bindPhoto('lf-bizc', function (d) {
          var prev = $('lf-bizc-prev'); if (prev) prev.innerHTML = '<div class="rklh-prev"><img src="' + d + '" alt="마감지·거래명세표 사진"></div>';
          var q = '카드 단말기 마감지·거래명세표·손글씨 장부 사진입니다. ① 오늘 매출 합계 ② 결제수단별(카드·현금·이체) 금액 ③ 지출·환불 ④ 특이사항을 한국어 4~7줄로 정리해 주세요. 안 보이는 항목은 "확인되지 않음"으로 적어 주세요.';
          visionAsk(d, q, '마감지 매출·지출을 정리하고 있어요', function (ans) {
            last = ans || '';
            var res = $('lf-bizc-res');
            if (res) res.innerHTML = ans ? ('<div class="rklh-result">' + esc(ans) + '</div>') : '<div class="rklh-result err">마감지를 읽지 못했어요 — 반듯하게 다시 찍어 주세요.</div>';
            if (ans) speakTxt(ans);
          });
        });
        $('lf-bizc-copy').addEventListener('click', function (ev) {
          ev.preventDefault(); if (!last) { toast('먼저 찍어 주세요.'); return; }
          try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(last); toast('복사했어요.'); } else toast('길게 눌러 복사해 주세요.'); } catch (e) { toast('길게 눌러 복사해 주세요.'); }
        });
        $('lf-bizc-say').addEventListener('click', function (ev) { ev.preventDefault(); if (last) speakTxt(last); else toast('먼저 찍어 주세요.'); });
      }
    }
    render();
  };

  /* ── 5. "만능" 두 글자 호출 · "생활편의" 음성 호출 ──────────────────────── */
  var WAKE_RE = /^(?:레키야|레키|렉키야|렉키|렉카야|레카야|레카|네키야|네키|내키야|내키|내가|래키야|래키|리키야|리키|레끼야|레끼|렉끼|레기|백희야|백희|백기야|백이야|배기야|내거야|내꺼야|내거|내꺼)\s*/;

  function voiceReply(t) {
    var s = String(t || '').trim();
    if (!s) return;
    try { if (typeof window.rkVsSub === 'function') window.rkVsSub('[ai] ' + s); } catch (e0) {}
    try { if (typeof window.rkSpeakMark === 'function') window.rkSpeakMark(8000); } catch (e1) {}
    try { if (typeof window.addBub === 'function' && hasRoom()) window.addBub('ai', s); } catch (e2) {}
    try { if (typeof window.say === 'function') window.say(s); } catch (e3) {}
    try { if (typeof window.setToast === 'function') window.setToast(s); } catch (e4) {}
  }

  function openMannung() {
    /* 레키 눈 크게 뜨기(pope) */
    try { if (window.rkLip677 && typeof window.rkLip677.expr === 'function') window.rkLip677.expr('pope', 1900); } catch (e0) {}
    try { if (typeof window.rkSpeakMark === 'function') window.rkSpeakMark(6000); } catch (e1) {}
    var ok = false;
    try { if (typeof window.rkCamOpen === 'function') ok = !!window.rkCamOpen('photo'); } catch (e2) { ok = false; }
    if (!ok) { try { if (typeof window.openVisionSheet === 'function') { window.openVisionSheet(); ok = true; } } catch (e3) {} }
    try { if (typeof window.setToast === 'function') window.setToast(ok ? '만능! 레키가 만능카메라를 열었어요 — 찍으면 바로 분석해 드려요.' : '만능카메라를 준비하고 있어요 — 잠시 뒤 다시 말해 주세요.'); } catch (e4) {}
    try { if (hasRoom() && window.rkVsSub) window.rkVsSub('[ai] 네, 만능카메라 열게요! 찍으면 스캔 레이저로 훑어서 바로 분석해 드려요.'); } catch (e5) {}
    return ok;
  }

  function lifeVoice(raw) {
    var orig = String(raw == null ? '' : raw).trim();
    if (!orig) return false;
    var s = orig.replace(/[.!?,~"'“”‘’()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(WAKE_RE, '').trim();
    var c = s.replace(/\s+/g, '').toLowerCase();
    if (!c) return false;
    /* ① "만능" 두 글자 → AI 만능카메라 즉시 실행 (단, 만능 문서·등록증·손글씨·세금 등은 기존 흐름에 맡긴다) */
    if (!/문서|등록증|손글씨|세금|표준|동의서|계산서|명함|확인서/.test(c)) {
      if (/^만능(?:카메라)?(?:켜|켜줘|켜주세요|열어|열어줘|열어주세요|열어라|실행|실행해|보여줘|보여|오픈|준비|줘|해|해줘|한번)?$/.test(c)) {
        var ok = openMannung();
        try { window.__rkLastMannungAt = Date.now(); } catch (eT) {}
        return ok || true;
      }
    }
    /* ② "생활편의 열어줘" */
    if (/^(?:생활편의|생활편이|생활편리|생활편에|생활편의메뉴|생활편의창|생활편의통합|생활편의기능)(?:열어줘|열어|켜|켜줘|보여줘|보여|열기|오픈|해줘|해|줘)?$/.test(c)
      || /^생활편의(?:메뉴|창|열어|켜|보여|오픈)/.test(c)) {
      openHub({});
      voiceReply('생활편의 통합 메뉴를 열었어요. 운전·차량 7가지와 주부·생활·2040·매장 7가지, 원하는 카드를 톡 누르거나 말로 시켜 주세요.');
      return true;
    }
    return false;
  }

  /* rkSmartCmd 사슬 맨 앞에 끼운다 — 앞선 모듈들의 표시를 이어받아 재감싸기 반복을 막는다 */
  function hookSmart() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkLife731) return false;
    var w = function (raw) {
      try { if (lifeVoice(raw)) return true; } catch (e0) {}
      return f.apply(this, arguments);
    };
    w.__rkLife731 = 1;
    w.__rkKaraoke730 = 1; w.__rkl675 = 1; w.__rkMap710 = 1; w.__rkRoom678 = 1;
    window.rkSmartCmd = w;
    return true;
  }

  /* ── 6. 전체 메뉴(#rk-apps) 배너 자리 보강 — apps-v608 이 배너를 직접 넣는다 ── */

  /* ── 7. 바깥에 내주는 손잡이 ──────────────────────────────────────────── */
  window.rkLifeOpen = function (o) { return openHub(o || {}); };
  window.rkLifeClose = function () { return closeHub(); };
  window.rkLifeFeature = function (k) { return openFeature(k); };
  window.rkLifeHome = function () { showHome(); };
  window.rkManungOpen = openMannung;
  window.RKLIFE731 = {
    version: V,
    open: openHub, close: closeHub, feature: openFeature, home: showHome,
    voice: lifeVoice, manung: openMannung,
    scanStart: rkScanStart, scanEnd: rkScanEnd, scanHide: rkScanHide,
    scanOn: function () { return !!SCAN.on; },
    features: FEATURES, state: function () { return { cur: HUB.cur, tab: HUB.tab, scan: !!SCAN.on }; }
  };

  /* ── 8. 부팅 ──────────────────────────────────────────────────────────── */
  try {
    if (!hookSmart()) {
      var tries = 0;
      var hT = setInterval(function () { tries++; if (hookSmart() || tries > 60) { try { clearInterval(hT); } catch (e) {} } }, 250);
    }
    /* 다른 모듈이 위로 다시 감싸면 주기적으로 맨 앞에 다시 끼운다 */
    setInterval(function () { try { if (window.rkSmartCmd && !window.rkSmartCmd.__rkLife731) hookSmart(); } catch (e) {} }, 700);
  } catch (eH) {}

  /* 뒤로가기: talk.html 역순 LIFO 스택(rkHistPushFn)이 관리할 때는 그쪽 콜백이 닫는다.
     본 앱처럼 브리지가 없는 곳에서만 기존처럼 직접 닫는다. */
  try {
    window.addEventListener('popstate', function () {
      try {
        if (typeof window.rkHistPushFn === 'function') return;
        if (HUB.root && !HUB.root.hidden) closeHub(true);
      } catch (e) {}
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      try { if (SCAN.on) { rkScanHide(); return; } } catch (e0) {}
      try { if (HUB.root && !HUB.root.hidden) { ev.preventDefault(); if (HUB.cur) showHome(); else closeHub(); } } catch (e1) {}
    }, true);
  } catch (eK) {}
})();
