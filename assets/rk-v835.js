/* ══════════════════════════════════════════════════════════════════════════════
   rk-v835.js — v835 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정)
     ① 음성 대화방(#rk816lRoom) 투명 «레키» 4상태 레이어(#rk835AlphaLayer)
        · VP9 alpha .webm 4종: idle · listening · speaking · happy
        · 상태 자동(크로스페이드): 말할 때 speaking / 마이크 ON(rec) listening /
          첫 입장 인사 · 긍정 키워드(고마워·잘했어·완료·좋아 …) happy 4초 뒤 복귀 / 기본 idle
        · 지연 로드: 방이 처음 열릴 때 idle 먼저 → 나머지 3종(첫 로딩 속도 보호 · sw CORE 제외)
        · 방 닫으면 즉시 pause (발열·배터리 보호)
     ② 폴백: idle 영상을 24×24 canvas 로 그려 모서리 알파=0 확인(VP9 alpha 재생 가능 판정)
        · 실패/오류(구형 iOS Safari 등) → 정적 투명 PNG(rk-alpha-idle.png) · 그래도 실패 → 기존 화면 유지
        · 알파 확인 전에는 레이어를 표시하지 않는다 → 깨진 검정 네모 0
     ③ 크기·배치: layout() 실측 — 실루엣 표시 폭 = 화면 폭 약 28%(캔버스 35.4% × 실루엣 79% · max 0.354W · v836 28% 축소) · 중앙 하단
        · 상단 자막/헤더/정보줄 · 하단 톡마이크·EL-LED 와 겹침 0 · pointer-events:none
     ④ 긴급 실폰 버그(2026-12-25 07:35)
        · 다크모드 입력창 글씨·커서는 rk-v835.css ④ + 여기서는 대비 실측용 아님
        · kb-open 첫 인사 말풍선 다시 보이게(css) + 말풍선 없으면 안내 1개 + 스크롤 맨 아래
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk835) return;
  var V = '835';
  var BASE = 'assets/rekki-alpha/';
  var SRC = {
    idle: BASE + 'rk-alpha-idle.webm',
    listening: BASE + 'rk-alpha-listening.webm',
    speaking: BASE + 'rk-alpha-speaking.webm',
    happy: BASE + 'rk-alpha-happy.webm',
    /* v860z 63 — 누적 투명 VP9 alpha .webm 12편(rain_drops·searching 포함) 상황별 반응 */
    rain: BASE + 'rk-alpha-rain_drops.webm',
    snow: BASE + 'rk-alpha-snow-20261227.webm',
    searching: BASE + 'rk-alpha-searching.webm',
    calc: BASE + 'rk-alpha-thinking.webm',
    cheer: BASE + 'rk-alpha-cheer.webm',
    empathy: BASE + 'rk-alpha-sad_empathy.webm',
    alert: BASE + 'rk-alpha-sirens_alert.webm',
    peek: BASE + 'rk-alpha-mic_peek_out.webm',
    brake: BASE + 'rk-alpha-mic_dive_brake.webm',
    earmuffs: BASE + 'rk-alpha-earmuffs-20261227.webm'
  };
  var SIT_STATES = ['rain', 'snow', 'searching', 'calc', 'cheer', 'empathy', 'alert', 'peek', 'brake'];
  var SIT_KW = [
    ['alert', /(사고|긴급|위험|경고|조심|구난|전복|화재|폭발|큰일|응급)/],
    ['empathy', /(힘들|아휴|슬퍼|슬프|위로|괜찮|걱정|죄송|미안|아쉽|속상)/],
    ['cheer', /(화이팅|응원|잘\s*했|수고했|최고|축하|성공|완료|해냈|잘\s*됐|멋져)/],
    ['rain', /(비\s*(?:가\s*)?(?:오|와|내리)|우산|장마|소나기|폭우)/],
    ['snow', /(눈\s*(?:이\s*)?(?:오|와|내리)|빙판|제설|눈길|대설|폭설)/],
    ['calc', /(요금|견적|계산|얼마|비용|운임|단가|할증)/],
    ['searching', /(위치|어디|찾아|검색|주소|경로|길\s*안내|CCTV|씨씨티브이)/],
    ['brake', /(정지|멈춰|멈춰요|잠깐|정차|대기해)/],
    ['peek', /(뭐야|뭐지|궁금|혹시|어떻게|왜\s*그래)/]
  ];
  var FB_IMG = BASE + 'rk-alpha-idle.png';
  var HAPPY_MS = 4000;
  /* 실루엣 bbox 비율 (1024² 캔버스 실측 · 4종 합집합: x 10.5~89.5% · y 16.2~82.8%) */
  var FX = 0.105, FY = 0.162, FX2 = 0.895, FY2 = 0.828, FH = 0.666;
  var POS_RE = /(고마워|고맙|감사|잘\s*했|완료|좋아|좋아요|굿|최고|반가워|반갑|안녕|축하|사랑|기뻐|신나|메리\s*크리스마스)/;

  var S = {
    room: null, layer: null, img: null, vids: {},
    cur: '', base: 'idle',
    alphaOK: false, fb: false, ready: false,
    started: false, loadTimer: 0, pauseTimer: 0,
    happyUntil: 0, happyWhy: '',
    roomOn: false, openHappyDone: false,
    lastUser: '', lastAi: '',
    sit: '', sitUntil: 0, sitWhy: '',
    failed: {},
    lay: {}, logs: []
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function log(k, v) { try { S.logs.push({ k: k, v: v, at: now() }); if (S.logs.length > 40) S.logs.shift(); window['__rk835' + k] = v; } catch (e0) {} }

  /* ══ 레이어 생성 (최초 1회) ══════════════════════════════════════════════════ */
  function ensureLayer() {
    var room = id('rk816lRoom');
    if (!room) return null;
    S.room = room;
    if (S.layer && S.layer.parentNode === room) return S.layer;
    var lay = id('rk835AlphaLayer');
    if (!lay) {
      lay = document.createElement('div');
      lay.id = 'rk835AlphaLayer';
      lay.setAttribute('aria-hidden', 'true');
      var h = '';
      ['idle', 'listening', 'speaking', 'happy'].forEach(function (st) {
        h += '<video class="rk835-v" id="rk835V_' + st + '" data-state="' + st + '" muted playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>';
      });
      SIT_STATES.forEach(function (st) {
        h += '<video class="rk835-v" id="rk835V_' + st + '" data-state="' + st + '" muted playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>';
      });
      h += '<img id="rk835AlphaImg" alt="" draggable="false" decoding="async">';
      lay.innerHTML = h;
      var center = id('rk816uCenter'), end = id('rk816lRoomEnd');
      if (center && center.parentNode === room) room.insertBefore(lay, center);
      else if (end && end.parentNode === room) room.insertBefore(lay, end);
      else room.appendChild(lay);
    }
    S.layer = lay;
    S.img = id('rk835AlphaImg');
    S.vids = {};
    ['idle', 'listening', 'speaking', 'happy'].concat(SIT_STATES).forEach(function (st) {
      var v = id('rk835V_' + st);
      S.vids[st] = v;
      if (v && !v.__rk835E) {
        v.__rk835E = 1;
        v.addEventListener('error', function () { onVidErr(st); });
      }
    });
    if (S.img && !S.img.__rk835E) {
      S.img.__rk835E = 1;
      S.img.addEventListener('error', function () { if (S.fb) { S.fb = false; S.ready = false; room.classList.remove('rk835-fb'); log('FallbackFail', { at: now() }); } });
    }
    return lay;
  }

  function loadState(st) {
    var v = S.vids[st];
    if (!v || v.getAttribute('data-loaded') === '1') return v;
    v.setAttribute('data-loaded', '1');
    v.preload = 'auto';
    v.src = SRC[st];
    try { v.load(); } catch (e0) {}
    return v;
  }

  /* ══ VP9 alpha 실제 재생 가능 판정 — 24×24 캔버스 모서리 픽셀 알파 ═══════════ */
  function verifyAlpha(v, cb) {
    var done = false;
    function finish(ok) { if (done) return; done = true; cb(ok); }
    try {
      if (!v || v.readyState < 2) { finish(false); return; }
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d');
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(1, 1, 1, 1).data;
      var a = d[3];
      log('AlphaProbe', { corner: [d[0], d[1], d[2], d[3]], at: now() });
      finish(a <= 8);
    } catch (e) { finish(false); }
    setTimeout(function () { finish(false); }, 1500);
  }

  function enterAlpha() {
    if (S.alphaOK) return;
    S.alphaOK = true; S.fb = false; S.ready = true;
    var room = S.room || id('rk816lRoom');
    if (!room) return;
    room.classList.remove('rk835-fb');
    room.classList.add('rk835-on');
    log('AlphaOn', { at: now(), fb: false });
    onReady();
  }

  function enterFallback(why) {
    if (S.fb || S.alphaOK) return;
    var room = S.room || id('rk816lRoom');
    if (!room || !S.img) return;
    // 정적 투명 PNG 로드 성공해야 fb 표시 (실패 시 기존 화면 유지 — 검정 네모 0)
    var probe = new Image();
    probe.onload = function () {
      S.fb = true; S.ready = true;
      try { S.img.src = FB_IMG; } catch (e0) {}
      room.classList.remove('rk835-on');
      room.classList.add('rk835-fb');
      Object.keys(S.vids).forEach(function (k) { try { S.vids[k].pause(); } catch (e1) {} });
      log('FallbackOn', { why: why || '', at: now() });
      onReady();
    };
    probe.onerror = function () {
      S.fb = false; S.ready = false;
      room.classList.remove('rk835-on', 'rk835-fb');
      log('FallbackFail', { why: why || '', at: now() });
    };
    probe.src = FB_IMG;
  }

  function onReady() {
    layout();
    if (S.roomOn && !S.openHappyDone) {
      S.openHappyDone = true;
      triggerHappy(HAPPY_MS, 'enter');
    }
    sync(true);
  }

  function onVidErr(st) {
    S.failed[st] = 1;
    log('VidErr', { st: st, at: now() });
    if (st === 'idle') { enterFallback('idle-error'); return; }
    if (S.cur === st) { setDesired('idle'); }
  }

  /* ══ 최초 열림: lazy load — idle 먼저, 나머지는 0.9초 뒤 ═══════════════════ */
  function startLoad() {
    if (S.started) return;
    S.started = true;
    if (window.__rk836 && window.__rk836.lowNet && window.__rk836.lowNet()) { enterFallback('low-net'); return; }   /* v836 — saveData/2G 는 webm 다운로드 없이 정지 PNG */
    var v = loadState('idle');
    if (!v) return;
    function probeNow() { verifyAlpha(v, function (ok) { if (ok) enterAlpha(); else enterFallback('alpha-unsupported'); }); }
    if (v.readyState >= 2) probeNow();
    else {
      v.addEventListener('loadeddata', function once() { v.removeEventListener('loadeddata', once); probeNow(); });
      /* 첫 프레임이 늦어도 play() 시도 — 실제 브라우저는 muted autoplay 허용 */
      try { var p = v.play(); if (p && p.catch) p.catch(function () { setTimeout(function () { if (!S.alphaOK && !S.fb && !S.failed.idle) probeNow(); }, 1200); }); } catch (e) {}
    }
    clearTimeout(S.loadTimer);
    S.loadTimer = setTimeout(function () {
      if (!S.room || !S.room.classList.contains('is-on')) return;   /* 아직 방이 닫혔으면 다음 열림에 */
      ['listening', 'speaking', 'happy'].forEach(function (st) { loadState(st); });
    }, 900);
  }

  /* ══ 상태 전환 (크로스페이드) ════════════════════════════════════════════════ */
  function baseState() {
    var st = (window.__talk && window.__talk.state) || {};
    if (st.speaking) return 'speaking';
    if (st.rec) return 'listening';
    if (st.thinking || st.busy) return 'listening';
    return 'idle';
  }

  function setDesired(name) {
    if (!S.ready) return;
    if (!SRC[name] || S.failed[name]) name = 'idle';
    if (name === S.cur) return;
    S.cur = name;
    if (S.fb) {
      if (S.layer) S.layer.setAttribute('data-state', name);
      log('State', { st: name, fb: true, at: now() });
      return;
    }
    Object.keys(S.vids).forEach(function (k) {
      var v = S.vids[k];
      if (!v) return;
      if (k === name) {
        if (!v.getAttribute('data-loaded')) loadState(k);
        v.classList.add('is-on');
        try {
          if (k !== 'idle' || v.paused) {
            if (k !== 'idle') v.currentTime = 0;
            var p = v.play(); if (p && p.catch) p.catch(function () {});
          }
        } catch (e0) {}
      } else {
        v.classList.remove('is-on');
      }
    });
    clearTimeout(S.pauseTimer);
    S.pauseTimer = setTimeout(function () {
      Object.keys(S.vids).forEach(function (k) {
        if (k !== S.cur) { try { S.vids[k].pause(); } catch (e1) {} }
      });
    }, 480);
    if (S.layer) S.layer.setAttribute('data-state', name);
    log('State', { st: name, fb: false, at: now() });
  }

  function triggerHappy(ms, why) {
    S.happyUntil = now() + (ms || HAPPY_MS);
    S.happyWhy = why || '';
    log('Happy', { why: S.happyWhy, ms: ms || HAPPY_MS, at: now() });
    return true;
  }

  function sitMatch(txt) {
    var s = String(txt || ''); if (!s) return '';
    for (var i = 0; i < SIT_KW.length; i++) if (SIT_KW[i][1].test(s)) return SIT_KW[i][0];
    return '';
  }
  function sitWeather() {
    try { var w = window.__rekkiWeatherState || null; if (w && w.kind === 'rain') return 'rain'; if (w && w.kind === 'snow') return 'snow'; } catch (e0) {}
    return '';
  }
  function sync(force) {
    var room = S.room || id('rk816lRoom');
    if (!room) return;
    var on = room.classList.contains('is-on');
    if (on && !S.roomOn) {
      S.roomOn = true;
      S.openHappyDone = false;
      S.lastUser = ''; S.lastAi = '';
      ensureLayer();
      if (!S.started) startLoad();
      /* 다시 열 때도 첫 입장 인사(happy) — 최초 판정 전이면 onReady() 가 맡는다 */
      if (S.ready) { S.openHappyDone = true; triggerHappy(HAPPY_MS, 'enter'); }
    } else if (!on && S.roomOn) {
      S.roomOn = false;
      S.cur = ''; S.happyUntil = 0; S.openHappyDone = false;
      Object.keys(S.vids).forEach(function (k) { try { S.vids[k].pause(); } catch (e0) {} if (S.vids[k]) S.vids[k].classList.remove('is-on'); });
      if (S.layer) S.layer.setAttribute('data-state', '');
      log('RoomPause', { at: now() });
      return;
    }
    if (!on || !S.ready) return;

    /* 자막 텍스트 → 긍정 키워드 happy */
    try {
      var rs = (window.__rk816s && window.__rk816s.state) ? window.__rk816s.state() : null;
      if (rs) {
        var u = String(rs.lastUser || ''), a = String(rs.lastAi || '');
        if (u !== S.lastUser) {
          var du = u.indexOf(S.lastUser) === 0 ? u.slice(S.lastUser.length) : u;
          if (S.lastUser === '' && S.lastAi === '' && du && du === u && POS_RE.test(du) && !S.openHappyDone) { /* 첫 인사 중복 방지 */ }
          else if (du && POS_RE.test(du)) triggerHappy(HAPPY_MS, 'kw-user');
          var su = du ? sitMatch(du) : '';
          if (su) { S.sit = su; S.sitWhy = 'user'; S.sitUntil = now() + 4500; log('Sit', { st: su, why: 'user', at: now() }); }
          S.lastUser = u;
        }
        if (a !== S.lastAi) {
          var da = a.indexOf(S.lastAi) === 0 ? a.slice(S.lastAi.length) : a;
          if (da && POS_RE.test(da)) triggerHappy(HAPPY_MS, 'kw-ai');
          var sa = da ? sitMatch(da) : '';
          if (sa) { S.sit = sa; S.sitWhy = 'ai'; S.sitUntil = now() + 4500; log('Sit', { st: sa, why: 'ai', at: now() }); }
          S.lastAi = a;
        }
      }
    } catch (e1) {}

    var t = now();
    if (S.happyUntil && t >= S.happyUntil) S.happyUntil = 0;
    if (S.sitUntil && t >= S.sitUntil) { S.sit = ''; S.sitUntil = 0; }
    var base = baseState();
    var want;
    if (base === 'speaking' || base === 'listening') want = base;
    else if (S.happyUntil) want = 'happy';
    else if (sitWeather()) want = sitWeather();
    else if (S.sit && S.sitUntil) want = S.sit;
    else want = base;
    if (want !== S.cur || force) setDesired(want);
  }

  /* ══ 배치 실측 — 상단(자막·헤더·정보줄) / 하단(톡마이크·EL-LED)과 겹침 0 ════ */
  function visRect(el) {
    if (!el) return null;
    try {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return null;
      var r = el.getBoundingClientRect();
      if (!r || r.width < 1 || r.height < 1) return null;
      return r;
    } catch (e0) { return null; }
  }

  function layout() {
    var room = S.room || id('rk816lRoom');
    if (!room || !S.ready || !room.classList.contains('is-on')) return;
    var rr = room.getBoundingClientRect();
    var W = rr.width || window.innerWidth, H = rr.height || window.innerHeight;
    var mic = id('rk816uMicWrap') || id('rk816uMic');
    var mcs = mic ? getComputedStyle(mic) : null;
    if (mic && (mcs.display === 'none' || mcs.visibility === 'hidden')) {
      room.style.removeProperty('--rk835-s'); room.style.removeProperty('--rk835-bottom'); room.style.removeProperty('--rk835-submax');
      return;
    }
    var mr = mic ? mic.getBoundingClientRect() : null;
    if (!mr || mr.height < 4) return;
    var controlsTop = mr.top - rr.top;

    var sub = id('rk816sSub');
    var sr = (sub && !sub.hidden) ? visRect(sub) : null;
    var info = id('rk831Info');
    var ir = (info && !info.hidden) ? visRect(info) : null;
    var alertEl = id('rk831Alert');
    var ar = (alertEl && !alertEl.hidden) ? visRect(alertEl) : null;
    var topEls = [document.querySelector('#rk816lRoom .rk816s-top')];
    if (sr) topEls.push(sub);
    if (ir) topEls.push(info);
    if (ar) topEls.push(alertEl);
    var topLimit = 0;
    topEls.forEach(function (e) {
      var r = visRect(e);
      if (r) { var b = r.bottom - rr.top; if (b < controlsTop - 24) topLimit = Math.max(topLimit, b); }
    });
    topLimit += 10;

    /* v836 — 사용자 확정 «28%»: 실루엣(79%)이 화면 폭의 28%가 되도록 캔버스 폭 상한 0.28/0.79 = 0.354W (rk-v835 0.481W → 0.354W 한 줄 조정) */
    var sByW = Math.min(0.354 * W, 0.62 * H, 720);
    var avail = Math.max(100, controlsTop - 8 - topLimit);
    var sByH = avail / FH;
    var size = Math.max(110, Math.min(sByW, sByH));
    var visualBottom = controlsTop - 8;
    var visualTop = visualBottom - FH * size;
    /* 캔버스(1024²) 아래 투명 여백 = (1 - FY2) × size → 캔버스 bottom 을 실루엣 아래끝에 맞춘다 */
    var canvasBottom = visualBottom + (1 - FY2) * size;
    var bottomOff = Math.max(0, H - canvasBottom);

    var subTopY = sr ? (sr.top - rr.top) : 58;
    var subMax = Math.max(96, Math.floor(visualTop - 10 - subTopY));
    /* v839 — 일몰·물때 정보·경고를 화면 맨 위(자막 «위»)로 올림 → 자막 아래에 있을 때만 높이 제한(위에 있으면 제한하지 않음) */
    var subBotAbs = sr ? sr.bottom : 0;
    if (sr && ir && ir.top >= subBotAbs - 2) subMax = Math.min(subMax, Math.max(60, Math.floor((ir.top - rr.top) - 10 - subTopY)));
    if (sr && ar && ar.top >= subBotAbs - 2) subMax = Math.min(subMax, Math.max(60, Math.floor((ar.top - rr.top) - 10 - subTopY)));

    room.style.setProperty('--rk835-s', Math.round(size) + 'px');
    room.style.setProperty('--rk835-bottom', Math.round(bottomOff) + 'px');
    room.style.setProperty('--rk835-submax', subMax + 'px');

    /* v816y 스크롤 영역도 같은 한도로 (넘치면 «↓ 더 보기» 동작 유지) */
    try {
      var sc = id('rk816yScroll');
      if (sc && sub && sr) {
        var cs = getComputedStyle(sub);
        var chrome = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
        var allowInner = Math.max(40, subMax - chrome);
        var curMax = parseFloat(sc.style.maxHeight || '0');
        if (!curMax || curMax > allowInner + 1) {
          sc.style.maxHeight = allowInner + 'px';
          if (window.__rk816y && window.__rk816y.updateMore) { try { window.__rk816y.updateMore(); } catch (eM) {} }
        }
      }
    } catch (e2) {}

    S.lay = { s: Math.round(size), bottom: Math.round(bottomOff), submax: subMax, controlsTop: Math.round(controlsTop), topLimit: Math.round(topLimit), vw: Math.round(W), vh: Math.round(H) };
  }

  /* ══ 긴급 ② kb-open — 말풍선 없으면 안내 1개 · 스크롤 맨 아래 ═══════════════ */
  var KB = { was: false, n: -1 };
  function scrollBottomSoon(bub) {
    var go = function () { try { bub.scrollTop = bub.scrollHeight; } catch (e0) {} };
    go();
    try { requestAnimationFrame(go); } catch (e1) {}
    setTimeout(go, 90);
    setTimeout(go, 280);
  }
  function kbGuard() {
    var root = id('talkRoot');
    if (!root) return;
    var open = root.classList.contains('kb-open');
    if (!open) { KB.was = false; return; }
    var bub = id('bubbles');
    if (!bub) return;
    var msgs = bub.querySelectorAll('.tr-msg');
    if (!msgs.length && window.__talk && typeof window.__talk.addBubble === 'function') {
      try { window.__talk.addBubble('ai', '무엇이든 물어보세요! 견인 요금·CCTV·길 안내까지 바로 도와드려요.'); msgs = bub.querySelectorAll('.tr-msg'); } catch (e0) {}
    }
    if (!KB.was || msgs.length !== KB.n) {
      KB.n = msgs.length;
      scrollBottomSoon(bub);
      log('KbBottom', { n: msgs.length, at: now() });
    }
    KB.was = true;
  }

  /* ══ 틱 ══════════════════════════════════════════════════════════════════════ */
  var TICK = 0;
  function tick() {
    TICK++;
    try { sync(); } catch (e0) {}
    try { if (S.roomOn && S.ready) layout(); } catch (e1) {}
    try { kbGuard(); } catch (e2) {}
  }

  function init() {
    try { setInterval(tick, 120); } catch (e0) {}
    window.addEventListener('resize', function () { try { layout(); } catch (e) {} });
    window.addEventListener('load', function () { try { tick(); } catch (e) {} });
    try { if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { try { layout(); } catch (e) {} }); } catch (e1) {}
    tick();
  }

  window.__rk835 = {
    version: V,
    src: SRC, srcAll: SRC, srcCount: Object.keys(SRC).length, sitStates: SIT_STATES.slice(), fbImg: FB_IMG, happyMs: HAPPY_MS,
    triggerHappy: function (ms) { return triggerHappy(ms || HAPPY_MS, 'api'); },
    layout: layout,
    sync: function () { sync(true); },
    tick: tick,
    state: function () {
      var room = id('rk816lRoom'), lay = id('rk835AlphaLayer');
      var vr = {};
      Object.keys(S.vids).forEach(function (k) {
        var v = S.vids[k];
        if (!v) { vr[k] = null; return; }
        var on = v.classList.contains('is-on');
        var r = lay ? lay.getBoundingClientRect() : null;
        vr[k] = { loaded: v.getAttribute('data-loaded') || '', on: on, paused: v.paused, readyState: v.readyState, ct: Math.round((v.currentTime || 0) * 100) / 100, w: v.videoWidth, h: v.videoHeight,
          opacity: getComputedStyle(v).opacity, rect: r ? { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null };
      });
      var lr = lay ? lay.getBoundingClientRect() : null;
      var vis = lr ? { l: Math.round(lr.left + FX * lr.width), t: Math.round(lr.top + FY * lr.height), r: Math.round(lr.left + FX2 * lr.width), b: Math.round(lr.top + FY2 * lr.height), w: Math.round((FX2 - FX) * lr.width), h: Math.round((FY2 - FY) * lr.height) } : null;
      return {
        roomOn: S.roomOn, alphaOK: S.alphaOK, fb: S.fb, ready: S.ready, cur: S.cur,
        sit: S.sit, sitUntil: S.sitUntil, sitWhy: S.sitWhy, sitStates: SIT_STATES.slice(), srcCount: Object.keys(SRC).length,
        base: baseState(), happyActive: !!(S.happyUntil && now() < S.happyUntil), happyLeft: S.happyUntil ? Math.max(0, S.happyUntil - now()) : 0, happyWhy: S.happyWhy,
        vids: vr, layerRect: lr ? { l: Math.round(lr.left), t: Math.round(lr.top), w: Math.round(lr.width), h: Math.round(lr.height) } : null,
        visualRect: vis,
        lay: Object.assign({}, S.lay),
        roomCls: room ? room.className : '',
        px: { s: room ? room.style.getPropertyValue('--rk835-s') : '', bottom: room ? room.style.getPropertyValue('--rk835-bottom') : '', submax: room ? room.style.getPropertyValue('--rk835-submax') : '' },
        kbOpen: !!(id('talkRoot') && id('talkRoot').classList.contains('kb-open')),
        logs: S.logs.slice(-12)
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
