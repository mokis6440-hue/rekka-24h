/* ══════════════════════════════════════════════════════════════════════════════
   rk-v828.js — 55차 미리보기 보조 레이어 (로컬 전용 · 배포 보류 · 커밋/푸시 금지 · worker.js 무수정)
     ② 음성 대화방(#rk816lRoom · 레키 1:1 음성통화 화면) 시간대·날씨별 «실사 배경 영상» (#rk828Bg)
        · 슬롯(무료 실사 영상 10종 · assets/voice-bg/…-portrait.mp4 / ….mp4)
            맑음: dawn(새벽 05~07) · day-clear(낮 07~16) · sunset(노을 16~19) · night-moon(밤 19~05 · 달+별)
            비  : rain-day(낮) · rain-night(밤) · rain(그 외 새벽·노을 공용)
            눈  : snow-night(밤) · snow(그 외)
            흐림: cloudy
        · 현재 «기기 시각»(로컬) + «현재 위치 기상»
            → 기존 앱 위치·날씨 조회(window.__talk.fetchWeather807i — 내 위치 GPS + Open-Meteo)
              재사용 → 없으면 window.__talkBgFx.code → 그래도 없으면 시간대 맑음(clear)
        · 음성방이 «열려 있고 화면에 보일 때만» 로드·재생 (lazy) · 닫히거나 다른 화면이 덮으면 pause + 해제
        · 두 겹 <video> 로 부드럽게 교차 페이드(0.9s) · muted · loop · playsinline
        · v825 .rk825-nochar(레키 숨김) · v825 고품격 이퀄라이저(#rk825EqCv) 그대로 유지
   검증용 API: window.__rk828.state() · setBg(slot|null) · setWeather(w) · setHour(h|null)
              · pick(hour, weather) · bandOf(hour) · wxFromCode(code) · refreshWeather(force) · slots
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk828) return;
  var VERSION = '828';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function cs(el) { try { return el ? getComputedStyle(el) : null; } catch (e) { return null; } }
  function now() { return Date.now(); }
  function rect(el) {
    try {
      if (!el) return null; var r = el.getBoundingClientRect();
      return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) };
    } catch (e) { return null; }
  }

  var BASE = 'assets/voice-bg/voice-bg-';
  var SLOTS = ['dawn', 'day-clear', 'sunset', 'night-moon', 'rain', 'rain-day', 'rain-night', 'snow', 'snow-night', 'cloudy'];
  /* 영상 로드 전 대체 바탕색(밝은 하늘색 번쩍임 방지) */
  var FB = {
    dawn: '#1a2038', 'day-clear': '#123c63', sunset: '#3a1c12', 'night-moon': '#030814',
    rain: '#0c1826', 'rain-day': '#1d2c3c', 'rain-night': '#070d18', snow: '#2a3648', 'snow-night': '#0b1220', cloudy: '#333e4c'
  };
  /* 같은 파일이 없을 때 대신 쓸 슬롯(변형 → 기본) */
  var ALT = { 'rain-day': 'rain', 'rain-night': 'rain', 'snow-night': 'snow' };
  var WEATHER_TTL = 10 * 60 * 1000;      /* 날씨 캐시 10분 */
  var FADE_MS = 900;

  var S = {
    open: false, visible: false, tick: 0, errors: 0,
    slot: '', manual: '', why: '', orient: '', src: '',
    band: '', weather: 'clear', code: null, wxSrc: 'fallback', wxAt: 0, wxPend: false, wxFirst: 0,
    loads: 0, fades: 0, videoErrors: 0, blocked: 0, reduced: false,
    fakeHour: null, fakeWeather: '',
    openAt: 0
  };
  var V = { cur: 'b', token: 0, activeKey: '', timers: [], bound: false };

  /* ── 시간대·날씨 → 슬롯 ─────────────────────────────────────────────── */
  function bandOf(hour) {
    var h = Number(hour);
    if (!isFinite(h)) h = 0;
    if (h >= 5 && h < 7) return 'dawn';
    if (h >= 7 && h < 16) return 'day';
    if (h >= 16 && h < 19) return 'sunset';
    return 'night';
  }
  function hourNow() {
    if (S.fakeHour !== null && S.fakeHour !== undefined && isFinite(Number(S.fakeHour))) return Number(S.fakeHour);
    var d = new Date(); return d.getHours() + d.getMinutes() / 60;
  }
  function bandNow() { return bandOf(hourNow()); }

  function wxFromCode(code) {
    var c = Number(code);
    if (code === null || code === undefined || code === '' || !isFinite(c)) return '';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';                     /* 눈 · 눈 소나기 */
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || (c >= 95 && c <= 99)) return 'rain'; /* 이슬비·비·소나기·뇌우 */
    if (c === 0 || c === 1) return 'clear';
    if (c === 2 || c === 3 || c === 45 || c === 48) return 'cloudy';                     /* 구름·흐림·안개 */
    return '';
  }

  function pickSlot(band, wx) {
    var b = band || 'day';
    var w = wx || 'clear';
    if (w === 'snow') return (b === 'night') ? 'snow-night' : 'snow';
    if (w === 'rain') return (b === 'day') ? 'rain-day' : (b === 'night' ? 'rain-night' : 'rain');
    if (w === 'cloudy') return 'cloudy';
    if (b === 'dawn') return 'dawn';
    if (b === 'day') return 'day-clear';
    if (b === 'sunset') return 'sunset';
    return 'night-moon';
  }

  function orientNow() {
    try { return (window.innerHeight > window.innerWidth) ? 'portrait' : 'landscape'; } catch (e) { return 'portrait'; }
  }
  function urlFor(slot, orient) {
    return BASE + slot + ((orient === 'portrait') ? '-portrait' : '') + '.mp4';
  }
  function isReduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  /* ── 레이어 ──────────────────────────────────────────────────────────── */
  function ensureLayer() {
    var room = id('rk816lRoom'); if (!room) return null;
    var bg = id('rk828Bg');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'rk828Bg'; bg.setAttribute('aria-hidden', 'true');
      bg.innerHTML =
        '<video class="rk828-v rk828-v-a" id="rk828VA" autoplay muted loop playsinline preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<video class="rk828-v rk828-v-b" id="rk828VB" autoplay muted loop playsinline preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<div class="rk828-scrim" id="rk828Scrim" aria-hidden="true"></div>';
      room.appendChild(bg);
      ['rk828VA', 'rk828VB'].forEach(function (kid) {
        var v = id(kid);
        if (!v) return;
        try { v.muted = true; v.defaultMuted = true; v.volume = 0; v.loop = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('loop', ''); } catch (e0) {}
      });
    }
    if (!V.bound) {
      V.bound = true;
      try { window.addEventListener('resize', onResize, { passive: true }); window.addEventListener('orientationchange', onResize, { passive: true }); } catch (e1) {}
    }
    return bg;
  }
  function vid(k) { return id(k === 'a' ? 'rk828VA' : 'rk828VB'); }
  function otherKey(k) { return k === 'a' ? 'b' : 'a'; }

  function releaseV(v) {
    if (!v) return;
    try { v.pause(); } catch (e0) {}
    try { v.classList.remove('is-on'); } catch (e1) {}
    try { v.removeAttribute('src'); v.load(); } catch (e2) {}
  }

  /* ── 영상 전환(교차 페이드) ─────────────────────────────────────────── */
  function showClip(slot, why, depth) {
    if (window.__rk831) return false;   /* v831 배경 레이어가 대신함 */
    depth = depth || 0;
    var room = id('rk816lRoom');
    if (!room) return false;
    if (SLOTS.indexOf(slot) < 0) slot = 'night-moon';
    ensureLayer();
    var orient = orientNow();
    var url = urlFor(slot, orient);
    var oldKey = V.cur, oldV = vid(oldKey);
    var nextKey = otherKey(oldKey), nextV = vid(nextKey);
    var token = ++V.token;
    S.loads++;
    S.slot = slot; S.orient = orient; S.src = url; S.why = why || '';
    room.setAttribute('data-rk828-slot', slot);
    try { room.style.setProperty('--rk828-fb', FB[slot] || '#04101c'); } catch (e0) {}
    room.classList.add('rk828-bg-on');
    V.cur = nextKey;

    try {
      nextV.classList.remove('is-on');
      nextV.muted = true; nextV.defaultMuted = true; nextV.loop = true; nextV.playsInline = true;
      nextV.pause();
      nextV.src = url;
      nextV.load();
    } catch (e1) { S.errors++; return false; }

    var started = false;
    function clearWait() {
      try { nextV.removeEventListener('loadeddata', onReady); nextV.removeEventListener('canplay', onReady); } catch (e) {}
    }
    function fadeIn() {
      if (token !== V.token) return;
      try { nextV.classList.add('is-on'); } catch (e2) {}
      V.activeKey = nextKey; S.fades++;
      /* 이전 영상 — 페이드 아웃 후 pause + 해제 */
      if (oldV && oldV !== nextV) {
        (function (ov, tk) {
          /* 30ms 뒤 이전 영상 페이드 아웃 시작 — 그 사이 새 전환으로 ov 가 다시 활성이면 건드리지 않음 */
          V.timers.push(setTimeout(function () { try { if (ov !== vid(V.cur)) ov.classList.remove('is-on'); } catch (e3) {} }, 30));
          V.timers.push(setTimeout(function () {
            try {
              if (ov === vid(V.cur)) return;          /* 다시 활성 영상으로 재사용됨 — 유지 */
              ov.classList.remove('is-on');
              releaseV(ov);                           /* 페이드 끝 — pause + src 해제 */
            } catch (e4) {}
          }, FADE_MS + 120));
        })(oldV, token);
      }
      try { window.__rk828LastClip = { slot: slot, url: url, at: now(), why: why || '' }; } catch (e5) {}
    }
    function onReady() {
      if (token !== V.token || started) return;
      started = true; clearWait();
      if (isReduced()) {                       /* 모션 최소화 — 첫 프레임만 보여 주고 정지 */
        S.reduced = true;
        try { nextV.currentTime = 0.04; } catch (e0) {}
        try { nextV.pause(); } catch (e1) {}
        fadeIn();
        return;
      }
      S.reduced = false;
      var p = null;
      try { p = nextV.play(); } catch (e2) { p = null; }
      if (p && typeof p.then === 'function') {
        p.then(function () { fadeIn(); }).catch(function () { S.blocked++; fadeIn(); });
      } else fadeIn();
    }
    function onErr() {
      if (token !== V.token) return;
      try { nextV.removeEventListener('error', onErr); } catch (e0) {}
      S.videoErrors++;
      if (depth >= 3) return;
      /* 대체: 변형 → 기본 슬롯, 있으면 반대 방향(세로↔가로) → 시간대 맑음 */
      var fb = ALT[slot] || '';
      if (fb && fb !== slot) { showClip(fb, 'fallback-alt', depth + 1); return; }
      var band = S.band || bandNow();
      var clearSlot = pickSlot(band, 'clear');
      if (clearSlot !== slot) { showClip(clearSlot, 'fallback-clear', depth + 1); return; }
    }
    nextV.addEventListener('loadeddata', onReady);
    nextV.addEventListener('canplay', onReady);
    nextV.addEventListener('error', onErr);
    return true;
  }

  function pauseAll() {
    ['a', 'b'].forEach(function (k) { var v = vid(k); if (v) { try { v.pause(); } catch (e0) {} } });
  }
  function resumeActive() {
    var v = vid(V.cur);
    if (!v || !v.getAttribute('src') || S.reduced) return;
    try { var p = v.play(); if (p && typeof p.catch === 'function') p.catch(function () { S.blocked++; }); } catch (e0) {}
  }
  function stopAll() {
    V.token++;
    ['a', 'b'].forEach(function (k) { releaseV(vid(k)); });
    var room = id('rk816lRoom');
    if (room) {
      room.classList.remove('rk828-bg-on');
      try { room.removeAttribute('data-rk828-slot'); room.style.removeProperty('--rk828-fb'); } catch (e0) {}
    }
    V.activeKey = '';
    S.slot = ''; S.src = ''; S.visible = false;
  }

  function onResize() {
    if (!S.open || !S.slot) return;
    var ori = orientNow();
    if (ori !== S.orient) showClip(S.slot, 'resize');
  }

  /* ── 날씨 ────────────────────────────────────────────────────────────── */
  function finishWeather(code, src) {
    S.wxPend = false; S.wxAt = now();
    var got = false;
    if (code !== null && code !== undefined && code !== '' && isFinite(Number(code))) {
      var w = wxFromCode(Number(code));
      if (w) { S.code = Number(code); S.weather = w; S.wxSrc = src; got = true; }
    }
    if (!got) {
      /* 기존 앱 배경 날씨(window.__talkBgFx.code) 재사용 */
      try {
        var b = window.__talkBgFx;
        if (b && b.code !== null && b.code !== undefined && isFinite(Number(b.code))) {
          var w2 = wxFromCode(Number(b.code));
          if (w2) { S.code = Number(b.code); S.weather = w2; S.wxSrc = 'bgfx'; got = true; }
        }
      } catch (e0) {}
    }
    if (!got) { S.wxSrc = 'fallback-clear'; S.weather = 'clear'; }
    try { window.__rk828Weather = { code: S.code, weather: S.weather, src: S.wxSrc, at: S.wxAt }; } catch (e1) {}
    applyAuto('weather');
  }

  function refreshWeather(force) {
    if (S.wxPend) return false;
    if (!force && S.wxAt && (now() - S.wxAt) < WEATHER_TTL) return false;
    S.wxPend = true;
    var finished = false;
    function once(code, src) { if (finished) return; finished = true; finishWeather(code, src); }
    /* ① 기존 앱 위치·날씨 조회 재사용(내 위치 GPS + Open-Meteo current=weather_code) */
    try {
      if (window.__talk && typeof window.__talk.fetchWeather807i === 'function') {
        Promise.resolve(window.__talk.fetchWeather807i()).then(function (wr) {
          var cur = wr && wr.j && wr.j.current;
          if (cur && typeof cur.weather_code !== 'undefined' && cur.weather_code !== null) { once(cur.weather_code, 'app-weather'); return; }
          once(null, 'app-weather-miss');
        }).catch(function () { once(null, 'app-weather-err'); });
        return true;
      }
    } catch (e0) {}
    /* ② 없으면 Open-Meteo 무료 API 직접(current=weather_code) — 내 위치 */
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function (p) {
          var lat = p.coords.latitude, lng = p.coords.longitude;
          fetch('https://api.open-meteo.com/v1/forecast?latitude=' + Number(lat).toFixed(4) + '&longitude=' + Number(lng).toFixed(4) + '&current=weather_code&timezone=auto', { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { once(j && j.current ? j.current.weather_code : null, 'open-meteo'); })
            .catch(function () { once(null, 'open-meteo-err'); });
        }, function () { once(null, 'geo-denied'); }, { enableHighAccuracy: false, timeout: 5000, maximumAge: 600000 });
        return true;
      }
    } catch (e1) {}
    once(null, 'none');
    return true;
  }

  /* ── 자동 선택 적용 ─────────────────────────────────────────────────── */
  function applyAuto(why) {
    if (!S.open || S.manual) return '';
    var band = bandNow(); S.band = band;
    var wx = S.fakeWeather || S.weather || 'clear';
    var want = pickSlot(band, wx);
    if (want !== S.slot) showClip(want, why || 'auto');
    else if (S.slot) { /* 이미 같은 슬롯 — 그대로 재생 */ }
    return want;
  }

  /* ── 열림/닫힘 감지 ─────────────────────────────────────────────────── */
  function roomVisible() {
    var room = id('rk816lRoom'); if (!room) return false;
    if (!room.classList.contains('is-on')) return false;
    if (room.classList.contains('rk825-away') || room.classList.contains('is-away')) return false;
    var pos = room.getAttribute('data-pos') || '';
    if (pos === 'rk825-away' || pos === 'hidden') return false;
    try { if (window.__rk816lRoom && window.__rk816lRoom.state && window.__rk816lRoom.state().open === false) return false; } catch (e0) {}
    return true;
  }

  function onOpen() {
    if (window.__rk831) return;   /* v831 배경 레이어가 대신함 */
    ensureLayer();
    S.openAt = now();
    S.band = bandNow();
    var slot = S.manual || pickSlot(S.band, S.fakeWeather || S.weather);
    showClip(slot, S.manual ? 'manual' : 'open');
    if (!S.manual) refreshWeather(false);
  }
  function onClose() {
    stopAll();
  }

  function tick() {
    if (window.__rk831) return;   /* v831 배경 레이어가 대신함 */
    try {
      S.tick++;
      var vis = roomVisible();
      if (vis !== S.open) {
        S.open = vis;
        if (vis) onOpen(); else onClose();
      } else if (vis) {
        var a = vid(V.cur);
        if (a && a.getAttribute('src') && a.paused && !S.reduced && !S.blocked) {
          if (S.tick % 12 === 0) resumeActive();
        }
        /* 시간대 경계(05·07·16·19시) 넘어가면 자동 전환 */
        if (!S.manual && S.slot) {
          var b = bandNow();
          if (b !== S.band) { S.band = b; applyAuto('band'); }
        }
      }
      S.visible = vis;
    } catch (e) { S.errors++; }
  }

  /* ── 검증용 API ─────────────────────────────────────────────────────── */
  function state() {
    var room = id('rk816lRoom'), bg = id('rk828Bg'), sc = id('rk828Scrim');
    var a = vid(V.cur), o = vid(otherKey(V.cur));
    var cr = cs(a);
    return {
      ver: VERSION, errors: S.errors, tick: S.tick,
      open: S.open, visible: S.visible,
      bgOn: !!(room && room.classList.contains('rk828-bg-on')),
      slot: S.slot, manual: S.manual, why: S.why, orient: S.orient, src: S.src,
      band: S.band, bandNow: bandNow(), hourNow: hourNow(),
      weather: S.fakeWeather || S.weather, code: S.code, wxSrc: S.wxSrc, wxPend: S.wxPend, wxAt: S.wxAt,
      loads: S.loads, fades: S.fades, videoErrors: S.videoErrors, blocked: S.blocked, reduced: S.reduced || isReduced(),
      layer: bg ? { has: true, disp: cs(bg).display, z: cs(bg).zIndex, rect: rect(bg), fb: (room ? room.style.getPropertyValue('--rk828-fb') : ''), slotAttr: room ? room.getAttribute('data-rk828-slot') : '' } : { has: false },
      scrim: sc ? { has: true, bi: String(cs(sc).backgroundImage).slice(0, 260), rect: rect(sc) } : { has: false },
      active: a ? { key: V.cur, src: a.getAttribute('src') || '', paused: a.paused, readyState: a.readyState, currentTime: a.currentTime, w: a.videoWidth, h: a.videoHeight, muted: a.muted, loop: a.loop, playsInline: a.playsInline, cls: a.className, op: cr ? cr.opacity : '', rect: rect(a) } : null,
      other: o ? { src: o.getAttribute('src') || '', paused: o.paused, op: cs(o) ? cs(o).opacity : '' } : null,
      videos: document.querySelectorAll('#rk816lRoom #rk828Bg video').length,
      decorated: (function () {
        var n = 0; ['rk824Aurora', 'rk824Dust', 'rk824Meteors'].forEach(function (k) { var e = id(k); if (e && cs(e).display !== 'none') n++; });
        var au = room ? room.querySelector(':scope > .rk816s-aurora') : null; if (au && cs(au).display !== 'none') n++;
        var st = room ? room.querySelector(':scope > .rk816s-stars') : null; if (st && cs(st).display !== 'none') n++;
        var sky = room ? room.querySelector(':scope > .rk816l-sky') : null; if (sky && cs(sky).display !== 'none') n++;
        return n;
      })(),
      room: room ? { cls: room.className, bgImg: String(cs(room).backgroundImage).slice(0, 80), bgColor: cs(room).backgroundColor, pos: room.getAttribute('data-pos') } : null,
      nochar: !!(room && room.classList.contains('rk825-nochar')),
      eq: (function () { var c = id('rk825EqCv'); return c ? { has: true, w: c.width, h: c.height, rect: rect(c) } : { has: false }; })()
    };
  }

  window.__rk828 = {
    ver: VERSION, slots: SLOTS.slice(),
    bandOf: bandOf, pick: pickSlot, widget: pickSlot, wxFromCode: wxFromCode,
    state: state,
    /* 수동 미리보기 — setBg('sunset' | 'night-moon' | 'rain-night' | 'snow-night' | 'day-clear' …), null → 자동 복귀 */
    setBg: function (slot) {
      if (slot === null || slot === undefined || slot === '' || slot === 'auto') {
        S.manual = '';
        if (S.open) applyAuto('manual-off');
        return S.slot;
      }
      if (SLOTS.indexOf(slot) < 0) return 'ERR: unknown slot ' + slot;
      S.manual = slot;
      if (S.open) showClip(slot, 'manual');
      return slot;
    },
    setWeather: function (w) {
      if (w === null || w === undefined || w === '' || w === 'auto') { S.fakeWeather = ''; } else { S.fakeWeather = String(w); }
      if (S.open) applyAuto('test-weather');
      return S.fakeWeather || S.weather;
    },
    setHour: function (h) {
      S.fakeHour = (h === null || h === undefined || h === '' || h === 'auto') ? null : Number(h);
      if (S.open) applyAuto('test-hour');
      return hourNow();
    },
    refreshWeather: function (force) { return refreshWeather(force !== false); },
    setWxRaw: function (code, src) { finishWeather(code, src || 'test'); return { weather: S.weather, code: S.code }; },
    resume: resumeActive, pause: pauseAll
  };

  function init() {
    try { setInterval(tick, 200); } catch (e0) {}
    tick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
