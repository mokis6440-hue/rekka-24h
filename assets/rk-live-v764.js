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
     ① 창 열림 사운드 (Web Audio) — v768
        사장님 제보 "음성 혼이 있고" · "에어혼소리남":
        v764 가 넣었던 «끊임없는 3화음 패드(테마음)» 를 완전히 걷어냈다.
        (패드가 화면을 열 때마다 계속 울려 레키 음성·마이크·노래방 소리와 섞였다)
        → 지금은 «창이 새로 열릴 때 아주 짧은 유리 톡 한 번» 뿐.
        · 레키 말하기·마이크·노래방·실시간 통화·TTS 중에는 절대 울리지 않는다
        · 음소거면 울리지 않는다 · 첫 손길 전에는 AudioContext 를 만들지 않는다
        · 첫 화면 스캔(부팅) 때는 울리지 않는다
     ══════════════════════════════════════════════════════════════════ */
  var A = { ctx: null, master: null, muted: false, unlocked: false, last: 0 };

  /* 지금 레키 음성·마이크·노래방·TTS 가 소리를 쓰고 있나 */
  function voiceActive() {
    try {
      if (document.body.classList.contains('rk-karaoke')) return true;
      var vs = el('rk-vs');
      if (vs && !vs.hidden) {
        var st = vs.getAttribute('data-st') || '';
        if (st === 'answer' || st === 'speak' || st === 'hear' || st === 'think' || st === 'listen') return true;
        if (vs.getAttribute('data-mic') === '1') return true;
      }
      var rt = global.RekkiRealtime && global.RekkiRealtime.state ? global.RekkiRealtime.state() : null;
      if (rt && rt.on) return true;
      if (global.speechSynthesis && (global.speechSynthesis.speaking || global.speechSynthesis.pending)) return true;
      var ms = el('rkmsg');
      if (ms && !ms.hidden) { var rec = el('rkmg-rec'); if (rec && !rec.hidden) return true; }
    } catch (e) {}
    return false;
  }

  function ac() {
    if (!A.unlocked) return null;                 /* 첫 손길 전에는 만들지 않는다 */
    if (A.ctx) {
      if (A.ctx.state === 'suspended') { try { A.ctx.resume(); } catch (e0) {} }
      return A.ctx;
    }
    var C = global.AudioContext || global.webkitAudioContext;
    if (!C) return null;
    try { A.ctx = new C(); } catch (e) { return null; }
    A.master = A.ctx.createGain();
    A.master.gain.value = A.muted ? 0 : 0.5;
    A.master.connect(A.ctx.destination);
    return A.ctx;
  }
  function unlock() {
    A.unlocked = true;
  }

  /* 창이 열릴 때 «짧고 깨끗한 유리 톡» — 두 음, 0.15초 안에 끝난다 (울림·잔향 0) */
  function chime(kind) {
    if (A.muted || voiceActive()) return;
    var now = Date.now();
    if (now - A.last < 900) return;               /* 연달아 열려도 겹쳐 울리지 않게 */
    var c = ac();
    if (!c) return;
    A.last = now;
    var t0 = c.currentTime + 0.008;
    var base = kind === 'big' ? 1174.66 : 1396.91;
    [[base, 0], [base * 1.5, 0.028]].forEach(function (p, i) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(p[0], t0 + p[1]);
      g.gain.setValueAtTime(0.0001, t0 + p[1]);
      g.gain.linearRampToValueAtTime(0.04 / (i + 1), t0 + p[1] + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + p[1] + 0.12);
      o.connect(g); g.connect(A.master);
      o.start(t0 + p[1]); o.stop(t0 + p[1] + 0.14);
    });
  }

  function watchVoice() {
    /* 음소거 단추와 100% 연동 */
    var applyMute = function (m) {
      A.muted = !!m;
      try { document.body.classList.toggle('rk3-muted', A.muted); } catch (e) {}
      if (A.ctx && A.master) {
        try { A.master.gain.value = A.muted ? 0 : 0.5; } catch (e) {}
      }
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
  var QUIET = /^(rk-vs|rkyo|rkmsg|rks|rkla-folder|rkla-panel|rkla-stylesheet)$/;
  function watchWindows() {
    var first = true;                              /* 첫 스캔(부팅)에는 절대 울리지 않는다 */
    var scan = function () {
      var list;
      try { list = D.querySelectorAll(SEL); } catch (e) { return; }
      for (var i = 0; i < list.length; i++) {
        var e = list[i], id = e.id || ('x' + i);
        var v = visible(e);
        if (v && !OPEN[id]) {
          OPEN[id] = 1;
          /* 레키 음성·마이크·노래방·메신저·숏폼·대화방은 차임도 없다 — 음성과 섞이지 않게 */
          if (!first && !QUIET.test(id)) chime(e.getBoundingClientRect().height > 420 ? 'big' : 'small');
        } else if (!v && OPEN[id]) {
          delete OPEN[id];
        }
      }
    };
    try {
      new MutationObserver(function () { scan(); }).observe(D.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    } catch (e) {}
    setInterval(scan, 900);
    scan();
    first = false;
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
      if (TOOL.test(s)) { /* 도구 창은 차임 없음 — 음성·마이크와 겹치지 않게 */ }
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
    /* 첫 손길에 오디오를 깨운다(브라우저 정책) — 이때까지 AudioContext 를 만들지 않는다 */
    on(D, 'pointerdown', function () { unlock(); }, { capture: true, passive: true });
    on(D, 'touchstart', function () { unlock(); }, { capture: true, passive: true });
  }

  global.RK3UI = {
    version: V,
    chime: chime,
    ambience: function () { /* v768 — 패드(테마음) 없음 */ },
    mute: function (m) { if (global.rk3SetMuted) global.rk3SetMuted(m); },
    state: function () { return { muted: A.muted, duck: false, amb: '', mode: (el('rk-vs') || {}).getAttribute ? el('rk-vs').getAttribute('data-rk3mode') : '' }; }
  };

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
