/*! rk-v871-chat-next.js — [작업중] 대화방 (71번 후속) → v871 실서버
   ──────────────────────────────────────────────────────────────────────────
   · 홈 캐러셀에 [작업중] 대화방 위젯(wipchat) 1장 추가 — 기존 「대화방」·71번(v868)은 그대로.
     위젯을 톡 하면 새 대화방 오버레이(#rk871Room)가 열린다.
   · 공통 rk-aurora-shell 재사용: .rk-shell.rk-shell-light + .rk-shell-topbar 50px
     = [←] · 레키 · [📞] · [📁]
   · ① 오른쪽 당기기(→, 45px+) 즉시 답장 — 답장 아이콘 커짐 · 56번 8ms 진동·톡 · 입력창 위 답장 미리보기 바
   · ② 롱프레스(500ms) 컨텍스트 메뉴 — 복사 · 답장 · 선택 · 이모지(👍❤️😂👌)
   · ③ [마이크] → 입력창 안 좌측으로 흐르는 Canvas 파형 이퀄라이저 · 녹음 타이머 · [↑ 전송]/[취소]
   · ④ 3단계 통화 UX — 1단계 전체 통화 ↔ 2단계 2:8 축소 통화(상단 20% 바 · 하단 80% 대화)
        ↔ 3단계 기본 채팅 + 상단 중앙 상태 배지(대기/통화 중) + 얇은 빨간 페이드 선
   · 56번 진동·톡: 버튼은 rk-v860x 전역 pointerdown 훅이 잡고, 당기기 임계선·롱프레스처럼
     버튼 밖 제스처는 RkAuroraShell.pulse() 로 같은 엔진을 1회 울린다.
   검증 API: window.__rk871 = { version, state(), open(), close(), goStage(), ensureWidget(), ... }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk871 && window.__rk871.version === '871') return;

  var VERSION = '871';
  var WIP_KEY = 'wipchat';
  /* v900 (49번) — 레키톡 메시지·연결 사진·직전 대화 세션 영구 보관 (사용자가 직접 지울 때까지 유지) */
  var CHAT_KEY = 'rk_talk_chat_871_v1';
  var CHAT_CAP = 480000;          /* 스냅샷 HTML 상한(문자) — localStorage 안전 · 넘치면 오래된 줄부터 정리 */
  var PERSIST = null;             /* 시작 시 chatLoad() 결과 */
  var saveTimer = 0, SAVE_DEBOUNCE = 200;
  var SWIPE_PX = 45;          /* 오른쪽 당기기 답장 임계선 (px) */
  var LP_MS = 500;            /* 롱프레스 컨텍스트 메뉴 (ms) */
  var REKKI_AV = 'assets/rekki-mascot/rekki_hair_official.webp';
  var VOICE_SAMPLE = '서울 강남 역삼동인데 승용차 견인 가능할까요?';
  /* v928 (243) — 가짜 «앵무새» 답변(AI_REPLIES) 완전 삭제. 오직 진짜 Worker /api/chat 만 쓴다.
     · 실서버가 닿지 않을 때만 솔직한 안내 1줄 + «↻ 다시 보내기» 버튼(거짓 답변 금지) */
  var AI_API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var DAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

  var S = {
    built: false, open: false, stage: 3,
    call: { on: false, startedAt: 0, timer: 0, secs: 0, muted: false, speaker: true },
    rec: { on: false, startedAt: 0, timer: 0, raf: 0, secs: 0, count: 0, frames: 0, lastText: '', cw: 0, ch: 0 },
    reply: null, ctx: { open: false, id: null }, selectedId: null,
    reactions: {}, msgSeq: 0, sent: 0, recSent: 0, aiSeq: 0,
    swipeArms: 0, longPresses: 0, copyClicks: 0, pulses: 0,
    opens: 0, closes: 0, callCount: 0, lastDayKey: '', lastAct: null,
    widget: { added: false }, toastTimer: 0, aiTimers: [],
    motion: 'idle', motionUntil: 0, motionReacts: 0, motionCycleN: 0, motionLast: null, motionSrc: '', motionHits: {},
    session: { startedAt: 0, lastAt: 0, turns: 0, lastUser: '', lastAi: '' },
    persist: null, restored: 0,
    aiNet: { calls: 0, ok: 0, fail: 0, last: null }
  };

  var room, bubblesEl, ta, typeWrap, inputBar, mainBtn, replyBar, replyTitle, replyPreview,
      ctxEl, toastEl, archEl, badgeEl, badgeT, badgeLine, fullClock, cbClock,
      callFull, callBar, callBarHidden, headerCall, recTime, waveCanvas, stageWrap;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(sec) { sec = Math.max(0, Math.floor(sec || 0)); return Math.floor(sec / 60) + ':' + pad2(sec % 60); }
  function dayKey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dateLabel(ts) { var d = new Date(ts); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DAY_NAMES[d.getDay()]; }
  function timeLabel(ts) {
    var d = new Date(ts), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후', hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + (m < 10 ? '0' + m : m);
  }
  function pulse() {
    try {
      if (window.RkAuroraShell && window.RkAuroraShell.pulse) { S.pulses++; return window.RkAuroraShell.pulse(); }
    } catch (e) {}
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e2) {}
    return false;
  }

  /* ── 아이콘 (talk.html 최신 심볼 sprite 그대로 사용) ──────────────────── */
  function ico(href, cls) {
    return '<svg class="rk871-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' + href + '"></use></svg>';
  }
  var ICO_REPLY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 7.2 4.8 11.9l4.7 4.7"/><path d="M5.2 11.9h8.3a5.6 5.6 0 0 1 5.6 5.6v.8"/></svg>';
  var ICO_MIC = '<svg class="rk871-ic rk871-ic-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".18"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var ICO_ARROW = '<svg class="rk871-ic rk871-ic-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.2V5.6M6.3 11.3 12 5.6l5.7 5.7"/></svg>';
  var ICO_MIC_OFF = '<svg class="rk871-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 9V6a3 3 0 0 1 6 0v5.5"/><path d="M15 14.2a3 3 0 0 1-6-2.4V9.4"/><path d="M5.5 11.5a6.5 6.5 0 0 0 10.7 4.9M18.5 11.5a6.5 6.5 0 0 1-.5 2.6"/><path d="M12 18v3"/><path d="M4 3.6 20 20.4"/></svg>';
  var ICO_HANG = '<svg class="rk871-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 13.4c4.6-4.4 13-4.4 17.6 0l-2.2 2.6-3.4-1.4.2-1.6a10.6 10.6 0 0 0-6.8 0l.2 1.6-3.4 1.4-2.2-2.6Z" fill="currentColor" fill-opacity=".2"/></svg>';
  var ICO_WAVE = '<svg class="rk871-wico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 10.5v3M8.2 7.2v9.6M12.4 4.6v14.8M16.6 8v8M20.4 10.5v3"/></svg>';
  var ICO_MENU = '<svg class="rk871-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4.6 7.2h14.8M4.6 12h14.8M4.6 16.8h14.8"/></svg>';
  var ICO_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.6 5.2 7.8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

  /* ── 0. 엔진 상태 배지 (98번) — 🟡 고속엔진 ↔ 기본 모드 자동 전환 ───────────
     · /api/chat(루트 POST): fallback:true · HTTP 429 → 기본 모드 / 정상 reply → 고속엔진
     · /api/intent: ok:false(intent_failed·http_429) → 기본 모드 / ok:true → 고속엔진
     · /api/tts: HTTP 502·429 → 기본 모드 / HTTP 200 audio → 고속엔진
     · fetch 결과만 엿본다(응답 본문은 clone 으로 읽어 앱 흐름·비용에 영향 0) */
  var ENG_KEY = 'rk882_engine_v1', ENG_TTL = 10 * 60 * 1000;
  var ENG = { mode: 'fast', reason: '', at: 0, seen: 0, basic: 0, fast: 0, last: null };
  var engineEl = null;
  function engineLoad() {
    try {
      var j = JSON.parse(localStorage.getItem(ENG_KEY) || 'null');
      if (j && j.mode === 'basic' && j.at && (now() - j.at) < ENG_TTL) { ENG.mode = 'basic'; ENG.reason = j.reason || 'saved'; ENG.at = j.at; }
    } catch (e) {}
  }
  function enginePaint() {
    if (!engineEl) engineEl = id('rk871Engine');
    if (!engineEl) return;
    var basic = ENG.mode === 'basic';
    engineEl.innerHTML = '<i></i>' + (basic ? '기본 모드' : '고속엔진');
    engineEl.classList.toggle('is-basic', basic);
    engineEl.setAttribute('data-mode', ENG.mode);
    engineEl.setAttribute('title', basic ? '기본 모드 — 무료 기본 음성으로 응답 중 (고속엔진 대기)' : '고속엔진 — OpenAI 정상 응답');
    try { window.__rk882Engine = { mode: ENG.mode, reason: ENG.reason, at: ENG.at, basic: ENG.basic, fast: ENG.fast, seen: ENG.seen, last: ENG.last }; } catch (e) {}
  }
  function engineSet(mode, why, detail) {
    var t = now();
    ENG.seen++;
    if (mode === 'basic') ENG.basic++; else ENG.fast++;
    ENG.last = { why: why || '', detail: String(detail == null ? '' : detail).slice(0, 120), at: t };
    ENG.mode = mode; ENG.reason = why || ''; ENG.at = t;
    try { localStorage.setItem(ENG_KEY, JSON.stringify({ mode: mode, reason: ENG.reason, at: t })); } catch (e) {}
    enginePaint();
  }
  function engKind(url, method) {
    if (method !== 'POST') return '';
    var p = '';
    try { var s = String(url || ''); var i = s.indexOf('?'); p = i >= 0 ? s.slice(0, i) : s; } catch (e) { return ''; }
    if (/\/api\/tts$/.test(p)) return 'tts';
    if (/\/api\/intent$/.test(p)) return 'intent';
    if (/\/api\/chat$/.test(p)) return 'chat';
    /* talk-mode.js 의 레키 AI 답변은 워커 루트 POST (W + '/') */
    if (/rekka-ai-proxy\.mokis6440\.workers\.dev\/?$/.test(p)) return 'chat';
    return '';
  }
  function engInspect(kind, res, failed) {
    try {
      if (failed) { engineSet('basic', kind + '_network'); return; }
      var st = res.status;
      if (kind === 'tts') {
        if (res.ok) engineSet('fast', 'tts_200');
        else engineSet('basic', 'tts_' + st);
        return;
      }
      var ct = (res.headers.get('content-type') || '').toLowerCase();
      if (kind === 'intent') {
        if (!res.ok) { engineSet('basic', 'intent_http_' + st); return; }
        if (typeof res.clone === 'function') {
          res.clone().text().then(function (txt) {
            var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
            if (j && j.ok === true) engineSet('fast', 'intent_ok');
            else if (j && j.ok === false) engineSet('basic', 'intent_failed', (j.error || '') + ' ' + (j.detail || j.message || ''));
            else engineSet('basic', 'intent_bad_' + st, txt);
          })['catch'](function () {});
        }
        return;
      }
      /* chat: JSON 또는 SSE(event-stream) */
      if (!res.ok) { engineSet('basic', 'chat_http_' + st); return; }
      if (ct.indexOf('event-stream') >= 0) {
        try {
          res.clone().text().then(function (t) {
            if (/"fallback"\s*:\s*true/.test(t)) engineSet('basic', 'chat_fallback_sse', t.slice(-160));
            else if (/event:\s*done/.test(t) || /"reply"\s*:/.test(t)) engineSet('fast', 'chat_ok_sse');
          })['catch'](function () {});
        } catch (e) {}
        return;
      }
      if (typeof res.clone === 'function') {
        res.clone().text().then(function (txt) {
          var j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = null; }
          if (j && j.fallback === true) engineSet('basic', 'chat_fallback', (j.reason || '') + ' ' + (j.detail || ''));
          else if (j && (j.reply || j.intent)) engineSet('fast', 'chat_ok');
          else engineSet('basic', 'chat_bad_' + st, txt);
        })['catch'](function () {});
      }
    } catch (e) {}
  }
  function installEngineWatch() {
    try {
      if (typeof window.fetch !== 'function' || window.fetch.__rk882) return;
      var of = window.fetch;
      var wrapped = function (input, init) {
        var url = '', method = 'GET';
        try {
          url = (typeof input === 'string') ? input : ((input && input.url) || '');
          method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        } catch (e) {}
        var kind = engKind(url, method);
        var p = of.apply(this, arguments);
        if (!kind) return p;
        return p.then(function (res) { try { engInspect(kind, res, false); } catch (e) {} return res; },
                      function (err) { try { engInspect(kind, null, true); } catch (e) {} throw err; });
      };
      wrapped.__rk882 = 1;
      window.fetch = wrapped;
    } catch (e) {}
  }

  /* ── 0-b. 터치 세로 스크롤 안전망 (98번 #214469) ─────────────────────────
     · 넘치는 내용(scrollHeight > clientHeight)이 있을 때만 동작
     · 네이티브 스크롤이 시작되면(pointercancel · scrollTop 변화) 즉시 손을 뗀다 → 중복 스크롤 0
     · 네이티브가 2번 연속 아무 움직임이 없을 때만 JS 가 대신 scrollTop 을 옮긴다 */
  var touchScr = { on: false, y0: 0, lastY: 0, lastTop: 0, stuck: 0, native: false, used: 0 };
  function onTouchScrollStart(e) {
    if (!e.touches || e.touches.length !== 1) { touchScr.on = false; return; }
    var t = e.touches[0];
    touchScr.on = true; touchScr.native = false; touchScr.stuck = 0;
    touchScr.y0 = touchScr.lastY = t.clientY;
    touchScr.lastTop = bubblesEl.scrollTop;
  }
  function onTouchScrollMove(e) {
    if (!touchScr.on || !e.touches || e.touches.length !== 1) return;
    var max = bubblesEl.scrollHeight - bubblesEl.clientHeight;
    if (max <= 1) return;                                  /* 넘치는 내용 없음 — 스크롤할 것 없음 */
    var t = e.touches[0], cur = bubblesEl.scrollTop;
    if (Math.abs(cur - touchScr.lastTop) > 1) {            /* scrollTop 이 실제로 움직였다 = 네이티브 스크롤 작동 중 */
      touchScr.native = true; touchScr.lastTop = cur; touchScr.lastY = t.clientY; return;
    }
    if (touchScr.native) return;
    if (Math.abs(t.clientY - touchScr.y0) < 6) return;
    var dy = touchScr.lastY - t.clientY;                   /* + = 손가락 위로 → 아래로 스크롤 */
    if (Math.abs(dy) < 1) return;
    touchScr.stuck++;
    if (touchScr.stuck >= 2) {                             /* 네이티브가 두 번 연속 안 움직임 → JS 대신 이동 */
      touchScr.used++;
      bubblesEl.scrollTop = Math.max(0, Math.min(max, cur + dy));
    }
    touchScr.lastY = t.clientY; touchScr.lastTop = bubblesEl.scrollTop;
  }
  function onTouchScrollEnd() { touchScr.on = false; }
  function installTouchScroll() {
    try {
      bubblesEl.addEventListener('touchstart', onTouchScrollStart, { passive: true });
      bubblesEl.addEventListener('touchmove', onTouchScrollMove, { passive: true });
      bubblesEl.addEventListener('touchend', onTouchScrollEnd, { passive: true });
      bubblesEl.addEventListener('touchcancel', onTouchScrollEnd, { passive: true });
      bubblesEl.addEventListener('pointercancel', function () { touchScr.native = true; }, { passive: true });
    } catch (e) {}
  }

  /* ── 1. 방 DOM 만들기 ──────────────────────────────────────────────────── */
  function ensureDom() {
    if (S.built) return;
    room = document.createElement('div');
    room.id = 'rk871Room';
    room.className = 'rk-shell rk-shell-light rk871-room';
    room.hidden = true;
    room.setAttribute('data-stage', '3');
    room.setAttribute('role', 'dialog');
    room.setAttribute('aria-modal', 'true');
    room.setAttribute('aria-label', '작업중 대화방 — 레키');

    room.innerHTML =
      '<header class="rk-shell-topbar rk871-top" id="rk871Top">' +
        '<button type="button" class="rk-shell-backbtn" id="rk871Back" aria-label="홈으로 돌아가기">' + ICO_BACK + '</button>' +
        '<div class="rk871-id">' +
          '<span class="rk871-avwrap rk871-hd-avwrap"><img class="rk871-id-av" src="' + REKKI_AV + '" alt="" draggable="false">' +
            '<video class="rk871-avv rk871-hd-vid" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" disablepictureinpicture></video></span>' +
          '<div class="rk871-id-tx"><div class="rk871-id-nm"><b>레키</b><span class="rk871-onl"><i></i>온라인</span><span class="rk871-engine" id="rk871Engine"><i></i>고속엔진</span></div></div>' +
        '</div>' +
        '<button type="button" class="rk871-hbtn" id="rk871Call" aria-label="레키와 음성 통화 — 전체 통화 화면 열기" aria-pressed="false">' + ico('i-phone') + '</button>' +
        '<button type="button" class="rk871-hbtn" id="rk871ArchBtn" aria-label="보관함">' + ico('i-folder') + '</button>' +
      '</header>' +
      '<div class="rk871-body" id="rk871Body">' +
        '<section class="rk871-chat" id="rk871Chat" aria-label="대화">' +
          '<button type="button" class="rk871-badge" id="rk871Badge" aria-label="음성 대화 대기 — 누르면 통화 시작">' +
            '<i class="rk871-badge-dot" aria-hidden="true"></i>' + ICO_WAVE +
            '<span class="rk871-badge-tx">음성 대화 · <b id="rk871BadgeT">대기</b></span>' +
          '</button>' +
          '<div class="rk871-badge-line" id="rk871BadgeLine" aria-hidden="true"></div>' +
          '<div class="rk871-bubbles" id="rk871Bubbles" aria-live="polite"></div>' +
          '<div class="rk871-replybar" id="rk871ReplyBar" hidden>' +
            '<span class="rk871-rb-ico" aria-hidden="true">↩</span>' +
            '<div class="rk871-rb-tx"><b id="rk871ReplyTitle">레키님께 답장:</b><span id="rk871ReplyPreview"></span></div>' +
            '<button type="button" class="rk871-rb-btn" id="rk871ReplyPaste">붙여넣기</button>' +
            '<button type="button" class="rk871-rb-x" id="rk871ReplyX" aria-label="답장 취소">' + ico('i-x') + '</button>' +
          '</div>' +
          '<form class="rk871-inputbar" id="rk871InputBar" autocomplete="off">' +
            '<div class="rk871-typewrap" id="rk871TypeWrap">' +
              '<textarea class="rk871-ta" id="rk871Ta" rows="1" placeholder="메시지 입력" aria-label="메시지 입력" enterkeyhint="send"></textarea>' +
              '<canvas class="rk871-wave" id="rk871Wave" aria-hidden="true"></canvas>' +
              '<span class="rk871-rec" id="rk871Rec" aria-hidden="true"><i></i><b id="rk871RecTime">00:00</b></span>' +
              '<button type="button" class="rk871-cancel" id="rk871Cancel">취소</button>' +
            '</div>' +
            '<button type="button" class="rk871-mainbtn" id="rk871MainBtn" aria-label="음성으로 말하기 — 파형 이퀄라이저">' + ICO_MIC + ICO_ARROW + '</button>' +
          '</form>' +
        '</section>' +

        '<section class="rk871-callbar" id="rk871CallBar" hidden aria-label="2:8 축소 통화 — 레키">' +
          '<div class="rk871-cb-top">' +
            '<button type="button" class="rk871-cbtn" id="rk871CbMin" aria-label="통화 바 접기 — 상단 상태 배지로">' + ICO_MENU + '</button>' +
            '<button type="button" class="rk871-cbtn" id="rk871CbMax" aria-label="전체 통화 화면으로 확대">' + ico('i-expand') + '</button>' +
          '</div>' +
          '<button type="button" class="rk871-cb-mid" id="rk871CbMid" aria-label="통화 계속 — 기본 채팅 보기">' +
            '<span class="rk871-cb-av"><img src="' + REKKI_AV + '" alt="">' +
              '<video class="rk871-avv rk871-cb-vid" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" disablepictureinpicture></video></span>' +
            '<span class="rk871-cb-tx"><b>레키</b><span>통화 중</span></span>' +
            '<span class="rk871-cb-clock" id="rk871CbClock">0:00</span>' +
          '</button>' +
          '<div class="rk871-cb-ctrl">' +
            '<button type="button" class="rk871-pill is-spk" id="rk871CbSpk" aria-pressed="true" aria-label="스피커">' + ico('i-sound') + '<span>스피커</span></button>' +
            '<button type="button" class="rk871-pill is-end" id="rk871CbEnd" aria-label="통화 종료">' + ICO_HANG + '<span>종료</span></button>' +
            '<button type="button" class="rk871-pill is-mute" id="rk871CbMute" aria-pressed="false" aria-label="음소거">' + ICO_MIC_OFF + '<span id="rk871CbMuteLb">음소거</span></button>' +
          '</div>' +
        '</section>' +

        '<section class="rk871-callfull" id="rk871CallFull" hidden aria-label="전체 통화 화면 — 레키">' +
          '<div class="rk871-cf-top">' +
            '<button type="button" class="rk871-cbtn" id="rk871FullMenu" aria-label="대화방 보기 — 2:8 축소">' + ICO_MENU + '</button>' +
            '<button type="button" class="rk871-cbtn" id="rk871FullMin" aria-label="2:8 축소 통화로 접기">' + ico('i-collapse') + '</button>' +
          '</div>' +
          '<div class="rk871-cf-mid">' +
            '<div class="rk871-ringwrap"><span class="rk871-ring"></span><span class="rk871-ring r2"></span>' +
              '<img src="' + REKKI_AV + '" alt="레키" draggable="false">' +
              '<video class="rk871-avv rk871-cf-vid" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true" disablepictureinpicture></video></div>' +
            '<div class="rk871-cf-name">레키</div>' +
            '<div class="rk871-cf-sub" id="rk871FullSub">통화 중 · 음성 연결됨</div>' +
            '<div class="rk871-cf-clock" id="rk871FullClock">0:00</div>' +
          '</div>' +
          '<div class="rk871-cf-ctrl">' +
            '<div class="rk871-cf-item">' +
              '<button type="button" class="rk871-cf-btn is-spk" id="rk871FullSpk" aria-pressed="true" aria-label="스피커">' + ico('i-sound') + '</button>' +
              '<span class="rk871-cf-lb">스피커</span>' +
            '</div>' +
            '<div class="rk871-cf-item">' +
              '<button type="button" class="rk871-cf-btn is-end" id="rk871FullEnd" aria-label="통화 종료">' + ICO_HANG + '</button>' +
              '<span class="rk871-cf-lb">종료</span>' +
            '</div>' +
            '<div class="rk871-cf-item">' +
              '<button type="button" class="rk871-cf-btn is-mute" id="rk871FullMute" aria-pressed="false" aria-label="음소거">' + ICO_MIC_OFF + '</button>' +
              '<span class="rk871-cf-lb" id="rk871FullMuteLb">음소거</span>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="rk871-ctx" id="rk871Ctx" role="menu" aria-label="메시지 메뉴" hidden></div>' +
      '<div class="rk871-toast" id="rk871Toast" role="status" aria-live="polite"></div>' +
      '<div class="rk871-arch" id="rk871Arch" hidden>' +
        '<div class="rk871-arch-card" role="dialog" aria-label="보관함">' +
          '<div class="rk871-arch-hd"><b>보관함</b><button type="button" class="rk871-arch-x" id="rk871ArchX" aria-label="보관함 닫기">' + ico('i-x') + '</button></div>' +
          '<div class="rk871-arch-empty">아직 보관한 문서가 없어요.<br>문서 카드는 앞으로 여기에 모아 둘게요.</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(room);

    bubblesEl = id('rk871Bubbles'); ta = id('rk871Ta'); typeWrap = id('rk871TypeWrap'); inputBar = id('rk871InputBar');
    mainBtn = id('rk871MainBtn'); replyBar = id('rk871ReplyBar'); replyTitle = id('rk871ReplyTitle'); replyPreview = id('rk871ReplyPreview');
    ctxEl = id('rk871Ctx'); toastEl = id('rk871Toast'); archEl = id('rk871Arch');
    badgeEl = id('rk871Badge'); badgeT = id('rk871BadgeT'); badgeLine = id('rk871BadgeLine');
    fullClock = id('rk871FullClock'); cbClock = id('rk871CbClock');
    callFull = id('rk871CallFull'); callBar = id('rk871CallBar'); headerCall = id('rk871Call');
    recTime = id('rk871RecTime'); waveCanvas = id('rk871Wave'); stageWrap = id('rk871Chat');
    engineEl = id('rk871Engine');
    enginePaint();
    installTouchScroll();

    /* v900 — 저장된 대화·세션 복원 (있으면 seed 대신 복원 · 없으면 기존 seed) */
    if (PERSIST) { try { chatRestore(); } catch (eRst0) {} }
    /* 말풍선이 바뀔 때마다(전송·답장·반응·사진 카드) 자동 저장 */
    try {
      new MutationObserver(function () { chatScheduleSave(); })
        .observe(bubblesEl, { childList: true, subtree: true, characterData: true });
    } catch (eMO) {}

    bindEvents();
    bindAvatars();
    S.built = true;
  }

  /* ── 1-2. 레키 반응형 투명 모션 (댓글·통화 키워드 → 해당 모션 전환) ─────
      · 실제 repo 에 있는 VP9 alpha .webm (assets/rekki-mascot/) 만 사용
      · 댓글 키워드 → 해당 모션 · 통화 = calling · 녹음 = listening · 응답 = speaking
      · 키워드가 없을 땐 thinking(보냄) / speaking(답장) · 가만히 있으면 가벼운 순환 */
  var AV_BASE = 'assets/rekki-mascot/';
  var MOTIONS = {
    idle: AV_BASE + '01_wave_greet.webm',
    happy: AV_BASE + '04_cheer_beacon.webm',
    cheer: AV_BASE + '04_cheer_beacon.webm',
    thinking: AV_BASE + '05_typing_laptop.webm',
    searching: AV_BASE + '03_peek_a_boo.webm',
    rain: AV_BASE + '01_wave_greet.webm',
    empathy: AV_BASE + '10_wink.webm',
    alert: AV_BASE + '04_cheer_beacon.webm',
    earmuffs: AV_BASE + '01_wave_greet.webm',
    peek: AV_BASE + '03_peek_a_boo.webm',
    calling: AV_BASE + '01_wave_greet.webm',
    listening: AV_BASE + '01_wave_greet.webm',
    speaking: AV_BASE + '04_cheer_beacon.webm'
  };
  var MOTION_RULES = [
    { k: 'alert', re: /사고|긴급|출동|위험/ },
    { k: 'thinking', re: /얼마|계산|생각|어떻게/ },
    { k: 'cheer', re: /고마|좋아|완료|굿/ },
    { k: 'rain', re: /비|우천|눈|날씨/ },
    { k: 'searching', re: /찾아|검색|어디|조회/ },
    { k: 'empathy', re: /힘들|속상|안돼|죄송/ }
  ];
  var MOTION_CYCLE = ['happy', 'earmuffs', 'peek', 'idle'];
  var MOTION_HOLD = 5600, MOTION_CYCLE_MS = 8500;
  function motionFor(text) {
    var t = String(text == null ? '' : text);
    for (var i = 0; i < MOTION_RULES.length; i++) if (MOTION_RULES[i].re.test(t)) return MOTION_RULES[i].k;
    return '';
  }
  function avVideos() {
    try { return room ? Array.prototype.slice.call(room.querySelectorAll('video.rk871-avv')) : []; } catch (e) { return []; }
  }
  function bindAvatars() {
    var vs = avVideos();
    for (var i = 0; i < vs.length; i++) {
      (function (v) {
        if (v.__rk871Bound) return; v.__rk871Bound = 1;
        var host = v.parentNode;
        var ok = function () {
          try {
            if (v.readyState >= 2 && v.videoWidth > 0) {
              if (host) host.classList.add('has-vid');
              var p = v.play(); if (p && p.catch) p.catch(function () {});
            }
          } catch (e) {}
        };
        v.addEventListener('loadeddata', ok);
        v.addEventListener('canplay', ok);
        v.addEventListener('playing', function () { try { if (host) host.classList.add('has-vid'); } catch (e) {} });
        v.addEventListener('error', function () { try { if (host) host.classList.remove('has-vid'); } catch (e) {} }, true);
      })(vs[i]);
    }
  }
  function setMotion(key, holdMs, why) {
    if (!MOTIONS[key]) key = 'idle';
    var src = MOTIONS[key], t = now();
    S.motion = key; S.motionUntil = t + (holdMs == null ? MOTION_HOLD : holdMs); S.motionSrc = src;
    S.motionLast = { key: key, why: why || 'set', at: t };
    if (why === 'keyword') S.motionReacts++;
    var vs = avVideos();
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      try {
        if (v.getAttribute('data-src') !== src) { v.setAttribute('data-src', src); v.src = src; v.load(); }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
    return key;
  }
  function reactText(text, who) {
    var k = motionFor(text);
    if (k) { S.motionHits[k] = (S.motionHits[k] || 0) + 1; setMotion(k, MOTION_HOLD, 'keyword'); return k; }
    if (who === 'user') { setMotion('thinking', 3200, 'reply'); return 'thinking'; }
    if (who === 'ai') { setMotion('speaking', 4200, 'reply'); return 'speaking'; }
    return '';
  }
  function motionTick() {
    if (!S.open || !room || room.hidden) return;
    try { if (document.hidden) return; } catch (e) {}
    var t = now();
    if (t < S.motionUntil) return;
    if (S.call.on) { setMotion('calling', 90000, 'call'); S.motionUntil = t + 90000; return; }
    if (S.rec.on) { setMotion('listening', 90000, 'rec'); S.motionUntil = t + 90000; return; }
    var k = MOTION_CYCLE[(S.motionCycleN++) % MOTION_CYCLE.length];
    setMotion(k, MOTION_CYCLE_MS, 'cycle');
  }
  function pauseAvatars() {
    var vs = avVideos();
    for (var i = 0; i < vs.length; i++) { try { vs[i].pause(); } catch (e) {} }
  }

  /* ── 2. 대화 말풍선 ────────────────────────────────────────────────────── */
  function scrollBottom() {
    try { bubblesEl.scrollTop = bubblesEl.scrollHeight; } catch (e) {}
  }
  function addSys(text) {
    var d = document.createElement('div');
    d.className = 'rk871-sys';
    d.innerHTML = ICO_WAVE + '<span>' + esc(text) + '</span>';
    bubblesEl.appendChild(d);
    scrollBottom();
    return d;
  }
  function addDateDivider(ts) {
    var d = document.createElement('div');
    d.className = 'rk871-date';
    d.textContent = dateLabel(ts);
    bubblesEl.appendChild(d);
    return d;
  }
  function addMsg(role, text, opts) {
    opts = opts || {};
    var ts = opts.ts || now();
    var isUser = role === 'user';
    var idv = opts.id || ('m' + (++S.msgSeq));
    var key = dayKey(ts);
    if (key !== S.lastDayKey) { addDateDivider(ts); S.lastDayKey = key; }

    var row = document.createElement('div');
    row.className = 'rk871-row ' + (isUser ? 'user' : 'ai');
    row.setAttribute('data-id', idv);
    row.setAttribute('data-role', isUser ? 'user' : 'ai');
    row.setAttribute('data-text', String(text == null ? '' : text));
    if (opts.voice) row.setAttribute('data-voice', '1');

    var quoteHtml = '';
    if (opts.quote && opts.quote.text) {
      quoteHtml = '<span class="rk871-quote"><b>↩ ' + esc(opts.quote.name || '레키') + '</b> ' + esc(opts.quote.text) + '</span>';
    }
    var timeHtml = '<span class="rk871-time">' + esc(timeLabel(ts)) + '</span>';
    var bubHtml = '<div class="rk871-bub">' + quoteHtml + esc(text) + '</div>';
    row.innerHTML =
      '<div class="rk871-bwrap"><div class="rk871-line">' + bubHtml + timeHtml + '</div><div class="rk871-reacts"></div></div>' +
      '<span class="rk871-swipeico" aria-hidden="true">' + ICO_REPLY + '</span>';

    bubblesEl.appendChild(row);
    if (opts.voice) S.lastAct = { type: 'voice-bubble', id: idv, text: text, at: now() };
    try { reactText(text, isUser ? 'user' : 'ai'); } catch (eR) {}
    try { sessionTouch(isUser ? 'user' : 'ai', text, ts); } catch (eS1) {}
    try { chatScheduleSave(); } catch (eS2) {}
    scrollBottom();
    return row;
  }
  function seedConversation() {
    var base = now() - 3 * 60000;
    addDateDivider(base - 60000);
    S.lastDayKey = dayKey(base - 60000);
    appendMsgOnly('ai', '레키 여기 있어요! 새 대화방이에요.', base - 60000);
    appendMsgOnly('ai', '말풍선을 오른쪽으로 → 당기면 답장, 꾹 누르면 복사 · 답장 · 선택 · 이모지 메뉴가 열려요.', base - 40000);
    appendMsgOnly('user', '서울 강남 역삼동인데 견인 가능해?', base - 20000);
    appendMsgOnly('ai', '네, 역삼동 주변 견인 가능한 기사를 확인해 볼게요. 차종과 번호판을 알려 주세요.', base);
  }
  function appendMsgOnly(role, text, ts) {
    var isUser = role === 'user';
    var idv = 'm' + (++S.msgSeq);
    var row = document.createElement('div');
    row.className = 'rk871-row ' + (isUser ? 'user' : 'ai');
    row.setAttribute('data-id', idv);
    row.setAttribute('data-role', isUser ? 'user' : 'ai');
    row.setAttribute('data-text', text);
    var timeHtml = '<span class="rk871-time">' + esc(timeLabel(ts)) + '</span>';
    row.innerHTML =
      '<div class="rk871-bwrap"><div class="rk871-line"><div class="rk871-bub">' + esc(text) + '</div>' + timeHtml + '</div><div class="rk871-reacts"></div></div>' +
      '<span class="rk871-swipeico" aria-hidden="true">' + ICO_REPLY + '</span>';
    bubblesEl.appendChild(row);
    try { sessionTouch(isUser ? 'user' : 'ai', text, ts); } catch (eS3) {}
    scrollBottom();
    return row;
  }
  function rowById(idv) {
    try { return bubblesEl.querySelector('.rk871-row[data-id="' + idv + '"]'); } catch (e) { return null; }
  }

  /* ── v900 (49번) — 대화·사진 연결·세션 영구 보관 ──────────────────────────
     · 메시지 목록(말풍선 innerHTML · 사진 카드 dataURL 포함) + 메타(msgSeq·draft) +
       직전 대화 맥락(session: 시작·마지막 시각 · turns · lastUser · lastAi) + 사진 스택 스냅샷
     · localStorage 'rk_talk_chat_871_v1' (talk-mode «대화 지워» clearChatStorage 정규식에 일치)
     · 톡방 닫기 · 새로고침 · 앱 종료(pagehide/visibilitychange) 때마다 저장 · 실패해도 크래시 0 */
  function sessionTouch(role, text, ts) {
    try {
      if (!S.session.startedAt) S.session.startedAt = ts || now();
      S.session.lastAt = ts || now();
      S.session.turns = (S.session.turns || 0) + 1;
      var t = String(text == null ? '' : text).slice(0, 200);
      if (role === 'user') S.session.lastUser = t; else S.session.lastAi = t;
    } catch (e) {}
  }
  function chatBuildSnapshot() {
    var html = bubblesEl ? (bubblesEl.innerHTML || '') : '';
    if (html.length > CHAT_CAP && bubblesEl) {
      var cl = bubblesEl.cloneNode(true);
      while (cl.children.length > 2 && cl.innerHTML.length > CHAT_CAP) cl.removeChild(cl.firstChild);
      html = cl.innerHTML;
    }
    var stackSnap = null;
    try {
      var st = window.__rk126 && window.__rk126.state ? window.__rk126.state() : null;
      if (st) stackSnap = { n: st.n, items: (st.items || []).map(function (x) { return { id: x.id, label: x.label, ts: x.ts }; }) };
    } catch (eSt) {}
    return {
      v: 1, at: now(), key: CHAT_KEY,
      html: html,
      meta: {
        msgSeq: S.msgSeq, aiSeq: S.aiSeq, sent: S.sent, lastDayKey: S.lastDayKey,
        draft: ta ? String(ta.value || '').slice(0, 2000) : '',
        rows: bubblesEl ? bubblesEl.querySelectorAll('.rk871-row').length : 0
      },
      session: clone(S.session),
      stack: stackSnap
    };
  }
  function chatPersist() {
    try {
      if (!bubblesEl) return false;
      var snap = chatBuildSnapshot();
      var raw = JSON.stringify(snap);
      var ok = false, tries = 0;
      while (!ok && tries < 4) {
        tries++;
        try { localStorage.setItem(CHAT_KEY, raw); ok = true; }
        catch (eq) {
          /* 용량 초과 → 오래된 줄부터 덜어 재시도(최근 대화는 최대한 보존) */
          var cl = bubblesEl.cloneNode(true);
          var drop = Math.max(1, Math.ceil(cl.children.length * 0.25));
          for (var i = 0; i < drop && cl.children.length > 1; i++) cl.removeChild(cl.firstChild);
          snap.html = cl.innerHTML;
          snap.meta.trimmed = (snap.meta.trimmed || 0) + drop;
          snap.meta.rows = cl.querySelectorAll('.rk871-row').length;
          raw = JSON.stringify(snap);
        }
      }
      S.persist = { ok: ok, at: now(), bytes: raw.length, rows: snap.meta.rows, key: CHAT_KEY, attempts: tries };
      return ok;
    } catch (e) {
      S.persist = { ok: false, at: now(), err: String(e).slice(0, 120), key: CHAT_KEY };
      return false;
    }
  }
  function chatScheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { try { chatPersist(); } catch (e) {} }, SAVE_DEBOUNCE);
  }
  function chatLoad() {
    try {
      var raw = localStorage.getItem(CHAT_KEY) || '';
      if (!raw) return null;
      var j = JSON.parse(raw);
      if (!j || typeof j.html !== 'string') return null;
      return j;
    } catch (e) { return null; }
  }
  function chatRestore() {
    if (!PERSIST || !bubblesEl) return false;
    try {
      bubblesEl.innerHTML = String(PERSIST.html || '');
      /* 반응 맵 복원 */
      S.reactions = {};
      var reacts = bubblesEl.querySelectorAll('.rk871-react');
      for (var i = 0; i < reacts.length; i++) {
        var rid = reacts[i].getAttribute('data-rid'), em = reacts[i].getAttribute('data-react');
        if (rid && em) { (S.reactions[rid] = S.reactions[rid] || []).push(em); }
      }
      /* 메시지 id 시퀀스 복원 — 새 메시지·재시드 충돌 0 */
      var maxN = 0, rows = bubblesEl.querySelectorAll('.rk871-row');
      for (var k = 0; k < rows.length; k++) {
        var mm = /^m(\d+)$/.exec(rows[k].getAttribute('data-id') || '');
        if (mm) maxN = Math.max(maxN, parseInt(mm[1], 10));
      }
      var meta = PERSIST.meta || {};
      S.msgSeq = Math.max(maxN, Number(meta.msgSeq) || 0);
      S.aiSeq = Number(meta.aiSeq) || 0;
      S.sent = Number(meta.sent) || 0;
      S.lastDayKey = meta.lastDayKey || '';
      if (PERSIST.session) { for (var p in PERSIST.session) S.session[p] = PERSIST.session[p]; }
      if (ta && meta.draft) { ta.value = String(meta.draft); try { autoGrow(); updateMainBtn(); } catch (e1) {} }
      S.restored++;
      S.persist = { ok: true, at: PERSIST.at || 0, bytes: String(PERSIST.html || '').length, rows: rows.length, key: CHAT_KEY, restored: true };
      try { window.__rk871Restored = { rows: rows.length, turns: S.session.turns, lastUser: S.session.lastUser, at: now() }; } catch (e2) {}
      return true;
    } catch (e) {
      try { S.persist = { ok: false, err: 'restore:' + String(e).slice(0, 80), key: CHAT_KEY }; } catch (e2) {}
      return false;
    }
  }
  function chatForget() {
    try { localStorage.removeItem(CHAT_KEY); } catch (e) {}
    S.persist = { ok: true, cleared: true, at: now(), key: CHAT_KEY };
    S.session = { startedAt: 0, lastAt: 0, turns: 0, lastUser: '', lastAi: '' };
    return true;
  }

  /* ── 3. 답장 미리보기 바 ───────────────────────────────────────────────── */
  function openReply(row) {
    if (!row) return false;
    var idv = row.getAttribute('data-id');
    var role = row.getAttribute('data-role');
    var txt = row.getAttribute('data-text') || '';
    S.reply = { id: idv, role: role, name: role === 'user' ? '내 메시지' : '레키', text: txt };
    replyTitle.textContent = (role === 'user' ? '내 메시지에 답장:' : '레키님께 답장:');
    replyPreview.textContent = '“' + (txt.length > 44 ? txt.slice(0, 44) + '…' : txt) + '”';
    replyBar.hidden = false;
    closeCtx();
    S.lastAct = { type: 'reply-open', id: idv, at: now() };
    try { ta.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }
  function closeReply() {
    S.reply = null;
    if (replyBar) replyBar.hidden = true;
  }

  /* ── 4. 보내기 · 레키 답장 ─────────────────────────────────────────────── */
  function autoGrow() {
    try {
      ta.style.height = 'auto';
      ta.style.height = Math.min(96, Math.max(24, ta.scrollHeight)) + 'px';
    } catch (e) {}
  }
  function updateMainBtn() {
    if (!mainBtn) return;
    var has = !!(ta && ta.value && ta.value.trim());
    mainBtn.classList.toggle('is-send', has || S.rec.on);
    mainBtn.classList.toggle('is-rec', S.rec.on);
    mainBtn.setAttribute('aria-label', S.rec.on ? '녹음 중지하고 전송' : (has ? '보내기' : '음성으로 말하기 — 파형 이퀄라이저'));
  }
  function sendMessage(text, opts) {
    text = String(text == null ? '' : text).trim();
    if (!text) return null;
    opts = opts || {};
    var q = opts.quote != null ? opts.quote : (S.reply ? { name: S.reply.name, text: S.reply.text } : null);
    var row = addMsg('user', text, { quote: q, voice: !!opts.voice });
    S.sent++;
    S.lastAct = { type: 'send', text: text, at: now() };
    if (S.reply) closeReply();
    if (ta) { ta.value = ''; autoGrow(); }
    updateMainBtn();
    scheduleAiReply(text, q);
    return row;
  }
  function aiIsAdmin() {
    try {
      var st = window.__talk && window.__talk.state;
      if (st && st.adminUnlocked) return true;
      var p = String((window.__talk && window.__talk.ADMIN_PASS) || '4984');
      return localStorage.getItem('rk_admin_key_v1') === p;
    } catch (e) { return false; }
  }
  function aiHistoryForRequest() {
    var out = [];
    try {
      var rows = bubblesEl ? bubblesEl.querySelectorAll('.rk871-row') : [];
      for (var i = 0; i < rows.length; i++) {
        var role = rows[i].getAttribute('data-role'); if (role !== 'user' && role !== 'ai') continue;
        if (rows[i].hasAttribute('data-ai-error') || rows[i].classList.contains('rk928-typing')) continue;
        var t = String(rows[i].getAttribute('data-text') || '').trim(); if (!t) continue;
        out.push({ role: role === 'user' ? 'user' : 'assistant', content: t });
      }
    } catch (e0) {}
    out = out.slice(-14);
    /* 마지막 항목은 방금 보낸 내 메시지와 같은 문장이므로 query 와 겹치지 않게 제거 */
    if (out.length && out[out.length - 1].role === 'user') out.pop();
    return out;
  }
  function addAiTypingRow() {
    var row = document.createElement('div');
    row.className = 'rk871-row ai rk928-typing';
    row.setAttribute('data-role', 'ai');
    row.setAttribute('aria-label', '레키가 답을 생각하고 있어요');
    row.innerHTML = '<div class="rk871-bwrap"><div class="rk871-line"><div class="rk871-bub"><span class="rk928-dots" aria-hidden="true"><i></i><i></i><i></i></span></div></div></div>';
    try { bubblesEl.appendChild(row); scrollBottom(); } catch (e0) {}
    return row;
  }
  function addAiErrorRow(text, reason) {
    var msg = '지금 AI 서버에 연결하지 못했어요. 잠시 뒤 다시 보내 주세요.';
    var row = addMsg('ai', msg);
    try {
      row.setAttribute('data-ai-error', '1');
      row.setAttribute('data-ai-err-why', String(reason || ''));
      var bub = row.querySelector('.rk871-bub');
      if (bub) {
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'rk928-retry'; btn.textContent = '↻ 다시 보내기';
        btn.setAttribute('aria-label', 'AI 서버에 다시 보내기');
        btn.addEventListener('click', function (ev) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (e1) {}
          try { if (row.parentNode) row.parentNode.removeChild(row); } catch (e2) {}
          var rs = bubblesEl ? bubblesEl.querySelectorAll('.rk871-row[data-ai-reply="1"]') : [];
          scheduleAiReply(text, null);
        });
        bub.appendChild(document.createTextNode(' '));
        bub.appendChild(btn);
      }
    } catch (e3) {}
    return row;
  }
  function scheduleAiReply(text, quoted) {
    if (!text) return;
    var typing = addAiTypingRow();
    var prior = aiHistoryForRequest();
    var payload = {
      query: String(text), sid: 'rk871-' + (S.session && S.session.startedAt ? S.session.startedAt : 'live'),
      ver: 'rk871-928', locationName: '', history: prior, voice: 0, via: 'rk871'
    };
    try { if (aiIsAdmin()) payload.adminKey = String((window.__talk && window.__talk.ADMIN_PASS) || '4984'); } catch (eAk) {}
    S.aiNet.calls++;
    var done = false;
    var finish = function (ok, obj, why) {
      if (done) return; done = true;
      clearTimeout(tm);
      try { if (typing && typing.parentNode) typing.parentNode.removeChild(typing); } catch (eR0) {}
      if (!S.open) return;
      if (!ok) {
        S.aiNet.fail++;
        S.aiNet.last = { ok: false, why: String(why || ''), at: now() };
        addAiErrorRow(text, why);
        S.lastAct = { type: 'ai-error', why: String(why || ''), at: now() };
        return;
      }
      S.aiNet.ok++;
      S.aiNet.last = { ok: true, intent: obj.intent || '', model: obj.model || '', at: now() };
      var r = addMsg('ai', obj.reply);
      r.setAttribute('data-ai-reply', '1');
      r.setAttribute('data-ai-live', '1');
      if (obj.intent) r.setAttribute('data-ai-intent', String(obj.intent));
      S.lastAct = { type: 'ai-reply', text: obj.reply, at: now() };
    };
    var ctl = null, tm = 0;
    try {
      if (typeof AbortController === 'function') {
        ctl = new AbortController();
        tm = setTimeout(function () { try { ctl.abort(); } catch (eA0) {} finish(false, null, 'timeout'); }, 32000);
      }
    } catch (eC0) {}
    try {
      fetch(AI_API + '/api/chat', {
        method: 'POST', mode: 'cors', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify(payload)
      }).then(function (res) {
        return res.json()['catch'](function () { return null; }).then(function (j) { return { status: res.status, ok: res.ok, j: j }; });
      }).then(function (r) {
        var j = r.j || {};
        var reply = (typeof j.reply === 'string') ? j.reply.trim() : '';
        if (!r.ok || !reply || j.fallback === true) { finish(false, null, !r.ok ? ('http_' + r.status) : (j.fallback === true ? 'fallback' : 'empty')); return; }
        finish(true, j);
      })['catch'](function (err) {
        finish(false, null, 'net:' + String((err && (err.name || err.message)) || err).slice(0, 30));
      });
    } catch (eF0) {
      finish(false, null, 'fetch_ex');
    }
  }

  /* ── 5. 롱프레스 컨텍스트 메뉴 (반투명 유리) ───────────────────────────── */
  function openCtx(row) {
    if (!row) return;
    var idv = row.getAttribute('data-id');
    S.ctx = { open: true, id: idv };
    ctxEl.innerHTML =
      '<div class="rk871-ctx-row">' +
        '<button type="button" class="rk871-ctx-btn" data-ctx="copy">' + ico('i-doc') + '<span>복사</span></button>' +
        '<button type="button" class="rk871-ctx-btn" data-ctx="img" data-rk318-ctx="1">' + '<svg class="rk871-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4.2 17 4.6-4.4 3.4 3 3-2.6 4.6 4.2"/></svg>' + '<span>이미지 저장</span></button>' +
        '<button type="button" class="rk871-ctx-btn" data-ctx="reply">' + ICO_REPLY + '<span>답장</span></button>' +
        '<button type="button" class="rk871-ctx-btn" data-ctx="select">' + ico('i-check') + '<span>선택</span></button>' +
      '</div>' +
      '<div class="rk871-ctx-sep"></div>' +
      '<div class="rk871-ctx-emoji">' +
        ['👍', '❤️', '😂', '👌'].map(function (em) {
          return '<button type="button" data-ctx="emoji" data-emoji="' + em + '" aria-label="' + em + ' 반응">' + em + '</button>';
        }).join('') +
      '</div>';
    ctxEl.hidden = false;
    positionCtx(row);
    S.lastAct = { type: 'ctx-open', id: idv, at: now() };
  }
  function positionCtx(row) {
    try {
      var rr = room.getBoundingClientRect();
      var br = row.querySelector('.rk871-bub').getBoundingClientRect();
      var cw = ctxEl.offsetWidth || 220, ch = ctxEl.offsetHeight || 118;
      var left = br.left - rr.left + (br.width - cw) / 2;
      left = Math.max(8, Math.min(rr.width - cw - 8, left));
      var top = br.top - rr.top - ch - 10;
      if (top < 8) top = br.bottom - rr.top + 10;
      if (top + ch > rr.height - 8) top = Math.max(8, rr.height - ch - 8);
      ctxEl.style.left = Math.round(left) + 'px';
      ctxEl.style.top = Math.round(top) + 'px';
    } catch (e) {}
  }
  function closeCtx() {
    if (!S.ctx.open) { if (ctxEl) ctxEl.hidden = true; return; }
    S.ctx = { open: false, id: null };
    if (ctxEl) ctxEl.hidden = true;
  }
  function copyText(t) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t)['catch'](function () {});
        return true;
      }
    } catch (e) {}
    try {
      var t2 = document.createElement('textarea');
      t2.value = t; t2.style.position = 'fixed'; t2.style.left = '-9999px';
      document.body.appendChild(t2); t2.select();
      document.execCommand('copy');
      document.body.removeChild(t2);
      return true;
    } catch (e2) { return false; }
  }
  function addReaction(row, emoji) {
    var idv = row.getAttribute('data-id');
    var list = S.reactions[idv] || (S.reactions[idv] = []);
    var i = list.indexOf(emoji);
    if (i >= 0) list.splice(i, 1); else list.push(emoji);
    var wrap = row.querySelector('.rk871-reacts');
    wrap.innerHTML = list.map(function (em) {
      return '<button type="button" class="rk871-react" data-react="' + em + '" data-rid="' + idv + '" aria-label="' + em + ' 반응 1개">' + em + ' <b>1</b></button>';
    }).join('');
    S.lastAct = { type: 'reaction', id: idv, emoji: emoji, at: now() };
  }
  function onCtxPick(btn) {
    var act = btn.getAttribute('data-ctx');
    var row = rowById(S.ctx.id);
    if (!row) { closeCtx(); return; }
    if (act === 'copy') {
      var txt = row.getAttribute('data-text') || '';
      copyText(txt);
      S.copyClicks++;
      S.lastAct = { type: 'copy', id: S.ctx.id, at: now() };
      closeCtx();
      toast('복사했어요!');
      return;
    }
    if (act === 'reply') { closeCtx(); openReply(row); return; }
    if (act === 'img') {   /* v942g 318번 — 꾹 누른 말풍선을 선명한 PNG(2x)로 저장 — 기기 다운로드 + 자체 보관함 + 원본 글자 */
      closeCtx();
      S.lastAct = { type: 'img-save', id: S.ctx.id || row.getAttribute('data-id'), at: now() };
      try { if (typeof window.rk318SaveBubbleAsImage === 'function') window.rk318SaveBubbleAsImage(row, { source: 'rk871-ctx' }); } catch (eImg) {}
      return;
    }
    if (act === 'select') {
      var same = S.selectedId === S.ctx.id;
      try { bubblesEl.querySelectorAll('.rk871-row.is-selected').forEach(function (r) { r.classList.remove('is-selected'); }); } catch (e) {}
      if (same) { S.selectedId = null; toast('선택을 풀었어요'); }
      else { S.selectedId = S.ctx.id; row.classList.add('is-selected'); toast('메시지를 선택했어요'); }
      S.lastAct = { type: 'select', id: S.ctx.id, selected: !same, at: now() };
      closeCtx();
      return;
    }
    if (act === 'emoji') {
      addReaction(row, btn.getAttribute('data-emoji'));
      closeCtx();
      return;
    }
  }

  /* ── 6. ① 오른쪽 당기기 답장 + ② 롱프레스 (포인터 제스처) ──────────────── */
  var ptr = null;
  function ptrListen(on) {
    var fn = on ? 'addEventListener' : 'removeEventListener';
    window[fn]('pointermove', onPtrMove);
    window[fn]('pointerup', onPtrUp);
    window[fn]('pointercancel', onPtrCancel);
  }
  function clearPtr() {
    if (!ptr) return null;
    var p = ptr;
    if (p.lp) { clearTimeout(p.lp); p.lp = 0; }
    ptr = null;
    ptrListen(false);
    return p;
  }
  function resetRow(row) {
    if (!row) return;
    row.classList.remove('is-swiping', 'is-armed');
    row.style.removeProperty('--rk871-dx');
  }
  function onBubbleDown(e) {
    if (!S.open || S.stage !== 3) return;
    if (e.target && e.target.closest && e.target.closest('button, a, textarea, input')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    var row = e.target && e.target.closest ? e.target.closest('.rk871-row') : null;
    if (!row) return;
    clearPtr();
    closeCtx();
    ptr = { id: e.pointerId, row: row, x: e.clientX, y: e.clientY, mode: 'pending', armed: false, lp: 0 };
    ptrListen(true);
    ptr.lp = setTimeout(function () {
      if (!ptr || ptr.row !== row || ptr.mode !== 'pending') return;
      ptr.lp = 0; ptr.mode = 'lp';
      S.longPresses++;
      pulse();
      openCtx(row);
    }, LP_MS);
  }
  function onPtrMove(e) {
    if (!ptr || (e.pointerId !== undefined && e.pointerId !== ptr.id)) return;
    var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
    if (ptr.mode === 'lp') return;
    if (ptr.mode === 'pending') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (ptr.lp) { clearTimeout(ptr.lp); ptr.lp = 0; }
      /* 가로로 오른쪽으로 당길 때만 답장 제스처 — 정지·세로 스크롤·왼쪽은 건드리지 않는다 */
      if (dx > 6 && dx >= Math.abs(dy)) {
        ptr.mode = 'swipe';
        ptr.row.classList.add('is-swiping');
      } else {
        ptr.mode = 'scroll';
        return;
      }
    }
    if (ptr.mode !== 'swipe') return;
    var v = Math.max(0, Math.min(120, dx));
    ptr.row.style.setProperty('--rk871-dx', Math.round(v) + 'px');
    var arm = dx >= SWIPE_PX && dx > Math.abs(dy) * 1.25;
    if (arm && !ptr.armed) {
      ptr.armed = true;
      ptr.row.classList.add('is-armed');
      S.swipeArms++;
      S.lastAct = { type: 'swipe-arm', id: ptr.row.getAttribute('data-id'), dx: Math.round(dx), at: now() };
      pulse();
    } else if (!arm && ptr.armed) {
      ptr.armed = false;
      ptr.row.classList.remove('is-armed');
    }
  }
  function onPtrUp(e) {
    if (!ptr || (e.pointerId !== undefined && e.pointerId !== ptr.id)) return;
    var p = clearPtr();
    if (p.mode === 'swipe') {
      resetRow(p.row);
      if (p.armed) { openReply(p.row); S.lastAct = { type: 'swipe-reply', id: p.row.getAttribute('data-id'), at: now() }; }
    }
  }
  function onPtrCancel(e) {
    if (!ptr || (e.pointerId !== undefined && e.pointerId !== ptr.id)) return;
    var p = clearPtr();
    if (p && p.row) resetRow(p.row);
  }

  /* ── 7. ③ 마이크 파형 이퀄라이저 ──────────────────────────────────────── */
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function sizeWave() {
    if (!waveCanvas) return;
    var r = waveCanvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    waveCanvas.width = Math.max(60, Math.round(r.width * dpr));
    waveCanvas.height = Math.max(20, Math.round(r.height * dpr));
    S.rec.cw = waveCanvas.width; S.rec.ch = waveCanvas.height;
  }
  function drawWave() {
    if (!S.rec.on || !waveCanvas) return;
    var g = waveCanvas.getContext('2d');
    if (!g) return;
    var w = waveCanvas.width, h = waveCanvas.height;
    if (!w || !h) { sizeWave(); w = waveCanvas.width; h = waveCanvas.height; }
    var t = (now() - S.rec.startedAt) / 2000;
    g.clearRect(0, 0, w, h);
    var barW = Math.max(3, Math.round(w / 52));
    var gap = Math.max(2, Math.round(barW * 0.6));
    var step = barW + gap;
    var n = Math.ceil(w / step) + 2;
    var grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(56,189,248,.20)');
    grad.addColorStop(0.28, '#38bdf8');
    grad.addColorStop(0.66, '#2563eb');
    grad.addColorStop(1, '#1b84ff');
    g.fillStyle = grad;
    var flow = (t * step * 3.4) % step;        /* 왼쪽으로 흘러가는 위상 */
    for (var i = 0; i < n; i++) {
      var x = w - i * step - flow;
      if (x + barW < 0) continue;
      var ph = i * 0.62 + t * 5.2;
      var a = 0.2 + 0.8 * Math.abs(Math.sin(ph) * Math.cos(ph * 0.41 + 1.2));
      var env = 0.55 + 0.45 * Math.sin((Math.max(0, Math.min(w, x)) / w) * Math.PI);
      var bh = Math.max(barW, h * a * env);
      roundRect(g, x, (h - bh) / 2, barW, bh, barW / 2);
      g.fill();
    }
    S.rec.frames++;
    S.rec.raf = requestAnimationFrame(drawWave);
  }
  function tickRec() {
    var sec = Math.floor((now() - S.rec.startedAt) / 1000);
    S.rec.secs = sec;
    if (recTime) recTime.textContent = pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }
  function startRec() {
    if (S.rec.on) return;
    if (S.stage !== 3) return;
    S.rec.on = true; S.rec.startedAt = now(); S.rec.secs = 0; S.rec.frames = 0;
    S.rec.count++;
    try { if (S.open) setMotion('listening', 90000, 'rec'); } catch (eM0) {}
    typeWrap.classList.add('is-rec');
    inputBar.classList.add('is-rec');
    tickRec();
    clearInterval(S.rec.timer);
    S.rec.timer = setInterval(tickRec, 200);
    updateMainBtn();
    sizeWave();
    if (S.rec.raf) cancelAnimationFrame(S.rec.raf);
    drawWave();
    S.lastAct = { type: 'rec-start', at: now() };
  }
  function stopRec(send) {
    if (!S.rec.on) return;
    var sec = Math.floor((now() - S.rec.startedAt) / 1000);
    S.rec.on = false; S.rec.secs = sec;
    clearInterval(S.rec.timer); S.rec.timer = 0;
    if (S.rec.raf) { cancelAnimationFrame(S.rec.raf); S.rec.raf = 0; }
    typeWrap.classList.remove('is-rec');
    inputBar.classList.remove('is-rec');
    updateMainBtn();
    if (send) {
      S.rec.lastText = VOICE_SAMPLE; S.recSent++;
      S.lastAct = { type: 'rec-send', text: VOICE_SAMPLE, secs: sec, at: now() };
      sendMessage(VOICE_SAMPLE, { voice: true });
    } else {
      S.lastAct = { type: 'rec-cancel', secs: sec, at: now() };
      try { if (S.open && !S.call.on) setMotion('idle', 1200, 'rec-end'); } catch (eM1) {}
    }
  }

  /* ── 8. ④ 3단계 통화 UX ───────────────────────────────────────────────── */
  function layoutCallH() {
    if (!room) return;
    var vh = room.clientHeight || window.innerHeight || 915;
    room.style.setProperty('--rk871-callh', Math.round(vh * 0.2) + 'px');
  }
  function callSecs() { return S.call.on ? Math.floor((now() - S.call.startedAt) / 1000) : (S.call.secs || 0); }
  function updateBadge() {
    if (!badgeEl) return;
    var on = S.call.on;
    badgeT.textContent = on ? fmtClock(callSecs()) : '대기';
    badgeEl.classList.toggle('is-call', on);
    badgeEl.setAttribute('aria-label', on ? ('음성 대화 통화 중 ' + fmtClock(callSecs()) + ' — 누르면 2:8 통화 바 열기') : '음성 대화 대기 — 누르면 통화 시작');
  }
  function paintCallControls() {
    var sp = S.call.speaker ? 'true' : 'false', mu = S.call.muted ? 'true' : 'false';
    [id('rk871CbSpk'), id('rk871FullSpk')].forEach(function (b) { if (b) b.setAttribute('aria-pressed', sp); });
    [id('rk871CbMute'), id('rk871FullMute')].forEach(function (b) { if (b) b.setAttribute('aria-pressed', mu); });
    var lb1 = id('rk871CbMuteLb'), lb2 = id('rk871FullMuteLb');
    if (lb1) lb1.textContent = S.call.muted ? '음소거 켜짐' : '음소거';
    if (lb2) lb2.textContent = S.call.muted ? '음소거 켜짐' : '음소거';
    var fullSub = id('rk871FullSub');
    if (fullSub) fullSub.textContent = '통화 중 · 음성 연결됨' + (S.call.muted ? ' · 음소거' : '') + (S.call.speaker ? ' · 스피커' : '');
  }
  function tickCall() {
    if (!S.call.on) return;
    var sec = Math.floor((now() - S.call.startedAt) / 1000);
    S.call.secs = sec;
    if (fullClock) fullClock.textContent = fmtClock(sec);
    if (cbClock) cbClock.textContent = fmtClock(sec);
    updateBadge();
  }
  function setStage(st) {
    S.stage = st;
    if (!room) return;
    room.setAttribute('data-stage', String(st));
    if (callFull) callFull.hidden = st !== 1;
    if (callBar) callBar.hidden = st !== 2;
    layoutCallH();
    updateBadge();
    S.lastAct = { type: 'stage', stage: st, at: now() };
    if (st === 3) setTimeout(scrollBottom, 30);
  }
  function startCall() {
    if (S.call.on) { if (S.stage !== 1) setStage(S.stage === 3 ? 2 : 1); return; }
    S.call.on = true; S.call.startedAt = now(); S.call.secs = 0; S.callCount++;
    S.call.muted = false; S.call.speaker = true;
    if (fullClock) fullClock.textContent = '0:00';
    if (cbClock) cbClock.textContent = '0:00';
    clearInterval(S.call.timer);
    S.call.timer = setInterval(tickCall, 400);
    if (headerCall) { headerCall.classList.add('is-on'); headerCall.setAttribute('aria-pressed', 'true'); }
    paintCallControls();
    setStage(1);
    try { setMotion('calling', 90000, 'call'); } catch (eM2) {}
    S.lastAct = { type: 'call-start', at: now() };
  }
  function endCall() {
    if (!S.call.on) return false;
    var sec = Math.floor((now() - S.call.startedAt) / 1000);
    S.call.on = false; S.call.secs = sec;
    clearInterval(S.call.timer); S.call.timer = 0;
    if (headerCall) { headerCall.classList.remove('is-on'); headerCall.setAttribute('aria-pressed', 'false'); }
    addSys('음성 대화 · ' + fmtClock(sec));
    setStage(3);
    updateBadge();
    try { setMotion('idle', 1800, 'call-end'); } catch (eM3) {}
    S.lastAct = { type: 'call-end', secs: sec, at: now() };
    return true;
  }
  function toggleSpeaker() { S.call.speaker = !S.call.speaker; paintCallControls(); S.lastAct = { type: 'speaker', on: S.call.speaker, at: now() }; }
  function toggleMute() { S.call.muted = !S.call.muted; paintCallControls(); toast(S.call.muted ? '음소거를 켰어요' : '음소거를 껐어요'); S.lastAct = { type: 'mute', on: S.call.muted, at: now() }; }

  /* ── 9. 열기 · 닫기 · 보관함 · 토스트 ───────────────────────────────────── */
  /* ── v928 (243) — 관리자(4984) 인증 상태에서만 대화방 상단에 «🔐 관리자 실행» 직결 버튼 ── */
  function ensureAdminGo() {
    try {
      var rm = room || id('rk871Room'); if (!rm) return;
      /* 새로고침 뒤 저장본에 남은 «생각 중…» 점(typing) 줄이 있으면 한 번만 지운다 */
      if (!S._typingCleaned) { S._typingCleaned = 1; var bl = id('rk871Bubbles'); if (bl) { var ts = bl.querySelectorAll('.rk928-typing'); for (var ti = 0; ti < ts.length; ti++) { if (ts[ti].parentNode) ts[ti].parentNode.removeChild(ts[ti]); } } }
      var btn = id('rk928AdminGo');
      if (!aiIsAdmin()) { if (btn && btn.parentNode) btn.parentNode.removeChild(btn); return; }
      if (btn) { if (!btn.parentNode) rm.appendChild(btn); return; }
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'rk928AdminGo'; btn.className = 'rk928-admgo';
      btn.setAttribute('aria-label', '관리자 실행 멀티 AI 방으로 바로 가기');
      btn.innerHTML = '🔐 관리자 실행';
      btn.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        try { if (window.__rk906Admin && typeof window.__rk906Admin.open === 'function') window.__rk906Admin.open(); } catch (e1) {}
      });
      rm.appendChild(btn);
    } catch (e2) {}
  }
  try { setInterval(ensureAdminGo, 900); } catch (eAg0) {}
  function openRoom() {
    ensureDom();
    if (S.open) return;
    S.open = true; S.opens++;
    room.hidden = false;
    try { ensureAdminGo(); } catch (eAg1) {}
    layoutCallH();
    if (!S.msgSeq && !S.restored) seedConversation();
    if (S.restored && ta && ta.value) { try { autoGrow(); updateMainBtn(); } catch (eDraft0) {} }
    S.call.on = false; clearInterval(S.call.timer); S.call.timer = 0; S.call.secs = 0;
    if (headerCall) { headerCall.classList.remove('is-on'); headerCall.setAttribute('aria-pressed', 'false'); }
    paintCallControls();
    setStage(3);
    updateMainBtn();
    closeCtx(); closeReply(); closeArch();
    S.motionCycleN = 0;
    try { bindAvatars(); setMotion('idle', 5000, 'open'); } catch (eM4) {}
    setTimeout(scrollBottom, 30);
    S.lastAct = { type: 'open', at: now() };
  }
  function closeRoom() {
    if (!S.open) return;
    if (S.rec.on) stopRec(false);
    if (S.call.on) { S.call.on = false; clearInterval(S.call.timer); S.call.timer = 0; if (headerCall) { headerCall.classList.remove('is-on'); headerCall.setAttribute('aria-pressed', 'false'); } }
    S.open = false; S.closes++;
    closeCtx(); closeReply(); closeArch();
    try { pauseAvatars(); } catch (eM5) {}
    if (room) { room.hidden = true; room.setAttribute('data-stage', '3'); }
    S.stage = 3;
    if (callFull) callFull.hidden = true;
    if (callBar) callBar.hidden = true;
    updateBadge();
    try { chatPersist(); } catch (ePc) {}
    S.lastAct = { type: 'close', at: now() };
  }
  function openArch() { if (archEl) archEl.hidden = false; S.lastAct = { type: 'arch-open', at: now() }; }
  function closeArch() { if (archEl) archEl.hidden = true; }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2000);
  }

  /* ── 10. 이벤트 바인딩 ─────────────────────────────────────────────────── */
  function bindEvents() {
    /* 헤더 */
    id('rk871Back').addEventListener('click', function (e) { e.preventDefault(); closeRoom(); });
    id('rk871Call').addEventListener('click', function (e) {
      e.preventDefault();
      if (!S.call.on) startCall();
      else if (S.stage === 3) setStage(2);
      else setStage(1);
    });
    id('rk871ArchBtn').addEventListener('click', function (e) { e.preventDefault(); if (archEl.hidden) openArch(); else closeArch(); });
    id('rk871ArchX').addEventListener('click', function (e) { e.preventDefault(); closeArch(); });
    archEl.addEventListener('click', function (e) { if (e.target === archEl) closeArch(); });

    /* 3단계 상태 배지 */
    badgeEl.addEventListener('click', function (e) {
      e.preventDefault();
      if (S.call.on) setStage(2); else startCall();
    });

    /* 말풍선 제스처 */
    bubblesEl.addEventListener('pointerdown', onBubbleDown);
    bubblesEl.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.rk871-row')) e.preventDefault(); });
    bubblesEl.addEventListener('selectstart', function (e) { if (e.target && e.target.closest && e.target.closest('.rk871-row')) e.preventDefault(); });
    bubblesEl.addEventListener('click', function (e) {
      var rb = e.target.closest ? e.target.closest('.rk871-react') : null;
      if (!rb) return;
      var row = rb.closest('.rk871-row');
      if (row) addReaction(row, rb.getAttribute('data-react'));
    });

    /* 컨텍스트 메뉴 */
    ctxEl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      onCtxPick(b);
    });

    /* 답장 미리보기 바 */
    id('rk871ReplyPaste').addEventListener('click', function (e) {
      e.preventDefault();
      if (!S.reply) return;
      ta.value = S.reply.text;
      autoGrow(); updateMainBtn();
      try { ta.focus({ preventScroll: true }); } catch (e0) {}
      S.lastAct = { type: 'reply-paste', at: now() };
    });
    id('rk871ReplyX').addEventListener('click', function (e) { e.preventDefault(); closeReply(); S.lastAct = { type: 'reply-cancel', at: now() }; });

    /* 입력 · 마이크 */
    ta.addEventListener('input', function () { autoGrow(); updateMainBtn(); chatScheduleSave(); });
    ta.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      if (ta.value && ta.value.trim()) sendMessage(ta.value);
    });
    inputBar.addEventListener('submit', function (e) { e.preventDefault(); if (ta.value && ta.value.trim()) sendMessage(ta.value); });
    mainBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (S.rec.on) { stopRec(true); return; }
      if (ta.value && ta.value.trim()) { sendMessage(ta.value); return; }
      startRec();
    });
    id('rk871Cancel').addEventListener('click', function (e) { e.preventDefault(); stopRec(false); });

    /* 통화 바 (2단계) */
    id('rk871CbMin').addEventListener('click', function (e) { e.preventDefault(); setStage(3); });
    id('rk871CbMax').addEventListener('click', function (e) { e.preventDefault(); setStage(1); });
    id('rk871CbMid').addEventListener('click', function (e) { e.preventDefault(); setStage(3); });
    id('rk871CbSpk').addEventListener('click', function (e) { e.preventDefault(); toggleSpeaker(); });
    id('rk871CbEnd').addEventListener('click', function (e) { e.preventDefault(); endCall(); });
    id('rk871CbMute').addEventListener('click', function (e) { e.preventDefault(); toggleMute(); });

    /* 전체 통화 (1단계) */
    id('rk871FullMenu').addEventListener('click', function (e) { e.preventDefault(); setStage(2); });
    id('rk871FullMin').addEventListener('click', function (e) { e.preventDefault(); setStage(2); });
    id('rk871FullSpk').addEventListener('click', function (e) { e.preventDefault(); toggleSpeaker(); });
    id('rk871FullEnd').addEventListener('click', function (e) { e.preventDefault(); endCall(); });
    id('rk871FullMute').addEventListener('click', function (e) { e.preventDefault(); toggleMute(); });

    /* 바깥 터치 — 롱프레스 메뉴 닫기 */
    document.addEventListener('pointerdown', function (e) {
      if (!S.ctx.open) return;
      var t = e.target;
      if (t && t.closest && t.closest('#rk871Ctx')) return;
      closeCtx();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !S.open) return;
      if (S.ctx.open) { closeCtx(); return; }
      if (!archEl.hidden) { closeArch(); return; }
      if (S.stage === 1 || S.stage === 2) { setStage(S.stage === 1 ? 2 : 3); return; }
    });
    window.addEventListener('resize', function () { layoutCallH(); if (S.rec.on) sizeWave(); });
  }

  /* ── 11. 홈 [작업중] 대화방 위젯 ───────────────────────────────────────── */
  var WIP_ITEM = {
    key: WIP_KEY, label: '[작업중] 대화방', sub: '당기기 답장 · 롱프레스 · 파형 · 3단계 통화',
    tag: '작업중', emoji: '💬', ico: 'i-chat',
    grad: 'linear-gradient(160deg,#a78bfa 0%,#6366f1 52%,#312e81 100%)', act: ''
  };
  function wipChatCardHtml() {
    return '<div class="tr-pf-card is-wip" role="button" tabindex="-1" data-pf="' + WIP_KEY + '" aria-label="작업중 대화방 — 톡 하면 새 대화방 열기">'
      + '<span class="tr-pf-art" style="background:linear-gradient(160deg,#a78bfa 0%,#6366f1 52%,#312e81 100%)">'
      + '<span class="rk871-wip-emoji" aria-hidden="true">💬</span>'
      + '<span class="rk871-wip-tag" aria-hidden="true">NEW · 작업중</span>'
      + '</span>'
      + '<span class="tr-pf-lb"><b>[작업중] 대화방</b></span>'
      + '<button type="button" class="tr-pf-fav" data-pf="' + WIP_KEY + '" aria-pressed="false" aria-label="[작업중] 대화방 즐겨찾기">☆</button>'
      + '</div>';
  }
  function ensureWidget() {
    try {
      var T = window.__talk;
      if (!T || !T.PF_DECK_ORDER || !T.PF_DECK_ITEMS || !T.PF_VISIBLE_ORDER || !T.PF_DECK_INDEX || !T.PF_INDEX) return false;
      var deck = id('pfDeck'); if (!deck) return false;
      var ord = T.PF_DECK_ORDER, items = T.PF_DECK_ITEMS, vis = T.PF_VISIBLE_ORDER;
      if (!T.PF_DECK_INDEX[WIP_KEY]) T.PF_DECK_INDEX[WIP_KEY] = WIP_ITEM;
      if (!T.PF_INDEX[WIP_KEY]) T.PF_INDEX[WIP_KEY] = WIP_ITEM;
      var anchor = ord.indexOf('wipdispatch') >= 0 ? 'wipdispatch' : 'ai';
      var changed = false;
      if (ord.indexOf(WIP_KEY) < 0) {
        var oi = ord.indexOf(anchor);
        ord.splice(oi >= 0 ? oi + 1 : ord.length, 0, WIP_KEY); changed = true;
      }
      var hasItem = false;
      for (var i = 0; i < items.length; i++) if (items[i] && items[i].key === WIP_KEY) { hasItem = true; break; }
      if (!hasItem) {
        var ii = -1;
        for (var j = 0; j < items.length; j++) if (items[j] && items[j].key === anchor) { ii = j; break; }
        items.splice(ii >= 0 ? ii + 1 : items.length, 0, WIP_ITEM); changed = true;
      }
      if (vis.indexOf(WIP_KEY) < 0) {
        var vi = vis.indexOf(anchor);
        vis.splice(vi >= 0 ? vi + 1 : vis.length, 0, WIP_KEY); changed = true;
      }
      var card = deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      if (!card) {
        var wrap = document.createElement('div');
        wrap.innerHTML = wipChatCardHtml();
        card = wrap.firstChild;
        var anchorCard = deck.querySelector('.tr-pf-card[data-pf="' + anchor + '"]');
        if (anchorCard && anchorCard.parentNode === deck && anchorCard.nextSibling) deck.insertBefore(card, anchorCard.nextSibling);
        else if (anchorCard && anchorCard.parentNode === deck) deck.appendChild(card);
        else deck.appendChild(card);
        changed = true;
      }
      if (card.classList.contains('is-hidden')) { card.classList.remove('is-hidden'); changed = true; }
      var dots = id('pfDots');
      if (dots) {
        if (dots.children.length === ord.length - 1) {
          var di = document.createElement('i');
          var idx = ord.indexOf(WIP_KEY);
          dots.insertBefore(di, dots.children[idx] || null); changed = true;
        } else if (dots.children.length !== ord.length) {
          dots.innerHTML = ord.map(function () { return '<i></i>'; }).join(''); changed = true;
        }
      }
      if (changed && typeof T.renderPf === 'function') { try { T.renderPf(); } catch (eR) {} }
      S.widget.added = !!deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      return changed;
    } catch (e0) { return false; }
  }
  function onDocClickCapture(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var wc = t.closest('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]');
    if (!wc) return;
    if (t.closest('.tr-pf-fav')) return;      /* ☆ 즐겨찾기는 기본 동작 */
    try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
    if (!wc.classList.contains('is-c')) {
      try { window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf(WIP_KEY)); } catch (e1) {}
      return;
    }
    openRoom();
  }

  /* ── 12. 시작 ──────────────────────────────────────────────────────────── */
  function init() {
    try { PERSIST = chatLoad(); } catch (eP0) { PERSIST = null; }
    try { engineLoad(); } catch (eE0) {}
    try { installEngineWatch(); } catch (eE1) {}
    try { document.addEventListener('click', onDocClickCapture, true); } catch (e0) {}
    /* v900 — 앱 종료·백그라운드 전환·새로고침 직전에도 즉시 저장 */
    try {
      window.addEventListener('pagehide', function () { try { chatPersist(); } catch (e1) {} });
      window.addEventListener('beforeunload', function () { try { chatPersist(); } catch (e2) {} });
      document.addEventListener('visibilitychange', function () { if (document.hidden) { try { chatPersist(); } catch (e3) {} } });
    } catch (ePE) {}
    ensureWidget();
    setTimeout(ensureWidget, 350);
    setTimeout(ensureWidget, 1100);
    setInterval(function () { if (!S.widget.added) ensureWidget(); }, 900);
    try { setInterval(motionTick, 1000); } catch (eM6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 13. 검증 API ──────────────────────────────────────────────────────── */
  function rectOf(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
  }
  window.__rk871 = {
    version: VERSION,
    KEY: WIP_KEY, SWIPE_PX: SWIPE_PX, LP_MS: LP_MS, VOICE_SAMPLE: VOICE_SAMPLE,
    open: openRoom, close: closeRoom, ensureWidget: ensureWidget,
    goStage: function (st) { if (!S.open) openRoom(); if (st === 1 && !S.call.on) startCall(); else setStage(st); },
    startCall: startCall, endCall: endCall,
    startRec: function () { if (!S.open) openRoom(); startRec(); },
    stopRec: stopRec,
    sendMessage: sendMessage,
    persist: chatPersist, restore: chatRestore, forget: chatForget, session: function () { return clone(S.session); },
    motionFor: motionFor, setMotion: setMotion, MOTIONS: MOTIONS, MOTION_RULES: MOTION_RULES, reactText: reactText,
    openReplyById: function (idv) { return openReply(rowById(idv)); },
    closeReply: closeReply,
    addReactionById: function (idv, em) { var r = rowById(idv); if (r) addReaction(r, em); },
    dbgPtr: function () { return ptr ? { mode: ptr.mode, armed: ptr.armed, id: ptr.id, x: ptr.x, y: ptr.y } : null; },
    engine: function () { return { mode: ENG.mode, reason: ENG.reason, at: ENG.at, seen: ENG.seen, basic: ENG.basic, fast: ENG.fast, last: ENG.last }; },
    touch: function () { return { used: touchScr.used, native: touchScr.native, on: touchScr.on }; },
    scroll: function () { try { return { top: bubblesEl.scrollTop, height: bubblesEl.scrollHeight, client: bubblesEl.clientHeight }; } catch (e) { return null; } },
    state: function () {
      var rr = room ? room.getBoundingClientRect() : null;
      var top = id('rk871Top'), cb = id('rk871CallBar'), ch = id('rk871Chat'), bdg = id('rk871Badge'), line = id('rk871BadgeLine');
      var tape = ta ? ta.value : '';
      return {
        version: VERSION, built: S.built, open: S.open, stage: S.stage,
        room: rr ? { w: Math.round(rr.width), h: Math.round(rr.height) } : null,
        header: top ? { h: Math.round(top.getBoundingClientRect().height), w: Math.round(top.getBoundingClientRect().width), disp: getComputedStyle(top).display } : null,
        callbar: cb ? { h: Math.round(cb.getBoundingClientRect().height), hidden: cb.hidden, ratio: (rr && rr.height) ? Math.round(cb.getBoundingClientRect().height / rr.height * 1000) / 1000 : 0 } : null,
        chat: ch ? { top: rr ? Math.round(ch.getBoundingClientRect().top - rr.top) : 0, h: Math.round(ch.getBoundingClientRect().height), padTop: Math.round(parseFloat(getComputedStyle(ch).paddingTop) || 0) } : null,
        call: {
          on: S.call.on, secs: callSecs(), muted: S.call.muted, speaker: S.call.speaker,
          fullClock: fullClock ? fullClock.textContent : '', cbClock: cbClock ? cbClock.textContent : '',
          fullHidden: callFull ? callFull.hidden : true, callCount: S.callCount
        },
        rec: {
          on: S.rec.on, secs: S.rec.secs, count: S.rec.count, frames: S.rec.frames, lastText: S.rec.lastText,
          timer: recTime ? recTime.textContent : '', canvas: waveCanvas ? { w: waveCanvas.width, h: waveCanvas.height, disp: getComputedStyle(waveCanvas).display } : null
        },
        reply: S.reply ? { id: S.reply.id, name: S.reply.name, text: S.reply.text } : null,
        replyOpen: replyBar ? !replyBar.hidden : false,
        ctx: { open: S.ctx.open, id: S.ctx.id, rect: rectOf(ctxEl) },
        selectedId: S.selectedId,
        reactions: clone(S.reactions),
        msgs: bubblesEl ? bubblesEl.querySelectorAll('.rk871-row').length : 0,
        aiMsgs: bubblesEl ? bubblesEl.querySelectorAll('.rk871-row.ai').length : 0,
        userMsgs: bubblesEl ? bubblesEl.querySelectorAll('.rk871-row.user').length : 0,
        hasText: !!(tape && tape.trim()), taValue: tape,
        badge: bdg ? {
          txt: clean(bdg.textContent), isCall: bdg.classList.contains('is-call'), rect: rectOf(bdg),
          lineVis: line ? (getComputedStyle(line).display !== 'none') : false,
          lineW: line ? Math.round(line.getBoundingClientRect().width) : 0,
          lineBg: line ? getComputedStyle(line).backgroundImage.slice(0, 90) : ''
        } : null,
        widget: (function () {
          try {
            var T = window.__talk || {}; var c = document.querySelector('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]');
            return { added: !!c, inOrder: (T.PF_DECK_ORDER || []).indexOf(WIP_KEY), inVis: (T.PF_VISIBLE_ORDER || []).indexOf(WIP_KEY), centered: !!(c && c.classList.contains('is-c')), rect: rectOf(c), dots: document.querySelectorAll('#pfDots i').length };
          } catch (e) { return { added: false }; }
        })(),
        opens: S.opens, closes: S.closes, sent: S.sent, recSent: S.recSent,
        swipeArms: S.swipeArms, longPresses: S.longPresses, copyClicks: S.copyClicks, pulses: S.pulses,
        motion: {
          key: S.motion, until: S.motionUntil, reacts: S.motionReacts, cycleN: S.motionCycleN,
          last: S.motionLast, src: S.motionSrc, hits: clone(S.motionHits),
          vids: avVideos().map(function (v) { return { src: String(v.currentSrc || v.src || '').split('/').pop(), ready: v.readyState, paused: v.paused, w: v.videoWidth, t: Math.round((v.currentTime || 0) * 100) / 100, host: v.parentNode ? v.parentNode.className : '' }; })
        },
        lastAct: S.lastAct,
        aiNet: clone(S.aiNet),
        restored: !!S.restored, persist: clone(S.persist), session: clone(S.session), chatKey: CHAT_KEY
      };
    }
  };
})();
