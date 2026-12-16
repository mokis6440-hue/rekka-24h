/* m90951 — index.html L90951 에서 분리 (v621) */
(function () {
  'use strict';
  var VS = document.getElementById('rk-vs');
  if (!VS) return;
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function stNow() { return VS.getAttribute('data-st') || 'idle'; }
  function liveOn() {
    var live = false;
    try { live = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkHfOn !== 'undefined' && rkHfOn); } catch (e) {}
    return !!live;
  }

  /* ══ ① 마이크 끄기 — 대화방은 그대로 두고 듣기만 멈춘다 ══════════════════ */
  function micPause() {
    try { if (typeof rkRtStop === 'function') rkRtStop(true); } catch (e0) {}
    try { if (typeof rkHfSet === 'function') rkHfSet(false); } catch (e1) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e2) {}
    try { if (window.rkVsSet) window.rkVsSet('idle', { text: '마이크가 꺼졌어요 · 누르면 다시 들어요' }); } catch (e3) {}
    qHide();
    tipPaint();
    return false;
  }
  function micGo() {
    try { if (window.rkVsOpen) window.rkVsOpen(); else VS.hidden = false; } catch (e0) {}
    try {
      if (typeof rkRtStart === 'function') rkRtStart();
      else if (typeof rkModeStartVoice === 'function') rkModeStartVoice();
    } catch (e1) {}
    try { if (window.rkVsSet) window.rkVsSet('listen', { text: '듣고 있어요 · 편하게 말씀하세요' }); } catch (e2) {}
    tipPaint();
    return false;
  }
  /* 이퀼라이저를 누를 때 — 켜져 있으면 '멈춤'(방 유지), 꺼져 있으면 '다시 듣기' */
  window.rkVsMicTap = function () { return liveOn() ? micPause() : micGo(); };

  /* ══ ② 웨이브 이퀼라이저 ═══════════════════════════════════════════════════ */
  var BARS = 26;
  function buildWave() {
    var box = $('vs-bars');
    if (!box) return;
    var mid = (BARS - 1) / 2, html = '';
    for (var i = 0; i < BARS; i++) {
      var d = Math.abs(i - mid) / mid;                       /* 0(가운데) ~ 1(양 끝) */
      var h = (32 + 56 * Math.pow(1 - d, 1.35)).toFixed(1);   /* 가운데가 높은 종 모양 */
      var du = (0.80 + ((i * 7) % 26) / 100).toFixed(2);
      var de = (-(d * 0.34)).toFixed(2);
      html += '<i style="--h:' + h + '%;--du:' + du + 's;--de:' + de + 's"></i>';
    }
    box.innerHTML = html;
  }
  buildWave();
  /* 상태가 바뀌어도 파형이 다시 그려지지 않게 지킨다(다른 스크립트가 20막대로 되돌리는 경우 대비) */
  function keepWave() {
    var box = $('vs-bars');
    if (!box) return;
    if (box.querySelectorAll('i').length !== BARS) buildWave();
  }

  /* 안내 문구 — 짧고 깔끔하게 */
  function tipPaint() {
    var t = $('vs-tip');
    if (!t) return;
    var want = liveOn() ? '터치해서 마이크 끄기' : '터치해서 말하기';
    if (t.textContent !== want) t.textContent = want;
  }

  /* ══ ③ 물음표 배지 — 3.7초 침묵 뒤에만 ═══════════════════════════════════ */
  var Q = $('vs-hero-q'), qT = 0;
  function qHide() {
    if (qT) { try { clearTimeout(qT); } catch (e0) {} qT = 0; }
    if (Q) Q.classList.remove('vs-q-idle-pop');
  }
  function qArm() {
    qHide();
    if (VS.hidden) return;
    var st = stNow();
    if (st !== 'idle' && st !== 'listen') return;   /* 말하거나(M /답변) 생각하는 중에는 띄우지 않는다 */
    qT = setTimeout(function () {
      qT = 0;
      var s2 = stNow();
      if (VS.hidden || (s2 !== 'idle' && s2 !== 'listen')) return;
      if (Q) Q.classList.add('vs-q-idle-pop');
    }, 3700);
  }

  /* ══ ⑤ 첫 등장 — 활짝 웃는(happy) 3D 레키로 맞이 ════════════════════════ */
  var greetHold = false, greeted = false;
  function rk3d() { try { return window.rkRekki3D || null; } catch (e) { return null; } }
  function showHappy() {
    var r = rk3d();
    if (!r || typeof r.show !== 'function') return;
    try { r.show('happy'); } catch (e) {}
  }
  function greetEnd() {
    if (!greetHold) return;
    greetHold = false;
    try { if (window.rkVsHeroImg) window.rkVsHeroImg(stNow()); } catch (e) {}
  }
  function greetStart() {
    if (VS.hidden || greeted) return;
    greeted = true;
    greetHold = true;
    showHappy();
    setTimeout(showHappy, 260);
    setTimeout(function () { greetEnd(); }, 3400);
  }
  try {
    setInterval(function () { if (greetHold && !VS.hidden) showHappy(); }, 380);
  } catch (eGi) {}
  var prevHero = window.rkVsHeroImg;
  if (typeof prevHero === 'function') {
    window.rkVsHeroImg = function (s) {
      var r = prevHero.apply(this, arguments);
      if (greetHold) showHappy();
      return r;
    };
  }

  /* ══ ④ 기상 칩 문구 — '기상예보' + '자동배경' ════════════════════════════ */
  var CT = $('vs-wx-chip-tx'), CB = $('vs-wx-chip');
  function chipPaint() {
    if (!CT) return;
    var raw = String(CT.textContent || '').replace(/\s+/g, ' ').trim();
    if (!raw) return;
    if (raw.indexOf('기상예보') === 0) return;                        /* 이미 붙였다 */
    var body = raw.replace(/\s*·\s*자동배경\s*$/, '').trim();
    if (!body || body === '기상·시간 자동배경') body = '';            /* 날씨 오기 전 기본 문구 */
    var cands = body ? ['기상예보 · ' + body + ' · 자동배경', '기상예보 · 자동배경'] : ['기상예보 · 자동배경'];
    for (var i = 0; i < cands.length; i++) {
      CT.textContent = cands[i];
      if (CT.scrollWidth <= CT.clientWidth + 1) break;                /* 말줄임 없이 들어가는 길이 */
    }
    if (CB) { try { CB.setAttribute('aria-label', '기상예보 · 자동배경 — 눌러서 오늘·내일 예보 보기'); } catch (e0) {} }
  }

  /* ══ 상태 변화 감시 ═════════════════════════════════════════════════════ */
  try {
    new MutationObserver(function () {
      var st = stNow();
      if (VS.hidden) { qHide(); return; }
      keepWave();
      tipPaint();
      chipPaint();
      if (st === 'idle' || st === 'listen') qArm();
      else qHide();
    }).observe(VS, { attributes: true, attributeFilter: ['data-st', 'hidden', 'data-part'] });
  } catch (eOb) {}

  /* 방이 열릴 때 / 닫힐 때 */
  try {
    new MutationObserver(function () {
      if (VS.hidden) { greetHold = false; greeted = false; qHide(); return; }
      setTimeout(greetStart, 300);
      qArm();
      chipPaint();
      tipPaint();
    }).observe(VS, { attributes: true, attributeFilter: ['hidden'] });
  } catch (eOb2) {}

  /* 사용자가 말하거나 레키 가 답을 시작하면 — 물음표 즉시 숨김·웃는 인사 종료 */
  var prevSub = window.rkVsSub;
  if (typeof prevSub === 'function') {
    window.rkVsSub = function (txt) {
      var r = prevSub.apply(this, arguments);
      var s = String(txt == null ? '' : txt);
      if (/^\s*\[(me|mic|ai|wait|idle)\]/.test(s)) {
        qHide();
        if (greetHold) greetEnd();
      }
      return r;
    };
  }

  /* 기상 칩 글씨가 바뀌면(날씨 갱신·테마 적용) 그때마다 다시 붙인다 */
  if (CT && window.MutationObserver) {
    try {
      new MutationObserver(function () {
        var t = String(CT.textContent || '').trim();
        if (t && t.indexOf('기상예보') !== 0) chipPaint();
      }).observe(CT, { childList: true, characterData: true, subtree: true });
    } catch (eCm) {}
  }

  /* ══ Android 뒤로가기 — 대화방만 닫는다(메인화면으로) ═══════════════════
     · 방을 열 때 히스토리 한 칸을 쌓아, 폰의 < 가 앱을 닫지 않고 방만 닫게 한다
     · 방을 닫을 때(최소화·끝내기)는 그 칸을 물려 다음 < 가 바로 첫 화면으로 가게 한다 */
  function histPush() {
    try { if (!VS.hidden && typeof rkHistPush === 'function') rkHistPush('rk-vs'); } catch (e) {}
  }
  function histWithdraw() {
    try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('rk-vs'); } catch (e) {}
  }
  ['rkVsOpen', 'rkVsSync'].forEach(function (n) {
    var f = window[n];
    if (typeof f !== 'function') return;
    window[n] = function () {
      var r = f.apply(this, arguments);
      histPush();
      return r;
    };
  });
  ['rkVsEnd', 'rkVsMin'].forEach(function (n) {
    var f = window[n];
    if (typeof f !== 'function') return;
    window[n] = function () {
      var r = f.apply(this, arguments);
      histWithdraw();
      return r;
    };
  });
  /* 폰의 < — 방이 떠 있으면 앱을 닫지 않고 방먼 닫는다(앱의 기본 처리보다 먼저 막는다) */
  try {
    var _leaveIfHome = window.rkLeaveIfHome;
    if (typeof _leaveIfHome === 'function') {
      window.rkLeaveIfHome = function () {
        if (!VS.hidden) {
          try { if (typeof window.rkVsEnd === 'function') window.rkVsEnd(); } catch (e0) {}
          return undefined;
        }
        return _leaveIfHome.apply(this, arguments);
      };
    }
  } catch (eLh) {}
  try {
    window.addEventListener('popstate', function () {
      if (!VS.hidden) { try { if (typeof window.rkVsEnd === 'function') window.rkVsEnd(); } catch (e) {} }
    });
  } catch (ePs) {}

  /* 처음 한 번 */
  setTimeout(function () { keepWave(); chipPaint(); tipPaint(); }, 400);
  setTimeout(function () { chipPaint(); }, 2600);
})();