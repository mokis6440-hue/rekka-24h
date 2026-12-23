/* ══════════════════════════════════════════════════════════════════════════════
   rk-v818c.js — 50차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
     ① 화면에 직접 손가락으로 쓰는 «손글씨 필기판» (#rk818cPad)
        · 여는 법: 입력줄 옆 [✍️] 버튼(#rk818cPadBtn) · 말로 «손글씨» «화면에 쓸게» «필기판»
        · 도구: 펜(기본) · 지우개 · 전체 지우기 · 굵기(얇게/보통/굵게) · 닫기(뒤로가기 LIFO 1겹)
        · PointerEvent(터치·마우스·펜) · 고해상도 canvas(dpr) · 획 저장 → 크기 바뀌어도 다시 그림
        · [인식해서 입력] → /api/vision(mode:handwrite) → 채팅 입력창(#textInput)에 넣기(확인·수정 후 전송)
        · [바로 전송] → 인식 글자를 레키에게 바로 전송 (실패: «인식하지 못했어요 — 다시 써 주세요» · 그림 유지)
        · [이미지 첨부] → 쓴 손글씨 이미지를 채팅 첨부(state.pendingImage · #attachRow)로
        · LIFO: window.rkHistPushFn('rk818c-pad', close) / rkHistWithdraw('rk818c-pad')
     ② 검증용: window.__rk818c.state() / open() / close() / setTool() / setWidth() / clear()
                / drawStroke([[x,y],...]) / recognize() / toInput() / send() / attach() / exportDataUrl()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk818c) return;
  var VERSION = '818c';
  var VISION_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/vision';
  var OCR_PROMPT = '이 그림은 화면에 손가락으로 직접 쓴 한국어 손글씨다. 보이는 글자를 왼쪽에서 오른쪽으로, 위에서 아래로 한 줄도 빠뜨리지 말고 그대로 옮겨 적어라. 숫자·금액·차량번호·날짜·거리(km)·주소는 한 글자도 바꾸지 말고 원문 그대로 적어라. 읽기 어려운 글자는 [못 읽음]으로 표시하라. 설명·요약·추측은 쓰지 말고 옮겨 적은 글자만 내놓아라.';
  var WIDTHS = { thin: 2.4, mid: 4.4, thick: 8.2 };
  var PAD = { open: false, tool: 'pen', width: 'mid', strokes: [], drawing: null, busy: false, lastText: '', lastInserted: '', lastAttached: '', lastAction: '', msg: '', msgErr: false, openedAt: 0 };
  var el = null, cv = null, ctx = null, emptyEl = null, msgEl = null, msgTid = 0, ro = null;

  function $id(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function tol() { try { if (typeof window.setToast === 'function') window.setToast.apply(null, arguments); } catch (e) {} }
  function html() { return document.documentElement; }

  /* ── 손글씨 아이콘(SVG) ─────────────────────────────────────────────── */
  var PEN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15.6 3.9a2.2 2.2 0 0 1 3.1 3.1L8.4 17.3l-4.1 1 1-4.1Z"/><path d="M14.2 5.3 17.3 8.4"/><path d="M3.4 21.1h17.2"/></svg>';

  /* ══ ① 입력줄 옆 [✍️] 버튼 ══════════════════════════════════════════════ */
  function ensureBtn() {
    try {
      if ($id('rk818cPadBtn')) return true;
      var tools = $id('rk816sTools');
      var plus = $id('rk816sPlusBtn'), col = $id('rk816sCollapse');
      if (tools) {
        var b = document.createElement('button');
        b.type = 'button'; b.id = 'rk818cPadBtn'; b.className = 'rk816s-tool rk818c-padbtn';
        b.setAttribute('aria-label', '손글씨 필기판 — 화면에 손가락으로 써서 글자로 옮기기');
        b.title = '손글씨 필기판';
        b.innerHTML = PEN_SVG;
        if (plus && plus.parentNode === tools) tools.insertBefore(b, plus);
        else if (col && col.parentNode === tools) tools.insertBefore(b, col);
        else tools.appendChild(b);
        b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openPad(); });
        return true;
      }
      /* 슬림 입력창이 없는 레이아웃 폴백: 입력칸 왼쪽 안쪽에 작은 버튼 */
      var wrap = $id('typeWrap') || document.querySelector('#talkRoot .tr-typewrap');
      if (wrap) {
        var f = document.createElement('button');
        f.type = 'button'; f.id = 'rk818cPadBtnFallback'; f.className = 'rk818c-padbtn-fb';
        f.setAttribute('aria-label', '손글씨 필기판 — 화면에 손가락으로 써서 글자로 옮기기'); f.title = '손글씨 필기판';
        f.innerHTML = PEN_SVG;
        wrap.insertBefore(f, wrap.firstChild);
        f.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openPad(); });
        return true;
      }
    } catch (e) {}
    return false;
  }
  function btnTries(n) {
    if (ensureBtn()) return;
    if (n > 0) setTimeout(function () { btnTries(n - 1); }, 400);
  }

  /* ══ ② 필기판 DOM ══════════════════════════════════════════════════════ */
  function ensurePad() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk818cPad'; el.className = 'rk818c-pad'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '손글씨 필기판 — 화면에 손가락으로 써서 글자로 옮기기');
    el.innerHTML =
      '<div class="rkc-sheet">'
      + '<div class="rkc-hd"><div class="rkc-title"><b>손글씨 필기판</b><small>손가락으로 써 보세요 — 아래 버튼으로 글자로 옮겨요</small></div>'
      + '<button type="button" class="rkc-x" id="rk818cClose" aria-label="필기판 닫기 — 이전 화면으로">✕</button></div>'
      + '<div class="rkc-tools" role="group" aria-label="필기 도구">'
      + '<button type="button" class="rkc-tool rkc-pen on" id="rk818cPen" data-rktool="pen" aria-pressed="true">펜</button>'
      + '<button type="button" class="rkc-tool rkc-eraser" id="rk818cEraser" data-rktool="eraser" aria-pressed="false">지우개</button>'
      + '<button type="button" class="rkc-tool rkc-clear" id="rk818cClear" data-rkclear="1">전체 지우기</button>'
      + '<span class="rkc-sep" aria-hidden="true"></span>'
      + '<button type="button" class="rkc-tool rkc-w" data-rkw="thin" aria-pressed="false">얇게</button>'
      + '<button type="button" class="rkc-tool rkc-w on" data-rkw="mid" aria-pressed="true">보통</button>'
      + '<button type="button" class="rkc-tool rkc-w" data-rkw="thick" aria-pressed="false">굵게</button>'
      + '</div>'
      + '<div class="rkc-stage" id="rk818cStage">'
      + '<canvas id="rk818cCanvas" class="rkc-canvas" aria-label="손글씨 쓰는 판 — 여기에 손가락으로 쓰세요"></canvas>'
      + '<div class="rkc-empty" id="rk818cEmpty" aria-hidden="true">여기에 손가락으로 써 보세요</div>'
      + '<div class="rkc-msg" id="rk818cMsg" role="status" aria-live="polite" hidden></div>'
      + '</div>'
      + '<div class="rkc-acts" role="group" aria-label="손글씨 처리">'
      + '<button type="button" class="rkc-act main" id="rk818cToInput" aria-label="인식해서 입력 — 글자를 읽어 채팅 입력창에 넣기">인식해서 입력</button>'
      + '<button type="button" class="rkc-act send" id="rk818cSend" aria-label="바로 전송 — 읽은 글자를 레키에게 바로 보내기">바로 전송</button>'
      + '<button type="button" class="rkc-act" id="rk818cAttach" aria-label="이미지 첨부 — 쓴 손글씨 그림 그대로 채팅 첨부로 넣기">이미지 첨부</button>'
      + '</div>'
      + '</div>';
    (document.body || html()).appendChild(el);
    cv = $id('rk818cCanvas'); ctx = cv.getContext('2d');
    emptyEl = $id('rk818cEmpty'); msgEl = $id('rk818cMsg');

    /* 버튼 */
    $id('rk818cClose').addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closePad('close'); });
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var tb = t.closest('[data-rktool]');
      if (tb) { e.preventDefault(); setTool(tb.getAttribute('data-rktool')); return; }
      if (t.closest('[data-rkclear]')) { e.preventDefault(); clearPad(); return; }
      var wb = t.closest('[data-rkw]');
      if (wb) { e.preventDefault(); setWidth(wb.getAttribute('data-rkw')); return; }
    });
    $id('rk818cToInput').addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} toInput(); });
    $id('rk818cSend').addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} sendNow(); });
    $id('rk818cAttach').addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} attachImage(); });

    /* PointerEvent — 터치·펜·마우스 모두 */
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', function (e) { if (PAD.drawing && e.pointerId === PAD.drawing.pid) onUp(e); });
    cv.addEventListener('contextmenu', function (e) { try { e.preventDefault(); } catch (e0) {} });
    return el;
  }

  function fitCanvas() {
    if (!cv) return;
    var r = cv.getBoundingClientRect();
    var w = Math.max(40, Math.round(r.width)), h = Math.max(40, Math.round(r.height));
    var dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    cv.__cssW = w; cv.__cssH = h; cv.__dpr = dpr;
    redraw();
  }

  function strokeWidth(tool) {
    var base = WIDTHS[PAD.width] || WIDTHS.mid;
    return tool === 'eraser' ? Math.max(14, base * 4.2) : base;
  }

  function drawStrokeOn(c, s) {
    var pts = s.pts || []; if (!pts.length) return;
    var dpr = cv.__dpr || 1;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (s.tool === 'eraser') { c.globalCompositeOperation = 'destination-out'; c.strokeStyle = 'rgba(0,0,0,1)'; c.fillStyle = 'rgba(0,0,0,1)'; }
    else { c.globalCompositeOperation = 'source-over'; c.strokeStyle = '#10304f'; c.fillStyle = '#10304f'; }
    c.lineWidth = Math.max(1, (s.w || 4) * dpr);
    if (pts.length === 1) {
      c.beginPath(); c.arc(pts[0][0] * dpr, pts[0][1] * dpr, c.lineWidth / 2, 0, Math.PI * 2); c.fill();
    } else {
      c.beginPath(); c.moveTo(pts[0][0] * dpr, pts[0][1] * dpr);
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i];
        var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        c.quadraticCurveTo(a[0] * dpr, a[1] * dpr, mx * dpr, my * dpr);
      }
      var last = pts[pts.length - 1];
      c.lineTo(last[0] * dpr, last[1] * dpr);
      c.stroke();
    }
    c.restore();
  }

  function redraw() {
    if (!ctx || !cv) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (var i = 0; i < PAD.strokes.length; i++) drawStrokeOn(ctx, PAD.strokes[i]);
    if (emptyEl) emptyEl.hidden = hasInk();
    try { window.__rk818cInk = { strokes: PAD.strokes.length, hasInk: hasInk() }; } catch (e0) {}
  }
  function hasInk() {
    for (var i = 0; i < PAD.strokes.length; i++) if (PAD.strokes[i].tool === 'pen') return true;
    return false;
  }
  function pos(e) {
    var r = cv.getBoundingClientRect();
    return [Math.max(0, Math.min(r.width, e.clientX - r.left)), Math.max(0, Math.min(r.height, e.clientY - r.top))];
  }
  function onDown(e) {
    if (PAD.busy) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { e.preventDefault(); } catch (e0) {}
    try { cv.setPointerCapture(e.pointerId); } catch (e1) {}
    PAD.drawing = { tool: PAD.tool, w: strokeWidth(PAD.tool), pts: [pos(e)], pid: e.pointerId };
    PAD.strokes.push(PAD.drawing);
    redraw();
    hideMsg();
  }
  function onMove(e) {
    if (!PAD.drawing || e.pointerId !== PAD.drawing.pid) return;
    try { e.preventDefault(); } catch (e0) {}
    var pts = PAD.drawing.pts, p = pos(e), last = pts[pts.length - 1];
    if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 0.7) return;
    pts.push(p);
    redraw();
  }
  function onUp(e) {
    if (!PAD.drawing) return;
    if (e && e.pointerId != null && PAD.drawing.pid != null && e.pointerId !== PAD.drawing.pid) return;
    try { cv.releasePointerCapture(PAD.drawing.pid); } catch (e0) {}
    PAD.drawing = null;
    redraw();
  }

  /* ── 도구 ─────────────────────────────────────────────────────────────── */
  function setTool(t) {
    PAD.tool = (t === 'eraser') ? 'eraser' : 'pen';
    if (el) {
      var pb = $id('rk818cPen'), eb = $id('rk818cEraser');
      if (pb) { pb.classList.toggle('on', PAD.tool === 'pen'); pb.setAttribute('aria-pressed', PAD.tool === 'pen' ? 'true' : 'false'); }
      if (eb) { eb.classList.toggle('on', PAD.tool === 'eraser'); eb.setAttribute('aria-pressed', PAD.tool === 'eraser' ? 'true' : 'false'); }
      el.setAttribute('data-tool', PAD.tool);
    }
    return PAD.tool;
  }
  function setWidth(w) {
    PAD.width = WIDTHS[w] ? w : 'mid';
    if (el) {
      var bs = el.querySelectorAll('[data-rkw]');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-rkw') === PAD.width;
        bs[i].classList.toggle('on', on); bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      el.setAttribute('data-width', PAD.width);
    }
    return PAD.width;
  }
  function clearPad() {
    PAD.strokes = []; PAD.drawing = null; redraw(); hideMsg();
    return true;
  }
  function showMsg(t, err, keep) {
    PAD.msg = String(t || ''); PAD.msgErr = !!err;
    if (!msgEl) return;
    msgEl.textContent = PAD.msg; msgEl.hidden = !PAD.msg;
    msgEl.classList.toggle('is-err', !!err);
    if (msgTid) { clearTimeout(msgTid); msgTid = 0; }
    if (PAD.msg && !keep) msgTid = setTimeout(function () { if (!PAD.busy) hideMsg(); }, err ? 4200 : 2600);
  }
  function hideMsg() { PAD.msg = ''; PAD.msgErr = false; if (msgEl) { msgEl.hidden = true; msgEl.textContent = ''; } }
  function setBusy(on, label) {
    PAD.busy = !!on;
    if (el) el.classList.toggle('is-busy', !!on);
    var ids = ['rk818cToInput', 'rk818cSend', 'rk818cAttach', 'rk818cClear'];
    for (var i = 0; i < ids.length; i++) { var b = $id(ids[i]); if (b) b.disabled = !!on; }
    if (on && label) showMsg(label, false, true);
  }

  /* ── 열기 / 닫기 (LIFO 1겹) ──────────────────────────────────────────── */
  function stackHas(key) {
    try { var p = window.__talk && window.__talk.hal ? window.__talk.hal.path : null; if (p && p.indexOf(key) >= 0) return true; } catch (e0) {}
    try { var st = window.__talkExt || []; for (var i = 0; i < st.length; i++) if (st[i].id === key) return true; } catch (e1) {}
    return false;
  }
  function openPad() {
    ensurePad();
    if (PAD.open) { fitCanvas(); return true; }
    PAD.open = true; PAD.openedAt = now();
    el.hidden = false;
    html().classList.add('rk818c-pad-on');
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk818c-pad', function () { closePad('back'); }); } catch (e0) {}
    requestAnimationFrame(function () { fitCanvas(); requestAnimationFrame(fitCanvas); });
    setTimeout(fitCanvas, 120); setTimeout(fitCanvas, 320);
    try { ro = new ResizeObserver(function () { fitCanvas(); }); ro.observe($id('rk818cStage')); } catch (e1) {}
    PAD.lastAction = 'open';
    try { window.__rk818cPadState = { open: true, at: now(), strokes: PAD.strokes.length }; } catch (e2) {}
    return true;
  }
  function closePad(reason) {
    if (!PAD.open) return false;
    PAD.open = false; PAD.drawing = null;
    if (el) el.hidden = true;
    html().classList.remove('rk818c-pad-on');
    try { if (ro) { ro.disconnect(); ro = null; } } catch (e0) {}
    if (reason !== 'back') { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk818c-pad'); } catch (e1) {} }
    PAD.lastClose = reason || 'close';
    if (!reason || reason === 'close' || reason === 'back') PAD.lastAction = 'close:' + (reason || 'close');   /* toInput:ok · send:ok · attach 결과 유지 */
    try { window.__rk818cPadState = { open: false, at: now(), reason: reason || 'close' }; } catch (e2) {}
    return true;
  }

  /* ── 캔버스 → 흰 배경 합성 이미지(내용 영역만 잘라 크게) ───────────────── */
  function exportDataUrl() {
    if (!cv || !hasInk()) return '';
    var dpr = cv.__dpr || 1, W = cv.width, H = cv.height;
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    PAD.strokes.forEach(function (s) {
      if (s.tool !== 'pen') return;
      s.pts.forEach(function (p) {
        if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
      });
    });
    if (!(maxX > minX) && !(maxY > minY)) return '';
    var padPx = 26;
    var sx = Math.max(0, Math.floor((minX - padPx) * dpr)), sy = Math.max(0, Math.floor((minY - padPx) * dpr));
    var ex = Math.min(W, Math.ceil((maxX + padPx) * dpr)), ey = Math.min(H, Math.ceil((maxY + padPx) * dpr));
    var sw = Math.max(8, ex - sx), sh = Math.max(8, ey - sy);
    var scale = Math.min(3, 1400 / Math.max(sw, sh));
    if (scale < 1) scale = 1;
    var c = document.createElement('canvas');
    c.width = Math.max(8, Math.round(sw * scale)); c.height = Math.max(8, Math.round(sh * scale));
    var x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(cv, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.92);
  }

  /* ── OCR (/api/vision 기존 손글씨 경로) ─────────────────────────────── */
  function parseVision(j) {
    if (!j) return '';
    var res = (j.result !== undefined && j.result !== null) ? j.result : j;
    var tx = '';
    if (typeof res === 'string') tx = res;
    else if (res && typeof res === 'object') tx = res.handwriting || res.text || res.originalText || res.raw || res.summary || '';
    if (!tx && typeof j.text === 'string') tx = j.text;
    if (!tx && typeof j.handwriting === 'string') tx = j.handwriting;
    tx = String(tx || '').replace(/\[못\s*읽음\]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
    if (/^[.\-_,;:{}()\[\]"'`~\s]*$/.test(tx)) tx = '';
    return tx;
  }
  function recognize() {
    var data = exportDataUrl();
    if (!data) return Promise.resolve({ ok: false, reason: 'empty', text: '' });
    try { window.__rk818cLastReq = { at: now(), len: data.length, mode: 'handwrite' }; } catch (e0) {}
    return fetch(VISION_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: data, mode: 'handwrite', prompt: OCR_PROMPT })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var tx = parseVision(j);
      var ok = !!(j && j.ok !== false && tx);
      PAD.lastText = tx;
      try { window.__rk818cLastRes = { ok: ok, text: tx, at: now() }; } catch (e1) {}
      return { ok: ok, text: tx, reason: ok ? '' : 'no_text', data: data };
    })['catch'](function (e) {
      try { window.__rk818cLastRes = { ok: false, text: '', error: String(e && e.message || e), at: now() }; } catch (e2) {}
      return { ok: false, reason: 'net', text: '', data: data };
    });
  }

  /* ── [인식해서 입력] ─────────────────────────────────────────────────── */
  function setInputValue(tx) {
    var ti = $id('textInput');
    if (!ti) return false;
    try {
      var d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      if (d && d.set) d.set.call(ti, tx); else ti.value = tx;
    } catch (e0) { ti.value = tx; }
    try { ti.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
    try { ti.focus({ preventScroll: true }); } catch (e2) { try { ti.focus(); } catch (e3) {} }
    return true;
  }
  function toInput() {
    if (PAD.busy) return Promise.resolve({ ok: false, reason: 'busy' });
    if (!hasInk()) { showMsg('먼저 화면에 글씨를 써 주세요', true); return Promise.resolve({ ok: false, reason: 'empty' }); }
    setBusy(true, '레키가 쓴 글자를 읽고 있어요…');
    return recognize().then(function (r) {
      setBusy(false);
      if (!r.ok) { showMsg('인식하지 못했어요 — 다시 써 주세요', true, true); PAD.lastAction = 'toInput:fail'; return { ok: false, reason: r.reason || 'fail' }; }
      setInputValue(r.text);
      PAD.lastInserted = r.text; PAD.lastAction = 'toInput:ok';
      showMsg('입력창에 넣었어요 — 확인하고 고친 뒤 보내세요', false);
      tol('손글씨를 입력창에 넣었어요 — 확인 후 보내세요');
      setTimeout(function () { if (PAD.open) closePad('inserted'); }, 420);
      return { ok: true, text: r.text };
    });
  }

  /* ── [바로 전송] ─────────────────────────────────────────────────────── */
  function sendNow() {
    if (PAD.busy) return Promise.resolve({ ok: false, reason: 'busy' });
    if (!hasInk()) { showMsg('먼저 화면에 글씨를 써 주세요', true); return Promise.resolve({ ok: false, reason: 'empty' }); }
    setBusy(true, '레키가 쓴 글자를 읽고 있어요…');
    return recognize().then(function (r) {
      setBusy(false);
      if (!r.ok) { showMsg('인식하지 못했어요 — 다시 써 주세요', true, true); PAD.lastAction = 'send:fail'; return { ok: false, reason: r.reason || 'fail' }; }
      PAD.lastText = r.text; PAD.lastAction = 'send:ok';
      closePad('sent');
      try { if (window.__talk && window.__talk.handleUserText) window.__talk.handleUserText(r.text, { via: 'handwrite' }); } catch (e0) {}
      return { ok: true, text: r.text };
    });
  }

  /* ── [이미지 첨부] ───────────────────────────────────────────────────── */
  function attachImage() {
    if (PAD.busy) return { ok: false, reason: 'busy' };
    var data = exportDataUrl();
    if (!data) { showMsg('먼저 화면에 글씨를 써 주세요', true); return { ok: false, reason: 'empty' }; }
    try { var st = window.__talk && window.__talk.state; if (st) st.pendingImage = data; } catch (e0) {}
    var row = $id('attachRow'), th = $id('attachThumb');
    if (th) th.src = data;
    if (row) row.hidden = false;
    PAD.lastAttached = data; PAD.lastAction = 'attach';
    closePad('attach');
    tol('손글씨 이미지를 첨부했어요 — 보낼 말을 적어 주세요');
    return { ok: true, len: data.length };
  }

  /* ── 검증용 프로그램 그리기 ──────────────────────────────────────────── */
  function drawStroke(points) {
    if (!cv) ensurePad();
    if (!PAD.open) openPad();
    fitCanvas();
    var pts = (points || []).map(function (p) { return [Number(p[0]) || 0, Number(p[1]) || 0]; });
    if (!pts.length) return false;
    PAD.strokes.push({ tool: PAD.tool, w: strokeWidth(PAD.tool), pts: pts });
    redraw();
    return true;
  }

  /* ── 상태 공개 ───────────────────────────────────────────────────────── */
  function state() {
    return {
      version: VERSION, open: !!PAD.open, tool: PAD.tool, width: PAD.width, busy: !!PAD.busy,
      strokes: PAD.strokes.length, hasInk: hasInk(), penStrokes: PAD.strokes.filter(function (s) { return s.tool === 'pen'; }).length,
      eraserStrokes: PAD.strokes.filter(function (s) { return s.tool === 'eraser'; }).length,
      msg: PAD.msg, msgErr: PAD.msgErr, lastText: PAD.lastText, lastInserted: PAD.lastInserted,
      lastAction: PAD.lastAction, lastClose: PAD.lastClose || '', attachedLen: PAD.lastAttached ? PAD.lastAttached.length : 0,
      padHidden: el ? !!el.hidden : true,
      canvas: cv ? { w: Math.round(cv.getBoundingClientRect().width), h: Math.round(cv.getBoundingClientRect().height), bw: cv.width, bh: cv.height, dpr: cv.__dpr || 1 } : null,
      btn: !!($id('rk818cPadBtn') || $id('rk818cPadBtnFallback')),
      inputValue: ($id('textInput') || {}).value || '',
      attachVisible: (function () { var r = $id('attachRow'); return !!(r && !r.hidden); })()
    };
  }

  window.__rk818c = {
    version: VERSION, open: openPad, close: closePad, isOpen: function () { return !!PAD.open; },
    setTool: setTool, setWidth: setWidth, clear: clearPad, drawStroke: drawStroke,
    recognize: recognize, toInput: toInput, send: sendNow, attach: attachImage, exportDataUrl: exportDataUrl,
    state: state
  };

  function boot() {
    btnTries(12);
    /* 슬림 입력창이 나중에 다시 그려져도 버튼 유지 */
    setInterval(function () { try { ensureBtn(); } catch (e) {} }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  try { window.__rk818cBootAt = now(); } catch (e) {}
})();
