/* ══════════════════════════════════════════════════════════════════════════
   v611 (#95864·#95909·#95929·#96212) — 대문 메인 모니터 「실시간 TV 리모컨」
       + 긴급 제보·긴급 공지 1순위 자동 끼어들기 + 3분(180초) 하단 속보 자막

   사장님 확정 내용
     · 대문 맨 위 메인 모니터를 톡 누르면(브리핑 확인이 끝난 상태) 앱을 나가지 않고
       YTN · 연합뉴스TV · KBS 뉴스 생방송, 유튜브 공식 무료영화, 렉카연대 홍보영상·광고가
       그 모니터 안에서 바뀌어 재생된다(아래 채널 바 = 리모컨, [크게] = 전체화면).
     · 1순위 — 누구든 새 긴급 공지나 실시간 사고제보가 등록되면 재생 중이던 화면을
       즉시 끊고 그 제보 영상이 1순위로 자동 재생된다. (관리자는 [내리기] 스위치로 차단)
     · 재생이 끝나면 원래 보던 화면(채널)으로 자동 복귀하고, 모니터 아래에
       위치·사고내용 요약이 교통정보 안내방송 톤 자막으로 3분(180초) 흐른다(음성 브리핑 포함).
   · 서버: rekka-fleet /api/report/live(15초 폴링) · /api/report/media · /api/notice/feed · /api/vid/board
   · 이모지 금지 규칙 — 그림문자 대신 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkTV611) return;
  window.__rkTV611 = 1;

  var RK = 'https://rekka-fleet.mokis6440.workers.dev';
  var YT = 'https://www.youtube-nocookie.com/embed/';
  var TICK_MS = 180000;          /* 3분(180초) 속보 자막 */
  var POLL_MS = 15000;           /* 1순위 제보 확인 주기 */
  var NOTICE_MS = 30000;         /* 긴급 공지 확인 주기 */
  var SEEN_KEY = 'rk-tv611-seen';

  /* 생방송 채널 — ① 공식 채널 ID ② 지금 살아 있는 생방송 영상 ID(먼저 바로 띄운다)
     ③ 우리 Worker(/api/yt-search)로 이 채널의 생방송을 다시 찾을 때 쓰는 검색어·채널 이름
     v615w(사장님 신고) — 유튜브 live_stream?channel=… 는 지금 "이 동영상은 볼 수 없습니다"만 띄운다.
     그래서 생방송 영상 ID를 직접 걸고, TV를 열 때마다 지금 살아 있는 ID로 조용히 바꿔 준다. */
  var LIVE = [
    { k: 'ytn', t: 'YTN', sub: '24시간 뉴스', ch: 'UChlgI3UHCOnwUGzWzbJ3H5w', vid: 'aZyD6EPl6KU',
      q: 'YTN 생방송', own: /^ytn$/i, pick: /24\s*시간|뉴스\s*채널/ },
    { k: 'yonhap', t: '연합뉴스TV', sub: '실시간 생방송', ch: 'UCTHCOPwqNfZ0uiKOvFyhGwg', vid: '6QZ_qc75ihU',
      q: '연합뉴스TV 생방송', own: /연합뉴스\s*tv/i, pick: /생방송|24\s*시간/ },
    { k: 'kbs', t: 'KBS 뉴스', sub: '공식 뉴스 라이브', ch: 'UCcQTRi69dsVYHN3exePtZ1A', vid: '8QfKrLrXqQc',
      q: 'KBS 뉴스 생방송', own: /^kbs\s*(news|뉴스)$/i, pick: /뉴스\s*24|24\s*시간/ }
  ];
  var LIVE_ID_KEY = 'rk-tv611-live-';   /* 기기별로 마지막으로 확인한 생방송 ID 를 기억한다 */
  try {
    for (var li = 0; li < LIVE.length; li++) {
      var sv = localStorage.getItem(LIVE_ID_KEY + LIVE[li].k);
      if (sv && /^[\w-]{11}$/.test(sv)) LIVE[li].vid = sv;
    }
  } catch (eLive) {}
  /* 대문 모니터에 돌릴 홍보·광고 영상 — 관리자 [영상순환] 보드가 있으면 그것을 따른다
     v688(사장님 지시) — 일반 고객·테스터에게는 «오늘 만든 최종본»만 보인다.
     구버전(v14·v16b·v17·플레이스토어 v3~v5·히어로 v5·광고 v546·미니TV)은
     assets/admin-archive/ 로 옮겨 관리자(4984) 보관함에서만 본다. */
  var PROMO_DEFAULT = [
    { src: 'assets/rekka-promo-allinone-v734-final.mp4', title: '렉카연대 올인원 홍보 v734 (대표 본편)' }
  ];
  /* 오늘 최종본만 대문에 올린다 — 보관함(assets/admin-archive/)·지난 판본은 순환에서 뺀다 */
  var LIVE_OK = { 'assets/rekka-promo-allinone-v734-final.mp4': 1 };
  function promoLiveOK(src) {
    var s = String(src || '');
    if (!s) return false;
    if (s.indexOf('assets/admin-archive/') >= 0) return false;
    if (s.indexOf('assets/') !== 0) return true;      /* 서버·직접 올린 영상은 그대로 */
    return !!LIVE_OK[s];
  }

  var SVG = {
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.6" y="7.2" width="18.8" height="12.6" rx="2.6"/><path d="M8 3.4 12 7.2 16 3.4"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M20 9V5.6A1.6 1.6 0 0 0 18.4 4H15"/><path d="M4 15v3.4A1.6 1.6 0 0 0 5.6 20H9"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    sh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M15 4v3.4A1.6 1.6 0 0 0 16.6 9H20"/><path d="M9 20v-3.4A1.6 1.6 0 0 0 7.4 15H4"/></svg>',
    siren: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 17v-3.6a6 6 0 0 1 12 0V17" fill="currentColor" fill-opacity=".18"/><path d="M3.4 20h17.2"/><path d="M12 3v1.6M4.6 6.4l1.2 1.2M19.4 6.4l-1.2 1.2"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.4"/><path d="M8.6 12h6.8"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2"/><path d="M18.4 5.8a9 9 0 0 1 0 12.4"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4"/><path d="M7.6 4.6v14.8M16.4 4.6v14.8M3 12h18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8.4 5.4v13.2a1 1 0 0 0 1.52.86l10.6-6.6a1 1 0 0 0 0-1.72L9.92 4.54A1 1 0 0 0 8.4 5.4z"/></svg>'
  };

  var S = {
    built: false, open: false, big: false, ch: 'promo', chIx: 0, promoIx: 0,
    board: null, promoList: PROMO_DEFAULT.slice(),
    prev: null, preempting: false, played: {}, emgTimer: 0,
    tickUntil: 0, tickTimer: 0, pollTimer: 0, noticeTimer: 0, ytList: [], ytIx: -1,
    listKind: '', movieAuto: false, pendingDir: 0,
    lastLive: '', bootTries: 0, chfold: false,
    /* v680 — 진입 즉시 무음 자동재생(autoplay muted) · 멈췄을 때만 가운데 ▶ · 폰 대문 기본 TV 판 */
    autoMute: false, autoTimer: 0, playAskAt: 0, forcePlayBtn: false
  };
  /* v621 — 슬림 리모컨 바(tv-remote-v621.js)가 플레이어 상태·음량을 맞출 수 있게 알려 준다 */
  function notifyRemote() { try { paintHome(); } catch (eH0) {} try { if (window.rkTVRemote && window.rkTVRemote.sync) window.rkTVRemote.sync(); } catch (eR) {} }
  /* v680 — 폰 대문(넓은 PC 판 아님)에서는 메인 모니터가 항상 TV 판(기본 홍보영상)이다 */
  function isWideGate() {
    try { return window.matchMedia('(min-width: 768px) and (min-aspect-ratio: 1/1)').matches; } catch (e) { return window.innerWidth >= 768; }
  }
  function isVidCh() { return S.ch === 'promo' || S.ch === 'ad'; }
  /* 홍보영상(기본)일 때는 [TV 끄기 ×] 를 숨긴다 — 끌 화면이 없다 */
  function paintHome() {
    var box = $('rk-tv611');
    if (!box) return;
    box.classList.toggle('is-home', !!(S.ch === 'promo' && !S.preempting && gateOpen() && !isWideGate()));
  }
  /* ── v680 — 멈췄을 때만 가운데 ▶ · 톡 누르면 즉시 재생(음성 포함) ────── */
  function syncPlayBtn() {
    var btn = $('rkt-play'), box = $('rk-tv611'), v = $('rkt-v');
    if (!btn) return;
    var show = false;
    try {
      if (S.open && box && !box.hidden && !S.preempting && isVidCh() && v && !v.hidden && v.currentSrc) {
        if (v.paused) {
          show = !!S.forcePlayBtn || (Date.now() - (S.playAskAt || 0) > 650 && v.readyState >= 2);
        }
      }
    } catch (e) { show = false; }
    if (btn.hidden === !show) return;
    btn.hidden = !show;
  }
  /* 진입 무음 자동재생을 풀고 소리를 켠다(사용자 첫 터치 제스처 안에서) */
  function releaseAutoMute() {
    S.autoMute = false;
    var v = $('rkt-v');
    if (!v) return;
    if (!v.__rkAutoMuted) { try { if (window.rkTVRemote && window.rkTVRemote.sync) window.rkTVRemote.sync(); } catch (e0) {} return; }
    v.__rkAutoMuted = false;
    try { v.defaultMuted = false; v.removeAttribute('muted'); } catch (e1) {}
    var mt = false;
    try { if (window.rkTVRemote && window.rkTVRemote.state) mt = !!window.rkTVRemote.state().muted; } catch (e2) {}
    try { v.muted = !!mt; } catch (e3) {}
    try { if (window.rkTVRemote && window.rkTVRemote.sync) window.rkTVRemote.sync(); } catch (e4) {}
  }
  /* 가운데 ▶ 톡 — 즉시 재생(음성 포함 가능). 재생이 시작되면 ▶ 는 사라진다 */
  function resumeVideo() {
    var v = $('rkt-v');
    if (!v) return false;
    releaseAutoMute();
    try {
      var mt = false;
      try { if (window.rkTVRemote && window.rkTVRemote.state) mt = !!window.rkTVRemote.state().muted; } catch (e0) {}
      if (!mt) v.muted = false;
    } catch (e1) {}
    S.forcePlayBtn = false;
    S.playAskAt = Date.now();
    try {
      var p = v.play();
      if (p && p.then) p.then(function () { syncPlayBtn(); })['catch'](function () { setTimeout(function () { S.forcePlayBtn = true; syncPlayBtn(); }, 80); });
      else if (p && p.catch) p.catch(function () { S.forcePlayBtn = true; syncPlayBtn(); });
    } catch (e2) { S.forcePlayBtn = true; }
    syncPlayBtn();
    return true;
  }
  /* v680 — 폰 대문에 들어오면(브리핑이 끝난 뒤) TV 판을 기본 홍보영상으로 바로 연다 */
  function autoPromoCheck() {
    try {
      if (!S.built) build();
      var g = gate();
      if (!g || g.hidden) return;
      if (briefOn()) return;
      if (isWideGate()) return;
      if (S.preempting || S.open) return;
      open('promo', true);
    } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function gate() { return $('rk-gate'); }
  function gateOpen() { var g = gate(); return !!(g && !g.hidden); }
  function briefOn() { try { return !!(window.rkBriefActive && window.rkBriefActive()); } catch (e) { return false; } }
  function muted() {
    try { if (typeof window.rk607Muted === 'function') return !!window.rk607Muted(); } catch (e) {}
    try { return localStorage.getItem('rk_meet_mute_v1') === '1'; } catch (e2) {}
    return false;
  }
  function soundOn() {
    try { if (typeof window.rkGateSoundOn === 'function') return !!window.rkGateSoundOn(); } catch (e) {}
    return true;
  }
  function adminKey() { try { return localStorage.getItem('rk_admin_key_v1') || ''; } catch (e) { return ''; } }
  function isAdmin() { return adminKey() === '4984'; }
  function seenList() {
    try { var a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function markSeen(id) {
    var a = seenList().filter(function (x) { return x !== String(id); });
    a.unshift(String(id));
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(a.slice(0, 60))); } catch (e) {}
    S.played[String(id)] = 1;
  }
  function hasSeen(id) { return !!S.played[String(id)] || seenList().indexOf(String(id)) >= 0; }

  /* ── 음성(교통정보 안내방송 톤) ─────────────────────────────────────── */
  var utter = null;
  function speak(text) {
    if (!text || muted() || !soundOn()) return;
    try {
      if (!window.speechSynthesis) return;
      try { window.speechSynthesis.cancel(); } catch (e0) {}
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'ko-KR';
      u.rate = 0.94;
      u.pitch = 1;
      u.volume = 1;
      try {
        var vs = window.speechSynthesis.getVoices() || [];
        for (var i = 0; i < vs.length; i++) {
          if (/^ko([-_]|$)/i.test(vs[i].lang || '')) { u.voice = vs[i]; break; }
        }
      } catch (e1) {}
      utter = u;
      window.speechSynthesis.speak(u);
    } catch (e2) {}
  }
  function hush() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    utter = null;
  }

  /* ── v622 — 판을 열거나 채널을 바꾸면 «이전 화면의 소리»를 남기지 않는다 ────
     사장님 실기기 신고: 유튜브·라디오로 바꿨는데 처음 보던 홍보영상(gt-vid)과
     이전 채널의 <video>/<iframe>/<audio> 소리가 뒤에서 계속 났다.
     → open()·play() 들어올 때마다 모니터 안팎의 소리를 전부 pause + muted + src 정리하고,
       대문 홍보영상은 TV·유튜브 화면이 떠 있는 동안 다시 틀지 못하게 막는다(재생 감시). */
  function killMedia(el, hard) {
    if (!el) return;
    try { el.pause(); } catch (e0) {}
    try { el.muted = true; } catch (e1) {}
    try { el.removeAttribute('autoplay'); } catch (e3) {}
    if (hard) {
      try { el.removeAttribute('src'); } catch (e4) {}
      try { if (typeof el.load === 'function') el.load(); } catch (e5) {}
    }
  }
  function ytScreenOn() {
    try { return !!(window.rkYtIsOpen && window.rkYtIsOpen()); } catch (e) { return false; }
  }
  /* v622b(사장님 신고: 광고영상 → 유튜브에서도 광고 소리가 남음) —
     모니터 안만이 아니라 «이 화면(document)의 모든 <video>/<audio>»를 끊는다.
     광고영상·무료영화·홍보영상·이전 채널·대문 홍보영상 무엇이든 같은 손으로 정지 + 음소거. */
  function silenceAll(keep) {
    var hard = { 'rkt-v': 1, 'rkt-emg-v': 1, 'gt-vid': 0 };   /* src 까지 지울 것 / gt-vid 는 닫으면 다시 튼다 */
    var all = [];
    try { all = [].slice.call(document.querySelectorAll('video, audio')); } catch (e0) { all = []; }
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el || el === keep) continue;
      /* 유튜브 전용 모니터(#rkyo)가 스스로 트는 영상은 건드리지 않는다 */
      try { if (el.closest && el.closest('#rkyo')) continue; } catch (e1) {}
      killMedia(el, hard[el.id] === 1);
    }
    var gv = $('gt-vid');
    if (gv && gv !== keep) killMedia(gv, false);
    /* 유튜브·라디오 판 — iframe 은 지우고, 라디오 <audio> 는 끊고 비운다 */
    var fr = $('rkt-fr');
    if (fr) { try { fr.innerHTML = ''; fr.hidden = true; } catch (e6) {} }
    var xf = $('rktx-frame');
    if (xf) { try { xf.innerHTML = ''; } catch (e7) {} }
    try {
      if (window.rkTvxHalt && window.rkTvx && window.rkTvx.S && (window.rkTvx.S.audio || window.rkTvx.S.hls)) {
        window.rkTvxHalt();                /* v665 — hls.js 연결까지 같이 정리 */
      } else if (window.rkTvx && window.rkTvx.S && window.rkTvx.S.audio) {
        var a = window.rkTvx.S.audio;
        killMedia(a, true);
        window.rkTvx.S.audio = null;
      }
    } catch (e8) {}
    /* 광고영상·무료영화 자동 넘김 타이머도 같이 멈춘다 */
    S.movieAuto = false;
    S.pendingDir = 0;
    if (!S.preempting) { try { clearTimeout(S.emgTimer); S.emgTimer = 0; } catch (e9) {} }
    try { window.__rktSilentAt = Date.now(); } catch (e10) {}
    hush();
    notifyRemote();
  }
  /* 채널을 바꾸거나 유튜브 화면을 연 직후 1.8초 — 뒤늦게 소리를 내려는 요소를 그 자리에서 다시 끊는다 */
  function armSilenceGuard(ms) {
    try { S.guardUntil = Date.now() + (ms || 1800); } catch (e) {}
  }
  window.rkTVSilence = silenceAll;   /* 유튜브 전용 모니터(yt-official-v622.js)가 쓰는 손잡이 */
  /* v622b — TV·유튜브 화면이 떠 있는 동안, 뒤에서 «소리 있는» 영상·소리가 다시 시작되면
     (대문 홍보영상·광고영상·이전 채널·라디오) 즉시 다시 멈춘다. 무음 장식 영상은 건드리지 않는다. */
  function guardGateVideo() {
    if (window.__rktGuard622) return;
    window.__rktGuard622 = 1;
    document.addEventListener('play', function (ev) {
      var t = ev.target;
      if (!t || !t.tagName) return;
      var tag = String(t.tagName).toUpperCase();
      if (tag !== 'VIDEO' && tag !== 'AUDIO') return;
      if (S.preempting && t.id === 'rkt-emg-v') return;          /* 긴급 속보 영상은 그대로 */
      try { if (t.closest && t.closest('#rkyo')) return; } catch (e0) {}   /* 유튜브 전용 모니터 안은 그대로 */
      try { if (t.closest && t.closest('#rk-cctv')) return; } catch (e0c) {}   /* v670 — 내 주변 CCTV 판(무음 CCTV 영상)은 그대로 */
      var during = S.guardUntil && Date.now() < S.guardUntil;
      if (!(S.open || ytScreenOn() || during || t.id === 'gt-vid')) return;
      var audible = !t.muted && !(t.volume === 0);
      if (!audible && !during && t.id !== 'gt-vid') return;      /* 무음 장식 영상은 두고 */
      var kp = keepIdWhileGuarding();
      if (kp && t.id === kp) return;                            /* 지금 채널 영상(홍보·광고 rkt-v)은 언제든 살린다 — 가운데 ▶·리모컨 재생도 막히지 않게 */
      try { t.pause(); t.muted = true; } catch (e1) {}
    }, true);
  }
  /* 가드 중에 «살려 둘» 영상 — 지금 채널이 홍보·광고면 모니터 영상(rkt-v) */
  function keepIdWhileGuarding() {
    return (S.ch === 'promo' || S.ch === 'ad') ? 'rkt-v' : '';
  }
  window.rkTVGuard = armSilenceGuard;   /* 유튜브 전용 모니터가 연 직후 부르는 손잡이 */

  /* ── 화면 만들기 ────────────────────────────────────────────────────── */
  function build() {
    if (S.built) return true;
    var stage = document.querySelector('#rk-gate .gt-stage');
    var scr = $('gt-scr');
    if (!stage || !scr) return false;
    S.built = true;

    var box = document.createElement('div');
    box.id = 'rk-tv611';
    box.className = 'rkt';
    box.hidden = true;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', '메인 모니터 실시간 TV — 채널 바와 리모컨');
    var chBtns = LIVE.map(function (c) {
      return '<button type="button" class="rkt-ch" data-ch="' + c.k + '" aria-label="' + esc(c.t) + ' 생방송">'
        + '<span class="rkt-ch-dot"></span>' + esc(c.t) + '</button>';
    }).join('')
      + '<button type="button" class="rkt-ch" data-ch="movie" aria-label="유튜브 공식 무료영화">'
      + '<span class="rkt-ch-dot"></span>무료영화</button>'
      + '<button type="button" class="rkt-ch" data-ch="promo" aria-label="렉카연대 홍보영상">'
      + '<span class="rkt-ch-dot"></span>홍보영상</button>'
      + '<button type="button" class="rkt-ch" data-ch="ad" aria-label="렉카연대 광고영상">'
      + '<span class="rkt-ch-dot"></span>광고영상</button>';

    box.innerHTML =
      '<div class="rkt-screen">'
      + '<video id="rkt-v" playsinline muted autoplay preload="metadata" aria-label="대문 TV 영상"></video>'
      + '<div id="rkt-fr" class="rkt-fr" hidden></div>'
      + '<button type="button" class="rkt-play" id="rkt-play" hidden aria-label="영상 재생 — 누르면 바로 재생합니다">' + SVG.play + '</button>'
      + '<div id="rkt-emg" class="rkt-emg" hidden>'
      + '  <div class="rkt-emg-hd"><span class="rkt-emg-tag">' + SVG.siren + '<b>1순위 긴급 속보</b></span>'
      + '  <span class="rkt-emg-at" id="rkt-emg-at"></span><span class="rkt-sp"></span>'
      + '  <button type="button" class="rkt-emg-hold" id="rkt-emg-hold" hidden aria-label="이 속보 내리기 — 다시 자동 재생하지 않습니다">' + SVG.stop + '내리기</button>'
      + '  </div>'
      + '  <div class="rkt-emg-body">'
      + '    <div class="rkt-emg-media" id="rkt-emg-media"><video id="rkt-emg-v" playsinline preload="auto"></video><img id="rkt-emg-i" alt="" hidden></div>'
      + '    <div class="rkt-emg-tx"><b id="rkt-emg-ttl"></b><span id="rkt-emg-sum"></span><em id="rkt-emg-tags"></em></div>'
      + '  </div>'
      + '  <span class="rkt-emg-bar"><i id="rkt-emg-bar"></i></span>'
      + '</div>'
      + '</div>'
      + '<div class="rkt-hd">'
      + '<span class="rkt-live"><i></i>LIVE</span>'
      + '<b id="rkt-now">홍보영상</b><span class="rkt-sp"></span>'
      + '<button type="button" class="rkt-alt" id="rkt-alt" hidden aria-label="생방송이 안 보이면 그 채널의 최신 뉴스 영상으로">다른 영상</button>'
      + '<button type="button" class="rkt-ic" id="rkt-snd" aria-pressed="false" aria-label="TV 소리 켜기/끄기">' + SVG.mute + '</button>'
      + '<button type="button" class="rkt-ic" id="rkt-big" aria-pressed="false" aria-label="TV 크게 보기">' + SVG.big + '</button>'
      + '<button type="button" class="rkt-ic rkt-x" id="rkt-x" aria-label="TV 끄기 — 대문으로">' + SVG.x + '</button>'
      + '</div>'
      + '<div class="rkt-list" id="rkt-list" hidden></div>'
      + '<div class="rkt-chdock" id="rkt-chdock"><div class="rkt-chdock-in">'
      + '<div class="rkt-chbar" id="rkt-chbar">'
      + '<button type="button" class="rkt-nav" id="rkt-prev" aria-label="이전 채널">'
      + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5 8 12l6.6 7"/></svg></button>'
      + '<div class="rkt-chs" id="rkt-chs">' + chBtns + '</div>'
      + '<button type="button" class="rkt-nav" id="rkt-next" aria-label="다음 채널">'
      + '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.4 5 16 12l-6.6 7"/></svg></button>'
      + '<button type="button" class="rkt-chfold" id="rkt-chfold-btn" aria-label="채널 줄 접기" aria-expanded="true">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></button>'
      + '</div>'
      + '</div></div>'
      + '<button type="button" class="rkt-chhandle" id="rkt-chhandle" aria-label="채널 줄 펼치기 — 위로 쓸어 올리거나 톡 누르세요" aria-expanded="false">'
      + '<span class="rkt-chhandle-grip" aria-hidden="true"></span>'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6"/></svg>'
      + '<span class="rkt-chhandle-tx">채널</span>'
      + '</button>'
      + '</div>';

    stage.appendChild(box);

    /* 하단 3분 속보 자막 — 모니터 아래쪽에 붙는다(TV를 닫아도 남는다) */
    var tk = document.createElement('div');
    tk.id = 'rkt-tk';
    tk.className = 'rkt-tk';
    tk.hidden = true;
    tk.setAttribute('role', 'status');
    tk.setAttribute('aria-live', 'polite');
    tk.innerHTML = '<span class="rkt-tk-badge">' + SVG.siren + '속보</span>'
      + '<span class="rkt-tk-vp"><span class="rkt-tk-tx" id="rkt-tk-tx"></span></span>'
      + '<b class="rkt-tk-clock" id="rkt-tk-clock">3:00</b>';
    stage.appendChild(tk);

    bind();
    loadBoard();
    return true;
  }

  /* ── 채널 줄(리모컨) — 손가락으로 쓸어 넘기면 그대로 가로로 흐른다 ────────
     v615w(사장님 지시): ‹ › 단추로만 넘어가고 손가락 스와이프가 안 먹었다.
     기기·브라우저에 따라 페이지 제스처가 터치를 먼저 가져가므로,
     네이티브 스크롤에만 맡기지 않고 손가락 이동을 직접 계산해 scrollLeft 를 옮긴다.
     쓸어 넘긴 뒤에 손을 떼면 그 자리에서 채널이 바뀌지 않는다(실수 방지) — 톡 눌러야 바뀐다. */
  function bindStrip(chs) {
    if (!chs || chs.__rktStrip) return;
    chs.__rktStrip = 1;
    chs.classList.add('rkt-sw');
    var drag = null, raf = 0;
    function glide(v) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      var step2 = function () {
        if (Math.abs(v) < 0.05) { raf = 0; return; }
        chs.scrollLeft -= v;
        v *= 0.93;
        raf = requestAnimationFrame(step2);
      };
      raf = requestAnimationFrame(step2);
    }
    chs.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, sl: chs.scrollLeft, dx: 0, v: 0, t: performance.now(), moved: 0 };
    }, { passive: true });
    chs.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return;
        drag.moved = 1;
        try { chs.setPointerCapture(ev.pointerId); } catch (e0) {}
      }
      var now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.v = (dx - drag.dx) / dt;
      drag.t = now;
      drag.dx = dx;
      chs.scrollLeft = drag.sl - dx;
      if (ev.cancelable) { try { ev.preventDefault(); } catch (e1) {} }
    }, { passive: false });
    function end(ev) {
      if (!drag || (ev && ev.pointerId != null && ev.pointerId !== drag.id)) return;
      var moved = drag.moved, v = drag.v * 16;
      drag = null;
      if (!moved) return;
      chs.__rktSkipClick = Date.now();
      glide(Math.max(-12, Math.min(12, v)));
    }
    chs.addEventListener('pointerup', end);
    chs.addEventListener('pointercancel', end);
    chs.addEventListener('pointerleave', end);
    /* 캡처 단계 — 스와이프가 끝난 직후의 잘못된 채널 선택을 먼저 막는다 */
    chs.addEventListener('click', function (ev) {
      if (chs.__rktSkipClick && Date.now() - chs.__rktSkipClick < 450) {
        ev.preventDefault(); ev.stopPropagation(); return;
      }
      var b = ev.target && ev.target.closest ? ev.target.closest('.rkt-ch') : null;
      if (!b) return;
      ev.preventDefault();
      play(b.getAttribute('data-ch'));
      keepChip(b);
    }, true);
  }

  /* ── v673 — 채널 줄 접기/펼치기 ──────────────────────────────────────────
     모니터 하단 채널 줄을 아래로 스와이프하거나 손잡이를 톡 누르면 부드럽게 접혀
     맨 아래에 얇은 손잡이(작은 가로 막대 + 위쪽 화살표 + 채널)만 남는다.
     그만큼 영상·CCTV·지도 판(.rkt-screen)이 세로로 커진다.
     접힌 상태에서 손잡이를 위로 스와이프하거나 톡 누르면 다시 펼쳐진다.
     좌우 스와이프(채널 넘기기)와는 X/Y 이동량으로 구분한다 —
     |dy| > |dx| 이고 |dy| > 18px 일 때만 접기/펼치기. 마우스 드래그도 같다.
     내 주변 CCTV 에 들어가면 CCTV 목록 줄과 채널 줄이 두 줄로 겹치지 않게 기본 접힘. */
  function setFold(on) {
    var box = $('rk-tv611');
    if (!box) return false;
    on = !!on;
    var changed = !!S.chfold !== on;
    S.chfold = on;
    box.classList.toggle('chfold', on);
    var h = $('rkt-chhandle');
    if (h) {
      h.setAttribute('aria-expanded', on ? 'false' : 'true');
      h.setAttribute('aria-label', on ? '채널 줄 펼치기 — 위로 쓸어 올리거나 톡 누르세요' : '채널 줄 접기');
    }
    var fb = $('rkt-chfold-btn');
    if (fb) fb.setAttribute('aria-expanded', on ? 'false' : 'true');
    if (changed) {
      /* 접힘/펼침으로 판 크기가 바뀐 뒤 CCTV 지도 칸 크기를 다시 잡는다 */
      try { setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 280); } catch (eF0) {}
      notifyRemote();
    }
    return on;
  }
  function bindFold() {
    var dock = $('rkt-chdock'), handle = $('rkt-chhandle'), fb = $('rkt-chfold-btn');
    if (dock && !dock.__rktFold) {
      dock.__rktFold = 1;
      var g = null, lastVert = 0;
      dock.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        if (g) return;
        g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dir: 0 };
      }, { passive: true });
      /* 마우스로 끌면 포인터가 채널 줄 밖으로 나가도 계속 받도록 document 에서 듣는다 */
      document.addEventListener('pointermove', function (ev) {
        if (!g || ev.pointerId !== g.id || g.dir) return;
        var dx = ev.clientX - g.x, dy = ev.clientY - g.y;
        if (Math.abs(dx) >= 6 && Math.abs(dx) > Math.abs(dy)) { g.dir = 'h'; return; }   /* 좌우 스와이프(채널 넘기기)에 양보 */
        if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
          g.dir = 'v';
          lastVert = Date.now();
          if (dy > 0) { if (!S.chfold) setFold(true); }    /* 아래로 → 접기 */
          else { if (S.chfold) setFold(false); }           /* 위로 → 펼치기 */
          if (ev.cancelable) { try { ev.preventDefault(); } catch (eM0) {} }
        }
      }, { passive: false });
      function endDock(ev) { if (g && (ev.pointerId == null || ev.pointerId === g.id)) g = null; }
      document.addEventListener('pointerup', endDock);
      document.addEventListener('pointercancel', endDock);
      /* 세로 스와이프 직후에 딸려 오는 채널·접기 클릭을 막는다 */
      dock.addEventListener('click', function (ev) {
        if (lastVert && Date.now() - lastVert < 400) { ev.preventDefault(); ev.stopPropagation(); }
      }, true);
    }
    if (handle && !handle.__rktFold) {
      handle.__rktFold = 1;
      var hg = null, swipedAt = 0;
      handle.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType === 'mouse' && ev.button !== 0) return;
        hg = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dir: 0 };
      }, { passive: true });
      document.addEventListener('pointermove', function (ev) {
        if (!hg || ev.pointerId !== hg.id || hg.dir) return;
        var dx = ev.clientX - hg.x, dy = ev.clientY - hg.y;
        if (Math.abs(dx) >= 6 && Math.abs(dx) > Math.abs(dy)) { hg.dir = 'h'; return; }
        if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
          hg.dir = 'v';
          swipedAt = Date.now();
          if (dy < 0) setFold(false);                       /* 위로 → 펼치기 */
          if (ev.cancelable) { try { ev.preventDefault(); } catch (eM1) {} }
        }
      }, { passive: false });
      function endHandle(ev) { if (hg && (ev.pointerId == null || ev.pointerId === hg.id)) hg = null; }
      document.addEventListener('pointerup', endHandle);
      document.addEventListener('pointercancel', endHandle);
      handle.addEventListener('click', function (ev) {
        ev.preventDefault();
        if (swipedAt && Date.now() - swipedAt < 400) return;   /* 방금 위로 스와이프했으면 클릭으로 두 번 뒤집지 않는다 */
        setFold(!S.chfold);
      });
    }
    if (fb && !fb.__rktFold) {
      fb.__rktFold = 1;
      fb.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); setFold(true); });
    }
  }

  function bind() {
    var scr = $('gt-scr');
    if (scr && !scr.__rktClick) {
      scr.__rktClick = 1;
      scr.addEventListener('click', function (ev) {
        var tg = ev.target;
        if (tg && tg.closest && (tg.closest('#rk-tv611') || tg.closest('#rkt-tk'))) return;
        if (tg && tg.closest && tg.closest('#gt-brief')) return;
        if (tg && tg.closest && tg.closest('#gt-snd')) return;
        if (briefOn()) return;   /* 브리핑 확인이 끝난 뒤에 TV 가 열린다 */
        if (S.open) return;
        open('promo');
      }, false);
    }
    var x = $('rkt-x'); if (x) x.addEventListener('click', function (ev) { ev.preventDefault(); close(); });
    var bg = $('rkt-big'); if (bg) bg.addEventListener('click', function (ev) { ev.preventDefault(); toggleBig(); });
    var sd = $('rkt-snd'); if (sd) sd.addEventListener('click', function (ev) { ev.preventDefault(); toggleSnd(); });
    var pv = $('rkt-prev'); if (pv) pv.addEventListener('click', function (ev) { ev.preventDefault(); step(-1); });
    var nx = $('rkt-next'); if (nx) nx.addEventListener('click', function (ev) { ev.preventDefault(); step(1); });
    var chs = $('rkt-chs');
    if (chs) bindStrip(chs);
    bindFold();
    var alt = $('rkt-alt');
    if (alt) alt.addEventListener('click', function (ev) { ev.preventDefault(); altList(); });
    var hold = $('rkt-emg-hold');
    if (hold) hold.addEventListener('click', function (ev) { ev.preventDefault(); holdLive(); });
    var ev = $('rkt-emg-v');
    if (ev) ev.addEventListener('ended', function () { finishPreempt('ended'); });
    var v = $('rkt-v');
    if (v) v.addEventListener('ended', function () { nextPromo(); });
    /* v680 — 멈춰 있을 때만 가운데 ▶ 표시 · 톡 누르면 즉시 재생(음성 포함) */
    if (v && !v.__rktPlayEv) {
      v.__rktPlayEv = 1;
      v.addEventListener('play', function () { S.forcePlayBtn = false; syncPlayBtn(); });
      v.addEventListener('playing', function () { S.forcePlayBtn = false; syncPlayBtn(); });
      v.addEventListener('pause', function () { if (S.open && !S.preempting && isVidCh()) { S.forcePlayBtn = true; syncPlayBtn(); } });
      v.addEventListener('loadeddata', function () { syncPlayBtn(); });
      v.addEventListener('canplay', function () { syncPlayBtn(); });
      v.addEventListener('error', function () { syncPlayBtn(); });
    }
    var pb = $('rkt-play');
    if (pb) pb.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); resumeVideo(); });
    var tbox = $('rk-tv611');
    if (tbox && !tbox.__rktAutoUnlock) {
      tbox.__rktAutoUnlock = 1;
      /* 첫 터치(모니터 판·슬림 리모컨) = 사용자 제스처 — 진입 무음 자동재생을 풀고 소리를 켠다 */
      document.addEventListener('pointerdown', function (ev) {
        var tg = ev.target;
        try {
          if (!tg || !tg.closest) return;
          if (!tg.closest('#rk-tv611') && !tg.closest('#rkt-rc')) return;
        } catch (e0) { return; }
        var vv = $('rkt-v');
        if (S.autoMute || (vv && vv.__rkAutoMuted)) releaseAutoMute();
      }, true);
    }
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !S.open || S.preempting) return;
      if (S.big) { setBig(false); return; }   /* 확장 중 Esc 는 한 단계만 — 먼저 축소 */
      close();
    }, true);
  }

  /* ── 영상 순환 보드(관리자 저장값) ─────────────────────────────────── */
  function loadBoard() {
    try {
      fetch(RK + '/api/vid/board?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !j.board || !Array.isArray(j.board.items)) return;
          var on = j.board.items.filter(function (it) { return it && it.on !== 0 && it.src && promoLiveOK(it.src); });
          if (!on.length) return;
          S.board = j.board;
          S.promoList = on.map(function (it) { return { src: it.src, title: it.title || it.src.split('/').pop() }; });
          if (S.open && (S.ch === 'promo' || S.ch === 'ad')) play(S.ch, true);
        })['catch'](function () {});
    } catch (e) {}
  }

  /* ── 재생 ───────────────────────────────────────────────────────────── */
  function setNow(t) { var n = $('rkt-now'); if (n) n.textContent = t; }
  function chipOn(k) {
    var chs = $('rkt-chs');
    if (!chs) return;
    [].slice.call(chs.querySelectorAll('.rkt-ch')).forEach(function (b) {
      var on = b.getAttribute('data-ch') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    /* v680 — 지금 켜진 채널 칩이 줄 안에 보이게(처음 홍보영상도 강조 칩이 보이도록) */
    S.chChangedAt = Date.now(); S.chipFixes = 0;
    try { var ob = chs.querySelector('.rkt-ch.on'); if (ob) keepChip(ob); } catch (eKC) {}
  }
  function showVideo(src, autoMute) {
    var fr = $('rkt-fr'), v = $('rkt-v');
    if (fr) { fr.hidden = true; fr.innerHTML = ''; }
    if (!v) return;
    v.hidden = false;
    if (v.getAttribute('src') !== src) v.setAttribute('src', src);
    S.playAskAt = Date.now();
    S.forcePlayBtn = false;
    try {
      if (autoMute) {
        /* v680 — 진입 즉시 무음 자동재생: 브라우저 자동재생 정책에 막히지 않게 muted 로 먼저 튼다 */
        v.__rkAutoMuted = true;
        try { v.defaultMuted = true; } catch (eDM) {}
        v.muted = true;
        try { v.setAttribute('muted', ''); } catch (eAM) {}
      } else {
        v.__rkAutoMuted = false;
        v.muted = muted() || !soundOn();
      }
      var p = v.play();
      if (p && p.then) {
        p.then(function () { syncPlayBtn(); })['catch'](function () {
          /* 자동재생이 막혀 실제로 멈춰 있으면 가운데 ▶ 를 띄운다(톡 누르면 재생) */
          setTimeout(function () { S.forcePlayBtn = true; syncPlayBtn(); }, 60);
        });
      } else if (p && p.catch) p.catch(function () {});
    } catch (e) { S.forcePlayBtn = true; }
    setTimeout(syncPlayBtn, 620);
    syncPlayBtn();
    notifyRemote();
  }
  function showFrame(src) {
    var fr = $('rkt-fr'), v = $('rkt-v');
    if (v) { try { v.pause(); } catch (e0) {} v.hidden = true; v.removeAttribute('src'); }
    if (!fr) return;
    fr.hidden = false;
    fr.innerHTML = '<iframe src="' + esc(src) + '" title="대문 TV 생방송" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="eager"></iframe>';
    /* 유튜브 플레이어는 부모가 "listening" 을 보내야 상태·오류를 알려 준다(enablejsapi) */
    var f = fr.querySelector('iframe');
    if (f) {
      var ping = function () {
        try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e1) {}
      };
      f.addEventListener('load', function () { ping(); setTimeout(ping, 600); setTimeout(ping, 1600); });
      setTimeout(ping, 300);
      setTimeout(ping, 1200);
    }
    notifyRemote();
  }
  /* 영상·유튜브 판을 모두 멈춘다 — 유튜브·라디오 판(tv-extra)으로 넘어갈 때 */
  function stopScreen() {
    try { var v = $('rkt-v'); if (v) { v.__rkAutoMuted = false; killMedia(v, true); v.hidden = true; } } catch (e0) {}
    try { var fr = $('rkt-fr'); if (fr) { fr.hidden = true; fr.innerHTML = ''; } } catch (e1) {}
    var lm = $('rkt-list'); if (lm) { lm.hidden = true; lm.innerHTML = ''; }
    var ab = $('rkt-alt'); if (ab) ab.hidden = true;
  }
  /* 생방송 영상 ID 임베드 — 오류(onError)를 받아 되돌릴 수 있게 enablejsapi 를 켠다 */
  function ytEmbedUrl(id) {
    var o = '';
    try { if (location.origin && location.origin !== 'null') o = '&origin=' + encodeURIComponent(location.origin); } catch (e0) {}
    return YT + encodeURIComponent(id)
      + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1' + o;
  }

  /* 이 채널의 지금 살아 있는 생방송 고르기 — 채널 이름이 맞고 LIVE 표시가 붙은 것만 */
  function pickLive(c, items) {
    var cands = [], i, it, nm;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (!it || !it.id || it.embed === false) continue;
      if (String(it.dur || '').toUpperCase() !== 'LIVE') continue;
      nm = String(it.ch || it.channel || '').replace(/\s+/g, '');
      if (c.own && !c.own.test(nm)) continue;
      cands.push(it);
    }
    if (!cands.length) return null;
    if (c.pick) {
      for (i = 0; i < cands.length; i++) if (c.pick.test(String(cands[i].title || ''))) return cands[i];
    }
    return cands[0];
  }

  /* 지금 살아 있는 생방송 ID 로 조용히 바꾼다 — bust 면 Worker 의 30분 캐시를 비껴 새로 찾는다 */
  function refreshLive(c, bust, done) {
    if (!c) { if (done) done(false); return; }
    var q = c.q + (bust ? ' ' + Math.floor(Date.now() / 1000) : '');
    try {
      fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/yt-search?q=' + encodeURIComponent(q) + '&n=8', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
          var hit = pickLive(c, items);
          if (!hit || !hit.id) { if (done) done(false); return false; }
          c.vid = hit.id;
          try { localStorage.setItem(LIVE_ID_KEY + c.k, hit.id); } catch (e2) {}
          if (!S.open || S.ch !== c.k || S.liveId === hit.id) { if (done) done(false); return true; }
          S.liveId = hit.id;
          S.liveErr = 0;
          showFrame(ytEmbedUrl(hit.id));
          if (done) done(true);
          return true;
        })['catch'](function () { if (done) done(false); return false; });
    } catch (e) { if (done) done(false); }
  }

  /* 유튜브 플레이어가 스스로 오류를 알려 오면 — 한 번은 새 생방송 ID 로, 또 막히면 최신 뉴스 영상으로 */
  function watchPlayer() {
    if (window.__rkt615Msg) return;
    window.__rkt615Msg = 1;
    window.addEventListener('message', function (ev) {
      if (!S.open || S.preempting) return;
      var o = String(ev.origin || '');
      if (o.indexOf('youtube.com') < 0 && o.indexOf('youtube-nocookie.com') < 0) return;
      var fr = $('rkt-fr');
      if (!fr || fr.hidden) return;
      var d = null;
      try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e0) { return; }
      if (!d || String(d.event) !== 'onError') return;
      var c = null, i;
      for (i = 0; i < LIVE.length; i++) if (LIVE[i].k === S.ch) c = LIVE[i];
      if (!c) return;
      S.liveErr = (S.liveErr || 0) + 1;
      if (S.liveErr === 1) {
        /* 한 번은 지금 살아 있는 다른 생방송 ID 로 바꿔 본다 — 이미 보던 ID 와 같으면 바로 대체 영상으로 */
        refreshLive(c, true, function (changed) {
          if (changed || !S.open || S.ch !== c.k) return;
          altList('생방송이 지금 막혀 있습니다 · ' + c.t + ' 최신 뉴스 영상으로 이어서 보여 드립니다');
        });
        return;
      }
      if (S.liveErr === 2) {
        altList('생방송이 지금 막혀 있습니다 · ' + c.t + ' 최신 뉴스 영상으로 이어서 보여 드립니다');
      }
    }, false);
  }

  function play(k, quiet) {
    if (!S.built) build();
    if (S.preempting) return false;
    /* v673 — 내 주변 CCTV 에서 다른 채널로 나가면 접혀 있던 채널 줄을 다시 펼친다 */
    var prevCh = S.ch;
    if (k !== 'promo' && k !== 'ad') S.autoMute = false;
    if (prevCh === 'cctv' && k !== 'cctv') setFold(false);
    /* v622 — 채널을 바꾸는 순간, 이전 화면의 소리를 전부 끊는다(겹침 0) */
    silenceAll();
    armSilenceGuard(1800);
    /* v622 — 유튜브는 «유튜브 전용 모니터»(yt-official-v622.js)가 크게 맡는다 */
    if (k === 'yt') {
      if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eCcY) {} }
      S.ch = 'yt';
      S.listKind = '';
      chipOn('yt');
      stopScreen();
      setNow('유튜브');
      var ytOk = false;
      try { ytOk = !!(window.rkYtOpen && window.rkYtOpen()); } catch (eYt622) {}
      if (!ytOk) {
        /* 전용 모니터를 못 열면 예전처럼 모니터 안 판으로 */
        try { if (window.rkTvxOpen) window.rkTvxOpen('yt'); } catch (eYtP) {}
      }
      notifyRemote();
      return true;
    }
    /* v621 — 라디오는 TV 판 안의 별도 판(tv-extra)이 맡는다 */
    if (k === 'radio') {
      if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eCcR) {} }
      if (window.rkTvxOpen) {
        S.ch = k;
        S.listKind = '';
        chipOn(k);
        stopScreen();
        setNow('라디오');
        window.rkTvxOpen(k);
        notifyRemote();
        return true;
      }
    }
    /* v625 — 내 주변 도로 CCTV: 지금 있는 곳에서 가장 가까운 도로 CCTV를 바로 보여 준다 */
    if (k === 'cctv') {
      if (window.rkTvxClose) { try { window.rkTvxClose(); } catch (eCc0) {} }
      S.listKind = '';
      S.ch = k;
      chipOn(k);
      setFold(true);   /* v673 — CCTV 목록 줄과 채널 줄이 두 줄로 겹치지 않게 기본 접힘 */
      var lmc = $('rkt-list'); if (lmc) { lmc.hidden = true; lmc.innerHTML = ''; }
      var abc = $('rkt-alt'); if (abc) abc.hidden = true;
      stopScreen();
      setNow('내 주변 도로 CCTV');
      notifyRemote();
      if (window.rkCctvCh && window.rkCctvCh.open) { try { window.rkCctvCh.open(); } catch (eCc1) {} }
      return true;
    }
    /* 다른 채널로 바꾸면 유튜브·라디오·CCTV 판은 닫고 소리도 끊는다 */
    if (window.rkTvxClose) { try { window.rkTvxClose(); } catch (eC) {} }
    if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eCc2) {} }
    S.listKind = '';
    S.ch = k;
    chipOn(k);
    var lm = $('rkt-list');
    if (lm) { lm.hidden = true; lm.innerHTML = ''; }
    var ab0 = $('rkt-alt');
    if (ab0) ab0.hidden = true;
    if (k === 'promo' || k === 'ad') {
      var autoM = !!S.autoMute && (k === 'promo' || k === 'ad');
      if (!autoM) S.autoMute = false;
      var list = (k === 'ad' ? PROMO_DEFAULT.slice(0, 4) : S.promoList);
      if (!list.length) list = PROMO_DEFAULT;
      S.promoListNow = list;
      S.promoIx = Math.max(0, Math.min(list.length - 1, quiet ? S.promoIx : 0));
      var it = list[S.promoIx];
      showVideo(it.src, autoM);
      setNow((k === 'ad' ? '광고 · ' : '홍보 · ') + it.title);
      paintHome();
      notifyRemote();
      return true;
    }
    if (k === 'movie') {
      setNow('유튜브 공식 무료영화');
      S.ytList = []; S.ytIx = -1; S.movieAuto = true; S.pendingDir = 0;
      movieList();
      notifyRemote();
      return true;
    }
    for (var i = 0; i < LIVE.length; i++) {
      if (LIVE[i].k === k) {
        var c = LIVE[i];
        S.liveName = c.t;
        setNow(c.t + ' 생방송');
        S.liveId = c.vid;
        S.liveErr = 0;
        showFrame(ytEmbedUrl(S.liveId));   /* 오늘 확인한 생방송 영상 — 기다리지 않고 바로 띄운다 */
        var ab = $('rkt-alt');
        if (ab) ab.hidden = false;
        refreshLive(c, false);             /* 띄운 뒤, 지금 살아 있는 ID 로 조용히 맞춘다 */
        watchPlayer();
        notifyRemote();
        return true;
      }
    }
    return false;
  }
  function step(dir) {
    var order = ['ytn', 'yonhap', 'kbs', 'movie', 'promo', 'ad', 'yt', 'radio'];
    var i = order.indexOf(S.ch);
    if (i < 0) i = 0;
    i = (i + dir + order.length) % order.length;
    play(order[i]);
    keepChip($('rkt-chs') && $('rkt-chs').querySelector('.rkt-ch[data-ch="' + order[i] + '"]'));
  }
  /* 고른 채널이 늘 줄 안에 보이게 — 좌우 어느 쪽으로 넘어가도 따라간다 */
  function keepChip(b) {
    try {
      var chs = $('rkt-chs');
      if (!chs || !b || !b.getBoundingClientRect) return;
      var r = b.getBoundingClientRect(), cr = chs.getBoundingClientRect();
      /* v680 — 오른쪽 고정탭 [유튜브]가 덮는 자리만큼은 보이는 폭에서 빼고 맞춘다 */
      var limR = cr.right - 4;
      try {
        var ytb = chs.querySelector('.rkt-ch[data-ch="yt"]');
        if (ytb && ytb !== b) {
          var yr = ytb.getBoundingClientRect();
          if (yr.width > 0 && yr.right >= cr.right - 2) limR = Math.min(limR, yr.left - 4);
        }
      } catch (eY) {}
      if (r.left < cr.left + 4) chs.scrollLeft += (r.left - cr.left - 6);
      else if (r.right > limR) chs.scrollLeft += (r.right - limR + 6);
    } catch (e) {}
  }
  function nextPromo() {
    var list = S.promoListNow || S.promoList;
    if (!list || !list.length) return;
    var k = (S.ch === 'ad') ? 'ad' : 'promo';
    S.promoIx = (S.promoIx + 1) % list.length;
    play(k, true);
  }
  /* v621 — 슬림 리모컨 ▶▶/◀◀: 채널 안에서 다음 편·이전 편·다음 방송국 */
  function playYtAt(ix, keepList) {
    var it = S.ytList && S.ytList[ix];
    if (!it || !it.id) return false;
    S.ytIx = ix;
    var lm = $('rkt-list');
    if (lm && !keepList) { lm.hidden = true; lm.innerHTML = ''; }
    if (lm && keepList) {
      [].slice.call(lm.querySelectorAll('.rkt-lm-i')).forEach(function (b) {
        b.classList.toggle('on', parseInt(b.getAttribute('data-ix'), 10) === ix);
      });
    }
    setNow(it.title || (S.ch === 'movie' ? '무료영화' : S.liveName || '뉴스'));
    showFrame(ytEmbedUrl(it.id));
    notifyRemote();
    return true;
  }
  function stepMovie(dir) {
    var list = S.ytList || [];
    if (!list.length) { S.movieAuto = false; S.pendingDir = dir; movieList(); return true; }
    var i = (typeof S.ytIx === 'number' && S.ytIx >= 0) ? S.ytIx : -1;
    if (i < 0) i = dir > 0 ? 0 : list.length - 1;
    else i = (i + dir + list.length) % list.length;
    return playYtAt(i);
  }
  /* ▶▶/◀◀ — 무료영화·홍보영상·광고영상·유튜브·라디오 채널 안에서 실제 전환·재생 */
  function stepMedia(dir) {
    if (!S.built) return false;
    dir = dir < 0 ? -1 : 1;
    var k = S.ch;
    if (k === 'promo' || k === 'ad') {
      var lst = (k === 'ad' ? PROMO_DEFAULT.slice(0, 4) : S.promoList);
      if (!lst.length) lst = PROMO_DEFAULT;
      S.promoListNow = lst;
      S.promoIx = ((S.promoIx | 0) + dir + lst.length) % lst.length;
      play(k, true);
      notifyRemote();
      return true;
    }
    if (k === 'movie') return stepMovie(dir);
    if (k === 'yt' || k === 'radio') {
      if (window.rkTvxStep) return !!window.rkTvxStep(dir);
      return false;
    }
    return false;
  }

  /* ── 유튜브 공식 무료영화 — 앱 안 카드 목록 → 임베드 재생 ─────────────── */
  function movieList() { return searchList('유튜브 공식 무료영화 · 영상', '영화 풀영화 무료', null, 'movie'); }
  function altList(note) {
    var nm = S.liveName || '뉴스';
    /* 생방송이 막힌 상황이라 대체 목록에는 생방송을 빼고 다시보기·뉴스 영상만 보여 준다 */
    return searchList(note || (nm + ' 최신 뉴스'), nm + ' 최신 뉴스', function (it) {
      return String(it.dur || '').toUpperCase() !== 'LIVE';
    }, 'alt');
  }
  function searchList(head, q0, keep, kind) {
    var lm = $('rkt-list');
    if (!lm) return;
    S.listKind = kind || 'alt';
    lm.hidden = false;
    lm.innerHTML = '<div class="rkt-lm-h">' + esc(head) + '</div>'
      + '<div class="rkt-lm-msg" id="rkt-lm-msg">찾는 중…</div>';
    var msg = $('rkt-lm-msg');
    var myKind = S.listKind;
    var seq = (S.listSeq = (S.listSeq || 0) + 1);
    try {
      fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/yt-search?q=' + encodeURIComponent(q0) + '&n=8', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
          if (keep) { try { items = items.filter(keep); } catch (eF) {} }
          if (seq !== S.listSeq) return;   /* 그새 다른 목록을 다시 불렀으면 버린다 */
          if (!items.length) { if (msg) msg.textContent = '지금은 목록을 받지 못했습니다. 잠시 뒤 다시 눌러 주세요.'; return; }
          S.ytList = items;
          S.ytIx = -1;
          lm.innerHTML = '<div class="rkt-lm-h">' + esc(head) + '</div>'
            + items.map(function (it, ix) {
              return '<button type="button" class="rkt-lm-i" data-ix="' + ix + '" aria-label="' + esc(it.title || '영상') + ' 재생">'
                + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<span class="rkt-lm-ph"></span>')
                + '<span class="rkt-lm-t"><b>' + esc(it.title || '영상') + '</b><em>' + esc(it.channel || it.ch || '') + '</em></span></button>';
            }).join('');
          [].slice.call(lm.querySelectorAll('.rkt-lm-i')).forEach(function (b) {
            b.addEventListener('click', function (ev) {
              ev.preventDefault();
              playYtAt(parseInt(this.getAttribute('data-ix'), 10));
            });
          });
          /* 무료영화는 채널에 들어오자마자 첫 편을 바로 재생한다(목록은 고를 수 있게 그대로 둔다) */
          if (myKind === 'movie' && S.ch === 'movie' && (S.movieAuto || S.pendingDir)) {
            var d = S.pendingDir || 0;
            S.pendingDir = 0; S.movieAuto = false;
            var i0 = d === 0 ? 0 : (d > 0 ? 0 : items.length - 1);
            playYtAt(i0, true);
          }
        })['catch'](function () { if (msg) msg.textContent = '목록을 받지 못했습니다.'; });
    } catch (e) { if (msg) msg.textContent = '목록을 받지 못했습니다.'; }
  }

  /* ── 열기 / 닫기 / 크게 / 소리 ─────────────────────────────────────── */
  function open(k, autoFlag) {
    if (!S.built || !build()) return false;
    if (briefOn()) return false;
    var box = $('rk-tv611');
    if (!box) return false;
    if (S.open) { if (k) play(k); return true; }
    S.open = true;
    S.autoMute = !!autoFlag;
    S.forcePlayBtn = false;
    box.hidden = false;
    void box.offsetWidth;
    box.classList.add('on');
    var g = gate();
    if (g) g.classList.add('rk-tv-on');
    silenceAll();          /* v622 — 대문 홍보영상 소리부터 끊는다 */
    armSilenceGuard(1800);
    play(k || S.ch || 'promo');
    startPoll();
    notifyRemote();
    return true;
  }
  function close(force) {
    /* v680 — 폰 대문의 메인 모니터는 항상 TV 판(기본 홍보영상)이다.
       대문 위에서 [TV 끄기]·뒤로가기는 판을 숨기지 않고 기본 홍보영상으로 돌아간다. */
    if (!force && S.built && S.open && gateOpen() && !isWideGate() && !S.preempting) {
      if (S.big) { setBig(false); return true; }
      if (S.ch !== 'promo') { S.autoMute = false; return play('promo'); }
      return false;
    }
    silenceAll();          /* v622 — 닫을 때도 남는 소리 없이 */
    if (!S.built) return false;
    var box = $('rk-tv611');
    if (S.preempting) { /* 속보 재생 중이면 닫지 않는다 — 끝나면 저절로 돌아온다 */ return false; }
    S.open = false;
    if (S.big) setBig(false);            /* 확장 상태면 먼저 원래 모니터 자리로 되돌린다(포털 복귀) */
    if (box) { box.hidden = true; box.classList.remove('on', 'big'); }
    var g = gate();
    if (g) g.classList.remove('rk-tv-on');
    if (window.rkTvxClose) { try { window.rkTvxClose(); } catch (eTx) {} }
    if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eCc3) {} }
    var fr = $('rkt-fr'); if (fr) { fr.hidden = true; fr.innerHTML = ''; }
    var v = $('rkt-v'); if (v) { try { v.pause(); } catch (e) {} }
    S.autoMute = false; S.forcePlayBtn = false;
    try { syncPlayBtn(); } catch (ePB) {}
    hush();
    if (!gateOpen()) stopPoll();   /* 대문이 떠 있으면 1순위 감시는 계속한다 */
    notifyRemote();
    /* 대문 홍보영상 다시 재생 */
    try {
      var gv = $('gt-vid');
      if (gv && gateOpen()) {
        try { gv.muted = muted() || !soundOn(); } catch (e2) {}
        var p = gv.play(); if (p && p.catch) p.catch(function () {});
      }
    } catch (e3) {}
    return true;
  }
  function toggleBig() {
    if (!S.built) return;
    setBig(!S.big);
  }
  /* v613 (#97485) — 확장하면 TV 판을 body 직속으로 옮긴다(포털).
     .gt-stage 의 isolation 스택 컨텍스트에 갇히지 않아 환영 바·4채널·파형이
     확장 화면 위로 뚫고 나오지 않는다. 축소하면 원래 모니터 자리로 되돌린다. */
  function portal(on) {
    var box = $('rk-tv611'), tk = $('rkt-tk');
    if (box) {
      if (on) {
        if (!box.__home) box.__home = box.parentNode;
        if (box.parentNode !== document.body) document.body.appendChild(box);
      } else if (box.__home && box.parentNode !== box.__home) {
        box.__home.appendChild(box);
      }
    }
    if (tk) {
      if (on) {
        if (!tk.__home) tk.__home = tk.parentNode;
        if (tk.parentNode !== document.body) document.body.appendChild(tk);
      } else if (tk.__home && tk.parentNode !== tk.__home) {
        tk.__home.appendChild(tk);
      }
    }
  }
  function paintBig(on) {
    var box = $('rk-tv611'), b = $('rkt-big');
    if (box) box.classList.toggle('big', !!on);
    if (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'TV 축소 — 원래 모니터 크기로' : 'TV 크게 보기 — 전체화면');
      b.innerHTML = on ? SVG.sh : SVG.big;
    }
    try { document.documentElement.classList.toggle('rk-tv-big', !!on); } catch (e) {}
  }
  function setBig(on) {
    on = !!on;
    S.big = on;
    if (on) {
      portal(true);
      paintBig(true);
    } else {
      paintBig(false);
      portal(false);
    }
    notifyRemote();
    return on;
  }
  function toggleSnd() {
    /* v621 — 슬림 리모컨의 음소거·음량과 같은 상태를 쓰도록 리모컨에 넘긴다 */
    if (window.rkTVRemote && window.rkTVRemote.toggleMute) { window.rkTVRemote.toggleMute(); return; }
    var on = !(muted() || !soundOn());
    try { if (typeof window.rk607SetMuted === 'function') window.rk607SetMuted(on); } catch (e) {}
    try { localStorage.setItem('rk_gate_snd_v604', on ? '0' : '1'); } catch (e2) {}
    try { var v = $('rkt-v'); if (v) v.muted = on; } catch (e3) {}
    try { var e = $('rkt-emg-v'); if (e) e.muted = on; } catch (e4) {}
    if (on) hush();
    paintSnd(!on);
    try { if (typeof window.setToast === 'function') window.setToast(on ? 'TV 소리를 껐습니다.' : 'TV 소리를 켰습니다.'); } catch (e5) {}
  }
  function paintSnd(on) {
    var b = $('rkt-snd');
    if (!b) return;
    b.classList.toggle('on', !!on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', on ? 'TV 소리 끄기' : 'TV 소리 켜기');
    b.innerHTML = on ? SVG.snd : SVG.mute;
  }

  /* ── 1순위 감시 ─────────────────────────────────────────────────────── */
  function startPoll() {
    if (S.pollTimer) return;   /* 대문이 떠 있는 동안은 계속 감시한다(TV 를 닫아도) */
    pollLive();
    S.pollTimer = setInterval(pollLive, POLL_MS);
    S.noticeTimer = setInterval(pollNotice, NOTICE_MS);
  }
  function stopPoll() {
    if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = 0; }
    if (S.noticeTimer) { clearInterval(S.noticeTimer); S.noticeTimer = 0; }
  }
  /* 오래된 속보(30분 지난 것)로 앱을 열 때마다 TV 가 끊기지 않게 — 관제에는 그대로 남는다 */
  function tooOld(it) {
    var at = String((it && it.at) || '');
    var m = at.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
    if (!m) return false;
    try {
      var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5], +m[6]);   /* KST → UTC */
      return (Date.now() - t) > 1800000;
    } catch (e) { return false; }
  }

  function pollLive() {
    if (!gateOpen()) return;
    if (S.preempting) return;
    try {
      fetch(RK + '/api/report/live?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var it = j && j.ok ? j.item : null;
          if (!it || !it.id) return;
          if (hasSeen(it.id)) return;
          if (tooOld(it)) { markSeen(it.id); return; }
          preempt(it);
        })['catch'](function () {});
    } catch (e) {}
  }
  function pollNotice() {
    if (!gateOpen() || S.preempting) return;
    try {
      fetch(RK + '/api/notice/feed?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
          for (var i = 0; i < items.length; i++) {
            var n = items[i];
            if (!n || !n.id || !n.urgent) continue;
            if (hasSeen('urg-' + n.id)) continue;
            preempt({ id: 'urg-' + n.id, kind: 'notice', title: n.title, place: '', memo: '',
              summary: String(n.body || '').slice(0, 200), at: n.at || '', urgentNotice: 1 });
            return;
          }
        })['catch'](function () {});
    } catch (e) {}
  }

  /* ── 끼어들기 → 재생 → 복귀 + 3분 자막 ─────────────────────────────── */
  function preempt(item) {
    if (!build()) return false;
    if (!item || !item.id) return false;
    if (S.preempting) return false;
    /* 이전 화면 기억(원래 보던 채널 · 열려 있었는지) */
    S.prev = { open: S.open, ch: S.ch, big: S.big, promoIx: S.promoIx, wasVideo: true };
    if (!S.open) open('promo');
    if (!S.open) return false;   /* 대문 밖이면 자막만 남기지 않는다 */
    S.preempting = true;
    S.curItem = item;
    /* v622 — 유튜브 전용 모니터가 떠 있으면 닫고, 모든 소리를 끊는다 */
    try { if (window.rkYtClose && ytScreenOn()) window.rkYtClose('preempt'); } catch (eYtP) {}
    silenceAll();
    var fr0 = $('rkt-fr'); if (fr0) { fr0.hidden = true; fr0.innerHTML = ''; }

    var box = $('rkt-emg');
    if (!box) return false;
    box.hidden = false;
    var ttl = $('rkt-emg-ttl'), sum = $('rkt-emg-sum'), tags = $('rkt-emg-tags'), at = $('rkt-emg-at');
    if (ttl) ttl.textContent = item.title || (item.place ? item.place + ' 사고 제보' : '긴급 속보');
    if (sum) sum.textContent = item.summary || item.memo || '';
    if (tags) tags.textContent = (item.tags || []).slice(0, 4).join(' · ');
    if (at) at.textContent = (item.at || '') + (item.place ? ' · ' + item.place : '');
    var hold = $('rkt-emg-hold');
    if (hold) hold.hidden = !isAdmin();
    chipOn('');
    setNow('긴급 속보 1순위');
    var bar = $('rkt-emg-bar');
    if (bar) { bar.style.transition = 'none'; bar.style.width = '0%'; }

    var media = $('rkt-emg-media'), ev = $('rkt-emg-v'), ei = $('rkt-emg-i');
    if (media) media.classList.remove('has-media');
    if (ev) { try { ev.pause(); ev.removeAttribute('src'); ev.hidden = false; } catch (e2) {} }
    if (ei) { ei.hidden = true; ei.removeAttribute('src'); }

    var done = function (why) { finishPreempt(why || 'played'); };
    var canPlay = false;
    var startClock = function (ms) {
      clearTimeout(S.emgTimer);
      if (bar) {
        void bar.offsetWidth;
        bar.style.transition = 'width ' + Math.round(ms / 1000) + 's linear';
        bar.style.width = '100%';
      }
      S.emgTimer = setTimeout(function () { done('timer'); }, ms);
    };
    var useMedia = function (m) {
      if (!m || !m.ok) return false;
      var src = m.media || '';
      if (!src) {
        /* 사진 썸네일만 있으면 그것을 크게 보여 준다 */
        if (m.thumb && ei) { ei.src = m.thumb; ei.hidden = false; if (media) media.classList.add('has-media'); return 'thumb'; }
        return false;
      }
      if (/^data:video\//i.test(src) && ev) {
        ev.src = src;
        ev.hidden = false;
        try { ev.muted = muted() || !soundOn(); } catch (e3) {}
        try { var p = ev.play(); if (p && p.catch) p.catch(function () {}); } catch (e4) {}
        if (media) media.classList.add('has-media');
        startClock(45000);            /* 영상이 끝나지 않아도 45초 뒤 복귀 */
        return 'video';
      }
      if (/^data:image\//i.test(src) && ei) {
        ei.src = src;
        ei.hidden = false;
        if (media) media.classList.add('has-media');
        startClock(12000);
        return 'photo';
      }
      return false;
    };

    var announce = '긴급 속보입니다. ';
    if (item.place) announce += item.place + ' 부근. ';
    announce += (item.summary || item.memo || item.title || '') + ' 지나가는 차량은 서행하시기 바랍니다.';
    speak(announce);

    if (item.urgentNotice) {
      markSeen(item.id);
      startClock(15000);
      return true;
    }
    /* 제보 본문(영상·사진)은 그때 한 번만 받아 온다 */
    try {
      fetch(RK + '/api/report/media?id=' + encodeURIComponent(item.id) + '&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (m) {
          canPlay = !!useMedia(m);
          if (!canPlay) startClock(15000);   /* 본문이 없으면 요약 카드를 15초 */
          markSeen(item.id);
        })['catch'](function () { startClock(15000); markSeen(item.id); });
    } catch (e5) { startClock(15000); markSeen(item.id); }
    /* 영상이 이미 다 재생됐거나 시작 못 하면 타이머가 복귀시킨다 */
    return true;
  }

  function finishPreempt(why) {
    if (!S.preempting) return;
    clearTimeout(S.emgTimer);
    S.emgTimer = 0;
    S.preempting = false;
    var box = $('rkt-emg');
    if (box) box.hidden = true;
    try { var vv = $('rkt-v'); if (vv) vv.style.visibility = ''; } catch (eVis) {}
    var ev = $('rkt-emg-v'); if (ev) { try { ev.pause(); } catch (e0) {} ev.removeAttribute('src'); }
    var ei = $('rkt-emg-i'); if (ei) { ei.hidden = true; ei.removeAttribute('src'); }
    var item = S.curItem || null;
    var back = S.prev || { open: true, ch: 'promo' };
    S.prev = null;
    /* 원래 보던 화면으로 자동 복귀 */
    if (back.open === false) {
      /* TV 를 열기 전(모니터 홍보영상) 상태였다면 TV 를 닫고 홍보영상 재생 */
      S.open = false;
      if (S.big) setBig(false);
      var b2 = $('rk-tv611'); if (b2) { b2.hidden = true; b2.classList.remove('on'); }
      var g = gate(); if (g) g.classList.remove('rk-tv-on');
      try {
        var gv = $('gt-vid');
        if (gv) { try { gv.muted = muted() || !soundOn(); } catch (e1) {} var p = gv.play(); if (p && p.catch) p.catch(function () {}); }
      } catch (e2) {}
      if (!gateOpen()) stopPoll();
    } else {
      play(back.ch || 'promo', true);
    }
    /* 3분 속보 자막 시작 */
    if (item) startTicker(item);
    notifyRemote();
  }
  window.__rkTV611Cur = function () { return S.curItem; };

  /* ── 3분 하단 속보 자막(교통정보 안내방송 톤) ───────────────────────── */
  function tickerText(it) {
    var p = it.place || '';
    var s = it.summary || it.memo || '';
    s = String(s).replace(/\s+/g, ' ').trim();
    var head = '[긴급속보] ' + (p ? p + ' · ' : '') + (s || it.title || '사고 제보');
    return head + '  ·  지나가는 차량은 속도를 줄이고 안전거리를 확보하세요. 갓길 정차 차량과 2차 사고에 주의하시기 바랍니다.   ';
  }
  function startTicker(it) {
    var tk = $('rkt-tk'), tx = $('rkt-tk-tx'), clk = $('rkt-tk-clock');
    if (!tk || !tx) return;
    S.curItem = it;
    var text = tickerText(it);
    tx.textContent = text + text;   /* 끊김 없이 이어지게 두 번 */
    var dur = Math.max(18, Math.min(70, Math.round(text.length / 8)));
    tx.style.animationDuration = dur + 's';
    tk.hidden = false;
    tk.classList.remove('on');
    void tk.offsetWidth;
    tk.classList.add('on');
    S.tickUntil = Date.now() + TICK_MS;
    if (clk) clk.textContent = '3:00';
    if (S.tickTimer) clearInterval(S.tickTimer);
    S.tickTimer = setInterval(function () {
      var left = Math.max(0, S.tickUntil - Date.now());
      if (clk) {
        var m = Math.floor(left / 60000), sec = Math.floor((left % 60000) / 1000);
        clk.textContent = m + ':' + (sec < 10 ? '0' : '') + sec;
      }
      if (left <= 0) stopTicker();
    }, 1000);
    speak('교통정보 안내 말씀드립니다. ' + (it.place ? it.place + ' 부근에서 ' : '')
      + (String(it.summary || it.memo || '사고 제보가 접수되었습니다.').replace(/^교통정보 안내 말씀드립니다\.\s*/, ''))
      + ' 지나가는 차량은 속도를 줄이고 안전거리를 확보하시기 바랍니다.');
  }
  function stopTicker() {
    if (S.tickTimer) { clearInterval(S.tickTimer); S.tickTimer = 0; }
    S.tickUntil = 0;
    var tk = $('rkt-tk');
    if (tk) { tk.classList.remove('on'); tk.hidden = true; }
  }

  /* ── 관리자 [내리기] ───────────────────────────────────────────────── */
  function holdLive() {
    if (!isAdmin()) return false;
    var it = S.curItem || null;
    var id = it && it.id && String(it.id).indexOf('urg-') !== 0 ? it.id : '';
    if (!id) { finishPreempt('hold'); stopTicker(); return true; }
    try {
      fetch(RK + '/api/report/hold', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: adminKey(), id: id, hold: 1 })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          try { if (typeof window.setToast === 'function') window.setToast(j && j.ok ? '이 속보를 내렸습니다. 다시 자동 재생하지 않습니다.' : '내리지 못했습니다. 관리자 키를 확인해 주세요.'); } catch (e0) {}
        })['catch'](function () {});
    } catch (e) {}
    finishPreempt('hold');
    stopTicker();
    return true;
  }

  /* ── 밖에 내주는 손잡이 ────────────────────────────────────────────── */
  window.rkTV611 = {
    open: open, close: close, play: play, big: setBig, stepMedia: stepMedia, step: step,
    chfold: setFold, playNow: resumeVideo, releaseAutoMute: releaseAutoMute, syncPlayBtn: syncPlayBtn,
    shrink: function () { return S.big ? setBig(false) : false; },
    state: function () {
      return {
        open: S.open, big: S.big, ch: S.ch, preempting: S.preempting, chfold: !!S.chfold,
        tickLeft: S.tickUntil ? Math.max(0, Math.round((S.tickUntil - Date.now()) / 1000)) : 0,
        ticker: !!($('rkt-tk') && !$('rkt-tk').hidden),
        now: ($('rkt-now') || {}).textContent || '',
        promoN: (S.promoList || []).length,
        movieN: (S.ytList || []).length, movieIx: S.ytIx, promoIx: S.promoIx,
        home: !!(S.open && S.ch === 'promo' && gateOpen() && !isWideGate()),
        autoMute: !!S.autoMute,
        playBtn: !!($('rkt-play') && !$('rkt-play').hidden),
        videoPaused: (function () { var vv = $('rkt-v'); return vv ? !!vv.paused : null; })(),
        videoMuted: (function () { var vv = $('rkt-v'); return vv ? !!vv.muted : null; })()
      };
    },
    preempt: preempt, finish: finishPreempt, tick: startTicker, stopTicker: stopTicker,
    board: function () { return S.board; }
  };

  /* ── 대문이 떠 있는 동안 1순위 감시(브리핑 확인 뒤부터) ───────────────── */
  function watchGate() {
    var g = gate();
    if (!g) {
      if (S.bootTries++ < 80) setTimeout(watchGate, 150);
      return;
    }
    if (g.__rktObs) return;
    g.__rktObs = 1;
    /* v680 — 폰 대문은 들어오자마자(브리핑이 있으면 끝난 뒤) 홍보영상을 TV 판으로 재생 */
    if (!S.autoTimer) S.autoTimer = setInterval(function () {
      autoPromoCheck();
      syncPlayBtn();
      /* 채널이 바뀐 직후(2.5초 안) 레이아웃·고정탭 [유튜브]까지 자리를 잡으면 그 채널 칩이
         가려짐 없이 보이게 몇 번 더 맞춘다 — 그 뒤에는 사용자가 줄을 밀어 보는 대로 둔다 */
      try {
        if (S.open && S.chChangedAt && (Date.now() - S.chChangedAt) < 2500 && (S.chipFixes | 0) < 6) {
          var chs2 = $('rkt-chs');
          var ob = chs2 && chs2.querySelector('.rkt-ch.on');
          if (ob) {
            var r = ob.getBoundingClientRect(), cr = chs2.getBoundingClientRect();
            var ytb = chs2.querySelector('.rkt-ch[data-ch="yt"]');
            var yr = ytb ? ytb.getBoundingClientRect() : null;
            var hidden = r.left < cr.left + 2 || r.right > cr.right - 2 ||
              (yr && yr.width > 0 && ytb !== ob && r.right > yr.left - 2);
            if (hidden && Date.now() - (S.lastChipFix || 0) > 420) {
              S.lastChipFix = Date.now(); S.chipFixes = (S.chipFixes | 0) + 1;
              keepChip(ob);
            }
          }
        }
      } catch (eCS) {}
    }, 500);
    try {
      new MutationObserver(function () {
        /* v724 — 채널이 «미니 떠있는 창(PIP)»에 담겨 있으면 대문이 내려가도 끄지 않는다
           (다른 메뉴를 전체화면으로 쓰는 동안 창에서 계속 보여야 한다) */
        if (g.hidden) {
          stopPoll();
          if (S.open && !(typeof window.rkPipOn === 'function' && window.rkPipOn())) close();
          stopTicker();
        }
        else {
          build();
          setTimeout(function () { try { autoPromoCheck(); } catch (eA0) {} }, 90);
          setTimeout(function () {
            if (!gateOpen() || briefOn()) return;
            if (!S.pollTimer) startPoll();
            try { autoPromoCheck(); } catch (eA1) {}
          }, 2600);   /* 브리핑(약 2.4초 뒤 시작)과 겹치지 않게 */
        }
      }).observe(g, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
    if (!g.hidden) setTimeout(function () { build(); if (!briefOn()) startPoll(); try { autoPromoCheck(); } catch (eA2) {} }, 1200);
    setTimeout(function () { try { autoPromoCheck(); } catch (eA3) {} }, 700);
  }
  guardGateVideo();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(watchGate, 0); });
  else setTimeout(watchGate, 0);
})();
