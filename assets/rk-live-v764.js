/*! rk-live-v764.js — 앱 전체 3D 입체감 + 투명 유리창 + 창 열림 사운드 (v764)
 *  사장님 지시(2026-12-17 10:06~10:35):
 *   ① 앱 안의 모든 메뉴·창·카드·단추에 깊은 원근 그림자·유리 베젤·상단 하이라이트·누름 틸트
 *   ② 창이 열릴 때 유리 효과음 + 화면에 맞는 은은한 테마음(레키 음성·마이크·노래방이면 자동으로 줄임)
 *   ③ 상단 [실시간 모드] 글씨가 음소거 단추와 겹치지 않게
 *   ④ 1:1 대화방 = 레키 전용 풀스크린(일상 대화는 레키 혼자 독점, 도구는 투명 유리 오버레이)
 *   ⑤ 스크롤 3D 진입 · 부채꼴 독 스냅 · 레키 TV 카드 검정 배경 제거
 *   ⑥ 멀티 모니터 고무줄 터치 · 01·02 카드 제목 · 화살표/01 배지 분리
 */
(function (global) {
  'use strict';
  var V = '764';
  var D = document;

  function el(id) { try { return D.getElementById(id); } catch (e) { return null; } }
  function on(t, ev, fn, opt) { if (t) { try { t.addEventListener(ev, fn, opt || false); } catch (e) {} } }

  /* ══════════════════════════════════════════════════════════════════
     ① 창 열림 사운드 + 은은한 테마음 (Web Audio)
     ══════════════════════════════════════════════════════════════════ */
  var A = { ctx: null, master: null, amb: null, ambKind: '', muted: false, busy: false, duck: 0 };
  var AMB = {
    /* 화면 성격별 테마음 — 낮은 음량의 3화음 패드 + 아주 느린 흔들림 */
    chat: [261.63, 329.63, 392.00],
    map: [220.00, 277.18, 329.63],
    cctv: [196.00, 246.94, 293.66],
    calc: [246.94, 311.13, 369.99],
    karaoke: [293.66, 369.99, 440.00],
    shop: [233.08, 293.66, 349.23],
    admin: [174.61, 220.00, 261.63],
    default: [246.94, 329.63, 392.00]
  };

  function ac() {
    if (A.ctx) return A.ctx;
    var C = global.AudioContext || global.webkitAudioContext;
    if (!C) return null;
    try { A.ctx = new C(); } catch (e) { return null; }
    A.master = A.ctx.createGain();
    A.master.gain.value = A.muted ? 0 : 0.5;
    A.master.connect(A.ctx.destination);
    return A.ctx;
  }
  function unlock() {
    var c = ac();
    if (c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
  }

  /* 유리/모니터가 '팅' 하고 열리는 소리 */
  function chime(kind) {
    var c = ac();
    if (!c || A.muted) return;
    unlock();
    var t0 = c.currentTime + 0.01;
    var base = kind === 'big' ? 523.25 : 659.25;
    [[base, 0], [base * 1.5, 0.055], [base * 2, 0.11]].forEach(function (p, i) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(p[0], t0 + p[1]);
      g.gain.setValueAtTime(0, t0 + p[1]);
      g.gain.linearRampToValueAtTime(0.16 / (i + 1), t0 + p[1] + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + p[1] + 0.42);
      o.connect(g); g.connect(A.master);
      o.start(t0 + p[1]); o.stop(t0 + p[1] + 0.46);
    });
    /* 유리 표면을 스치는 짧은 노이즈 */
    try {
      var n = c.createBufferSource(), len = Math.floor(c.sampleRate * 0.18);
      var buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      n.buffer = buf;
      var hp = c.createBiquadFilter(), ng = c.createGain();
      hp.type = 'highpass'; hp.frequency.value = 2600;
      ng.gain.value = 0.055;
      n.connect(hp); hp.connect(ng); ng.connect(A.master);
      n.start(t0);
    } catch (e0) {}
  }

  function ambStop(fade) {
    if (!A.amb || !A.ctx) return;
    var a = A.amb, c = A.ctx;
    try {
      a.gain.gain.cancelScheduledValues(c.currentTime);
      a.gain.gain.setValueAtTime(a.gain.gain.value, c.currentTime);
      a.gain.gain.linearRampToValueAtTime(0.0001, c.currentTime + (fade || 0.6));
      a.oscs.forEach(function (o) { try { o.stop(c.currentTime + (fade || 0.6) + 0.05); } catch (e) {} });
    } catch (e) {}
    A.amb = null; A.ambKind = '';
  }

  function ambStart(kind) {
    var c = ac();
    if (!c || A.muted) return;
    if (A.ambKind === kind) return;
    unlock();
    ambStop(0.5);
    var notes = AMB[kind] || AMB.default;
    var g = c.createGain();
    g.gain.value = 0.0001;
    var lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1150; lp.Q.value = 0.4;
    g.connect(lp); lp.connect(A.master);
    var oscs = [];
    notes.forEach(function (f, i) {
      var o = c.createOscillator(), og = c.createGain();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = f;
      og.gain.value = i === 0 ? 0.5 : 0.22;
      o.connect(og); og.connect(g);
      /* 아주 느린 숨결 */
      var lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = 0.06 + i * 0.017; lg.gain.value = f * 0.0022;
      lfo.connect(lg); lg.connect(o.frequency);
      o.start(); lfo.start();
      oscs.push(o); oscs.push(lfo);
    });
    A.amb = { gain: g, oscs: oscs, base: 0.028 };
    g.gain.linearRampToValueAtTime(A.duck ? 0.004 : 0.028, c.currentTime + 1.4);
    A.ambKind = kind;
  }

  /* 레키가 말하거나 마이크·노래방이 켜지면 배경음을 줄인다 */
  function setDuck(on) {
    on = !!on;
    if (A.duck === on) return;
    A.duck = on;
    if (!A.amb || !A.ctx) return;
    var c = A.ctx;
    try {
      A.amb.gain.gain.cancelScheduledValues(c.currentTime);
      A.amb.gain.gain.setValueAtTime(A.amb.gain.gain.value, c.currentTime);
      A.amb.gain.gain.linearRampToValueAtTime(on ? 0.004 : 0.028, c.currentTime + 0.5);
    } catch (e) {}
  }
  function watchVoice() {
    var reason = function () {
      try {
        var vs = el('rk-vs');
        var st = vs ? (vs.getAttribute('data-st') || '') : '';
        if (document.body.classList.contains('rk-karaoke')) return true;
        if (st === 'answer' || st === 'hear' || st === 'think') return true;
        if (vs && !vs.hidden && vs.getAttribute('data-mic') === '1') return true;
        var rt = global.RekkiRealtime && global.RekkiRealtime.state ? global.RekkiRealtime.state() : null;
        if (rt && rt.on) return true;
        if (global.speechSynthesis && global.speechSynthesis.speaking) return true;
      } catch (e) {}
      return false;
    };
    var tick = function () { try { setDuck(reason()); } catch (e) {} };
    setInterval(tick, 500);
    /* 음소거 단추와 100% 연동 */
    var applyMute = function (m) {
      A.muted = !!m;
      try { document.body.classList.toggle('rk3-muted', A.muted); } catch (e) {}
      if (A.ctx && A.master) {
        try { A.master.gain.value = A.muted ? 0 : 0.5; } catch (e) {}
      }
      if (A.muted) ambStop(0.2);
    };
    global.rk3SetMuted = applyMute;
    ['rkSetVoiceMute', 'rkApplyVoiceMute', 'rkTvMute', 'rkAudioKill'].forEach(function (n) {
      var f = global[n];
      if (typeof f !== 'function' || f.__rk3) return;
      var w = function () {
        var r = f.apply(this, arguments);
        try { applyMute(/mute|Kill/.test(n) ? true : null); } catch (e) {}
        return r;
      };
      w.__rk3 = 1; global[n] = w;
    });
    /* 어떤 '음소거/소리 끄기' 단추를 눌러도 함께 꺼진다 */
    on(D, 'click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button,[role="button"],a') : null;
      if (!t) return;
      var lb = (t.getAttribute('aria-label') || '') + ' ' + (t.textContent || '') + ' ' + (t.id || '') + ' ' + (t.className || '');
      if (/음소거|소리\s*끄기|소리\s*켜기|음성\s*끄기|mute/i.test(lb)) {
        setTimeout(function () {
          var st = (t.getAttribute('aria-pressed') === 'true') || /켜기/.test(t.textContent || '');
          applyMute(st);
        }, 80);
      }
    }, true);
  }

  /* ══════════════════════════════════════════════════════════════════
     ② 창 열림/닫힘 감지 — 모든 창(예외 없이)
     ══════════════════════════════════════════════════════════════════ */
  var KIND = [
    [/cctv|카메라|cam/i, 'cctv'],
    [/map|지도|위치|loc/i, 'map'],
    [/calc|요금|견적|stdform|doc/i, 'calc'],
    [/karaoke|노래/i, 'karaoke'],
    [/shop|주유|주차|생활|life|편의/i, 'shop'],
    [/admin|관리|settle|정산/i, 'admin'],
    [/msg|messenger|메신저|shorts|숏폼|tv|radio/i, 'chat'],
    [/rk-vs|vs-/i, 'chat']
  ];
  function kindOf(e) {
    var s = (e.id || '') + ' ' + (e.className || '');
    for (var i = 0; i < KIND.length; i++) if (KIND[i][0].test(s)) return KIND[i][1];
    return 'default';
  }
  var OPEN = {};
  function visible(e) {
    if (!e || e.hidden) return false;
    try {
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = e.getBoundingClientRect();
      return r.width > 40 && r.height > 40;
    } catch (e0) { return false; }
  }
  var SEL = '[role="dialog"],[aria-modal="true"],.sheet,.rk-sheet,#rk-apps,#rkm,#rk-duo,#rk-nc,#rk-ol,' +
           '#cctv-sheet,#vision-sheet,#guide-sheet,#admin-sheet,#radio-sheet,#ad-sheet,#install-sheet,' +
           '#cam-sheet,#fold-view,#rkla-panel,#rkla-folder,#rkla-stylesheet,#rk-crop,#rk-settle,' +
           '#rkyo,#rkss,#rkms,#rklf,#rk-docpick,#rk-now-sheet';
  function watchWindows() {
    var scan = function () {
      var list;
      try { list = D.querySelectorAll(SEL); } catch (e) { return; }
      for (var i = 0; i < list.length; i++) {
        var e = list[i], id = e.id || ('x' + i);
        var v = visible(e);
        if (v && !OPEN[id]) { OPEN[id] = 1; chime(e.getBoundingClientRect().height > 420 ? 'big' : 'small'); ambStart(kindOf(e)); }
        else if (!v && OPEN[id]) {
          delete OPEN[id];
          /* 남은 창이 없으면 테마음도 멈춘다 */
          setTimeout(function () {
            var any = false;
            var l2 = D.querySelectorAll(SEL);
            for (var k = 0; k < l2.length; k++) if (visible(l2[k])) { any = true; break; }
            if (!any) ambStop(0.7);
          }, 120);
        }
      }
    };
    try {
      new MutationObserver(function () { scan(); }).observe(D.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    } catch (e) {}
    setInterval(scan, 900);
    scan();
  }

  /* ══════════════════════════════════════════════════════════════════
     ③ 누르는 3D 틸트 — 모든 카드·단추에 (포인터 위치를 따라 부드럽게 기울임)
     ══════════════════════════════════════════════════════════════════ */
  var TILT = '.rkla-glass,.gt-ch,.rkla-tv-main,.rkla-fanitem,.rkla-scard,.rk3tilt,[data-3dtilt],' +
             '#rk-vs .bub,#rk-gate .gt-rk-box,.rkla-hero,.vs-tv,.bub.ai,.bub.me';
  function watchTilt() {
    on(D, 'pointerdown', function (e) {
      var t = e.target && e.target.closest ? e.target.closest(TILT) : null;
      if (!t) return;
      var r = t.getBoundingClientRect();
      var px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      var py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      try {
        t.style.setProperty('--rk3t-x', (-py * 7).toFixed(2) + 'deg');
        t.style.setProperty('--rk3t-y', (px * 9).toFixed(2) + 'deg');
        t.classList.add('rk3-press');
      } catch (e0) {}
    }, { passive: true });
    var clear = function (e) {
      var t = e.target && e.target.closest ? e.target.closest(TILT) : null;
      if (!t) return;
      try { t.classList.remove('rk3-press'); t.style.removeProperty('--rk3t-x'); t.style.removeProperty('--rk3t-y'); } catch (e1) {}
    };
    on(D, 'pointerup', clear, true);
    on(D, 'pointercancel', clear, true);
    on(D, 'pointerleave', clear, true);
  }

  /* ══════════════════════════════════════════════════════════════════
     ④ 상단 [실시간 모드] 글씨 겹침 — 좁은 폰에서는 '실시간'만
     ══════════════════════════════════════════════════════════════════ */
  function fitTopBar() {
    var b = el('rk-rt-toggle');
    if (!b) return;
    var tx = el('rk-rt-toggle-tx');
    if (!tx) return;
    var narrow = global.innerWidth < 430;
    var want = narrow ? '실시간' : '실시간 모드';
    if (tx.textContent !== want) tx.textContent = want;
    b.style.maxWidth = narrow ? '78px' : '';
  }

  /* ══════════════════════════════════════════════════════════════════
     ⑤ 1:1 대화방 — 레키 전용 풀스크린 / 일상 대화는 레키 혼자 독점
     ══════════════════════════════════════════════════════════════════ */
  var TOOL = /(지도|map|cctv|카메라|요금|계산|주유|주차|서류|세금|견적|뉴스|유튜브|search|검색|tv|문서|위치)/i;

  function dailyMode() {
    var vs = el('rk-vs');
    if (!vs) return;
    /* 도구 창이 하나라도 떠 있으면 daily 아님 */
    var anyTool = false;
    var cells = vs.querySelectorAll('#vs-wall .vs-tv');
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (c.getAttribute('data-app') === 'main') continue;
      if (visible(c)) { anyTool = true; break; }
    }
    var overlays = vs.querySelectorAll('.vs-tool,.rk-vs-tool,#vs-ans .rk-map-card,.vs-mapcard');
    for (var j = 0; j < overlays.length; j++) if (visible(overlays[j])) { anyTool = true; break; }
    var mode = anyTool ? 'tool' : 'daily';
    if (vs.getAttribute('data-rk3mode') !== mode) vs.setAttribute('data-rk3mode', mode);
    try { D.body.classList.toggle('rkvs-daily', mode === 'daily'); } catch (e) {}
  }

  function watchRoom() {
    var vs = el('rk-vs');
    if (!vs) return;
    try {
      new MutationObserver(function () { dailyMode(); }).observe(vs, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-st', 'data-rk3mode'] });
    } catch (e) {}
    setInterval(dailyMode, 700);
    /* 대화방을 열면 문이 열리는 소리 */
    ['rkVsOpen', 'openVoice'].forEach(function (n) {
      var f = global[n];
      if (typeof f !== 'function' || f.__rk3) return;
      var w = function () {
        var r = f.apply(this, arguments);
        try { chime('big'); ambStart('chat'); } catch (e) {}
        setTimeout(function () { try { dailyMode(); } catch (e) {} }, 900);
        return r;
      };
      w.__rk3 = 1; global[n] = w;
    });
    /* 대화방에서 도구가 열리고 닫히면 그 순간 소리 */
    on(vs, 'click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-vsopen],a,button') : null;
      if (!t) return;
      var s = (t.getAttribute('data-vsopen') || '') + ' ' + (t.getAttribute('aria-label') || '') + ' ' + (t.textContent || '');
      if (TOOL.test(s)) { chime('small'); ambStart('map'); }
    }, true);
  }

  /* ══════════════════════════════════════════════════════════════════
     ⑥ 대문 — 스크롤 3D 진입 · 부채꼴 독 스냅 · 레키 TV 카드 투명 영상
     ══════════════════════════════════════════════════════════════════ */
  function watchScroll3D() {
    var host = el('rkla');
    if (!host) return;
    var items = function () { return host.querySelectorAll('.rkla-glass,.rkla-tv,.rkla-home-wrap,.rkla-strip,.rkla-fanwrap,.rkla-hero'); };
    var io = null;
    try {
      io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (en.isIntersecting) en.target.classList.add('rk3-in');
          else en.target.classList.remove('rk3-in');
        });
      }, { rootMargin: '-8% 0px -12% 0px', threshold: 0.06 });
    } catch (e) {}
    var bind = function () { var l = items(); for (var i = 0; i < l.length; i++) { if (l[i].__rk3io) continue; l[i].__rk3io = 1; if (io) io.observe(l[i]); } };
    bind(); setInterval(bind, 1200);
    /* 대문 컨테이너 자체 스크롤에서도 은은한 원근 기울기 */
    on(host, 'scroll', function () {
      var y = host.scrollTop || 0;
      host.style.setProperty('--rk3-sy', (y % 700) + 'px');
    }, { passive: true });
  }

  function tvCard() {
    var v = D.querySelector('.rkla-tv-main video');
    if (!v || v.__rk3) return;
    v.__rk3 = 1;
    /* 검정 사각 배경이 있는 mp4 대신 투명 3D 루프를 쓴다 */
    try {
      if (global.RK3D && global.RK3D.state && global.RK3D.state().alpha === false) return;
      v.setAttribute('src', 'assets/rekki-3d-idle-listen.webm?v=' + V);
      v.removeAttribute('poster');
      v.load();
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function fanSnap() {
    var fan = el('rkla-fan');
    if (!fan) return;
    var X = { on: 0, x0: 0, y0: 0, dx: 0 };
    on(fan, 'pointerdown', function (e) { X.on = 1; X.x0 = e.clientX; X.y0 = e.clientY; X.dx = 0; }, { passive: true });
    on(fan, 'pointermove', function (e) { if (!X.on) return; X.dx = e.clientX - X.x0; }, { passive: true });
    var end = function () {
      if (!X.on) return;
      X.on = 0;
      if (Math.abs(X.dx) < 34) return;
      var b = X.dx < 0 ? D.querySelector('#rkla-fanfoot button[data-fan="next"], #rkla-fanfoot .rkla-fannext') : D.querySelector('#rkla-fanfoot button[data-fan="prev"], #rkla-fanfoot .rkla-fanprev');
      if (!b) {
        var bs = D.querySelectorAll('#rkla-fanfoot button');
        b = bs.length ? bs[X.dx < 0 ? 1 : 0] : null;
      }
      if (b) { try { b.click(); } catch (e) {} }
      chime('small');
    };
    on(fan, 'pointerup', end, true);
    on(fan, 'pointercancel', end, true);
  }

  /* ══════════════════════════════════════════════════════════════════
     ⑦ 멀티 모니터 고무줄(높이 조절) 터치 복구
     ══════════════════════════════════════════════════════════════════ */
  function gripTouch() {
    var ids = ['rkmv-gA', 'rkmv-gB', 'rkmv-gV'];
    ids.forEach(function (id) {
      var g = el(id);
      if (!g || g.__rk3t) return;
      g.__rk3t = 1;
      g.style.touchAction = 'none';
      g.style.pointerEvents = 'auto';
      var st = { on: 0, y0: 0, x0: 0, top0: 0 };
      var top = function () { var gd = el('rk-gate'); var t = gd ? gd.querySelector('.gt-top') : null; return t ? t.getBoundingClientRect().height : 0; };
      var moveTo = function (px) {
        try {
          if (global.rkMV723 && typeof global.rkMV723.setTop === 'function') { global.rkMV723.setTop(px); return; }
        } catch (e) {}
        var gd = el('rk-gate'); var t = gd ? gd.querySelector('.gt-top') : null;
        if (t) { t.style.height = Math.max(96, px) + 'px'; t.style.flex = '0 0 auto'; }
      };
      var down = function (e) {
        st.on = 1; st.y0 = e.clientY; st.x0 = e.clientX; st.top0 = top();
        try { g.setPointerCapture && g.setPointerCapture(e.pointerId); } catch (e0) {}
        g.classList.add('rk3-drag');
        try { e.preventDefault(); } catch (e1) {}
      };
      var move = function (e) {
        if (!st.on) return;
        var d = e.clientY - st.y0;
        if (Math.abs(d) < 3) return;
        moveTo(st.top0 + d);
        try { e.preventDefault(); } catch (e1) {}
      };
      var up = function () {
        if (!st.on) return;
        st.on = 0; g.classList.remove('rk3-drag');
        try { chime('small'); } catch (e) {}
      };
      on(g, 'pointerdown', down);
      on(g, 'pointermove', move, { passive: false });
      on(g, 'pointerup', up, true);
      on(g, 'pointercancel', up, true);
      /* 안드로이드 크롬 터치 폴백 */
      on(g, 'touchstart', function (e) {
        var t0 = e.touches && e.touches[0]; if (!t0) return;
        st.on = 1; st.y0 = t0.clientY; st.top0 = top();
        g.classList.add('rk3-drag');
      }, { passive: true });
      on(g, 'touchmove', function (e) {
        if (!st.on) return;
        var t0 = e.touches && e.touches[0]; if (!t0) return;
        moveTo(st.top0 + (t0.clientY - st.y0));
        if (e.cancelable) { try { e.preventDefault(); } catch (e1) {} }
      }, { passive: false });
      on(g, 'touchend', up, { passive: true });
    });
  }

  /* ══════════════════════════════════════════════════════════════════
     ⑧ 부팅
     ══════════════════════════════════════════════════════════════════ */
  /* 레거시 모듈이 늦게 실려도 페이지 오류가 나지 않게(대화방 진입 때 helloStop 미정의) */
  function shield() {
    ['helloStop', 'helloStart', 'helloFit'].forEach(function (n) {
      if (typeof global[n] === 'function') return;
      global[n] = function () { try { clearTimeout(global.helloTimer); } catch (e) {} };
    });
  }

  function boot() {
    try { shield(); } catch (eS) {}
    try { watchVoice(); } catch (e0) {}
    try { watchWindows(); } catch (e1) {}
    try { watchTilt(); } catch (e2) {}
    try { watchRoom(); } catch (e3) {}
    try { watchScroll3D(); } catch (e4) {}
    try { fanSnap(); } catch (e5) {}
    try { fitTopBar(); } catch (e6) {}
    try { tvCard(); } catch (e7) {}
    on(global, 'resize', function () { try { fitTopBar(); } catch (e) {} });
    setInterval(function () { try { gripTouch(); } catch (e) {} }, 900);
    setInterval(function () { try { tvCard(); } catch (e) {} }, 2500);
    /* 첫 손길에 오디오를 깨운다(브라우저 정책) */
    on(D, 'pointerdown', function once() {
      unlock();
      D.removeEventListener('pointerdown', once, true);
    }, { capture: true, passive: true });
  }

  global.RK3UI = {
    version: V,
    chime: chime,
    ambience: function (k) { if (k) ambStart(k); else ambStop(0.4); },
    mute: function (m) { if (global.rk3SetMuted) global.rk3SetMuted(m); },
    state: function () { return { muted: A.muted, duck: A.duck, amb: A.ambKind, mode: (el('rk-vs') || {}).getAttribute ? el('rk-vs').getAttribute('data-rk3mode') : '' }; }
  };

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
