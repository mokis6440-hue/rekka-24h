/* ── assets/rk-audiolock-v702.js ── */
/* ═══════════════════════════════════════════════════════════════════════════
   v702 「대문 홍보영상 음성 이중겹침 제거」 — 전역 단일 재생 잠금
   사장님 제보 #104364: "지금홍보 영상건 음성이 이중으로 겹침"

   왜 생겼나
     · v680 부터 폰 대문의 홍보영상 채널은 TV 판(#rk-tv611 → <video id="rkt-v">)이 맡는다.
       그런데 옛 대문 영상(#gt-vid)은 화면에서만 숨겨 두고(display:none) DOM 에는 그대로 남아,
       브리핑이 끝나거나 유튜브 판을 닫거나 첫 터치가 들어올 때마다 소리를 켜고 다시 재생됐다.
       → 같은 홍보영상이 «보이는 rkt-v»와 «숨은 gt-vid» 두 곳에서 서로 다른 지점으로 흘러
         나레이션이 두 겹으로 들렸다(음성 이중겹침).

   이 잠금이 하는 일
     ① TV 판이 홍보영상 채널을 맡는 동안 gt-vid 는 재생·소리 모두 금지(play·volumechange 즉시 되돌림).
     ② 화면 안 모든 <video>/<audio> 를 감시해, «소리가 나는» 요소는 언제나 1개만 남긴다.
        (play·playing·volumechange + 0.5초 안전 점검. 무음 장식 영상은 그대로 둔다 — 움직임 유지)
     ③ 어느 길로 소리가 켜지든 나머지는 즉시 pause() + muted=true.
   이모지 금지 규칙 — 그림문자 대신 SVG 를 쓴다.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkAudioLock702) return;
  window.__rkAudioLock702 = 1;

  var L = { owner: null, at: 0, kills: [], sweeps: 0, maxAudible: 0 };
  var SEEN = [];   /* play() 가 불린 모든 미디어(화면 밖 <audio> 포함) */

  function q(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function isMedia(n) { return !!(n && n.nodeType === 1 && (n.tagName === 'VIDEO' || n.tagName === 'AUDIO')); }
  function audible(n) {
    try { return isMedia(n) && !n.paused && !n.muted && n.volume > 0; } catch (e) { return false; }
  }
  function allMedia() {
    var out = [];
    try { out = [].slice.call(document.querySelectorAll('video,audio')); } catch (e) { out = []; }
    /* 화면에 붙지 않은 채 만든 <audio>(대화방 음악 등)도 놓치지 않는다 */
    for (var i = 0; i < SEEN.length; i++) { if (out.indexOf(SEEN[i]) < 0) out.push(SEEN[i]); }
    return out;
  }
  function name(n) { return (n && (n.id || n.tagName)) || '?'; }

  /* TV 판(#rk-tv611)이 지금 홍보영상(또는 광고영상) 채널을 맡고 있는가 */
  function tvOwnsPromo() {
    try {
      var box = q('rk-tv611');
      if (!box || box.hidden || !box.classList.contains('on')) return false;
      if (window.rkTV611 && window.rkTV611.state) {
        var st = window.rkTV611.state();
        if (st && st.open) return st.ch === 'promo' || st.ch === 'ad';
      }
      /* 상태 손잡이가 아직 없을 때(첫 부팅 몇백 ms)는 화면만 보고 판단한다 */
      var v = q('rkt-v');
      return !!(v && !v.hidden && v.currentSrc);
    } catch (e) { return false; }
  }
  window.rkTvOwnsPromo = tvOwnsPromo;

  /* 이 요소는 «소리를 내면 안 되는» 자리인가 — TV 판이 홍보영상을 맡는 동안의 옛 대문 영상 */
  function denied(n) {
    if (!n || !n.id) return false;
    if (n.id === 'gt-vid') return tvOwnsPromo();
    return false;
  }

  function hush(n) {
    try { n.pause(); } catch (e0) {}
    try { n.muted = true; } catch (e1) {}
  }
  function park(n) {                       /* 숨은 대문 영상은 소리만이 아니라 «재생 자체»를 멈춘다 */
    hush(n);
    try { if (n.currentTime > 0.05) n.currentTime = 0; } catch (e2) {}
  }
  window.rkAudioPark = park;

  function note(keep, kill, why) {
    L.kills.push({ at: Date.now(), keep: name(keep), kill: name(kill), why: why || '' });
    if (L.kills.length > 60) L.kills.shift();
  }

  /* 하나만 남긴다 — 지금 소리를 내는 «다른» 요소를 즉시 멈추고 음소거 */
  function claim(el, why) {
    if (!isMedia(el) || !audible(el)) return false;
    if (denied(el)) { park(el); return false; }
    var list = allMedia(), i, o, muted = 0;
    for (i = 0; i < list.length; i++) {
      o = list[i];
      if (o === el || !audible(o)) continue;
      hush(o); muted++;
      note(el, o, why || 'play');
    }
    try { el.__rkAudAt = Date.now(); } catch (e2) {}
    L.owner = el; L.at = Date.now();
    /* v702 — 새 소리가 시작되면 유튜브 판·대문 방송·TTS 를 비켜 준다 */
    try { if (window.rkAudioSolo && window.rkAudioSolo.onMediaClaim) window.rkAudioSolo.onMediaClaim(el, why); } catch (e3) {}
    return muted > 0;
  }

  /* 0.5초 안전 점검 — 이벤트를 놓친 경우(다른 스크립트가 muted 만 바꾸는 등)에도 1개로 되돌린다 */
  function sweep() {
    L.sweeps++;
    var list = allMedia(), i, au = [];
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      /* TV 판이 홍보영상을 맡는 동안 옛 대문 영상은 멈춰 둔다(무음으로도 계속 돌지 않게) */
      if (e.id === 'gt-vid' && tvOwnsPromo()) { if (!e.paused || !e.muted) park(e); continue; }
      /* 대화방이 떠 있는 동안 대문 방송은 멈추고 음소거 */
      if (roomOn() && (e.id === 'rkt-v' || e.id === 'rkt-emg-v' || e.id === 'gt-vid')) {
        if (!e.paused || !e.muted) { hush(e); }
        continue;
      }
      if (audible(e)) au.push(e);
    }
    if (au.length > L.maxAudible) L.maxAudible = au.length;
    if (au.length < 2) { if (au.length === 1) L.owner = au[0]; return; }
    /* 가장 최근에 소리를 낸 하나만 남긴다 */
    au.sort(function (a, b) { return (b.__rkAudAt || 0) - (a.__rkAudAt || 0); });
    var keep = au[0];
    for (i = 1; i < au.length; i++) { hush(au[i]); note(keep, au[i], 'sweep'); }
    L.owner = keep;
  }
  window.rkAudioSweep = sweep;

  function onEv(ev) {
    var t = ev && ev.target;
    if (!isMedia(t)) return;
    if (denied(t)) { park(t); return; }
    /* 대화방이 떠 있는 동안 대문 방송은 계속 조용히(다른 모듈이 소리를 다시 풀어도 되돌린다) */
    if (t.id === 'rkt-v' || t.id === 'gt-vid' || t.id === 'rkt-emg-v') {
      if (roomOn() && !t.paused) { hush(t); return; }
    }
    if (audible(t)) claim(t, ev.type);
  }
  function roomOn() {
    try { var v = q('rk-vs'); return !!(v && !v.hidden && v.classList.contains('on')); } catch (e) { return false; }
  }
  window.rkRoomOn = roomOn;

  /* 화면 밖에서 만든 <audio> 까지 잡게 — play() 를 한 번 거친 요소는 직접 듣는다 */
  function track(el) {
    if (!isMedia(el) || el.__rkTracked) return;
    el.__rkTracked = 1;
    SEEN.push(el);
    if (SEEN.length > 80) SEEN.shift();
    try { el.addEventListener('play', function () { onEv({ target: el, type: 'play' }); }); } catch (e0) {}
    try { el.addEventListener('playing', function () { onEv({ target: el, type: 'playing' }); }); } catch (e1) {}
    try { el.addEventListener('volumechange', function () { onEv({ target: el, type: 'volumechange' }); }); } catch (e2) {}
  }
  window.rkAudioTrack = track;
  try {
    var _play = window.HTMLMediaElement && HTMLMediaElement.prototype && HTMLMediaElement.prototype.play;
    if (typeof _play === 'function' && !_play.__rk702) {
      var _wrap = function () {
        var el = this;
        try { track(el); } catch (e0) {}
        var r = _play.apply(el, arguments);
        try {
          setTimeout(function () {
            try { if (denied(el)) park(el); else if (audible(el)) claim(el, 'play'); } catch (e1) {}
          }, 0);
        } catch (e2) {}
        return r;
      };
      _wrap.__rk702 = 1;
      HTMLMediaElement.prototype.play = _wrap;
    }
  } catch (e5) {}

  try {
    document.addEventListener('play', onEv, true);
    document.addEventListener('playing', onEv, true);
    document.addEventListener('volumechange', onEv, true);
  } catch (e3) {}
  try { setInterval(sweep, 500); } catch (e4) {}
  window.rkAudioLock = {
    state: function () {
      var list = allMedia(), au = [], i;
      for (i = 0; i < list.length; i++) if (audible(list[i])) au.push(name(list[i]));
      return { audible: au, owner: name(L.owner), maxAudible: L.maxAudible, sweeps: L.sweeps, kills: L.kills.slice(-10) };
    },
    claim: claim, sweep: sweep, park: park, tvOwnsPromo: tvOwnsPromo, all: function () { return allMedia(); }
  };
})();

/* ── assets/rk-audiosolo-v702.js ── */
/* ═══════════════════════════════════════════════════════════════════════════
   v702 「소리는 언제나 하나」 — 유튜브 iframe · 대화방(#rk-vs) · TTS · 실시간 음성까지
   사장님 추가 제보 #104620: "렉키한테 이선희 소녀의기도 노래틀어줘 했는데 음성이 지금과 이전음성 두개가 나옮"
   사장님 추가 제보 #104631: "처음 기본세팅 ai와 겹침"

   왜 생겼나
     · 대화방에서 노래를 부탁하면 방 안 유튜브 판(#vs-tv-youtube → #vt-yt-play)에 <iframe> 이 새로 뜨는데,
       그 순간 대문 TV 판(#rkt-v)과 이전에 열어 둔 유튜브 판(#rkt-fr·#rktx-frame·#rkyo-frame)이
       그대로 재생되고 있었다 → «지금 곡»과 «이전 소리»가 두 겹.
     · 기본 목소리(Web Speech TTS)와 실시간 레키 음성(#rk-rt-audio)이 서로 비켜 주지 않았다.
     · 대화방을 껐다 켜거나 대문↔대화방을 오갈 때 옛 RTCPeerConnection·remoteAudio 가 남으면 AI 목소리가 2겹.

   이 잠금이 하는 일
     ① 페이지의 모든 YouTube <iframe>(youtube.com/embed·youtube-nocookie.com/embed)을 감시 —
        새 영상이 뜨면 대문/TV 영상은 즉시 pause+muted, «다른» 유튜브 iframe 은 src='about:blank' 로 종료.
     ② 대화방(#rk-vs)이 열리면 대문 홍보영상(TV 판)부터 멈춤. 대화방이 닫히면 방 안 유튜브·라디오를 끊고 대문으로 넘김.
     ③ TTS(speechSynthesis)는 새로 말할 때 이전 발화를 먼저 취소 — 목소리 두 개 금지. 실시간 음성이 켜져 있으면 TTS 는 양보.
     ④ RTCPeerConnection 은 새 연결을 만들기 전에 이전 연결·트랙·remoteAudio(srcObject)를 100% 정리.
   이모지 금지 규칙 — 그림문자 대신 SVG 를 쓴다.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkAudioSolo702) return;
  window.__rkAudioSolo702 = 1;

  var LK = window.rkAudioLock || {};
  var L = { frames: [], blanked: 0, pcs: [], speech: 0, last: '', kills: [] };

  function q(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function isMedia(n) { return !!(n && n.nodeType === 1 && (n.tagName === 'VIDEO' || n.tagName === 'AUDIO')); }
  function audible(n) { try { return isMedia(n) && !n.paused && !n.muted && n.volume > 0; } catch (e) { return false; } }
  function allMedia() {
    try { if (window.rkAudioLock && window.rkAudioLock.all) return window.rkAudioLock.all(); } catch (e) {}
    try { return [].slice.call(document.querySelectorAll('video,audio')); } catch (e) { return []; }
  }
  function name(n) { return (n && (n.id || n.tagName)) || '-'; }
  function log(what) { L.kills.push({ at: Date.now(), what: String(what || '') }); if (L.kills.length > 80) L.kills.shift(); }

  function hush(n) { try { n.pause(); } catch (e0) {} try { n.muted = true; } catch (e1) {} }

  /* ── ① 유튜브 iframe ────────────────────────────────────────────────── */
  function isYtFrame(f) {
    if (!f || f.nodeType !== 1 || f.tagName !== 'IFRAME') return false;
    var s = '';
    try { s = String(f.getAttribute('src') || ''); } catch (e) { s = ''; }
    if (!s) { try { s = String(f.src || ''); } catch (e2) { s = ''; } }
    if (!s || /^about:blank/i.test(s)) s = String(f.__rkOldSrc || '');   /* 꺼 둔 판도 계속 세어 둔다 */
    return /youtube(-nocookie)?\.com\/embed|youtube\.com\/embed\/|youtu\.be\//i.test(s);
  }
  function frameLive(f) {
    try {
      if (!f || f.__rkBlanked) return false;
      if (f.hidden) return false;
      var r = f.getBoundingClientRect();
      if (r.width < 40 || r.height < 30) return false;
      var c = getComputedStyle(f);
      return c.display !== 'none' && c.visibility !== 'hidden';
    } catch (e) { return false; }
  }
  function ytFrames() {
    var out = [];
    try { [].slice.call(document.querySelectorAll('iframe')).forEach(function (f) { if (isYtFrame(f)) out.push(f); }); } catch (e) {}
    return out;
  }
  function regionOf(n) {
    try {
      if (!n || !n.closest) return '';
      if (n.closest('#rk-vs')) return 'room';
      if (n.closest('#rkyo')) return 'ytmon';
      if (n.closest('#rk-tv611') || n.closest('#gt-scr') || n.closest('#gt-stage') || n.closest('#gt-pages')) return 'gate';
      if (n.closest('#rk-cctv')) return 'cctv';
      if (n.closest('#rk-tv') || n.closest('.tv-frame')) return 'tv';
    } catch (e) {}
    return 'other';
  }

  function blankFrame(f, why) {
    if (!f || f.__rkBlanked) return;
    f.__rkBlanked = 1; L.blanked++;
    try { f.__rkOldSrc = f.getAttribute('src') || ''; } catch (e0) {}
    try { f.removeAttribute('src'); } catch (e1) {}
    try { f.src = 'about:blank'; } catch (e2) {}
    log('iframe 끔(' + (why || '') + '):' + String((f.id || f.className || 'iframe')).slice(0, 24));
  }
  /* 대문/TV 의 홍보·방송 영상은 «재생 자체»를 멈춘다(무음이어도 멈춘다 — 돌아왔을 때 두 겹이 되지 않게) */
  function parkOnAir() {
    ['rkt-v', 'gt-vid', 'rkt-emg-v'].forEach(function (id) {
      var v = q(id); if (!v) return;
      try { v.pause(); } catch (e0) {}
      try { v.muted = true; } catch (e1) {}
    });
    if (LK.park) { try { LK.park(q('gt-vid')); } catch (e2) {} }
  }
  /* 새 소리(유튜브 한 개)만 살리고 나머지를 전부 세운다 */
  function soloFrame(frame, why) {
    if (!frame || frame.__rkSolo === (L.last + '#')) return;
    L.last = name(frame) + '@' + Date.now();
    frame.__rkSolo = L.last;
    /* 같은 판(대화방/유튜브 모니터) 안의 다른 아이프레임만 살리고, 나머지는 끈다 */
    var reg = regionOf(frame);
    ytFrames().forEach(function (f) {
      if (f === frame) return;
      if (regionOf(f) === reg && reg !== 'gate') return;   /* 같은 판의 분할 화면은 그대로 */
      blankFrame(f, why || 'solo');
    });
    /* 소리 있는 <video>/<audio> 는 이 판 밖에 있으면 즉시 정지 */
    allMedia().forEach(function (m) {
      if (!audible(m)) return;
      if (regionOf(m) === reg) return;
      hush(m); log('영상 끔(' + (why || 'solo') + '):' + name(m));
    });
    parkOnAir();
    speechStop('youtube');
    log('유튜브 하나만 재생:' + name(frame) + ' / ' + reg);
  }

  /* ── ② 대화방(#rk-vs) 열기/닫기 ────────────────────────────────────── */
  function roomOpen() {
    parkOnAir();
    /* 대화방 밖의 유튜브 판은 전부 종료 — 방 안에서 트는 곡/영상만 소리를 낸다 */
    ytFrames().forEach(function (f) { if (regionOf(f) !== 'room') blankFrame(f, 'room-open'); });
    allMedia().forEach(function (m) {
      if (!audible(m)) return;
      if (regionOf(m) === 'room') return;
      hush(m); log('방 열림 — 영상 끔:' + name(m));
    });
    log('대화방 열림 — 대문 소리 비켜 줌');
  }
  function roomClosed() {
    /* 방 안 유튜브 판·라디오를 끊고, 남은 소리는 대문이 이어받는다 */
    ytFrames().forEach(function (f) { if (regionOf(f) === 'room') blankFrame(f, 'room-close'); });
    allMedia().forEach(function (m) {
      if (regionOf(m) !== 'room') return;
      hush(m); log('방 닫힘 — 방 안 소리 끔:' + name(m));
    });
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e0) {}
    log('대화방 닫힘 — 방 안 소리 정리');
    try { if (window.rkGatePromoRestore) window.rkGatePromoRestore(); } catch (e1) {}
    try { if (window.rkTVResume) window.rkTVResume(); else if (window.rkGateAutoPromo) window.rkGateAutoPromo(); } catch (e2) {}
    /* 방이 완전히 닫힌 뒤(애니메이션) 한 번 더 — 그 사이의 잠금 점검이 소리를 되돌려 놓을 수 있다 */
    setTimeout(function () {
      try { if (roomOn()) return; } catch (e) {}
      try { if (window.rkGatePromoRestore) window.rkGatePromoRestore(); } catch (e3) {}
      try { if (window.rkTVResume) window.rkTVResume(); } catch (e4) {}
    }, 600);
  }
  /* <video>/<audio> 가 새로 소리를 내면: 유튜브 판·대문 방송을 비켜 주고 TTS 도 멈춤
     · 대문/TV·유튜브 모니터·대화방 판에서 난 소리 → 다른 판은 끈다
     · 화면 밖 레키 음성(#rk-rt-audio)·모르는 오디오 → 유튜브 판은 그대로 둔다(듣던 노래가 갑자기 사라지면 더 놀란다) */
  function onMediaClaim(el, why) {
    var reg = regionOf(el);
    if (reg === 'gate' || reg === 'tv' || reg === 'ytmon' || reg === 'room') {
      ytFrames().forEach(function (f) { if (regionOf(f) !== reg) blankFrame(f, 'media'); });
    }
    if (reg === 'room' || reg === 'other') parkOnAir();
    speechStop('media');
  }
  function watchRoom() {
    var v = q('rk-vs');
    if (!v) { setTimeout(watchRoom, 400); return; }
    var was = !v.hidden;
    try {
      new MutationObserver(function () {
        var on = !v.hidden;
        if (on && !was) roomOpen();
        else if (!on && was) roomClosed();
        was = on;
      }).observe(v, { attributes: true, attributeFilter: ['hidden', 'class'] });
    } catch (e) {}
    if (was) roomOpen();
  }

  /* ── ③ TTS ↔ 실시간 음성 ──────────────────────────────────────────── */
  function rtActive() {
    try { if (window.rkRtActive) return true; } catch (e) {}
    try { var a = q('rk-rt-audio'); if (a && a.srcObject) return true; } catch (e1) {}
    try { var vs = q('rk-vs'); if (vs && vs.classList.contains('rk-rt-on')) return true; } catch (e2) {}
    return false;
  }
  function speechStop(why) {
    try { if (window.speechSynthesis) { window.speechSynthesis.cancel(); L.speech++; } } catch (e) {}
    log('TTS 정지(' + (why || '') + ')');
  }
  function watchSpeech() {
    var ss = window.speechSynthesis;
    if (!ss || ss.__rk702) return;
    ss.__rk702 = 1;
    var orig = ss.speak.bind(ss);
    ss.speak = function (u) {
      /* 실시간 레키 음성이 켜져 있으면 기본 TTS 는 양보한다(AI 목소리 2겹 금지) */
      if (rtActive()) { L.speech++; log('TTS 양보(실시간 음성 중)'); return; }
      /* 이미 «말하는 중» 에 새 발화가 들어오면 이전 것을 끊어 두 목소리가 겹치지 않게 한다.
         (끝난 뒤 들어오는 다음 문장은 그대로 읽는다 — 브리핑 여러 장 읽기가 끊기지 않게) */
      try { if (ss.speaking || ss.pending) { ss.cancel(); log('TTS 겹침 — 이전 발화 취소'); } } catch (e0) {}
      L.speech++;
      try { return orig(u); } catch (e1) { return undefined; }
    };
  }

  /* ── ④ RTCPeerConnection 하나만 ─────────────────────────────────────── */
  function stopRemoteAudio(keep) {
    allMedia().forEach(function (m) {
      if (m === keep) return;
      try { if (m.srcObject) { m.pause(); m.srcObject = null; log('remoteAudio 정리:' + name(m)); } } catch (e) {}
    });
  }
  function closeOtherPcs() {
    var list = L.pcs.slice();
    L.pcs = [];
    list.forEach(function (pc) {
      try { if (pc.__rkClosed) return; } catch (e) {}
      try { pc.__rkClosed = 1; } catch (e1) {}
      try { if (pc.getSenders) pc.getSenders().forEach(function (s) { try { if (s && s.track) s.track.stop(); } catch (e2) {} }); } catch (e3) {}
      try { if (pc.close) pc.close(); } catch (e4) {}
      log('옛 RTCPeerConnection 닫음');
    });
    stopRemoteAudio(null);
  }
  function watchPC() {
    ['RTCPeerConnection', 'webkitRTCPeerConnection'].forEach(function (k) {
      var C = window[k];
      if (typeof C !== 'function' || C.__rk702) return;
      var W = function (cfg) {
        closeOtherPcs();
        var pc = new C(cfg);
        L.pcs.push(pc);
        try {
          pc.addEventListener('connectionstatechange', function () {
            var st = pc.connectionState;
            if (st === 'closed' || st === 'failed' || st === 'disconnected') {
              L.pcs = L.pcs.filter(function (x) { return x !== pc; });
              if (st === 'closed') stopRemoteAudio(null);
            }
          });
        } catch (e) {}
        return pc;
      };
      try { W.prototype = C.prototype; } catch (e0) {}
      try { Object.keys(C).forEach(function (kk) { try { W[kk] = C[kk]; } catch (e1) {} }); } catch (e2) {}
      W.__rk702 = 1;
      try { window[k] = W; } catch (e3) {}
    });
  }

  /* ── ⑤ 감시 시작 ────────────────────────────────────────────────────── */
  function scanFrames() {
    ytFrames().forEach(function (f) {
      if (!frameLive(f)) return;
      var src = '';
      try { src = String(f.getAttribute('src') || f.src || ''); } catch (e) { src = ''; }
      if (!/autoplay=1/i.test(src)) return;   /* 자동재생으로 뜬 것만 «지금 소리»로 본다 */
      if (f.__rkSolo) return;
      soloFrame(f, 'scan');
    });
  }
  function watchFrames() {
    try {
      new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === 'attributes') {
            var t = m.target;
            /* 새로 «유튜브 주소» 로 다시 살아난 판만 다시 감시한다(우리가 꺼 둔 about:blank 는 그대로) */
            if (isYtFrame(t)) {
              try { var cur = String(t.getAttribute('src') || ''); if (/youtube/i.test(cur)) t.__rkBlanked = 0; } catch (eC) {}
            }
            scanFrames();
            continue;
          }
          var add = m.addedNodes || [];
          for (var j = 0; j < add.length; j++) {
            var n = add[j];
            if (!n || n.nodeType !== 1) continue;
            if (isYtFrame(n)) { n.__rkBlanked = 0; }
          }
          scanFrames();
        }
      }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'hidden', 'class'] });
    } catch (e) {}
  }
  /* 유튜브 플레이어가 «재생 중» 이라고 알려 오면 그 판이 주인 */
  function watchYtMsg() {
    try {
      window.addEventListener('message', function (ev) {
        var o = String((ev && ev.origin) || '');
        if (o.indexOf('youtube') < 0) return;
        var d = null;
        try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
        var playing = false;
        try {
          if (d && d.event === 'onStateChange' && d.info === 1) playing = true;
          if (d && d.event === 'infoDelivery' && d.info && d.info.playerState === 1) playing = true;
        } catch (e2) {}
        if (!playing) return;
        var f = null;
        try { f = [].slice.call(document.querySelectorAll('iframe')).filter(function (x) { return x.contentWindow === ev.source; })[0] || null; } catch (e3) {}
        if (f) soloFrame(f, 'playing');
      }, false);
    } catch (e) {}
  }

  try { watchSpeech(); } catch (e0) {}
  try { watchPC(); } catch (e1) {}
  try { watchFrames(); } catch (e2) {}
  try { watchYtMsg(); } catch (e3) {}
  try { watchRoom(); } catch (e4) {}
  try { setInterval(function () { try { scanFrames(); } catch (e) {} }, 900); } catch (e5) {}
  /* 다른 모듈이 소리를 켤 때 같이 부를 수 있는 손잡이 */
  window.rkAudioSolo = {
    frame: soloFrame, roomOpen: roomOpen, roomClosed: roomClosed, onMediaClaim: onMediaClaim,
    parkOnAir: parkOnAir, speechStop: speechStop, closePc: closeOtherPcs,
    state: function () {
      var f = ytFrames().map(function (x) { return { id: name(x), region: regionOf(x), live: frameLive(x), blanked: !!x.__rkBlanked }; });
      return { frames: f, blanked: L.blanked, tts: L.speech, pcs: L.pcs.length, log: L.kills.slice(-8) };
    }
  };
})();

/* ── assets/gate-v604.js ── */
/* ═══════════════════════════════════════════════════════════════════════════
   렉카연대 24시 — v604 「신세계 대문」 스크립트
   · index.html 을 고치지 않고 스스로 대문 화면을 만들어 넣는다(assets/gate-v604.css 함께).
   · 상단 3D 레키 무대(김·낮밤·비눈·인사·간지럼), 중단 20채널 TV(5장 × 4칸) 스와이프,
     하단 네온 음성 파장 + 시그니처 3버튼.
   · rkDispatchBus — 말·글로 물은 결과를 관련 채널들에 동시에 채워 나열한다.
     (5장 × 4칸 = 20슬롯. PC 상황실 5×4 월로 그대로 확장되는 구조)
   이모지 금지 규칙(scripts/check_ui_rules.py) — 그림문자 대신 SVG 를 쓴다.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkGate604) return;
  window.__rkGate604 = 1;

  var DATA = (function () { try { return document.body.dataset || {}; } catch (e) { return {}; } })();

  /* ── 작은 도우미 ───────────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function won0(n) { return (Math.round(Number(n) || 0)).toLocaleString('ko-KR'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function call(fn) {
    try {
      if (typeof fn === 'function') { fn(); return true; }
    } catch (e) { try { console.warn('[gate604]', e && e.message); } catch (e2) {} }
    return false;
  }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, String(v));
    } catch (e) {}
    return null;
  }
  var SVG = {
    speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.3h3.1L12 5.4v13.2L7.1 14.7H4z" fill="currentColor" fill-opacity=".18"/><path d="M15.6 8.6a4.7 4.7 0 0 1 0 6.8"/><path d="M18.2 6a8.2 8.2 0 0 1 0 12"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.3h3.1L12 5.4v13.2L7.1 14.7H4z" fill="currentColor" fill-opacity=".18"/><path d="M16 9.6l4.4 4.8M20.4 9.6 16 14.4"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.6 3.5h2.6l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6v2.6c0 1-.8 1.9-1.9 1.8C10.4 18.6 5.4 13.6 4.8 5.4c-.1-1 .8-1.9 1.8-1.9Z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.2" y="3.2" width="7.6" height="7.6" rx="2"/><rect x="13.2" y="3.2" width="7.6" height="7.6" rx="2"/><rect x="3.2" y="13.2" width="7.6" height="7.6" rx="2"/><rect x="13.2" y="13.2" width="7.6" height="7.6" rx="2"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.6 5.4 3.8 12l5.8 6.6"/><path d="M3.9 12h15.4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.6" width="6" height="11" rx="3"/><path d="M5.4 11.4v1.2a6.6 6.6 0 0 0 13.2 0v-1.2M12 19.2v2.2"/></svg>',
    tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.6 3.5h2.6l1.6 4-2 1.3a11 11 0 0 0 5.4 5.4l1.3-2 4 1.6v2.6c0 1-.8 1.9-1.9 1.8C10.4 18.6 5.4 13.6 4.8 5.4c-.1-1 .8-1.9 1.8-1.9Z"/></svg>'
  };

  /* ══ ① 채널 레지스트리 — 20슬롯(5장 × 4칸) ═══════════════════════════════
     key      : rkDispatchBus 가 결과값을 채우는 이름
     app      : 앱의 TV 채널 이름(rkTvOpen) 또는 직접 실행 함수
     vid      : 칸 안에서 흐르는 짧은 영상(없으면 정지 그림)
     ═══════════════════════════════════════════════════════════════════════ */
  function runApp(app, opts) {
    return function () {
      if (call(function () { window.rkTvOpen(app, opts || {}); })) return;
      call(function () { window.rkVsOpen && window.rkVsOpen(); });
    };
  }
  /* ══ 1번 [고속도로 CCTV] — 앱 첫 화면이 아니라 '진짜 CCTV 화면'을 바로 열다 ══
     v605까지는 runApp('cctv') 라서 앱(레키 AI) 첫 화면으로 들어가 버렸다.
     이제 국토부 ITS 실시간 CCTV 창(rkCctvOpen)을 곧바로 열고, 그것이 없을 때만 TV 채널로 물러난다. */
  function runCctv() {
    if (call(function () { window.rkCctvOpen({}); })) return true;
    if (call(function () { window.rkTvOpen('cctv'); })) return true;
    return call(function () { window.rkVsOpen && window.rkVsOpen(); });
  }

  function runFn(name, arg) {
    return function () {
      var f = window[name];
      if (typeof f === 'function') return call(function () { arg === undefined ? f() : f(arg); });
      /* window 에 없으면 onclick 문자열 경로로 임시 노출해 실행한다 */
      return call(function () {
        var fn = new Function('return typeof ' + name + "==='function'?function(a){" + name + "(a)}:null")();
        if (fn) { arg === undefined ? fn() : fn(arg); return; }
        var el = document.querySelector('[onclick*="' + name + '"]');
        if (el) el.click();
        else window[name] && window[name]();
      });
    };
  }

  var REG = [
    /* guide-videos 01~20 — 20개 메뉴 1:1(사장님 확정 목록), 영상·포스터도 같은 번호 */
    /* v617 — 01 고속도로 CCTV 는 통합 2분할이 아니라 전용 4분할 CCTV 창(#cctv-sheet · rkCctvOpen)으로 연다 */
    { k: 'cctv',   no: 1,  ttl: '고속도로 CCTV',      sub: '실시간 도로 4분할',        vid: '01.mp4', run: runCctv },
    { k: 'fee',    no: 2,  ttl: '표준요금 계산',       sub: '국토부 요금표 자동',       vid: '02.mp4', run: runApp('doc', { tab: 'calc' }) },
    { k: 'cam',    no: 3,  ttl: 'AI 카메라 판독',      sub: '찍으면 바로 분석',         vid: '03.mp4', run: function () { if (!call(function () { window.rkCamOpen('photo'); })) call(function () { window.rkTvOpen('cam'); }); } },
    { k: 'talk',   no: 4,  ttl: '레키 상담',           sub: '말로 바로 연결',           vid: '04.mp4', run: function () { if (!call(function () { window.rkVsOpen(); })) call(function () { openVoice(); }); } },
    { k: 'carreg', no: 5,  ttl: '내 차 등록',          sub: '번호판·차종 저장',         vid: '05.mp4', run: function () { if (!call(function () { runFn('openCustReg')(); })) call(function () { window.openPartnerReg(); }); } },
    { k: 'carinfo', no: 6, ttl: '내 차 정보',          sub: '정비·폐차·보험',           vid: '06.mp4', run: function () { if (!call(function () { window.rkVsOpen(); })) call(function () { openVoice(); }); } },
    { k: 'reg',    no: 7,  ttl: '업체·고객 등록',      sub: '사진 한 장으로 등록',      vid: '07.mp4', run: function () { if (!call(function () { window.openPartnerReg(); })) runFn('openCustReg')(); } },
    { k: 'search', no: 8,  ttl: '업체 검색',           sub: '네이버처럼 등록업체 먼저', vid: '08.mp4', run: function () { if (!call(function () { window.rkNowOpen(); })) call(function () { window.rkTvOpen('naver'); }); } },
    { k: 'erp',    no: 9,  ttl: '법인·물류 ERS',       sub: '물류 관제 연동',           vid: '09.mp4', run: function () { if (!call(function () { window.rkErpOpen(); })) call(function () { window.rkTvOpen('meet'); }); } },
    { k: 'meet',   no: 10, ttl: '물류 관제',           sub: '전국 배차 상황',           vid: '10.mp4', run: runApp('meet') },
    { k: 'grp',    no: 11, ttl: '가족·모임방',         sub: '그룹 채팅 · 위치 공유',    vid: '11.mp4', run: function () { if (!call(function () { window.rkGrpOpen(); })) call(function () { window.rkTvOpen('meet'); }); } },
    { k: 'now',    no: 12, ttl: '실시간 위치',         sub: '3자 위치·CCTV·지역지도',   vid: '12.mp4', run: function () { if (window.rkDuoOpen) return window.rkDuoOpen({ role: 'me' }); if (!call(function () { window.rkNowOpen(); })) call(function () { window.rkTvOpen('map'); }); } },
    { k: 'docs',   no: 13, ttl: '만능 문서·동의서',    sub: '사고·출동 확인서',         vid: '13.mp4', run: function () { if (!call(function () { window.rkDocCenter('check'); })) call(function () { window.rkTvOpen('doc'); }); } },
    { k: 'tax',    no: 14, ttl: '세금계산서',          sub: '사업자등록증 자동 입력',   vid: '14.mp4', run: function () { if (!call(function () { window.rkTaxOpen(null); })) call(function () { window.rkTvOpen('doc'); }); } },
    { k: 'card',   no: 15, ttl: '명함 저장',           sub: '찍어서 연락처로',          vid: '15.mp4', run: function () { if (!call(function () { window.rkCardOpen(); })) call(function () { window.rkTvOpen('doc'); }); } },
    { k: 'search2', no: 16, ttl: '유튜브·네이버 검색', sub: '영상 · 업체 · 정보',       vid: '16.mp4', run: function () { if (!call(function () { window.rkTvOpenYt(); })) call(function () { window.rkTvOpen('youtube'); }); } },
    { k: 'call',   no: 17, ttl: '전화·비상콜',         sub: '1599-4984 원터치',         vid: '17.mp4', run: function () { try { location.href = 'tel:15994984'; } catch (e) {} } },
    { k: 'life',   no: 18, ttl: '생활·기상 정보',      sub: '날씨 · 노면 · 안개',       vid: '18.mp4', run: runApp('wx') },
    { k: 'faq',    no: 19, ttl: '이용안내·FAQ',        sub: '사용법 · 사고제보',        vid: '19.mp4', run: function () { if (!call(function () { window.rkGuideOpenTv(); })) call(function () { window.rkTvOpen('guide'); }); } },
    /* 20번 — 운영 전용(비밀번호 열쇠). 사장님 최종 확정 문구(#93498 · #93498+#93509+#93512):
       큰 제목 '개선·피드백 관리' · 부제 '관리자모드' — '라이드청구·정산'과 '4984'는 완전 삭제 */
    { k: 'bill',   no: 20, ttl: '개선·피드백 관리',    sub: '관리자모드',               vid: '20.mp4', lock: 1, run: gateBillLocked }
  ];
  /* ── 20번 운영 전용 잠금 — 열쇠가 맞아야 운영 화면(라이드청구·정산)이 열린다 ── */
  function adminKeyOk() {
    try { return String(ls('rk_admin_key_v1') || '') === '4984'; } catch (e) { return false; }
  }
  /* ── 20번 [개선·피드백 관리] ─────────────────────────────────────
     v606 — 먼저 누구나 쓰는 '개선·피드백 접수창'이 열린다(앱의 피드백 창 + fleet /api/fb/save).
     그 창 구석의 작은 [관리자 인증] 을 누르고 열쇠를 넣으면 관리자모드가 열린다. */
  function gateBillLocked() {
    if (adminKeyOk()) {
      hide();
      if (!call(function () { window.openAdminSheet && window.openAdminSheet(); window.admTab && window.admTab('sys'); })) {
        if (!call(function () { window.rkTvOpenBill(); })) call(function () { window.rkTvOpen('bill'); });
      }
      return;
    }
    /* 일반 방문자 — 개선·피드백 접수창(대문 위로 띄운다) */
    try { document.body.classList.add('rk-fb-over-gate'); } catch (eO0) {}
    if (call(function () { return window.openFeedback ? window.openFeedback(true) : false; })) {
      try { say('개선할 부분이나 불편한 점을 적어 주세요. 보내기를 누르면 관리자에게 바로 접수됩니다.'); } catch (e0) {}
      return;
    }
    gateLockShow();
  }
  function gateLockShow() {
    /* v609(#95100·#95111) — 고정 박스 대신 화면 가운데 검색창 모양 잠금 팝업(자물쇠 아이콘) */
    if (!adminKeyOk() && typeof window.rkPinAsk === 'function') {
      window.rkPinAsk({
        sub: '비밀번호 4자리를 넣으면 관리자모드가 열립니다',
        onOk: function () {
          try { if (window.closeFeedback) window.closeFeedback(); } catch (e0) {}
          hide();
          if (!call(function () { window.openAdminSheet && window.openAdminSheet(); window.admTab && window.admTab('sys'); })) {
            if (!call(function () { window.rkTvOpenBill(); })) call(function () { window.rkTvOpen('bill'); });
          }
        }
      });
      return;
    }
    var box = $('gt-lock');
    if (!box) return;
    box.hidden = false;
    var pin = $('gt-lock-pin');
    var msg = $('gt-lock-msg');
    if (pin) { try { pin.value = ''; } catch (e0) {} setTimeout(function () { try { pin.focus(); } catch (e1) {} }, 80); }
    if (msg) msg.textContent = '열쇠가 필요한 화면입니다. 관리자모드입니다.';
    try { say('개선 피드백 관리 관리자모드입니다. 열쇠 네 자리를 넣어 주세요.'); } catch (e2) {}
  }
  function gateBillTry() {
    var pin = $('gt-lock-pin'), msg = $('gt-lock-msg');
    var v = String((pin && pin.value) || '').replace(/[^0-9]/g, '');
    if (v === '4984') {
      ls('rk_admin_key_v1', '4984');
      var box = $('gt-lock');
      if (box) box.hidden = true;
      try { toast('열쇠가 확인됐습니다. 관리자모드를 엽니다.'); } catch (e0) {}
      try { if (window.closeFeedback) window.closeFeedback(); } catch (e1) {}
      hide();
      if (!call(function () { window.openAdminSheet && window.openAdminSheet(); window.admTab && window.admTab('sys'); })) {
        if (!call(function () { window.rkTvOpenBill(); })) call(function () { window.rkTvOpen('bill'); });
      }
      return;
    }
    if (msg) msg.textContent = '열쇠가 맞지 않습니다. 다시 넣어 주세요.';
  }
  window.rkGateAdminAsk = gateLockShow;
  function gateBillCancel() {
    var box = $('gt-lock');
    if (box) box.hidden = true;
  }

  var PAGES = [
    { t: '출동·CCTV', em: 'CCTV · 요금 · 카메라 · 상담' },
    { t: '내 차·등록', em: '내 차 등록 · 정보 · 업체 등록' },
    { t: '검색·관제', em: '업체 검색 · ERS · 물류 관제' },
    { t: '모임·위치', em: '모임방 · 실시간 위치' },
    { t: '문서·검색', em: '문서 · 세금계산서 · 명함 · 유튜브 · 전화 · 기상 · FAQ · 운영' }
  ];

  /* ══ ② rkDispatchBus — 주제 → 관련 채널(2~4칸 동시 나열) ══════════════════ */
  var THEMES = {
    fare:     ['route', 'calc', 'consent', 'navi'],
    route:    ['route', 'navi', 'calc'],
    cctv:     ['cctv', 'road', 'traffic', 'wx'],
    traffic:  ['traffic', 'road', 'cctv', 'wx'],
    weather:  ['wx', 'road', 'traffic', 'cctv'],
    music:    ['radio', 'youtube', 'naver'],
    youtube:  ['youtube', 'radio', 'naver'],
    search:   ['naver', 'youtube', 'route'],
    doc:      ['calc', 'consent', 'docs', 'tax'],
    tax:      ['tax', 'docs', 'calc'],
    card:     ['card', 'docs'],
    bill:     ['bill', 'tax', 'docs'],
    meet:     ['meet', 'road', 'traffic'],
    cam:      ['cam', 'calc', 'doc' ],
    now:      ['now', 'route', 'road'],
    talk:     ['talk', 'cctv'],
    drive:    ['road', 'traffic', 'wx', 'radio']
  };
  THEMES.cam = ['cam', 'calc', 'consent'];

  var BUS = (function () {
    var subs = {}, last = {}, vals = {}, phones = [];
    function on(t, fn) { (subs[t] = subs[t] || []).push(fn); return function () { off(t, fn); }; }
    function off(t, fn) {
      var a = subs[t] || [];
      for (var i = 0; i < a.length; i++) if (a[i] === fn) { a.splice(i, 1); break; }
    }
    function emit(t, p) {
      p = p || {};
      last[t] = Object.assign({ at: Date.now() }, last[t] || {}, p);
      var a = (subs[t] || []).slice();
      for (var i = 0; i < a.length; i++) { try { a[i](last[t]); } catch (e) {} }
      try { window.dispatchEvent(new CustomEvent('rkbus:' + t, { detail: last[t] })); } catch (e2) {}
    }
    return {
      version: 'v604', themes: THEMES, channels: REG, last: last, values: vals, phones: phones,
      slots: REG.length, pageCount: PAGES.length,
      on: on, off: off, emit: emit,
      text: function (k, v) { if (k) vals[k] = String(v == null ? '' : v); return vals[k] || ''; },
      phone: function (list) {
        phones.length = 0;
        (list || []).forEach(function (p) { if (p && phones.indexOf(p) < 0) phones.push(p); });
        gatePhoneStrip(phones);
      }
    };
  })();
  window.rkDispatchBus = BUS;

  /* ══ ③ 화면 만들기 ═══════════════════════════════════════════════════════ */
  var G = {
    root: null, wrap: null, scr: null, vid: null, rk: null, rkIdle: null, rkHappy: null,
    snd: null, sndLb: null, eq: [], wave: [], combo: null, comboPage: null, pagesEl: null,
    dots: [], pageIx: 0, sound: false, boot: false, tickling: 0, tiles: {}, phoneBar: null
  };

  function build() {
    var root = el('section');
    root.id = 'rk-gate';
    root.setAttribute('aria-label', '렉카연대 24시 대문 — 레키에게 말로 물어보세요');
    root.hidden = true;

    var wrap = el('div', 'gt-wrap');

    /* ── 머리줄 ── */
    var hd = el('div', 'gt-hd');
    hd.innerHTML =
      '<img class="gt-hd-logo" src="assets/opt/logo-orb-208.webp" width="26" height="26" alt="렉카연대 로고" decoding="async">'
      + '<span class="gt-hd-tx"><b>렉카연대 24시</b><em>전국 긴급출동 24시간</em></span>'
      + '<span class="gt-hd-sp"></span>'
      + '<a class="gt-hd-tel" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">' + SVG.phone + ' 1599-4984</a>'
      + '<button type="button" class="gt-hd-app" id="gt-app" aria-label="앱 전체 화면 열기">앱 전체</button>';
    wrap.appendChild(hd);

    /* ── 본문(무대 + TV) ── */
    var body = el('div', 'gt-body');

    /* ① 무대 */
    var top = el('div', 'gt-top');
    var stage = el('div', 'gt-stage');
    stage.innerHTML =
      '<div class="gt-sky"><span class="gt-sun"></span><span class="gt-moon"></span><span class="gt-stars" id="gt-stars"></span></div>'
      + '<div class="gt-scr" id="gt-scr">'
        /* v615 — 첫 화면이 까맣게 비어 보이지 않게: 홍보영상 대표 장면을 poster 로 먼저 깔고,
           영상 본문은 preload="metadata" 로 가볍게(첫 부팅을 늦추지 않는다) 시작한다. */
        + '<video id="gt-vid" src="assets/rekki-mascot/08_towing_red_car.mp4" '
        + 'poster="assets/opt/rekka-promo-poster-v1-720.webp" muted loop playsinline preload="metadata" '
        + 'aria-label="렉카연대 최신 홍보영상 — 레키가 앱의 모든 기능을 소개합니다(무음 재생)"></video>'
        + '<span class="gt-scr-vig"></span>'
        /* v615 — 모니터 안 채널 줄(사장님: "메뉴 다 어디 갔어?")
           TV·무료영화·유튜브·라디오·홍보영상을 모니터 안쪽 아래에 항상 보이게 둔다(밖으로 나가 아래 안내글을 가리지 않게). */
        /* v617 — 사장님 지시: TV 묶음 대신 개별 채널 8개를 첫 화면 모니터 안 채널 줄에 전부 나열한다.
           한 줄 가로 스크롤(손가락 스와이프) · 톡 누르면 그 채널이 모니터에서 바로 재생된다. */
        + '<div class="gt-chstrip" id="gt-chstrip" role="group" aria-label="모니터 채널 — YTN · 연합뉴스TV · KBS 뉴스 · 무료영화 · 홍보영상 · 광고영상 · 유튜브 · 라디오">'
          + '<button type="button" class="gt-chb" data-ch="ytn"><i></i>YTN</button>'
          + '<button type="button" class="gt-chb" data-ch="yonhap"><i></i>연합뉴스TV</button>'
          + '<button type="button" class="gt-chb" data-ch="kbs"><i></i>KBS 뉴스</button>'
          + '<button type="button" class="gt-chb" data-ch="movie"><i></i>무료영화</button>'
          + '<button type="button" class="gt-chb" data-ch="promo"><i></i>홍보영상</button>'
          + '<button type="button" class="gt-chb" data-ch="ad"><i></i>광고영상</button>'
          + '<button type="button" class="gt-chb" data-ch="yt"><i></i>유튜브</button>'
          + '<button type="button" class="gt-chb" data-ch="radio"><i></i>라디오</button>'
        + '</div>'
        + '<span class="gt-live"><i></i>LIVE</span>'
        + '<button type="button" class="gt-snd" id="gt-snd" aria-pressed="false" aria-label="박진감 사운드 켜기 — 나레이션과 음악이 함께 납니다">'
          + SVG.mute + '<span id="gt-snd-lb">박진감 사운드 켜기</span>'
          + '<span class="gt-eq" id="gt-snd-eq"><i></i><i></i><i></i><i></i><i></i></span>'
        + '</button>'
      + '</div>'
      + '<span class="gt-rain" id="gt-rain"></span>'
      + '<span class="gt-snow" id="gt-snow"></span>';
    top.appendChild(stage);

    /* 레키는 영상을 가리지 않게 — 인사 바 왼쪽 아이콘 자리로 옮긴다(터치 재미는 그대로) */
    var rk = el('div', 'gt-rk');
    rk.id = 'gt-rk';
    rk.setAttribute('role', 'button');
    rk.tabIndex = 0;
    rk.setAttribute('aria-label', '레키 — 톡 누르면 간지럼 표정 뒤 바로 음성 대화가 열립니다');
    rk.innerHTML = '<div class="gt-rk-box">'
      + '<video class="gt-rk-v is-on" id="gt-rk-idle" src="assets/rekki-mascot/01_wave_greet.webm" muted loop playsinline preload="auto" aria-hidden="true"></video>'
      + '<video class="gt-rk-v" id="gt-rk-happy" src="assets/rekki-mascot/04_cheer_beacon.webm" muted loop playsinline preload="auto" aria-hidden="true"></video>'
      + '<span class="gt-steam"><i></i><i></i><i></i><i></i><i></i></span>'
      + '<span class="gt-warn"><i></i><i></i><i></i></span>'
      + '<span class="gt-snowcap"><i></i><i></i><i></i></span>'
      + '<span class="gt-haha"><b>히히, 간지러워요!</b></span>'
      + '</div>';
    var hello = el('div', 'gt-hello');
    hello.innerHTML =
      '<span class="gt-hello-tx"><b id="gt-hello-b">무엇이든 말씀만 하세요</b>'
      + '<em id="gt-hello-e">마이크를 누르세요</em></span>'
      + '<span class="gt-hello-eq" id="gt-hello-eq"><i></i><i></i><i></i><i></i></span>'
      + '<button type="button" class="gt-hello-say" id="gt-hello-say" aria-label="레키 음성 대화 시작 — 누르면 바로 말로 대화합니다">' + SVG.mic + ' 음성 대화</button>';
    hello.insertBefore(rk, hello.firstChild);
    top.appendChild(hello);

    var slogan = el('div', 'gt-slogan');
    /* v615 — 대문에 현재 위치 기상 한 줄 배지(레이아웃을 밀지 않게 왼쪽에 살짝 띄우기) */
    /* v611 — 화면 끝 문구 통일: 「미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께」 */
    slogan.innerHTML = '<span class="gt-wx" id="gt-wx" hidden></span>'
      + '<span class="gt-sg-1">미래를 보다, 현실을 산다.</span>'
      + '<span class="gt-sg-2">편리함을 내 손에. — 렉카연대 · 레키와 함께</span>';
    try { slogan.setAttribute('aria-label', '미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께'); } catch (eSg) {}
    top.appendChild(slogan);
    body.appendChild(top);

    /* ② TV 20채널 */
    var wall = el('div', 'gt-wall');
    var whd = el('div', 'gt-wall-hd');
    whd.innerHTML = '<b id="gt-wall-ttl">' + PAGES[0].t + '</b>'
      + '<em id="gt-wall-em">' + PAGES[0].em + '</em>'
      + '<span class="gt-sp"></span>'
      + '<span class="gt-dots" id="gt-dots" role="tablist" aria-label="채널 장 넘기기"></span>';
    wall.appendChild(whd);

    var pagesEl = el('div', 'gt-pages');
    pagesEl.id = 'gt-pages';
    /* 지금 채워진 관련 채널(동적 페이지) */
    var combo = el('div', 'gt-page');
    combo.id = 'gt-combo';
    combo.hidden = true;
    pagesEl.appendChild(combo);
    G.combo = combo;

    PAGES.forEach(function (pg, i) {
      var page = el('div', 'gt-page');
      page.setAttribute('data-pg', String(i));
      page.setAttribute('role', 'group');
      page.setAttribute('aria-label', (i + 1) + '장 ' + pg.t);
      for (var j = 0; j < 4; j++) {
        var ch = REG[i * 4 + j];
        if (!ch) continue;
        var b = el('button', 'gt-ch');
        b.type = 'button';
        b.setAttribute('data-k', ch.k);
        b.setAttribute('aria-label', ch.no + '번 ' + ch.ttl + ' — ' + ch.sub);
        b.innerHTML = '<span class="gt-ch-scr">'
          + '<video class="gt-ch-v" data-vid="assets/guide-videos/' + ch.vid + '" muted loop playsinline preload="none" aria-hidden="true"></video>'
          + '<span class="gt-ch-no">' + (ch.no < 10 ? '0' + ch.no : ch.no) + '</span>'
          + '<span class="gt-ch-live"><i></i>LIVE</span>'
          + '<span class="gt-ch-val" hidden></span>'
          + '</span>'
          + '<span class="gt-ch-tx"><b>' + esc(ch.ttl) + '</b><em>' + esc(ch.sub) + '</em></span>';
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          runChannel(this.getAttribute('data-k'));
        });
        page.appendChild(b);
        G.tiles[ch.k] = b;
      }
      pagesEl.appendChild(page);
    });
    wall.appendChild(pagesEl);

    /* 좌우 유리 화살표 — 옆으로 넘길 수 있다는 걸 보여 준다 */
    var arwL = el('button', 'gt-arw gt-arw-l');
    arwL.type = 'button';
    arwL.setAttribute('aria-label', '이전 채널 장으로');
    arwL.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5 8 12l6.6 7"/></svg>';
    arwL.addEventListener('click', function (ev) { ev.preventDefault(); goPage(G.pageIx - 1); });
    var arwR = el('button', 'gt-arw gt-arw-r');
    arwR.type = 'button';
    arwR.setAttribute('aria-label', '다음 채널 장으로');
    arwR.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.4 5 16 12l-6.6 7"/></svg>';
    arwR.addEventListener('click', function (ev) { ev.preventDefault(); goPage(G.pageIx + 1); });
    wall.appendChild(arwL);
    wall.appendChild(arwR);
    G.arwL = arwL; G.arwR = arwR;
    body.appendChild(wall);
    wrap.appendChild(body);

    /* ③ 하단 — 연락처 · 음성 파장 · 시그니처 3버튼 */
    var pbar = el('div', 'gt-phone');
    pbar.id = 'gt-phone';
    pbar.hidden = true;
    wrap.appendChild(pbar);
    G.phoneBar = pbar;

    var bar = el('div', 'gt-bar');
    var wave = el('div', 'gt-wave');
    wave.id = 'gt-wave';
    wave.setAttribute('role', 'button');
    wave.tabIndex = 0;
    wave.setAttribute('aria-label', '말로 다 합니다 — 누르면 레키와 음성 대화가 열립니다');
    var wl = el('span', 'gt-wave-lb');
    wl.textContent = '말로 다 합니다';
    wave.appendChild(wl);
    for (var w = 0; w < 22; w++) {
      var bi = el('i');
      bi.style.animationDelay = (w * 0.077).toFixed(2) + 's';
      wave.appendChild(bi);
      G.wave.push(bi);
    }
    wave.addEventListener('click', function (ev) { ev.preventDefault(); openTalk(); });
    wave.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTalk(); } });
    bar.appendChild(wave);

    var btns = el('div', 'gt-btns');
    btns.innerHTML =
      '<button type="button" class="gt-btn gt-b1" id="gt-b-multi" aria-label="4채널 멀티×20 — 앱의 4분할 TV 열기">'
        + '<span class="gt-btn-ic">' + SVG.grid + '</span>4채널 멀티×20</button>'
      + '<button type="button" class="gt-btn gt-b2" id="gt-b-home" aria-label="플랫폼 홈 — 렉카연대 대문으로 돌아와 레키 음성 호출">'
        + '<span class="gt-btn-ic gt-ic-2">'
        + '<img class="gt-ic-logo" src="assets/opt/logo-orb-208.webp" width="18" height="18" alt="" decoding="async">'
        + '<img class="gt-ic-rk" src="assets/rekki-mascot/rekki_hair_official.webp?v=858" width="22" height="22" alt="" decoding="async">'
        + '</span>플랫폼 홈</button>'
      + '<button type="button" class="gt-btn gt-b3" id="gt-b-back" aria-label="뒤로가기">'
        + '<span class="gt-btn-ic">' + SVG.back + '</span>뒤로가기</button>';
    bar.appendChild(btns);
    wrap.appendChild(bar);

    var foot = el('div', 'gt-foot');
    foot.innerHTML = '<span>전국 24시간 365일 · 렉카연대</span>'
      + '<a href="https://mokis6440-hue.github.io/rekka-24h/privacy.html" target="_blank" rel="noopener">개인정보</a>'
      + '<a href="https://mokis6440-hue.github.io/rekka-24h/terms.html" target="_blank" rel="noopener">이용약관</a>'
      + '<span>사업자 348-12-03479</span>';
    wrap.appendChild(foot);

    /* 관리자 잠금 창(20번 전용) */
    var lock = el('div', 'gt-lock');
    lock.id = 'gt-lock';
    lock.hidden = true;
    lock.setAttribute('role', 'dialog');
    lock.setAttribute('aria-modal', 'true');
    lock.setAttribute('aria-label', '개선·피드백 관리 열쇠 입력');
    lock.innerHTML = '<div class="gt-lock-card">'
      + '<b>개선·피드백 관리</b>'
      + '<em>관리자모드 — 열쇠가 있는 분만</em>'
      + '<input id="gt-lock-pin" type="tel" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="열쇠 4자리" aria-label="열쇠 번호">'
      + '<span id="gt-lock-msg"></span>'
      + '<span class="gt-lock-btns"><button type="button" id="gt-lock-go" class="gt-lock-ok">열기</button>'
      + '<button type="button" id="gt-lock-x" class="gt-lock-no">닫기</button></span>'
      + '</div>';
    document.body.appendChild(lock);   /* gate 밖에 둔다 — 앱이 열려 gate가 숨어도 잠금창은 보인다 */
    root.appendChild(wrap);
    return root;
  }

  /* ══ ④ 무대 — 시간대·날씨·김·인사·사운드 ════════════════════════════════ */
  function partOf(h) {
    if (h >= 6 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'sunset';
    return 'night';
  }
  function wxKind(v) {
    var s = String(v || '').toLowerCase();
    if (/rain|shower|drizzle|비/.test(s)) return 'rain';
    if (/snow|sleet|눈/.test(s)) return 'snow';
    return '';
  }
  function paintSky() {
    if (!G.root) return;
    var h = new Date().getHours();
    G.root.setAttribute('data-part', partOf(h));
    var wx = '';
    try { wx = document.documentElement.getAttribute('data-rkwx') || ''; } catch (e) {}
    if (!wx) {
      try {
        var c = document.getElementById('wx-chip');
        if (c && !c.hidden) wx = c.textContent || '';
      } catch (e2) {}
    }
    G.root.setAttribute('data-wx', wxKind(wx));
  }
  function seedStars() {
    var box = $('gt-stars');
    if (!box || box.getAttribute('data-on')) return;
    box.setAttribute('data-on', '1');
    var html = '';
    for (var i = 0; i < 16; i++) {
      var x = (i * 61 + 13) % 96, y = (i * 37 + 7) % 42;
      html += '<i style="left:' + x + '%;top:' + y + '%;animation-delay:' + (i * 0.21).toFixed(2) + 's"></i>';
    }
    box.innerHTML = html;
  }
  function seedWeatherFx() {
    var r = $('gt-rain'), s = $('gt-snow');
    if (r && !r.getAttribute('data-on')) {
      r.setAttribute('data-on', '1');
      var h1 = '';
      for (var i = 0; i < 26; i++) {
        h1 += '<i style="left:' + ((i * 53 + 7) % 98) + '%;animation-duration:' + (0.62 + (i % 5) * 0.09).toFixed(2) + 's;animation-delay:' + ((i % 9) * 0.13).toFixed(2) + 's"></i>';
      }
      r.innerHTML = h1;
    }
    if (s && !s.getAttribute('data-on')) {
      s.setAttribute('data-on', '1');
      var h2 = '';
      for (var j = 0; j < 20; j++) {
        h2 += '<i style="left:' + ((j * 47 + 11) % 97) + '%;animation-duration:' + (4.6 + (j % 4) * 0.9).toFixed(1) + 's;animation-delay:' + ((j % 7) * 0.5).toFixed(1) + 's"></i>';
      }
      s.innerHTML = h2;
    }
  }

  function say(text) {
    try {
      /* v615 — 읽어 주는 동안만 레키가 살짝 커진다(문장 길이만큼) */
      try { G.talkUntil = Date.now() + Math.max(1200, String(text || '').length * 170); } catch (eTA) {}
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ko-KR';
        u.rate = 1.02;
        var v = null, all = window.speechSynthesis.getVoices() || [];
        for (var i = 0; i < all.length; i++) {
          if (/ko[-_]KR/i.test(all[i].lang)) { v = all[i]; if (/female|Yuna|Heami/i.test(all[i].name)) break; }
        }
        if (v) u.voice = v;
        window.speechSynthesis.speak(u);
        return true;
      }
    } catch (e) {}
    return false;
  }

  /* ── v702 — 홍보영상 채널의 주인은 언제나 한 곳 ────────────────────────
     사장님 제보 #104364(음성 이중겹침): v680 부터 폰 대문 홍보영상은 TV 판(#rk-tv611·rkt-v)이 맡는다.
     옛 대문 영상(#gt-vid)은 화면에서만 숨겨 둔 채 DOM 에 남아 있어, 브리핑 끝·유튜브 닫기·첫 터치마다
     소리를 켜고 다시 재생됐다 → 같은 나레이션이 두 겹으로 들렸다.
     이제 TV 판이 홍보영상을 맡는 동안 gt-vid 는 «재생·소리 모두» 멈추고, 대문으로 돌아올 때도
     gt-vid 를 깨우지 않고 TV 판(rkt-v)을 그대로 쓴다. */
  function gatePromoOnTV() {
    try { if (typeof window.rkTvOwnsPromo === 'function') return !!window.rkTvOwnsPromo(); } catch (e) {}
    return false;
  }
  function parkGateVideo() {
    var gv = G.vid || null;
    if (!gv) { try { gv = window.document.getElementById('gt-vid'); } catch (e0) { gv = null; } }
    if (!gv) return false;
    try { gv.pause(); } catch (e1) {}
    try { gv.muted = true; } catch (e2) {}
    try { if (gv.currentTime > 0.05) gv.currentTime = 0; } catch (e3) {}
    return true;
  }
  /* 대문 모니터로 돌아오는 모든 길(브리핑 끝·TV 닫기·유튜브 닫기·속보 끝)이 이 함수만 쓴다 */
  function restoreGatePromo() {
    if (gatePromoOnTV()) { parkGateVideo(); return false; }   /* TV 판이 맡는다 — gt-vid 는 깨우지 않는다 */
    var gv = G.vid;
    if (!gv) return false;
    try {
      if (muted() || !soundOn()) gv.muted = true;
      else { gv.muted = false; gv.volume = 0.9; }
      var p = gv.play(); if (p && p.catch) p.catch(function () {});
    } catch (e) {}
    return true;
  }
  window.rkGatePromoRestore = restoreGatePromo;
  window.rkGatePromoPark = parkGateVideo;

  /* 첫 터치 — 영상이 흐르고(소리까지) 레키가 땡구르르 구르고 웃은 뒤 음성 대화로 */
  function firstTouch() {
    if (G.touched) return;
    G.touched = 1;
    /* v702 — TV 판이 홍보영상을 맡고 있으면 옛 대문 영상은 소리도 재생도 하지 않는다 */
    if (gatePromoOnTV()) { parkGateVideo(); return; }
    try { if (G.vid) { G.vid.play().catch(function () {}); } } catch (e) {}
    /* v609(#94670) — 첫 터치 = 사용자 제스처. 기본이 소리 켜짐이므로
       브라우저가 막아 두었던 유음 재생을 이 순간 확실히 푼다. */
    if (!G.sound) soundOn();
    else if (G.vid && G.vid.muted) soundOn(true);
  }
  /* v609 — 브리핑(v609)이 도는 동안에는 대문 모니터 소리를 잠시 비켜 준다 */
  function briefOn() {
    try { return !!(window.rkBriefActive && window.rkBriefActive()); } catch (e) { return false; }
  }
  window.rkGateSoundOn = function () { return !!G.sound; };

  /* 간지러운 표정(땡구르르 + 까르르) → 바로 음성 대화방 */
  function tickle() {
    if (G.tickling) return;
    G.tickling = 1;
    firstTouch();
    var rk = G.rk;
    try { giggle(); } catch (e) {}
    if (rk) {
      rk.classList.add('tickle');
      try {
        if (G.rkHappy) { G.rkHappy.currentTime = 0; G.rkHappy.play().catch(function () {}); G.rkHappy.classList.add('is-on'); }
        if (G.rkIdle) G.rkIdle.classList.remove('is-on');
      } catch (e2) {}
    }
    setTimeout(function () {
      if (rk) rk.classList.remove('tickle');
      try {
        if (G.rkHappy) G.rkHappy.classList.remove('is-on');
        if (G.rkIdle) { G.rkIdle.classList.add('is-on'); G.rkIdle.play().catch(function () {}); }
      } catch (e3) {}
      G.tickling = 0;
      openTalk('tickle');
    }, 380);
  }

  /* 귀여운 까르르 — 소리 파일 없이 만든다(웃음 3톤 + 톡) */
  function giggle() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ac = G.ac || (G.ac = new AC());
    try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
    var t0 = ac.currentTime + 0.01;
    var notes = [880, 1174, 988, 1318];
    notes.forEach(function (f, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, t0 + i * 0.075);
      g.gain.setValueAtTime(0.0001, t0 + i * 0.075);
      g.gain.exponentialRampToValueAtTime(0.11, t0 + i * 0.075 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.075 + 0.085);
      o.connect(g); g.connect(ac.destination);
      o.start(t0 + i * 0.075); o.stop(t0 + i * 0.075 + 0.1);
    });
    var o2 = ac.createOscillator(), g2 = ac.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(520, t0 + 0.3);
    o2.frequency.exponentialRampToValueAtTime(1050, t0 + 0.42);
    g2.gain.setValueAtTime(0.0001, t0 + 0.3);
    g2.gain.exponentialRampToValueAtTime(0.09, t0 + 0.32);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    o2.connect(g2); g2.connect(ac.destination);
    o2.start(t0 + 0.3); o2.stop(t0 + 0.48);
  }

  function openTalk(from) {
    /* v606 — 인사 긴막대·[음성 대화] 단추·레키 — 어느 것을 눌러도 음성 대화방이 바로 열리고 마이크가 켜진다
       (v605까지는 대문이 화면을 덮고 있어 음성방은 열려도 보이지 않았다 → 먼저 대문을 집어 둔다) */
    var box = null, wasClosed = true;
    try { box = document.getElementById('rk-vs'); wasClosed = !box || box.hidden; } catch (e0) {}
    if (G.root && !G.root.hidden) hide();
    var opened = false;
    try { if (window.rkVsOpen) { window.rkVsOpen(); opened = true; } } catch (e) {}
    if (!opened) { try { if (typeof openVoice === 'function') { openVoice(); opened = true; } } catch (e2) {} }
    if (!opened) { show(); return; }
    if (wasClosed) {
      /* 방을 새로 열었을 때만 마이크 시작 — 이미 말하는 중에 누르면 끝내지 않는다 */
      try { if (window.rkVsMicTap) window.rkVsMicTap(); } catch (e3) {}
      try { if (typeof rkMicPrewarm === 'function') rkMicPrewarm(); } catch (e4) {}
      return;
    }
    setTimeout(function () { say(from === 'hello' ? '네, 듣고 있어요. 말씀하세요.' : '네! 말씀하세요.'); }, from === 'tickle' ? 120 : 60);
  }

  /* 사운드 — v609(#94670): 기본이 **소리 켜짐**, 버튼은 [소리 끄기].
     브라우저 자동재생 정책으로 첫 로드에 막히면 '기다리는' 상태로 두고,
     화면 아무 곳이나 첫 터치하는 순간(firstTouch · 첫 터치 감시) 바로 푼다.
     회의 모드(무음)면 켜지 않는다. */
  function wantsSound() {
    try { if (window.rk607Muted && window.rk607Muted()) return false; } catch (e) {}
    return true;
  }
  /* v702 — 대문 소리 단추가 TV 판을 맡았을 때는 TV 소리를 끄고 켜게 한다(같은 상태·같은 아이콘) */
  function tvSound(on) {
    try {
      var R = window.rkTVRemote;
      if (!R) return false;
      var st = (R.state ? R.state() : {}) || {};
      if (on && !(st.vol > 0) && R.setVol) R.setVol(70, true);
      if (R.toggleMute && (!!st.muted === !!on)) R.toggleMute();
      return true;
    } catch (e) { return false; }
  }
  function soundOn(quiet) {
    if (briefOn()) return false;                 /* 브리핑이 소리를 쓴다 */
    if (!wantsSound()) { paintSnd(); return false; }
    /* v702 — TV 판이 홍보영상을 맡고 있으면 숨은 gt-vid 는 절대 깨우지 않는다.
       (그동안 같은 나레이션이 보이는 영상과 숨은 영상 두 곳에서 나와 «음성 이중겹침»이 났다) */
    if (gatePromoOnTV()) {
      G.sound = true;
      parkGateVideo();
      paintSnd();
      try { ls('rk_gate_snd_v604', '1'); } catch (eTV) {}
      return true;
    }
    if (!G.vid) return false;
    G.sound = true;
    try {
      G.vid.muted = false;
      if (!quiet || !(G.vid.volume > 0)) {
        G.vid.volume = 0;
        var v = 0, step = function () {
          v = Math.min(0.9, v + 0.12);
          try { G.vid.volume = v; } catch (e) {}
          if (v < 0.9) setTimeout(step, 40);
        };
        step();
      }
      var p = G.vid.play();
      var fallbackMuted = function () {
        /* v609 — 유음 자동재생이 막히면(첫 터치 전) 영상이라도 멈춰 있지 않게 무음으로 재생한다.
           표시는 '소리 끄기'(의도=켜짐) 그대로 두고, 첫 터치에 그 순간 소리를 푼다. */
        try {
          if (G.vid && (G.vid.paused || G.vid.muted === false && G.vid.volume > 0 && G.vid.paused)) {
            G.vid.muted = true;
            var p2 = G.vid.play(); if (p2 && p2.catch) p2.catch(function () {});
          } else if (G.vid && G.vid.paused) {
            G.vid.muted = true;
            var p3 = G.vid.play(); if (p3 && p3.catch) p3.catch(function () {});
          }
        } catch (eFM) {}
        paintSnd();
      };
      if (p && p.then) p.then(function () { paintSnd(); })['catch'](fallbackMuted);
      setTimeout(fallbackMuted, 420);
    } catch (e2) {}
    paintSnd();
    try { ls('rk_gate_snd_v604', '1'); } catch (e3) {}
    return true;
  }
  function soundOff() {
    G.sound = false;
    if (G.vid) { try { G.vid.muted = true; } catch (e) {} }
    paintSnd();
    try { ls('rk_gate_snd_v604', '0'); } catch (e2) {}
    return true;
  }
  /* 버튼 글씨 — 켜져 있으면 [소리 끄기], 꺼져 있으면 [소리 켜기] (회의 모드면 무음 표시) */
  function paintSnd() {
    var on = !!G.sound && !briefOn();
    if (G.snd) {
      G.snd.classList.toggle('on', on);
      G.snd.setAttribute('aria-pressed', on ? 'true' : 'false');
      G.snd.setAttribute('aria-label', on ? '대표 모니터 소리 끄기' : '대표 모니터 소리 켜기 — 나레이션과 음악이 함께 납니다');
      try {
        var ic = G.snd.querySelector('svg');
        if (ic) ic.outerHTML = (on ? SVG.speak : SVG.mute);
      } catch (eIco) {}
    }
    if (G.sndLb) G.sndLb.textContent = on ? '소리 끄기' : (wantsSound() ? '소리 켜기' : '회의 모드 · 무음');
  }
  window.rkGateSoundOff = function () { return soundOff(); };
  window.rkGateSoundPaint = function () { try { paintSnd(); } catch (e) {} }; 

  /* ══ ⑤ TV — 장 넘김·스와이프·채널 실행·결과 채움 ═══════════════════════ */
  function pageEls() {
    if (!G.pagesEl) return [];
    return [].slice.call(G.pagesEl.querySelectorAll('.gt-page')).filter(function (p) { return !p.hidden; });
  }
  function pageIndexOf(elm) {
    var a = pageEls();
    var i = a.indexOf(elm);
    if (i < 0) return 0;
    return G.combo && !G.combo.hidden ? Math.max(0, i) : Math.max(0, i - (G.combo ? 1 : 0));
  }
  function goPage(ix, quiet) {
    if (!G.pagesEl) return;
    var a = pageEls();
    var w = G.pagesEl.clientWidth || 1;
    ix = Math.max(0, Math.min(a.length - 1, ix));
    G.pagesEl.scrollTo({ left: ix * w, behavior: quiet ? 'auto' : 'smooth' });
    syncPage(ix);
  }
  var _firstVidAt = 0;
  function syncPage(ix) {
    var a = pageEls();
    ix = Math.max(0, Math.min(a.length - 1, ix | 0));
    G.pageIx = ix;
    var isCombo = !!(G.combo && a[ix] === G.combo);
    var pg = isCombo ? null : PAGES[ix - (G.combo && !G.combo.hidden ? 1 : 0)];
    var ttl = $('gt-wall-ttl'), em = $('gt-wall-em');
    if (ttl) ttl.textContent = isCombo ? '지금 관련 채널' : (pg ? pg.t : PAGES[0].t);
    if (em) em.textContent = isCombo ? '말로 물은 결과를 한 화면에' : (pg ? pg.em : PAGES[0].em);
    G.dots.forEach(function (d, i) {
      d.classList.toggle('on', i === ix);
      d.setAttribute('aria-selected', i === ix ? 'true' : 'false');
    });
    /* v615 — 첫 진입: 4채널 타일 영상(4개)을 대문이 뜨자마자 동시에 받으면
       홍보영상·첫 화면이 그만큼 늦어진다. 첫 장만 살짝(1.1초) 뒤에 받기 시작한다.
       (그동안 타일은 포스터 그림으로 자리를 지킨다) */
    if (!_firstVidAt) {
      _firstVidAt = 1;
      setTimeout(function () { try { activateVideos(a[ix]); } catch (e) {} }, 1100);
    } else {
      activateVideos(a[ix]);
    }
  }
  function buildDots() {
    var box = $('gt-dots');
    if (!box) return;
    box.innerHTML = '';
    G.dots = [];
    pageEls().forEach(function (p, i) {
      var b = el('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', (i + 1) + '번째 화면');
      b.addEventListener('click', function (ev) { ev.preventDefault(); goPage(i); });
      box.appendChild(b);
      G.dots.push(b);
    });
  }
  function activateVideos(page) {
    if (!page) return;
    [].slice.call(page.querySelectorAll('video.gt-ch-v')).forEach(function (v) {
      if (!v.getAttribute('src')) {
        var src = v.getAttribute('data-vid');
        if (src) {
          try { v.setAttribute('poster', src.replace(/\.mp4$/, '.jpg') + '?v=gv5'); } catch (eP) {}
          v.setAttribute('src', src + '?v=gv5');
        }
      }
      var on = isShown(v);
      if (on) { try { v.play().catch(function () {}); } catch (e) {} }
      else { try { v.pause(); } catch (e2) {} }
    });
  }
  function pauseAllVideos() {
    if (!G.pagesEl) return;
    [].slice.call(G.pagesEl.querySelectorAll('video.gt-ch-v')).forEach(function (v) { try { v.pause(); } catch (e) {} });
  }
  /* v615 — 대문이 떠 있는 동안은 뒤에 깔린 옛 화면의 TV 영상(1.5MB)을 멈춰 둔다.
     첫 부팅이 그 다운로드와 대역폭을 나눠 쓰지 않게(주소창·전파가 약한 폰에서 체감 차이가 크다). */
  function quietLegacyTv() {
    try {
      ['tv-vid-a', 'tv-vid-b'].forEach(function (id) {
        var v = document.getElementById(id);
        if (v && !v.paused) { try { v.pause(); } catch (e) {} }
      });
    } catch (e) {}
  }
  function isShown(node) {
    try { var r = node.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < (window.innerHeight || 900); }
    catch (e) { return false; }
  }

  function runChannel(k) {
    var ch = null;
    for (var i = 0; i < REG.length; i++) if (REG[i].k === k) { ch = REG[i]; break; }
    if (!ch) return false;
    hide();
    setTimeout(function () { try { ch.run(); } catch (e) {} }, 40);
    return true;
  }

  /* 결과값 채우기 — 그 칸에 결과가 보이게 */
  function fillTile(k, text) {
    BUS.text(k, text);
    var t = G.tiles[k];
    if (!t) return;
    var v = t.querySelector('.gt-ch-val');
    if (!v) return;
    if (text) {
      v.hidden = false;
      v.textContent = text;
      t.classList.add('filled');
    } else {
      v.hidden = true;
      v.textContent = '';
      t.classList.remove('filled');
    }
  }
  function fillTiles(map) {
    Object.keys(map || {}).forEach(function (k) { fillTile(k, map[k]); });
  }

  /* 동적 「지금」 장 — 관련 채널 2~4개를 한 화면에 나열 */
  function combo(keys, values) {
    if (!G.combo || !keys || !keys.length) return;
    keys = keys.slice(0, 4);
    G.combo.innerHTML = '';
    G.combo.hidden = false;
    G.combo.setAttribute('data-count', String(keys.length));
    keys.forEach(function (k) {
      var ch = null;
      for (var i = 0; i < REG.length; i++) if (REG[i].k === k) { ch = REG[i]; break; }
      if (!ch) return;
      var b = el('button', 'gt-ch');
      b.type = 'button';
      b.setAttribute('data-k', ch.k);
      b.setAttribute('aria-label', ch.ttl + ' — ' + ch.sub);
      var val = (values && values[k]) || BUS.values[k] || '';
      b.innerHTML = '<span class="gt-ch-scr">'
        + '<video class="gt-ch-v" data-vid="assets/guide-videos/' + ch.vid + '" muted loop playsinline preload="none" aria-hidden="true"></video>'
        + '<span class="gt-ch-no">' + (ch.no < 10 ? '0' + ch.no : ch.no) + '</span>'
        + '<span class="gt-ch-live"><i></i>LIVE</span>'
        + '<span class="gt-ch-val"' + (val ? '' : ' hidden') + '>' + esc(val) + '</span>'
        + '</span>'
        + '<span class="gt-ch-tx"><b>' + esc(ch.ttl) + '</b><em>' + esc(ch.sub) + '</em></span>';
      if (val) b.classList.add('filled');
      b.addEventListener('click', function (ev) { ev.preventDefault(); runChannel(this.getAttribute('data-k')); });
      G.combo.appendChild(b);
    });
    buildDots();
    if (!G.root || G.root.hidden) return;
    goPage(0);
    setTimeout(function () { activateVideos(G.combo); }, 60);
  }

  /* 전화번호 전용 버튼 — 말풍선 밖으로 꺼내 한 번에 발신 */
  function gatePhoneStrip(list) {
    if (!G.phoneBar) return;
    list = (list || []).filter(function (p) { return p; }).slice(0, 4);
    if (!list.length) { G.phoneBar.hidden = true; G.phoneBar.innerHTML = ''; return; }
    G.phoneBar.hidden = false;
    G.phoneBar.innerHTML = '<span class="gt-phone-lb">' + SVG.tel + ' 전화 걸기</span>'
      + list.map(function (p) {
        var tel = String(p).replace(/[^0-9+]/g, '');
        return '<a class="gt-phone-a" href="tel:' + tel + '" aria-label="' + esc(p) + '로 전화">' + esc(p) + '</a>';
      }).join('');
  }

  /* 내비 — 앱의 내비 창(티맵·카카오·네이버) + 바로 걸기 */
  function gateNavSheet() {
    var last = BUS.last.route || BUS.last.fare || {};
    var t = last.target || (last.lat != null ? { name: last.name, lat: last.lat, lng: last.lng } : null);
    if (t && t.lat != null && call(function () { window.openNaviSheet(t); })) return;
    if (call(function () { window.rkTvOpen('map'); })) return;
    call(function () { window.rkNowOpen(); });
  }
  function navChips(target) {
    if (!target || target.lat == null || target.lng == null) return '';
    var nm = encodeURIComponent(target.name || '목적지');
    var la = target.lat, ln = target.lng;
    return '<span class="gt-nav">'
      + '<a class="gt-nav-a tm" href="tmap://route?goalname=' + nm + '&goalx=' + ln + '&goaly=' + la + '">티맵</a>'
      + '<a class="gt-nav-a ka" href="kakaonavi://navigate?name=' + nm + '&x=' + ln + '&y=' + la + '&coord_type=wgs84">카카오</a>'
      + '<a class="gt-nav-a nv" href="nmap://route/car?dlat=' + la + '&dlng=' + ln + '&dname=' + nm + '">네이버</a>'
      + '</span>';
  }
  window.rkGateNavChips = navChips;

  /* ══ ⑥ 바 — 음성 파장 ═══════════════════════════════════════════════════ */
  function level() {
    var v = 0;
    try { if (window.rkLipsLevel) v = Number(window.rkLipsLevel()) || 0; } catch (e) {}
    if (!v) {
      try { v = (typeof listening !== 'undefined' && listening) ? 0.45 + Math.random() * 0.3 : 0; } catch (e2) {}
    }
    return Math.max(0, Math.min(1, v));
  }
  function paintMeters() {
    if (!G.root || G.root.hidden) return;
    var lv = level();
    var live = lv > 0.02;
    if (G.waveEl) G.waveEl.classList.toggle('live', live);
    for (var i = 0; i < G.wave.length; i++) {
      var b = G.wave[i];
      if (live) {
        var mid = Math.abs(i - (G.wave.length - 1) / 2) / (G.wave.length / 2);
        var h = 4 + (26 - mid * 16) * lv * (0.55 + Math.random() * 0.75);
        b.style.height = Math.round(Math.max(4, Math.min(30, h))) + 'px';
      } else {
        b.style.height = '';
      }
    }
    /* 사운드 이퀄라이저 */
    for (var j = 0; j < G.eq.length; j++) {
      var e = G.eq[j];
      var on = G.sound && G.vid && !G.vid.paused;
      e.style.height = on ? (3 + Math.round(Math.random() * 8)) + 'px' : '3px';
    }
    /* 인사 바 파장 */
    var hq = $('gt-hello-eq');
    if (hq) {
      var hi = hq.children;
      for (var k = 0; k < hi.length; k++) {
        hi[k].style.height = live ? (4 + Math.round(Math.random() * 11)) + 'px' : '4px';
      }
    }
    /* v615 — 환영 바 레키: 평소에는 왼쪽 자리에 그대로 살아 있고, 듣거나 읽어 줄 때만 살짝 커진다 */
    if (G.rk) {
      var speaking = false;
      try { speaking = !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (eSp) {}
      /* 말하는 중 창(say)이 잡아 둔 시간, 또는 마이크가 실제로 들을 때(작은 잔잔한 소리는 제외) */
      var talkOn = !!(speaking || Date.now() < (G.talkUntil || 0) || lv >= 0.18);
      if (talkOn !== !!G.rkTalk) {
        G.rkTalk = talkOn;
        try { G.rk.classList.toggle('rk-talk', talkOn); } catch (eT) {}
      }
    }
  }
  function loop() {
    paintMeters();
    G.raf = requestAnimationFrame(loop);
  }

  /* ══ ⑦ 앱 연동 — 말로 물은 결과를 채널들에 채운다 ═══════════════════════ */
  function patchOnce() {
    if (window.__rkGatePatched) return;
    window.__rkGatePatched = 1;

    /* ① rkTvOpen — 앱이 스스로 연 채널도 버스로 흘려보낸다 */
    var open0 = window.rkTvOpen;
    if (typeof open0 === 'function') {
      window.rkTvOpen = function (app, opts) {
        var r = open0.apply(this, arguments);
        try { appEvent(String(app || ''), opts); } catch (e) {}
        return r;
      };
    }
    /* ② 견적 — 차종·거리·금액·경로를 요금 칸에 그대로 */
    ['replyFeeKm', 'replyFee'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        setTimeout(function () {
          try { quoteEvent(); } catch (e) {}
        }, 30);
        return r;
      };
    });
    /* ③ 내비 목적지 */
    var nv0 = window.openNaviSheet;
    if (typeof nv0 === 'function') {
      window.openNaviSheet = function (d) {
        var r = nv0.apply(this, arguments);
        try {
          if (d && d.lat != null) {
            BUS.emit('route', { name: d.name || '', address: d.route || d.address || '', lat: d.lat, lng: d.lng, target: d });
          }
        } catch (e) {}
        return r;
      };
    }
    /* ④ AI 말풍선 — 전화번호가 있으면 따로 꺼내 버튼으로 */
    var bub0 = window.addBub;
    if (typeof bub0 === 'function') {
      window.addBub = function (who, text) {
        var r = bub0.apply(this, arguments);
        try {
          if (String(who) === 'ai') {
            var ph = phonesOf(text);
            if (ph.length) BUS.phone(ph);
          }
        } catch (e) {}
        return r;
      };
    }
    /* ⑤ 날씨·문서·명함·위치 — 앱 함수 이름으로 갈래를 잡는다 */
    ['replyWeather', 'rkWeather'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('weather', { at: Date.now() }); } catch (e) {}
        return r;
      };
    });
    ['rkDocCenter', 'rkDocCheck'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('doc', { kind: String(arguments[0] || '') }); } catch (e) {}
        return r;
      };
    });
    ['rkCardOpen'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('card', {}); } catch (e) {}
        return r;
      };
    });
    ['rkTaxOpen'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('tax', {}); } catch (e) {}
        return r;
      };
    });
    ['rkNowOpen'].forEach(function (nm) {
      var f0 = window[nm];
      if (typeof f0 !== 'function') return;
      window[nm] = function () {
        var r = f0.apply(this, arguments);
        try { BUS.emit('now', {}); } catch (e) {}
        return r;
      };
    });
  }
  function phonesOf(text) {
    var s = String(text || '');
    var out = [], m, re = /(0\d{1,2})[-.\s]?(\d{3,4})[-.\s]?(\d{4})/g;
    while ((m = re.exec(s)) && out.length < 4) {
      var p = m[1] + '-' + m[2] + '-' + m[3];
      if (out.indexOf(p) < 0 && !/^0{3}/.test(p)) out.push(p);
    }
    return out;
  }
  function appEvent(app, opts) {
    var map = {
      cctv: 'cctv', traffic: 'traffic', wx: 'weather', radio: 'music', youtube: 'youtube',
      naver: 'search', doc: 'doc', cam: 'cam', meet: 'meet', bill: 'bill', map: 'route',
      talk: 'talk', guide: 'doc', ads: 'youtube', trans: 'search'
    };
    var t = map[app] || '';
    if (app === 'doc') {
      var tab = opts && opts.tab === 'consent' ? 'consent' : 'calc';
      BUS.emit('doc', { tab: tab });
      fillTile(tab, opts && opts.tier ? (opts.tier + '구간 · ' + (opts.km ? opts.km + 'km' : '기본')) : '열었습니다');
      return;
    }
    if (t) BUS.emit(t, { app: app });
  }
  function quoteEvent() {
    var c = window.rkQuoteCtx || null;
    var total = window.rkQuoteTotal || 0;
    var route = window.RKDIST_ROUTE || (c && c.route) || '';
    var km = c && c.km ? c.km : (window.RKDIST_KM || 0);
    var label = (c && (c.label || '')) || '';
    if (!c && !total) return;
    var feeTxt = (label ? label + ' · ' : '') + (km ? km + 'km · ' : '') + won0(total) + '원';
    var routeTxt = route || (km ? km + 'km' : '');
    BUS.emit('fare', {
      label: label, km: km, total: total, route: route,
      target: window.RKDIST_TARGET || null
    });
    fillTiles({
      fee: feeTxt,
      calc: feeTxt,
      route: routeTxt + (km ? ' · ' + km + 'km' : ''),
      navi: route || (label ? label + ' 견인' : '내비 실행'),
      consent: '현장 서명 · 저장 준비'
    });
    combo(THEMES.fare, {
      route: routeTxt, calc: feeTxt, navi: route || '티맵·카카오·네이버',
      consent: '구난동의서 준비'
    });
  }

  /* 버스 구독 — 결과가 오면 그 칸들에 값이 채워지고 관련 장이 나열된다 */
  BUS.on('fare', function (p) {
    var t = (p.label ? p.label + ' · ' : '') + (p.km ? p.km + 'km · ' : '') + won0(p.total) + '원';
    fillTiles({ fee: t, calc: t, route: p.route || ((p.km || '') + 'km'), navi: p.route || '내비 실행' });
    combo(THEMES.fare, { route: p.route || (p.km + 'km'), calc: t, navi: p.route || '티맵·카카오·네이버', consent: '현장 서명 준비' });
  });
  BUS.on('route', function (p) {
    var t = (p.name || '') + (p.address ? ' · ' + p.address : '');
    fillTiles({ route: t || '경로 확인', navi: p.name || '내비 실행', now: p.name || '내 위치' });
    combo(THEMES.route, { route: t, navi: p.name || '티맵·카카오·네이버', calc: BUS.values.calc || '요금 계산' });
  });
  BUS.on('cctv', function () {
    fillTiles({ cctv: '실시간 재생', road: '내 주변 도로', traffic: '3분 갱신', wx: '기상 확인' });
    combo(THEMES.cctv, {});
  });
  BUS.on('traffic', function () { fillTiles({ traffic: '소통 지도', road: '도로 영상' }); combo(THEMES.traffic, {}); });
  BUS.on('weather', function () {
    var w = '';
    try { w = document.documentElement.getAttribute('data-rkwx') || ''; } catch (e) {}
    fillTiles({ wx: w ? String(w) : '기상 확인', road: '도로 영상', traffic: '정체 확인' });
    paintSky();
    combo(THEMES.weather, { wx: w || '기상 확인' });
  });
  BUS.on('music', function () { fillTiles({ radio: '방송 재생', youtube: '노래 검색', naver: '차트 검색' }); combo(THEMES.music, {}); });
  BUS.on('youtube', function (p) { fillTiles({ youtube: (p && p.q) ? p.q : '영상 검색' }); combo(THEMES.youtube, {}); });
  BUS.on('search', function (p) {
    fillTiles({ naver: (p && p.q) ? p.q : '검색' });
    if (p && p.q) fillTile('youtube', p.q);
    combo(THEMES.search, {});
    if (p && p.q) { var ph = phonesOf(p.q); if (ph.length) BUS.phone(ph); }
  });
  BUS.on('doc', function (p) {
    var tab = (p && p.tab) || 'calc';
    fillTiles({ calc: '표준요금계산서', consent: '구난동의서', docs: '사고·출동 확인서', tax: '세금계산서' });
    combo(THEMES.doc, {});
    if (tab === 'consent') fillTile('consent', '작성 중');
  });
  BUS.on('tax', function () { fillTiles({ tax: '홈택스 준비' }); combo(THEMES.tax, {}); });
  BUS.on('card', function () { fillTiles({ card: '명함 판독' }); combo(THEMES.card, {}); });
  BUS.on('bill', function () { fillTiles({ bill: '청구표', tax: '세금계산서' }); combo(THEMES.bill, {}); });
  BUS.on('meet', function () { fillTiles({ meet: '관제 상황' }); combo(THEMES.meet, {}); });
  BUS.on('cam', function () { fillTiles({ cam: '화면 판독' }); combo(THEMES.cam, {}); });
  BUS.on('now', function () { fillTiles({ now: '현 위치' }); combo(THEMES.now, {}); });
  BUS.on('talk', function () { combo(THEMES.talk, {}); });

  /* ══ ⑧ 열기/닫기 ═══════════════════════════════════════════════════════ */
  /* 첫 진입은 무음 고정 — 소리는 [박진감 사운드 켜기]·[인사]·[레키 홈] 터치 때만 */
  function show() {
    if (!G.root) return;
    G.root.hidden = false;
    document.body.classList.add('rk-gate-on');
    /* v609(#95060) — 대문이 화면에 자리 잡은 순간 옛 본문 감춤을 푼다(첫 프레임 겹침 0) */
    try { document.documentElement.classList.remove('rk-firstpaint'); } catch (eFP) {}
    paintSky(); seedStars(); seedWeatherFx();
    try { G.root.scrollTop = 0; window.scrollTo(0, 0); } catch (e) {}
    /* 복귀 시 지금 장 위치로 페이지 스냅 — 옆 장에 머물러 타일이 화면 밖으로 나가는 것을 막는다 */
    try { goPage(G.pageIx || 0, true); } catch (ePg2) {}
    /* v702 — TV 판이 홍보영상을 맡을 때는 숨은 gt-vid 를 깨우지 않는다(음성 이중겹침 방지) */
    try { if (G.vid && G.vid.paused && !gatePromoOnTV()) G.vid.play().catch(function () {}); } catch (e2) {}
    try { if (G.rkIdle && G.rkIdle.paused) G.rkIdle.play().catch(function () {}); } catch (e3) {}
    syncPage(G.pageIx > 0 ? G.pageIx : 0);
    if (!G.raf) loop();
  }
  function hide() {
    if (!G.root) return;
    G.root.hidden = true;
    document.body.classList.remove('rk-gate-on');
    try { if (G.vid) G.vid.pause(); } catch (e) {}
    try { if (G.rkIdle) G.rkIdle.pause(); } catch (e2) {}
    pauseAllVideos();
    /* v615 — 옛 화면으로 나가면 그 TV 영상을 다시 틀어 준다(대문에서 멈춰 둔 것) */
    try { if (typeof window.rkTvPlay === 'function') window.rkTvPlay(); } catch (e3) {}
  }
  window.rkGateShow = show;
  window.rkGateHide = hide;
  window.rkGateOpen = function (k) { return runChannel(k); };

  /* ══ ⑨ 부팅 ═══════════════════════════════════════════════════════════ */
  /* v615 — 대문 기상 배지: 앱이 이미 받아 둔 현재 위치 기상을 그대로 쓴다(wxNow).
     아직 없으면 같은 값으로 한 번만 조회해 채운다(부팅을 막지 않게 뒤에서). */
  function paintGateWx() {
    var el2 = $('gt-wx');
    if (!el2) return;
    var w = null;
    try { w = window.wxNow || null; } catch (e0) {}
    if (!w || w.temp == null) { el2.hidden = true; return; }
    el2.hidden = false;
    el2.innerHTML = '<svg class="gt-wx-i" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><use href="#i-cloud"/></svg>'
      + '<b>' + w.temp + '℃</b><span>' + (w.label ? ' ' + w.label : '') + '</span>';
    el2.setAttribute('aria-label', '현재 위치 기상 ' + w.temp + '도 ' + (w.label || ''));
  }
  window.rkGateWx = paintGateWx;

  function boot() {
    if (G.boot) return;
    G.boot = true;
    G.root = build();
    document.body.appendChild(G.root);
    G.wrap = G.root.querySelector('.gt-wrap');
    G.vid = $('gt-vid');
    G.snd = $('gt-snd');
    G.sndLb = $('gt-snd-lb');
    G.rk = $('gt-rk');
    G.rkIdle = $('gt-rk-idle');
    G.rkHappy = $('gt-rk-happy');
    G.pagesEl = $('gt-pages');
    G.waveEl = $('gt-wave');
    G.eq = [].slice.call(($('gt-snd-eq') || { children: [] }).children || []);
    buildDots();

    /* v615 — 기상 배지 채우기(이미 받은 값 → 없으면 조용히 한 번 조회) */
    try { paintGateWx(); } catch (eWx0) {}
    /* v615 — 뒤에 깔린 옛 화면 TV 영상은 대문이 뜬 뒤 곷 멈춰 둔다(첫 부팅을 가볍게) */
    setTimeout(function () { try { quietLegacyTv(); } catch (eQ) {} }, 350);
    try {
      if (!(window.wxNow && window.wxNow.temp != null) && typeof window.wxQuery === 'function') {
        var la = null, lo = null;
        try { la = parseFloat(lastLat); lo = parseFloat(lastLng); } catch (eL) {}
        if (!isFinite(la) || !isFinite(lo)) {
          try { la = RK_WX_FALLBACK.lat; lo = RK_WX_FALLBACK.lng; } catch (eF) { la = 37.3345; lo = 126.8636; }
        }
        setTimeout(function () {
          try { window.wxQuery(la, lo, function () { try { paintGateWx(); } catch (e1) {} }); } catch (e2) {}
        }, 900);
      }
    } catch (eWx1) {}
    try {
      new MutationObserver(function () { try { paintGateWx(); } catch (e3) {} })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-rkwx'] });
    } catch (eWx2) {}

    patchOnce();

    /* 무대 첫 터치 — 영상 재생 + 소리 켜기 */
    var stageEl = G.root.querySelector('.gt-stage');
    if (stageEl) {
      stageEl.addEventListener('pointerdown', function () { try { firstTouch(); } catch (e) {} }, { passive: true });
    }
    /* v617 — 모니터 안 채널 줄: 개별 채널 8개(한 줄 가로 스크롤)를 누르면 그 채널이 모니터에서 바로 바뀐다.
       손가락 좌우 스와이프 = 가로 스크롤(관성 포함). 스와이프 직후의 잘못된 선택은 막는다. */
    var chstrip = $('gt-chstrip');
    if (chstrip) {
      chstrip.classList.add('rk-sw');
      (function (el) {
        var drag = null, raf = 0;
        function glide(v) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          var step2 = function () {
            if (Math.abs(v) < 0.05) { raf = 0; return; }
            el.scrollLeft -= v;
            v *= 0.93;
            raf = requestAnimationFrame(step2);
          };
          raf = requestAnimationFrame(step2);
        }
        el.addEventListener('pointerdown', function (ev) {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, sl: el.scrollLeft, dx: 0, v: 0, t: performance.now(), moved: 0 };
        }, { passive: true });
        el.addEventListener('pointermove', function (ev) {
          if (!drag || ev.pointerId !== drag.id) return;
          var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
          if (!drag.moved) {
            if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return;
            drag.moved = 1;
            try { el.setPointerCapture(ev.pointerId); } catch (e0) {}
          }
          var now = performance.now(), dt = Math.max(1, now - drag.t);
          drag.v = (dx - drag.dx) / dt;
          drag.t = now;
          drag.dx = dx;
          el.scrollLeft = drag.sl - dx;
          if (ev.cancelable) { try { ev.preventDefault(); } catch (e1) {} }
        }, { passive: false });
        function end(ev) {
          if (!drag || (ev && ev.pointerId != null && ev.pointerId !== drag.id)) return;
          var moved = drag.moved, v = drag.v * 16;
          drag = null;
          if (!moved) return;
          el.__rkSkipClick = Date.now();
          glide(Math.max(-12, Math.min(12, v)));
        }
        el.addEventListener('pointerup', end);
        el.addEventListener('pointercancel', end);
        el.addEventListener('pointerleave', end);
      })(chstrip);
      chstrip.addEventListener('click', function (ev) {
        if (chstrip.__rkSkipClick && Date.now() - chstrip.__rkSkipClick < 450) {
          ev.preventDefault(); ev.stopPropagation(); return;
        }
        var b = ev.target && ev.target.closest ? ev.target.closest('.gt-chb') : null;
        if (!b) return;
        ev.preventDefault();
        ev.stopPropagation();
        var k = b.getAttribute('data-ch');
        try { firstTouch(); } catch (e0) {}
        var btns = chstrip.querySelectorAll('.gt-chb');
        for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i] === b);
        /* v621 — 8개 채널 모두 TV 판(#rk-tv611)의 play() 하나로 넘긴다(유튜브·라디오는 그 안에서 tv-extra 판으로 연결) */
        call(function () { return window.rkTV611 && window.rkTV611.open(k); });
      });
    }

    /* 레키 터치 → 간지럼 → 대화방 */
    if (G.rk) {
      G.rk.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); tickle(); });
      G.rk.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tickle(); }
      });
    }
    /* 관리자 잠금(20번) */
    var lockGo = $('gt-lock-go'), lockX = $('gt-lock-x'), lockPin = $('gt-lock-pin');
    if (lockGo) lockGo.addEventListener('click', function (ev) { ev.preventDefault(); gateBillTry(); });
    if (lockX) lockX.addEventListener('click', function (ev) { ev.preventDefault(); gateBillCancel(); });
    if (lockPin) lockPin.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); gateBillTry(); } });

    /* 사운드 */
    if (G.snd) {
      G.snd.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        /* v702 — TV 판이 홍보영상을 맡는 동안에는 숨은 gt-vid 대신 TV 판 소리를 꾸제다 */
        if (gatePromoOnTV()) {
          var on = !G.sound;
          G.sound = on;
          try { ls('rk_gate_snd_v604', on ? '1' : '0'); } catch (eTS) {}
          parkGateVideo();
          tvSound(on);
          paintSnd();
          return;
        }
        if (G.sound) soundOff(); else soundOn();
      });
    }
    /* v609(#94670) — 대표 메인 모니터는 **기본이 소리 켜짐**.
       지난번에 [소리 끄기]를 눌러 둔 폰만 꺼진 상태로 시작한다. */
    if (ls('rk_gate_snd_v604') === '0' || !wantsSound()) soundOff();
    else {
      G.sound = true;                 /* 표시·의도는 켜짐. 실제 유음은 시도하고, 막히면 첫 터치에 */
      paintSnd();
      setTimeout(function () { try { if (G.root && !G.root.hidden) soundOn(); } catch (e) {} }, 2500);
      /* 화면 아무 곳이나 첫 터치 — 자동재생 정책으로 막힌 소리를 그 순간 푼다 */
      var once = function () {
        document.removeEventListener('pointerdown', once, true);
        setTimeout(function () { try { if (G.sound && G.vid && (G.vid.muted || G.vid.paused) && !briefOn()) soundOn(); } catch (e) {} }, 0);
      };
      document.addEventListener('pointerdown', once, true);
    }
    /* 인사 바 — 오른쪽 [음성 대화] 단추, 글씨, 레키 모두 '말로 대화' 시작 */
    var sayBtn = $('gt-hello-say');
    if (sayBtn) sayBtn.addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      firstTouch();
      openTalk('hello');
    });
    var helloTx = G.root.querySelector('.gt-hello-tx');
    if (helloTx) helloTx.addEventListener('click', function (ev) { ev.preventDefault(); openTalk('hello'); });
    /* 긴막대 어디를 눌러도 음성 대화 — 단추·레키는 각자 함수가 있으니 건너뛴다 */
    var helloBar = G.root.querySelector('.gt-hello');
    if (helloBar) helloBar.addEventListener('click', function (ev) {
      var tg = ev.target;
      try {
        if (tg && tg.closest && (tg.closest('.gt-hello-say') || tg.closest('.gt-rk'))) return;
      } catch (eH0) {}
      ev.preventDefault();
      firstTouch();
      openTalk('hello');
    });
    $('gt-b-multi').addEventListener('click', function (ev) {
      ev.preventDefault();
      /* v725 — "튕김" 고침.
         ① 대문을 내린 뒤 곧바로(예전처럼 40ms 미루지 않고) 방을 연다.
         ② 여는 동안은 rkGateHold 가 대문 되살림 안전망을 참아 준다 — 이게 없으면 방이 화면에
            뜨기 전에 대문이 되살아나 방이 튕겨 나갔다(사장님 실기기 제보).
         ③ 방·4분할 모듈은 그때 처음 불러오는 경우가 있어 실서버·폰에서 몇백 ms~수 초 걸린다.
            그래서 "4분할 판이 실제로 설 때까지" 짧게 다시 시도한다(최대 약 5초). */
      if (window.rkGateHold) window.rkGateHold(2600);
      hide();
      var tries = 0;
      var cellN = function () {
        try {
          var w = document.getElementById('vs-wall');
          return w ? w.querySelectorAll(':scope > .vs-tv').length : 0;
        } catch (e) { return 0; }
      };
      var layOf = function () {
        try { var v = document.getElementById('rk-vs'); return v ? (v.getAttribute('data-rklay') || '') : ''; } catch (e) { return ''; }
      };
      var fill = function () {
        tries++;
        var v = null;
        try { v = document.getElementById('rk-vs'); } catch (e0) {}
        if (!v || v.hidden || !v.classList.contains('on')) {
          try { if (window.rkVsOpen) window.rkVsOpen(); } catch (eM0) {}
        }
        try { if (window.rkTvLayout) window.rkTvLayout(4); } catch (eM2) {}
        try { if (window.rkTvOpen) window.rkTvOpen('main'); } catch (eM3) {}
        var laid = (layOf() === '4' || layOf() === 'ch4');
        var ok = (cellN() >= 4) || laid;
        var vis = false;
        try { var vv = document.getElementById('rk-vs'); vis = !!(vv && !vv.hidden && vv.classList.contains('on')); } catch (e1) {}
        if (ok && vis) return;
        if (tries < 24) {
          if (window.rkGateHold) window.rkGateHold(1200);
          setTimeout(fill, 200);
        }
      };
      fill();
    });
    $('gt-b-home').addEventListener('click', function (ev) {
      ev.preventDefault();
      /* 레키홈 = 레키 호출 — 다른 화면에 있으면 대문으로 돌아오고, 바로 레키 음성 호출 */
      try { window.rkTopClose && window.rkTopClose(ev); } catch (e) {}
      try { window.rkVsEnd && window.rkVsEnd(); } catch (e2) {}
      show();
      goPage(0);
      setTimeout(function () {
        if (!call(function () { window.rkVsOpen(); })) call(function () { openVoice(); });
        try { if (typeof rkMicPrewarm === 'function') rkMicPrewarm(); } catch (e3) {}
        say('레키 여기 있습니다. 무엇이든 말씀하세요.');
      }, 140);
    });
    $('gt-b-back').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (call(function () { if (window.rkInAppBack) return window.rkInAppBack(); })) return;
      try { window.history.back(); } catch (e) {}
    });
    var appBtn = $('gt-app');
    if (appBtn) appBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      hide();
      try { window.rkTopClose && window.rkTopClose(ev); } catch (e) {}
    });

    /* 스와이프 — 페이지 위치에 맞춰 장 표시·영역 갱신 */
    if (G.pagesEl) {
      var t = 0;
      G.pagesEl.addEventListener('scroll', function () {
        if (t) clearTimeout(t);
        t = setTimeout(function () {
          var w = G.pagesEl.clientWidth || 1;
          var ix = Math.round(G.pagesEl.scrollLeft / w);
          if (ix !== G.pageIx) syncPage(ix);
        }, 70);
      }, { passive: true });
      /* 마우스로 끌어 넘기기(PC) */
      var drag = null;
      G.pagesEl.addEventListener('pointerdown', function (ev) {
        if (ev.pointerType !== 'mouse') return;
        drag = { x: ev.clientX, l: G.pagesEl.scrollLeft, moved: 0 };
      });
      G.pagesEl.addEventListener('pointermove', function (ev) {
        if (!drag) return;
        var dx = ev.clientX - drag.x;
        if (Math.abs(dx) > 4) { drag.moved = 1; G.pagesEl.scrollLeft = drag.l - dx; }
      });
      var endDrag = function () {
        if (!drag) return;
        var w = G.pagesEl.clientWidth || 1;
        goPage(Math.round(G.pagesEl.scrollLeft / w));
        drag = null;
      };
      G.pagesEl.addEventListener('pointerup', endDrag);
      G.pagesEl.addEventListener('pointerleave', endDrag);
      G.pagesEl.addEventListener('pointercancel', endDrag);
      /* PC 키보드 ← → */
      document.addEventListener('keydown', function (ev) {
        if (!G.root || G.root.hidden) return;
        if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
        var tg = ev.target;
        if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
        if (ev.key === 'ArrowRight') { goPage(G.pageIx + 1); ev.preventDefault(); }
        else if (ev.key === 'ArrowLeft') { goPage(G.pageIx - 1); ev.preventDefault(); }
      }, true);
    }

    /* 날씨·시간대 — 주기적으로 앱 상태를 따라간다 */
    paintSky();
    setInterval(function () { if (G.root && !G.root.hidden) paintSky(); }, 60000);
    document.addEventListener('visibilitychange', function () {
      if (!G.root) return;
      if (document.hidden) pauseAllVideos();
      else if (!G.root.hidden) { paintSky(); syncPage(G.pageIx || 0); }
    });

    /* 첫 화면 — 준비되면 대문을 연다 */
    var opened = false;
    var open = function () {
      if (opened) return;
      opened = true;
      try { show(); } catch (e) {}
    };
    try {
      if (document.body.classList.contains('booting')) {
        var mo = new MutationObserver(function () {
          if (!document.body.classList.contains('booting')) { mo.disconnect(); setTimeout(open, 220); }
        });
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        setTimeout(open, 5200);
      } else {
        setTimeout(open, 260);
      }
    } catch (e3) { setTimeout(open, 600); }

    try { if (G.root) G.root.setAttribute('data-ready', '1'); } catch (e4) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);

  /* v609(#95060) 안전장치 — 어떤 이유로 대문이 못 떠도 옛 본문이 영영 감춰지지 않게 9초 뒤 푼다 */
  setTimeout(function () {
    try { document.documentElement.classList.remove('rk-firstpaint'); } catch (eFP2) {}
  }, 9000);

  /* 앱의 첫 화면 「닫기」는 대문으로 돌아온다 */
  setTimeout(function () {
    try {
      if (window.__rkTopClosePatched) return;
      window.__rkTopClosePatched = 1;
      var f0 = window.rkTopClose;
      if (typeof f0 !== 'function') return;
      window.rkTopClose = function () {
        var r = f0.apply(this, arguments);
        setTimeout(function () { try { if (G.root) show(); } catch (e) {} }, 60);
        return r;
      };
    } catch (e) {}
  }, 1200);
})();

/* ── assets/rekki-realtime.js ── */
/*! rekki-realtime.js — 렉카연대 24시 레키 「초고속 실시간 음성」 독립 모듈 (v605)
 * ══════════════════════════════════════════════════════════════════════════════
 *  무엇을 하나
 *   · Cloudflare Worker(rekka-ai-proxy) `/realtime-token` 에서 임시 client_secret 을 받아
 *     OpenAI Realtime(gpt-realtime-2.1-mini)에 WebRTC 로 직통 연결한다(0.3초 즉답·끼어들기).
 *   · 레키의 Function Call(open_channel · call_phone · open_nav · open_doc ·
 *     set_rekki_motion · get_app_context · run_app_action)을 24시 앱의 기존 함수
 *     (rkTvVoiceCmd · rkTvChannel · rkPhoneAskGo · rkTaxOpen …)로 그대로 넘겨 실행한다.
 *   · 레키의 표정·몸짓(rkSetRekkiMood)을 CSS 모션 엔진으로 움직인다 — mood 12 × action 35
 *     × 세기·속도·무작위 변주로 수만 가지 연출. 비상깜빡이(hazard_blink) 포함.
 *   · 비용 안전장치: 무발화 자동 종료 · 1회 최대 통화시간 안내·자동 종료 · 토큰 만료 감시.
 *
 *  앱에 붙이는 법 (v604 대문 작업이 끝난 뒤 index.html 에서 — 이 모듈은 스스로 아무것도 하지 않는다)
 *    <script src="assets/rekki-realtime.js" defer></script>
 *    <script>RekkiRealtime.mountToggle();</script>      // #rk-vs 머리줄에 [실시간 모드] 토글 생성
 *    RekkiRealtime.start() / .stop() / .toggle() / .state() / .motions()
 *
 *  ※ 이 파일은 index.html 을 전혀 건드리지 않는다. 스크립트가 로드되어도 start() 를 부를 때만
 *    마이크·통화가 열린다(자동 실행 없음).
 * ══════════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  var VERSION = 'v605.1';
  var DEFAULT_TOKEN_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/realtime-token';
  var AUDIO_ID = 'rk-rt2-audio';
  var HZ_ID = 'rk-hz';
  var MOOD_ID = 'rk-mood';

  var DEFAULTS = {
    tokenUrl: DEFAULT_TOKEN_URL,
    model: '',              /* 비우면 Worker 기본값(gpt-realtime-2.1-mini) */
    voice: '',              /* 비우면 Worker 기본값(marin — 사장님이 고른 레키 목소리) */
    vad: null,              /* {threshold, prefix_padding_ms, silence_duration_ms} */
    context: null,          /* {locationName, lat, lng, weatherText, bizText, appMode} */
    idleStopMs: 45000,      /* 무발화(아무 말 없음) 자동 종료 — 기본 45초 */
    maxMs: 300000,          /* 1회 최대 통화 5분 */
    warnBeforeMs: 60000,    /* 종료 1분 전 안내 */
    autoGreet: true,        /* 연결되면 레키가 먼저 한 마디 */
    greetText: '안녕하세요, 24시 레키입니다! 편하게 말씀하세요.',
    motionOnVoice: true,    /* 레키 답변 낱말로 표정 자동 연출 */
    stopWhenHiddenMs: 0,    /* 0 = 화면 꺼짐으로 끄지 않음(원하면 60000 등) */
    onEvent: null           /* function (name, data) — 앱이 상태를 화면에 그릴 때 */
  };

  /* ── 상태 ─────────────────────────────────────────────────────────────── */
  var S = {
    on: false, connecting: false, reason: '',
    startedAt: 0, lastVoiceAt: 0, expiresAt: 0,
    pc: null, dc: null, stream: null, audio: null, ac: null,
    model: '', voice: '', tools: [], token: '',
    opts: null, tick: 0, warned: false, greetSent: false,
    heards: 0, said: 0, calls: {}, motion: 0, mood: '', hiddenAt: 0,
    mouth: 0, mouthForce: 0, mouthT: 0, lastSoundAt: 0, userTalking: false
  };

  /* 음성-자막 1:1 타자기 — 말이 나오는 속도에 맞춰 글자가 한 글자씩 찍힌다 */
  var TT = { full: '', shown: 0, done: false, timer: 0, lastN: -1, last: 0 };

  function now() { return Date.now(); }
  function fx(n) { return (typeof global[n] === 'function') ? global[n] : null; }
  function el(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function txt(v) { return String(v == null ? '' : v); }

  var GEVENT = null;      /* start() 전에도 상태를 받을 수 있게 — RekkiRealtime.on(fn) */
  function emit(name, data) {
    var d = data || {};
    d.at = now(); d.version = VERSION;
    var cb = (S.opts && typeof S.opts.onEvent === 'function') ? S.opts.onEvent : GEVENT;
    try { if (typeof cb === 'function') cb(name, d); } catch (e0) {}
    try {
      if (typeof global.CustomEvent === 'function') {
        global.dispatchEvent(new global.CustomEvent('rekki-realtime:' + name, { detail: d }));
      }
    } catch (e1) {}
    return d;
  }

  /* ── 앱 화면에 말 걸기(자막·토스트·말풍선) ───────────────────────────── */
  function sub(t) {
    t = txt(t);
    var f = fx('rkVsSub');
    if (f) { try { f(t); return; } catch (e0) {} }
    var i = el('v-input');
    if (i) { try { i.value = t; } catch (e1) {} }
  }
  function heard(t) {
    t = txt(t).trim();
    if (!t) return;
    var f = fx('rkVsHeard');
    if (f) { try { f(t); return; } catch (e0) {} }
  }
  function bubble(who, t) {
    var f = fx('addBub');
    if (!f) return;
    try {
      var ec = fx('enterChat'); if (ec) ec();
      f(who, txt(t));
    } catch (e0) {}
  }
  function toast(t) {
    var f = fx('setToast');
    if (f) { try { f(txt(t)); return; } catch (e0) {} }
    sub(txt(t));
  }
  function setState(st) {
    var f = fx('rkVsSet');
    if (f) { try { f(st); return; } catch (e0) {} }
  }
  function openRoom() {
    var f = fx('rkVsOpen');
    if (f) { try { f(); return; } catch (e0) {} }
  }
  function fmtLeft(ms) {
    var s = Math.max(0, Math.round(ms / 1000));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }

  /* ══ ① 표정·모션 엔진 ═══════════════════════════════════════════════════
     사장님 지시(2026-12-15): "레키는 조금더 많은 연출이 가능하도록 해줘. 움직임에도 수만가지 경우"
     + "비상깜빡이도 꼭".  mood(표정) 12 × action(몸짓) 35 × 세기(0~100) × 속도(3) × 무작위 변주
     = 수만 가지 조합. 기존 3D 영상 엔진(rkRekki3D)·2D 얼굴(rkFaceWow/rkFaceSmirk)과도 맞물린다. */

  var MOODS = {
    joy:      { clip: 'happy',   color: '#ffd54a' },
    laugh:    { clip: 'happy',   color: '#ffcf3f' },
    curious:  { clip: '',        color: '#5ec8ff' },
    surprise: { clip: '',        color: '#b98bff' },
    think:    { clip: '',        color: '#7fb3ff' },
    cheer:    { clip: 'happy',   color: '#ffb02e' },
    playful:  { clip: 'happy',   color: '#ff86c8' },
    calm:     { clip: '',        color: '#8fd3ff' },
    empathy:  { clip: 'empathy', color: '#7fc4e8' },
    urgent:   { clip: 'empathy', color: '#ff6b4a' },
    hazard:   { clip: 'empathy', color: '#ffb02e' },
    sleepy:   { clip: '',        color: '#9aa7ff' },
    sad:      { clip: 'empathy', color: '#8fc3ff' },   /* 슬픔 — 눈물 연출과 함께 */
    hear:     { clip: '',        color: '#9be7ff' }    /* 못 들었어? 귀 쫑긋(경청) */
  };

  /* action → { kf:키프레임 이름, sel:움직일 요소('' = 레키 몸통), ms:기본 길이, face:2D 얼굴 연출 } */
  var ACTIONS = {
    idle:          { kf: '',           ms: 0 },
    nod:           { kf: 'rkM-nod',    ms: 700 },
    shake:         { kf: 'rkM-shake',  ms: 700 },
    tilt:          { kf: 'rkM-tilt',   ms: 900 },
    bounce:        { kf: 'rkM-bounce', ms: 800 },
    hop:           { kf: 'rkM-hop',    ms: 900 },
    sway:          { kf: 'rkM-sway',   ms: 1100 },
    lean:          { kf: 'rkM-lean',   ms: 1000 },
    wave:          { kf: 'rkM-wave',   ms: 1200 },
    point:         { kf: 'rkM-point',  ms: 900 },
    scan:          { kf: 'rkM-scan',   ms: 1400 },
    look_around:   { kf: 'rkM-scan',   ms: 1600 },
    look_left:     { kf: 'rkM-left',   ms: 900 },
    look_right:    { kf: 'rkM-right',  ms: 900 },
    zoom_in:       { kf: 'rkM-zin',    ms: 900 },
    zoom_out:      { kf: 'rkM-zout',   ms: 900 },
    spin:          { kf: 'rkM-spin',   ms: 1000 },
    wobble:        { kf: 'rkM-wobble', ms: 900 },
    stretch:       { kf: 'rkM-stretch', ms: 1100 },
    shiver:        { kf: 'rkM-shiver', ms: 800 },
    clap:          { kf: 'rkM-clap',   ms: 800 },
    thumb:         { kf: 'rkM-thumb',  ms: 900, face: 'smirk' },
    heart:         { kf: 'rkM-heart',  ms: 1200 },
    laugh:         { kf: 'rkM-laugh',  ms: 1000, face: 'smirk' },
    cry:           { kf: 'rkM-cry',    ms: 1200 },
    surprise_jump: { kf: 'rkM-jump',   ms: 900, face: 'wow' },
    sleepy:        { kf: 'rkM-sleepy', ms: 1800 },
    wake:          { kf: 'rkM-wake',   ms: 700, face: 'wow' },
    run:           { kf: 'rkM-run',    ms: 1000 },
    brake:         { kf: 'rkM-brake',  ms: 900 },
    hazard_blink:  { kf: 'rkM-brake',  ms: 2600, hz: 'hazard' },   /* 비상깜빡이 */
    /* 사장님 지시 시그니처 연출(2026-12-15) */
    sad_tear:      { kf: 'rkM-cry',    ms: 2600, fx: 'tears', face: 'cry' },   /* 눈물이 눈 옆으로 튀어나감 */
    big_laugh:     { kf: 'rkM-laugh',  ms: 1600, fx: 'laugh', face: 'smirk' }, /* 입이 크게 벌어지는 호탕한 웃음 */
    ear_perk:      { kf: 'rkM-tilt',   ms: 1500, fx: 'perk' },                 /* 귀(사이드미러) 쫑긋 */
    ear_twitch:    { kf: 'rkM-tilt',   ms: 1300, fx: 'twitch' },               /* 귀 쫑긋쫑긋 */
    idle_wait:     { kf: '',           ms: 3200, fx: 'idlermouth' },           /* 대기 — 입술 실룩실룩 */
    mouth_twitch:  { kf: '',           ms: 3200, fx: 'idlermouth' },           /* 대기 — 입술 실룩실룩(같은 연출) */
    lamp_pulse:    { kf: '',           ms: 2200, hz: 'lamp' },
    headlight_flash:{ kf: '',          ms: 900,  hz: 'flash' },
    wheel_spin:    { kf: 'rkM-spin',   ms: 1200, sel: 'hands' },
    tow_hook:      { kf: 'rkM-hook',   ms: 1500, sel: 'hook' }
  };

  var CSS = [
    /* 레키 몸통(#vs-hero-in) 움직임 — 세기(--rk-a)·무작위 기울기(--rk-r)·무작위 흔들림(--rk-x) */
    '#rk-vs .vs-hero-in.rk-mo{will-change:transform;transform-origin:50% 92%;}',
    '@keyframes rkM-nod{0%,100%{transform:none}45%{transform:translateY(calc(3px * var(--rk-a,1))) rotate(calc(1.4deg * var(--rk-a,1)));}}',
    '@keyframes rkM-shake{0%,100%{transform:none}25%{transform:translateX(calc(-5px * var(--rk-a,1)));}75%{transform:translateX(calc(5px * var(--rk-a,1)));}}',
    '@keyframes rkM-tilt{0%,100%{transform:none}35%,65%{transform:rotate(calc(var(--rk-r,-7deg) * var(--rk-a,1)));}}',
    '@keyframes rkM-bounce{0%,100%{transform:none}30%{transform:translateY(calc(-9px * var(--rk-a,1)));}60%{transform:translateY(calc(-3px * var(--rk-a,1)));}}',
    '@keyframes rkM-hop{0%,100%{transform:none}22%{transform:translateY(calc(-17px * var(--rk-a,1)));}52%{transform:translateY(0);}72%{transform:translateY(calc(-8px * var(--rk-a,1)));}}',
    '@keyframes rkM-sway{0%,100%{transform:none}25%{transform:rotate(calc(3.4deg * var(--rk-a,1))) translateX(calc(-3px * var(--rk-a,1)));}75%{transform:rotate(calc(-3.4deg * var(--rk-a,1))) translateX(calc(3px * var(--rk-a,1)));}}',
    '@keyframes rkM-lean{0%,100%{transform:none}50%{transform:rotate(calc(6deg * var(--rk-a,1))) translateX(calc(5px * var(--rk-a,1)));}}',
    '@keyframes rkM-wave{0%,100%{transform:none}20%,60%{transform:rotate(calc(-4deg * var(--rk-a,1)));}40%,80%{transform:rotate(calc(4deg * var(--rk-a,1)));}}',
    '@keyframes rkM-point{0%,100%{transform:none}42%{transform:translateX(calc(-8px * var(--rk-a,1))) rotate(calc(-3deg * var(--rk-a,1)));}}',
    '@keyframes rkM-scan{0%,100%{transform:none}20%{transform:translateX(calc(-11px * var(--rk-a,1))) rotate(calc(-2deg * var(--rk-a,1)));}55%{transform:translateX(calc(11px * var(--rk-a,1))) rotate(calc(2deg * var(--rk-a,1)));}80%{transform:translateX(0);}}',
    '@keyframes rkM-left{0%,100%{transform:none}45%{transform:translateX(calc(-9px * var(--rk-a,1))) rotate(calc(-5deg * var(--rk-a,1)));}}',
    '@keyframes rkM-right{0%,100%{transform:none}45%{transform:translateX(calc(9px * var(--rk-a,1))) rotate(calc(5deg * var(--rk-a,1)));}}',
    '@keyframes rkM-zin{0%,100%{transform:none}55%{transform:scale(calc(1 + 0.06 * var(--rk-a,1)));}}',
    '@keyframes rkM-zout{0%,100%{transform:none}55%{transform:scale(calc(1 - 0.05 * var(--rk-a,1)));}}',
    '@keyframes rkM-spin{0%{transform:none}100%{transform:rotate(360deg);}}',
    '@keyframes rkM-wobble{0%,100%{transform:none}15%{transform:rotate(calc(6deg * var(--rk-a,1)));}35%{transform:rotate(calc(-6deg * var(--rk-a,1)));}55%{transform:rotate(calc(4deg * var(--rk-a,1)));}75%{transform:rotate(calc(-4deg * var(--rk-a,1)));}}',
    '@keyframes rkM-stretch{0%,100%{transform:none}50%{transform:scaleY(calc(1 + 0.05 * var(--rk-a,1))) translateY(calc(-5px * var(--rk-a,1)));}}',
    '@keyframes rkM-shiver{0%,100%{transform:none}20%,60%{transform:translateX(calc(-2.4px * var(--rk-a,1))) rotate(calc(-1.2deg * var(--rk-a,1)));}40%,80%{transform:translateX(calc(2.4px * var(--rk-a,1))) rotate(calc(1.2deg * var(--rk-a,1)));}}',
    '@keyframes rkM-clap{0%,100%{transform:none}25%,75%{transform:scale(calc(1 + 0.035 * var(--rk-a,1)));}50%{transform:scale(calc(1 - 0.01 * var(--rk-a,1)));}}',
    '@keyframes rkM-thumb{0%,100%{transform:none}40%{transform:translateY(calc(-6px * var(--rk-a,1))) rotate(calc(-2deg * var(--rk-a,1)));}}',
    '@keyframes rkM-heart{0%,100%{transform:none}35%{transform:translateY(calc(-8px * var(--rk-a,1))) scale(calc(1 + 0.035 * var(--rk-a,1)));}70%{transform:translateY(0);}}',
    '@keyframes rkM-laugh{0%,100%{transform:none}15%{transform:translateY(calc(-5px * var(--rk-a,1)));}30%{transform:translateY(0);}45%{transform:translateY(calc(-4px * var(--rk-a,1)));}60%{transform:translateY(0);}75%{transform:translateY(calc(-2px * var(--rk-a,1)));}}',
    '@keyframes rkM-cry{0%,100%{transform:none}50%{transform:translateY(calc(5px * var(--rk-a,1))) rotate(calc(-2deg * var(--rk-a,1)));}}',
    '@keyframes rkM-jump{0%,100%{transform:none}18%{transform:translateY(calc(-22px * var(--rk-a,1))) scale(calc(1 + 0.03 * var(--rk-a,1)));}46%{transform:translateY(0);}62%{transform:translateY(calc(-7px * var(--rk-a,1)));}}',
    '@keyframes rkM-sleepy{0%,100%{transform:none}50%{transform:translateY(calc(6px * var(--rk-a,1))) rotate(calc(1.6deg * var(--rk-a,1)));}}',
    '@keyframes rkM-wake{0%,100%{transform:none}25%{transform:translateY(calc(-11px * var(--rk-a,1))) rotate(calc(-3deg * var(--rk-a,1)));}}',
    '@keyframes rkM-run{0%,100%{transform:none}25%{transform:translateX(calc(9px * var(--rk-a,1))) rotate(calc(-2deg * var(--rk-a,1)));}50%{transform:translateY(calc(-4px * var(--rk-a,1)));}75%{transform:translateX(calc(-6px * var(--rk-a,1)));}}',
    '@keyframes rkM-brake{0%,100%{transform:none}22%{transform:translateX(calc(7px * var(--rk-a,1))) rotate(calc(2deg * var(--rk-a,1)));}48%{transform:translateX(calc(-4px * var(--rk-a,1))) rotate(calc(-1.4deg * var(--rk-a,1)));}72%{transform:none;}}',
    '@keyframes rkM-hook{0%,100%{transform:none}35%{transform:rotate(calc(-12deg * var(--rk-a,1)));}70%{transform:rotate(calc(8deg * var(--rk-a,1)));}}',
    /* 분위기 빛 — 표정 색을 레키 뒤에 은은하게 */'#rk-mood{position:absolute;inset:-8%;pointer-events:none;opacity:0;transition:opacity .4s ease;background:radial-gradient(58% 48% at 50% 46%,var(--rk-mood-c,#ffd54a) 0%,transparent 72%);mix-blend-mode:screen;}',
    /* 비상깜빡이 · 경광등 · 전조등 — 레키 얼굴 상자 위에 얹는 불빛(그림은 그대로) */
    '#rk-hz{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;display:none;z-index:6;}',
    '#rk-hz.on{display:block;}',
    '#rk-hz i{position:absolute;top:2.8%;width:5.4%;height:3.4%;border-radius:50%;background:#ffc247;box-shadow:0 0 12px 5px rgba(255,176,46,.75);opacity:0;}',
    '#rk-hz i.l{left:45.5%;}#rk-hz i.r{right:30.5%;}',
    '#rk-hz.hazard i.l{animation:rkHzL .44s steps(1,end) infinite;}',
    '#rk-hz.hazard i.r{animation:rkHzR .44s steps(1,end) infinite;}',
    '@keyframes rkHzL{0%,49%{opacity:1}50%,100%{opacity:.05}}',
    '@keyframes rkHzR{0%,49%{opacity:.05}50%,100%{opacity:1}}',
    '#rk-hz i.bar{left:42%;right:28%;top:1.4%;height:4px;border-radius:6px;background:linear-gradient(90deg,transparent,#ffc247,transparent);box-shadow:0 0 16px 3px rgba(255,194,71,.6);}',
    '#rk-hz.hazard i.bar,#rk-hz.lamp i.bar{animation:rkHzBar 1.1s ease-in-out infinite;}',
    '@keyframes rkHzBar{0%,100%{opacity:.22}50%{opacity:.92}}',
    '#rk-hz i.flash{left:6%;right:6%;top:auto;bottom:8%;height:34%;width:auto;border-radius:40% 40% 20% 20%;background:radial-gradient(60% 70% at 50% 100%,rgba(215,238,255,.85),transparent 70%);filter:blur(3px);}',
    '#rk-hz.flash i.flash{animation:rkHzFlash .9s ease-out 1;}',
    '@keyframes rkHzFlash{0%{opacity:0}18%{opacity:.95}45%{opacity:.25}70%{opacity:.8}100%{opacity:0}}',
    /* [실시간 모드] 토글 — 앱의 .vs-hbtn 모양 그대로 */'#rk-rt-toggle .rk-rt-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#94a3b8;margin-right:5px;vertical-align:1px;}',
    '#rk-rt-toggle[data-on="1"]{background:linear-gradient(135deg,#0ea5e9,#22d3ee);border-color:#0284c7;color:#04222f;font-weight:800;}',
    '#rk-rt-toggle[data-on="1"] .rk-rt-dot{background:#fff;box-shadow:0 0 7px 2px rgba(255,255,255,.95);animation:rkRtPulse 1.4s ease-in-out infinite;}',
    '@keyframes rkRtPulse{0%,100%{opacity:1}50%{opacity:.35}}',
    '@media (prefers-reduced-motion:reduce){#rk-vs .vs-hero-in.rk-mo{animation:none !important;}#rk-hz i,.rk-rt-toggle .rk-rt-dot{animation:none !important;}}',
    /* ── 실시간 입모양: 원격 오디오 음량(RMS) → --rekki-mouth-open (0~1) ──
       사장님 지시(2026-12-15): "말할 때 입 모양이 커서" — 크게 벌리고 부드럽게 오므린다 */
    '#rk-vs .vs-face,#rk-vs .vs-mouth{--rekki-mouth-open:0;}',
    '#rk-vs .vs-face .vs-mouth{transform:scaleY(calc(0.62 + var(--rekki-mouth-open,0) * 2.05));transform-origin:50% 14%;will-change:transform;}',
    '#rk-vs.rk-rt-on .vs-mouth i{animation:none !important;transform:scaleY(.94) !important;}',
    /* ── 슬플 때 눈물이 눈 옆으로 튀어나간다(sad_tear) ── */
    '#rk-tears{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;display:none;z-index:7;}',
    '#rk-tears.on{display:block;}',
    '#rk-tears i{position:absolute;top:30.6%;width:3.7%;height:6.6%;border-radius:60% 60% 58% 58%;background:radial-gradient(60% 55% at 40% 32%,#ffffff 0%,#e4f8ff 42%,#5ecbff 78%,#2b93cf 100%);box-shadow:0 0 12px 5px rgba(150,225,255,.9),0 0 3px 1px #fff;opacity:0;}',
    '#rk-tears i.l{left:33.6%;animation:rkTearL 1.05s ease-out infinite;}',
    '#rk-tears i.r{left:56.2%;animation:rkTearR 1.05s ease-out infinite;animation-delay:.22s;}',
    '@keyframes rkTearL{0%{opacity:0;transform:translate(0,0) scale(.45);}14%{opacity:1;transform:translate(-6px,4px) scale(1.05);}58%{opacity:.95;transform:translate(-26px,26px) scale(1.12);}100%{opacity:0;transform:translate(-42px,46px) scale(.7);}}',
    '@keyframes rkTearR{0%{opacity:0;transform:translate(0,0) scale(.45);}14%{opacity:1;transform:translate(6px,4px) scale(1.05);}58%{opacity:.95;transform:translate(26px,26px) scale(1.12);}100%{opacity:0;transform:translate(42px,46px) scale(.7);}}',
    /* ── 호탕한 웃음: 입이 크게 벌어진다(big_laugh) ── */
    '#rk-laugh{position:absolute;left:24.5%;top:55.6%;width:23.5%;height:9.6%;display:none;z-index:4;pointer-events:none;transform-origin:50% 26%;}',
    '#rk-laugh.on{display:block;animation:rkLaughOpen 1.5s cubic-bezier(.2,1.4,.4,1) 1 both;}',
    '#rk-laugh i{position:absolute;left:0;top:0;right:0;bottom:0;border-radius:50% 50% 48% 48%/46% 46% 56% 56%;background:radial-gradient(62% 62% at 50% 22%,#2b0d16 0%,#7d1f2e 66%,#b0455a 100%);box-shadow:inset 0 -4px 8px rgba(255,255,255,.16),0 0 10px rgba(0,0,0,.18);}',
    '#rk-laugh b{position:absolute;left:24%;right:24%;bottom:11%;height:36%;border-radius:50% 50% 46% 46%;background:linear-gradient(180deg,#ff9fb1,#e2536b);opacity:.95;}',
    '@keyframes rkLaughOpen{0%{transform:scale(.3,.16);opacity:0;}22%{transform:scale(1.1,1.16);opacity:1;}46%{transform:scale(1.02,1.04);opacity:1;}72%{transform:scale(1.08,1.12);opacity:1;}100%{transform:scale(1,1);opacity:1;}}',
    /* ── 귀(사이드미러) 쫑긋쫑긋 — 못 들었을 때 경청(ear_perk / ear_twitch) ── */
    '#rk-ears{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;display:none;z-index:5;}',
    '#rk-ears.on{display:block;}',
    '#rk-ears i{position:absolute;top:21.5%;width:7.4%;height:11%;border-radius:38% 38% 46% 46%;background:linear-gradient(158deg,#6fbcff,#1f6fd0 70%,#14508f);border:1px solid rgba(255,255,255,.6);box-shadow:0 2px 7px rgba(0,0,0,.28);transform-origin:50% 96%;}',
    '#rk-ears i.l{left:17.2%;}',
    '#rk-ears i.r{right:17.2%;}',
    '#rk-ears i::after{content:"";position:absolute;left:22%;top:18%;right:22%;bottom:26%;border-radius:40%;background:linear-gradient(160deg,rgba(225,245,255,.85),rgba(150,210,255,.5));box-shadow:inset 0 0 4px rgba(255,255,255,.7);}',
    '#rk-ears.perk i.l{animation:rkEarPerkL .95s cubic-bezier(.3,1.6,.45,1) 1 both;}',
    '#rk-ears.perk i.r{animation:rkEarPerkR .95s cubic-bezier(.3,1.6,.45,1) 1 both;}',
    '#rk-ears.twitch i.l{animation:rkEarTwL .3s ease-in-out 4;}',
    '#rk-ears.twitch i.r{animation:rkEarTwR .3s ease-in-out 4;animation-delay:.07s;}',
    '@keyframes rkEarPerkL{0%{transform:rotate(0) translateY(0)}55%{transform:rotate(19deg) translateY(-16%) scale(1.14)}100%{transform:rotate(11deg) translateY(-9%) scale(1.05)}}',
    '@keyframes rkEarPerkR{0%{transform:rotate(0) translateY(0)}55%{transform:rotate(-19deg) translateY(-16%) scale(1.14)}100%{transform:rotate(-11deg) translateY(-9%) scale(1.05)}}',
    '@keyframes rkEarTwL{0%,100%{transform:rotate(0)}45%{transform:rotate(17deg) translateY(-7%)}}',
    '@keyframes rkEarTwR{0%,100%{transform:rotate(0)}45%{transform:rotate(-17deg) translateY(-7%)}}',
    /* ── 아무 대답이 없거나 기다릴 때 입술이 실룩실룩(idle_wait / mouth_twitch) ──
       사장님 지시(2026-12-15): "아무 대답이 없거나 그럴 때는 입도 실룩실룩거리고" */
    '#rk-idlemouth{position:absolute;left:30.5%;top:60.0%;width:13.0%;height:4.4%;display:none;z-index:4;pointer-events:none;transform-origin:50% 50%;}',
    '#rk-idlemouth.on{display:block;}',
    '#rk-idlemouth i{position:absolute;left:20%;right:20%;top:30%;height:40%;border-radius:50%;background:#12202f;opacity:.72;animation:rkIdleLip 2.4s ease-in-out infinite;}',
    '#rk-idlemouth b{position:absolute;left:34%;right:34%;top:44%;height:18%;border-radius:50%;background:#7d2637;opacity:.55;animation:rkIdleLip 2.4s ease-in-out infinite;animation-delay:.12s;}',
    '@keyframes rkIdleLip{0%,100%{transform:scaleY(.45) translateY(0);}26%{transform:scaleY(1.35) translateY(-1px);}48%{transform:scaleY(.62) translateY(0);}72%{transform:scaleY(1.1) translateY(1px);}}'
  ].join('\n');

  var cssIn = false;
  function injectCss() {
    if (cssIn) return;
    cssIn = true;
    try {
      var st = document.createElement('style');
      st.id = 'rk-rt-css';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    } catch (e0) {}
  }

  function faceBox() { return el('vs-face'); }
  function bodyBox() {
    return el('vs-hero-in') || el('vs-face') || el('rk-vs');
  }
  /* 그림 상자에 딱 맞는 무대 — 얼굴 상자(#vs-face)는 그림보다 넓을 수 있어서(앱 CSS 는
     .vs-hero-img{height:100%;width:auto}) % 위치가 그림과 어긋난다. 그림 크기에 맞춰 얹는다. */
  function stage() {
    var face = el('vs-face');
    if (!face) return bodyBox();
    var img = face.querySelector('#vs-hero-img') || face.querySelector('img');
    var s = el('rk-stage');
    if (!s) {
      s = document.createElement('span');
      s.id = 'rk-stage';
      s.setAttribute('aria-hidden', 'true');
      try { face.appendChild(s); } catch (e0) { return face; }
    }
    try {
      var iw = (img && img.clientWidth) || face.clientWidth;
      var ih = (img && img.clientHeight) || face.clientHeight;
      var ix = img ? (img.offsetLeft || 0) : 0;
      var iy = img ? (img.offsetTop || 0) : 0;
      s.style.position = 'absolute';
      s.style.left = ix + 'px';
      s.style.top = iy + 'px';
      s.style.width = iw + 'px';
      s.style.height = ih + 'px';
      s.style.pointerEvents = 'none';
      s.style.zIndex = '6';
    } catch (e1) {}
    return s;
  }

  function ensureOverlay(id, cls, html, parent) {
    var n = el(id);
    if (n) return n;
    var p = parent;
    if (!p) return null;
    if (p === el('vs-face')) p = stage();
    n = document.createElement('span');
    n.id = id;
    n.className = cls || '';
    n.setAttribute('aria-hidden', 'true');
    if (html) n.innerHTML = html;
    try { p.appendChild(n); } catch (e0) { return null; }
    return n;
  }
  function rnd(a, b2) { return a + Math.random() * (b2 - a); }

  var motionT = 0, emoT = 0, hzT = 0, moodT = 0;

  /* 레키의 표정·몸짓을 실제로 움직인다. 반환값 = 실제로 움직였는지 */
  function playMotion(mood, action, intensity, opt) {
    opt = opt || {};
    mood = txt(mood || 'calm').toLowerCase();
    action = txt(action || 'idle').toLowerCase();
    if (!MOODS[mood]) mood = 'calm';
    if (!ACTIONS[action]) action = 'idle';
    var it = Number(intensity);
    if (!isFinite(it)) it = 55;
    it = Math.max(0, Math.min(100, it));
    var amp = 0.35 + (it / 100) * 0.95;                 /* 세기 → 움직임 크기 */
    var spd = /slow|느리/.test(txt(opt.speed)) ? 1.45 : (/fast|빠르/.test(txt(opt.speed)) ? 0.68 : 1);
    var a = ACTIONS[action];
    injectCss();
    S.motion++;
    S.mood = mood;

    /* ① 분위기 빛(표정 색) — 어느 동작에도 항상 */
    var box = bodyBox();
    var moodEl = ensureOverlay(MOOD_ID, '', '', box);
    if (moodEl) {
      try {
        moodEl.style.setProperty('--rk-mood-c', MOODS[mood].color);
        moodEl.style.opacity = String(0.16 + (it / 100) * 0.42);
        clearTimeout(moodT);
        moodT = setTimeout(function () { try { moodEl.style.opacity = '0'; } catch (e0) {} }, 2600 + it * 12);
      } catch (e1) {}
    }
    /* ② #rk-vs 에 표정 이름을 남긴다 — 앱 CSS·다른 스크립트가 참고할 수 있게 */
    try {
      var vs = el('rk-vs');
      if (vs) vs.setAttribute('data-rk-mood', mood);
    } catch (e2) {}

    /* ③ 기존 3D 영상 엔진(4클립: idle-listen·speaking·empathy·happy)과 맞물리기 */
    var rk = global.rkRekki3D;
    var clip = MOODS[mood].clip;
    if (rk && typeof rk.show === 'function') {
      try {
        if (clip) {
          rk.emo = clip;
          if (rk.live) rk.show(clip);
          clearTimeout(emoT);
          emoT = setTimeout(function () {
            try {
              if (rk.emo !== clip) return;
              rk.emo = '';
              var st = (el('rk-vs') || {}).getAttribute ? (el('rk-vs').getAttribute('data-st') || 'idle') : 'idle';
              if (rk.live) rk.show((st === 'answer' || st === 'speak') ? 'speaking' : 'idle-listen');
            } catch (e3) {}
          }, 8000);
        }
      } catch (e4) {}
    }

    /* ④ 2D 얼굴 연출(있으면) */
    try {
      if (a.face === 'wow' && fx('rkFaceWow')) fx('rkFaceWow')();
      if (a.face === 'smirk' && fx('rkFaceSmirk')) fx('rkFaceSmirk')();
    } catch (e5) {}

    /* ⑤ 몸짓(키프레임) — 몸통·손·고리 중 대상만 */
    var target = box;
    if (a.sel === 'hands') target = el('vs-hands') || box;
    else if (a.sel === 'hook') target = el('vs-hook') || box;
    var moved = false;
    if (a.kf && target) {
      try {
        clearTimeout(motionT);
        var old = target.getAttribute('data-rk-mo');
        if (old) target.classList.remove('rk-mo-' + old);
        target.classList.add('rk-mo');
        /* 무작위 변주 — 같은 동작도 매번 조금씩 다르게(수만 가지) */
        target.style.setProperty('--rk-a', amp.toFixed(3));
        target.style.setProperty('--rk-r', (Math.random() < 0.5 ? -1 : 1) * rnd(4, 9).toFixed(1) + 'deg');
        target.style.setProperty('--rk-x', rnd(-2, 2).toFixed(2) + 'px');
        var dur = Math.round(a.ms * spd * rnd(0.92, 1.12));
        target.style.animation = 'none';
        /* reflow → 같은 클래스를 다시 붙여도 처음부터 재생 */
        void target.offsetWidth;
        target.style.animation = a.kf + ' ' + dur + 'ms ' + (opt.speed === 'slow' ? 'ease-in-out' : 'cubic-bezier(.34,1.4,.5,1)') + ' 1 both';
        target.setAttribute('data-rk-mo', action);
        motionT = setTimeout(function () {
          try { target.style.animation = ''; target.classList.remove('rk-mo'); } catch (e6) {}
        }, dur + 60);
        moved = true;
      } catch (e7) {}
    }

    /* ⑥-a 감정 오버레이 — 눈물·큰 입·귀 쫑긋 (사장님 지시 시그니처 연출) */
    if (a.fx) {
      var fb2 = stage() || faceBox() || box;
      var ov = null, cls = '', html = '';
      if (a.fx === 'tears') { ov = ensureOverlay('rk-tears', '', '<i class="l"></i><i class="r"></i>', fb2); cls = 'on'; }
      else if (a.fx === 'laugh') { ov = ensureOverlay('rk-laugh', '', '<i></i><b></b>', fb2); cls = 'on'; }
      else if (a.fx === 'perk' || a.fx === 'twitch') { ov = ensureOverlay('rk-ears', '', '<i class="l"></i><i class="r"></i>', fb2); cls = 'on ' + a.fx; }
      else if (a.fx === 'idlermouth') { ov = ensureOverlay('rk-idlemouth', '', '<i></i><b></b>', fb2); cls = 'on'; }
      if (ov) {
        try {
          clearTimeout(ov._rkT);
          ov.className = '';
          void ov.offsetWidth;                       /* 같은 연출을 다시 붙여도 처음부터 */
          ov.className = cls;
          ov.style.opacity = String(0.7 + (it / 100) * 0.3);
          var dur2 = Math.round(a.ms * spd);
          ov._rkT = setTimeout(function () { try { ov.className = ''; } catch (e10) {} }, dur2);
          moved = true;
          /* big_laugh 는 입 벌림도 함께 크게 — 말이 없어도 입이 벌어진 것처럼 */
          if (a.fx === 'laugh') { S.mouthForce = 1; setTimeout(function () { S.mouthForce = 0; }, Math.min(1200, dur2)); }
        } catch (e11) {}
      }
    }

    /* ⑥ 불빛(비상깜빡이·경광등·전조등) */
    if (a.hz) {
      var fb = stage() || faceBox() || box;
      var hz = ensureOverlay(HZ_ID, '', '<i class="l"></i><i class="r"></i><i class="bar"></i><i class="flash"></i>', fb);
      if (hz) {
        try {
          hz.className = '';
          void hz.offsetWidth;
          hz.className = a.hz;                      /* hazard | lamp | flash */
          hz.style.opacity = String(0.55 + (it / 100) * 0.45);
          hz.classList.add('on');
          clearTimeout(hzT);
          hzT = setTimeout(function () {
            try { hz.className = ''; } catch (e8) {}
          }, Math.round(a.ms * spd));
          moved = true;
        } catch (e9) {}
      }
    }
    emit('motion', { mood: mood, action: action, intensity: it, speed: opt.speed || 'normal', moved: moved, combo: S.motion });
    return moved;
  }

  /* 앱 어디서든 부를 수 있는 이름 (사장님 지시의 rkSetRekkiMood) */
  function rkSetRekkiMood(mood, action, intensity, opt) {
    return playMotion(mood, action, intensity, opt);
  }

  /* 레키 답변 낱말 → 표정 자동 연출(서버가 set_rekki_motion 을 안 불렀을 때의 안전망) */
  /* 시그니처 연출 안전망 — 모델이 도구를 안 불러도 말의 뜻으로 반드시 보여 준다 */
  var SAD_RE = /안타깝|슬프|슬퍼|슬픔|눈물|삼가|위로|장례|돌아가셨|사망|크게 다쳤|부상당/;
  var BIGLAUGH_RE = /ㅋㅋ|크크|폭소|빵터|웃겨|웃기|껄껄|하하/;
  var NOLISTEN_RE = /잘 못 들|못 들었|다시 말|뭐라고|한 번 더 말|다시 한 번/;
  var EMPATHY_RE = /사고|고장|긴급|다쳤|다치|부상|위험|걱정|속상|힘들|지연|죄송|안타깝|피해|침수|폭설|화재|막혀|멈춰|고생|어렵|불가|안\s*돼|안되/;
  var HAPPY_RE = /해결|완료|도착|감사|고맙|반가|다행|축하|환영|도와드릴|찾았|확인됐|성공|기쁘|잘했|최고|가능해요|출발/;
  var HAZARD_RE = /비상|깜빡이|경광등|삼각대|119|긴급출동|사고\s*현장/;
  var CURIOUS_RE = /혹시|어떠세요|어떻게|아마|그쵸|맞죠|궁금/;
  var lastAuto = 0;
  function autoMotion(text, force) {
    if (!force && !(S.opts && S.opts.motionOnVoice)) return;
    var t = txt(text);
    if (!t || t.length < 4) return;
    if (now() - lastAuto < 900) return;
    lastAuto = now();
    if (HAZARD_RE.test(t)) { playMotion('hazard', 'hazard_blink', 92, { speed: 'fast' }); return; }
    if (SAD_RE.test(t)) { playMotion('sad', 'sad_tear', 78); return; }
    if (BIGLAUGH_RE.test(t)) { playMotion('laugh', 'big_laugh', 88); return; }
    if (NOLISTEN_RE.test(t)) { playMotion('hear', 'ear_twitch', 72); return; }
    if (EMPATHY_RE.test(t)) { playMotion('empathy', 'nod', 55); return; }
    if (HAPPY_RE.test(t)) { playMotion('joy', Math.random() < 0.5 ? 'bounce' : 'thumb', 68); return; }
    if (CURIOUS_RE.test(t)) { playMotion('curious', 'tilt', 45); return; }
    if (t.length > 40) { playMotion('calm', 'nod', 32); return; }
  }

  /* ══ ② 앱 기능 실행 (Function Call → 24시 앱) ═════════════════════════════
     앱의 말귀 통로(rkTvVoiceCmd)를 먼저 쓰고, 없으면 앱 함수를 직접 부른다. */

  var CH = {
    1: 'main', 2: 'cam', 3: 'map', 4: 'doc',
    5: 'cctv', 6: 'naver', 7: 'youtube', 8: 'ads',
    9: 'meet', 10: 'b2b', 11: 'join', 12: 'trans',
    13: 'admin', 14: 'bill', 15: 'guide', 16: 'talk',
    17: 'cctv', 18: 'traffic', 19: 'wx', 20: 'radio'
  };
  var CH_NAME = {
    1: '레키 AI', 2: '현장 카메라', 3: '실시간 위치', 4: '요금·서류',
    5: '도로 CCTV', 6: '네이버 검색', 7: '유튜브', 8: '홍보 TV·광고',
    9: '모임방·전국 관제', 10: '물류·B2B', 11: '무료 입점', 12: '외국인 통역',
    13: '관리자 인증', 14: '청구·정산표', 15: '이용설명서', 16: '톡톡박사',
    17: '내 주변 도로 영상', 18: '실시간 교통', 19: '노면·안개', 20: '라디오·음악'
  };

  function voiceCmd(q) {
    /* v711 — 모델이 "싹 지워/둘만 얘기"를 잘못 불러도 실제 고객 말이 명확한 정리 문장일 때만 */
    try {
      if (global.rkIsClearAllCommand && txt(q) && global.rkIsClearAllCommand(txt(q))
          && !global.rkIsClearAllCommand(String(S.lastHeard || ''))) return false;
    } catch (eG711) {}
    var f = fx('rkTvVoiceCmd');
    if (!f) return false;
    try { return !!f(txt(q)); } catch (e0) { return false; }
  }

  function doOpenChannel(ch) {
    var n = parseInt(ch, 10);
    if (!(n >= 1 && n <= 20)) return { ok: false, error: 'bad_channel' };
    if (voiceCmd(n + '번 채널')) return { ok: true, opened: n, name: CH_NAME[n] };
    var f = fx('rkTvChannel');
    if (f) { try { if (f(n, true)) return { ok: true, opened: n, name: CH_NAME[n] }; } catch (e0) {} }
    if (n >= 17) {
      /* 17~20 은 「운전」 페이지 — 운전 모드로 열고 그 채널을 앞으로 */
      var openedDrive = voiceCmd('운전 모드');
      var af = fx('rkTvAf');
      if (af) setTimeout(function () { try { af(CH[n]); } catch (e1) {} }, 420);
      if (openedDrive) return { ok: true, opened: n, name: CH_NAME[n], drive: true };
    }
    var openFn = fx('rkTvOpen');
    if (openFn) { try { if (openFn(CH[n])) return { ok: true, opened: n, name: CH_NAME[n] }; } catch (e2) {} }
    return { ok: false, error: 'channel_open_failed', channel: n };
  }

  function doCallPhone(number, name) {
    var num = txt(number).replace(/[^0-9+]/g, '');
    if (!num) return { ok: false, error: 'no_number' };
    if (num === '상황실' || /상황실/.test(txt(name))) num = '15994984';
    var ask = fx('rkPhoneAskGo');
    if (ask) { try { ask(num); return { ok: true, calling: num, name: txt(name) }; } catch (e0) {} }
    if (voiceCmd(txt(name) || num) && /전화|연결/.test(txt(name))) return { ok: true, calling: num };
    try { global.location.href = 'tel:' + num; return { ok: true, calling: num, tel: true }; } catch (e1) {}
    return { ok: false, error: 'call_failed' };
  }

  function doOpenNav(dest, via, mode) {
    var d = txt(dest).trim();
    if (!d) return { ok: false, error: 'no_destination' };
    var v = txt(via).trim();
    var m = txt(mode || 'navi').toLowerCase();
    var q = (v ? v + ' 경유 ' : '') + d + (m === 'distance' ? '까지 거리' : (m === 'quote' ? '까지 견인 요금' : ' 길안내'));
    if (voiceCmd(q)) return { ok: true, destination: d, via: v, mode: m, query: q };
    if (m !== 'navi' && voiceCmd(d + (m === 'distance' ? '까지 거리' : '까지 견인 요금'))) {
      return { ok: true, destination: d, mode: m, query: d };
    }
    return { ok: false, error: 'nav_failed', destination: d };
  }

  var DOCS = {
    calc: { label: '표준요금계산서', say: '표준요금계산서' },
    consent: { label: '구난동의서', say: '구난동의서' },
    bill: { label: '라이드·쿠팡 청구·정산표', say: '라이드청구' },
    tax: { label: '세금계산서·홈택스', say: '홈택스', fn: 'rkTaxOpen' },
    card: { label: '명함 저장', say: '명함 저장', fn: 'rkVcfSaveContact' },
    manual: { label: '이용설명서', say: '이용설명서' },
    customer_reg: { label: '고객 등록', say: '고객 등록' },
    partner_reg: { label: '업체 등록', say: '업체 등록', fn: 'openPartnerReg' }
  };
  function doOpenDoc(doc, truck) {
    var k = txt(doc).toLowerCase();
    var d = DOCS[k];
    if (!d) return { ok: false, error: 'bad_doc', doc: k };
    var q = (txt(truck).trim() ? txt(truck).trim() + ' ' : '') + d.say;
    if (voiceCmd(q)) return { ok: true, doc: k, label: d.label };
    if (d.fn && fx(d.fn)) { try { fx(d.fn)(); return { ok: true, doc: k, label: d.label, via: d.fn }; } catch (e0) {} }
    return { ok: false, error: 'doc_failed', doc: k, label: d.label };
  }

  function appContext() {
    var ctx = { at: new Date().toISOString(), mode: 'daily' };
    try { if (typeof global.RK_MODE === 'string') ctx.mode = global.RK_MODE; } catch (e0) {}
    try {
      var eff = fx('rkEffMode');
      if (eff && S.lastHeard) ctx.mode = eff(S.lastHeard);
    } catch (e1) {}
    try {
      var st = fx('rkTvState');
      if (st) ctx.tv = st();
    } catch (e2) {}
    try { if (global._lastQuoteCtx) ctx.lastQuote = String(global._lastQuoteCtx).slice(0, 120); } catch (e3) {}
    try { if (global._lastQuoteTier) ctx.lastTier = global._lastQuoteTier; } catch (e4) {}
    try { if (global._lastSearchKw) ctx.lastSearch = String(global._lastSearchKw).slice(0, 60); } catch (e5) {}
    try {
      if (S.ctx && (S.ctx.locationName || S.ctx.lat)) {
        ctx.location = S.ctx.locationName || (S.ctx.lat + ',' + S.ctx.lng);
      }
    } catch (e6) {}
    try { if (typeof global._rkVoiceMuted !== 'undefined') ctx.muted = !!global._rkVoiceMuted; } catch (e7) {}
    try { if (S.lastHeard) ctx.lastHeard = txt(S.lastHeard).slice(0, 120); } catch (e8) {}
    try {
      var vb = voiceToolsBridge();
      if (vb && typeof vb.context === 'function') ctx.app = vb.context();
    } catch (e9) {}
    return ctx;
  }

  /* ══ v818 — 레키 음성 도구 전수 확장 ═══════════════════════════════════
     · 이 앱(index.html)이 talk.html 안 iframe 이면 부모 창의 RkVoiceTools 를 빌려 쓴다.
     · 도구 목록은 assets/rk-voice-tools-v818.js 한 곳(RK_VOICE_TOOLS)에서 온다. */
  function voiceToolsBridge() {
    try { if (global.RkVoiceTools) return global.RkVoiceTools; } catch (e0) {}
    try { if (global.parent && global.parent !== global && global.parent.RkVoiceTools) return global.parent.RkVoiceTools; } catch (e1) {}
    return null;
  }
  function bridgeRun(id, args, fallbackQuery) {
    var b = voiceToolsBridge();
    if (b && typeof b.runById === 'function') {
      return b.runById(id, args || {}).then(function (r) {
        return r && r.ok !== false ? r : { ok: false, error: (r && r.error) || 'tool_failed' };
      })['catch'](function () { return { ok: false, error: 'tool_exception' }; });
    }
    return voiceCmd(fallbackQuery || '') ? { ok: true, ran: txt(fallbackQuery) } : { ok: false, error: 'not_ran', query: txt(fallbackQuery) };
  }
  /* 세션(session.update)에는 전체 도구 목록을 보내야 한다 — worker 기본 도구 + 확장 도구 */
  var RT_BASE_TOOLS = [
    { type: 'function', name: 'run_app_action', description: '24시 앱 기능을 실행한다(견적·요금·내비·날씨·전화·문자·유튜브·네이버·카메라·서류·홈·닫기 등).', parameters: { type: 'object', properties: { query: { type: 'string' }, action: { type: 'string' } }, required: ['query'] } },
    { type: 'function', name: 'open_channel', description: '24시 앱 20개 채널 중 하나를 연다.', parameters: { type: 'object', properties: { channel: { type: 'integer' }, reason: { type: 'string' } }, required: ['channel'] } },
    { type: 'function', name: 'call_phone', description: '전화를 바로 건다.', parameters: { type: 'object', properties: { number: { type: 'string' }, name: { type: 'string' } }, required: ['number'] } },
    { type: 'function', name: 'open_nav', description: '길안내·거리·견인요금 계산.', parameters: { type: 'object', properties: { destination: { type: 'string' }, via: { type: 'string' }, mode: { type: 'string', enum: ['navi', 'distance', 'quote'] } }, required: ['destination'] } },
    { type: 'function', name: 'open_doc', description: '서류·계산 창을 연다.', parameters: { type: 'object', properties: { doc: { type: 'string', enum: ['calc', 'consent', 'tax', 'bill', 'card', 'manual', 'customer_reg', 'partner_reg'] }, truck: { type: 'string' } }, required: ['doc'] } },
    { type: 'function', name: 'set_rekki_motion', description: '레키 표정·몸짓을 움직인다.', parameters: { type: 'object', properties: { mood: { type: 'string' }, action: { type: 'string' }, intensity: { type: 'integer' }, speed: { type: 'string' }, text: { type: 'string' } }, required: ['mood'] } },
    { type: 'function', name: 'get_app_context', description: '앱의 지금 상태(화면·상황실·유튜브·견적)를 돌려받는다.', parameters: { type: 'object', properties: {}, required: [] } }
  ];
  function extraRtTools() {
    var b = voiceToolsBridge();
    try { if (b && typeof b.list === 'function') return b.list(); } catch (e0) {}
    return [];
  }

  /* Function Call 하나를 실행하고 결과(JSON)를 돌려준다 */
  function runTool(name, args) {
    var a = args || {};
    var out;
    switch (txt(name)) {
      case 'open_channel': out = doOpenChannel(a.channel); break;
      case 'call_phone': out = doCallPhone(a.number, a.name); break;
      case 'open_nav': out = doOpenNav(a.destination, a.via, a.mode); break;
      case 'open_doc': out = doOpenDoc(a.doc, a.truck); break;
      case 'set_rekki_motion':
        out = { ok: playMotion(a.mood, a.action, a.intensity, { speed: a.speed }), mood: a.mood, action: a.action };
        if (txt(a.text)) sub(txt(a.text).slice(0, 24));
        break;
      case 'get_app_context': out = { ok: true, context: appContext() }; break;
      /* v818 — 전수 확장 도구(talk.html RkVoiceTools 브리지) */
      case 'open_room_wall': out = bridgeRun('open_room_wall', { count: a.count || 0 }, '상황실 ' + (a.count || 20) + '칸'); break;
      case 'room_page': out = bridgeRun('room_page', { dir: a.dir || 1, go: a.go || 0 }, (a.dir === -1 ? '앞 화면' : '다음 화면')); break;
      case 'cctv_many': out = bridgeRun('cctv_many', { n: a.n || 6 }, 'CCTV ' + (a.n || 6) + '개 틀어줘'); break;
      case 'open_karaoke': out = bridgeRun('open_karaoke', { song: txt(a.song) }, (txt(a.song) ? txt(a.song) + ' 노래방' : '노래방')); break;
      case 'youtube_second': out = bridgeRun('youtube_second', { query: txt(a.query) }, '두 번째 칸에 ' + (txt(a.query) || '다음 곡') + ' 틀어줘'); break;
      case 'show_route': out = bridgeRun('show_route', { deictic: !!a.deictic }, '노선도 보여줘'); break;
      case 'open_fee_calc': out = bridgeRun('open_fee_calc', {}, '요금 계산기 열어줘'); break;
      case 'field_sign': out = bridgeRun('field_sign', {}, '사인해야 돼'); break;
      case 'field_agree_amount': out = bridgeRun('field_agree_amount', { amount: a.amount || 0 }, (a.amount ? (String(a.amount) + '원에 하기로 했어') : '')); break;
      case 'run_app_action':
        out = voiceCmd(a.query) ? { ok: true, ran: txt(a.query) } : { ok: false, error: 'not_ran', query: txt(a.query), hint: '앱이 그 말을 실행하지 못했습니다. 짧고 확실한 말로 다시 부르세요.' };
        break;
      default:
        /* 모르는 도구 — 앱 말귀 통로로 한 번 시도 */
        out = voiceCmd(a.query || '') ? { ok: true, ran: txt(a.query) } : { ok: false, error: 'unknown_tool', tool: txt(name) };
    }
    out = out || { ok: false, error: 'no_result' };
    out.tool = txt(name);
    out.at = now();
    emit('tool', out);
    return out;
  }

  /* ══ ③ WebRTC 연결 ═════════════════════════════════════════════════════ */
  function micConstraints() {
    return {
      audio: {
        echoCancellation: true, noiseSuppression: true, autoGainControl: true,
        channelCount: 1, sampleRate: 24000
      },
      video: false
    };
  }

  function getMic() {
    if (!global.navigator || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return Promise.reject(new Error('no_webrtc'));
    }
    return navigator.mediaDevices.getUserMedia(micConstraints());
  }

  function quickGeo() {
    return new Promise(function (resolve) {
      try {
        if (!navigator.geolocation) return resolve(null);
        navigator.geolocation.getCurrentPosition(function (p) {
          resolve({ lat: p.coords.latitude, lng: p.coords.longitude });
        }, function () { resolve(null); }, { enableHighAccuracy: false, maximumAge: 300000, timeout: 2500 });
      } catch (e0) { resolve(null); }
    });
  }

  /* ══ 실시간 입모양 — 원격 오디오 음량(RMS)으로 레키 입을 크게·부드럽게 ═════════
     사장님 지시(2026-12-15): "말할 때 입 모양이 커서 그, 글씨 움직이는 건 똑같이 써 줘야 돼"
     → 입은 소리 크기에 맞춰 벌어지고, 자막은 그 소리 속도에 맞춰 한 글자씩 찍힌다. */
  function applyMouth() {
    var v = Math.max(S.mouthForce || 0, S.mouth || 0);
    var s = v.toFixed(3);
    try {
      var f = el('vs-face'); if (f) f.style.setProperty('--rekki-mouth-open', s);
      var vs = el('rk-vs'); if (vs) vs.style.setProperty('--rekki-mouth-open', s);
      var mo = el('vs-mouth'); if (mo) mo.style.setProperty('--rekki-mouth-open', s);
    } catch (e0) {}
  }

  function stopMouth() {
    if (S.mouthT) { try { clearInterval(S.mouthT); } catch (e0) {} S.mouthT = 0; }
    S.mouth = 0; S.mouthForce = 0;
    applyMouth();
    try { var idm = el('rk-idlemouth'); if (idm) idm.className = ''; } catch (e1) {}
  }

  function startMouth(stream) {
    try {
      var ACm = global.AudioContext || global.webkitAudioContext;
      if (!ACm || !stream) return;
      stopMouth();
      var ac = new ACm();
      S.ac = ac;
      try { if (ac.state === 'suspended' && ac.resume) ac.resume(); } catch (e0) {}
      var src = ac.createMediaStreamSource(stream);
      var an = ac.createAnalyser();
      an.fftSize = 512;
      an.smoothingTimeConstant = 0.72;
      src.connect(an);
      var buf = new Uint8Array(an.fftSize);
      var idleEl = null, idleLast = null;
      S.mouthT = setInterval(function () {
        if (!S.on && !S.connecting) return;
        try {
          an.getByteTimeDomainData(buf);
          var sum = 0, i, v;
          for (i = 0; i < buf.length; i++) { v = (buf[i] - 128) / 128; sum += v * v; }
          var rms = Math.sqrt(sum / buf.length);
          var lv = (rms - 0.008) / 0.12;           /* 잡음 문턱 · 말소리 0~1 */
          if (lv < 0) lv = 0; if (lv > 1) lv = 1;
          /* 벌릴 때는 빠르게, 오므릴 때는 부드럽게(실제 입 모양처럼) */
          S.mouth = (lv > S.mouth) ? (S.mouth * 0.42 + lv * 0.58) : (S.mouth * 0.86 + lv * 0.14);
          if (S.mouth > 0.06) S.lastSoundAt = now();
          applyMouth();
          /* 아무 대답이 없거나 기다릴 때 — 입술 실룩실룩 */
          var wait = !S.mouthForce && S.on && S.mouth < 0.06 && !S.userTalking;
          if (wait !== idleLast) {
            idleLast = wait;
            if (wait) {
              if (!idleEl) idleEl = ensureOverlay('rk-idlemouth', '', '<i></i><b></b>', stage() || faceBox() || bodyBox());
              if (idleEl) idleEl.className = 'on';
            } else if (idleEl) idleEl.className = '';
          }
        } catch (e1) {}
      }, 40);
    } catch (e2) {}
  }

  /* ── 자막 타자기 ─────────────────────────────────────────────────────── */
  function ttStart() {
    if (TT.timer) return;
    TT.last = now();
    TT.timer = setInterval(ttTick, 33);
  }
  function ttStop() {
    if (TT.timer) { try { clearInterval(TT.timer); } catch (e0) {} TT.timer = 0; }
  }
  function ttReset() {
    ttStop();
    TT.full = ''; TT.shown = 0; TT.done = false; TT.lastN = -1;
  }
  function ttPush(d) {
    if (!d || !S.on) return;
    TT.full += txt(d);
    ttStart();
  }
  function ttDone(full) {
    if (full && full.length > TT.full.length) TT.full = full;
    TT.done = true;
    if (!S.on) return;
    if (!TT.timer) ttStart();
  }
  function ttTick() {
    var t = now();
    var dt = Math.min(180, t - TT.last);
    TT.last = t;
    if (!S.on) { ttStop(); return; }
    var n = TT.full.length;
    if (TT.shown >= n) {
      if (TT.done) ttStop();
      return;
    }
    var speaking = S.mouth > 0.055;
    /* 말하는 중 13.5자/초(한국어 말 속도) · 아직 소리가 없으면 천천히 · 끝났으면 마무리 */
    var rate = speaking ? 13.5 : (TT.done ? 32 : 2.4);
    TT.shown = Math.min(n, TT.shown + rate * dt / 1000);
    var k = Math.floor(TT.shown);
    if (k !== TT.lastN) {
      TT.lastN = k;
      sub('[레키] ' + TT.full.slice(0, k));
    }
  }

  function fetchToken(opts, geo) {
    var body = { appMode: (opts.context && opts.context.appMode) || 'daily' };
    if (opts.model) body.model = opts.model;
    if (opts.voice) body.voice = opts.voice;
    if (opts.vad) body.vad = opts.vad;
    var c = opts.context || {};
    if (c.locationName) body.locationName = c.locationName;
    if (c.lat) body.lat = c.lat;
    if (c.lng) body.lng = c.lng;
    else if (geo) { body.lat = geo.lat; body.lng = geo.lng; }
    if (c.weatherText) body.weatherText = c.weatherText;
    if (c.bizText) body.bizText = c.bizText;
    /* v815i — 4984 관리자(잠금 해제)일 때만 adminKey 를 실어 보낸다(타인 실시간 음성에 업체 계약 정보 노출 0) */
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') body.adminKey = '4984'; } catch (eAk815i) {}
    return global.fetch(opts.tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !j.client_secret) {
        throw new Error((j && (j.error || j.reason)) || 'token_failed');
      }
      return j;
    });
  }

  function audioEl() {
    var a = el(AUDIO_ID);
    if (!a) {
      a = document.createElement('audio');
      a.id = AUDIO_ID;
      a.autoplay = true;
      a.muted = false;
      a.setAttribute('playsinline', '');
      a.style.display = 'none';
      try { document.body.appendChild(a); } catch (e0) {}
    }
    return a;
  }

  function stopTimers() {
    if (S.tick) { try { clearInterval(S.tick); } catch (e0) {} S.tick = 0; }
  }

  function updateToggle() {
    var b = el('rk-rt-toggle');
    if (!b) return;
    var on = S.on || S.connecting;
    b.setAttribute('data-on', on ? '1' : '0');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var t = el('rk-rt-toggle-tx');
    if (!t) return;
    if (S.connecting) t.textContent = '연결 중';
    else if (S.on) {
      var left = S.opts && S.opts.maxMs ? S.opts.maxMs - (now() - S.startedAt) : 0;
      t.textContent = left > 0 ? '실시간 ' + fmtLeft(left) : '실시간';
      b.setAttribute('title', '초고속 실시간 음성 연결됨 · 통화 시간만큼 요금 · 누르면 종료');
    } else {
      t.textContent = '실시간 모드';
      b.setAttribute('title', '0.3초 즉답 실시간 음성(분당 요금) — 누르면 연결');
    }
  }

  function tickFn() {
    if (!S.on) return;
    var t = now();
    var run = t - S.startedAt;
    /* ① 무발화 자동 종료 */
    if (S.opts.idleStopMs && t - S.lastVoiceAt > S.opts.idleStopMs) {
      sub('[알림] 말씀이 없어서 실시간 모드를 자동으로 껐어요. (요금 보호)');
      toast('말씀이 없어 실시간 모드를 자동으로 껐어요');
      stop('idle');
      return;
    }
    /* ② 최대 통화 시간 — 1분 전 안내 후 자동 종료 */
    if (S.opts.maxMs) {
      if (!S.warned && run > S.opts.maxMs - S.opts.warnBeforeMs) {
        S.warned = true;
        var m = Math.max(1, Math.round(S.opts.warnBeforeMs / 60000));
        sub('[알림] ' + m + '분 뒤 실시간 모드가 자동으로 꺼져요. (통화 요금 보호)');
        toast(m + '분 뒤 실시간 모드가 자동으로 꺼져요');
        emit('warn', { reason: 'max_time', leftMs: S.opts.maxMs - run });
      }
      if (run > S.opts.maxMs) {
        sub('[알림] 통화 시간이 다 되어 실시간 모드를 껐어요. 계속하려면 다시 눌러 주세요.');
        toast('실시간 통화 시간이 끝났어요');
        stop('max_time');
        return;
      }
    }
    /* ③ 임시 토큰 만료 감시 */
    if (S.expiresAt && t > S.expiresAt - 15000) {
      toast('실시간 연결 시간이 만료되어 다시 연결해 주세요');
      stop('token_expiry');
      return;
    }
    /* ④ 화면이 오래 꺼져 있으면(옵션) */
    if (S.opts.stopWhenHiddenMs && S.hiddenAt && t - S.hiddenAt > S.opts.stopWhenHiddenMs) {
      stop('hidden');
      return;
    }
    updateToggle();
  }

  function onData(m) {
    var t = txt(m && m.type);
    switch (t) {
      case 'session.created':
      case 'session.updated':
        if (!S.greetSent && S.opts.autoGreet) {
          S.greetSent = true;
          setTimeout(function () {
            if (!S.on) return;
            try {
              S.dc.send(JSON.stringify({
                type: 'response.create',
                response: { instructions: '첫 인사만 자연스럽게 한 문장. 내용: "' + txt(S.opts.greetText) + '"' }
              }));
            } catch (e0) {}
          }, 180);
        }
        emit('session', { model: S.model, voice: S.voice });
        break;

      case 'input_audio_buffer.speech_started':
        S.lastVoiceAt = now();
        S.userTalking = true;
        ttReset();                     /* 레키가 말하다 말면 그 자리에서 자막도 멈춘다 */
        setState('listen');
        /* 끼어들기 — 레키가 말하는 중이면 즉시 멈춘다 */
        try { S.dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (e1) {}
        try { S.dc.send(JSON.stringify({ type: 'output_audio_buffer.clear' })); } catch (e2) {}
        if (S.audio) { try { S.audio.muted = false; } catch (e3) {} }
        sub('[듣는 중] 말씀하세요');
        break;

      case 'input_audio_buffer.speech_stopped':
        if (!S.curUser) sub('[알아듣는 중]');
        setTimeout(function () { S.userTalking = false; }, 700);
        break;

      case 'conversation.item.input_audio_transcription.delta':
        S.lastVoiceAt = now();
        S.curUser = txt(S.curUser) + txt(m.delta);
        S.lastHeard = S.curUser;
        sub('[나] ' + S.curUser);
        break;

      case 'conversation.item.input_audio_transcription.completed':
        S.lastVoiceAt = now();
        S.userTalking = false;
        var u = txt(m.transcript || S.curUser).trim();
        S.curUser = '';
        S.heards++;
        if (u) {
          S.lastHeard = u;
          heard(u);
          bubble('user', u);
          /* 앱의 0.1초 직통 말귀 — 서버가 도구를 부르기 전에 확실한 명령은 화면이 먼저 연다 */
          try { if (fx('rkTvVoiceStrong') && global.rkTvVoiceStrong(u)) voiceCmd(u); } catch (e4) {}
        }
        break;

      case 'response.created':
        ttReset();
        break;

      case 'response.audio_transcript.delta':
        S.curAi = txt(S.curAi) + txt(m.delta);
        ttPush(m.delta);              /* 소리에 맞춰 한 글자씩 */
        try { if (typeof window !== 'undefined' && window.__rk816sLiveAi) window.__rk816sLiveAi(S.curAi, false); } catch (eL0r) {}
        break;

      case 'response.audio_transcript.done':
        var ai = txt(m.transcript || S.curAi).trim();
        S.curAi = '';
        if (ai) {
          S.said++;
          ttDone(ai);                 /* 남은 글자는 오디오 끝에 맞춰 마무리 */
          bubble('ai', ai);
          autoMotion(ai);
          try { if (typeof window !== 'undefined' && window.__rk816sLiveAi) window.__rk816sLiveAi(ai, true); } catch (eL1r) {}
        }
        break;

      case 'response.output_audio_transcript.delta':
        S.curAi = txt(S.curAi) + txt(m.delta);
        ttPush(m.delta);
        try { if (typeof window !== 'undefined' && window.__rk816sLiveAi) window.__rk816sLiveAi(S.curAi, false); } catch (eL2r) {}
        break;

      case 'response.output_audio_transcript.done':
        var ai2 = txt(m.transcript || S.curAi).trim();
        S.curAi = '';
        if (ai2) {
          S.said++; ttDone(ai2); bubble('ai', ai2); autoMotion(ai2);
          try { if (typeof window !== 'undefined' && window.__rk816sLiveAi) window.__rk816sLiveAi(ai2, true); } catch (eL3r) {}
        }
        break;

      case 'response.function_call_arguments.done':
        handleCall(m.call_id, m.name, m.arguments);
        break;

      case 'response.output_item.done':
        /* 일부 모델은 output_item.done 으로 함수 호출을 준다 */
        try {
          var it = m.item || {};
          if (it.type === 'function_call' && it.call_id) handleCall(it.call_id, it.name, it.arguments);
        } catch (e5) {}
        break;

      case 'response.done':
        setState('listen');
        break;

      case 'error':
        var em = txt(m.error && m.error.message).slice(0, 220);
        /* 레키가 이미 말하는 중에 다음 응답을 만들라는 안내는 정상 흐름 — 오류로 남기지 않는다 */
        if (/already has an active response|response is in progress|cancel/i.test(em)) {
          emit('note', { message: em });
          break;
        }
        S.err = em;
        emit('error', { message: em });
        break;

      default:
        break;
    }
  }

  function finishCall(id, out) {
    out = out || { ok: false, error: 'no_result' };
    try {
      S.dc.send(JSON.stringify({
        type: 'conversation.item.create',
        item: { type: 'function_call_output', call_id: id, output: JSON.stringify(out) }
      }));
    } catch (e2) {}
    /* 한 응답에서 도구를 여러 개 부르면 response.create 를 여러 번 보내 "이미 응답 중" 으로
       거절당한다(2026-12-15 실측). 마지막 호출 뒤 한 번만, 서버 응답이 끝날 틈을 주고 보낸다. */
    try { clearTimeout(S.respT); } catch (e3) {}
    S.respT = setTimeout(function () {
      if (!S.on) return;
      try { S.dc.send(JSON.stringify({ type: 'response.create' })); } catch (e4) {}
    }, 320);
  }
  function handleCall(callId, name, argsRaw) {
    var id = txt(callId);
    if (!id || S.calls[id]) return;
    S.calls[id] = 1;
    var args = {};
    try { args = typeof argsRaw === 'string' ? JSON.parse(argsRaw || '{}') : (argsRaw || {}); } catch (e0) { args = {}; }
    var out;
    try { out = runTool(name, args); } catch (e1) { out = { ok: false, error: 'tool_exception' }; }
    /* v818 — 브리지 도구는 Promise 를 돌려준다. 한 응답의 여러 function_call 을 모두 실행·결과 전송한다 */
    if (out && typeof out.then === 'function') {
      out.then(function (o) { finishCall(id, o); }, function () { finishCall(id, { ok: false, error: 'tool_exception' }); });
      return;
    }
    finishCall(id, out);
  }

  /* ══ ④ 시작·종료 ═══════════════════════════════════════════════════════ */
  function stop(reason) {
    if (!S.on && !S.connecting) return false;
    S.reason = txt(reason || 'user');
    S.on = false;
    S.connecting = false;
    stopTimers();
    ttReset();
    stopMouth();
    S.userTalking = false;
    try { var vsOff = el('rk-vs'); if (vsOff) { vsOff.classList.remove('rk-rt-on'); vsOff.style.removeProperty('--rekki-mouth-open'); } } catch (eOff) {}
    try { if (S.dc) S.dc.close(); } catch (e0) {}
    try { if (S.pc) S.pc.close(); } catch (e1) {}
    try { if (S.stream) S.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e2) {}
    try { if (S.ac) S.ac.close(); } catch (e3) {}
    try { clearTimeout(S.respT); } catch (e3b) {}
    S.err = '';
    try {
      if (S.audio) { S.audio.pause(); S.audio.srcObject = null; }
    } catch (e4) {}
    var dur = S.startedAt ? Math.round((now() - S.startedAt) / 1000) : 0;
    S.dc = null; S.pc = null; S.stream = null; S.ac = null; S.audio = null;
    S.token = ''; S.calls = {}; S.startedAt = 0; S.curAi = ''; S.curUser = '';
    try { var hz = el(HZ_ID); if (hz) hz.className = ''; } catch (e5) {}
    try { var mo = el(MOOD_ID); if (mo) mo.style.opacity = '0'; } catch (e6) {}
    try {
      var bx = bodyBox();
      if (bx) { bx.style.animation = ''; bx.classList.remove('rk-mo'); }
    } catch (e7) {}
    setState('idle');
    updateToggle();
    emit('stop', { reason: S.reason, seconds: dur, heard: S.heards, said: S.said, motions: S.motion });
    return true;
  }

  function start(opt) {
    if (S.on || S.connecting) return Promise.resolve({ ok: true, already: true });
    var opts = {};
    var k;
    for (k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) opts[k] = DEFAULTS[k];
    if (opt) for (k in opt) if (Object.prototype.hasOwnProperty.call(opt, k)) opts[k] = opt[k];
    S.opts = opts;
    S.ctx = opts.context || null;
    S.heards = 0; S.said = 0; S.motion = 0; S.warned = false; S.greetSent = false;
    S.err = ''; S.reason = ''; S.curAi = ''; S.curUser = ''; S.calls = {};
    S.hiddenAt = 0; S.lastHeard = '';

    /* 앱의 기존 실시간(같은 마이크를 쓰는)이 켜져 있으면 먼저 내린다 — 두 통화가 겹치면 소리가 엉킨다 */
    try {
      if (global.rkRtActive && fx('rkRtStop')) fx('rkRtStop')(true);
    } catch (e0) {}
    /* 카메라가 화면을 쓰는 중이면 마이크가 충돌한다(앱 규칙과 같다) */
    try {
      if (fx('rkCamIsOpen') && global.rkCamIsOpen()) {
        toast('카메라를 끄고 실시간 모드를 켜 주세요');
        return Promise.resolve({ ok: false, error: 'camera_open' });
      }
    } catch (e1) {}

    if (!global.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('이 브라우저는 실시간 음성을 지원하지 않아요');
      return Promise.resolve({ ok: false, error: 'no_webrtc' });
    }

    S.connecting = true;
    updateToggle();
    openRoom();
    setState('listen');
    sub('[연결 중] 레키 실시간 음성을 준비하고 있어요…');
    emit('start', { tokenUrl: opts.tokenUrl });

    var micP = getMic();
    var geoP = (opts.context && (opts.context.lat || opts.context.locationName)) ? Promise.resolve(null) : quickGeo();
    var tokP = geoP.then(function (geo) { return fetchToken(opts, geo); });

    return Promise.all([tokP, micP]).then(function (pair) {
      var j = pair[0], stream = pair[1];
      if (!S.connecting) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) {}
        return { ok: false, error: 'cancelled' };
      }
      S.stream = stream;
      S.token = j.client_secret;
      S.model = j.model || '';
      S.voice = j.voice || '';
      S.tools = j.tools || [];
      S.expiresAt = j.expires_at ? j.expires_at * 1000 : 0;

      var pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      S.pc = pc;
      var aud = audioEl();
      S.audio = aud;
      pc.ontrack = function (ev) {
        try {
          var rs = (ev && ev.streams && ev.streams[0]) || (ev && ev.track ? new MediaStream([ev.track]) : null);
          if (!rs || !aud) return;
          aud.srcObject = rs;
          aud.muted = false;
          startMouth(rs);            /* 원격 오디오 음량 → 입 벌림 */
          var p = aud.play();
          if (p && p['catch']) p['catch'](function () {
            /* 자동재생이 막히면 이어지는 사용자 터치에서 한 번 더 시도 */
            try {
              document.addEventListener('pointerdown', function once() {
                document.removeEventListener('pointerdown', once);
                try { aud.play(); } catch (e3) {}
              });
            } catch (e4) {}
          });
          emit('audio', {});
        } catch (e5) {}
      };
      stream.getTracks().forEach(function (tr) { try { pc.addTrack(tr, stream); } catch (e6) {} });
      var dc = pc.createDataChannel('oai-events');
      S.dc = dc;
      dc.onmessage = function (ev) {
        if (!S.dc) return;
        var m = null;
        try { m = JSON.parse(ev.data || '{}'); } catch (e7) { return; }
        onData(m);
      };
      dc.onopen = function () {
        S.connecting = false;
        S.on = true;
        try { var vsOn = el('rk-vs'); if (vsOn) vsOn.classList.add('rk-rt-on'); } catch (eOn) {}
        S.startedAt = now();
        S.lastVoiceAt = now();
        setState('listen');
        sub('[실시간] 레키와 바로 말할 수 있어요');
        updateToggle();
        stopTimers();
        S.tick = setInterval(tickFn, 2000);
        /* v818 — 확장 도구(상황실·노래방·유튜브 두 번째 칸·노선도·요금 계산기)를 세션에 올린다 */
        try {
          var extraT818 = extraRtTools();
          if (extraT818 && extraT818.length) {
            S.dc.send(JSON.stringify({ type: 'session.update', session: { tools: RT_BASE_TOOLS.concat(extraT818), tool_choice: 'auto' } }));
            S.extraTools = extraT818.length;
          }
        } catch (eUp818) {}
        emit('open', { model: S.model, voice: S.voice, tools: S.tools, extraTools: S.extraTools || 0, maxMs: opts.maxMs });
      };
      dc.onclose = function () { if (S.on) stop('remote_close'); };
      dc.onerror = function () { emit('error', { message: 'data_channel_error' }); };

      return pc.createOffer({ offerToReceiveAudio: true })
        .then(function (offer) { return pc.setLocalDescription(offer); })
        .then(function () {
          /* OpenAI 는 2026-12 부터 SDP 를 /v1/realtime/calls 로 받는다(옛 /v1/realtime?model= 은 400) */
          var sdpUrl = txt(j.sdp_url) || 'https://api.openai.com/v1/realtime/calls';
          if (/\/v1\/realtime\?(model|session)/.test(sdpUrl)) sdpUrl = 'https://api.openai.com/v1/realtime/calls';
          return global.fetch(sdpUrl, {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + S.token, 'Content-Type': 'application/sdp' },
            body: pc.localDescription.sdp
          });
        })
        .then(function (r) {
          if (!r.ok) return r.text().then(function (t2) { throw new Error('sdp_' + r.status + ':' + txt(t2).slice(0, 120)); });
          return r.text();
        })
        .then(function (answer) { return pc.setRemoteDescription({ type: 'answer', sdp: answer }); })
        .then(function () { return { ok: true, model: S.model, voice: S.voice }; });
    })['catch'](function (err) {
      var msg = txt(err && err.message || err);
      S.err = msg;
      var why = /no_webrtc/.test(msg) ? '이 브라우저는 실시간 음성을 지원하지 않아요'
        : /NotAllowed|Permission|denied/i.test(msg) ? '마이크 권한을 허용해 주세요'
          : /token_failed|no_api_key|rate_limited/.test(msg) ? '실시간 연결 서버가 잠시 응답하지 않아요(무료 음성 모드로 계속 쓸 수 있어요)'
            : '실시간 연결에 실패했어요(무료 음성 모드로 계속 쓸 수 있어요)';
      /* 실패해도 화면·토글을 반드시 '꺼짐'으로 되돌린다(연결 중에 멈춘 것처럼 보이지 않게) */
      try { stop('error'); } catch (e8) { S.connecting = false; S.on = false; }
      try { S.connecting = false; updateToggle(); setState('idle'); } catch (e9) {}
      sub('[알림] ' + why);
      toast(why);
      emit('error', { message: msg, reason: 'start_failed' });
      return { ok: false, error: msg };
    });
  }

  function toggle(opt) {
    if (S.on || S.connecting) { stop('user'); return Promise.resolve({ ok: true, on: false }); }
    return start(opt);
  }

  /* ══ ⑤ 토글 UI (#rk-vs 머리줄) ═════════════════════════════════════════ */
  var BOLT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13z"/></svg>';

  function mountToggle(target, opt) {
    injectCss();
    var where = target;
    /* mountToggle({onEvent: fn}) 처럼 옵션만 넘겨도 되게 */
    if (where && typeof where === 'object' && !where.nodeType && typeof where.querySelector !== 'function') {
      opt = where; where = null;
    }
    if (opt && typeof opt.onEvent === 'function') GEVENT = opt.onEvent;
    var old = el('rk-rt-toggle');
    if (old) return old;
    var host = where ? (typeof where === 'string' ? el(where.replace(/^#/, '')) : where) : null;
    if (!host) {
      var vs = el('rk-vs');
      host = vs ? vs.querySelector('.vs-head') : null;
    }
    if (!host) return null;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rk-rt-toggle';
    b.className = 'vs-hbtn rk-rt-toggle';
    b.setAttribute('data-on', '0');
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', '실시간 모드 — 0.3초 즉답 음성 대화');
    b.setAttribute('title', '0.3초 즉답 실시간 음성(분당 요금) — 누르면 연결');
    b.innerHTML = '<span class="rk-rt-dot" aria-hidden="true"></span>' + BOLT_SVG + '<span id="rk-rt-toggle-tx">실시간 모드</span>';
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); } catch (e0) {}
      toggle();
    });
    try {
      var meet = host.querySelector('#vs-meet-btn');
      if (meet && meet.parentNode === host) host.insertBefore(b, meet);
      else host.appendChild(b);
    } catch (e1) { host.appendChild(b); }
    updateToggle();
    emit('mount', {});
    return b;
  }

  function state() {
    var t = now();
    return {
      version: VERSION,
      on: S.on, connecting: S.connecting, reason: S.reason,
      model: S.model, voice: S.voice, tools: S.tools,
      seconds: S.startedAt ? Math.round((t - S.startedAt) / 1000) : 0,
      leftMs: (S.on && S.opts && S.opts.maxMs) ? Math.max(0, S.opts.maxMs - (t - S.startedAt)) : 0,
      idleLeftMs: (S.on && S.opts && S.opts.idleStopMs) ? Math.max(0, S.opts.idleStopMs - (t - S.lastVoiceAt)) : 0,
      heard: S.heards, said: S.said, motions: S.motion, mood: S.mood,
      error: S.err || ''
    };
  }

  function motions() {
    var moods = [], acts = [];
    var k;
    for (k in MOODS) moods.push(k);
    for (k in ACTIONS) acts.push(k);
    return { moods: moods, actions: acts, combos: moods.length * acts.length * 101 };
  }

  /* 화면이 오래 숨겨졌는지(옵션 stopWhenHiddenMs) */
  try {
    global.addEventListener('resize', function () { try { if (el('rk-stage')) stage(); } catch (e0) {} });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) S.hiddenAt = now();
      else S.hiddenAt = 0;
    });
  } catch (e0) {}

  /* ══ ⑥ 밖으로 내보내는 손잡이 ═════════════════════════════════════════ */
  function on(fn) { GEVENT = (typeof fn === 'function') ? fn : null; return !!GEVENT; }

  /* 열린 연결로 한 줄 보내기(앱이 상황 메모를 넣거나 테스트할 때). 없으면 false */
  function send(obj) {
    if (!S.on || !S.dc || S.dc.readyState !== 'open') return false;
    try { S.dc.send(typeof obj === 'string' ? obj : JSON.stringify(obj)); return true; } catch (e0) { return false; }
  }
  /* 글로 한 마디 물어보기 — 마이크 없이도 레키가 답하게(테스트·접근성) */
  function ask(text) {
    if (!send({ type: 'conversation.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: txt(text) }] } })) return false;
    return send({ type: 'response.create' });
  }

  var API = {
    version: VERSION,
    on: on,
    send: send,
    ask: ask,
    start: start,
    stop: stop,
    toggle: toggle,
    state: state,
    motions: motions,
    mountToggle: mountToggle,
    motion: playMotion,
    motionFromText: function (t) { lastAuto = 0; autoMotion(t, true); return S.mood; },
    context: appContext,
    runTool: runTool,
    tokenUrl: DEFAULT_TOKEN_URL
  };
  global.RekkiRealtime = API;
  global.rkSetRekkiMood = rkSetRekkiMood;      /* 앱 어디서든 표정·모션 */
  global.rkRealtimeToggle = toggle;
  global.rkRealtimeState = state;
})(typeof window !== 'undefined' ? window : this);

/* ── assets/rk-mood-v608.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v608 (#94429 · #94446) — 레키 표정·동작 모션 공통 엔진

   · 특정 창에 하드코딩하지 않는다. 화면에 있는 **모든 레키 그림**을 찾아
     그 위에 효과 층(.rkfx)을 자동으로 얹고, 하나의 명령으로 전부 함께 움직인다.
       1채널 · 4채널 · 대문 · 지금/앞으로 생길 20~50개 채널과 타일까지
       (`data-rk-mood-host` 한 글자만 붙이면 새 채널도 자동 적용)
   · 서버 AI를 기다리지 않고 누르는 즉시 연출하고, 답도 앱이 바로 한다.
   · 다음 일반 질문이 들어오면 neutral(기본 표정)로 스스로 돌아온다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* 이미 있던 표정 엔진(assets/rekki-realtime.js)의 손잡이를 기억해 두고 함께 쓴다 —
     그쪽 CSS 애니메이션 + 이 파일의 큰 오버레이 효과가 같이 움직여야 눈에 확 띄다. */
  var PREV = (typeof window.rkSetRekkiMood === 'function') ? window.rkSetRekkiMood : null;
  var PREV_MAP = {
    clap: ['joy', 'bounce'], cry: ['sad', 'sad_tear'], laugh: ['laugh', 'big_laugh'],
    hazard: ['hazard', 'hazard_blink'], dance: ['joy', 'bounce'], greet: ['joy', 'nod'],
    heart: ['empathy', 'thumb'], angry: ['hazard', 'shake'], surprise: ['surprise', 'jump'],
    sleepy: ['calm', 'nod'], thumb: ['joy', 'thumb']
  };

  var SPRITE = function (id, w) {
    return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"'
      + ' style="width:' + (w || 24) + 'px;height:' + (w || 24) + 'px"><use href="#' + id + '"/></svg>';
  };
  var TEAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    + '<path d="M12 2.6c3.6 4.6 6.4 8 6.4 11.2a6.4 6.4 0 0 1-12.8 0C5.6 10.6 8.4 7.2 12 2.6Z" fill="#bae6fd" stroke="#1d4ed8" stroke-width="1.9"/>'
    + '<circle cx="9.9" cy="12.4" r="1.6" fill="#ffffff" opacity=".95"/></svg>';
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s-7.6-4.7-9.4-9.2A5.1 5.1 0 0 1 12 6.3a5.1 5.1 0 0 1 9.4 5.5C19.6 16.3 12 21 12 21Z" fill="#f43f5e"/></svg>';

  /* ── 명령 사전 — 말·글 어느 쪽이든 같은 표로 알아본다 ─────────────────── */
  var MOODS = [
    { a: 'clap', ms: 3400, re: /박수|짝짝|짝짝짝|짝\s*짝|clap|손뼉/i,
      tx: '짝짝짝! 박수 보내 드립니다, 관리자!', fx: clapFx },
    { a: 'cry', ms: 4200, re: /눈물|울어|울어봐|울지|울고|엉엉|흐엉|훌쩍|cry|sad|슬퍼|슬픈|슬프|서러|속상|시무룩/i,
      tx: '흑… 마음이 짠하네요. 제가 옆에 있을게요.', fx: cryFx },
    { a: 'laugh', ms: 3400, re: /웃어|웃어봐|웃음|하하|호호|히히|ㅋㅋ|기뻐|기쁨|행복|신나서\s*웃|해피|happy|laugh/i,
      tx: '하하하! 같이 웃어 볼게요!', fx: laughFx },
    { a: 'hazard', ms: 3800, re: /비상깜빡이|비상등|깜빡이|경광등|사이렌|hazard/i,
      tx: '비상깜빡이 켰습니다 — 뒤차가 잘 보이게.', fx: hazardFx },
    { a: 'dance', ms: 4200, re: /춤춰|춤\s*한|춤|덩실|점프|신나|흥이|댄스|dance/i,
      tx: '신나면 한 바퀴! 저 따라오세요.', fx: danceFx },
    { a: 'greet', ms: 3000, re: /인사|안녕|하이|반가|hello|hi\b/i,
      tx: '안녕하세요! 레키예요!', fx: greetFx },
    { a: 'heart', ms: 3400, re: /하트|사랑|러브|love|애정/i,
      tx: '사랑해요, 관리자!', fx: heartFx },
    { a: 'angry', ms: 3000, re: /화내|화나|화난|짜증|분노|열받|빡치|으르렁|angry/i,
      tx: '으으… 같이 화내 드릴게요!', fx: angryFx },
    { a: 'surprise', ms: 2600, re: /놀라|깜짝|헉|어머|놀래|surprise/i,
      tx: '깜짝이야!', fx: surpriseFx },
    { a: 'sleepy', ms: 3200, re: /졸려|졸음|졸리|잘래|자자|피곤|sleepy/i,
      tx: '하암… 저도 잠깐 졸려 오네요.', fx: sleepyFx },
    { a: 'thumb', ms: 2800, re: /엄지|따봉|최고야|멋져|멋있|잘했|칭찬/i,
      tx: '최고입니다, 관리자!', fx: thumbFx }
  ];

  /* ── 효과 그림 ────────────────────────────────────────────────────────── */
  function clapFx() {
    return '<span class="fx fx-clap">'
      + '<b class="clap-tx">짝짝짝</b>'
      + '<i class="hd l">' + SPRITE('i-hand') + '</i>'
      + '<i class="hd r">' + SPRITE('i-hand') + '</i>'
      + '<i class="sp a"></i><i class="sp b"></i><i class="sp c"></i><i class="sp d"></i>'
      + '</span>';
  }
  function cryFx() {
    return '<span class="fx fx-cry">'
      + '<b class="sob">흑흑…</b>'
      + '<i class="tear l1">' + TEAR + '</i><i class="tear l2">' + TEAR + '</i><i class="tear l3">' + TEAR + '</i>'
      + '<i class="tear r1">' + TEAR + '</i><i class="tear r2">' + TEAR + '</i><i class="tear r3">' + TEAR + '</i>'
      + '</span>';
  }
  function laughFx() {
    return '<span class="fx fx-laugh">'
      + '<b class="ha a">하하</b><b class="ha b">하하</b><b class="ha c">호호</b>'
      + '</span>';
  }
  function hazardFx() {
    return '<span class="fx fx-hazard">'
      + '<i class="lamp l"></i><i class="lamp r"></i><i class="glow"></i>'
      + '</span>';
  }
  function danceFx() {
    return '<span class="fx fx-dance">'
      + '<i class="note a">' + SPRITE('i-music') + '</i>'
      + '<i class="note b">' + SPRITE('i-music') + '</i>'
      + '<i class="note c">' + SPRITE('i-music') + '</i>'
      + '</span>';
  }
  function greetFx() {
    return '<span class="fx fx-greet"><i class="hd">' + SPRITE('i-hand') + '</i></span>';
  }
  function heartFx() {
    return '<span class="fx fx-heart">'
      + '<i class="h a">' + HEART + '</i><i class="h b">' + HEART + '</i>'
      + '<i class="h c">' + HEART + '</i><i class="h d">' + HEART + '</i>'
      + '</span>';
  }
  function angryFx() {
    return '<span class="fx fx-angry">'
      + '<i class="steam a"></i><i class="steam b"></i><i class="steam c"></i><i class="glow"></i>'
      + '</span>';
  }
  function surpriseFx() {
    return '<span class="fx fx-surprise"><b class="bang">!</b></span>';
  }
  function sleepyFx() {
    return '<span class="fx fx-sleepy"><b class="zz a">Z</b><b class="zz b">Z</b></span>';
  }
  function thumbFx() {
    return '<span class="fx fx-thumb"><b class="tx">최고!</b></span>';
  }

  /* ── 레키 그림 찾기 — 화면 어디에 있든, 몇 개든 ───────────────────────── */
  var SEL = [
    '#vs-hero-in',            /* 음성방 1채널·4채널의 1번 레키 카드 */
    '#rk-gate .gt-rk',        /* 대문 레키 */
    '.vs-hero-in',
    '[data-rk-mood-host]',    /* 앞으로 생길 채널·타일이 스스로 붙이는 표시 */
    '.rk-rekki', '.vt-rekki', '.rk-rekki-host'
  ];
  function rekiHosts() {
    var out = [];
    var add = function (e) {
      if (!e || !e.nodeType || e === document.body || e === document.documentElement) return;
      if (out.indexOf(e) >= 0) return;
      /* 이미 잡은 상자의 안쪽이면 건너뛴다(효과가 두 번 겹치지 않게) */
      for (var i = 0; i < out.length; i++) if (out[i].contains(e)) return;
      for (var j = out.length - 1; j >= 0; j--) if (e.contains(out[j])) out.splice(j, 1);
      out.push(e);
    };
    for (var s = 0; s < SEL.length; s++) {
      var list = null;
      try { list = document.querySelectorAll(SEL[s]); } catch (e0) { continue; }
      for (var i = 0; i < list.length; i++) add(list[i]);
    }
    /* 레키 그림(img)·영상(video)이 있는 자리도 자동으로 — 새 채널도 그냥 붙는다 */
    var imgs = document.querySelectorAll('img[src*="rekki"], video[src*="rekki"]');
    for (var k = 0; k < imgs.length; k++) {
      var p = imgs[k].closest('.vs-hero-in') || imgs[k].closest('[data-rk-mood-host]') || imgs[k].parentElement;
      add(p);
    }
    return out;
  }

  function layerOf(host) {
    if (!host) return null;
    try { host.classList.add('rk-host-mo'); } catch (e) {}
    var fx = host.querySelector(':scope > .rkfx');
    if (!fx) {
      fx = document.createElement('span');
      fx.className = 'rkfx';
      fx.setAttribute('aria-hidden', 'true');
      host.appendChild(fx);
    }
    return fx;
  }

  var CUR = '', timer = 0;

  function clearHosts() {
    var hs = rekiHosts();
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      try {
        h.className = String(h.className).replace(/\brk-mo-\S+/g, '').replace(/\s+/g, ' ').trim();
        h.removeAttribute('data-rk-mood');
      } catch (e) {}
      var fx = h.querySelector(':scope > .rkfx');
      if (fx) { try { fx.innerHTML = ''; } catch (e2) {} }
    }
  }

  function apply(mood, act, ms) {
    var a = String(act || mood || '').toLowerCase();
    if (!a || a === 'neutral' || a === 'calm' || a === 'none') { CUR = ''; clearHosts(); return false; }
    var def = null;
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].a === a) { def = MOODS[i]; break; }
    if (!def) { CUR = ''; clearHosts(); return false; }

    CUR = a;
    var hs = rekiHosts();
    for (var n = 0; n < hs.length; n++) {
      var host = hs[n];
      var fx = layerOf(host);
      if (!fx) continue;
      try {
        host.className = String(host.className).replace(/\brk-mo-\S+/g, '').replace(/\s+/g, ' ').trim();
        void host.offsetWidth;                       /* 애니메이션 다시 시작 */
        host.classList.add('rk-mo-' + a);
        host.setAttribute('data-rk-mood', a);
      } catch (e1) {}
      fx.innerHTML = def.fx();
      try {
        var hr = host.getBoundingClientRect();
        fx.classList.toggle('rkfx-mini', (hr.width > 0 && hr.width < 110) || (hr.height > 0 && hr.height < 90));
      } catch (eMini) {}
    }
    try { document.body.setAttribute('data-rk-mood', a); } catch (e2) {}
    try { var vs = document.getElementById('rk-vs'); if (vs) vs.setAttribute('data-rk-mood', a); } catch (e3) {}
    try {
      var gate = document.getElementById('rk-gate');
      if (gate) gate.setAttribute('data-rk-mood', a);
    } catch (e4) {}
    clearTimeout(timer);
    timer = setTimeout(function () { CUR = ''; clearHosts(); }, Math.max(1200, Number(ms) || def.ms));
    /* 기존 표정 엔진의 몸짓도 함께(있으면) */
    try {
      var pm = PREV_MAP[a];
      if (PREV && pm) PREV(pm[0], pm[1], 88);
    } catch (ePrev) {}
    return true;
  }

  /* ── 바깥에 내주는 손잡이 ─────────────────────────────────────────────── */
  window.rkSetRekkiMood = function (mood, act, ms) {
    var a = act || mood;
    /* v607 이름(sad_tear·big_laugh…)도 그대로 받아 준다 */
    var alias = { sad_tear: 'cry', sad: 'cry', big_laugh: 'laugh', joy: 'laugh', hazard_blink: 'hazard',
      shake: 'angry', urgent: 'angry', surprise_jump: 'surprise', thumb: 'thumb', nod: 'greet', empathy: 'heart' };
    if (alias[a]) a = alias[a];
    return apply(mood, a, ms);
  };
  window.rkMoodReset = function () { return apply('neutral', '', 0); };
  /* 앱이 바로 건네는 한 마디 — 음성방 자막(rkVsSub) → 말소리 → 말풍선 순서로 보여 준다 */
  window.rkMoodReply = function (tx) {
    var s = String(tx == null ? '' : tx).trim();
    if (!s) return;
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + s); } catch (e0) {}
    try {
      if (typeof window.say === 'function') window.say(s);
    } catch (e1) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', s); } catch (e2) {}
  };
  window.rkMoodHit = function (text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s || s.length > 60) return null;
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].re.test(s)) return MOODS[i];
    return null;
  };
  /* 표정·동작 명령이면 즉시 연출하고 true. 아니면 기본 표정으로 되돌리고 false */
  window.rkMoodNote = function (text) {
    var hit = window.rkMoodHit(text);
    if (hit) { apply(hit.a, hit.a, hit.ms); return hit; }
    if (CUR) { CUR = ''; clearHosts(); }
    return null;
  };

  /* 새 화면이 그려져도 다음 명령 때 자동으로 찾는다 — 따로 등록할 필요 없음 */
  document.addEventListener('DOMContentLoaded', function () { try { layerOf; } catch (e) {} });
})();

/* ── assets/apps-v608.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v608 (#94331 · #94336 · #94351 · #94366) — [앱 전체] → [전체 메뉴]
   · 대문 우측 위 [앱 전체]를 누르면, 무거운 레거시 화면(1/4~4/4 영상·구형 음성창)
     대신 깔끔한 20칸 원터치 [전체 메뉴]가 열린다.
   · 레거시 DOM·함수는 지우지 않는다(그대로 두고 화면만 덮는다). 대신 열 때
     모든 동영상·오디오를 반드시 멈춰 배터리·이중 재생을 막는다.
   · 타일은 앱의 기존 기능을 그대로 부른다(먹통 0건). 한 함수가 없으면 다음 후보로.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ICON = function (id, w) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"'
      + ' style="width:' + (w || 19) + 'px;height:' + (w || 19) + 'px;fill:none;stroke:currentColor;'
      + 'stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#' + id + '"/></svg>';
  };

  /* ── 타일 정의 — run: 앞에서부터 시도해 처음 열린 기능을 쓴다 ────────── */
  var TILES = [
    { k: 'cctv', t: '고속도로 CCTV', ico: 'i-cctv', hot: 1,
      run: [function () { return window.rkCctvOpen && window.rkCctvOpen({}); },
            function () { return window.rkTvOpen && window.rkTvOpen('cctv'); }] },
    { k: 'calc', t: '표준요금 계산', ico: 'i-calc', hot: 1,
      run: [function () { return window.openCalc && window.openCalc(); },
            function () { return window.rkDocCenter && window.rkDocCenter('calc'); }] },
    { k: 'cam', t: 'AI 카메라 판독', ico: 'i-camera', hot: 1,
      run: [function () { return window.rkCamOpen && window.rkCamOpen('photo'); },
            function () { return window.rkTvOpen && window.rkTvOpen('cam'); }] },
    { k: 'talk', t: '레키 음성상담', ico: 'i-mic', hot: 1,
      run: [function () { return window.rkVsOpen && window.rkVsOpen(); },
            function () { return window.openVoice && window.openVoice(); }] },
    { k: 'here', t: '실시간 내 위치', ico: 'i-pin',
      run: [function () { return window.openLocTrack && window.openLocTrack(); },
            function () { return window.rkNowOpen && window.rkNowOpen(); }] },
    { k: 'shop', t: '주변 업체 검색', ico: 'i-search',
      run: [function () { return window.rkNowOpen && window.rkNowOpen(); },
            function () { return window.openShopSearch && window.openShopSearch(''); }] },
    { k: 'naver', t: '네이버 검색', ico: 'i-globe',
      run: [function () { return openChannel('naver'); }] },
    { k: 'yt', t: '유튜브 바로보기', ico: 'i-play',
      run: [function () { return openChannel('youtube'); }] },
    { k: 'radio', t: '라디오·음악', ico: 'i-radio',
      run: [function () { return window.openRadioSheet && window.openRadioSheet('menu'); },
            function () { return window.rkTvOpen && window.rkTvOpen('radio'); }] },
    { k: 'wx', t: '날씨·유가·노면', ico: 'i-cloud',
      run: [function () { return openChannel('wx'); }] },
    { k: 'consent', t: '구난 동의서', ico: 'i-clipboard',
      run: [function () { return window.rkDocCenter && window.rkDocCenter('consent'); }] },
    { k: 'docs', t: '만능 문서함', ico: 'i-folder',
      run: [function () { return window.rkDocCenter && window.rkDocCenter('box'); },
            function () { return window.rkDocCenter && window.rkDocCenter('check'); }] },
    { k: 'card', t: '명함 연락처', ico: 'i-contacts',
      run: [function () { return window.rkCardOpen && window.rkCardOpen(); }] },
    { k: 'group', t: '운전·모임 위치', ico: 'i-family',
      run: [function () { return window.rkGrpOpen && window.rkGrpOpen(); },
            function () { return window.rkTvOpen && window.rkTvOpen('meet'); }] },
    { k: 'sos', t: '긴급 비상콜', ico: 'i-siren', sos: 1,
      /* v611 — 렉카연대 1599-4984 · 112 경찰 · 119 소방 · 1588-2504 고속도로 상황실을
         한 화면에서 원터치로 고르고, 같은 화면에서 사고제보까지 올린다 */
      run: [function () { return window.rkEmergencyOpen && window.rkEmergencyOpen(); },
            function () { return window.openCallAsk && window.openCallAsk({ preventDefault: function () {} }); },
            function () { try { location.href = 'tel:15994984'; return true; } catch (e) { return false; } }] },
    { k: 'faq', t: '이용안내 FAQ', ico: 'i-faq',
      run: [function () { return window.rkGuideOpenTv && window.rkGuideOpenTv(); },
            function () { return window.rkOpenMenu && window.rkOpenMenu(); }] }
  ];

  var DARK = [
    { k: 'obs', t: '전국 관제 상황실', ico: 'i-shield-map', lock: 1,
      run: [function () { return window.openDispatchAdmin && window.openDispatchAdmin(); }] },
    { k: 'tax', t: '세금계산서 도우미', ico: 'i-receipt',
      run: [function () { return window.rkTaxOpen && window.rkTaxOpen(null); }] },
    /* v609(#94981·#94986·#94991) — 사장님 최종 확정: 이 칸은 **광고주·제휴처 문의**용으로 이름을 분명히.
       업체·기사 등록은 위쪽 밝은 고객 영역의 [무료 회원·업체등록] 배너가 맡는다. */
    { k: 'promo', t: '광고·제휴 안내', ico: 'i-mega',
      run: [function () { return window.openPrtBenefit && window.openPrtBenefit('menu'); }] },
    { k: 'admin', t: '개선·피드백 관리자모드', ico: 'i-wrench', lock: 1,
      run: [function () { return window.openFeedback && window.openFeedback(true); },
            function () { return window.rkTvOpenBill && window.rkTvOpenBill(); }] }
  ];

  var root = null, built = false;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function tileHtml(it) {
    /* v609 — t2 가 있으면 두 줄(예: '업체·기사' / '무료입점·광고')로 보여 준다 */
    var tx = esc(it.t) + (it.t2 ? '<em class="t-tx2">' + esc(it.t2) + '</em>' : '');
    return '<button type="button" class="rka-tile' + (it.hot ? ' hot' : '') + (it.sos ? ' sos' : '') + '"'
      + ' data-k="' + esc(it.k) + '" aria-label="' + esc(it.full || it.t) + ' — 바로 열기">'
      + (it.lock ? '<span class="rka-lock" aria-hidden="true">' + ICON('i-lock', 11) + '</span>' : '')
      + '<span class="t-ico" aria-hidden="true">' + ICON(it.ico) + '</span>'
      + '<span class="t-tx">' + tx + '</span></button>';
  }

  function build() {
    if (built) return root;
    built = true;
    root = el('section');
    root.id = 'rk-apps';
    root.setAttribute('aria-label', '전체 메뉴 — 20개 원터치');
    root.hidden = true;

    var top = el('div', 'rka-top');
    top.innerHTML =
      '<div class="rka-bar">'
        + '<button type="button" class="rka-back" id="rka-back" aria-label="대문으로 돌아가기">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 4.5 7.5 12 15 19.5"/></svg>'
          + '대문으로</button>'
        + '<b class="rka-ttl">전체 메뉴</b>'
        + '<a class="rka-tel" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L8.1 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2Z"/></svg>'
          + '1599-4984</a>'
      + '</div>'
      + '<div class="rka-note">'
        + '<span class="rka-note-tx"><b>말하기 곤란할 땐 터치로 바로</b>'
        + '<span>음성 없이 조용히 한 번에 열립니다</span></span>'
        + '<button type="button" class="rka-quiet" id="rka-quiet" aria-pressed="false" aria-label="조용한 모드 — 소리를 모두 끕니다">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>'
          + '조용한 모드</button>'
      + '</div>';
    root.appendChild(top);

    var body = el('div', 'rka-body');
    var inner = el('div', 'rka-inner');

    /* ══ v609(#94981·#94986·#94991) — 무료 회원·업체등록 ══════════════════
       사장님: "일반 고객·기사·신규 업체 누구나 바로 가입/등록 창으로 들어가게."
       고객 영역 **맨 앞**에 큰 배너를 두고, 누르면 ① 고객(내 차) 등록 ② 기사·업체 등록
       ③ 광고·제휴 문의 세 갈래를 그 자리에서 고르게 한다(1번 더 누르면 각 등록 창). */
    var reg = el('div', 'rka-reg');
    reg.innerHTML =
      '<button type="button" class="rka-reg-btn" id="rka-reg" aria-expanded="false" '
      + 'aria-label="무료 회원·업체등록 — 고객·기사·신규 업체 누구나 무료로 등록">'
      + '<span class="rka-reg-ico" aria-hidden="true">' + ICON('i-person', 21) + '</span>'
      + '<span class="rka-reg-tx"><b>무료 회원·업체등록</b><i>고객 · 기사 · 신규 업체 누구나 무료</i></span>'
      + '<span class="rka-reg-go">등록하기</span></button>'
      + '<div class="rka-reg-pick" id="rka-reg-pick" hidden>'
      + '<button type="button" class="rka-reg-p" data-reg="cust"><span class="p-ico" aria-hidden="true">' + ICON('i-car', 16) + '</span><b>고객 · 내 차 등록</b><i>차량등록증 사진 한 장</i></button>'
      + '<button type="button" class="rka-reg-p" data-reg="prt"><span class="p-ico" aria-hidden="true">' + ICON('i-truck', 16) + '</span><b>기사 · 업체 등록</b><i>사업자등록증 · 차량등록증</i></button>'
      + '<button type="button" class="rka-reg-p" data-reg="ad"><span class="p-ico" aria-hidden="true">' + ICON('i-mega', 16) + '</span><b>광고 · 제휴 문의</b><i>무료 입점 · 제휴 안내</i></button>'
      + '</div>';
    inner.appendChild(reg);

    /* v611 — 사고·전복·정차 차량을 목격하면 여기서 한 번에 제보(대문 TV 1순위 속보로 송출) */
    var rep = el('div', 'rka-rep');
    rep.innerHTML =
      '<button type="button" class="rka-rep-btn" id="rka-rep" '
      + 'aria-label="실시간 사고제보 — 영상 또는 문자·사진으로 올리면 대문 TV 긴급 속보로 송출">'
      + '<span class="rka-rep-ico" aria-hidden="true">' + ICON('i-siren', 20) + '</span>'
      + '<span class="rka-rep-tx"><b>실시간 사고제보</b><i>영상 · 사진 · 문자로 올리면 대문 TV 1순위 속보</i></span>'
      + '<span class="rka-rep-go">제보하기</span></button>';
    inner.appendChild(rep);

    /* v731 (사장님 지시) — 「생활편의」 통합 배너: 운전·차량 7 + 주부·생활·2040·매장 7 = 14가지 */
    var lifeB = el('div', 'rka-life');
    lifeB.innerHTML =
      '<button type="button" class="rka-life-btn" id="rka-life" aria-label="생활편의 — 운전·차량·주부·생활·2040·관리자 14가지 통합 메뉴 열기">'
      + '<span class="rka-life-ico" aria-hidden="true">' + ICON('i-sparkle', 20) + '</span>'
      + '<span class="rka-life-tx"><b>생활편의</b><i>운전·차량 · 주부·생활 · 2040 · 관리자 — 14가지 원터치</i></span>'
      + '<span class="rka-life-go">열기</span></button>';
    inner.appendChild(lifeB);

    var h1 = el('div', 'rka-hd', '<b>고객 · 생활 · 현장 메뉴 (16)</b><span>원터치 실행</span>');
    var g1 = el('div', 'rka-grid');
    g1.innerHTML = TILES.map(tileHtml).join('');
    inner.appendChild(h1);
    inner.appendChild(g1);

    var dark = el('div', 'rka-dark');
    var h2 = el('div', 'rka-hd', '<b>기사 · 제휴 · 운영 업무 (4)</b><span>원터치 · 인증 연결</span>');
    var g2 = el('div', 'rka-grid');
    g2.innerHTML = DARK.map(tileHtml).join('');
    dark.appendChild(h2);
    dark.appendChild(g2);
    inner.appendChild(dark);
    inner.appendChild(el('p', 'rka-foot', '미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께'));
    body.appendChild(inner);
    root.appendChild(body);

    document.body.appendChild(root);

    root.querySelector('#rka-back').addEventListener('click', function (ev) {
      ev.preventDefault();
      close();
      try { if (typeof window.rkGateShow === 'function') window.rkGateShow(); } catch (e) {}
    });
    root.querySelector('#rka-quiet').addEventListener('click', function (ev) {
      ev.preventDefault();
      var on = this.getAttribute('data-on') === '1' ? false : true;
      this.setAttribute('data-on', on ? '1' : '0');
      this.setAttribute('aria-pressed', on ? 'true' : 'false');
      try { if (window.rk607SetMuted) window.rk607SetMuted(on); } catch (e) {}
      if (on) { try { speechSynthesis.cancel(); } catch (e2) {} silenceMedia(); }
      try { if (typeof window.setToast === 'function') window.setToast(on ? '조용한 모드 — 소리를 모두 껐습니다.' : '소리를 다시 켰습니다.'); } catch (e3) {}
    });
    root.querySelectorAll('.rka-tile').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); runTile(this.getAttribute('data-k')); });
    });
    /* v731 — 생활편의 통합 배너 */
    var lifeBtn = root.querySelector('#rka-life');
    if (lifeBtn) lifeBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var okL = false;
      try { okL = !!(window.rkLifeOpen && window.rkLifeOpen({})); } catch (eLife) { okL = false; }
      if (!okL) { try { if (typeof window.setToast === 'function') window.setToast('생활편의를 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (eLife2) {} }
    });
    /* v611 — 실시간 사고제보 배너 */
    var repBtn = root.querySelector('#rka-rep');
    if (repBtn) repBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var ok = false;
      try { ok = !!(window.rkReportOpen && window.rkReportOpen('video')); } catch (eRep) { ok = false; }
      if (!ok) { try { if (typeof window.setToast === 'function') window.setToast('제보 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (eRep2) {} }
    });
    /* v609 — 무료 회원·업체등록 배너 → 고객/기사/광고 세 갈래 */
    var regBtn = root.querySelector('#rka-reg'), regPick = root.querySelector('#rka-reg-pick');
    if (regBtn && regPick) {
      regBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        var open = regPick.hidden;
        regPick.hidden = !open;
        regBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        regBtn.classList.toggle('on', open);
      });
      regPick.querySelectorAll('.rka-reg-p').forEach(function (b) {
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          var k = this.getAttribute('data-reg');
          var ok = false;
          try {
            if (k === 'cust') ok = !!(window.openCustReg && window.openCustReg());
            else if (k === 'prt') ok = !!(window.openPartnerReg && window.openPartnerReg());
            else { window.openPrtBenefit && window.openPrtBenefit('menu'); ok = true; }
          } catch (eReg) { ok = false; }
          if (!ok) {
            try { if (typeof window.setToast === 'function') window.setToast('등록 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (eReg2) {}
          }
        });
      });
    }
    return root;
  }

  /* ── 동영상·오디오 정지(레거시 자동재생 금지) ───────────────────────── */
  function silenceMedia() {
    try {
      var vs = document.querySelectorAll('video');
      for (var i = 0; i < vs.length; i++) {
        try { vs[i].autoplay = false; vs[i].removeAttribute('autoplay'); } catch (e0) {}
        try { if (!vs[i].paused) vs[i].pause(); } catch (e1) {}
      }
      var as = document.querySelectorAll('audio');
      for (var j = 0; j < as.length; j++) { try { if (!as[j].paused) as[j].pause(); } catch (e2) {} }
    } catch (e) {}
  }
  /* 레거시 화면이 스스로 영상을 다시 틀어도 메뉴가 떠 있는 동안은 계속 멈춰 둔다 */
  var guardT = 0;
  function startGuard() {
    if (guardT) return;
    guardT = setInterval(silenceMedia, 400);
  }
  function stopGuard() {
    if (!guardT) return;
    clearInterval(guardT);
    guardT = 0;
  }

  /* ── 손안의 티비(4채널) 안의 앱을 연다 — 방이 닫혀 있으면 방을 먼저 열고 그 칸에 올린다 ── */
  function openChannel(app, opts) {
    var run = function () {
      try {
        if (window.rkTvOpen) return !!window.rkTvOpen(app, opts || {});
      } catch (e) {}
      return false;
    };
    var vs = document.getElementById('rk-vs');
    if (!vs || vs.hidden) {
      try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e0) {}
      setTimeout(run, 420);
      setTimeout(run, 1100);
      return true;
    }
    return run();
  }
  window.rkAppsOpenChannel = openChannel;

  function runTile(k) {
    var all = TILES.concat(DARK), it = null;
    for (var i = 0; i < all.length; i++) if (all[i].k === k) { it = all[i]; break; }
    if (!it) return;
    for (var n = 0; n < it.run.length; n++) {
      var ok = false;
      try { ok = it.run[n](); } catch (e) { ok = false; }
      if (ok) { try { if (window.rkAppsTrack) window.rkAppsTrack(k); } catch (e2) {} return; }
    }
    try { if (typeof window.setToast === 'function') window.setToast('「' + it.t + '」 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e3) {}
  }

  /* 레거시 배경영상은 메뉴가 떠 있는 동안 스스로 다시 틀지 못하게 한다 */
  var origTvPlay = null;
  function muteLegacyTvPlay() {
    try {
      if (typeof window.rkTvPlay === 'function' && !origTvPlay) {
        origTvPlay = window.rkTvPlay;
        window.rkTvPlay = function () { /* 전체 메뉴가 떠 있는 동안 레거시 배경영상은 켜지 않는다 */ };
      }
    } catch (e) {}
  }
  function restoreLegacyTvPlay() {
    try {
      if (origTvPlay) { window.rkTvPlay = origTvPlay; origTvPlay = null; }
    } catch (e) {}
  }

  function open() {
    build();
    root.hidden = false;
    try { document.body.classList.add('rk-apps-on'); } catch (e) {}
    try { document.documentElement.classList.add('rk-gate-lock'); } catch (e0) {}
    /* v609(#95003) — 열려 있는 동안 하단을 가리는 안내 토스트는 즉시 걷는다 */
    try {
      var zt = document.getElementById('rk-zoom-tip');
      if (zt) zt.classList.remove('on');
      var st = document.getElementById('sms-toast');
      if (st) { st.classList.remove('show'); st.textContent = ''; }
    } catch (eT0) {}
    muteLegacyTvPlay();
    silenceMedia();
    startGuard();
    try { setTimeout(silenceMedia, 60); setTimeout(silenceMedia, 450); } catch (eSM) {}
    /* 구형 음성창이 떠 있었으면 닫는다(이중 영상·이중 소리 방지) */
    try { var vs = document.getElementById('rk-vs'); if (vs && !vs.hidden && window.rkVsEnd) window.rkVsEnd(); } catch (e2) {}
    try { root.querySelector('.rka-body').scrollTop = 0; } catch (e3) {}
    return true;
  }
  function isOpen() { return !!(root && !root.hidden); }
  function close() {
    if (root) root.hidden = true;
    stopGuard();
    restoreLegacyTvPlay();
    try { document.body.classList.remove('rk-apps-on'); } catch (e) {}
    try { document.documentElement.classList.remove('rk-gate-lock'); } catch (e0) {}
    return false;
  }
  window.rkAppsOpen = open;
  window.rkAppsClose = close;
  window.rkAppsToggle = function () { return isOpen() ? close() : open(); };
  window.rkAppsIsOpen = isOpen;

  /* ── [앱 전체] 버튼에 연결(대문 쪽 처리보다 먼저 가로챈) ─────────── */
  function hookGateApp() {
    if (window.__rkAppsHooked) return;
    window.__rkAppsHooked = 1;
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var b = t.closest('#gt-app');
      if (!b) return;
      /* 대문의 기본 처리(대문 숨김)는 그대로 두고, 그 위에 전체 메뉴를 올린다 */
      open();
    }, true);
  }
  hookGateApp();

  /* 영상 칸을 빨리 바꿀 때 나는 "play() interrupted" 알림은 오류가 아니라 정상 전환음이다 — 화면을 멈추지 않게 삼킨다 */
  try {
    window.addEventListener('unhandledrejection', function (ev) {
      try {
        var m = String((ev.reason && (ev.reason.message || ev.reason)) || '');
        if (/play\(\) request was interrupted|play\(\) failed because the (user|media)/i.test(m)) ev.preventDefault();
      } catch (e) {}
    });
  } catch (eUR) {}

  /* 뒤로가기: 메뉴가 떠 있으면 메뉴만 닫고 대문으로 */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !isOpen()) return;
    close();
    try { if (typeof window.rkGateShow === 'function') window.rkGateShow(); } catch (e) {}
  }, true);

  document.addEventListener('DOMContentLoaded', hookGateApp);
})();

/* ── assets/gate-brief-v609.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v609 (#94475 · #94489 · #94494) — 대문 상단 대표 메인 모니터 「레키 브리핑」

   사장님 확정 내용
     · 관리자 [공지]·[홍보·도메인]·[광고]에 **활성 항목이 1건 이상** 있을 때만,
       앱을 열면 대문 맨 위 모니터 **1번 자리**에 레키가 나와 그 공지/광고를
       설명하는 브리핑 슬라이드가 **먼저** 뜬다. (0건이면 기존 홍보영상이 바로 나온다)
     · 브리핑 동안: 레키 애니메이션 + **큰 자막**(무음이어도 100% 판독) + 음성 안내
       + **앱 안 음량 고정 잠금**(단추 disabled · '음량 고정' 배지)
       + **[확인 · 다음으로]** 를 누르기 전에는 다음 화면으로 넘어가지 않음.
     · [확인 · 다음으로] → 서버(KV)에 확인 건수·시각을 남기고 → 다음 영상으로 전환.
     · 한 폰에서 이미 확인한 항목은 다시 붙잡지 않는다(다음에 새 공지가 오면 또 뜬다).

   · Worker: rekka-fleet /api/notice/feed(공개) · /api/ack(공개 POST) · /api/ack/counts(관리자)
   · 이모지 금지 규칙(scripts/check_ui_rules.py) — 그림문자 대신 SVG 를 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkBrief609) return;
  window.__rkBrief609 = 1;

  var RK_API = 'https://rekka-fleet.mokis6440.workers.dev';
  var AD_API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/ads';
  var SEEN_KEY = 'rk-brief-seen-v609';
  var BRIEF_VOL = 0.8;          /* 브리핑 동안 앱 안 음량 고정값(80%) */
  var MAX_ITEMS = 3;            /* 한 번에 붙잡는 최대 항목 — 밀린 공지는 다음에 */
  var SUB_MAX = 200;            /* 큰 자막에 담는 글자 수 */

  var S = {
    items: [], i: 0, on: false, done: false, ready: false, loading: false, refreshed: 0,
    pending: false, timer: 0, utter: null, holding: false, lock: null, bound: false
  };

  var SVG = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4.4" y="10.4" width="15.2" height="10" rx="2.4"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.8 12.6 9.7 17.5 19.2 6.9"/></svg>',
    mega: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="width:1em;height:1em"><path d="M4 10.2v3.6l2.6.6 1 4.2h2l-.8-3.7 8.6 3.9V5.2L6.6 9.6z" fill="currentColor" fill-opacity=".2"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="width:1em;height:1em"><path d="M12 3.4a5.4 5.4 0 0 0-5.4 5.4c0 4-1.4 5.8-1.4 5.8h13.6s-1.4-1.8-1.4-5.8A5.4 5.4 0 0 0 12 3.4Z" fill="currentColor" fill-opacity=".18"/><path d="M10.3 18a1.9 1.9 0 0 0 3.4 0"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function muted() {
    try { if (typeof window.rk607Muted === 'function') return !!window.rk607Muted(); } catch (e) {}
    try { return localStorage.getItem('rk_meet_mute_v1') === '1'; } catch (e2) {}
    return false;
  }
  function gate() { return $('rk-gate'); }
  function gateOpen() { var g = gate(); return !!(g && !g.hidden); }
  function soundOn() {
    try { if (typeof window.rkGateSoundOn === 'function') return !!window.rkGateSoundOn(); } catch (e) {}
    return false;
  }

  /* ── 이미 확인한 항목 ─────────────────────────────────────────────────── */
  function seenList() {
    try { var a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function hasSeen(id) { return seenList().indexOf(String(id)) >= 0; }
  function markSeen(id) {
    var a = seenList().filter(function (x) { return String(x) !== String(id); });
    a.unshift(String(id));
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(a.slice(0, 80))); } catch (e) {}
  }

  /* ── 공지·광고 모으기 ──────────────────────────────────────────────────── */
  function roleDriver() {
    try { if (typeof window.rkNtcDriverMode === 'function') return !!window.rkNtcDriverMode(); } catch (e) {}
    return false;
  }
  function roleOk(target, drv) {
    if (target === 'all') return true;
    return drv ? target === 'driver' : target === 'customer';
  }
  function normNotice(n) {
    if (!n || !n.title) return null;
    var t = String(n.target || 'all');
    if (t !== 'driver' && t !== 'customer') t = 'all';
    return { kind: 'notice', id: String(n.id || ''), target: t, title: String(n.title).slice(0, 80), body: String(n.body || ''), at: String(n.at || '') };
  }
  function normAd(a) {
    if (!a || !a.name) return null;
    return {
      kind: 'ad', id: String(a.id || ''), target: 'all',
      title: String(a.name).slice(0, 30) + (a.kind ? ' · ' + String(a.kind).slice(0, 24) : ''),
      body: String(a.desc || '').slice(0, 120) + (a.tel ? ' · 전화 ' + String(a.tel) : ''),
      at: String(a.pub || a.from || '')
    };
  }
  function adOnAir(a) {
    if (!a || a.on === 0) return false;
    try { if (typeof window.rkAdOnAirNow === 'function') return !!window.rkAdOnAirNow(a); } catch (e) {}
    var d = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var day = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    if (a.from && day < a.from) return false;
    if (a.to && day > a.to) return false;
    return true;
  }
  function takeNotices(cb) {
    /* 앱이 이미 받아 둔 공지 목록(rkNtcState)을 먼저 쓴다 — KV 읽기를 두 번 하지 않는다 */
    var tries = 0;
    var wait = setInterval(function () {
      tries++;
      var st = window.rkNtcState;
      if (st && st.ready) { clearInterval(wait); cb(st.items || []); return; }
      if (tries > 20) { clearInterval(wait); cb(null); }
    }, 160);
  }
  function takeAds(cb) {
    try {
      if (typeof window.rkAdsLive === 'function') {
        var live = window.rkAdsLive();
        if (live && live.length) { cb(live); return; }
      }
    } catch (e) {}
    var done = false;
    var fin = function (list) { if (done) return; done = true; cb(list || []); };
    try {
      fetch(AD_API + '?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { fin((j && j.ok && Array.isArray(j.items)) ? j.items : []); })
        ['catch'](function () { fin([]); });
    } catch (e2) { fin([]); }
    setTimeout(function () { fin([]); }, 3500);
  }
  function collect(cb, force) {
    if (S.loading) { cb(); return; }
    S.loading = true;
    var getN = function (done) {
      if (force) {
        /* 서버 KV 는 방금 등록한 공지가 몇 초 늦게 보일 수 있다 — 강제로 새로 받아 온다 */
        try {
          fetch(RK_API + '/api/notice/feed?_=' + Date.now(), { cache: 'no-store' })
            .then(function (r) { return r.json(); })
            .then(function (j) { done((j && j.ok && Array.isArray(j.items)) ? j.items : []); })
            ['catch'](function () { done([]); });
          return;
        } catch (eF) {}
      }
      takeNotices(done);
    };
    getN(function (notices) {
      var proceed = function (nlist) {
        takeAds(function (ads) {
          var drv = roleDriver(), out = [], i, n;
          nlist = nlist || [];
          for (i = 0; i < nlist.length; i++) {
            n = normNotice(nlist[i]);
            if (!n || !n.id) continue;
            if (!roleOk(n.target, drv)) continue;
            if (hasSeen(n.id)) continue;
            out.push(n);
          }
          var adMax = out.length ? 1 : 2;   /* 공지가 있으면 광고는 한 편만 덧붙인다 */
          var ac = 0;
          for (i = 0; i < ads.length && ac < adMax; i++) {
            var a = normAd(ads[i]);
            if (!a || !a.id) continue;
            if (!adOnAir(ads[i])) continue;
            if (hasSeen(a.id)) continue;
            out.push(a); ac++;
          }
          S.items = out.slice(0, MAX_ITEMS);
          S.ready = true;
          S.loading = false;
          cb();
        });
      };
      if (notices) { proceed(notices); return; }
      /* 앱 목록이 아직이면 서버에서 한 번만 받아 온다 */
      try {
        fetch(RK_API + '/api/notice/feed?_=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (j) { proceed((j && j.ok && Array.isArray(j.items)) ? j.items : []); })
          ['catch'](function () { proceed([]); });
      } catch (e3) { proceed([]); }
    });
  }

  /* ── 화면 만들기 ──────────────────────────────────────────────────────── */
  function build() {
    var scr = $('gt-scr');
    if (!scr) return false;
    if ($('gt-brief')) return true;
    var d = document.createElement('div');
    d.id = 'gt-brief';
    d.hidden = true;
    d.setAttribute('role', 'region');
    d.setAttribute('aria-label', '레키 브리핑 — 공지·광고 안내');
    d.innerHTML =
      '<div class="gb-hd">'
      + '<span class="gb-tag" id="gb-tag">' + SVG.bell + '<span id="gb-tag-tx">공지</span></span>'
      + '<span class="gb-who" id="gb-who">레키 브리핑</span>'
      + '<span class="gb-lock" id="gb-lock">' + SVG.lock + '음량 고정</span>'
      + '<span class="gb-step" id="gb-step">1 / 1</span>'
      + '</div>'
      + '<div class="gb-main">'
      + '<div class="gb-rk" id="gb-rk">'
      + '<video id="gb-rk-v" src="assets/rekki-mascot/04_cheer_beacon.webm" muted loop playsinline preload="auto" aria-hidden="true"></video>'
      + '<img id="gb-rk-i" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" aria-hidden="true">'
      + '<span class="gb-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
      + '</div>'
      + '<div class="gb-txt">'
      + '<div class="gb-ttl" id="gb-ttl"></div>'
      + '<div class="gb-sub" id="gb-sub" aria-live="polite"></div>'
      + '</div>'
      + '</div>'
      + '<div class="gb-foot">'
      + '<span class="gb-bar"><i id="gb-bar-i"></i></span>'
      + '<button type="button" class="gb-ok" id="gb-ok">' + SVG.ok + '확인 · 다음으로</button>'
      + '</div>';
    scr.appendChild(d);
    var b = $('gb-ok');
    if (b) b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); confirm(); });
    var v = $('gb-rk-v');
    if (v) {
      v.addEventListener('error', function () { try { $('gb-rk').setAttribute('data-fallback', '1'); } catch (e) {} });
      v.muted = true;
      try { v.play().catch(function () {}); } catch (e2) {}
    }
    return true;
  }

  /* ── 음량 잠금 ────────────────────────────────────────────────────────── */
  function lockVol() {
    if (S.holding) return;
    S.holding = true;
    var prev = { vol: null, off: null };
    try {
      if (window.rkBgm) {
        prev.vol = rkBgm.vol; prev.off = !!rkBgm.off;
        rkBgm.vol = BRIEF_VOL;
        if (rkBgm.off) rkBgm.off = false;
        try { if (typeof window.rkBgmPaint === 'function') window.rkBgmPaint(); } catch (e0) {}
      }
    } catch (e1) {}
    S.lock = prev;
    var ids = ['tv-vol-dn', 'tv-vol-up', 'tv-snd'];
    for (var i = 0; i < ids.length; i++) {
      var b = $(ids[i]);
      if (!b) continue;
      try { b.disabled = true; b.setAttribute('aria-disabled', 'true'); } catch (e2) {}
    }
    var vol = $('tv-vol');
    if (vol) { try { vol.classList.add('rk-vol-locked'); } catch (e3) {} }
    var gs = $('gt-snd');
    if (gs) { try { gs.disabled = true; gs.setAttribute('aria-disabled', 'true'); gs.setAttribute('data-rk-lock', '1'); } catch (e4) {} }
  }
  function unlockVol() {
    if (!S.holding) return;
    S.holding = false;
    try {
      if (window.rkBgm && S.lock) {
        if (S.lock.vol != null) rkBgm.vol = S.lock.vol;
        if (S.lock.off != null) rkBgm.off = !!S.lock.off;
        try { if (typeof window.rkBgmPaint === 'function') window.rkBgmPaint(); } catch (e0) {}
      }
    } catch (e1) {}
    S.lock = null;
    var ids = ['tv-vol-dn', 'tv-vol-up', 'tv-snd'];
    for (var i = 0; i < ids.length; i++) {
      var b = $(ids[i]);
      if (!b) continue;
      try { b.disabled = false; b.removeAttribute('aria-disabled'); } catch (e2) {}
    }
    var vol = $('tv-vol');
    if (vol) { try { vol.classList.remove('rk-vol-locked'); } catch (e3) {} }
    var gs = $('gt-snd');
    if (gs) { try { gs.disabled = false; gs.removeAttribute('aria-disabled'); gs.removeAttribute('data-rk-lock'); } catch (e4) {} }
  }

  /* ── 음성(TTS) ────────────────────────────────────────────────────────── */
  function koVoice() {
    try {
      var vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      var pick = null;
      for (var i = 0; i < vs.length; i++) {
        if (!/^ko([-_]|$)/i.test(vs[i].lang || '')) continue;
        if (!pick) pick = vs[i];
        if (/Yuna|Heami|Google/i.test(vs[i].name || '')) return vs[i];
      }
      return pick;
    } catch (e) { return null; }
  }
  function stopSpeak() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    S.utter = null;
    var b = $('gt-brief');
    if (b) b.classList.remove('speaking');
  }
  function speakText(text, onEnd) {
    var fin = function () { try { if (onEnd) onEnd(); } catch (e) {} };
    if (!text || muted()) { fin(); return false; }
    if (!soundOn()) { fin(); return false; }
    try {
      if (!window.speechSynthesis) { fin(); return false; }
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.98;
      u.pitch = 1.03;
      u.volume = 1;
      var v = koVoice();
      if (v) u.voice = v;
      var started = false;
      u.onstart = function () {
        started = true;
        S.pending = false;
        var el = $('gt-brief');
        if (el) el.classList.add('speaking');
      };
      u.onend = function () { S.utter = null; var el = $('gt-brief'); if (el) el.classList.remove('speaking'); fin(); };
      u.onerror = function () { S.utter = null; var el = $('gt-brief'); if (el) el.classList.remove('speaking'); fin(); };
      S.utter = u;
      window.speechSynthesis.speak(u);
      /* 자동재생 정책으로 말이 시작되지 않으면 — 첫 터치 때 다시 시도한다 */
      setTimeout(function () {
        if (!started && S.on && S.utter === u) S.pending = true;
      }, 520);
      return true;
    } catch (e2) { fin(); return false; }
  }

  /* ── 자막 타자기 ──────────────────────────────────────────────────────── */
  function paintBar(pct) {
    var b = $('gb-bar-i');
    if (b) b.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }
  function typeLines(host, text, msPerChar, done) {
    var full = String(text || '');
    var shown = 0;
    host.innerHTML = '';
    var line = document.createElement('span');
    line.className = 'gb-line';
    host.appendChild(line);
    var t0 = Date.now();
    clearInterval(S.timer);
    S.timer = setInterval(function () {
      var target = Math.min(full.length, Math.floor((Date.now() - t0) / msPerChar) + 1);
      if (target !== shown) {
        shown = target;
        line.textContent = full.slice(0, shown);
        paintBar((shown / Math.max(1, full.length)) * 100);
      }
      if (shown >= full.length) {
        clearInterval(S.timer); S.timer = 0;
        try { if (done) done(); } catch (e) {}
      }
    }, 40);
  }

  /* ── 슬라이드 그리기 ──────────────────────────────────────────────────── */
  function slideText(it) {
    var body = String(it.body || '').replace(/\s+/g, ' ').trim();
    var cut = body.length > SUB_MAX;
    if (cut) body = body.slice(0, SUB_MAX).replace(/\s+\S*$/, '') + '…';
    return { body: body, cut: cut };
  }
  function render() {
    var it = S.items[S.i];
    if (!it) { end(); return; }
    var box = $('gt-brief');
    if (!box) return;
    box.classList.remove('done');
    var isAd = it.kind === 'ad';
    var tag = $('gb-tag'), who = $('gb-who'), step = $('gb-step');
    var tagTx = isAd ? '광고' : (it.target === 'driver' ? '기사 공지' : (it.target === 'customer' ? '고객 공지' : '공지'));
    if (tag) {
      tag.className = 'gb-tag' + (isAd ? ' ad' : '');
      tag.innerHTML = (isAd ? SVG.mega : SVG.bell) + '<span id="gb-tag-tx">' + esc(tagTx) + '</span>';
    }
    if (who) who.textContent = isAd ? '레키가 광고를 소개합니다' : '레키가 공지를 알려 드립니다';
    if (step) step.textContent = (S.i + 1) + ' / ' + S.items.length;
    var ttl = $('gb-ttl'), sub = $('gb-sub');
    if (ttl) ttl.textContent = it.title;
    var tx = slideText(it);
    if (sub) {
      sub.innerHTML = '<span class="gb-line"></span>' + (tx.cut ? '<span class="gb-more">자세한 내용은 앱의 공지 창에서 볼 수 있어요</span>' : '');
    }
    paintBar(0);
    var spoken = it.title + (tx.body ? '. ' + tx.body.replace(/…$/, '') : '');
    var lineEl = sub ? sub.querySelector('.gb-line') : null;
    var speechDone = false, typeDone = false;
    var finish = function () {
      if (!speechDone || !typeDone) return;
      var b = $('gt-brief');
      if (b) b.classList.add('done');
      paintBar(100);
    };
    /* 음성이 나면 말 속도에 맞춰, 무음(회의 모드 포함)이면 읽을 수 있는 속도로 찍는다 */
    var willSpeak = !muted() && soundOn();
    var bodyLen = Math.max(8, String(tx.body || it.title).length);
    var msPerChar = willSpeak ? Math.max(20, Math.min(50, 5200 / bodyLen)) : 32;
    if (lineEl) {
      typeLines(lineEl, tx.body || it.title, msPerChar, function () { typeDone = true; finish(); });
    } else { typeDone = true; }
    speakText(spoken, function () {
      speechDone = true;
      /* 말이 끝나면 자막도 끝까지 보여 준다 */
      clearInterval(S.timer); S.timer = 0;
      if (lineEl) lineEl.textContent = tx.body || it.title;
      paintBar(100);
      typeDone = true;
      finish();
    });
  }

  /* ── 시작 / 확인 / 끝 ─────────────────────────────────────────────────── */
  function start() {
    if (S.on || !S.items.length) return false;
    if (!build()) return false;
    var g = gate();
    if (!g) return false;
    S.on = true; S.done = false; S.i = 0;
    g.classList.add('rk-brief-on');
    var scr = $('gt-scr');
    if (scr) scr.classList.add('rk-brief-live');
    var v = $('gt-vid');
    if (v) { try { v.pause(); v.muted = true; } catch (e) {} }
    /* v702 — 브리핑이 말로 읽는 동안은 모니터(TV 판) 소리도 비켜 준다(사람 목소리 겹침 0) */
    try { if (typeof window.rkTVSilence === 'function') window.rkTVSilence(); } catch (eV) {}
    var box = $('gt-brief');
    if (box) { box.hidden = false; void box.offsetWidth; box.classList.add('on'); }
    lockVol();
    bindTouch();
    render();
    return true;
  }
  function confirm() {
    var it = S.items[S.i];
    if (!it) { end(); return false; }
    /* 확인 기록 — 서버(KV)에 확인 건수·시각을 남긴다(실패해도 화면은 넘어간다) */
    try {
      fetch(RK_API + '/api/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: it.id, kind: it.kind }),
        keepalive: true
      }).then(function (r) { return r.json(); })
        .then(function (j) { try { if (j && j.ok) window.rkAckLocalAdd && window.rkAckLocalAdd(it.id, j.n); } catch (e0) {} })
        ['catch'](function () {});
    } catch (e1) {}
    markSeen(it.id);
    stopSpeak();
    S.i++;
    if (S.i < S.items.length) { render(); return false; }
    end();
    return false;
  }
  function end() {
    if (!S.on) { unlockVol(); return false; }
    S.on = false; S.done = true;
    stopSpeak();
    clearInterval(S.timer); S.timer = 0;
    var g = gate();
    if (g) g.classList.remove('rk-brief-on');
    var scr = $('gt-scr');
    if (scr) scr.classList.remove('rk-brief-live');
    var box = $('gt-brief');
    if (box) { box.classList.remove('on', 'done', 'speaking'); box.hidden = true; }
    unlockVol();
    /* v702 — 브리핑이 끝나면 보던 모니터 화면을 소리 겹침 없이 이어서 되살린다 */
    try { if (typeof window.rkTVResume === 'function') window.rkTVResume(); } catch (eR1) {}
    try { if (typeof window.rkGatePromoRestore === 'function') window.rkGatePromoRestore(); } catch (eR0) {}
    try { if (window.rkGateSoundPaint) window.rkGateSoundPaint(); } catch (eP) {}
    /* 확인하지 않은 항목은 이번 실행에서 더 붙잡지 않는다 — 다음에 앱을 열 때 다시 */
    S.items = [];
    S.i = 0;
    return false;
  }
  function pauseForGate() {
    if (!S.on) return;
    stopSpeak();
    clearInterval(S.timer); S.timer = 0;
    S.on = false;
    var g = gate();
    if (g) g.classList.remove('rk-brief-on');
    var box = $('gt-brief');
    if (box) { box.classList.remove('on', 'speaking'); box.hidden = true; }
    unlockVol();
    S.items = S.items.slice(S.i);   /* 확인하지 않은 항목은 다음에 다시 */
    S.i = 0;
  }

  /* 첫 터치 — 자동재생 정책에 막혔던 음성을 그 순간 다시 시작한다 */
  function bindTouch() {
    if (S.bound) return;
    S.bound = true;
    document.addEventListener('pointerdown', function () {
      if (!S.on || !S.pending) return;
      S.pending = false;
      var it = S.items[S.i];
      if (!it) return;
      var tx = slideText(it);
      speakText(it.title + (tx.body ? '. ' + tx.body.replace(/…$/, '') : ''), null);
    }, true);
  }

  /* ── 대문이 열릴 때마다 ───────────────────────────────────────────────── */
  function maybeShow() {
    if (!gateOpen() || S.on) return;
    if (!build()) return;
    if (!S.ready) { collect(function () { if (S.items.length) setTimeout(start, 120); }); return; }
    if (!S.items.length) {
      /* 새 공지·광고가 올라왔을 수 있으니 이번 실행에서 한 번만 다시 본다 */
      /* 서버 KV 반영이 몇 초 늦을 때가 있어 두어 번 더 확인한다 */
      if (S.refreshed < 3) {
        S.refreshed++;
        var wait = S.refreshed === 1 ? 250 : 2400;
        setTimeout(function () { collect(function () { if (S.items.length) start(); }, true); }, wait);
      }
      return;
    }
    start();
  }

  function bindGate() {
    var g = gate();
    if (!g || g.__rkBriefObs) return !!g;
    g.__rkBriefObs = 1;
    try {
      new MutationObserver(function () {
        if (g.hidden) pauseForGate();
        else setTimeout(maybeShow, 2500);   /* 대문 오프닝(약 2.4초) 뒤에 브리핑 */
      }).observe(g, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
    if (!g.hidden) setTimeout(maybeShow, 700);
    return true;
  }

  /* ── 밖에 내주는 손잡이 ───────────────────────────────────────────────── */
  window.rkBriefActive = function () { return !!S.on; };
  window.rkBriefShow = function () { return maybeShow(); };
  window.rkBriefState = function () { return { on: S.on, i: S.i, n: S.items.length, ready: S.ready, ids: S.items.map(function (x) { return x.id; }) }; };

  var boot = setInterval(function () {
    if (!gate()) return;
    clearInterval(boot);
    bindGate();
  }, 120);
  setTimeout(function () { try { clearInterval(boot); } catch (e) {} }, 25000);
})();

/* ── assets/menu-v610.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v610 — 20개 메뉴 「안내 영상 + 글 설명 + 바로 실행」 직통 연결
   · 사장님 지시(#95414·#95482): "20개 채널 바로 다 실행하게끔 해놔야 된다."
     대문 20타일(1~20)·[전체 메뉴] 20칸 어느 것을 눌러도 옛 화면으로 튕기지 않고
     이 전용 화면(위 TV 안내영상 · 가운데 글 설명 · 아래 [▶ 바로 실행])이 열린다.
   · 영상: assets/guide-videos/01~20.mp4 (누를 때만 그 한 편만 불러온다)
   · 실행: 그 메뉴의 실제 기능(요금계산서·CCTV·카메라 판독·음성상담·문서·관제·관리자 등)을
     그대로 부른다. 실행 뒤 아래에 [← 메뉴로]·[← 대문으로] 알약이 따라다녀 바로 복귀한다.
   · 20번(라이드청구·정산)은 v609 정중앙 경호원 레키 잠금 팝업을 통과해야 열리고,
     한 번 통과하면 이 폰에서는 잠금이 유지된다.
   이모지 금지 규칙 — 그림문자 없이 앱의 SVG 아이콘(#rk-ico-sprite)만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMenu610) return;
  window.__rkMenu610 = 1;

  /* ── ① 20개 메뉴 (번호 = assets/guide-videos/번호.mp4) ───────────────── */
  var ITEMS = [
    { no: '01', sh: 'CCTV', k: 'cctv', t: '고속도로 CCTV', s: '전국 고속도로 실시간 4분할',
      d: '전국 고속도로 곳곳의 실시간 CCTV를 한 화면에 4칸으로 띄웁니다. 지금 있는 곳에서 가까운 도로부터 차례로 보여 주고, 칸을 두 손가락으로 벌리면 크게 볼 수 있습니다. 사고·정체·안개·결빙을 눈으로 먼저 확인하고 출동 경로를 정하세요.',
      st: ['[바로 실행]을 누르면 가까운 고속도로 CCTV 창이 열립니다.', '칸을 눌러 도로를 고르고, 두 손가락으로 벌려 확대합니다.', '화면의 도로 이름·방향을 보고 우회로까지 함께 정합니다.'],
      note: '출동 전에 사고 지점 앞뒤 도로를 같이 보면 우회로를 바로 잡을 수 있습니다.', vid: '01', run: 'cctv' },
    { no: '02', sh: '요금계산', k: 'fee', t: '표준요금 계산', s: '국토부 요금표 그대로',
      d: '국토교통부 표준요금표를 기준으로 거리·톤수·구간과 야간·휴일 할증을 자동 계산합니다. 출발지와 도착지를 넣으면 견인요금과 구난요금이 한 번에 나오고, 그 금액 그대로 계산서까지 만들어집니다.',
      st: ['출발지·도착지를 넣고 차량 톤수를 고릅니다.', '야간·휴일 할증과 추가 구간을 확인합니다.', '[거리 계산]을 누르면 요금이 나오고 계산서로 이어집니다.'],
      note: '손님께 말로 알려 준 금액과 청구서 금액이 똑같이 나옵니다.', vid: '02', run: 'fee' },
    { no: '03', sh: '카메라', k: 'cam', t: 'AI 카메라 판독', s: '찍으면 바로 분석',
      d: '차량 사진 한 장이면 차종·톤수·특장(윙바디·리프트·크레인 등)과 사고 상태를 레키가 읽어 줍니다. 짐이 실렸는지, 하체에 이상이 있는지도 함께 봅니다.',
      st: ['[바로 실행]으로 카메라를 열고 차량 전체가 담기게 찍습니다.', '번호판·특장·사고 부위가 맞는지 확인합니다.', '판독 결과를 요금·서류 화면으로 넘겨 계산서까지 만듭니다.'],
      note: '차량 앞·옆·뒤를 조금씩 옮겨 찍으면 톤수와 특장을 더 정확히 읽습니다.', vid: '03', run: 'cam' },
    { no: '04', sh: '레키상담', k: 'talk', t: '레키 상담', s: '말로 바로 연결',
      d: '말로 물으면 레키가 바로 답합니다. 요금·출동·부품·보험·날씨까지 24시간 대화로 해결하고, 필요한 결과는 화면 카드로 띄워 줍니다. 글로 이어서 물어도 됩니다.',
      st: ['화면 아래 파형을 누르고 말합니다.', '답을 들으면서 필요하면 글로 이어서 묻습니다.', '"계산서 만들어 줘"처럼 다음 일을 말로 시킵니다.'],
      note: '운전 중에는 파형만 한 번 눌러 말하면 손을 오래 쓰지 않아도 됩니다.', vid: '04', run: 'talk' },
    { no: '05', sh: '내차등록', k: 'carreg', t: '내 차 등록', s: '번호판·차종 저장',
      d: '차량등록증을 한 장 찍으면 차량번호·차종·톤수와 연락처가 자동으로 채워집니다. 한 번 등록해 두면 요금 계산과 서류 작성이 훨씬 빨라집니다.',
      st: ['[바로 실행]을 누르고 차량등록증을 찍습니다.', '자동으로 들어간 번호·차종을 확인하고 연락처를 넣습니다.', '[저장]을 누르면 이 폰에 내 차로 남습니다.'],
      note: '등록한 차는 서류·요금 화면에서 다시 고르지 않아도 됩니다.', vid: '05', run: 'carreg' },
    { no: '06', sh: '내차정보', k: 'carinfo', t: '내 차 정보', s: '정비·폐차·보험',
      d: '내 차의 정비 이력, 폐차·보험 처리, 사고 기록을 한 화면에서 봅니다. 보험사나 정비소에 그대로 보낼 수 있게 정리해 줍니다.',
      st: ['등록된 내 차를 고릅니다.', '정비·보험 이력을 한 화면에서 확인합니다.', '[전송]으로 보험사·정비소에 바로 넘깁니다.'],
      note: '보험 청구 때 필요한 차량 정보를 매번 다시 적지 않아도 됩니다.', vid: '06', run: 'carinfo' },
    { no: '07', sh: '업체등록', k: 'reg', t: '업체·고객 등록', s: '사진 한 장으로 무료 입점',
      d: '사업자등록증과 차량 사진 한 장이면 렉카·공업사·물류 업체로 무료 등록됩니다. 등록하면 전국 검색에 노출되고 업체 홍보 페이지까지 함께 만들어집니다.',
      st: ['[바로 실행]으로 업체 등록 창을 엽니다.', '상호·연락처·업종을 넣고 사진을 올립니다.', '[등록]을 누르면 전국 검색에 바로 올라갑니다.'],
      note: '광고비 없이 등록만으로 검색에 노출됩니다.', vid: '07', run: 'reg' },
    { no: '08', sh: '업체검색', k: 'search', t: '업체 검색', s: '등록업체 먼저 · 가까운 순',
      d: '내 주변 렉카·공업사·물류 업체를 가까운 순서로 찾습니다. 렉카연대에 등록한 업체가 먼저 나오고, 눌러서 바로 전화하거나 지도로 확인합니다.',
      st: ['지역과 업종을 고릅니다.', '가까운 순서로 나오는 업체를 확인합니다.', '[전화]·[지도]로 바로 연결합니다.'],
      note: '급할 때는 지역을 넓게 잡고 가까운 순서로 보는 편이 빠릅니다.', vid: '08', run: 'search' },
    { no: '09', sh: '물류ERS', k: 'erp', t: '법인·물류 ERS', s: '물류 관제 연동',
      d: '회사 코드 하나로 기사 전원의 출동·정산을 관리합니다. 회사 ERP와 API로도 이어져 배차·운행·비용이 한 줄로 정리됩니다.',
      st: ['회사 코드로 들어갑니다.', '기사·차량을 등록하고 배차합니다.', 'ERP·API 주소를 복사해 회사 시스템에 붙입니다.'],
      note: '관리자 키(대표님 PIN)가 있어야 열리는 운영 화면입니다.', vid: '09', run: 'erp' },
    { no: '10', sh: '물류관제', k: 'meet', t: '물류 관제', s: '전국 배차 상황',
      d: '전국 차량의 위치와 배차 상황을 한 판에 봅니다. 운행·대기·완료가 색으로 구분되고, 필요하면 그 차와 바로 연락합니다.',
      st: ['[바로 실행]으로 전국 관제 지도를 엽니다.', '지역·업종으로 걸러 봅니다.', '차량을 눌러 상태를 확인하고 배차합니다.'],
      note: '지도를 크게 열면 차량 번호와 상태가 함께 보입니다.', vid: '10', run: 'meet' },
    { no: '11', sh: '가족모임', k: 'grp', t: '가족·모임방', s: '그룹 채팅 · 위치 공유',
      d: '가족·모임방을 만들어 6자리 코드로 초대하고, 서로의 위치와 도착 시간을 함께 봅니다. 단체톡으로 안부도 주고받습니다.',
      st: ['방 이름을 넣고 [방 만들기]를 누릅니다.', '6자리 코드나 초대 링크를 카톡·문자로 보냅니다.', '지도에서 서로의 위치와 도착 시간을 확인합니다.'],
      note: '초대 링크는 카톡 단톡방에 붙여 넣으면 한 번에 들어옵니다.', vid: '11', run: 'grp' },
    { no: '12', sh: '실시간위치', k: 'now', t: '실시간 위치', s: '주소 · 지도 한 번에',
      d: '내 위치를 주소와 지도로 바꿔 바로 보냅니다. 도착 예정 시간과 함께 내비로 넘길 수 있어 말로 설명하지 않아도 됩니다.',
      st: ['[바로 실행]을 누르면 현재 위치가 잡힙니다.', '주소와 지도를 확인합니다.', '[보내기]·[내비]로 상대와 기사에게 전달합니다.'],
      note: '고속도로에서는 나들목 이름과 진행 방향을 함께 적으면 찾기 쉽습니다.', vid: '12', run: 'now' },
    { no: '13', sh: '문서동의서', k: 'docs', t: '만능 문서·동의서', s: '사고·출동 확인서',
      d: '표준요금계산서, 구난동의서, 출동 확인서를 현장에서 바로 만듭니다. 손님 서명을 받아 이미지로 저장하고 그대로 보낼 수 있습니다.',
      st: ['만들 서류를 고릅니다.', '금액·차량·일시를 확인합니다.', '손님 서명을 받고 저장·전송합니다.'],
      note: '서명까지 받은 서류는 이 폰 서류함에 남아 다시 꺼낼 수 있습니다.', vid: '13', run: 'docs' },
    { no: '14', sh: '세금계산서', k: 'tax', t: '세금계산서', s: '홈택스 준비 · 복사',
      d: '홈택스에 넣을 공급가액과 세액을 자동으로 나눠 한 줄씩 복사할 수 있게 정리합니다. 홈택스는 외부 자동 입력을 막아 두어 복사해서 붙이는 방식이 가장 빠릅니다.',
      st: ['합계 금액을 넣습니다.', '공급가액·세액이 자동으로 나뉩니다.', '[복사]로 홈택스 칸에 붙여 넣습니다.'],
      note: '부가세 포함 금액으로 넣으면 공급가와 세액을 알아서 역산합니다.', vid: '14', run: 'tax' },
    { no: '15', sh: '명함저장', k: 'card', t: '명함 저장', s: '찍어서 연락처로',
      d: '명함을 찍으면 이름·회사·전화·이메일을 읽어 연락처로 정리합니다. vcf 파일로 저장해 폰 주소록에 한 번에 넣을 수 있습니다.',
      st: ['명함을 찍습니다.', '읽어 낸 내용을 확인하고 틀린 곳을 고칩니다.', '[저장]으로 연락처에 넣습니다.'],
      note: '거래처 명함을 모아 두면 보험·정비 연락이 빨라집니다.', vid: '15', run: 'card' },
    { no: '16', sh: '유튜브검색', k: 'search2', t: '유튜브·네이버 검색', s: '영상 · 업체 · 정보',
      d: '앱을 나가지 않고 유튜브 영상과 네이버 검색을 그 자리에서 봅니다. 견인 현장 영상, 업체 정보, 부품 가격까지 한 화면에서 확인합니다.',
      st: ['검색어를 넣습니다.', '유튜브·네이버 중 볼 곳을 고릅니다.', '결과를 누르면 앱 안에서 바로 열립니다.'],
      note: '현장 영상으로 작업 방식을 먼저 보면 손님 설명이 쉬워집니다.', vid: '16', run: 'search2' },
    { no: '17', sh: '전화비상콜', k: 'call', t: '전화·비상콜', s: '1599-4984 원터치',
      d: '대표번호 1599-4984로 한 번에 연결합니다. 급한 현장에서는 이름만 말해도 전화가 걸리고, 비상콜은 상황실로 바로 이어집니다.',
      st: ['[바로 실행]을 누릅니다.', '전화가 걸리면 상황과 위치를 말합니다.', '필요하면 문자로 위치 링크를 함께 보냅니다.'],
      note: '운전 중에는 음성으로 "전화 걸어"라고만 해도 연결됩니다.', vid: '17', run: 'call' },
    { no: '18', sh: '생활기상', k: 'life', t: '생활·기상 정보', s: '날씨 · 노면 · 안개',
      d: '지금 있는 곳의 기온·하늘·미세먼지와 도로 노면 상태를 봅니다. 비·눈·안개가 있으면 빙결과 시정 주의를 함께 알려 줍니다.',
      st: ['[바로 실행]으로 기상 화면을 엽니다.', '기온·미세먼지·강수를 확인합니다.', '출동 복장과 체인·모래주머니를 정합니다.'],
      note: '새벽 출동 전에 노면 온도를 보면 빙결 구간을 미리 피할 수 있습니다.', vid: '18', run: 'life' },
    { no: '19', sh: '이용안내', k: 'faq', t: '이용안내·FAQ', s: '사용법 · 사고제보',
      d: '20개 메뉴의 사용법을 영상과 글로 함께 봅니다. 궁금한 것을 말로 물어도 답하고, 불편한 점은 그 자리에서 사고제보로 접수됩니다.',
      st: ['메뉴를 고르거나 검색합니다.', '영상으로 보고 글 설명으로 확인합니다.', '불편한 점은 [피드백]으로 접수합니다.'],
      note: '이용안내의 [메뉴 안내 영상] 탭에 20편이 모두 들어 있습니다.', vid: '19', run: 'faq' },
    { no: '20', sh: '관리자', k: 'bill', t: '개선·피드백 관리 · 라이드청구', s: '관리자 전용',
      d: '관리자 인증을 통과하면 청구·미수·지급과 정산표를 한 장에서 봅니다. 일반 손님에게는 청구·정산이 열리지 않고 개선·피드백 접수창만 열립니다.',
      st: ['[바로 실행]을 누르고 비밀번호 4자리를 넣습니다.', '청구·미수·지급 건수를 확인합니다.', '정산표를 열어 회원별 금액을 정리합니다.'],
      note: '한 번 통과하면 이 폰에서는 잠금이 유지됩니다.', vid: '20', run: 'bill', lock: 1 },

    /* ── [전체 메뉴] 20칸 중 위 20개와 기능이 다른 칸(같은 번호 영상으로 안내) ── */
    { no: '16', k: 'naver', t: '네이버 검색', s: '업체 · 정보 바로 찾기',
      d: '앱을 나가지 않고 네이버로 업체·주소·부품 정보를 찾습니다. 검색 결과를 누르면 앱 안에서 그대로 열립니다.',
      st: ['검색어를 넣습니다.', '결과 목록에서 원하는 곳을 고릅니다.', '업체를 누르면 전화·지도로 이어집니다.'],
      note: '16번 안내 영상이 유튜브와 네이버 검색을 함께 설명합니다.', vid: '16', run: 'naver' },
    { no: '16', k: 'yt', t: '유튜브 바로보기', s: '현장 영상 그대로',
      d: '앱 안에서 유튜브 영상을 봅니다. 견인·구난 현장 영상이나 장비 사용법을 바로 찾아 볼 수 있습니다.',
      st: ['보고 싶은 영상을 검색합니다.', '영상을 눌러 앱 안에서 재생합니다.', '필요하면 채널을 넓게 펼쳐 봅니다.'],
      note: '16번 안내 영상이 유튜브와 네이버 검색을 함께 설명합니다.', vid: '16', run: 'yt' },
    { no: '13', k: 'consent', t: '구난 동의서', s: '현장 서명 · 바로 저장',
      d: '구난·견인 전에 손님 동의를 서명으로 받아 둡니다. 금액과 작업 내용을 확인하고 서명을 받으면 이미지로 저장·전송됩니다.',
      st: ['[바로 실행]으로 동의서를 엽니다.', '금액·작업 내용을 확인합니다.', '손님 서명을 받고 저장·전송합니다.'],
      note: '나중에 분쟁이 생겼을 때 현장 서명이 가장 큰 힘이 됩니다.', vid: '13', run: 'consent' },
    { no: '13', k: 'docsbox', t: '만능 문서함', s: '내 서류 보관함',
      d: '이 폰에서 만든 계산서·동의서·명함을 한 곳에 모아 봅니다. 다시 꺼내 보내거나 다른 이름으로 저장할 수 있습니다.',
      st: ['서류함을 엽니다.', '차량번호나 날짜로 찾습니다.', '다시 보내거나 저장합니다.'],
      note: '서류는 이 폰에 남고 회원은 서버에도 함께 보관됩니다.', vid: '13', run: 'docsbox' },
    { no: '17', k: 'sos', t: '긴급 비상콜', s: '1599-4984 원터치',
      d: '사고·화재·인명 상황에서 곧바로 상황실로 연결합니다. 전화가 걸리면 위치와 상황만 말하면 됩니다.',
      st: ['[바로 실행]을 누릅니다.', '연결되면 위치와 상황을 말합니다.', '문자로 위치 링크를 함께 보냅니다.'],
      note: '비상콜은 24시간 상황실로 바로 이어집니다.', vid: '17', run: 'sos' },
    { no: '10', k: 'obs', t: '전국 관제 상황실', s: '17개 시·도 관제 · 관리자',
      d: '전국 시·도의 출동 상황을 한 지도에서 보고, 필요하면 기사 위치를 새로 고칩니다. 관리자 키가 있어야 열리는 운영 화면입니다.',
      st: ['관리자 키를 넣고 들어갑니다.', '지역별 상황을 확인합니다.', '필요한 차량 위치를 새로 고칩니다.'],
      note: '10번 안내 영상이 전국 배차 관제를 보여 줍니다.', vid: '10', run: 'obs', lock: 1 },
    { no: '07', k: 'promo', t: '광고·제휴 안내', s: '무료 입점 · 제휴 문의',
      d: '렉카연대 광고와 제휴를 문의하는 창입니다. 무료 입점, 메인 영상 노출, 제휴 수수료 안내를 한 번에 보고 그 자리에서 문의를 남깁니다.',
      st: ['혜택과 노출 방식을 봅니다.', '업체명·연락처를 남깁니다.', '담당자가 확인하고 연락드립니다.'],
      note: '7번 안내 영상이 무료 입점과 홍보 페이지 흐름을 보여 줍니다.', vid: '07', run: 'promo' },
    { no: '', k: 'radio', t: '라디오·음악', s: '운전 중 배경음악',
      d: '운전 중에 들을 라디오와 음악을 한 화면에서 고릅니다. 소리는 [끄기]로 바로 멈출 수 있어 손님이 타고 있을 때도 편합니다.',
      st: ['[바로 실행]으로 라디오·음악 창을 엽니다.', '채널을 골라 재생합니다.', '손님이 타면 바로 소리를 끕니다.'],
      note: '이 메뉴는 안내 영상 없이 글 설명과 바로 실행으로 엽니다.', vid: '', run: 'radio' }
  ];

  /* ── ② 대문 20타일 · 전체 메뉴 20칸 → 이 화면의 번호 ─────────────────── */
  var GATE_MAP = { cctv: 0, fee: 1, cam: 2, talk: 3, carreg: 4, carinfo: 5, reg: 6, search: 7, erp: 8,
    meet: 9, grp: 10, now: 11, docs: 12, tax: 13, card: 14, search2: 15, call: 16, life: 17, faq: 18, bill: 19 };
  var APPS_MAP = { cctv: 0, calc: 1, cam: 2, talk: 3, here: 11, shop: 7, naver: 20, yt: 21, radio: 27,
    wx: 17, consent: 22, docs: 23, card: 14, group: 10, sos: 24, faq: 18, obs: 25, tax: 13, promo: 26, admin: 19 };

  var CUR = -1, FROM = 'gate', SOUND = false, built = false, root, vid, prog, ttl, noEl, body, runBtn, pill;
  var PENDING = 0;   /* v712 — [바로 실행]으로 연 창을 뒤로가기로 닫으면 안내 화면으로 복귀 */
  var MENU_HIST = 0; /* v724 — 안내 화면 한 층을 히스토리에 세워, 뒤로가기가 대문까지 튕기지 않게 */
  var curRun = '';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function ico(id, w) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:' + (w || 14) + 'px;height:' + (w || 14) + 'px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><use href="#' + id + '"/></svg>';
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }
  function call(name, args) {
    try {
      var f = window[name];
      if (typeof f !== 'function') return false;
      f.apply(null, args || []);
      return true;
    } catch (e) { return false; }
  }
  function adminOk() {
    try {
      if (typeof window.admKey === 'function' && window.admKey()) return true;
    } catch (e0) {}
    try { return String(localStorage.getItem('rk_admin_key_v1') || '') === '4984'; } catch (e1) { return false; }
  }

  /* ── ③ 실행 — 그 메뉴의 실제 기능 (앞에서부터 되는 것을 쓴다) ──────────── */
  function openAdmin(tab) {
    if (!call('openAdminSheet')) { if (!call('rkTvOpen', ['bill'])) return false; }
    setTimeout(function () { try { if (window.admTab) window.admTab(tab || 'inv'); } catch (e) {} }, 420);
    return true;
  }
  function tvChannel(name) {
    /* 앱 화면(손안의 티비)을 열고 그 채널을 켠다 — 화면이 뜬 뒤에 채널을 부른다 */
    if (!call('rkVsOpen')) return false;
    var tries = 0;
    var t = setInterval(function () {
      tries++;
      var ok = false;
      try { ok = !!(window.rkTvOpen && window.rkTvOpen(name)); } catch (e) { ok = false; }
      if (ok || tries > 8) clearInterval(t);
    }, 180);
    return true;
  }
  var RUN = {
    cctv: function () { return call('rkCctvOpen', [{}]) || call('rkTvOpen', ['cctv']); },
    fee: function () { return call('openCalculator', [0]) || call('openCalc', []) || call('rkDocCenter', ['calc']); },
    cam: function () { return call('rkCamOpen', ['photo']) || call('rkTvOpen', ['cam']); },
    talk: function () { return call('rkVsOpen'); },
    carreg: function () { return call('openCustReg') || call('openPartnerReg'); },
    carinfo: function () { return call('openCarShare') || call('openCustReg'); },
    reg: function () { return call('openPartnerReg') || call('openCustReg'); },
    search: function () { return call('rkNowOpen') || call('openShopSearch', ['']) || call('rkTvOpen', ['naver']); },
    erp: function () { return call('rkErpOpen'); },
    meet: function () { return call('openFleetMap') || call('rkTvOpen', ['meet']); },
    grp: function () { return call('rkGrpOpen') || call('rkTvOpen', ['meet']); },
    now: function () { return call('openLocTrack') || call('rkNowOpen'); },
    docs: function () { return call('rkDocCenter', ['check']) || call('rkDocCenter', ['box']); },
    consent: function () { return call('rkDocCenter', ['consent']) || call('rkDocCenter', ['check']); },
    docsbox: function () { return call('rkDocCenter', ['box']) || call('rkDocCenter', ['check']); },
    tax: function () { return call('rkTaxOpen', [null]); },
    card: function () { return call('rkCardOpen'); },
    search2: function () {
      if (!call('rkVsOpen')) return false;
      var n = 0;
      var t = setInterval(function () {
        n++;
        var ok = false;
        try { ok = !!(window.rkTvOpenYt && window.rkTvOpenYt('')); } catch (e) { ok = false; }
        if (!ok) { try { ok = !!(window.rkTvOpen && window.rkTvOpen('youtube')); } catch (e2) { ok = false; } }
        if (ok || n > 8) clearInterval(t);
      }, 200);
      return true;
    },
    naver: function () { return tvChannel('naver'); },
    yt: function () { return tvChannel('youtube'); },
    call: function () { return call('openCallAsk', [{ preventDefault: function () {} }]) || true; },
    sos: function () { return call('openCallAsk', [{ preventDefault: function () {} }]) || true; },
    life: function () { return tvChannel('wx'); },
    faq: function () { return call('openGuideSheet', ['video']) || call('openGuideSheet', ['tv']) || call('rkGuideOpenTv'); },
    bill: function () {
      if (adminOk()) return openAdmin('inv');
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 관리자모드가 열립니다',
          onOk: function () { openAdmin('inv'); }
        });
        return true;
      }
      return openAdmin('inv');
    },
    obs: function () {
      if (adminOk()) return call('openDispatchAdmin') || openAdmin('dsp');
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 전국 관제가 열립니다',
          onOk: function () { call('openDispatchAdmin') || openAdmin('dsp'); }
        });
        return true;
      }
      return call('openDispatchAdmin');
    },
    promo: function () { return call('openPrtBenefit', ['menu']); },
    radio: function () { return call('openRadioSheet', ['menu']) || call('rkTvOpen', ['radio']); }
  };

  /* ── ④ 화면 만들기 ─────────────────────────────────────────────────── */
  function build() {
    if (built) return;
    built = true;
    root = document.createElement('section');
    root.id = 'rkm';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '메뉴 안내 — 영상 · 글 설명 · 바로 실행');
    root.innerHTML =
      '<div class="rkm-bar">'
        + '<button type="button" class="rkm-back" id="rkm-back">' + ico('i-exit', 13) + ' 메뉴로</button>'
        + '<b class="rkm-ttl" id="rkm-ttl">메뉴 안내</b>'
        + '<button type="button" class="rkm-gate" id="rkm-gate">' + ico('i-home', 13) + ' 대문</button>'
      + '</div>'
      + '<div class="rkm-body" id="rkm-body">'
        + '<div class="rkm-tv">'
          + '<video id="rkm-v" playsinline muted loop preload="metadata" aria-label="메뉴 안내 영상"></video>'
          + '<div class="rkm-prog"><i id="rkm-prog"></i></div>'
          + '<div class="rkm-tv-ctl">'
            + '<span class="rkm-hint" id="rkm-hint">무음 안내 영상</span>'
            + '<button type="button" class="rkm-cbtn" id="rkm-snd">' + ico('i-sound', 12) + '소리 켜기</button>'
            + '<button type="button" class="rkm-cbtn" id="rkm-replay">' + ico('i-refresh', 12) + '다시보기</button>'
          + '</div>'
        + '</div>'
        + '<div class="rkm-txt">'
          + '<h2 id="rkm-h2">메뉴 안내</h2>'
          + '<span class="rkm-ss" id="rkm-ss"></span>'
          + '<p class="rkm-d" id="rkm-d"></p>'
          + '<ol class="rkm-steps" id="rkm-st"></ol>'
          + '<p class="rkm-note" id="rkm-note" hidden></p>'
        + '</div>'
        + '<div class="rkm-quick" id="rkm-quick">'
          + '<b class="rkm-qttl">' + ico('i-grid', 13) + '20개 메뉴 바로 가기</b>'
          + '<div class="rkm-qrow" id="rkm-qrow"></div>'
        + '</div>'
      + '</div>'
      + '<div class="rkm-foot">'
        + '<button type="button" class="rkm-run" id="rkm-run">' + ico('i-play', 17) + '바로 실행</button>'
        + '<a class="rkm-tel2" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">' + ico('i-phone', 17) + '전화</a>'
      + '</div>';
    document.body.appendChild(root);

    pill = document.createElement('div');
    pill.id = 'rkm-pill';
    pill.hidden = true;
    pill.innerHTML =
      '<button type="button" id="rkm-p-menu">' + ico('i-exit', 13) + '메뉴로</button>'
      + '<button type="button" class="on" id="rkm-p-gate">' + ico('i-home', 13) + '대문으로</button>';
    document.body.appendChild(pill);

    vid = $('rkm-v'); prog = $('rkm-prog'); ttl = $('rkm-ttl');
    body = $('rkm-body'); runBtn = $('rkm-run');

    try {
      vid.addEventListener('timeupdate', function () {
        try {
          var d = vid.duration || 0;
          if (prog) prog.style.width = (d ? Math.min(100, (vid.currentTime / d) * 100) : 0) + '%';
        } catch (e) {}
      });
      vid.addEventListener('error', function () { try { if (prog) prog.style.width = '0'; } catch (e) {} });
    } catch (eV) {}

    $('rkm-back').addEventListener('click', function (ev) { ev.preventDefault(); backToList(); });
    $('rkm-gate').addEventListener('click', function (ev) { ev.preventDefault(); backToGate(); });
    runBtn.addEventListener('click', function (ev) { ev.preventDefault(); runNow(); });
    $('rkm-replay').addEventListener('click', function (ev) {
      ev.preventDefault();
      try { vid.currentTime = 0; } catch (e) {}
      try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    });
    $('rkm-snd').addEventListener('click', function (ev) {
      ev.preventDefault();
      SOUND = !SOUND;
      try { vid.muted = !SOUND; } catch (e) {}
      this.classList.toggle('on', SOUND);
      this.innerHTML = ico(SOUND ? 'i-mute' : 'i-sound', 12) + (SOUND ? '소리 끄기' : '소리 켜기');
      if (SOUND) { try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {} }
    });
    $('rkm-p-menu').addEventListener('click', function (ev) { ev.preventDefault(); backToMenu(); });
    $('rkm-p-gate').addEventListener('click', function (ev) { ev.preventDefault(); backToGate(); });
    /* 20개 메뉴 바로 가기 — 지금 보는 메뉴에서 다른 메뉴로 바로 이동 */
    var qrow = $('rkm-qrow');
    if (qrow) {
      var qh = '';
      for (var qi2 = 0; qi2 < 20 && qi2 < ITEMS.length; qi2++) {
        var q2 = ITEMS[qi2];
        qh += '<button type="button" class="rkm-qc' + (q2.lock ? ' lock' : '') + '" data-q="' + qi2 + '" aria-label="' + esc(q2.no + ' ' + q2.t) + '">'
          + '<i>' + esc(q2.no) + '</i><b>' + esc(q2.sh || q2.t) + '</b></button>';
      }
      qrow.innerHTML = qh;
      qrow.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.rkm-qc') : null;
        if (!b) return;
        ev.preventDefault();
        var i2 = parseInt(b.getAttribute('data-q'), 10);
        if (isFinite(i2)) open(i2, FROM);
      });
    }
  }

  /* ── ⑤ 열기 ────────────────────────────────────────────────────────── */
  function paintVideo(it) {
    var tv = root.querySelector('.rkm-tv');
    var old = root.querySelector('.rkm-still');
    if (old) old.parentNode.removeChild(old);
    if (!it.vid) {
      /* 안내 영상이 없는 메뉴 — 같은 TV 자리에 아이콘 카드 */
      try { vid.pause(); } catch (e0) {}
      try { vid.removeAttribute('src'); vid.load(); } catch (e1) {}
      vid.hidden = true;
      var st = document.createElement('div');
      st.className = 'rkm-still';
      st.innerHTML = ico(it.k === 'radio' ? 'i-radio' : 'i-film', 40)
        + '<b>' + esc(it.t) + '</b><span>이 메뉴는 안내 영상 없이<br>글 설명과 [바로 실행]으로 엽니다</span>';
      tv.insertBefore(st, vid);
      var hint = $('rkm-hint');
      if (hint) hint.textContent = '안내 영상 없는 메뉴입니다';
      if (prog) prog.style.width = '0';
      return;
    }
    vid.hidden = false;
    var src = 'assets/guide-videos/' + it.vid + '.mp4?v=gv5';
    try { vid.pause(); } catch (e0) {}
    try { vid.poster = 'assets/guide-videos/' + it.vid + '.jpg?v=gv5'; } catch (eP) {}
    try { vid.muted = !SOUND; } catch (eM) {}
    try {
      if (vid.getAttribute('src') !== src) {
        vid.src = src;
        vid.load();
      } else {
        try { vid.currentTime = 0; } catch (eT) {}
      }
    } catch (e1) {}
    try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    var hint = $('rkm-hint');
    if (hint) hint.textContent = '무음 안내 영상';
  }

  function open(idx, from) {
    var it = ITEMS[idx];
    if (!it) return false;
    build();
    if (it.lock && !adminOk()) {
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 「' + it.t + '」 안내가 열립니다',
          onOk: function () { open(idx, from); }
        });
        return true;
      }
      toast('이 메뉴는 관리자 인증이 필요합니다.');
      return false;
    }
    CUR = idx; FROM = from || 'gate';
    hidePill();
    ttl.innerHTML = (it.no ? '<span class="rkm-no-i">' + esc(it.no) + '</span>' : '') + esc(it.t);
    $('rkm-h2').textContent = it.t;
    $('rkm-ss').textContent = it.s || '';
    $('rkm-d').textContent = it.d || '';
    var stEl = $('rkm-st');
    stEl.innerHTML = (it.st || []).map(function (s2, i) {
      return '<li><i>' + (i + 1) + '</i><span>' + esc(s2) + '</span></li>';
    }).join('');
    var noteEl = $('rkm-note');
    if (it.note) { noteEl.hidden = false; noteEl.innerHTML = ico('i-sparkle', 13) + '<span>' + esc(it.note) + '</span>'; }
    else { noteEl.hidden = true; noteEl.innerHTML = ''; }
    runBtn.innerHTML = ico('i-play', 17) + '바로 실행';
    try {
      var qcs = document.querySelectorAll('#rkm-qrow .rkm-qc');
      for (var q3 = 0; q3 < qcs.length; q3++) qcs[q3].classList.toggle('on', q3 === idx);
    } catch (eQ2) {}
    paintVideo(it);
    root.hidden = false;
    /* v724 — 안내 화면도 히스토리 한 층: 뒤로가기 = 이 화면 닫고 대문(또는 전체 메뉴)으로 */
    if (!MENU_HIST) {
      try { history.pushState({ rkView: 'home', rkMenu: 1 }, ''); MENU_HIST = 1; } catch (eH) {}
    }
    try { document.documentElement.classList.add('rk-gate-lock'); } catch (e0) {}
    /* [전체 메뉴]에서 들어왔으면 메뉴 화면은 잠시 내린다 — 그 화면은 떠 있는 동안
       0.4초마다 모든 영상·음원을 멈추는 안전장치를 돌려 안내 영상까지 멈춘다.
       [← 메뉴로]를 누르면 메뉴가 다시 올라온다. */
    if (FROM === 'apps') { try { if (window.rkAppsClose) window.rkAppsClose(); } catch (eA) {} }
    /* 대문·전체 메뉴의 영상 소리가 겹치지 않게 잠시 멈춘다(대문으로 돌아가면 다시 재생) */
    try {
      var gv = document.querySelectorAll('#rk-gate video');
      for (var i = 0; i < gv.length; i++) { try { gv[i].pause(); } catch (e1) {} }
    } catch (e2) {}
    try { body.scrollTop = 0; } catch (e3) {}
    return true;
  }

  function hideScreen() {
    if (!root) return;
    root.hidden = true;
    try { vid.pause(); } catch (e0) {}
    try { document.documentElement.classList.remove('rk-gate-lock'); } catch (e1) {}
  }

  /* ── ⑥ 닫기·복귀 ───────────────────────────────────────────────────── */  function closeFeatures() {
    [['rkCctvClose'], ['rkCamClose'], ['rkNowClose'], ['closeCustReg'], ['closeVehShare'],
     ['closePartnerReg'], ['closeShopSearch'], ['closeFleet'], ['closeAdminSheet'],
     ['closeGuideSheet'], ['closePrtBenefit'], ['closeRadioSheet'], ['closeDispatchAdmin'],
     ['closeCallAsk'], ['rkVsEnd']].forEach(function (p) { call(p[0]); });
    /* 서류·세금계산서·명함 창은 닫기 함수가 없어 화면만 내린다 */
    ['rkd-doc', 'rkd-tax', 'rkd-card', 'call-ask'].forEach(function (id) {
      var d = $(id);
      if (d && !d.hidden) { try { d.hidden = true; } catch (e) {} }
    });
    /* 요금계산기 같은 단독 창(#fold-view)도 함께 정리한다 */
    try { if (window.rkFoldClose) window.rkFoldClose(); } catch (eF0) {}
    var fv = $('fold-view');
    if (fv && !fv.hidden) { try { fv.hidden = true; } catch (eF1) {} }
    try { document.body.classList.remove('rkd-open', 'fold-open'); } catch (e2) {}
  }

  function backToMenu() {
    /* 실행한 기능을 닫고 그 메뉴의 안내 화면(영상·글·바로 실행)으로 돌아온다 */
    hidePill();
    closeFeatures();
    if (CUR >= 0) open(CUR, FROM); else backToList();
  }

  function backToList() {
    /* 안내 화면을 닫고 목록(전체 메뉴) 또는 대문(20타일)으로 */
    PENDING = 0;
    dropMenuHist();
    hidePill();
    closeFeatures();
    hideScreen();
    if (FROM === 'apps') { try { if (window.rkAppsOpen) window.rkAppsOpen(); } catch (e0) {} }
    else { try { if (window.rkGateShow) window.rkGateShow(); } catch (e1) {} }
  }

  function backToGate() {
    PENDING = 0;
    dropMenuHist();
    hidePill();
    closeFeatures();
    hideScreen();
    try { if (window.rkAppsClose) window.rkAppsClose(); } catch (e0) {}
    try { if (window.rkGateShow) window.rkGateShow(); } catch (e1) {}
    try { document.body.classList.add('rk-gate-on'); } catch (e2) {}
  }

  function showPill() {
    if (!pill) return;
    /* v612 (사장님 지시) — 대문에서 바로 실행한 경우에는 하단 알약을 띄우지 않는다.
       (제목 + X 만 남겨 화면을 시원하게) 전체 메뉴에서 들어온 경우에만 [← 전체 메뉴로] 하나. */
    if (FROM !== 'apps') { hidePill(); return; }
    pill.hidden = false;
    var pm = pill.querySelector('#rkm-p-menu'), pg = pill.querySelector('#rkm-p-gate');
    try { if (pm) pm.innerHTML = ico('i-exit', 13) + '← 전체 메뉴로'; } catch (e0) {}
    try { if (pg) pg.hidden = true; } catch (e1) {}
  }
  function hidePill() { if (pill) pill.hidden = true; }
  /* v724 — 화면을 우리가(단추로) 닫을 때는 세워 둔 히스토리 한 칸도 함께 회수한다.
     폰의 < 로 닫히는 중이면(nav 가 알려 준다) 그 칸은 이미 지나갔으므로 또 back() 하지 않는다. */
  function dropMenuHist() {
    if (!MENU_HIST) return;
    MENU_HIST = 0;
    if (window.rkMenuPopClosing) return;
    try { history.back(); } catch (e) {}
  }
  window.rkMenuDropHist = dropMenuHist;

  /* ── ⑦ [▶ 바로 실행] ───────────────────────────────────────────────── */
  /* v712 (사장님 지시 #106458·#106470) — 안내 화면에서 [바로 실행]으로 연 창을 뒤로가기로 닫으면
     '대문'이 아니라 '방금 보던 그 안내 화면'으로 정확히 한 단계 돌아온다. */
  function runNow() {
    var it = ITEMS[CUR];
    if (!it) return false;
    curRun = it.run;
    PENDING = 1;
    hideScreen();
    hidePill();
    /* 대문(380)·전체 메뉴(100)가 기능 창(118~320)을 가리지 않게 대문만 내린다 */
    try { if (window.rkGateHide) window.rkGateHide(); } catch (e0) {}
    /* 전체 메뉴가 떠 있으면 닫는다 — 그 화면은 떠 있는 동안 모든 영상·음원을 0.4초마다 멈추는
       안전장치를 돌리기 때문에(assets/apps-v608.js), 라디오 같은 소리가 같이 꺼졌다.
       [← 메뉴로]를 누르면 다시 열린다. */
    try { if (window.rkAppsClose) window.rkAppsClose(); } catch (eA0) {}
    closeFeatures();
    var ok = false;
    try { ok = !!RUN[it.run] && RUN[it.run](); } catch (e1) { ok = false; }
    if (!ok) toast('「' + it.t + '」 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.');
    setTimeout(showPill, 460);
    return ok;
  }

  /* ── ⑧ 대문 20타일 · 전체 메뉴 20칸 가로채기 ─────────────────────────── */
  function openByKey(k, from) {
    var map = from === 'apps' ? APPS_MAP : GATE_MAP;
    var idx = map[k];
    if (idx == null) return false;
    return open(idx, from);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var g = t.closest('#rk-gate .gt-ch');
    if (g) {
      var k = g.getAttribute('data-k');
      if (k && GATE_MAP[k] != null && openByKey(k, 'gate')) {
        ev.preventDefault(); ev.stopPropagation();
        return;
      }
    }
    var a = t.closest('#rk-apps .rka-tile');
    if (a) {
      var k2 = a.getAttribute('data-k');
      if (k2 && APPS_MAP[k2] != null && openByKey(k2, 'apps')) {
        ev.preventDefault(); ev.stopPropagation();
        return;
      }
    }
  }, true);

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (root && !root.hidden) { ev.preventDefault(); backToList(); }
    else if (pill && !pill.hidden) { ev.preventDefault(); backToGate(); }
  }, true);

  /* 영상을 빨리 바꿀 때 나는 "play() interrupted" 알림은 오류가 아니라 정상 전환음이다 */
  try {
    window.addEventListener('unhandledrejection', function (ev) {
      try {
        var m = String((ev.reason && (ev.reason.message || ev.reason)) || '');
        if (/play\(\) request was interrupted|play\(\) failed because the (user|media)/i.test(m)) ev.preventDefault();
      } catch (e0) {}
    });
  } catch (eUR) {}

  /* 실행 연결이 빠진 메뉴가 있으면 콘솔에 남긴다(20개 전수 연결 확인용) */
  try {
    for (var qi = 0; qi < ITEMS.length; qi++) {
      if (!RUN[ITEMS[qi].run]) { try { console.warn('[menu610] 실행 연결 없음:', ITEMS[qi].no, ITEMS[qi].t, ITEMS[qi].run); } catch (eW) {} }
    }
  } catch (eQ) {}

  /* 대문이 밖으로 내보내는 실행 통로(음성·바로가기)도 같은 안내 화면으로 — 옛 화면으로 튕기지 않게 */
  try {
    window.rkGateOpen = function (k) {
      if (k && GATE_MAP[k] != null) return openByKey(k, 'gate');
      return false;
    };
  } catch (eGO) {}

  /* ── ⑨ v723 — 안내 화면(영상·설명)을 거치지 않고 그 메뉴의 실제 기능만 바로 연다 ──
     대문 멀티비전(#106146·#106163)이 «아래 통화면 / 위 오른쪽 칸» 안에 그 메뉴 화면을
     얹기 위해 쓴다. 안내 화면을 띄우지 않고, 대문도 내리지 않는다(runNow 와 다른 점). */
  function runKeyOnly(k, from) {
    var map = from === 'apps' ? APPS_MAP : GATE_MAP;
    var idx = map[k];
    if (idx == null) return false;
    var it = ITEMS[idx];
    if (!it) return false;
    CUR = idx; curRun = it.run;
    var ok = false;
    try { ok = !!RUN[it.run] && RUN[it.run](); } catch (e0) { ok = false; }
    return ok;
  }

  /* 바깥에서도 부를 수 있게 */
  window.rkMenuOpen = open;
  window.rkMenuOpenKey = openByKey;
  window.rkMenuRunKey = runKeyOnly;
  window.rkMenuRun = runNow;
  window.rkMenuBack = backToMenu;
  window.rkMenuList = backToList;
  window.rkMenuGate = backToGate;
  /* v712 — 실행 창을 뒤로가기로 닫았을 때 '그 안내 화면'으로 되돌리는 통로 */
  window.rkMenuPending = function () { return !!PENDING; };
  window.rkMenuReturn = function () {
    if (!PENDING) return false;
    PENDING = 0;
    backToMenu();
    return true;
  };
  window.RK_MENU610 = ITEMS;
})();

/* ── assets/gate-v611.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v611 — 대문 환영 바 배지 · 하단 파장 마이크 그림 · 공식 시그니처 문구 통일
     · 윗줄 「무엇이든 말씀만 하세요」 옆에 강조 배지 [말로 다 하는 멀티앱]
     · 아랫줄 「마이크를 누르세요」
     · 하단 「말로 다 합니다」 중복 문구는 지우고 마이크 그림만 남긴다
     · 화면 끝 문구는 한 줄로 통일: 「미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께」
   · 대문 모듈(gate-v604.js)이 화면을 만든 뒤에 붙으므로, 요소가 생길 때까지 짧게 기다렸다 붙인다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkGate611) return;
  window.__rkGate611 = 1;

  var SIG = '미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께';
  var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".25"/>'
    + '<path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8v3.6"/></svg>';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── ① 환영 바 — 윗줄 끝에 배지 ─────────────────────────────────────── */
  function paintHello() {
    var tx = document.querySelector('#rk-gate .gt-hello-tx');
    if (!tx) return false;
    var b = tx.querySelector('b');
    if (b && b.textContent !== '무엇이든 말씀만 하세요') b.textContent = '무엇이든 말씀만 하세요';
    var em = tx.querySelector('em');
    if (em && em.textContent !== '마이크를 누르세요') em.textContent = '마이크를 누르세요';
    if (!tx.querySelector('.gt-hello-badge')) {
      var badge = document.createElement('span');
      badge.className = 'gt-hello-badge';
      badge.textContent = '말로 다 하는 멀티앱';
      badge.setAttribute('aria-label', '말로 다 하는 멀티앱');
      if (b && b.parentNode === tx) tx.insertBefore(badge, b.nextSibling);
      else tx.appendChild(badge);
    }
    return true;
  }

  /* ── ② 하단 파장 — 중복 문구 대신 마이크 그림 ───────────────────────── */
  function paintWave() {
    var lb = document.querySelector('#rk-gate .gt-wave-lb');
    if (!lb) return false;
    if (lb.getAttribute('data-mic') === '1') return true;
    lb.setAttribute('data-mic', '1');
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = MIC;
    lb.textContent = '';
    lb.innerHTML = MIC;
    return true;
  }

  /* ── ③ 공식 시그니처 — 대문 슬로건 ─────────────────────────────────── */
  function paintSlogan() {
    var sg = document.querySelector('#rk-gate .gt-slogan');
    if (!sg) return false;
    if (sg.getAttribute('data-sig') === '611') return true;
    sg.setAttribute('data-sig', '611');
    sg.setAttribute('aria-label', SIG);
    sg.innerHTML = '<span class="gt-wx" id="gt-wx" hidden></span>'
      + '<span class="gt-sg-1">미래를 보다, 현실을 산다.</span>'
      + '<span class="gt-sg-2">편리함을 내 손에. — 렉카연대 · 레키와 함께</span>';
    /* v615 — 슬로건을 다시 그린 뒤에도 왼쪽 기상 배지가 살아 있게 바로 채운다 */
    try { if (window.rkGateWx) window.rkGateWx(); } catch (eWx) {}
    return true;
  }

  /* ── ④ 전 화면 끝 문구 — 화면 아래 작은 안내줄까지 같은 문장으로 ─────── */
  /* 화면 끝 '문구'만 바꾼다 — 단추가 들어 있는 하단 바(.rkm-foot 등)는 절대 건드리지 않는다 */
  var FOOT_SEL = ['.rka-foot', '#rk-apps .rka-foot'];
  function paintFeet() {
    for (var i = 0; i < FOOT_SEL.length; i++) {
      var els = document.querySelectorAll(FOOT_SEL[i]);
      for (var j = 0; j < els.length; j++) {
        var e = els[j];
        if (e.getAttribute('data-sig') === '611') continue;
        if (e.querySelector('button, a, input, video')) continue;   /* 단추·링크가 있으면 손대지 않는다 */
        e.setAttribute('data-sig', '611');
        e.textContent = SIG;
      }
    }
  }

  /* ── ⑤ 새 도메인 rekka24h.kr — 화면 끝 링크 + 상단 머리줄 부제
     v615(사장님 지시): 모니터 위 워터마크(.gt-dom)는 걷어냈다.
     TV·유튜브·영상이 큰 모니터에 품목·조작이 늘어나 글자가 영상을 가리기 때문이다.
     도메인은 모니터 밖 — 상단 머리줄 부제(전국 긴급출동 24시간 · rekka24h.kr)에 깔끔히 빼 둔다. */
  var DOMAIN = 'rekka24h.kr';
  function paintDomain() {
    var stage = document.querySelector('#rk-gate .gt-stage');
    var old = stage && stage.querySelector('.gt-dom');
    if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (e0) {} }
    /* 상단 머리줄 부제 — 대표 도메인을 모니터 밖에서 보여 준다 */
    var sub = document.querySelector('#rk-gate .gt-hd-tx em');
    if (sub && sub.getAttribute('data-dom') !== '615') {
      sub.setAttribute('data-dom', '615');
      sub.textContent = '24시간 긴급출동 · ' + DOMAIN;
    }
    var foot = document.querySelector('#rk-gate .gt-foot');
    if (foot && !foot.querySelector('.gt-dom-ft')) {
      var f = document.createElement('a');
      f.className = 'gt-dom-ft';
      f.href = 'https://rekka24h.kr';
      f.target = '_blank';
      f.rel = 'noopener';
      f.textContent = DOMAIN;
      f.setAttribute('aria-label', '공식 주소 rekka24h.kr');
      var priv = foot.querySelector('a');
      if (priv && priv.parentNode === foot) foot.insertBefore(f, priv);
      else foot.appendChild(f);
    }
  }

  function tick() {
    try { paintHello(); } catch (e0) {}
    try { paintWave(); } catch (e1) {}
    try { paintSlogan(); } catch (e2) {}
    try { paintFeet(); } catch (e3) {}
    try { paintDomain(); } catch (e4) {}
  }

  var tries = 0;
  var t = setInterval(function () {
    tick();
    if (++tries > 60) clearInterval(t);
  }, 250);
  document.addEventListener('DOMContentLoaded', tick);
  window.rkSig611 = function () { return SIG; };
})();

/* ── assets/gate-tv-v611.js ── */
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
     v769(사장님 지시 2026-12-17 「앱에도 이전영상 다 지우고」) — 홍보영상은 사장님이 최종 승인한
     올인원 v16b 합본(플레이스토어 안내 엔딩 포함 · 1분 54초) 하나뿐이다. 지난 홍보영상
     (v14·구 v16b·v17·v18·v21·v734·플레이스토어 v3~v5·히어로 v5)은 파일까지 모두 지웠다. */
  var PROMO_DEFAULT = [
    { src: 'assets/rekki-mascot/08_towing_red_car.mp4', title: '레키 패밀리 모니터 홍보영상 (18초)' }
  ];
  /* 최종본 하나만 대문에 올린다 — 그 밖의 지난 판본은 순환에서 뺀다 */
  var LIVE_OK = { 'assets/rekki-mascot/08_towing_red_car.mp4': 1 };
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
  window.rkGateAutoPromo = autoPromoCheck;   /* v702 — 다른 모듈(브리핑 끝)이 대문 홍보영상 판을 다시 열 때 */
  /* v702 — 브리핑·속보처럼 잠시 모든 소리를 비켰던 뒤, 보던 채널을 소리 겹침 없이 이어서 */
  function resumeAfterSilence() {
    try {
      if (!S.built) build();
      if (S.preempting) return false;
      if (!S.open) { autoPromoCheck(); return false; }
      play(S.ch || 'promo', true);
      return true;
    } catch (e) { return false; }
  }
  window.rkTVResume = resumeAfterSilence;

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
    if ((prevCh === 'cctv' || prevCh === 'map' || prevCh === 'search' || prevCh === 'wx') && !(k === 'cctv' || k === 'map' || k === 'search' || k === 'wx')) setFold(false);
    /* v622 — 채널을 바꾸는 순간, 이전 화면의 소리를 전부 끊는다(겹침 0) */
    silenceAll();
    armSilenceGuard(1800);
    /* v622 — 유튜브는 «유튜브 전용 모니터»(yt-official-v622.js)가 크게 맡는다 */
    if (k === 'yt') {
      if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eCcY) {} }
      if (window.rkMapCh && window.rkMapCh.close) { try { window.rkMapCh.close(); } catch (eCcYm) {} }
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
      if (window.rkMapCh && window.rkMapCh.close) { try { window.rkMapCh.close(); } catch (eCcRm) {} }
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
      if (window.rkMapCh && window.rkMapCh.close) { try { window.rkMapCh.close(); } catch (eCc0m) {} }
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
    /* v710 — 내 위치 · 주변·검색 · 날씨: 메인 모니터 안에서 지도·검색 결과·기상 카드를 바로 보여 준다 */
    if (k === 'map' || k === 'search' || k === 'wx') {
      if (window.rkTvxClose) { try { window.rkTvxClose(); } catch (eMp0) {} }
      if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eMp1) {} }
      S.listKind = '';
      S.ch = k;
      chipOn(k);
      setFold(true);
      var lmp = $('rkt-list'); if (lmp) { lmp.hidden = true; lmp.innerHTML = ''; }
      var abp = $('rkt-alt'); if (abp) abp.hidden = true;
      stopScreen();
      setNow(k === 'map' ? '내 위치' : (k === 'search' ? '주변·검색' : '날씨'));
      notifyRemote();
      if (window.rkMapCh && window.rkMapCh.open) { try { window.rkMapCh.open(k); } catch (eMp2) {} }
      return true;
    }
    /* 다른 채널로 바꾸면 유튜브·라디오·CCTV 판은 닫고 소리도 끊는다 */
    if (window.rkTvxClose) { try { window.rkTvxClose(); } catch (eC) {} }
    if (window.rkCctvCh && window.rkCctvCh.close) { try { window.rkCctvCh.close(); } catch (eCc2) {} }
    if (window.rkMapCh && window.rkMapCh.close) { try { window.rkMapCh.close(); } catch (eCc2m) {} }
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
    var order = ['ytn', 'yonhap', 'kbs', 'movie', 'promo', 'ad', 'radio', 'cctv', 'map', 'search', 'wx', 'yt'];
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
    if (window.rkMapCh && window.rkMapCh.close) { try { window.rkMapCh.close(); } catch (eCc3m) {} }
    var fr = $('rkt-fr'); if (fr) { fr.hidden = true; fr.innerHTML = ''; }
    var v = $('rkt-v'); if (v) { try { v.pause(); } catch (e) {} }
    S.autoMute = false; S.forcePlayBtn = false;
    try { syncPlayBtn(); } catch (ePB) {}
    hush();
    if (!gateOpen()) stopPoll();   /* 대문이 떠 있으면 1순위 감시는 계속한다 */
    notifyRemote();
    /* 대문 홍보영상 다시 재생 — v702: TV 판이 홍보영상을 맡으면 gt-vid 는 깨우지 않는다 */
    try {
      if (gateOpen()) {
        if (typeof window.rkGatePromoRestore === 'function') window.rkGatePromoRestore();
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
      /* v702 — 이제 폰 대문의 홍보영상은 TV 판이 맡는다: gt-vid 를 깨우지 않고 판을 다시 연다 */
      try {
        if (typeof window.rkGatePromoRestore === 'function') window.rkGatePromoRestore();
        if (!isWideGate()) autoPromoCheck();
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
    /* v702 — 브리핑 끝·속보 끝·유튜브 닫기에서 «폰 대문 홍보영상 판»을 다시 열 수 있게 내준다 */
    autoPromo: autoPromoCheck,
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
        /* v724 — 채널이 «미니 떠있는 창(PIP)»에 담겨 있으면 대문이 내려가도 끄지 않는다 */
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

/* ── assets/nav-v611.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v611b (#96773) — 폰 하단 < 뒤로가기 한 단계씩 · 알약 감지
     · 대문 → [전체 메뉴] → 1~20번 안내 화면 → 실행 창(모달·시트) 순서로 열리면
       history 에 한 칸씩 쌓아 두고, 폰의 < 뒤로가기를 누르면 앱이 닫히지 않고
       "실행 창 닫기 → 안내 화면 → 전체 메뉴 → 대문" 순서로 한 단계씩 돌아간다.
     · [메뉴로][대문으로] 알약(#rkm-pill)이 뜨면 body.rk-pill-on 을 붙여
       시트 아래 여백(nav-v611.css)이 그만큼 비워지게 한다.
   이모지 금지 — 그림문자 없이 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkNav611) return;
  window.__rkNav611 = 1;

  function $(id) { return document.getElementById(id); }
  function shown(el) {
    if (!el || el.hidden) return false;
    try {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8;
    } catch (e) { return false; }
  }
  function gateOpen() { var g = $('rk-gate'); return !!(g && !g.hidden); }
  function anyOpen(sel) { return shown(document.querySelector(sel)); }

  /* ── ① 뒤로가기 한 단계씩 — 위에서부터 차례로 닫는다 ─────────────────── */
  function closeReport() { try { if (window.rkReportClose) window.rkReportClose(); } catch (e) {} }
  function closeSos() { try { if (window.rkEmergencyClose) window.rkEmergencyClose(); } catch (e) {} }
  /* v613 — 확장(전체화면) 상태에서 폰 < 는 한 단계만: 먼저 [축소], 그다음에 [닫기] */
  function closeTV() {
    try {
      if (!window.rkTV611) return;
      var st = window.rkTV611.state ? window.rkTV611.state() : null;
      if (st && st.big && window.rkTV611.shrink) { window.rkTV611.shrink(); return; }
      window.rkTV611.close();
    } catch (e) {}
  }
  function hideSheet(id, bodyCls) {
    var e = $(id);
    if (e) e.hidden = true;
    if (bodyCls) { try { document.body.classList.remove(bodyCls); } catch (e2) {} }
  }
  function closeAdmin() { try { if (typeof window.closeAdminSheet === 'function') closeAdminSheet(); } catch (e) { hideSheet('admin-sheet'); } }
  function closeMenuScreen() {
    /* 안내 화면은 자기 [메뉴로] 단추가 정확히 처리한다(어디서 왔든 그 자리로) */
    /* v724 — 폰의 < 로 닫히는 중임을 알려, 화면이 히스토리를 또 back() 하지 않게 */
    try { window.rkMenuPopClosing = 1; setTimeout(function () { window.rkMenuPopClosing = 0; }, 420); } catch (ePc) {}
    var b = $('rkm-back');
    if (b) { b.click(); return true; }
    var m = $('rkm');
    if (m) m.hidden = true;
    return false;
  }
  function closeApps() {
    try {
      if (window.rkAppsClose) { window.rkAppsClose(); return true; }
    } catch (e) {}
    hideSheet('rk-apps');
    return false;
  }

  /* 위(최근에 연 것) → 아래 순서 */
  var LAYERS = [
    /* v724 — 레키 음성 대화방(멀티방)도 한 층으로: 뒤로가기 = 방 닫고 대문(확장 중이면 먼저 분할로) */
    /* v725 — 방 안쪽에 남아 있는 '페이지 뒤로' 단계 때문에 rkVsEnd 가 방을 닫지 않고 되돌아오는
       문제(사장님 제보 "4채널 방에서 < 를 눌러도 방이 그대로")를 막기 위해, 한 번 더 확실히 닫는다. */
    { sel: '#rk-vs:not([hidden])', close: function () {
        try {
          if (window.rkSplit && window.rkSplit.state) {
            var st = window.rkSplit.state();
            if (st && st.cell && window.rkSplit.back) { window.rkSplit.back(); return; }
          }
          if (window.rkVsEnd) window.rkVsEnd(); else hideSheet('rk-vs');
        } catch (e) {}
        /* v725 — 위 호출이 방 안쪽 페이지 뒤로가기만 처리하고 돌아와 방이 그대로 남는 경우를 받쳐 준다 */
        setTimeout(function () {
          try {
            var v = $('rk-vs');
            if (!v || v.hidden) return;
            if (window.rkVsEnd) { try { window.rkVsEnd(); } catch (e2) {} }
            setTimeout(function () {
              var v2 = $('rk-vs');
              if (!v2 || v2.hidden) return;
              try { if (window.rkVsMin) window.rkVsMin(); } catch (e3) {}
              setTimeout(function () {
                var v3 = $('rk-vs');
                if (!v3 || v3.hidden) return;
                try {
                  v3.hidden = true;
                  v3.classList.remove('on');
                  document.body.classList.remove('vs-open');
                } catch (e4) {}
              }, 220);
            }, 160);
          } catch (e1) {}
        }, 120);
      } },
    /* v622 — 유튜브 전용 모니터를 가장 위층으로 */
    { sel: '#rkyo:not([hidden])', close: function () { try { if (window.rkYtClose) window.rkYtClose('back'); else hideSheet('rkyo', 'rk-yt-on'); } catch (e) { hideSheet('rkyo', 'rk-yt-on'); } } },
    { sel: '#rkr-sheet', close: closeReport },
    { sel: '#rkr-sos', close: closeSos },
    { sel: '#rk-tv611:not([hidden])', close: closeTV, skipIf: function () { var t = $('rk-tv611'); if (!t || t.hidden) return true; try { var st = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : null; return !!(st && st.home && !st.big); } catch (e) { return false; } } },
    { sel: '#rkl-sheet', close: function () { hideSheet('rkl-sheet', 'rkl-open'); } },
    { sel: '#admin-sheet', close: closeAdmin },
    { sel: '#cctv-sheet', close: function () { hideSheet('cctv-sheet', 'cctv-open'); } },
    { sel: '#customer-reg-sheet', close: function () { hideSheet('customer-reg-sheet', 'rg-open'); } },
    { sel: '#partner-reg-sheet', close: function () { hideSheet('partner-reg-sheet', 'rg-open'); } },
    { sel: '#guide-sheet', close: function () { try { if (typeof closeGuideSheet === 'function') closeGuideSheet(); else hideSheet('guide-sheet'); } catch (e) { hideSheet('guide-sheet'); } } },
    { sel: '#rk-now-sheet', close: function () { try { if (typeof rkNowClose === 'function') rkNowClose(); else hideSheet('rk-now-sheet'); } catch (e) { hideSheet('rk-now-sheet'); } } },
    { sel: '#rk-fleet-sheet', close: function () { hideSheet('rk-fleet-sheet'); } },
    { sel: '#group-loc-sheet', close: function () { hideSheet('group-loc-sheet'); } },
    { sel: '#shop-search-sheet', close: function () { hideSheet('shop-search-sheet'); } },
    { sel: '#rk-fb-sheet', close: function () { hideSheet('rk-fb-sheet'); } },
    { sel: '#fold-view', close: function () { hideSheet('fold-view'); } },
    { sel: '#call-ask', close: function () { hideSheet('call-ask'); } },
    { sel: '#ton-ask', close: function () { hideSheet('ton-ask'); } },
    { sel: '#rkm', close: closeMenuScreen },
    { sel: '#rk-apps', close: closeApps }
  ];

  function openLayers() {
    var out = [];
    for (var i = 0; i < LAYERS.length; i++) {
      var L = LAYERS[i];
      if (L.skipIf && L.skipIf()) continue;
      if (anyOpen(L.sel)) out.push(L);
    }
    return out;
  }

  /* ── ② 열린 층 수만큼 history 한 칸씩 ─────────────────────────────────── */
  var depth = 0;
  /* 앱(index.html)이 이미 rkView·rkGuard 로 히스토리를 쌓고 popstate 를 처리한다.
     우리는 그 위에 '버팀목 한 칸'만 쌓아, 창이 열려 있는 동안 < 가 앱을 닫지 않게 한다.
     (층마다 쌓지 않는다 — 앱의 화면 정리와 어긋나지 않게) */
  var armed = false, topAt = 0;
  /* 앱이 스스로 쌓는 칸(rkView·rkGuard)을 건드리지 않는다 — 우리는 '대문에서 앱이 닫히지 않게'
     지키는 버팀목 한 칸만, 뒤로가기가 이미 지나간 뒤에 다시 세운다. */
  function arm() {
    if (armed) return;
    armed = true;
    try { history.pushState({ rkNav611: Date.now() }, ''); } catch (e) {}
  }
  function syncDepth() {
    var n = openLayers().length;
    if (n !== depth) { if (n > depth) topAt = Date.now(); depth = n; }
    if (n === 0) armed = false;   /* 창 위에서는 앱이 쌓은 칸으로 충분하다 */
  }

  /* v712 — 실행 창을 닫은 뒤 '그 안내 화면'으로 한 단계만 돌아가기 */
  function wantMenuBack() {
    try {
      if (!window.rkMenuPending || !window.rkMenuReturn) return false;
      if (!window.rkMenuPending()) return false;
      var m = $('rkm');
      return !(m && !m.hidden);
    } catch (e) { return false; }
  }
  function doMenuBack() {
    restoring++;
    setTimeout(function () {
      try { window.rkMenuReturn(); } catch (e) {}
      setTimeout(function () { restoring = Math.max(0, restoring - 1); }, 80);
    }, 40);
  }

  var pops = 0, suppressUntil = 0, restoring = 0;
  var DBG = {};
  window.addEventListener('popstate', function (ev) {
    pops++;
    armed = false;
    /* [메뉴로]·[대문으로]·[← 메뉴로]를 눌러 옮겨 다니는 중에는 앱이 스스로 부르는 back() 소음이
       함께 온다 — 그때는 화면을 건드리지 않는다 */
    if (Date.now() < suppressUntil) {
      DBG.suppressed = (DBG.suppressed || 0) + 1;
      /* v724 — [바로 실행]을 누른 직후 곧바로 < 를 눌러도 한 단계씩 돌아가야 한다.
         (그 창이 이미 닫혔고 그 창을 연 안내 화면이 있으면 곧바로 그 화면으로) */
      if (wantMenuBack()) {
        DBG.menuBackEarly = 1;
        doMenuBack();
        return;
      }
      /* 안내 화면(#rkm)이 떠 있으면 미루지 않는다 — 그 화면은 한 단계씩 확실히 닫는다 */
      if (!anyOpen('#rkm')) return;
    }
    var list = openLayers();
    DBG.entry = list.map(function (l) { return l.sel; });
    DBG.sheetHiddenAtPop = (function () { var e = document.getElementById('rkl-sheet'); return e ? e.hidden : 'none'; })();
    if (!list.length) {
      depth = 0;
      /* 앱의 옛 뒤로가기 처리가 기능 창을 먼저 닫았을 수 있다 —
         그때는 [메뉴로] 알약을 눌러 안내 화면으로 정확히 한 단계 돌아간다 */
      /* v712 (사장님 지시 #106458·#106470) — 실행 창이 방금 닫혔고 그 창을 연 '안내 화면'이
         있었다면, 대문이 아니라 그 안내 화면으로 정확히 한 단계 돌아온다. */
      DBG.menuPending = !!(window.rkMenuPending && window.rkMenuPending());
      if (wantMenuBack()) {
        DBG.menuBack = 1;
        doMenuBack();
        setTimeout(arm, 260);
        return;
      }
      var pl = $('rkm-pill'), pml = $('rkm-p-menu');
      if (pl && !pl.hidden && pml) {
        DBG.restore = 1;
        restoring++;
        setTimeout(function () { try { pml.click(); } catch (e4) {} setTimeout(function () { restoring = Math.max(0, restoring - 1); }, 60); }, 80);
      }
      /* 대문에서 < 를 눌렀을 때 앱이 곧바로 닫히지 않게 버팀목 한 칸을 다시 세운다 */
      setTimeout(arm, 260);
      return;
    }
    var top = list[0];                          /* 가장 위에 있는 창부터 */
    if (Date.now() - topAt < 700) return;   /* 방금 연 창은 앱이 스스로 정리 중 — 건너뛴다 */
    depth = Math.max(0, depth - 1);
    try { top.close(); } catch (e) {}
    /* 전체 메뉴를 닫았으면 대문으로 — 앱의 [← 대문으로] 단추와 같은 결과 */
    if (top.sel === '#rk-apps') setTimeout(function () { try { if (window.rkGateShow) window.rkGateShow(); } catch (e5) {} }, 70);
    /* 실행 창을 닫았으면 그 창을 열기 직전 화면(안내 화면)으로 돌아온다 —
       [메뉴로] 알약이 떠 있으면 그 단추를 눌러 정확히 같은 자리로 되돌린다 */
    if (top.sel !== '#rkm' && top.sel !== '#rk-apps') {
      /* v712 — 안내 화면에서 [바로 실행]한 창이면 그 안내 화면 그대로 되돌린다 */
      if (wantMenuBack()) {
        DBG.menuBack = 1;
        doMenuBack();
        setTimeout(function () { syncDepth(); if (openLayers().length) arm(); }, 200);
        return;
      }
      var pill = $('rkm-pill'), pm = $('rkm-p-menu');
      DBG.back = { top: top.sel, pill: !!pill, pillHidden: pill ? pill.hidden : null, pm: !!pm };
      if (pill && !pill.hidden && pm) setTimeout(function () {
        try { pm.click(); DBG.clicked = 1; } catch (e3) { DBG.err = String(e3); }
      }, 90);
    }
    /* 창이 남아 있으면 버팀목 한 칸을 다시 세워, 다음 < 가 앱을 닫지 않게 한다 */
    setTimeout(function () {
      syncDepth();
      if (openLayers().length) arm();
    }, 200);
  }, false);

  /* ── ②-1 v614 — 창을 어느 경로로 닫아도 새 대문으로 되돌린다 ──────────
     사장님 제보(#page1 구대문 노출): 시트를 ✕·<·Esc·바깥 터치 어느 쪽으로 닫아도
     대문(#rk-gate)을 다시 띄우지 않아 뒤에 깔린 옛 화면이 드러났다.
     → 개별 시트마다 붙이지 않고, '열린 창 0개'가 되는 순간을 한 곳에서 감시해
       무조건 window.rkGateShow() 로 되돌린다(새 메뉴를 나중에 붙여도 그대로 작동). */
  var RESTORE_SEL = '#rkl-sheet,#cctv-sheet,#cam-sheet,#wx-sheet,#guide-sheet,#rk-vs,#admin-sheet,'
    + '#customer-reg-sheet,#partner-reg-sheet,#rk-now-sheet,#rk-fleet-sheet,#group-loc-sheet,'
    + '#shop-search-sheet,#rk-fb-sheet,#fold-view,#call-ask,#ton-ask,#doc-pick-sheet,#txt-sheet,'
    + '#loc-sheet,#install-sheet,#voice-fix-sheet,#prt-benefit-sheet,#rk-camguide-sheet,#rk-pin-ask,'
    + '#rk-duo,#rk-ol,#rk-nc,#rk-tv611,#rkyo,#rkr-sheet,#rkr-sos,#rk-apps,#rkm,#rk-crop,#adi-png,#rk-vmini';
  function anySheetOpen() {
    try {
      var list = document.querySelectorAll(RESTORE_SEL);
      for (var i = 0; i < list.length; i++) { if (shown(list[i])) return true; }
      var mods = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      for (var j = 0; j < mods.length; j++) { if (shown(mods[j])) return true; }
    } catch (e) {}
    return false;
  }
  var restoreT = null, restoringGate = 0;
  /* v725 — 대문에서 「4채널 멀티×20」 같은 방·창을 여는 순간, 방이 실제로 화면에 뜨기까지
     몇백 ms 걸린다(모듈을 그때 불러온다). 그 틈에 아래 안전망(②·③)이 "열린 창이 없다"고 보고
     대문을 다시 띄워 버려 방이 튕겨 나갔다(사장님 실기기 "튕김" 제보).
     그래서 여는 쪽이 이 문을 닫아 두는 동안은 대문을 되살리지 않는다. */
  var gateHoldUntil = 0;
  function gateHold(ms) {
    var t = Date.now() + (ms == null ? 2200 : ms);
    if (t > gateHoldUntil) gateHoldUntil = t;
    return gateHoldUntil - Date.now();
  }
  function gateHeld() { return Date.now() < gateHoldUntil; }
  window.rkGateHold = gateHold;
  window.rkGateHoldActive = gateHeld;
  /* 화면에 떠 있는 '창류'(이름이 -sheet 인 것 + role=dialog)까지 넓게 본다 */
  function anyOverlayOpen() {
    if (anySheetOpen()) return true;
    try {
      var list = document.querySelectorAll('[class*="-sheet"],[class*="sheet-"]');
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (!e || e.id === 'rk-gate') continue;
        if (shown(e)) return true;
      }
    } catch (e2) {}
    return false;
  }
  function restoreGate(force) {
    var g = $('rk-gate');
    if (!g) return false;
    if (!g.hidden && !force) return false;
    if (!force && gateHeld()) return false;
    if (!force && anyOverlayOpen()) return false;
    if (document.documentElement.classList.contains('rk-firstpaint')) return false;
    restoringGate++;
    try { if (window.rkGateShow) window.rkGateShow(); else g.hidden = false; } catch (e) { g.hidden = false; }
    setTimeout(function () { restoringGate = Math.max(0, restoringGate - 1); }, 80);
    return true;
  }
  function scheduleRestore(ms) {
    if (restoreT) clearTimeout(restoreT);
    restoreT = setTimeout(function () { restoreT = null; restoreGate(false); }, ms == null ? 160 : ms);
  }
  window.rkGateRestore = function () { return restoreGate(true); };
  window.rkGateDbg = function () {
    var g = $('rk-gate');
    return { any: anyOverlayOpen(), hidden: g ? g.hidden : 'none', restoring: restoringGate,
      fp: document.documentElement.classList.contains('rk-firstpaint'), t: !!restoreT };
  };
  window.rkGateRestoreSoon = function () { scheduleRestore(120); return true; };
  /* 안전망 ② — 0.8초마다 지켜본다. 창이 하나도 없는데 대문이 숨겨져 있으면 무조건 다시 띄운다.
     (개별 시트마다 복귀 코드를 붙이지 않아도 새 메뉴가 자동으로 지켜진다) */
  var keeperN = 0, keeperAt = 0;
  setInterval(function () {
    try {
      var g = $('rk-gate');
      if (!g) return;
      /* v615 — 대문이 다시 보이면 횟수 제한을 풀어 둔다.
         전에는 40번 되돌린 뒤 영영 포기해서, 홈화면 앱(TWA)으로 오래 쓰다 보면
         옛 화면(#page1)이 하얗게 드러난 채로 남았다(실기기 제보 08:38). */
      if (!g.hidden) { keeperN = 0; return; }
      if (restoringGate) return;
      if (gateHeld()) return;                       /* v725 — 방·창이 열리는 중이면 기다린다 */
      if (document.documentElement.classList.contains('rk-firstpaint')) return;
      if (anyOverlayOpen()) return;
      var tNow = Date.now();
      if (!keeperAt || tNow - keeperAt > 300000) { keeperAt = tNow; keeperN = 0; }   /* 5분마다 새로 센다 */
      keeperN++;
      if (keeperN > 40) return;                  /* 5분 안 40회까지 — 폭주 방지 */
      restoreGate(false);
      setTimeout(function () { restoreGate(false); }, 420);
    } catch (e) {}
  }, 800);

  /* 안전망 — body 안에서 hidden/class 가 바뀔 때마다(모든 시트·모달 공통) 확인한다 */
  try {
    new MutationObserver(function () { if (!restoringGate) scheduleRestore(170); })
      .observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class'] });
  } catch (eRG) {}

  /* ── ③ 열림/닫힘 감시 ────────────────────────────────────────────────── */
  var lastN = -1;
  function watch() {
    var n = openLayers().length;
    if (n !== lastN) {
      if (lastN > 0 && n === 0) scheduleRestore(140);
      lastN = n; syncDepth();
    }
    var pill = $('rkm-pill');
    var on = !!(pill && !pill.hidden);
    try { document.body.classList.toggle('rk-pill-on', on); } catch (e) {}
  }
  try {
    new MutationObserver(function () { setTimeout(watch, 30); })
      .observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class'] });
  } catch (e) {}
  setInterval(watch, 700);
  setTimeout(watch, 600);

  /* ── ③-1 대문으로 돌아오면 기능 창은 모두 닫는다 ─────────────────────
     (창을 대문 위로 올린 뒤로, 닫히지 않고 남은 창이 대문을 가리는 일이 없게) */
  var SHEET_CLOSERS = [
    ['rkGrpClose'], ['rkLocHide'], ['rkCctvClose'], ['rkCamClose'], ['rkNowClose'],
    ['closeCustReg'], ['closeVehShare'], ['closePartnerReg'], ['closeShopSearch'],
    ['closeFleet'], ['closeAdminSheet'], ['closeGuideSheet'], ['closePrtBenefit'],
    ['closeRadioSheet'], ['closeDispatchAdmin'], ['closeCallAsk'], ['closeVoiceFix'],
    ['rkDspClose'], ['closeSignPad'], ['closeDocPick']
  ];
  var SHEET_IDS = ['rkl-sheet', 'rk-vs', 'wx-sheet', 'cam-sheet', 'prt-benefit-sheet', 'cctv-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'guide-sheet',
    'rk-now-sheet', 'rk-fb-sheet', 'rk-fleet-sheet', 'group-loc-sheet', 'shop-search-sheet',
    'rk-camguide-sheet', 'txt-sheet', 'loc-sheet', 'install-sheet', 'doc-pick-sheet',
    'voice-fix-sheet', 'fold-view', 'call-ask', 'ton-ask', 'rk-pin-ask'];
  function tidyForGate() {
    for (var i = 0; i < SHEET_CLOSERS.length; i++) {
      try { if (typeof window[SHEET_CLOSERS[i][0]] === 'function') window[SHEET_CLOSERS[i][0]](); } catch (e0) {}
    }
    for (var j = 0; j < SHEET_IDS.length; j++) {
      var e = $(SHEET_IDS[j]);
      if (e && !e.hidden) e.hidden = true;
    }
    try { document.body.classList.remove('rkl-open', 'rg-open', 'cctv-open'); } catch (e1) {}
  }
  var gateWasHidden = null;
  function watchGate() {
    var g = $('rk-gate');
    if (!g) return;
    var hid = !!g.hidden;
    if (gateWasHidden === null) { gateWasHidden = hid; return; }
    if (gateWasHidden && !hid) {
      /* 대문이 다시 떴다 → 남아 있던 기능 창 정리 */
      setTimeout(function () {
        if (anyOpen('#rkr-sheet') || anyOpen('#rkr-sos')) return;   /* 자체 창은 그대로 */
        tidyForGate();
        setTimeout(watch, 60);
      }, 120);
    }
    gateWasHidden = hid;
  }
  try {
    var gateEl = $('rk-gate');
    if (gateEl) new MutationObserver(function () { setTimeout(watchGate, 30); }).observe(gateEl, { attributes: true, attributeFilter: ['hidden'] });
  } catch (e2) {}

  /* [대문으로]·[← 메뉴로]를 누르면 남아 있던 기능 창을 확실히 닫는다 */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#rkm-p-gate') || t.closest('#rkm-gate') || t.closest('#rkm-back') || t.closest('#rka-back')) {
      setTimeout(tidyForGate, 140);
      setTimeout(tidyForGate, 420);
    }
    if (!restoring && (t.closest('#rkm-p-menu') || t.closest('#rkm-p-gate') || t.closest('#rkm-gate') ||
        t.closest('#rkm-back') || t.closest('#rka-back') || t.closest('#rkm-run'))) {
      /* v724 — [바로 실행]은 열린 창이 곧 닫히므로 짧게만(곧바로 < 를 눌러도 한 단계씩) */
      suppressUntil = Date.now() + (t.closest('#rkm-run') ? 700 : 1500);
    }
  }, true);

  /* ── ④ 밖에 내주는 손잡이 ────────────────────────────────────────────── */
  /* ── ④-1 v723 — 바깥(대문 멀티비전)에서 특정 창을 앱 방식 그대로 닫을 때 ──
     시트마다 정해진 정리(영상·위치·마이크 끄기)를 거쳐 닫는다. */
  window.rkLayersClose = function (sel) {
    try {
      var list = openLayers();
      for (var i = 0; i < list.length; i++) {
        if (list[i].sel === sel) { try { list[i].close(); } catch (e0) {} return true; }
      }
    } catch (e1) {}
    return false;
  };

  window.rkNav611 = {
    depth: function () { return depth; },
    pops: function () { return pops; },
    dbg: function () { return DBG; },
    layers: function () { return openLayers().map(function (l) { return l.sel; }); },
    pill: function () { return document.body.classList.contains('rk-pill-on'); }
  };
})();

/* ── assets/tv-remote-v621.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v621 — 대문 메인 모니터 TV 「슬림 리모컨 바」

   사장님 확정 사양
     · TV 를 켰을 때 모니터 바로 아래(환영 바 위)에 얇은 한 줄 슬림 리모컨 바가 붙는다.
     · 리모컨 바의 [리모컨] 단추로 접었다 폈다 한다.
     · CH ▼ / ▲ : YTN ↔ 연합뉴스TV ↔ KBS 뉴스 ↔ 무료영화 ↔ 홍보영상 ↔ 광고영상 ↔ 유튜브 ↔ 라디오
       8개 채널이 실제로 전환·재생된다(단순 가로 스크롤 아님).
     · ◀◀ / ▶▶ : 무료영화·홍보영상·광고영상·유튜브·라디오 안에서 이전 편 / 다음 편 / 다음 방송국.
     · ⏯ 재생/일시정지 · 음량 −/+ · 음소거 · ⛶ 전체화면 — HTML5 <video>/<audio> 와
       YouTube IFrame API(postMessage: playVideo/pauseVideo/setVolume/mute/unMute/nextVideo/previousVideo)에
       실제로 연결한다.
     · 전체화면([⛶]) 상태에서는 이 바가 TV 판 안 맨 아래로 옮겨가 함께 동작한다.
   이모지 금지 규칙 — 그림문자 대신 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkTVRemote) return;
  window.__rkTVRemote = 1;

  var ORDER = ['ytn', 'yonhap', 'kbs', 'movie', 'promo', 'ad', 'radio', 'cctv', 'map', 'search', 'wx', 'yt'];
  var NAME = {
    ytn: 'YTN', yonhap: '연합뉴스TV', kbs: 'KBS 뉴스', movie: '무료영화',
    promo: '홍보영상', ad: '광고영상', yt: '유튜브', radio: '라디오', cctv: '내 주변 CCTV',
    map: '내 위치', search: '주변·검색', wx: '날씨'
  };
  var VOL_KEY = 'rk-tv-vol-v621';
  var MUTE_KEY = 'rk-tv-mute-v621';

  var R = {
    built: false, collapsed: false, vol: 80, muted: false, playing: true,
    box: null, home: null, anchor: null, cmdLog: [], syncTimer: 0, headerTries: 0
  };
  try {
    var sv = localStorage.getItem(VOL_KEY);
    if (sv != null && sv !== '' && !isNaN(+sv)) R.vol = Math.max(0, Math.min(100, Math.round(+sv)));
    R.muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (e0) {}

  var SVG = {
    cup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6"/></svg>',
    cdn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M11 5.5v13L2.5 12z"/><path d="M21 5.5v13L12.5 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13 5.5v13L21.5 12z"/><path d="M3 5.5v13L11.5 12z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4.6v14.8L19.5 12z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6.2" y="4.8" width="4" height="14.4" rx="1.2"/><rect x="13.8" y="4.8" width="4" height="14.4" rx="1.2"/></svg>',
    vdn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.5 12h5"/></svg>',
    vup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.5 12h5M18 9.5v5"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2"/><path d="M18.4 5.8a9 9 0 0 1 0 12.4"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M20 9V5.6A1.6 1.6 0 0 0 18.4 4H15"/><path d="M4 15v3.4A1.6 1.6 0 0 0 5.6 20H9"/></svg>',
    sh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M15 4v3.4A1.6 1.6 0 0 0 16.6 9H20"/><path d="M9 20v-3.4A1.6 1.6 0 0 0 7.4 15H4"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function tvState() {
    try { return (window.rkTV611 && window.rkTV611.state) ? window.rkTV611.state() : null; } catch (e) { return null; }
  }
  function txState() {
    try {
      var p = $('rktx-panel');
      var Sx = window.rkTvx && window.rkTvx.S;
      if (p && !p.hidden && p.classList.contains('on') && Sx) return Sx;
    } catch (e) {}
    return null;
  }
  function curChannel() {
    var Sx = txState();
    if (Sx) return Sx.kind === 'radio' ? 'radio' : 'yt';
    var st = tvState();
    if (st && st.ch) return st.ch;
    return 'promo';
  }
  function gMuted() {
    try { return !!(window.rk607Muted && window.rk607Muted()); } catch (e) { return false; }
  }
  function isMuted() { return !!(R.muted || gMuted()); }

  /* ── YouTube IFrame API 명령(postMessage) ─────────────────────────────── */
  function ytCmd(f, func, args) {
    if (!f || !f.contentWindow) return false;
    try {
      f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
      R.cmdLog.push(func + (args && args.length ? ':' + args.join(',') : ''));
      if (R.cmdLog.length > 60) R.cmdLog.shift();
      return true;
    } catch (e) { return false; }
  }
  function ytHandshake(f) {
    if (!f || !f.contentWindow) return;
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
  }
  function activeIframe() {
    var Sx = txState();
    if (Sx) {
      var f = document.querySelector('#rktx-frame iframe');
      return f || null;
    }
    var fr = $('rkt-fr');
    if (fr && !fr.hidden) {
      var f2 = fr.querySelector('iframe');
      if (f2) return f2;
    }
    return null;
  }
  function tvxAudio() {
    var Sx = txState();
    return (Sx && Sx.audio) ? Sx.audio : null;
  }

  /* ── 음량 / 음소거 ─────────────────────────────────────────────────── */
  function saveMute() { try { localStorage.setItem(MUTE_KEY, R.muted ? '1' : '0'); } catch (e) {} }
  function applyYtVol(f) {
    if (!f) return;
    var mt = isMuted();
    if (f.__rkVol !== R.vol) {
      if (ytCmd(f, 'setVolume', [R.vol])) f.__rkVol = R.vol;
    }
    if (f.__rkMute !== mt) {
      if (ytCmd(f, mt ? 'mute' : 'unMute', [])) f.__rkMute = mt;
    }
  }
  function applyVol() {
    var vol = Math.max(0, Math.min(1, R.vol / 100));
    var mt = isMuted();
    var ids = ['rkt-v', 'rkt-emg-v'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (!el) continue;
      try {
        el.volume = vol;
        /* v680 — 진입 무음 자동재생(__rkAutoMuted) 중에는 아직 소리를 깨우지 않는다(첫 터치·▶ 때 해제) */
        if (el.__rkAutoMuted) el.muted = true; else el.muted = mt;
      } catch (e) {}
    }
    var a = tvxAudio();
    if (a) { try { a.volume = vol; a.muted = mt; } catch (e2) {} }
    var fr = $('rkt-fr'); if (fr) applyYtVol(fr.querySelector('iframe'));
    var txfr = $('rktx-frame'); if (txfr) applyYtVol(txfr.querySelector('iframe'));
    var lab = $('rkt-rc-vol');
    if (lab) lab.textContent = String(R.vol);
  }
  function setVol(v, unmute) {
    v = Math.max(0, Math.min(100, Math.round(v)));
    R.vol = v;
    if (R.muted && v > 0 && unmute) R.muted = false;
    try { if (unmute && window.rkTV611 && window.rkTV611.releaseAutoMute) window.rkTV611.releaseAutoMute(); } catch (eRA) {}
    try { localStorage.setItem(VOL_KEY, String(v)); } catch (e) {}
    saveMute();
    applyVol();
    paint();
    toast(v === 0 ? '음량 0%' : 'TV 음량 ' + v + '%');
  }
  function toggleMute(label) {
    /* v702 — 진입 무음 자동재생(__rkAutoMuted) 중에도 «사람이 누른» 소리 단추는 실제로 소리를 낸다 */
    try { if (window.rkTV611 && window.rkTV611.releaseAutoMute) window.rkTV611.releaseAutoMute(); } catch (eRA) {}
    R.muted = !R.muted;
    saveMute();
    applyVol();
    paint();
    var nm = label || 'TV';
    toast(isMuted() ? nm + ' 소리 껐습니다 — 음소거' : nm + ' 소리 켰습니다 — 음량 ' + R.vol + '%');
  }
  var toastT = 0;
  function toast(msg) {
    try {
      if (typeof window.setToast === 'function') { window.setToast(msg); return; }
    } catch (e) {}
    var el = $('rkt-rc-toast');
    if (el) {
      el.textContent = msg;
      el.classList.add('on');
      clearTimeout(toastT);
      toastT = setTimeout(function () { el.classList.remove('on'); }, 1400);
    }
  }

  /* ── 채널 / 이전·다음 ────────────────────────────────────────────────── */
  function go(k) {
    if (!window.rkTV611) return false;
    R.playing = true;
    var ok = window.rkTV611.open(k);
    if (!ok) ok = window.rkTV611.play(k);
    applyVol();
    paint();
    toast(NAME[k] ? NAME[k] + (['promo', 'ad', 'movie', 'yt', 'radio'].indexOf(k) >= 0 ? '' : ' 생방송') : k);
    return ok;
  }
  function stepChannel(dir) {
    var cur = curChannel();
    var i = ORDER.indexOf(cur);
    if (i < 0) i = 0;
    i = (i + dir + ORDER.length) % ORDER.length;
    return go(ORDER[i]);
  }
  function stepMedia(dir) {
    var done = false;
    try { if (window.rkTV611 && window.rkTV611.stepMedia) done = window.rkTV611.stepMedia(dir); } catch (e) {}
    R.playing = true;
    applyVol();
    paint();
    return done;
  }

  /* ── 재생 / 일시정지 ─────────────────────────────────────────────────── */
  function togglePlay() {
    var Sx = txState();
    if (Sx) {
      var f = document.querySelector('#rktx-frame iframe');
      if (f) {
        R.playing = !R.playing;
        ytCmd(f, R.playing ? 'playVideo' : 'pauseVideo');
        paint();
        return true;
      }
      var a = tvxAudio();
      if (a) {
        try {
          if (a.paused) { var p = a.play(); if (p && p.catch) p.catch(function () {}); }
          else a.pause();
        } catch (eA) {}
        R.playing = !a.paused;
        paint();
        return true;
      }
    }
    var fr = $('rkt-fr');
    if (fr && !fr.hidden) {
      var f2 = fr.querySelector('iframe');
      if (f2) {
        R.playing = !R.playing;
        ytCmd(f2, R.playing ? 'playVideo' : 'pauseVideo');
        paint();
        return true;
      }
    }
    var v = $('rkt-v');
    if (v && !v.hidden) {
      try {
        if (v.paused) {
          R.playing = true;
          var pv = v.play(); if (pv && pv.catch) pv.catch(function () {});
        } else {
          v.pause();
          R.playing = false;
        }
      } catch (eV) {}
      paint();
      return true;
    }
    return false;
  }

  /* ── 전체화면 · 접기 ─────────────────────────────────────────────────── */
  function toggleBig() {
    var st = tvState();
    if (!st) return false;
    try { window.rkTV611.big(!st.big); } catch (e) {}
    sync();
    paint();
    return true;
  }
  function setCollapsed(on) {
    R.collapsed = !!on;
    paint();
    return R.collapsed;
  }

  /* ── 바 만들기 ───────────────────────────────────────────────────────── */
  function build() {
    if (R.built) return true;
    var stage = document.querySelector('#rk-gate .gt-stage');
    if (!stage || !stage.parentNode) return false;
    R.built = true;
    var box = document.createElement('div');
    box.id = 'rkt-rc';
    box.className = 'rkt-rc';
    box.hidden = true;
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'TV 슬림 리모컨 — 채널 · 이전/다음 · 재생 · 음량 · 전체화면');
    box.innerHTML =
      '<button type="button" class="rrc-b rrc-tgl" id="rkt-rc-fold" data-r="fold" aria-expanded="true" aria-label="TV 리모컨 접기">'
        + '<span>리모컨</span>' + SVG.cup + '</button>'
      + '<span class="rrc-btns" id="rkt-rc-btns">'
        + '<button type="button" class="rrc-b rrc-ch" data-r="chdown" aria-label="이전 채널 — CH 아래">CH' + SVG.cdn + '</button>'
        + '<button type="button" class="rrc-b rrc-ch" data-r="chup" aria-label="다음 채널 — CH 위">CH' + SVG.cup + '</button>'
        + '<button type="button" class="rrc-b" data-r="prev" aria-label="이전 영상 · 이전 방송국">' + SVG.prev + '</button>'
        + '<button type="button" class="rrc-b" data-r="play" id="rkt-rc-play" aria-label="일시정지" aria-pressed="false">' + SVG.pause + '</button>'
        + '<button type="button" class="rrc-b" data-r="next" aria-label="다음 영상 · 다음 방송국">' + SVG.next + '</button>'
        + '<button type="button" class="rrc-b" data-r="voldn" aria-label="음량 줄이기">' + SVG.vdn + '</button>'
        + '<span class="rrc-vol" id="rkt-rc-vol" aria-label="현재 음량">80</span>'
        + '<button type="button" class="rrc-b" data-r="volup" aria-label="음량 높이기">' + SVG.vup + '</button>'
        + '<button type="button" class="rrc-b" data-r="mute" id="rkt-rc-mute" aria-label="음소거" aria-pressed="false">' + SVG.snd + '</button>'
        + '<button type="button" class="rrc-b" data-r="big" id="rkt-rc-big" aria-label="전체화면" aria-pressed="false">' + SVG.big + '</button>'
      + '</span>'
      + '<span class="rrc-toast" id="rkt-rc-toast" aria-live="polite"></span>';
    R.home = stage.parentNode;
    R.anchor = stage.nextSibling;
    R.home.insertBefore(box, R.anchor);
    R.box = box;
    box.addEventListener('click', onClick);
    return true;
  }

  function onClick(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    var r = b.getAttribute('data-r');
    if (r === 'fold') { setCollapsed(!R.collapsed); return; }
    if (r === 'chup') { stepChannel(1); return; }
    if (r === 'chdown') { stepChannel(-1); return; }
    if (r === 'prev') { stepMedia(-1); return; }
    if (r === 'next') { stepMedia(1); return; }
    if (r === 'play') { togglePlay(); return; }
    if (r === 'voldn') { setVol(R.vol - 10, true); return; }
    if (r === 'volup') { setVol(R.vol + 10, true); return; }
    if (r === 'mute') { toggleMute(); return; }
    if (r === 'big') { toggleBig(); return; }
  }

  /* ── 상태를 화면에 반영 ──────────────────────────────────────────────── */
  function paint() {
    var box = R.box;
    if (!box) return;
    var st = tvState();
    var big = !!(st && st.big);
    box.classList.toggle('fold', !!R.collapsed);
    var fold = $('rkt-rc-fold');
    if (fold) {
      fold.setAttribute('aria-expanded', R.collapsed ? 'false' : 'true');
      fold.setAttribute('aria-label', R.collapsed ? 'TV 리모컨 펼치기' : 'TV 리모컨 접기');
      fold.innerHTML = R.collapsed ? ('<span>리모컨</span>' + SVG.cdn) : ('<span>리모컨</span>' + SVG.cup);
    }
    var pb = $('rkt-rc-play');
    if (pb) {
      pb.innerHTML = R.playing ? SVG.pause : SVG.play;
      pb.setAttribute('aria-label', R.playing ? '일시정지' : '재생');
      pb.setAttribute('aria-pressed', R.playing ? 'false' : 'true');
      pb.classList.toggle('on', R.playing);
    }
    var mb = $('rkt-rc-mute');
    if (mb) {
      var m = isMuted();
      mb.innerHTML = m ? SVG.mute : SVG.snd;
      mb.classList.toggle('on', m);
      mb.setAttribute('aria-pressed', m ? 'true' : 'false');
      mb.setAttribute('aria-label', m ? '음소거 해제' : '음소거');
    }
    var bb = $('rkt-rc-big');
    if (bb) {
      bb.innerHTML = big ? SVG.sh : SVG.big;
      bb.classList.toggle('on', big);
      bb.setAttribute('aria-pressed', big ? 'true' : 'false');
      bb.setAttribute('aria-label', big ? '전체화면 닫기' : '전체화면');
    }
    var hs = $('rkt-snd');
    if (hs) {
      var sOn = !isMuted();
      hs.innerHTML = sOn ? SVG.snd : SVG.mute;
      hs.classList.toggle('on', sOn);
      hs.setAttribute('aria-pressed', sOn ? 'true' : 'false');
      hs.setAttribute('aria-label', sOn ? 'TV 소리 끄기' : 'TV 소리 켜기');
    }
    var vl = $('rkt-rc-vol');
    if (vl) vl.textContent = String(R.vol);
    var chs = R.box.parentNode && R.box.parentNode.id === 'rk-tv611' ? 'big' : '';
    box.classList.toggle('in-big', chs === 'big');
  }

  function sync() {
    if (!build()) return;
    var st = tvState();
    var open = !!(st && st.open);
    var big = !!(st && st.big);
    var cur = curChannel();
    if (R.lastCh !== cur) { R.lastCh = cur; R.playing = true; }
    var box = R.box;
    box.hidden = !open;
    var tv = $('rk-tv611');
    try {
      if (open && big && tv) {
        if (box.parentNode !== tv) tv.appendChild(box);
      } else if (R.home && box.parentNode !== R.home) {
        R.home.insertBefore(box, R.anchor && R.anchor.parentNode === R.home ? R.anchor : null);
      }
    } catch (eM) {}
    applyVol();
    paint();
  }
  function scheduleSync() {
    if (R.syncTimer) return;
    R.syncTimer = setTimeout(function () { R.syncTimer = 0; sync(); }, 70);
  }

  /* 유튜브 iframe 이 새로 뜨면 listening 인사 + 현재 음량·음소거를 다시 맞춘다 */
  document.addEventListener('load', function (ev) {
    var t = ev.target;
    if (!t || t.tagName !== 'IFRAME') return;
    var wrap = null;
    try { wrap = t.closest ? t.closest('#rkt-fr, #rktx-frame') : null; } catch (e0) {}
    if (!wrap) return;
    var ping = function () { ytHandshake(t); };
    ping();
    setTimeout(ping, 600);
    setTimeout(ping, 1500);
    t.__rkVol = null; t.__rkMute = null;
    applyYtVol(t);
  }, true);

  /* 유튜브 플레이어 상태(재생/일시정지)를 받아 재생 단추 모양을 맞춘다 */
  window.addEventListener('message', function (ev) {
    var o = String(ev.origin || '');
    if (o.indexOf('youtube.com') < 0 && o.indexOf('youtube-nocookie.com') < 0) return;
    var d = null;
    try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e0) { return; }
    if (!d || String(d.event) !== 'onStateChange') return;
    if (d.info === 1) { R.playing = true; paint(); }
    else if (d.info === 2 || d.info === 0) { R.playing = false; paint(); }
  }, false);

  /* HTML5 <video id="rkt-v"> 재생/일시정지도 그대로 반영 */
  document.addEventListener('play', function (ev) {
    if (ev.target && ev.target.id === 'rkt-v') { R.playing = true; paint(); }
  }, true);
  document.addEventListener('pause', function (ev) {
    if (ev.target && ev.target.id === 'rkt-v') { R.playing = false; paint(); }
  }, true);

  /* ── 시작 ───────────────────────────────────────────────────────────── */
  function boot() {
    if (build()) { sync(); return; }
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (build()) { clearInterval(t); sync(); return; }
      if (n > 100) clearInterval(t);
    }, 200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  try {
    new MutationObserver(function () { if (R.built) scheduleSync(); else boot(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'hidden'] });
  } catch (eObs) {}

  window.rkTVRemote = {
    sync: sync,
    /* v665 — 라디오 <audio> 재생/일시정지도 리모컨 재생 단추 모양과 맞춘다 */
    setPlaying: function (v) { R.playing = !!v; paint(); },
    state: function () {
      var st = tvState();
      var Sx = txState();
      var v = $('rkt-v');
      return {
        open: !!(st && st.open), big: !!(st && st.big), collapsed: !!R.collapsed,
        ch: curChannel(), vol: R.vol, muted: isMuted(), playing: !!R.playing,
        autoMuted: !!(($('rkt-v') || {}).__rkAutoMuted), home: !!(st && st.home),
        videoPaused: v ? !!v.paused : null, videoVolume: v ? Math.round(v.volume * 100) : null, videoMuted: v ? !!v.muted : null,
        tvx: Sx ? String(Sx.kind) : '', tvxMode: Sx ? String(Sx.mode) : '', tvxCur: Sx ? Sx.cur : null,
        now: ($('rkt-now') || {}).textContent || '',
        movieN: st ? st.movieN : 0, movieIx: st ? st.movieIx : -1, promoIx: st ? st.promoIx : 0,
        frameSrc: (function () { var f = $('rkt-fr'); var i = f && f.querySelector('iframe'); return i ? i.getAttribute('src') : ''; })(),
        txFrameSrc: (function () { var f = $('rktx-frame'); var i = f && f.querySelector('iframe'); return i ? i.getAttribute('src') : ''; })(),
        cmds: R.cmdLog.slice(-14)
      };
    },
    stepChannel: stepChannel, stepMedia: stepMedia, togglePlay: togglePlay,
    setVol: setVol, setCollapsed: setCollapsed, toggleBig: toggleBig, toggleMute: toggleMute,
    note: function (func) { R.cmdLog.push(String(func)); if (R.cmdLog.length > 60) R.cmdLog.shift(); },
    order: ORDER.slice()
  };
})();

/* ── assets/yt-official-v622.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v622 (사장님 지시) — 「유튜브 전용 모니터」

   왜 만들었나
     · 대문 모니터 안 작은 판(359×168)에서는 유튜브 영상이 15px 로 짜부라져
       «검은 빈 화면»만 보였다(실기기 캡처 2026-12-16).
     · 유튜브로 바꿔도 처음 보던 홍보영상 소리가 뒤에서 계속 났다.

   이 화면이 하는 일
     ① 대문 채널바 [유튜브] · 유튜브 검색/카테고리 · 음성 "유튜브에서 ○○ 틀어줘"
        어느 길로 들어와도 «유튜브 전용 모니터»가 열리고,
        그 순간 대문 TV·홍보영상 소리는 즉시 정지 + 음소거된다(rkTVSilence).
     ② 위에서부터: [< 대문으로] [✕ 닫기] · 크게 재생되는 영상 · [이전][재생/일시정지][다음]
        [음량 −/+][음소거][전체화면] · 검색창 · [우리 공식 채널][교통][뉴스][음악][렉카]
     ③ [우리 공식 채널] 탭 — 영상 아래에 원터치 반응(도움돼요·최고·공유) ·
        [긴급 사고제보 올리기](기존 사고제보 창 직통) · 한 줄 댓글([음성 댓글] + 0.3초 스팸 차단)
     ④ 일반 유튜브 탭/검색 — 영상 아래에 결과·추천 목록(누르면 그 자리에서 다음 영상 재생)
     ⑤ 임베드가 막히거나 플레이어가 응답하지 않으면 채널의 다른 업로드 영상 →
        대표 홍보영상(앱 안 mp4) 순서로 자동 폴백한다 — 검은 빈 화면 0건.
   이모지 금지 규칙 — 그림문자 대신 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkYt622) return;
  window.__rkYt622 = 1;

  var AI = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var RK = 'https://rekka-fleet.mokis6440.workers.dev';
  var CH = 'UCwPx1RBFwzeQbdFEMNn_jIQ';              /* 렉카연대 (전국네트워크) 서비스 */
  var CHNAME = '렉카연대 · 레키와 24시';
  var CHURL = 'https://www.youtube.com/channel/' + CH;
  var CM_ID = 'TV622OFFICIAL';                      /* Worker KV 댓글 키(고정) */
  var CM_KEY = 'rk-yt622-cm';
  var RX_KEY = 'rk-yt622-rx';
  var VOL_KEY = 'rk-tv-vol-v621';                   /* 대문 TV 리모컨과 같은 음량 기억 */
  var MUTE_KEY = 'rk-tv-mute-v621';
  var KR_VOL_KEY = 'rk-karaoke-mrvol-v1';           /* 노래방 반주(YouTube MR) 볼륨 — 기본 35 */

  /* v769(사장님 지시 2026-12-17 「유튜브채널 기존꺼 싹지워」) — 이 화면의 「홍보영상」 목록에는
     사장님이 최종 승인한 올인원 v16b 합본(1분 54초 · 플레이스토어 안내 엔딩) 한 편만 올린다.
     지난 홍보영상(올인원 v14·구 v16b·v17·v18·v21·v734·플레이스토어 v3~v5·히어로 v5)은 앱 파일에서도,
     이 목록에서도 모두 내렸다. 최종본은 앱 안 mp4 로 틀어 임베드 차단과 무관하게 재생된다. */
  var OFFICIAL = [
    { local: 1, src: 'assets/rekki-mascot/08_towing_red_car.mp4', thumb: 'assets/rekki-mascot/rekki_hair_official.webp',
      title: '레키 패밀리 모니터 홍보영상 (18초)', ch: CHNAME }
  ];
  var TABS = [
    { k: 'official', t: '홍보영상' },
    { k: 'traffic', t: '교통', q: '교통 정보 사고 영상' },
    { k: 'news', t: '뉴스', q: '오늘 뉴스' },
    { k: 'music', t: '음악', q: '인기 가요' },
    { k: 'reka', t: '렉카', q: '렉카 견인 현장' }
  ];
  /* 임베드가 막혔을 때 이어서 틀 대표 영상 — 앱 안에 있는 mp4(검은 화면 0건 보장)
     v769 — 최종 승인본(올인원 v16b 합본) 하나만. 지난 판본 파일은 모두 지웠다. */
  var LOCAL_FALLBACK = ['assets/rekki-mascot/08_towing_red_car.mp4'];

  var SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5 8 12l6.6 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    yt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8Z"/><path d="M10.2 15.1V8.9L15.4 12z" fill="#04121f"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M11 5.5v13L2.5 12z"/><path d="M21 5.5v13L12.5 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13 5.5v13L21.5 12z"/><path d="M3 5.5v13L11.5 12z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4.6v14.8L19.5 12z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6.2" y="4.8" width="4" height="14.4" rx="1.2"/><rect x="13.8" y="4.8" width="4" height="14.4" rx="1.2"/></svg>',
    vdn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.5 12h5"/></svg>',
    vup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.5 12h5M18 9.5v5"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2"/><path d="M18.4 5.8a9 9 0 0 1 0 12.4"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M20 9V5.6A1.6 1.6 0 0 0 18.4 4H15"/><path d="M4 15v3.4A1.6 1.6 0 0 0 5.6 20H9"/></svg>',
    sh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M15 4v3.4A1.6 1.6 0 0 0 16.6 9H20"/><path d="M9 20v-3.4A1.6 1.6 0 0 0 7.4 15H4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.4 4.4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".24"/><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8v3.6"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 21V10l5.2-7.2A1.6 1.6 0 0 1 15 4.2l-1.2 5.6H19a2 2 0 0 1 2 2.4l-1.3 7A2 2 0 0 1 17.7 21Z" fill="currentColor" fill-opacity=".16"/></svg>',
    fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 21c3.6 0 6-2.4 6-5.6 0-4-3.4-5.6-3.4-9.4 0-.8-.6-1.4-1.4-1.4-1.6 4-4.2 4.6-5.6 8.2-.5 1.3-.6 2.4-.6 3.2C7 20 9.4 21 12 21Z" fill="currentColor" fill-opacity=".18"/><path d="M12 21c1.7 0 2.8-1.2 2.8-2.8 0-1.9-1.6-2.6-1.6-4.4-1.2 1-2.4 2.4-2.4 4.4 0 1.6 1.2 2.8 1.2 2.8Z" fill="currentColor" fill-opacity=".3"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5.6" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.4" r="2.6"/><path d="m8.4 10.7 7.2-3.8M8.4 13.3l7.2 3.8"/></svg>',
    siren: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 17v-3.6a6 6 0 0 1 12 0V17" fill="currentColor" fill-opacity=".18"/><path d="M3.4 20h17.2"/><path d="M12 3v1.6M4.6 6.4l1.2 1.2M19.4 6.4l-1.2 1.2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 5.5h15v9.4h-8.6L7 18.4v-3.5H4.5z" fill="currentColor" fill-opacity=".12"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12 20.5 4.5 14 20l-2.6-6.4z"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4"/><path d="M7.6 4.6v14.8M16.4 4.6v14.8M3 12h18"/></svg>',
    spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 3.4a8.6 8.6 0 1 1-6.1 2.5"/></svg>'
  };

  var S = {
    built: 0, open: 0, tab: 'official', q: '', ix: -1, items: [], cache: {}, official: OFFICIAL.slice(),
    ytReady: 0, usingLocal: 0, tries: 0, playing: 1, muted: 0, vol: 80, full: 0,
    now: '', nowCh: '', wd: 0, frameEl: null, rec: null, rx: null, cm: [], syncT: 0, prevTv: null,
    karaoke: 0, karaokePlaying: 0, karaokeMsg: '', karaokeSaved: null, krVol: 35,
    needTap: 0,
    events: []
  };
  try {
    var v0 = localStorage.getItem(VOL_KEY);
    if (v0 != null && v0 !== '' && !isNaN(+v0)) S.vol = Math.max(0, Math.min(100, Math.round(+v0)));
    S.muted = localStorage.getItem(MUTE_KEY) === '1' ? 1 : 0;
    /* v757 — 노래방 반주(MR)는 기본 35% — 마이크 목소리가 묻히지 않게 */
    var kv0 = localStorage.getItem(KR_VOL_KEY);
    if (kv0 != null && kv0 !== '' && !isNaN(+kv0)) S.krVol = Math.max(0, Math.min(100, Math.round(+kv0)));
  } catch (e0) {}

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }
  function oq() {
    var o = '';
    try { if (location.origin && location.origin !== 'null') o = '&origin=' + encodeURIComponent(location.origin); } catch (e) {}
    return o;
  }
  function lsGet(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ── 화면 만들기 ─────────────────────────────────────────────────────── */
  function css() {
    if ($('rkyo-css')) return;
    var st = document.createElement('style');
    st.id = 'rkyo-css';
    st.textContent = ''
      + '#rkyo{position:fixed;inset:0;z-index:9600;display:flex;flex-direction:column;background:#04121f;color:#e0f2fe;'
      + 'font-family:"Pretendard","Noto Sans KR",-apple-system,BlinkMacSystemFont,system-ui,sans-serif;'
      + 'padding-bottom:env(safe-area-inset-bottom)}'
      + '#rkyo[hidden]{display:none!important}'
      + 'html.rk-yt-on,html.rk-yt-on body{overflow:hidden!important}'
      /* 폰마다(안드로이드 크롬·삼성인터넷·아이폰 사파리) 같은 손놀림: 더블탭 확대·회색 터치 잔상 없이 */
      + '#rkyo,#rkyo *{-webkit-tap-highlight-color:transparent;touch-action:manipulation}'
      + '#rkyo input{touch-action:auto;-webkit-appearance:none;appearance:none}'
      + '.rkyo-hd{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:calc(9px + env(safe-area-inset-top)) 10px 9px;background:#0b253c;border-bottom:1px solid #1e3a5f}'
      + '.rkyo-hd button{font-family:inherit;font-size:11.5px;font-weight:900;color:#e0f2fe;background:#173a5e;border:1px solid #2b5a86;'
      + 'border-radius:9px;padding:6px 9px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}'
      + '.rkyo-hd button svg{width:13px;height:13px}'
      + '.rkyo-hd button:active{transform:scale(.96)}'
      + '.rkyo-ttl{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;justify-content:center}'
      + '.rkyo-ttl svg{width:20px;height:20px;flex:0 0 auto;color:#ff4d4d}'
      + '.rkyo-ttl b{font-size:12.5px;font-weight:900;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkyo-ttl em{font-style:normal;font-size:9px;font-weight:900;color:#7dd3fc;border:1px solid #2b5a86;border-radius:999px;padding:1px 5px;white-space:nowrap}'
      + '.rkyo-stage{position:relative;flex:0 0 auto;width:100%;aspect-ratio:16/9;max-height:46vh;background:#000;overflow:hidden}'
      + '.rkyo-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000}'
      /* v622c — 빈 로컬 <video> 가 유튜브 화면을 덮어 ‘0:00 + 깨진 아이콘’이 보이던 문제:
         폴백으로 재생할 때만(.on) 보인다. */
      + '.rkyo-stage video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;object-fit:contain}'
      + '#rkyo-loc{display:none}'
      + '#rkyo-loc.on{display:block}'
      + '#rkyo-loc[hidden]{display:none!important}'
      /* aspect-ratio 를 모르는 옛 사파리 — 16:9 높이를 직접 준다 */
      + '@supports not (aspect-ratio: 16 / 9){.rkyo-stage{height:56.25vw;max-height:46vh}}'
      /* 넓은 화면(태블릿·PC)은 가운데 기둥으로 */
      + '@media (min-width:760px){#rkyo{max-width:820px;margin:0 auto;left:0;right:0;border-left:1px solid #14304d;border-right:1px solid #14304d}'
      + '.rkyo-stage{max-height:52vh}.rkyo-list{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}}'
      + '.rkyo-load{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;'
      + 'font-size:10.5px;font-weight:900;color:#bae6fd;background:rgba(2,12,23,.72);border:1px solid #1e3a5f;border-radius:999px;padding:6px 11px}'
      + '.rkyo-load svg{width:13px;height:13px;animation:rkyoSpin 1s linear infinite}'
      + '@keyframes rkyoSpin{to{transform:rotate(360deg)}}'
      + '.rkyo-load[hidden]{display:none!important}'
      /* v760 — 폰이 소리 있는 자동재생을 막았을 때: 영상은 그대로 두고 «한 번 터치» 안내만 얹는다.
         안내는 손가락을 막지 않는다(pointer-events:none) — 터치는 그대로 유튜브 화면(▶)에 닿는다. */
      + '.rkyo-tap{position:absolute;left:50%;bottom:9px;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:5px;'
      + 'max-width:92%;box-sizing:border-box;padding:6px 11px;border-radius:999px;pointer-events:none;'
      + 'background:rgba(2,12,23,.82);border:1px solid #38bdf8;color:#e0f2fe;font-size:10.5px;font-weight:900;letter-spacing:-.2px;'
      + 'box-shadow:0 3px 12px rgba(0,0,0,.45);animation:rkyoTapPulse 1.6s ease-in-out infinite}'
      + '.rkyo-tap svg{width:14px;height:14px;flex:0 0 auto;color:#7dd3fc}'
      + '.rkyo-tap b{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkyo-tap[hidden]{display:none!important}'
      + '@keyframes rkyoTapPulse{0%,100%{opacity:.92}50%{opacity:1;transform:translateX(-50%) scale(1.02)}}'
      + '.rkyo-stage:fullscreen{aspect-ratio:auto;width:100vw;height:100vh}'
      + '.rkyo-now{flex:0 0 auto;display:flex;align-items:center;gap:5px;padding:6px 10px;background:#082037;border-bottom:1px solid #14304d;'
      + 'font-size:10.5px;font-weight:800;color:#cfe8ff;min-height:26px}'
      + '.rkyo-now i{flex:0 0 auto;width:5px;height:5px;border-radius:50%;background:#38bdf8;box-shadow:0 0 6px #38bdf8}'
      + '.rkyo-now span{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkyo-now em{font-style:normal;flex:0 0 auto;font-size:9px;font-weight:900;color:#7dd3fc}'
      + '.rkyo-ctl{flex:0 0 auto;display:flex;align-items:center;gap:4px;padding:5px 7px;background:#0b253c;border-bottom:1px solid #1e3a5f}'
      + '.rkyo-ctl button{flex:0 0 auto;font-family:inherit;font-size:10.5px;font-weight:900;color:#e0f2fe;background:#173a5e;border:1px solid #2b5a86;'
      + 'border-radius:9px;min-width:34px;height:31px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;gap:3px;cursor:pointer}'
      + '.rkyo-ctl button:active{transform:scale(.95)}'
      + '.rkyo-ctl button svg{width:14px;height:14px}'
      + '.rkyo-ctl button.on{background:#0ea5e9;border-color:#7dd3fc;color:#04121f}'
      + '.rkyo-ctl .rkyo-sp{flex:1 1 auto}'
      + '.rkyo-vol{flex:0 0 auto;min-width:26px;text-align:center;font-size:10px;font-weight:900;color:#7dd3fc}'
      + '.rkyo-search{flex:0 0 auto;display:flex;gap:5px;padding:6px 8px;background:#082037}'
      + '.rkyo-search input{flex:1 1 auto;min-width:0;font-family:inherit;font-size:11.5px;font-weight:800;padding:8px 11px;border-radius:999px;'
      + 'border:1px solid #2b5a86;background:#0e2a44;color:#e0f2fe}'
      + '.rkyo-search button{flex:0 0 auto;font-family:inherit;font-size:11px;font-weight:900;padding:8px 12px;border-radius:999px;border:0;'
      + 'background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;cursor:pointer;display:inline-flex;align-items:center;gap:4px}'
      + '.rkyo-search button svg{width:13px;height:13px}'
      + '.rkyo-tabs{flex:0 0 auto;display:flex;gap:4px;padding:5px 8px;overflow-x:auto;background:#082037;border-bottom:1px solid #14304d}'
      + '.rkyo-tabs button{flex:0 0 auto;font-family:inherit;font-size:10.5px;font-weight:900;padding:6px 10px;border-radius:999px;'
      + 'border:1px solid #2b5a86;background:#0e2a44;color:#cfe8ff;cursor:pointer;white-space:nowrap}'
      + '.rkyo-tabs button.on{background:#0ea5e9;color:#04121f;border-color:#0ea5e9}'
      + '.rkyo-body{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;'
      + 'padding:8px 9px calc(16px + env(safe-area-inset-bottom));background:#04121f}'
      + '.rkyo-hint{font-size:10px;font-weight:800;color:#7dd3fc;line-height:1.5;margin:0 0 8px}'
      + '.rkyo-hint a{color:#bae6fd;font-weight:900}'
      + '.rkyo-rx{display:flex;gap:6px;margin:0 0 8px}'
      + '.rkyo-rx button{flex:1 1 0;min-width:0;font-family:inherit;font-size:11px;font-weight:900;color:#e0f2fe;background:#0b253c;'
      + 'border:1.5px solid #2b5a86;border-radius:12px;padding:9px 6px;display:flex;align-items:center;justify-content:center;gap:4px;cursor:pointer}'
      + '.rkyo-rx button svg{width:15px;height:15px;color:#7dd3fc}'
      + '.rkyo-rx button b{font-size:10px;color:#7dd3fc}'
      + '.rkyo-rx button.on{background:#0c4a6e;border-color:#38bdf8}'
      + '.rkyo-rx button.on svg{color:#fbbf24}'
      + '.rkyo-report{width:100%;font-family:inherit;font-size:12px;font-weight:900;color:#fff;border:0;border-radius:12px;padding:12px;'
      + 'background:linear-gradient(135deg,#f43f5e,#b91c1c);display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;'
      + 'box-shadow:0 6px 16px rgba(190,18,60,.32)}'
      + '.rkyo-report svg{width:16px;height:16px}'
      + '.rkyo-report:active{transform:scale(.98)}'
      + '.rkyo-sec{display:flex;align-items:center;gap:5px;margin:12px 0 6px;font-size:11px;font-weight:900;color:#7dd3fc}'
      + '.rkyo-sec svg{width:13px;height:13px}'
      + '.rkyo-sec b{font-size:10px;color:#bae6fd;background:#0c4a6e;border-radius:999px;padding:1px 6px}'
      + '.rkyo-cm-list{display:flex;flex-direction:column;gap:5px;max-height:190px;overflow-y:auto;padding-right:2px}'
      + '.rkyo-cm-i{background:#0b253c;border:1px solid #1e3a5f;border-radius:10px;padding:6px 8px;display:flex;flex-direction:column;gap:2px}'
      + '.rkyo-cm-i b{font-size:10px;font-weight:900;color:#bae6fd}'
      + '.rkyo-cm-i span{font-size:11px;font-weight:700;color:#e0f2fe;line-height:1.45;word-break:break-word}'
      + '.rkyo-cm-i em{font-style:normal;font-size:8.5px;font-weight:800;color:#64748b}'
      + '.rkyo-cm-empty{font-size:10.5px;font-weight:800;color:#64748b;padding:8px 2px}'
      + '.rkyo-cm-in{display:flex;gap:5px;margin:0 0 6px}'
      + '.rkyo-cm-in input{flex:1 1 auto;min-width:0;font-family:inherit;font-size:11.5px;font-weight:800;padding:9px 11px;border-radius:999px;'
      + 'border:1px solid #2b5a86;background:#0e2a44;color:#e0f2fe}'
      + '.rkyo-cm-in button{flex:0 0 auto;font-family:inherit;font-size:11px;font-weight:900;padding:9px 11px;border-radius:999px;border:0;'
      + 'background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;cursor:pointer;display:inline-flex;align-items:center;gap:4px}'
      + '.rkyo-cm-in button svg{width:13px;height:13px}'
      + '.rkyo-cm-in button.mic{background:#173a5e;border:1px solid #2b5a86;color:#bae6fd}'
      + '.rkyo-cm-in button.mic.on{background:#0ea5e9;color:#04121f;border-color:#7dd3fc}'
      + '.rkyo-cm-in button.send{background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;padding:9px 12px}'
      + '.rkyo-cm-in button.send span{font-size:11px;font-weight:900}'
      /* v622e — 듣는 중 표시(버튼 빨간 파동 + “듣고 있어요…” 줄) */
      + '.rkyo-cm-in button.mic.rec{background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#fecaca;color:#fff;animation:rkyoRec 1.1s ease-in-out infinite}'
      + '@keyframes rkyoRec{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{box-shadow:0 0 0 7px rgba(239,68,68,0)}}'
      + '.rkyo-cm-st{display:flex;align-items:center;gap:5px;margin:0 0 6px;font-size:10.5px;font-weight:900;color:#fca5a5}'
      + '.rkyo-cm-st i{width:6px;height:6px;border-radius:50%;background:#ef4444;animation:rkyoBlink .9s ease-in-out infinite}'
      + '@keyframes rkyoBlink{0%,100%{opacity:1}55%{opacity:.25}}'
      + '.rkyo-cm-st[hidden]{display:none!important}'
      + '.rkyo-mic-inline{display:inline-flex;align-items:center;gap:4px;margin-top:5px;font-family:inherit;font-size:11px;font-weight:900;'
      + 'color:#bae6fd;background:#173a5e;border:1px solid #2b5a86;border-radius:999px;padding:6px 11px;cursor:pointer}'
      + '.rkyo-mic-inline svg{width:13px;height:13px}'
      + '.rkyo-mic-inline.rec{background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#fecaca;color:#fff;animation:rkyoRec 1.1s ease-in-out infinite}'
      /* v622d — 키보드가 올라오면 글쓰는 칸에게 화면을 내준다(영상·검색·탭은 잠시 접고)
         입력줄은 목록 위에 붙어 있어 키보드에 가려지지 않는다. */
      + '#rkyo.rkyo-kb .rkyo-stage,#rkyo.rkyo-kb .rkyo-now,#rkyo.rkyo-kb .rkyo-search,#rkyo.rkyo-kb .rkyo-tabs{display:none}'
      + '#rkyo.rkyo-kb .rkyo-body{padding-bottom:calc(84px + env(safe-area-inset-bottom))}'
      + '#rkyo.rkyo-kb .rkyo-cm-in{position:sticky;top:0;z-index:6;background:#04121f;padding:3px 0 4px}'
      + '.rkyo-list{display:grid;grid-template-columns:1fr 1fr;gap:6px}'
      + '.rkyo-card{border:1.5px solid #1e3a5f;border-radius:11px;overflow:hidden;background:#0b253c;cursor:pointer;padding:0;'
      + 'text-align:left;font-family:inherit;color:#e0f2fe;display:flex;flex-direction:column}'
      + '.rkyo-card.on{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,.28)}'
      + '.rkyo-card img{width:100%;height:auto;display:block;aspect-ratio:16/9;object-fit:cover;background:#0b3a53}'
      + '.rkyo-card b{display:block;font-size:9.5px;font-weight:900;line-height:1.32;padding:4px 5px;max-height:2.7em;overflow:hidden}'
      + '.rkyo-card em{display:block;font-style:normal;font-size:8.5px;font-weight:800;color:#7dd3fc;padding:0 5px 4px}'
      + '.rkyo-card .rkyo-live{position:absolute;margin:4px;background:#dc2626;color:#fff;font-size:8px;font-weight:900;border-radius:4px;padding:1px 4px}'
      + '.rkyo-msg{font-size:11px;font-weight:800;color:#7dd3fc;padding:10px 2px;text-align:center}'
      /* 사고제보·비상콜 창(.rkr, z 9500)이 이 화면 위로 오도록 잠시 내려 둔다 */
      + '#rkyo.rkyo-under{z-index:9300}';
    document.head.appendChild(st);
  }

  function build() {
    if (S.built) return true;
    css();
    var box = document.createElement('div');
    box.id = 'rkyo';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '유튜브 전용 모니터 — 우리 공식 채널과 일반 유튜브');
    box.innerHTML =
      '<div class="rkyo-hd">'
      + '<button type="button" id="rkyo-back" aria-label="대문으로 돌아가기">' + SVG.back + '<span>대문으로</span></button>'
      + '<div class="rkyo-ttl">' + SVG.yt + '<b>유튜브</b><em>전용 모니터</em></div>'
      + '<button type="button" id="rkyo-x" aria-label="닫기">' + SVG.x + '</button>'
      + '</div>'
      + '<div class="rkyo-stage" id="rkyo-stage">'
      + '<div id="rkyo-frame"></div>'
      + '<video id="rkyo-loc" playsinline webkit-playsinline x5-playsinline preload="none" controls'
      + ' poster="assets/rekki-mascot/rekki_hair_official.webp" aria-label="렉카연대 대표 홍보영상"></video>'
      + '<div class="rkyo-load" id="rkyo-load" hidden>' + SVG.spin + '<span>영상 준비 중…</span></div>'
      + '<div class="rkyo-tap" id="rkyo-tap" hidden role="status" aria-live="polite">' + SVG.play + '<b>화면을 한 번 터치하면 바로 재생돼요</b></div>'
      + '</div>'
      + '<div class="rkyo-now"><i></i><span id="rkyo-now-t">영상을 고르면 이 자리에서 바로 재생됩니다</span><em id="rkyo-now-c"></em></div>'
      + '<div class="rkyo-ctl">'
      + '<button type="button" id="rkyo-prev" aria-label="이전 영상">' + SVG.prev + '</button>'
      + '<button type="button" id="rkyo-play" aria-label="일시정지">' + SVG.pause + '</button>'
      + '<button type="button" id="rkyo-next" aria-label="다음 영상">' + SVG.next + '</button>'
      + '<span class="rkyo-sp"></span>'
      + '<button type="button" id="rkyo-vdn" aria-label="음량 줄이기">' + SVG.vdn + '</button>'
      + '<span class="rkyo-vol" id="rkyo-vol">80</span>'
      + '<button type="button" id="rkyo-vup" aria-label="음량 높이기">' + SVG.vup + '</button>'
      + '<button type="button" id="rkyo-mute" aria-label="음소거" aria-pressed="false">' + SVG.snd + '</button>'
      + '<button type="button" id="rkyo-big" aria-label="전체화면" aria-pressed="false">' + SVG.big + '</button>'
      + '</div>'
      + '<div class="rkyo-search">'
      + '<input id="rkyo-q" type="search" maxlength="60" placeholder="유튜브 검색 — 교통·뉴스·노래·렉카" autocomplete="off" enterkeyhint="search">'
      + '<button type="button" id="rkyo-go" aria-label="검색">' + SVG.search + '<span>검색</span></button>'
      + '</div>'
      + '<div class="rkyo-tabs" id="rkyo-tabs">'
      + TABS.map(function (t) {
        return '<button type="button" data-tab="' + t.k + '" class="' + (t.k === 'official' ? 'on' : '') + '">' + esc(t.t) + '</button>';
      }).join('')
      + '</div>'
      + '<div class="rkyo-body" id="rkyo-body"></div>';
    document.body.appendChild(box);
    S.built = 1;
    bind();
    return true;
  }

  function bind() {
    var b = $('rkyo-back'); if (b) b.addEventListener('click', function (e) { e.preventDefault(); close('back'); });
    var x = $('rkyo-x'); if (x) x.addEventListener('click', function (e) { e.preventDefault(); close('x'); });
    var pv = $('rkyo-prev'); if (pv) pv.addEventListener('click', function (e) { e.preventDefault(); step(-1); });
    var nx = $('rkyo-next'); if (nx) nx.addEventListener('click', function (e) { e.preventDefault(); step(1); });
    var pl = $('rkyo-play'); if (pl) pl.addEventListener('click', function (e) { e.preventDefault(); togglePlay(); });
    var vd = $('rkyo-vdn'); if (vd) vd.addEventListener('click', function (e) { e.preventDefault(); setVol(S.vol - 10); });
    var vu = $('rkyo-vup'); if (vu) vu.addEventListener('click', function (e) { e.preventDefault(); setVol(S.vol + 10); });
    var mu = $('rkyo-mute'); if (mu) mu.addEventListener('click', function (e) { e.preventDefault(); toggleMute(); });
    var bg = $('rkyo-big'); if (bg) bg.addEventListener('click', function (e) { e.preventDefault(); toggleFull(); });
    var go = $('rkyo-go'); if (go) go.addEventListener('click', function (e) { e.preventDefault(); runSearch(); });
    var q = $('rkyo-q');
    if (q) q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } });
    var tabs = $('rkyo-tabs');
    if (tabs) tabs.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button[data-tab]') : null;
      if (!t) return;
      e.preventDefault();
      setTab(t.getAttribute('data-tab'), true);
    });
    var root = $('rkyo');
    if (root) root.addEventListener('pointerdown', function () { try { unmuteTouch(); } catch (e) {} }, true);
    var body = $('rkyo-body');
    if (body) body.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t) return;
      var act = t.getAttribute('data-act');
      if (act === 'ix') { e.preventDefault(); playAt(parseInt(t.getAttribute('data-ix'), 10)); return; }
      if (act === 'rx') { e.preventDefault(); pressRx(t.getAttribute('data-rx')); return; }
      if (act === 'report') { e.preventDefault(); openReport(); return; }
      if (act === 'send') { e.preventDefault(); sendComment(); return; }
      if (act === 'mic') { e.preventDefault(); micComment(); return; }
    });
    document.addEventListener('keydown', function (e) {
      if (!S.open) return;
      if (e.key === 'Escape') { e.preventDefault(); if (S.full) exitFull(); else close('esc'); }
    }, true);
    document.addEventListener('fullscreenchange', function () {
      S.full = !!(document.fullscreenElement && document.fullscreenElement.id === 'rkyo-stage');
      paint();
    }, false);
    window.addEventListener('message', onMessage, false);
  }

  /* ── 유튜브 플레이어(IFrame API postMessage) ──────────────────────────── */
  function iframeEl() { var f = $('rkyo-frame'); return f ? f.querySelector('iframe') : null; }
  /* 플레이어를 걷어낼 때는 먼저 멈추고 빈 문서로 바꾼 뒤 지운다(유튜브 내부 오류 방지) */
  function killFrame() {
    var fbox = $('rkyo-frame');
    if (!fbox) return;
    var cur = fbox.querySelector('iframe');
    S.frameEl = null;
    if (!cur) { try { fbox.innerHTML = ''; } catch (e00) {} return; }
    try { cur.setAttribute('src', 'about:blank'); } catch (e1) {}
    /* 그새 새 영상이 들어왔으면 새 플레이어를 지우지 않는다 */
    setTimeout(function () {
      try { if (fbox.querySelector('iframe') === cur) fbox.innerHTML = ''; } catch (e2) {}
    }, 60);
  }
  function ytCmd(func, args) {
    var f = S.frameEl || iframeEl();
    if (!f || !f.contentWindow) return false;
    try {
      f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
      try {
        S.lastCmd = func + (args && args.length ? ':' + args.join(',') : ''); S.cmdAt = Date.now();
        S.cmdHist = S.cmdHist || []; S.cmdHist.push(S.lastCmd); if (S.cmdHist.length > 30) S.cmdHist.shift();
      } catch (eLog) {}
      return true;
    } catch (e) { return false; }
  }
  function ytHandshake() {
    var f = S.frameEl || iframeEl();
    if (!f || !f.contentWindow) return;
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
  }
  function onMessage(ev) {
    if (!S.open) return;
    var o = String(ev.origin || '');
    if (o.indexOf('youtube.com') < 0 && o.indexOf('youtube-nocookie.com') < 0) return;
    var mine = S.frameEl && S.frameEl.contentWindow;
    if (mine && ev.source && ev.source !== mine) return;
    var d = null;
    try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e0) { return; }
    if (!d) return;
    var e = String(d.event || '');
    try { S.events.push(e + (d.info != null ? ':' + d.info : '') + '@' + Math.round(performance.now() / 100) / 10); if (S.events.length > 40) S.events.shift(); } catch (eEv) {}
    if (e === 'onReady') {
      S.ytReady = 1;
      clearWatch();
      hideLoad();
      ytHandshake();
      applyApi();
      kickPlay();
      return;
    }
    if (e === 'infoDelivery') {
      /* 플레이어가 살아 있다는 가장 확실한 신호 — 상태값도 같이 온다 */
      S.ytReady = 1;
      clearWatch();
      var pst = d.info && d.info.playerState;
      if (pst != null) S.pstate = pst;
      if (d.info && typeof d.info.currentTime === 'number' && d.info.currentTime > 0.2) S.ct = d.info.currentTime;
      if (S.karaoke && !S.karaokePlaying) {
        /* v730b — 노래방 대기 무대: 플레이어가 스스로 소리를 내지 못하게 계속 잠근다 */
        if (pst === 1 || pst === 3 || S.ct > 0.2) { try { ytCmd('mute'); ytCmd('pauseVideo'); } catch (eKK) {} }
        S.playing = 0;
        paint();
        return;
      }
      if (S.ct > 0.2) { S.ytReady = 1; S.playing = 1; hideLoad(); clearNoStart(); hideTap(); }
      if (pst === 1 || pst === 3) { S.playing = 1; hideLoad(); clearNoStart(); hideTap(); }
      else if (pst === 2 || pst === 5) { S.playing = 0; }
      if (S.pstate !== 1 && S.pstate !== 3) kickPlay();
      paint();
      return;
    }
    if (e === 'onStateChange') {
      if (d.info != null) S.pstate = d.info;
      if (S.karaoke && !S.karaokePlaying) {
        if (d.info === 1 || d.info === 3) { try { ytCmd('mute'); ytCmd('pauseVideo'); } catch (eKK2) {} }
        S.playing = 0;
        paint();
        return;
      }
      if (d.info === 1) { S.ytReady = 1; S.playing = 1; hideLoad(); hideTap(); }
      else if (d.info === 2) { S.playing = 0; }
      else if (d.info === 0) { S.playing = 0; }
      else if (d.info === 3) { S.ytReady = 1; hideLoad(); }
      else if (d.info === 5 || d.info === -1) { S.playing = 0; kickPlay(); }
      paint();
      return;
    }
    if (e === 'onError') {
      /* 이 영상은 앱 안에서 못 튼다(임베드 금지 150 등) — 표시해 두고 같은 목록의 다음 영상으로 넘어간다.
         v730b: 노래방에서는 대표 홍보영상으로 떨어지지 않고 다음 곡을 찾는다(다 없으면 무대 안내).
         v760: 이 «진짜 오류»일 때만 스킵한다. 자동재생이 안 붙었을 뿐인 영상(무응답)은 스킵하지 않는다. */
      var codeE = (d.info && typeof d.info === 'object')
        ? (d.info.errorCode != null ? d.info.errorCode : (d.info.code != null ? d.info.code : '')) : d.info;
      try { S.lastErr = String(codeE); } catch (eLE) {}
      hideTap();
      var listE = curList();
      var curE = listE[S.ix];
      if (curE) curE.embed = false;
      S.tries++;
      var nIxE = -1;
      for (var kE = 1; kE < listE.length; kE++) {
        var iE = ((S.ix + kE) % listE.length + listE.length) % listE.length;
        if (listE[iE] && listE[iE].embed !== false) { nIxE = iE; break; }
      }
      if (S.tab === 'search') { try { paintGeneral(S.q); } catch (ePG) {} }
      if (nIxE >= 0) {
        toast(S.tab === 'official' ? '이 영상이 막혀 다음 업로드 영상으로 넘어갑니다.' : (S.karaoke ? '이 영상은 앱 안에서 재생되지 않아 다음 곡으로 넘어갑니다.' : '이 영상은 앱 안에서 재생되지 않아 다음 결과로 넘어갑니다.'));
        playAt(nIxE, true);
        return;
      }
      if (S.karaoke) { karaokeNoPlay(); return; }
      localFallback();
    }
  }
  function showLoad(msg) {
    var l = $('rkyo-load');
    if (!l) return;
    l.hidden = false;
    var s = l.querySelector('span');
    if (s) s.textContent = msg || '영상 준비 중…';
  }
  function hideLoad() { var l = $('rkyo-load'); if (l) l.hidden = true; }
  /* v760 — "한 번 터치하면 재생" 안내(자동재생이 막힌 폰) */
  function showTap(msg) {
    var t = $('rkyo-tap');
    if (!t) return;
    var b = t.querySelector('b');
    if (b) b.textContent = msg || '화면을 한 번 터치하면 바로 재생돼요';
    t.hidden = false;
  }
  function hideTap() {
    var t = $('rkyo-tap');
    if (t) t.hidden = true;
    S.needTap = 0;
  }
  function clearWatch() { if (S.wd) { clearTimeout(S.wd); S.wd = 0; } }
  function clearNoStart() { if (S.noStart) { clearTimeout(S.noStart); S.noStart = 0; } }
  /* v760 — «자동재생이 안 붙었을 뿐»인 영상을 임베드 불가로 오판해 전 곡을 스킵하던 문제 수정.
     이제 8초 동안 재생이 안 붙으면 스킵하지 않고 유튜브 화면을 그대로 보여 주며
     "화면을 한 번 터치하면 바로 재생돼요" 안내만 띄운다(사용자가 ▶를 직접 누르면 재생).
     진짜 임베드 금지(onError 100/101/150)일 때만 다음 곡으로 넘어간다. */
  function karaokeNeedsTap() {
    if (!S.open || S.usingLocal) return;
    if (!S.karaokePlaying) return;
    S.needTap = 1;
    showTap('화면을 한 번 터치하면 바로 재생돼요');
    try { ytCmd('playVideo'); } catch (eP) {}
    paint();
  }
  /* 12초가 지나도 «한 프레임도» 재생되지 않으면 막힌 것으로 본다 — 대표 홍보영상으로 이어서(검은 화면 0건) */
  function watchNoStart() {
    clearNoStart();
    var seq = (S.seq = (S.seq || 0) + 1);
    S.noStart = setTimeout(function () {
      if (seq !== S.seq || !S.open || S.usingLocal) return;
      if (S.karaoke && !S.karaokePlaying) return;
      if (S.pstate === 1 || S.pstate === 3 || S.ct > 0.2) { hideTap(); return; }
      if (S.karaoke) { karaokeNeedsTap(); return; }
      localFallback();
    }, (S.karaoke ? 8000 : 12000));
  }
  function watch() {
    clearWatch();
    var seq = (S.seq = (S.seq || 0) + 1);
    S.wd = setTimeout(function () {
      if (seq !== S.seq || !S.open || S.usingLocal) return;
      if (S.karaoke && !S.karaokePlaying) return;
      if (S.ytReady) return;
      /* 9초 안에 플레이어가 아무 말도 없으면 «검은 화면»으로 두지 않는다 */
      if (S.karaoke) { try { ytHandshake(); } catch (eH) {} karaokeNeedsTap(); return; }
      if (S.tab === 'official' && S.official.length > 1) {
        var nIx = ((S.ix + 1) % S.official.length + S.official.length) % S.official.length;
        playAt(nIx, true);
        return;
      }
      localFallback();
    }, 9000);
  }

  /* 자동재생이 폰 정책에 막혔을 때도 «화면은 반드시 나오게» — 한 번 무음으로 틀고,
     손가락이 한 번 닿으면 소리를 켜 준다(검은 화면 0건). */
  function kickPlay() {
    /* v730b — 노래방 대기 무대(곡 선택 전)에서는 절대 다시 틀지 않는다 */
    if (S.karaoke && !S.karaokePlaying) return;
    var now = Date.now();
    if (S.lastKick && now - S.lastKick < 3500) return;
    S.lastKick = now;
    if (S.kickT) clearTimeout(S.kickT);
    S.kickT = setTimeout(function () {
      if (!S.open || S.usingLocal) return;
      if (S.pstate === 1 || S.pstate === 3) return;
      try { ytCmd('playVideo'); } catch (e) {}
      S.kickT = setTimeout(function () {
        if (!S.open || S.usingLocal) return;
        if (S.pstate === 1 || S.pstate === 3) return;
        /* 폰이 소리 있는 자동재생을 막았을 때 — 무음으로라도 화면부터 튼다 */
        S.autoMuted = 1;
        try { ytCmd('mute'); ytCmd('playVideo'); } catch (e2) {}
        showLoad('화면부터 재생합니다 — 한 번 누르면 소리가 켜집니다');
        setTimeout(hideLoad, 3200);
      }, 2000);
    }, 1400);
  }
  function unmuteTouch() {
    if (!S.autoMuted) return;
    S.autoMuted = 0;
    if (S.muted) return;               /* 사용자가 직접 음소거를 눌렀으면 그대로 */
    try { ytCmd('unMute'); ytCmd('setVolume', [S.vol]); } catch (e) {}
  }

  function applyApi() {
    var f = S.frameEl || iframeEl();
    if (!f) return;
    /* v730b — 노래방 대기 무대 동안은 무음·정지 잠금 */
    if (S.karaoke && !S.karaokePlaying) { try { ytCmd('mute'); ytCmd('pauseVideo'); } catch (eKA) {} return; }
    /* v757 — 노래방 반주는 krVol(기본 35%). 일반 유튜브 모니터는 S.vol 그대로 */
    var useVol = (S.karaoke && S.karaokePlaying) ? S.krVol : S.vol;
    if (S.muted) ytCmd('mute');
    else ytCmd('unMute');
    ytCmd('setVolume', [useVol]);
    if (S.playing) ytCmd('playVideo');
    var v = $('rkyo-loc');
    if (v) { try { v.muted = !!S.muted; v.volume = Math.max(0, Math.min(1, useVol / 100)); } catch (e) {} }
  }

  function playYt(id) {
    if (!S.open) return;   /* 닫힌 뒤 늦게 도착한 검색 응답으로 소리가 나지 않게 */
    hideTap();
    S.usingLocal = 0;
    S.ytReady = 0;
    S.playing = 1;
    S.pstate = null;
    S.ct = 0;
    S.autoMuted = 0;
    S.lastKick = 0;
    var loc = $('rkyo-loc');
    if (loc) { try { loc.pause(); loc.muted = true; loc.removeAttribute('src'); loc.hidden = true; loc.classList.remove('on'); } catch (e0) {} }
    var fbox = $('rkyo-frame');
    if (!fbox) return;
    fbox.hidden = false;
    try { ytCmd('pauseVideo'); } catch (ePre) {}
    fbox.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id)
      + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1' + oq() + '" '
      + 'title="렉카연대 유튜브 영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" '
      + 'allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="eager"></iframe>';
    S.frameEl = iframeEl();
    var f = S.frameEl;
    if (f) {
      f.addEventListener('load', function () { ytHandshake(); setTimeout(ytHandshake, 500); setTimeout(function () { applyApi(); }, 900); });
    }
    showLoad('유튜브 영상 준비 중…');
    setTimeout(ytHandshake, 300);
    setTimeout(ytHandshake, 1100);
    watch();
    watchNoStart();
    paint();
  }

  function localFallback(it) {
    /* v730b — 노래방에서는 대표 홍보영상(소리 있는 mp4)으로 절대 떨어지지 않는다 */
    if (S.karaoke) { karaokeNoPlay(); return; }
    clearWatch();
    clearNoStart();
    S.usingLocal = 1;
    var fbox = $('rkyo-frame');
    killFrame();
    if (fbox) fbox.hidden = true;
    var v = $('rkyo-loc');
    if (!v) return;
    v.hidden = false;
    v.classList.add('on');
    var want = (it && it.src) || LOCAL_FALLBACK[0];
    if (v.getAttribute('src') !== want) v.setAttribute('src', want);
    try { v.muted = !!S.muted; v.volume = Math.max(0, Math.min(1, S.vol / 100)); v.loop = true; } catch (e) {}
    /* 아이폰 사파리·삼성인터넷은 소리 있는 자동재생을 막는다 — 무음으로라도 화면부터 틀고,
       그것도 막히면 재생 단추를 눌러 달라고 알려 준다(깨진 아이콘·검은 화면 0건). */
    try {
      var p = v.play();
      if (p && p.catch) p.catch(function () {
        try {
          v.muted = true;
          var p2 = v.play();
          if (p2 && p2.catch) p2.catch(function () {
            showLoad('재생 단추를 한 번 눌러 주세요');
            setTimeout(hideLoad, 4000);
          });
        } catch (e3) {}
      });
    } catch (e2) {}
    hideLoad();
    if (it && it.local) {
      /* 우리 최종 홍보영상을 일부러 트는 경우 — 막힘 안내를 띄우지 않는다 */
      S.now = it.title || '렉카연대 올인원 홍보영상 최종본';
      S.nowCh = it.ch || CHNAME;
    } else {
      S.now = '대표 홍보영상 — 유튜브 영상이 이 기기에서 막혀 이어서 재생 중';
      S.nowCh = '렉카연대';
      toast('유튜브 임베드가 막혀 대표 홍보영상을 이어서 재생합니다.');
    }
    paint();
  }

  /* ── 목록 / 탭 ───────────────────────────────────────────────────────── */
  /* ── 키보드(보이는 영역) 대응 — 안드로이드 크롬·삼성인터넷·아이폰 사파리 공통 ── */
  function vvFit() {
    var root = $('rkyo');
    if (!root) return;
    var vv = window.visualViewport;
    if (!vv || !vv.height) {
      root.style.top = ''; root.style.height = ''; root.style.bottom = '';
      return;
    }
    var h = Math.round(vv.height), top = Math.round(vv.offsetTop || 0);
    root.style.top = top + 'px';
    root.style.height = h + 'px';
    root.style.bottom = 'auto';
  }
  function focusInView(el) {
    if (!el) return;
    setTimeout(function () {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
      vvFit();
    }, 260);
  }
  function watchKeyboard() {
    try {
      var vv = window.visualViewport;
      if (!vv || window.__rkyoKB) return;
      window.__rkyoKB = 1;
      var on = function () { if (S.open) vvFit(); };
      vv.addEventListener('resize', on);
      vv.addEventListener('scroll', on);
      window.addEventListener('orientationchange', function () { setTimeout(function () { if (S.open) vvFit(); }, 260); });
    } catch (e) {}
  }

  function curList() { return S.tab === 'official' ? S.official : S.items; }

  function tabQuery(k) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i].k === k) return TABS[i].q || '';
    return '';
  }

  function setTab(k, autoplay) {
    S.tab = k || 'official';
    S.tries = 0;
    var tabs = $('rkyo-tabs');
    if (tabs) {
      [].slice.call(tabs.querySelectorAll('button[data-tab]')).forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-tab') === S.tab);
        b.setAttribute('aria-pressed', b.getAttribute('data-tab') === S.tab ? 'true' : 'false');
      });
    }
    paint();
    if (S.tab === 'official') {
      paintOfficial();
      if (autoplay) playAt(S.ix >= 0 && S.ix < S.official.length ? S.ix : 0);
      return;
    }
    var q = tabQuery(S.tab);
    var cached = S.cache[S.tab];
    if (cached && cached.length) {
      S.items = cached;
      paintGeneral(q);
      if (autoplay) playAt(0);
      return;
    }
    S.items = [];
    paintGeneral(q, '찾는 중…');
    search(q, function (items) {
      if (S.tab !== k) return;
      S.items = items;
      S.cache[k] = items;
      paintGeneral(q);
      if (autoplay && items.length) playAt(0);
      else if (!items.length) localFallback();
    });
  }

  function paint() {
    var pb = $('rkyo-play');
    if (pb) {
      pb.innerHTML = S.playing ? SVG.pause : SVG.play;
      pb.setAttribute('aria-label', S.playing ? '일시정지' : '재생');
      pb.classList.toggle('on', !!S.playing);
    }
    var mb = $('rkyo-mute');
    if (mb) {
      mb.innerHTML = S.muted ? SVG.mute : SVG.snd;
      mb.classList.toggle('on', !!S.muted);
      mb.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
      mb.setAttribute('aria-label', S.muted ? '음소거 해제' : '음소거');
    }
    var bb = $('rkyo-big');
    if (bb) {
      bb.innerHTML = S.full ? SVG.sh : SVG.big;
      bb.classList.toggle('on', !!S.full);
      bb.setAttribute('aria-pressed', S.full ? 'true' : 'false');
    }
    var vl = $('rkyo-vol'); if (vl) vl.textContent = String((S.karaoke && S.karaokePlaying) ? S.krVol : S.vol);
    var nt = $('rkyo-now-t'); if (nt) nt.textContent = S.now || '영상을 고르면 이 자리에서 바로 재생됩니다';
    var nc = $('rkyo-now-c'); if (nc) nc.textContent = S.nowCh || (S.tab === 'official' ? CHNAME : 'YouTube');
  }

  function setNow(it) {
    S.now = (it && it.title) || '';
    S.nowCh = (it && (it.ch || it.channel)) || (S.tab === 'official' ? CHNAME : 'YouTube');
    paint();
  }

  function paintOfficial() {
    var body = $('rkyo-body');
    if (!body) return;
    var rx = loadRx();
    body.innerHTML =
      '<p class="rkyo-hint"><b>렉카연대 최신 홍보영상</b> 한 편이 이 화면에서 바로 재생됩니다. '
      + '<a href="https://rekka24h.kr/#video" target="_blank" rel="noopener">홈페이지에서 크게 보기</a></p>'
      + '<div class="rkyo-rx">'
      + '<button type="button" data-act="rx" data-rx="help" class="' + (rx.mine.help ? 'on' : '') + '" aria-pressed="' + (rx.mine.help ? 'true' : 'false') + '">'
      + SVG.up + '<span>도움돼요</span><b data-rx-n="help">' + rx.help + '</b></button>'
      + '<button type="button" data-act="rx" data-rx="best" class="' + (rx.mine.best ? 'on' : '') + '" aria-pressed="' + (rx.mine.best ? 'true' : 'false') + '">'
      + SVG.fire + '<span>최고</span><b data-rx-n="best">' + rx.best + '</b></button>'
      + '<button type="button" data-act="rx" data-rx="share" class="' + (rx.mine.share ? 'on' : '') + '">'
      + SVG.share + '<span>공유</span><b data-rx-n="share">' + rx.share + '</b></button>'
      + '</div>'
      + '<button type="button" class="rkyo-report" data-act="report">' + SVG.siren + '<span>긴급 사고제보 올리기</span></button>'
      + '<div class="rkyo-sec">' + SVG.chat + '한 줄 댓글<b id="rkyo-cm-n">' + S.cm.length + '</b></div>'
      /* v622c(사장님 지시) — 입력칸을 목록 «위»로: 화면을 열자마자 바로 쓸 수 있게 */
      + '<div class="rkyo-cm-in">'
      + '<input id="rkyo-cm-in-t" type="text" maxlength="120" placeholder="한 줄 댓글 입력… (로그인 없이)" autocomplete="off" enterkeyhint="send">'
      + '<button type="button" class="mic' + (S.rec ? ' on' : '') + '" data-act="mic" id="rkyo-mic" aria-label="음성 댓글">' + SVG.mic + '</button>'
      + '<button type="button" class="send" data-act="send" aria-label="댓글 등록">' + SVG.send + '<span>등록</span></button>'
      + '</div>'
      + '<div class="rkyo-cm-st" id="rkyo-cm-st" hidden><i></i><span>듣고 있어요… 말씀하세요</span></div>'
      + '<div class="rkyo-cm-list" id="rkyo-cm-list">' + cmHtml(S.cm) + '</div>'
      + '<div class="rkyo-sec">' + SVG.film + '홍보영상 (최종본)<b>' + S.official.length + '</b></div>'
      + '<div class="rkyo-list">' + S.official.map(function (it, ix) {
        return '<button type="button" class="rkyo-card' + (ix === S.ix ? ' on' : '') + '" data-act="ix" data-ix="' + ix + '" aria-label="' + esc(it.title || '영상') + ' 재생">'
          + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<img src="https://i.ytimg.com/vi/' + esc(it.id || '') + '/mqdefault.jpg" alt="" loading="lazy">')
          + '<b>' + esc(it.title || '영상') + '</b><em>' + esc(it.ch || CHNAME) + '</em></button>';
      }).join('') + '</div>';
    bindCommentInput();
  }

  /* v622d(사장님 실기기) — 입력칸을 터치해 키보드가 올라오면 입력칸·[음성]·[등록]이
     키보드 바로 위에 또렷이 보이게: 영상·검색·탭은 잠시 접고, 화면을 «보이는 영역»에 맞춘 뒤
     입력줄을 가운데로 끌어올린다. (안드로이드 크롬·삼성인터넷·아이폰 사파리 공통) */
  function bindCommentInput() {
    var cmin = $('rkyo-cm-in-t');
    if (!cmin || cmin.__rkyoBound) return;
    cmin.__rkyoBound = 1;
    cmin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendComment(); } });
    cmin.addEventListener('focus', function () {
      var root = $('rkyo');
      if (root) root.classList.add('rkyo-kb');
      vvFit();
      focusInView(cmin);
      var row = root && root.querySelector('.rkyo-cm-in');
      if (row) focusInView(row);
    });
    cmin.addEventListener('blur', function () {
      var root = $('rkyo');
      if (root) root.classList.remove('rkyo-kb');
      setTimeout(vvFit, 140);
    });
  }

  function paintGeneral(q, note) {
    var body = $('rkyo-body');
    if (!body) return;
    if (note) { body.innerHTML = '<div class="rkyo-msg">' + esc(note) + '</div>'; return; }
    if (!S.items.length) { body.innerHTML = '<div class="rkyo-msg">결과가 없습니다 — 다른 말로 검색해 보세요.</div>'; return; }
    body.innerHTML = '<div class="rkyo-sec">' + SVG.search + (q ? '“' + esc(q) + '” 결과' : '추천 영상') + '<b>' + S.items.length + '</b></div>'
      + '<div class="rkyo-list">' + S.items.map(function (it, ix) {
        return '<button type="button" class="rkyo-card' + (ix === S.ix ? ' on' : '') + '" data-act="ix" data-ix="' + ix + '" aria-label="' + esc(it.title || '영상') + ' 재생">'
          + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<span></span>')
          + '<b>' + esc(it.title || '영상') + '</b><em>' + esc((it.ch || it.channel || '') + (it.dur ? ' · ' + it.dur : '') + (it.embed === false ? ' · 다른 앱' : '')) + '</em></button>';
      }).join('') + '</div>';
  }

  function paintList() {
    if (S.tab === 'official') paintOfficial(); else paintGeneral(tabQuery(S.tab));
    // 주의: paintOfficial 은 댓글 입력값을 새로 그리므로, 댓글만 다시 칠할 때는 refreshCm 사용
  }
  function markCards() {
    var body = $('rkyo-body');
    if (!body) return;
    [].slice.call(body.querySelectorAll('.rkyo-card')).forEach(function (b) {
      b.classList.toggle('on', parseInt(b.getAttribute('data-ix'), 10) === S.ix);
    });
  }

  /* ── v730b — 노래방 무대: 대기 중에는 재생 중인 영상(홍보·공식 채널·검색 영상)을
     즉시 멈추고 음소거한다. 노래방 반주는 곡을 고른 뒤에만 무대에 올린다. ── */
  function karaokePlayStart() {
    /* playAt 으로 노래방 반주를 무대에 올리는 순간 — 잠금을 풀고 소리를 되살린다 */
    S.karaokePlaying = 1;
    S.karaokeMsg = '';
    S.playing = 1;
    /* 노래방 반주는 항상 들리게(모니터를 음소거해 둔 상태였더라도) — 끄면 karaokeLeave 가 원래대로 돌린다 */
    S.muted = 0;
    var fbox = $('rkyo-frame'); if (fbox) { try { fbox.hidden = false; } catch (eF) {} }
    var v = $('rkyo-loc');
    if (v) { try { v.pause(); v.muted = true; v.hidden = true; v.classList.remove('on'); } catch (eV) {} }
  }
  /* v757 — 노래방 반주(MR) 볼륨 낮추기/조절 (기본 35%) */
  function setKaraokeVol(v) {
    var n = Math.round(+v);
    if (!isFinite(n)) n = 35;
    S.krVol = Math.max(0, Math.min(100, n));
    try { localStorage.setItem(KR_VOL_KEY, String(S.krVol)); } catch (e0) {}
    if (S.karaoke && S.karaokePlaying) {
      try {
        if (S.krVol > 0 && S.muted) { S.muted = 0; ytCmd('unMute'); }
        ytCmd('setVolume', [S.krVol]);
      } catch (e1) {}
      paint();
    }
    return S.krVol;
  }
  function karaokeNoPlay(msg) {
    /* 무대에 올릴 수 있는 곡이 없을 때 — 홍보영상 대신 노래방 무대로 돌아간다 */
    clearWatch(); clearNoStart();
    hideTap();
    if (S.kickT) { try { clearTimeout(S.kickT); } catch (e0) {} S.kickT = 0; }
    S.usingLocal = 0;
    S.karaokePlaying = 0;
    S.playing = 0;
    S.karaokeMsg = msg || '앱 안에서 재생할 수 없는 영상이에요 — 다른 곡을 검색해 보세요.';
    try { killFrame(); } catch (e1) {}
    var fbox = $('rkyo-frame'); if (fbox) { try { fbox.hidden = true; } catch (e2) {} }
    var v = $('rkyo-loc');
    if (v) { try { v.pause(); v.muted = true; v.hidden = true; v.classList.remove('on'); } catch (e3) {} }
    hideLoad();
    S.now = '레키 노래방';
    S.nowCh = '레키 노래방';
    paint();
  }
  function karaokeSkip(msg) {
    /* 지금 곡이 응답하지 않거나 막혔을 때 — 다음 재생 가능한 곡으로 */
    var list = curList();
    if (S.ix >= 0 && list[S.ix]) list[S.ix].embed = false;
    var nIx = -1;
    for (var k = 1; k < list.length; k++) {
      var i = ((S.ix + k) % list.length + list.length) % list.length;
      if (list[i] && list[i].embed !== false) { nIx = i; break; }
    }
    if (S.tab === 'search') { try { paintGeneral(S.q); } catch (e0) {} }
    if (nIx >= 0) {
      if (msg) toast(msg);
      playAt(nIx, true);
      return true;
    }
    karaokeNoPlay(msg);
    return false;
  }
  function karaokeEnter() {
    /* 노래방 모드로 들어오는 즉시 — 지금 나오고 있는 영상(홍보·공식 채널·일반 검색)의
       소리를 끊고 일시정지한다. 이미 노래방 반주가 무대에 있으면 그대로 둔다. */
    if (!S.open) return;
    if (!S.karaoke) {
      S.karaoke = 1;
      S.karaokePlaying = 0;
      S.karaokeMsg = '';
      S.karaokeSaved = { muted: S.muted, playing: S.playing, vol: S.vol };
      S.muted = 1;
      S.playing = 0;
    }
    if (!S.karaokePlaying) {
      clearWatch(); clearNoStart();
      hideTap();
      if (S.kickT) { try { clearTimeout(S.kickT); } catch (e0) {} S.kickT = 0; }
      try { ytCmd('pauseVideo'); } catch (e1) {}
      try { ytCmd('mute'); } catch (e2) {}
      var v = $('rkyo-loc');
      if (v) { try { v.pause(); v.muted = true; v.hidden = true; v.classList.remove('on'); } catch (e3) {} }
      if (!S.karaokeMsg) {
        S.now = '레키 노래방 — 곡을 검색하거나 인기 칩을 눌러 주세요';
        S.nowCh = '레키 노래방';
      }
    }
    paint();
  }
  function karaokeLeave() {
    /* 노래방 모드 끄기 — 보던 영상의 소리·재생 상태를 원래대로 되돌린다 */
    if (!S.karaoke) return;
    S.karaoke = 0; S.karaokePlaying = 0; S.karaokeMsg = '';
    var sv = S.karaokeSaved;
    S.karaokeSaved = null;
    if (sv) { S.muted = sv.muted ? 1 : 0; S.playing = sv.playing ? 1 : 0; }
    if (S.open) {
      try { if (S.usingLocal) { var v = $('rkyo-loc'); if (v) { v.muted = !!S.muted; if (S.playing) v.play(); } } } catch (eL1) {}
      applyApi();
      if (S.playing && !S.usingLocal) { try { ytCmd('playVideo'); } catch (e9) {} }
    }
    paint();
  }

  function playAt(ix, keepBody) {
    var list = curList();
    if (!list.length || !isFinite(ix)) return false;
    ix = ((ix % list.length) + list.length) % list.length;
    /* 앱 안 재생이 확실히 막힌 영상(embed:false)은 건너뛰고 다음 것을 튼다 */
    var guard = 0;
    while (list[ix] && list[ix].embed === false && guard < list.length) { ix = (ix + 1) % list.length; guard++; }
    if (list[ix] && list[ix].embed === false) {
      /* 목록의 모든 영상이 앱 안에서 못 트는 영상 — 노래방은 무대 안내, 아니면 대표 홍보영상 */
      if (S.karaoke) { karaokeNoPlay(); return false; }
      S.ix = ix; S.tries = 0; setNow(list[ix]);
      localFallback();
      return false;
    }
    if (S.karaoke) karaokePlayStart();
    S.ix = ix;
    S.tries = 0;
    var it = list[ix];
    setNow(it);
    if (it.id) playYt(it.id); else if (S.karaoke) { karaokeNoPlay(); return false; } else localFallback(it);
    if (keepBody) markCards(); else markCards();
    return true;
  }

  function step(dir) {
    var list = curList();
    if (!list.length) return;
    dir = dir < 0 ? -1 : 1;
    var i = S.ix < 0 ? (dir > 0 ? -1 : 0) : S.ix;
    playAt(i + dir);
  }

  function togglePlay() {
    S.playing = S.playing ? 0 : 1;
    if (S.usingLocal) {
      var v = $('rkyo-loc');
      if (v) { try { if (S.playing) v.play(); else v.pause(); } catch (e) {} }
    } else if (S.playing) { ytCmd('playVideo'); } else { ytCmd('pauseVideo'); }
    paint();
  }

  function setVol(v) {
    /* v757 — 노래방 반주가 도는 중의 음량 버튼은 반주 볼륨(krVol)을 조절한다 */
    if (S.karaoke && S.karaokePlaying) { setKaraokeVol(v); toast('반주 음량 ' + S.krVol + '%'); return; }
    S.vol = Math.max(0, Math.min(100, Math.round(v)));
    if (S.vol > 0 && S.muted) S.muted = 0;
    try { localStorage.setItem(VOL_KEY, String(S.vol)); } catch (e) {}
    try { localStorage.setItem(MUTE_KEY, S.muted ? '1' : '0'); } catch (e2) {}
    applyApi();
    paint();
    toast(S.vol === 0 ? '음량 0%' : '음량 ' + S.vol + '%');
  }
  function toggleMute() {
    S.muted = S.muted ? 0 : 1;
    try { localStorage.setItem(MUTE_KEY, S.muted ? '1' : '0'); } catch (e) {}
    applyApi();
    paint();
    var uv = (S.karaoke && S.karaokePlaying) ? S.krVol : S.vol;
    toast(S.muted ? '소리를 껐습니다 — 음소거' : '소리를 켰습니다 — 음량 ' + uv + '%');
  }
  function toggleFull() {
    var stage = $('rkyo-stage');
    if (!stage) return;
    if (document.fullscreenElement) { exitFull(); return; }
    try {
      if (stage.requestFullscreen) {
        var p = stage.requestFullscreen();
        if (p && p.catch) p.catch(function () { S.full = 1; stage.classList.add('rkyo-fs'); paint(); });
        return;
      }
    } catch (e) {}
    S.full = S.full ? 0 : 1;
    stage.classList.toggle('rkyo-fs', !!S.full);
    paint();
  }
  function exitFull() {
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) {}
    S.full = 0;
    var stage = $('rkyo-stage'); if (stage) stage.classList.remove('rkyo-fs');
    paint();
  }

  /* ── 검색(Worker /api/yt-search) ─────────────────────────────────────── */
  /* v760 — 노래방 검색 결과 순서: 앱 안 재생이 막히는 채널(TJ노래방·금영 등)은 뒤로 미루고,
     여기MR·은성반주기·트로트MR 같이 반주(MR)를 바로 틀 수 있는 결과를 앞에 둔다. */
  var KARA_BLOCK_CH = /(TJ\s*노래방|태진|금영|KY\s*노래방|KY\s*Karaoke|금영노래방)/i;
  var KARA_GOOD_CH = /(여기\s*MR|은성\s*반주기|트로트\s*MR|MR\s*tv|Karaoke|노래방\s*MR|반주기)/i;
  function karaokeRank(items) {
    if (!items || !items.length) return items;
    var scored = items.map(function (it, i) {
      var ch = String((it && (it.ch || it.channel)) || '');
      var tt = String((it && it.title) || '');
      var s = 0;
      if (KARA_BLOCK_CH.test(ch)) s -= 100;                 /* 임베드 금지로 알려진 채널 — 맨 뒤로 */
      if (KARA_GOOD_CH.test(ch)) s += 30;
      if (/(MR|반주|노래방|Karaoke|가사)/i.test(tt)) s += 20;
      if (/(여자키|남자키|원키|악보)/i.test(tt)) s += 8;
      if (/(피아노|클래식|piano)/i.test(tt) && !/(MR|반주|노래방)/i.test(tt)) s -= 12;  /* 반주 아닌 연주곡 뒤로 */
      return { it: it, s: s, i: i };
    });
    scored.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
    return scored.map(function (o) { return o.it; });
  }
  function search(q, cb) {
    q = String(q || '').trim();
    if (!q) { cb([]); return; }
    try {
      fetch(AI + '/api/yt-search?q=' + encodeURIComponent(q) + '&n=10', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { cb((j && Array.isArray(j.items)) ? j.items : []); })
        ['catch'](function () { cb([]); });
    } catch (e) { cb([]); }
  }
  function runSearch() {
    var q = String(($('rkyo-q') || {}).value || '').trim();
    if (!q) { toast('찾을 말을 적어 주세요.'); return false; }
    hideTap();
    S.tab = 'search';
    S.q = q;
    var tabs = $('rkyo-tabs');
    if (tabs) [].slice.call(tabs.querySelectorAll('button[data-tab]')).forEach(function (b) { b.classList.remove('on'); });
    S.items = [];
    if (S.karaoke) {
      /* 노래방 — 곡을 찾는 동안은 무대를 대기로 돌리고 이전 반주 소리도 바로 끊는다 */
      hideTap();
      S.karaokePlaying = 0;
      S.karaokeMsg = '곡을 찾고 있어요…';
      S.playing = 0;
      clearWatch(); clearNoStart();
      try { ytCmd('pauseVideo'); } catch (eKP) {}
      try { ytCmd('mute'); } catch (eKM) {}
      S.now = '레키 노래방 — “' + q + '” 찾는 중…';
      S.nowCh = '레키 노래방';
      paint();
    }
    paintGeneral(q, '찾는 중…');
    search(q, function (items) {
      if (!S.open) return;                       /* 닫힌 화면에 늦게 온 응답은 버린다 */
      if (S.tab !== 'search' || S.q !== q) return;  /* 그새 다른 곡을 검색했으면 옛 결과로 덮지 않는다 */
      if (S.karaoke) items = karaokeRank(items);   /* 노래방 — 막힌 채널 뒤로, 반주(MR) 앞으로 */
      S.items = items;
      paintGeneral(q);
      if (items.length) playAt(0);
      else if (S.karaoke) karaokeNoPlay('검색 결과가 없어요 — 다른 곡 제목으로 검색해 보세요.');
      else localFallback();
    });
    return true;
  }

  /* ── 공식 채널 업로드 새로 고침(RSS 대신 Worker 검색에서 우리 채널만 골라 합친다) */
  function refreshOfficial() {
    try {
      fetch(AI + '/api/yt-search?q=' + encodeURIComponent('렉카연대 레키') + '&n=10', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var items = (j && Array.isArray(j.items)) ? j.items : [];
          var mine = items.filter(function (it) {
            var ch = String(it.ch || it.channel || '');
            return it && it.id && /렉카\s*연대/.test(ch) && /전국네트워크|레키|렉카연대/.test(ch);
          });
          if (!mine.length) return;
          var seen = {}, out = [];
          mine.concat(S.official).forEach(function (it) {
            if (!it || !it.id || seen[it.id]) return;
            seen[it.id] = 1;
            out.push({ id: it.id, title: it.title || '', ch: it.ch || it.channel || CHNAME, thumb: it.thumb || '' });
          });
          S.official = out.slice(0, 12);
          if (S.tab === 'official') markCards();
        })['catch'](function () {});
    } catch (e) {}
  }

  /* ── 반응(도움돼요·최고·공유) — 이 기기에 기억 ───────────────────────── */
  function loadRx() {
    var r = lsGet(RX_KEY, null);
    if (!r || typeof r !== 'object') r = { help: 12, best: 7, share: 3, mine: {} };
    if (!r.mine) r.mine = {};
    return r;
  }
  function saveRx(r) { lsSet(RX_KEY, r); }
  function pressRx(k) {
    var r = loadRx();
    if (k === 'share') {
      var id = (curList()[S.ix] || {}).id;
      var url = id ? ('https://youtu.be/' + id) : CHURL;
      var ok = false;
      try {
        if (navigator.share) { navigator.share({ title: '렉카연대 공식 유튜브 — ' + (S.now || CHNAME), text: S.now || '', url: url }); ok = true; }
      } catch (e) {}
      if (!ok) {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
        } catch (e2) {}
        toast('주소를 복사했습니다 — ' + url);
      }
      r.share = (r.share || 0) + 1;
      r.mine.share = 1;
      saveRx(r);
      refreshRxBtns();
      return;
    }
    if (r.mine[k]) { toast(k === 'help' ? '이미 도움돼요를 누르셨습니다.' : '이미 최고를 누르셨습니다.'); return; }
    r.mine[k] = 1;
    r[k] = (r[k] || 0) + 1;
    saveRx(r);
    refreshRxBtns();
    toast(k === 'help' ? '도움돼요 — 고맙습니다!' : '최고 — 고맙습니다!');
  }
  function refreshRxBtns() {
    var r = loadRx();
    var body = $('rkyo-body');
    if (!body) return;
    [].slice.call(body.querySelectorAll('[data-rx]')).forEach(function (b) {
      var k = b.getAttribute('data-rx');
      var n = b.querySelector('[data-rx-n]');
      if (n) n.textContent = String(r[k] || 0);
      if (k !== 'share') {
        b.classList.toggle('on', !!r.mine[k]);
        b.setAttribute('aria-pressed', r.mine[k] ? 'true' : 'false');
      } else if (r.mine.share) { b.classList.add('on'); }
    });
  }

  /* ── 긴급 사고제보 — 기존 사고제보 창 직통 ──────────────────────────── */
  function openReport() {
    var ok = false;
    /* 제보 창이 위로 오도록 영상은 잠시 멈추고 화면을 아래층으로 내린다 */
    try { if (!S.usingLocal) ytCmd('pauseVideo'); else { var v0 = $('rkyo-loc'); if (v0) v0.pause(); } } catch (e0) {}
    S.playing = 0;
    paint();
    var root = $('rkyo');
    if (root) root.classList.add('rkyo-under');
    try { if (window.rkReportOpen) { window.rkReportOpen(); ok = true; } } catch (e) {}
    if (!ok) {
      if (root) root.classList.remove('rkyo-under');
      toast('사고제보 창을 열지 못했습니다 — [전체 메뉴]의 실시간 사고제보를 눌러 주세요.');
      return;
    }
    watchReport();
  }
  /* 제보·비상콜 창을 닫으면 영상을 다시 이어서 */
  function watchReport() {
    if (window.__rkyoRptWatch) return;
    window.__rkyoRptWatch = 1;
    var seen = 0, t0 = Date.now();
    var tick = setInterval(function () {
      var sheet = $('rkr-sheet'), sos = $('rkr-sos');
      var on = (sheet && !sheet.hidden) || (sos && !sos.hidden);
      if (on) { seen = 1; return; }
      if (!seen && Date.now() - t0 < 2500) return;   /* 아직 제보 창이 뜨는 중 */
      if (!S.open) { clearInterval(tick); window.__rkyoRptWatch = 0; return; }
      var root = $('rkyo');
      if (!root || !root.classList.contains('rkyo-under')) { clearInterval(tick); window.__rkyoRptWatch = 0; return; }
      root.classList.remove('rkyo-under');
      S.playing = 1;
      if (!S.usingLocal) ytCmd('playVideo'); else { var v = $('rkyo-loc'); if (v) { try { v.play(); } catch (e2) {} } }
      paint();
      clearInterval(tick);
      window.__rkyoRptWatch = 0;
    }, 700);
  }

  /* ── 한 줄 댓글 — 로컬 캐시 + Worker KV(0.3초 유해·스팸 차단) ─────────── */
  function cmHtml(items) {
    if (!items || !items.length) return '<div class="rkyo-cm-empty">첫 댓글을 남겨 보세요 — 로그인 없이 한 줄이면 됩니다.</div>';
    return items.slice(-30).map(function (c) {
      return '<div class="rkyo-cm-i"><b>' + esc(c.n || '렉카연대 팬') + '</b><span>' + esc(c.t || '') + '</span><em>' + esc(c.at || '') + '</em></div>';
    }).join('');
  }
  function paintCm() {
    var l = $('rkyo-cm-list'), n = $('rkyo-cm-n');
    if (n) n.textContent = String(S.cm.length);
    if (l) { l.innerHTML = cmHtml(S.cm); l.scrollTop = l.scrollHeight; }
  }
  function loadLocalCm() {
    var a = lsGet(CM_KEY, []);
    if (Array.isArray(a)) S.cm = a.slice(-40);
  }
  function saveLocalCm() { lsSet(CM_KEY, S.cm.slice(-40)); }

  function loadCm() {
    loadLocalCm();
    paintCm();
    try {
      fetch(RK + '/api/report/comment?id=' + encodeURIComponent(CM_ID) + '&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !Array.isArray(j.items) || !j.items.length) return;
          S.cm = j.items.slice(-40);
          saveLocalCm();
          if (S.tab === 'official') paintCm();
        })['catch'](function () {});
    } catch (e) {}
  }

  /* 클라이언트 1차 필터 — 0.3초 안에 «등록 전»에 막는다(서버도 같은 필터 + OpenAI Moderation) */
  var BAD_WORDS = /(씨\s*[발바빨벌팔]|시\s*[발바빨]|ㅅ\s*ㅂ|좆|병\s*신|지\s*랄|개\s*새\s*끼|개\s*자\s*식|미\s*친\s*놈|닥\s*쳐|꺼\s*져|창\s*녀|걸\s*레|야\s*동|섹\s*스|포\s*르\s*노|바\s*카\s*라|카\s*지\s*노|토\s*토|도\s*박|먹\s*튀|대\s*출\s*광\s*고|리\s*딩|성\s*인\s*사\s*이\s*트)/i;
  var SPAM_PAT = /(https?:\/\/|www\.|\.com|\.net|\.kr|\.xyz|텔레\s*그램|카\s*톡\s*오\s*픈|오\s*픈\s*채\s*팅|0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4})/i;
  function commentBad(t) {
    var x = String(t || '');
    if (BAD_WORDS.test(x)) return '욕설·비방';
    if (SPAM_PAT.test(x)) return '광고·스팸(링크·전화번호)';
    if (/(.)\1{9,}/.test(x)) return '같은 글자 도배';
    if (x.replace(/\s/g, '').length < 2) return '너무 짧은 글';
    return '';
  }

  function sendComment() {
    var inp = $('rkyo-cm-in-t');
    var t = String((inp || {}).value || '').trim();
    if (!t) { toast('한 줄 댓글을 적어 주세요.'); return false; }
    var why = commentBad(t);
    if (why) {
      toast('자동 차단되었습니다 — ' + why + '. 다른 말로 남겨 주세요.');
      return false;
    }
    var ent = { n: '손님', t: t, at: nowStamp() };
    S.cm = S.cm.concat([ent]).slice(-40);
    saveLocalCm();
    paintCm();
    if (inp) inp.value = '';
    try {
      fetch(RK + '/api/report/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: CM_ID, name: '손님', text: t })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) { toast('댓글을 올렸습니다.'); loadCm(); return; }
          if (j && j.blocked) {
            /* 서버(0.3초 유해성 검사)가 막으면 방금 넣은 것을 지운다 */
            S.cm = S.cm.filter(function (c) { return c !== ent; });
            saveLocalCm();
            paintCm();
            toast('유해·광고 댓글로 자동 차단되었습니다.');
            return;
          }
          toast('댓글을 서버에 올리지 못해 이 기기에만 남겼습니다.');
        })['catch'](function () { toast('이 기기에 남겼습니다 — 연결되면 함께 올라갑니다.'); });
    } catch (e) { toast('이 기기에 남겼습니다.'); }
    return true;
  }

  function nowStamp() {
    try {
      var d = new Date();
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }

  /* ── 음성 댓글 ──────────────────────────────────────────────────────── */
  /* ── 마이크 공통 — 대문 레키 음성(실시간 STT)이 마이크를 잡고 있으면 먼저 놓게 한다 ── */
  function releaseVoice() {
    var did = false;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e0) {}
    try {
      var vs = document.getElementById('rk-vs');
      var busy = !!(window.rkRtActive || window.rkHfOn || (vs && !vs.hidden));
      if (busy && typeof window.rkVsEnd === 'function') { window.rkVsEnd(); did = true; }
    } catch (e1) {}
    return did;
  }
  function srErrorText(code) {
    var c = String(code || '');
    if (c === 'not-allowed' || c === 'service-not-allowed') return '마이크 권한이 꺼져 있습니다 — 주소창 옆 자물쇠에서 마이크를 허용해 주세요.';
    if (c === 'audio-capture') return '마이크를 찾지 못했습니다 — 다른 앱이 쓰고 있지 않은지 확인해 주세요.';
    if (c === 'no-speech') return '소리가 들리지 않았습니다 — 다시 눌러 말씀해 주세요.';
    if (c === 'network') return '음성 인식 서버에 연결하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.';
    if (c === 'aborted') return '';
    return '음성을 듣지 못했습니다 — 다시 눌러 주세요.';
  }
  /* 음성 인식 시작 — handlers: start/result/error/end/unsupported */
  function startSR(handlers) {
    handlers = handlers || {};
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { if (handlers.unsupported) handlers.unsupported(); return null; }
    var freed = releaseVoice();          /* 레키 음성·낭독이 마이크/소리를 잡고 있으면 먼저 정리 */
    if (freed) toast('레키 음성 대화를 잠시 멈추고 마이크를 열었습니다.');
    var r = new SR();
    r.lang = 'ko-KR';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    var got = '', done = false, killT = 0;
    function finish(t) {
      if (done) return;
      done = true;
      if (killT) clearTimeout(killT);
      if (handlers.end) handlers.end(String(t == null ? got : t).trim());
    }
    /* 음성 서비스가 응답하지 않으면 버튼이 「듣고 있어요」에멈춰 있지 않게 12초 뒤 스스로 정리 */
    killT = setTimeout(function () {
      try { r.stop(); } catch (e0) {}
      setTimeout(function () { finish(got); }, 700);
    }, 12000);
    r.onstart = function () { if (handlers.start) handlers.start(); };
    r.onresult = function (ev) {
      var txt = '';
      try {
        for (var i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      } catch (e) { txt = got; }
      got = txt;
      if (handlers.result) handlers.result(String(txt || '').trim());
    };
    r.onerror = function (ev) {
      if (handlers.error) handlers.error(String((ev && ev.error) || ''));
      setTimeout(function () { finish(got); }, 220);
    };
    r.onend = function () { finish(got); };
    try { r.start(); } catch (e) { if (handlers.error) handlers.error('start_failed'); return null; }
    return r;
  }
  function paintRec(on) {
    var mb = $('rkyo-mic');
    if (mb) { mb.classList.toggle('rec', !!on); mb.classList.toggle('on', !!on); mb.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    var st = $('rkyo-cm-st');
    if (st) st.hidden = !on;
    var inp = $('rkyo-cm-in-t');
    if (inp) inp.setAttribute('placeholder', on ? '듣고 있어요… 말씀하세요' : '한 줄 댓글 입력… (로그인 없이)');
  }

  function micComment() {
    if (S.rec) { try { S.rec.stop(); } catch (e0) {} return true; }
    var inp = $('rkyo-cm-in-t');
    var r = startSR({
      unsupported: function () {
        toast('이 브라우저는 음성 입력을 지원하지 않습니다 — 글로 적어 주세요.');
        if (inp) inp.focus();
      },
      start: function () { paintRec(1); },
      result: function (t) { if (inp) inp.value = t; },
      error: function (code) {
        S.rec = null;
        paintRec(0);
        var msg = srErrorText(code);
        if (msg) toast(msg);
      },
      end: function (t) {
        S.rec = null;
        paintRec(0);
        if (t) {
          if (inp) { inp.value = t; try { inp.focus(); } catch (e) {} }
          toast('말한 내용을 적었습니다 — [등록]을 눌러 주세요.');
        } else {
          toast('못 들었습니다 — [음성]을 다시 눌러 주세요.');
        }
      }
    });
    if (!r) return false;
    S.rec = r;
    paintRec(1);
    try { scrollCmIntoView(); } catch (e) {}
    return true;
  }
  function scrollCmIntoView() {
    var row = document.querySelector('#rkyo-body .rkyo-cm-in');
    if (row) focusInView(row);
  }

  /* ── 열기 / 닫기 ────────────────────────────────────────────────────── */
  function open(opts) {
    opts = opts || {};
    if (!build()) return false;
    var root = $('rkyo');
    if (!root) return false;
    /* 이전에 보던 대문 TV 상태를 기억해 두었다가, 닫을 때 그 자리로 돌려준다 */
    if (!S.open) {
      try {
        var st = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : null;
        S.prevTv = st ? { open: !!st.open, ch: st.ch || 'promo' } : null;
      } catch (e) { S.prevTv = null; }
      /* ① 대문 TV·홍보영상 소리는 그 순간 즉시 정지 + 음소거 */
      try { if (window.rkTVSilence) window.rkTVSilence(); } catch (e2) {}
      S.open = 1;
      root.hidden = false;
      try { document.documentElement.classList.add('rk-yt-on'); } catch (e3) {}
      watchKeyboard();
      vvFit();
      loadLocalCm();
      loadCm();
      /* v769 — 유튜브 채널의 지난 영상을 다시 끌어와 목록에 섞지 않는다(최종본 한 편만) */
    }
    if (opts.karaoke) {
      /* v730b — 노래방 모드로 바로 열기: 홍보·공식 영상을 틀지 않고 대기 무대에서 시작 */
      if (!S.karaoke) {
        S.karaokeSaved = { muted: S.muted, playing: S.playing, vol: S.vol };
        S.karaoke = 1;
        S.karaokePlaying = 0;
        S.karaokeMsg = '';
        S.muted = 1;
        S.playing = 0;
        S.now = '레키 노래방 — 곡을 검색하거나 인기 칩을 눌러 주세요';
        S.nowCh = '레키 노래방';
        try { ytCmd('pauseVideo'); } catch (eK0) {}
        try { ytCmd('mute'); } catch (eK1) {}
        var vK = $('rkyo-loc');
        if (vK) { try { vK.pause(); vK.muted = true; vK.hidden = true; } catch (eK2) {} }
      }
    }
    if (opts.q) {
      var q0 = String(opts.q).trim();
      if (q0) { var qi = $('rkyo-q'); if (qi) qi.value = q0; runSearch(); }
      else if (S.karaoke) { paintOfficial(); }
      else setTab('official', true);
    } else if (opts.tab) {
      setTab(opts.tab === 'official' ? 'official' : opts.tab, true);
    } else if (S.karaoke) {
      /* 노래방 대기 무대 — 목록만 그려 두고 영상은 틀지 않는다(곡을 고를 때만 재생) */
      if (S.tab === 'search' && S.q) { paintGeneral(S.q); }
      else { S.tab = 'official'; paintOfficial(); }
    } else if (S.tab === 'official') {
      /* 닫았다 다시 열어도 보던 영상이 바로 이어지게(플레이어는 닫을 때 지운다) */
      paintOfficial();
      playAt(S.ix >= 0 && S.ix < S.official.length ? S.ix : 0);
    } else if (S.tab === 'search') {
      paintGeneral(S.q);
      if (S.items.length) playAt(S.ix >= 0 && S.ix < S.items.length ? S.ix : 0);
      else if (S.q) runSearch();
    } else {
      setTab(S.tab, true);
    }
    paint();
    return true;
  }

  function close(why) {
    if (!S.open) return false;
    S.open = 0;
    if (S.karaoke) { S.karaoke = 0; S.karaokePlaying = 0; S.karaokeMsg = ''; S.karaokeSaved = null; }
    var root = $('rkyo');
    if (root) {
      root.hidden = true;
      root.classList.remove('rkyo-kb');
      root.style.top = ''; root.style.height = ''; root.style.bottom = '';
    }
    try { document.documentElement.classList.remove('rk-yt-on'); } catch (e) {}
    /* 이 화면의 모든 소리를 끊는다 */
    killFrame();
    var v = $('rkyo-loc');
    if (v) { try { v.pause(); v.muted = true; v.removeAttribute('src'); v.load(); v.hidden = true; } catch (e2) {} }
    clearWatch();
    clearNoStart();
    hideLoad();
    try { if (S.rec) { S.rec.stop(); S.rec = null; } } catch (e3) {}
    if (S.full) exitFull();
    /* 대문으로 돌아간다 — 이전에 TV 를 보고 있었다면 TV 를 닫고 대문 홍보영상으로 */
    try {
      if (S.prevTv && S.prevTv.open && window.rkTV611 && window.rkTV611.close) window.rkTV611.close();
      else {
        var gv = $('gt-vid');
        if (gv) {
          var gnMute = false;
          try { gnMute = !!(window.rk607Muted && window.rk607Muted()); } catch (eM) {}
          try { gv.muted = gnMute; gv.volume = 0.9; var gp = gv.play(); if (gp && gp.catch) gp.catch(function () {}); } catch (e4) {}
        }
      }
    } catch (e5) {}
    S.prevTv = null;
    if (why === 'back') {
      try { if (window.rkGateShow && (($('rk-gate') || {}).hidden)) window.rkGateShow(); } catch (e6) {}
    }
    return true;
  }

  /* ── 음성·메뉴에서 들어오는 손잡이 ──────────────────────────────────── */
  /* ── 사고제보 화면의 「사고 내용」에도 말로 적기 — 같은 마이크 손잡이 ─────
     사장님 제보: 유튜브에서 음성 제보할 때 마이크가 안 열리던 문제 — 제보 창도 같은 길로 잡는다. */
  function injectMemoMic() {
    var memo = document.getElementById('rkr-memo');
    if (!memo || document.getElementById('rkr-mic')) return;
    css();
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rkr-mic';
    b.className = 'rkyo-mic-inline';
    b.setAttribute('aria-label', '사고 내용을 말로 적기 — 음성 인식');
    b.innerHTML = SVG.mic + '<span>말로 제보</span>';
    if (memo.parentNode) memo.parentNode.insertBefore(b, memo.nextSibling);
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (b.__rec) { try { b.__rec.stop(); } catch (e0) {} return; }
      var r = startSR({
        unsupported: function () { toast('이 브라우저는 음성 입력을 지원하지 않습니다 — 글로 적어 주세요.'); },
        start: function () { b.classList.add('rec'); var s = b.querySelector('span'); if (s) s.textContent = '듣고 있어요…'; },
        result: function (t) { if (t) memo.value = t; },
        error: function (code) { var m = srErrorText(code); if (m) toast(m); },
        end: function (t) {
          b.classList.remove('rec'); b.__rec = null;
          var s = b.querySelector('span'); if (s) s.textContent = '말로 제보';
          if (t) {
            memo.value = (memo.value ? memo.value + ' ' : '') + t;
            toast('말한 내용을 사고 내용에 적었습니다 — 확인하고 [제보 올리기]를 눌러 주세요.');
          } else {
            toast('못 들었습니다 — [말로 제보]를 다시 눌러 주세요.');
          }
        }
      });
      if (r) b.__rec = r;
    });
  }
  (function wrapReportOpen() {
    var prev = window.rkReportOpen;
    window.rkReportOpen = function () {
      var ok = false;
      try { ok = prev ? prev.apply(null, arguments) : false; } catch (e) { ok = false; }
      try { injectMemoMic(); } catch (e2) {}
      return ok;
    };
  })();

  window.rkYtOpen = open;
  window.rkYtClose = close;
  window.rkYtIsOpen = function () { return !!S.open; };
  window.rkYtState = function () {
    return {
      open: !!S.open, tab: S.tab, ix: S.ix, n: curList().length, now: S.now,
      ytReady: !!S.ytReady, usingLocal: !!S.usingLocal, muted: !!S.muted, vol: S.vol,
      playing: !!S.playing, full: !!S.full, comments: S.cm.length,
      karaoke: !!S.karaoke, kp: !!S.karaokePlaying, kmsg: S.karaokeMsg || '', krVol: S.krVol,
      needTap: !!S.needTap, lastErr: S.lastErr || '',
      lastCmd: S.lastCmd || '', cmdAt: S.cmdAt || 0, cmdHist: (S.cmdHist || []).slice(-14),
      pstate: S.pstate, ct: S.ct || 0,
      frame: S.frameEl ? String(S.frameEl.getAttribute('src') || '') : ''
    };
  };
  window.rkYt622 = { S: S, open: open, close: close, setTab: setTab, playAt: playAt, search: runSearch, karaokeEnter: karaokeEnter, karaokeLeave: karaokeLeave, setKaraokeVol: setKaraokeVol };
  window.rkYtVvFit = function () { try { vvFit(); } catch (e) {} };   /* v760 — 노래방 검색창 키보드 대응에서 재사용 */

  /* 음성 "유튜브에서 ○○ 틀어줘" — 앱이 이미 부르는 손잡이를 감싼다.
     · 7번 채널 TV 가 열려 있으면 그 동작을 그대로 두고,
     · 그 밖(대문·메뉴·음성)에서는 앱 밖으로 나가지 않고 이 전용 모니터를 연다. */
  var prevYt = window.rkTvOpenYt;
  window.rkTvOpenYt = function (q) {
    var ok = false;
    try { if (typeof prevYt === 'function') ok = !!prevYt(q); } catch (e) { ok = false; }
    if (ok) return true;
    try { return !!open({ q: String(q || '').trim() }); } catch (e2) { return false; }
  };
})();

/* ── assets/wx-gx-v616.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v616 — 레키 날씨 모션 붙이기 (대문 #rk-gate · 음성 대화방 #rk-vs)
     · 비   : 손(앞바퀴)으로 앞유리 빗물 닦기
     · 눈   : 목도리 두르고 손으로 여미기
     · 추위 : 범퍼 입에서 입김 / 더위 : 땀방울 + 손부채질
   · 좌표는 레키 그림·영상 원본 512×380 기준이라 대문(52~64px)과 대화방(285px)이
     같은 비율로 똑같이 움직인다.
   · v614 회색 대각선 와이퍼 막대(.vs-wipe)는 남아 있으면 함께 걷어낸다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var GX_HTML =
      '<svg class="gx-armsvg" viewBox="0 0 512 380" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    +   '<defs><linearGradient id="gxArmG" x1="0" y1="0" x2="1" y2="0">'
    +     '<stop offset="0" stop-color="#0b4a96"/><stop offset=".22" stop-color="#1767c4"/>'
    +     '<stop offset=".5" stop-color="#3f9bee"/><stop offset=".78" stop-color="#1b73cc"/><stop offset="1" stop-color="#0b4a96"/>'
    +   '</linearGradient></defs>'
    +   '<path class="gx-arm-out" d="" fill="none" stroke="#08356c" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>'
    +   '<path class="gx-arm-in" d="" fill="none" stroke="url(#gxArmG)" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>'
    +   '<path class="gx-arm-hi" d="" fill="none" stroke="#bfe3ff" stroke-width="5" stroke-linecap="round" opacity=".38" transform="translate(-2.5,-6)"/>'
    +   '<circle class="gx-arm-sh" cx="94" cy="192" r="17" fill="#1767c4" stroke="#08356c" stroke-width="3" stroke-opacity=".6"/>'
    + '</svg>'
    + '<span class="gx-paw" aria-hidden="true"></span>'
    + '<span class="gx-flick" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="gx-scarf" aria-hidden="true"><i class="sc"></i><i class="kn"></i><i class="tk"></i><i class="tk b"></i></span>'
    + '<span class="gx-paw2" aria-hidden="true"></span>'
    + '<span class="gx-breath" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="gx-sweat" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="gx-fan" aria-hidden="true"><i></i><b></b></span>';

  /* 레키 상자에 날씨 모션 층을 한 번만 만든다 */
  function mount(box, cls) {
    if (!box) return null;
    var gx = box.querySelector(':scope > .rk-gx') || box.querySelector('.rk-gx[data-rkgx]');
    if (gx) return gx;
    gx = document.createElement('span');
    gx.className = 'rk-gx ' + (cls || '');
    gx.setAttribute('data-rkgx', '1');
    gx.setAttribute('aria-hidden', 'true');
    gx.innerHTML = GX_HTML;
    /* 레키 그림/영상 위, 눈·입 덧칠보다는 위에 오도록 맨 끝에 붙인다 */
    box.appendChild(gx);
    return gx;
  }

  /* v614 회색 와이퍼 막대·옛 날씨 소품이 남아 있으면 걷어낸다 */
  function sweepLegacy(root) {
    if (!root) return;
    ['.vs-wipe', '.vs-scarf-tie', '.vs-breath', '.vs-sweat', '.vs-fan'].forEach(function (sel) {
      var old = root.querySelectorAll(sel);
      for (var i = 0; i < old.length; i++) {
        try { old[i].parentNode.removeChild(old[i]); } catch (e) {}
      }
    });
  }

  /* ── 대화방(#rk-vs) ─────────────────────────────────────────────────────── */
  function mountVs() {
    var vs = document.getElementById('rk-vs');
    if (!vs) return;
    var hero = vs.querySelector('.vs-hero');
    if (!hero) return;
    sweepLegacy(hero);
    /* 눈·입·손이 그려진 상자(#vs-face)가 레키 그림과 정확히 같은 상자다.
       3D 영상(.vs-hero-3d)도 이 상자 안에 inset:0 으로 들어간다. */
    var box = vs.querySelector('#vs-face') || hero.querySelector('.vs-hero-in') || hero;
    mount(box, 'rk-gx-vs');
  }

  /* ── 대문(#rk-gate) ──────────────────────────────────────────────────────── */
  function mountGate() {
    var gate = document.getElementById('rk-gate');
    if (!gate) return;
    var box = gate.querySelector('.gt-rk-box');
    if (!box) return;
    mount(box, 'rk-gx-gate');
  }

  function mountAll() {
    try { mountVs(); } catch (e1) {}
    try { mountGate(); } catch (e2) {}
  }

  /* ── 추위(≤5℃) / 더위(≥28℃) — 화면에 보이는 기온 글자를 읽어 켠다 ───────── */
  function tempNow() {
    var els = ['gt-wx', 'wx-chip', 'rk-wxchip'], i, t;
    for (i = 0; i < els.length; i++) {
      var e = document.getElementById(els[i]);
      if (e && !e.hidden && e.textContent) {
        var m = String(e.textContent).match(/(-?\d{1,2})\s*℃/);
        if (m) { var n = parseInt(m[1], 10); if (isFinite(n)) return n; }
      }
    }
    try {
      t = String(document.body.innerText || '').match(/(-?\d{1,2})\s*℃/);
      if (t) { var k = parseInt(t[1], 10); if (isFinite(k)) return k; }
    } catch (e) {}
    return null;
  }

  function paintTemp() {
    var n = tempNow();
    var cold = (n !== null && n <= 5) ? '1' : '0';
    var hot = (n !== null && n >= 28) ? '1' : '0';
    ['rk-vs', 'rk-gate'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (el.getAttribute('data-cold') !== cold) el.setAttribute('data-cold', cold);
      if (el.getAttribute('data-hot') !== hot) el.setAttribute('data-hot', hot);
    });
  }

  /* ══ v620 — 비 올 때 눈 닦는 '팔' ═════════════════════════════════════════
     이전: 앞바퀴 손 그림(잘라 붙인 PNG)만 눈가로 날아다녀 허공에 뜬 손처럼 보였다(사장님 제보).
     이제: 어깨(차체 앞휀더 · 원본 512×380 기준 94,192)에서 손목까지 파란 팔을 매 프레임 따라 그린다.
     손은 CSS 키프레임이 움직이고, 팔은 그 손의 실제 화면 위치를 읽어 길이·각도를 맞춘다(리플로우 없음). */
  var ARM_SX = 0.184, ARM_SY = 0.505;   /* 어깨 고정점(상자 대비 비율) */
  var ARM_BASE = 0.26;                  /* 팔 요소의 실제 높이(CSS height 26%) — scaleY 로 늘었다 줄었다 */

  function rainOn(el) { return !!(el && el.getAttribute('data-wx') === 'rain'); }

  /* 팔 — 어깨에서 손목까지 '구부러진 한 줄'(SVG 곡선)로 그린다.
     직선 막대는 파이프처럼, 두 마디는 브이(V)처럼 보였다(캡처 확인).
     곡선은 매 프레임 경로만 바꾸므로 레이아웃에 영향이 없다. */
  function armFollow(gx) {
    var paw = gx.querySelector(':scope > .gx-paw');
    var svg = gx.querySelector(':scope > .gx-armsvg');
    if (!paw || !svg) return false;
    var g = gx.getBoundingClientRect();
    if (!g.width || !g.height) return false;
    var p = paw.getBoundingClientRect();
    var op = parseFloat(getComputedStyle(paw).opacity || '0');
    var out = svg.querySelector('.gx-arm-out'), inn = svg.querySelector('.gx-arm-in'), hi = svg.querySelector('.gx-arm-hi');
    if (!(op > 0.01) || !p.width) {
      if (svg.style.opacity !== '0') svg.style.opacity = '0';
      return true;
    }
    /* 화면 좌표 → 512×380 원본 좌표 */
    var ux = 512 / g.width, uy = 380 / g.height;
    var sx = ARM_SX * 512, sy = ARM_SY * 380;
    var tx = (p.left + p.width * 0.70 - g.left) * ux;
    var ty = (p.top + p.height * 0.86 - g.top) * uy;
    var dx = tx - sx, dy = ty - sy;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    /* 팔꿈치를 몸 바깥(왼쪽·위)으로 살짝 부풀린 곡선 */
    var cx = (sx + tx) / 2 - len * 0.08;
    var cy = (sy + ty) / 2 - len * 0.20;
    var d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1)
          + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1);
    if (out.getAttribute('d') !== d) {
      out.setAttribute('d', d); inn.setAttribute('d', d);
      if (hi) hi.setAttribute('d', d);
    }
    svg.style.opacity = String(Math.min(1, op));
    return true;
  }

  var armRaf = 0;
  function armLoop() {
    armRaf = 0;
    var any = false;
    ['rk-vs', 'rk-gate'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.hidden || !rainOn(el)) return;
      var gx = el.querySelector('.rk-gx');
      if (!gx || !gx.offsetParent) return;
      try { if (armFollow(gx)) any = true; } catch (e) {}
    });
    if (any) armRaf = requestAnimationFrame(armLoop);
  }
  function armStart() {
    if (armRaf) return;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch (e0) {}
    armRaf = requestAnimationFrame(armLoop);
  }

  function boot() {
    mountAll();
    paintTemp();
    armStart();
    /* 대문은 스크립트보다 늦게(자바스크립트로) 만들어지고, 대화방 상자도 상태에 따라 다시 그려진다.
       가볍게 몇 번 더 확인하고, 그 뒤로는 날씨·기온이 바뀔 때만 다시 손본다. */
    var tries = 0;
    var t = setInterval(function () {
      mountAll();
      if (++tries > 40) clearInterval(t);
    }, 250);
    setInterval(paintTemp, 4000);

    try {
      var lastAt = 0;
      var obs = new MutationObserver(function () {
        var now = Date.now();
        if (now - lastAt < 400) return;
        lastAt = now;
        mountAll();
        armStart();
      });
      ['rk-vs', 'rk-gate'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) obs.observe(el, { attributes: true, attributeFilter: ['data-wx', 'data-part', 'data-cold', 'data-hot'] });
      });
      var gate = document.getElementById('rk-gate');
      if (gate) obs.observe(gate, { childList: true, subtree: true });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  try {
    window.rkGx = { mount: mountAll, paintTemp: paintTemp, arm: armStart };
  } catch (e) {}
})();

/* ── assets/rk-live-v652.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v650 — 작은 레키 「입체 관절 + 상황 분석 모션」 엔진 (rk-live)

   사장님 지시(2026-12-16): "레키도 입체로 나와서 상황별 모션 분석해서 움직이게해 사람처럼"
                              "작은레키" · "적용해서 먼저 줘"

   ── 무엇이 바뀌나 ─────────────────────────────────────────────────────────
   ① 팔  : 정지 그림에 파란 막대(SVG 곡선)를 덧대던 방식 → **어깨·팔꿈치·손목 3마디 관절**.
           위팔이 어깨를 축으로 돌고, 그 끝 팔꿈치를 축으로 아래팔이, 그 끝 손목을 축으로
           바퀴 손이 돈다(계층 회전 + 2뼈 IK). 각 마디에 원통 광택·관절 구·그림자를 넣어
           납작한 선이 아니라 **둥근 팔**로 보이게 한다.
   ② 몸  : perspective(원근) 안에서 좌우(yaw)·앞뒤(pitch)·기울기(lean)로 살아 움직인다.
           터치·마우스를 따라 고개(차체)가 돌아가고, 그림자도 기울기 반대로 흐른다.
           팔은 몸보다 앞(translateZ +)에 떠서 기울 때 시차가 생긴다(진짜 깊이).
   ③ 상황: 대답·질문 글, 화면 상태(듣기/말하기/생각), 날씨(비·눈·추위·더위), 터치,
           가만히 있는 시간을 실시간으로 보고 스스로 모션을 고른다.
   ④ 대문 환영 바와 음성 대화창이 같은 부품·같은 좌표(그림 원본 512×380)를 쓴다.
   · 추가 API 비용 0원 · 이미지 1장(손 잘라낸 몸) + CSS/JS 만으로 동작.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ART_W = 512, ART_H = 380;
  var BODY = 'assets/rekki-mascot/rekki_hair_official.webp?v=652';     /* 손(앞바퀴)을 떼어 낸 몸 — 팔은 우리가 그린다 */
  var HAND = 'assets/rekki-mascot/rekki_hair_official.webp?v=652';        /* 떼어 낸 앞바퀴 손(그림과 같은 재질) */

  /* ── 관절 치수(그림 원본 512×380 좌표) ──────────────────────────────────
     왼팔 = 화면 앞쪽(가까운) 팔 — 인사·눈닦기·설명을 도맡는다.
     오른팔 = 차체 뒤쪽(먼) 팔 — 차체에 가려 있다가 다급할 때만 크게 든다. */
  /* v740 — 어깨를 그림의 진짜 몸통에 박는다(사장님: "손 따로 발 따로 떨어져 있음").
     왼팔 어깨 = 앞 왼쪽 펜더 옆면(x112,y203) — 차체 실루엣에 반쯤 걸쳐 관절 구가 몸에 박힌다.
     오른팔 어깨 = 짐받이 오른쪽 옆면(x470,y250) — 예전엔 x501(그림 밖 허공)이라 팔이 떠 있었다. */
  var JOINT = {
    l: { x: 112, y: 203, l1: 62, l2: 54, w1: 30, w2: 25, hd: 74, dir: 1, z: 11 },
    r: { x: 470, y: 250, l1: 58, l2: 52, w1: 22, w2: 19, hd: 66, dir: -1, z: -9 }
  };

  /* 손이 팔 길이 밖으로 나가면 관절이 끊겨 손만 둥둥 뜬다(사장님 캡처의 원인).
     목표를 팔이 닿는 원 안으로 당겨 언제나 손목=손 중심이 되게 한다. */
  function reach(side, p) {
    var j = JOINT[side], max = j.l1 + j.l2 - 2.5;
    var dx = p[0] - j.x, dy = p[1] - j.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > max && d > 0.001) { p[0] = j.x + dx / d * max; p[1] = j.y + dy / d * max; }
    return p;
  }

  /* ── 비 올 때 차체에 맺히는 물방울 자리(그림 원본 512×380 기준 %) ─────────
     보닛·앞펜더·운전석 옆·범퍼·앞바퀴 — 곡면을 따라 흐르는 자리만 고른다. */
  var DROP_AT = [
    [27, 52, 9], [34, 56, 7], [41, 50, 10], [48, 55, 7], [55, 49, 9], [62, 55, 7], [69, 59, 6],
    [16, 61, 8], [22, 67, 7], [17, 72, 6],
    [64, 43, 6], [71, 49, 7], [76, 42, 6],
    [25, 57, 6], [52, 60, 6], [28, 76, 7], [35, 80, 6], [44, 58, 5]
  ];

  /* ── 쉬는 자세(그림 원래 자리) ───────────────────────────────────────── */
  var REST = { handL: [58, 116], hwL: 0, handR: [452, 292], hwR: 0, lean: 0, yaw: 0, pitch: 0, lift: 0 };

  var armCss = '';
  function buildArmHTML() {
    return '<div class="rkl-cuff"></div>'
      + '<div class="rkl-j0"><i class="rkl-ua"></i><i class="rkl-elb"></i>'
      +   '<div class="rkl-j1"><i class="rkl-fa"></i>'
      +     '<div class="rkl-j2"><i class="rkl-wrist"></i>'
      +       '<div class="rkl-hand"><img src="' + HAND + '" alt="" decoding="async" draggable="false"></div>'
      +     '</div>'
      +   '</div>'
      + '</div>';
  }

  /* ── 한 곳(대문 or 대화창)에 레키 무대를 세운다 ───────────────────────── */
  function Stage(host, opt) {
    this.host = host;
    this.opt = opt || {};
    this.u = 1;
    this.arms = {};
    this.tilt = null;
    this.lamp = null;
    this.lit = null;
    this.ok = false;
  }

  Stage.prototype.mount = function () {
    var host = this.host;
    if (!host) return false;
    if (this.ok && document.body.contains(this.tilt || host)) { this.resize(); return true; }

    /* 몸 그림 */
    if (this.opt.img) {
      var im = host.querySelector(':scope > img.rkl-img');
      if (!im) {
        im = document.createElement('img');
        im.className = 'rkl-img';
        im.src = BODY;
        im.alt = '';
        im.decoding = 'async';
        host.appendChild(im);
      }
    }

    /* 기울어지는 묶음 — 대화창은 눈·입이 이미 #vs-face 안에 있으므로 #vs-face 자체가 기운다 */
    this.tilt = this.opt.tiltEl || host;
    if (this.opt.wrap) {
      var w = host.querySelector(':scope > .rkl-gt');
      if (!w) {
        w = document.createElement('div');
        w.className = 'rkl-gt';
        /* 몸 그림을 묶음 안으로 옮긴다 */
        var im2 = host.querySelector(':scope > img.rkl-img');
        if (im2) w.appendChild(im2);
        host.appendChild(w);
      }
      this.tilt = w;
    }

    var arms = this.tilt.querySelector(':scope > .rkl-arms');
    if (!arms) {
      arms = document.createElement('div');
      arms.className = 'rkl-arms';
      arms.setAttribute('aria-hidden', 'true');
      this.tilt.appendChild(arms);
    }
    this.armsBox = arms;

    /* 두 팔 */
    ;['l', 'r'].forEach(function (side) {
      var j = JOINT[side];
      var root = arms.querySelector(':scope > .rkl-arm.' + side);
      if (!root) {
        root = document.createElement('div');
        root.className = 'rkl-arm ' + side;
        root.innerHTML = buildArmHTML();
        arms.appendChild(root);
      }
      root.style.left = (j.x / ART_W * 100) + '%';
      root.style.top = (j.y / ART_H * 100) + '%';
      root.style.setProperty('--l1', j.l1);
      root.style.setProperty('--l2', j.l2);
      root.style.setProperty('--w1', j.w1);
      root.style.setProperty('--w2', j.w2);
      root.style.setProperty('--hd', j.hd);
      root.style.transform = 'translateZ(' + j.z + 'px)';
      this.arms[side] = {
        root: root,
        j0: root.querySelector('.rkl-j0'),
        j1: root.querySelector('.rkl-j1'),
        j2: root.querySelector('.rkl-j2'),
        hand: root.querySelector('.rkl-hand'),
        a1: null, a2: null, a3: null, hw: null
      };
    }, this);

    /* 경광등·전조등 */
    if (!this.lamp) {
      this.lamp = document.createElement('span');
      this.lamp.className = 'rkl-lamp';
      this.lamp.setAttribute('aria-hidden', 'true');
      this.tilt.appendChild(this.lamp);
    }
    if (!this.lit) {
      this.lit = document.createElement('span');
      this.lit.className = 'rkl-lit';
      this.lit.setAttribute('aria-hidden', 'true');
      this.tilt.appendChild(this.lit);
    }
    /* v740 — 고개를 돌리면 돌아간 쪽이 그늘진다(납작한 그림에 입체 면을 만들어 준다) */
    if (!this.shade) {
      this.shade = this.tilt.querySelector(':scope > .rkl-shade');
      if (!this.shade) {
        this.shade = document.createElement('span');
        this.shade.className = 'rkl-shade';
        this.shade.setAttribute('aria-hidden', 'true');
        this.tilt.appendChild(this.shade);
      }
    }

    /* 비 물방울 레이어 */
    if (!this.drops) {
      var dl = this.tilt.querySelector(':scope > .rkl-drops');
      if (!dl) {
        dl = document.createElement('div');
        dl.className = 'rkl-drops';
        dl.setAttribute('aria-hidden', 'true');
        DROP_AT.forEach(function (d, i) {
          var e = document.createElement('i');
          e.className = 'rkd';
          e.style.setProperty('--x', d[0] + '%');
          e.style.setProperty('--y', d[1] + '%');
          e.style.setProperty('--s', d[2]);
          e.style.setProperty('--d', (i * 0.34).toFixed(2) + 's');
          e.style.setProperty('--t', (5.4 + (i % 6) * 0.85).toFixed(2) + 's');
          dl.appendChild(e);
        });
        this.tilt.appendChild(dl);
      }
      this.drops = dl;
    }

    this.ok = true;
    this.resize();
    if (E.stages.indexOf(this) < 0) E.stages.push(this);
    return true;
  };

  Stage.prototype.resize = function () {
    var w = (this.tilt && this.tilt.clientWidth) || (this.host && this.host.clientWidth) || 0;
    if (!w) return false;
    this.u = w / ART_W;
    /* 아주 작은 대문(56~64px)에서는 팔이 머리카락처럼 가늘어진다 — 그 크기에서도 보이게 살을 붙인다 */
    this.tw = w < 140 ? 1.7 : (w < 200 ? 1.25 : 1);
    /* 손(바퀴)도 함께 키운다 — 대문 크기에서 바퀴가 작아 팔 끝이 막힌 관처럼 보이던 것 */
    this.hs = w < 140 ? 1.5 : (w < 200 ? 1.22 : (w < 280 ? 1.08 : 1));
    for (var s in this.arms) if (this.arms.hasOwnProperty(s)) {
      this.arms[s].root.style.setProperty('--u', this.u.toFixed(4) + 'px');
      this.arms[s].root.style.setProperty('--tw', this.tw);
      this.arms[s].root.style.setProperty('--hs', this.hs);
    }
    /* 아주 작은 무대에서는 먼팔을 접어 잡음이 안 보이게 */
    if (this.arms.r) this.arms.r.root.setAttribute('data-off', w < 96 ? '1' : '0');
    /* 물방울 크기 — 무대가 작으면 함께 작아진다 */
    if (this.drops) {
      var kids = this.drops.children;
      for (var q = 0; q < kids.length && q < DROP_AT.length; q++) {
        kids[q].style.setProperty('--s', (DROP_AT[q][2] * this.u * 1.7).toFixed(2));
      }
    }
    /* 원근 거리도 무대 크기에 맞춘다(작게 그려질수록 가까이서 본 느낌) */
    var pe = this.tilt.parentElement;
    if (pe) {
      var pv = Math.max(300, Math.round(w * 2.2)) + 'px';
      if (pe.style.perspective !== pv) pe.style.perspective = pv;
    }
    return true;
  };

  /* ── 2뼈 IK — 어깨·팔꿈치 좌표로 두 마디 각도를 푼다 ──────────────────── */
  function ik(sx, sy, tx, ty, l1, l2, dir) {
    var dx = tx - sx, dy = ty - sy;
    var d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var max = l1 + l2 - 0.6, min = Math.abs(l1 - l2) + 0.6;
    var dc = Math.max(min, Math.min(max, d));
    var base = Math.atan2(dy, dx);
    var ca = (l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc);
    ca = Math.max(-1, Math.min(1, ca));
    var A = Math.acos(ca);
    var a1 = base - dir * A;
    var ex = sx + l1 * Math.cos(a1), ey = sy + l1 * Math.sin(a1);
    var a2 = Math.atan2(ty - ey, tx - ex) - a1;
    return { a1: a1 * 180 / Math.PI, a2: a2 * 180 / Math.PI, reach: d > max, ex: ex, ey: ey };
  }

  /* ── 상황별 동작 사전 ─────────────────────────────────────────────────────
     t = 동작이 시작된 뒤 흐른 초, p = 0~1 진행률. 돌려주는 값만 자세에 덮어쓴다. */
  function ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  /* 0 → 1 → 유지 → 0 (올라갔다 내려오는 한 번의 몸짓) */
  function bump(p, up, hold, down) {
    if (p < up) return ease(p / up);
    if (p < 1 - down) return 1;
    return 1 - ease((p - (1 - down)) / down);
  }
  function path(pt, keys) {  /* keys = [[x1,y1],[x2,y2],...] 균등 이동 */
    var n = keys.length - 1, f = Math.min(.9999, Math.max(0, pt)) * n, i = Math.floor(f), k = ease(f - i);
    return [lerp(keys[i][0], keys[i + 1][0], k), lerp(keys[i][1], keys[i + 1][1], k)];
  }

  var GEST = {
    /* 기본 — 숨쉬기·둘러보기는 엔진이 계속 얹는다 */
    rest: function () { return {}; },

    /* 인사 — 손 흔들기(팔꿈치가 자연스럽게 접혔다 펴진다) */
    wave: function (t) {
      var w = Math.sin(t * 8.6);
      return { handL: [44 + w * 3.5, 92 + Math.abs(w) * 4], hwL: -14 + w * 24, lean: -2.2, yaw: -4 };
    },

    /* 사고·긴급 — 양팔 번쩍 + 경광등 붉게 + 몸 떨림 */
    alert: function (t) {
      var s = Math.sin(t * 15), q = Math.sin(t * 21);
      return {
        handL: [40 + s * 6, 78 + q * 6], hwL: -34 + s * 12,
        handR: [512 + s * 4, 184 - q * 6], hwR: 26 - s * 12,
        lean: s * 2.6, pitch: -3.2 + q * 1.2, yaw: s * 4.5, pop: 1.045,
        lamp: 1, lampRed: 1, lit: .5
      };
    },

    /* 요금·견적·설명 — 고개 끄덕 + 손짓으로 조목조목 */
    explain: function (t) {
      var cyc = (t % 3.8) / 3.8;
      var h = path(cyc, [[92, 172], [62, 126], [86, 188], [74, 152], [92, 172]]);
      return {
        handL: h, hwL: -18 + Math.sin(t * 3.1) * 26,
        pitch: Math.sin(t * 5.2) * 2.4, lean: -1.4, yaw: -2.5
      };
    },

    /* 비 — 팔을 들어 눈을 동그랗게 닦는다(어깨→팔꿈치→손목이 다 꺾인다) */
    wipe: function (t) {
      var a = t * Math.PI * 2 * 1.15;
      var cx = 208, cy = 128, r = 15;
      var h = [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82];
      return { handL: h, hwL: Math.cos(a) * 40, lean: 1.4, yaw: lerp(-3, 4, .5 + .5 * Math.sin(a)), pitch: 1.2 };
    },

    /* 눈 — 목도리를 손으로 여민다(두 번 당겨 올리기) */
    scarf: function (t) {
      var k = Math.max(0, Math.sin(t * 4.4));
      return { handL: [148 - k * 6, 204 - k * 12], hwL: -22 + k * 18, lean: 2.6, pitch: 2.2 };
    },

    /* 추위 — 입김: 손을 입 앞에 모으고 몸을 웅크린다 */
    breath: function (t) {
      var k = .5 + .5 * Math.sin(t * 2.2);
      return { handL: [210 - k * 6, 226 - k * 4], hwL: 24, lean: 3.2 + k, pitch: 2.6, lift: 1.2 };
    },

    /* v690 — 회의 모드 «쉿~»: 손을 입 앞에 대고 조용히 하라는 제스처 */
    shh: function (t) {
      var k = .5 + .5 * Math.sin(t * 3.4);
      return { handL: [198 + k * 4, 232 - k * 5], hwL: 18 + k * 10, lean: 2.2, pitch: 1.2, yaw: -2.4, lift: 0.6 };
    },

    /* 폭염·한여름 — 오픈카 변신(지붕 열림·선글라스·해변 바람)에 맞춰 달리듯 씩씩하게 달린다
       (v677 — 부채질 모션은 차에 어울리지 않는다는 사장님 지시 #103447 로 삭제) */
    heat_open: function (t) {
      var s = Math.sin(t * 11.0), q = Math.sin(t * 22.0);
      return {
        lean: -4 + s * 1.4, pitch: 2.4 + q * 1.4, lift: -Math.abs(s) * 3.4,
        yaw: Math.sin(t * 2.6) * 6, handL: [70 + s * 7, 146 - Math.abs(s) * 5], hwL: s * 22, lamp: .26, lit: .2
      };
    },

    /* 달리기 — 앞으로 살짝 기울고 바퀴처럼 빠르게 바운스(해변·출동 달리기) */
    run: function (t) {
      var s = Math.sin(t * 13.0), q = Math.sin(t * 26.0);
      return {
        lean: -5.5 + s * 2.2, pitch: 3.6 + q * 1.8, lift: -Math.abs(s) * 4.4,
        handL: [74 + s * 12, 150 - Math.abs(s) * 9], hwL: s * 28, yaw: Math.sin(t * 3.1) * 5, lamp: .24, lit: .16
      };
    },

    /* 완료·좋아요 — 바퀴 손을 번쩍 들어 엄지(휠) 척 */
    thumbs: function (t) {
      var b = Math.max(0, Math.sin(t * 5.4));
      return { handL: [120 - b * 8, 152 - b * 10], hwL: -40 + b * 8, lean: -3, yaw: -3, lift: -b * 2 };
    },

    /* 생각 중 — 턱(앞범퍼)에 손을 대고 천천히 끄덕 */
    think: function (t) {
      return { handL: [170 + Math.sin(t * 1.6) * 4, 216 + Math.sin(t * 1.6) * 3], hwL: 10, lean: 3.4, pitch: 1.4 + Math.sin(t * 2.1) * 1.4 };
    },

    /* 듣는 중 — 손을 살짝 들고 고개를 기울여 듣는다 */
    listen: function (t) {
      return { handL: [96 + Math.sin(t * 1.1) * 3, 150 + Math.sin(t * 1.7) * 2], hwL: -12, lean: 3, yaw: 5 + Math.sin(t * .9) * 3 };
    },

    /* 강아지처럼 부르르 — 몸통·고개를 좌우로 빠르게 떨며 물방울을 튕겨 낸다 */
    shake: function (t, p) {
      var env = Math.max(0, 1 - p * 1.08);          /* 점점 잦아든다(강아지 털기와 같게) */
      var s = Math.sin(t * Math.PI * 2 * 9.2);
      var q = Math.sin(t * Math.PI * 2 * 18.4);
      return {
        lean: s * 8.5 * env,
        yaw: -s * 5.5 * env,
        pitch: q * 1.8 * env,
        lift: -Math.abs(s) * 2.8 * env,
        handL: [66 + s * 11, 150 - Math.abs(s) * 7], hwL: s * 26,
        lamp: .14, pop: 1.02
      };
    },

    /* 혼자놀기 — 두리번두리번 + 작은 콧노래 손짓 */
    play: function (t) {
      var y = Math.sin(t * 1.3);
      return { handL: [78 + y * 10, 146 + Math.cos(t * 1.7) * 8], hwL: Math.sin(t * 2.4) * 20, yaw: y * 9, lean: -1.6, pitch: Math.cos(t * 1.1) * 1.6 };
    },

    /* 물구나무 — 차체를 통째로 뒤집어 두 손으로 선다(아이들이 좋아하는 장난) */
    handstand: function (t, p) {
      var k = bump(p, .2, .46, .26);
      return { spin: 180 * k, lift: -46 * k, handL: [108, 178], hwL: -26, yaw: 0 };
    },

    /* 물구나무(한 바퀴) — 3D 회전이라 기울기·그림자가 함께 돈다 */
    flip: function (t, p) {
      return { spin: ease(Math.min(1, p * 1.25)) * 360, lift: -8 * Math.sin(Math.PI * Math.min(1, p * 1.25)), handL: [104, 176], hwL: -30 };
    },

    /* ══ v691 — 새 몸짓: 경례 · 일어서 · 앉아 · 덤블링 · 옆으로 굴러 · 토끼 점프 · 손 · 발 · 크레인 들기 · 눈감기 · 찡그림 · 뒤돌아(브레이크) ══ */
    /* 거수경례 — 타이어 팔을 이마 옆으로 딱 붙여 경례 */
    salute: function (t) {
      var k = .5 + .5 * Math.sin(t * 2.6);
      return { handL: [194 + k * 3, 96 - k * 4], hwL: -82 + k * 6, lean: -1.2, pitch: .8, yaw: -1.5, pop: 1.01 };
    },
    /* 일어서 — 차체가 쭉 솟아오르며 바퀴를 펴고 선다 */
    stand: function (t, p) {
      var k = p < .2 ? p / .2 : (p > .86 ? Math.max(0, (1 - p) / .14) : 1);
      var s = Math.sin(t * 5.4) * .5;
      return { lift: -11 * k, pitch: 1.6 * k, pop: 1 + .03 * k + s * .004, lean: -1.6 * k, handL: [70, 140], hwL: -10 * k };
    },
    /* 앉아 — 차체가 바닥 쪽으로 쏙 낮아지며 편히 쉰다 */
    sit: function (t, p) {
      var k = p < .22 ? p / .22 : (p > .85 ? Math.max(0, (1 - p) / .15) : 1);
      var s = Math.sin(t * 1.8) * .5;
      return { lift: 13 * k + s, pitch: 2.4 * k, pop: 1 - .035 * k, lean: 1.8 * k, handL: [64, 136], hwL: 8 * k };
    },
    /* 덤블링(공중제비) — 통! 뛰어올라 공중에서 한 바퀴 휙 돌아 착지 */
    somersault: function (t, p) {
      var k = Math.sin(Math.PI * Math.min(1, p * 1.02));
      var sp = ease(Math.min(1, p * 1.1));
      return { spin: sp * 360, lift: -30 * k, pitch: 3 * k, handL: [96, 160], hwL: -18, yaw: 0, pop: 1 + .03 * k };
    },
    /* 옆으로 굴러 — 바닥에서 옆으로 데굴데굴 굴러 나갔다 돌아온다 */
    sideroll: function (t, p) {
      var k = Math.sin(Math.PI * p);
      return { slide: Math.sin(Math.PI * p) * 92, spin: 720 * p, lift: -4 * Math.abs(Math.sin(Math.PI * p * 3)), pitch: 1.5 * k, handL: [82, 160], hwL: -14, yaw: 6 * k };
    },
    /* 토끼 점프 — 앞뒤 서스펜션을 눌렀다 통·통·통! 세 번 깡총 */
    bunny: function (t, p) {
      var hop = Math.abs(Math.sin(Math.PI * p * 3));
      var squash = Math.cos(Math.PI * p * 6);
      return { lift: -15 * hop, pitch: 1.2 * hop, pop: 1 + .05 * hop - .025 * Math.max(0, -squash), lean: -1.5 * hop, handL: [80, 142 - 12 * hop], hwL: -18 * hop };
    },
    /* 손 — 타이어 팔을 앞으로 쏙 내밀고 크레인(꼬리)을 살랑살랑 */
    hand: function (t) {
      var k = .5 + .5 * Math.sin(t * 5.2);
      return { handL: [118 + k * 6, 176 - k * 8], hwL: -10 + k * 10, lean: -2.2, yaw: -3, pitch: .8 };
    },
    /* 발 — 뒷타이어를 바깥·뒤쪽으로 쭉 내민다 */
    foot: function (t) {
      var k = .5 + .5 * Math.sin(t * 4.6);
      return { lean: -1.2, yaw: 2.5, pitch: -1.2 - k * .8, lift: -1.5 * k, handL: [58, 128], hwL: 0 };
    },
    /* 크레인 올려 — 붐대를 들썩이며 자랑 */
    craneup: function (t) {
      var s = Math.sin(t * 3.1);
      return { lean: -2 + s * .8, pitch: 1.0 + s * .5, yaw: s * 3, handL: [86, 150], hwL: s * 14, lit: .25 };
    },
    /* 눈 감기 — 눈을 감고 살랑살랑 잠 */
    sleep: function (t) {
      var s = Math.sin(t * 1.4);
      return { lean: 2.4, pitch: 2.0 + s * .6, handL: [64, 140], hwL: 4, lift: s * .5 };
    },
    /* 찡그림 — 인상 쓰고 움찔 */
    frown: function (t) {
      var s = Math.sin(t * 9);
      return { lean: 1.2, pitch: -.8, handL: [70 + s * 4, 144], hwL: s * 10 };
    },
    /* 뒤돌아(브레이크) — 고개를 뒤로 돌리고 브레이크등 */
    reverse: function (t) {
      var s = Math.sin(t * 4.2);
      return { yaw: -16 + s * 4, lean: 2.2, pitch: -1.2, handL: [70, 148], hwL: -10 + s * 8 };
    }
  };

  var PRIO = { rest: 0, play: 1, listen: 2, think: 2, explain: 3, thumbs: 3, wave: 4, scarf: 4, breath: 4, shh: 5, run: 5, heat_open: 5, wipe: 5, shake: 6, flip: 6, handstand: 6, salute: 6, stand: 6, sit: 6, somersault: 6, sideroll: 6, bunny: 6, hand: 5, foot: 5, craneup: 4, sleep: 3, frown: 3, reverse: 6, alert: 9 };
  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (eRM) {}

  /* ── 상황 분석 — 글에서 뜻을 읽는다 ───────────────────────────────────── */
  /* 인사말·안내문처럼 늘 떠 있는 글은 상황으로 세지 않는다(‘사고·고장·견인’ 같은
     나열만 보고 사고로 오해하던 문제). */
  function isIntro(s) {
    return /무엇이든 편하게|말씀하시면 바로|레키가 준비|날씨·길찾기|레키와 함께/i.test(s) || s.length > 240;
  }
  var RE = {
    alert: /긴급|위험|빨리|당장|급해|급한|구난|비상|전복|추돌|충돌|화재|부상|다쳤|사고\s*(?:가|가\s*)?(?:났|나|발생|접수|신고|처리|현장|입니다|이야|임)|사고야|불났/i,
    fee: /요금|견적|비용|얼마|청구|정산|단가|할인|요율|계산|견적서|입금|결제/i,
    done: /완료|끝났|마쳤|됐어요|처리\s*완료|보냈|등록했|접수했|정상\s*처리/i,
    greetIn: /안녕|반가|하이|헬로|hello|hi\b/i,
    rain: /비\s*와|비가|빗길|소나기|장마|이슬비|우천/i,
    snow: /눈\s*와|눈이|눈길|폭설|함박눈|대설/i,
    cold: /춥|추워|한파|영하|성에|서리|寒/i,
    hot: /덥|더워|폭염|무더위|찜통|한여름|오픈카|뚜껑\s*열|지붕\s*열|해변|해수욕장|바다/i,
    roll: /땡그르|데굴|구르기|구르|한\s*바퀴\s*돌/i,
    run: /달려|달리기|질주|뛰어\s*봐|전력\s*질주/i
  };

  /* ── 엔진 상태 ───────────────────────────────────────────────────────── */
  var E = {
    stages: [],           /* 대화창·대문 */
    gest: { name: 'rest', t0: 0, dur: 0, prio: 0, once: false },
    hand: { l: REST.handL.slice(), r: REST.handR.slice() },
    hw: { l: 0, r: 0 },
    body: { yaw: 0, pitch: 0, lean: 0, lift: 0, spin: 0, pop: 1, slide: 0 },
    lamp: 0, lampRed: 0, lit: 0, lampT: 0, wet: 0, nextShake: 0, burstN: 0,
    ptr: { x: .5, y: .5, on: false, at: 0 },
    lastAct: 0, nextPlay: 0, nextWx: 0, raf: 0, lastT: 0, tick: 0,
    st: '', text: '', wx: '', temp: null, mountedVs: false, mountedGate: false
  };

  /* ── 화면 읽기 ──────────────────────────────────────────────────────── */
  function vsBox() { return document.getElementById('rk-vs'); }
  function gateBox() { return document.getElementById('rk-gate'); }
  function vsVisible() {
    var v = vsBox();
    if (!v) return false;
    if (v.hidden) return false;
    try { return !!v.offsetParent || v.getBoundingClientRect().height > 0; } catch (e) { return true; }
  }
  function gateVisible() {
    var g = gateBox();
    if (!g || g.hidden) return false;
    try { var r = g.getBoundingClientRect(); return r.height > 0; } catch (e) { return false; }
  }

  function wxNow() {
    var v = vsBox(), g = gateBox(), w = '';
    try { if (v && !v.hidden) w = v.getAttribute('data-wx') || ''; } catch (e1) {}
    if (!w) { try { w = (g && g.getAttribute('data-wx')) || ''; } catch (e2) {} }
    return w || '';
  }
  function tempNow() {
    var ids = ['gt-wx', 'vs-wx-chip-tx', 'wx-chip'], i, m;
    for (i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el || el.hidden) continue;
      m = String(el.textContent || '').match(/(-?\d{1,2})\s*℃/);
      if (m) { var n = parseInt(m[1], 10); if (isFinite(n)) return n; }
    }
    return null;
  }

  /* ── 동작 걸기 ──────────────────────────────────────────────────────── */
  function play(name, ms, force) {
    if (!GEST[name]) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var cur = E.gest;
    var prio = PRIO[name] || 1;
    if (!force) {
      if (cur.dur && (now - cur.t0) < cur.dur && prio < cur.prio) return;      /* 급한 동작이 도는 중 */
      if (cur.name === name && cur.dur && (now - cur.t0) < cur.dur * .55) return; /* 같은 동작 반복 방지 */
    }
    E.gest = { name: name, t0: now, dur: ms || 3000, prio: prio, once: false };
    if (name === 'alert') E.lastAct = now;
    return true;
  }

  /* ── 자세 계산 ──────────────────────────────────────────────────────── */
  function frame(now) {
    var t = now / 1000;
    var dt = E.lastT ? Math.min(.12, (now - E.lastT) / 1000) : .016;
    E.lastT = now;

    var vsOn = vsVisible(), gateOn = gateVisible();
    if (!vsOn && !gateOn) { E.raf = 0; E.lastT = 0; return; }

    var g = E.gest;
    if (g.dur && (now - g.t0) > g.dur) {
      if (g.name === 'flip') E.body.spin = 0;      /* 360°는 0°와 같다 — 되돌아 도는 것처럼 보이지 않게 */
      g = E.gest = { name: 'rest', t0: now, dur: 0, prio: 0 };
    }
    var gt = (now - g.t0) / 1000, gp = g.dur ? Math.min(1, (now - g.t0) / g.dur) : 0;

    /* 숨쉬기·두리번 (기본 생기) */
    var tgt = {
      handL: REST.handL.slice(), hwL: 0,
      handR: REST.handR.slice(), hwR: 0,
      yaw: Math.sin(t * .42) * 4.4 + Math.sin(t * 1.05) * 1.4,
      pitch: Math.sin(t * .63 + 1.2) * 2.0,
      lean: Math.sin(t * .86 + .4) * 1.0,
      lift: Math.sin(t * 1.32) * 1.3,
      spin: 0, pop: 1, slide: 0, lamp: .1, lampRed: 0, lit: 0
    };

    /* 동작 덮어쓰기 */
    var ov = GEST[g.name] ? (GEST[g.name](gt, gp) || {}) : {};
    for (var k in ov) if (ov.hasOwnProperty(k)) tgt[k] = ov[k];
    if (g.name === 'alert') E.lastAct = now;

    /* 말하는 중 — 고개가 살짝 흔들리고 팔이 설명하듯 오른다 */
    var speaking = (E.st === 'answer' || E.st === 'speak');
    if (speaking && (PRIO[g.name] || 0) < 3) {
      tgt.pitch += Math.sin(t * 6.4) * 1.5;
      tgt.lean += Math.sin(t * 3.1) * .8;
      tgt.handL = [lerp(tgt.handL[0], 88, .55) + Math.sin(t * 2.3) * 8, lerp(tgt.handL[1], 158, .55) + Math.cos(t * 2.9) * 7];
      tgt.hwL = Math.sin(t * 3.4) * 18;
    }

    /* 터치·마우스 따라오기 — 고개(차체)가 손끝 쪽으로 돌아간다 */
    if (E.ptr.on && now - E.ptr.at < 6000) {
      var px = (E.ptr.x - .5), py = (E.ptr.y - .5);
      tgt.yaw += px * 26;
      tgt.pitch += -py * 14;
      tgt.lean += px * 5;
      tgt.lift += -py * 2.2;
      /* 손끝을 아주 살짝 따라간다(눈이 가는 곳으로 몸이 먼저) */
      tgt.handL = [tgt.handL[0] + px * 8, tgt.handL[1] + py * 6];
    }

    /* 비 — 차체에 물방울이 맺혀 차오르면 강아지처럼 부르르 털어 낸다 */
    if (E.wx === 'rain') {
      E.wet = Math.min(1, E.wet + dt / 11);
      if (E.wet >= 1 && now > E.nextShake && (PRIO[g.name] || 0) < 6) {
        if (play('shake', 1300)) {
          burst(now);
          E.wet = 0;
          E.nextShake = now + 20000 + Math.random() * 12000;
        }
      }
    } else {
      E.wet = Math.max(0, E.wet - dt / 3.5);
    }

    /* 날씨 — 비·눈·추위·더위는 저절로 반복 */
    var wx = E.wx, tp = E.temp;
    if (now > E.nextWx && (PRIO[g.name] || 0) < 5) {
      if (wx === 'rain') { if (play('wipe', 3900)) E.nextWx = now + 9600; }
      else if (wx === 'snow') { if (play('scarf', 4200)) E.nextWx = now + 10200; }
      else if (tp !== null && tp <= 5) { if (play('breath', 3800)) E.nextWx = now + 10800; }
      else if (tp !== null && tp >= 30) { if (play('heat_open', 5200)) E.nextWx = now + 11200; }
      else E.nextWx = now + 6000;
    }
    if (wx === 'rain') { tgt.lamp = Math.max(tgt.lamp, .16); }
    if (E.wx === 'snow' || (tp !== null && tp <= 3)) tgt.lit = Math.max(tgt.lit, .35);

    /* 혼자놀기 — 한참 조용하면 스스로 논다 */
    if ((PRIO[g.name] || 0) <= 1 && now - E.lastAct > 14000 && now > E.nextPlay) {
      var pick = ['play', 'play', 'wave', 'thumbs', 'handstand', 'flip'][Math.floor(Math.random() * 6)];
      if (play(pick, pick === 'flip' ? 2200 : (pick === 'handstand' ? 3000 : 3200))) {
        E.nextPlay = now + 17000 + Math.random() * 9000;
        E.lastAct = now;
      }
    }

    /* 손목이 닿는 곳까지만 — 팔 길이를 벗어난 목표는 당겨서 손이 붙어 있게 한다 */
    reach('l', tgt.handL);
    reach('r', tgt.handR);

    /* 부드럽게 따라가기(사람처럼 튀지 않게) */
    E.useR = Math.abs(tgt.handR[0] - REST.handR[0]) > 3 || Math.abs(tgt.handR[1] - REST.handR[1]) > 3;
    var kf = Math.min(1, dt * 7.5);
    var B = E.body;
    B.yaw += (tgt.yaw - B.yaw) * kf;
    B.pitch += (tgt.pitch - B.pitch) * kf;
    B.lean += (tgt.lean - B.lean) * kf;
    B.lift += (tgt.lift - B.lift) * kf;
    B.spin += ((tgt.spin || 0) - B.spin) * Math.min(1, dt * 9);
    B.slide += ((tgt.slide || 0) - B.slide) * Math.min(1, dt * 8);
    B.pop += ((tgt.pop || 1) - B.pop) * Math.min(1, dt * 8);
    E.hand.l[0] += (tgt.handL[0] - E.hand.l[0]) * Math.min(1, dt * 12);
    E.hand.l[1] += (tgt.handL[1] - E.hand.l[1]) * Math.min(1, dt * 12);
    E.hand.r[0] += (tgt.handR[0] - E.hand.r[0]) * Math.min(1, dt * 10);
    E.hand.r[1] += (tgt.handR[1] - E.hand.r[1]) * Math.min(1, dt * 10);
    E.hw.l += (tgt.hwL - E.hw.l) * Math.min(1, dt * 13);
    E.hw.r += (tgt.hwR - E.hw.r) * Math.min(1, dt * 10);
    E.lamp += (tgt.lamp - E.lamp) * Math.min(1, dt * 6);
    E.lampRed += (tgt.lampRed - E.lampRed) * Math.min(1, dt * 6);
    E.lit += (tgt.lit - E.lit) * Math.min(1, dt * 4);

    if (E.vsStage) draw(E.vsStage, vsOn);
    if (E.gtStage) draw(E.gtStage, gateOn);
    /* 무대 크기가 바뀜었는지 가끔만 확인(매 프레임 레이아웃을 읽지 않게) */
    if ((++E.tick % 24) === 0) E.stages.forEach(function (s) { s.resize(); });
    if (RM) { E.raf = 0; return; }        /* 움직임 줄이기: 한 번 그려 두고 멈춘다 */
    E.raf = requestAnimationFrame(frame);
  }

  /* ── 부르르 털 때 사방으로 튀는 물방울 ─────────────────────────────────── */
  function burst(now) {
    var st = E.vsStage && E.vsStage.ok ? E.vsStage : (E.gtStage && E.gtStage.ok ? E.gtStage : null);
    if (!st || !st.tilt) return;
    var layer = st.tilt.querySelector(':scope > .rkl-burst');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'rkl-burst';
      layer.setAttribute('aria-hidden', 'true');
      layer.style.cssText = 'position:absolute;inset:0;z-index:8;pointer-events:none';
      st.tilt.appendChild(layer);
    }
    var u = st.u || 1;
    for (var i = 0; i < 22; i++) {
      var a = (-160 + Math.random() * 140) * Math.PI / 180;   /* 위·옆으로 (아래는 중력이 잡는다) */
      var r = (34 + Math.random() * 52) * u;
      var e = document.createElement('i');
      e.className = 'rkb';
      e.style.setProperty('--x', (26 + Math.random() * 50) + '%');
      e.style.setProperty('--y', (36 + Math.random() * 40) + '%');
      e.style.setProperty('--s', ((6 + Math.random() * 8) * u * 1.7).toFixed(2));
      e.style.setProperty('--dx', Math.round(Math.cos(a) * r) + 'px');
      e.style.setProperty('--dy', Math.round(Math.sin(a) * r) + 'px');
      e.style.setProperty('--t', (0.85 + Math.random() * 0.55).toFixed(2) + 's');
      e.style.setProperty('--d', (Math.random() * 0.12).toFixed(2) + 's');
      layer.appendChild(e);
      (function (el) { setTimeout(function () { try { el.remove(); } catch (x) {} }, 1900); })(e);
    }
  }

  /* 레키를 톡 누르면(비 올 때) 부르르 털기 */
  function tapShake(ev) {
    if (E.wx !== 'rain') return;
    var t = ev && ev.target;
    if (t && t.closest && (t.closest('button') || t.closest('a'))) return;
    shakeNow();
  }

  /* ── 무대 하나를 그린다 ─────────────────────────────────────────────── */
  function draw(s, on) {
    if (!s || !s.ok || !s.tilt) return;
    if (!on) { s.drew = false; return; }
    if (!s.u) { s.resize(); if (!s.u) return; }
    var u = s.u || 1;
    var B = E.body;
    var bx = (E.ptr.on && performance.now() - E.ptr.at < 6000) ? (E.ptr.x - .5) : 0;

    /* 몸 — 원근 안에서 기울고(좌우·앞뒤·기울기) 숨쉬듯 오르내린다.
       v740(사장님 06:33 지시: "레키 돌 때 종이장 옆에서 본 느낌") — 납작 그림이므로
       좌우 회전(yaw)은 ±13°, 앞뒤(pitch)는 ±5.5° 로 묶어 옆면이 1px 로 붕괴하는 각도에
       아예 가지 않게 하고, 줄어드는 폭만큼 scaleX(1/cos) 로 되돌려 실물 두께를 유지한다. */
    var yaw = Math.max(-13, Math.min(13, B.yaw));
    var pit = Math.max(-5.5, Math.min(5.5, B.pitch));
    var sqx = Math.min(1.08, 1 / Math.max(.9, Math.cos(yaw * Math.PI / 180)));
    var tf = 'translate3d(' + ((bx * 2.4 + B.slide) * u).toFixed(2) + 'px,' + (B.lift * u).toFixed(2) + 'px,0)'
           + ' rotateX(' + pit.toFixed(2) + 'deg)'
           + ' rotateY(' + yaw.toFixed(2) + 'deg)'
           + ' rotateZ(' + (B.lean + B.spin).toFixed(2) + 'deg)'
           + (Math.abs(B.pop - 1) > .002 ? ' scale(' + B.pop.toFixed(3) + ')' : '') 
           + ' scaleX(' + sqx.toFixed(4) + ')';
    if (s.tilt.style.transform !== tf) s.tilt.style.transform = tf;
    /* 돌아간 쪽은 그늘 — 납작한 그림이 카드처럼 보이지 않게 면을 만들어 준다 */
    if (s.shade) {
      var sh = Math.min(1, Math.abs(yaw) / 13);
      var sop = (sh * .5).toFixed(3);
      if (s.shade.style.opacity !== sop) s.shade.style.opacity = sop;
      var sdir = yaw > 0 ? 'left' : 'right';
      if (s.shade.getAttribute('data-d') !== sdir) {
        s.shade.setAttribute('data-d', sdir);
        s.shade.style.background = 'linear-gradient(to ' + sdir + ', rgba(2,20,54,.55) 0%, rgba(2,20,54,0) 55%)';
      }
    }

    /* 비 물방울 — 물기가 차오른 만큼 보인다 */
    if (s.drops) {
      var shown = E.wet > 0.14;
      if (s.drops.classList.contains('on') !== shown) s.drops.classList.toggle('on', shown);
    }

    /* 경광등·전조등 */
    if (s.lamp) {
      var flash = E.lampRed > .02 ? (0.35 + 0.65 * Math.abs(Math.sin(performance.now() / 90))) : E.lamp;
      var op = (E.lampRed > .02 ? flash * E.lampRed : E.lamp).toFixed(3);
      if (s.lamp.style.opacity !== op) s.lamp.style.opacity = op;
      var red = E.lampRed > .5 ? 'rkl-lamp red' : 'rkl-lamp';
      if (s.lamp.className !== red) s.lamp.className = red;
    }
    if (s.lit) {
      var lop = E.lit.toFixed(3);
      if (s.lit.style.opacity !== lop) s.lit.style.opacity = lop;
    }

    /* 팔 — 3D 영상이 흐르는 무대에서는 영상 속 팔이 진짜 팔이라 2D 팔은 그리지 않는다 */
    if (!s.vid) ;['l', 'r'].forEach(function (side) {
      var a = s.arms[side];
      if (!a) return;
      /* 먼팔은 다급할 때만 듬(평소에는 차체에 가려 안 보인다) */
      var off = (side === 'r' && !E.useR) ? '1' : '0';
      if (a.root.getAttribute('data-off') !== off) a.root.setAttribute('data-off', off);
      var j = JOINT[side];
      var tx = E.hand[side][0], ty = E.hand[side][1];
      var r = ik(j.x, j.y, tx, ty, j.l1, j.l2, j.dir);
      var a1 = r.a1, a2 = r.a2;
      /* v740 — 손(바퀴)의 손목 토막이 언제나 아래팔 쪽을 향하게 돌린다(손이 팔에서 떨어져 보이던 것) */
      var stub = Math.atan2(r.ey - ty, r.ex - tx) * 180 / Math.PI;   /* 손목→팔꿈치 방향 */
      var a3 = stub - 90 - (a1 + a2) + E.hw[side] * 0.35;
      if (side === 'r') a3 = -a3;      /* 먼팔은 좌우를 뒤집어 그린다(scaleX -1) — 회전 방향도 뒤집는다 */
      var a1s = a1.toFixed(1), a2s = a2.toFixed(1), a3s = a3.toFixed(1);
      if (a.a1 !== a1s) { a.j0.style.transform = 'rotate(' + a1s + 'deg)'; a.a1 = a1s; }
      if (a.a2 !== a2s) { a.j1.style.transform = 'rotate(' + a2s + 'deg)'; a.a2 = a2s; }
      if (a.a3 !== a3s) { a.j2.style.transform = 'rotate(' + a3s + 'deg)'; a.a3 = a3s; }
    });
  }

  /* ── 무대 세우기 ────────────────────────────────────────────────────── */
  /* v740(사장님 지시 06:44) — "홍보 영상이 아니라 우리 대화방에 그 레키를 그대로"
     → v650 이 꺼 두었던 3D 영상 루프(assets/rekki-3d-*.webm)를 다시 살린다.
     영상이 실제로 흐르면(rk3d-on) 2D 몸그림·관절 팔은 숨기고 영상만 보여 준다.
     알파(투명)를 못 그리는 브라우저는 예전처럼 2D 그림으로 내려간다. */
  function videoLive(host) {
    try {
      if (!host) return false;
      var vs = document.getElementById('rk-vs');
      /* #rk-vs 안쪽(대화방·4채널 칸)은 알파(투명 VP9) 지원을 확인한 rk3d 판일 때만 영상으로 간다
         — 사파리처럼 알파를 못 그리는 브라우저는 흰배경 영상 대신 2D 그림(폴백)을 계속 본다. */
      if (vs && (host === vs || (vs.contains && vs.contains(host)))) {
        return !!(vs.classList.contains('rk3d'));
      }
      /* v768 — v764 3D 상태 클립(rk3dv)이 흐르고 있으면 그것도 3D 영상»으로 친다 */
      var r3 = host.querySelector('video.rk3dv.is-on, video.rk3dv.on');
      if (r3 && !r3.paused && r3.readyState >= 2) return true;
      var v = host.querySelector('video.gt-rk-v.is-on');
      return !!(v && !v.paused && v.readyState >= 2);
    } catch (e) { return false; }
  }

  function mountVs() {
    var vs = vsBox();
    if (!vs) return false;
    var face = document.getElementById('vs-face');
    if (!face) return false;

    var live = videoLive(vs) || videoLive(face);

    if (!live) {
      /* 영상이 없을 때만 2D 몸그림·관절 팔로 그린다 */
      var img = document.getElementById('vs-hero-img');
      if (img && img.getAttribute('src') !== BODY) img.setAttribute('src', BODY);
      try { if (window.RK_VS_HERO_IMG) { for (var k in window.RK_VS_HERO_IMG) window.RK_VS_HERO_IMG[k] = BODY; } } catch (e1) {}
      if (img) img.style.visibility = '';
    }

    if (!E.vsStage) E.vsStage = new Stage(face, { tiltEl: face });
    E.vsStage.host = face;
    E.vsStage.tilt = face;
    var ok = E.vsStage.mount();
    E.vsStage.vid = live;
    if (E.vsStage.armsBox) E.vsStage.armsBox.style.display = live ? 'none' : '';
    return ok;
  }

  function mountGate() {
    var g = gateBox();
    if (!g) return false;
    var box = g.querySelector('.gt-rk-box');
    if (!box) return false;

    /* 대문 영상은 조용히(무음) 스스로 돌게 — 멈춰 있으면 첫 프레임만 걸린다 */
    var gv = box.querySelectorAll('video.gt-rk-v');
    for (var gi = 0; gi < gv.length; gi++) {
      var gvv = gv[gi];
      if (gvv.classList.contains('is-on') && gvv.paused) { try { var gp = gvv.play(); if (gp && gp['catch']) gp['catch'](function () {}); } catch (eGP) {} }
    }
    var live = videoLive(box);
    try { box.classList.toggle('rk3d-on', live); } catch (eG) {}

    if (!E.gtStage) E.gtStage = new Stage(box, { img: !live, wrap: true });
    E.gtStage.host = box;
    E.gtStage.opt.img = !live;
    var ok = E.gtStage.mount();
    E.gtStage.vid = live;
    if (E.gtStage.armsBox) E.gtStage.armsBox.style.display = live ? 'none' : '';
    var im = box.querySelector(':scope > .rkl-gt > img.rkl-img, :scope > img.rkl-img');
    if (im) im.style.display = live ? 'none' : '';
    return ok;
  }

  function mountAll() {
    try { mountVs(); } catch (e1) {}
    try { mountGate(); } catch (e2) {}
    syncAttrs();
  }

  /* ── 화면 상태 읽기 ─────────────────────────────────────────────────── */
  function syncAttrs() {
    var v = vsBox();
    var st = v ? (v.getAttribute('data-st') || '') : '';
    E.st = st;
    E.wx = wxNow();
    E.temp = tempNow();

    /* 상태 → 자세 */
    var now = performance.now ? performance.now() : Date.now();
    if (st === 'listen' || st === 'hear') play('listen', 600000, false);
    else if (st === 'think') play('think', 600000, false);
    else if (st !== 'answer' && st !== 'speak') {
      if (E.gest.name === 'listen' || E.gest.name === 'think') E.gest = { name: 'rest', t0: now, dur: 0, prio: 0 };
    }
    if (E.raf === 0) { E.lastT = 0; E.raf = requestAnimationFrame(frame); }
  }

  /* ── 글에서 상황을 읽어 모션을 고른다 ───────────────────────────────── */
  function note(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s || isIntro(s)) return null;
    E.text = s;
    var now = performance.now ? performance.now() : Date.now();
    E.lastAct = now;
    var pick = null;
    if (RE.alert.test(s)) pick = ['alert', 6200];
    else if (RE.done.test(s)) pick = ['thumbs', 2800];
    else if (RE.fee.test(s)) pick = ['explain', 5200];
    else if (RE.greetIn.test(s)) pick = ['wave', 2600];
    else if (RE.rain.test(s)) { E.wx = 'rain'; pick = ['wipe', 3900]; }
    else if (RE.snow.test(s)) { E.wx = 'snow'; pick = ['scarf', 4200]; }
    else if (RE.cold.test(s)) pick = ['breath', 3800];
    else if (RE.hot.test(s)) pick = ['heat_open', 5200];
    else if (RE.roll.test(s)) pick = ['flip', 2400];
    else if (RE.run.test(s)) pick = ['run', 4200];
    if (pick) play(pick[0], pick[1], false);
    return pick ? pick[0] : null;
  }

  /* ── 터치·마우스 ────────────────────────────────────────────────────── */
  function pointer(ev) {
    var x = ev.clientX, y = ev.clientY;
    if (x == null) return;
    var el = (vsVisible() ? document.getElementById('vs-hero') : null) || (gateVisible() ? document.querySelector('#rk-gate .gt-rk') : null);
    if (!el) return;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    E.ptr.x = Math.max(0, Math.min(1, (x - r.left) / r.width));
    E.ptr.y = Math.max(0, Math.min(1, (y - r.top) / r.height));
    E.ptr.on = true;
    E.ptr.at = performance.now ? performance.now() : Date.now();
    if (E.raf === 0) { E.lastT = 0; E.raf = requestAnimationFrame(frame); }
  }

  /* ── 옛 표정 엔진(rkSetRekkiMood)과 손잡기 ──────────────────────────── */
  var PREV_MOOD = (typeof window.rkSetRekkiMood === 'function') ? window.rkSetRekkiMood : null;
  var MAP = { hazard: 'alert', greet: 'wave', clap: 'wave', dance: 'play', heart: 'thumbs', thumb: 'thumbs',
              surprise: 'alert', laugh: 'play', cry: 'listen', angry: 'alert', sleepy: 'rest' };
  function hookMood() {
    window.rkSetRekkiMood = function (mood, act, ms) {
      var r = null;
      try { if (PREV_MOOD) r = PREV_MOOD.apply(this, arguments); } catch (e0) {}
      try {
        var m = String(act || mood || '').toLowerCase();
        var g = MAP[m];
        if (g) play(g, Math.max(1600, Number(ms) || 3000), false);
      } catch (e1) {}
      return r;
    };
  }

  /* ── 앱이 말할 때·물어볼 때 글을 엿듣는다 ─────────────────────────────── */
  function hookText() {
    /* ① 레키 대답 자막 */
    var PREV_SUB = window.rkVsSub;
    if (typeof PREV_SUB === 'function') {
      window.rkVsSub = function (tx) {
        try { note(String(tx || '').replace(/^\[ai\]\s*/, '')); } catch (e0) {}
        return PREV_SUB.apply(this, arguments);
      };
    }
    /* ② 대답 카드가 다시 그려질 때 */
    var ans = document.getElementById('vs-ans');
    if (ans) {
      try {
        new MutationObserver(function () {
          var li = ans.querySelectorAll('li');
          var last = li.length ? li[li.length - 1] : null;
          if (last && last.className !== 'vs-ans-head') {
            var tx = last.textContent || '';
            if (tx && tx !== E.text) note(tx);
          }
        }).observe(ans, { childList: true, subtree: true, characterData: true });
      } catch (e1) {}
    }
    /* ③ 고객이 한 말 */
    var heard = document.getElementById('vs-heard-tx');
    if (heard) {
      try {
        new MutationObserver(function () { note(heard.textContent || ''); })
          .observe(heard, { childList: true, characterData: true, subtree: true });
      } catch (e2) {}
    }
  }

  function hookAttrs() {
    var v = vsBox(), g = gateBox();
    var obs = null;
    try {
      obs = new MutationObserver(function () { syncAttrs(); });
      if (v) obs.observe(v, { attributes: true, attributeFilter: ['data-st', 'data-wx', 'hidden', 'class'] });
      if (g) obs.observe(g, { attributes: true, attributeFilter: ['data-wx', 'hidden', 'data-part', 'class'] });
      if (g) obs.observe(g, { childList: true, subtree: false });
    } catch (e) {}
  }

  /* ── 시작 ───────────────────────────────────────────────────────────── */
  function boot() {
    hookMood();
    mountAll();
    hookText();
    hookAttrs();
    E.lastAct = performance.now ? performance.now() : Date.now();
    E.nextPlay = E.lastAct + 18000;
    E.nextWx = E.lastAct + 4200;

    /* 대문·대화창은 나중에 그려지거나 다시 그려진다 — 가볍게 몇 번 더 확인 */
    var n = 0;
    var t = setInterval(function () {
      mountAll();
      if (++n > 24) clearInterval(t);
    }, 260);
    setInterval(function () { E.temp = tempNow(); E.wx = wxNow(); }, 4000);

    try {
      var hero = document.getElementById('vs-hero');
      if (hero) hero.addEventListener('click', tapShake);
      var grk = document.querySelector('#rk-gate .gt-rk');
      if (grk) grk.addEventListener('click', tapShake);
    } catch (eTap) {}
    try { window.addEventListener('pointermove', pointer, { passive: true }); } catch (e0) {}
    try { window.addEventListener('touchmove', function (e) { if (e.touches && e.touches[0]) pointer(e.touches[0]); }, { passive: true }); } catch (e1) {}
    try { window.addEventListener('touchstart', function (e) { if (e.touches && e.touches[0]) pointer(e.touches[0]); }, { passive: true }); } catch (e2) {}
    try { window.addEventListener('resize', function () { E.stages.forEach(function (s) { s.resize(); }); }); } catch (e3) {}
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (E.raf) { try { cancelAnimationFrame(E.raf); } catch (e) {} E.raf = 0; E.lastT = 0; } }
      else if (E.raf === 0) { E.lastT = 0; E.raf = requestAnimationFrame(frame); }
    });
    syncAttrs();
  }

  /* 바깥에 내주는 손잡이(검증·다른 창에서 부르기) */
  /* 부르르 털기 한 번(자동·터치·검증 공통) */
  function shakeNow() {
    var now = performance.now ? performance.now() : Date.now();
    play('shake', 1300, true);
    burst(now);
    E.wet = 0;
    E.nextShake = now + 10000;
    return true;
  }

  window.rkLive = {
    note: note,
    shake: shakeNow,
    play: function (n, ms) { return play(n, ms, true); },
    refresh: mountAll,
    state: function () { return { st: E.st, wx: E.wx, temp: E.temp, gest: E.gest.name, handL: E.hand.l, body: E.body, u: E.vsStage ? E.vsStage.u : 0 }; },
    _E: E
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* ── assets/rk-split-v622.js ── */
/* ══════════════════════════════════════════════════════════════════════════
   v622 (사장님 확정 사양) — 2분할 · 3분할 · 4분할 통일 구조 + 4채널 1/2화면
     · 2분할  위 레키 / 아래 나(채팅·파형·[📷]·입력)
     · 3분할  위 문서·기능 / 아래 반반 좌 레키 | 우 나
     · 4분할  위 반반 좌 촬영 사진 | 우 분석 결과·해결 영상 / 아래 반반 레키 | 나
     · 4채널  위 1/2 에 채널 4개(2×2) / 아래 레키 | 나
     · 칸마다 [⛶] 확장, 다시 누르면 원래 분할로 복귀
   하는 일은 세 가지뿐이다.
     ① 통화 상자(.vs-talk)·시그니처 3버튼(#rk-vs-nav)·도크(.vs-dock)를 벽(#vs-wall) 안으로
        옮겨 한 그리드에 담는다 → 분할이 늘고 줄어도 레키·나 자리가 1px도 흔들리지 않는다.
     ② 지금 열려 있는 칸을 보고 분할 수를 저절로 정한다(#rk-vs[data-rklay]).
     ③ 사진을 찍으면 촬영 칸·분석 칸을 띄운다(4분할).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VS = null, WALL = null, TALK = null, NAV = null, DOCK = null, MAIN = null;
  var EX = { shot: null, vision: null, slot4: null, ret: null, exp: null };
  var S = { on: 0, mode: '', cell: '', tries: 0, poll: null, sig: '', lastTap: '', vidTtl: '',
    intent: 'one', shown: [], restore: [], lock: 0, tucked: {}, full: 0, splitSet: [] };
  var GUIDE = 'assets/guide-videos/';

  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[.!?,~"'“”‘’()\[\]]/g, '');
  }
  function TVviewPage() { try { var st = tvState(); return !!(st && st.view === 'page'); } catch (e) { return false; } }
  function tvState() { try { return window.rkTvState ? window.rkTvState() : null; } catch (e) { return null; } }
  function say(t) {
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + t); } catch (e) {}
    try { if (window.rkVsSpeak) window.rkVsSpeak(t); } catch (e2) {}
  }
  function isOpen() { return !!(VS && !VS.hidden); }

  var EXP_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9"/>'
    + '<path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15"/></svg>';
  var X_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ══ ① 지금 열려 있는 칸 ═════════════════════════════════════════════════ */
  function isExtra(el) { return !!(el && el.classList && el.classList.contains('rk-extra')); }
  function contentApps() {
    var out = [];
    if (!WALL) return out;
    var list = WALL.children;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
      if (el.getAttribute('data-app') === 'main') continue;
      if (isExtra(el)) continue;
      if (el.hidden) continue;
      out.push(el.getAttribute('data-app'));
    }
    return out;
  }
  function shotOn() { return !!(EX.shot && !EX.shot.hidden); }
  function visOn() { return !!(EX.vision && !EX.vision.hidden); }

  /* ══ ② 분할 수 정하기 ════════════════════════════════════════════════════ */
  function shownApps() {
    var out = [], c = contentApps();
    for (var i = 0; i < c.length; i++) if (S.shown.indexOf(c[i]) >= 0) out.push(c[i]);
    return out;
  }
  function compute() {
    var st = tvState() || {};
    if (st.solo) return 'solo';
    if (shotOn() && visOn()) return '4';
    if (shotOn()) return '3s';
    var sh = shownApps();
    var all = contentApps();
    if (S.intent === 'ch4') return (all.length ? 'ch4' : '2');
    if (all.length >= 3) return 'ch4';      /* 채널이 세 개 이상 떠 있으면 4채널 1/2화면 */
    if (sh.length >= 3) return 'ch4';
    if (sh.length === 2) return '3b';
    if (sh.length === 1) return '3';
    return '2';
  }
  /* 지금 분할에서 보여 줄 칸 — 나머지는 접어 둔다(레키·나 자리가 흔들리지 않게) */
  function keepApps(mode) {
    var st = tvState() || {};
    if (mode === 'solo') return st.solo ? [st.solo] : [];
    if (mode === 'ch4') return contentApps();
    if (mode === '3' || mode === '3b') return shownApps();
    return [];
  }
  function tuck(keep) {
    var c = contentApps(), vids = 0;
    for (var i = 0; i < c.length; i++) {
      var app = c[i], pane = WALL.querySelector('.vs-tv[data-app="' + app + '"]');
      if (!pane) continue;
      var hide = (keep.indexOf(app) < 0);
      pane.classList.toggle('rk-tuck', hide);
      if (!hide) continue;
      /* 접힌 칸의 소리·카메라를 남겨 두지 않는다 */
      try {
        var vs = pane.querySelectorAll('video');
        for (var k = 0; k < vs.length; k++) { try { if (!vs[k].paused) vs[k].pause(); } catch (e0) {} }
      } catch (e1) {}
      if (app === 'cam' && !S.tucked[app]) {
        S.tucked[app] = 1;
        try { S.lock++; window.rkTvClose('cam', true); } catch (e2) {} finally { S.lock--; }
      }
    }
    try {
      var others = WALL.querySelectorAll('.vs-tv.rk-tuck');
      for (var j = 0; j < others.length; j++) {
        var a = others[j].getAttribute('data-app');
        if (keep.indexOf(a) >= 0) others[j].classList.remove('rk-tuck');
        if (a === 'cam' && keep.indexOf('cam') >= 0) S.tucked['cam'] = 0;
      }
    } catch (e3) {}
    void vids;
  }

  function apply(force) {
    if (!S.on || !VS || !WALL) return;
    if (S.busy) {
      S.reentry = (S.reentry || 0) + 1;
      if (!S.reentStk) { try { S.reentStk = (new Error().stack || '').split('\n').slice(1, 7).join(' | '); } catch (eS) {} }
      return;
    }
    S.busy = 1;
    try { applyBody(force); } finally { S.busy = 0; }
  }
  function applyBody(force) {
    if (!S.on || !VS || !WALL) return;
    S.n = (S.n || 0) + 1;
    var m = compute();
    if (S.cell === 'main' || S.cell === 'talk' || S.cell === 'shot' || S.cell === 'vision') m = m; /* 칸 확장은 덮어쓴다 */
    var sig = m + '|' + S.cell + '|' + (S.full ? 1 : 0) + '|' + contentApps().join(',') + '|' + S.shown.join(',')
      + '|' + (EX.shot ? (EX.shot.hidden ? 0 : 1) : -1) + (EX.vision ? (EX.vision.hidden ? 0 : 1) : -1)
      + (EX.slot4 ? (EX.slot4.hidden ? 0 : 1) : -1);
    if (!force && sig === S.sig) { paintExp(); return; }
    S.sig = sig;
    S.mode = m;
    try { tuck(keepApps(m)); } catch (eT) {}
    try { place(m); } catch (eP) {}

    if (m === 'solo') VS.setAttribute('data-rklay', 'solo');
    else VS.setAttribute('data-rklay', m);
    if (S.cell) VS.setAttribute('data-rkcell', S.cell);
    else VS.removeAttribute('data-rkcell');

    /* 새 칸(촬영·분석·4채널 빈 칸)은 지금 분할에 맞춰 보이고 감춘다 */
    if (EX.shot) EX.shot.hidden = !(m === '4' || m === '3s');
    if (EX.vision) EX.vision.hidden = !(m === '4');
    if (EX.slot4) EX.slot4.hidden = !(m === 'ch4');
    if (EX.ret) EX.ret.hidden = !S.cell;

    paintExp();
    try { paintStage(); } catch (eSt) {}
    try { if (window.rkTvAf && m !== '2') window.rkTvAf('main', 260); } catch (e) {}
    /* 지도·카메라 칸은 크기가 바뀌면 다시 재어 준다 */
    setTimeout(function () {
      try { if (EX.vision && !EX.vision.hidden) fitVisionVideo(); } catch (e0) {}
    }, 180);
  }

  /* 칸을 템플릿의 자리에 못 박는다 — 앱이 매긴 자리와 상관없이 늘 같은 그림이 되게 */
  function place(mode) {
    if (!WALL) return;
    var st = tvState() || {};
    var c = contentApps();
    var areas = ['sa', 'sb', 'sc', 'sd'];
    if (mode !== 'solo') for (var i = 0; i < Math.min(c.length, 4); i++) {
      var pane = WALL.querySelector('.vs-tv[data-app="' + c[i] + '"]');
      if (!pane) continue;
      var at = (mode === 'ch4' || mode === '2') ? i : Math.max(0, S.shown.indexOf(c[i]));
      pane.style.gridArea = areas[Math.min(3, at)];
    }
    /* 4채널 — 채널이 네 개면 채널 고르기 칸은 자리를 비운다 */
    if (EX.slot4) EX.slot4.hidden = !(mode === 'ch4' && c.length < 4);
    /* 레키 칸은 어느 분할에서도 늘 서 있다(운전모드 5페이지처럼 1번 칸이 없는 페이지에서도) */
    var mp = $('vs-tv-main');
    if (mp) {
      if (mode === 'solo' && st.solo && st.solo !== 'main') mp.hidden = true;
      else mp.hidden = false;
    }
    /* 전체화면 — 나머지 칸은 오른쪽 아래 작은 창으로 계속 산다(사장님 시안 '나') */
    try {
      var soloApp = (mode === 'solo' && st.solo) ? st.solo : '';
      var PIPNAME = { main: '레키', cam: '카메라', map: '위치', doc: '요금·서류', cctv: 'CCTV', naver: '네이버',
        youtube: '유튜브', ads: '광고', meet: '관제', b2b: 'B2B', join: '입점', trans: '통역', admin: '관리자',
        bill: '청구', guide: '설명서', talk: '톡박사', traffic: '교통', wx: '기상', radio: '라디오' };
      var all = WALL.querySelectorAll('.vs-tv');
      var n = 0;
      var set = (S.splitSet && S.splitSet.length) ? S.splitSet : contentApps();
      for (var k = 0; k < all.length; k++) {
        var el = all[k], ap = el.getAttribute('data-app');
        var pip = !!(S.full && soloApp && ap !== soloApp && ap !== 'main' && !isExtra(el) && set.indexOf(ap) >= 0);
        el.classList.toggle('rk-pip', pip);
        if (pip) {
          n++;
          el.hidden = false;
          el.setAttribute('data-pip', String(Math.min(5, n)));
          el.setAttribute('data-pip-name', PIPNAME[ap] || ap);
        } else {
          el.removeAttribute('data-pip');
          el.removeAttribute('data-pip-name');
        }
      }
    } catch (ePip) {}
    /* 확장(solo)한 칸은 벽 전체를 쓴다 */
    if (mode === 'solo' && st.solo) {
      var sp = WALL.querySelector('.vs-tv[data-app="' + st.solo + '"]');
      if (sp) sp.style.gridArea = 'main';
    }
    var mainP = $('vs-tv-main');
    if (mainP && !(mode === 'solo' && st.solo && st.solo !== 'main')) mainP.style.gridArea = 'main';
    if (EX.shot) EX.shot.style.gridArea = 'p1';
    if (EX.vision) EX.vision.style.gridArea = 'p2';
    if (EX.slot4) EX.slot4.style.gridArea = 'sd';
    if (TALK) TALK.style.gridArea = 'talk';
    if (NAV) NAV.style.gridArea = 'nav';
    if (DOCK) DOCK.style.gridArea = 'dock';
  }

  function paintExp() {
    if (!WALL) return;
    var st = tvState() || {};
    var btns = WALL.querySelectorAll('.vs-tv-btn[data-rka="solo"], .vs-tv-btn[data-a="solo"]');
    for (var i = 0; i < btns.length; i++) {
      var pane = btns[i].closest ? btns[i].closest('.vs-tv') : null;
      var app = pane ? pane.getAttribute('data-app') : '';
      var on = (!!st.solo && st.solo === app) || (S.cell && app === 'main' && S.cell === 'main');
      btns[i].setAttribute('data-on', on ? '1' : '0');
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var tx = TALK ? TALK.querySelector('.rk-tx-exp') : null;
    if (tx) { tx.setAttribute('data-on', S.cell === 'talk' ? '1' : '0'); }
  }

  /* ══ ③ 칸 확장 · 복귀 ════════════════════════════════════════════════════ */
  function cellSolo(kind) {
    if (!kind) { cellBack(); return true; }
    S.cell = kind;
    if (S.full) { S.full = 0; try { VS.setAttribute('data-rkfull', '0'); } catch (eF0) {} }
    apply(true);
    try { if (window.setToast) window.setToast(kind === 'talk' ? '나 칸을 전체로 폈어요 — [분할로 복귀]를 누르면 제자리로 돌아갑니다.'
      : kind === 'main' ? '레키 칸을 전체로 폈어요 — [분할로 복귀]를 누르면 제자리로 돌아갑니다.'
      : '칸을 전체로 폈어요 — [분할로 복귀]를 누르면 제자리로 돌아갑니다.'); } catch (e) {}
    return true;
  }
  function cellBack() {
    if (!S.cell) return false;
    S.cell = ''; S.full = 0;
    try { VS.setAttribute('data-rkfull', '0'); } catch (eF) {}
    apply(true);
    try { if (window.setToast) window.setToast('원래 분할 화면으로 돌아왔습니다.'); } catch (e) {}
    return true;
  }
  function paneSolo(app) {
    if (!app) return false;
    var st = tvState() || {};
    /* 같은 칸을 다시 누르면 — 1채널 → 전체화면 → 원래 분할 순서로 오간다 */
    if (app === 'main') {
      if (S.cell === 'main') return (S.full) ? setFull(0) : setFull(1);
      S.full = 0; return cellSolo('main');
    }
    if (app === 'talk') {
      if (S.cell === 'talk') return (S.full) ? setFull(0) : setFull(1);
      S.full = 0; return cellSolo('talk');
    }
    if (app === 'shot' || app === 'vision') {
      if (S.cell === app) return (S.full) ? setFull(0) : setFull(1);
      S.full = 0; return cellSolo(app);
    }
    if (st.solo === app) {
      if (S.full) return setFull(0);
      return setFull(1);
    }
    S.cell = '';
    try { S.splitSet = contentApps().slice(0, 4); } catch (eSS) {}
    try { window.rkTvSolo(app); } catch (e2) { return false; }
    setFull(0);
    paintStage();
    return true;
  }
  /* 톡 탭 — 확장된 칸을 다시 탭하면 제자리(원래 분할)로, 작은 창을 탭하면 그 칸이 커진다 */
  function paneTap(app) {
    if (!app) return false;
    var st = tvState() || {};
    if (S.full) {
      if (st.solo === app) return setFull(0);          /* 큰 칸을 다시 탭 → 작게 복귀 */
      S.cell = ''; S.full = 1;
      try { window.rkTvSolo(app); } catch (e) {}      /* 작은 창을 탭 → 그 칸이 커진다 */
      setFull(1);
      return true;
    }
    if (st.solo === app) { try { window.rkTvUnSolo(); } catch (e2) {} return true; }
    if (S.cell === app) return cellBack();
    S.cell = ''; S.full = 0;
    if (app === 'main' || app === 'talk' || app === 'shot' || app === 'vision') return cellSolo(app);
    try { S.splitSet = contentApps().slice(0, 4); } catch (eSS2) {}
    try { window.rkTvSolo(app); } catch (e3) { return false; }
    return true;
  }
  window.rkSplitTap = paneTap;

  window.rkSplitSolo = paneSolo;
  window.rkSplitBack = function () { return cellBack(); };

  /* ══ ③-b 무슨 분할로 볼지 — 앱이 '이 칸을 펼쳐라' 한 칸(af)을 알아채 기록한다 ═══
     · 문서·기능(구난동의서·세금계산서·카메라 등)을 말이나 버튼으로 열면 그 칸 하나만 위에 크게(3분할)
     · [4채널]·페이지 넘김은 4채널 1/2화면
     · 그 칸을 [✕]로 닫으면 곧바로 2분할 */
  function oneIntent(app) {
    if (!S.on || S.lock) return;
    if (!app || app === 'main') return;
    S.intent = 'one';
    if (S.shown.indexOf(app) < 0) S.shown.push(app);
    while (S.shown.length > 3) S.shown.shift();
    try {
      var c = contentApps();
      for (var i = 0; i < c.length; i++) {
        if (c[i] !== app && S.restore.indexOf(c[i]) < 0) S.restore.push(c[i]);
      }
    } catch (e) {}
    S.sig = '';
    apply(true);
  }
  function ch4Intent() {
    if (!S.on || S.lock) return;
    S.intent = 'ch4';
    S.shown = [];
    S.sig = '';
    /* 지금 페이지에 이미 채널이 떠 있으면(운전모드 5페이지처럼) 그대로 둔다 —
       없다면 아까 접어 둔 채널을 다시 켜서 4채널을 채운다 */
    var back = (contentApps().length < 1) ? S.restore.slice(0) : [];
    S.restore = [];
    for (var i = 0; i < back.length; i++) {
      try { S.lock++; if (window.rkTvOpen) window.rkTvOpen(back[i]); } catch (e) {} finally { S.lock--; }
    }
    S.tucked = {};
    apply(true);
  }
  function dropShown(app) {
    var at = S.shown.indexOf(app);
    if (at >= 0) { S.shown.splice(at, 1); return true; }
    return false;
  }

  /* ══ ③-c 두 단계 확장 — 칸 확대(1채널) → [⛶ 전체화면](100%) → [축소] ═══════
     사장님 제보: 운전모드(5페이지) 4채널에서 칸을 [확대]해 1채널(2중모니터)로 키운 뒤
     한 번 더 화면 전체로 키울 길이 없었다. */
  function inStage() {
    var st = tvState() || {};
    return !!(st.solo || S.cell);
  }
  function setFull(v) {
    S.full = v ? 1 : 0;
    try { VS.setAttribute('data-rkfull', S.full ? '1' : '0'); } catch (e) {}
    try { S.sig = ''; apply(true); } catch (eA) {}
    paintStage();
    try { if (window.setToast) window.setToast(S.full ? '전체화면 — [⛶ 축소]를 누르면 1채널로 돌아갑니다.' : '1채널(2중모니터)로 돌아왔습니다. [← 분할로 복귀]를 누르면 원래 분할입니다.'); } catch (e2) {}
    return true;
  }
  function toggleFull() { return setFull(!S.full); }
  function stageExit() {
    setFull(0);
    if (S.cell) { cellBack(); return true; }
    try { if (window.rkTvUnSolo) window.rkTvUnSolo(); } catch (e) {}
    return true;
  }
  function paintStage() {
    if (!EX.bar) return;
    var on = inStage();
    EX.bar.hidden = !on;
    if (!on && S.full) setFull(0);
    var a = EX.bar.querySelector('[data-rkb="full"]');
    if (a) {
      a.innerHTML = S.full ? EXP_ICO + '<span>작게 복귀</span>' : EXP_ICO + '<span>전체화면</span>';
      a.setAttribute('aria-label', S.full ? '작은 화면(1채널)으로 복귀' : '화면 전체(100%)로 확대');
    }
    var b2 = EX.bar.querySelector('[data-rkb="back"]');
    if (b2) b2.hidden = !!S.full;
    var c2 = EX.bar.querySelector('[data-rkb="close"]');
    if (c2) c2.hidden = !S.full;
  }
  function buildStageBar() {
    if (EX.bar || !VS) return;
    var bar = mk('div', '', '<button type="button" data-rkb="full" aria-label="화면 전체(100%)로 확대">' + EXP_ICO + '<span>전체화면</span></button>'
      + '<button type="button" data-rkb="back" aria-label="원래 분할로 복귀">← 분할로 복귀</button>'
      + '<button type="button" data-rkb="close" class="rk-sb-x" aria-label="확장 끝내고 분할로 복귀" hidden>' + X_ICO + '</button>');
    bar.id = 'rk-stage-bar';
    bar.hidden = true;
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-rkb]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var k = b.getAttribute('data-rkb');
      if (k === 'full') toggleFull();
      else if (k === 'close') stageExit();
      else stageExit();
    });
    VS.appendChild(bar);
    EX.bar = bar;
  }
  window.rkSplitFull = toggleFull;

  /* ══ ④ 새 칸 만들기 ══════════════════════════════════════════════════════ */
  function paneHtml(app, no, ttl, lb, hasClose) {
    return '<div class="vs-tv-hd">'
      + '<b class="vs-tv-no">' + esc(no) + '</b>'
      + '<span class="vs-tv-ttl">' + esc(ttl) + '</span>'
      + '<span class="vs-tv-lb" data-lb>' + esc(lb || '') + '</span>'
      + '<span class="vs-tv-grow"></span>'
      + '<button type="button" class="vs-tv-btn rk-ic" data-rka="solo" aria-label="전체화면으로 확대" aria-pressed="false" title="전체 확장">' + EXP_ICO + '</button>'
      + (hasClose === false ? '' : '<button type="button" class="vs-tv-btn rk-ic x" data-rka="close" aria-label="이 칸 닫기" title="닫기">' + X_ICO + '</button>')
      + '</div>';
  }

  function buildExtras() {
    if (!WALL) return;
    /* 촬영한 사진·영상 */
    if (!EX.shot) {
      var sh = mk('section', 'vs-tv rk-extra', paneHtml('shot', '📷', '촬영한 사진', 'SHOT')
        + '<div class="vs-tv-bd"><div class="rk-shot-bd">'
        + '<div class="rk-shot-imgwrap" id="rk-shot-wrap"><img id="rk-shot-img" alt="촬영한 사진"></div>'
        + '<span class="rk-shot-cap" id="rk-shot-cap">현장 사진</span>'
        + '<div class="rk-vs-btnrow"><button type="button" data-rka="again">📷 다시 찍기</button>'
        + '<button type="button" data-rka="calc">요금·견적</button></div>'
        + '</div></div>');
      sh.id = 'rk-shot';
      sh.setAttribute('data-app', 'shot');
      sh.hidden = true;
      sh.style.gridArea = 'p1';
      WALL.appendChild(sh);
      EX.shot = sh;
    }
    /* 분석 결과 · 해결 안내 영상 */
    if (!EX.vision) {
      var vi = mk('section', 'vs-tv rk-extra', paneHtml('vision', '🔎', '분석 결과·해결값', 'AI')
        + '<div class="vs-tv-bd"><div class="rk-vs-bd">'
        + '<p class="rk-vs-tx" id="rk-vs-tx">사진을 찍으면 레키가 여기에 분석 결과를 적어 드립니다.</p>'
        + '<div class="rk-vs-btnrow" id="rk-vs-acts"></div>'
        + '<div class="rk-vs-vid" id="rk-vs-vid"><video id="rk-vs-vid-tag" controls muted playsinline preload="none" poster="' + GUIDE + '03.jpg?v=gv5"></video>'
        + '<p class="rk-vs-vidcap" id="rk-vs-vidcap">해결 안내 영상 — AI 카메라 판독</p></div>'
        + '</div></div>');
      vi.id = 'rk-vision';
      vi.setAttribute('data-app', 'vision');
      vi.hidden = true;
      vi.style.gridArea = 'p2';
      WALL.appendChild(vi);
      EX.vision = vi;
      var actBox = vi.querySelector('#rk-vs-acts');
      var acts = [['요금·견적 계산', '이 차량 견인 요금과 견적을 계산해 줘'],
        ['보험·사고 접수', '이 사고 건 보험 접수와 청구 도와줘'],
        ['구난동의서', '구난동의서 열어줘'],
        ['세금계산서', '세금계산서 준비해 줘']];
      var h = '';
      for (var i = 0; i < acts.length; i++) h += '<button type="button" data-q="' + esc(acts[i][1]) + '">' + esc(acts[i][0]) + '</button>';
      actBox.innerHTML = h;
      actBox.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-q]') : null;
        if (!b) return;
        var q = b.getAttribute('data-q') || '';
        try { if (window.rkVtPushMe) window.rkVtPushMe(q); } catch (e) {}
        try { if (window.respond) window.respond(q); } catch (e2) {}
      });
    }
    /* 4채널의 네 번째 칸 — 채널 고르기 */
    if (!EX.slot4) {
      var s4 = mk('section', 'vs-tv rk-extra', paneHtml('slot4', '4', '채널 고르기', 'PICK', false)
        + '<div class="vs-tv-bd"><div class="rk-pick" id="rk-pick">'
        + '<p>이 칸에 켤 채널을 고르세요</p>'
        + '<div class="rk-pick-row">'
        + '<button type="button" data-app="cctv">도로 CCTV</button>'
        + '<button type="button" data-app="naver">네이버 검색</button>'
        + '<button type="button" data-app="youtube">유튜브</button>'
        + '<button type="button" data-app="guide">이용설명서</button>'
        + '<button type="button" data-app="map">실시간 위치</button>'
        + '<button type="button" data-app="doc">요금·서류</button>'
        + '</div></div></div>');
      s4.id = 'rk-slot4';
      s4.setAttribute('data-app', 'slot4');
      s4.hidden = true;
      s4.style.gridArea = 'sd';
      WALL.appendChild(s4);
      EX.slot4 = s4;
      s4.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-app]') : null;
        if (!b) return;
        var app = b.getAttribute('data-app');
        try { if (window.rkTvOpen) window.rkTvOpen(app); } catch (e) {}
      });
    }
    /* 칸 확장 해제 버튼 */
    if (!EX.ret) {
      var rt = mk('div', '', '<button type="button">← 분할로 복귀</button>');
      rt.id = 'rk-cell-ret';
      rt.hidden = true;
      rt.addEventListener('click', function (e) { if (e) e.preventDefault(); cellBack(); });
      VS.insertBefore(rt, VS.firstChild ? VS.firstChild.nextSibling : null);
      EX.ret = rt;
    }
    /* 레키 칸 구석의 [⛶] — 2분할에서는 칸 머리줄이 숨겨지므로 따로 둔다 */
    if (!EX.exp && MAIN) {
      var bx = mk('button', 'rk-main-exp', EXP_ICO);
      bx.type = 'button';
      bx.setAttribute('aria-label', '레키 칸 전체화면으로 확대');
      bx.setAttribute('title', '레키 확장');
      bx.addEventListener('click', function (e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        paneSolo('main');
      });
      MAIN.appendChild(bx);
      EX.exp = bx;
    }
  }

  /* ══ ⑤ 사진 → 촬영 칸 · 분석 칸 ══════════════════════════════════════════ */
  function showShot(src, name, kind) {
    buildExtras();
    if (!EX.shot) return;
    var wrap = EX.shot.querySelector('#rk-shot-wrap');
    var cap = EX.shot.querySelector('#rk-shot-cap');
    if (!wrap) return;
    var isVid = kind === 'video';
    wrap.innerHTML = isVid
      ? '<video id="rk-shot-vid" src="' + esc(src) + '" controls muted loop playsinline></video>'
      : '<img id="rk-shot-img" src="' + esc(src) + '" alt="촬영한 사진">';
    if (cap) cap.textContent = name || (isVid ? '현장 영상' : '현장 사진');
    EX.shot.hidden = false;
    if (EX.vision && EX.vision.hidden) { EX.vision.hidden = false; visionBusy(isVid ? '영상 분석 중… (한 장면을 골라 보고 있어요)' : '사진 분석 중… (레키가 사진을 보고 있어요)'); }
    apply(true);
    try { if (isVid) { var v = wrap.querySelector('video'); if (v) v.play().catch(function () {}); } } catch (e) {}
  }
  window.rkSplitShot = function (src, name, kind) { showShot(src, name, kind); };

  function visionBusy(t) {
    if (!EX.vision) return;
    var p = EX.vision.querySelector('#rk-vs-tx');
    if (p) p.innerHTML = '<span class="rk-vs-spin" aria-hidden="true"></span>' + esc(t || '사진 분석 중…');
    var lb = EX.vision.querySelector('[data-lb]');
    if (lb) { lb.textContent = 'AI 분석'; }
    if (EX.vision.hidden) { EX.vision.hidden = false; if (EX.shot) EX.shot.hidden = false; apply(true); }
  }
  function visionDone(t) {
    if (!EX.vision) return;
    var p = EX.vision.querySelector('#rk-vs-tx');
    if (p) p.textContent = String(t || '').trim() || '분석을 마쳤습니다.';
    var lb = EX.vision.querySelector('[data-lb]');
    if (lb) lb.textContent = '해결값';
    if (EX.vision.hidden) { EX.vision.hidden = false; apply(true); }
  }
  window.rkSplitVision = function (t) { visionDone(t); };

  function fitVisionVideo() {
    var v = EX.vision ? EX.vision.querySelector('#rk-vs-vid-tag') : null;
    if (!v) return;
    if (!v.getAttribute('src')) setGuide('03');
  }
  function setGuide(no, cap) {
    var v = EX.vision ? EX.vision.querySelector('#rk-vs-vid-tag') : null;
    if (!v) return;
    var n = String(no || '03');
    v.setAttribute('src', GUIDE + n + '.mp4?v=gv5');
    try { v.setAttribute('poster', GUIDE + n + '.jpg?v=gv5'); } catch (e) {}
    var c = EX.vision.querySelector('#rk-vs-vidcap');
    if (c) c.textContent = '해결 안내 영상 — ' + (cap || {
      '01': '고속도로 CCTV', '02': '표준요금 계산', '03': 'AI 카메라 판독', '04': '레키 상담',
      '05': '내 차 등록', '14': '세금계산서', '19': '피드백'
    }[n] || '안내 영상');
  }

  function takeShot(inp) {
    try {
      var f = inp && inp.files && inp.files[0];
      if (!f) return;
      var isVid = (f.type || '').indexOf('video') === 0;
      var nm = (isVid ? '현장 영상 · ' : '현장 사진 · ') + (f.name || '');
      if (nm.length > 42) nm = nm.slice(0, 41) + '…';
      if (isVid) {
        try { showShot(URL.createObjectURL(f), nm, 'video'); } catch (e0) { showShot('', nm, 'video'); }
        return;
      }
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var src = String(fr.result || '');
          try {
            var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            var k = Math.min(1, 1280 / Math.max(w, h));
            var c = document.createElement('canvas');
            c.width = Math.round(w * k); c.height = Math.round(h * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            src = c.toDataURL('image/jpeg', 0.84);
          } catch (e1) {}
          showShot(src, nm, 'photo');
        };
        img.onerror = function () { showShot(String(fr.result || ''), nm, 'photo'); };
        img.src = String(fr.result || '');
      };
      fr.onerror = function () { showShot('', nm, 'photo'); };
      fr.readAsDataURL(f);
    } catch (e) {}
  }

  /* ══ ⑥ 벽에 붙은 버튼들 ══════════════════════════════════════════════════ */
  function decoPanes() {
    if (!WALL) return;
    var hds = WALL.querySelectorAll('.vs-tv-hd');
    for (var i = 0; i < hds.length; i++) {
      var hd = hds[i];
      var pane = hd.parentNode;
      var app = pane ? pane.getAttribute('data-app') : '';
      var soloB = hd.querySelector('[data-a="solo"]');
      if (soloB) {
        soloB.className = 'vs-tv-btn rk-ic';
        soloB.setAttribute('data-rka', 'solo');
        soloB.innerHTML = EXP_ICO;
        soloB.setAttribute('aria-label', (app === 'main' ? '레키' : '이 칸') + ' 전체화면으로 확대');
        soloB.setAttribute('title', '전체 확장');
      }
      var closeB = hd.querySelector('[data-a="close"]');
      if (closeB) {
        closeB.className = 'vs-tv-btn rk-ic x';
        closeB.setAttribute('data-rka', 'close');
        closeB.innerHTML = X_ICO;
        closeB.setAttribute('aria-label', '이 칸 닫기');
        closeB.setAttribute('title', '닫기');
      }
      if (!hd.querySelector('[data-rka="solo"]') && app && app !== 'main') {
        var nb = mk('button', 'vs-tv-btn rk-ic', EXP_ICO);
        nb.type = 'button';
        nb.setAttribute('data-rka', 'solo');
        nb.setAttribute('aria-label', '전체화면으로 확대');
        hd.appendChild(nb);
      }
    }
  }
  function decoTalk() {
    if (!TALK || TALK.querySelector('.rk-tx-exp')) return;
    var hd = TALK.querySelector('.vt-head');
    if (!hd) return;
    var b = mk('button', 'rk-tx-exp', EXP_ICO);
    b.type = 'button';
    b.setAttribute('aria-label', '나 칸 전체화면으로 확대');
    b.setAttribute('title', '전체 확장');
    b.addEventListener('click', function (e) { if (e) { e.preventDefault(); e.stopPropagation(); } paneSolo('talk'); });
    hd.appendChild(b);
  }

  function onPaneAct(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-rka]') : null;
    if (!b) return false;
    var pane = b.closest('.vs-tv');
    var app = pane ? pane.getAttribute('data-app') : '';
    var a = b.getAttribute('data-rka');
    if (a === 'solo') { ev.preventDefault(); ev.stopPropagation(); paneSolo(app); return true; }
    if (a === 'close') {
      ev.preventDefault(); ev.stopPropagation();
      if (app === 'shot' || app === 'vision') closeShot(app);
      else if (app === 'slot4') { EX.slot4.hidden = true; apply(true); }
      else if (app === 'main') { try { if (window.rkVsMin) window.rkVsMin(); } catch (e) {} }
      else { try { window.rkTvClose(app); } catch (e2) {} }
      return true;
    }
    if (a === 'again') {
      ev.preventDefault();
      var fi = $('vt-file');
      if (fi) { try { fi.click(); } catch (e3) {} }
      return true;
    }
    if (a === 'calc') {
      ev.preventDefault();
      try { if (window.rkTvOpen) window.rkTvOpen('doc', { tab: 'calc' }); } catch (e4) {}
      return true;
    }
    return false;
  }
  function closeShot(which) {
    if (which === 'vision') {
      if (EX.vision) EX.vision.hidden = true;
      apply(true);
      return;
    }
    if (EX.shot) EX.shot.hidden = true;
    if (EX.vision) EX.vision.hidden = true;
    var v = EX.vision ? EX.vision.querySelector('#rk-vs-vid-tag') : null;
    if (v) { try { v.pause(); } catch (e) {} }
    apply(true);
    try { if (window.setToast) window.setToast('원래 2분할 화면으로 돌아왔습니다.'); } catch (e2) {}
  }

  /* ══ ⑦ 말로: 2·3·4분할 · 칸 확장 ═════════════════════════════════════════ */
  function onlyTwo() {
    S.intent = 'one'; S.shown = []; S.sig = '';
    closeShot('all');
    cellBack();
    apply(true);
    return true;
  }
  function forceThree() {
    if (shownApps().length) { apply(true); return true; }
    try { if (window.rkTvOpen) window.rkTvOpen('doc', { tab: 'calc' }); } catch (e) { return false; }
    apply(true);
    return true;
  }
  function myCmd(raw) {
    if (!S.on || !isOpen()) return false;
    var s = norm(raw);
    if (!s || s.length > 30) return false;
    if (/^(2분할|이분할|두분할)$/.test(s)) {
      onlyTwo(); say('네, 2분할 — 위 레키, 아래 나 화면입니다.'); return true;
    }
    if (/^(3분할|삼분할|세분할)$/.test(s)) {
      if (forceThree()) say('네, 3분할 — 위에 문서, 아래는 레키와 나, 나란히 폈습니다.');
      return true;
    }
    if (/^(4분할|사분할|네분할)$/.test(s)) {
      if (shotOn()) { apply(true); say('네, 4분할 — 위에 촬영한 사진과 분석 결과, 아래는 레키와 나입니다.'); return true; }
      try { window.rkTvOpen('cam'); } catch (e) {}
      say('4분할은 카메라로 찍은 사진과 분석 결과를 위에 나란히 폅니다. 카메라를 켰으니 [📷]로 찍어 주세요.'); return true;
    }
    if (/(레키|1번)(만|칸)?(크게|확대|전체)|레키만/.test(s)) { paneSolo('main'); say('레키 칸을 전체로 폈습니다. “분할로 복귀”라고 하면 돌아옵니다.'); return true; }
    if (/(채팅|글창|글칸|나칸|내칸|나만)(만)?(크게|확대|전체)/.test(s)) { paneSolo('talk'); say('나 칸을 전체로 폈습니다. “분할로 복귀”라고 하면 돌아옵니다.'); return true; }
    return false;
  }

  /* ══ ⑧ 다른 모듈과 이어 붙이기 ═══════════════════════════════════════════ */
  function wrapGlobals() {
    try {
      var prevCmd = window.rkTvVoiceCmd;
      if (typeof prevCmd === 'function' && !prevCmd._rk622) {
        var c = function () { try { if (myCmd(arguments[0])) return true; } catch (e) {} return prevCmd.apply(this, arguments); };
        c._rk622 = 1; window.rkTvVoiceCmd = c;
      }
    } catch (e0) {}
    try {
      var prevSolo = window.rkTvSolo;
      if (typeof prevSolo === 'function' && !prevSolo._rk622) {
        var sf = function () { S.cell = ''; var r = prevSolo.apply(this, arguments); apply(true); return r; };
        sf._rk622 = 1; window.rkTvSolo = sf;
      }
    } catch (e1) {}
    try {
      var prevUn = window.rkTvUnSolo;
      if (typeof prevUn === 'function' && !prevUn._rk622) {
        var uf = function () { if (S.cell) { cellBack(); return true; } var r = prevUn.apply(this, arguments); apply(true); return r; };
        uf._rk622 = 1; window.rkTvUnSolo = uf;
      }
    } catch (e2) {}
    try {
      var prevBack = window.rkTvBack;
      if (typeof prevBack === 'function' && !prevBack._rk622) {
        var bf = function () { if (S.cell) { cellBack(); return true; } var r = prevBack.apply(this, arguments); apply(true); return r; };
        bf._rk622 = 1; window.rkTvBack = bf;
      }
    } catch (e3) {}
    try {
      var prevClose = window.rkTvClose;
      if (typeof prevClose === 'function' && !prevClose._rk622) {
        var cf = function (app) {
          var r = prevClose.apply(this, arguments);
          try { dropShown(app); S.sig = ''; apply(true); } catch (e) {}
          return r;
        };
        cf._rk622 = 1; window.rkTvClose = cf;
      }
    } catch (eC) {}
    ['rkTvPage', 'rkTvNextPage', 'rkTvPrevPage', 'rkTvChannel'].forEach(function (nm) {
      try {
        var f = window[nm];
        if (typeof f !== 'function' || f._rk622) return;
        var w = function () {
          var r = f.apply(this, arguments);
          try { if (TVviewPage()) ch4Intent(); } catch (e) {}
          return r;
        };
        w._rk622 = 1; window[nm] = w;
      } catch (e0) {}
    });
    try {
      var prevSplit = window.rkTvNavSplit;
      if (typeof prevSplit === 'function' && !prevSplit._rk622) {
        var nf = function () {
          var r = prevSplit.apply(this, arguments);
          try { ch4Intent(); } catch (e) {}
          return r;
        };
        nf._rk622 = 1; window.rkTvNavSplit = nf;
      }
    } catch (eS) {}
    /* 사진을 올리면 촬영 칸과 분석 칸이 함께 뜬다 */
    try {
      var prevFile = window.rkVtOnFile;
      if (typeof prevFile === 'function' && !prevFile._rk622) {
        var ff = function (inp) {
          try { var f = inp && inp.files && inp.files[0]; if (f) S.lastTap = f.name || ''; } catch (e4) {}
          try { takeShot(inp); } catch (e5) {}
          return prevFile.apply(this, arguments);
        };
        ff._rk622 = 1; window.rkVtOnFile = ff;
      }
    } catch (e6) {}
    try {
      var prevBusy = window.rkVtBusy;
      if (typeof prevBusy === 'function' && !prevBusy._rk622) {
        var bf2 = function (t) { try { visionBusy(t); } catch (e7) {} return prevBusy.apply(this, arguments); };
        bf2._rk622 = 1; window.rkVtBusy = bf2;
      }
    } catch (e8) {}
    try {
      var prevEnd = window.rkVtBusyEnd;
      if (typeof prevEnd === 'function' && !prevEnd._rk622) {
        var bf3 = function (t) { try { visionDone(t); } catch (e9) {} return prevEnd.apply(this, arguments); };
        bf3._rk622 = 1; window.rkVtBusyEnd = bf3;
      }
    } catch (e10) {}
  }

  /* ══ ⑨ 시작 ══════════════════════════════════════════════════════════════ */
  function hold() {
    /* 통화 상자·3버튼·도크를 벽 안으로 — 한 그리드에서 분할을 그린다 */
    if (!WALL) return false;
    TALK = VS.querySelector('.vs-talk');
    NAV = $('rk-vs-nav');
    DOCK = VS.querySelector('.vs-dock');
    MAIN = $('vs-tv-main');
    if (!TALK) return false;
    try {
      if (TALK.parentNode !== WALL) WALL.appendChild(TALK);
      if (NAV && NAV.parentNode !== WALL) WALL.appendChild(NAV);
      if (DOCK && DOCK.parentNode !== WALL) WALL.appendChild(DOCK);
    } catch (e) { return false; }
    TALK.style.gridArea = 'talk';
    if (NAV) NAV.style.gridArea = 'nav';
    if (DOCK) DOCK.style.gridArea = 'dock';
    return true;
  }

  function start() {
    if (S.on) return true;
    VS = $('rk-vs');
    WALL = $('vs-wall');
    if (!VS || !WALL) return false;
    if (!hold()) return false;
    VS.classList.add('rk-lay-on');
    VS.setAttribute('data-rklay', '2');
    S.on = 1;
    try { buildExtras(); } catch (e0) {}
    try { buildStageBar(); } catch (eSB) {}
    try { decoPanes(); } catch (e1) {}
    try { decoTalk(); } catch (e2) {}
    try { wrapGlobals(); } catch (e3) {}
    try { bindAll(); } catch (e4) {}
    apply(true);
    try { if (window.rkTvState && window.rkTvState().view === 'page') {} } catch (e5) {}
    return true;
  }

  function bindAll() {
    if (!WALL || WALL._rk622bind) return;
    WALL._rk622bind = 1;
    /* 확장·닫기 버튼은 우리가 먼저 받는다(같은 칸을 다시 누르면 복귀) */
    WALL.addEventListener('click', function (ev) {
      if (!S.on) return;
      onPaneAct(ev);
    }, true);
    /* 칸을 톡 누르면 그 칸이 전체로 — 마지막에 누른 칸은 테두리로 강조 */
    WALL.addEventListener('pointerup', function (ev) {
      if (!S.on) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      var pane = t.closest('.vs-tv');
      if (!pane) return;
      try {
        var olds = WALL.querySelectorAll('.vs-tv.rk-focus');
        for (var i = 0; i < olds.length; i++) olds[i].classList.remove('rk-focus');
        pane.classList.add('rk-focus');
        S.lastTap = pane.getAttribute('data-app') || '';
      } catch (e0) {}
      var app = pane.getAttribute('data-app');
      if (!app || app === 'slot4' || isExtra(pane)) return;
      if (t.closest('button, a, input, select, textarea, iframe, label, .leaflet-container, .leaflet-control, .vt-scroll, .vt-pad, .rk-vs-bd, .vt-tabs, .cctv-list, .yt-grid, .vt-inp')) return;
      paneTap(app);
    }, true);
    try {
      var obs = new MutationObserver(function (recs) {
        /* '이 칸을 펼쳐라'(class af) 가 붙으면 그 칸이 지금 주인공이다 */
        try {
          for (var i = 0; i < recs.length; i++) {
            var t = recs[i].target;
            if (!t || !t.classList || !t.classList.contains('vs-tv')) continue;
            if (!t.classList.contains('af')) continue;
            var app = t.getAttribute('data-app');
            if (app && app !== 'main') { oneIntent(app); break; }
          }
        } catch (eA) {}
        schedule(40);
      });
      obs.observe(WALL, { attributes: true, subtree: true, attributeFilter: ['data-tv', 'hidden', 'style', 'class'] });
      obs.observe(VS, { attributes: true, attributeFilter: ['hidden', 'data-st', 'data-part', 'data-wx'] });
    } catch (e1) {}
  }

  var scheduleT = null;
  function schedule(ms) {
    try { clearTimeout(scheduleT); } catch (e) {}
    scheduleT = setTimeout(function () {
      if (!S.on) return;
      try { if (!hold()) return; } catch (e0) {}
      try { decoPanes(); decoTalk(); } catch (e1) {}
      apply(false);
    }, ms || 60);
  }

  function tick() {
    if (!S.on) {
      if (start()) { /* 첫 시작 */ }
      return;
    }
    try {
      if (!hold()) return;
      decoPanes();
      apply(false);
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  function boot() {
    S.poll = setInterval(tick, 500);
    /* 첫 화면에서 한 번 더(대화방을 열면 곧바로) */
    setTimeout(tick, 120);
  }

  try {
    window.rkSplit = {
      state: function () {
        return { n: S.n || 0, reentry: S.reentry || 0, reentStk: S.reentStk || '', on: S.on, mode: S.mode, cell: S.cell, lay: VS ? VS.getAttribute('data-rklay') : '',
          shot: shotOn(), vision: visOn(), content: contentApps() };
      },
      mode: compute,
      apply: function () { apply(true); },
      two: onlyTwo, three: forceThree,
      ch4: ch4Intent, one: oneIntent,
      solo: paneSolo, back: cellBack,
      guide: setGuide
    };
  } catch (e) {}
})();
