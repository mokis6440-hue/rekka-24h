/*! rk-v906-orb.js — v906 (100번 · 102번) «드래그 3D 구슬 레키 #rkOrb 통합»
   목인수 님 확정 원문(#230797 · #230834 · #230847 · #230872 · #230898 · #230907 · #230918 · #230940 · #230969 · #230981 ·
                      #231004 · #231065 · #231080 · #231118 · #231122 · #231135 · #231149 · #231168 · #231180 · #231201 · #231223)
   ──────────────────────────────────────────────────────────────────────────────────────────────────────────
   ① 앱 전체에 구슬 레키(#rkOrb) 딱 1마리 — 화면별 «도크» 로 통일
        · 홈(말로 다 한다 오른쪽 원형 도크 #rk103Badge) = 기본 도크 (100%) · 밖으로 끌면 빈 도크에 «렉카연대 레키와 함께» · 복귀하면 즉시 숨김
        · 1:1 일반 채팅방(레키 ● 온라인) = 상단 왼쪽 옛 파란 트럭 자리 도크 (100%)
        · 1:1 음성 대화방(듣는 중 | ● 고속) = 가운데 큰 원형 무대 도크 (100%) — 가운데 정지 레키는 숨겨 중복 0
        · 레키톡톡방(.rk900-rhd 상단 레키 자리) = 도크 (85%)
   ② 구 올스타(rk-v905-allstar.js) 15종 모션 전부 이관 — 누락 0
        transform · handV(한손 물구나무+손가락V) · cap · crane · wrench · blush · winkheart · greet(wave) · wink · cheer · run · sunglasses · rockstar · lounging · thinking
        (+ 구슬 고유: base · handstand · bboy)
   ③ 크기 규칙
        · 100%: 홈(도크·자유 이동) · 1:1 채팅방(화면 안 띄운 상태) · 음성 대화방 무대 · 아무 화면 안 띄운 상태
        · 85% : 레키톡톡방 안 · 또는 대화방에서 다른 화면/시트/카드/영상(유튜브·CCTV·로드뷰·문서 등)을 띄운 상태
        · 손으로 잡아 끌거나 대답할 때만 잠깐 살짝 커짐(탄력 transition)
   ④ 글씨 자동 회피 · 답변 시 내려옴 · 85% 모드 가장자리 밀착
        · 새 답변 말풍선이 뜨면 상단 도크에서 말풍선 옆/아래 빈 공간으로 스르르 내려와 안착(손으로 끌면 수동 우선)
        · 텍스트·버튼·카드 본문 rect 를 계산해 빈 여백으로 자동 이동
        · 85% 모드에서는 가장자리(좌/우/상/하)에서 가장 넓은 빈 공간으로 최대한 밀착(화면 밖 잘림 0 · 수동 드래그 우선)
   ⑤ 홈 대문 캐러셀 카드를 고르거나 쓸어 넘기면 → 그 카드 오른쪽 팝아웃 자리(제목 높이 중앙 · ≡ 전체 위)로 이동 + 어울리는 포즈
        · 다른 카드로 쓸어 넘기면 새 카드 자리로 따라 붙고 · 스와이프가 멈춰 대기 복귀하면 «말로 다 한다» 도크로 복귀
        · 도크를 누르면 즉시 복귀 · 손가락 수동 드래그 우선
   ⑥ 드래그 반응 — 채팅 · 음성 대화 중 손으로 잡아 끌면 귀여운 표정/움직임(윙크 얼굴 + 흔들 wiggle + 말풍선 + 통통)
   검증용: window.__rkOrb = { ver, state(), motions(), oldAllstar(), dockMap(), setState(k), nextState(), startCycle(), stopCycle(),
                              work(label,ms), stopWork(), openVoice(), returnDock(), resetPos() } */
