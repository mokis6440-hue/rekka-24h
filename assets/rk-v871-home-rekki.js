/*! rk-v871-home-rekki.js — v871 마감 보정 ①
   ──────────────────────────────────────────────────────────────────────────
   · 홈 대문 «중앙 레키» 원형 오브(#rk860vRekki) 원상 복귀 — 표시·배치는 CSS
     (v868.1 이 숨겼던 손 흔들기·경광등 기본 모션 rekki-3d-perk-up.webm 그대로)
   · 제작해 둔 투명 VP9 alpha .webm (assets/rekki-alpha/) 중 실제 repo 에 있는 것만
     반응형 모션으로 연결:
       - 순환: earmuffs · peek · happy (가벼운 3종 · 9초 간격)
       - 키워드 반응 (최근 댓글 #bubbles · 입력 #textInput):
           사고|긴급|출동|위험 → alert (rk-alpha-sirens_alert.webm)
           얼마|계산|생각|어떻게 → thinking (rk-alpha-thinking.webm)
           고마|좋아|완료|굿 → cheer (rk-alpha-cheer.webm)
           비|우천|눈|날씨 → rain (rk-alpha-rain_drops.webm)
           찾아|검색|어디|조회 → searching (rk-alpha-searching.webm)
           힘들|속상|안돼|죄송 → empathy (rk-alpha-sad_empathy.webm)
   · 파일은 한 번에 1개만 lazy 로 바꿔 재생 (CORE 미등록 · sw 캐시 승격 대상 아님)
   · 검증 API: window.__rk871Home = { ver, state(), motionFor(), react(), applyMotion(), MOTIONS }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk871Home && window.__rk871Home.ver === '871h') return;
  var VER = '871h';
  var BASE = 'assets/rekki-alpha/';
  var MOTIONS = {
    idle: BASE + 'rk-alpha-idle.webm',
    happy: BASE + 'rk-alpha-happy.webm',
    cheer: BASE + 'rk-alpha-cheer.webm',
    thinking: BASE + 'rk-alpha-thinking.webm',
    searching: BASE + 'rk-alpha-searching.webm',
    rain: BASE + 'rk-alpha-rain_drops.webm',
    empathy: BASE + 'rk-alpha-sad_empathy.webm',
    alert: BASE + 'rk-alpha-sirens_alert.webm',
    earmuffs: BASE + 'rk-alpha-earmuffs-20261227.webm',
    peek: BASE + 'rk-alpha-mic_peek_out.webm',
    calling: BASE + 'rk-alpha-calling.webm'
  };
  var RULES = [
    { k: 'alert', re: /사고|긴급|출동|위험/ },
    { k: 'thinking', re: /얼마|계산|생각|어떻게/ },
    { k: 'cheer', re: /고마|좋아|완료|굿/ },
    { k: 'rain', re: /비|우천|눈|날씨/ },
    { k: 'searching', re: /찾아|검색|어디|조회/ },
    { k: 'empathy', re: /힘들|속상|안돼|죄송/ }
  ];
  var CYCLE = ['earmuffs', 'peek', 'happy'];
  var HOLD = 6000, CYCLE_MS = 9000;
  var S = { ticks: 0, built: 0, cur: 'perk', holdUntil: 0, cycleN: 0, reacts: 0, hits: {}, last: null, changes: 0, vis: false, lastText: '' };

  function now() { return Date.now(); }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function orb() { try { return document.getElementById('rk860vRekki'); } catch (e) { return null; } }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  function motionFor(text) {
    var t = String(text == null ? '' : text);
    for (var i = 0; i < RULES.length; i++) if (RULES[i].re.test(t)) return RULES[i].k;
    return '';
  }

  function ensureVideo() {
    var b = orb(); if (!b) return null;
    var stage = b.querySelector('.rk860w-rk-stage');
    if (!stage) return null;
    var v = b.querySelector('.rk871-hv');
    if (!v) {
      v = document.createElement('video');
      v.className = 'rk871-hv'; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('autoplay', ''); v.setAttribute('loop', '');
      v.preload = 'auto'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true;
      v.setAttribute('disablepictureinpicture', '');
      v.addEventListener('error', function () { try { b.classList.remove('rk871-react'); } catch (e) {} });
      stage.appendChild(v);
      S.built++;
    }
    return v;
  }

  function applyMotion(key, holdMs, why) {
    var b = orb(); if (!b) return '';
    if (key !== 'perk' && !MOTIONS[key]) key = 'perk';
    var t = now();
    S.holdUntil = t + (holdMs == null ? HOLD : holdMs);
    S.last = { key: key, why: why || 'set', at: t };
    if (key === S.cur) {
      if (key !== 'perk') {
        var vx = ensureVideo();
        if (vx) { try { var px = vx.play(); if (px && px.catch) px.catch(function () {}); } catch (e0) {} }
      }
      return key;
    }
    S.cur = key; S.changes++;
    try { b.setAttribute('data-rk871-motion', key); } catch (e1) {}
    var v = ensureVideo();
    if (key === 'perk') {
      try { b.classList.remove('rk871-react'); } catch (e2) {}
      if (v) { try { v.pause(); } catch (e3) {} }
      return key;
    }
    if (v) {
      var src = MOTIONS[key];
      if (v.getAttribute('data-src') !== src) {
        v.setAttribute('data-src', src);
        v.setAttribute('src', src);
        try { v.load(); } catch (e4) {}
      }
      try { b.classList.add('rk871-react'); } catch (e5) {}
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e6) {}
    }
    return key;
  }

  function react(key, why) {
    if (!MOTIONS[key]) return '';
    S.reacts++; S.hits[key] = (S.hits[key] || 0) + 1;
    return applyMotion(key, HOLD, why || 'keyword');
  }
  function reactText(text, why) {
    var k = motionFor(text);
    if (k) { react(k, why || 'keyword'); }
    return k;
  }

  function lastBubbleText() {
    try {
      var rr = document.querySelectorAll('#rk871Bubbles .rk871-row');
      if (rr && rr.length) {
        var lr = rr[rr.length - 1]; var lb = lr.querySelector ? lr.querySelector('.rk871-bub') : null;
        var rt = lb ? String(lb.textContent || '') : String(lr.textContent || '');
        if (motionFor(rt)) return rt;
      }
      var rows = document.querySelectorAll('#bubbles .tr-msg');
      if (!rows || !rows.length) return '';
      var last = rows[rows.length - 1];
      var bub = last.querySelector ? last.querySelector('.tr-bub') : null;
      return bub ? String(bub.textContent || '') : String(last.textContent || '');
    } catch (e) { return ''; }
  }

  function observeBox(el, rowSel, bubSel) {
    if (!el) return false;
    if (el.__rk871hObs) return true;
    try {
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = added.length - 1; j >= 0; j--) {
            var n = added[j];
            if (!n || n.nodeType !== 1) continue;
            var row = (n.matches && n.matches(rowSel)) ? n : (n.querySelector ? n.querySelector(rowSel) : null);
            if (!row) continue;
            var bx = row.querySelector ? row.querySelector(bubSel) : null;
            var text = bx ? String(bx.textContent || '') : String(row.textContent || '');
            if (motionFor(text)) { reactText(text, 'chat'); return; }
          }
        }
      });
      mo.observe(el, { childList: true, subtree: true });
      el.__rk871hObs = mo;
      return true;
    } catch (e2) { return false; }
  }
  function watchBubbles() {
    var a = false, b = false;
    try { a = observeBox(document.getElementById('bubbles'), '.tr-msg', '.tr-bub'); } catch (e0) {}
    try { b = observeBox(document.getElementById('rk871Bubbles'), '.rk871-row', '.rk871-bub'); } catch (e1) {}
    return a || b;
  }

  function onInput(e) {
    var t = e && e.target;
    if (!t) return;
    if (t.id !== 'textInput') return;
    var txt = String(t.value || '');
    if (txt === S.lastText) return;
    S.lastText = txt;
    if (txt) reactText(txt, 'input');
  }

  function tick() {
    S.ticks++;
    var b = orb(); if (!b) return;
    var v = ensureVideo(); if (!v) return;
    if (reduced()) {
      if (S.cur !== 'perk') applyMotion('perk', 0, 'reduced');
      return;
    }
    var vis = false;
    try { vis = !b.hidden && b.getClientRects().length > 0 && !document.hidden; } catch (e) {}
    if (!vis) {
      if (S.cur !== 'perk') applyMotion('perk', 0, 'hidden');
      S.vis = false;
      return;
    }
    var t = now();
    if (!S.vis) {
      S.vis = true;
      var k0 = motionFor(lastBubbleText());
      if (k0) { react(k0, 'last'); return; }
      S.holdUntil = Math.max(S.holdUntil, t + CYCLE_MS);
      return;
    }
    if (t < S.holdUntil) return;
    var k = CYCLE[(S.cycleN++) % CYCLE.length];
    applyMotion(k, CYCLE_MS, 'cycle');
  }

  function init() {
    try { document.addEventListener('input', onInput, true); } catch (e0) {}
    try { watchBubbles(); } catch (e1) {}
    try { setInterval(watchBubbles, 1200); } catch (e2) {}
    try { setInterval(tick, 1000); } catch (e3) {}
    try { setTimeout(tick, 350); } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk871Home = {
    ver: VER, MOTIONS: MOTIONS, RULES: RULES, CYCLE: CYCLE, HOLD: HOLD, CYCLE_MS: CYCLE_MS,
    motionFor: motionFor, react: react, reactText: reactText, applyMotion: applyMotion, ensureVideo: ensureVideo,
    state: function () {
      var b = orb(), v = b ? b.querySelector('.rk871-hv') : null, baseV = b ? b.querySelector('.rk860w-rk-vid') : null;
      var mic = document.getElementById('rk8681Mic');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
      var ro = R(b), rm = R(mic), overlap = 0;
      if (ro && rm) {
        var ox = Math.max(0, Math.min(ro.r, rm.r) - Math.max(ro.l, rm.l));
        var oy = Math.max(0, Math.min(ro.b, rm.b) - Math.max(ro.t, rm.t));
        overlap = Math.round(ox * oy);
      }
      var cs = null; try { cs = b ? getComputedStyle(b) : null; } catch (e) {}
      var ti = document.getElementById('textInput');
      return {
        ver: VER, ticks: S.ticks, built: S.built, cur: S.cur, holdUntil: S.holdUntil, cycleN: S.cycleN,
        reacts: S.reacts, hits: clone(S.hits), last: S.last, changes: S.changes, vis: S.vis,
        btn: !!b, btnDisp: cs ? cs.display : null, btnHidden: b ? !!b.hidden : null,
        btnRect: ro, micRect: rm, overlap: overlap,
        reactClass: !!(b && b.classList.contains('rk871-react')),
        motionAttr: b ? (b.getAttribute('data-rk871-motion') || '') : '',
        v: v ? { src: String(v.getAttribute('data-src') || '').split('/').pop(), ready: v.readyState, paused: v.paused, t: Math.round((v.currentTime || 0) * 100) / 100, w: v.videoWidth, h: v.videoHeight, opacity: getComputedStyle(v).opacity } : null,
        base: baseV ? { src: String(baseV.currentSrc || baseV.src || '').split('/').pop(), paused: baseV.paused, ready: baseV.readyState, opacity: getComputedStyle(baseV).opacity } : null,
        sirenAnim: b && b.querySelector('.rk860w-siren') ? getComputedStyle(b.querySelector('.rk860w-siren')).animationName : null,
        beamAnim: b && b.querySelector('.rk860w-beam') ? getComputedStyle(b.querySelector('.rk860w-beam')).animationName : null,
        inputPadR: ti ? getComputedStyle(ti).paddingRight : null,
        typed: document.documentElement.getAttribute('data-rk860v-typed') || ''
      };
    }
  };
})();
