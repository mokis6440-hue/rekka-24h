/*! rk-v824.js — v824 통합 미리보기 (로컬 전용 · 커밋·푸시/배포 없음 · worker.js 무수정 · HEAD 9847191 유지)
   ┌ ① «말로 다 한다» 음성방(#rk816lRoom) 레키 다듬기 (사용자 확정: 파란 타원 제거 · 원형 안 중복 제거)
   │    · 문어발 팔/다리(파란 타원)·기호 배지 제거 → 원조 몸통 바운스 + 투명 손(rekki-mascot/rekki_hair_official.webp) 흔들기 +
   │      눈 깜빡임 + 큰 눈/립싱크 + 타이어 굴리기만 깔끔하게
   │    · 원형 안 미니 얼굴: 흰 원형 배경 0px — 투명 아트(rekki-mascot/rekki_hair_official.webp)를 오로라 위에 그대로 얹음
   │    · 레키가 원형 밖으로 나갔을 때(rk824-away): 원 안 중복 레키 숨기고 깔끔한 마이크 아이콘만
   ├ ② 살아 숨 쉬는 모드 (#166010·#166030·#166041)
   │    · 오로라 배경 다층 그라디언트 파동 + 빛 방울(dust) + 대각선 유성(별똥별) — 전부 transform/opacity
   │    · 투명 레키 잔잔한 호흡 · 경광등 미세 반짝임 · 바닥 그림자 호흡 · 원형 링 주변 리플 · 상태별 EL-LED 생동감
   ├ ③ 전면 화면 노출 시 플로팅 톡/마이크(#rk824Fab) + 톡 자동 마이크
   │    · 유튜브·카메라·문서 등 전면 화면이 음성방을 덮어도 반투명 플로팅 톡/마이크 버튼을 항상 위에(가려짐 0px)
   │    · 듣는(녹음) 중엔 선명한 빨강 «● LIVE» + 빨간 펄스 링 · 방이 닫히면 깔끔히 숨김
   │    · 말이 끊기면(무음·인식 종료) 자동으로 마이크를 다시 켠다
   └ ④ 실행 알림음 (#165918) — window.rk824Beep('start'|'stop') · Web Audio 합성(외부 음원 0) · 막히면 조용히 스킵
   · 기존 레이어(rk-v816l/s/t/u/x · rk-v823) 무수정 — 덧씌우기 보조 레이어 · history/LIFO 손대지 않음
   · pointer-events:none(레키 무대) · prefers-reduced-motion 존중 */
