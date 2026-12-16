/* m94159 — index.html L94159 에서 분리 (v621) */
try {
  if (typeof window.finishAiTyping !== 'function') {
    window.finishAiTyping = function () {
      try { if (window.rkCapFinish && window._rkAiLastText) rkCapFinish(window._rkAiLastText); } catch (e0) {}
      try { window.typeState = null; } catch (e1) {}
      return false;
    };
  }
} catch (eFAT) {}
try {
  window.addEventListener('unhandledrejection', function (ev) {
    try {
      var r = ev && ev.reason;
      var nm = r && r.name ? String(r.name) : '';
      var msg = r && r.message ? String(r.message) : String(r || '');
      if (nm === 'AbortError' || /play\(\) request was interrupted|The play\(\) request/i.test(msg)) {
        if (ev.preventDefault) ev.preventDefault();
      }
    } catch (e0) {}
  });
} catch (e1) {}
window.rkGuideOpenTv = function (n) {
  try { if (typeof closeGuideSheet === 'function') closeGuideSheet(); } catch (e0) {}
  try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e1) {}
  setTimeout(function () {
    try {
      var k = parseInt(n, 10) || 0;
      if (k === 2 && window.rkTvOpen) { window.rkTvOpen('cam'); return; }
      if (k && window.rkTvChannel) { window.rkTvChannel(k, true); return; }
      if (window.rkTvPage) window.rkTvPage(1);
    } catch (e2) {}
  }, 220);
};
(function () {
  'use strict';
  var CAP = { full: '', shown: 0, lastGrow: 0, lastN: 0, timer: 0, final: 0, started: 0 };

  function nowMs() { return Date.now(); }

  function tick() {
    var full = CAP.full;
    if (!full) { if (CAP.timer) { clearInterval(CAP.timer); CAP.timer = 0; } return; }
    var t = nowMs();
    var quiet = t - (CAP.lastGrow || t);
    /* 말이 끝난 뒤(또는 글이 다 온 뒤) 0.45초가 지나면 남은 글자를 마저 찍는다 */
    var goal = (CAP.final || quiet > 450) ? full.length : Math.max(0, full.length - 6);
    if (CAP.shown >= full.length) { if (CAP.timer) { clearInterval(CAP.timer); CAP.timer = 0; } return; }
    /* 기본 속도: 사람이 말하는 속도(초당 13~22자). 많이 밀리면 따라잡기 */
    var rate = Math.max(13, Math.min(30, full.length / 2.6));
    if (full.length - CAP.shown > 45) rate = 90;
    else if (full.length - CAP.shown > 18) rate = 34;
    CAP.shown = Math.min(goal, CAP.shown + rate * 0.05);
    var n = Math.floor(CAP.shown);
    if (n > CAP.lastN) {
      CAP.lastN = n;
      var part = full.slice(0, n);
      try { window._rkCapFromTick = 1; if (window.rkVsSub) window.rkVsSub('[ai] ' + part); } catch (e0) {}
      try { paintQuick('ai', part); } catch (e1) {}
    }
  }

  /* 받은 전체 글을 '지금 찍을 부분'으로 잘라 준다(호출한 쪽이 그 부분을 자막에 넣는다) */
  window.rkCapPace = function (full) {
    full = String(full == null ? '' : full);
    if (!full) return '';
    if (!CAP.started) { CAP.started = 1; }
    var same = CAP.full && full.indexOf(CAP.full.slice(0, Math.min(10, CAP.full.length))) === 0;
    if (!same || full.length < CAP.full.length) { CAP.shown = 0; CAP.lastN = 0; }
    CAP.full = full;
    CAP.lastGrow = nowMs();
    CAP.final = 0;
    if (!CAP.timer) CAP.timer = setInterval(tick, 50);
    return full.slice(0, Math.max(1, Math.floor(CAP.shown)));
  };
  /* 답변이 끝났을 때 — 남은 글자를 빠르게 마저 찍는다 */
  window.rkCapFinish = function (full) {
    full = String(full == null ? '' : full);
    if (!full) return;
    CAP.full = full;
    CAP.final = 1;
    CAP.lastGrow = 0;
    if (!CAP.timer) CAP.timer = setInterval(tick, 50);
  };
  window.rkCapReset = function () {
    CAP.full = ''; CAP.shown = 0; CAP.lastN = 0; CAP.final = 0;
    if (CAP.timer) { clearInterval(CAP.timer); CAP.timer = 0; }
  };

  /* ── 한 줄 자막 + 빠른 글 입력 ─────────────────────────────────────────── */
  var Q = { built: 0, el: null, cap: null, inp: null, hold: '' };

  function paintQuick(who, text) {
    if (!Q.cap) return;
    var s = String(text == null ? '' : text).trim();
    if (!s) return;
    /* v608 (#94400 ②) — 예전에는 긴 문구를 옆으로 밀어 끝부분만 보여 「니다. 필…」처럼
       중간부터 잘렸다. 이제는 앞에서부터 한 줄로 깔끔하게(넘치면 …표시). */
    Q.cap.innerHTML = '<b class="q-' + (who === 'me' ? 'me' : 'ai') + '">' + (who === 'me' ? '나' : '레키') + '</b> '
      + escQ(s.length > 90 ? s.slice(0, 90) + '…' : s);
    Q.cap.title = s.length > 90 ? s : '';
    try { Q.cap.scrollLeft = 0; } catch (e0) {}
  }
  function escQ(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function thinkQuick(label) {
    if (!Q.cap) return;
    Q.cap.innerHTML = '<b class="q-wait">' + escQ(label || '생각 중') + '</b>'
      + '<span class="q-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
  }
  window.rkCapThink = thinkQuick;

  function buildQuick() {
    if (Q.built) return true;
    var vs = document.getElementById('rk-vs');
    if (!vs) return false;
    var bar = document.createElement('div');
    bar.id = 'vs-quick';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '자막 — 말한 내용과 레키 답을 한 줄로 보고, 글로 바로 보내기');
    bar.innerHTML = '<span class="qcap" id="vs-cap" aria-live="polite">말하면 여기에 자막이 바로 뜹니다</span>'
      + '<input id="vs-qi" class="qin" type="text" autocomplete="off" enterkeyhint="send" placeholder="글로 바로 보내기" aria-label="빠른 자막 입력 — 엔터로 바로 실행">'
      + '<button type="button" class="qsend" id="vs-qsend" aria-label="적은 글 바로 보내기">보내기</button>';
    var dock = vs.querySelector('.vs-dock');
    if (dock && dock.parentNode === vs) vs.insertBefore(bar, dock);
    else vs.appendChild(bar);
    Q.el = bar;
    Q.cap = bar.querySelector('#vs-cap');
    Q.inp = bar.querySelector('#vs-qi');
    Q.built = 1;
    Q.inp.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); sendQuick(); }
    });
    Q.inp.addEventListener('input', function () { if (Q.inp.value) paintQuick('me', Q.inp.value); });
    bar.querySelector('#vs-qsend').addEventListener('click', sendQuick);
    return true;
  }

  function sendQuick() {
    if (!Q.inp) return;
    var t = String(Q.inp.value || '').trim();
    if (!t) return;
    Q.inp.value = '';
    paintQuick('me', t);
    thinkQuick('생각 중');
    /* 0.1초 직통 — 페이지·채널·카메라·서류 같은 확실한 명령은 모델을 거치지 않는다 */
    try {
      if (window.rkTvVoiceCmd && document.getElementById('rk-vs') && !document.getElementById('rk-vs').hidden) {
        if (window.rkTvVoiceCmd(t)) return;
      }
    } catch (e0) {}
    try {
      if (typeof window.handleUser === 'function') { window.handleUser(t, false); return; }
    } catch (e1) {}
    try {
      var main = document.getElementById('v-input');
      if (main) main.value = t;
      if (typeof window.submitVoiceForm === 'function') window.submitVoiceForm({ preventDefault: function () {} });
    } catch (e2) {}
  }
  window.rkQuickSend = sendQuick;

  /* 자막 흐름 — 앱의 자막 함수(rkVsSub)를 한 번만 감싼다 */
  function wrapSub() {
    var prev = window.rkVsSub;
    if (typeof prev !== 'function' || prev._rk602) return;
    window.rkVsSub = function (txt) {
      var s = String(txt == null ? '' : txt);
      var r;
      try { r = prev.apply(this, arguments); } catch (e0) {}
      try {
        var m = s.match(/^\s*\[(\w+)\]\s*([\s\S]*)$/);
        var kind = m ? m[1] : '';
        var body = m ? m[2] : s;
        if (kind === 'me') { paintQuick('me', body); }
        else if (kind === 'ai') {
          if (window._rkCapFromTick) { window._rkCapFromTick = 0; paintQuick('ai', body); }
          else if (body && body.length > 16 && window.rkCapPace) {
            /* 레키 답은 말이 나가는 속도에 맞춰 한 글자씩 — 글이 음성보다 앞서지 않게 */
            paintQuick('ai', window.rkCapPace(body));
          } else { paintQuick('ai', body); }
        }
        else if (kind === 'wait') { thinkQuick(body || '생각 중'); }
        else if (kind === 'mic') { thinkQuick('듣고 있어요'); }
      } catch (e1) {}
      return r;
    };
    window.rkVsSub._rk602 = 1;
  }

  function boot() {
    try { buildQuick(); } catch (e0) {}
    try { wrapSub(); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
  setTimeout(boot, 900);
  setTimeout(function () { try { wrapSub(); } catch (e) {} }, 2500);
  try { window.rkQuickBoot = boot; } catch (eW) {}
})();