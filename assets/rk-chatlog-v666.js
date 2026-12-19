/* ══════════════════════════════════════════════════════════════════════════
   v666 — 고객 ↔ 레키 대화 전체 기록 (이든 모니터링용)
     · 고객이 24시 앱에서 레키와 나눈 대화(글·말·버튼 명령·실시간 음성)를
       세션ID 와 함께 Worker 의 POST /api/chat-log 로 조용히 보낸다.
     · AI 가 답한 대화(via:'ai')는 Worker 가 /api/ai 요청에서 직접 기록하므로,
       앱은 AI 를 거치지 않고 앱이 바로 답한 대화(규칙·직접 명령·실시간 음성)만 보낸다.
     · 어디서 실패해도 앱 동작·화면에는 아무 영향이 없게 조용히 삼킨다(keepalive).
     · 개인정보(전화번호·주민등록번호·카드·이메일·긴 숫자)는 Worker 가 저장 전에 가린다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkChatLog666) return;
  window.__rkChatLog666 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/chat-log';
  var VER = 'v666';
  var FLUSH_MS = 1500;       /* 마지막 답 뒤 이만큼 조용하면 보낸다 */
  var WAIT_MS = 5000;        /* 사용자 말이 들어온 뒤 이만큼 지나면(답이 없어도) 보낸다 */
  var PEND_POLL_MS = 400;    /* AI 응답을 기다리는 동안 확인 간격 */

  var SID = '';
  function getSid() {
    if (SID) return SID;
    try {
      var s = sessionStorage.getItem('rk_chat_sid');
      if (s && /^[A-Za-z0-9_-]{6,40}$/.test(s)) { SID = s; return SID; }
    } catch (e) {}
    SID = 's' + Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
    try { sessionStorage.setItem('rk_chat_sid', SID); } catch (e) {}
    return SID;
  }
  window.rkChatSid = getSid;

  function clean(v, max) {
    return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  }

  var turn = null;           /* 지금 이어지고 있는 고객 한 마디 */
  var pendingTurn = null;    /* /api/ai 응답을 기다리는 차례 */
  var inAsk = false, syncBub = false, inAiRun = 0;

  function clearTimer(t) { try { if (t && t.timer) clearTimeout(t.timer); t.timer = 0; } catch (e) {} }

  /* 같은 호출이 겹쳐 들어오는 경우(래퍼 중첩) 같은 말을 두 번 세지 않는다 */
  var lastEv = { s: '', t: 0 };
  function dup(kind, text) {
    var now = Date.now(), s = kind + '|' + String(text == null ? '' : text);
    if (s === lastEv.s && now - lastEv.t < 80) { lastEv.t = now; return true; }
    lastEv.s = s; lastEv.t = now;
    return false;
  }

  function sendTurn(t) {
    if (!t) return;
    clearTimer(t);
    var user = clean(t.user, 300), reply = clean(t.reply, 600), action = clean(t.action, 80);
    if (!user && !reply) return;
    if (t.aiLogged && !t.aiFailed) return;    /* AI 답변은 Worker 가 /api/ai 에서 직접 기록한다 */
    var payload;
    try {
      payload = JSON.stringify({
        sid: getSid(), ts: t.ts || Date.now(), user: user, reply: reply,
        action: action, intent: t.intent || '', via: t.via || 'rule',
        voice: (t.via === 'voice' || t.voice) ? 1 : 0, ver: VER
      });
    } catch (e) { return; }
    try {
      fetch(API, {
        method: 'POST', mode: 'cors', keepalive: true, cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: payload
      })['catch'](function () {});
    } catch (e2) {}
  }

  function schedule(t, ms) {
    if (!t || t !== turn) return;
    clearTimer(t);
    t.timer = setTimeout(function () { try { maybeFlush(t); } catch (e) {} }, ms || FLUSH_MS);
  }

  function maybeFlush(t) {
    if (!t || t !== turn) return;
    t.timer = 0;
    if (t.aiLogged) { turn = null; return; }
    if (t.aiPending && !t.aiFailed) { schedule(t, PEND_POLL_MS); return; }
    if (t.reply || t.action || (Date.now() - t.born) >= WAIT_MS) {
      sendTurn(t);
      if (turn === t) turn = null;
      return;
    }
    schedule(t, 600);
  }

  function beginUser(text, src) {
    var u = clean(text, 300);
    if (!u) return null;
    if (turn) {
      /* handleUser 의 말풍선(addBub 'me') → 곧바로 respond() 로 이어지는 같은 차례 */
      if (!turn.reply && !turn.responded && turn.user === u && (Date.now() - turn.born) < 8000) return turn;
      sendTurn(turn);
      clearTimer(turn);
    }
    var t = {
      user: u, ts: Date.now(), born: Date.now(), reply: '', action: '', intent: '',
      via: (src === 'voice' ? 'voice' : 'rule'),
      voice: (src === 'voice' ? 1 : 0),
      aiPending: false, aiLogged: false, aiFailed: false, responded: false, timer: 0
    };
    turn = t;
    schedule(t, WAIT_MS + 300);
    return t;
  }

  function isNoise(t) {
    var s = clean(t, 60);
    if (!s) return true;
    try { if (typeof window.rkIsLoadingText === 'function' && window.rkIsLoadingText(String(t))) return true; } catch (e) {}
    if (s.length < 40 && /(확인하고 있|잠시만 기다려|연결하고 있어요|찾고 있습니다|알아듣는 중)/.test(s)) return true;
    return false;
  }

  function onAiBubble(text) {
    if (!turn || turn.aiLogged) return;
    if (isNoise(text)) return;
    var t = clean(text, 600);
    if (!t) return;
    if (turn.reply === t) return;
    turn.reply = (turn.reply ? (turn.reply + ' ') : '') + t;
    if (turn.reply.length > 600) turn.reply = turn.reply.slice(0, 600);
    if (inAsk) syncBub = true;
    schedule(turn, FLUSH_MS);
  }

  function hookBub(kind, text) {
    var k = String(kind || 'ai');
    var tx = String(text == null ? '' : text);
    if (k === 'me') { if (!dup('me', tx)) beginUser(tx, 'me'); return; }
    if (k === 'user') { if (!dup('user', tx)) beginUser(tx, 'voice'); return; }
    if (k === 'ai') { if (!dup('ai', tx)) onAiBubble(tx); return; }
  }

  function hookRespond(text) {
    if (inAiRun) return;
    var u = clean(text, 300);
    if (!u) return;
    if (turn && !turn.reply && !turn.responded && !turn.aiLogged && !turn.aiPending && (Date.now() - turn.born) < 8000) {
      turn.responded = true;
      return;
    }
    if (turn && (turn.aiLogged || turn.aiPending)) return;   /* AI 응답 안에서 실행된 처리 */
    var t = beginUser(u, 'respond');
    if (t) t.responded = true;
  }

  function hookSetBub(text) {
    if (!turn || turn.aiLogged) return;
    var t = String(text == null ? '' : text);
    if (isNoise(t)) return;
    if (dup('set', t)) return;
    onAiBubble(t);
  }

  /* ── 앱의 중심 함수들을 한 번씩 감싼다(모듈이 늦게 실려도 붙도록 주기적으로 확인) ── */
  (function install() {
    var targets = ['respond', 'rkAiAsk', 'rkAiShow', 'rkAiRuleFallback', 'rkAiRun', 'rkCmdRun', 'addBub', 'setBubText'];
    var wrapped = {};

    function make(n, orig) {
      if (n === 'addBub') {
        return function (kind, text) {
          var r = orig.apply(this, arguments);
          try { hookBub(kind, text); } catch (e) {}
          return r;
        };
      }
      if (n === 'respond') {
        return function (text) {
          try { hookRespond(text); } catch (e) {}
          return orig.apply(this, arguments);
        };
      }
      if (n === 'setBubText') {
        return function (bub, text) {
          var r = orig.apply(this, arguments);
          try { hookSetBub(text); } catch (e) {}
          return r;
        };
      }
      if (n === 'rkAiAsk') {
        return function (text, low) {
          var t = (turn && !turn.aiLogged) ? turn : null;
          inAsk = true; syncBub = false;
          var r;
          try { r = orig.apply(this, arguments); } finally { inAsk = false; }
          if (r) {
            if (!t) t = beginUser(text, 'ai');
            if (t) {
              if (syncBub) { t.via = 'rule'; t.aiPending = false; schedule(t, FLUSH_MS); }
              else { t.aiPending = true; pendingTurn = t; }
            }
          }
          return r;
        };
      }
      if (n === 'rkAiShow') {
        return function (j) {
          try {
            if (j && j.fallback !== true) {
              var t = pendingTurn || turn;
              pendingTurn = null;
              if (t) {
                t.aiLogged = true;
                t.aiPending = false;
                t.intent = String(j.intent || '');
                if (j.command && j.intent !== 'chat') t.action = String(j.command);
                clearTimer(t);
                if (t === turn) turn = null;
              }
            }
          } catch (e) {}
          return orig.apply(this, arguments);
        };
      }
      if (n === 'rkAiRuleFallback') {
        return function (low) {
          try {
            var t = pendingTurn || turn;
            if (t) {
              t.aiPending = false; t.aiFailed = true; t.via = 'rule';
              pendingTurn = null;
              schedule(t, FLUSH_MS);
            }
          } catch (e) {}
          return orig.apply(this, arguments);
        };
      }
      if (n === 'rkAiRun') {
        return function (cmd) {
          inAiRun++;
          try {
            if (turn && !turn.aiLogged && !turn.aiPending) {
              var a = clean(cmd, 80);
              if (a) { turn.action = a; }
            }
            return orig.apply(this, arguments);
          } finally { inAiRun--; }
        };
      }
      if (n === 'rkCmdRun') {
        return function (kind) {
          try {
            if (turn && !turn.aiLogged && !turn.aiPending) {
              var a = clean(kind, 80);
              if (a) {
                turn.action = turn.action ? (turn.action + ' / ' + a) : a;
                if (turn.action.length > 80) turn.action = turn.action.slice(0, 80);
                schedule(turn, FLUSH_MS);
              }
            }
          } catch (e) {}
          return orig.apply(this, arguments);
        };
      }
      return orig;
    }

    function tryWrap() {
      for (var i = 0; i < targets.length; i++) {
        var n = targets[i];
        var f;
        try { f = window[n]; } catch (e0) { continue; }
        if (typeof f !== 'function' || !f) continue;
        if (wrapped[n] === f) continue;                 /* 이미 우리가 감싼 그대로 */
        if (f.__rkc666 === 1 && wrapped[n]) continue;
        try {
          var w = make(n, f);
          w.__rkc666 = 1;
          window[n] = w;
          wrapped[n] = w;
        } catch (e1) {}
      }
    }

    tryWrap();
    try { setInterval(tryWrap, 600); } catch (e) {}
    try {
      document.addEventListener('visibilitychange', tryWrap);
      window.addEventListener('focus', tryWrap);
    } catch (e2) {}
  })();

  /* 화면을 떠나는 순간 남은 한 마디를 keepalive 로 보내 둔다 */
  try {
    window.addEventListener('pagehide', function () {
      try {
        if (turn && !turn.aiPending && !turn.aiLogged && (turn.user || turn.reply)) {
          sendTurn(turn);
          turn = null;
        }
      } catch (e) {}
    });
  } catch (e) {}

  /* 검사용 상태(앱 동작과 무관) */
  window.rkChatLogState = function () {
    return { sid: getSid(), turn: turn ? { user: turn.user, reply: turn.reply, action: turn.action, via: turn.via, aiPending: !!turn.aiPending, aiLogged: !!turn.aiLogged } : null };
  };
})();
