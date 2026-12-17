/* ══════════════════════════════════════════════════════════════════════════
   v690 — 대문 레키 「크레인으로 회의 모드 끌고 가기」 + 크레인 상시 가동 강화
     (사장님 지시 #105878 · #105883 · #105888 · #105902 · #105914 · #105924 ·
      #105940 · #105944 · #105960 · #105982 · #105985 · #106006)

   · 레키 뒤쪽 크레인 붐대가 위로 들리고 갈고리·와이어가 뻗어 나와 작은
     «회의 모드» 견인 표지판의 고리에 딱 걸린 뒤, 레키가 천천히·묵직하게
     (슬로우모드) 표지판을 좌우로 끌고 간다.
     단계: hitch(붐대 들기 · 갈고리 뻗기 · 찰칵) → tow(천천히 견인) → unhook(풀기)
   · 견인 중: 이마·옆면에 입체 SVG 땀방울 1~2개가 송골송골 맺혔다 뚝 떨어지고,
     뒤쪽 배기구에서 귀여운 SVG 뭉게구름(뿡~)이 피어오른 뒤 얼굴이 발그레 홍조.
   · [회의 모드] 켜짐: 완전 무음 + 입에 손(breath) 제스처 + 말풍선
     «쉿~ 조용히! (회의 모드)» + 바퀴가 앞뒤 번갈아 까치발로 살금살금 걷는다.
   · [회의 모드] 꺼짐(화면을 한 번 터치한 뒤): Web Audio 로 아주 작은 효과음
     — 갈고리 찰칵 · 힘줘서 끄는 소리 · 작고 귀여운 봉. 큰 TV/음성 소리는 건드리지 않는다.
   · 그림·음성 API 비용 0 — CSS/JS/SVG 만으로 한다. 이모지 금지.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCrane690) return;
  window.__rkCrane690 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function meetOn() { try { return localStorage.getItem('rk_meet_mute_v1') === '1'; } catch (e) { return false; } }
  function wide() { var g = $('rk-gate'); return !!(g && g.classList.contains('rkl-wide')); }
  function gateVisible() {
    var g = $('rk-gate'); if (!g || g.hidden) return false;
    try { var r = g.getBoundingClientRect(); return r.height > 0; } catch (e) { return false; }
  }

  var ICON_MEET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9.5h3.4L12 5.6v12.8L7.4 14.5H4z"/><path d="M16.6 9.6l4 4.8M20.6 9.6l-4 4.8"/></svg>';

  var HOOK_SVG = '<svg class="rkc-hook" viewBox="0 0 26 36" aria-hidden="true" focusable="false">'
    + '<defs><linearGradient id="rkcGold" x1="0" y1="0" x2="1" y2="1">'
    + '<stop offset="0" stop-color="#FFF2B0"/><stop offset=".48" stop-color="#FFC21A"/><stop offset="1" stop-color="#D08300"/>'
    + '</linearGradient></defs>'
    + '<circle cx="13" cy="6.4" r="4.6" fill="none" stroke="#8C5E08" stroke-width="3.6"/>'
    + '<circle cx="13" cy="6.4" r="4.6" fill="none" stroke="#FFD24A" stroke-width="1.7"/>'
    + '<path d="M13 10.4 V17.4 C13 22.6 6.1 22.6 6.1 27.2 C6.1 31.6 11.4 33.8 16 32 C19.4 30.6 20.6 27.2 19.4 24.4" '
    + 'fill="none" stroke="#8C5E08" stroke-width="5.4" stroke-linecap="round"/>'
    + '<path d="M13 10.4 V17.4 C13 22.6 6.1 22.6 6.1 27.2 C6.1 31.6 11.4 33.8 16 32 C19.4 30.6 20.6 27.2 19.4 24.4" '
    + 'fill="none" stroke="url(#rkcGold)" stroke-width="3.4" stroke-linecap="round"/>'
    + '</svg>';

  var DROP_PATH = 'M8 1.2C8 1.2 14.3 9.8 14.3 14A6.3 6.3 0 1 1 1.7 14C1.7 9.8 8 1.2 8 1.2Z';
  var SWEAT_HTML = '<span class="rkc-sweats" aria-hidden="true">'
    + '<svg class="rkc-sw s1" viewBox="0 0 16 22">'
    + '<defs><linearGradient id="rkcSw" x1="0" y1="0" x2=".4" y2="1">'
    + '<stop offset="0" stop-color="#F6FDFF"/><stop offset=".45" stop-color="#9EDCFF"/><stop offset="1" stop-color="#3FA9E8"/>'
    + '</linearGradient></defs>'
    + '<path d="' + DROP_PATH + '" fill="url(#rkcSw)" stroke="#2E8FCB" stroke-width="1.1" stroke-opacity=".55"/>'
    + '<ellipse cx="5.4" cy="13.2" rx="1.9" ry="2.7" fill="#fff" opacity=".8" transform="rotate(-18 5.4 13.2)"/>'
    + '</svg>'
    + '<svg class="rkc-sw s2" viewBox="0 0 16 22">'
    + '<path d="' + DROP_PATH + '" fill="url(#rkcSw)" stroke="#2E8FCB" stroke-width="1.1" stroke-opacity=".55"/>'
    + '<ellipse cx="5.4" cy="13.2" rx="1.9" ry="2.7" fill="#fff" opacity=".8" transform="rotate(-18 5.4 13.2)"/>'
    + '</svg>'
    + '</span>';

  var CLOUD_PATH = 'M12 24c-5.6 0-9.4-3.4-9.4-7.6 0-3.7 2.8-6.4 6.2-6.9.6-4.1 3.9-6.9 8-6.9 3.4 0 6.1 1.7 7.4 4.3 1-.6 2.2-.9 3.5-.9 3.9 0 6.9 2.8 6.9 6.4 3 .5 5 2.6 5 5.3 0 3.4-3 5.9-7 5.9-3.6 0-6.3-1.9-7.6-4.6-2.3 3-6.5 5-13 5z';
  var FART_HTML = '<span class="rkc-fart" aria-hidden="true">'
    + '<svg class="rkc-puff p1" viewBox="0 0 44 30">'
    + '<path d="' + CLOUD_PATH + '" fill="#ffffff" fill-opacity=".93" stroke="#BFE3F7" stroke-width="1.4"/>'
    + '</svg>'
    + '<svg class="rkc-puff p2" viewBox="0 0 44 30">'
    + '<path d="' + CLOUD_PATH + '" fill="#ffffff" fill-opacity=".88" stroke="#BFE3F7" stroke-width="1.4"/>'
    + '</svg>'
    + '</span>';

  var SHH_TXT = '쉿~ 조용히! (회의 모드)';

  var D = { gate: null, lane: null, rk: null, stage: null, svg: null, path: null,
            hook: null, sign: null, ring: null, shh: null, tip: null, top: null };

  var seq = { on: false, latched: false, fart: false, blush: false, frown: false,
              fartUntil: 0, strainAt: 0, lockT: 0 };
  var meetPrev = null;
  var nextShh = 0;
  var lastShhAt = 0;
  var ACT = { on: false };

  /* ══ ① 아주 작고 귀여운 효과음 — Web Audio (회의 모드·첫 터치 전엔 절대 울리지 않는다) ══ */
  var A = { ctx: null, live: [], log: [] };
  function ensureCtx() {
    try {
      if (!A.ctx) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        A.ctx = new C();
      }
      if (A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (e0) {} }
      return A.ctx;
    } catch (e) { return null; }
  }
  /* v768 — 대문이 «정말 눈에 보이고 맨 앞»일 때만 소리 (메신저·숏폼·대화방·서랍이 대문을 덮고 있으면 뮤음) */
  function gateFront() {
    try {
      if (document.hidden) return false;
      var g = $('rk-gate'); if (!g || g.hidden) return false;
      var r = g.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return false;
      if (document.body.classList.contains('rk-karaoke')) return false;
      var vs = $('rk-vs'); if (vs && !vs.hidden) return false;
      var y0 = $('rkyo'); if (y0 && !y0.hidden) return false;
      var ms = $('rkmsg'); if (ms && !ms.hidden) return false;
      var sh = $('rks'); if (sh && !sh.hidden) return false;
      var dr = $('rkla-drawer'); if (dr && !dr.hidden) return false;
      var lp = $('rkla-panel'); if (lp && !lp.hidden) return false;
      var lf = $('rkla-folder'); if (lf && !lf.hidden) return false;
      var ls = $('rkla-stylesheet'); if (ls && !ls.hidden) return false;
      var la = $('rkla');
      if (la && !la.hidden) { var lc = getComputedStyle(la); if (lc.display !== 'none' && lc.visibility !== 'hidden') {
        var home = $('rkla');
        /* 스타일이 멀티(대문)가 아니면 #rkla 바탕이 떠 있으므로 대문은 앞이 아니다 */
        var st = document.documentElement.getAttribute('data-rkla-style') || '';
        if (st !== 'multi') return false;
      } }
      var el0 = document.elementFromPoint(Math.round(window.innerWidth / 2), Math.round(window.innerHeight * 0.45));
      if (el0 && el0.closest && !el0.closest('#rk-gate') && !el0.closest('#rk-toast')) return false;
      return true;
    } catch (e) { return false; }
  }
  function canPlay() { return ACT.on && !meetOn() && gateFront(); }
  function track(o, g, when) {
    var rec = { o: o, g: g };
    A.live.push(rec);
    o.onended = function () { try { var i = A.live.indexOf(rec); if (i >= 0) A.live.splice(i, 1); } catch (e) {} };
    try { if (when != null) o.start(when); else o.start(); } catch (e) {}
  }
  function stopSounds() {
    for (var i = 0; i < A.live.length; i++) { try { A.live[i].o.stop(); } catch (e) {} }
    A.live = [];
  }
  var wasFront = false;
  function osc(ctx, type, f0, f1, t0, dur, peak) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.026, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    track(o, g, t0);
    try { o.stop(t0 + dur + 0.03); } catch (e) {}
    return o;
  }
  function playLatch() {
    if (!canPlay()) return false;
    var c = ensureCtx(); if (!c) return false;
    var t = c.currentTime + 0.012;
    /* 찰-칵: 짧은 쇳소리 두 마디 */
    osc(c, 'triangle', 2100, 1500, t, 0.055, 0.022);
    osc(c, 'square', 320, 240, t, 0.055, 0.011);
    osc(c, 'triangle', 1700, 1150, t + 0.085, 0.06, 0.02);
    osc(c, 'square', 260, 200, t + 0.085, 0.06, 0.01);
    A.log.push('latch');
    return true;
  }
  function playStrain() {
    if (!canPlay()) return false;
    var c = ensureCtx(); if (!c) return false;
    var t = c.currentTime + 0.012;
    /* 끙~ 아주 작은 힘주는 소리(낮고 부드러운 삼각파) */
    var o = osc(c, 'triangle', 96, 126, t, 0.42, 0.016);
    try {
      var lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.setValueAtTime(11, t);
      lg.gain.setValueAtTime(0.012, t);
      lfo.connect(lg); lg.connect(o.frequency);
      track(lfo, lg, t);
      try { lfo.stop(t + 0.46); } catch (e1) {}
    } catch (e) {}
    osc(c, 'sine', 192, 232, t, 0.4, 0.007);
    A.log.push('strain');
    return true;
  }
  function playFart() {
    if (!canPlay()) return false;
    var c = ensureCtx(); if (!c) return false;
    var t = c.currentTime + 0.012;
    /* 뿡~: 작고 귀여운 낮은 소리 — 톱니파 + 떨림(LFO) + 부드러운 여과 */
    try {
      var o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(165, t);
      o.frequency.exponentialRampToValueAtTime(74, t + 0.26);
      o.frequency.exponentialRampToValueAtTime(58, t + 0.34);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(620, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.028, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.02, t + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(lp); lp.connect(g); g.connect(c.destination);
      var lfo = c.createOscillator(), lg = c.createGain();
      lfo.type = 'sine'; lfo.frequency.setValueAtTime(27, t);
      lg.gain.setValueAtTime(0.03, t);
      lfo.connect(lg); lg.connect(g.gain);
      o.start(t); o.stop(t + 0.4);
      lfo.start(t); lfo.stop(t + 0.4);
      track(o, g); track(lfo, lg);
    } catch (e) {}
    osc(c, 'triangle', 88, 52, t, 0.3, 0.014);
    A.log.push('fart');
    return true;
  }
  function armAudio() {
    ACT.on = true;
    ensureCtx();
  }
  document.addEventListener('pointerdown', armAudio, true);
  document.addEventListener('touchstart', armAudio, true);
  document.addEventListener('keydown', armAudio, true);

  /* ══ ② 무대 만들기 ═════════════════════════════════════════════════════════ */
  function inject() {
    var g = $('rk-gate'); if (!g) return false;
    var lane = g.querySelector('.rkd-lane');
    var rk = g.querySelector('#gt-rk');
    if (!lane || !rk) return false;
    if (D.gate !== g || D.lane !== lane || D.rk !== rk) {
      D.gate = g; D.lane = lane; D.rk = rk;
      D.stage = null; D.sign = null; D.shh = null;
    }

    /* 갈고리 끝 위치를 재는 작은 표식 — 크레인 그림(.rk-crane) 안에 붙인다 */
    var cr = g.querySelector('.rk-crane');
    if (cr) {
      var tp = cr.querySelector(':scope > .rkc-tip');
      if (!tp) { tp = document.createElement('span'); tp.className = 'rkc-tip'; tp.setAttribute('aria-hidden', 'true'); cr.appendChild(tp); }
      D.tip = tp;
    }

    /* 견인 무대(와이어 · 표지판 · 갈고리 · 쉿 말풍선) */
    var stg = lane.querySelector(':scope > .rkc-stage');
    if (!stg) {
      stg = document.createElement('div');
      stg.className = 'rkc-stage';
      stg.innerHTML = '<svg class="rkc-cable" aria-hidden="true" focusable="false"><path class="rkc-cable-p" d=""></path></svg>'
        + '<div class="rkc-sign" id="rkc-sign" role="button" tabindex="-1" aria-label="조용히 표지판 — 누르면 회의 모드를 켜고 끕니다">'
        + '<i class="rkc-ring"></i>' + ICON_MEET + '<span>조용히</span></div>'
        + HOOK_SVG
        + '<div class="rkc-shh" id="rkc-shh" hidden>' + SHH_TXT + '</div>';
      lane.appendChild(stg);
    }
    D.stage = stg;
    D.svg = stg.querySelector('.rkc-cable');
    D.path = stg.querySelector('.rkc-cable-p');
    D.hook = stg.querySelector('.rkc-hook');
    D.sign = stg.querySelector('.rkc-sign');
    D.ring = stg.querySelector('.rkc-ring');
    D.shh = stg.querySelector('.rkc-shh');

    /* 땀방울 · 방귀 구름 — 레키 몸에 붙어 같이 뒤집히고 움직인다 */
    if (!rk.querySelector(':scope > .rkc-sweats')) {
      var holder = document.createElement('span');
      holder.className = 'rkc-hold';
      holder.innerHTML = SWEAT_HTML + FART_HTML;
      rk.appendChild(holder);
    }
    return true;
  }

  function tipPoint(lr, rkBox) {
    try {
      if (D.tip && D.tip.getClientRects && D.tip.getClientRects().length) {
        var r = D.tip.getBoundingClientRect();
        if (r.width > 0.5 || r.height > 0.5) return { x: r.left + r.width / 2 - lr.left, y: r.top + r.height / 2 - lr.top };
      }
    } catch (e0) {}
    /* v768 — 3D 영상 모드에서는 옛 2D 크레인 그림이 숨겨져 tip 이 0이 된다 → 레키 몸 오른쪽 위로 대신 */
    if (rkBox) return { x: rkBox.l + rkBox.w * 0.80, y: rkBox.t + rkBox.h * 0.34 };
    return { x: 0, y: 0 };
  }

  function setSign(x, y, rot, scale, op, live) {
    var s = D.sign;
    if (!s) return;
    s.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
    s.style.opacity = op.toFixed(2);
    s.classList.toggle('live', !!live);
  }
  function setHook(x, y, rot, on) {
    var h = D.hook; if (!h) return;
    var hw = h.offsetWidth || 16, hh = h.offsetHeight || 22;
    /* h는 고리(ring) 중심 — 갈고리 아래 갈퀴 부분이 고리를 물도록 위에서 내려온다 */
    h.style.transform = 'translate3d(' + (x - hw / 2).toFixed(1) + 'px,' + (y - hh * 0.64).toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
    h.classList.toggle('on', !!on);
  }
  function setCable(tx, ty, hx, hy, sag, on) {
    if (!D.path || !D.svg) return;
    D.svg.style.opacity = on ? '1' : '0';
    if (!on) { D.path.setAttribute('d', ''); return; }
    var cx = (tx + hx) / 2, cy = (ty + hy) / 2 + (sag || 0);
    D.path.setAttribute('d', 'M' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + hx.toFixed(1) + ' ' + hy.toFixed(1));
  }
  function hideTow() {
    if (D.sign) { D.sign.style.opacity = '0'; D.sign.classList.remove('live'); }
    if (D.hook) D.hook.classList.remove('on');
    if (D.svg) D.svg.style.opacity = '0';
    if (D.rk) D.rk.classList.remove('rkc-sweating', 'rkc-farting');
  }

  /* 궤적 — tip 에서 target 까지 살짝 솟았다 내려오는 곡선.
     갈고리(전체 높이의 64%가 고리 위)가 레인 밖(글씨·단추 칸)으로 절대 올라가지 않게 아래를 막는다 */
  function arcPoint(tip, tx, ty, k, yOff, laneW) {
    var cx = (tip.x + tx) / 2 + (tx >= tip.x ? 6 : -6);
    var cy = Math.min(tip.y, ty) - yOff;
    var u = 1 - k;
    var p = {
      x: u * u * tip.x + 2 * u * k * cx + k * k * tx,
      y: u * u * tip.y + 2 * u * k * cy + k * k * ty
    };
    var h = D.hook;
    var hw = h ? (h.offsetWidth || 15) : 15, hh = h ? (h.offsetHeight || 21) : 21;
    var minY = hh * 0.64 + 1.5;
    if (p.y < minY) p.y = minY;
    if (p.x < hw / 2 + 1) p.x = hw / 2 + 1;
    if (laneW && p.x > laneW - hw / 2 - 1) p.x = laneW - hw / 2 - 1;
    return p;
  }

  /* ══ ③ 단계별 연출 ════════════════════════════════════════════════════════ */
  function runHitch(st, p, rkBox, laneW, laneH, signTop, sw, sh, gap, tip, wd) {
    var rk = D.rk;
    rk.classList.remove('rkc-sweating', 'rkc-farting');
    /* 표지판이 설 자리 — 견인 방향의 반대(레키 뒤)에 여유 있게 */
    var towLeft = st.towTo === 'left';
    var dockL = st.toX;
    var sx = towLeft ? (dockL + rkBox.w + gap) : (dockL - gap - sw);
    sx = clamp(sx, 3, Math.max(3, laneW - sw - 3));
    /* 레키가 자리(도크)에 다 선 뒤에 표지판이 나타나고, 그다음 갈고리가 뻗는다 */
    var apre = clamp((p - 0.50) / 0.13, 0, 1);
    setSign(sx, signTop + (1 - ease(apre)) * 4, 0, 0.55 + 0.45 * ease(apre), apre, apre > 0.3);

    var tx = sx + sw / 2, ty = signTop - 2;
    var ext = clamp((p - 0.60) / 0.34, 0, 1);
    if (ext > 0.01) {
      var e = ease(ext);
      var hp = arcPoint(tip, tx, ty, e, wd ? 22 : 8, laneW);
      var ang = lerp(-26, 0, e);
      setHook(hp.x, hp.y, ang, true);
      setCable(tip.x, tip.y, hp.x, hp.y, lerp(7, 2, e), true);
      if (ext >= 0.995 && !seq.latched) {
        seq.latched = true;
        playLatch();
        if (D.ring) { D.ring.classList.add('lock'); seq.lockT = now() + 650; }
      }
    } else {
      setHook(tip.x, tip.y, 0, false);
      setCable(tip.x, tip.y, tip.x, tip.y, 0, false);
    }
  }

  function runTow(st, p, rkBox, laneW, laneH, signTop, sw, sh, gap, tip, wd) {
    var rk = D.rk;
    var towLeft = st.towTo === 'left';
    var sx = towLeft ? (rkBox.l + rkBox.w + gap) : (rkBox.l - gap - sw);
    sx = clamp(sx, 3, Math.max(3, laneW - sw - 3));
    var tm = now();
    var bounce = Math.abs(Math.sin(tm / 150)) * (wd ? 1.2 : 0.9);
    var sway = Math.sin(tm / 240) * (wd ? 2.0 : 1.6);
    var dragRot = towLeft ? -3.2 : 3.2;
    setSign(sx, signTop + bounce, dragRot + sway, 1, 1, true);

    var tx = sx + sw / 2, ty = signTop + bounce - 2;
    setHook(tx, ty, sway * 0.5, true);
    setCable(tip.x, tip.y, tx, ty, 1.6, true);

    /* 땀 흘리며 힘쓰기 */
    rk.classList.add('rkc-sweating');
    if (!seq.frown && p > 0.01) {
      seq.frown = true;
      try { if (window.rkLip677 && window.rkLip677.expr) window.rkLip677.expr('frown', 2300); } catch (e0) {}
    }
    /* 한참 끌다가 — 뒤로 뿡~ (귀여운 뭉게구름) */
    if (!seq.fart && p >= 0.5) {
      seq.fart = true;
      rk.classList.add('rkc-farting');
      seq.fartUntil = tm + 1750;
      playFart();
    }
    /* 그 직후 — 민망해서 얼굴이 발그레 빨개진다 */
    if (!seq.blush && p >= 0.66) {
      seq.blush = true;
      try { if (window.rkLip677 && window.rkLip677.expr) window.rkLip677.expr('blush', 5400); } catch (e1) {}
    }
  }

  function runUnhook(st, p, rkBox, laneW, laneH, signTop, sw, sh, gap, tip, wd) {
    var rk = D.rk;
    /* 프레임이 잠깐 멈춰(탭 전환 등) 견인 중 단계를 건너뛰었어도 연출 순서는 끝까지 나오게 */
    if (!seq.frown) {
      seq.frown = true;
      try { if (window.rkLip677 && window.rkLip677.expr) window.rkLip677.expr('frown', 1500); } catch (eF) {}
    }
    if (!seq.fart) {
      seq.fart = true;
      rk.classList.add('rkc-farting');
      seq.fartUntil = now() + 1750;
      playFart();
    }
    if (!seq.blush) {
      seq.blush = true;
      try { if (window.rkLip677 && window.rkLip677.expr) window.rkLip677.expr('blush', 4800); } catch (eB) {}
    }
    var towLeft = st.towTo === 'left';
    var sx = towLeft ? (rkBox.l + rkBox.w + gap) : (rkBox.l - gap - sw);
    sx = clamp(sx, 3, Math.max(3, laneW - sw - 3));
    var fade = 1 - clamp((p - 0.08) / 0.5, 0, 1);
    setSign(sx, signTop, 0, 0.82 + 0.18 * fade, fade, fade > 0.6);

    var tx = sx + sw / 2, ty = signTop - 2;
    var e = 1 - clamp(p / 0.62, 0, 1);
    if (e > 0.01) {
      var hp = arcPoint(tip, tx, ty, ease(e), wd ? 22 : 8, laneW);
      setHook(hp.x, hp.y, lerp(-26, 0, ease(e)), true);
      setCable(tip.x, tip.y, hp.x, hp.y, lerp(2, 7, 1 - e), true);
    } else {
      setHook(tip.x, tip.y, 0, false);
      setCable(tip.x, tip.y, tip.x, tip.y, 0, false);
    }
    if (p > 0.2) rk.classList.remove('rkc-sweating');
  }

  function endSeq() {
    seq.on = false; seq.latched = false; seq.fart = false; seq.blush = false; seq.frown = false;
    seq.fartUntil = 0; seq.strainAt = 0;
    if (D.ring) D.ring.classList.remove('lock');
    hideTow();
  }

  /* ══ ④ 회의 모드 상태 맞추기 (버튼 · 표지판 · 말풍선 · 살금살금) ════════ */
  function syncMeet(force) {
    var on = meetOn();
    if (!force && meetPrev === on) return;
    if (on && meetPrev === false) stopSounds();
    meetPrev = on;
    var g = D.gate; if (!g) return;
    g.classList.toggle('rkc-meet-on', on);
    g.classList.toggle('rkc-sneak', on);
    if (D.sign) {
      /* 표지판 글씨는 항상 «회의 모드» — 켜짐은 분홍 팔레트(data-meet)로만 구분(폭이 변하면 뒤 여유가 모자란다) */
      D.sign.setAttribute('data-meet', on ? '1' : '0');
    }
    if (D.shh) D.shh.hidden = !on;
    /* 진짜 [회의 모드] 단추(#gt-meet)와 v688 단추(#rkd-meet)를 같은 상태로 */
    var gm = $('gt-meet');
    if (gm) {
      gm.setAttribute('aria-pressed', on ? 'true' : 'false');
      gm.setAttribute('data-on', on ? '1' : '0');
      var t = gm.querySelector('.gt-meet-tx');
      if (t) t.textContent = on ? '회의 모드 ON' : '회의 모드';
    }
    var gd = $('rkd-meet');
    if (gd) {
      gd.setAttribute('aria-pressed', on ? 'true' : 'false');
      var t2 = gd.querySelector('span');
      if (t2) t2.textContent = on ? '회의 모드 켜짐' : '회의 모드';
    }
    if (on) nextShh = 0;
  }

  function positionShh(rkBox, laneW) {
    var shh = D.shh; if (!shh || shh.hidden) return;
    var bw = shh.offsetWidth || 110;
    var x = clamp(rkBox.l + rkBox.w / 2 - bw / 2, 3, Math.max(3, laneW - bw - 3));
    shh.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
  }

  /* ══ ⑤ 프레임 ════════════════════════════════════════════════════════════ */
  var lastPhase = '';
  function frame() {
    requestAnimationFrame(frame);
    if (window.__rkcHold) return;           /* 검증용 일시정지 */
    try {
      if (!inject()) return;
      var st = window.rkDrive688 && window.rkDrive688.state ? window.rkDrive688.state() : null;
      if (!st) return;
      var g = D.gate, lane = D.lane, rk = D.rk;
      syncMeet(false);

      var lr = lane.getBoundingClientRect();
      var rr = rk.getBoundingClientRect();
      if (!lr.width || !rr.width) return;
      var laneW = lr.width, laneH = lr.height;
      var rkBox = { l: rr.left - lr.left, t: rr.top - lr.top, w: rr.width, h: rr.height };
      var tip = tipPoint(lr, rkBox);
      var wd = wide();
      var sw = D.sign.offsetWidth || (wd ? 74 : 58);
      var sh = D.sign.offsetHeight || (wd ? 24 : 20);
      var gap = wd ? 10 : 7;
      var signTop = laneH - (wd ? 11 : 5) - sh;

      var phase = st.phase;
      /* v691 — 급정차(브레이크등) · 출발·주행 방향 깜빡이 */
      try {
        g.classList.toggle('rkc-braking', phase === 'brake');
        var turnEarly = (phase === 'drive' || phase === 'hitch') && ((st.prog || 0) * (st.dur || 0) < 1300);
        g.classList.toggle('rkc-turn-l', turnEarly && (st.dir || 0) < 0);
        g.classList.toggle('rkc-turn-r', turnEarly && (st.dir || 0) > 0);
      } catch (eBT) {}
      var inSeq = (phase === 'hitch' || phase === 'tow' || phase === 'unhitch');
      var attr = phase === 'hitch' ? 'hitch' : phase === 'tow' ? 'tow' : phase === 'unhitch' ? 'unhook' : 'idle';
      if (g.getAttribute('data-rkc') !== attr) g.setAttribute('data-rkc', attr);

      /* v768 — 대문이 다른 창에 덮히면(메신저·숏폼·서랍 등) 소리를 곧바로 걷는다 */
      var fr = gateFront();
      if (wasFront && !fr) stopSounds();
      wasFront = fr;
      if (!fr && inSeq) { if (wasFront) {} }
      if (!inSeq) {
        if (seq.on) endSeq();
        else hideTow();
      } else {
        if (!seq.on) { seq.on = true; seq.latched = false; seq.fart = false; seq.blush = false; seq.frown = false; seq.fartUntil = 0; seq.strainAt = 0; }
        var p = st.prog || 0;
        if (phase === 'hitch') runHitch(st, p, rkBox, laneW, laneH, signTop, sw, sh, gap, tip, wd);
        else if (phase === 'tow') runTow(st, p, rkBox, laneW, laneH, signTop, sw, sh, gap, tip, wd);
        else runUnhook(st, p, rkBox, laneW, laneH, signTop, sw, sh, gap, tip, wd);
        if (phase === 'tow' && canPlay() && now() > seq.strainAt) {
          seq.strainAt = now() + 1500;
          playStrain();
        }
      }
      if (seq.lockT && now() > seq.lockT) { seq.lockT = 0; if (D.ring) D.ring.classList.remove('lock'); }
      if (seq.fartUntil && now() > seq.fartUntil) { seq.fartUntil = 0; rk.classList.remove('rkc-farting'); }

      /* 회의 모드 — 말풍선 «쉿~ 조용히! (회의 모드)» + 입에 손 제스처 */
      if (meetOn()) {
        positionShh(rkBox, laneW);
        var tn = now();
        var ggest = '';
        try { ggest = (window.rkLive && window.rkLive.state) ? (window.rkLive.state().gest || '') : ''; } catch (eG) {}
        if (gateVisible() && (tn > nextShh || (ggest !== 'breath' && tn - lastShhAt > 320))) {
          lastShhAt = tn; nextShh = tn + 2350;
          try { if (window.rkLive && window.rkLive.play) window.rkLive.play('breath', 2700); } catch (e2) {}
        }
      }
      lastPhase = phase;
    } catch (e) { try { window.__rkcErr = String(e); } catch (e0) {} }
  }

  /* ══ ⑥ 바깥 손잡이(검증) ══════════════════════════════════════════════════ */
  window.rkCrane690 = {
    hold: function (on) { window.__rkcHold = !!on; return !!on; },
    state: function () {
      var sign = D.sign ? D.sign.getBoundingClientRect() : null;
      var hook = D.hook ? D.hook.getBoundingClientRect() : null;
      var lane = D.lane ? D.lane.getBoundingClientRect() : null;
      var rel = function (b) {
        if (!b || !lane) return null;
        return { x: Math.round((b.x - lane.x) * 10) / 10, y: Math.round((b.y - lane.y) * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10 };
      };
      return {
        seq: seq.on, latched: seq.latched, fart: seq.fart, blush: seq.blush, frown: seq.frown,
        phase: (D.gate && D.gate.getAttribute('data-rkc')) || 'idle',
        sign: rel(sign), signLive: !!(D.sign && D.sign.classList.contains('live')),
        signOpacity: D.sign ? +(D.sign.style.opacity || 0) : 0,
        hook: rel(hook), hookOn: !!(D.hook && D.hook.classList.contains('on')),
        shh: !!(D.shh && !D.shh.hidden),
        sneaking: !!(D.gate && D.gate.classList.contains('rkc-sneak')),
        meet: meetOn(),
        audio: { armed: ACT.on, ctx: !!A.ctx, log: A.log.slice(-12) }
      };
    }
  };

  requestAnimationFrame(frame);
})();
