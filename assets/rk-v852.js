/* ══════════════════════════════════════════════════════════════════════════════
   rk-v852.js — v852 로컬 미리보기 (커밋·푸시·서버 배포 금지 · worker.js 무수정 · v847~v851 무회귀)
     [1] 홈 이퀄라이저 — 대기 정지(파란 톤 복원) · 화면/위젯 터치·스와이프·카드 전환 = 빨강 활발 (손 뗀 뒤 1.2초)
     [2] 유튜브 레이아웃 — 1/2/3분할·반반·통화 중 반반 정중앙 자동맞춤 · 칸 폴백(YouTube에서 열기) · 빈 상태 칩 보호
         키보드 열림(visualViewport) = 입력 독 키보드 위 고정 · 검은 PIP 삭제 → «위쳇처럼 포개기» 카드 스택
     [3] 공식채널 · 제보영상 — 큰 공식 유튜브 모니터(터치 → 공식 유튜브 모니터 · LIFO 역순 복귀) · 내 댓글 삭제
   검증용 API: window.__rk852.state() · eq() · yt() · stack() · off() · markAlive(k) · openCard(key)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk852) return;
  var V = '852';
  var H = document.documentElement;
  var CH_URL = 'https://www.youtube.com/channel/UCwPx1RBFwzeQbdFEMNn_jIQ';   /* 렉카연대 · 레키와 24시 공식 채널 */
  var WATCH = 'https://www.youtube.com/watch?v=';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function talkView() { return String(talkState().view || ''); }
  function log(k, v) { try { (window.__rk852_log = window.__rk852_log || {})[k] = v; } catch (e) {} }
  function setAttr(k, v) { try { if (v === null) { if (H.hasAttribute(k)) H.removeAttribute(k); } else if (H.getAttribute(k) !== v) H.setAttribute(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function svg(inner, sw) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2.2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  var IC = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7.4 4.6v14.8L19.6 12z"/></svg>',
    check: svg('<path d="M5 12.5l4.6 4.6L19 7.5"/>', 2.6),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.8),
    doc: svg('<path d="M7 3.6h7.4L19 8.2V20a.8.8 0 0 1-.8.8H7a.8.8 0 0 1-.8-.8V4.4a.8.8 0 0 1 .8-.8Z"/><path d="M14 3.8v4.6h4.6M9.4 13h5.6M9.4 16.4h5.6"/>'),
    won: svg('<path d="M4 7.2l2.6 9.6L9.6 8.6l3 8.2 3-8.2 3 8.2L21 7.2"/><path d="M6 15.4h12"/>'),
    memo: null
  };
  IC.naver = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M5 4.5h4.2l5.6 9.2V4.5H19v15h-4.2l-5.6-9.2v9.2H5z"/></svg>';
  IC.pin = svg('<path d="M12 21s6.4-5.6 6.4-11.1A6.4 6.4 0 0 0 5.6 9.9C5.6 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.3"/>');
  IC.cam = svg('<path d="M4 7.4h9.6v9.2H4z"/><path d="M13.6 10.4l5.4-2.6v8.4l-5.4-2.6z"/>');
  IC.tv = svg('<rect x="3.4" y="5.6" width="17.2" height="12.4" rx="2"/><path d="M8.6 21h6.8"/>');

  var S = {
    eqUntil: 0, eqDown: false, eqHits: 0, eqRedN: 0, lastCard: '',
    view: '', feeReq: false, prevYtVid: '',
    cards: [], cardSeq: 0, stackSig: '', stackShown: false, cardAdded: 0, cardClosed: 0, cardOpened: 0,
    yt: { sig: '', alive: { 1: '', 2: '', 3: '' }, start: { 1: 0, 2: 0, 3: 0 }, fbVid: { 1: '', 2: '', 3: '' }, fitN: 0, fbN: 0, layout: null },
    kb: { pinned: false, top: -1, h: -1, n: 0 },
    off: { mon: 0, deleted: 0, actsBottom: false, enh: 0, lastDel: null },
    offYt: { open: false, at: 0, loads: 0, wait: [], loading: false },
    histPushed: false
  };

  /* ══════════════════════════════════════════════════════════════════════════
     [1] 홈 이퀄라이저 — 대기 정지 / 터치·스와이프·카드 전환 = 빨강 활발 (1.2초)
     ══════════════════════════════════════════════════════════════════════════ */
  function setEqAttr(v) {
    try {
      if (H.getAttribute('data-rk848-eq') !== v) H.setAttribute('data-rk848-eq', v);
      var e = id('rk840Eq'); if (e && e.getAttribute('data-rk848-eq') !== v) e.setAttribute('data-rk848-eq', v);
    } catch (e0) {}
  }
  function micNow() {
    var st = talkState();
    return st.rec ? 'listen' : ((st.thinking || st.speaking || st.busy) ? 'run' : 'idle');
  }
  function eqHit(by) {
    if (micNow() !== 'idle') return false;             /* 듣기(초록)·말하기(주황) 중엔 그 색 유지 */
    var until = now() + 1200;
    if (until > S.eqUntil) { S.eqHits++; log('EqHit', { by: by || '', at: now() }); }
    S.eqUntil = until;
    try { if (window.__rk848 && window.__rk848.eqPoke) window.__rk848.eqPoke(); } catch (e) {}
    setEqAttr('red');
    return true;
  }
  function eqTick() {
    if (now() >= S.eqUntil) return;
    if (H.getAttribute('data-rko') !== 'home' && H.getAttribute('data-rko') !== 'youtube') return;
    if (micNow() !== 'idle') return;
    /* rk848 내부 eqPoke 는 620ms 유지 → 종료 560ms 전엔 부르지 않아 정확히 «손 뗀 뒤 1.2초»에 대기로 돌아간다 */
    if (now() < S.eqUntil - 560) { try { if (window.__rk848 && window.__rk848.eqPoke) window.__rk848.eqPoke(); } catch (e) {} }
    setEqAttr('red');
  }
  function eqWire() {
    var presses = ['pointerdown', 'touchstart'];
    var moves = ['pointermove', 'touchmove'];
    var ends = ['pointerup', 'touchend', 'pointercancel', 'touchcancel'];
    var onHome = function () { var r = H.getAttribute('data-rko'); return r === 'home' || r === 'youtube' || r === 'docset' || r === 'naver'; };
    presses.forEach(function (ev) {
      document.addEventListener(ev, function () { S.eqDown = true; if (onHome()) eqHit(ev); }, { capture: true, passive: true });
    });
    moves.forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (!onHome()) return;
        if (ev === 'pointermove' && e && e.pointerType === 'mouse' && e.buttons === 0) return;
        if (!S.eqDown && ev === 'touchmove') S.eqDown = true;
        if (S.eqDown) eqHit(ev);
      }, { capture: true, passive: true });
    });
    ends.forEach(function (ev) {
      document.addEventListener(ev, function () {
        if (!S.eqDown) return;
        S.eqDown = false;
        if (micNow() !== 'idle') return;
        if (onHome()) { S.eqUntil = now() + 1200; try { if (window.__rk848 && window.__rk848.eqPoke) window.__rk848.eqPoke(); } catch (e) {} setEqAttr('red'); log('EqRelease', { at: now() }); }
      }, { capture: true, passive: true });
    });
  }
  function eqCardTick() {
    var c = q('#pfDeck .tr-pf-card.is-c'); if (!c) return;
    var pf = c.getAttribute('data-pf') || '';
    if (!pf) return;
    if (S.lastCard && pf !== S.lastCard) eqHit('card-change');
    S.lastCard = pf;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [2-①] 유튜브 레이아웃 자동맞춤 + 칸 폴백 + 빈 상태 보호
     ══════════════════════════════════════════════════════════════════════════ */
  function ytMode() { return H.getAttribute('data-rk848-yt') || ''; }
  function ytFrames() { return [id('ytFrame'), id('ytFrame2'), id('ytFrame3')]; }
  function ytChips() { return [id('ytSnd1'), id('ytSnd2'), id('ytSnd3')]; }
  function ytSplitN() { var w = id('ytPlayerWrap'); return Math.max(1, Math.min(3, Number(w && w.getAttribute('data-splitn')) || 1)); }
  function ytWide(W, HH) { return (W >= 600 && W / Math.max(1, HH) >= 1.05); }
  function ytLayName(W, HH, n) {
    if (n <= 1) return 'one';
    var wide = ytWide(W, HH);
    if (n === 2) return wide ? 'row' : 'col';
    if (wide) return 'row';
    if (W >= 560) return 't1b2';
    return 'col';
  }
  function ytPositions(W, HH, n) {
    var gap = 4, pos = [], i;
    if (n <= 1) {
      /* v910 (#234689) — Ютуб «전체» 모드(100%) 는 영상이 플레이어 영역을 꽉 채운다(위아래 검은 빈 배경 0) */
      if (ytMode() === 'full') {
        /* 전체 모드: 래퍼가 화면 폭 100%(W+20) 라서 영상도 그 폭·높이를 꽉 채운다 */
        return { lay: 'one', pos: [{ x: 0, y: 0, w: W + 20, h: HH }] };
      }
      var ph = Math.min(HH, W * 9 / 16), pw = ph * 16 / 9;
      if (pw > W) { pw = W; ph = pw * 9 / 16; }
      return { lay: 'one', pos: [{ x: (W - pw) / 2, y: (HH - ph) / 2, w: pw, h: ph }] };
    }
    var lay = ytLayName(W, HH, n);
    if (lay === 'col') {
      var maxPH = (HH - gap * (n - 1)) / n;
      var pw2 = Math.min(W, maxPH * 16 / 9), ph2 = pw2 * 9 / 16;
      var tot = n * ph2 + (n - 1) * gap, y0 = (HH - tot) / 2;
      for (i = 0; i < n; i++) pos.push({ x: (W - pw2) / 2, y: y0 + i * (ph2 + gap), w: pw2, h: ph2 });
    } else if (lay === 'row') {
      var maxPW = (W - gap * (n - 1)) / n;
      var ph3 = Math.min(HH, maxPW * 9 / 16), pw3 = ph3 * 16 / 9;
      var totW = n * pw3 + (n - 1) * gap, x0 = (W - totW) / 2, y3 = (HH - ph3) / 2;
      for (i = 0; i < n; i++) pos.push({ x: x0 + i * (pw3 + gap), y: y3, w: pw3, h: ph3 });
    } else { /* t1b2 — 상 1 + 하 2 */
      var maxPWb = (W - gap) / 2, maxPHb = (HH - gap) / 2;
      var ph4 = Math.min(maxPHb, maxPWb * 9 / 16), pw4 = ph4 * 16 / 9;
      var totH = 2 * ph4 + gap, y4 = (HH - totH) / 2, bx = (W - (2 * pw4 + gap)) / 2;
      pos.push({ x: (W - pw4) / 2, y: y4, w: pw4, h: ph4 });
      pos.push({ x: bx, y: y4 + ph4 + gap, w: pw4, h: ph4 });
      pos.push({ x: bx + pw4 + gap, y: y4 + ph4 + gap, w: pw4, h: ph4 });
    }
    return { lay: lay, pos: pos };
  }

  function ytItemTitle(idv, k) {
    try {
      var st = window.__talk && window.__talk.ytState ? window.__talk.ytState() : null;
      var items = (st && st.items) || [];
      for (var i = 0; i < items.length; i++) if (String(items[i].id) === String(idv)) return String(items[i].title || '');
      var lst = id('ytList');
      if (lst) {
        var on = lst.querySelectorAll('.tr-yt-item');
        for (var j = 0; j < on.length; j++) if (on[j].getAttribute('data-vid') === idv) { var b = on[j].querySelector('.tr-yt-tx b'); if (b) return b.textContent || ''; }
      }
    } catch (e) {}
    return (k > 1 ? '영상 ' + k : '유튜브 영상');
  }

  function ensureFb(k) {
    var wrap = id('ytPlayerWrap'); if (!wrap) return null;
    var fb = q('.rk852-panefb[data-p="' + k + '"]', wrap);
    if (fb) return fb;
    fb = document.createElement('div');
    fb.className = 'rk852-panefb'; fb.setAttribute('data-p', String(k)); fb.setAttribute('data-phase', 'load'); fb.hidden = true;
    fb.innerHTML = ''
      + '<span class="rk852-fb-spin" aria-hidden="true"></span>'
      + '<span class="rk852-fb-ic" aria-hidden="true">' + IC.play + '</span>'
      + '<b class="rk852-fb-t">영상 준비 중…</b>'
      + '<span class="rk852-fb-s">안 나오면 YouTube에서 열어 주세요</span>'
      + '<a class="rk852-fb-go" target="_blank" rel="noopener" href="' + CH_URL + '">YouTube에서 열기</a>'
      + '<button type="button" class="rk852-fb-retry">다시 시도</button>';
    wrap.appendChild(fb);
    var rt = fb.querySelector('.rk852-fb-retry');
    if (rt) rt.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      var fr = ytFrames()[k - 1]; if (!fr) return;
      S.yt.alive[k] = ''; S.yt.start[k] = now();
      try { var s = fr.src; fr.src = 'about:blank'; setTimeout(function () { try { fr.src = s; } catch (e1) {} }, 40); } catch (e2) {}
      S.yt.fbN++; log('FbRetry', { k: k, at: now() });
      renderFb(k, S.yt.lastPos ? S.yt.lastPos[k - 1] : null);
    });
    return fb;
  }
  function fbPhase(k, vid) {
    if (!vid) return 'fail';
    if (S.yt.alive[k] === vid) return 'alive';
    if (!S.yt.start[k] || S.yt.fbVid[k] !== vid) { S.yt.fbVid[k] = vid; S.yt.start[k] = now(); }
    return (now() - S.yt.start[k] < 1800) ? 'load' : 'fail';
  }
  function renderFb(k, p) {
    var wrap = id('ytPlayerWrap'); if (!wrap) return;
    var fr = ytFrames()[k - 1];
    var vid = fr && !fr.hidden ? (fr.getAttribute('data-vid') || '') : '';
    var fb = ensureFb(k); if (!fb) return;
    var empty = wrap.classList.contains('is-empty') || wrap.getAttribute('data-rk852-empty') === '1';
    if (!p || !vid || empty) { fb.hidden = true; fb.setAttribute('data-phase', 'hidden'); return; }
    var ph = fbPhase(k, vid);
    fb.style.setProperty('left', p.x.toFixed(1) + 'px', 'important');
    fb.style.setProperty('top', p.y.toFixed(1) + 'px', 'important');
    fb.style.setProperty('width', p.w.toFixed(1) + 'px', 'important');
    fb.style.setProperty('height', p.h.toFixed(1) + 'px', 'important');
    fb.style.setProperty('border-radius', (ytSplitN() > 1 ? '10px' : '10px'), 'important');
    if (ph === 'alive') { fb.hidden = true; fb.setAttribute('data-phase', 'alive'); return; }
    fb.hidden = false; fb.setAttribute('data-phase', ph);
    fb.setAttribute('data-vid', vid);
    var t = fb.querySelector('.rk852-fb-t'), go = fb.querySelector('.rk852-fb-go'), rt = fb.querySelector('.rk852-fb-retry');
    var title = ytItemTitle(vid, k);
    if (t) t.textContent = ph === 'load' ? '영상 준비 중…' : (title || '영상이 안 나와요');
    if (go) { go.href = WATCH + encodeURIComponent(vid); }
    if (rt) rt.style.display = (ph === 'load') ? 'none' : '';
  }
  function renderFbAll(pos) {
    for (var k = 1; k <= 3; k++) renderFb(k, pos ? pos[k - 1] : null);
  }

  function ytMeasure() {
    var view = q('.tr-view-youtube'); if (!view) return null;
    var vr = view.getBoundingClientRect(); if (vr.width < 80 || vr.height < 80) return null;
    var head = view.querySelector('.tr-view-head'); var hr = head ? head.getBoundingClientRect() : null;
    var hh = hr ? Math.round(hr.height) : 0;
    var wrapTop = vr.top + hh;
    var list = id('ytList');
    var listVis = !!(list && !list.hidden && list.children.length && getComputedStyle(list).display !== 'none');
    var lh = listVis ? Math.round(list.getBoundingClientRect().height) : 0;
    var mode = ytMode();
    var inSplit = (mode === 'banban' || mode === 'chat');
    var HH;
    if (inSplit) HH = Math.round(vr.bottom - wrapTop);
    else HH = Math.round(vr.height - hh - lh - 2);
    var W = Math.round(vr.width - 20);
    return { W: Math.max(80, W), H: Math.max(110, HH), wrapTop: wrapTop, mode: mode, inSplit: inSplit, lh: lh, hh: hh, vr: vr };
  }

  function ytLayout() {
    var root = id('talkRoot'), wrap = id('ytPlayerWrap');
    if (!root || !wrap) return;
    if (root.getAttribute('data-view') !== 'youtube') return;
    if (wrap.hidden) return;
    if (ytMode() === 'pip') return;
    var m = ytMeasure(); if (!m) return;
    var W = m.W, HH = m.H, mode = m.mode, inSplit = m.inSplit;
    var n = ytSplitN();
    var frames = ytFrames();
    var sig = [mode, n, W, HH, Math.round(m.wrapTop),
      frames[0] ? (frames[0].getAttribute('data-vid') || '') : '', frames[1] && !frames[1].hidden ? (frames[1].getAttribute('data-vid') || '') : '',
      frames[2] && !frames[2].hidden ? (frames[2].getAttribute('data-vid') || '') : ''].join('|');
    if (sig !== S.yt.sig) {
      S.yt.sig = sig;
      wrap.style.setProperty('width', 'calc(100% - 20px)', 'important');
      wrap.style.setProperty('margin-left', '10px', 'important');
      wrap.style.setProperty('margin-right', '10px', 'important');
      wrap.style.setProperty('margin-top', '0px', 'important');
      wrap.style.setProperty('margin-bottom', '0px', 'important');
      wrap.style.setProperty('height', HH + 'px', 'important');
      wrap.style.setProperty('max-height', 'none', 'important');
      wrap.style.setProperty('min-height', '0px', 'important');
      wrap.style.setProperty('aspect-ratio', 'auto', 'important');
      wrap.style.setProperty('flex', '0 0 auto', 'important');
      wrap.style.setProperty('--rk839-h', HH + 'px');
      var geo = ytPositions(W, HH, n);
      S.yt.lastPos = geo.pos; S.yt.lay = geo.lay;
      if (n >= 2) H.setAttribute('data-rk852-split', String(n)); else H.removeAttribute('data-rk852-split');
      S.yt.fitN++;
      S.yt.layout = { mode: mode, lay: geo.lay, n: n, W: W, H: HH, wrapTop: Math.round(m.wrapTop),
        panes: geo.pos.map(function (p) { return { x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), h: Math.round(p.h) }; }) };
      log('YtLayout', { mode: mode, lay: geo.lay, n: n, W: W, H: HH, at: now() });
    }
    ytApply();
  }

  /* 매 틱: rk839/rk848 의 늦은 인라인 덮어쓰기에도 우리 배치 유지 (중요 인라인 재적용) */
  function ytApply() {
    var pos = S.yt.lastPos; if (!pos) return;
    var wrap = id('ytPlayerWrap'); if (!wrap) return;
    var mode = ytMode(), inSplit = (mode === 'banban' || mode === 'chat');
    var n = ytSplitN();
    var frames = ytFrames(), chips = ytChips();
    for (var k = 0; k < 3; k++) {
      var fr = frames[k], p = pos[k];
      var visible = !!(fr && p && !fr.hidden && fr.getAttribute('data-vid'));
      if (fr && visible) {
        if (fr.style.getPropertyValue('left') !== p.x.toFixed(1) + 'px' || fr.style.getPropertyPriority('left') !== 'important') {
          fr.style.setProperty('position', 'absolute', 'important');
          fr.style.setProperty('left', p.x.toFixed(1) + 'px', 'important');
          fr.style.setProperty('top', p.y.toFixed(1) + 'px', 'important');
          fr.style.setProperty('right', 'auto', 'important');
          fr.style.setProperty('bottom', 'auto', 'important');
          fr.style.setProperty('width', p.w.toFixed(1) + 'px', 'important');
          fr.style.setProperty('height', p.h.toFixed(1) + 'px', 'important');
          fr.style.setProperty('border-radius', (inSplit && n === 1 ? '0px' : '10px'), 'important');
        }
        if (fr.getAttribute('data-rk852-pane') !== String(k + 1)) fr.setAttribute('data-rk852-pane', String(k + 1));
      }
      var ch = chips[k];
      if (ch && p && n >= 2 && !ch.hidden) {
        var cs = 30;
        var lx = (p.x + p.w - cs - 6).toFixed(1) + 'px', ty = (p.y + p.h - cs - 6).toFixed(1) + 'px';
        if (ch.style.getPropertyValue('left') !== lx || ch.style.getPropertyPriority('left') !== 'important') {
          ch.style.setProperty('left', lx, 'important');
          ch.style.setProperty('top', ty, 'important');
          ch.style.setProperty('right', 'auto', 'important');
          ch.style.setProperty('bottom', 'auto', 'important');
          ch.style.setProperty('transform', 'none', 'important');
        }
      }
    }
    renderFbAll(pos);
  }

  function ytPauseAll() {
    var frames = ytFrames();
    frames.forEach(function (fr) {
      try {
        if (fr && fr.contentWindow && fr.getAttribute('data-vid')) fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
      } catch (e) {}
    });
  }
  function ytResumeFirst() {
    var fr = id('ytFrame');
    try { if (fr && fr.contentWindow && fr.getAttribute('data-vid')) fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*'); } catch (e) {}
  }
  function ytVidNow() {
    var fr = id('ytFrame');
    return fr && fr.getAttribute('data-vid') ? String(fr.getAttribute('data-vid')) : '';
  }
  function ytTitleNow() {
    var v = ''; try { v = (window.__talkLastYtVideo && window.__talkLastYtVideo.title) || ''; } catch (e) {}
    if (!v) { var sub = id('ytSub'); if (sub) { v = String(sub.textContent || '').replace(/^[^·]*·\s*/, '').trim(); } }
    return v || '';
  }

  /* ── 칸이 살아 있으면(infoDelivery/onStateChange) 폴백 숨김 ── */
  function onYtMsg(e) {
    try {
      var src = e && e.source; if (!src) return;
      var frames = ytFrames();
      for (var k = 0; k < 3; k++) {
        var fr = frames[k]; if (!fr || fr.contentWindow !== src) continue;
        var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e0) { d = null; } }
        if (!d || typeof d !== 'object' || !d.event) continue;
        var alive = false;
        if (d.event === 'infoDelivery' && d.info && (d.info.playerState != null || d.info.currentTime != null)) alive = true;
        if (d.event === 'onStateChange' && d.info != null) alive = true;
        if (d.event === 'initialDelivery') alive = true;
        if (alive) {
          var v = fr.getAttribute('data-vid') || '';
          if (v && S.yt.alive[k + 1] !== v) {
            S.yt.alive[k + 1] = v; S.ytAliveN = (S.ytAliveN || 0) + 1;
            S.yt.sig = '';
            log('FrameAlive', { k: k + 1, vid: v, at: now() });
            renderFb(k + 1, S.yt.lastPos ? S.yt.lastPos[k] : null);
          }
        }
      }
    } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [2-②] 키보드 열림 — 반반/채팅 집중에서도 입력 독을 키보드 바로 위에 고정 (visualViewport)
     ══════════════════════════════════════════════════════════════════════════ */
  function vvInfo() {
    var vv = window.visualViewport, ih = Math.round(window.innerHeight || 0);
    var vh = Math.round((vv && vv.height) || ih);
    var top = Math.round((vv && vv.offsetTop) || 0);
    return { ih: ih, vh: vh, top: top, kb: Math.max(0, ih - vh) };
  }
  function kbUnpin() {
    var bar = id('inputBar');
    if (bar) bar.classList.remove('rk852-pinned');
    H.style.removeProperty('--rk852-kb-top');
    H.style.removeProperty('--rk852-kb-pad');
    H.setAttribute('data-rk852-kbpin', '0');
    if (S.kb.pinned) log('KbUnpin', { at: now() });
    S.kb.pinned = false; S.kb.top = -1; S.kb.h = -1;
  }
  function kbTick() {
    var bar = id('inputBar'), root = id('talkRoot'), cp = id('chatPane');
    var mode = ytMode();
    var inSplit = !!root && root.getAttribute('data-view') === 'youtube' && (mode === 'banban' || mode === 'chat');
    var info = vvInfo();
    if (!inSplit || !bar || !cp) { if (S.kb.pinned) kbUnpin(); return; }
    var cpr = cp.getBoundingClientRect();
    var chatOn = cpr.height > 30 && cpr.top < info.ih;
    var kbClass = !!(root.classList.contains('kb-open') || H.classList.contains('rk841-kbhome'));
    var ae = document.activeElement;
    var focused = !!(ae && (ae.id === 'textInput' || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable === true));
    var pin = !!(chatOn && info.kb >= 80 && info.vh > 0 && (focused || kbClass));
    if (pin) {
      var barH = Math.round(bar.offsetHeight || 62);
      var topPx = Math.max(0, Math.round(info.top + info.vh - barH));
      if (S.kb.top !== topPx || S.kb.h !== barH || !bar.classList.contains('rk852-pinned')) {
        S.kb.top = topPx; S.kb.h = barH;
        H.style.setProperty('--rk852-kb-top', topPx + 'px');
        H.style.setProperty('--rk852-kb-pad', (barH + 6) + 'px');
        bar.classList.add('rk852-pinned');
        log('KbPin', { top: topPx, h: barH, kb: info.kb, at: now() });
      }
      if (!S.kb.pinned) { S.kb.pinned = true; H.setAttribute('data-rk852-kbpin', '1'); S.kb.n++; }
      else if (H.getAttribute('data-rk852-kbpin') !== '1') H.setAttribute('data-rk852-kbpin', '1');
    } else if (S.kb.pinned) kbUnpin();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [2-③] 검은 PIP 삭제 → «위쳇처럼 포개기» 카드 스택
     ══════════════════════════════════════════════════════════════════════════ */
  var STACKABLE = { youtube: 1, docset: 1, naver: 1, route: 1, cctv: 1, reel: 1 };
  var CARD_META = {
    youtube: { title: '유튜브', sub: '최근에 보던 영상', ic: 'play' },
    docset: { title: '서류 세트', sub: '동의서 · 요금표 · 계산서', ic: 'doc' },
    fee: { title: '표준 요금표', sub: '국토교통부 구난요금', ic: 'won' },
    naver: { title: '네이버', sub: '검색 · 지도 · 날씨', ic: 'naver' },
    route: { title: '경로 지도', sub: '출발지 → 도착지', ic: 'pin' },
    cctv: { title: '도로 CCTV', sub: '전국 실시간', ic: 'cam' },
    reel: { title: '공지사항 TV', sub: '레키 60초 영상', ic: 'tv' }
  };
  function isChatRoom() {
    if (H.getAttribute('data-rko') !== 'home') return false;
    var cp = id('chatPane'); if (!cp) return false;
    var c = getComputedStyle(cp); if (c.display === 'none' || c.visibility === 'hidden') return false;
    var r = cp.getBoundingClientRect();
    return !(r.height < innerHeight * 0.6 || r.top > 70);
  }
  function pushCard(vkey, view, title, sub) {
    view = view || vkey;
    S.cards = S.cards.filter(function (c) { return c.vkey !== vkey; });
    S.cards.push({ key: vkey + ':' + (++S.cardSeq), vkey: vkey, view: view, title: title, sub: sub, ts: now() });
    if (S.cards.length > 4) S.cards = S.cards.slice(-4);
    S.cardAdded++; S.stackSig = '';
    log('CardAdd', { vkey: vkey, n: S.cards.length, at: now() });
    renderStack();
  }
  function ensureYtCard() {
    var vid = ytVidNow(); if (!vid) return;
    var t = ytTitleNow();
    pushCard('youtube', 'youtube', '유튜브', t || '최근에 보던 영상');
  }
  function stackEl() {
    var cp = id('chatPane'); if (!cp) return null;
    var st = id('rk852Stack');
    if (!st) {
      st = document.createElement('div');
      st.id = 'rk852Stack'; st.setAttribute('role', 'group');
      st.setAttribute('aria-label', '최근에 본 화면 — 포개진 카드 (탭: 그 화면으로 복귀 · ×: 닫기)');
      st.addEventListener('click', onStackClick);
      cp.appendChild(st);
    }
    if (st.parentNode !== cp) cp.appendChild(st);
    return st;
  }
  function onStackClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var xb = t.closest('.rk852-x');
    if (xb) { e.preventDefault(); e.stopPropagation(); var c1 = xb.closest('.rk852-card'); if (c1) closeCard(c1.getAttribute('data-key')); return; }
    var cb = t.closest('.rk852-card');
    if (cb) { e.preventDefault(); e.stopPropagation(); openCard(cb.getAttribute('data-key')); }
  }
  function cardSwipeWire(el) {
    var sx = 0, sy = 0, on = false;
    el.addEventListener('pointerdown', function (e) { on = true; sx = e.clientX; sy = e.clientY; }, { passive: true });
    el.addEventListener('pointerup', function (e) {
      if (!on) return; on = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (dx < -36 && Math.abs(dx) > Math.abs(dy)) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeCard(el.getAttribute('data-key')); }
    }, { passive: true });
    el.addEventListener('pointercancel', function () { on = false; }, { passive: true });
  }
  function renderStack() {
    var st = stackEl(); if (!st) return;
    var show = isChatRoom() && S.cards.length > 0;   /* v860 2차 (#189850-3) — 반반→톡방 복귀 뒤에도 1줄 바 항상 보임 */
    var sig = show + '|' + S.cards.map(function (c) { return c.key + ':' + c.title + ':' + c.sub; }).join(',');
    if (sig !== S.stackSig) {
      S.stackSig = sig;
      st.classList.toggle('is-on', show);
      if (show) {
        var n = S.cards.length;
        st.style.height = (68 + (n - 1) * 10) + 'px';
        st.innerHTML = S.cards.map(function (c, i) {
          var m = CARD_META[c.vkey] || CARD_META[c.view] || { title: c.title, sub: c.sub, ic: 'doc' };
          var top = (n - 1 - i) * 10;
          return '<button type="button" class="rk852-card" data-key="' + esc(c.key) + '" data-v="' + esc(c.vkey) + '" style="top:' + top + 'px;z-index:' + (20 + i) + '" aria-label="' + esc(c.title) + ' — 탭하면 그 화면으로 복귀">'
            + '<span class="rk852-ic" aria-hidden="true">' + (IC[m.ic] || IC.doc) + '</span>'
            + '<span class="rk852-tx"><b>' + esc(c.title) + '</b><i>' + esc(c.sub) + '</i></span>'
            + '<span class="rk852-x" role="button" aria-label="' + esc(c.title) + ' 카드 닫기">' + IC.x + '</span>'
            + '</button>';
        }).join('');
        qa('.rk852-card', st).forEach(cardSwipeWire);
      } else {
        st.innerHTML = '';
      }
      log('StackRender', { show: show, n: S.cards.length, at: now() });
    }
    S.stackShown = !!show;
  }
  function closeCard(key) {
    var idx = -1;
    for (var i = 0; i < S.cards.length; i++) if (S.cards[i].key === key) { idx = i; break; }
    if (idx < 0) return false;
    var removed = S.cards.splice(idx, 1)[0];
    S.cardClosed++; S.stackSig = '';
    log('CardClose', { vkey: removed.vkey, at: now() });
    renderStack();
    return true;
  }
  function openCard(key) {
    var c = null;
    for (var i = 0; i < S.cards.length; i++) if (S.cards[i].key === key) { c = S.cards[i]; break; }
    if (!c) return false;
    S.cardOpened++; log('CardOpen', { vkey: c.vkey, at: now() });
    var T = window.__talk;
    try {
      if (c.view === 'youtube') {
        if (T && T.openView) T.openView('youtube');
        ytResumeFirst();
        setTimeout(function () {
          try { if (talkView() === 'youtube' && ytMode() === '' && ytVidNow()) window.__rk848.setYtMode('banban'); } catch (e0) {}
        }, 320);
      } else if (T && T.openView) {
        T.openView(c.view);
      }
    } catch (e1) {}
    S.stackSig = ''; renderStack();
    return true;
  }
  function killPip() {
    if (ytMode() !== 'pip') return false;
    try { window.__rk848.setYtMode(''); } catch (e) {}
    ytPauseAll();
    ensureYtCard();
    log('PipKilled', { at: now() });
    return true;
  }

  /* ── 화면 전환 감지 — 유튜브/서류/네이버/표준요금표 등을 열었다가 채팅방 복귀 시 카드 적재 ── */
  function viewTick() {
    var v = talkView();
    if (v !== S.view) {
      var prev = S.view; S.view = v;
      if (prev && STACKABLE[prev] && v === 'home') {
        if (prev === 'youtube') { ensureYtCard(); ytPauseAll(); }
        else if (prev === 'docset') {
          var fee = !!S.feeReq;
          var m = fee ? CARD_META.fee : CARD_META.docset;
          pushCard(fee ? 'fee' : 'docset', 'docset', m.title, m.sub);
        } else if (prev === 'naver') pushCard('naver', 'naver', CARD_META.naver.title, CARD_META.naver.sub);
        else if (prev === 'route') pushCard('route', 'route', CARD_META.route.title, CARD_META.route.sub);
        else if (prev === 'cctv') pushCard('cctv', 'cctv', CARD_META.cctv.title, CARD_META.cctv.sub);
        else if (prev === 'reel') pushCard('reel', 'reel', CARD_META.reel.title, CARD_META.reel.sub);
      }
      if (v === 'youtube' && prev && prev !== 'youtube') {
        S.yt.sig = '';
        for (var k = 1; k <= 3; k++) { S.yt.start[k] = 0; S.yt.alive[k] = ''; }
      }
      log('ViewChange', { from: prev, to: v, at: now() });
    }
  }
  function hookOpenView() {
    var T = window.__talk; if (!T || T.__rk852ov || typeof T.openView !== 'function') return;
    var orig = T.openView;
    try {
      T.openView = function (name, opts) {
        try { if (name === 'fee') S.feeReq = true; else if (name === 'docset') S.feeReq = false; } catch (e) {}
        return orig.apply(this, arguments);
      };
      T.__rk852ov = 1;
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [3] 공식채널 · 제보영상 (#rkOffSheet) — 큰 공식 유튜브 모니터 · 파스텔 · 댓글 삭제
     ══════════════════════════════════════════════════════════════════════════ */
  var CM_KEY = 'rk-off-comments-v815o';
  function readCms() { try { var a = JSON.parse(localStorage.getItem(CM_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function saveCms(a) { try { localStorage.setItem(CM_KEY, JSON.stringify((a || []).slice(-40))); } catch (e) {} }
  function cmStatus(txt, bad) {
    var st = id('rkOffCmStat'); if (!st) return;
    st.classList.toggle('is-block', !!bad); st.textContent = txt || '';
  }
  function paintCmList() {
    var l = id('rkOffCmList'); if (!l) return false;
    var arr = readCms(); var shown = arr.slice(-20);
    if (!shown.length) {
      if (!l.querySelector('.tr-off-cm-empty')) l.innerHTML = '<span class="tr-off-cm-empty">첫 댓글을 남겨 보세요</span>';
      return true;
    }
    var items = qa('.tr-off-cm-i', l);
    var need = items.length !== shown.length || items.some(function (it) { return !it.querySelector('.rk852-cm-del'); });
    if (!need) return false;
    l.innerHTML = shown.map(function (c, j) {
      var idx = arr.length - shown.length + j;
      var mie = (!c.n || c.n === '현장 목격') ? '<i class="rk852-cm-me">나</i>' : '';
      return '<div class="tr-off-cm-i" data-idx="' + idx + '"><b>' + esc(c.n || '현장 목격') + '</b>' + mie
        + '<span>' + esc(c.t || '') + '</span><em>' + esc(c.at || '') + '</em>'
        + '<button type="button" class="rk852-cm-del" data-del="' + idx + '" aria-label="내 댓글 삭제">삭제</button></div>';
    }).join('');
    l.scrollTop = l.scrollHeight;
    return true;
  }
  function deleteCm(idx) {
    var arr = readCms();
    if (idx < 0 || idx >= arr.length) return false;
    var gone = arr.splice(idx, 1)[0];
    saveCms(arr);
    S.off.deleted++; S.off.lastDel = { idx: idx, t: gone && gone.t, at: now() };
    try { var ov = window.__rkOffSheet; if (ov) ov.comments = arr.length; } catch (e) {}
    var l = id('rkOffCmList');
    if (l) l.innerHTML = '';
    paintCmList();
    cmStatus('댓글을 삭제했어요.', false);
    log('CmDel', S.off.lastDel);
    return true;
  }
  function offClickDel(e) {
    var t = e.target; if (!t || !t.closest) return;
    var db = t.closest('.rk852-cm-del');
    if (!db) return;
    e.preventDefault(); e.stopPropagation();
    var idx = Number(db.getAttribute('data-del'));
    if (isFinite(idx)) deleteCm(idx);
  }
  function enhanceOff() {
    var sh = id('rkOffSheet'); if (!sh || sh.hidden) return;
    var body = sh.querySelector('.tr-off-body'), card = sh.querySelector('.tr-off-card');
    if (!body || !card) return;
    if (!sh.__rk852del) { sh.__rk852del = 1; sh.addEventListener('click', offClickDel, true); }
    /* 1) 1개 큰 공식채널 유튜브 모니터 (중앙 영상 3종 대체) */
    var mon = id('rk852OffMon');
    if (!mon) {
      mon = document.createElement('button');
      mon.type = 'button'; mon.id = 'rk852OffMon'; mon.className = 'rk852-offmon';
      mon.setAttribute('aria-label', '렉카연대 공식 유튜브 채널 — 터치하면 공식 채널로 바로 이동');
      mon.innerHTML = '<span class="rk852-mon-v">'
        + '<img class="rk852-mon-img" src="assets/shorts/crane.jpg" alt="" decoding="async">'
        + '<span class="rk852-mon-shade"></span>'
        + '<span class="rk852-mon-live">공식 유튜브 채널</span>'
        + '<span class="rk852-mon-play" aria-hidden="true">' + IC.play + '</span>'
        + '</span>'
        + '<span class="rk852-mon-cap"><b>렉카연대 · 레키와 24시</b><i>터치하면 공식 유튜브 채널로 바로 이동</i></span>';
      mon.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openOffYt(); });
    }
    if (body.firstElementChild !== mon) { body.insertBefore(mon, body.firstChild); S.off.mon++; }
    /* 2) [영상 제보] · [댓글·소통] 버튼을 본문 맨 끝(하단)으로 이동 */
    var acts = sh.querySelector('.tr-off-acts');
    if (acts && acts.parentNode === body) {
      var foot = sh.querySelector('.tr-off-foot');
      if (foot && foot.parentNode === body) {
        if (acts.nextElementSibling !== foot) body.insertBefore(acts, foot);
        S.off.actsBottom = true;
      } else {
        var last = body.lastElementChild;
        if (last !== acts) body.appendChild(acts);
        S.off.actsBottom = true;
      }
    }
    /* 3) 댓글 삭제 버튼 갱신 */
    paintCmList();
    S.off.enh++;
    log('OffEnh', { n: S.off.enh, at: now() });
  }
  function offWatch() {
    var sh = id('rkOffSheet'); if (!sh || sh.__rk852obs) return;
    sh.__rk852obs = 1;
    try {
      var mo = new MutationObserver(function () { setTimeout(function () { try { enhanceOff(); } catch (e) {} }, 0); });
      mo.observe(sh, { childList: true, subtree: true });
    } catch (e0) {}
    enhanceOff();
  }

  /* ── 공식 유튜브 모니터 열기/닫기 (LIFO) ── */
  function loadYtOfficial(cb) {
    if (window.rkYtOpen) { cb(true); return; }
    if (S.offYt.loading) { S.offYt.wait.push(cb); return; }
    S.offYt.loading = true; S.offYt.wait = [cb]; S.offYt.loads++;
    var done = function (ok) {
      if (!S.offYt.loading) return;
      S.offYt.loading = false;
      var w = S.offYt.wait || []; S.offYt.wait = [];
      w.forEach(function (f) { try { f(ok); } catch (e) {} });
    };
    var sc = document.createElement('script');
    sc.src = 'assets/yt-official-v622.js?v=824'; sc.async = true;
    sc.onload = function () { done(!!window.rkYtOpen); };
    sc.onerror = function () { done(false); };
    try { document.head.appendChild(sc); } catch (e) { done(false); }
    setTimeout(function () { if (S.offYt.loading) done(!!window.rkYtOpen); }, 4500);
  }
  function openOffYt() {
    if (S.offYt.open) return true;
    loadYtOfficial(function (ok) {
      if (!ok) { try { cmStatus('공식 유튜브를 여는 데 실패했어요.', true); } catch (e0) {} return; }
      try { window.rkYtOpen({ tab: 'official' }); } catch (e1) {}
      S.offYt.open = true; S.offYt.at = now();
      try { window.rkHistPushFn('rk852-offyt', function () { closeOffYt('back'); }); } catch (e2) {}
      try { window.__rk852OffYt = { open: true, at: S.offYt.at }; } catch (e3) {}
      log('OffYtOpen', { at: now() });
    });
    return true;
  }
  function closeOffYt(why) {
    if (!S.offYt.open) return false;
    S.offYt.open = false;
    try { if (window.rkYtClose) window.rkYtClose(why || 'back'); } catch (e) {}
    try { if (window.rkHistForget) window.rkHistForget('rk852-offyt'); } catch (e1) {}
    try { window.__rk852OffYt = { open: false, at: now() }; } catch (e2) {}
    log('OffYtClose', { why: why || '', at: now() });
    return true;
  }
  function offYtSync() {
    if (!S.offYt.open) return;
    if (window.rkYtIsOpen && !window.rkYtIsOpen()) {
      S.offYt.open = false;
      try { window.rkHistForget('rk852-offyt'); } catch (e) {}
      log('OffYtExtClosed', { at: now() });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     메인 틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function mainTick() {
    try {
      hookOpenView();
      viewTick();
      if (killPip()) { /* pip → card */ }
      var view = talkView();
      var wrap = id('ytPlayerWrap');
      if (view === 'youtube') H.setAttribute('data-rk852-ytview', '1'); else H.removeAttribute('data-rk852-ytview');
      if (view === 'youtube' && wrap && !wrap.hidden) {
        var ytE = id('ytEmpty');
        var empty = wrap.classList.contains('is-empty') || !!(ytE && !ytE.hidden);
        wrap.setAttribute('data-rk852-empty', empty ? '1' : '0');
        if (!empty) { ytLayout(); }
        else { S.yt.sig = ''; renderFbAll(null); }
      } else if (wrap) {
        wrap.removeAttribute('data-rk852-empty');
        if (H.hasAttribute('data-rk852-split')) H.removeAttribute('data-rk852-split');
      }
      kbTick();
      renderStack();
      offYtSync();
      offWatch();
      if (id('rkOffSheet') && !id('rkOffSheet').hidden) enhanceOff();
      eqCardTick();
      H.setAttribute('data-rk852', V);
    } catch (e) { log('TickErr', String(e)); }
  }
  function init() {
    H.setAttribute('data-rk852', V);
    eqWire();
    hookOpenView();
    try { window.addEventListener('message', onYtMsg, false); } catch (e0) {}
    try {
      if (window.visualViewport && window.visualViewport.addEventListener) {
        window.visualViewport.addEventListener('resize', function () { try { kbTick(); } catch (e) {} });
        window.visualViewport.addEventListener('scroll', function () { try { kbTick(); } catch (e) {} });
      }
      window.addEventListener('resize', function () { try { kbTick(); S.yt.sig = ''; } catch (e) {} });
      window.addEventListener('orientationchange', function () { setTimeout(function () { try { S.yt.sig = ''; kbTick(); } catch (e) {} }, 320); });
    } catch (e1) {}
    mainTick();
    [80, 260, 700, 1400, 2600].forEach(function (d) { setTimeout(function () { try { mainTick(); } catch (e) {} }, d); });
    setInterval(mainTick, 120);
    setInterval(function () { try { eqTick(); } catch (e) {} }, 90);
    log('Init', { v: V, at: now() });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 검증용 API */
  window.__rk852 = {
    ver: V,
    state: function () {
      return {
        ver: V, view: S.view, ytMode: ytMode(), kbPinned: S.kb.pinned, kbTop: S.kb.top, kbH: S.kb.h, kbN: S.kb.n,
        cards: S.cards.map(function (c) { return { vkey: c.vkey, view: c.view, title: c.title, sub: c.sub }; }),
        cardAdded: S.cardAdded, cardClosed: S.cardClosed, cardOpened: S.cardOpened, stackShown: S.stackShown,
        eqUntil: S.eqUntil, eqHits: S.eqHits,
        yt: { fitN: S.yt.fitN, fbN: S.yt.fbN, alive: S.yt.alive, layout: S.yt.layout, sig: S.yt.sig, lay: S.yt.lay || '' },
        off: { mon: S.off.mon, enh: S.off.enh, deleted: S.off.deleted, actsBottom: S.off.actsBottom, lastDel: S.off.lastDel },
        offYt: { open: S.offYt.open, loads: S.offYt.loads, at: S.offYt.at },
        log: window.__rk852_log || {}
      };
    },
    eq: function () {
      var e = id('rk840Eq'), i = e ? e.querySelector('i') : null, c = i ? getComputedStyle(i) : null, t = e ? getComputedStyle(e) : null;
      return {
        attr: e ? e.getAttribute('data-rk848-eq') : null, hAttr: H.getAttribute('data-rk848-eq'), mic: micNow(),
        bgi: c ? c.backgroundImage : null, op: c ? c.opacity : null, anim: c ? c.animationName : null, dur: c ? c.animationDuration : null,
        tf: c ? c.transform : null, filt: c ? c.filter : null,
        trayBg: t ? t.backgroundImage : null, trayBorder: t ? t.borderColor : null, trayShadow: t ? t.boxShadow : null,
        untilLeft: Math.max(0, S.eqUntil - now()), hits: S.eqHits, n: e ? e.querySelectorAll('i').length : 0
      };
    },
    yt: function () {
      var wrap = id('ytPlayerWrap'), view = q('.tr-view-youtube');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var frames = ytFrames().map(function (f) { return f ? { hidden: !!f.hidden, vid: f.getAttribute('data-vid') || '', src: f.getAttribute('src') || '', r: R(f), disp: getComputedStyle(f).display } : null; });
      var fbs = qa('#ytPlayerWrap .rk852-panefb').map(function (f) { return { p: f.getAttribute('data-p'), phase: f.getAttribute('data-phase'), hidden: !!f.hidden, vid: f.getAttribute('data-vid') || '', r: R(f), href: (f.querySelector('.rk852-fb-go') || {}).href || '', txt: (f.querySelector('.rk852-fb-t') || {}).textContent || '' }; });
      var chips = ytChips().map(function (b) { return b ? { hidden: !!b.hidden, r: R(b), on: b.classList.contains('on') } : null; });
      var vol = id('volBar'), mb = id('musicBar');
      return {
        mode: ytMode(), splitn: wrap ? wrap.getAttribute('data-splitn') : '', lay: S.yt.lay || (wrap ? wrap.getAttribute('data-rk839-lay') : ''),
        view: talkView(), rko: H.getAttribute('data-rko'), wrap: R(wrap), wrapCls: wrap ? wrap.className : '', wrapEmpty: wrap ? wrap.getAttribute('data-rk852-empty') : null,
        emptyHidden: (function () { var e = id('ytEmpty'); return e ? !!e.hidden : null; })(), emptyDisp: (function () { var e = id('ytEmpty'); return e ? getComputedStyle(e).display : null; })(),
        frames: frames, fbs: fbs, chips: chips, layout: S.yt.layout,
        volDisp: vol ? getComputedStyle(vol).display : null, musicDisp: mb ? getComputedStyle(mb).display : null,
        viewRect: R(view), appDisp: (function () { var a = id('appPane'); return a ? getComputedStyle(a).display : null; })(),
        chat: R(id('chatPane')), input: R(id('inputBar')), inputCls: (id('inputBar') || {}).className || '',
        vh: innerHeight, vw: innerWidth, sw: document.documentElement.scrollWidth,
        kbpin: H.getAttribute('data-rk852-kbpin')
      };
    },
    stack: function () {
      var st = id('rk852Stack'), cp = id('chatPane');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var cards = qa('#rk852Stack .rk852-card').map(function (c) { return { key: c.getAttribute('data-key'), v: c.getAttribute('data-v'), title: (c.querySelector('b') || {}).textContent, sub: (c.querySelector('i') || {}).textContent, r: R(c), top: c.style.top, z: c.style.zIndex, xR: R(c.querySelector('.rk852-x')) }; });
      var pip = id('ytPlayerWrap');
      return {
        on: !!st && st.classList.contains('is-on'), rect: R(st), cards: cards, n: cards.length,
        chatRoom: isChatRoom(), chat: R(cp),
        cardsState: S.cards.map(function (c) { return c.vkey; }),
        pipMode: ytMode(), rk848yt: H.getAttribute('data-rk848-yt'),
        ytWrap: R(pip), ytWrapDisp: pip ? getComputedStyle(pip).display : null, ytWrapPos: pip ? getComputedStyle(pip).position : null,
        pipCtl: (function () { var e = id('rk848PipCtl'); return e ? getComputedStyle(e).display : null; })(),
        pipTap: (function () { var e = id('rk848PipTap'); return e ? getComputedStyle(e).display : null; })(),
        rk850chat: H.getAttribute('data-rk850-chat')
      };
    },
    off: function () {
      var sh = id('rkOffSheet');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      if (!sh) return { open: false };
      var body = sh.querySelector('.tr-off-body');
      var btns = qa('#rkOffSheet .tr-off-acts button, #rkOffSheet .tr-off-narr, #rkOffSheet #rkOffShorts, #rkOffSheet #rkOffCmSend, #rkOffSheet .tr-off-foot button').map(function (b) {
        var c = getComputedStyle(b); return { id: b.id || b.className, txt: (b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 30), bg: c.backgroundImage.slice(0, 120), bgc: c.backgroundColor, col: c.color, r: R(b) };
      });
      var order = body ? qa(':scope > *', body).map(function (e) { return e.id || e.className; }) : [];
      var cms = qa('#rkOffSheet .tr-off-cm-i').map(function (e) { return { txt: (e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60), del: !!e.querySelector('.rk852-cm-del'), delR: R(e.querySelector('.rk852-cm-del')), me: !!e.querySelector('.rk852-cm-me') }; });
      var rkyo = id('rkyo');
      return {
        open: !sh.hidden, card: R(sh.querySelector('.tr-off-card')), hd: R(sh.querySelector('.tr-off-hd')),
        mon: R(id('rk852OffMon')), monTxt: id('rk852OffMon') ? (id('rk852OffMon').innerText || '').replace(/\s+/g, ' ').trim() : '',
        vidsDisp: (function () { var v = sh.querySelector('.tr-off-vids'); return v ? getComputedStyle(v).display : null; })(),
        vidsN: qa('#rkOffSheet .tr-off-v .tr-off-v, #rkOffSheet .tr-off-v').length,
        acts: R(sh.querySelector('.tr-off-acts')), ana: R(sh.querySelector('.tr-off-ana-box')), cm: R(id('rkOffCm')), cmh: R(sh.querySelector('.tr-off-cm-hd')), foot: R(sh.querySelector('.tr-off-foot')),
        bodyOrder: order, btns: btns, cms: cms,
        bodyScroll: body ? { sh: body.scrollHeight, ch: body.clientHeight, st: body.scrollTop } : null,
        rkyoOpen: !!(rkyo && !rkyo.hidden), rkyoZ: rkyo ? getComputedStyle(rkyo).zIndex : null,
        stack: (window.__talk.rkStack || []).map(function (x) { return x.key; }),
        offYt: S.offYt.open, deleted: S.off.deleted, offYtInfo: (window.__rkYtState ? window.__rkYtState() : null)
      };
    },
    markAlive: function (k) {
      var fr = ytFrames()[(k || 1) - 1]; if (!fr) return false;
      S.yt.alive[k || 1] = fr.getAttribute('data-vid') || 'alive';
      S.yt.sig = ''; S.ytAliveN = (S.ytAliveN || 0) + 1;
      renderFb(k || 1, S.yt.lastPos ? S.yt.lastPos[(k || 1) - 1] : null);
      return true;
    },
    openCard: openCard, closeCard: closeCard, deleteCm: deleteCm, openOffYt: openOffYt, closeOffYt: closeOffYt,
    tick: mainTick, eqHit: eqHit
  };
})();