(function () {
  'use strict';
  if (window.__rkOrb && window.__rkOrb.ver === '906') return;
  window.__rk905AllStar = true;   /* 구 v905 홈 배지 올스타 순환(rk-v871-home-rekki · rk-v905-allstar) 중지 호환 플래그 */
  var VER = '906';
  var LS_KEY = 'rk906_orb_v1';
  var DEF_YF = 0.42;
  var ORB = 'assets/rekki-orb/';
  var MAS = 'assets/rekki-mascot/';
  var QO = '?v=905b';
  var QM = '?v=905b';
  var TEL = '1599-4984', TEL_DIGITS = '15994984';
  var CARD_HOLD_MS = 4200;          /* 대문 카드 위에서 대기 → 도크 복귀까지 */
  var DOCK_POP = 0.70;              /* 팝아웃 피크 반지름(구슬 지름 대비) — 화면 밖 잘림 0 계산용 */

  /* ── 모션 목록 — 구 v905 orb 상태 + 구 v905 allstar 15종 전부 이관 ───────────── */
  var ST = {
    base:      { label: '기본',                 img: ORB + 'orb_base.webp' + QO,      ms: 3600 },
    /* v936 (259번) — 홈 화면 모션 2종 추가: 통통 튀기(공식 정지컷 + CSS 콩콩) · 물구나무 V */
    bounce:    { label: '통통 튀기',              img: MAS + 'rekki_hair_official.webp?v=945', ms: 3200 },
    /* v945 (349번) — 물구나무 V: 배경 있는 polished.mp4 → 투명 VP9 알파 02_handstand_v.webm (사각·육각 잔상 0) */
    handv2:    { label: '물구나무 V',            vid: MAS + '02_handstand_v.webm?v=945', ms: 8200 },
    /* v945 (349번) — 옛 파란 트럭이 나오던 «로봇→렉카트럭 변신» 클립 제거 → 공식 로봇 «빼꼼 놀라기»로 교체(키 이름은 호환용 유지) */
    transform: { label: '빼꼼 놀라기',          vid: MAS + '03_peek_a_boo.webm?v=945', ms: 6000, old: 'transform' },
    greet:     { label: '공식 인사',             vid: MAS + '01_wave_greet.webm?v=905b', ms: 4200, old: 'wave' },
    cap:       { label: '렉카연대 로고 모자',     img: MAS + 'rekki_cap_official.webp?v=905', ms: 3600, old: 'cap' },
    handV:     { label: '조교 레키 (2)', vid: MAS + 'rekki_instructor_new.webm?v=914b', ms: 5000, old: 'handstand' },   /* v914 #237913 — 옛 한손 물구나무 영상 → 승인된 조교 레키 (2) 영상 */
    wrench:    { label: '스패너 정비 영웅',       img: MAS + 'rekki_wrench_hero.webp?v=905', ms: 3600, old: 'wrench' },
    blush:     { label: '분홍 볼 손하트',         img: MAS + 'rekki_blush_heart.webp?v=905', ms: 3600, old: 'blush' },
    winkheart: { label: '하트 눈 윙크',           img: MAS + 'rekki_wink_heart_eyes.webp?v=905', ms: 3600, old: 'winkheart' },
    crane:     { label: '크레인 번쩍',           img: ORB + 'orb_crane.webp' + QO,      ms: 3600, old: 'crane' },
    sunglasses:{ label: '선글라스',               img: MAS + 'rekki_sunglasses.webp?v=905', ms: 3600, old: 'sunglasses' },
    run:       { label: '출동 달리기',            vid: MAS + '02_run_dispatch.webm?v=901', ms: 4000, old: 'run' },
    rockstar:  { label: '락스타',                 scene: MAS + 'rockstar.webp?v=904',   ms: 4200, old: 'rockstar' },
    lounging:  { label: '누워 쉬기',              img: ORB + 'orb_lounging.webp' + QO,  ms: 3200, old: 'lounging' },
    wink:      { label: '윙크',                   vid: MAS + '10_wink.webm?v=905b',     ms: 3200, old: 'wink' },
    thinking:  { label: '생각 중',                img: ORB + 'orb_thinking.webp' + QO,  ms: 3200, old: 'thinking' },
    cheer:     { label: '응원',                   vid: MAS + '04_cheer_beacon.webm?v=905b', ms: 3400, old: 'cheer' },
    handstand: { label: '물구나무 발장구',         vid: MAS + 'rekki_handstand_kick.webm?v=914b', ms: 6000 },   /* v914 #237913 — 옛 물구나무 정지컷 → 승인된 물구나무 발장구 영상 */
    bboy:      { label: '비보잉',                 img: ORB + 'orb_bboy.webp' + QO,      ms: 3200 }
  };
  var ORDER = ['base', 'bounce', 'transform', 'greet', 'handv2', 'cap', 'handV', 'wrench', 'blush', 'winkheart', 'crane', 'sunglasses', 'run', 'rockstar', 'lounging', 'wink', 'thinking', 'cheer', 'handstand', 'bboy'];
  /* 구 올스타 15종 → #rkOrb 상태 대조표 (누락 0 확인용) */
  var OLD_ALLSTAR = [
    { id: 'transform', label: '빼꼼 놀라기(구 로봇→렉카트럭 자리)', state: 'transform' },
    { id: 'handstand', label: '한손 물구나무+손가락 V', state: 'handV' },
    { id: 'cap', label: '렉카연대 로고 모자', state: 'cap' },
    { id: 'crane', label: '크레인 번쩍', state: 'crane' },
    { id: 'wrench', label: '스패너 정비 영웅', state: 'wrench' },
    { id: 'blush', label: '분홍 볼 손하트', state: 'blush' },
    { id: 'winkheart', label: '하트 눈 윙크', state: 'winkheart' },
    { id: 'wave', label: '공식 인사', state: 'greet' },
    { id: 'wink', label: '윙크', state: 'wink' },
    { id: 'cheer', label: '응원', state: 'cheer' },
    { id: 'run', label: '출동 달리기', state: 'run' },
    { id: 'sunglasses', label: '선글라스', state: 'sunglasses' },
    { id: 'rockstar', label: '락스타', state: 'rockstar' },
    { id: 'lounging', label: '누워 쉬기', state: 'lounging' },
    { id: 'thinking', label: '생각 중', state: 'thinking' }
  ];
  /* 홈 대문 카드별 어울리는 포즈 */
  var CARD_POSE = {
    ai: 'greet', wipdispatch: 'run', 'set:docs': 'thinking', 'set:rest': 'rockstar', cctv: 'sunglasses',
    wipchat: 'winkheart', car: 'blush', feedback: 'cheer', guide: 'cap', wiproadview: 'crane',
    wipscene81: 'wrench', tr: 'transform', consent: 'handV', fee: 'thinking', scan: 'sunglasses'
  };
  var CARD_POSE_POOL = ['handV', 'blush', 'winkheart', 'wrench', 'cheer', 'cap', 'sunglasses', 'rockstar', 'crane'];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(sel, r) { try { return (r || document).querySelector(sel); } catch (e) { return null; } }
  function qa(sel, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }
  function isVis(e) {
    try {
      if (!e || !e.getClientRects().length) return false;
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.02) return false;
      var r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      if (r.bottom < 0 || r.top > (window.innerHeight || 0) || r.right < 0 || r.left > (window.innerWidth || 0)) return false;
      return true;
    } catch (e0) { return false; }
  }
  function isAndroid() {
    try { if (document.documentElement.classList.contains('rk-android')) return true; } catch (e0) {}
    return /Android/i.test(navigator.userAgent || '');
  }
  /* v926 (221①·213) — 레키 톡방(rk71-min)에서는 «레키 집» 원과 떠다니는 구슬을 둘 다 20% 축소 */
  function chatSlim() { try { return document.documentElement.classList.contains('rk71-min'); } catch (e0) { return false; } }
  function baseD() { var b = (window.innerWidth || 412) >= 900 ? 84 : 72; return chatSlim() ? +(b * 0.8).toFixed(2) : b; }   /* CSS --orb-d 와 동일 */

  var el = null, img, vid, pop, toastEl, txEl, stageEl, sceneEl, sceneImg, reactEl;
  var S = {
    built: false, state: 'base', prevState: 'base', auto: true, cycTim: 0, vt: 0, vfbTim: 0,
    side: 'right', yf: DEF_YF, def: true,
    drag: false, moved: false, pid: null, gx: 0, gy: 0, sx: 0, sy: 0, lx: 0, ly: 0, lt: 0, vx: 0, vy: 0,
    working: false, workLabel: '', workMs: 0, workFrom: 0, workTo: 0,
    peak: false, opens: 0, taps: 0, snaps: 0, lastOpen: null, lastTap: null, loads: 0,
    toastTim: 0,
    view: '', mode: 'dock', k: 1, away: false,
    answerN: 0, reacts: 0, reactUntil: 0, reactFrom: null, extraN: 0,
    pfKey: '', cardTim: 0, cardKey: '',
    anchorEl: null, anchorKind: '', obsSig: '', chatScan: false, tmSig: '', tmScan: false,
    lastAuto: null, holdTim: 0
  };
  var POS = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, spring: false };
  var TWEEN = { on: false, x0: 0, y0: 0, x1: 0, y1: 0, t0: 0, dur: 0 };
  var TILT = { a: 0, v: 0 };
  var RAF = 0, W = { tLift: 0, tRet: 0, tEnd: 0 };
  var POLL = 0;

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
      el.setAttribute('data-size', '100');
      el.innerHTML = ''
        + '<span class="rk-orb__halo" aria-hidden="true"></span>'
        + '<span class="rk-orb__disc" aria-hidden="true"></span>'
        + '<span class="rk-orb__ring" aria-hidden="true"></span>'
        + '<span class="rk-orb__flare" aria-hidden="true"></span>'
        + '<span class="rk-orb__sweep" aria-hidden="true"></span>'
        + '<span class="rk-orb__scene" aria-hidden="true"><img class="rk-orb__scene-img" alt="" draggable="false"></span>'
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
        + '<span class="rk-orb__react" aria-hidden="true"><i></i><i></i><i></i></span>'
        + '<div class="rk-orb__toast" role="status" aria-live="polite"></div>';
      (document.body || document.documentElement).appendChild(el);
    }
    img = el.querySelector('.rk-orb__img');
    vid = el.querySelector('.rk-orb__vid');
    pop = el.querySelector('.rk-orb__pop');
    stageEl = el.querySelector('.rk-orb__stage');
    toastEl = el.querySelector('.rk-orb__toast');
    txEl = el.querySelector('.rk-orb-crane__tx');
    sceneEl = el.querySelector('.rk-orb__scene');
    sceneImg = el.querySelector('.rk-orb__scene-img');
    reactEl = el.querySelector('.rk-orb__react');

    try { vid.muted = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.setAttribute('muted', ''); } catch (e0) {}
    try { img.decoding = 'async'; img.width = 512; img.height = 512; } catch (e1) {}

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

    window.addEventListener('resize', function () { onResize(); });
    window.addEventListener('orientationchange', function () { setTimeout(onResize, 140); });
    window.addEventListener('rkorb:work', function (e) {
      var d = (e && e.detail) || {};
      work(d.label || d.text || d.name, d.ms);
    });

    /* 홈 빈 도크(렉카연대 레키와 함께) 탭 → 도크 복귀 (도크 안에 구슬이 있으면 원래 버튼 동작에 맡긴다) */
    try {
      var badge = id('rk103Badge');
      if (badge && !badge.__rk906tap) {
        badge.__rk906tap = 1;
        badge.addEventListener('click', function (e) {
          if (S.view === 'home' && S.mode !== 'dock') {
            try { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e0) {}
            returnDock('docktap');
          }
        }, true);
      }
    } catch (e4) {}

    /* 스틸 컷아웃 미리 디코드 */
    try {
      for (var k in ST) {
        if (ST[k].img) { var im = new Image(); im.src = ST[k].img; }
        if (ST[k].fb) { var im2 = new Image(); im2.src = ST[k].fb; }
        if (ST[k].scene) { var im3 = new Image(); im3.src = ST[k].scene; }
      }
    } catch (e2) {}

    /* 저장 위치(도크 없는 화면용) 복원 */
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e3) {}
    if (saved && (saved.side === 'left' || saved.side === 'right')) {
      S.side = saved.side; S.yf = clamp(Number(saved.yf) || DEF_YF, 0.04, 0.96); S.def = false;
    } else {
      S.side = 'right'; S.yf = DEF_YF; S.def = true;
    }
    S.built = true; S.loads++;
    S.state = 'base'; applyState('base');
    try { document.documentElement.classList.add('rk906-on'); } catch (e6) {}
    refresh();
    schedule();
    if (!POLL) POLL = setInterval(refresh, 160);
    try { setTimeout(refresh, 60); setTimeout(refresh, 400); setTimeout(refresh, 1200); } catch (e7) {}
    return true;
  }

  /* ── 화면(who) 판정 ──────────────────────────────────────────────── */
  function activePfKey() {
    try {
      var c = q('#pfDeck .tr-pf-card.is-c');
      if (c && isVis(c)) return c.getAttribute('data-pf') || '';
      var st = id('pfStage');
      if (st) return st.getAttribute('data-active') || '';
    } catch (e0) {}
    return '';
  }
  function isHomeView() {
    var html = document.documentElement;
    if (html.getAttribute('data-rko') !== 'home') return false;
    if (!html.classList.contains('rko-home-full')) return false;
    if (html.classList.contains('rk71-min') || html.classList.contains('rk900-on') || html.classList.contains('rk104-on')) return false;
    var b = id('rk103Badge');
    if (!b || !isVis(b)) return false;
    var r = b.getBoundingClientRect();
    return r.width > 30 && r.height > 30 && r.bottom > 0 && r.top < (window.innerHeight || 0);
  }
  /* 현재 화면의 도크 좌표. 없으면 null (view:'other') */
  function ctx() {
    var html = document.documentElement;
    var W = window.innerWidth || 412, H = window.innerHeight || 915;
    /* 0) 레키톡톡방(최상위 z-index 오버레이) — 상단 레키 자리 = .rk900-rhd > .rk900-icb 뒤 */
    if (html.classList.contains('rk900-on')) {
      var tmh = q('.rk900-rhd');
      var tmroot = id('rk900Root');
      if (tmroot && isVis(tmroot)) {
        if (tmh && isVis(tmh)) {
          var tr = tmh.getBoundingClientRect();
          var tb = tmh.querySelector('.rk900-icb');
          var tbr = tb ? tb.getBoundingClientRect() : null;
          var d85 = baseD() * 0.85;
          var cx2 = tbr ? (tbr.right + 6 + d85 / 2) : (tr.left + 8 + 36 + 6 + d85 / 2);
          return { view: 'tm', cx: cx2, cy: tr.top + tr.height / 2, header: true, dockEl: tmh };
        }
        /* v930(256번) — 톡방 목록: 카드·글씨를 덮지 않게 «맨 아래 예약 자리(가운데)» 도크로 내려 앉힌다.
           (.rk900-rooms 아래 104px 예약 여백은 rk-v930-256-fix.css — 목록이 길어도 마지막 카드가 구슬 위에서 끝난다) */
        var sbl = 0;
        try { var tb = id('rk101Tab'); if (tb) sbl = parseFloat(getComputedStyle(tb).paddingBottom) || 0; } catch (eSbl) {}
        var cyList = H - sbl - 52;
        return { view: 'tmList', cx: W / 2, cy: cyList, header: false, dockEl: null };
      }
    }
    /* 0-b) v928 (243) — 레키 대화방(#rk871Room): 말풍선을 절대 덮지 않는 «입력줄 바로 위 예약 자리»(하단 중앙) 도크 */
    if (!html.classList.contains('rk104-on')) {
      var r871 = document.getElementById('rk871Room');
      if (r871 && isVis(r871)) {
        var b871 = document.getElementById('rk871InputBar');
        var br871 = b871 ? b871.getBoundingClientRect() : null;
        var cy871 = (br871 && br871.height > 10) ? (br871.top - 48) : (H - 118);
        return { view: 'r871', cx: W / 2, cy: cy871, header: false, dockEl: b871 || r871 };
      }
    }
    /* 1) 1:1 음성 대화방 («말로 다 한다» 무대) */
    if (html.classList.contains('rk104-on')) {
      var root = id('rk104Root');
      if (root && isVis(root)) {
        if (root.getAttribute('data-stage') !== 'tool') {
          var hero = id('rk104Hero');
          if (hero && isVis(hero)) {
            var hr = hero.getBoundingClientRect();
            return { view: 'voice', cx: hr.left + hr.width / 2, cy: hr.top + hr.height / 2, header: false, dockEl: hero };
          }
        }
      }
    }
    /* 2) 1:1 일반 채팅방 — v929 (249-1): 머리줄에 레키 아바타·이름을 다시 보이므로
       구슬 도크는 «입력줄 바로 위 가운데»(아래 빈 자리)로 옮긴다 (머리줄 아바타·이름을 덮지 않는다) */
    if (html.classList.contains('rk71-min')) {
      var head = q('#chatPane .rk71-head') || q('.rk71-head');
      if (head && isVis(head)) {
        var ibc = id('inputBar');
        var ibrc = ibc ? ibc.getBoundingClientRect() : null;
        var cyc = (ibrc && ibrc.height > 10) ? (ibrc.top - 48) : (H - 118);
        return { view: 'chat', cx: W / 2, cy: cyc, header: false, dockEl: ibc || head };
      }
    }
    /* 3) 홈 화면 («말로 다 한다» 오른쪽 원형 도크) */
    if (isHomeView()) {
      var b = id('rk103Badge');
      var r = b.getBoundingClientRect();
      return { view: 'home', cx: r.left + r.width / 2, cy: r.top + r.height / 2, header: false, dockEl: b };
    }
    return { view: 'other' };
  }

  /* ── 85% 축소 모드 판정 (레키톡톡방 · 또는 화면/시트/카드/영상 띄운 상태) ── */
  function isScreenUp() {
    try {
      var html = document.documentElement;
      if (html.classList.contains('rk900-on')) return true;
      if (html.classList.contains('rk104-on')) {
        var rr = id('rk104Root');
        return !!(rr && isVis(rr) && rr.getAttribute('data-stage') === 'tool');
      }
      var t = window.__talk && window.__talk.state;
      if (t && t.view && t.view !== 'home' && t.view !== 'fresh') return true;
      if (html.classList.contains('rk71-min')) {
        if (q('.rk71-pluspop.is-on') || q('.rk71-expand.is-on') || q('.rk71-archive.is-on') || q('.rk71-tray.is-on')) return true;
        var deck = id('rk71Deck');
        if (deck && qa('.rk71-card', deck).length) return true;
        if (qa('#bubbles .tr-bub video, #bubbles .tr-bub iframe, #bubbles .rk71-card, #bubbles .rk850-card').length) return true;
        if (q('.rk71-stkpop.is-on, .rk71-sticker.is-on, .rk71-vid.is-on')) return true;
      }
      /* 공통 모달/시트 */
      var mods = qa('[aria-modal="true"], dialog[open], .rk-sheet.is-on, .tr-sheet.is-on');
      for (var i = 0; i < mods.length; i++) { if (isVis(mods[i]) && mods[i] !== id('rk104Root')) return true; }
      return false;
    } catch (e) { return false; }
  }

  /* ── 크기 ─────────────────────────────────────────────────────────── */
  function computeK(c) {
    if (c.view === 'tm') return 0.85;
    if (c.view === 'r871') return 0.85;
    if (c.view === 'voice') return 1;
    if (isScreenUp()) return 0.85;
    return 1;
  }
  function applyK(k) {
    if (S.k === k) return false;
    S.k = k;
    try {
      el.setAttribute('data-size', k === 1 ? '100' : '85');
      el.style.setProperty('--orb-k', String(k));
    } catch (e) {}
    return true;
  }
  function dNow() { return baseD() * S.k; }

  /* ── 위치 · 도크 ─────────────────────────────────────────────────── */
  function metrics() {
    var w = window.innerWidth || document.documentElement.clientWidth || 412;
    var h = window.innerHeight || document.documentElement.clientHeight || 915;
    var d = el.offsetWidth || 72;
    var desktop = w >= 900;
    var top = desktop ? 44 : 58;
    var bottom = desktop ? 70 : Math.min(120, Math.max(92, Math.round(h * 0.115)));
    var gap = Math.max(6, Math.round(d * 0.36));
    return { w: w, h: h, d: d, gap: gap, top: top, bottom: bottom };
  }
  function applyPos() {
    el.style.transform = 'translate3d(' + POS.x.toFixed(2) + 'px,' + POS.y.toFixed(2) + 'px,0) translate(-50%,-50%)';
  }
  function safeDefaultY(m) {
    var y = m.h * DEF_YF;
    try {
      var cell = id('rk848CellAll');
      if (cell) {
        var r = cell.getBoundingClientRect();
        if (r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < m.h) {
          var cx = m.w - m.gap - m.d / 2;
          var reach = m.d * 0.80;
          if (r.right > cx - reach && r.left < cx + reach) {
            var cap = r.top - reach - 4;
            if (y > cap) y = cap;
          }
        }
      }
    } catch (e0) {}
    return y;
  }
  /* 도크 없는 화면(그 밖) — 기존 v905 가장자리 자석 자리 */
  function placeEdge(instant) {
    var m = metrics();
    S.side = S.side === 'left' ? 'left' : 'right';
    var x = S.side === 'left' ? m.gap + m.d / 2 : m.w - m.gap - m.d / 2;
    var wantY = S.def ? safeDefaultY(m) : S.yf * m.h;
    var y = clamp(wantY, m.top + m.d / 2, m.h - m.bottom - m.d / 2);
    if (instant) { TWEEN.on = false; POS.x = x; POS.y = y; POS.vx = POS.vy = 0; POS.spring = false; applyPos(); }
    else moveTo(x, y, 300);
    el.setAttribute('data-side', S.side);
  }
  function save() {
    try {
      var h = window.innerHeight || 1;
      localStorage.setItem(LS_KEY, JSON.stringify({ side: S.side, yf: +(clamp(POS.y / h, 0, 1)).toFixed(4), v: VER, at: Date.now() }));
    } catch (e) {}
  }
  function moveTo(x, y, dur) {
    if (S.drag) return;
    x = clamp(x, 0, window.innerWidth || 412); y = clamp(y, 0, window.innerHeight || 915);
    if (!dur) { TWEEN.on = false; POS.x = x; POS.y = y; applyPos(); return; }
    if (Math.abs(x - POS.x) < 0.4 && Math.abs(y - POS.y) < 0.4) { POS.x = x; POS.y = y; applyPos(); return; }
    TWEEN.on = true; TWEEN.x0 = POS.x; TWEEN.y0 = POS.y; TWEEN.x1 = x; TWEEN.y1 = y; TWEEN.t0 = now(); TWEEN.dur = dur;
    POS.vx = POS.vy = 0; POS.spring = false;
    rafKick();
  }
  function hasDock(c) { return c.view === 'home' || c.view === 'chat' || c.view === 'tm' || c.view === 'tmList' || c.view === 'voice' || c.view === 'r871'; }
  /* v928 (243) — #rk871Room: 사용자가 끌어 놓은 자유 자리(S.mode==='user')는 손을 떼고 1.8초 뒤 «안 덮는 안전 자리»로 복귀 */
  var r871UserAt = 0;
  function r871Tick(c) {
    if (S.drag) { r871UserAt = 0; return; }
    if (S.mode === 'user') {
      if (!r871UserAt) r871UserAt = now();
      if (now() - r871UserAt > 1800) { r871UserAt = 0; goDock(false, 'r871-away'); }
      return;
    }
    r871UserAt = 0;
  }
  function goDock(instant, why) {
    var c = ctx();
    if (!hasDock(c)) return false;
    S.mode = 'dock'; S.anchorEl = null; S.anchorKind = '';
    clearTimeout(S.cardTim); S.cardTim = 0;
    if (S.view === 'home') S.pfKey = activePfKey();
    if (S.auto === false && !S.working) { S.auto = true; schedule(); }
    if (instant) { TWEEN.on = false; POS.x = c.cx; POS.y = c.cy; POS.vx = POS.vy = 0; POS.spring = false; applyPos(); }
    else moveTo(c.cx, c.cy, 380);
    S.lastAuto = { why: why || 'dock', at: Date.now() };
    return true;
  }
  function returnDock(why) { return goDock(false, why || 'return'); }

  /* ── 텍스트·버튼·카드 장애물 ─────────────────────────────────────── */
  function pushRect(out, r, pad) {
    if (!r || r.width < 2 || r.height < 2) return;
    pad = pad || 0;
    out.push({ l: r.left - pad, t: r.top - pad, r: r.right + pad, b: r.bottom + pad });
  }
  function pushEl(out, e, pad) { if (e && isVis(e)) pushRect(out, e.getBoundingClientRect(), pad); }
  function obstaclesChat() {
    var out = [];
    qa('#bubbles .tr-bub').forEach(function (e) { pushEl(out, e, 2); });
    qa('#bubbles .rk71-time, #bubbles .rk71-date').forEach(function (e) { pushEl(out, e, 2); });
    /* v928 (243) — 말풍선 아래 «시각·읽음» 메타·사진 바둑판·사진도 절대 가리지 않는다 */
    qa('#bubbles .rk928-meta, #bubbles .rk928-grid, #bubbles .rk928-gridrow, #bubbles .tr-bub-img').forEach(function (e) { if (isVis(e)) pushEl(out, e, 2); });
    qa('#bubbles .rk848-eav, #bubbles .tr-av').forEach(function (e) { if (isVis(e)) pushEl(out, e, 1); });
    var head = q('#chatPane .rk71-head') || q('.rk71-head');
    if (head && isVis(head)) {
      pushEl(out, head.querySelector('.rk71-back'), 1);
      qa('.rk71-id-tx > *', head).forEach(function (e) { pushEl(out, e, 1); });
      qa('.rk71-hbtn', head).forEach(function (e) { pushEl(out, e, 1); });
    }
    pushEl(out, id('inputBar'), 1);
    pushEl(out, q('.rk71-tray.is-on'), 2);
    qa('.rk71-deck > *').forEach(function (e) { pushEl(out, e, 2); });
    ['#rk71Expand', '#rk71PlusPop', '#rk71Archive'].forEach(function (s) { var e = q(s); if (e && e.classList.contains('is-on')) pushEl(out, e, 1); });
    return out;
  }
  function obstaclesTm() {
    var out = [];
    var root = id('rk900Root'); if (!root) return out;
    pushEl(out, q('.rk900-rhd', root), 1);
    qa('.rk900-rail, .rk900-notice, .rk900-dc, .rk900-comp, .rk900-mini, .rk900-minipill, .rk900-stktray, .rk900-callbar, .rk900-fam, .rk900-dmact, .rk900-dminfo', root).forEach(function (e) { pushEl(out, e, 1); });
    qa('.rk900-bub, .rk900-mtime, .rk900-mname, .rk900-mav, .rk900-sysline, .rk900-replylink', root).forEach(function (e) { pushEl(out, e, 1); });
    return out;
  }
  function obstaclesOther() {
    var out = [];
    ['#rk104Top', '#rk104Panel', '#rk104Dock', '.rk104-panel', '.rk104-dock', '.rk104-top', '.rk900-comp', '.rk900-lhd', '.rk900-rooms', '.rk900-lmeta', '#rk101Tab', '.rk71-head', '#inputBar', '.tr-appbar'].forEach(function (s) { pushEl(out, q(s), 1); });
    /* v906 (steering #232112) — 출동접수·관제 지도의 «고객님»·«레키 기사님» 라벨·핀을 덮지 않도록 회피 목록에 넣는다 */
    try { qa('#goNow .dv-pin-lb, #goNow .dv-pin-ic, #goNow .dv-pin-c, #goNow .dv-eta-gps, #goNow .dv-radar-status, #goNow .dv-symchip, #goNow .dv-sheeth, #goNow .dv-btm, #goNow button, #goNow a').forEach(function (e) { pushEl(out, e, 1); }); } catch (eGn) {}
    return out;
  }
  function sigOf(obs) {
    var s = '';
    for (var i = 0; i < obs.length; i++) s += Math.round(obs[i].l / 4) + ',' + Math.round(obs[i].t / 4) + ',' + Math.round(obs[i].r / 4) + ',' + Math.round(obs[i].b / 4) + ';';
    return obs.length + '|' + s;
  }

  /* ── 배치 계산 ───────────────────────────────────────────────────── */
  function boxOf(d) { return d * 1.03; }   /* 구슬 링 + 여유(충돌 판정) */
  function overlapArea(cx, cy, hw, o) {
    var l = cx - hw, r = cx + hw, t = cy - hw, b = cy + hw;
    var ox = Math.min(r, o.r) - Math.max(l, o.l); if (ox <= 0) return 0;
    var oy = Math.min(b, o.b) - Math.max(t, o.t); if (oy <= 0) return 0;
    return ox * oy;
  }
  function clearance(cx, cy, hw, obs) {
    var m = 1e9;
    var W = window.innerWidth || 412, H = window.innerHeight || 915;
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i];
      var dx = Math.max(o.l - (cx + hw), (cx - hw) - o.r, 0);
      var dy = Math.max(o.t - (cy + hw), (cy - hw) - o.b, 0);
      var dd = Math.sqrt(dx * dx + dy * dy);
      if (dd < m) m = dd;
    }
    m = Math.min(m, cx - hw, W - cx - hw, cy - hw, H - cy - hw);
    return m;
  }
  /* 장애물까지 거리만(가장자리 밀착 점수: 클수록 넓은 빈 공간) */
  function clearanceObs(cx, cy, hw, obs) {
    var m = 1e9;
    for (var i = 0; i < obs.length; i++) {
      var o = obs[i];
      var dx = Math.max(o.l - (cx + hw), (cx - hw) - o.r, 0);
      var dy = Math.max(o.t - (cy + hw), (cy - hw) - o.b, 0);
      var dd = Math.sqrt(dx * dx + dy * dy);
      if (dd < m) m = dd;
    }
    return m;
  }
  function evalPos(cx, cy, hw, obs) {
    var a = 0;
    for (var i = 0; i < obs.length; i++) a += overlapArea(cx, cy, hw, obs[i]);
    return a;
  }
  /* 후보 생성: anchor 주변 + 좌우 거터 + 가장자리 */
  function makeCandidates(anchor, hw, W, H, M) {
    var out = [];
    var r = hw, g = 5;
    var minX = Math.max(M + r, DOCK_POP * 2 * r * 0.98 + 2), maxX = Math.min(W - M - r, W - DOCK_POP * 2 * r * 0.98 - 2);
    minX = Math.min(minX, W / 2); maxX = Math.max(maxX, W / 2);
    var minY = Math.max(M + r, DOCK_POP * 2 * r * 0.98 + 2), maxY = Math.min(H - M - r, H - DOCK_POP * 2 * r * 0.98 - 2);
    minY = Math.min(minY, H / 2); maxY = Math.max(maxY, H / 2);
    function add(x, y, tag) {
      x = clamp(x, minX, maxX); y = clamp(y, minY, maxY);
      out.push({ x: x, y: y, tag: tag || '' });
    }
    if (anchor) {
      var a = anchor;
      add(a.r + g + r, (a.t + a.b) / 2, 'right');
      add(a.l - g - r, (a.t + a.b) / 2, 'left');
      add((a.l + a.r) / 2, a.b + g + r, 'below');
      add(a.l + r + g, a.b + g + r, 'belowL');
      add(a.r - r - g, a.b + g + r, 'belowR');
      add((a.l + a.r) / 2, a.t - g - r, 'above');
      add(a.l + r + g, a.t - g - r, 'aboveL');
      add(a.r - r - g, a.t - g - r, 'aboveR');
      add(a.r + g + r, a.t + r + g, 'rightT');
      add(a.r + g + r, a.b - r - g, 'rightB');
      add(a.l - g - r, a.t + r + g, 'leftT');
      add(a.l - g - r, a.b - r - g, 'leftB');
    }
    /* 좌우 거터 스캔 */
    for (var y = minY; y <= maxY + 1; y += 14) { add(maxX, y, 'edgeR'); add(minX, y, 'edgeL'); }
    /* 위/아래 가장자리 스캔 */
    for (var x = minX; x <= maxX + 1; x += 14) { add(x, minY, 'edgeT'); add(x, maxY, 'edgeB'); }
    return out;
  }
  function pickAuto(obs, anchor, d, opts) {
    opts = opts || {};
    var W = window.innerWidth || 412, H = window.innerHeight || 915;
    var hw = boxOf(d) / 2;
    var cands = makeCandidates(anchor, hw, W, H, 2);
    var acx = anchor ? (anchor.l + anchor.r) / 2 : POS.x, acy = anchor ? (anchor.t + anchor.b) / 2 : POS.y;
    var best = null, fallback = null;
    var av = opts.avoid || null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (av && ((c.x - av.x) * (c.x - av.x) + (c.y - av.y) * (c.y - av.y)) < av.r * av.r) continue;   /* 85% 밀착 이동은 도크 자리를 떠난다 */
      var ov = evalPos(c.x, c.y, hw, obs);
      var dist = Math.abs(c.x - acx) + Math.abs(c.y - acy);
      if (ov <= 0.5) {
        var score;
        if (opts.edgeHug) {
          var cl = clearanceObs(c.x, c.y, hw, obs);
          score = -(cl * 1000) + dist * 0.02;
        } else {
          score = dist;
        }
        if (!best || score < best.score) best = { x: c.x, y: c.y, score: score, tag: c.tag, ov: 0, cl: clearanceObs(c.x, c.y, hw, obs) };
      } else if (!fallback || ov < fallback.ov) {
        fallback = { x: c.x, y: c.y, ov: ov, dist: dist };
      }
    }
    if (best) return best;
    if (fallback) { var cl2 = clearanceObs(fallback.x, fallback.y, hw, obs); return { x: fallback.x, y: fallback.y, ov: fallback.ov, tag: 'fallback', cl: cl2, score: 0 }; }
    return null;
  }

  /* ── 홈 대문 카드 점프 — v925(item 5): 구슬이 카드·버튼을 가리지 않는 «카드 밖 빈 자리»로 ── */
  var cardSpotMem = { key: '', sp: null };
  function cardSpot() {
    var c = q('#pfDeck .tr-pf-card.is-c');
    if (!c || !isVis(c)) return null;
    var r = c.getBoundingClientRect();
    var W = window.innerWidth || 412, Hh = window.innerHeight || 915;
    var d = baseD(), hw = d / 2;
    var bar = id('rk103Talk');
    var barT = bar && isVis(bar) ? bar.getBoundingClientRect().top : Hh - 100;
    var tb = c.querySelector('.tr-pf-lb b');
    var cy0 = tb ? (function () { var t = tb.getBoundingClientRect(); return t.top + t.height / 2; })() : (r.top + r.height * 0.78);
    var cx0 = clamp(r.left + r.width * 0.92, hw + 2, W - hw - 2);
    var pref = { x: cx0, y: clamp(cy0, hw + 2, Hh - hw - 2) };
    var key = [W, Hh, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(barT), d].join('|');
    var obs = [];
    var cardSeen = 0;
    qa('#pfDeck .tr-pf-card').forEach(function (card) {
      if (!isVis(card)) return; var b = card.getBoundingClientRect();
      if (b.width < 8 || b.height < 8) return;
      cardSeen++;
      obs.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom });
    });
    /* 카드가 아직 등장 애니메이션(opacity 0) 중이면 자리 계산을 미룬다(다음 틱에 다시) */
    if (!cardSeen) return { x: Math.round(pref.x), y: Math.round(pref.y) };
    qa('button, a, input, [role="button"]').forEach(function (elO) {
      if (!elO || elO.id === 'rkOrb' || !isVis(elO)) return;
      try { if (el && elO.contains && elO.contains(el)) return; } catch (e0) {}
      var b = elO.getBoundingClientRect(); if (b.width < 8 || b.height < 8) return;
      obs.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom });
    });
    /* 캐시 키에 «모든 장애물 위치» 해시 포함 — 등장 중 자리 바뀜으로 헛된 캐시가 남지 않게 */
    var oh = 7;
    for (var oi = 0; oi < obs.length; oi++) { var ob = obs[oi]; oh = ((oh * 31) + Math.round(ob.left) + Math.round(ob.top) * 3 + Math.round(ob.right) * 5 + Math.round(ob.bottom) * 7) % 1000003; }
    key += '|' + obs.length + ':' + oh;
    if (cardSpotMem.key === key && cardSpotMem.sp) return cardSpotMem.sp;
    function ov(x, y) {
      var a = 0;
      for (var i = 0; i < obs.length; i++) {
        var b = obs[i];
        var w = Math.min(x + hw, b.right) - Math.max(x - hw, b.left);
        var h = Math.min(y + hw, b.bottom) - Math.max(y - hw, b.top);
        if (w > 0.01 && h > 0.01) a += w * h;
      }
      return a;
    }
    function ok(x, y) { return x >= hw + 2 && x <= W - hw - 2 && y >= 40 + hw && y <= Hh - hw - 2 && ov(x, y) <= 0.01; }
    var res = null;
    if (ok(pref.x, pref.y)) res = { x: Math.round(pref.x), y: Math.round(pref.y) };
    if (!res) {
      /* ① 카드 아래(말로 다 한다 바 위) 빈 줄 가운데 — 카드 오른쪽 자리에서 가까운 순서 */
      var gy = (r.bottom + barT) / 2;
      var gxl = [pref.x, r.left + r.width * 0.5, W - hw - 6, hw + 6];
      for (var gi = 0; gi < gxl.length && !res; gi++) if (ok(gxl[gi], gy)) res = { x: Math.round(gxl[gi]), y: Math.round(gy) };
      if (!res) { for (var dy = -2; dy <= 2 && !res; dy += 1) { if (ok(pref.x, gy + dy)) res = { x: Math.round(pref.x), y: Math.round(gy + dy) }; } }
    }
    if (!res) {
      /* ② 화면 전체를 촘촘히 훑어 가려지지 않는 가장 가까운 자리 */
      var best = null;
      for (var yy = 40 + hw; yy <= Hh - hw - 2; yy += 2) {
        for (var xx = hw + 2; xx <= W - hw - 2; xx += 2) {
          if (ov(xx, yy) > 0.01) continue;
          var dist = Math.abs(xx - pref.x) + Math.abs(yy - pref.y);
          if (!best || dist < best.dist) best = { x: Math.round(xx), y: Math.round(yy), dist: dist };
        }
      }
      if (best) res = { x: best.x, y: best.y };
    }
    if (!res) res = { x: Math.round(pref.x), y: Math.round(pref.y) };
    cardSpotMem = { key: key, sp: res };
    return res;
  }
  function poseForCard(key) {
    if (CARD_POSE[key]) return CARD_POSE[key];
    var h = 0; for (var i = 0; i < (key || '').length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973;
    return CARD_POSE_POOL[h % CARD_POSE_POOL.length];
  }
  function goCard(key, why) {
    var sp = cardSpot(); if (!sp) return false;
    S.mode = 'card'; S.cardKey = key; S.anchorEl = null; S.obsSig = '';
    S.extraN++;
    el.classList.remove('is-answer');
    setState(poseForCard(key), { auto: false, silent: true });
    S.auto = false; clearTimeout(S.cycTim);
    moveTo(sp.x, sp.y, 520);
    S.lastAuto = { why: why || 'card', key: key, at: Date.now(), x: Math.round(sp.x), y: Math.round(sp.y) };
    clearTimeout(S.cardTim);
    S.cardTim = setTimeout(function () { if (S.mode === 'card') goDock(false, 'card-hold-end'); }, CARD_HOLD_MS);
    return true;
  }
  function homeTick(c) {
    try {
      var b = id('rk103Badge');
      if (b) {
        var bw = Math.round(b.getBoundingClientRect().width);
        if (b.__rk906dw !== bw) { b.__rk906dw = bw; b.style.setProperty('--rk906-dw', bw + 'px'); }
      }
    } catch (e0) {}
    var key = activePfKey();
    if (key && key !== S.pfKey) {
      S.pfKey = key;
      /* v939 (273번) — 홈 구슬은 «말로 다 한다» 오른쪽 원(#rk103Badge) 안 도크에 고정한다.
         카드 자세('card')로 옮기면 카드 테두리·원을 덮어 가림 0 규칙을 깨므로 이동하지 않는다. */
      if (!S.drag && S.mode !== 'user' && S.mode !== 'dock') goDock(false, 'rk939-home-dock');
    }
    if (S.mode === 'card') {
      var sp = cardSpot();
      if (!sp) { goDock(false, 'card-gone'); return; }
      if (Math.abs(sp.x - POS.x) > 1.5 || Math.abs(sp.y - POS.y) > 1.5) {
        if (TWEEN.on) { TWEEN.x1 = sp.x; TWEEN.y1 = sp.y; }
        else moveTo(sp.x, sp.y, 220);
      }
    } else if (S.mode === 'dock') {
      /* v939 — 홈에서는 도크(레키 원) 고정 유지 */
      var cc = ctx();
      if (hasDock(cc) && !S.drag && (Math.abs(POS.x - cc.cx) > 1.2 || Math.abs(POS.y - cc.cy) > 1.2)) moveTo(cc.cx, cc.cy, 200);
    }
  }

  /* ── 채팅방 ──────────────────────────────────────────────────────── */
  function chatTick(c) {
    var rows = qa('#bubbles .tr-msg');
    var newRows = [];
    for (var i = 0; i < rows.length; i++) if (!rows[i].__rk906seen) { rows[i].__rk906seen = 1; newRows.push(rows[i]); }
    if (!S.chatScan) { S.chatScan = true; return; }
    if (newRows.length) {
      var lastAi = null;
      for (var j = 0; j < newRows.length; j++) if (newRows[j].classList.contains('ai')) lastAi = newRows[j];
      if (lastAi) { S.answerN++; S.extraN++; flashAnswer(); }
    }
    /* v928 (243) — 1:1 채팅방: 기본은 «하단 중앙 도크» 그대로(아래 92px 여유 공간에만 앉아 말풍선·시각 절대 안 가림).
       화면/시트가 떠서 85% 로 작아질 때만 가장자리 빈 자리로, 드래그로 놓은 자리가 말풍선을 덮으면 도크로 복귀 */
    if (S.mode !== 'user') {
      if (S.k === 0.85) {
        if (S.mode === 'auto') {
          var obs = obstaclesChat();
          var sig = sigOf(obs) + '|' + Math.round(dNow());
          if (sig !== S.obsSig) {
            S.obsSig = sig;
            var pick = pickAuto(obs, { l: POS.x, t: POS.y, r: POS.x, b: POS.y }, dNow(), { edgeHug: true });
            if (pick && pick.ov <= 0.5) { S.mode = 'auto'; moveTo(pick.x, pick.y, 420); }
          }
        } else {
          var obs2 = obstaclesChat();
          var pick2 = pickAuto(obs2, { l: POS.x, t: POS.y, r: POS.x, b: POS.y }, dNow(), { edgeHug: true });
          if (pick2 && pick2.ov <= 0.5) { S.mode = 'auto'; moveTo(pick2.x, pick2.y, 420); }
        }
      } else if (S.mode !== 'dock') {
        goDock(false, 'chat-safe');
      }
      return;
    }
    if (S.mode === 'user') {
      var o2 = obstaclesChat();
      if (overlapsObstacles(o2, dNow())) { var ccU = ctx(); if (hasDock(ccU)) goDock(false, 'chat-user-avoid'); }
    }
  }
  function overlapsObstacles(obs, d) {
    var hw = boxOf(d) / 2;
    for (var i = 0; i < obs.length; i++) if (overlapArea(POS.x, POS.y, hw, obs[i]) > 0.5) return true;
    return false;
  }
  function flashAnswer() {
    try { el.classList.add('is-answer'); } catch (e) {}
    clearTimeout(S.holdTim);
    S.holdTim = setTimeout(function () { try { el.classList.remove('is-answer'); } catch (e0) {} }, 1500);
  }
  function placeForAnswer(bubbleEl) {
    var obs = obstaclesChat();
    var anchor = null;
    if (bubbleEl) {
      var bub = bubbleEl.querySelector('.tr-bub') || bubbleEl;
      if (isVis(bub)) { var br = bub.getBoundingClientRect(); anchor = { l: br.left, t: br.top, r: br.right, b: br.bottom }; }
    }
    var d = dNow();
    var avoid = null;
    if (S.k === 0.85) { var cc = ctx(); if (hasDock(cc)) avoid = { x: cc.cx, y: cc.cy, r: (baseD() + d) / 2 + 4 }; }
    var pick = pickAuto(obs, anchor, d, { edgeHug: S.k === 0.85, avoid: avoid });
    if (!pick) return false;
    if (pick.ov > 0.5) { var ccP = ctx(); if (hasDock(ccP)) { goDock(false, 'answer-safe'); return true; } }
    S.mode = 'auto'; S.anchorEl = bubbleEl || null; S.anchorKind = 'answer';
    S.obsSig = sigOf(obs) + '|' + Math.round(d);
    if (anchor) S.lastAnchor = { t: anchor.t, l: anchor.l };
    moveTo(pick.x, pick.y, 520);
    S.lastAuto = { why: S.k === 0.85 ? 'answer-edge' : 'answer', at: Date.now(), x: Math.round(pick.x), y: Math.round(pick.y), cl: Math.round(pick.cl || 0), tag: pick.tag };
    return true;
  }
  function autoPlace(anchorEl, kind) {
    var obs, anchor = null;
    if (S.view === 'tm') obs = obstaclesTm();
    else if (S.view === 'chat') obs = obstaclesChat();
    else obs = obstaclesOther();
    if (anchorEl && anchorEl.isConnected) {
      var e = anchorEl.querySelector ? (anchorEl.querySelector('.tr-bub, .rk900-bub') || anchorEl) : anchorEl;
      if (isVis(e)) { var r = e.getBoundingClientRect(); anchor = { l: r.left, t: r.top, r: r.right, b: r.bottom }; }
    }
    if (!anchor) anchor = { l: POS.x, t: POS.y, r: POS.x, b: POS.y };
    var d = dNow();
    var avoid = null;
    if (S.k === 0.85) { var cc = ctx(); if (hasDock(cc)) avoid = { x: cc.cx, y: cc.cy, r: (baseD() + d) / 2 + 4 }; }
    var pick = pickAuto(obs, anchor, d, { edgeHug: kind === 'edge' || S.k === 0.85, avoid: avoid });
    if (!pick) return false;
    /* v928 (243) — 채팅방에서 겹치는 자리밖에 없으면 말풍선을 덮지 않는 «안전 도크»로 복귀 */
    if (pick.ov > 0.5 && (S.view === 'chat')) { var ccS = ctx(); if (hasDock(ccS)) { goDock(false, 'no-safe-spot'); return true; } }
    S.mode = 'auto'; if (anchorEl) S.anchorEl = anchorEl; S.anchorKind = kind || '';
    S.obsSig = sigOf(obs) + '|' + Math.round(d);
    moveTo(pick.x, pick.y, 480);
    S.lastAuto = { why: kind || 'auto', at: Date.now(), x: Math.round(pick.x), y: Math.round(pick.y), cl: Math.round(pick.cl || 0), tag: pick.tag };
    return true;
  }

  /* ── 레키톡톡방 ──────────────────────────────────────────────────── */
  function tmTick(c) {
    var msgs = qa('#rk900Msgs .rk900-msg');
    var last = msgs.length ? msgs[msgs.length - 1] : null;
    var sig = msgs.length + '|' + (last ? (last.getAttribute('data-mid') || '') : '');
    if (!S.tmScan) { S.tmScan = true; S.tmSig = sig; return; }
    if (sig !== S.tmSig) {
      S.tmSig = sig;
      if (S.mode !== 'user' && last) {
        if (last.classList.contains('is-rekki')) { S.answerN++; S.extraN++; flashAnswer(); }
        autoPlace(last, 'edge');
      }
    } else if (S.mode === 'auto') {
      var obs = obstaclesTm();
      var os = sigOf(obs) + '|' + Math.round(dNow());
      if (os !== S.obsSig) autoPlace(S.anchorEl, 'edge');
    } else if (S.mode === 'user') {
      if (overlapsObstacles(obstaclesTm(), dNow())) autoPlace(S.anchorEl, 'edge');
    }
  }

  /* ── 그 밖의 화면 ────────────────────────────────────────────────── */
  function otherTick(c) {
    if (hasDock(c)) return;
    if (S.k !== 0.85 || S.mode === 'user' || S.drag) return;
    /* 85% 모드(화면·시트·카드·영상·톡방 목록) → 가장자리에서 가장 넓은 빈 공간으로 밀착 */
    var obs = obstaclesOther();
    var sig = sigOf(obs) + '|' + Math.round(dNow());
    if (S.obsSig === sig && S.mode === 'free') return;
    S.obsSig = sig;
    var pick = pickAuto(obs, { l: POS.x, t: POS.y, r: POS.x, b: POS.y }, dNow(), { edgeHug: true });
    if (pick) {
      S.mode = 'free';
      moveTo(pick.x, pick.y, 420);
      S.lastAuto = { why: 'edge-hug', at: Date.now(), x: Math.round(pick.x), y: Math.round(pick.y), cl: Math.round(pick.cl || 0), tag: pick.tag };
    }
  }

  /* ── 상태(모션) ─────────────────────────────────────────────────── */
  function applyState(key) {
    var st = ST[key] || ST.base;
    el.setAttribute('data-state', key);
    var isScene = !!st.scene;
    try { el.classList.toggle('is-scene', isScene); } catch (eS) {}
    if (isScene) {
      S.vt++; clearTimeout(S.vfbTim);
      try { vid.pause(); } catch (eP) {}
      vid.classList.remove('is-on'); img.classList.remove('is-on');
      if (sceneImg) { if (sceneImg.getAttribute('src') !== st.scene) sceneImg.setAttribute('src', st.scene); }
      return;
    }
    if (sceneImg && sceneImg.getAttribute('src')) sceneImg.removeAttribute('src');
    if (st.vid) {
      img.classList.remove('is-on');
      var tok = ++S.vt;
      if (vid.getAttribute('data-k') !== key) {
        vid.setAttribute('data-k', key);
        vid.classList.remove('is-on');
        vid.setAttribute('src', st.vid);
        try { vid.load(); } catch (e0) {}
      }
      var fb = st.fb || '';
      vid.onerror = function () {
        if (tok !== S.vt) return;
        if (fb) { vid.classList.remove('is-on'); if (img.getAttribute('src') !== fb) img.setAttribute('src', fb); img.classList.add('is-on'); S.vfbTim = 0; }
      };
      vid.onloadeddata = function () {
        if (tok !== S.vt) return;
        vid.classList.add('is-on'); img.classList.remove('is-on');
        try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e1) {}
      };
      if (vid.readyState >= 2) { vid.classList.add('is-on'); img.classList.remove('is-on'); }
      try { var p2 = vid.play(); if (p2 && p2.catch) p2.catch(function () {}); } catch (e2) {}
      clearTimeout(S.vfbTim);
      S.vfbTim = setTimeout(function () {
        if (tok !== S.vt || vid.classList.contains('is-on')) return;
        if (fb) { if (img.getAttribute('src') !== fb) img.setAttribute('src', fb); }
        else if (img.getAttribute('src') !== ST.base.img) img.setAttribute('src', ST.base.img);
        img.classList.add('is-on');
      }, 1400);
    } else {
      S.vt++;
      clearTimeout(S.vfbTim);
      vid.classList.remove('is-on');
      try { vid.pause(); } catch (e3) {}
      var want = st.img;
      if (img.getAttribute('src') !== want) img.setAttribute('src', want);
      img.classList.add('is-on');
    }
  }
  function schedule() {
    clearTimeout(S.cycTim);
    if (!S.auto || S.working) return;
    var st = ST[S.state] || ST.base;
    S.cycTim = setTimeout(function () {
      if (!S.auto || S.working || S.drag) return;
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
      if (tl && tl.getBoundingClientRect().width > 0 && tl.getBoundingClientRect().height > 0 && !(S.view === 'home' && S.mode !== 'dock')) { tl.click(); res = 'rk103Talk'; }
      else if (cb) { cb.click(); res = 'contBtn'; }
      else if (t && typeof t.setContinuous === 'function') { t.setContinuous(true); res = 'setContinuous'; }
    } catch (e) { res = 'error'; }
    S.lastTap = { at: Date.now(), r: res };
    return res;
  }
  function tap() {
    buzz(8);
    return openVoice();
  }
  function pulse() {
    try {
      el.animate([{ transform: el.style.transform + ' scale(1)' }, { transform: el.style.transform + ' scale(.9)' }, { transform: el.style.transform + ' scale(1)' }], { duration: 230, easing: 'ease-out' });
    } catch (e) {}
  }

  /* ── 드래그 반응 (귀여운 표정 · wiggle · 말풍선 · 통통) ─────────────── */
  var REACT_TXT = ['꺄르르~', '히힝~ 간질간질!', '윙크! ', '놀러 가는 중~', '살짝만 집어줘~'];
  function startReact(e) {
    if (S.reactFrom != null) return;
    S.reactFrom = S.state;
    S.reacts++;
    try { el.classList.add('is-react'); el.setAttribute('data-react', '1'); } catch (e0) {}
    /* 귀여운 표정 전환 — 윙크 컷아웃(orb_wink.webp) */
    try {
      if (ST.wink && ST.wink.vid) {
        S.vt++; clearTimeout(S.vfbTim); vid.classList.remove('is-on'); try { vid.pause(); } catch (e1) {}
        if (img.getAttribute('src') !== ORB + 'orb_wink.webp' + QO) img.setAttribute('src', ORB + 'orb_wink.webp' + QO);
        img.classList.add('is-on');
        S.state = 'wink';
        el.setAttribute('data-state', 'wink');
      }
    } catch (e2) {}
    toast(REACT_TXT[S.reacts % REACT_TXT.length], 1300);
  }
  function stopReact(silent) {
    if (S.reactFrom == null) return;
    var back = ST[S.reactFrom] ? S.reactFrom : 'base';
    S.reactFrom = null;
    try { el.classList.remove('is-react'); el.removeAttribute('data-react'); } catch (e0) {}
    if (!silent) { S.state = back; applyState(back); }
    schedule();
  }

  /* ── 드래그 · 관성 기울기 · 스프링 스냅 ────────────────────────── */
  function setTiltVars() { el.style.setProperty('--tilt', TILT.a.toFixed(2) + 'deg'); }
  function onDown(e) {
    if (S.drag) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    S.drag = true; S.moved = false; S.pid = e.pointerId;
    TWEEN.on = false; POS.spring = false;
    S.gx = POS.x - e.clientX; S.gy = POS.y - e.clientY;
    S.sx = e.clientX; S.sy = e.clientY;
    S.lx = e.clientX; S.ly = e.clientY; S.lt = now(); S.vx = 0; S.vy = 0;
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
      clearTimeout(S.cardTim); S.cardTim = 0;
      startReact(e);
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
    stopReact();
    var c = ctx();
    var d = dNow();
    var snapR = Math.max(46, d * 0.85);
    if (hasDock(c)) {
      var dd = Math.hypot(POS.x - c.cx, POS.y - c.cy);
      if (dd <= snapR) { goDock(false, 'snap-return'); return; }
      S.mode = 'user'; S.anchorEl = null;
      S.snaps++; el.setAttribute('data-side', POS.x < (window.innerWidth || 412) / 2 ? 'left' : 'right');
      if (S.view === 'chat' || S.view === 'tm') {
        var obs = S.view === 'tm' ? obstaclesTm() : obstaclesChat();
        if (overlapsObstacles(obs, d)) autoPlace(null, S.k === 0.85 ? 'edge' : 'near');
      }
      return;
    }
    /* 도크 없는 화면: 기존 좌/우 가장자리 스프링 스냅 */
    S.mode = 'user';
    var m = metrics();
    var side = POS.x < m.w / 2 ? 'left' : 'right';
    S.side = side; S.def = false;
    POS.tx = side === 'left' ? m.gap + m.d / 2 : m.w - m.gap - m.d / 2;
    POS.ty = clamp(POS.y, m.top + m.d / 2, m.h - m.bottom - m.d / 2);
    POS.vx = clamp(S.vx * 16, -34, 34); POS.vy = clamp(S.vy * 16, -34, 34);
    POS.spring = true;
    S.snaps++;
    el.setAttribute('data-side', side);
    TILT.v = clamp(S.vx * 16 * 0.9, -2.6, 2.6);
    save();
    rafKick();
  }
  function rafKick() { if (!RAF) RAF = requestAnimationFrame(tick); }
  function tick() {
    RAF = 0;
    var busy = false;
    var t = now();
    if (TWEEN.on) {
      var p = clamp((t - TWEEN.t0) / TWEEN.dur, 0, 1);
      var e = 1 - Math.pow(1 - p, 3);
      POS.x = TWEEN.x0 + (TWEEN.x1 - TWEEN.x0) * e;
      POS.y = TWEEN.y0 + (TWEEN.y1 - TWEEN.y0) * e;
      if (p >= 1) { TWEEN.on = false; POS.x = TWEEN.x1; POS.y = TWEEN.y1; }
      else busy = true;
      applyPos();
    }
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

  /* ── 화면 변화 감시(폴링) ───────────────────────────────────────── */
  function updateDockAway() {
    var away = (S.view === 'home' && S.mode !== 'dock');
    if (away !== S.away) {
      S.away = away;
      try { var b = id('rk103Badge'); if (b) b.classList.toggle('rk906-away', away); } catch (e0) {}
    }
    /* v926 (213번) — 채팅방에서 구슬이 «레키 집» 원 밖으로 나가면: 원 안 전신 숨김 + 빼꼼 문패 (html.rk926-away) */
    var chAway = false;
    if (S.view === 'chat') {
      try {
        var c = ctx();
        if (hasDock(c)) chAway = Math.hypot(POS.x - c.cx, POS.y - c.cy) > dNow() * 0.62;
      } catch (eCh) {}
    }
    if (chAway !== !!S.chatAway) {
      S.chatAway = chAway;
      try {
        document.documentElement.classList.toggle('rk926-away', chAway);
        var pid = q('.rk71-head .rk71-id'); if (pid) pid.classList.toggle('is-away', chAway);
      } catch (eCh2) {}
    }
  }
  /* v906 (steering #232220) — 전체 상황실(?control=1)·관리자 실행(99) 등 100% 집중 화면이 실제로 떠 있으면 30px 초미니 콩알로 */
  function focusOverlayOpen() {
    /* 바로출동 1/3·2/3·3/3·완료 카드(#rk67) — 30px 초미니 콩알 (steering #232671) */
    try { var de67 = document.documentElement; if (de67 && de67.getAttribute('data-rk67') === '1') return 'rk67'; } catch (e67) {}
    /* 구난동의서 4단계(rk122) 100% — 30px 초미니 콩알 (제목↔1/4 배지 사이 빈 자리) */
    try { var de = document.documentElement; if (de && de.getAttribute('data-rk122-open') === '1') return 'rk122'; } catch (e122) {}
    /* 100% 문서 세트(rk819 · ?view=fee 등) — 30px 초미니 콩알 */
    try {
      var tr9 = id('talkRoot');
      if (tr9 && tr9.classList && tr9.classList.contains('ds-full') && window.__talk && window.__talk.state && window.__talk.state.view === 'docset') return 'rk903full';
    } catch (eDs9) {}
    try {
      var sn = id('rk869Snap');
      if (sn) { var sr = sn.getBoundingClientRect(); var scs = getComputedStyle(sn); if (sr.width >= 20 && sr.height >= 20 && scs.display !== 'none' && scs.visibility !== 'hidden' && Number(scs.opacity) > 0.05 && sn.getClientRects().length > 0) return 'rk869Snap'; }
    } catch (eSn) {}
    var ids = ['rk870Root', 'rk866Control', 'rk99Root', 'rk866Pip'];
    for (var i = 0; i < ids.length; i++) {
      if (ids[i] === 'rk866Pip') continue;
      var e = id(ids[i]);
      if (!e || e.hidden) continue;
      try { var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue; } catch (e1) { continue; }
      if (e.getClientRects().length > 0) return ids[i];
    }
    return '';
  }
  function refresh() {
    if (!S.built || !el) return;
    try { var fo = focusOverlayOpen(); if (fo !== S.focusOverlay) { S.focusOverlay = fo; el.classList.toggle('rk906-mini', !!fo); if (fo) el.setAttribute('data-mini', fo); else el.removeAttribute('data-mini'); } } catch (eFo) {}
    var c;
    try { c = ctx(); } catch (e0) { return; }
    var changed = false;
    if (c.view !== S.view) {
      S.view = c.view;
      changed = true;
      S.mode = hasDock(c) ? 'dock' : 'free';
      clearTimeout(S.cardTim); S.cardTim = 0;
      S.anchorEl = null; S.anchorKind = ''; S.obsSig = ''; S.chatScan = false; S.tmScan = false; S.tmSig = '';
      if (S.reactFrom != null) stopReact(true);
      if (c.view === 'home') S.pfKey = activePfKey();
      if (c.view !== 'home' && c.view !== 'chat' && c.view !== 'tm' && c.view !== 'voice') S.chatScan = false;
      el.setAttribute('data-dock', c.view);
      /* 레키톡톡방은 z-index 가 가장 높으므로 구슬도 그 위로 */
      try { el.style.zIndex = (c.view === 'tm' || c.view === 'tmList') ? '2147481900' : ''; } catch (eZ) {}
      applyK(computeK(c));
      if (hasDock(c)) {
        TWEEN.on = false; POS.x = c.cx; POS.y = c.cy; POS.vx = POS.vy = 0; POS.spring = false; applyPos();
        S.lastAuto = { why: 'enter-' + c.view, at: Date.now(), x: Math.round(c.cx), y: Math.round(c.cy) };
        if (!S.auto && !S.working) { S.auto = true; schedule(); }
      } else {
        if (S.def) placeEdge(true); else { /* keep */ applyPos(); }
      }
    } else {
      if (applyK(computeK(c)) && S.k === 0.85 && S.mode !== 'user' && !S.drag) {
        /* 화면/시트/카드를 띄워 85% 로 바뀜 → 도크에서 나와 가장자리 빈 공간으로 최대한 밀착 */
        if (c.view === 'chat') autoPlace(S.anchorEl, 'edge');
        else if (c.view === 'tm') autoPlace(S.anchorEl, 'edge');
        else if (c.view === 'other' || c.view === 'tmList') S.obsSig = '';
      }
    }
    // dock follow (도크가 움직이면 따라감)
    if (hasDock(c) && S.mode === 'dock' && !S.drag) {
      if (Math.abs(POS.x - c.cx) > 1.2 || Math.abs(POS.y - c.cy) > 1.2) moveTo(c.cx, c.cy, changed ? 0 : 260);
    }
    if (c.view === 'home') homeTick(c);
    else if (c.view === 'chat') chatTick(c);
    else if (c.view === 'tm') tmTick(c);
    else if (c.view === 'r871') r871Tick(c);
    else if (c.view === 'other' || c.view === 'tmList') otherTick(c);
    updateDockAway();
  }
  function onResize() {
    try {
      if (!S.built) return;
      refresh();
      var c = ctx();
      if (!hasDock(c)) {
        if (S.def) placeEdge(true);
        else if (!TWEEN.on && !S.drag && !POS.spring) { POS.x = clamp(POS.x, 0, window.innerWidth); POS.y = clamp(POS.y, 0, window.innerHeight); applyPos(); }
      } else if (S.mode === 'dock') {
        TWEEN.on = false; POS.x = c.cx; POS.y = c.cy; applyPos();
      } else if (TWEEN.on) {
        /* 자동 이동 중 레이아웃이 흔들리면(시트 열림 등) 다음 갱신에 새 자리로 다시 계산 */
        S.obsSig = '';
      }
    } catch (e0) {}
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

  /* ── 리셋 (기본 도크로) ─────────────────────────────────────────── */
  function resetPos() {
    try { localStorage.removeItem(LS_KEY); } catch (e0) {}
    S.side = 'right'; S.yf = DEF_YF; S.def = true;
    if (S.built) { goDock(true, 'reset'); var c = ctx(); if (!hasDock(c)) placeEdge(true); }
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
    var c = null; try { c = ctx(); } catch (e0) {}
    var dockEl = id('rk103Badge');
    var dtx = dockEl ? dockEl.querySelector('.rk-orb-docktx') : null;
    var dtxR = dtx ? dtx.getBoundingClientRect() : null;
    var dtxVis = !!(dtx && isVis(dtx));
    return {
      on: !!(el && el.parentNode), ver: VER, state: S.state, auto: S.auto, peak: S.peak,
      working: S.working, workLabel: S.workLabel, workMs: S.workMs, workPhase: el ? el.getAttribute('data-work-phase') : '',
      side: S.side, x: +POS.x.toFixed(1), y: +POS.y.toFixed(1), tx: +POS.tx.toFixed(1), ty: +POS.ty.toFixed(1),
      def: S.def, spring: POS.spring, drag: S.drag, moved: S.moved, tilt: +TILT.a.toFixed(2), tween: TWEEN.on,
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
      vw: window.innerWidth, vh: window.innerHeight,
      /* v906 */
      view: S.view, mode: S.mode, k: S.k, size: el ? el.getAttribute('data-size') : '', away: S.away, chatAway: !!S.chatAway,
      reacts: S.reacts, react: S.reactFrom != null, answerN: S.answerN, extraN: S.extraN,
      dock: c && hasDock(c) ? { view: c.view, cx: +c.cx.toFixed(1), cy: +c.cy.toFixed(1), header: !!c.header } : null,
      atDock: !!(c && hasDock(c) && Math.abs(POS.x - c.cx) < 2 && Math.abs(POS.y - c.cy) < 2),
      pfKey: S.pfKey, cardKey: S.cardKey,
      dockTx: dtx ? { vis: dtxVis, txt: dtxVis ? dtx.textContent : '', rect: dtxR ? { x: +dtxR.x.toFixed(1), y: +dtxR.y.toFixed(1), w: +dtxR.width.toFixed(1), h: +dtxR.height.toFixed(1) } : null } : null,
      homeBadgeRegen: !!(dockEl && dockEl.classList.contains('rk906-away')),
      lastAuto: S.lastAuto,
      screenUp: isScreenUp(),
      zoom: (function () { try { return +(document.documentElement.style.zoom || 1); } catch (e1) { return 1; } })()
    };
  }

  window.__rkOrb = {
    ver: VER,
    el: function () { return el; },
    state: state,
    states: function () { return ORDER.slice(); },
    motions: function () {
      return ORDER.map(function (k) { var s = ST[k]; return { key: k, label: s.label, kind: s.scene ? 'scene' : (s.vid ? 'video' : 'img'), src: s.vid || s.img || s.scene || '', fb: s.fb || '', old: s.old || '', inCycle: true }; });
    },
    oldAllstar: function () {
      return OLD_ALLSTAR.map(function (x) { return { id: x.id, label: x.label, state: x.state, mapped: !!ST[x.state], inCycle: ORDER.indexOf(x.state) >= 0, src: ST[x.state] ? (ST[x.state].vid || ST[x.state].img || ST[x.state].scene || '') : '' }; });
    },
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
    returnDock: function (why) { return goDock(false, why || 'api'); },
    resetPos: resetPos,
    refresh: refresh,
    ctx: function () { var c = ctx(); return { view: c.view, cx: c.cx, cy: c.cy, header: c.header || false }; },
    getSizeInfo: function () { return { base: baseD(), k: S.k, d: dNow(), w: el ? el.offsetWidth : 0 }; }
  };

  /* 부팅 */
  function boot() { try { build(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
