/* ══════════════════════════════════════════════════════════════════════════
   v785 (사장님 제보 #114577 · #114594 실기기 캡처 2026-12-17 20:44)
     · 「다시 연결하고 있어요 · 잠시만요」가 떠 있는데 아래 줄은 「듣고 있어요 0:27」로
       같이 돌아가 상태가 서로 부딪히던 것
       → 연결이 끊겨 다시 붙이는 동안은 #rk-vs 가 data-st="link" 다.
         상태줄·대화창 머리줄 모두 「다시 연결하고 있어요」로 같게 맞추고,
         듣기 파형과 타이머는 멈춘다. 붙으면 곧바로 「듣고 있어요」로 돌아온다.
         오래 붙지 못하면(20초) 안내 문구로 확실히 끝낸다 — 배너가 영원히 남지 않는다.
     · 레키 말풍선 자막이 「차종·톤수·파손부」처럼 문장 중간에서 끊기던 것
       → ① 받은 글자는 하나도 버리지 않고 전부 보여 준다(끊긴 순간 이전까지 다 보임)
         ② 연결이 끊겨 답변이 끝까지 오지 못했으면 끝에 「…」를 붙여 '잘렸다'를 밝힌다
         ③ 다시 붙은 뒤에는 방금 끊긴 답변을 이어서 마무리하라고 레키에게 알린다
   이모지 금지 — 그림문자 없이 글자만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkV785) return;
  window.__rkV785 = 1;

  var LINK_TEXT = '다시 연결하고 있어요 · 잠시만요';
  var LINK_HEAD = '다시 연결하고 있어요';
  var LINK_GIVEUP_MS = 20000;      /* 이만큼 붙지 못하면 안내로 끝낸다 */

  var full = '';                   /* 레키가 지금까지 한 말 전부 */
  var cutText = '';                /* 끊겨서 끝까지 못 온 답변 */
  var linkAt = 0;
  var wasAnswer = 0;
  var noteWanted = 0;
  var noteSent = 0;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function box() { return $('rk-vs'); }
  function open() { var b = box(); return !!(b && !b.hidden && b.classList.contains('on')); }
  function st() { var b = box(); return b ? (b.getAttribute('data-st') || '') : ''; }
  function linkOn() { return st() === 'link'; }
  function dcOpen() {
    try { var dc = window.rkRtDc; return !!(dc && dc.readyState === 'open'); } catch (e) { return false; }
  }

  /* ── ① 레키가 한 말 전체를 붙잡아 둔다 ───────────────────────────────────
     화면 카드(#vs-ans)는 큰 글씨 불릿이라 6문장까지만 그린다. 그 카드를 그대로 베끼던
     말풍선은 그래서 긴 답변의 뒷부분이 통째로 사라졌다 — 말풍선은 전체 글을 쓴다. */
  function hookSub() {
    var s = window.rkVsSub;
    if (typeof s !== 'function' || s.__rkV785) return;
    var w = function (t) {
      try {
        var x = String(t == null ? '' : t);
        if (/^\s*\[ai\]/.test(x)) {
          var body = x.replace(/^\s*\[ai\]\s*/, '').trim();
          if (body && body !== '레키가 말하고 있어요…') {
            if (body !== full) { full = body; window._rkV785Full = body; }
            if (!cutText) noteWanted = 0;
          }
        }
      } catch (e) {}
      return s.apply(this, arguments);
    };
    w.__rkV785 = 1;
    window.rkVsSub = w;
  }

  /* ── ② 답변이 중간에 끊겼을 때 — 받은 데까지 전부 보이고 끝에 「…」 ─────── */
  function answerWasComplete() {
    var done = window._rkAiDoneAt || 0;
    var spoke = window._rkAiSpeakAt || 0;
    return !!(done && done + 400 >= spoke);
  }
  function markCut() {
    if (!full) return;
    if (answerWasComplete()) return;
    if (cutText === full) return;
    cutText = full;
    noteWanted = 1; noteSent = 0;
    try { if (typeof window.rkVsPaintAns === 'function') window.rkVsPaintAns(full + ' …'); } catch (e) {}
  }

  /* ── ③ 다시 붙은 뒤 — 끊긴 답변을 이어서 마무리해 달라고 알린다 ─────────── */
  function sendNote(text) {
    try {
      var dc = window.rkRtDc;
      if (!dc || dc.readyState !== 'open') return false;
      dc.send(JSON.stringify({
        type: 'conversation.item.create',
        item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: text }] }
      }));
      return true;
    } catch (e) { return false; }
  }
  function continueCutAnswer() {
    if (!noteWanted || noteSent || !cutText) return;
    var note = '방금 연결이 잠깐 끊겨 레키의 답변이 중간에 멈췄습니다. 다음에 말할 때 그 답변을 자연스럽게 이어서 마무리해 주세요.';
    var tail = cutText.slice(-60);
    note += ' (끊긴 곳: …' + tail + ')';
    if (sendNote(note)) { noteSent = 1; noteWanted = 0; }
  }

  /* ── ④ 상태 맞추기 — 두 줄이 다른 말을 하지 않게 ────────────────────────── */
  function paintLink(on) {
    var head = document.querySelector('#rk-vs .vt-head');
    var lb = document.querySelector('#rk-vs .vt-head b');
    var sts = $('vs-status');
    if (head) head.classList.toggle('rkv785-link', !!on);
    if (on) {
      if (lb && lb.textContent !== LINK_HEAD) lb.textContent = LINK_HEAD;
      if (sts && String(sts.textContent || '').indexOf('다시 연결') < 0) sts.textContent = LINK_TEXT;
    }
  }

  function tick() {
    try { hookSub(); } catch (e0) {}
    var s = st();
    if (!open()) { linkAt = 0; wasAnswer = 0; return; }

    if (s === 'link') {
      if (!linkAt || (wasAnswer && !cutText)) {
        /* answer/speak → link 로 넘어온 순간 = 답변이 끊긴 순간 */
        if (wasAnswer) markCut();
      }
      if (!linkAt) linkAt = Date.now();
      paintLink(true);
      if (wasAnswer === 1) wasAnswer = 0;
      /* 너무 오래 붙지 못하면 배너를 확실히 걷는다 */
      if (Date.now() - linkAt > LINK_GIVEUP_MS) {
        try { if (window.rkVsSet) window.rkVsSet('error', { text: '연결이 끊겼어요 — 이퀼라이저를 눌러 다시 말해 주세요' }); } catch (e1) {}
        try { window._rkLinking = 0; } catch (e2) {}
        linkAt = 0;
      }
      return;
    }

    /* 딴 상태로 넘어갔다 = 다시 붙었거나 끝났다 */
    if (linkAt) {
      linkAt = 0;
      paintLink(false);
      try { window._rkLinking = 0; } catch (e3) {}
      if (dcOpen()) setTimeout(continueCutAnswer, 900);
    }
    paintLink(false);
    wasAnswer = (s === 'answer' || s === 'speak') ? 1 : 0;
    if (dcOpen() && noteWanted && !noteSent) setTimeout(continueCutAnswer, 400);
  }

  /* ── ⑤ 대화방이 열리면 이전 답변 흔적을 지운다 ─────────────────────────── */
  function watchOpen() {
    var b = box();
    if (!b) { setTimeout(watchOpen, 700); return; }
    try {
      new MutationObserver(function () {
        if (b.hidden) { full = ''; cutText = ''; noteWanted = 0; noteSent = 0; linkAt = 0; }
      }).observe(b, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
  }
  watchOpen();
  setInterval(tick, 500);
  tick();

  /* 검사용 — 지금 잡고 있는 답변·끊김 표시 (화면에는 쓰지 않는다) */
  window.rkV785State = function () {
    return { full: full, fullLen: full.length, cut: cutText, cutLen: cutText.length,
      noteSent: noteSent, linkAt: linkAt, st: st(), linking: !!window._rkLinking };
  };
})();
