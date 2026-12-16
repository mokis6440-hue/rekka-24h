/* ══════════════════════════════════════════════════════════════════════════
   v688 — 대문 「레키 좌우 순찰 주행」 (사장님 지시 #104916 · #104964 · #104981 · #104992 · #105008 · #105019)

     · 레키가 인사 바 아래 주행 레인을 왼쪽 ↔ 오른쪽으로 달린다(오른쪽이 기본 홈).
     · 달리다 끝에서 끼익! 급정차(차체 앞쏠림 + 먼지 + 바퀴 자국 + 놀란 표정).
     · 정차 중에는 표정을 번갈아 보여 준다 — 수줍은 홍조 · 눈 동그란 호기심 ·
       관리자 모드(빨갛게 달아오르고 눈썹 찌푸린 얼굴) · 윙크 · 크레인 흔들기 · 인사.
     · 레키(또는 주행 바)를 톡 누르면 바로 음성 대화(#rk-vs)가 열린다.
     · [회의 모드] 토글은 그대로(대문 저장값 rk_meet_mute_v1 과 같은 곳을 쓴다).
     · 글씨는 레인 위층에 있어 레키와 절대 겹치지 않는다. 레키가 왼쪽이면 글씨가 오른쪽으로 비켜 선다.
   · 기존 엔진을 그대로 쓴다: 몸짓은 rkLive, 표정은 rkLip677. 새 그림·소리 없음(비용 0).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkDrive688) return;
  window.__rkDrive688 = 1;

  var REDUCED = false;
  try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (eRM) {}

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(sel) { try { return document.querySelector(sel); } catch (e) { return null; } }
  function mk(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  function now() { return (window.performance && window.performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  var ICON_MEET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9.5h3.4L12 5.6v12.8L7.4 14.5H4z"/><path d="M16.6 9.6l4 4.8M20.6 9.6l-4 4.8"/></svg>';

  /* ── 문구 — 표정마다 (사장님 확정 #105008 · #105019) ─────────────────── */
  var TXT = {
    rest:   ['무엇이든 말씀만 하세요', '레키를 누르면 바로 음성 대화 시작!'],
    drive:  ['무엇이든 말씀만 하세요', '레키를 누르면 바로 음성 대화 시작!'],
    brake:  ['끼익! 어, 부르셨어요?', '눌러서 바로 말씀하세요'],
    eyes:   ['어디서 도움이 필요하세요?', 'CCTV·요금·출동 다 물어보세요'],
    shy:    ['저랑 편하게 얘기해요', '레키 누르면 바로 연결!'],
    admin:  ['관리자 모드! 불편한 점 바로 잡아 드릴게요', '레키 누르면 바로 말할 수 있어요'],
    wink:   ['저, 잘 보이시죠?', '레키를 톡 눌러 보세요'],
    crane:  ['크레인도 늘 준비돼 있어요', '톡 누르면 바로 음성 대화']
  };
  var TAG = {
    rest: '오른쪽에서 대기 중', drive: '순찰 주행 중', brake: '끼익! 급정차',
    eyes: '눈이 동그래!', shy: '수줍수줍…', admin: '관리자 모드', wink: '윙크!', crane: '크레인 흔들기'
  };

  /* ── 상태 ────────────────────────────────────────────────────────────── */
  var S = {
    ready: false, bar: null, lane: null, rk: null, face: null, tb: null,
    bEl: null, emEl: null, wstate: null, meet: null,
    laneW: 0, rkW: 0, minX: 10, maxX: 10,
    x: 0, y: 0, rot: 0, flip: -1, flipTo: -1, s: 1,
    phase: 'wait', t0: 0, dur: 0, from: 0, to: 0, dir: 1,
    side: 'right', ring: null, ix: 0, state: 'rest',
    driveAt: 0, brakeAt: 0, hidden: false,
    txt: '', tag: '', last: 0, raf: 0, mountN: 0, beats: 0
  };

  /* ── 주행 속도 곡선 — 출발은 부드럽게, 끝은 짧고 단단하게(끼익) ───────── */
  var PROF = (function () {
    var N = 200, v = new Float32Array(N + 1), sum = 0, i, p, up, dn;
    for (i = 0; i <= N; i++) {
      p = i / N;
      up = Math.min(1, p / 0.15); up = up * up * (3 - 2 * up);
      dn = Math.min(1, (1 - p) / 0.13); dn = dn * dn * (3 - 2 * dn);
      v[i] = Math.max(0.02, Math.min(up, dn));
      sum += v[i];
    }
    var acc = 0, out = new Float32Array(N + 1);
    for (i = 0; i <= N; i++) { acc += v[i]; out[i] = acc / sum; }
    out[N] = 1;
    return out;
  })();
  function prof(p) { return PROF[clamp(Math.round(p * 200), 0, 200)]; }

  /* ── 표정·몸짓 연결 ─────────────────────────────────────────────────── */
  function expr(name, ms) {
    try { if (window.rkLip677 && window.rkLip677.expr) window.rkLip677.expr(name, ms); } catch (e) {}
  }
  function gest(name, ms) {
    try { if (window.rkLive && window.rkLive.play) window.rkLive.play(name, ms); } catch (e) {}
  }
  function faceEl() {
    if (S.face && document.body.contains(S.face)) return S.face;
    S.face = q('#rk-gate .gt-rk-box > .rkl-gt > .rk-face-fx') || q('#rk-gate .rk-face-fx');
    return S.face;
  }
  function setCls(name, on) {
    var f = faceEl();
    if (f) { try { f.classList.toggle(name, !!on); } catch (e) {} }
    if (S.rk && name === 'rkd-admin') { try { S.rk.classList.toggle(name, !!on); } catch (e2) {} }
  }

  /* 정차 중 표정 한 가지 — 2~3초 */
  function bit(kind) {
    var f = faceEl();
    setCls('rkd-admin', false);
    setCls('rkd-crane', false);
    switch (kind) {
      case 'shy':
        expr('blush', 3400); expr('eyes', 3000);
        gest('think', 2800);
        S.state = 'shy';
        break;
      case 'eyes':
        expr('eyes', 3000);
        gest('play', 2800);
        S.state = 'eyes';
        break;
      case 'admin':
        /* 사장님 정정(#105019) — 선글라스가 아니라 «빨갛게 달아오른 얼굴 + 찌푸린 눈썹» */
        expr('frown', 3800); expr('blush', 3800);
        gest('explain', 3400);
        setCls('rkd-admin', true);
        S.state = 'admin';
        break;
      case 'wink':
        expr('wink', 1700);
        gest('thumbs', 2200);
        S.state = 'wink';
        break;
      case 'crane':
        setCls('rkd-crane', true);
        gest('wave', 2400);
        expr('happy', 2200);
        S.state = 'crane';
        break;
      default:
        gest('wave', 2400);
        expr('happy', 2000);
        S.state = 'rest';
    }
    paintTxt(S.state);
  }

  /* ── 문구 달기 ──────────────────────────────────────────────────────── */
  function wide() { try { var g = $('rk-gate'); return !!(g && g.classList.contains('rkl-wide')); } catch (e) { return false; } }
  function paintTxt(kind) {
    var t = TXT[kind] || TXT.rest;
    if (S.bEl && S.bEl.textContent !== t[0]) { S.bEl.textContent = t[0]; S.txt = t[0]; }
    if (S.emEl && S.emEl.textContent !== t[1]) { S.emEl.textContent = t[1]; }
    var tag = TAG[kind] || TAG.rest;
    /* 정차 문구는 서 있는 자리에 맞춰 — 오른쪽(홈) / 왼쪽 끝 */
    if (kind === 'rest' || kind === 'drive') {
      if (S.state === 'rest' && S.side === 'left') tag = '왼쪽 끝 순찰 완료';
    }
    paintTag(tag);
  }
  function paintTag(t) {
    if (!S.wstate) return;
    var pre = wide() ? '' : '레키 · ';
    var full = pre + t;
    if (S.wstate.textContent !== full) S.wstate.textContent = full;
    S.tag = full;
  }
  function tagAlive() {
    /* 말 듣는 중·말하는 중에는 rk-laser 가 상태줄을 쓴다 — 건드리지 않는다 */
    try {
      if (window.rkLaser675 && window.rkLaser675.state) {
        var st = window.rkLaser675.state();
        if (st && st.listening) return false;
      }
    } catch (e) {}
    var g = $('rk-gate');
    if (g && g.classList.contains('rkl-act')) return false;
    return true;
  }

  /* ── 회의 모드 ──────────────────────────────────────────────────────── */
  var mutedByUs = [];
  function meetOn() {
    try { return localStorage.getItem('rk_meet_mute_v1') === '1'; } catch (e) { return false; }
  }
  function muteGate(on) {
    if (on) {
      var els = document.querySelectorAll('#rk-gate video, #rk-gate audio');
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (!e.muted) { mutedByUs.push(e); try { e.muted = true; } catch (e2) {} }
      }
      try { if (window.rkGateSoundOff) window.rkGateSoundOff(); } catch (e3) {}
    } else {
      for (var j = 0; j < mutedByUs.length; j++) {
        try { if (mutedByUs[j]) mutedByUs[j].muted = false; } catch (e4) {}
      }
      mutedByUs = [];
    }
  }
  function paintMeet() {
    if (!S.meet) return;
    var on = meetOn();
    S.meet.setAttribute('aria-pressed', on ? 'true' : 'false');
    S.meet.setAttribute('aria-label', on ? '회의 모드 켜짐 — 누르면 소리를 다시 켭니다' : '회의 모드 — 누르면 소리를 끕니다');
    var sp = S.meet.querySelector('span');
    if (sp) sp.textContent = on ? '회의 모드 켜짐' : '회의 모드';
  }
  function toggleMeet() {
    var on = !meetOn();
    try { localStorage.setItem('rk_meet_mute_v1', on ? '1' : '0'); } catch (e) {}
    muteGate(on);
    paintMeet();
    try {
      if (typeof window.setToast === 'function') window.setToast(on ? '회의 모드 — 대문 소리를 껐습니다' : '회의 모드 해제 — 소리를 켰습니다');
    } catch (e2) {}
    try { if (window.rkGateSoundPaint) window.rkGateSoundPaint(); } catch (e3) {}
  }

  /* ── 음성 대화 열기 (레키·주행 바 터치) ─────────────────────────────── */
  function openTalk() {
    var rk = S.rk;
    try {
      if (rk) rk.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    } catch (e) {}
    setTimeout(function () {
      var v = $('rk-vs');
      if (!v || v.hidden) {
        try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e1) {}
        try { if (window.rkVsMicTap) window.rkVsMicTap(); } catch (e2) {}
      }
    }, 620);
  }

  /* ── 무대 세우기 ────────────────────────────────────────────────────── */
  function mount() {
    var g = $('rk-gate');
    if (!g) return false;
    var bar = g.querySelector('.gt-hello');
    if (!bar) return false;
    var rk = bar.querySelector('#gt-rk') || g.querySelector('#gt-rk');
    if (!rk) return false;
    var tb = bar.querySelector('.rkl-tb');
    if (!tb) return false;

    S.bar = bar; S.rk = rk; S.tb = tb;

    /* ① 주행 레인 */
    var lane = bar.querySelector('.rkd-lane');
    if (!lane) {
      lane = mk('div', 'rkd-lane');
      lane.id = 'rkd-lane';
      lane.setAttribute('role', 'button');
      lane.setAttribute('tabindex', '0');
      lane.setAttribute('aria-label', '레키 주행 바 — 누르면 바로 음성 대화가 열립니다');
      lane.innerHTML = '<span class="rkd-road"></span><span class="rkd-dash"></span>'
        + '<span class="rkd-cap l"></span><span class="rkd-cap r"></span>'
        + '<span class="rkd-skid l"></span><span class="rkd-skid r"></span>';
      bar.insertBefore(lane, bar.firstChild);
    }
    S.lane = lane;

    /* ② 레키를 레인 위로 (엔진·다른 모듈은 #gt-rk 를 그대로 찾는다) */
    if (rk.parentNode !== lane) lane.appendChild(rk);

    /* ③ 레인 먼지 */
    if (!rk.querySelector('.rkd-dust')) {
      var d = mk('span', 'rkd-dust');
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<i></i><i></i><i></i>';
      rk.appendChild(d);
    }

    /* ④ 새 문구 상자 */
    var txn = bar.querySelector('.rkd-tx');
    if (!txn) {
      txn = mk('div', 'rkd-tx');
      txn.innerHTML = '<b></b><em></em>';
      var wrow0 = tb.querySelector('.rkl-wrow');
      if (wrow0) tb.insertBefore(txn, wrow0);
      else tb.appendChild(txn);
    }
    S.bEl = txn.querySelector('b');
    S.emEl = txn.querySelector('em');
    if (!S.bEl.textContent) paintTxt(S.state);

    /* ⑤ 상태 한 줄 + [회의 모드] */
    S.wstate = tb.querySelector('.rkl-wstate') || bar.querySelector('.rkl-wstate');
    var wrow = tb.querySelector('.rkl-wrow');
    if (wrow && !wrow.querySelector('.rkd-meet')) {
      var mb = mk('button', 'rkd-meet');
      mb.id = 'rkd-meet';
      mb.type = 'button';
      mb.setAttribute('aria-pressed', 'false');
      mb.setAttribute('aria-label', '회의 모드');
      mb.innerHTML = ICON_MEET + '<span>회의 모드</span>';
      wrow.appendChild(mb);
    }
    S.meet = bar.querySelector('.rkd-meet');
    paintMeet();

    /* ⑥ 첫 자리 — 오른쪽 홈 */
    if (!S.ready) {
      measure();
      S.x = S.maxX;
      S.flip = S.flipTo = -1;
      S.ready = true;
      S.ring = newRing();
      S.ix = 0;
      S.phase = 'park'; S.t0 = now(); S.dur = 2200;
      paintTxt('rest');
      push();
    } else {
      measure();
    }
    return true;
  }

  function measure() {
    if (!S.lane || !S.rk) return;
    var lw = S.lane.clientWidth || 0;
    var rw = S.rk.offsetWidth || 0;
    if (!lw || !rw) return;
    S.laneW = lw; S.rkW = rw;
    S.maxX = Math.max(S.minX, lw - rw - 12);
    S.x = clamp(S.x, S.minX, S.maxX);
  }

  /* ── 순찰 순서 — 한 바퀴에 모든 표정을 한 번씩 ───────────────────────── */
  function newRing() {
    var b = ['shy', 'eyes', 'wink', 'crane', 'wave'];
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return [
      { k: 'park', side: 'right', dur: 2600, bit: b[0] },
      { k: 'drive', to: 'left' },
      { k: 'brake', side: 'left' },
      { k: 'park', side: 'left', dur: 2100, bit: b[1] },
      { k: 'drive', to: 'right' },
      { k: 'brake', side: 'right' },
      { k: 'park', side: 'right', dur: 2300, bit: b[2] },
      { k: 'drive', to: 'left' },
      { k: 'brake', side: 'left' },
      { k: 'park', side: 'left', dur: 2200, bit: b[3] },
      { k: 'drive', to: 'right' },
      { k: 'brake', side: 'right' },
      { k: 'park', side: 'right', dur: 2800, bit: b[4] },
      { k: 'drive', to: 'left' },
      { k: 'brake', side: 'left' },
      { k: 'park', side: 'left', dur: 2400, bit: 'admin' },
      { k: 'drive', to: 'right' },
      { k: 'brake', side: 'right' },
      { k: 'park', side: 'right', dur: 3200, bit: 'admin' }
    ];
  }

  function setSide(s) {
    S.side = s;
    if (S.bar) S.bar.setAttribute('data-rkd-side', s);
    var g = $('rk-gate');
    if (g) g.classList.toggle('rkd-rev', s === 'right');
  }

  function step() {
    if (!S.ring || !S.ring.length) S.ring = newRing();
    var r = S.ring[S.ix % S.ring.length];
    S.ix++;
    var t = now();
    measure();

    if (r.k === 'park') {
      S.phase = 'park';
      S.t0 = t; S.dur = r.dur;
      S.from = S.to = S.x = (r.side === 'left' ? S.minX : S.maxX);
      setSide(r.side);
      S.flipTo = (r.side === 'left') ? 1 : -1;
      bit(r.bit);
      return;
    }
    if (r.k === 'drive') {
      S.phase = 'drive';
      S.t0 = t;
      S.from = S.x;
      S.to = (r.to === 'left' ? S.minX : S.maxX);
      S.dir = S.to < S.from ? -1 : 1;
      setSide(r.to);
      S.flipTo = S.dir > 0 ? -1 : 1;
      var dist = Math.abs(S.to - S.from);
      var speed = wide() ? 250 : 165;                    /* px 초당 */
      S.dur = clamp(dist / speed, 1.4, 5.4) * 1000;
      if (dist < 6) { S.phase = 'brake'; S.t0 = t; S.dur = 1200; S.brakeAt = t; paintTxt('brake'); return; }
      S.state = 'drive';
      paintTxt('drive');
      gest('run', S.dur + 250);
      expr('run', S.dur + 250);
      dustOn(true);
      S.driveAt = t;
      return;
    }
    /* brake */
    S.phase = 'brake';
    S.t0 = t; S.dur = 1500; S.brakeAt = t;
    setSide(r.side);
    S.from = S.to = S.x;
    dustOn(false);
    gest('shake', 750);
    expr('dumb', 1300);
    S.state = 'brake';
    paintTxt('brake');
    skid(r.side);
  }

  function dustOn(on) {
    var d = S.rk && S.rk.querySelector('.rkd-dust');
    if (d) d.classList.toggle('on', !!on);
  }
  function skid(side) {
    if (!S.lane) return;
    var a = S.lane.querySelector('.rkd-skid.l'), b = S.lane.querySelector('.rkd-skid.r');
    if (!a || !b) return;
    var el = side === 'left' ? a : b;
    el.style.left = (side === 'left' ? 10 : Math.max(10, S.laneW - 36)) + 'px';
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  /* ── 프레임 ─────────────────────────────────────────────────────────── */
  function push() {
    if (!S.rk) return;
    var st = S.rk.style;
    st.setProperty('--rkd-x', S.x.toFixed(2) + 'px');
    st.setProperty('--rkd-y', S.y.toFixed(2) + 'px');
    st.setProperty('--rkd-rot', S.rot.toFixed(2) + 'deg');
    st.setProperty('--rkd-fx', S.flip.toFixed(3));
    st.setProperty('--rkd-s', S.s.toFixed(3));
  }

  function frame() {
    S.raf = requestAnimationFrame(frame);
    var t = now();
    var dt = S.last ? Math.min(0.075, (t - S.last) / 1000) : 0.016;
    S.last = t;
    if (!S.ready || S.hidden) return;
    try {
      if (!document.body.contains(S.rk)) { S.ready = false; S.last = 0; return; }
      var p = S.dur ? clamp((t - S.t0) / S.dur, 0, 1) : 1;

      if (S.phase === 'drive') {
        S.x = lerp(S.from, S.to, prof(p));
        /* 달리는 동안 살짝 들썩 — 엔진(run) 위에 아주 작은 보태기 */
        S.y = -Math.abs(Math.sin(t / 110)) * 1.2;
        S.rot = S.dir > 0 ? -1.6 : 1.6;
        if (p >= 1) { S.x = S.to; step(); }
      } else if (S.phase === 'brake') {
        /* 끼익! — 앞으로 쏠렸다 튕겨 돌아온다 */
        var q1 = clamp((t - S.brakeAt) / 520, 0, 1);
        var lurch;
        if (q1 < 0.28) lurch = (q1 / 0.28) * 7.2;
        else if (q1 < 0.62) lurch = 7.2 - ((q1 - 0.28) / 0.34) * 10.4;
        else lurch = -3.2 + ((q1 - 0.62) / 0.38) * 3.2;
        S.rot = S.dir > 0 ? lurch : -lurch;
        S.y = (q1 < 0.3 ? q1 / 0.3 : 1) * 1.6 * (1 - clamp((q1 - 0.55) / 0.45, 0, 1));
        S.x = S.to + (S.dir > 0 ? 2.4 : -2.4) * (1 - clamp(q1 / 0.6, 0, 1));
        if (p >= 1) { S.x = S.to; S.rot = 0; S.y = 0; step(); }
      } else {
        /* 정차 — 숨쉬듯 아주 조금 */
        S.x = S.to;
        S.y = Math.sin(t / 620) * 0.5;
        S.rot = 0;
        if (p >= 1) step();
      }

      /* 차체 뒤집기(가는 쪽 보기) — 살짝 돌아서는 느낌으로 */
      if (Math.abs(S.flip - S.flipTo) > 0.001) {
        S.flip += (S.flipTo - S.flip) * Math.min(1, dt * 9);
        if (Math.abs(S.flip - S.flipTo) < 0.02) S.flip = S.flipTo;
      }
      /* 말하는 중이면 살짝 커진다(옛 .rk-talk 반응을 여기서 이어받는다) */
      var want = (S.rk && S.rk.classList.contains('rk-talk')) ? 1.07 : 1;
      if (Math.abs(S.s - want) > 0.002) S.s += (want - S.s) * Math.min(1, dt * 8);
      push();

      /* 달리는 동안 엔진 몸짓이 idle 로 돌아가면 다시 달리게 한다 */
      if (S.phase === 'drive' && t - S.driveAt > 900) {
        var gname = '';
        try { gname = (window.rkLive && window.rkLive.state) ? (window.rkLive.state().gest || '') : ''; } catch (e1) {}
        if (/^(rest|play|wave|thumbs|explain|think|listen)$/.test(gname)) {
          gest('run', (S.dur - (t - S.t0)) + 250);
          expr('run', (S.dur - (t - S.t0)) + 250);
          S.driveAt = t;
        }
      }
      /* 정차 중에는 상태줄이 다른 모듈에 덮이면 다시 쓴다 */
      if (S.tag && S.wstate && tagAlive() && S.wstate.textContent !== S.tag) S.wstate.textContent = S.tag;
      /* 관리자 표정이 끝나면 붉은 기운도 걷는다 */
      if (S.state === 'admin' && S.rk.classList.contains('rkd-admin')) {
        var st = null;
        try { st = window.rkLip677 && window.rkLip677.state ? window.rkLip677.state().ext : null; } catch (e2) {}
        if (st && !st.frown && !st.blush) { setCls('rkd-admin', false); }
      }
    } catch (e3) {}
  }

  /* ── 터치 — 레인·회의 모드를 대문 클릭 감시보다 먼저 가로챈다 ────────── */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#rkd-meet')) {
      ev.preventDefault(); ev.stopPropagation();
      try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e0) {}
      toggleMeet();
      return;
    }
    if (t.closest('#rkd-lane') && !t.closest('#gt-rk')) {
      ev.preventDefault(); ev.stopPropagation();
      try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e1) {}
      openTalk();
    }
  }, true);
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#rkd-meet')) { ev.preventDefault(); toggleMeet(); return; }
    if (t.closest('#rkd-lane') && !t.closest('#gt-rk')) { ev.preventDefault(); openTalk(); }
  }, true);

  /* ── 바깥 손잡이(검증·다른 모듈) ────────────────────────────────────── */
  window.rkDrive688 = {
    state: function () {
      return {
        ready: S.ready, phase: S.phase, state: S.state, side: S.side,
        x: Math.round(S.x), maxX: Math.round(S.maxX), dir: S.dir,
        laneW: Math.round(S.laneW), rkW: Math.round(S.rkW),
        txt: S.txt, tag: S.tag, meet: meetOn(), reduced: REDUCED,
        bar: S.bar ? (function () { var b = S.bar.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; })() : null
      };
    },
    park: function (side) { S.dur = 600000; S.ix = 0; S.ring = [{ k: 'park', side: side || 'right', dur: 600000, bit: 'rest' }]; step(); },
    patrol: function () { S.ring = newRing(); S.ix = 0; step(); return S.ring.length; },
    drive: function (to) {
      var d = to || 'left';
      S.ix = 0;
      S.ring = [{ k: 'drive', to: d }, { k: 'park', side: d, dur: 600000, bit: 'rest' }];
      step();
    },
    bit: function (k) { bit(k); },
    meet: function (on) { try { localStorage.setItem('rk_meet_mute_v1', on ? '1' : '0'); } catch (e) {} muteGate(!!on); paintMeet(); },
    talk: openTalk,
    lines: function () { return TXT; }
  };

  /* ── 시동 ───────────────────────────────────────────────────────────── */
  var tries = 0;
  (function boot() {
    if (mount()) { setInterval(mount, 800); return; }
    if (++tries < 600) setTimeout(boot, 150);
  })();
  document.addEventListener('visibilitychange', function () {
    S.hidden = !!document.hidden;
    S.last = 0;
  });
  window.addEventListener('resize', function () { measure(); });
  requestAnimationFrame(frame);
})();
