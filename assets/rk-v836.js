/* ══════════════════════════════════════════════════════════════════════════════
   rk-v836.js — v836 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정)
     ① 오른쪽 → 왼쪽 «견인» → 중앙 확 펴짐 시그니처 연출
        window.__rk836.towOpen(kind, targetElOrCb, opts)
          · doc              : 05_typing_laptop.webm 진입 → 중앙 정차 → 서류 미니 카드 스프링 확 펴짐
          · tv / youtube / cctv : 같은 견인 클립 + 후크에 매단 미니 모니터 → 중앙에서 모니터 확 펴짐
          · call             : 01_wave_greet.webm 4초 재생 (대화방 레키 자리)
          · targetElOrCb     : 확 펴짐 완료(1.35s) 시점에 element.click() 또는 콜백 실행 → 실제 화면 오픈
          · prefers-reduced-motion : 즉시 중앙 오픈 폴백 (스케일 애니메이션 없음)
        타임라인: ① 진입 0~750ms → ② 정차·분리 750~950ms → ③ 확 펴짐 950~1350ms → 정리 1600ms
        CSS transform/opacity GPU 가속만 · 대화방 밖에서는 그대로 통과(LIFO 22/22 무회귀)
     ②-0 2G·절전(saveData · effectiveType 2g/slow-2g) 가드 — webm 다운로드·견인 연출 없이 정지 PNG + 즉시 화면 오픈
     ② 레키 애니메이션 3단 선택 (▦ 전체 › 홈 위젯 · 메뉴 바꾸기 시트 맨 위 · localStorage rk836_rekki_anim_v1)
        · 기본 «말풍선만»(선택 없을 때) — 견인 연출 OFF · 글자 톡방 최신 말풍선 아바타만 조용히 움직임
        · «견인 포함» — 오른쪽→왼쪽 견인 → 중앙 확 펴짐 연출 ON
        · «끄기» — 대화방·글자 톡방 모두 투명 정지 PNG 만 (영상 pause · 배터리·발열 0)
     ③ 글자 톡방 레키 아바타
        · 최신 AI 말풍선 딱 1곳만 살아 움직이는 투명 <video> (rk-alpha-idle/speaking/happy.webm)
        · 이전 AI 말풍선은 신규 투명 정지 PNG(rekki_hair_official.webp) — 옛 흰 원·구형 엠블럼 제거
        · <video> 태그는 #bubbles 안에 항상 1개 — 새 AI 말풍선이 오면 이전 말풍선은 정지 PNG 로 바꾸고
          <video> 노드를 새 말풍선으로 이동
        · VP9 alpha 미지원/로드 실패 → 정지 PNG 폴백 (검정 네모 0) · 안 보이면 pause(발열 보호)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk836) return;
  var V = '836';
  var A = 'assets/rekki-mascot/';
  var SRC = {
    idle: A + '01_wave_greet.webm', speaking: A + '04_cheer_beacon.webm', happy: A + '04_cheer_beacon.webm',
    earmuffs: A + '01_wave_greet.webm',   /* v859 — 귀마개+목도리 겨울 레키(인사·대기 투명 모션 · 붐대 복원 수정본) */
    docPull: A + '05_typing_laptop.webm', calling: A + '01_wave_greet.webm', png: A + 'rekki_hair_official.webp'
  };
  /* v859 — 밤하늘 대화방 «귀마개·목도리 레키» 옵션: 기본 ON · localStorage '0' 또는 setEarmuffs(false) → 기존 idle/happy 클립 그대로 */
  var EAR_KEY = 'rk859_earmuffs_v1';
  function earmuffsOn() { try { return localStorage.getItem(EAR_KEY) !== '0'; } catch (e0) { return true; } }
  function setEarmuffs(on) { try { localStorage.setItem(EAR_KEY, on ? '1' : '0'); } catch (e0) {} try { if (AV.vid) { AV.cur = ''; updateAvatarState(true); updateAvatarPlayback(); } } catch (e1) {} return earmuffsOn(); }
  /* 타임라인 (ms) — ① 진입 0.75s ② 정차 0.20s ③ 확 펴짐 0.40s → 완료 1.35s · 정리 1.60s */
  var T = { enter: 750, stop: 950, expand: 1350, cleanup: 1600, call: 4000, happyMs: 2600, callTarget: 900 };
  var POS_RE = /(고마워|고맙|감사|잘\s*했|완료|좋아|좋아요|굿|최고|반가워|반갑|안녕|축하|사랑|기뻐|신나|메리\s*크리스마스|준비\s*됐|접수\s*완료|처리\s*완료)/;
  var GREET_RE = /(여기\s*있어요|반가워|안녕하세요|환영)/;
  var THUMB = { tv: 'assets/shorts/menu.jpg', youtube: 'assets/rekki-mascot/rekki_hair_official.webp', cctv: 'assets/shorts/road.jpg' };
  var META = {
    doc: { ic: '📄', title: '구난동의서', sub: '표준요금표 세트 · 3장 중 1장' },
    tv: { badge: '● ON AIR', tv: '공지사항 TV', sub: '렉카연대 공지 · 새 소식', bar: '24시 렉카연대 · 1599-4984' },
    youtube: { badge: '▶ YOUTUBE', tv: '유튜브 공식채널', sub: '렉카연대 렉키 채널', bar: '렉카연대 공식채널' },
    cctv: { badge: '● LIVE', tv: '도로 CCTV', sub: '고속도로 실시간 영상', bar: '전국 관제 CCTV · 6분할' }
  };
  var NORM = {
    doc: 'doc', consent: 'doc', invoice: 'doc', fee: 'doc', quote: 'doc', docset: 'doc', 서류: 'doc', 동의서: 'doc', 계산서: 'doc', 견적서: 'doc',
    tv: 'tv', notice: 'tv', reel: 'tv', 공지: 'tv', 공지tv: 'tv',
    youtube: 'youtube', yt: 'youtube', 유튜브: 'youtube',
    cctv: 'cctv', 씨씨티비: 'cctv', call: 'call', phone: 'call', 전화: 'call'
  };

  var ANIM_KEY = 'rk836_rekki_anim_v1';
  var ANIM_MODES = ['bubble', 'tow', 'off'];        /* 말풍선만(기본) · 견인 포함 · 끄기 */
  var ANIM_LABEL = { bubble: '말풍선만', tow: '견인 포함', off: '끄기' };
  var ANIM = { mode: 'bubble', lastApplied: '' };
  function loadAnim() {
    try {
      var v = localStorage.getItem(ANIM_KEY);
      ANIM.mode = (v === 'bubble' || v === 'tow' || v === 'off') ? v : 'bubble';
    } catch (e) { ANIM.mode = 'bubble'; }
    return ANIM.mode;
  }
  function setAnimMode(m) {
    if (ANIM_MODES.indexOf(m) < 0) m = 'bubble';
    ANIM.mode = m;
    try { localStorage.setItem(ANIM_KEY, m); } catch (e0) {}
    log('AnimMode', { mode: m, at: now() });
    refreshAnimSheet();
    try { if (m === 'off') ensureAvatarOff(); else scheduleAvSync(); } catch (e1) {}
    return m;
  }

  var S = {
    ov: null, rig: null, vid: null, cargo: null, cargoScr: null, pop: null, popIn: null,
    on: false, kind: '', phase: 'idle', t0: 0, phaseAt: {}, timers: [], logs: [],
    target: null, targetCalled: 0, targetResult: null, resolve: null, opts: null, popStart: null,
    alphaOK: null, reduced: false, vidErr: 0, vidSrc: '',
    endX: 0, startX: 0, cs: 255, vw: 0, vh: 0,
    internal: 0
  };
  var AV = {
    vid: null, cur: '', started: false, alphaOK: null, dead: false, err: {}, probing: false,
    happyUntil: 0, happyWhy: '', pendingHappy: false, lastAi: null, greeted: false, logs: []
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function log(k, v) {
    try {
      S.logs.push({ k: k, v: v, at: now() });
      if (S.logs.length > 90) S.logs.shift();
      window['__rk836' + k] = v;
    } catch (e0) {}
  }
  function avLog(k, v) {
    try {
      AV.logs.push({ k: k, v: v, at: now() });
      if (AV.logs.length > 60) AV.logs.shift();
      window['__rk836Av' + k] = v;
    } catch (e0) {}
  }
  function clearTimers() { S.timers.forEach(function (h) { try { clearTimeout(h); } catch (e) {} }); S.timers = []; }
  function later(fn, ms) { var h = setTimeout(fn, ms); S.timers.push(h); return h; }
  function isFn(f) { return typeof f === 'function'; }

  function reduceMotion() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  /* 2G·절전 모드(saveData) — 영상 다운로드/견인 연출 건너뛰고 가벼운 정지 PNG + 즉시 화면 오픈 */
  function lowNet() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return false;
      if (c.saveData === true) return true;
      var et = String(c.effectiveType || '').toLowerCase();
      return et === '2g' || et === 'slow-2g';
    } catch (e0) { return false; }
  }
  function roomEl() { return id('rk816lRoom'); }
  function roomActive() {
    var r = roomEl();
    if (!r) return false;
    var c = r.classList;
    return c.contains('is-on') && !c.contains('is-away') && !c.contains('rk825-away') && !c.contains('rk836-tow-on');
  }
  function normKind(k) {
    var s = String(k == null ? '' : k).toLowerCase().replace(/\s+/g, '');
    return NORM[s] || 'doc';
  }
  function rectOf(e) {
    if (!e) return null;
    try {
      var r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return null;
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
    } catch (e0) { return null; }
  }

  /* ══ VP9 alpha 판정 — 24×24 canvas 모서리 알파 ═════════════════════════════ */
  function alphaProbe(v, cb) {
    var done = false;
    function fin(ok) { if (done) return; done = true; cb(ok); }
    try {
      if (!v || v.readyState < 2) { fin(false); return; }
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d');
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(1, 1, 1, 1).data;
      fin(d[3] <= 8);
    } catch (e) { fin(false); }
    setTimeout(function () { fin(false); }, 1500);
  }

  /* ══ ① 견인 오버레이 ════════════════════════════════════════════════════════ */
  function ensureOverlay() {
    if (S.ov && S.ov.parentNode) return S.ov;
    var d = id('rk836Tow');
    if (!d) {
      d = document.createElement('div');
      d.id = 'rk836Tow'; d.className = 'rk836-tow'; d.setAttribute('aria-hidden', 'true'); d.setAttribute('data-phase', 'idle');
      d.innerHTML = ''
        + '<div class="rk836-rig" id="rk836Rig">'
        +   '<video class="rk836-vid" id="rk836Vid" muted playsinline preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        +   '<div class="rk836-cargo" id="rk836Cargo" hidden><i class="rk836-hang" aria-hidden="true"></i><div class="rk836-cargo-scr" id="rk836CargoScr"></div></div>'
        + '</div>'
        + '<div class="rk836-pop" id="rk836Pop" hidden><div class="rk836-pop-in" id="rk836PopIn"></div></div>';
      document.body.appendChild(d);
    }
    S.ov = d; S.rig = id('rk836Rig'); S.vid = id('rk836Vid'); S.cargo = id('rk836Cargo');
    S.cargoScr = id('rk836CargoScr'); S.pop = id('rk836Pop'); S.popIn = id('rk836PopIn');
    if (S.vid && !S.vid.__rk836e) {
      S.vid.__rk836e = 1;
      S.vid.addEventListener('error', function () { S.vidErr = 1; log('VidErr', { src: S.vidSrc, at: now() }); });
    }
    return d;
  }

  /* 영상 로드 + 알파 확인 (lazy — towOpen 첫 호출 때만) */
  function loadTowVideo(src, cb) {
    ensureOverlay();
    var v = S.vid;
    if (!v) { cb(false); return; }
    function ready() { return v.readyState >= 2 && v.videoWidth > 0; }
    function finishProbe() {
      alphaProbe(v, function (ok) {
        if (ok) { S.alphaOK = true; } else { S.alphaOK = false; }
        log('Alpha', { ok: ok, src: src.split('/').pop(), at: now() });
        cb(ok);
      });
    }
    var needLoad = (S.vidSrc !== src) || !ready();
    S.vidSrc = src; S.vidErr = 0;
    if (!needLoad) { finishProbe(); return; }
    try { v.pause(); } catch (e0) {}
    v.preload = 'auto';
    v.src = src;
    try { v.load(); } catch (e1) {}
    var settled = false;
    function go() { if (settled) return; settled = true; clearTimeout(to); finishProbe(); }
    function fail() { if (settled) return; settled = true; clearTimeout(to); log('LoadFail', { src: src.split('/').pop(), at: now() }); cb(false); }
    v.addEventListener('loadeddata', function once1() { v.removeEventListener('loadeddata', once1); go(); });
    v.addEventListener('error', function once2() { v.removeEventListener('error', once2); fail(); });
    var to = setTimeout(function () { if (ready()) go(); else fail(); }, 2400);
    if (ready()) go();
  }

  function setupCargo(kind) {
    if (!S.cargo || !S.cargoScr) return;
    var thumb = THUMB[kind] || THUMB.tv;
    var lb = kind === 'tv' ? '공지TV' : (kind === 'youtube' ? '유튜브' : 'CCTV');
    S.cargoScr.style.backgroundImage = 'url("' + thumb + '")';
    S.cargoScr.innerHTML = '<span class="rk836-cargo-lb">' + lb + '</span>';
    S.cargo.hidden = false; S.cargo.style.opacity = '1';
    S.cargo.classList.remove('is-swing');
  }

  function buildPop(kind) {
    if (!S.pop || !S.popIn) return;
    var o = S.opts || {};
    var m = META[kind] || META.doc;
    var h = '';
    if (kind === 'doc') {
      var title = o.title || m.title, sub = o.sub || m.sub;
      S.pop.style.width = 'min(84vw, 46vh, 380px)';
      S.pop.style.aspectRatio = '0.78';
      h = '<div class="rk836-doc">'
        + '<div class="rk836-doc-band"><span class="rk836-doc-ic" aria-hidden="true">' + m.ic + '</span>'
        +   '<div><b>' + title + '</b><i>' + sub + '</i></div><em>REKKA</em></div>'
        + '<div class="rk836-doc-row"><span>고객 성명</span><b>성명 · 연락처 자동 기입</b></div>'
        + '<div class="rk836-doc-row"><span>차량 정보</span><b>차종 · 번호 · 견인 거리</b></div>'
        + '<div class="rk836-doc-row"><span>견인 요금</span><b>기본요금 + 거리 · 야간/휴일 할증</b></div>'
        + '<div class="rk836-doc-lines"><i></i><i></i><i></i><i class="s"></i></div>'
        + '<div class="rk836-doc-foot"><span class="rk836-doc-sign">✍ 서명</span><span class="rk836-doc-stamp">렉카연대</span></div>'
        + '</div>';
    } else {
      var mm = META[kind] || META.tv;
      var badgeCls = kind === 'youtube' ? ' is-yt' : (kind === 'cctv' ? ' is-cctv' : '');
      S.pop.style.width = 'min(90vw, 112vh, 720px)';
      S.pop.style.aspectRatio = '16 / 9';
      h = '<div class="rk836-tv">'
        + '<div class="rk836-tv-scr" style="background-image:url(\'' + THUMB[kind] + '\')">'
        +   '<span class="rk836-tv-shade"></span>'
        +   '<span class="rk836-tv-badge' + badgeCls + '">' + mm.badge + '</span>'
        +   '<span class="rk836-tv-title"><b>' + mm.tv + '</b><i>' + mm.sub + '</i></span>'
        + '</div>'
        + '<div class="rk836-tv-bar"><i class="on"></i><i></i><i></i><span>' + mm.bar + '</span><em>24시</em></div>'
        + '</div>';
    }
    S.popIn.innerHTML = h;
  }

  function setPhase(p) {
    S.phase = p;
    if (S.ov) S.ov.setAttribute('data-phase', p);
    var t = S.t0 ? now() - S.t0 : 0;
    if (p !== 'idle' && p !== 'call') S.phaseAt[p] = t;
    log('Phase', { p: p, t: t, at: now() });
  }

  function invokeTarget(target, kind) {
    S.targetCalled++;
    try {
      if (isFn(target)) {
        S.targetResult = target(kind) === false ? false : true;
        log('Target', { via: 'fn', at: now() });
      } else if (target && target.nodeType === 1) {
        if (isFn(target.click)) target.click();
        S.targetResult = 'click';
        log('Target', { via: 'click', at: now() });
      } else {
        S.targetResult = null;
        log('Target', { via: 'none', at: now() });
      }
    } catch (e) { S.targetResult = 'err:' + (e && e.message || e); log('TargetErr', { e: String(e).slice(0, 140), at: now() }); }
  }

  function finishResolve(extra) {
    var r = S.resolve; S.resolve = null;
    if (r) {
      var out = { kind: S.kind, ok: true, targetCalled: S.targetCalled, targetResult: S.targetResult, phaseAt: Object.assign({}, S.phaseAt), reduced: !!S.reduced };
      if (extra) for (var k in extra) out[k] = extra[k];
      try { r(out); } catch (e0) {}
    }
  }

  function resetVisuals() {
    if (S.ov) S.ov.classList.remove('is-on', 'is-vid', 'is-cargo', 'is-pop', 'is-call');
    if (S.rig) {
      S.rig.classList.remove('is-stop', 'is-leave', 'is-call');
      S.rig.style.transition = 'none';
      S.rig.style.opacity = '1';
      S.rig.style.left = '50%'; S.rig.style.top = '0';
      S.rig.style.transform = 'translate3d(0,0,0)';
    }
    if (S.cargo) { S.cargo.hidden = true; S.cargo.style.opacity = '1'; S.cargo.classList.remove('is-swing'); }
    if (S.pop) {
      S.pop.hidden = true;
      S.pop.classList.remove('is-go', 'is-out');
      S.pop.style.transform = ''; S.pop.style.opacity = ''; S.pop.style.width = ''; S.pop.style.aspectRatio = '';
    }
    if (S.popIn) S.popIn.innerHTML = '';
    var r = roomEl(); if (r) r.classList.remove('rk836-tow-on');
  }

  function expandPhase() {
    if (S.phase !== 'stop') return;
    setPhase('expand');
    var vr = S.rig.getBoundingClientRect();
    var isDoc = S.kind === 'doc';
    var ax = vr.left + (isDoc ? 0.895 : 0.88) * vr.width;
    var ay = vr.top + (isDoc ? 0.545 : 0.53) * vr.height;
    var dx = Math.round(ax - S.vw / 2), dy = Math.round(ay - S.vh / 2);
    buildPop(S.kind);
    S.pop.hidden = false;
    S.ov.classList.add('is-pop');
    S.pop.classList.remove('is-go', 'is-out');
    S.pop.style.transform = 'translate(-50%,-50%) translate3d(' + dx + 'px,' + dy + 'px,0) scale(.22)';
    S.pop.style.opacity = '0';
    void S.pop.offsetWidth;
    S.pop.classList.add('is-go');
    S.pop.style.transform = 'translate(-50%,-50%) translate3d(0,0,0) scale(1)';
    S.pop.style.opacity = '1';
    S.popStart = { dx: dx, dy: dy };
    log('PopStart', { dx: dx, dy: dy, scale: 0.22, at: now() });
    /* 레키는 조용히 하단 대기 위치로 — 왼쪽으로 살짝 더 가며 투명하게 물러남 */
    S.rig.style.transition = 'transform .28s cubic-bezier(.4,0,1,1), opacity .24s ease';
    S.rig.style.transform = 'translate3d(' + Math.round(S.endX - 0.26 * S.vw) + 'px,0,0)';
    S.rig.style.opacity = '0';
    if (S.cargo) S.cargo.style.opacity = '0';
  }

  function donePhase() {
    if (S.phase !== 'expand') return;
    setPhase('done');
    invokeTarget(S.target, S.kind);
    if (S.pop) S.pop.classList.add('is-out');
  }

  function cleanupPhase() {
    if (S.phase !== 'done') return;
    setPhase('cleanup');
    S.on = false;
    try { if (S.vid) S.vid.pause(); } catch (e0) {}
    resetVisuals();
    log('Cleanup', { kind: S.kind, at: now() });
    S.phase = 'done';
    if (S.ov) S.ov.setAttribute('data-phase', 'done');
    finishResolve();
  }

  function startTow(kind, target, opts) {
    S.kind = kind; S.target = target; S.opts = opts || {};
    S.on = true; S.phaseAt = {}; S.targetCalled = 0; S.targetResult = null; S.alphaOK = null; S.reduced = false;
    ensureOverlay();
    clearTimers();
    resetVisuals();
    var room = roomEl();
    if (room) room.classList.add('rk836-tow-on');
    S.ov.classList.add('is-on');
    var vw = window.innerWidth, vh = window.innerHeight;
    var cs = Math.max(160, Math.min(0.62 * vw, 0.5 * vh, 460));
    var topY = Math.round(0.62 * vh - 0.828 * cs);
    if (topY < 8) topY = 8;
    if (topY + cs > vh - 4) topY = Math.max(4, vh - cs - 4);
    var endX = -cs / 2;                    /* left:50% + endX → 캔버스 가로 중앙 */
    var startX = Math.round(vw / 2 + 16);  /* 캔버스 왼쪽 끝 = 화면 오른쪽 바깥 */
    S.cs = cs; S.vw = vw; S.vh = vh; S.endX = endX; S.startX = startX;
    S.rig.style.width = cs + 'px'; S.rig.style.height = cs + 'px'; S.rig.style.top = topY + 'px'; S.rig.style.left = '50%';
    S.rig.style.transition = 'none';
    S.rig.style.opacity = '1';
    S.rig.style.transform = 'translate3d(' + startX + 'px,0,0)';
    log('TowStart', { kind: kind, cs: cs, top: topY, startX: startX, endX: endX, vw: vw, vh: vh, at: now() });
    if (S.vid) S.vid.loop = true;
    loadTowVideo(SRC.docPull, function (ok) {
      if (!S.on || S.kind !== kind) return;
      if (!ok) {
        S.alphaOK = false;
        log('TowFallback', { why: 'alpha-video', at: now() });
        instantVisual(kind, target, false);
        return;
      }
      S.ov.classList.add('is-vid');
      if (kind !== 'doc') { setupCargo(kind); S.ov.classList.add('is-cargo'); }
      else { S.cargo.hidden = true; }
      S.t0 = now();
      setPhase('enter');
      try { S.vid.currentTime = 0; var p = S.vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {}
      void S.rig.offsetWidth;
      S.rig.style.transition = 'transform ' + T.enter + 'ms cubic-bezier(.17,.84,.3,1)';
      S.rig.style.transform = 'translate3d(' + endX + 'px,0,0)';
      later(function () {
        if (S.phase !== 'enter') return;
        setPhase('stop');
        S.rig.classList.add('is-stop');
        if (S.cargo) S.cargo.classList.add('is-swing');
        try { S.vid.pause(); } catch (e1) {}
      }, T.enter);
      later(expandPhase, T.stop);
      later(donePhase, T.expand);
      later(cleanupPhase, T.cleanup);
    });
  }

  function startCall(target, opts) {
    S.kind = 'call'; S.target = target; S.opts = opts || {};
    S.on = true; S.phaseAt = {}; S.targetCalled = 0; S.targetResult = null; S.alphaOK = null; S.reduced = false;
    ensureOverlay();
    clearTimers();
    resetVisuals();
    /* 대화방 투명 레키 레이어 자리 그대로 (숨기기 전에 먼저 실측 · 없으면 중앙 하단 기본값) */
    var lay = id('rk835AlphaLayer'), r = null;
    try {
      if (lay) { var cs0 = getComputedStyle(lay); var rr0 = lay.getBoundingClientRect(); if (cs0.display !== 'none' && rr0.width > 8) r = { left: rr0.left, top: rr0.top, width: rr0.width, height: rr0.height }; }
    } catch (e0) {}
    var room = roomEl();
    if (room) room.classList.add('rk836-tow-on');
    S.ov.classList.add('is-on', 'is-call');
    var vw = window.innerWidth, vh = window.innerHeight;
    if (!r) { var sw = Math.min(0.354 * vw, 260); r = { left: (vw - sw) / 2, top: vh - 0.24 * vh - sw, width: sw, height: sw }; }
    S.vw = vw; S.vh = vh;
    S.rig.classList.add('is-call');
    S.rig.style.left = Math.round(r.left) + 'px'; S.rig.style.top = Math.round(r.top) + 'px';
    S.rig.style.width = Math.round(r.width) + 'px'; S.rig.style.height = Math.round(r.height) + 'px';
    S.cargo.hidden = true; S.pop.hidden = true;
    if (S.vid) S.vid.loop = false;
    log('CallStart', { rect: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, at: now() });
    loadTowVideo(SRC.calling, function (ok) {
      if (!S.on || S.kind !== 'call') return;
      if (!ok) {
        S.alphaOK = false;
        log('CallFallback', { why: 'alpha-video', at: now() });
        instantVisual('call', target, true);
        return;
      }
      S.ov.classList.add('is-vid');
      S.t0 = now();
      setPhase('call');
      try { S.vid.currentTime = 0; var p = S.vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e1) {}
      if (target) later(function () { if (S.phase === 'call' && S.targetCalled === 0) invokeTarget(target, 'call'); }, T.callTarget);
      later(function () {
        if (S.phase !== 'call') return;
        setPhase('done');
        S.rig.style.transition = 'opacity .28s ease';
        S.rig.style.opacity = '0';
        later(function () {
          if (S.kind !== 'call' || S.phase !== 'done') return;
          S.on = false;
          try { S.vid.pause(); } catch (e2) {}
          resetVisuals();
          clearTimers();
          log('Cleanup', { kind: 'call', at: now() });
          finishResolve({ callMs: T.call });
        }, 300);
      }, T.call);
    });
  }

  /* 즉시 중앙 오픈 폴백 — prefers-reduced-motion · alpha 영상 불가 */
  function instantVisual(kind, target, isReduced) {
    ensureOverlay();
    clearTimers();
    var wasOn = S.on;
    S.on = true;
    if (S.ov) S.ov.classList.remove('is-vid', 'is-cargo', 'is-call');
    S.rig.style.transition = 'none'; S.rig.style.opacity = '1';
    S.rig.style.transform = 'translate3d(' + (-S.vw / 2) + 'px,0,0)';
    if (kind === 'call') {
      setPhase('done');
      invokeTarget(target, kind);
      later(function () {
        S.on = false; resetVisuals(); log('Cleanup', { kind: 'call', instant: true, at: now() });
        finishResolve({ instant: true });
      }, 300);
      return;
    }
    S.ov.classList.add('is-on', 'is-pop');
    buildPop(kind);
    S.pop.hidden = false;
    S.pop.classList.remove('is-go', 'is-out');
    S.pop.style.transition = 'none';
    S.pop.style.transform = 'translate(-50%,-50%) translate3d(0,0,0) scale(1)';
    S.pop.style.opacity = '1';
    var t0 = now();
    S.t0 = t0;
    setPhase('done');
    S.phaseAt.done = 0;
    invokeTarget(target, kind);
    log('InstantOpen', { kind: kind, reduced: !!isReduced, at: now() });
    later(function () {
      if (S.pop) S.pop.classList.add('is-out');
      later(function () {
        S.on = false;
        if (S.vid) { try { S.vid.pause(); } catch (e0) {} }
        resetVisuals();
        log('Cleanup', { kind: kind, instant: true, at: now() });
        finishResolve({ instant: true, reduced: !!isReduced, instantMs: now() - t0 });
      }, 220);
    }, 520);
  }

  function cancel(why) {
    if (!S.on && !S.ov) return false;
    clearTimers();
    S.on = false;
    try { if (S.vid) S.vid.pause(); } catch (e0) {}
    resetVisuals();
    log('Cancel', { why: why || '', at: now() });
    finishResolve({ cancelled: true });
    return true;
  }

  /* public API — window.__rk836.towOpen(kind, targetElOrCb, opts) */
  function towOpen(kind, targetElOrCb, opts) {
    var k = normKind(kind);
    opts = opts || {};
    if (!opts.force && (ANIM.mode !== 'tow' || lowNet())) {
      /* 기본 «말풍선만» · «끄기» · 2G/절전 — 견인 연출 없이 곧바로 실제 화면 열기(기존 흐름 그대로) */
      var r0 = { kind: k, ok: true, skipped: (lowNet() ? 'low-net' : ('anim-mode:' + ANIM.mode)), targetCalled: 0, targetResult: null, phaseAt: {}, reduced: false };
      try {
        if (isFn(targetElOrCb)) { r0.targetResult = targetElOrCb(k) === false ? false : true; r0.targetCalled = 1; }
        else if (targetElOrCb && targetElOrCb.nodeType === 1 && isFn(targetElOrCb.click)) { targetElOrCb.click(); r0.targetResult = 'click'; r0.targetCalled = 1; }
      } catch (eSk) { r0.targetResult = 'err:' + (eSk && eSk.message || eSk); }
      log('Skip', { kind: k, mode: ANIM.mode, lowNet: lowNet(), skipped: r0.skipped, at: now() });
      return Promise.resolve(r0);
    }
    if (S.on) cancel('replaced');
    return new Promise(function (res) {
      S.resolve = res;
      if (opts.instant || reduceMotion()) {
        S.kind = k; S.target = targetElOrCb; S.opts = opts; S.reduced = true;
        S.targetCalled = 0; S.targetResult = null; S.phaseAt = {};
        S.vw = window.innerWidth; S.vh = window.innerHeight;
        var room = roomEl(); if (room) room.classList.add('rk836-tow-on');
        ensureOverlay();
        S.ov.classList.add('is-on');
        instantVisual(k, targetElOrCb, true);
        return;
      }
      if (k === 'call') startCall(targetElOrCb, opts);
      else startTow(k, targetElOrCb, opts);
    });
  }

  /* ══ ② 글자 톡방 레키 아바타 ══════════════════════════════════════════════ */
  function avatarVisible() {
    var box = id('bubbles');
    if (!box || document.hidden) return false;
    try {
      var cs = getComputedStyle(box);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') < 0.05) return false;
      var r = box.getBoundingClientRect();
      if (r.width < 20 || r.height < 20) return false;
      var room = roomEl();
      if (room && room.classList.contains('is-on') && !room.classList.contains('is-away') && !room.classList.contains('rk825-away') && !room.classList.contains('rk836-tow-on')) return false;
      return true;
    } catch (e) { return false; }
  }

  function ensureAvatarVideo() {
    if (AV.vid) return AV.vid;
    var v = document.createElement('video');
    v.id = 'rk836AvVid'; v.className = 'tr-av rk836-av-vid';
    v.muted = true; v.playsInline = true; v.loop = true; v.preload = 'none';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.disablePictureInPicture = true; v.tabIndex = -1;
    v.addEventListener('error', function () {
      AV.err[AV.cur || 'idle'] = 1;
      avLog('Err', { st: AV.cur, at: now() });
      if (AV.cur === 'idle' || AV.cur === '') avatarFallback('video-error');
      else { AV.cur = ''; updateAvatarState(true); }
    });
    AV.vid = v;
    return v;
  }

  function avatarFallback(why) {
    if (AV.dead) return;
    AV.dead = true; AV.alphaOK = false;
    avLog('Fallback', { why: why || '', at: now() });
    try { if (AV.vid) { AV.vid.pause(); if (AV.vid.parentNode) AV.vid.parentNode.removeChild(AV.vid); } } catch (e0) {}
    syncStaticOnly();
  }

  function syncStaticOnly() {
    var box = id('bubbles'); if (!box) return;
    var rows = box.querySelectorAll('.tr-msg.ai');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var img = row.querySelector('img.rk836-av-static') || row.querySelector('img.tr-av');
      if (!img) { img = document.createElement('img'); img.className = 'tr-av rk836-av-static'; img.alt = ''; row.insertBefore(img, row.firstChild); }
      if ((img.getAttribute('src') || '') !== SRC.png) img.src = SRC.png;
      img.hidden = false;
    }
  }

  function startAvatar() {
    if (AV.started) return;
    AV.started = true;
    var v = ensureAvatarVideo();
    AV.cur = 'idle';
    v.src = SRC.idle; v.preload = 'auto'; v.loop = true;
    try { v.load(); } catch (e0) {}
    var probed = false;
    function probe() {
      if (probed) return; probed = true; AV.probing = true;
      alphaProbe(v, function (ok) {
        AV.probing = false;
        if (ok) {
          AV.alphaOK = true;
          avLog('AlphaOn', { at: now() });
          updateAvatarState(true);
          updateAvatarPlayback();
          /* 나머지 상태는 브라우저 캐시만 미리 데워 둔다(영상 태그 추가 0) */
          setTimeout(function () {
            try { fetch(SRC.speaking).catch(function () {}); fetch(SRC.happy).catch(function () {}); if (earmuffsOn()) fetch(SRC.earmuffs).catch(function () {}); } catch (e1) {}
          }, 1200);
        } else {
          avatarFallback('alpha-unsupported');
        }
      });
    }
    if (v.readyState >= 2) probe();
    else {
      v.addEventListener('loadeddata', function once() { v.removeEventListener('loadeddata', once); probe(); });
      var p = null; try { p = v.play(); } catch (e2) {}
      if (p && p.catch) p.catch(function () { setTimeout(function () { if (v.readyState >= 2 && !AV.alphaOK && !AV.dead && !probed) probe(); }, 900); });
      setTimeout(function () { if (v.readyState >= 2 && !probed && !AV.dead) probe(); }, 700);
      setTimeout(function () { if (!probed && !AV.alphaOK && !AV.dead) avatarFallback('timeout'); }, 2600);
    }
  }

  function avatarSpeaking() {
    var st = (window.__talk && window.__talk.state) || {};
    if (st.speaking) return true;
    var chat = document.querySelector('.tr-chat');
    return !!(chat && chat.classList.contains('is-speaking'));
  }

  function avatarDesired() {
    var t = now();
    var speaking = avatarSpeaking();
    if (AV.pendingHappy && !speaking) {
      AV.pendingHappy = false;
      AV.happyUntil = t + T.happyMs; AV.happyWhy = 'done';
      avLog('Happy', { why: 'done', at: t });
    }
    if (AV.happyUntil && t >= AV.happyUntil) { AV.happyUntil = 0; AV.happyWhy = ''; }
    if (AV.happyUntil) return earmuffsOn() ? 'earmuffs' : 'happy';   /* v859 — 첫 인사·완료 기쁨 = 귀마개·목도리 레키(옵션 OFF 면 기존 happy) */
    if (speaking) return 'speaking';
    var st2 = (window.__talk && window.__talk.state) || {};
    if (st2.rec) return 'listening';
    return earmuffsOn() ? 'earmuffs' : 'idle';   /* v859 — 대화방 대기 자세 = 귀마개·목도리 레키(옵션 OFF 면 기존 idle) */
  }

  function updateAvatarState(force) {
    if (!AV.alphaOK || !AV.vid) return;
    var want = avatarDesired();
    if (AV.err[want]) want = 'idle';
    if (!force && want === AV.cur) return;
    AV.cur = want;
    var v = AV.vid;
    v.loop = (want !== 'happy');
    try { v.src = SRC[want] || SRC.idle; v.load(); var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {}
    avLog('State', { st: want, at: now() });
  }

  function updateAvatarPlayback() {
    var v = AV.vid; if (!v || !v.parentNode) return;
    if (avatarVisible()) {
      if (v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {} }
    } else if (!v.paused) {
      try { v.pause(); } catch (e1) {}
    }
  }

  function placeVideoInRow(row) {
    if (!AV.alphaOK) return null;
    var v = ensureAvatarVideo();
    if (v.parentNode === row) return v;
    if (v.parentNode) v.parentNode.removeChild(v);
    var bub = row.querySelector('.tr-bub');
    if (bub) row.insertBefore(v, bub); else row.appendChild(v);
    avLog('Move', { at: now() });
    return v;
  }

  function ensureAvatarOff() {
    if (AV.vid && AV.vid.parentNode) {
      try { AV.vid.pause(); } catch (e0) {}
      AV.vid.parentNode.removeChild(AV.vid);
    }
    AV.cur = '';
    syncStaticOnly();
  }

  function syncAvatars() {
    var box = id('bubbles');
    if (!box) return;
    if (ANIM.mode === 'off' || lowNet()) { if (avatarVisible()) ensureAvatarOff(); return; }
    if (!avatarVisible()) {
      if (AV.vid && AV.vid.parentNode && !AV.vid.paused) { try { AV.vid.pause(); } catch (e0) {} }
      return;
    }
    var rows = box.querySelectorAll('.tr-msg.ai');
    if (!rows.length) {
      if (AV.vid && AV.vid.parentNode) { try { AV.vid.pause(); } catch (e1) {} AV.vid.parentNode.removeChild(AV.vid); }
      return;
    }
    var last = rows[rows.length - 1];
    /* ① 이전 AI 말풍선 — 신규 투명 정지 PNG 로 교체 (옛 흰 원/구형 엠블럼 제거) */
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (row === last) continue;
      var av = row.querySelector(':scope > .tr-av');
      if (av && av.tagName === 'VIDEO') { try { av.pause(); } catch (e2) {} if (av.parentNode) av.parentNode.removeChild(av); av = null; }
      var img = row.querySelector('img.rk836-av-static') || row.querySelector('img.tr-av');
      if (!img) { img = document.createElement('img'); img.className = 'tr-av rk836-av-static'; img.alt = ''; row.insertBefore(img, row.firstChild); }
      img.classList.add('rk836-av-static');
      if ((img.getAttribute('src') || '') !== SRC.png) img.src = SRC.png;
      img.hidden = false;
    }
    /* ② 최신 AI 말풍선 — 정지 PNG 폴백 이미지 + (알파 지원 시) 살아 움직이는 <video> 1개 */
    var lastImg = last.querySelector('img.rk836-av-static') || last.querySelector('img.tr-av');
    if (!lastImg) { lastImg = document.createElement('img'); lastImg.className = 'tr-av rk836-av-static'; lastImg.alt = ''; last.insertBefore(lastImg, last.firstChild); }
    lastImg.classList.add('rk836-av-static');
    if ((lastImg.getAttribute('src') || '') !== SRC.png) lastImg.src = SRC.png;
    if (AV.dead) { lastImg.hidden = false; return; }
    if (!AV.started) startAvatar();
    if (AV.alphaOK) {
      var pv = placeVideoInRow(last);
      if (pv) { lastImg.hidden = true; } else { lastImg.hidden = false; }
    } else { lastImg.hidden = false; }
    /* 새 말풍선 → happy 예약 (답변 중이면 speaking 이 끝난 뒤) / 첫 인사 happy */
    if (last !== AV.lastAi) {
      AV.lastAi = last;
      var bb = last.querySelector('.tr-bub');
      var tx = bb ? (bb.textContent || '') : '';
      if (POS_RE.test(tx)) { AV.pendingHappy = true; avLog('HappyQueued', { at: now() }); }
      else if (!AV.greeted && GREET_RE.test(tx)) { AV.greeted = true; AV.happyUntil = now() + T.happyMs; AV.happyWhy = 'greet'; avLog('Happy', { why: 'greet', at: now() }); }
      else { AV.greeted = AV.greeted || false; }
    }
    updateAvatarState(false);
    updateAvatarPlayback();
  }

  var AV_SYNC_T = 0;
  function scheduleAvSync() {
    if (AV_SYNC_T) return;
    AV_SYNC_T = setTimeout(function () { AV_SYNC_T = 0; try { syncAvatars(); } catch (e0) {} }, 30);
  }

  /* ══ ③ 실제 화면 트리거 연결 (음성방 안에서만 — 최소 접촉 · 기존 흐름 그대로 통과) ══ */
  var ORIG = null;
  function closeRoomCard() {
    try { if (window.__rk816lRoom && isFn(window.__rk816lRoom.closeCard)) window.__rk816lRoom.closeCard(); } catch (e0) {}
  }
  function callOrig(name, self, args) {
    if (!ORIG || !isFn(ORIG[name])) return undefined;
    S.internal++;
    try { return ORIG[name].apply(self || window.__talk, args || []); }
    finally { S.internal--; }
  }

  function wrapTalk() {
    var t = window.__talk;
    if (!t || t.__rk836w) return;
    ORIG = { openDocSet: t.openDocSet, openSimpleFee: t.openSimpleFee, openView: t.openView, openReelAd: t.openReelAd };
    t.__rk836w = 1;
    if (isFn(ORIG.openDocSet)) {
      t.openDocSet = function (page) {
        var args = arguments;
        if (roomActive() && !S.on && !S.internal) {
          var title = page === 'invoice' ? '계산서' : ((page === 'fee' || page === 'quote') ? '견적서' : '구난동의서');
          return towOpen('doc', function () { closeRoomCard(); return ORIG.openDocSet.apply(t, args); }, { title: title });
        }
        return ORIG.openDocSet.apply(t, args);
      };
    }
    if (isFn(ORIG.openSimpleFee)) {
      t.openSimpleFee = function () {
        var args = arguments;
        if (roomActive() && !S.on && !S.internal) {
          return towOpen('doc', function () { closeRoomCard(); return ORIG.openSimpleFee.apply(t, args); }, { title: '표준요금표 · 견적서', sub: '1구간 기본요금 · 거리·할증 자동 계산' });
        }
        return ORIG.openSimpleFee.apply(t, args);
      };
    }
    if (isFn(ORIG.openView)) {
      t.openView = function (name, opts) {
        var args = arguments;
        if (roomActive() && !S.on && !S.internal) {
          if (name === 'youtube') return towOpen('youtube', function () { closeRoomCard(); return ORIG.openView.apply(t, args); });
          if (name === 'cctv') return towOpen('cctv', function () { closeRoomCard(); return ORIG.openView.apply(t, args); });
        }
        return ORIG.openView.apply(t, args);
      };
    }
    if (isFn(ORIG.openReelAd)) {
      t.openReelAd = function () {
        var args = arguments;
        if (roomActive() && !S.on && !S.internal) {
          return towOpen('tv', function () { closeRoomCard(); return ORIG.openReelAd.apply(t, args); });
        }
        return ORIG.openReelAd.apply(t, args);
      };
    }
    var rs = window.__rk816lRoom;
    if (rs && isFn(rs.show) && !rs.__rk836w) {
      rs.__rk836w = 1;
      var oshow = rs.show;
      rs.show = function (kind) {
        if (ANIM.mode === 'tow' && roomActive() && !S.on && !S.internal && (kind === 'doc' || kind === 'quote' || kind === 'cctv')) {
          var k = kind === 'cctv' ? 'cctv' : 'doc';
          var target = kind === 'cctv'
            ? function () { return callOrig('openView', t, ['cctv', { raw: '' }]); }
            : (kind === 'quote'
              ? function () { return callOrig('openSimpleFee', t, []); }
              : function () { return callOrig('openDocSet', t, ['consent']); });
          var p = towOpen(k, target, kind === 'quote' ? { title: '표준요금표 · 견적서' } : null);
          closeRoomCard();
          return p;
        }
        return oshow.apply(this, arguments);
      };
    }
    log('Wrapped', { at: now() });
  }

  /* 음성방 사용자 말풍선 → 견인 연출 트리거 (음성방이 열려 있을 때만) */
  var ROOM_SEEN = null;
  function scanRoomBubbles() {
    var box = id('bubbles');
    if (!box) return;
    if (!ROOM_SEEN) ROOM_SEEN = new Set();
    var rows = box.querySelectorAll('.tr-msg.user .tr-bub');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (ROOM_SEEN.has(r)) continue;
      ROOM_SEEN.add(r);
      if (!roomActive() || S.on || ANIM.mode !== 'tow') continue;
      if (r.classList.contains('tr-bub-photo')) continue;
      if (r.hasAttribute('data-rk837call')) continue;   /* v837 — 내 연락처 «OOO 전화» 결과 카드는 견인 연출로 가로채지 않는다 */
      var sp = r.querySelector('span');
      var tx = (sp ? sp.textContent : r.textContent) || '';
      tx = tx.replace(/\s+/g, ' ').trim();
      if (tx) { try { handleRoomRequest(tx); } catch (e0) { log('ReqErr', { e: String(e0).slice(0, 100), at: now() }); } }
    }
  }
  function handleRoomRequest(tx) {
    var t = window.__talk;
    if (!ORIG) return false;
    if (/(cctv|씨씨티비|씨씨티브이|도로\s*영상)/i.test(tx)) {
      if (isFn(ORIG.openView)) { towOpen('cctv', function () { closeRoomCard(); return callOrig('openView', t, ['cctv', { raw: '' }]); }); return true; }
    }
    if (/(유튜브|youtube)/i.test(tx)) {
      if (isFn(ORIG.openView)) { towOpen('youtube', function () { closeRoomCard(); return callOrig('openView', t, ['youtube', { raw: '' }]); }); return true; }
    }
    if (/(공지\s*(tv|티비|텔레비)|공지사항|공지\s*보여|공지\s*틀|리일\s*광고)/i.test(tx)) {
      if (isFn(ORIG.openReelAd)) { towOpen('tv', function () { closeRoomCard(); return callOrig('openReelAd', t, []); }); return true; }
    }
    if (/(동의서|계산서|견적서|서류|문서)/.test(tx)) {
      var page = /계산서/.test(tx) ? 'invoice' : (/견적서/.test(tx) ? 'fee' : 'consent');
      var title = page === 'invoice' ? '계산서' : (page === 'fee' ? '견적서' : '구난동의서');
      if (isFn(ORIG.openDocSet)) { towOpen('doc', function () { closeRoomCard(); return callOrig('openDocSet', t, [page]); }, { title: title }); return true; }
    }
    if (/(전화\s*(걸|연결|해|부탁)|통화|바로\s*전화|전화\s*좀)/.test(tx)) {
      towOpen('call', null); return true;
    }
    return false;
  }

  /* ══ ④ 레키 애니메이션 3단 선택 — ▦ 전체 › «홈 위젯 · 메뉴 바꾸기» 시트 맨 위 ══ */
  var SHEET_ID = 'rk836AnimSet';
  function animSheetHtml() {
    var m = ANIM.mode;
    function btn(v, lb, sub) {
      return '<button type="button" class="rk836-an-btn' + (m === v ? ' is-on' : '') + '" data-rk836anim="' + v + '" role="radio" aria-checked="' + (m === v ? 'true' : 'false') + '" aria-label="레키 애니메이션 — ' + lb + '">'
        + '<b>' + lb + '</b><i>' + sub + '</i></button>';
    }
    return '<div class="rk836-an-hd"><span class="rk836-an-ic" aria-hidden="true">🚚</span>'
      + '<div class="rk836-an-ttl"><b>레키 애니메이션</b><span>이 폰에만 저장 · 선택 없으면 «말풍선만»</span></div>'
      + '<em id="rk836AnimNow">' + ANIM_LABEL[m] + '</em></div>'
      + '<div class="rk836-an-seg" role="radiogroup" aria-label="레키 애니메이션 선택">'
      + btn('bubble', '말풍선만', '기본 · 가볍게') + btn('tow', '견인 포함', '견인 → 확 펴짐') + btn('off', '끄기', '정지 아이콘')
      + '</div>';
  }
  function ensureAnimSheet() {
    var body = id('rk834HwBody'); if (!body) return false;
    var el = id(SHEET_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = SHEET_ID; el.className = 'rk836-an'; el.setAttribute('data-rk823-noswipe', '1');
      el.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk836anim]') : null;
        if (!b) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        setAnimMode(b.getAttribute('data-rk836anim'));
      }, true);
      body.insertBefore(el, body.firstChild);
      log('SheetInject', { at: now() });
    }
    el.innerHTML = animSheetHtml();
    return true;
  }
  function refreshAnimSheet() {
    var el = id(SHEET_ID);
    if (el) { el.innerHTML = animSheetHtml(); }
    else { try { ensureAnimSheet(); } catch (e0) {} }
  }
  function watchSheet() {
    var el = id('rk834Hw');
    if (!el || el.hidden) return;
    var cur = id(SHEET_ID);
    if (!cur) { ensureAnimSheet(); return; }
    /* 모드가 밖에서 바뀐 경우(다른 탭 등) 대비 — 현재 모드와 표시가 다르면 갱신 */
    var on = cur.querySelector('.rk836-an-btn.is-on');
    if (!on || on.getAttribute('data-rk836anim') !== ANIM.mode) cur.innerHTML = animSheetHtml();
  }

  /* «끄기» — 대화방 투명 레키도 정지 PNG 만 (v835 4상태 영상 pause) */
  function tickRoomAnim() {
    var room = roomEl(); if (!room) return;
    var off = (ANIM.mode === 'off') || lowNet();
    var st835 = null;
    try { st835 = window.__rk835 && window.__rk835.state ? window.__rk835.state() : null; } catch (e0) {}
    if (off) {
      var img = id('rk835AlphaImg');
      if (img && !/rk-alpha-idle\.png/.test(img.getAttribute('src') || '')) img.src = SRC.png;
      if (room.classList.contains('rk835-on')) { room.classList.remove('rk835-on'); room.classList.add('rk835-fb'); log('RoomOff', { at: now() }); }
      var vs = room.querySelectorAll('#rk835AlphaLayer video');
      for (var i = 0; i < vs.length; i++) { if (!vs[i].paused) { try { vs[i].pause(); } catch (e1) {} } }
    } else if (room.classList.contains('rk835-fb') && st835 && st835.alphaOK === true && st835.fb === false) {
      room.classList.remove('rk835-fb'); room.classList.add('rk835-on'); log('RoomOn', { at: now() });
    }
  }

  /* ══ 틱 — 아바타 동기(160ms) · 가벼움 · 안 보이면 pause ═══════════════════ */
  function tick() {
    try { syncAvatars(); } catch (e0) {}
    try { scanRoomBubbles(); } catch (e1) {}
    try { tickRoomAnim(); } catch (e2) {}
    try { watchSheet(); } catch (e3) {}
  }

  function init() {
    ensureOverlay();
    try { setInterval(tick, 160); } catch (e0) {}
    var tries = 0;
    var iv = setInterval(function () {
      if (window.__talk && window.__rk816lRoom) { wrapTalk(); }
      if (window.__talk && window.__rk816lRoom) { clearInterval(iv); }
      if (++tries > 120) { try { clearInterval(iv); } catch (e1) {} }
    }, 100);
    try { wrapTalk(); } catch (e2) {}
    try {
      var box = id('bubbles');
      if (box && !box.__rk836mo) {
        box.__rk836mo = 1;
        new MutationObserver(function () { scheduleAvSync(); }).observe(box, { childList: true, subtree: true, characterData: true });
      }
    } catch (e3) {}
    window.addEventListener('resize', function () { /* 타임라인 중 리사이즈는 무시(연출 1회성) */ });
    try {
      if (window.MutationObserver) new MutationObserver(function () { try { watchSheet(); } catch (e4) {} }).observe(document.body, { childList: true, subtree: false });
    } catch (e5) {}
    loadAnim();
    tick();
  }

  window.__rk836 = {
    version: V,
    timing: T, src: SRC,
    towOpen: towOpen,
    cancel: cancel,
    isOn: function () { return S.on; },
    lowNet: lowNet,
    animKey: ANIM_KEY,
    animModes: ANIM_MODES.slice(),
    animMode: function () { return ANIM.mode; },
    setAnimMode: setAnimMode,
    earmuffsOn: earmuffsOn, setEarmuffs: setEarmuffs, earmuffsKey: EAR_KEY,
    state: function () {
      var sc = 0;
      try {
        if (S.pop && !S.pop.hidden) {
          var tr = getComputedStyle(S.pop).transform;
          var m = tr && tr.match(/matrix\(([^)]+)\)/);
          if (m) { var a = m[1].split(',').map(parseFloat); sc = Math.round(Math.sqrt(a[0] * a[0] + a[1] * a[1]) * 100) / 100; }
          else sc = 1;
        }
      } catch (e0) {}
      var pr = (S.pop && !S.pop.hidden) ? rectOf(S.pop) : null;
      var rr = S.rig ? rectOf(S.rig) : null;
      var cr = (S.cargo && !S.cargo.hidden) ? rectOf(S.cargo) : null;
      var vd = null;
      if (S.vid) {
        vd = {
          src: String(S.vid.currentSrc || S.vid.src || '').split('/').pop(), paused: !!S.vid.paused, rs: S.vid.readyState,
          w: S.vid.videoWidth, h: S.vid.videoHeight, ct: Math.round((S.vid.currentTime || 0) * 100) / 100, loop: !!S.vid.loop,
          op: getComputedStyle(S.vid).opacity, pe: getComputedStyle(S.vid).pointerEvents
        };
      }
      var room = roomEl();
      return {
        on: S.on, animMode: ANIM.mode, lowNet: lowNet(), kind: S.kind, phase: S.phase, t: S.t0 ? now() - S.t0 : 0,
        phaseAt: Object.assign({}, S.phaseAt), reduced: !!S.reduced, alphaOK: S.alphaOK, vidErr: S.vidErr,
        targetCalled: S.targetCalled, targetResult: S.targetResult,
        cs: S.cs, endX: S.endX, startX: S.startX, vw: S.vw, vh: S.vh,
        rigRect: rr, popRect: pr, popScale: sc, cargoRect: cr, vid: vd,
        ovCls: S.ov ? S.ov.className : '', ovPhase: S.ov ? S.ov.getAttribute('data-phase') : '',
        roomCls: room ? room.className : '',
        popCls: S.pop ? S.pop.className : '',
        logs: S.logs.slice(-30)
      };
    },
    avState: function () {
      var box = id('bubbles');
      var rows = box ? Array.prototype.slice.call(box.querySelectorAll('.tr-msg.ai')) : [];
      return {
        started: AV.started, alphaOK: AV.alphaOK, dead: !!AV.dead, cur: AV.cur, earmuffs: earmuffsOn(), happyActive: !!(AV.happyUntil && now() < AV.happyUntil),
        happyWhy: AV.happyWhy, pendingHappy: !!AV.pendingHappy, visible: avatarVisible(),
        vidCount: box ? box.querySelectorAll('video').length : 0,
        imgCount: box ? box.querySelectorAll('img.tr-av').length : 0,
        rows: rows.map(function (r, i) {
          var kids = [];
          for (var j = 0; j < r.children.length; j++) {
            var c = r.children[j];
            if (c.classList && c.classList.contains('tr-av')) {
              kids.push({
                tag: c.tagName, cls: c.className, hidden: !!c.hidden, src: String(c.currentSrc || c.src || '').split('/').pop(),
                paused: c.tagName === 'VIDEO' ? !!c.paused : null,
                rs: c.tagName === 'VIDEO' ? c.readyState : null, w: c.tagName === 'VIDEO' ? c.videoWidth : (c.naturalWidth || 0),
                loop: c.tagName === 'VIDEO' ? !!c.loop : null, last: i === rows.length - 1,
                op: getComputedStyle(c).opacity, disp: getComputedStyle(c).display, bg: getComputedStyle(c).backgroundImage.slice(0, 60)
              });
            }
          }
          return { txt: ((r.querySelector('.tr-bub') || r).textContent || '').trim().slice(0, 26), avs: kids };
        }),
        logs: AV.logs.slice(-20)
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