(function () {
  'use strict';
  if (window.__rk824) return;
  var V = '824';
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function log(k, v) { try { window['__rk824' + k] = v; } catch (e) {} }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function tstate() { try { var t = talk(); return (t && t.state) || {}; } catch (e) { return {}; } }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 실행 알림음 — Web Audio 합성 비프 (외부 음원 0 · 클릭 이벤트 안에서 재생)
     ══════════════════════════════════════════════════════════════════════════ */
  var AC = null;
  function audioCtx() {
    try {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AC = new C();
      }
      if (AC.state === 'suspended') { try { var pr = AC.resume(); if (pr && pr['catch']) pr['catch'](function () {}); } catch (e0) {} }
      return AC;
    } catch (e1) { return null; }
  }
  function beep(kind) {
    kind = kind || 'start';
    try {
      if (window.__rk824NoBeep) { log('BeepSkip', { kind: kind, why: 'muted-flag', at: now() }); return false; }
      var ctx = audioCtx();
      if (!ctx) { log('BeepSkip', { kind: kind, why: 'no-audiocontext', at: now() }); return false; }
      var t = ctx.currentTime + 0.01;
      function tone(f, t0, dur, type, gain) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(gain || 0.1, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + dur + 0.03);
      }
      if (kind === 'stop') {          /* 정지: 짧은 하강 톤 */
        tone(784, t, 0.11, 'sine', 0.085);
        tone(523, t + 0.09, 0.16, 'sine', 0.075);
      } else if (kind === 'live') {   /* LIVE 시작: 밝은 두 음 상승 */
        tone(880, t, 0.09, 'sine', 0.09);
        tone(1318, t + 0.08, 0.12, 'sine', 0.09);
      } else {                        /* 시작: 짧고 깔끔한 두 음 */
        tone(659, t, 0.09, 'sine', 0.09);
        tone(988, t + 0.085, 0.13, 'sine', 0.09);
      }
      var lg = window.__rk824BeepLog = window.__rk824BeepLog || [];
      lg.push({ kind: kind, at: now(), state: ctx.state });
      if (lg.length > 20) lg.splice(0, lg.length - 20);
      return true;
    } catch (e2) { log('BeepSkip', { kind: kind, why: 'error', at: now() }); return false; }
  }
  window.rk824Beep = beep;

  /* ══════════════════════════════════════════════════════════════════════════
     ① 음성방 레키 — 원조 몸통 바운스 · 손 · 눈 · 입 · 타이어 (파란 타원 0)
     ══════════════════════════════════════════════════════════════════════════ */
  var ACT_MS = {
    greet: 1900, bow: 1050, wave: 1400, happy: 1500, surprise: 1100, sad: 1700, nod: 1000,
    hazard: 1600, tire: 1600, wiggle: 1500, spin: 1000, look: 1250, run: 1100
  };
  var S = {
    on: false, raf: 0, auto: true, hold: false,
    W: 0, H: 0, aw: 172, ah: 128, x: 0, y: 0, tx: 0, ty: 0, moving: false, dir: 1,
    homeX: 0, homeY: 0, micCx: 0, micCy: 0, micR: 60,
    act: '', actUntil: 0, holdUntil: 0, nextThink: 0, nextBlink: 0, nextGreet: 0,
    blinkTimer: 0, blinkCount: 0, lastBlinkAt: 0, curSt: '', lastReactAt: 0,
    away: false, lastTs: 0, errors: 0, steps: 0, lastU: '', lastA: '', lastTextAt: 0, lastTf: ''
  };
  var A = null;
  var roomRef = null, micRef = null, subRef = null, subATx = null, subUTx = null, obs = null;

  function ensureActor() {
    var room = id('rk816lRoom');
    if (!room) return false;
    roomRef = room;
    if (!A || A.parentNode !== room) {
      var el = id('rk824Actor');
      if (!el) {
        el = document.createElement('div');
        el.id = 'rk824Actor'; el.className = 'rk824-actor';
        el.setAttribute('data-act', 'idle'); el.setAttribute('data-st', 'idle');
        el.setAttribute('aria-hidden', 'true');
        /* 파란 타원(문어발 팔·다리)·배지 없음 — 몸통·그림자·눈꺼풀·큰눈·입·손·타이어·경광등 미세반짝만 */
        el.innerHTML =
          '<span class="rk824-shadow"></span>' +
          '<span class="rk824-body">' +
            '<img class="rk824-img" id="rk824Img" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">' +
            '<span class="rk824-beacon"></span>' +
            '<span class="rk824-lid l"></span><span class="rk824-lid r"></span>' +
            '<span class="rk824-bige l"><i></i></span><span class="rk824-bige r"><i></i></span>' +
            '<span class="rk824-mouth"></span>' +
            '<span class="rk824-hand"></span>' +
          '</span>' +
          '<span class="rk824-tire"></span>';
        room.appendChild(el);
      } else {
        try { el.parentNode.removeChild(el); } catch (e0) {}
        room.appendChild(el);
      }
      A = el;
    }
    micRef = id('rk816uMic'); subRef = id('rk816sSub');
    subATx = id('rk816sSubATx'); subUTx = id('rk816sSubUTx');
    /* v824 (#165990) — 원형 안 레키는 흰 배경 아트(webp) 대신 투명 아트(rekki-mascot/rekki_hair_official.webp) */
    var av = id('rk816uAv');
    if (av) {
      var srcNow = String(av.getAttribute('src') || '');
      if (srcNow.indexOf('rekki-3d-body') < 0) { try { av.src = 'assets/rekki-mascot/rekki_hair_official.webp'; av.setAttribute('data-rk824-transparent', '1'); } catch (e2) {} }
    }
    bindSubObs();
    return true;
  }

  function layout() {
    var room = roomRef || id('rk816lRoom');
    if (!room) return;
    S.W = room.clientWidth || 412; S.H = room.clientHeight || 915;
    S.aw = Math.round(clamp(Math.min(S.W * 0.42, S.H * 0.34), 120, 280));
    S.ah = Math.round(S.aw * 380 / 512);
    if (A) A.style.setProperty('--w', S.aw + 'px');
    var rr = room.getBoundingClientRect();
    var mic = id('rk816uMic');
    if (mic) {
      var r = mic.getBoundingClientRect();
      S.micCx = r.left - rr.left + r.width / 2;
      S.micCy = r.top - rr.top + r.height / 2;
      S.micR = r.width / 2;
    } else { S.micCx = S.W / 2; S.micCy = S.H / 2; S.micR = S.W * 0.2; }
    S.homeX = Math.round(S.micCx - S.aw / 2);
    S.homeY = Math.round(S.micCy - S.ah / 2);
    log('Layout', { W: S.W, H: S.H, aw: S.aw, ah: S.ah, hx: S.homeX, hy: S.homeY, at: now() });
  }
  function limits() {
    var top = 92;
    try { if (subRef && !subRef.hidden) top = Math.max(top, Math.round(subRef.getBoundingClientRect().bottom) + 8); } catch (e0) {}
    var bot = S.H - S.ah - 14;
    return { top: top, bot: Math.max(top + 20, bot), left: 6, right: Math.max(12, S.W - S.aw - 6) };
  }
  function eqBand() {
    try {
      var e = id('rk816lEq');
      if (!e) return null;
      var r = e.getBoundingClientRect();
      if (r.height < 4 || r.width < 4) return null;
      return { t: r.top - 8 - S.ah, b: r.bottom + 10 };
    } catch (e0) { return null; }
  }
  function pickSpot() {
    var L = limits(), eq = eqBand();
    var bx = S.x + S.aw / 2, by = S.y + S.ah / 2;
    var upB = (eq && eq.t > L.top + 24) ? eq.t : L.bot;
    var dnB = (eq && eq.b < L.bot - 12) ? eq.b : null;
    for (var k = 0; k < 16; k++) {
      var x = L.left + Math.random() * (L.right - L.left);
      var y;
      var r = Math.random();
      if (dnB !== null && r < 0.28) y = dnB + Math.random() * (L.bot - dnB);
      else if (r < 0.62) y = L.top + Math.random() * Math.max(1, upB - L.top);
      else y = L.top + Math.random() * Math.max(1, L.bot - L.top);
      var cx = x + S.aw / 2, cy = y + S.ah / 2;
      var dm = Math.sqrt(Math.pow(cx - S.micCx, 2) + Math.pow(cy - S.micCy, 2));
      if (dm < S.micR + S.aw * 0.34) continue;
      var dc = Math.sqrt(Math.pow(cx - bx, 2) + Math.pow(cy - by, 2));
      if (dc < Math.max(84, S.W * 0.26)) continue;
      if (eq && cy + S.ah * 0.30 > eq.t + 8 + S.ah * 0.30 && cy - S.ah * 0.3 < eq.b - 8) continue;
      return { x: Math.round(x), y: Math.round(y) };
    }
    return { x: Math.round((L.left + L.right) / 2), y: Math.round(L.top + (upB - L.top) * 0.4) };
  }

  function setAct(a) { if (!A) return; if (A.getAttribute('data-act') !== a) A.setAttribute('data-act', a); }
  function act(name) {
    if (!A) return false;
    if (!ACT_MS[name]) name = 'idle';
    if (name === 'idle') { setAct(S.moving ? 'walk' : 'idle'); S.act = ''; S.actUntil = 0; return true; }
    S.act = name;
    S.actUntil = now() + ACT_MS[name];
    S.holdUntil = Math.max(S.holdUntil, now() + Math.min(ACT_MS[name], 1400));
    S.hold = false;
    setAct(name);
    log('Act', { act: name, at: now() });
    return true;
  }
  function pose(name) {
    if (!A) return false;
    S.hold = true; S.act = name || ''; S.actUntil = 0; S.holdUntil = now() + 60000;
    if (name && name !== 'idle') setAct(name);
    else { setAct('idle'); S.hold = false; }
    return true;
  }
  function walkTo(x, y) {
    if (!A) return false;
    S.tx = Math.round(x); S.ty = Math.round(y); S.moving = true;
    if (!S.act) setAct('walk');
    return true;
  }
  function goHome() { walkTo(S.homeX, S.homeY); }
  function doBlink(holdIt) {
    if (!A) return;
    if (S.act === 'surprise' && !holdIt) return;
    S.blinkCount++; S.lastBlinkAt = now();
    A.classList.remove('is-blink');
    try { void A.offsetWidth; } catch (e0) {}
    A.classList.add('is-blink');
    clearTimeout(S.blinkTimer);
    S.blinkTimer = setTimeout(function () {
      try { A.classList.remove('is-blink'); } catch (e1) {}
      log('Blink', { n: S.blinkCount, at: now() });
    }, 200);
    if (holdIt) { clearTimeout(S.blinkTimer); A.classList.add('is-blink-hold'); }
  }
  function blinkHold(on) {
    if (!A) return;
    A.classList.toggle('is-blink-hold', !!on);
    if (on) { clearTimeout(S.blinkTimer); S.blinkTimer = 0; A.classList.add('is-blink'); }
    else A.classList.remove('is-blink');
  }

  var RE = {
    greet: /안녕|반가|환영|어서\s*오|하이|인사말|잘\s*부탁/,
    hazard: /비상|깜빡이|경광등|119|긴급출동|사고\s*현장|위험|조심|삼각대/,
    sad: /슬프|슬퍼|안타깝|삼가|위로|눈물|장례|돌아가셨|아쉽|힘들|속상|걱정|다쳤|부상/,
    surprise: /놀라|깜짝|헉|세상에|대박|어머|정말이|말도\s*안/,
    happy: /웃|감사|고맙|완료|해결|축하|최고|다행|기쁘|성공|좋아요|좋아!|ㅎㅎ|ㅋㅋ|반갑|환영해/,
    tire: /타이어|바퀴|펑크|공기압|굴려|골려|견인\s*준비/,
    spin: /빙글|한\s*바퀴|돌아\s*봐/,
    nod: /알겠|확인했|그렇군|맞아요|그래요|네,|넵|좋습니다/,
    run: /출발|빨리|급하게|서둘러|바로\s*출동/
  };
  function classify(t) {
    t = String(t || ''); if (t.length < 2) return '';
    for (var k in RE) { if (RE[k].test(t)) return k; }
    return '';
  }
  function react(kind, from) {
    if (!kind) return;
    var t = now();
    if (t - S.lastReactAt < 1100 && from !== 'api') return;
    S.lastReactAt = t;
    act(kind);
    log('React', { kind: kind, from: from || '', at: t });
  }
  var MOTION_MAP = {
    wave: 'wave', point: 'look', scan: 'look', look_left: 'look', look_right: 'look', look_around: 'look',
    nod: 'nod', shake: 'look', bounce: 'happy', hop: 'happy', sway: 'wiggle', lean: 'look', tilt: 'look', spin: 'spin',
    zoom_in: 'happy', zoom_out: 'nod', shiver: 'hazard',
    wobble: 'wiggle', stretch: 'wave', clap: 'happy', thumb: 'happy', heart: 'happy', laugh: 'happy', big_laugh: 'happy',
    cry: 'sad', sad_tear: 'sad', surprise_jump: 'surprise', wake: 'surprise', sleepy: 'sad', run: 'run',
    brake: 'hazard', hazard_blink: 'hazard', lamp_pulse: 'hazard', headlight_flash: 'hazard',
    ear_perk: 'look', ear_twitch: 'look', idle_wait: 'nod', mouth_twitch: 'nod', wheel_spin: 'tire', tow_hook: 'wave'
  };
  var MOOD_MAP = {
    joy: 'happy', laugh: 'happy', cheer: 'happy', playful: 'happy', surprise: 'surprise', sad: 'sad',
    hazard: 'hazard', urgent: 'run', empathy: 'nod', curious: 'look', think: 'look', hear: 'nod', calm: 'nod', sleepy: 'sad'
  };
  function motionToAct(mood, action) {
    var a = MOTION_MAP[String(action || '').toLowerCase()];
    if (!a) a = MOOD_MAP[String(mood || '').toLowerCase()];
    return a || '';
  }
  function onMotion(e) {
    try {
      var d = (e && e.detail) || {};
      var a = motionToAct(d.mood, d.action);
      if (a) { S.lastReactAt = now(); act(a); log('MotionEvt', { mood: d.mood, action: d.action, to: a, at: now() }); }
    } catch (e0) {}
  }
  function rk824SetRekkiMood(mood, action, intensity, opt) {
    var a = motionToAct(mood, action);
    try { window.dispatchEvent(new CustomEvent('rekki-realtime:motion', { detail: { mood: mood, action: action, intensity: intensity, moved: !!a, src: 'rk824' } })); } catch (e0) {}
    if (!a) return false;
    return act(a);
  }
  function onSubText() {
    try {
      var t = now();
      var ua = subUTx ? String(subUTx.textContent || '').trim() : '';
      var aa = subATx ? String(subATx.textContent || '').trim() : '';
      if (ua && ua !== S.lastU) {
        S.lastU = ua;
        if (t - S.lastTextAt < 320) return;
        S.lastTextAt = t;
        var k = classify(ua);
        log('SubUser', { text: ua.slice(0, 60), kind: k, at: t });
        if (k) { react(k, 'user'); return; }
        act('nod');
        return;
      }
      if (aa && aa !== S.lastA && aa.indexOf('답하는 중') < 0) {
        S.lastA = aa;
        if (t - S.lastTextAt < 320) return;
        S.lastTextAt = t;
        var k2 = classify(aa);
        log('SubAi', { text: aa.slice(0, 60), kind: k2, at: t });
        if (k2) react(k2, 'ai');
      }
    } catch (e0) {}
  }
  function bindSubObs() {
    if (obs || typeof MutationObserver !== 'function') return;
    var sub = id('rk816sSub'); if (!sub) return;
    obs = new MutationObserver(function () { onSubText(); });
    try { obs.observe(sub, { childList: true, characterData: true, subtree: true }); } catch (e0) {}
  }

  function applyXY() {
    if (!A) return;
    var t = 'translate3d(' + Math.round(S.x) + 'px,' + Math.round(S.y) + 'px,0)';
    if (t !== S.lastTf) { S.lastTf = t; A.style.transform = t; }
  }
  function loop(ts) {
    S.raf = 0;
    if (!visible()) { stop(); return; }
    try {
      var t = now();
      var dt = S.lastTs ? Math.min(70, ts - S.lastTs) : 16;
      var st = (micRef && micRef.getAttribute) ? (micRef.getAttribute('data-st') || 'idle') : 'idle';
      if (st !== S.curSt) {
        S.curSt = st;
        if (A) A.setAttribute('data-st', st);
        if (roomRef) { try { roomRef.setAttribute('data-rk824-st', st); } catch (eSt0) {} }
        log('St', { st: st, at: t });
      }
      var r = roomRef;
      if (r && (r.clientWidth !== S.W || r.clientHeight !== S.H)) { layout(); }
      if (S.moving && !(S.holdUntil > t && S.act && S.act !== 'walk' && S.act !== 'run')) {
        var dx = S.tx - S.x, dy = S.ty - S.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var spd = clamp(S.W * 0.44, 150, 430) * (S.act === 'run' ? 1.8 : 1);
        var step = spd * dt / 1000;
        if (S.act === 'run') setAct('run');
        if (dist <= step + 0.5) {
          S.x = S.tx; S.y = S.ty; S.moving = false; S.steps++;
          if (!S.act || S.act === 'walk' || S.act === 'run') { S.act = ''; setAct('idle'); }
          S.nextThink = t + rnd(700, 2100);
          log('Arrive', { x: Math.round(S.x), y: Math.round(S.y), steps: S.steps, at: t });
        } else {
          S.x += dx / dist * step; S.y += dy / dist * step;
          var nd = dx >= 0 ? 1 : -1;
          if (nd !== S.dir) S.dir = nd;
        }
        applyXY();
      }
      var dm = Math.sqrt(Math.pow(S.x + S.aw / 2 - S.micCx, 2) + Math.pow(S.y + S.ah / 2 - S.micCy, 2));
      var away = dm > (S.micR + S.aw * 0.26);
      if (away !== S.away) { S.away = away; if (roomRef) roomRef.classList.toggle('rk824-away', away); }
      if (t >= S.nextBlink) {
        doBlink();
        S.nextBlink = t + (st === 'speak' ? rnd(1800, 3600) : rnd(2400, 5200));
      }
      if (S.act && S.act !== 'walk' && S.act !== 'run' && t >= S.actUntil && !S.hold) {
        var was = S.act; S.act = ''; S.actUntil = 0;
        setAct(S.moving ? 'walk' : 'idle');
        if (S.nextThink > t + 1100) S.nextThink = t + rnd(350, 900);
        log('ActEnd', { act: was, at: t });
      }
      if (S.auto && !S.hold && !S.moving && !S.act && t >= S.nextThink && t >= (S.holdUntil || 0)) {
        if (t >= S.nextGreet) {
          S.nextGreet = t + rnd(15000, 25000);
          S.nextThink = t + 1900;
          act('greet');
        } else if (Math.random() < 0.62) {
          var sp = pickSpot();
          walkTo(sp.x, sp.y);
          S.nextThink = t + 20000;
        } else {
          var bag = ['look', 'nod', 'tire', 'wiggle', 'happy', 'spin', 'wave', 'bow', 'tire', 'nod'];
          var a2 = bag[Math.floor(Math.random() * bag.length)];
          act(a2);
          S.nextThink = t + rnd(2200, 4200);
        }
      }
      S.lastTs = ts;
    } catch (e1) { S.errors++; }
    S.raf = requestAnimationFrame(loop);
  }
  function visible() {
    var r = roomRef || id('rk816lRoom');
    if (!r) return false;
    if (!r.classList.contains('is-on')) return false;
    if (r.classList.contains('is-away')) return false;
    if ((r.getAttribute('data-pos') || 'center') !== 'center') return false;
    try { if (document.hidden) return false; } catch (e0) {}
    return true;
  }
  function start() {
    if (!ensureActor()) return false;
    if (!visible()) return false;
    layout();
    S.on = true; S.hold = false; S.act = ''; S.actUntil = 0; S.holdUntil = 0;
    S.x = S.homeX; S.y = S.homeY; S.tx = S.x; S.ty = S.y; S.moving = false;
    S.curSt = ''; S.lastTs = 0;
    setAct('idle');
    applyXY();
    S.nextBlink = now() + rnd(900, 2200);
    S.nextGreet = now() + rnd(15000, 24000);
    S.nextThink = now() + 800;
    if (S.auto) {
      setTimeout(function () { if (S.on && S.auto && visible()) act('greet'); }, 180);
      setTimeout(function () { if (S.on && S.auto && !S.moving && !S.act) { var sp = pickSpot(); walkTo(sp.x, sp.y); } }, 2100);
      setTimeout(function () { if (S.on && S.auto && !S.moving) { var sp2 = pickSpot(); walkTo(sp2.x, sp2.y); } }, 4500);
    }
    log('Start', { at: now(), hx: S.homeX, hy: S.homeY, aw: S.aw });
    if (!S.raf) S.raf = requestAnimationFrame(loop);
    return true;
  }
  function stop() {
    if (S.raf) { try { cancelAnimationFrame(S.raf); } catch (e0) {} S.raf = 0; }
    S.on = false;
    if (roomRef) { roomRef.classList.remove('rk824-away'); try { roomRef.removeAttribute('data-rk824-st'); } catch (e1) {} }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 살아 숨 쉬는 모드 — 오로라 파동 · 빛 방울 · 유성(별똥별) 레이어
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureAlive() {
    var room = id('rk816lRoom');
    if (!room) return false;
    if (!id('rk824Aurora')) {
      var au = document.createElement('div');
      au.id = 'rk824Aurora'; au.setAttribute('aria-hidden', 'true');
      au.innerHTML = '<i class="w1"></i><i class="w2"></i><i class="w3"></i><i class="w4"></i>';
      var c0 = id('rk816uCenter');
      if (c0 && c0.parentNode === room) room.insertBefore(au, c0); else room.appendChild(au);
    }
    if (!id('rk824Dust')) {
      var du = document.createElement('div');
      du.id = 'rk824Dust'; du.setAttribute('aria-hidden', 'true');
      var dh = '';
      for (var i = 0; i < 14; i++) dh += '<i style="--x:' + (6 + (i * 37) % 88) + '%;--y:' + (8 + (i * 53) % 80) + '%;--d:' + (7 + (i % 5) * 2.2).toFixed(1) + 's;--dl:' + (-(i * 1.7) % 11).toFixed(1) + 's;--s:' + (3 + (i % 4) * 1.6).toFixed(1) + 'px"></i>';
      du.innerHTML = dh;
      room.appendChild(du);
    }
    if (!id('rk824Meteors')) {
      var me = document.createElement('div');
      me.id = 'rk824Meteors'; me.setAttribute('aria-hidden', 'true');
      me.innerHTML = '<i class="m1"></i><i class="m2"></i><i class="m3"></i>';
      room.appendChild(me);
    }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 전면 화면 노출 시 플로팅 톡/마이크(#rk824Fab) + 톡 자동 마이크
     ══════════════════════════════════════════════════════════════════════════ */
  var MIC_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var F = {
    session: false, prevRoomOn: false, prevView: '', viewAt: 0, userEndAt: 0, tapAt: 0,
    show: false, st: 'idle', autoTryAt: 0, autoCount: 0, noSpeechRun: 0, lastRec: false, lastReason: '',
    stopAt: 0, restoreAt: 0, shownAt: 0, taps: 0, autoMics: 0, errors: 0, endedBy: ''
  };
  function roomEl() { return id('rk816lRoom'); }
  function roomOn() { var r = roomEl(); return !!(r && r.classList.contains('is-on')); }
  function coverInfo() {
    var st = tstate();
    var cam = !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen());
    var pa = (function () { var e = id('photoAr'); return !!(e && !e.hidden); })();
    var ds = (function () { var e = id('rkd-scan'); return !!(e && !e.hidden); })();
    var zd = (function () { var e = id('rkzDoc'); return !!(e && e.classList.contains('is-on')); })();
    var dsf = (function () { var e = id('dsFull'); return !!(e && !e.hidden); })();
    var view = String(st.view || '');
    var viewCover = !!(view && view !== 'home' && view !== 'daily');
    var r = roomEl();
    var roomAway = !!(r && r.classList.contains('is-on') && (r.classList.contains('is-away') || (r.getAttribute('data-pos') || 'center') !== 'center'));
    var any = !!(cam || pa || ds || zd || dsf || viewCover || roomAway);
    return { any: any, cam: cam, pa: pa, ds: ds, zd: zd, dsf: dsf, view: view, viewCover: viewCover, roomAway: roomAway };
  }
  function ensureFab() {
    var b = id('rk824Fab');
    if (b) return b;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'rk824Fab'; b.className = 'rk824-fab';
    b.setAttribute('data-st', 'idle'); b.setAttribute('data-on', '0');
    b.setAttribute('aria-label', '레키 톡 마이크 — 눌러서 말하기');
    b.innerHTML = '<span class="rk824-fab-ring" aria-hidden="true"></span><span class="rk824-fab-ring r2" aria-hidden="true"></span>'
      + '<span class="rk824-fab-ico" aria-hidden="true">' + MIC_SVG + '</span>'
      + '<span class="rk824-fab-lb" id="rk824FabLb">마이크</span>';
    (document.body || document.documentElement).appendChild(b);
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      fabTap();
    }, true);
    return b;
  }
  function fabTap() {
    try {
      var t = talk(); if (!t) return false;
      var st = tstate();
      F.tapAt = now(); F.taps++;
      F.noSpeechRun = 0;
      if (st.rec) {
        beep('stop');
        try { if (typeof t.stopRec === 'function') t.stopRec('tap'); } catch (e0) {}
        return true;
      }
      beep('start');
      F.session = true;
      var mb = id('micBtn');
      if (mb) { try { mb.click(); } catch (e1) {} }
      else if (typeof t.startRec === 'function') { try { t.startRec(); } catch (e2) {} }
      log('FabTap', { at: now(), n: F.taps });
      return true;
    } catch (e) { F.errors++; return false; }
  }
  function syncFab() {
    try {
      var st = tstate();
      var r = roomEl();
      var rOn = roomOn();
      var view = String(st.view || '');
      var viewChanged = (view !== F.prevView);
      if (viewChanged) { F.prevView = view; F.viewAt = now(); }
      /* 방 상태 전이 */
      if (rOn && !F.prevRoomOn) { F.session = true; F.endedBy = ''; F.noSpeechRun = 0; }
      if (F.prevRoomOn && !rOn) {
        /* v836 fix — 홈 화면에서(화면 전환 없이) 방이 꺼졌으면 사용자가 뒤로가기·종료로 직접 닫은 것.
           예전엔 viewAt 1.8초 창 때문에 «뒤로가기로 닫은 방»을 «화면이 덮은 것»으로 오인해
           420ms 뒤 스스로 다시 열어(뒤로가기가 안 먹히고 튕기는 것처럼 보임) → 세션 종료 처리 */
        var byBackOnHome = (view === 'home' && !viewChanged);
        var byUser = (now() - F.userEndAt) < 1200 || byBackOnHome;
        var byView = (viewChanged || (now() - F.viewAt) < 1800);
        if (byUser) { F.session = false; F.endedBy = byBackOnHome ? 'back' : 'user'; }
        else if (byView || st.continuous) { /* 전면 화면이 음성방을 덮음 → 세션 유지(플로팅 버튼) */ }
        else { F.session = false; F.endedBy = 'closed'; }
      }
      if (st.continuous && !rOn) F.session = true;
      F.prevRoomOn = rOn;

      var ci = coverInfo();
      var front = !!(rOn && !ci.roomAway && !r.classList.contains('is-away'));
      var show = !!(F.session && (!front) && (ci.any || !rOn));
      if (show && !F.show) F.shownAt = now();
      F.show = show;

      /* 상태: 듣는 중(녹음) = listen(LIVE) · 말하는 중 = speak · 대기 = idle */
      var rec = !!st.rec;
      var busy = !!(st.speaking || st.thinking || st.busy);
      var want = rec ? 'listen' : (busy ? 'speak' : 'idle');
      F.st = want;

      /* 듣기 종료 감지 → 톡 자동 마이크 */
      if (F.lastRec && !rec) {
        F.stopAt = now();
        var rz = ''; try { rz = (talk().recState && talk().recState.reason) || ''; } catch (eR) {}
        F.lastReason = rz;
        if (rz === 'nospeech') F.noSpeechRun++; else if (rz === 'silence' || rz === 'max') F.noSpeechRun = 0;
        if (F.session && show && (rz === 'silence' || rz === 'nospeech' || rz === 'max') && !st.busy && !st.thinking && !st.speaking) {
          if (F.noSpeechRun < 2 && F.autoCount < 40) {
            F.autoTryAt = now() + 650;
            log('AutoMicArm', { reason: rz, at: now(), n: F.autoCount });
          } else {
            F.autoTryAt = 0;
            log('AutoMicStop', { reason: rz, noSpeechRun: F.noSpeechRun, at: now() });
          }
        }
      }
      if (rec) { F.autoTryAt = 0; F.noSpeechRun = 0; }
      F.lastRec = rec;

      /* 자동 마이크 재개 */
      if (F.autoTryAt && now() >= F.autoTryAt) {
        F.autoTryAt = 0;
        var st2 = tstate();
        if (F.session && F.show && !st2.rec && !st2.busy && !st2.thinking && !st2.speaking) {
          F.autoCount++; F.autoMics++;
          try { if (typeof talk().startRec === 'function') talk().startRec(); } catch (eAm) {}
          log('AutoMicStart', { at: now(), n: F.autoCount });
        }
      }

      /* 전면 화면을 닫고 홈으로 돌아오면 음성방을 다시 연다(한 단계씩 LIFO 복귀) */
      if (F.session && !rOn && view === 'home' && !ci.any && !r.classList.contains('is-on')) {
        if (!F.restoreAt) F.restoreAt = now() + 420;
        else if (now() >= F.restoreAt) {
          F.restoreAt = 0;
          var t = talk();
          try { if (t && typeof t.setContinuous === 'function') t.setContinuous(true); } catch (eRs0) {}
          try { if (window.__rk816lRoom && window.__rk816lRoom.open) window.__rk816lRoom.open('restore'); } catch (eRs1) {}
          log('RestoreRoom', { at: now() });
        }
      } else { F.restoreAt = 0; }

      var fab = ensureFab();
      if (fab) {
        if (fab.getAttribute('data-on') !== (show ? '1' : '0')) {
          fab.setAttribute('data-on', show ? '1' : '0');
          fab.hidden = !show;
          log('FabShow', { show: show, at: now() });
        }
        if (fab.getAttribute('data-st') !== want) fab.setAttribute('data-st', want);
        var recNow = !!st.rec;
        var lb = id('rk824FabLb');
        var lt = recNow ? '● LIVE' : (busy ? '말하는 중' : '톡 마이크');
        if (lb && lb.textContent !== lt) lb.textContent = lt;
        var ar = recNow ? '레키 톡 마이크 — ● LIVE 녹음 중, 누르면 멈춤' : (busy ? '레키 톡 마이크 — 말하는 중' : '레키 톡 마이크 — 눌러서 말하기');
        if (fab.getAttribute('aria-label') !== ar) fab.setAttribute('aria-label', ar);
        try { document.documentElement.classList.toggle('rk824-fab-on', show); } catch (eCl) {}
      }
      F.errors = F.errors;
    } catch (eS) { F.errors++; }
  }

  /* ══ 노래방 보강 (#166071) — 가사 없는 곡인데 «가사 무대»가 떠 있으면 반주 영상으로 즉시 전환 ══ */
  var KARA = { key: '', at: 0 };
  function syncKara() {
    try {
      if (!document.body || !document.body.classList.contains('rk-lyr796')) return;
      var box = id('rkk-lyr796'); if (!box || box.hidden) return;
      var none = id('rkl796-none');
      var body = box.querySelector('.rkl796-body');
      var noLyr = !!(none && !none.hidden) || !!(body && body.hidden);
      if (!noLyr) return;
      var song = id('rkl796-song'); var key = song ? String(song.textContent || '') : '';
      if (KARA.key === key && now() - KARA.at < 4000) return;
      KARA.key = key; KARA.at = now();
      var b = id('rkl796-vid2') || id('rkl796-vid');
      if (b) { try { b.click(); } catch (e0) {} }
      try { window.__rk824KaraAutoVid = { key: key, at: now() }; } catch (e1) {}
    } catch (e) {}
  }

  /* ══ 스와이프 보강 (#166130) — 도로 CCTV ‹ › 화살표 탭 가능 · CCTV 4+1 «‹ 좌우 스와이프 ›» 힌트 ══ */
  var SWK = { downT: 0, edgeN: 0 };
  function bindEdgeArrows() {
    ['edgeHoldL', 'edgeHoldR'].forEach(function (idn) {
      var el = id(idn); if (!el || el.__rk824) return;
      el.__rk824 = 1; el.setAttribute('aria-hidden', 'false');
      el.addEventListener('pointerdown', function () { SWK.downT = now(); }, true);
      el.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        if (SWK.downT && now() - SWK.downT > 320) { SWK.downT = 0; return; }   /* 0.35초 꾹 누르기는 talk-mode 가 이미 처리 */
        SWK.downT = 0;
        var t = talk(); if (!t || typeof t.handleSwipe !== 'function') return;
        var dir = idn === 'edgeHoldL' ? 'right' : 'left';
        try { t.handleSwipe(dir); } catch (e1) {}
        SWK.edgeN++;
        try { window.__rk824EdgeClick = { side: idn, dir: dir, at: now(), n: SWK.edgeN }; } catch (e2) {}
      }, false);
    });
  }
  function ensureSwhint() {
    try {
      var sheet = id('cctv-sheet');
      var sheetVis = false;
      if (sheet && !sheet.hidden) { var scs = getComputedStyle(sheet); var sbr = sheet.getBoundingClientRect(); sheetVis = scs.display !== 'none' && scs.visibility !== 'hidden' && sbr.width > 100 && sbr.height > 100; }
      var view = String(tstate().view || '');
      var feat = /^(cctv|route|fee|youtube|naver)$/.test(view);
      var ch = id('rk824CctvHint');
      if (sheetVis) {
        if (!ch) {
          ch = document.createElement('div'); ch.id = 'rk824CctvHint'; ch.className = 'rk824-swhint rk824-swhint-sheet';
          ch.setAttribute('aria-hidden', 'true'); ch.textContent = '‹ 좌우 스와이프 ›';
          sheet.appendChild(ch);
        }
      } else if (ch) { try { ch.parentNode.removeChild(ch); } catch (e0) {} }
      var vh = id('rk824ViewHint');
      if (feat && !sheetVis) {
        var host = q('.tr-root');
        if (host && !vh) {
          vh = document.createElement('div'); vh.id = 'rk824ViewHint'; vh.className = 'rk824-swhint rk824-swhint-view';
          vh.setAttribute('aria-hidden', 'true'); vh.textContent = '‹ 좌우 스와이프 ›';
          host.appendChild(vh);
        }
        if (vh) { vh.hidden = !(view === 'cctv'); }
      } else if (vh && vh.parentNode) { try { vh.parentNode.removeChild(vh); } catch (e1) {} }
    } catch (e2) {}
  }

  function tick() {
    try {
      syncKara();
      bindEdgeArrows();
      ensureSwhint();
      var r = id('rk816lRoom');
      if (r) {
        roomRef = r;
        ensureAlive();
        try { ensureActor(); } catch (eA) {}
        var v = visible();
        if (v && !S.on) start();
        else if (!v && S.on) stop();
        if (!v && A) { /* 방 밖(주황·카메라 등)에선 rAF 정지 */ }
      }
      syncFab();
    } catch (e0) { F.errors++; }
  }

  function init() {
    try { window.addEventListener('rekki-realtime:motion', onMotion, false); } catch (e0) {}
    try { window.addEventListener('resize', function () { if (S.on) layout(); }, { passive: true }); } catch (e1) {}
    try { document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else tick(); }); } catch (e2) {}
    try {
      document.addEventListener('click', function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('#rk816lRoomEnd')) { F.userEndAt = now(); F.session = false; F.endedBy = 'user-btn'; }
      }, true);
    } catch (e3) {}
    tick();
    setInterval(tick, 140);
    window.addEventListener('load', tick);
    if (typeof window.rkSetRekkiMood !== 'function') { try { window.rkSetRekkiMood = rk824SetRekkiMood; } catch (e4) {} }
  }

  function fabRect() {
    var b = id('rk824Fab'); if (!b) return null;
    var r = b.getBoundingClientRect(); var cs = getComputedStyle(b);
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var top = null; try { top = document.elementFromPoint(cx, cy); } catch (e0) {}
    var onTop = !!(top && (top === b || b.contains(top)));
    return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height),
      disp: cs.display, op: cs.opacity, z: cs.zIndex, pe: cs.pointerEvents, onTop: onTop, topEl: top ? (top.id || top.className || top.tagName) : '',
      st: b.getAttribute('data-st'), on: b.getAttribute('data-on'), lb: (id('rk824FabLb') || {}).textContent || '' };
  }

  window.__rk824 = {
    ver: V,
    state: function () {
      var ar = A ? A.getBoundingClientRect() : null, rr = roomRef ? roomRef.getBoundingClientRect() : null;
      var av = id('rk816uAv');
      var avCs = av ? getComputedStyle(av) : null;
      var avBox = id('rk816lRoom') ? document.querySelector('#rk816lRoom .rk816u-av') : null;
      var avBoxCs = avBox ? getComputedStyle(avBox) : null;
      var fab = id('rk824Fab');
      var st = tstate();
      return {
        on: S.on, auto: S.auto, hold: S.hold, W: S.W, H: S.H, aw: S.aw, ah: S.ah,
        x: Math.round(S.x), y: Math.round(S.y), tx: S.tx, ty: S.ty, moving: S.moving, dir: S.dir,
        act: S.act, actNow: A ? A.getAttribute('data-act') : '', st: S.curSt, dataSt: A ? A.getAttribute('data-st') : '',
        homeX: S.homeX, homeY: S.homeY, micCx: Math.round(S.micCx), micCy: Math.round(S.micCy), micR: Math.round(S.micR),
        away: S.away, blinkCount: S.blinkCount, lastBlinkAt: S.lastBlinkAt, steps: S.steps, errors: S.errors,
        arms: A ? A.querySelectorAll('.rk824-arm,.rk824-leg').length : -1,
        actorKids: A ? A.children.length : -1,
        actor: ar ? { l: Math.round(ar.left), t: Math.round(ar.top), r: Math.round(ar.right), b: Math.round(ar.bottom), w: Math.round(ar.width), h: Math.round(ar.height) } : null,
        room: rr ? { l: Math.round(rr.left), t: Math.round(rr.top), w: Math.round(rr.width), h: Math.round(rr.height) } : null,
        inView: !!(ar && rr && ar.left >= rr.left - 1 && ar.right <= rr.right + 1 && ar.top >= rr.top - 1 && ar.bottom <= rr.bottom + 1),
        roomOn: !!(roomRef && roomRef.classList.contains('is-on')),
        roomAwayClass: !!(roomRef && roomRef.classList.contains('rk824-away')),
        actorInDom: !!(A && A.parentNode),
        avatar: av ? { src: String(av.getAttribute('src') || ''), boxBg: avBoxCs ? avBoxCs.backgroundColor : '', boxShadow: avBoxCs ? avBoxCs.boxShadow : '', imgOp: avCs ? avCs.opacity : '', imgDisp: avCs ? avCs.display : '', boxAfter: avBoxCs ? avBoxCs.getPropertyValue('content') : '' } : null,
        mine: (window.__talk && window.__talk.state && window.__talk.state.rec) ? 'rec' : '',
        fab: { show: F.show, session: F.session, st: F.st, endedBy: F.endedBy, taps: F.taps, autoMics: F.autoMics, autoCount: F.autoCount,
               lastReason: F.lastReason, errors: F.errors, rect: fabRect() },
        alive: { aurora: !!id('rk824Aurora'), dust: (id('rk824Dust') || {}).children ? id('rk824Dust').children.length : 0,
                 meteors: (id('rk824Meteors') || {}).children ? id('rk824Meteors').children.length : 0 },
        cover: coverInfo(),
        view: st.view || '',
        rec: !!st.rec,
        beepLog: window.__rk824BeepLog || []
      };
    },
    act: function (n) { return act(n); },
    pose: pose,
    walkTo: walkTo, goHome: goHome, pickSpot: pickSpot, layout: layout,
    blink: function () { doBlink(); return true; }, blinkHold: blinkHold,
    greet: function () { return act('greet'); }, surprise: function () { return act('surprise'); },
    tire: function () { return act('tire'); },
    setAuto: function (b) { S.auto = !!b; return S.auto; },
    react: function (k) { return react(k, 'api'); },
    mood: rk824SetRekkiMood,
    map: function () { return { moods: Object.keys(MOOD_MAP).length, actions: Object.keys(MOTION_MAP).length }; },
    start: start, stop: stop,
    fabTap: fabTap, beep: beep,
    fabState: fabRect
  };
  log('Ready', { ver: V, at: now() });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
