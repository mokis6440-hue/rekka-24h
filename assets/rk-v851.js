/* ══════════════════════════════════════════════════════════════════════════════
   rk-v851.js — v851 로컬 미리보기 (커밋·푸시·서버 배포 금지 · worker.js 무수정 · v850/v849/v848/v847 무회귀)
     [3] 입력칸 «글로 적어도 됩니다» 타자 + 깜빡이는 커서(|) 오버레이 (#rk851Ph)
          · 빈 입력칸일 때만: 글자가 한 자씩 써졌다가 → 잠시 머문 뒤 → 지워지고 → 다시 (무한 반복)
          · 입력칸 터치/포인터다운 · 포커스 · 입력(키) 순간 즉시 숨김 (html[data-rk851-ph] 해제 → 네이티브 placeholder 복귀)
          · 글꼴·크기·색·자간은 네이티브 placeholder(getComputedStyle(input,'::placeholder'))를 그대로 따라간다
     ※ [1] 카드 하단 정렬·제목 정중앙 · [2] 황금 이퀄 · [4] 글씨 3단 연동 확대 는 rk-v851.css
   검증용 API: window.__rk851.state() · restart() · freeze(txt|null) · hideNow(by) · tick()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk851) return;
  var V = '851';
  var TXT = '글로 적어도 됩니다';
  var STEP_TYPE = 95, STEP_HOLD = 1700, STEP_ERASE = 48, STEP_REST = 520;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function log(k, v) { try { (window.__rk851_log = window.__rk851_log || {})[k] = v; } catch (e) {} }

  var S = {
    on: false, phase: 'idle', text: '', timer: 0, runs: 0,
    hideN: 0, lastBy: '', freeze: null, shownAt: 0, startN: 0,
    geom: [0, 0, 0, 0], fs: '', col: ''
  };

  function setAttr(k, v) {
    var h = document.documentElement;
    try {
      if (v === null) { if (h.hasAttribute(k)) h.removeAttribute(k); }
      else if (h.getAttribute(k) !== v) h.setAttribute(k, v);
    } catch (e) {}
  }

  /* ── 오버레이 DOM (입력칸 바로 뒤 · #typeWrap 안) ─────────────────────────── */
  function phEl() { return id('rk851Ph'); }
  function phEnsure() {
    var tw = id('typeWrap'), inp = id('textInput');
    if (!tw || !inp) return null;
    var el = id('rk851Ph');
    if (!el) {
      el = document.createElement('span');
      el.className = 'rk851-ph';
      el.id = 'rk851Ph';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<span class="rk851-ph-tx" id="rk851PhTx"></span><span class="rk851-ph-caret" id="rk851PhCaret" aria-hidden="true"></span>';
    }
    if (el.parentNode !== tw) {
      try { tw.insertBefore(el, inp.nextSibling); } catch (e0) { try { tw.appendChild(el); } catch (e1) {} }
    }
    return el;
  }

  /* 네이티브 placeholder 의 글꼴·크기·굵기·색·자간을 그대로 복사 */
  function phStyle() {
    var inp = id('textInput'), el = phEl();
    if (!inp || !el) return;
    try {
      /* 우리 규칙(html[data-rk851-ph] ::placeholder{color:transparent})에 가려지지 않게 잠깐 벗겨 읽는다 */
      var h = document.documentElement, had = h.getAttribute('data-rk851-ph');
      if (had) h.removeAttribute('data-rk851-ph');
      var c = getComputedStyle(inp, '::placeholder');
      /* getComputedStyle 은 살아있는(live) 객체 — 속성을 문자열로 먼저 붙잡아 두고 attr 복원 */
      var cfs = c.fontSize, cfw = c.fontWeight, cls = c.letterSpacing, ccol = c.color, cff = c.fontFamily;
      if (had) h.setAttribute('data-rk851-ph', had);
      if (cfs && cfs !== '0px') {
        el.style.fontSize = cfs;
        el.style.fontWeight = cfw;
        el.style.letterSpacing = cls;
        el.style.color = ccol;
        el.style.fontFamily = cff;
        S.fs = cfs; S.col = ccol;
      }
    } catch (e0) {}
  }

  /* 입력칸 글자 시작점에 정확히 겹치게 (typeWrap 기준 상대 좌표) */
  function phGeom() {
    var tw = id('typeWrap'), inp = id('textInput'), el = phEl();
    if (!tw || !inp || !el) return;
    var a = tw.getBoundingClientRect(), b = inp.getBoundingClientRect();
    if (b.width < 20 || b.height < 10) return;
    var cs = getComputedStyle(inp);
    var pl = parseFloat(cs.paddingLeft) || 0;
    var pr = parseFloat(cs.paddingRight) || 0;
    var l = Math.round(b.left - a.left + pl);
    var t = Math.round(b.top - a.top);
    var h = Math.round(b.height);
    var mw = Math.max(24, Math.round(b.width - pl - pr));
    el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.height = h + 'px'; el.style.maxWidth = mw + 'px';
    S.geom = [l, t, mw, h];
  }

  /* 지금 타자기를 보여도 되는가 — 빈 입력칸 · 포커스 아님 · 듣는 중 아님 · 화면에 보임 */
  function phCanShow() {
    var inp = id('textInput'), tw = id('typeWrap'), ib = id('inputBar');
    if (!inp || !tw || !ib) return false;
    if (document.activeElement === inp) return false;
    if (inp.value) return false;
    var st = talkState(); if (st.rec) return false;
    var wr = tw.getBoundingClientRect(), br = ib.getBoundingClientRect();
    if (wr.width < 40 || wr.height < 10 || br.height < 10) return false;
    if (br.bottom <= 0 || br.top >= innerHeight) return false;
    var cs; try { cs = getComputedStyle(tw); } catch (e0) { cs = null; }
    if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
    return true;
  }

  function phPaint() {
    var tx = id('rk851PhTx');
    if (!tx) return;
    var t = (S.freeze !== null) ? S.freeze : S.text;
    if (tx.textContent !== t) tx.textContent = t;
  }

  function phHide(by) {
    if (S.timer) { clearTimeout(S.timer); S.timer = 0; }
    var was = S.on;
    S.on = false; S.phase = 'idle'; S.text = '';
    setAttr('data-rk851-ph', null);
    var tx = id('rk851PhTx'); if (tx) tx.textContent = '';
    if (was) { S.hideN++; S.lastBy = by || 'auto'; log('PhHide', { by: S.lastBy, at: now() }); }
  }

  function phStep() {
    S.timer = 0;
    if (!S.on) return;
    if (!phCanShow()) { phHide('auto'); return; }
    if (S.freeze !== null) { phPaint(); return; }
    if (S.phase === 'type') {
      if (S.text.length < TXT.length) {
        S.text = TXT.slice(0, S.text.length + 1);
        phPaint();
        S.timer = setTimeout(phStep, STEP_TYPE);
      } else {
        S.phase = 'hold'; phPaint();
        S.timer = setTimeout(phStep, STEP_HOLD);
      }
    } else if (S.phase === 'hold') {
      S.phase = 'erase';
      S.timer = setTimeout(phStep, 40);
    } else if (S.phase === 'erase') {
      if (S.text.length > 0) {
        S.text = S.text.slice(0, -1);
        phPaint();
        S.timer = setTimeout(phStep, STEP_ERASE);
      } else {
        S.phase = 'type'; S.runs++;
        S.timer = setTimeout(phStep, STEP_REST);
      }
    }
  }

  function phStart(by) {
    if (S.on) return true;
    var el = phEnsure(); if (!el) return false;
    if (!phCanShow()) return false;
    S.on = true; S.phase = 'type'; S.text = ''; S.shownAt = now(); S.startN++;
    setAttr('data-rk851-ph', '1');
    phStyle(); phGeom(); phPaint();
    log('PhStart', { by: by || 'auto', n: S.startN, at: S.shownAt });
    S.timer = setTimeout(phStep, 40);
    return true;
  }

  function phSync() {
    var el = phEnsure();
    if (!el) return;
    if (S.on) {
      if (!phCanShow()) { phHide('auto'); return; }
      phStyle(); phGeom();
      if (S.freeze !== null) phPaint();
    } else if (phCanShow()) {
      phStart('auto');
    }
  }

  /* ── 이벤트 훅 — 터치/포커스/입력 순간 즉시 숨김 ──────────────────────────── */
  function wire() {
    var ti = id('textInput'), tw = id('typeWrap');
    if (ti && !ti.__rk851w) {
      ti.__rk851w = 1;
      var hideEv = function (ev) { if (S.on) phHide(ev.type); };
      ti.addEventListener('focus', hideEv);
      ti.addEventListener('input', hideEv);
      ti.addEventListener('keydown', hideEv);
      ti.addEventListener('pointerdown', hideEv);
      ti.addEventListener('touchstart', hideEv, { passive: true });
      ti.addEventListener('blur', function () { setTimeout(function () { try { phSync(); } catch (e0) {} }, 80); });
    }
    if (tw && !tw.__rk851w) {
      tw.__rk851w = 1;
      tw.addEventListener('pointerdown', function () { if (S.on) phHide('tap'); }, true);
      tw.addEventListener('touchstart', function () { if (S.on) phHide('tap'); }, { capture: true, passive: true });
    }
    try {
      window.addEventListener('resize', function () { try { if (S.on) { phStyle(); phGeom(); } } catch (e0) {} });
      window.addEventListener('orientationchange', function () { setTimeout(function () { try { if (S.on) { phStyle(); phGeom(); } } catch (e1) {} }, 300); });
      if (window.visualViewport && window.visualViewport.addEventListener) {
        window.visualViewport.addEventListener('resize', function () { try { phSync(); } catch (e2) {} });
      }
    } catch (e3) {}
  }

  function tick() {
    try { phSync(); } catch (e0) { log('TickErr', String(e0)); }
  }

  function init() {
    setAttr('data-rk851', V);
    wire();
    tick();
    [60, 220, 600, 1200, 2400].forEach(function (d) { setTimeout(function () { try { tick(); } catch (e) {} }, d); });
    setInterval(tick, 220);
    log('Init', { v: V, at: now() });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 검증용 API */
  window.__rk851 = {
    ver: V,
    state: function () {
      var ph = phEl(), tx = id('rk851PhTx'), inp = id('textInput'), tw = id('typeWrap');
      var r = ph ? ph.getBoundingClientRect() : null, ir = inp ? inp.getBoundingClientRect() : null;
      var cs = ph ? getComputedStyle(ph) : null;
      var caret = id('rk851PhCaret');
      var pcs = null; try { pcs = getComputedStyle(inp, '::placeholder'); } catch (e0) {}
      return {
        ver: V,
        on: S.on, attr: document.documentElement.getAttribute('data-rk851-ph'),
        text: tx ? tx.textContent : '', phase: S.phase, runs: S.runs, hideN: S.hideN, lastBy: S.lastBy, frozen: S.freeze,
        shownAt: S.shownAt, startN: S.startN,
        fs: cs ? cs.fontSize : null, fw: cs ? cs.fontWeight : null, col: cs ? cs.color : null, ls: cs ? cs.letterSpacing : null,
        phCol: pcs ? pcs.color : null, phFs: pcs ? pcs.fontSize : null,
        caretAnim: caret ? getComputedStyle(caret).animationName : null,
        caretDur: caret ? getComputedStyle(caret).animationDuration : null,
        disp: ph ? getComputedStyle(ph).display : null,
        phR: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null,
        inpR: ir ? [Math.round(ir.left), Math.round(ir.top), Math.round(ir.width), Math.round(ir.height)] : null,
        geom: S.geom, inWrap: !!(ph && tw && ph.parentNode === tw),
        log: window.__rk851_log || {}
      };
    },
    restart: function () { phHide('api'); try { phSync(); } catch (e) {} return S.on; },
    freeze: function (txt) {
      S.freeze = (txt === undefined || txt === null) ? null : String(txt);
      if (S.freeze !== null && S.on) phPaint();
      else if (S.freeze === null && S.on && !S.timer) S.timer = setTimeout(phStep, 40);
      return S.freeze;
    },
    hideNow: function (by) { phHide(by || 'api'); return S.on; },
    tick: tick
  };
})();
