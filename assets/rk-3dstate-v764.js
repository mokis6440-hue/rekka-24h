/*! rk-3dstate-v764.js — 레키 3D 상태 감독(자동 전환) · iOS 불투명 MP4 폴백
 *  + v755 (사장님 지시 2026-12-17 08:44): 긴급출동 상황 클립 5종 — 고객이 상담방에서
 *    "배터리 방전"·"타이어 펑크"·"기름 떨어졌어"·"문 잠겼어"·"사고 났어"라고 말하면
 *    레키가 그 출동을 직접 하는 모습(충전·타이어·급유·잠금해제·사고)으로 바뀐다.
 * ══════════════════════════════════════════════════════════════════════════════
 *  사장님 지시(2026-12-17 06:05~07:16 음성): "사람처럼 모든 행동·감정·상황이
 *  3D 영상으로 자연스럽게 바뀌는 레키" — 생각·슬픔·시무룩·귀쫑긋·음악·노래방까지
 *  새 클립 6종을 더해 열 가지 상태를 상황에 맞춰 스스로 바꾼다.
 *
 *  · 클립: idle-listen · perk-up · thinking · speaking · happy · empathy · sad ·
 *          idle-low · music · karaoke  (512×380 투명 VP9 webm)
 *  · 알파를 못 그리는 사파리(iOS)는 같은 그림의 불투명 MP4(카드색 #f7fbff)로 내려간다.
 *  · 무대 두 곳: 1:1 상담방(#rk-vs) · 대문 환영 바(#rk-gate .gt-rk-box)
 *  · 전환 규칙(우선순위): 노래방 > 말하는 중 > 생각 중 > 표정(감정) > 귀쫑긋 >
 *          라디오·유튜브 감상 > 시무룩(가만히 오래) > 대기
 *  · 기존 엔진(rkRekki3D · 대문 G.rkIdle/G.rkHappy)은 그대로 두고 이 모듈이
 *    같은 영상 자리를 넘겨받아 상태만 바꾼다(2D 그림 폴백은 MP4 로 대체).
 * ══════════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  var V = '764';
  var CLIPS = ['idle-listen', 'perk-up', 'thinking', 'speaking', 'happy', 'empathy', 'sad', 'idle-low', 'music', 'karaoke'];
  /* 대문은 첫 화면이라 대기 2종만 미리 받고 나머지는 그때 받는다 */
  var EAGER = { 'idle-listen': 1, 'idle-low': 1 };

  /* ── 긴급출동 상황 클립 (v755) ─────────────────────────────────────────
     고객이 말한 상황에 맞춰 레키가 그 출동을 하는 모습을 보여 준다.
     파일: assets/rekki-<이름>.webm / .mp4  (512×380, 다른 상태 클립과 같은 규격)
     · 견인(tow)은 지금 🎬 특수차·견인 클립 작업에서 나오는 대로 DISPATCH.tow 에
       파일 이름만 채우면 바로 연결된다(비어 있으면 사고 클립으로 대신한다). */
  var DISPATCH = {
    battery: 'dispatch-battery',
    tire: 'dispatch-tire',
    fuel: 'dispatch-fuel',
    unlock: 'dispatch-unlock',
    crash: 'dispatch-crash',
    tow: 'dispatch-tow'
  };
  var DISP_CLIPS = ['dispatch-battery', 'dispatch-tire', 'dispatch-fuel', 'dispatch-unlock', 'dispatch-crash', 'dispatch-tow'];
  var DISP_HOLD_USER = 12000;   /* 고객이 말한 상황 — 12초 보여 준다 */
  var DISP_HOLD_AI = 9000;      /* 레키 답변에서 읽은 상황 — 9초 */
  var DISP = { els: {}, cur: '', key: '', until: 0, shownAt: 0, last: '' };

  var S = {
    alpha: null,          /* true = 투명 webm, false = 불투명 mp4 */
    hosts: {},            /* name -> {root, box, els, cur} */
    want: {},             /* name -> 지금 보여야 할 클립 */
    hold: {},             /* 클립 -> 그 클립을 유지할 시각(ms) */
    lastAct: Date.now(),
    mood: '',
    moodAt: 0,
    heardAt: 0,
    boot: 0,
    lastGate: 0,
    dispOn: ''
  };

  function now() { return Date.now(); }
  function el(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function srcFor(k, fmt) { return 'assets/rekki-3d-' + k + '.' + (fmt || 'webm') + '?v=' + V; }
  function srcDisp(k, fmt) { return 'assets/rekki-' + k + '.' + (fmt || 'webm') + '?v=' + V; }
  /* 긴급출동 클립은 '지금 레키 영상이 실제로 흐르는 형식'을 그대로 따른다 —
     투명 VP9 을 그리는 브라우저면 webm, 아이폰 사파리처럼 못 그리면 mp4. */
  function dispFmt() {
    try {
      var v = document.querySelector('#rk-vs video.vs-hero-3d:not(.vs-dp)');
      var src = (v && (v.currentSrc || v.getAttribute('src'))) || '';
      if (/\.mp4(\?|$)/i.test(src)) return 'mp4';
      if (/\.webm(\?|$)/i.test(src)) return 'webm';
    } catch (e0) {}
    return S.alpha === false ? 'mp4' : 'webm';
  }

  global.RK3D_CLIPS = CLIPS.slice();
  global.RK3D_SRC = srcFor;
  global.RK3D_MP4 = true;

  /* ── 알파 지원 확인 ──────────────────────────────────────────────────── */
  function probeAlpha(done) {
    var RK = global.rkRekki3D;
    if (RK && RK.decided) { S.alpha = !!RK.live && !RK.mp4; done(); return; }
    if (S.alpha !== null) { done(); return; }
    var v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.preload = 'auto'; v.style.cssText = 'position:fixed;left:-9999px;top:0;width:8px;height:8px;opacity:0';
    var fin = function (ok) {
      if (S.alpha !== null) return;
      S.alpha = !!ok;
      try { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); } catch (e0) {}
      done();
    };
    v.addEventListener('loadeddata', function () {
      try { v.currentTime = 0.08; } catch (e1) {}
    });
    v.addEventListener('seeked', function () {
      setTimeout(function () {
        try {
          var c = document.createElement('canvas');
          c.width = 32; c.height = 24;
          var x = c.getContext('2d');
          x.clearRect(0, 0, 32, 24);
          x.drawImage(v, 0, 0, 32, 24);
          fin(x.getImageData(1, 1, 1, 1).data[3] < 40);
        } catch (e2) { fin(false); }
      }, 90);
    });
    v.addEventListener('error', function () { fin(false); });
    v.src = srcFor('idle-listen', 'webm');
    document.body.appendChild(v);
    setTimeout(function () { fin(false); }, 5000);
  }

  /* ── 무대(영상 자리) 만들기 ─────────────────────────────────────────── */
  function mountHost(name, box) {
    if (!box || S.hosts[name]) return;
    var h = { box: box, els: {}, cur: '' };
    S.hosts[name] = h;
    if (!S.alpha) { try { box.classList.add('rk3dm'); } catch (e0) {} }
    CLIPS.forEach(function (k) {
      var v = document.createElement('video');
      v.className = 'gt-rk-v rk3dv';
      v.muted = true; v.loop = true; v.defaultMuted = true;
      v.setAttribute('muted', ''); v.setAttribute('loop', ''); v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.setAttribute('disablepictureinpicture', ''); v.tabIndex = -1;
      v.preload = EAGER[k] ? 'auto' : 'none';
      v.src = srcFor(k, S.alpha ? 'webm' : 'mp4');
      v.dataset.k = k;
      box.appendChild(v);
      h.els[k] = v;
    });
    show(name, 'idle-listen');
  }

  function show(name, key) {
    var h = S.hosts[name];
    if (!h || !h.els[key]) return;
    if (h.cur === key) { var c = h.els[key]; if (c.paused) { try { c.play().catch(function () {}); } catch (e0) {} } return; }
    h.cur = key;
    S.want[name] = key;
    CLIPS.forEach(function (k) {
      var v = h.els[k];
      if (!v) return;
      if (k === key) {
        v.classList.add('on', 'is-on');
        try { if (v.preload !== 'auto') { v.preload = 'auto'; v.load(); } } catch (e1) {}
        try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
      } else {
        v.classList.remove('on', 'is-on');
      }
    });
    setTimeout(function () {
      if (S.hosts[name] !== h || h.cur === key) return;
      CLIPS.forEach(function (k) {
        var v = h.els[k];
        if (v && k !== h.cur) { try { v.pause(); } catch (e3) {} }
      });
    }, 340);
  }

  function flash(name, key, ms) {
    var until = now() + (ms || 1200);
    S.hold[key] = Math.max(S.hold[key] || 0, until);
    track();
  }

  /* ── 상황 읽기 ──────────────────────────────────────────────────────── */
  function vsState() {
    var vs = el('rk-vs');
    return vs ? (vs.getAttribute('data-st') || '') : '';
  }
  function moodNow() {
    var vs = el('rk-vs');
    var m = vs ? (vs.getAttribute('data-rk-mood') || '') : '';
    return m;
  }
  function moodClip(m) {
    if (m === 'sad') return 'sad';
    if (m === 'empathy' || m === 'urgent' || m === 'hazard') return 'empathy';
    if (m === 'joy' || m === 'laugh' || m === 'cheer' || m === 'playful') return 'happy';
    if (m === 'think' || m === 'curious') return 'thinking';
    if (m === 'hear') return 'perk-up';
    return '';
  }
  function karaokeOn() {
    try {
      if (document.body && document.body.classList.contains('rk-karaoke')) return true;
    } catch (e0) {}
    var r = el('rkyo');
    if (r) return r.classList.contains('rkk-on') && !r.hidden;
    return !!document.querySelector('.rkk-on');
  }
  function musicOn() {
    /* 라디오·인터넷 방송 재생 중(#rkr-state.on) 또는 TV 패널에 유튜브 영상이 떠 있을 때 */
    var st = el('rkr-state');
    if (st && st.classList.contains('on')) return true;
    var rad = el('rktx-rad');
    if (rad && rad.classList.contains('rkr-on')) return true;
    /* 유튜브 전용 창(사용자가 직접 튼 것)만 — 대문 TV 가 채널을 돌리며 틀어 두는 영상은 빼야
       레키가 하루 종일 이어폰을 끼고 있지 않는다 */
    var yt = document.querySelector('#rktx-body iframe[src*="youtube"], #rktx-frame iframe[src*="youtube"], #rk-yt iframe[src*="youtube"]');
    if (yt && !(yt.closest && yt.closest('#rk-gate'))) {
      try {
        var r = yt.getBoundingClientRect();
        if (r.width > 40 && r.height > 40) return true;
      } catch (e1) {}
    }
    return false;
  }
  function idleKey() {
    return (now() - S.lastAct > 12000) ? 'idle-low' : 'idle-listen';
  }
  function held(key) {
    return (S.hold[key] || 0) > now();
  }

  /* ── 긴급출동 상황 읽기 (v755) ─────────────────────────────────────────
     고객이 말한 말에서만 넓게 읽고(사고·견인 포함), 레키 답변에서는 좁게 읽는다
     (레키는 인사말에도 '사고'를 달고 다니므로 답변으로 사고 클립을 띄우면 늘 떠 버린다). */
  var RX_USER = [
    [DISPATCH.crash, /사고|추돌|충돌|박았|박혔|찌그러|쿵|전복|긁혔|긁었|접촉사고|사고났/],
    ['tow', /견인|구난|끌어|끌고|끌어가|옮겨|운반|트레일러|탑차|장롱/],
    [DISPATCH.battery, /배터리|밧데리|베터리|방전|시동|점프|부스터|배터리없|시동안/],
    [DISPATCH.tire, /타이어|타야|펑크|바퀴|공기압|휠/],
    [DISPATCH.fuel, /주유|급유|기름|연료|경유|휘발유|디젤|가스|lpg|주입/],
    [DISPATCH.unlock, /잠금|잠겼|잠궈|잠가|열쇠|차키|키를|키가|스마트키|문이안|문안열|락/]
  ];
  var RX_AI = [
    [DISPATCH.battery, /배터리|밧데리|베터리|방전|점프/],
    [DISPATCH.tire, /타이어|펑크|공기압/],
    [DISPATCH.fuel, /주유|급유|연료|기름/],
    [DISPATCH.unlock, /잠금|잠김|열쇠|차키/],
    ['tow', /견인|구난/]
  ];

  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '');
  }

  function scanDispatch(text, fromAI) {
    var s = norm(text);
    if (!s) return '';
    var table = fromAI ? RX_AI : RX_USER;
    for (var i = 0; i < table.length; i++) {
      if (table[i][1].test(s)) return table[i][0];
    }
    return '';
  }

  function dispClip(key) {
    if (!key) return '';
    if (key === 'tow') return DISPATCH.tow || DISPATCH.crash;   /* 견인 클립이 오면 그때 연결 */
    return key;
  }

  function fireDispatch(key, ms) {
    var clip = dispClip(key);
    if (!clip) return;
    DISP.key = clip;
    DISP.until = now() + (ms || DISP_HOLD_USER);
    DISP.shownAt = now();
    S.lastAct = now();
    try { track(); } catch (eF) {}
  }

  /* ── 무대에 올리기 / 내리기 ───────────────────────────────────────────── */
  function face() {
    return el('vs-face') || document.querySelector('#rk-vs .vs-hero-in') || el('rk-vs');
  }

  function ensureDisp(clip) {
    var v = DISP.els[clip];
    if (v) return v;
    var f = face();
    if (!f) return null;
    v = document.createElement('video');
    v.className = 'vs-hero-3d vs-dp z-top';
    v.muted = true; v.loop = true; v.defaultMuted = true;
    v.setAttribute('muted', ''); v.setAttribute('loop', ''); v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.setAttribute('disablepictureinpicture', '');
    v.tabIndex = -1;
    v.preload = 'auto';
    v.dataset.k = clip;
    v.src = srcDisp(clip, dispFmt());
    f.appendChild(v);
    DISP.els[clip] = v;
    return v;
  }

  function showDisp(clip) {
    var vs = el('rk-vs');
    if (!vs) return;
    var v = ensureDisp(clip);
    if (!v) return;
    if (DISP.cur !== clip) {
      for (var k in DISP.els) {
        if (k !== clip) { try { DISP.els[k].classList.remove('on'); DISP.els[k].pause(); } catch (e0) {} }
      }
      DISP.cur = clip;
    }
    try { vs.classList.add('rk-dp'); } catch (e1) {}
    if (!v.classList.contains('on')) {
      v.classList.add('on');
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    } else if (v.paused) {
      try { v.play().catch(function () {}); } catch (e3) {}
    }
  }

  function hideDisp() {
    var vs = el('rk-vs');
    if (vs) { try { vs.classList.remove('rk-dp'); } catch (e0) {} }
    for (var k in DISP.els) {
      try { DISP.els[k].classList.remove('on'); DISP.els[k].pause(); } catch (e1) {}
    }
    DISP.cur = '';
    DISP.key = '';
    DISP.until = 0;
  }

  /* 다른 모듈·검사에서 부를 수 있게 */
  global.RK3D_DISPATCH = DISPATCH;


  function resolve(st, emo) {
    if (karaokeOn()) return 'karaoke';
    var m = moodNow();
    if (m && m !== S.mood) { S.mood = m; S.moodAt = now(); }
    var mc = moodClip(m);
    /* 방금 정해진 표정(울음·공감·웃음)은 말하는 중에도 먼저 보여 준다 —
       "슬플 때 울고"가 말이 끝날 때까지 미뤄지지 않게 (9초 뒤엔 말하기로 돌아간다) */
    if (mc && now() - S.moodAt < 9000) return mc;
    if (st === 'answer' || st === 'speak') return emo || 'speaking';
    if (st === 'think') return 'thinking';
    if (emo) return emo;
    if (held('perk-up')) return 'perk-up';
    if (held('sad')) return 'sad';
    if (held('happy')) return 'happy';
    if (held('empathy')) return 'empathy';
    if (held('thinking')) return 'thinking';
    if (musicOn()) return 'music';
    return idleKey();
  }

  /* 대문은 대화가 없으니 표정·음악·시무룩만 */
  function resolveGate() {
    if (karaokeOn()) return 'karaoke';
    if (held('happy')) return 'happy';
    if (held('perk-up')) return 'perk-up';
    if (musicOn()) return 'music';
    return idleKey();
  }

  function wantRoom() { return resolve(vsState(), global.rkRekki3D && global.rkRekki3D.emo); }

  /* ── 3D 엔진(상담방) 연결 ───────────────────────────────────────────── */
  global.RK3D_PICK = function (st, RK) {
    try {
      var vs = el('rk-vs');
      if (vs && !vs.hidden && (st === 'answer' || st === 'speak' || st === 'think')) S.lastAct = now();
      return resolve(st, RK && RK.emo);
    } catch (e) { return 'idle-listen'; }
  };

  function roomShow(key) {
    var RK = global.rkRekki3D;
    if (RK && RK.live && typeof RK.show === 'function' && RK.els && RK.els[key]) {
      try { RK.show(key); } catch (e0) {}
    }
  }

  /* ── 한 바퀴 ────────────────────────────────────────────────────────── */
  function track() {
    try { hookSub(); } catch (eHk) {}
    try { if (typeof guard3d === 'function') guard3d(); } catch (eGd) {}
    var gateBox = document.querySelector('#rk-gate .gt-rk-box');
    if (gateBox && !S.hosts.gate) { mountHost('gate', gateBox); }
    /* v768 — 3D 클립이 대문에 올라가면 옛 2D 레키(몸 그림·관절 팔·얼굴 오버레이)를 확실히 증긴다 */
    if (gateBox) {
      try {
        var gv = S.hosts.gate && S.hosts.gate.els ? S.hosts.gate.els[S.hosts.gate.cur] : null;
        if (gv && gv.classList.contains('is-on')) gateBox.classList.add('rk3d-on');
      } catch (eG3) {}
    }

    if (S.alpha === null) return;

    var room = el('rk-vs');
    var roomOpen = !!(room && !room.hidden);

    /* 긴급출동 상황 클립 — 말한 순간부터 12초(레키 답변이면 9초) 보여 준다 */
    if (DISP.until > now()) {
      if (roomOpen) showDisp(DISP.key);
      else { var dv = DISP.els[DISP.cur]; if (dv && !dv.paused) { try { dv.pause(); } catch (ePz) {} } }
    } else if (DISP.cur) hideDisp();

    if (roomOpen) {
      var rk = wantRoom();
      roomShow(rk);
      if (S.hosts.room && S.hosts.room.cur !== rk) show('room', rk);
    }
    if (S.hosts.gate) {
      var g = resolveGate();
      if (S.hosts.gate.cur !== g) show('gate', g);
      /* 대문이 화면에 없으면 영상을 멈춰 데이터·배터리를 아낀다 */
      var vis = gateBox && gateBox.getClientRects().length > 0;
      if (!vis) { CLIPS.forEach(function (k) { try { S.hosts.gate.els[k].pause(); } catch (e1) {} }); }
      else {
        var cur = S.hosts.gate.els[S.hosts.gate.cur];
        if (cur && cur.paused) { try { cur.play().catch(function () {}); } catch (e2) {} }
      }
    }
  }

  /* ── 손짓·말에 반응 ─────────────────────────────────────────────────── */
  function touch() { S.lastAct = now(); }

  global.addEventListener('rk3d:heard', touch);
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#rk-vs,#rk-gate')) touch();
    }, { passive: true });
  });

  /* 대문 레키를 톡 누르면(간지럼) 반가운 표정 */
  try {
    var gt = el('gt-rk');
    if (gt) {
      new MutationObserver(function () {
        if (gt.classList.contains('tickle')) flash('gate', 'happy', 900);
      }).observe(gt, { attributes: true, attributeFilter: ['class'] });
    }
  } catch (eO) {}

  /* 사용자가 말을 걸면 귀 쫑긋 + 긴급출동 상황 읽기 — 기존 자막 함수(rkVsSub)를 감싼다.
     v759b: 자막 함수는 다른 모듈이 나중에 정의하거나 다시 감싸므로, 0.6초마다 한 번씩
     '지금 것'을 감싸는지 확인한다(그래야 고객 말이 어느 경로로 들어와도 읽힌다). */
  var hookedSub = null;
  function makeSubHook(prevSub) {
    var w = function (t) {
      var s = String(t == null ? '' : t);
      /* 상담방이 닫혀 있으면 자막이 흘러도 '가만히 있는' 것으로 친다 —
         대문 레키가 혼자 시무룩해지지 않게 */
      var vs = el('rk-vs');
      var open = !!(vs && !vs.hidden);
      if (!open) return prevSub.apply(this, arguments);
      if (/^\s*\[(me|mic|wait|idle|hear)\]/i.test(s)) {
        touch();
        if (!/^\s*\[idle\]/i.test(s)) flash('room', 'perk-up', 2600);
      } else if (/^\s*\[ai\]/i.test(s)) {
        touch();
      }
      /* v755 — 고객이 말한 상황이면 그 출동 모습으로 (레키 답변에서도 좁게 읽는다) */
      try {
        var body = s.replace(/^\s*\[[a-z]+\]\s*/i, '');
        var mine = /^\s*\[(me|mic)\]/i.test(s);
        var key = scanDispatch(body, !mine);
        if (key) {
          /* 고객이 말하면 12초, 레키 답변에서 읽으면 9초 — 같은 클립을 또 만나면 이어서 보여 준다 */
          if (mine) fireDispatch(key, DISP_HOLD_USER);
          else if (key !== DISP.key) fireDispatch(key, DISP_HOLD_AI);
        }
      } catch (eD) {}
      return prevSub.apply(this, arguments);
    };
    w.__dpHook = 1;
    return w;
  }
  function hookSub() {
    var cur = global.rkVsSub;
    if (typeof cur !== 'function' || cur.__dpHook || cur === hookedSub) return;
    hookedSub = makeSubHook(cur);
    global.rkVsSub = hookedSub;
  }
  hookSub();

  /* ── 불투명 MP4 폴백 모양 — 카드 한 장처럼 보이게 ────────────────────── */
  function injectCss() {
    if (el('rk3dm-css')) return;
    var st = document.createElement('style');
    st.id = 'rk3dm-css';
    st.textContent =
      '#rk-vs.rk3dm .vs-hero-3d{background:#f7fbff;border-radius:16px;}' +
      '#rk-gate .gt-rk-box.rk3dm video.gt-rk-v{background:#f7fbff;border-radius:12px;}' +
      '#rk-gate .gt-rk-box video.rk3dv{position:absolute;inset:0;width:100%;height:100%;' +
        'object-fit:contain;object-position:50% 100%;opacity:0;transition:opacity .26s;' +
        'pointer-events:none;filter:drop-shadow(0 3px 6px rgba(2,40,90,.2));will-change:opacity;}' +
      '#rk-gate .gt-rk-box video.rk3dv.is-on{opacity:1;}' +
      /* v755 — 긴급출동 클립이 올라와 있는 동안에는 기존 상태 클립을 가린다 */
      '#rk-vs.rk-dp .vs-hero-3d{opacity:0 !important;}' +
      '#rk-vs.rk-dp .vs-hero-3d.vs-dp.on{opacity:1 !important;}' +
      '#rk-vs .vs-hero-3d.vs-dp.z-top{z-index:6;}' +
      /* v764 — 출동·구난 클립은 좁은 1:1 칸에서도 좌우가 잘리지 않게 통째로 */ +
      '#rk-vs video.vs-hero-3d.vs-dp{object-fit:contain !important;object-position:50% 100%;background:transparent !important;}' + '';
    document.head.appendChild(st);
  }

  /* ── 시작 ───────────────────────────────────────────────────────────── */
  function start() {
    if (S.boot) return;
    S.boot = 1;
    try { injectCss(); } catch (eC) {}
    probeAlpha(function () {
      /* 상담방은 기존 엔진(m88722)이 만든 영상 자리를 그대로 쓴다 */
      var RK = global.rkRekki3D;
      if (RK && RK.els) { S.hosts.roomOwnedByRK = true; }
      try { track(); } catch (e0) {}
      S.timer = setInterval(function () { try { track(); } catch (e1) {} }, 600);
    });
  }

  /* ══ v770 — 2D·3D 겹침 0 감독 ══════════════════════════════════════════
     사장님 제보 「레키 휠 돌때 겹치는 부분있어」 → 앱 쪽은 3D 클립이 «실제로 그려지는»
     동안 옛 2D 바퀴 PNG·관절 팔·차체 그림이 위/아래 어느 쪽으로도 비치면 안 되고,
     같은 무대에 3D 영상은 «한 편만» 살아 있어야 한다.
     ① 3D 클립이 흐르는 즉시 대문 rk3d-on · 대화방 rk3d 를 붙인다(알파 확인 전에도 →
        확인이 늦어 2D 바퀴가 3D 영상 위에서 도는 순간을 없앤다).
     ② 같은 무대에서 3D 영상 두 편이 동시에 «켜짐»이면 한 편(출동 클립 우선)만 남기고
        나머지는 그 자리에서 감춘다. 한 편뿐이면 인라인 흔적을 지워 CSS 에 맡긴다.
     · 클래스 «제거»는 하지 않는다 — 2D 폴백은 엔진(m88722·rk-3dstate)이 정한다(깜빡임 0). */
  var G3D = { on: false, at: 0 };
  function isClip(v) {
    return !!(v && v.tagName === 'VIDEO' &&
      (v.classList.contains('rk3dv') || v.classList.contains('gt-rk-v') || v.classList.contains('vs-hero-3d')));
  }
  function clipOn(v) { return !!(v.classList.contains('is-on') || v.classList.contains('on')); }
  /* 살아 있는(실제로 그려지는) 3D 클립 한 편 */
  function liveClip(box) {
    if (!box) return null;
    var vids = box.querySelectorAll('video'), i, v;
    for (i = 0; i < vids.length; i++) {
      v = vids[i];
      if (!isClip(v) || !clipOn(v)) continue;
      if (v.paused || v.readyState < 2 || v.style.display === 'none') continue;
      return v;
    }
    return null;
  }
  /* 두 편 이상 켜져 있으면 한 편만 */
  function oneOnly(box) {
    if (!box) return;
    var vids = box.querySelectorAll('video'), ons = [], i, v;
    for (i = 0; i < vids.length; i++) { v = vids[i]; if (isClip(v) && clipOn(v)) ons.push(v); }
    if (ons.length < 2) {
      for (i = 0; i < vids.length; i++) {
        v = vids[i];
        if (isClip(v) && v.style.display === 'none') { try { v.style.display = ''; } catch (e0) {} }
      }
      return;
    }
    var keep = null;
    for (i = 0; i < ons.length; i++) { if (ons[i].classList.contains('vs-dp')) keep = ons[i]; }
    if (!keep) keep = ons[ons.length - 1];
    for (i = 0; i < ons.length; i++) {
      v = ons[i];
      if (v === keep) { try { if (v.style.display === 'none') v.style.display = ''; } catch (e2) {} continue; }
      /* 이미 CSS(예: .rk-dp 투명)로 가려져 있는 클립은 건드리지 않는다 —
         출동 클립이 끝나는 순간 상태 클립이 400ms 비는 일이 없게 */
      var op = 1;
      try { op = parseFloat(getComputedStyle(v).opacity); } catch (e3) {}
      if (!(op > 0.05)) continue;
      try { v.style.display = 'none'; } catch (e1) {}
    }
  }
  function guard3d() {
    try {
      var gb = document.querySelector('#rk-gate .gt-rk-box');
      if (gb) {
        oneOnly(gb);
        if (!gb.classList.contains('rk3d-on') && liveClip(gb)) gb.classList.add('rk3d-on');
      }
      var room = el('rk-vs'), faceEl = el('vs-face');
      if (room && faceEl) {
        oneOnly(faceEl);
        if (!room.classList.contains('rk3d') && liveClip(faceEl)) {
          room.classList.add('rk3d');
          try { faceEl.classList.add('rk3d-on'); } catch (eR) {}
        }
        /* 안전망 — 알파를 못 그리는 브라우저에서 엔진이 2D 폴백을 골랐는데(=.rk3d 없음)
           .rk3d-on 만 남아 있으면 무대가 비어 버린다 → 그때만 .rk3d-on 을 거둔다. */
        else if (!room.classList.contains('rk3d') && S.alpha === false &&
                 faceEl.classList.contains('rk3d-on') && !faceEl.querySelector('video.vs-hero-3d.on')) {
          try { faceEl.classList.remove('rk3d-on'); } catch (eF) {}
        }
      }
    } catch (eG) {}
    G3D.at = now();
  }
  var guardTimer = setInterval(guard3d, 400);
  guard3d();

  global.RK3D_GUARD = {
    run: guard3d,
    state: function () {
      var gb = document.querySelector('#rk-gate .gt-rk-box');
      var room = el('rk-vs'), faceEl = el('vs-face');
      var g = liveClip(gb), r = liveClip(faceEl);
      return {
        gateRk3dOn: !!(gb && gb.classList.contains('rk3d-on')), gateLive: g ? (g.currentSrc || '').split('/').pop() : '',
        roomRk3d: !!(room && room.classList.contains('rk3d')), roomLive: r ? (r.currentSrc || '').split('/').pop() : '',
        onClips: (function () {
          var out = [];
          [gb, faceEl].forEach(function (b) {
            if (!b) return;
            var vs = b.querySelectorAll('video'), i;
            for (i = 0; i < vs.length; i++) if (isClip(vs[i]) && clipOn(vs[i])) out.push((vs[i].currentSrc || '').split('/').pop() + (vs[i].style.display === 'none' ? ' [hidden]' : ''));
          });
          return out;
        })()
      };
    },
    stop: function () { if (guardTimer) { clearInterval(guardTimer); guardTimer = 0; } }
  };

  global.RK3D = {
    version: V,
    clips: CLIPS,
    state: function () { return { alpha: S.alpha, want: S.want, hold: S.hold, lastAct: S.lastAct }; },
    show: function (name, key) { show(name, key); },
    resolve: function (st, emo) { return resolve(st, emo); },
    flash: flash,
    dispatch: function (key, ms) { if (!key) { hideDisp(); return; } fireDispatch(key, ms); },
    dispatchState: function () { return { key: DISP.key, cur: DISP.cur, until: DISP.until, els: Object.keys(DISP.els) }; },
    clear: function () { S.hold = {}; S.lastAct = now(); },
    stop: function () { if (S.timer) { clearInterval(S.timer); S.timer = 0; } S.boot = 0; },
    start: start
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
