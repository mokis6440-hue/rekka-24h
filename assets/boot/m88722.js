/* m88722 — index.html L88722 에서 분리 (v621) */
(function () {
  var VS = document.getElementById('rk-vs');
  var face = document.getElementById('vs-face');
  if (!VS || !face) return;

  /* 생각 중(thinking) 클립은 차체가 옆으로 늘어나 보여 사장님 지시(#83807)로 쓰지 않는다 —
     대기(idle-listen)와 100% 같은 차체에 3D '···' 배지만 띄운다. */
  /* v751 — 상태 감독(rk-3dstate-v751.js)이 열 가지 클립을 넘겨준다 */
  var ORDER = (window.RK3D_CLIPS && window.RK3D_CLIPS.length)
    ? window.RK3D_CLIPS.slice() : ['idle-listen', 'speaking', 'empathy', 'happy'];
  var BASE = 'assets/rekki-mascot/rekki_hair_official.webp?v=600';
  var RK = { els: {}, cur: '', emo: '', live: false, decided: false, on: false, started: false, shown: false };
  try { window.rkRekki3D = RK; } catch (e0) {}

  /* ── 옛 상태 그림(입 지운 2D PNG)을 부르던 자리도 새 3D PNG 로 — 어떤 경로로도 옛 그림이 뜨지 않게 ── */
  try {
    if (window.RK_VS_HERO_IMG) {
      for (var kk in window.RK_VS_HERO_IMG) window.RK_VS_HERO_IMG[kk] = BASE;
    }
  } catch (e1) {}

  function dropOldArt() {
    try {
      var oi = face.querySelectorAll('.vs-breathe img, .vs-wave img');
      for (var i = 0; i < oi.length; i++) oi[i].removeAttribute('src');
    } catch (eDA) {}
  }

  ORDER.forEach(function (k) {
    var v = document.createElement('video');
    v.className = 'vs-hero-3d';
    v.muted = true;
    v.loop = true;
    v.setAttribute('muted', '');
    v.setAttribute('loop', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.setAttribute('preload', 'none');
    v.setAttribute('aria-hidden', 'true');
    v.setAttribute('disablepictureinpicture', '');
    v.setAttribute('tabindex', '-1');
    /* v590 — 말하기 클립만 '하마 입'으로 교체됐다. 나머지 클립은 v588b 그대로(같은 파일을 다시 받지 않게). */
    /* v592 — idle-listen·happy 클립은 손가락 틈새 흰 알파 잔여 픽셀을 보정해 다시 인코딩했다
       v593(#86336) — 네 클립 모두 크레인 붐대 사이 삼각형 틈새의 흰 바탕과 외곽 흰 테두리를 지워 다시 인코딩했다 */
    v.src = (typeof window.RK3D_SRC === 'function')
      ? window.RK3D_SRC(k, 'webm') : ('assets/rekki-3d-' + k + '.webm?v=595b');
    v.addEventListener('playing', onPlaying);
    face.appendChild(v);
    RK.els[k] = v;
  });
  dropOldArt();

  /* 영상이 정말 흐르기 시작했을 때만 아래 그림을 감춘다 */
  function onPlaying() {
    if (RK.shown) return;
    RK.shown = true;
    try { face.classList.add('rk3d-on'); } catch (eOP) {}
  }

  function play(k) {
    var v = RK.els[k];
    if (!v) return;
    try {
      var p = v.play();
      if (p && p['catch']) p['catch'](function () {});
    } catch (e2) {}
  }
  function show(key) {
    key = (RK.els[key]) ? key : 'idle-listen';
    if (RK.cur === key) { if (RK.on && RK.els[key].paused) play(key); return; }
    RK.cur = key;
    ORDER.forEach(function (k) {
      var v = RK.els[k];
      if (!v) return;
      if (k === key) {
        v.classList.add('on');
        try { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } } catch (e3) {}
        play(k);
      } else {
        v.classList.remove('on');
        setTimeout(function () {
          try { if (RK.cur !== k) { v.pause(); } } catch (e4) {}
        }, 320);
      }
    });
  }
  RK.show = show;

  /* ── 알파(투명) 지원 확인 — 영상 한 장을 캔버스에 그려 모서리 알파를 본다 ──
     VP9 알파를 못 그리는 브라우저(사파리)는 여기서 걸러져 PNG 로 내려간다.
     음성 창을 처음 열 때 딱 한 번만 확인한다(대문에서는 영상을 받지 않는다). */
  var probe = RK.els['idle-listen'];
  function probeAlpha() {
    try {
      if (!probe.videoWidth) return false;
      var c = document.createElement('canvas');
      c.width = 32; c.height = 24;
      var x = c.getContext('2d');
      x.clearRect(0, 0, 32, 24);
      x.drawImage(probe, 0, 0, 32, 24);
      var d = x.getImageData(1, 1, 1, 1).data;
      return d[3] < 40;
    } catch (e5) { return false; }
  }
  function decide(ok) {
    if (RK.decided) return;
    RK.decided = true;
    RK.live = !!ok;
    if (ok) {
      VS.classList.add('rk3d');
      show(pick(VS.getAttribute('data-st') || 'idle'));
      /* 대화가 이어질 것이므로 나머지 표정은 미리 받아 둔다 */
      setTimeout(function () {
        ORDER.forEach(function (k) {
          var v = RK.els[k];
          if (!v || v === probe || v.preload !== 'none') return;
          try { v.preload = 'auto'; v.load(); } catch (ePF) {}
        });
      }, 900);
    } else if (window.RK3D_MP4 && typeof window.RK3D_SRC === 'function') {
      /* v751 — 사파리(iOS)처럼 알파 VP9 를 못 그리는 브라우저는 같은 그림의
         불투명 MP4(카드색 #f7fbff)로 내려간다. 2D 그림 폴백은 쓰지 않는다. */
      ORDER.forEach(function (k) {
        var v = RK.els[k];
        if (!v) return;
        try { v.src = window.RK3D_SRC(k, 'mp4'); v.load(); } catch (eM) {}
      });
      RK.live = true; RK.mp4 = true;
      try { VS.classList.add('rk3d', 'rk3dm'); } catch (eM2) {}
      show(pick(VS.getAttribute('data-st') || 'idle'));
    } else {
      VS.classList.remove('rk3d');
    }
    try { window.rkRekki3DReady = true; } catch (e6) {}
  }
  function startProbe() {
    if (RK.started) return;
    RK.started = true;
    probe.preload = 'auto';
    probe.addEventListener('loadeddata', function () {
      try { probe.currentTime = 0.08; } catch (e7) {}
    });
    probe.addEventListener('seeked', function () {
      setTimeout(function () { decide(probeAlpha()); }, 80);
    });
    probe.addEventListener('error', function () { decide(false); });
    play('idle-listen');
    setTimeout(function () { if (!RK.decided) decide(probeAlpha()); }, 2600);
    setTimeout(function () { if (!RK.decided) decide(false); }, 6000);
  }

  /* ── 상태 → 영상 ─────────────────────────────────────────────────────── */
  function pick(st) {
    if (typeof window.RK3D_PICK === 'function') {
      try { return window.RK3D_PICK(st, RK); } catch (eP) {}
    }
    if (st === 'think') return 'idle-listen';
    if (st === 'answer' || st === 'speak') return RK.emo || 'speaking';
    return 'idle-listen';
  }
  var prevHero = window.rkVsHeroImg;
  window.rkVsHeroImg = function (st) {
    try { if (typeof prevHero === 'function') prevHero.apply(this, arguments); } catch (e8) {}
    dropOldArt();                       /* 아래층(2D) 코드가 주소를 되살려도 다시 비운다 */
    if (RK.live) show(pick(st));
    return undefined;
  };

  /* ── 레키 답변 낱말로 감정 읽기 ───────────────────────────────────────── */
  var EMPATHY = /사고|고장|긴급|다쳤|다치|부상|위험|걱정|속상|힘들|힘드|불편|지연|늦어|늦었|죄송|안타깝|아쉽|실망|피해|침수|폭설|화재|막혀|멈춰|죽|사망|고생|어렵|문제가|불가|안 돼|안되/;
  var HAPPY = /해결|완료|도착|감사|고맙|반가|다행|좋겠|축하|환영|도와드릴|준비|찾았|확인됐|성공|기쁘|잘했|최고|가능해요|맞아요|네,?\s*바로|출발/;
  function classify(txt) {
    var s = String(txt == null ? '' : txt);
    if (!s) return '';
    if (EMPATHY.test(s)) return 'empathy';
    if (HAPPY.test(s)) return 'happy';
    return '';
  }
  var prevSub = window.rkVsSub;
  if (typeof prevSub === 'function') {
    window.rkVsSub = function (txt) {
      var s = String(txt == null ? '' : txt);
      try {
        if (/^\s*\[ai\]/.test(s)) {
          var t = s.replace(/^\s*\[ai\]\s*/, '');
          if (t) RK.emo = classify(t);
        } else if (/^\s*\[(me|mic|wait|idle)\]/.test(s)) {
          RK.emo = '';
        }
      } catch (e9) {}
      return prevSub.apply(this, arguments);
    };
  }
  var prevPaint = window.rkVsPaintAns;
  if (typeof prevPaint === 'function') {
    window.rkVsPaintAns = function (t) {
      try {
        var c = classify(t);
        if (c) {
          RK.emo = c;
          if (RK.live && RK.cur !== 'thinking') show(c);
        }
      } catch (eA) {}
      return prevPaint.apply(this, arguments);
    };
  }

  /* ── 창을 열면 시작, 닫으면 멈춘다(배터리·데이터) ─────────────────────── */
  function syncPlay() {
    var open = !VS.hidden;
    RK.on = open;
    if (!open) {
      ORDER.forEach(function (k) { try { RK.els[k].pause(); } catch (eB) {} });
      return;
    }
    if (!RK.decided) { startProbe(); return; }
    if (RK.live) show(pick(VS.getAttribute('data-st') || 'idle'));
  }
  try {
    new MutationObserver(syncPlay).observe(VS, { attributes: true, attributeFilter: ['hidden', 'class', 'data-st'] });
  } catch (eC) {}
  syncPlay();
})();