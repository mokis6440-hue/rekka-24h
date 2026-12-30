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
  if (window.__rk871Home && window.__rk871Home.ver === '901') return;
  var VER = '901';
  /* v901(60·3) — 홈 레키 모션을 공식 마스코트(파란 앞머리 · 1599-4984 일체형) 행동 모션으로 통일 */
  var BASE = 'assets/rekki-mascot/';
  var MOTIONS = {
    wave: BASE + '01_wave_greet.webm?v=901',
    run: BASE + '02_run_dispatch.webm?v=901',
    peek: BASE + '03_peek_a_boo.webm?v=901',
    cheer: BASE + '04_cheer_beacon.webm?v=901',
    typing: BASE + '05_typing_laptop.webm?v=901',
    wink: BASE + '10_wink.webm?v=901'
  };
  /* 비/눈 날씨 연동 (v2 장면 · 애니메이션 WebP) */
  var WX901 = { rain: BASE + '06_rain.webp?v=901', snow: BASE + '07_snow_cold.webp?v=901' };
  var RULES = [
    { k: 'run', re: /사고|긴급|출동|위험/ },
    { k: 'typing', re: /얼마|계산|생각|어떻게/ },
    { k: 'cheer', re: /고마|좋아|완료|굿/ },
    { k: 'peek', re: /찾아|검색|어디|조회/ },
    { k: 'wink', re: /힘들|속상|안돼|죄송|비\s*와|우천|눈\s*와|날씨/ }
  ];
  var CYCLE = ['wave', 'run', 'peek', 'cheer', 'typing', 'wink'];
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

  /* ══ v900(45번) — 홈 «말로 다 한다» 대문 레키(#rk103Badge) 모션 순환 ══════
     · 기본(clean main)은 v899 그대로: assets/rekki-home-v899.webm (흰 반짝임 0 · 정면 소프트 빔)
     · 일정 간격으로 MOTIONS 전체 풀(오늘 신규 4종 · peek_a_boo 숨바꼭질 포함)을 한 겹 덮어 1회 재생
       → 끝나면 다시 clean main 으로 복귀 (기본 영상은 멈추지 않는다 · 깜빡임 0)
     · VP9 alpha 미지원/실패/자동재생 차단 → 덮지 않고 clean main 유지(검은 사각형 0) */
  var BADGE = {
    POOL: ['wave', 'run', 'peek', 'cheer', 'typing', 'wink'],
    GAP_MS: 4200, FIRST_MS: 2000,
    ix: -1, cur: '', on: false, ok: false, busy: false, changes: 0, plays: 0, nextAt: 0, hideAt: 0, tm: 0, lastOff: null,
    log: [], v: null, badge: null
  };
  function badgeEl() { try { return document.getElementById('rk103Badge'); } catch (e) { return null; } }
  function badgeAlphaOk(v) {
    try {
      if (!v || v.readyState < 2 || !v.videoWidth) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true }); if (!x) return false;
      x.clearRect(0, 0, 24, 24); x.drawImage(v, 0, 0, 24, 24);
      var p = x.getImageData(0, 0, 1, 1).data, q = x.getImageData(23, 23, 1, 1).data, r = x.getImageData(23, 0, 1, 1).data, s = x.getImageData(0, 23, 1, 1).data;
      /* peek_a_boo 는 숨는 순간 모서리 한 곳이 화면 밖으로 잘리므로 «모서리 4곳 중 2곳 이상 투명»이면 알파 OK */
      var z = 0, a = [p[3], q[3], r[3], s[3]]; for (var i = 0; i < 4; i++) if (a[i] <= 16) z++;
      return z >= 2;
    } catch (e) { return false; }
  }
  function badgeEnsure() {
    var b = badgeEl(); if (!b) return null;
    if (BADGE.v && BADGE.badge === b && BADGE.v.parentNode === b) return BADGE.v;
    var v = b.querySelector('.rk900-bmv');
    if (!v) {
      v = document.createElement('video');
      v.className = 'rk900-bmv';
      v.muted = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true;
      v.setAttribute('disablepictureinpicture', '');
      v.preload = 'metadata';
      v.addEventListener('loadeddata', function () {
        if (BADGE.v !== v) return;
        if (!badgeAlphaOk(v)) { badgeOff('alpha'); return; }
        BADGE.ok = true; BADGE.busy = false; BADGE.on = true;
        if (BADGE.tm) { clearTimeout(BADGE.tm); BADGE.tm = 0; }
        BADGE.hideAt = now() + 9000;
        try { b.classList.add('rk900-mv-on'); } catch (e1) {}
        try { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e2) {}
      });
      v.addEventListener('ended', function () { if (BADGE.v === v) badgeOff('ended'); });
      v.addEventListener('error', function () { if (BADGE.v === v) badgeOff('error'); });
      b.appendChild(v);
    }
    BADGE.v = v; BADGE.badge = b;
    if (BADGE.ix < 0) BADGE.cur = '';
    return v;
  }
  function badgeWxKey() {
    try {
      var fx = (document.documentElement.getAttribute('data-rk846-wx') || '').trim();
      if (!fx) { var w = document.getElementById('talkWx'); if (w) fx = (w.getAttribute('data-fx') || '').trim(); }
      if (!fx) { var st = window.__rk846 && window.__rk846.state ? window.__rk846.state() : null; fx = (st && st.say && st.say.fx) || ''; }
      if (!fx) fx = (window.__talkBgFx && window.__talkBgFx.fx) || '';
      return (fx === 'rain' || fx === 'snow') ? fx : '';
    } catch (e0) { return ''; }
  }
  function badgePool() {
    var wx = badgeWxKey();
    var p = BADGE.POOL.slice();
    if (wx) p.unshift('wx:' + wx);
    return p;
  }
  function badgePlayWx(wk, why) {
    var b = badgeEl(); if (!b) return '';
    if (reduced()) return '';
    if (!b.classList.contains('is-vok')) return '';
    var img = b.querySelector('.rk901-bwx');
    if (!img) {
      img = document.createElement('img');
      img.className = 'rk901-bwx'; img.alt = '';
      img.setAttribute('aria-hidden', 'true'); img.setAttribute('draggable', 'false');
      b.appendChild(img);
    }
    BADGE.cur = 'wx:' + wk; BADGE.busy = false; BADGE.on = true;
    if (BADGE.tm) { clearTimeout(BADGE.tm); BADGE.tm = 0; }
    try { if (BADGE.v) BADGE.v.pause(); } catch (e0) {}
    if (WX901[wk]) img.src = WX901[wk];
    try { b.classList.remove('rk900-mv-on'); b.classList.add('rk901-wx-on'); } catch (e1) {}
    BADGE.hideAt = now() + 5200;
    BADGE.changes++; BADGE.plays++;
    BADGE.log.push({ k: 'wx:' + wk, at: now(), why: why || 'cycle' });
    if (BADGE.log.length > 40) BADGE.log.shift();
    return BADGE.cur;
  }
  function badgeOff(why) {
    var b = badgeEl();
    BADGE.lastOff = { why: why, at: now() };
    try { if (b) { b.classList.remove('rk900-mv-on'); b.classList.remove('rk901-wx-on'); } } catch (e0b) {}
    if (BADGE.tm) { clearTimeout(BADGE.tm); BADGE.tm = 0; }
    BADGE.on = false; BADGE.busy = false; BADGE.hideAt = 0;
    try { if (BADGE.v) BADGE.v.pause(); } catch (e2) {}
    BADGE.nextAt = now() + (why === 'error' || why === 'alpha' || why === 'blocked' ? 2000 : BADGE.GAP_MS);
  }
  function badgePlay(key, why) {
    if (window.__rk905AllStar) return '';   /* v905(83번) — 올스타 순환에 양보 */
    var b = badgeEl(); if (!b) return '';
    if (reduced()) return '';
    if (!b.classList.contains('is-vok')) return '';
    if (String(key || '').indexOf('wx:') === 0) return badgePlayWx(String(key).slice(3), why);
    var v = badgeEnsure(); if (!v) return '';
    if (!MOTIONS[key]) key = 'wave';
    BADGE.cur = key; BADGE.busy = true; BADGE.on = false;
    try { b.classList.remove('rk901-wx-on'); } catch (e0w) {}
    try { v.setAttribute('data-src', MOTIONS[key]); v.src = MOTIONS[key]; v.load(); } catch (e0) {}
    if (BADGE.tm) clearTimeout(BADGE.tm);
    BADGE.tm = setTimeout(function () { if (BADGE.busy && BADGE.cur === key) badgeOff('timeout'); }, 2800);
    var p = null; try { p = v.play(); } catch (e1) {}
    if (p && p.catch) p.catch(function () { /* 빠른 src 교체 직후의 AbortError는 무시 — 2.8초 감시 타이머가 진짜 차단을 잡는다 */ });
    BADGE.changes++; BADGE.plays++;
    BADGE.log.push({ k: key, at: now(), why: why || 'cycle' });
    if (BADGE.log.length > 40) BADGE.log.shift();
    return key;
  }
  function badgeTick() {
    if (window.__rk905AllStar) return;   /* v905(83번) — 올스타 순환(rk-v905-allstar.js)이 배지 레키를 맡는다 */
    var b = badgeEl(); if (!b) return;
    if (reduced()) return;
    var vis = false;
    try { vis = !b.hidden && b.getClientRects().length > 0 && !document.hidden && b.classList.contains('is-vok'); } catch (e0) {}
    if (!vis) { if (BADGE.on) badgeOff('hidden'); return; }
    var t = now();
    if (BADGE.on) { if (BADGE.hideAt && t > BADGE.hideAt) badgeOff('max'); return; }
    if (BADGE.busy) return;
    if (!BADGE.nextAt) { BADGE.nextAt = t + BADGE.FIRST_MS; return; }
    if (t < BADGE.nextAt) return;
    var pl = badgePool();
    BADGE.ix = (BADGE.ix + 1) % pl.length;
    badgePlay(pl[BADGE.ix], 'cycle');
  }
  function badgeState() {
    var b = badgeEl(), v = BADGE.v;
    return {
      on: BADGE.on, ok: BADGE.ok, busy: BADGE.busy, cur: BADGE.cur, ix: BADGE.ix, changes: BADGE.changes, plays: BADGE.plays,
      lastOff: BADGE.lastOff || null,
      pool: BADGE.POOL.slice(), log: BADGE.log.slice(-14),
      mvOn: !!(b && b.classList.contains('rk900-mv-on')),
      video: v ? { src: String(v.getAttribute('data-src') || '').split('/').pop(), ready: v.readyState, paused: v.paused, t: Math.round((v.currentTime || 0) * 100) / 100, w: v.videoWidth, h: v.videoHeight, op: getComputedStyle(v).opacity } : null,
      base: (function () { var bv = b ? b.querySelector('.rk103-badge-vid') : null; return bv ? { src: String(bv.currentSrc || bv.src || '').split('/').pop(), paused: bv.paused, ready: bv.readyState, t: Math.round((bv.currentTime || 0) * 100) / 100, op: getComputedStyle(bv).opacity } : null; })()
    };
  }

  function init() {
    try { document.addEventListener('input', onInput, true); } catch (e0) {}
    try { watchBubbles(); } catch (e1) {}
    try { setInterval(watchBubbles, 1200); } catch (e2) {}
    try { setInterval(tick, 1000); } catch (e3) {}
    try { setTimeout(tick, 350); } catch (e4) {}
    try { setInterval(badgeTick, 800); } catch (e5) {}
    try { setTimeout(badgeTick, 500); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk871Home = {
    ver: VER, MOTIONS: MOTIONS, WX901: WX901, RULES: RULES, CYCLE: CYCLE, HOLD: HOLD, CYCLE_MS: CYCLE_MS,
    BADGE_POOL: BADGE.POOL, badgeState: badgeState, badgePool: badgePool, badgeWxKey: badgeWxKey,
    badgePlay: function (key) { return badgePlay(key || 'wave', 'manual'); },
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
