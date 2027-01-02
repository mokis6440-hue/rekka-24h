/*! rk-v928-motion-chat.js — v928 로컬 (로컬 전용 · 푸시·배포·Worker 접촉 없음)
   ① 240번 3단 상태 모션 + 라이트 링 동기화
      · ● 듣는중 = 눈 빼꼼(03_peek_a_boo.webm 0~2초 컷 루프) · 링 숨김
      · ● 생각중 = 턱 괴고 고민 + 땀방울 + 눈 깜빡임 + 입술 중얼 + 호박색 링(6s 천천히)
      · ● 실행중 = 노트북 + 헤드셋 + 경광등 회전 + 헤드라이트 2개 황색 불빛 + 타이핑 손가락 + 주황 링(1.3s)
      · 링·경광등·글로우·헤드라이트가 전부 «--rk928-beat» 한 박자를 같이 쓴다
      · 음성대화방(#rk104Hero) · 구슬(#rkOrb → 레키 톡방/홈) 에서 상태 전환 시 자연스럽게 전환
      · 기존 assets/rekki-mascot/*.webm 22종 상황별 등록표(ALPHA) — 평소 대기 때 상황(비/눈/인사/응원/검색/서류 등) 순환
   ② 241번 톡방 사진 말풍선 — 1장 42% 오른쪽 · 2×2/3×3 바둑판 · 시간+방금 읽음 · 터치 확대(핀치·＋/－·뒤로 LIFO)
   ③ 화물차 vs 렉카 기사 — 내 정보 원터치 서류 카드 역할 탭(전체 · 렉카 기사 · 화물차 기사) + 화물차 운송료(174) 조회
   검증용: window.__rk928 = { ver, state(), setRole(r), openCargo(), closeCargo(), playAlpha(k), stopAlpha(),
                             zoomIn(), zoomOut(), viewerReset() } */
