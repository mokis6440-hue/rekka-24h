/* m81541 — index.html L81541 에서 분리 (v621) */
(function () {
  /* v548 — 말로 전화걸기 화면(1번)과 같은 굵은 20막대 무지개 이퀄라이저 */
  var BH_VS = [66, 80, 100, 72, 88, 60, 96, 76, 64, 92, 84, 62, 90, 74, 98, 68, 86, 78, 94, 70];
  function buildBars() {
    var box = document.getElementById('vs-bars');
    if (!box || box.getAttribute('data-built')) return;
    box.setAttribute('data-built', '1');
    var html = '';
    for (var i = 0; i < 20; i++) {
      var hu = (200 - 14 * i + 720) % 360;
      var bh = BH_VS[i % BH_VS.length];
      var du = (0.82 + ((i * 13) % 36) / 100).toFixed(2);
      var de = '-' + (0.05 * (i + 1)).toFixed(2) + 's';
      html += '<i style="--hu:' + hu + ';--bh:' + bh + '%;--du:' + du + 's;--de:' + de + '"></i>';
    }
    box.innerHTML = html;
  }
  var STATUS = {
    idle: '대기 중이에요',
    /* v785 — 연결이 끊겨 다시 붙이는 동안. 이 상태에서는 듣기 파형·타이머가 멈추고
       대화창 머리줄도 같은 말을 한다(두 줄이 서로 다른 상태를 보이던 문제) */
    link: '다시 연결하고 있어요 · 잠시만요',
    listen: '듣고 있어요 · 편하게 말씀하세요',
    hear: '듣는 중이에요',
    think: '알아듣고 있어요',
    answer: '답변하고 있어요',
    error: '다시 한 번 말씀해 주세요'
  };
  var vs = { open: false, st: 'idle', ans: '', heard: '', at: 0 };
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function modeIsTow() { try { return typeof RK_MODE === 'string' && RK_MODE === 'tow'; } catch (e) { return false; } }
  /* v573 — 두 버튼(생활 모드 · 견인 모드) 가운데 지금 켜진 모드만 불빛을 켠다 */
  function paintMode() {
    var tow = modeIsTow();
    var pairs = [['daily', !tow], ['tow', tow]];
    for (var i = 0; i < pairs.length; i++) {
      var b = $(pairs[i][0] === 'tow' ? 'vs-mode-tow' : 'vs-mode-daily');
      if (!b) continue;
      var on = pairs[i][1];
      var nm = pairs[i][0] === 'tow' ? '견인 모드' : '생활 모드';
      b.classList.toggle('on', on);
      b.setAttribute('data-on', on ? '1' : '0');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', nm + (on ? ' — 지금 켜져 있음' : ' — 눌러서 이 모드로 바꾸기'));
    }
  }
  /* 답변 문장 → 한 화면에 읽히는 큰 불릿 (문장 1개 = 불릿 1개, 최대 6개) */
  function bullets(text) {
    var s = String(text == null ? '' : text).replace(/\r/g, '')
      .replace(/^\s*\[(?:ai|me|mic|wait|idle)\]\s*/i, '').trim();
    if (!s) return [];
    s = s.replace(/\s*\n+\s*/g, '\n');
    var parts = [];
    s.split('\n').forEach(function (line) {
      line = String(line).replace(/^[\s•·\-*]+/, '').trim();
      if (!line) return;
      var bits = line.split(/(?<=[.!?。])\s+/);
      bits.forEach(function (b) {
        b = String(b).trim();
        if (!b) return;
        if (b.length > 150) {
          b.split(/(?<=[,，])\s+/).forEach(function (c) {
            c = String(c).trim();
            if (c) parts.push(c.length > 150 ? c.slice(0, 150) + '…' : c);
          });
        } else parts.push(b);
      });
    });
    if (!parts.length) parts = [s.slice(0, 150)];
    return parts.slice(0, 6);
  }
  function paintAns(text) {
    /* v785 — 화면 카드는 큰 글씨 불릿이라 6문장까지만 그리지만, 오른쪽 말풍선은
       답변 전체를 보여 줘야 한다. 자르기 전 원문을 그대로 남겨 둔다 */
    vs.ansFull = String(text == null ? '' : text).replace(/^\s*\[(?:ai|me|mic|wait|idle)\]\s*/i, '').trim();
    var ul = $('vs-ans');
    if (!ul) return;
    var arr = bullets(text);
    if (!arr.length) {
      rkAnsSetHtml(ul, '<li class="ph">말씀하시면 바로 대답해 드려요.</li>');
      return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) html += '<li>' + String(arr[i]).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</li>';
    rkAnsSetHtml(ul, html);
    rkAnsTop(ul);
    var sc = $('vs-scroll');
    if (sc) { try { sc.scrollTop = 0; } catch (e0) {} }
  }
  function setState(st, opt) {
    opt = opt || {};
    if (!STATUS[st]) st = 'idle';
    /* v572 — 모드 전환 실행 화면이 떠 있는 동안에는 다른 상태(대답 시작 등)가 와도 화면을 걷지 않고,
       넘길 때(bootReady) 반영한다. 이 가드가 없으면 인사·대답이 동시에 시작되며 실행 화면이 곧바로 사라졌다 */
    if (st !== 'boot' && window._rkVsSwitching) { window._rkVsPendSt = { st: st, opt: opt }; return; }
    vs.st = st;
    var box = $('rk-vs');
    if (box) box.setAttribute('data-st', st);
    /* v579 — 상태에 맞는 레키 모션 이미지로 바꿈 (인사·대기 / 듣는 중 / 말하는 중) */
    try { if (typeof rkVsHeroImg === 'function') rkVsHeroImg(st); } catch (eHi) {}
    /* v557 — 대기 자막은 '진짜 듣는 순간'에만 걷는다 */
    if (st !== 'boot' && window._rkVsBooting) {
      window._rkVsBooting = '';
      try { clearTimeout(window._rkVsBootT); } catch (eB0) {}
      var bb0 = $('vs-boot'); if (bb0) bb0.hidden = true;
    }
    var el = $('vs-status');
    if (el) {
      el.textContent = opt.text || STATUS[st];
      el.className = 'vs-status' + (st === 'answer' ? ' ans' : (st === 'error' ? ' err' : ((st === 'idle' || st === 'link') ? ' idle' : '')));
    }
    var tip = $('vs-tip');
    if (tip) {
      var live = false;
      try { live = (typeof rkRtActive !== 'undefined' && rkRtActive); } catch (e1) {}
      tip.textContent = (st === 'link') ? '연결이 잠깐 끊겨 다시 맞추고 있어요'
        : (live ? '이퀼라이저를 누르면 마이크를 끕니다' : '이퀼라이저를 누르면 말하기 시작합니다');
    }
  }
  function heard(text) {
    var s = String(text == null ? '' : text).replace(/^\s*\[(?:ai|me|mic|wait|idle)\]\s*/i, '').trim();
    /* v595 — 유리 미니 자막 탭에 내 말도 보인다 */
    try { if (s && window.rkVsMiniFeed) window.rkVsMiniFeed('me', s); } catch (eMini3) {}
    /* v591(#85382·#85384) — 잡음이 만든 제3외국어 환각("나 [마이크] দেখিয়া।")은 말풍선에 띄우지 않는다 */
    if (s && rkRtForeignHalluc(s)) { s = ''; }
    var w = $('vs-heard'), t = $('vs-heard-tx');
    if (!s) { vs.heard = ''; if (t) t.textContent = ''; if (w) w.hidden = true; return; }   /* v547 — 빈 말풍선은 감춘다 */
    vs.heard = s;
    if (w) w.hidden = false;
    if (t) t.textContent = s;
  }
  /* setRtSub 가 보내는 자막(///)을 그대로 받아 화면 상태로 바꾼다 */
  function sub(txt) {
    var s = String(txt == null ? '' : txt);
    /* v595 — 유리 미니 자막 탭에도 같은 자막을 흘린다 */
    try { if (window.rkVsMiniFeed && s) window.rkVsMiniFeed('ai', s.replace(/^\s*\[(?:ai|me|mic|wait|idle)\]\s*/, '')); } catch (eMini2) {}
    /* v562 — 연결 전 문구("연결되면 바로 듣고…")는 어떤 신호가 와도 즉시 걷는다 */
    try { var _ul = $('vs-ans'); if (_ul && !vs.ans && /연결되면/.test(_ul.textContent || '')) paintAns(''); } catch (ePh0) {}
    if (/^\s*\[mic\]/.test(s)) { if (/듣는 중/.test(s)) setState('hear'); else setState('listen'); return; }
    if (/^\s*\[me\]/.test(s)) { heard(s); setState('hear'); try { hideActs(); } catch (eA0) {} return; }
    if (/^\s*\[wait\]/.test(s)) { setState('think'); return; }
    if (/^\s*\[ai\]/.test(s)) { var t = s.replace(/^\s*\[ai\]\s*/, ''); vs.ans = t; paintAns(t); setState('answer'); try { suggest(t); } catch (eAg) {} return; }
    if (/^\s*\[ai\]\s*$/.test(s)) { }
    if (/^\s*\[idle\]/.test(s)) { setState('idle'); }
  }
  function speak(on) {
    if (on) { if (vs.st !== 'idle') setState('answer'); }
    else if (vs.st === 'answer') setState('listen');
  }
  function openIt() {
    var box = $('rk-vs');
    if (!box) return;
    buildBars();
    paintMode();
    if (!box.hidden && vs.open) return;
    box.hidden = false;
    vs.open = true;
    try { if (typeof rkVsHeroRise === 'function') rkVsHeroRise(); } catch (eRise) {}
    try { requestAnimationFrame(function () { box.classList.add('on'); }); } catch (e) { box.classList.add('on'); }
    try { document.body.classList.add('vs-open'); } catch (e1) {}
    /* v595 — 큰 대화방으로 돌아오면 유리 미니 탭은 걷는다 */
    try { if (window.rkVsMiniHide) window.rkVsMiniHide(); } catch (eMini1) {}
    var live = false;
    try { live = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkHfOn !== 'undefined' && rkHfOn); } catch (e2) {}
    setState(live ? 'listen' : 'idle');
  }
  function minIt() {
    var box = $('rk-vs');
    if (box) { box.classList.remove('on'); box.hidden = true; }
    vs.open = false;
    window._rkVsBooting = '';
    window._rkVsSwitching = 0;
    try { clearTimeout(window._rkVsBootT); } catch (eB1) {}
    try { document.body.classList.remove('vs-open'); } catch (e) {}
    /* v595 — 말이 살아 있으면 큰 틀 대신 유리 미니 자막 탭만 남긴다 */
    try { if (window.rkVsMiniAuto) window.rkVsMiniAuto(); } catch (eMini0) {}
  }
  /* ══ v557 — 모드 선택 직후 대기 자막 · 연결 완료 신호음 ══
     · "생활모드 실행중입니다…" / "견인차모드 실행중입니다…"를 움직이는 점과 진행 막대로 보여 준다
     · WebRTC 가 실제로 연결돼 소리가 오가는 순간에만 '듣고 있어요 · 편하게 말씀하세요'로 넘긴다
     · 시작 안내는 긴 인사말 대신 아주 짧은 두 음(0.3초)만 — 고객 말과 겹치지 않게 */
  var BOOT_TX = { daily: '레키가 준비하고 있어요', tow: '레키가 준비하고 있어요' };
  /* v568 — 모드 전환 로딩 창은 그대로 쓴다(레키 캐릭터가 함께 뜬다). 1 로 두면 로딩 창 없이 바로 대화 화면 */
  try { if (typeof window._rkVsBootOff === 'undefined') window._rkVsBootOff = 0; } catch (eBO) {}
  function bootChime() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!window._rkVsAc) window._rkVsAc = new AC();
      var ac = window._rkVsAc;
      try { if (ac.state === 'suspended') ac.resume(); } catch (e0) {}
      var t0 = ac.currentTime + 0.02;
      [880, 1174].forEach(function (f, i) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.085, t0 + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.15);
        o.connect(g); g.connect(ac.destination);
        o.start(t0 + i * 0.09); o.stop(t0 + i * 0.09 + 0.17);
      });
      return true;
    } catch (e1) { return false; }
  }
  function bootShow(mode) {
    var m = (mode === 'tow') ? 'tow' : 'daily';
    /* v568 — 로딩 창에는 레키 캐릭터가 함께 뜬다(기본). 끄고 싶을 때만 _rkVsBootOff = 1 */
    if (window._rkVsBootOff === 1) {
      window._rkVsBooting = '';
      try { var bb0 = $('vs-boot'); if (bb0) bb0.hidden = true; } catch (eB0x) {}
      openIt();
      setState('listen', { text: '듣고 있어요 · 편하게 말씀하세요' });
      return true;
    }
    openIt();
    /* v571 — openIt() 이 상태를 listen/idle 로 바꾸면서 booting 표시를 지우므로,
       로딩 창을 띄운 '뒤에' 다시 표시한다(그래야 2.5초 안전 타이머와 연결완료 전환이 산다) */
    window._rkVsBooting = m;
    var box = $('rk-vs');
    if (box) box.setAttribute('data-st', 'boot');
    vs.st = 'boot';
    try { var bb1 = $('vs-boot'); if (bb1) bb1.hidden = false; } catch (eBb1) {}
    var t = $('vs-boot-tx');
    if (t) {
      t.textContent = BOOT_TX[m];
      var d = document.createElement('span');
      d.className = 'vb-dots'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<i></i><i></i><i></i>';
      t.appendChild(d);
    }
    var sub = $('vs-boot-sub');
    if (sub) { sub.textContent = '레키 연결 중 — 연결되는 순간 바로 듣기 시작합니다'; sub.className = 'vs-boot-sub'; }
    var b = $('vs-boot');
    if (b) b.hidden = false;
    var st = $('vs-status');
    if (st) { st.textContent = '음성 연결하고 있어요'; st.className = 'vs-status idle'; }
    var ul = $('vs-ans');
    if (ul) rkAnsSetHtml(ul, '<li class="ph">연결되면 바로 듣고 대답해 드릴게요.</li>');
    var tip = $('vs-tip');
    if (tip) tip.textContent = '연결이 끝나면 자동으로 듣기 시작합니다';
    var hw = $('vs-heard'); if (hw) hw.hidden = true;
    try {
      clearTimeout(window._rkVsBootT);
      window._rkVsBootT = setTimeout(function () {
        if (!window._rkVsBooting) return;
        var s2 = $('vs-boot-sub');
        if (s2) { s2.textContent = '레키 연결이 조금 늦어지고 있어요 — 바로 대화를 시작할게요'; s2.className = 'vs-boot-sub warn'; }
      }, 12000);
    } catch (e2) {}
    /* v568 — 어떤 경우에도 2.5초 안에 로딩 창을 걷고 대화 화면으로 넘어간다 */
    try {
      clearTimeout(window._rkVsBootHardT);
      window._rkVsBootHardT = setTimeout(function () {
        try {
          var bb2 = $('vs-boot');
          if (window._rkVsBooting || (bb2 && !bb2.hidden)) bootReady();
        } catch (eH) {}
      }, 2500);
    } catch (e3) {}
    return true;
  }
  /* ══ v572 — 모드를 바꿀 때도 레키 실행 화면을 '항상' 먼저 띄운다 ══
     · 이미 실시간 대화가 연결돼 있으면 연결을 기다릴 필요가 없으므로 약 1.2초 동안 또렷이 보여 준 뒤 대화 화면으로 넘긴다
     · 연결 중이면 예전처럼 연결 완료(또는 2.5초 안전 타임아웃) 시점에 넘긴다 */
  function bootSwitch(mode) {
    var m = (mode === 'tow') ? 'tow' : 'daily';
    var live = false;
    try { live = (typeof rkRtActive !== 'undefined' && rkRtActive); } catch (e0) { live = false; }
    window._rkVsSwitching = 0;
    window._rkVsPendSt = null;
    bootShow(m);
    if (live) {
      window._rkVsSwitching = 1;
      var sub = $('vs-boot-sub');
      if (sub) { sub.textContent = '모드를 바꾸고 있어요 — 잠시만 기다려 주세요'; sub.className = 'vs-boot-sub'; }
      try {
        clearTimeout(window._rkVsSwitchT);
        window._rkVsSwitchT = setTimeout(function () {
          if (!window._rkVsBooting) return;
          try { bootReady(); } catch (e1) {}
        }, 1200);
      } catch (e2) {}
    }
    return true;
  }
  function bootReady() {
    var was = !!window._rkVsBooting;
    window._rkVsSwitching = 0;
    window._rkVsBooting = '';
    try { clearTimeout(window._rkVsBootT); } catch (e0) {}
    var b = $('vs-boot');
    if (b) b.hidden = true;
    var box = $('rk-vs');
    if (box && box.getAttribute('data-st') === 'boot') setState('listen', { text: '듣고 있어요 · 편하게 말씀하세요' });
    /* v562 — 연결이 끝나면 카드 안의 "연결되면 바로 듣고 대답해 드릴게요." 를 대기 안내로 되돌린다.
       (연결 전 문구가 그대로 남아 "자막이 멈춘 것처럼" 보이던 문제) */
    try { if (!vs.ans) paintAns(''); } catch (ePh) {}
    try { var hw0 = $('vs-heard'); if (hw0 && !vs.heard) hw0.hidden = true; } catch (eHw0) {}
    if (was) { try { bootChime(); } catch (e1) {} }
    return true;
  }
  function endIt() {
    try { if (typeof rkRtStop === 'function') rkRtStop(true); } catch (e0) {}
    try { if (typeof rkHfSet === 'function') rkHfSet(false); } catch (e1) {}
    try { if (typeof window.speechSynthesis !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e2) {}
    minIt();
    setState('idle');
    try { setToast('음성 대화를 마쳤습니다.'); } catch (e3) {}
  }
  function micTap() {
    var live = false;
    try { live = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkHfOn !== 'undefined' && rkHfOn); } catch (e) {}
    if (live) { endIt(); return false; }
    openIt();
    try {
      if (typeof rkRtStart === 'function') rkRtStart();
      else if (typeof rkModeStartVoice === 'function') rkModeStartVoice();
    } catch (e2) {}
    /* v785 — 다시 연결(link) 중에는 듣기로 바꾸지 않는다(두 줄이 부딪히던 원인) */
    if (!window._rkVsBooting) setState(window._rkLinking ? 'link' : 'listen');
    return false;
  }
  /* v573 — '생활 모드' · '견인 모드' 두 버튼 가운데 하나를 누를 때
     · 이미 켜져 있는 모드면 모드도 화면도 그대로 두고 버튼만 가볍게 반짝여 알린다
     · 다른 모드를 누르면 v572에서 만든 레키 실행 화면(rkVsSwitchBoot — 1.2초 → 전환 완료)을 그대로 거친다 */
  function modePick(m) {
    var target = (m === 'tow') ? 'tow' : 'daily';
    if (target === (modeIsTow() ? 'tow' : 'daily')) {
      var b0 = $(target === 'tow' ? 'vs-mode-tow' : 'vs-mode-daily');
      if (b0) {
        try {
          b0.classList.remove('nudge');
          void b0.offsetWidth;
          b0.classList.add('nudge');
          clearTimeout(window._rkVsModeNudgeT);
          window._rkVsModeNudgeT = setTimeout(function () { try { b0.classList.remove('nudge'); } catch (eN) {} }, 640);
        } catch (e0) {}
      }
      return false;
    }
    try { rkModeSet(target, true); } catch (e) {}
    paintMode();
    try { bootSwitch(target); } catch (eBT) {}
    var txt = (target === 'tow') ? '견인 모드입니다. 사고·고장·견인·수리 이야기로 바로 받겠습니다.' : '생활 모드입니다. 편하게 말씀해 주세요.';
    try { announce(txt, target); } catch (e2) {}
    return false;
  }
  /* 예전 한 버튼(토글) 동작을 부르는 곳이 있어도 그대로 돌아가게 남겨 둔다 */
  function modeTap() { return modePick(modeIsTow() ? 'daily' : 'tow'); }
  function announce(txt, mode) {
    var b = $('vs-announce');
    if (b) {
      b.hidden = false;
      b.className = 'vs-announce' + (mode === 'daily' ? ' calm' : '');
      b.textContent = txt;
      try { clearTimeout(window._vsAnnT); } catch (e0) {}
      window._vsAnnT = setTimeout(function () { try { b.hidden = true; } catch (e1) {} }, 4200);
    }
    try { window._rkLastAnnounce = { text: txt, mode: mode, at: Date.now() }; } catch (e2) {}
  }
  window.rkVsOpen = openIt;
  window.rkVsMin = minIt;
  window.rkVsBoot = bootShow;
  window.rkVsSwitchBoot = bootSwitch;
  window.rkVsReady = bootReady;
  window.rkVsEnd = endIt;
  window.rkVsMicTap = micTap;
  window.rkVsModeTap = modeTap;
  window.rkVsModePick = modePick;
  /* 정보가 필요한 순간에만 뜨는 칩 — 실제 앱 기능으로 연결 */
  function suggest(text) {
    var s = String(text == null ? '' : text);
    var out = [];
    if (/날씨|기온|비\s*와|눈\s*와|미세먼지|더위|추위/.test(s)) out.push({ k: 'weather', t: '날씨 카드', ico: 'cloud' });
    if (/전화|연결|상황실|대표번호/.test(s)) out.push({ k: 'call', t: '전화 걸기', ico: 'phone' });
    if (/위치|지도|주소|근처|주변|거리/.test(s)) out.push({ k: 'map', t: '지도 열기', ico: 'map' });
    if (/요금|견적|비용|원|할증/.test(s)) out.push({ k: 'quote', t: '요금 계산서', ico: 'calc' });
    if (/네이버|검색/.test(s)) out.push({ k: 'naver', t: '네이버로 열기', ico: 'globe' });
    paintActs(out.slice(0, 3));
  }
  function paintActs(list) {
    var box = $('vs-acts');
    if (!box) return;
    if (!list || !list.length) { box.hidden = true; box.innerHTML = ''; return; }
    var h = '';
    for (var i = 0; i < list.length; i++) {
      h += '<button type="button" data-k="' + list[i].k + '" onclick="rkVsAct(\'' + list[i].k + '\')">'
        + '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-' + list[i].ico + '"/></svg>'
        + list[i].t + '</button>';
    }
    box.innerHTML = h;
    box.hidden = false;
    try { clearTimeout(window._vsActT); } catch (e0) {}
    window._vsActT = setTimeout(hideActs, 10000);   /* 대화가 이어지면 자동으로 접힌다 */
  }
  function hideActs() { var b = $('vs-acts'); if (b) { b.hidden = true; b.innerHTML = ''; } }
  function act(k) {
    try { hideActs(); } catch (e0) {}
    try {
      if (k === 'call') { if (typeof rkVoiceDialOpen === 'function') rkVoiceDialOpen(true); }
      else if (k === 'map') { if (typeof openLocTrack === 'function') openLocTrack(); }
      else if (k === 'quote') { if (typeof openCalculator === 'function') openCalculator(0); }
      else if (k === 'naver') { window.open('https://m.search.naver.com/', '_blank'); }
      else if (k === 'weather') { if (typeof rkShowWeatherSheet === 'function') rkShowWeatherSheet(); else if (typeof scrollToWeather === 'function') scrollToWeather(); else if (typeof rkVsSet === 'function') rkVsSet('listen', { text: '날씨는 대화로 바로 안내해 드릴게요' }); }
    } catch (e1) {}
    return false;
  }
  window.rkVsAct = act;
  window.rkVsSuggest = suggest;
  window.rkVsHideActs = hideActs;
  window.rkVsPaintAns = paintAns;   /* v582 — 자막을 읽는 흐름대로 한 글자씩 그리는 층이 쓴다 */
  /* v785 — 말풍선이 베껴 쓰는 '자르지 않은 답변 전체' */
  window.rkVsAnsFull = function () { return vs.ansFull || ''; };
  window.rkVsSub = sub;
  window.rkVsHeard = heard;
  window.rkVsSpeak = speak;
  window.rkVsSet = setState;
  window.rkVsAnnounce = announce;
  window.rkVsPaintMode = paintMode;
  window.rkVsSync = function () { openIt(); paintMode(); };
  try { buildBars(); } catch (eB) {}
})();
(function () {
  var LINES = [
    '말씀하시면 바로 대답해 드려요.',
    '예) "3.5톤 적재 3톤 견인 얼마야?"',
    '예) "매송 CCTV 지도 열어줘"',
    '예) "수원역 교통정보 켜줘"',
    '예) "강릉 위성지도 CCTV"',
    '예) "레키야, 오늘 안산 날씨 어때?"',
    '예) "010-1234-5678로 전화 걸어줘"'
  ];
  /* v582 — 모드마다 예시글이 다르다. 모드를 바꾸면 이 함수가 목록을 갈아끼우고 타이머를 즉시 리셋한다 */
  function setLines(arr, base) {
    if (!arr || !arr.length) return false;
    LINES = arr.slice();
    if (base) LINES[0] = base;
    halt();
    idx = 0; ci = 0; phase = 'rest';
    try { var li0 = phLi(); if (li0) { build(li0); fit(LINES[0]); write(LINES[0]); setTyping(false); } } catch (e0) {}
    if (!why() && !reduce) { start(); }
    return true;
  }
  try { window.rkVsPhSetLines = setLines; } catch (eSet) {}
  var ul = null, tx = null, caret = null;
  var idx = 0, ci = 0, phase = 'rest', timer = null, running = false;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e0) {}
  function phLi() {
    if (!ul || !ul.isConnected) ul = document.getElementById('vs-ans');
    return (ul && ul.querySelector('li.ph')) || null;
  }
  /* 멈춰야 하는 이유 — 없으면 '' 를 돌려준다 */
  function why() {
    var v = document.getElementById('rk-vs');
    if (!v || v.hidden) return 'closed';
    if (document.hidden) return 'hidden';
    if (window._rkVsBooting || v.getAttribute('data-st') === 'boot') return 'boot';
    var hw = document.getElementById('vs-heard');
    if (hw && !hw.hidden) return 'heard';          /* 내 말이 들어오기 시작 → 실제 자막으로 */
    if (!phLi()) return 'ans';                      /* 레키 답변이 들어옴 */
    return '';
  }
  function setTyping(on) { try { caret.classList.toggle('typing', !!on); } catch (e) {} }
  function write(s) { if (tx) tx.textContent = s; }
  /* 긴 예시도 한 줄에 들어오게 글자 크기만 18 → 12px 사이에서 줄인다(카드 높이가 덜커덕하지 않게) */
  function fit(line) {
    var li = phLi();
    if (!li || !tx) return;
    li.style.fontSize = '';
    tx.textContent = line;
    var size = 18;
    while (li.scrollWidth > li.clientWidth + 1 && size > 12) {
      size -= 0.5;
      li.style.fontSize = size + 'px';
    }
    tx.textContent = '';
  }
  function build(li) {
    if (li.querySelector('.vs-ph-tx')) { tx = li.querySelector('.vs-ph-tx'); caret = li.querySelector('.vs-ph-caret'); return; }
    li.innerHTML = '<span class="vs-ph-tx"></span><span class="vs-ph-caret" aria-hidden="true">|</span>';
    tx = li.querySelector('.vs-ph-tx');
    caret = li.querySelector('.vs-ph-caret');
  }
  function halt() {
    running = false;
    if (timer) { try { clearTimeout(timer); } catch (e) {} timer = null; }
  }
  /* 사용자가 말하기 시작했을 때는 반쯤 써진 예시 대신 기본 한 줄로 되돌린다 */
  function baseLine() {
    var li = phLi();
    if (!li) return;
    build(li);
    if (tx && tx.textContent !== LINES[0]) { fit(LINES[0]); write(LINES[0]); }
    setTyping(false);
  }
  function schedule(ms) { if (timer) { try { clearTimeout(timer); } catch (e) {} } timer = setTimeout(tick, ms); }
  function tick() {
    timer = null;
    var r = why();
    if (r) { halt(); if (r === 'heard') baseLine(); return; }
    /* v568 — <li> 가 통째로 새로 그려졌으면(대기 문구 초기화) 새 칸에 다시 붙여 처음부터 친다 */
    if (!usable()) { halt(); start(); return; }
    var line = LINES[idx];
    if (phase === 'rest') {
      phase = 'typing'; ci = 0; setTyping(false);
      schedule(640 + Math.random() * 240);
    } else if (phase === 'typing') {
      ci += 1; write(line.slice(0, ci)); setTyping(true);
      if (ci < line.length) schedule(58 + Math.random() * 62);      /* 한 글자씩, 사람 타자 속도 */
      else { phase = 'hold'; setTyping(false); schedule(1500 + Math.random() * 600); }
    } else if (phase === 'hold') {
      phase = 'erasing'; schedule(130);
    } else if (phase === 'erasing') {
      ci -= 1; write(ci > 0 ? line.slice(0, ci) : ''); setTyping(true);
      if (ci > 0) schedule(24 + Math.random() * 22);                /* 지우는 건 더 빠르게 */
      else { phase = 'gap'; schedule(320); }
    } else {                                                        /* 다음 예시로 */
      idx = (idx + 1) % LINES.length; ci = 0; phase = 'rest';
      fit(LINES[idx]);
      schedule(420);
    }
  }
  function start() {
    if (running && usable()) return;
    if (reduce) { still(); return; }
    if (why()) return;
    var li = phLi();
    if (!li) return;
    build(li);
    running = true;
    idx = 0; ci = 0; phase = 'rest';
    fit(LINES[0]);
    write('');
    setTyping(false);
    schedule(240);
  }
  function poke() { if (!running) start(); }
  /* v568 — 타자 칸이 지금 화면에 있는 그 <li> 안에 붙어 있는지.
     (paintAns 가 <li> 를 새로 만들면 예전 span 은 화면에서 떨어져 나가 글자가 안 보인다 — 실제 제보 원인) */
  function usable() {
    var li = phLi();
    if (!li) return false;
    return !!(tx && caret && tx.isConnected && caret.isConnected && tx.parentNode === li && caret.parentNode === li);
  }
  /* 관찰자가 부를 때: 멈춰야 하면 즉시 멈추고, 칸이 새로 만들어졌으면 다시 붙여 이어서 친다 */
  function check() {
    var r = why();
    if (r) { halt(); if (r === 'heard') baseLine(); return; }
    if (!usable()) { halt(); start(); return; }
    poke();
  }
  /* 움직임 최소화 사용자는 타자 없이 첫 줄만 고정 */
  function still() {
    var li = phLi();
    if (!li) return;
    build(li);
    if (caret && caret.style.display !== 'none') caret.style.display = 'none';
    if (tx && tx.textContent !== LINES[0]) { fit(LINES[0]); write(LINES[0]); }
    setTyping(false);
  }
  function boot() {
    if (reduce) { still(); return; }
    var box = document.getElementById('vs-ans');
    if (box) {
      try {
        new MutationObserver(function () { check(); }).observe(box, { childList: true, subtree: true, characterData: true });
      } catch (e) {}
    }
    var v = document.getElementById('rk-vs');
    if (v) { try { new MutationObserver(function () { check(); }).observe(v, { attributes: true, attributeFilter: ['hidden', 'data-st'] }); } catch (e2) {} }
    var hw = document.getElementById('vs-heard');
    if (hw) { try { new MutationObserver(function () { check(); }).observe(hw, { attributes: true, attributeFilter: ['hidden'] }); } catch (e3) {} }
    document.addEventListener('visibilitychange', function () { if (document.hidden) halt(); else check(); });
    poke();
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot(); } catch (eB) {}
  window.rkVsPhStart = start;
  window.rkVsPhStop = halt;
})();
var RK_TOW_SIGNAL = /(견인|출동|구난|렉카|레카|윈치|크레인|피견인|탁송|긴급출동|정비소로\s*끌|끌고\s*가|끌어\s*가)/;
var RK_TOW_SIT = /(사고|추돌|접촉사고|전복|추락|빠졌|빠짐|빠진|박혔|박힌|끼었|끼임|침수|고장|방전|방전됐|시동|시동이|펑크|빵구|빵꾸|타이어\s*(?:터|펑|빠|교체)|배터리\s*(?:방전|나갔|교체)|잠금|열쇠\s*안|기름\s*떨어|연료\s*떨어|비상급유|가드레일|도랑|긴급|출동해|출동\s*좀)/;
var RK_TOW_FEE = /(견인비|견인비용|견인요금|출동비|출동요금|구난비|구난요금|견적|요금|비용|얼마|할증|거리|km|키로|보험\s*(?:처리|접수|청구)|현장\s*위치|번호판|사진\s*(?:판독|찍)|차량\s*사진)/;
var RK_DAILY_CAR = /(중고차|신차|차\s*구매|차를\s*사|차\s*살|시세|시승|차량\s*비교|연비|기름값|주유|주유소|주유비|정비\s*상식|튜닝|보험료|자동차\s*뉴스|신차\s*소식|차\s*막히|주차\s*자리|차\s*자랑|드라이브|차\s*추천|어떤\s*차|차\s*골라|차\s*바꾸)/;
function rkModeDecide(text, cur) {
  var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!s || s.length > 120) return '';
  cur = (cur === 'tow' || cur === 'daily') ? cur : 'daily';
  var sig = RK_TOW_SIGNAL.test(s), sit = RK_TOW_SIT.test(s), fee = RK_TOW_FEE.test(s), dailyCar = RK_DAILY_CAR.test(s);
  /* ① 생활 모드 → 견인 모드: 확실한 서비스 신호만 */
  if (cur === 'daily') {
    if (dailyCar && !/(견인|출동|구난|윈치|크레인|사고|고장|방전|펑크|시동)/.test(s)) return '';
    if (sig) return 'tow';
    if (sit && /(도와|와\s*주|와줘|출동|긴급|지금|빨리|어떡|어떻게|낫|수리|교체|견인)/.test(s)) return 'tow';
    if (sit && /(사고|방전|펑크|빵구|고장|시동|침수|전복|추락|빠졌)/.test(s)) return 'tow';
    if (/(차|차량|트럭|화물차)[^.]{0,10}(막혔|고장|사고|섰|멈췄|안\s*움직|안\s*걸)/.test(s)) return 'tow';
    return '';
  }
  /* ② 견인 모드 → 생활 모드: 차·서비스와 무관한 일반 이야기, 또는 차 구매·연비 같은 일반 차 이야기 */
  if (sig || sit) return '';
  if (dailyCar) return 'daily';
  if (/(안녕|반가|고마워|고맙|날씨|비\s*와|눈\s*와|더워|추워|미세먼지|맛집|밥|점심|저녁|메뉴|음식|커피|노래|음악|라디오|주식|시간|몇\s*시|오늘|내일|운세|농담|심심|기분|힘들|잠|피곤|생일|주말|뭐\s*할까|뭐하지|뭐\s*하지)/.test(s)) return 'daily';
  return '';
}
function rkModeAnnounceGo(mode) {
  var m = (mode === 'tow') ? 'tow' : 'daily';
  var txt = (m === 'tow') ? '견인 모드로 전환합니다.' : '생활 모드로 전환합니다.';
  try { if (typeof rkModeSet === 'function') rkModeSet(m, true); } catch (e0) {}
  try { if (typeof rkVsPaintMode === 'function') rkVsPaintMode(); } catch (e1) {}
  try { if (typeof rkVsAnnounce === 'function') rkVsAnnounce(txt, m); } catch (e2) {}
  var spoke = false;
  try { if (typeof rkRtSpeakNow === 'function') spoke = rkRtSpeakNow(txt); } catch (e3) { spoke = false; }
  if (!spoke) {
    try { rkSpeakMark(6000); } catch (e4) {}
    try { if (typeof speak === 'function') speak(txt); } catch (e5) {}
  }
  try { if (typeof rkRtAiSpokenPush === 'function') rkRtAiSpokenPush(txt); } catch (e6) {}
  try { if (typeof rkRtEchoLock === 'function') rkRtEchoLock(2600); } catch (e7) {}
  try { setToast(txt); } catch (e8) {}
  try { window._rkLastAnnounce = { text: txt, mode: m, at: Date.now() }; } catch (e9) {}
  return true;
}
function rkModeAutoScan(text) {
  try {
    var s = String(text == null ? '' : text).trim();
    if (!s) return false;
    /* "일상모드"·"견인모드"라고 직접 말한 경우는 기존 명령이 먼저 처리한다 */
    try { if (typeof rkModeCmd === 'function' && rkModeCmd(s)) return true; } catch (eCmd) {}
    var cur = (typeof RK_MODE === 'string') ? RK_MODE : 'daily';
    var want = rkModeDecide(s, cur);
    if (!want || want === cur) return false;
    rkModeAnnounceGo(want);
    return true;
  } catch (e) { return false; }
}
try { window.rkModeDecide = rkModeDecide; window.rkModeAutoScan = rkModeAutoScan; window.rkModeAnnounceGo = rkModeAnnounceGo; } catch (eW2) {}
function rkQuickIntent(text) {
  var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!s || s.length > 30) return false;
  var c = s.replace(/[\s.!?~,]/g, '');
  if (/(전화|통화|다이얼)/.test(c) && !/(번호|요금|얼마|알려|뭐야|무엇)/.test(c)) return true;
  if (/(카메라|비춰|사진찍|찍어줘|찍어봐)/.test(c)) return true;
  if (/(내위치|위치알려|지금위치|현재위치|어디야)/.test(c)) return true;
  if (/(라디오|음악방송|노래틀|노래좀)/.test(c)) return true;
  if (/(광고현황|광고보여|광고열|광고탭|광고창)/.test(c)) return true;
  return false;
}
try { window.rkQuickIntent = rkQuickIntent; } catch (eQi) {}