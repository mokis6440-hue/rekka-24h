/*! rk-v905-orb.js — 79번 «레키 전용 3D 팝아웃 드래그 구슬» (로컬 미리보기 전용 · v905 · 79b 시각 다듬기)
    목인수 님 지시(#227744 · #227875 · #227886 · #227894 · #227902 · #227916 · #227924 · 79b #228358 · #228347):
      · 공식 파란 앞머리 로봇 레키가 유리 원형 링 밖으로 3D 팝아웃(튀어나왔다 쏙 숨었다 다시)
      · 79b: 가짜 단색 앞머리 선(.rk-orb__hair) 완전 삭제 — 공식 3D 마스코트 자체 파란 앞머리만
      · 79b: 흰 링은 캐릭터 뒤 z 2 · 캐릭터 살짝 위로(--char-y) → 눈·눈썹·입을 링이 자르지 않는다
      · 79b: «렉카연대» = 로얄블루 알약 + 흰 볼드(맨 위 z 6)
      · 79b: 기본 자리 yf 0.42 + «≡ 전체»(#rk848CellAll) 정면 안전 클램프 → 기본 배치에서 그 버튼을 절대 가리지 않는다
      · 79b: 작업 연출 = 신규 공식 크레인 영웅 35_rollover_crane_lift_white 컷아웃 orb_crane.webp
      · 주황 경광등 반짝 + 대기 모션 순환(누워 쉬기 · 인사 · 윙크 · 생각 중 · 응원 · 물구나무 · 비보잉)
      · 원 테두리 잡고 물구나무/비보잉(14_handstand_wave · 16_handstand_bboy 컷아웃)
      · 드래그 관성 기울기 + 통통 튀는 스프링
      · 등 크레인 후크가 쓱 내려와 작업 배지를 들어 올린다 → window.__rkOrb.work(label, ms)
      · 손으로 아무 데나 끌고 다니기 · 손 떼면 좌/우 가장자리 자석 스냅 · localStorage 위치 기억
      · 1탭 = 기존 음성 화면(«말로 다 한다» #contBtn / #rk103Talk → __talk.setContinuous(true))
      · window.__rkOrb.openExternal('네이버' | '티맵' | '카카오맵' | '유튜브' | '전화 1599-4984')
      · window.addEventListener('rkorb:work', e => ... {detail:{label, ms}}) 훅도 받는다
    검증용: window.__rkOrb = { ver, state(), setState(k), states(), nextState(), startCycle(), stopCycle(),
              work(label, ms), stopWork(), peakPop(bool), openExternal(name), externalHref(name), openVoice(), resetPos() } */