(function () {
  'use strict';
  if (window.__rk928 && window.__rk928.ver === '928') return;
  var VER = '928';
  var H = document.documentElement;
  try { H.classList.add('rk928-on'); H.setAttribute('data-rk928', '1'); } catch (e00) {}

  var ST_DIR = 'assets/rekki-states/';
  /* v936 (259번) — 옛 파란 트럭 알파(rekki-alpha) 삭제 → 공식 파란 앞머리 로봇 모션(rekki-mascot)만 사용 */
  var ALPHA_DIR = 'assets/rekki-mascot/';
  var SRC = {
    think: ST_DIR + 'think_chin.webp?v=928',
    execBase: ST_DIR + 'exec_laptop_base.webp?v=928',
    execHand: ST_DIR + 'exec_hand.webp?v=928',
    execFull: ST_DIR + 'exec_laptop.webp?v=928',
    /* v936 (259번) — «음성 상담 원» 듣는중 기본 모션: 옛 트럭 빼꼼(01_wave_greet.webm) 삭제 → 공식 인사 모션 */
    peek: ALPHA_DIR + '01_wave_greet.webm?v=936',
    hop: ALPHA_DIR + 'rekki_hair_official.webp?v=936'
  };

  /* v936 (259번) — «음성 상담 원 안» 자동 순환 모션 5종 (전부 기존 공식 자산 · 새 파일 0 · 404 0)
     통통 튀기(공식 정지컷 + CSS 콩콩) → 물구나무 V(02_handstand_v_polished) → 로봇→트럭 변신(rekki_transform)
     → 응원(04_cheer_beacon) → 윙크(10_wink) → 다시 처음 */
  var LISTEN_CYCLE = [
    { k: 'bounce',    label: '통통 튀기',       kind: 'img', src: ALPHA_DIR + 'rekki_hair_official.webp?v=936', ms: 3300 },
    { k: 'handv',     label: '물구나무 V',      kind: 'vid', src: ALPHA_DIR + '02_handstand_v_polished.mp4?v=936', ms: 8200 },
    { k: 'transform', label: '로봇→트럭 변신',  kind: 'vid', src: ALPHA_DIR + 'rekki_transform.webm?v=936', ms: 6200 },
    { k: 'cheer',     label: '응원',           kind: 'vid', src: ALPHA_DIR + '04_cheer_beacon.webm?v=936', ms: 4200 },
    { k: 'wink',      label: '윙크',           kind: 'vid', src: ALPHA_DIR + '10_wink.webm?v=936', ms: 5400 }
  ];
  var LISTEN = { ix: -1, cur: '', since: 0, plays: 0, log: [] };

  /* ── 도우미 ────────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function timeLabel(ts) {
    var d = new Date(ts || now()), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후', hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + pad2(m);
  }
  function won(n) { try { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); } catch (e) { return String(Math.round(Number(n) || 0)); } }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function stop(e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errors.length > 10) S.errors.shift(); } catch (e0) {} }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || 'home'; } catch (e) { return 'home'; } }

  var S = {
    ticks: 0, errors: [],
    voiceSt: '', orbSt: '', orbWhy: '',
    alpha: { ix: -1, cur: '', plays: 0, nextAt: 0, until: 0, log: [] },
    role: 'all', roleChanges: 0,
    photo: { rows: 0, metas: 0, grids: 0, viewers: 0 },
    cargo: { ton: '5', km: 30, car: 'cargo', len: 'short', pal: 1, item: 'general', rates: {}, opens: 0 }, restores: 0
  };

  /* ══════════════════════════════════════════════════════════════════════════
     ① 알파 모션 22종 — 상황별 등록표
     ══════════════════════════════════════════════════════════════════════════ */
  /* v936 (259번) — 옛 트럭 알파 22종 삭제 → 공식 파란 앞머리 로봇 모션 10종(기존 rekki-mascot 자산 그대로) */
  var ALPHA = [
    { f: '01_wave_greet.webm',         k: 'wave',      label: '공식 인사',        sit: ['idle', 'happy'] },
    { f: '02_run_dispatch.webm',       k: 'run',       label: '출동 달리기',      sit: ['idle', 'happy'] },
    { f: '03_peek_a_boo.webm',         k: 'peek',      label: '빼꼼 놀라기',      sit: ['idle', 'peek'] },
    { f: '04_cheer_beacon.webm',       k: 'cheer',     label: '응원',             sit: ['cheer', 'idle'] },
    { f: '05_typing_laptop.webm',      k: 'typing',    label: '노트북 작업',      sit: ['think', 'search'] },
    { f: '10_wink.webm',               k: 'wink',      label: '윙크',             sit: ['idle', 'happy'] },
    { f: '02_handstand_v.webm',        k: 'handv',     label: '물구나무 V',       sit: ['cheer', 'idle'] },
    { f: 'rekki_transform.webm',       k: 'transform', label: '로봇→트럭 변신',   sit: ['idle'] },
    { f: 'rekki_handstand_kick.webm',  k: 'kick',      label: '물구나무 발장구',  sit: ['idle'] },
    { f: 'rekki_instructor_new.webm',  k: 'coach',     label: '조교 레키',        sit: ['idle'] }
  ];
  var ALPHA_BY_K = {};
  ALPHA.forEach(function (a) { ALPHA_BY_K[a.k] = a; });
  function weatherNow() {
    try {
      var fx = (H.getAttribute('data-rk846-wx') || '').trim();
      if (!fx) { var w = id('talkWx'); if (w) fx = (w.getAttribute('data-fx') || '').trim(); }
      if (!fx) { var st = window.__rk846 && window.__rk846.state ? window.__rk846.state() : null; fx = (st && st.say && st.say.fx) || ''; }
      return (fx === 'rain' || fx === 'snow') ? fx : '';
    } catch (e) { return ''; }
  }
  function alphaPool() {
    var wx = weatherNow();
    var pool = [];
    /* v936 (259번) — 비/눈에도 공식 모션 순환(비 오는·눈 오는 트럭 알파 삭제) */
    if (wx === 'rain') pool = ['wave', 'wink', 'cheer', 'transform'];
    else if (wx === 'snow') pool = ['cheer', 'wink', 'run', 'handv'];
    else pool = ['wave', 'run', 'peek', 'cheer', 'typing', 'wink', 'handv', 'transform', 'kick', 'coach'];
    return pool;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 3단 상태 씬 DOM
     ══════════════════════════════════════════════════════════════════════════ */
  function sceneHtml() {
    return '<span class="rk928-ring"><i class="rk928-arc"></i><i class="rk928-pulse"></i></span>'
      + '<div class="rk928-stage">'
      +   '<video class="rk928-peek" muted loop playsinline preload="auto" tabindex="-1" aria-hidden="true" src="' + SRC.peek + '"></video>'
      +   '<video class="rk928-alphavid" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>'
      +   '<img class="rk928-hop" alt="" draggable="false" decoding="async">'
      +   '<div class="rk928-char rk928-think">'
      +     '<img class="rk928-img" src="' + SRC.think + '" alt="" draggable="false" decoding="async">'
      +     '<span class="rk928-beacon"><i></i></span><span class="rk928-bglow"></span>'
      +     '<span class="rk928-lamp l"></span><span class="rk928-lamp r"></span>'
      +     '<span class="rk928-lid l"></span><span class="rk928-lid r"></span>'
      +     '<span class="rk928-mouth"></span>'
      +   '</div>'
      +   '<div class="rk928-char rk928-exec">'
      +     '<img class="rk928-img" src="' + SRC.execBase + '" alt="" draggable="false" decoding="async">'
      +     '<img class="rk928-img rk928-hand" src="' + SRC.execHand + '" alt="" draggable="false" decoding="async">'
      +     '<span class="rk928-beacon"><i></i></span><span class="rk928-bglow"></span>'
      +     '<span class="rk928-lamp l"></span><span class="rk928-lamp r"></span>'
      +     '<span class="rk928-keys"><i></i><i></i><i></i></span>'
      +   '</div>'
      + '</div>';
  }
  function playVid(v) { try { if (v && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } } catch (e) {} }
  function pauseVid(v) { try { if (v && !v.paused) v.pause(); } catch (e) {} }
  /* v936 (259번) — «음성 상담 원 안» 모션 5종 자동 순환 (통통 튀기 → 물구나무 V → 로봇→트럭 변신 → 응원 → 윙크) */
  function listenApply(sc, i, why) {
    var n = LISTEN_CYCLE.length; i = ((i % n) + n) % n;
    var e = LISTEN_CYCLE[i];
    LISTEN.ix = i; LISTEN.cur = e.k; LISTEN.since = now(); LISTEN.plays++;
    LISTEN.log.push({ k: e.k, why: why || 'cycle', at: LISTEN.since }); if (LISTEN.log.length > 20) LISTEN.log.shift();
    try { sc.el.setAttribute('data-cycle', e.k); } catch (e0) {}
    var hop = q('.rk928-hop', sc.el);
    if (e.kind === 'img') {
      pauseVid(sc.peek);
      if (hop) { if (hop.getAttribute('src') !== e.src) hop.setAttribute('src', e.src); hop.classList.add('is-on'); }
    } else {
      if (hop) hop.classList.remove('is-on');
      var pk = sc.peek;
      if (pk) {
        if (pk.getAttribute('src') !== e.src) { try { pk.setAttribute('src', e.src); pk.load(); } catch (e1) {} }
        try { pk.currentTime = 0.01; } catch (e2) {}
        playVid(pk);
      }
    }
    return e.k;
  }
  function listenEnter(sc, why) {
    if (LISTEN.ix < 0) return listenApply(sc, 0, why || 'enter');
    return listenApply(sc, (LISTEN.ix + 1) % LISTEN_CYCLE.length, why || 'enter');
  }
  function listenNext(sc, why) { return listenApply(sc, (LISTEN.ix + 1) % LISTEN_CYCLE.length, why || 'next'); }
  function listenTick(sc) {
    if (!sc || sc.st !== 'listen') return;
    var e = LISTEN_CYCLE[LISTEN.ix] || LISTEN_CYCLE[0];
    if (!LISTEN.since || !e) { listenApply(sc, 0, 'boot'); return; }
    if (now() - LISTEN.since >= (e.ms || 4000)) listenNext(sc, 'cycle');
  }
  function makeSc(el, kind) {
    var peek = q('.rk928-peek', el), av = q('.rk928-alphavid', el);
    var sc = { el: el, kind: kind, st: '', peek: peek, alpha: av, alphaKey: '' };
    if (peek) {
      /* v936 (259번) — 옛 트럭 2초 컷 루프 삭제: 공식 모션 클립을 끝까지 재생하고 끝나면 다음 모션으로 */
      peek.addEventListener('ended', function () { try { if (sc.st === 'listen') listenNext(sc, 'ended'); } catch (e1) {} });
      peek.addEventListener('error', function () { try { if (sc.st === 'listen') listenNext(sc, 'error'); } catch (e2) {} });
    }
    return sc;
  }
  function setSceneState(sc, st, why) {
    if (!sc || sc.st === st) return;
    var prev = sc.st;
    sc.st = st;
    sc.el.setAttribute('data-st', st);
    try {
      sc.el.classList.remove('is-swap'); void sc.el.offsetWidth;
      if (st !== 'idle') sc.el.classList.add('is-swap');
    } catch (e0) {}
    if (st === 'listen') {
      pauseVid(sc.alpha);
      listenEnter(sc, why || 'listen');
    } else {
      pauseVid(sc.peek);
      try { var h0 = q('.rk928-hop', sc.el); if (h0) h0.classList.remove('is-on'); } catch (e9) {}
    }
    if (st === 'alpha') { pauseVid(sc.peek); playVid(sc.alpha); }
    if (st === 'think' || st === 'exec' || st === 'idle') pauseVid(sc.alpha);
  }

  /* 음성대화방 hero 씬 */
  function ensureVoiceScene() {
    var hero = id('rk104Hero'); if (!hero) return null;
    if (hero.__rk928sc) return hero.__rk928sc;
    var el = document.createElement('div');
    el.className = 'rk928-scene rk928-hero-scene'; el.setAttribute('data-st', 'idle'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = sceneHtml();
    hero.appendChild(el);
    var sc = makeSc(el, 'voice');
    hero.__rk928sc = sc;
    return sc;
  }
  function syncVoiceScene() {
    var root = id('rk104Root');
    if (!root || root.hidden || !H.classList.contains('rk104-on')) { S.voiceSt = ''; return; }
    var sc = ensureVoiceScene(); if (!sc) return;
    var ds = root.getAttribute('data-state') || 'listen';
    var st = ds === 'think' ? 'think' : (ds === 'speak' ? 'exec' : 'listen');
    S.voiceSt = st;
    setSceneState(sc, st, 'voice');
    try { if (st === 'listen') listenTick(sc); } catch (e1) {}
  }

  /* 구슬(#rkOrb) 상태 오버레이 씬 — 레키 톡방(239) · 홈(talk.html) 공용 */
  function ensureOrbScene() {
    var orb = id('rkOrb'); if (!orb) return null;
    if (orb.__rk928sc) return orb.__rk928sc;
    var el = document.createElement('div');
    el.className = 'rk928-scene rk928-orbscene'; el.setAttribute('data-st', 'idle'); el.setAttribute('aria-hidden', 'true');
    el.innerHTML = sceneHtml();
    orb.appendChild(el);
    var sc = makeSc(el, 'orb');
    orb.__rk928sc = sc;
    return sc;
  }
  function voiceOn() { try { return H.classList.contains('rk104-on'); } catch (e) { return false; } }
  function playAlpha(k, why) {
    var a = ALPHA_BY_K[k]; if (!a) return false;
    var sc = ensureOrbScene(); if (!sc) return false;
    var orb = id('rkOrb');
    if (orb) orb.classList.add('rk928-on');
    try { sc.alpha.src = ALPHA_DIR + a.f + '?v=928'; sc.alpha.currentTime = 0.01; } catch (e0) {}
    sc.alphaKey = k;
    S.alpha.cur = k; S.alpha.plays++;
    S.alpha.log.push({ k: k, why: why || 'cycle', at: now() }); if (S.alpha.log.length > 30) S.alpha.log.shift();
    S.alpha.until = now() + 3600; S.alpha.nextAt = S.alpha.until + 4600;
    setSceneState(sc, 'alpha', why || 'alpha');
    playVid(sc.alpha);
    S.orbSt = 'alpha'; S.orbWhy = why || 'alpha';
    return true;
  }
  function stopAlpha() {
    var sc = id('rkOrb') && id('rkOrb').__rk928sc;
    if (!sc) return false;
    S.alpha.until = 0; S.alpha.nextAt = now() + 5200;
    if (sc.st === 'alpha') { setSceneState(sc, 'idle', 'stopAlpha'); S.orbSt = 'idle'; }
    return true;
  }
  function syncOrbScene() {
    var orb = id('rkOrb'); if (!orb) return;
    var sc = ensureOrbScene(); if (!sc) return;
    var st = talkState();
    var state = st.speaking ? 'exec' : ((st.thinking || st.busy) ? 'think' : (st.rec ? 'listen' : 'idle'));
    if (voiceOn()) state = 'idle';                       /* 음성대화방에서는 hero 씬이 담당 */
    var t = now();
    if (state === 'idle') {
      /* 평소 대기 — 레키 톡방에서 상황별 알파 모션 22종을 골고루 순환 */
      var inChat = false;
      try { inChat = H.classList.contains('rk71-min'); } catch (e0) {}
      if (inChat && S.alpha.until && t < S.alpha.until) {
        state = 'alpha'; S.orbWhy = 'cycled';
      } else if (inChat && t >= S.alpha.nextAt) {
        var pool = alphaPool();
        S.alpha.ix = (S.alpha.ix + 1) % pool.length;
        if (!S.alpha.nextAt) S.alpha.nextAt = t + 5200;
        else { playAlpha(pool[S.alpha.ix], 'idle-cycle'); return; }
      }
    } else {
      S.alpha.until = 0;
    }
    if (state !== 'alpha') orb.classList.add('rk928-on');
    if (state === 'idle') { orb.classList.remove('rk928-on'); }
    S.orbSt = state;
    if (state !== 'alpha') setSceneState(sc, state, 'orb');
    if (state === 'listen') { try { listenTick(sc); } catch (e1) {} }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 241번 — 사진 말풍선 + 시간·읽음 + 바둑판 + 확대 뷰어
     ══════════════════════════════════════════════════════════════════════════ */
  var PV = { open: false, scale: 1, tx: 0, ty: 0, originRow: null, scrollTop: 0, allowClose: false, suppressClickUntil: 0, pinch: null, pan: null, tap: null };

  function ensureMeta(row) {
    if (!row || row.classList.contains('sys')) return null;
    if (row.classList.contains('pending')) return null;
    var bub = q(':scope > .tr-bub', row); if (!bub) return null;
    if (bub.querySelector('.tr-dots')) return null;
    var ts = Number(row.getAttribute('data-rk71-ts')) || 0;
    if (!ts) { ts = now(); row.setAttribute('data-rk71-ts', String(ts)); }
    var meta = q(':scope > .rk928-meta', row);
    if (!meta) { meta = document.createElement('span'); meta.className = 'rk928-meta'; meta.setAttribute('aria-hidden', 'false'); row.appendChild(meta); S.photo.metas++; }
    var isUser = row.classList.contains('user');
    var sig = timeLabel(ts) + '|' + (isUser ? 'r' : 'a');
    if (meta.getAttribute('data-sig') !== sig) {
      meta.setAttribute('data-sig', sig);
      meta.innerHTML = '<span class="rk928-mt">' + timeLabel(ts) + '</span>' + (isUser ? '<span class="rk928-dot">·</span><span class="rk928-mr">방금 읽음</span>' : '');
      meta.setAttribute('aria-label', isUser ? ('보낸 시각 ' + timeLabel(ts) + ' · 방금 읽음') : ('보낸 시각 ' + timeLabel(ts)));
    }
    return meta;
  }

  function isPhotoRow(row) {
    if (!row || !row.classList || row.classList.contains('sys')) return false;
    if (row.getAttribute('data-rk928grid') === '1') return false;
    if (!row.classList.contains('user')) return false;
    var ph = q(':scope > .tr-bub.tr-bub-photo', row); if (!ph) return false;
    if (!q('.tr-bub-img', ph)) return false;
    /* 사진 말풍선 안에 글이 같이 있으면 사진 전용 행으로 보지 않는다 */
    var txtSpan = q(':scope > span', ph);
    if (txtSpan && String(txtSpan.textContent || '').trim()) return false;
    return true;
  }

  function clearGrids(box) {
    qa(':scope > .tr-msg.rk928-gridrow', box).forEach(function (g) { try { g.parentNode.removeChild(g); } catch (e) {} });
    qa(':scope > .tr-msg.rk928-ingrid', box).forEach(function (r) { r.classList.remove('rk928-ingrid'); r.removeAttribute('data-rk928-gridsrc'); });
  }

  function regroup(box) {
    if (!box) return;
    var rows = qa(':scope > .tr-msg', box);
    /* ① 먼저 «사진 묶음 서명»을 만든다 — 그대로면 DOM 을 건드리지 않는다(재구성 루프 금지) */
    var runs = [], run = [];
    function flushRun() { if (run.length >= 2) runs.push(run.slice()); run = []; }
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!isPhotoRow(r)) { flushRun(); continue; }
      var ts = Number(r.getAttribute('data-rk71-ts')) || 0;
      if (run.length) {
        var pts = Number(run[run.length - 1].getAttribute('data-rk71-ts')) || 0;
        if (ts && pts && Math.abs(ts - pts) > 3500) flushRun();
      }
      run.push(r);
    }
    flushRun();
    var sig = runs.map(function (rr) { return rr.map(function (x) { var im = q('.tr-bub-img', x); return (x.getAttribute('data-rk71-ts') || '') + ':' + ((im && (im.src || '')).length); }).join(','); }).join('|');
    if (sig === (box.__rk928sig || '')) return;
    box.__rk928sig = sig;
    clearGrids(box);
    runs.forEach(function (rr) { buildGrid(box, rr); });
  }
  function buildGrid(box, run) {
    /* 9장 넘으면 9장씩 나눠 묶는다 */
    var idx = 0;
    while (idx < run.length) {
      var chunk = run.slice(idx, idx + 9); idx += 9;
      if (chunk.length < 2) continue;
      var cols = chunk.length <= 4 ? 2 : 3;
      var grow = document.createElement('div');
      grow.className = 'tr-msg user rk928-gridrow' + (cols === 3 ? ' c3' : '');
      grow.setAttribute('data-rk928grid', '1');
      var ts0 = Number(chunk[chunk.length - 1].getAttribute('data-rk71-ts')) || now();
      grow.setAttribute('data-rk71-ts', String(ts0));
      grow.setAttribute('data-rk71-mid', 'g_' + ts0.toString(36) + '_' + S.photo.grids);
      var bub = document.createElement('div'); bub.className = 'tr-bub tr-bub-photo is-grid';
      var grid = document.createElement('div'); grid.className = 'rk928-grid' + (cols === 3 ? ' c3' : '');
      chunk.forEach(function (row) {
        var im = q('.tr-bub-img', row); if (!im) return;
        var c = document.createElement('img');
        c.src = im.currentSrc || im.src; c.alt = im.alt || '첨부 사진'; c.draggable = false;
        c.addEventListener('click', function (e) {
          stop(e);
          PV.originRow = row; PV.scrollTop = box.scrollTop; PV.sourceImg = im;
          try { im.click(); } catch (e0) {}
        });
        grid.appendChild(c);
        row.classList.add('rk928-ingrid');
      });
      bub.appendChild(grid);
      grow.appendChild(bub);
      /* 그리드는 «사진 묶음 맨 앞»에 넣는다 — 다음 사진이 맨 뒤에 붙어도 사진 행들이 계속 이어지도록 */
      try { box.insertBefore(grow, chunk[0]); } catch (e1) { box.appendChild(grow); }
      S.photo.grids++;
    }
  }

  function decoratePhotos() {
    var box = id('bubbles'); if (!box) return;
    var rows = qa(':scope > .tr-msg', box);
    S.photo.rows = rows.length;
    rows.forEach(function (r) { try { ensureMeta(r); } catch (e0) {} });
    regroup(box);
  }

  /* ── 확대 뷰어 강화 ───────────────────────────────────────────────────── */
  function pvEl() { return q('.tr-photoview'); }
  function applyPv() {
    var ov = pvEl(); if (!ov) return;
    var im = q('.tr-photoview-img', ov); if (!im) return;
    im.style.transform = 'translate(' + Math.round(PV.tx) + 'px,' + Math.round(PV.ty) + 'px) scale(' + (Math.round(PV.scale * 100) / 100) + ')';
    var lab = q('.rk928-pv-pct', ov); if (lab) lab.textContent = Math.round(PV.scale * 100) + '%';
    try { ov.setAttribute('data-scale', String(Math.round(PV.scale * 100) / 100)); } catch (e0) {}
  }
  function setPvScale(s, focus) {
    PV.scale = clamp(Math.round(s * 100) / 100, 1, 5);
    if (PV.scale <= 1.01) { PV.scale = 1; PV.tx = 0; PV.ty = 0; }
    applyPv();
  }
  function zoomIn() { var ov = pvEl(); if (!ov) return false; setPvScale(PV.scale * 1.5); return true; }
  function zoomOut() { var ov = pvEl(); if (!ov) return false; setPvScale(PV.scale / 1.5); return true; }
  function viewerReset() { var ov = pvEl(); if (!ov) return false; setPvScale(1); return true; }
  function closeViewerByTap() {
    var ov = pvEl(); if (!ov) return;
    PV.allowClose = true;
    try { ov.click(); } catch (e0) {}
    PV.allowClose = false;
  }
  function enhanceViewer() {
    var ov = pvEl(); if (!ov || ov.classList.contains('rk928-pv')) return;
    ov.classList.add('rk928-pv');
    try { H.classList.add('rk928-pv-on'); } catch (ePv0) {}
    PV.open = true; PV.scale = 1; PV.tx = 0; PV.ty = 0; PV.pinch = null; PV.pan = null; PV.tap = null;
    S.photo.viewers++;
    var cap = q('.tr-photoview-cap', ov);
    if (cap) cap.textContent = '벌려서 확대 · 두 번 톡 = 크게/원래 · 뒤로 = 닫기';
    var ctl = document.createElement('div');
    ctl.className = 'rk928-pv-ctl'; ctl.setAttribute('role', 'group'); ctl.setAttribute('aria-label', '사진 확대 조작');
    ctl.innerHTML = '<button type="button" class="rk928-pv-out" aria-label="축소">−</button>'
      + '<span class="rk928-pv-pct" aria-live="polite">100%</span>'
      + '<button type="button" class="rk928-pv-in" aria-label="확대">＋</button>'
      + '<button type="button" class="rk928-pv-fit" aria-label="원래 크기로">원래</button>';
    ov.appendChild(ctl);
    ov.addEventListener('wheel', function (e) {
      try { e.preventDefault(); } catch (e0) {}
      setPvScale(PV.scale * ((e.deltaY || 0) < 0 ? 1.25 : 0.8));
    }, { passive: false });
    ov.addEventListener('dblclick', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      if (PV.scale > 1.01) setPvScale(1); else setPvScale(2.4);
    }, true);
    var tdist = function (a, b) { var dx = a.clientX - b.clientX, dy = a.clientY - b.clientY; return Math.sqrt(dx * dx + dy * dy); };
    ov.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        var d = tdist(e.touches[0], e.touches[1]);
        PV.pinch = { d: d || 1, s: PV.scale };
        PV.pan = null; PV.tap = null;
      } else if (e.touches.length === 1) {
        var t0 = e.touches[0];
        PV.tap = { x: t0.clientX, y: t0.clientY, at: now(), moved: 0 };
        if (PV.scale > 1.01) PV.pan = { x: t0.clientX, y: t0.clientY, tx: PV.tx, ty: PV.ty };
      }
    }, { passive: true });
    ov.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && PV.pinch) {
        try { e.preventDefault(); } catch (e0) {}
        var d = tdist(e.touches[0], e.touches[1]);
        setPvScale(PV.pinch.s * d / PV.pinch.d);
        PV.suppressClickUntil = now() + 420;
      } else if (e.touches.length === 1 && PV.pan) {
        try { e.preventDefault(); } catch (e1) {}
        var t0 = e.touches[0];
        PV.tx = PV.pan.tx + (t0.clientX - PV.pan.x); PV.ty = PV.pan.ty + (t0.clientY - PV.pan.y);
        if (PV.tap) PV.tap.moved = Math.max(PV.tap.moved, Math.abs(t0.clientX - PV.tap.x) + Math.abs(t0.clientY - PV.tap.y));
        applyPv();
        PV.suppressClickUntil = now() + 420;
      } else if (e.touches.length === 1 && PV.tap) {
        var t1 = e.touches[0];
        PV.tap.moved = Math.max(PV.tap.moved, Math.abs(t1.clientX - PV.tap.x) + Math.abs(t1.clientY - PV.tap.y));
      }
    }, { passive: false });
    ov.addEventListener('touchend', function (e) {
      if (PV.pinch) {
        if (e.touches.length < 2) { PV.pinch = null; PV.suppressClickUntil = now() + 420; }
        return;
      }
      if (PV.tap && e.touches.length === 0) {
        var tp = PV.tap; PV.tap = null; PV.pan = null;
        var dt = now() - tp.at;
        if (tp.moved < 10 && dt < 340) {
          PV.suppressClickUntil = now() + 450;
          if (PV.scale > 1.01) { setPvScale(1); }
          else { closeViewerByTap(); }
        } else if (PV.scale > 1.01) { PV.suppressClickUntil = now() + 420; }
      }
    }, { passive: true });
    applyPv();
  }
  function viewerGone() {
    if (!PV.open) return;
    PV.open = false; PV.scale = 1; PV.tx = 0; PV.ty = 0; PV.pinch = null; PV.pan = null;
    try { H.classList.remove('rk928-pv-on'); } catch (ePv1) {}
    var box = id('bubbles');
    if (box && PV.originRow) {
      try { box.scrollTop = PV.scrollTop; } catch (e0) {}
      try {
        PV.originRow.classList.remove('rk928-return'); void PV.originRow.offsetWidth; PV.originRow.classList.add('rk928-return');
        setTimeout(function () { try { PV.originRow && PV.originRow.classList.remove('rk928-return'); } catch (e1) {} }, 900);
      } catch (e2) {}
    }
  }

  /* 뷰어 열림·닫힘 감시 */
  function watchViewer() {
    var ov = pvEl();
    if (ov) enhanceViewer(); else viewerGone();
  }

  /* 클릭 캡처 — 사진 열기 직전 위치 기억 · 확대 중에는 닫힘/닫기 방해 금지 */
  function onDocClick(e) {
    var raw = e.target;
    if (!raw || !raw.closest) return;
    var ovRaw = raw.closest('.tr-photoview');
    if (ovRaw) {
      if (PV.allowClose) return;
      if (raw.closest('.rk928-pv-ctl')) {
        stop(e);
        var btn = raw.closest('button');
        if (btn) {
          if (btn.classList.contains('rk928-pv-in')) zoomIn();
          else if (btn.classList.contains('rk928-pv-out')) zoomOut();
          else if (btn.classList.contains('rk928-pv-fit')) viewerReset();
        }
        return;
      }
      if (now() < PV.suppressClickUntil) { stop(e); return; }
      if (PV.scale > 1.01) { stop(e); return; }
      return;   /* 배율 100% 에서의 탭 = 기본 닫기(뒤로가기 LIFO 기록 포함) */
    }
    var t = raw.closest('.tr-bub-img, .rk928-grid > img, canvas.tr-cam-labelcv');
    if (t) {
      var row = t.closest('.tr-msg');
      if (row) { PV.originRow = row; var box = id('bubbles'); PV.scrollTop = box ? box.scrollTop : 0; }
      if (t.tagName === 'IMG' && t.closest('.rk928-grid')) {
        /* 바둑판 타일은 원본 말풍선 클릭으로 넘긴다(열기·LIFO 기록은 기존 경로 재사용) */
        stop(e);
        var g = t.closest('.rk928-gridrow');
        var idx = qa('.rk928-grid > img', g).indexOf(t);
        var srcRows = [];
        var allRows = qa(':scope > .tr-msg', id('bubbles'));
        var gi = allRows.indexOf(g);
        /* 그리드 바로 «뒤»의 숨긴 원본 사진 행들이 타일 순서와 1:1 */
        for (var i = gi + 1; i < allRows.length; i++) {
          var r = allRows[i];
          if (r.classList.contains('rk928-ingrid')) srcRows.push(r); else break;
        }
        var orow = srcRows[idx] || srcRows[0];
        var oim = orow ? q('.tr-bub-img', orow) : null;
        PV.originRow = orow || row; var bx = id('bubbles'); PV.scrollTop = bx ? bx.scrollTop : 0;
        if (oim) try { oim.click(); } catch (e1) {}
      }
    }
  }

  function beginMediaTouch(e) {
    var ov = e.target && e.target.closest ? e.target.closest('.tr-photoview.rk928-pv') : null;
    if (!ov) return;
    /* 기본 확대뷰어는 touchstart 를 따로 안 듣는다 — 핀치·드래그·두 번 톡을 우리가 처리 */
  }
  document.addEventListener('click', onDocClick, true);
  document.addEventListener('touchend', beginMediaTouch, true);

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 화물차 기사 vs 렉카(견인차) 기사 — 내 정보 역할 탭 + 운송료(174) 조회
     ══════════════════════════════════════════════════════════════════════════ */
  var ROLE_KEY = 'rk928_role_v1', CARGO_KEY = 'rk928_cargo_v1';
  var ROLE_LABEL = { all: '전체', tow: '렉카 기사', cargo: '화물차 기사' };
  function loadRole() { try { var r = localStorage.getItem(ROLE_KEY); if (r === 'tow' || r === 'cargo' || r === 'all') S.role = r; } catch (e) {} }
  function saveRole() { try { localStorage.setItem(ROLE_KEY, S.role); } catch (e) {} }
  function setRole(r, why) {
    if (r !== 'tow' && r !== 'cargo') r = 'all';
    if (r !== S.role) S.roleChanges++;
    S.role = r; saveRole();
    var sec = id('rk927MyDocs');
    if (sec) applyRole(sec);
    try { window.__rk928Role = { role: r, why: why || 'set', at: now() }; } catch (e0) {}
    return r;
  }
  function roleNoteText(r) {
    if (r === 'tow') return '렉카(견인차) 기사님 — 구난·특수작업 동의서 · 표준 요금표 · 표준 요금 계산서를 바로 써요.';
    if (r === 'cargo') return '화물차 기사님 — 구난·특수작업 동의서는 렉카(견인차) 기사 전용이에요. 견인·구난 요금 조회만 보여 드려요.';
    return '';
  }
  function applyRole(sec) {
    if (!sec) return;
    sec.setAttribute('data-role', S.role);
    qa('.rk928-role', sec).forEach(function (b) {
      var on = b.getAttribute('data-role') === S.role;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    var note = q('.rk928-role-note', sec);
    if (note) {
      var tx = roleNoteText(S.role);
      if (note.textContent !== tx) note.textContent = tx;
      note.classList.toggle('is-on', !!tx);
    }
  }
  function enhanceMyDocs() {
    var sec = id('rk927MyDocs'); if (!sec) return;
    if (sec.__rk928enh) { applyRole(sec); return; }
    var hd = q('.rk927-docs-hd', sec);
    var roles = document.createElement('div');
    roles.className = 'rk928-roles'; roles.setAttribute('role', 'tablist'); roles.setAttribute('aria-label', '기사 역할 선택 — 전체 · 렉카 기사 · 화물차 기사');
    roles.innerHTML = '<button type="button" class="rk928-role" role="tab" data-role="all" aria-selected="true">전체</button>'
      + '<button type="button" class="rk928-role" role="tab" data-role="tow" aria-selected="false">렉카 기사</button>'
      + '<button type="button" class="rk928-role" role="tab" data-role="cargo" aria-selected="false">화물차 기사</button>';
    /* v940 (#260346) — 역할 탭은 기본 숨김(업종에 맞는 서류 자동 표시) · 관리자 모드 ON 에서만 «역할 전환» 접힘 버튼으로 연다 */
    var rt = document.createElement('button');
    rt.type = 'button'; rt.className = 'rk928-roles-toggle'; rt.id = 'rk928RolesToggle';
    rt.setAttribute('aria-expanded', 'false'); rt.setAttribute('aria-label', '관리자 전용 — 역할 탭 펼치기·접기'); rt.textContent = '역할 전환';
    if (hd && hd.nextSibling) sec.insertBefore(rt, hd.nextSibling); else if (hd) sec.appendChild(rt); else sec.insertBefore(rt, sec.firstChild);
    if (hd && hd.nextSibling) sec.insertBefore(roles, rt.nextSibling); else if (hd) sec.appendChild(roles); else sec.insertBefore(roles, rt.nextSibling);
    var note = document.createElement('p'); note.className = 'rk928-role-note'; note.setAttribute('aria-live', 'polite');
    sec.insertBefore(note, roles.nextSibling);
    var cb = document.createElement('div'); cb.className = 'rk928-cargo-btns';
    cb.innerHTML = '<button type="button" class="rk928-cbtn" id="rk928CbtnFee" data-rk928cargo="fee">'
      +   '<span class="rk927-doc-ic" aria-hidden="true">' + cgBadge('rkV928CgFeeBtn', '#38bdf8', '#0284c7', CG_FEE_GLYPH) + '</span>'
      +   '<span class="rk927-doc-tx"><b>견인·구난 요금 조회</b><em>국토교통부 표준 요금표 · 한눈에 보기</em></span>'
      +   '<span class="rk927-doc-go" aria-hidden="true">›</span>'
      + '</button>'
      + '<button type="button" class="rk928-cbtn" id="rk928CbtnRate" data-rk928cargo="rate">'
      +   '<span class="rk927-doc-ic" aria-hidden="true">' + cgBadge('rkV928CgTruckBtn', '#fbbf24', '#f59e0b', CG_TRUCK_GLYPH) + '</span>'
      +   '<span class="rk927-doc-tx"><b>톤수·거리별 운송료 조회</b><em>내 단가로 바로 계산 · 참고 단가 자동</em></span>'
      +   '<span class="rk927-doc-go" aria-hidden="true">›</span>'
      + '</button>';
    var lastBtn = qa('.rk927-doc-btn', sec).pop();
    if (lastBtn && lastBtn.nextSibling) sec.insertBefore(cb, lastBtn.nextSibling); else sec.appendChild(cb);
    roles.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.rk928-role') : null; if (!b) return;
      stop(e);
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (e0) {}
      setRole(b.getAttribute('data-role'), 'tap');
    });
    rt.addEventListener('click', function (e) {
      stop(e);
      var on = !sec.classList.contains('rk928-roles-open');
      sec.classList.toggle('rk928-roles-open', on);
      rt.setAttribute('aria-expanded', on ? 'true' : 'false');
      rt.textContent = on ? '역할 접기' : '역할 전환';
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (e0) {}
    });
    cb.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-rk928cargo]') : null; if (!b) return;
      stop(e);
      var k = b.getAttribute('data-rk928cargo');
      if (k === 'fee') { openFeeLookup(); } else { openCargo(); }
    });
    sec.__rk928enh = 1;
    applyRole(sec);
  }
  function openFeeLookup() {
    var ok = false;
    try { if (window.__rkV927 && typeof window.__rkV927.openMyDoc === 'function') ok = window.__rkV927.openMyDoc('fee') !== false; } catch (e0) {}
    if (!ok) {
      try {
        var T = window.__talk;
        if (T && typeof T.openDocSet === 'function') ok = (T.openDocSet('fee') !== false);
        else if (T && typeof T.openView === 'function') { T.openView('docset', { dsPage: 'fee', raw: '' }); ok = true; }
      } catch (e1) {}
    }
    try { window.__rk928FeeLookup = { ok: ok, at: now() }; } catch (e2) {}
    return ok;
  }

  /* ── 톤수·거리별 운송료 조회 시트 (v929b 254번 — 100% 전체화면 · 차종/길이/파렛트/품목 · 참고 단가 자동) ──
     참고 단가(원/km) — 30km 기준 시장 평균 단가(카고 · 기본 길이 · 일반 품목)
     근거: ① 국토교통부 「2026년 적용 화물자동차 안전운임 고시」(국토교통부고시 제2026-55호 · 2026-02-01 시행,
           2026-402호 · 2026-595호 개정) — 수출입 컨테이너 20·40FT 트레일러 안전운송운임(왕복 기준)
           ② 공개 화물 운임표(스마트카고 요금 안내 · 남이사전국화물 · 배차킹 전국 평균표 · usedcarcar 화물운임표,
           2026-11~12 확인)의 카고·윙바디·냉동 톤수별 거리 요금을 평균한 «참고 추정치». 실제 운임과 다름. */
  var TONS = ['1', '1.25', '2.5', '3.5', '5', '8.5', '11', '25'];
  var CG_TON = {
    '1':    { base: 1650, p: 0.50, pal: 2 },
    '1.25': { base: 1850, p: 0.52, pal: 2 },
    '2.5':  { base: 2650, p: 0.56, pal: 3 },
    '3.5':  { base: 3150, p: 0.62, pal: 4 },
    '5':    { base: 3850, p: 0.72, pal: 10 },
    '8.5':  { base: 4650, p: 0.76, pal: 12 },
    '11':   { base: 5500, p: 0.77, pal: 16 },
    '25':   { base: 8150, p: 0.80, pal: 18 }
  };
  var CG_CARS = [
    { k: 'cargo', label: '카고', mul: 1.00 },
    { k: 'wing', label: '윙바디', mul: 1.08 },
    { k: 'cold', label: '냉동/냉장', mul: 1.18 },
    { k: 'trailer', label: '트레일러', mul: 1.00 }
  ];
  var CG_ITEMS = [
    { k: 'general', label: '일반', mul: 1.00 },
    { k: 'cold', label: '냉동/냉장', mul: 1.10 },
    { k: 'pallet', label: '파레트/정밀화물', mul: 1.08 },
    { k: 'steel', label: '철재/중장비', mul: 1.12 },
    { k: 'hazmat', label: '위험물/특수', mul: 1.25 }
  ];
  /* 적재함 길이 — 톤수/차종에 맞는 규격만 보여 준다 */
  var CG_LENS = {
    '1':    [['short', '단축 · 2.8m', 1.00], ['long', '장축 · 3.4m', 1.06]],
    '1.25': [['short', '단축 · 3.1m', 1.00], ['long', '장축 · 4.0m', 1.06]],
    '2.5':  [['short', '단축 · 4.2m', 1.00], ['long', '장축 · 5.0m', 1.08]],
    '3.5':  [['short', '단축 · 4.5m', 1.00], ['long', '장축 · 5.4m', 1.08]],
    '5':    [['short', '단축 · 6.2m', 1.00], ['plus', '플러스축 · 7.3m', 1.10], ['longx', '초장축 · 8.5m', 1.16]],
    '8.5':  [['short', '단축 · 6.2m', 1.00], ['long', '장축 · 9.2m', 1.08]],
    '11':   [['short', '단축 · 9.0m', 1.00], ['long', '초장축 · 10.1m', 1.08]],
    '25':   [['short', '단축 · 10.1m', 1.00], ['long', '초장축 · 13.0m', 1.10]]
  };
  var CG_TRAILER = {
    base: 8600, p: 0.50, pal: 20,
    lens: [['20ft', '20피트', 0.85], ['40ft', '40피트', 1.00], ['bct', 'BCT 벌크시멘트', 1.00]]
  };
  function cgCar(k) { for (var i = 0; i < CG_CARS.length; i++) if (CG_CARS[i].k === k) return CG_CARS[i]; return CG_CARS[0]; }
  function cgItem(k) { for (var i = 0; i < CG_ITEMS.length; i++) if (CG_ITEMS[i].k === k) return CG_ITEMS[i]; return CG_ITEMS[0]; }
  function cgLens(ton, car) { return car === 'trailer' ? CG_TRAILER.lens : (CG_LENS[ton] || CG_LENS['1']); }
  function cgLen(ton, car, k) { var L = cgLens(ton, car); for (var i = 0; i < L.length; i++) if (L[i][0] === k) return L[i]; return L[0]; }
  function cgMaxPal(ton, car) { return car === 'trailer' ? CG_TRAILER.pal : ((CG_TON[ton] || CG_TON['1']).pal); }
  function cgPalFactor(ton, car, pal) {
    var mx = cgMaxPal(ton, car), over = Math.max(0, (Number(pal) || 1) - mx);
    return over > 0 ? (1 + Math.min(0.30, 0.05 * over)) : 1;
  }
  /* 참고 단가(자동) — 30km 기준 단가 × (30 ÷ 거리)^p 거리 체감 × 차종 × 길이 × 품목 × 파렛트 초과 */
  function cgAutoRate() {
    var c = S.cargo, ton = c.ton, car = c.car || 'cargo';
    var km = Math.max(Number(c.km) || 0, 1);
    var distF = km <= 30 ? 1 : Math.pow(30 / km, (car === 'trailer' ? CG_TRAILER.p : (CG_TON[ton] || CG_TON['1']).p));
    var base = car === 'trailer' ? CG_TRAILER.base : (CG_TON[ton] || CG_TON['1']).base;
    var carMul = car === 'trailer' ? 1 : cgCar(car).mul;
    var r = base * carMul * cgLen(ton, car, c.len)[2] * cgItem(c.item).mul * cgPalFactor(ton, car, c.pal) * distF;
    return Math.round(r / 10) * 10;
  }
  function cgManual() { var v = S.cargo.rates ? S.cargo.rates[S.cargo.ton] : ''; v = String(v == null ? '' : v).replace(/[^\d]/g, ''); return v; }
  function cgRate() { var m = cgManual(); return m ? (Number(m) || 0) : cgAutoRate(); }
  function cgTotal() { return Math.round(((Number(S.cargo.km) || 0) * cgRate()) / 10) * 10; }
  function cargoTotal() { return cgTotal(); }   /* 기존 이름 유지 · state() 호환 */
  /* 컬러 배지형 인라인 SVG(옛 유니코드 이모지 🚚 대체) */
  function cgBadge(id, c1, c2, glyph) {
    return '<svg class="rk929b-ico" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>'
      + '<rect x="0.5" y="0.5" width="39" height="39" rx="12" fill="url(#' + id + ')"/>' + glyph + '</svg>';
  }
  /* v942 (293번 ②) — «견인·구난 요금 조회» 왼쪽 빈 하늘색 동그라미(옛 🔎 이모지가 보이지 않아 빈 원) → 요금표 문서 + 돋보기 컬러 배지 SVG */
  var CG_FEE_GLYPH = '<rect x="9.4" y="7.4" width="17" height="22.6" rx="3" fill="#fff"/>'
    + '<path d="M13.2 12.6h9.4M13.2 16.8h9.4M13.2 21h5.6" fill="none" stroke="#0284c7" stroke-width="2" stroke-linecap="round"/>'
    + '<circle cx="25.4" cy="25" r="5.8" fill="#fff" stroke="#0284c7" stroke-width="2.2"/>'
    + '<path d="m29.8 29.4 4.1 4.1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
  var CG_TRUCK_GLYPH = '<path fill="#fff" d="M7 15.2c0-.9.7-1.6 1.6-1.6h11.8c.9 0 1.6.7 1.6 1.6V21h3.9c.7 0 1.3.3 1.7.9l3 4.3c.3.4.4.9.4 1.4v1.9c0 .8-.6 1.4-1.4 1.4h-2.5a3.6 3.6 0 0 0-7.1 0h-7.5a3.6 3.6 0 0 0-7.1 0H8.4A1.4 1.4 0 0 1 7 29.5V15.2z"/>'
    + '<circle cx="13.4" cy="29.6" r="3.3" fill="#fff"/><circle cx="13.4" cy="29.6" r="1.4" fill="url(#rkV928CgTruckG)"/>'
    + '<circle cx="27.3" cy="29.6" r="3.3" fill="#fff"/><circle cx="27.3" cy="29.6" r="1.4" fill="url(#rkV928CgTruckG)"/>';
  function loadCargo() {
    try {
      var j = JSON.parse(localStorage.getItem(CARGO_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (TONS.indexOf(String(j.ton)) >= 0) S.cargo.ton = String(j.ton);
        if (Number(j.km) >= 0) S.cargo.km = clamp(Number(j.km) || 0, 0, 1000);
        if (j.rates && typeof j.rates === 'object') S.cargo.rates = j.rates;
        for (var a = 0; a < CG_CARS.length; a++) if (CG_CARS[a].k === j.car) S.cargo.car = j.car;
        for (var b = 0; b < CG_ITEMS.length; b++) if (CG_ITEMS[b].k === j.item) S.cargo.item = j.item;
        if (Number(j.pal) >= 1) S.cargo.pal = clamp(Math.round(Number(j.pal)), 1, 20);
        if (j.len) S.cargo.len = String(j.len);
      }
    } catch (e) {}
    if (cgLen(S.cargo.ton, S.cargo.car, S.cargo.len)[0] !== S.cargo.len) S.cargo.len = cgLens(S.cargo.ton, S.cargo.car)[0][0];
  }
  function saveCargo() { try { localStorage.setItem(CARGO_KEY, JSON.stringify(S.cargo)); } catch (e) {} }
  function buildCargo() {
    if (id('rk928Cargo')) return id('rk928Cargo');
    var el = document.createElement('div');
    el.id = 'rk928Cargo'; el.hidden = true;
    el.innerHTML = '<section class="rk928cg-card" role="dialog" aria-modal="true" aria-label="화물차 톤수·거리별 운송료 조회">'
      + '<header class="rk928cg-hd"><span class="ico" aria-hidden="true">' + cgBadge('rkV928CgTruckG', '#fbbf24', '#f59e0b', CG_TRUCK_GLYPH) + '</span>'
      +   '<span class="ttl"><b>톤수·거리별 운송료 조회</b><em>화물차 기사님 전용 · 참고 운송료 계산</em></span>'
      +   '<button type="button" class="rk928cg-x" id="rk928CargoX" aria-label="운송료 조회 닫기">✕</button></header>'
      /* v929b (254번 사장님 지시 #250352·#250371) — 예상 운송료 금액 박스를 제목 바로 아래(맨 위) 고정 */
      + '<div class="rk928cg-res"><div class="r1"><span>예상 운송료 <em>VAT 별도</em></span><b id="rk928CargoTotal" aria-live="polite">0원</b></div>'
      +   '<div class="r1b"><span>부가세 포함 (10%)</span><b id="rk928CargoVat">0원</b></div>'
      +   '<div class="r2" id="rk928CargoSub"></div></div>'
      + '<div class="rk928cg-body">'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">① 톤수</div><div class="rk928cg-tons" role="group" aria-label="톤수 선택">'
      + TONS.map(function (t) { return '<button type="button" class="rk928cg-ton" data-ton="' + t + '" aria-pressed="false">' + t + '톤</button>'; }).join('')
      + '</div></div>'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">② 차종 · 적재함</div><div class="rk928cg-cars" role="group" aria-label="차종 적재함 선택">'
      + CG_CARS.map(function (x) { return '<button type="button" class="rk928cg-car" data-car="' + x.k + '" aria-pressed="false">' + x.label + '</button>'; }).join('')
      + '</div></div>'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">③ 적재함 길이</div><div class="rk928cg-lens" id="rk928CargoLens" role="group" aria-label="적재함 길이 선택"></div></div>'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">④ 파렛트 수량 <span class="rk928cg-lb2" id="rk928CargoPalCap"></span></div><div class="rk928cg-pal">'
      +   '<button type="button" data-pal="-1" aria-label="파렛트 1개 줄이기">−</button>'
      +   '<input id="rk928CargoPal" type="number" inputmode="numeric" min="1" max="20" step="1" value="1" aria-label="파렛트 수량 1개에서 20개">'
      +   '<span>파렛트</span>'
      +   '<button type="button" data-pal="1" aria-label="파렛트 1개 늘리기">+</button>'
      + '</div><div class="rk928cg-warn" id="rk928CargoPalWarn" hidden></div></div>'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">⑤ 적재 품목</div><div class="rk928cg-items" role="group" aria-label="적재 품목 선택">'
      + CG_ITEMS.map(function (x) { return '<button type="button" class="rk928cg-item" data-item="' + x.k + '" aria-pressed="false">' + x.label + '</button>'; }).join('')
      + '</div></div>'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">⑥ 거리 (km)</div><div class="rk928cg-km">'
      +   '<button type="button" data-km="-10" aria-label="10km 줄이기">−10</button>'
      +   '<button type="button" data-km="-1" aria-label="1km 줄이기">−1</button>'
      +   '<input id="rk928CargoKm" type="number" inputmode="numeric" min="0" max="1000" step="1" value="30" aria-label="운송 거리 킬로미터">'
      +   '<button type="button" data-km="1" aria-label="1km 늘리기">+1</button>'
      +   '<button type="button" data-km="10" aria-label="10km 늘리기">+10</button>'
      + '</div></div>'
      + '<div class="rk928cg-sec"><div class="rk928cg-lb">⑦ 내 단가 (원/km) <span class="rk928cg-tag" id="rk928CargoRateTag">참고 단가 자동</span></div><div class="rk928cg-rate">'
      +   '<input id="rk928CargoRate" type="number" inputmode="numeric" min="0" step="10" aria-label="내 단가 원 퍼 킬로미터">'
      +   '<span>원/km</span></div>'
      +   '<div class="rk928cg-rate2"><button type="button" id="rk928CargoRestore">참고 단가 복원</button><span class="rk928cg-ratehint" id="rk928CargoRateHint"></span></div></div>'
      + '<p class="rk928cg-note" id="rk928CargoNote"></p>'
      + '</div>'
      + '</section>';
    (document.body || H).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === el || t.closest('#rk928CargoX')) { stop(e); closeCargo(); return; }
      var tb = t.closest('[data-ton]');
      if (tb) { stop(e); S.cargo.ton = tb.getAttribute('data-ton'); if (cgLen(S.cargo.ton, S.cargo.car, S.cargo.len)[0] !== S.cargo.len) S.cargo.len = cgLens(S.cargo.ton, S.cargo.car)[0][0]; saveCargo(); paintCargo(); return; }
      var cb = t.closest('[data-car]');
      if (cb) { stop(e); S.cargo.car = cb.getAttribute('data-car'); if (cgLen(S.cargo.ton, S.cargo.car, S.cargo.len)[0] !== S.cargo.len) S.cargo.len = cgLens(S.cargo.ton, S.cargo.car)[0][0]; saveCargo(); paintCargo(); return; }
      var lb = t.closest('[data-len]');
      if (lb) { stop(e); S.cargo.len = lb.getAttribute('data-len'); saveCargo(); paintCargo(); return; }
      var ib = t.closest('[data-item]');
      if (ib) { stop(e); S.cargo.item = ib.getAttribute('data-item'); saveCargo(); paintCargo(); return; }
      var pb = t.closest('[data-pal]');
      if (pb) { stop(e); S.cargo.pal = clamp((Number(S.cargo.pal) || 1) + Number(pb.getAttribute('data-pal')), 1, 20); saveCargo(); paintCargo(); return; }
      var kb = t.closest('[data-km]');
      if (kb) { stop(e); S.cargo.km = clamp((Number(S.cargo.km) || 0) + Number(kb.getAttribute('data-km')), 0, 1000); saveCargo(); paintCargo(); return; }
      if (t.closest('#rk928CargoRestore')) { stop(e); try { delete S.cargo.rates[S.cargo.ton]; } catch (eD) {} saveCargo(); S.restores = (S.restores || 0) + 1; paintCargo(); return; }
    });
    el.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'rk928CargoKm') { S.cargo.km = clamp(Number(String(t.value).replace(/[^\d.]/g, '')) || 0, 0, 1000); saveCargo(); paintCargo(true); }
      if (t.id === 'rk928CargoPal') { S.cargo.pal = clamp(Math.round(Number(String(t.value).replace(/[^\d]/g, '')) || 1), 1, 20); saveCargo(); paintCargo(true); }
      if (t.id === 'rk928CargoRate') { S.cargo.rates[S.cargo.ton] = String(t.value).replace(/[^\d]/g, ''); saveCargo(); paintCargo(true); }
    });
    return el;
  }
  function paintCargo(keepFocus) {
    var el = id('rk928Cargo'); if (!el) return;
    var c = S.cargo, car = c.car || 'cargo';
    qa('.rk928cg-ton', el).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ton') === c.ton ? 'true' : 'false'); });
    qa('.rk928cg-car', el).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-car') === car ? 'true' : 'false'); });
    qa('.rk928cg-item', el).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-item') === c.item ? 'true' : 'false'); });
    /* 적재함 길이 — 톤수/차종에 맞는 규격 버튼을 다시 그린다 */
    var lensBox = id('rk928CargoLens');
    if (lensBox) {
      var L = cgLens(c.ton, car), sig = c.ton + '|' + car;
      if (lensBox.getAttribute('data-sig') !== sig) {
        lensBox.setAttribute('data-sig', sig);
        lensBox.innerHTML = L.map(function (x) { return '<button type="button" class="rk928cg-len" data-len="' + x[0] + '" aria-pressed="false">' + x[1] + '</button>'; }).join('');
      }
      qa('.rk928cg-len', lensBox).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-len') === c.len ? 'true' : 'false'); });
    }
    var km = id('rk928CargoKm'); if (km && document.activeElement !== km) km.value = String(c.km);
    var pal = id('rk928CargoPal'); if (pal && document.activeElement !== pal) pal.value = String(c.pal);
    var auto = cgAutoRate(), man = cgManual(), rate = man ? (Number(man) || 0) : auto;
    var rt = id('rk928CargoRate'); if (rt && document.activeElement !== rt) rt.value = String(rate);
    var tag = id('rk928CargoRateTag');
    if (tag) { tag.textContent = man ? '내 단가 직접 입력' : '참고 단가 자동'; tag.classList.toggle('is-manual', !!man); }
    var hint = id('rk928CargoRateHint');
    if (hint) hint.textContent = man ? ('참고 단가 ' + won(auto) + '원/km · 복원을 누르면 자동으로 돌아가요') : '시장 평균표 참고 추정치 · 직접 고쳐도 돼요';
    var kmN = Number(c.km) || 0;
    var total = cgTotal(), vat = Math.round((total * 1.1) / 10) * 10;
    var tot = id('rk928CargoTotal'); if (tot) tot.textContent = won(total) + '원';
    var vatEl = id('rk928CargoVat'); if (vatEl) vatEl.textContent = won(vat) + '원';
    var mx = cgMaxPal(c.ton, car);
    var cap = id('rk928CargoPalCap'); if (cap) cap.textContent = (car === 'trailer' ? '트레일러' : c.ton + '톤') + ' 기준 ' + mx + '파렛트까지';
    var warn = id('rk928CargoPalWarn');
    if (warn) {
      var over = Math.max(0, (Number(c.pal) || 1) - mx);
      if (over > 0) { warn.hidden = false; warn.textContent = '적재 한도 초과 — ' + (car === 'trailer' ? '트레일러' : c.ton + '톤') + ' 기준 ' + mx + '파렛트를 넘어 파렛트 1개마다 +5%(최대 +30%)를 참고 단가에 넣었어요.'; }
      else warn.hidden = true;
    }
    var sub = id('rk928CargoSub');
    if (sub) {
      var lenL = cgLen(c.ton, car, c.len)[1], carL = cgCar(car).label, itemL = cgItem(c.item).label;
      var who = (car === 'trailer' ? '트레일러' : c.ton + '톤 ' + carL);
      if (!kmN) sub.textContent = '거리를 넣으면 바로 계산돼요 · ' + who + ' · ' + lenL + ' · ' + c.pal + '파렛트 · ' + itemL;
      else sub.textContent = kmN + 'km × ' + won(rate) + '원/km · ' + who + ' · ' + lenL + ' · ' + c.pal + '파렛트 · ' + itemL + (man ? ' · 내 단가' : '');
    }
    var note = id('rk928CargoNote');
    if (note && !note.getAttribute('data-done')) {
      note.setAttribute('data-done', '1');
      note.textContent = '참고 추정치예요 — 실제 운임과 달라요. 근거: 국토교통부 「2026년 적용 화물자동차 안전운임 고시」(컨테이너 20·40FT 트레일러 안전운송운임)와 공개 화물 운임표(카고·윙바디·냉동 톤수별 거리 요금)를 평균해 톤수별 30km 기준 단가와 거리 체감(0.50~0.80)을 추정했어요. 상하차·대기·야간·주말 할증은 빠져 있고, 입력한 단가는 이 폰에만 저장돼요.';
    }
  }
  function stkPush(key, closeFn, stateK) {
    try {
      var st = window.__talk && window.__talk.rkStack;
      if (!st || !st.push) return false;
      for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) { st[i].closeFn = closeFn; return true; }
      st.push({ key: key, closeFn: closeFn });
      /* stateK — 내 정보(rk101) 위에 얹는 겹은 히스토리 state 도 'rk101' 로 둬서
         rk101 안전망(popstate)이 «내 정보 닫힘»으로 오인하지 않게 한다 (v928 242) */
      try { history.pushState({ rkTalk: 1, d: st.length, k: stateK || key }, '', location.href); } catch (e0) {}
      return true;
    } catch (e) { return false; }
  }
  function stkRemove(key) {
    try {
      var st = window.__talk && window.__talk.rkStack; if (!st) return false;
      for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) {
        var wasTop = i === st.length - 1; st.splice(i, 1);
        if (wasTop) { try { history.back(); } catch (e0) {} }
        return true;
      }
    } catch (e) {}
    return false;
  }
  var CARGO_KEY_STK = 'x:rk928Cargo', cargoOpen = false;
  function openCargo() {
    buildCargo(); paintCargo();
    if (!cargoOpen) {
      cargoOpen = true; S.cargo.opens++;
      var el = id('rk928Cargo'); if (el) el.hidden = false;
      stkPush(CARGO_KEY_STK, function () { closeCargo(true); });
    }
    return true;
  }
  function closeCargo(fromHist) {
    if (!cargoOpen) return false;
    cargoOpen = false;
    var el = id('rk928Cargo'); if (el) el.hidden = true;
    if (!fromHist) stkRemove(CARGO_KEY_STK);
    return true;
  }
  document.addEventListener('keydown', function (e) {
    if (e && e.key === 'Escape' && cargoOpen) { stop(e); closeCargo(false); }
  });

  /* ══════════════════════════════════════════════════════════════════════════
     242 — 관리자 하위 메뉴(내 정보 → 🔐 관리자 → 하위 화면) LIFO 정합
     · 원래(v909)는 내 정보를 __rk101.close() 로 먼저 닫아(history.back) 겹을 지운 뒤
       모듈을 열어서, 뒤로 1번에 홈으로 튕겼다.
     · 여기서는 내 정보 겹을 rkStack·히스토리에 그대로 둔 채(시각적으로만 숨김)
       하위 모듈을 그 위에 연다 → 뒤로 1번 = 하위 모듈 닫힘 → 내 정보(관리자 메뉴) 복귀
     ══════════════════════════════════════════════════════════════════════════ */
  var ADM = { active: false, key: '', t0: 0, opened: false, layer: 'x:rk928adm' };
  var ADM_LAYER = 'x:rk928adm';
  function admRoot(key) {
    if (key === 'cost83') return id('rk878Root');
    if (key === 'scene81') return id('rk876Root');
    if (key === 'chat') return id('rk871Room');
    if (key === 'roadview') return id('rk872Root');
    return null;
  }
  function admModOpen(key) {
    var r = admRoot(key); if (!r || r.hidden) return false;
    var cs = getComputedStyle(r);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function admCloseModule(key) {
    try {
      if (key === 'cost83' && window.__rk878 && window.__rk878.close) window.__rk878.close();
      else if (key === 'scene81' && window.__rk876 && window.__rk876.close) window.__rk876.close();
      else if (key === 'chat' && window.__rk871 && window.__rk871.close) window.__rk871.close();
      else if (key === 'roadview' && window.__rk872 && window.__rk872.close) window.__rk872.close();
    } catch (e0) {}
  }
  function admFinish(why) {
    if (!ADM.active) return;
    var key = ADM.key;
    ADM.active = false; ADM.key = ''; ADM.opened = false;
    try { H.classList.remove('rk928-admsub'); } catch (e0) {}
    try { if (window.__rk101 && window.__rk101.holdScreen) window.__rk101.holdScreen(false); } catch (e0b) {}
    try {
      var st = window.__talk && window.__talk.rkStack;
      if (st) for (var i = st.length - 1; i >= 0; i--) {
        if (st[i] && st[i].key === ADM_LAYER) { stkRemove(ADM_LAYER); break; }
      }
    } catch (e1) {}
    try { window.__rk928Adm = { key: key, why: why || '', at: now() }; } catch (e2) {}
  }
  function admOpenSub(key, why) {
    /* v929 (245번) — «작업관리실» 은 관리자 메뉴에서 작업관리실 모듈이 직접 연다(내 정보는 그대로 유지 · 뒤로 1번 = 작업관리실 닫힘) */
    if (key === 'workroom') { try { if (window.__rkV929Work && typeof window.__rkV929Work.open === 'function') return window.__rkV929Work.open('myinfo'); } catch (eW929) {} return false; }
    if (ADM.active) return false;
    var prof = id('rk101Profile');
    var myVis = !!(prof && !prof.hidden && getComputedStyle(prof).display !== 'none');
    if (!myVis) {
      try { if (window.__rk909Admin && typeof window.__rk909Admin.open === 'function') return window.__rk909Admin.open(key); } catch (e0) { return false; }
      return false;
    }
    ADM.active = true; ADM.key = key; ADM.t0 = now(); ADM.opened = false;
    try { H.classList.add('rk928-admsub'); } catch (e1) {}
    /* 내 정보 화면이 밀려 자동으로 닫히지 않게 «유지» — 뒤로 왔을 때 그대로 보이도록 */
    try { if (window.__rk101 && window.__rk101.holdScreen) window.__rk101.holdScreen(true); } catch (e1b) {}
    /* 채팅방(rk871)은 자체 히스토리가 없어 우리가 LIFO 한 겹을 올린다 */
    if (key === 'chat') {
      stkPush(ADM_LAYER, function () { admCloseModule('chat'); admFinish('back'); }, 'rk101');
    }
    setTimeout(function () {
      try {
        if (key === 'cost83' && window.__rk878) window.__rk878.open({ from: 'rk101' });
        else if (key === 'scene81' && window.__rk876) window.__rk876.open({ from: 'myinfo' });
        else if (key === 'chat' && window.__rk871) window.__rk871.open();
        else if (key === 'roadview' && window.__rk872) window.__rk872.open();
      } catch (e2) { logErr('admOpen', e2); }
    }, 60);
    try { window.__rk928Adm = { key: key, why: why || 'tap', at: now(), phase: 'opening' }; } catch (e3) {}
    return true;
  }
  function syncAdminSub() {
    if (!ADM.active) return;
    var open = admModOpen(ADM.key);
    if (open && !ADM.opened) { ADM.opened = true; try { window.__rk928Adm.phase = 'open'; } catch (e0) {} }
    if (ADM.opened && !open) { admFinish('auto'); return; }
    if (!ADM.opened && now() - ADM.t0 > 2500) { admFinish('never'); return; }
  }
  /* 관리자 메뉴 클릭 가로채기 — v909 의 document 캡처보다 먼저(window 캡처) 실행 */
  try {
    window.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b = t.closest('#rk909AdminMenu [data-rk909-adm]'); if (!b) return;
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
      admOpenSub(b.getAttribute('data-rk909-adm'), 'tap');
    }, true);
  } catch (eAk) {}

  /* ══ 243 — #rk871Room LIFO 겹(어디서 열든 뒤로 1번 = 방 닫힘) ══ */
  var R871_KEY = 'x:rk871room';
  function syncR871Layer() {
    var st = window.__talk && window.__talk.rkStack; if (!st) return;
    var room = id('rk871Room');
    var vis = !!(room && !room.hidden && getComputedStyle(room).display !== 'none');
    if (!vis) {
      for (var i = st.length - 1; i >= 0; i--) { if (st[i] && st[i].key === R871_KEY) { stkRemove(R871_KEY); break; } }
      return;
    }
    if (ADM.active && ADM.key === 'chat') return;
    for (var j = 0; j < st.length; j++) { if (st[j] && (st[j].key === R871_KEY || st[j].key === ADM_LAYER)) return; }
    stkPush(R871_KEY, function () { try { if (window.__rk871 && window.__rk871.close) window.__rk871.close(); } catch (e0) {} });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick — 모든 동기화
     ══════════════════════════════════════════════════════════════════════════ */
  var photoTim = 0;
  function tick() {
    S.ticks++;
    try { syncVoiceScene(); } catch (e0) { logErr('voice', e0); }
    try { syncOrbScene(); } catch (e1) { logErr('orb', e1); }
    try { watchViewer(); } catch (e2) { logErr('pv', e2); }
    try { enhanceMyDocs(); } catch (e3) { logErr('docs', e3); }
    if (!photoTim || now() - photoTim > 190) {
      photoTim = now();
      try { decoratePhotos(); } catch (e4) { logErr('photos', e4); }
    }
    try { syncAdminSub(); } catch (e5) { logErr('adm', e5); }
    try { syncR871Layer(); } catch (e6) { logErr('r871', e6); }
  }
  function init() {
    loadRole(); loadCargo();
    try {
      var box = id('bubbles');
      if (box && !box.__rk928mo) {
        box.__rk928mo = new MutationObserver(function () { try { decoratePhotos(); } catch (e0) {} });
        box.__rk928mo.observe(box, { childList: true });
      }
    } catch (e) {}
    try {
      if (!window.__rk928BodyMo) {
        window.__rk928BodyMo = new MutationObserver(function (ms) {
          for (var i = 0; i < ms.length; i++) {
            var ad = ms[i].addedNodes;
            for (var j = 0; j < ad.length; j++) {
              var n = ad[j];
              if (!n || n.nodeType !== 1) continue;
              if (n.classList && n.classList.contains('tr-photoview')) { try { enhanceViewer(); } catch (e0) {} }
              if (n.id === 'talkRoot') { try { tick(); } catch (e1) {} }
            }
            var rm = ms[i].removedNodes;
            for (var k = 0; k < rm.length; k++) { if (rm[k] && rm[k].nodeType === 1 && rm[k].classList && rm[k].classList.contains('tr-photoview')) { try { viewerGone(); } catch (e2) {} } }
          }
        });
        window.__rk928BodyMo.observe(document.body || H, { childList: true });
      }
    } catch (e1) {}
    tick();
    try { setInterval(tick, 200); } catch (e2) {}
    setTimeout(tick, 420); setTimeout(tick, 1100); setTimeout(tick, 2200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══════════════════════════════════════════════════════════════════════════
     검증 API
     ══════════════════════════════════════════════════════════════════════════ */
  function rc(el) { if (!el) return null; try { var r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; } catch (e) { return null; } }
  window.__rk928 = {
    ver: VER,
    ALPHA: ALPHA,
    SRC: SRC,
    setRole: function (r) { return setRole(r, 'api'); },
    role: function () { return S.role; },
    openCargo: openCargo, closeCargo: closeCargo,
    playAlpha: function (k) { return playAlpha(k || 'happy', 'api'); },
    stopAlpha: stopAlpha,
    /* v936 (259번) — 음성 상담 원 모션 5종 순환 검증용: 다음 모션으로 */
    listenNext: function () { var h = id('rk104Hero'); var sc = h && h.__rk928sc; if (!sc) return ''; return listenNext(sc, 'api'); },
    zoomIn: zoomIn, zoomOut: zoomOut, viewerReset: viewerReset,
    tick: tick,
    state: function () {
      var orb = id('rkOrb'), osc = orb && orb.__rk928sc;
      var hero = id('rk104Hero'), vsc = hero && hero.__rk928sc;
      var sec = id('rk927MyDocs');
      var ov = pvEl();
      return {
        ver: VER, ticks: S.ticks, errors: S.errors.slice(-5),
        voice: (function () {
          if (!vsc) return null;
          var cs = getComputedStyle(vsc.el);
          return { on: voiceOn(), ds: (id('rk104Root') || {}).getAttribute ? id('rk104Root').getAttribute('data-state') : '', st: vsc.st, why: S.whyV || '',
            beat: cs.getPropertyValue('--rk928-beat').trim(), ring: cs.getPropertyValue('--rk928-ring').trim(),
            peekPaused: vsc.peek ? vsc.peek.paused : null, peekT: vsc.peek ? Math.round((vsc.peek.currentTime || 0) * 100) / 100 : 0,
            peekSrc: vsc.peek ? String(vsc.peek.currentSrc || vsc.peek.src || '').split('/').pop().split('?')[0] : '',
            rect: rc(vsc.el), ringDisp: (function () { var r = q('.rk928-ring', vsc.el); return r ? getComputedStyle(r).display : null; })(),
            arcAnim: (function () { var a = q('.rk928-arc', vsc.el); return a ? getComputedStyle(a).animationDuration : null; })(),
            arcName: (function () { var a = q('.rk928-arc', vsc.el); return a ? getComputedStyle(a).animationName : null; })(),
            beaconAnim: (function () { var a = q('.rk928-char.rk928-think .rk928-beacon > i', vsc.el); return a ? getComputedStyle(a).animationDuration : null; })(),
            execBeaconAnim: (function () { var a = q('.rk928-char.rk928-exec .rk928-beacon > i', vsc.el); return a ? getComputedStyle(a).animationDuration : null; })(),
            execLampAnim: (function () { var a = q('.rk928-char.rk928-exec .rk928-lamp.l', vsc.el); return a ? getComputedStyle(a).animationDuration : null; })(),
            lampAnim: (function () { var a = q('.rk928-char.rk928-think .rk928-lamp.l', vsc.el); return a ? getComputedStyle(a).animationDuration : null; })(),
            bglowAnim: (function () { var a = q('.rk928-char.rk928-think .rk928-bglow', vsc.el); return a ? getComputedStyle(a).animationDuration : null; })(),
            execHandAnim: (function () { var a = q('.rk928-char.rk928-exec .rk928-hand', vsc.el); return a ? getComputedStyle(a).animationName : null; })(),
            thinkLidAnim: (function () { var a = q('.rk928-char.rk928-think .rk928-lid.l', vsc.el); return a ? getComputedStyle(a).animationName : null; })(),
            thinkMouthAnim: (function () { var a = q('.rk928-char.rk928-think .rk928-mouth', vsc.el); return a ? getComputedStyle(a).animationName : null; })(),
            thumb: (function () { var t = q('.rk928-char.rk928-think', vsc.el); return t ? getComputedStyle(t).display : null; })(),
            execVis: (function () { var t = q('.rk928-char.rk928-exec', vsc.el); return t ? getComputedStyle(t).display : null; })()
          };
        })(),
        orb: (function () {
          if (!osc) return null;
          var cs = getComputedStyle(osc.el);
          return { on: !!(orb && orb.classList.contains('rk928-on')), st: osc.st, beat: cs.getPropertyValue('--rk928-beat').trim(), ring: cs.getPropertyValue('--rk928-ring').trim(), rect: rc(osc.el), orbRect: rc(orb) };
        })(),
        alpha: { total: ALPHA.length, ix: S.alpha.ix, cur: S.alpha.cur, plays: S.alpha.plays, pool: alphaPool(), log: S.alpha.log.slice(-6), weather: weatherNow(),
          keys: ALPHA.map(function (a) { return a.k; }) },
        listen: { ix: LISTEN.ix, cur: LISTEN.cur, plays: LISTEN.plays, since: LISTEN.since,
          list: LISTEN_CYCLE.map(function (x) { return { k: x.k, label: x.label, kind: x.kind, src: x.src, ms: x.ms }; }),
          cycle: (function () { var h = id('rk104Hero'); var sc = h && h.__rk928sc; return sc ? (sc.el.getAttribute('data-cycle') || '') : ''; })(),
          log: LISTEN.log.slice(-6) },
        role: { cur: S.role, changes: S.roleChanges, card: !!sec, dataRole: sec ? sec.getAttribute('data-role') : '', cargoBtns: qa('#rk927MyDocs .rk928-cbtn').filter(function (b) { var r = b.getBoundingClientRect(); return r.width > 1 && r.height > 1; }).map(function (b) { return b.id; }),
          docBtns: qa('#rk927MyDocs .rk927-doc-btn').filter(function (b) { var r = b.getBoundingClientRect(); return r.width > 1 && r.height > 1; }).map(function (b) { return b.getAttribute('data-rk927doc'); }) },
        cargo: { open: cargoOpen, opens: S.cargo.opens, ton: S.cargo.ton, km: S.cargo.km, car: S.cargo.car, len: S.cargo.len, pal: S.cargo.pal, item: S.cargo.item, rate: cgRate(), auto: cgAutoRate(), manual: cgManual(), restores: S.restores || 0, total: cargoTotal(), vat: Math.round((cargoTotal() * 1.1) / 10) * 10, rect: rc(id('rk928Cargo')), card: rc(q('#rk928Cargo .rk928cg-card')) },
        photo: { rows: S.photo.rows, metas: qa('#bubbles .rk928-meta').length, grids: qa('#bubbles .rk928-gridrow').length, viewers: S.photo.viewers,
          viewer: ov ? { open: true, scale: PV.scale, tx: Math.round(PV.tx), ty: Math.round(PV.ty), rect: rc(ov), imgRect: rc(q('.tr-photoview-img', ov)), ctl: !!q('.rk928-pv-ctl', ov) } : { open: false } },
        stack: (function () { try { return (window.__talk.rkStack || []).map(function (x) { return x.key; }); } catch (e) { return []; } })(),
        admin: { active: ADM.active, key: ADM.key, admsub: H.classList.contains('rk928-admsub'), last: (window.__rk928Adm || null), open: admModOpen(ADM.key) },
        r871: (function () { var r = id('rk871Room'); return { open: !!(r && !r.hidden && getComputedStyle(r).display !== 'none'), layer: (function () { try { return (window.__talk.rkStack || []).some(function (x) { return x.key === R871_KEY; }); } catch (e) { return false; } })() }; })(),
        view: viewNow()
      };
    }
  };
})();
