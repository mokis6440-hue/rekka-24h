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