(function () {
  'use strict';
  if (window.__rkOrb && window.__rkOrb.ver === '905') return;
  var VER = '905';
  var LS_KEY = 'rk905_orb_v1';
  var DEF_YF = 0.42;                 /* 79b — 기본 자리: 412×915 에서 «≡ 전체» 버튼 바로 위 우측 옆 안전 자리 */
  var BASE_IMG = 'assets/rekki-orb/';
  var BASE_VID = 'assets/rekki-mascot/';
  var Q = '?v=905b';
  var TEL = '1599-4984';
  var TEL_DIGITS = '15994984';

  var ST = {
    base:      { label: '기본',       img: BASE_IMG + 'orb_base.webp',      ms: 3600 },
    greet:     { label: '인사',       vid: BASE_VID + '01_wave_greet.webm', ms: 4200 },
    lounging:  { label: '누워 쉬기',   img: BASE_IMG + 'orb_lounging.webp',  ms: 3200 },
    wink:      { label: '윙크',       vid: BASE_VID + '10_wink.webm',       ms: 3200 },
    thinking:  { label: '생각 중',     img: BASE_IMG + 'orb_thinking.webp',  ms: 3200 },
    cheer:     { label: '응원',       vid: BASE_VID + '04_cheer_beacon.webm', ms: 3400 },
    handstand: { label: '물구나무',    img: BASE_IMG + 'orb_handstand.webp', ms: 3400 },
    bboy:      { label: '비보잉',      img: BASE_IMG + 'orb_bboy.webp',      ms: 3200 },
    /* 79b — 작업 연출 전용: 공식 35_rollover_crane_lift_white(크레인으로 전복 차량을 들어 올리는 영웅 컷) */
    crane:     { label: '크레인 작업', img: BASE_IMG + 'orb_crane.webp',     ms: 3600 }
  };
  var ORDER = ['base', 'greet', 'lounging', 'wink', 'thinking', 'cheer', 'handstand', 'bboy'];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }
  function isAndroid() {
    try { if (document.documentElement.classList.contains('rk-android')) return true; } catch (e0) {}
    return /Android/i.test(navigator.userAgent || '');
  }

  var el = null, img, vid, pop, toastEl, txEl, stageEl;
  var S = {
    built: false, state: 'base', prevState: 'base', auto: true, cycTim: 0, vt: 0, vfbTim: 0,
    side: 'right', yf: DEF_YF, def: true,
    drag: false, moved: false, pid: null, gx: 0, gy: 0, sx: 0, sy: 0, lx: 0, ly: 0, lt: 0, vx: 0, vy: 0,
    working: false, workLabel: '', workMs: 0, workFrom: 0, workTo: 0,
    peak: false, opens: 0, taps: 0, snaps: 0, lastOpen: null, lastTap: null, loads: 0,
    toastTim: 0
  };
  var POS = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, spring: false };
  var TILT = { a: 0, v: 0 };
  var RAF = 0, W = { tLift: 0, tRet: 0, tEnd: 0 };

  /* ── DOM ─────────────────────────────────────────────────────────── */
  function build() {
    if (S.built && el && el.parentNode) return true;
    if (!document.body && !document.documentElement) return false;
    el = id('rkOrb');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rkOrb'; el.className = 'rk-orb';
      el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', '레키 구슬 — 손으로 끌어 옮기고, 한 번 누르면 말로 다 한다');
      el.setAttribute('data-state', 'base'); el.setAttribute('data-side', 'right');
      el.innerHTML = ''
        + '<span class="rk-orb__halo" aria-hidden="true"></span>'
        + '<span class="rk-orb__disc" aria-hidden="true"></span>'
        + '<span class="rk-orb__ring" aria-hidden="true"></span>'
        + '<span class="rk-orb__flare" aria-hidden="true"></span>'
        + '<span class="rk-orb__sweep" aria-hidden="true"></span>'
        + '<span class="rk-orb__brand" aria-hidden="true">렉카연대</span>'
        + '<div class="rk-orb__stage" aria-hidden="true">'
        +   '<div class="rk-orb__pop">'
        +     '<div class="rk-orb__tilt">'
        +       '<div class="rk-orb__char">'
        +         '<img class="rk-orb__img" alt="" draggable="false">'
        +         '<video class="rk-orb__vid" muted loop playsinline autoplay preload="auto" disablepictureinpicture tabindex="-1"></video>'
        +         '<span class="rk-orb__wind" aria-hidden="true"><i></i><i></i><i></i></span>'
        +       '</div>'
        +     '</div>'
        +   '</div>'
        + '</div>'
        + '<div class="rk-orb__crane" aria-hidden="true">'
        +   '<i class="rk-orb-crane__boom"></i>'
        +   '<i class="rk-orb-crane__wheel"></i>'
        +   '<i class="rk-orb-crane__rope"></i>'
        +   '<i class="rk-orb-crane__hook"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
        +     '<path d="M12 1.6v7.2" fill="none" stroke="#5b6f8a" stroke-width="2.2" stroke-linecap="round"/>'
        +     '<path d="M11 8.2h2v3.1h-2z" fill="#7f93ad"/>'
        +     '<path d="M12 10.6c-2.9 0-5.2 2.3-5.2 5.2 0 2.9 2.3 5.2 5.2 5.2 2.2 0 4.1-1.4 4.9-3.4" fill="none" stroke="#f0b21a" stroke-width="2.8" stroke-linecap="round"/>'
        +   '</svg></i>'
        +   '<div class="rk-orb-crane__badge"><i class="rk-orb-crane__dot"></i><span class="rk-orb-crane__tx">작업 중</span></div>'
        + '</div>'
        + '<div class="rk-orb__toast" role="status" aria-live="polite"></div>';
      (document.body || document.documentElement).appendChild(el);
    }
    img = el.querySelector('.rk-orb__img');
    vid = el.querySelector('.rk-orb__vid');
    pop = el.querySelector('.rk-orb__pop');
    stageEl = el.querySelector('.rk-orb__stage');
    toastEl = el.querySelector('.rk-orb__toast');
    txEl = el.querySelector('.rk-orb-crane__tx');

    try { vid.muted = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.setAttribute('muted', ''); } catch (e0) {}
    try { img.decoding = 'async'; img.width = 512; img.height = 512; } catch (e1) {}

    /* 포인터 드래그 */
    el.addEventListener('pointerdown', onDown, { passive: false });
    el.addEventListener('pointermove', onMove, { passive: false });
    el.addEventListener('pointerup', onUp, { passive: false });
    el.addEventListener('pointercancel', onUp, { passive: false });
    el.addEventListener('lostpointercapture', function (e) { if (S.drag) onUp(e); });
    el.addEventListener('contextmenu', function (e) { try { e.preventDefault(); } catch (e0) {} });
    el.addEventListener('dragstart', function (e) { try { e.preventDefault(); } catch (e0) {} });
    el.addEventListener('keydown', function (e) {
      var k = e.key || '';
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') { try { e.preventDefault(); } catch (e0) {} tap(); }
    });

    window.addEventListener('resize', function () { place(S.side, S.yf, true); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { place(S.side, S.yf, true); }, 120); });
    window.addEventListener('rkorb:work', function (e) {
      var d = (e && e.detail) || {};
      work(d.label || d.text || d.name, d.ms);
    });

    /* 스틸 컷아웃 미리 디코드 */
    try {
      for (var k in ST) {
        if (ST[k].img) { var im = new Image(); im.src = ST[k].img + Q; }
      }
    } catch (e2) {}

    /* 저장 위치 복원 */
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e3) {}
    if (saved && (saved.side === 'left' || saved.side === 'right')) {
      S.side = saved.side; S.yf = clamp(Number(saved.yf) || DEF_YF, 0.04, 0.96); S.def = false;
    } else {
      S.side = 'right'; S.yf = DEF_YF; S.def = true;
    }
    S.built = true;
    S.loads++;
    place(S.side, S.yf, false);
    setState('base', { auto: true });
    return true;
  }

  /* ── 위치 · 스냅 · 저장 ─────────────────────────────────────────── */
  function metrics() {
    var w = window.innerWidth || document.documentElement.clientWidth || 412;
    var h = window.innerHeight || document.documentElement.clientHeight || 915;
    var d = el.offsetWidth || 72;
    var desktop = w >= 900;
    var top = desktop ? 44 : 58;
    var bottom = desktop ? 70 : Math.min(120, Math.max(92, Math.round(h * 0.115)));
    var gap = Math.max(6, Math.round(d * 0.36));   /* 가장자리 안전 여백 — 팝아웃 로봇(머리·양손)이 화면 밖으로 잘리지 않는 만큼 */
    return { w: w, h: h, d: d, gap: gap, top: top, bottom: bottom };
  }
  function applyPos() {
    var d = el.offsetWidth || 72;
    el.style.transform = 'translate3d(' + (POS.x - d / 2).toFixed(2) + 'px,' + (POS.y - d / 2).toFixed(2) + 'px,0)';
  }
  /* 79b — 기본 자리 안전 클램프: «≡ 전체»(#rk848CellAll) 버튼과 팝아웃 로봇까지 절대 겹치지 않는 높이 */
  function safeDefaultY(m) {
    var y = m.h * DEF_YF;
    try {
      var cell = id('rk848CellAll');
      if (cell) {
        var r = cell.getBoundingClientRect();
        if (r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < m.h) {
          var cx = m.w - m.gap - m.d / 2;          /* 기본은 오른쪽 가장자리 */
          var reach = m.d * 0.80;                  /* 팝아웃 로봇 최대 반지름(0.782em) + 여유 */
          if (r.right > cx - reach && r.left < cx + reach) {
            var cap = r.top - reach - 4;
            if (y > cap) y = cap;
          }
        }
      }
    } catch (e0) {}
    return y;
  }
  function place(side, yf, animate) {
    if (!el) return;
    var m = metrics();
    S.side = side === 'left' ? 'left' : 'right';
    S.yf = clamp(Number(yf) || DEF_YF, 0.02, 0.98);
    POS.x = POS.tx = S.side === 'left' ? m.gap + m.d / 2 : m.w - m.gap - m.d / 2;
    var wantY = S.def ? safeDefaultY(m) : S.yf * m.h;
    POS.y = POS.ty = clamp(wantY, m.top + m.d / 2, m.h - m.bottom - m.d / 2);
    POS.vx = POS.vy = 0; POS.spring = false;
    el.setAttribute('data-side', S.side);
    applyPos();
    if (animate && !S.def) save();
  }


  function save() {
    try {
      var h = window.innerHeight || 1;
      localStorage.setItem(LS_KEY, JSON.stringify({ side: S.side, yf: +(clamp(POS.y / h, 0, 1)).toFixed(4), v: VER, at: Date.now() }));
    } catch (e) {}
  }

  /* ── 상태(모션) ─────────────────────────────────────────────────── */
  function applyState(key) {
    var st = ST[key] || ST.base;
    var h = el;
    h.setAttribute('data-state', key);
    if (st.vid) {
      img.classList.remove('is-on');
      var tok = ++S.vt;
      if (vid.getAttribute('data-k') !== key) {
        vid.setAttribute('data-k', key);
        vid.classList.remove('is-on');
        vid.setAttribute('src', st.vid + Q);
        try { vid.load(); } catch (e0) {}
      }
      vid.onloadeddata = function () {
        if (tok !== S.vt) return;
        vid.classList.add('is-on');
        try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e1) {}
      };
      if (vid.readyState >= 2) vid.classList.add('is-on');   /* 캐시에서 이미 준비된 경우(이벤트가 이미 지나감) */
      try { var p2 = vid.play(); if (p2 && p2.catch) p2.catch(function () {}); } catch (e2) {}
      clearTimeout(S.vfbTim);
      S.vfbTim = setTimeout(function () {
        if (tok !== S.vt || vid.classList.contains('is-on')) return;
        if (img.getAttribute('src') !== ST.base.img + Q) img.setAttribute('src', ST.base.img + Q);
        img.classList.add('is-on');
      }, 1400);
    } else {
      S.vt++;
      clearTimeout(S.vfbTim);
      vid.classList.remove('is-on');
      try { vid.pause(); } catch (e3) {}
      var want = st.img + Q;
      if (img.getAttribute('src') !== want) img.setAttribute('src', want);
      img.classList.add('is-on');
    }
  }
  function schedule() {
    clearTimeout(S.cycTim);
    if (!S.auto || S.working) return;
    var st = ST[S.state] || ST.base;
    S.cycTim = setTimeout(function () {
      if (!S.auto || S.working) return;
      var i = ORDER.indexOf(S.state); i = (i + 1) % ORDER.length;
      setState(ORDER[i], { auto: true });
    }, st.ms || 3200);
  }
  function setState(key, opts) {
    opts = opts || {};
    if (!ST[key]) return false;
    if (!S.built && !build()) return false;
    S.state = key;
    applyState(key);
    if (!opts.auto) { S.auto = false; clearTimeout(S.cycTim); }
    if (!opts.boot && !opts.silent) schedule();
    return true;
  }
  function nextState() { var i = ORDER.indexOf(S.state); setState(ORDER[(i + 1) % ORDER.length], { auto: true }); return S.state; }
  function startCycle() { if (!S.built) build(); S.auto = true; schedule(); return true; }
  function stopCycle() { S.auto = false; clearTimeout(S.cycTim); return true; }
  function peakPop(on) {
    if (!el) return false;
    S.peak = !!on;
    if (S.peak) pop.classList.add('is-peak'); else pop.classList.remove('is-peak');
    return S.peak;
  }

  /* ── 등 크레인 후크 작업 연출 ───────────────────────────────────── */
  function work(label, ms) {
    if (!S.built && !build()) return false;
    ms = Number(ms); if (!isFinite(ms) || ms <= 0) ms = 3000;
    ms = clamp(ms, 900, 60000);
    label = String(label == null || label === '' ? '작업 중' : label).replace(/\s+/g, ' ').trim().slice(0, 22);
    if (!S.working) S.prevState = S.state;
    clearTimeout(S.cycTim); clearTimeout(W.tLift); clearTimeout(W.tRet); clearTimeout(W.tEnd);
    S.working = true; S.workLabel = label; S.workMs = ms; S.workFrom = now(); S.workTo = S.workFrom + ms;
    el.classList.remove('is-crane-lift', 'is-crane-ret');
    txEl.textContent = label;
    el.classList.add('is-working', 'is-crane-down');
    el.setAttribute('data-working', '1'); el.setAttribute('data-work-label', label); el.setAttribute('data-work-phase', 'down');
    /* 79b — 작업 연출은 공식 크레인 영웅 컷아웃(35_rollover_crane_lift_white → orb_crane.webp) */
    if (S.state !== 'crane') { S.state = 'crane'; applyState('crane'); }
    var retAt = Math.max(760, ms);
    W.tLift = setTimeout(function () {
      if (!S.working) return;
      el.classList.add('is-crane-lift'); el.setAttribute('data-work-phase', 'lift');
    }, 620);
    W.tRet = setTimeout(function () {
      if (!S.working) return;
      el.classList.remove('is-crane-lift'); el.classList.add('is-crane-ret'); el.setAttribute('data-work-phase', 'ret');
    }, 620 + retAt);
    W.tEnd = setTimeout(function () { finishWork(); }, 620 + retAt + 500);
    return true;
  }
  function finishWork() {
    clearTimeout(W.tLift); clearTimeout(W.tRet); clearTimeout(W.tEnd);
    if (!el) return false;
    var was = S.working;
    S.working = false; S.workLabel = '';
    el.classList.remove('is-working', 'is-crane-down', 'is-crane-lift', 'is-crane-ret');
    el.removeAttribute('data-working'); el.removeAttribute('data-work-label'); el.removeAttribute('data-work-phase');
    if (was) {
      var back = ST[S.prevState] ? S.prevState : 'base';
      S.state = back; applyState(back); schedule();
    }
    return true;
  }

  /* ── 1탭: 기존 음성 화면(«말로 다 한다») ───────────────────────── */
  function openVoice() {
    var t = window.__talk, st = (t && t.state) || {};
    S.taps++;
    if (st.continuous) { S.lastTap = { at: Date.now(), r: 'already' }; toast('이미 듣고 있어요'); return 'already'; }
    var tl = id('rk103Talk'), cb = id('contBtn');
    var res = 'none';
    try {
      if (tl && tl.getBoundingClientRect().width > 0 && tl.getBoundingClientRect().height > 0) { tl.click(); res = 'rk103Talk'; }
      else if (cb) { cb.click(); res = 'contBtn'; }
      else if (t && typeof t.setContinuous === 'function') { t.setContinuous(true); res = 'setContinuous'; }
    } catch (e) { res = 'error'; }
    S.lastTap = { at: Date.now(), r: res };
    return res;
  }
  function tap() {
    buzz(8);
    var r = openVoice();
    return r;
  }
  function pulse() { try { el.animate([{ transform: el.style.transform + ' scale(1)' }, { transform: el.style.transform + ' scale(.9)' }, { transform: el.style.transform + ' scale(1)' }], { duration: 220, easing: 'ease-out' }); } catch (e) {} }

  /* ── 드래그 · 관성 기울기 · 스프링 스냅 ────────────────────────── */
  function setTiltVars() {
    el.style.setProperty('--tilt', TILT.a.toFixed(2) + 'deg');
  }
  function onDown(e) {
    if (S.drag) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    S.drag = true; S.moved = false; S.pid = e.pointerId;
    S.gx = POS.x - e.clientX; S.gy = POS.y - e.clientY;
    S.sx = e.clientX; S.sy = e.clientY;
    S.lx = e.clientX; S.ly = e.clientY; S.lt = now(); S.vx = 0; S.vy = 0;
    POS.spring = false;
    try { el.setPointerCapture(e.pointerId); } catch (e0) {}
    el.classList.add('is-down');
    try { e.preventDefault(); } catch (e1) {}
    rafKick();
  }
  function onMove(e) {
    if (!S.drag || (S.pid != null && e.pointerId !== S.pid)) return;
    var t = now();
    var dx = e.clientX - S.sx, dy = e.clientY - S.sy;
    if (!S.moved) {
      if (dx * dx + dy * dy <= 36) return;
      S.moved = true; el.classList.add('is-drag');
    }
    var m = metrics();
    var nx = clamp(e.clientX + S.gx, m.d * 0.5, m.w - m.d * 0.5);
    var ny = clamp(e.clientY + S.gy, m.d * 0.5 + 2, m.h - m.d * 0.5 - 2);
    var dt = Math.max(1, t - S.lt);
    var iv = (e.clientX - S.lx) / dt;
    S.vx = S.vx * 0.45 + iv * 0.55;
    S.vy = (e.clientY - S.ly) / dt;
    S.lx = e.clientX; S.ly = e.clientY; S.lt = t;
    POS.x = nx; POS.y = ny;
    applyPos();
    /* 끄는 반대 방향 관성 기울기 + 앞머리 바람 방향 */
    var tv = clamp(-S.vx * 15, -26, 26);
    TILT.a = TILT.a * 0.5 + tv * 0.5; TILT.v = 0;
    setTiltVars();
    if (S.vx > 0.03) { el.style.setProperty('--wind-flip', '-1'); }
    else if (S.vx < -0.03) { el.style.setProperty('--wind-flip', '1'); }
    try { e.preventDefault(); } catch (e1) {}
    rafKick();
  }
  function onUp(e) {
    if (!S.drag || (S.pid != null && e.pointerId !== S.pid)) return;
    S.drag = false; el.classList.remove('is-down');
    try { el.releasePointerCapture(S.pid); } catch (e0) {}
    S.pid = null;
    if (!S.moved) {
      el.classList.remove('is-drag');
      if (e.type === 'pointerup') { pulse(); tap(); }
      return;
    }
    el.classList.remove('is-drag');
    var m = metrics();
    var side = POS.x < m.w / 2 ? 'left' : 'right';
    S.side = side; S.def = false;
    POS.tx = side === 'left' ? m.gap + m.d / 2 : m.w - m.gap - m.d / 2;
    POS.ty = clamp(POS.y, m.top + m.d / 2, m.h - m.bottom - m.d / 2);
    POS.vx = clamp(S.vx * 16, -34, 34); POS.vy = clamp(S.vy * 16, -34, 34);
    POS.spring = true;
    S.snaps++;
    el.setAttribute('data-side', side);
    /* 스냅 방향 반동 기울기(스프링이 좌우로 흔들며 멈춘다) */
    TILT.v = clamp(S.vx * 16 * 0.9, -2.6, 2.6);
    save();
    rafKick();
  }
  function rafKick() { if (!RAF) RAF = requestAnimationFrame(tick); }
  function tick() {
    RAF = 0;
    var busy = false;
    if (POS.spring) {
      var k = 0.17, damp = 0.78;
      POS.vx = (POS.vx + (POS.tx - POS.x) * k) * damp;
      POS.vy = (POS.vy + (POS.ty - POS.y) * k) * damp;
      POS.x += POS.vx; POS.y += POS.vy;
      if (Math.abs(POS.tx - POS.x) < 0.35 && Math.abs(POS.vx) < 0.12 && Math.abs(POS.ty - POS.y) < 0.35 && Math.abs(POS.vy) < 0.12) {
        POS.x = POS.tx; POS.y = POS.ty; POS.vx = POS.vy = 0; POS.spring = false; save();
      } else busy = true;
      applyPos();
    }
    if (!S.drag) {
      if (Math.abs(TILT.a) > 0.04 || Math.abs(TILT.v) > 0.04) {
        TILT.v += (-TILT.a) * 0.2; TILT.v *= 0.8; TILT.a += TILT.v;
        busy = true;
        if (Math.abs(TILT.a) <= 0.04 && Math.abs(TILT.v) <= 0.04) { TILT.a = 0; TILT.v = 0; }
        setTiltVars();
      } else if (TILT.a !== 0 || TILT.v !== 0) { TILT.a = 0; TILT.v = 0; setTiltVars(); }
    }
    if (busy) RAF = requestAnimationFrame(tick);
  }

  /* ── 외부 앱 원터치 링크 ───────────────────────────────────────── */
  function tmapHref() {
    if (isAndroid()) {
      return 'intent:#Intent;scheme=tmap;package=com.skt.tmap.ku;S.browser_fallback_url=' + encodeURIComponent('https://map.naver.com/') + ';end';
    }
    return 'https://www.tmap.co.kr/';
  }
  var EXT = [
    { name: '네이버', keys: ['네이버', 'naver'], href: function () { return 'https://www.naver.com/'; } },
    { name: '티맵', keys: ['티맵', 'tmap', 'tmaps'], href: tmapHref },
    { name: '카카오맵', keys: ['카카오맵', '카카오지도', '카카오', 'kakaomap', 'kakao'], href: function () { return 'https://map.kakao.com/'; } },
    { name: '유튜브', keys: ['유튜브', '유투브', 'youtube'], href: function () { return 'https://www.youtube.com/'; } },
    { name: '전화 1599-4984', keys: ['전화', '통화', 'tel', 'call', TEL, TEL_DIGITS], href: function () { return 'tel:' + TEL_DIGITS; } }
  ];
  var EXT_NAMES = EXT.map(function (x) { return x.name; });
  function resolveExt(name) {
    var raw = String(name == null ? '' : name).trim();
    if (!raw) return null;
    var k = raw.replace(/\s+/g, '').toLowerCase();
    for (var i = 0; i < EXT.length; i++) {
      var e = EXT[i];
      for (var j = 0; j < e.keys.length; j++) {
        if (k.indexOf(String(e.keys[j]).toLowerCase()) >= 0) return { name: e.name, href: e.href() };
      }
    }
    if (/^(https?:|tel:|intent:|tmap:|kakaomap:|nmap:)/i.test(raw)) return { name: raw, href: raw };
    return null;
  }
  function openExternal(name) {
    var r = resolveExt(name);
    if (!r) { toast('몰라요 · ' + String(name == null ? '' : name).slice(0, 14)); return { ok: false, name: String(name == null ? '' : name), href: '', opened: false }; }
    var opened = false, via = '';
    try {
      if (/^https?:/i.test(r.href)) {
        var w = null;
        try { w = window.open(r.href, '_blank', 'noopener,noreferrer'); } catch (e0) {}
        if (w) { opened = true; via = 'window.open'; }
        else {
          /* 팝업 차단(음성 명령 = 사용자 제스처 아님) → 새 탭 링크 클릭으로 폴백(앱 화면은 그대로) */
          try {
            var a2 = document.createElement('a');
            a2.href = r.href; a2.target = '_blank'; a2.rel = 'noopener noreferrer'; a2.style.display = 'none';
            a2.setAttribute('data-rkorb-link', r.name);
            document.body.appendChild(a2); a2.click();
            opened = true; via = 'link-target';
            setTimeout(function () { try { if (a2.parentNode) a2.parentNode.removeChild(a2); } catch (e2) {} }, 800);
          } catch (e1) { opened = false; via = 'blocked'; }
        }
      } else {
        try {
          var a = document.createElement('a');
          a.href = r.href; a.rel = 'noopener'; a.style.display = 'none';
          a.setAttribute('data-rkorb-link', r.name);
          document.body.appendChild(a);
          a.click();
          opened = true; via = 'link';
          setTimeout(function () { try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e2) {} }, 800);
        } catch (e3) { try { location.href = r.href; opened = true; via = 'location'; } catch (e4) {} }
      }
    } catch (e5) {}
    S.opens++;
    S.lastOpen = { name: r.name, href: r.href, at: Date.now(), opened: opened, via: via };
    toast(r.name + ' 여는 중…');
    return { ok: true, name: r.name, href: r.href, opened: opened, via: via };
  }
  function toast(msg, ms) {
    if (!toastEl) return;
    toastEl.textContent = String(msg == null ? '' : msg);
    toastEl.classList.add('is-on');
    clearTimeout(S.toastTim);
    S.toastTim = setTimeout(function () { try { toastEl.classList.remove('is-on'); } catch (e0) {} }, ms || 1700);
  }

  /* ── 리셋 (기본 자리 = 오른쪽 가장자리 · «≡ 전체» 안전 높이) ───────── */
  function resetPos() {
    try { localStorage.removeItem(LS_KEY); } catch (e0) {}
    S.side = 'right'; S.yf = DEF_YF; S.def = true;
    place('right', DEF_YF, false);
    return true;
  }

  /* ── 검증용 상태 ────────────────────────────────────────────────── */
  function state() {
    var d = el ? (el.offsetWidth || 0) : 0;
    var r = el ? el.getBoundingClientRect() : null;
    var pr = pop ? pop.getBoundingClientRect() : null;
    var cr = (img && img.classList.contains('is-on')) ? img.getBoundingClientRect() : (vid && vid.classList.contains('is-on') ? vid.getBoundingClientRect() : null);
    var badge = el ? el.querySelector('.rk-orb-crane__badge') : null;
    var bd = badge ? badge.getBoundingClientRect() : null;
    var rope = el ? el.querySelector('.rk-orb-crane__rope') : null;
    var rd = rope ? rope.getBoundingClientRect() : null;
    return {
      on: !!(el && el.parentNode), ver: VER, state: S.state, auto: S.auto, peak: S.peak,
      working: S.working, workLabel: S.workLabel, workMs: S.workMs, workPhase: el ? el.getAttribute('data-work-phase') : '',
      side: S.side, x: +POS.x.toFixed(1), y: +POS.y.toFixed(1), tx: +POS.tx.toFixed(1), ty: +POS.ty.toFixed(1),
      def: S.def, spring: POS.spring, drag: S.drag, moved: S.moved, tilt: +TILT.a.toFixed(2),
      ring: d, rect: r ? { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) } : null,
      pop: pr ? { x: +pr.x.toFixed(1), y: +pr.y.toFixed(1), w: +pr.width.toFixed(1), h: +pr.height.toFixed(1) } : null,
      char: cr ? { x: +cr.x.toFixed(1), y: +cr.y.toFixed(1), w: +cr.width.toFixed(1), h: +cr.height.toFixed(1) } : null,
      imgOn: !!(img && img.classList.contains('is-on')), vidOn: !!(vid && vid.classList.contains('is-on')),
      imgSrc: img ? (img.getAttribute('src') || '') : '', vidSrc: vid ? (vid.getAttribute('src') || '') : '',
      vidTime: vid ? +Number(vid.currentTime || 0).toFixed(2) : 0, vidReady: vid ? vid.readyState : 0,
      badge: bd ? { x: +bd.x.toFixed(1), y: +bd.y.toFixed(1), w: +bd.width.toFixed(1), h: +bd.height.toFixed(1) } : null,
      badgeText: txEl ? txEl.textContent : '',
      rope: rd ? { y: +rd.y.toFixed(1), h: +rd.height.toFixed(1) } : null,
      windFlip: el ? getComputedStyle(el).getPropertyValue('--wind-flip').trim() : '',
      snaps: S.snaps, opens: S.opens, taps: S.taps, lastOpen: S.lastOpen, lastTap: S.lastTap,
      vw: window.innerWidth, vh: window.innerHeight
    };
  }

  window.__rkOrb = {
    ver: VER,
    el: function () { return el; },
    state: state,
    states: function () { return ORDER.slice(); },
    setState: function (k) { return setState(k); },
    nextState: nextState,
    startCycle: startCycle,
    stopCycle: stopCycle,
    peakPop: peakPop,
    work: work,
    stopWork: finishWork,
    openExternal: openExternal,
    externalHref: function (n) { var r = resolveExt(n); return r ? r.href : ''; },
    externalNames: EXT_NAMES.slice(),
    openVoice: openVoice,
    resetPos: resetPos
  };

  /* 부팅 */
  function boot() { try { build(); } catch (e) {} }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
