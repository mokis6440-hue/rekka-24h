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
    try { localStorage.setItem(VOL_KEY, String(v)); } catch (e) {}
    saveMute();
    applyVol();
    paint();
    toast(v === 0 ? '음량 0%' : 'TV 음량 ' + v + '%');
  }
  function toggleMute(label) {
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
