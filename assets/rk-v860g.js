/* ══════════════════════════════════════════════════════════════════════════
   rk-v860g.js — 7번 묶음 로컬 미리보기 (v860g · 커밋·푸시·배포 금지)

     ① 대화방 상단 동그란 「이어폰+목도리+노트북」 레키 아바타 + 1줄 작업 상태 알약
        · 평소 숨김(opacity:0 · visibility:hidden · pointer-events:none)
        · 작업 중에만 8상태 자동 전환:
            듣는 중… / 생각 중… / 분석 중… / 계산 중… / 고속엔진 처리 중… /
            만드는 중… / 꺼내는 중… / 찾는 중…
        · 유튜브·영상 바(유튜브 화면 · 공지사항 TV · #rk852Stack 1줄 바 · CCTV 전체화면)가
          열려 있으면 영상을 가리지 않게 자동 숨김
     ② 채팅 말풍선(레키·사용자 일반 텍스트) 길게 누르기(450ms) → 클립보드 복사 + «복사했어요!» 토스트
        · touchmove(pointermove) 로 12px 이상 움직이면 취소 → 스크롤·탭 방해 0
        · 데스크톱: contextmenu(우클릭) 복사 · window.__rk860g.copyBubble(el) 훅

     검증용 API:
       window.__rk860g.state()  → { on, kind, text, hidden, reason, active, view }
       window.__rk860g.set(kind, ms)  · hide()  · copyBubble(el)  · tick()
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk860g) return;
  var V = '860g';
  var H = document.documentElement;
  try { H.setAttribute('data-rk860g', V); } catch (eH0) {}
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';

  var LABELS = {
    listen:  '듣는 중…',
    think:   '생각 중…',
    analyze: '분석 중…',
    calc:    '계산 중…',
    fast:    '고속엔진 처리 중…',
    make:    '만드는 중…',
    open:    '꺼내는 중…',
    search:  '찾는 중…'
  };
  /* 위에서부터 우선순위 (특정 작업 > 일반 생각) */
  var ORDER = ['make', 'analyze', 'calc', 'fast', 'search', 'open', 'think'];
  var TURN_SPECIFIC = { calc: 1, analyze: 1, make: 1 };   /* 턴 종류로 고정하는 상태 */

  var S = {
    kind: '', on: false, hidden: true, reason: '', at: 0,
    active: { fast: 0, think: 0, analyze: 0, search: 0, open: 0, calc: 0, make: 0 },
    forceKind: '', forceUntil: 0,
    turnKind: '', turnAt: 0,
    quoteUntil: 0,
    view: '', viewKind: '', viewUntil: 0,
    lastBusyAt: 0,
    padOn: 0, padVal: 0, topL: '',
    pill: null, tx: null, toast: null, toastT: 0
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function tstate() { var T = talk(); return (T && T.state) || {}; }
  function viewNow() {
    try { var r = id('talkRoot'); var v = r && r.getAttribute('data-view'); return v || String(tstate().view || 'home'); } catch (e) { return 'home'; }
  }
  function now() { return Date.now(); }

  /* ── DOM: 알약 · 토스트 ─────────────────────────────────────────────────── */
  function ensurePill() {
    if (S.pill && S.pill.parentNode) return S.pill;
    var el = id('rk860gPill');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk860gPill'; el.className = 'rk860g-pill';
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-state', '');
      el.innerHTML = '<span class="rk860g-ava"><img src="assets/rekki-mascot/rekki_hair_official.webp?v=860g" alt="" draggable="false"></span>'
        + '<span class="rk860g-cap"><b>레키</b><i aria-hidden="true">·</i><span class="rk860g-tx" id="rk860gTx">생각 중…</span></span>';
      /* 화면 상단 가운데(앱바 바로 아래) 고정 — 대화방이 열려 있으면 대화방 상단 가운데,
         요금표·지도·CCTV처럼 화면을 꺼내는 동안에도(채팅이 접혀도) 상단 가운데에 뜬다 */
      document.body.appendChild(el);
    }
    S.pill = el; S.tx = el.querySelector('#rk860gTx');
    return el;
  }
  function ensureToast() {
    if (S.toast && S.toast.parentNode) return S.toast;
    var el = id('rk860gToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk860gToast'; el.className = 'rk860g-toast';
      el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<svg class="rk860g-toast-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="11" height="12" rx="2.2"/><path d="M16 8V6.2A2.2 2.2 0 0 0 13.8 4H6.2A2.2 2.2 0 0 0 4 6.2v8.6A2.2 2.2 0 0 0 6.2 17H8"/></svg><span>복사했어요!</span>';
      document.body.appendChild(el);
    }
    S.toast = el;
    return el;
  }
  function showToast(txt, ms) {
    var el = ensureToast(); if (!el) return;
    var sp = el.querySelector('span:last-child');
    if (sp) sp.textContent = txt || '복사했어요!';
    el.classList.add('is-on');
    clearTimeout(S.toastT);
    S.toastT = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, ms || 1700);
    try { window.__rk860gToast = { text: txt || '복사했어요!', at: now() }; } catch (e0) {}
  }

  /* ── 판정: 영상 바·화면 가림 ───────────────────────────────────────────── */
  function stackOn() {
    try { return !!document.querySelector('#rk852Stack.is-on'); } catch (e) { return false; }
  }
  function stackHasYoutube() {
    try { return !!document.querySelector('#rk852Stack.is-on .rk852-card[data-v="youtube"]'); } catch (e) { return false; }
  }
  function stackBottom() {
    try {
      if (!stackOn()) return 0;
      var st = id('rk852Stack'); if (!st) return 0;
      var cs = getComputedStyle(st); if (cs.display === 'none' || cs.visibility === 'hidden') return 0;
      var r = st.getBoundingClientRect();
      return r.height > 4 ? Math.round(r.bottom) : 0;
    } catch (e) { return 0; }
  }
  function videoBarOpen() {
    try {
      var v = viewNow();
      if (v === 'youtube' || v === 'reel') return true;
      if (stackHasYoutube()) return true;                                     /* rk852 1줄 바에 «유튜브» 카드(영상) */
      if (document.querySelector('#cctv-player.rk-fs, #cctv-player.rk-rot')) return true;
      var tfs = id('rk814-tilefs'); if (tfs && !tfs.hidden && tfs.offsetWidth > 0) return true;
      var ys = id('ytPlayerWrap');
      if (ys && ys.offsetWidth > 0 && ys.offsetHeight > 0 && v === 'youtube') return true;
    } catch (e) {}
    return false;
  }
  function chatHidden() {
    try {
      if (H.classList.contains('rko-home-full')) return true;                 /* 홈 «큰 화면»: 카드 캐러셀(채팅 접힘 → 대화방 아님) */
    } catch (e) {}
    return false;
  }

  /* ── 판정: 문장 → 상태 ─────────────────────────────────────────────────── */
  function classifyText(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (!s) return 'think';
    if (/(계산서|동의서|견적서|요약|작성|만들|만드|발급|서류|양식)/.test(s)) return 'make';
    if (/(사진|판독|분석|읽어|번호판|부품|찍어|문서|인식)/.test(s)) return 'analyze';
    if (/(견적|요금|비용|얼마|계산|견인비|운임|구간|단가|총중량|적재)/.test(s)) return 'calc';
    if (/(유튜브|유투브|노래|틀어|재생|씨씨티비|cctv|지도|요금표|공지|화면|열어|보여)/i.test(s)) return 'open';
    if (/(찾아|검색|경로|까지|가는길|어디|주소|위치|근처)/.test(s)) return 'search';
    return 'think';
  }
  function classifyLabel(lab) {
    lab = String(lab || '');
    if (!lab) return '';
    if (/계산/.test(lab)) return 'calc';
    if (/찾는|검색/.test(lab)) return 'search';
    if (/여는/.test(lab)) return 'open';
    if (/판독|분석/.test(lab)) return 'analyze';
    if (/만드는|작성|요약/.test(lab)) return 'make';
    if (/생각/.test(lab)) return 'think';
    return '';
  }
  function pendingLabel() {
    try {
      var rows = document.querySelectorAll('#bubbles .tr-msg.ai.pending');
      if (!rows.length) return '';
      var r = rows[rows.length - 1];
      if (r.classList.contains('tr-stream')) return '';   /* 스트리밍 글이 이미 도착 → 일반 답변 표시 */
      var c = r.querySelector('.tr-bub');
      return c ? String(c.textContent || '').replace(/\s+/g, ' ').trim() : '';
    } catch (e) { return ''; }
  }

  /* ── fetch 감시: 고속엔진(/api/intent) · 비전 분석 · 검색/경로 · 열기 ───── */
  function kindForFetch(url, method) {
    var u = String(url || '');
    if (/\/api\/intent(?:\?|$)/.test(u)) return 'fast';
    if (/\/api\/vision(?:\?|$)/.test(u)) return 'analyze';
    if (/\/api\/yt-search|\/api\/ytsearch|\/api\/search/.test(u)) return 'search';
    if (/nominatim\.openstreetmap\.org|router\.project-osrm\.org|\/api\/route|\/api\/geocode|photon\.komoot/.test(u)) return 'search';
    if (/\/api\/cctv(?:\?|$)/.test(u)) return 'open';
    if (/\/api\/quote|\/api\/fee/.test(u)) return 'calc';
    if (/\/api\/tv-cast|\/api\/notice/.test(u)) return 'open';
    if (method === 'POST') {
      if (u === W + '/' || u === W || /\/api\/chat(?:\?|$)/.test(u)) return 'think';
    }
    return '';
  }
  function begin(k) { S.active[k] = (S.active[k] || 0) + 1; }
  function end(k) { S.active[k] = Math.max(0, (S.active[k] || 0) - 1); }

  function onIntent(j) {
    try {
      if (!j || typeof j !== 'object') return;
      var txt = JSON.stringify(j);
      var intent = String(j.intent || '').toLowerCase();
      var userTx = String(tstate().lastUserText || j.corrected || '');
      if (/quote_calc|"intent":"quote"|"intent":"calc"/.test(txt) || intent === 'quote' || intent === 'calc') {
        S.quoteUntil = now() + 15000;
        S.turnKind = 'calc'; S.turnAt = now();
        return;
      }
      /* 명령이 확정되면(예: 서류·분석·열기) 그 턴의 성격을 기억 */
      var t = classifyText(userTx || j.corrected || j.command || '');
      if (t === 'make' || t === 'analyze') { S.turnKind = t; S.turnAt = now(); }
      else if (S.turnKind === 'calc') { /* 견적 아님으로 확정되면 해제 */ S.turnKind = ''; }
      try { window.__rk860gIntent = { intent: intent, action: j.action || (j.params && j.params.action) || '', turnKind: S.turnKind, at: now() }; } catch (e0) {}
    } catch (e) {}
  }

  var origFetch = null;
  function installFetchHook() {
    try {
      if (typeof window.fetch !== 'function' || window.fetch.__rk860g) return;
      origFetch = window.fetch;
      var wrapped = function (input, init) {
        var url = '';
        try { url = (typeof input === 'string') ? input : ((input && input.url) || ''); } catch (e0) {}
        var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        var k = kindForFetch(url, method);
        if (!k) return origFetch.apply(this, arguments);
        begin(k);
        var p = origFetch.apply(this, arguments);
        if (k === 'fast') {
          p = p.then(function (res) {
            try {
              if (res && res.ok && typeof res.clone === 'function') {
                res.clone().json().then(onIntent).catch(function () {});
              }
            } catch (e1) {}
            return res;
          });
        }
        return p.then(function (res) { end(k); return res; }, function (err) { end(k); throw err; });
      };
      wrapped.__rk860g = 1;
      window.fetch = wrapped;
    } catch (e) {}
  }

  /* ── 상태 계산 ─────────────────────────────────────────────────────────── */
  function anyActive() {
    for (var i = 0; i < ORDER.length; i++) if ((S.active[ORDER[i]] || 0) > 0) return true;
    return false;
  }
  function derive() {
    var st = tstate();
    var t = now();
    /* 1) 마이크 듣는 중 */
    if (st.rec) return 'listen';
    /* 2) 강제 훅(검수·미리보기) */
    if (S.forceKind && S.forceUntil > t) return S.forceKind;
    if (S.forceKind && S.forceUntil <= t) { S.forceKind = ''; S.forceUntil = 0; }
    /* 3) 이번 턴의 확정 성격 (견적 계산 · 사진 분석 · 서류 만들기) */
    var busy = !!(st.thinking || st.busy);
    if (busy) S.lastBusyAt = t;
    if (busy && S.turnKind && TURN_SPECIFIC[S.turnKind] && (t - S.turnAt < 20000)) {
      if (S.turnKind === 'calc' && t < S.quoteUntil) return 'calc';
      if (S.turnKind === 'analyze' || S.turnKind === 'make') return S.turnKind;
    }
    /* 4) 지금 오가는 작업 */
    if ((S.active.make || 0) > 0) return 'make';
    if ((S.active.analyze || 0) > 0) return 'analyze';
    if ((S.active.calc || 0) > 0) return 'calc';
    if (S.quoteUntil > t) return 'calc';
    if ((S.active.fast || 0) > 0) return 'fast';
    if ((S.active.search || 0) > 0) return 'search';
    if (S.viewUntil > t && S.viewKind) return S.viewKind;
    if ((S.active.open || 0) > 0) return 'open';
    if ((S.active.think || 0) > 0) return 'think';
    /* 5) «··· 레키가 생각 중» 점 말풍선 글씨 */
    var lab = pendingLabel();
    if (lab) { var c = classifyLabel(lab); if (c) return c; }
    /* 6) 응답 대기 + 방금 문장 */
    if (busy) {
      var k = classifyText(st.lastUserText || '');
      return k || 'think';
    }
    return '';
  }

  function render(kind) {
    var hiddenReason = '';
    if (videoBarOpen()) hiddenReason = 'video';
    else if (chatHidden()) hiddenReason = 'chat-hidden';
    var show = !!kind && !hiddenReason;

    if (kind !== S.kind || show !== S.on) {
      S.kind = kind; S.on = show;
      var el = ensurePill();
      if (el) {
        if (el.getAttribute('data-state') !== (kind || '')) el.setAttribute('data-state', kind || '');
        el.classList.toggle('is-on', show);
        el.setAttribute('aria-hidden', show ? 'false' : 'true');
        if (S.tx) S.tx.textContent = kind ? (LABELS[kind] || '') : '';
      }
      try { H.classList.toggle('rk860g-pill-on', show); } catch (e0) {}
      if (show) S.at = now();
    }
    /* rk852 1줄 바(영상 아닌 최근 화면 카드)가 떠 있으면 그 바 아래로 비켜 앉는다 (겹침 0) */
    try {
      var el2 = ensurePill();
      if (el2) {
        var wantTop = show ? (stackBottom() ? (stackBottom() + 4) : 0) : 0;
        if (el2.__rk860gTop !== wantTop) {
          el2.__rk860gTop = wantTop;
          if (wantTop) el2.style.top = wantTop + 'px'; else el2.style.removeProperty('top');
        }
      }
    } catch (eSh) {}
    S.hidden = !show; S.reason = hiddenReason;
    syncChatPad(show);
  }

  function tick() {
    try {
      /* 화면 전환 감지 — 유튜브·CCTV·지도·요금표 열기 → «꺼내는 중…» (영상 화면은 숨김 처리) */
      var v = viewNow();
      if (v !== S.view) {
        var prev = S.view; S.view = v;
        if (prev && /^(youtube|reel|cctv|route|fee|docset|simpfee|naver|multi|docscan|main)$/.test(v)) {
          var lk = classifyText(tstate().lastUserText || '');
          S.viewKind = (v === 'docset' && lk === 'make') ? 'make' : 'open';
          S.viewUntil = now() + 1300;
        }
      }
      /* 턴 종료 → 견적 고정 해제 */
      var st = tstate();
      if (!(st.thinking || st.busy) && !(S.active.fast > 0) && !(S.active.think > 0)) {
        if (S.quoteUntil) S.quoteUntil = 0;
        S.turnKind = '';
      }
      render(derive());
      syncGoNowTop();
      ensureRekkaUi();
      ensureShareUi();
    } catch (e) {}
  }

  /* ── ② 말풍선 길게 누르기 복사 ──────────────────────────────────────────── */
  var HOLD_MS = 450, MOVE_TOL = 12;
  var press = null;

  function closestMsg(target) {
    try { return target && target.closest ? target.closest('#bubbles .tr-msg.ai, #bubbles .tr-msg.user') : null; } catch (e) { return null; }
  }
  function isCopyableMsg(msg) {
    if (!msg) return false;
    if (msg.classList.contains('sys')) return false;
    if (msg.classList.contains('pending') || msg.classList.contains('tr-utype')) return false;
    var bub = msg.querySelector('.tr-bub'); if (!bub) return false;
    if (bub.querySelector('.tr-bub-photo') || bub.classList.contains('tr-bub-photo')) return false;   /* 사진 말풍선 제외 */
    if (!bubbleText(msg)) return false;
    return true;
  }
  function bubbleText(msg) {
    try {
      var bub = msg && msg.querySelector ? msg.querySelector('.tr-bub') : null; if (!bub) return '';
      var clone = bub.cloneNode(true);
      var kill = clone.querySelectorAll('.tr-bub-eq, .tr-faultcam, .tr-qchips, .tr-utype-wrap, button, svg, img, [data-photo-note]');
      for (var i = 0; i < kill.length; i++) { try { kill[i].parentNode.removeChild(kill[i]); } catch (e0) {} }
      var t = String(clone.textContent || '').replace(/\u00a0/g, ' ');
      t = t.split('\n').map(function (l) { return l.replace(/\s+$/g, ''); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      return t;
    } catch (e) { return ''; }
  }
  function legacyCopy(t) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (e0) {}
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e1) { ok = false; }
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function copyText(t) {
    return new Promise(function (resolve) {
      if (!t) return resolve(false);
      var done = function (ok) { resolve(!!ok); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(legacyCopy(t)); });
        } else done(legacyCopy(t));
      } catch (e) { done(legacyCopy(t)); }
    });
  }
  function copyMessage(msg) {
    if (!msg) return Promise.resolve(false);
    var t = bubbleText(msg);
    if (!t) return Promise.resolve(false);
    try { msg.classList.remove('rk860g-hold'); msg.classList.add('rk860g-copied'); } catch (e0) {}
    setTimeout(function () { try { msg.classList.remove('rk860g-copied'); } catch (e1) {} }, 700);
    return copyText(t).then(function (ok) {
      showToast(ok ? '복사했어요!' : '복사가 안 됐어요 — 다시 길게 눌러 주세요');
      try { window.__rk860gCopy = { ok: ok, len: t.length, head: t.slice(0, 40), at: now() }; } catch (e2) {}
      return ok;
    });
  }

  function cancelPress() {
    if (!press) return;
    try { clearTimeout(press.tid); if (press.msg) press.msg.classList.remove('rk860g-hold'); } catch (e0) {}
    press = null;
  }
  function firePress() {
    if (!press) return;
    var msg = press.msg;
    press.tid = 0;
    press = null;
    try { msg.classList.remove('rk860g-hold'); } catch (e0) {}
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e1) {}
    copyMessage(msg);
  }
  function onDown(e) {
    try {
      if (e.pointerType === 'mouse') return;                     /* 데스크톱은 contextmenu · 우클릭 */
      if (e.isPrimary === false) return;
      var msg = closestMsg(e.target);
      if (!isCopyableMsg(msg)) return;
      cancelPress();
      press = { msg: msg, x: e.clientX, y: e.clientY, tid: 0 };
      msg.classList.add('rk860g-hold');
      press.tid = setTimeout(firePress, HOLD_MS);
    } catch (err) {}
  }
  function onMove(e) {
    if (!press) return;
    try {
      if (Math.abs(e.clientX - press.x) > MOVE_TOL || Math.abs(e.clientY - press.y) > MOVE_TOL) cancelPress();
    } catch (err) {}
  }
  function onContextMenu(e) {
    try {
      var msg = closestMsg(e.target);
      if (!isCopyableMsg(msg)) return;
      e.preventDefault(); e.stopPropagation();
      copyMessage(msg);
    } catch (err) {}
  }
  function wireCopy() {
    var bub = id('bubbles'); if (!bub || bub.__rk860gCopy) return;
    bub.__rk860gCopy = 1;
    bub.addEventListener('pointerdown', onDown, { passive: true });
    bub.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerup', cancelPress, true);
    document.addEventListener('pointercancel', cancelPress, true);
    bub.addEventListener('scroll', cancelPress, { passive: true });
    bub.addEventListener('contextmenu', onContextMenu);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v860g 7b — ① 알약 활성 중 대화 영역 padding-top 자동 (첫 말풍선 겹침 0)
                ③ 바로출동 상단 줄 left 동기 · ④ 렉카연대 접수 모던 UI (동의 접힘 · 항상 터치 · 안내)
                ⑤ 내위치공유하기 → ① 지인 · 가족 · 회사 동료 위치 공유 전용 전체화면
     ══════════════════════════════════════════════════════════════════════════ */
  function digits(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function telOk(v) { return /^010\d{8}$/.test(digits(v)); }
  function telFmt(v) {
    var d = digits(v).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function toastMain(msg, ms) {
    try { if (window.__rk815t && typeof window.__rk815t.toast === 'function') { window.__rk815t.toast(msg, ms || 2600); return 'dvToast'; } } catch (e0) {}
    showToast(msg, ms || 2600); return 'rk860gToast';
  }
  function pulseEl(el, cls) {
    if (!el) return;
    try { var c = cls || 'rk860g-pulse'; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); } catch (e0) {}
  }

  /* ── ① 알약 활성(is-on) 중 대화 영역 padding-top 자동 → 첫 말풍선 글씨와 알약 겹침 0 ── */
  function syncChatPad(show) {
    try {
      var b = id('bubbles'); if (!b) return;
      var r = b.getBoundingClientRect(); var cs = getComputedStyle(b);
      var vis = r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
      if (!show || !vis) {
        if (S.padOn) { S.padOn = 0; S.padVal = 0; H.classList.remove('rk860g-pad'); H.style.removeProperty('--rk860g-pt'); }
        return;
      }
      var el = ensurePill(); var pr = el.getBoundingClientRect();
      if (!(pr.height > 0 && pr.width > 0)) return;
      var need = Math.ceil(pr.bottom + 12 - r.top);
      if (need < 14) need = 14; if (need > 260) need = 260;
      if (!S.padOn || S.padVal !== need) {
        S.padOn = 1; S.padVal = need;
        H.style.setProperty('--rk860g-pt', need + 'px');
        H.classList.add('rk860g-pad');
      }
    } catch (e0) {}
  }

  /* ── ③-b 바로출동 상단 줄: [일반|위성] 사각 탭 오른쪽에 붙도록 left 동기 ── */
  function syncGoNowTop() {
    try {
      var gn = id('goNow'); if (!gn || gn.hidden) return;
      var sg = id('rk834SatGo'); if (!sg || sg.hidden || !sg.offsetWidth) return;
      var r = sg.getBoundingClientRect();
      var v = Math.round(r.right + 4) + 'px';
      if (S.topL !== v) { S.topL = v; H.style.setProperty('--rk860g-topL', v); }
    } catch (e0) {}
  }

  /* ── ④ ② 렉카연대 접수 — 동의 완료 1줄(보기 ▾ = 동의 문구만 펼침 · 큰 체크박스 박스는 숨김) · 접수 버튼 항상 터치 가능 · 필수 항목 안내 ── */
  function syncConsent() {
    var sub = id('dvSubRekka'); if (!sub) return;
    var ck = id('dvRekkaConsent'); if (!ck) return;
    var ok = !!ck.checked;
    if (sub.classList.contains('rk860g-consent-ok') !== ok) sub.classList.toggle('rk860g-consent-ok', ok);
    if (sub.classList.contains('rk860g-consent-open')) sub.classList.remove('rk860g-consent-open');
    if (!ok && sub.classList.contains('rk860o-cv-open')) {
      sub.classList.remove('rk860o-cv-open');
      var done = id('rk860gConsentDone');
      if (done) { done.setAttribute('aria-expanded', 'false'); var i = done.querySelector('i'); if (i) i.textContent = '보기 ▾'; }
    }
  }
  function syncRekkaBtn() {
    var btn = id('dvRekkaSubmit'); if (!btn) return;
    var txt = String(btn.textContent || '');
    if (txt.indexOf('접수 중') >= 0) return;                 /* 접수 전송 중에는 그대로 잠금 */
    if (btn.disabled) btn.disabled = false;                  /* 항상 터치 가능 — aria-disabled 로 상태 구분 */
    var inp = id('dvRekkaPhone'), ck = id('dvRekkaConsent');
    var ready = telOk(inp && inp.value) && !!(ck && ck.checked);
    var aria = ready ? 'false' : 'true';
    if (btn.getAttribute('aria-disabled') !== aria) btn.setAttribute('aria-disabled', aria);
    if (btn.classList.contains('rk860g-sub-on') !== ready) btn.classList.toggle('rk860g-sub-on', ready);
    if (btn.classList.contains('rk860g-sub-off') !== !ready) btn.classList.toggle('rk860g-sub-off', !ready);
  }
  function syncFriendBtn() {
    var fsub = id('dvSubFriend'); if (!fsub || fsub.hidden) return;
    var fb = id('dvFriendSend'); if (!fb) return;
    if (fb.disabled) fb.disabled = false;
    var fp = id('dvFriendPhone');
    var ready = telOk(fp && fp.value);
    var aria = ready ? 'false' : 'true';
    if (fb.getAttribute('aria-disabled') !== aria) fb.setAttribute('aria-disabled', aria);
    if (fb.classList.contains('rk860g-sub-off') !== !ready) fb.classList.toggle('rk860g-sub-off', !ready);
  }
  function ensureRekkaUi() {
    var sub = id('dvSubRekka'); if (!sub) return;
    var lbl = id('dvRekkaConsentLb'), ck = id('dvRekkaConsent');
    if (lbl && ck && !sub.__rk860gCk) {
      sub.__rk860gCk = 1;
      ck.addEventListener('change', function () { syncConsent(); syncRekkaBtn(); });
      var done = document.createElement('button');
      done.type = 'button'; done.id = 'rk860gConsentDone'; done.className = 'rk860g-consent-done';
      done.setAttribute('aria-expanded', 'false');
      done.innerHTML = '<span class="rk860g-cd-ic" aria-hidden="true">✅</span><b>개인정보 이용 동의 완료</b><i>보기 ▾</i>';
      done.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var c2 = id('dvRekkaConsent'); if (c2) c2.checked = true;
        var tx = id('rk860oConsentTx');
        if (!tx && lbl) {
          tx = document.createElement('div'); tx.id = 'rk860oConsentTx'; tx.className = 'rk860o-cv-tx';
          var src = lbl.querySelector('span');
          tx.textContent = String((src || lbl).textContent || '').replace(/\s+/g, ' ').trim();
          if (done.parentNode) done.parentNode.insertBefore(tx, done.nextSibling);
        }
        if (!(c2 && c2.checked)) { syncConsent(); return; }
        var open = sub.classList.toggle('rk860o-cv-open');
        done.setAttribute('aria-expanded', open ? 'true' : 'false');
        var i = done.querySelector('i'); if (i) i.textContent = open ? '접기 ▴' : '보기 ▾';
      });
      if (lbl.parentNode) lbl.parentNode.insertBefore(done, lbl.nextSibling);
    }
    var btn = id('dvRekkaSubmit');
    if (btn && !btn.__rk860gBtn) {
      btn.__rk860gBtn = 1;
      try {
        new MutationObserver(function () { syncRekkaBtn(); }).observe(btn, {
          attributes: true, attributeFilter: ['disabled', 'aria-disabled'], childList: true, characterData: true, subtree: true
        });
      } catch (e0) {}
    }
    var inp = id('dvRekkaPhone');
    if (inp && !inp.__rk860gInp) { inp.__rk860gInp = 1; inp.addEventListener('input', syncRekkaBtn); }
    var fsub = id('dvSubFriend');
    if (fsub && !fsub.__rk860gBtn) {
      fsub.__rk860gBtn = 1;
      var fb = id('dvFriendSend');
      if (fb) { try { new MutationObserver(function () { syncFriendBtn(); }).observe(fb, { attributes: true, attributeFilter: ['disabled'] }); } catch (e1) {} }
      var fp = id('dvFriendPhone');
      if (fp) fp.addEventListener('input', syncFriendBtn);
    }
    syncConsent(); syncRekkaBtn(); syncFriendBtn();
  }

  /* ── ⑤ ① 지인 · 가족 · 회사 동료에게 위치 공유 — 전용 전체화면 ── */
  function ensureShareUi() {
    var sub = id('dvSubFriend'); if (!sub) return;
    if (!sub.__rk860gBuilt) {
      var bl = sub.querySelector('.dv-backline');
      if (bl) {
        /* rk-v815u 다국어 사전(ko)도 함께 바꿔 applyLang(900ms 뒤) 이 되돌리지 않게 한다 */
        try { var u8 = window.__rk815u; if (u8 && u8.I18N && u8.I18N.ko) u8.I18N.ko.subFriend = '① 지인 · 가족 · 회사 동료에게 위치 공유'; } catch (eU0) {}
        var bt = bl.querySelector('b');
        if (bt) { bt.setAttribute('data-u18n', 'subFriend'); bt.textContent = '① 지인 · 가족 · 회사 동료에게 위치 공유'; }
        var bb = bl.querySelector('button'); if (bb) bb.textContent = '‹ 3가지 선택으로';
      }
      var fld = sub.querySelector('.dv-fld');
      var fsend = id('dvFriendSend');
      var fhint = id('dvFriendHint');
      var addr = document.createElement('div'); addr.id = 'rk860gShAddr'; addr.className = 'rk860g-sh-addr'; addr.textContent = '📍 위치 확인 중…';
      if (bl && bl.nextSibling) sub.insertBefore(addr, bl.nextSibling); else sub.insertBefore(addr, sub.firstChild);
      var near = document.createElement('div'); near.id = 'rk860gShNear'; near.className = 'rk860g-sh-card';
      near.innerHTML = '<div class="rk860g-sh-hd"><span class="rk860g-sh-ic" aria-hidden="true">👨‍👩‍👧</span><span><b>지인 · 가족 · 회사 동료</b><i>받는 번호로 내 위치와 내비 링크를 문자로 보내요</i></span></div>';
      sub.insertBefore(near, addr.nextSibling);
      if (fld) near.appendChild(fld);
      if (fsend) near.appendChild(fsend);
      var my = document.createElement('div'); my.id = 'rk860gShMy'; my.className = 'rk860g-sh-card';
      var myVal = ''; try { myVal = localStorage.getItem('rk_gonow_phone_v1') || ''; } catch (e1) {}
      if (!myVal) { try { var pr = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null'); if (pr && pr.phone) myVal = pr.phone; } catch (e2) {} }
      my.innerHTML = '<div class="rk860g-sh-hd"><span class="rk860g-sh-ic" aria-hidden="true">📞</span><span><b>내 연락처</b><i>문자에 «보내는 사람»으로 함께 적혀요</i></span></div>'
        + '<input id="rk860gMyPhone" type="tel" inputmode="numeric" maxlength="13" autocomplete="tel" aria-label="내 연락처 — 보내는 사람 번호" placeholder="010-0000-0000">';
      sub.insertBefore(my, near.nextSibling);
      var mi = id('rk860gMyPhone');
      if (mi) { mi.value = telFmt(myVal); mi.addEventListener('input', function () { mi.value = telFmt(mi.value); }); }
      var acts = document.createElement('div'); acts.id = 'rk860gShActs';
      acts.innerHTML = '<button type="button" id="rk860gShShare" aria-label="공유하기 — 폰 기본 공유 시트로 내 위치 링크 공유"><span aria-hidden="true">📤</span>공유하기</button>'
        + '<button type="button" id="rk860gShNav" aria-label="내비 실행 — 티맵·카카오내비·네이버지도로 길찾기"><span class="rk860g-nav-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.6 3.4 3.4 10.9l7.4 2.4 2.4 7.4z"></path><path d="M20.6 3.4 9.6 13"></path></svg></span>내비 실행</button>';
      sub.insertBefore(acts, fhint || null);
      if (fhint) sub.appendChild(fhint);
      acts.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        if (b.id === 'rk860gShShare') { var sb = id('dvShareBtn'); if (sb) { try { sb.click(); } catch (e1) {} } }
        else if (b.id === 'rk860gShNav') {
          try { if (window.__rk859 && typeof window.__rk859.openNavFromSheet === 'function') window.__rk859.openNavFromSheet(); else if (window.__rk815t && window.__rk815t.openNav) window.__rk815t.openNav(37.3345, 126.8636, '내 위치'); } catch (e2) {}
        }
      });
      sub.__rk860gBuilt = 1;
    }
    try {
      var al = id('rk860gShAddr');
      if (al && !sub.hidden) {
        /* rk-v845 svgify 가 #goNow 안 이모지(📍)를 SVG 로 바꾸므로 → #rk859AddrLine 의 innerHTML 을 그대로 복사 */
        var src = id('rk859AddrLine');
        var html = '';
        if (src && src.innerHTML && String(src.textContent || '').replace(/\s+/g, '')) html = src.innerHTML;
        if (!html) {
          var tts = String(window.__goNowAddr || '').replace(/\s+/g, ' ').trim();
          html = tts ? ('📍 ' + tts.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')) : '📍 위치 확인 중…';
        }
        if (al.__rk860gHtml !== html) { al.__rk860gHtml = html; al.innerHTML = html; }
      }
    } catch (e3) {}
  }
  function openShareScreen7b() {
    try {
      ensureShareUi();
      if (window.__rk815t && typeof window.__rk815t.openSheet === 'function') {
        window.__rk815t.openSheet('friend');
        try { window.__rk860g7bShareAt = now(); window.__rk860g7bLast = { kind: 'shareOpen', at: now() }; } catch (e0) {}
        return true;
      }
    } catch (e1) {}
    return false;
  }
  function sendFriendSms7b() {
    var fp = id('dvFriendPhone'); var to = digits(fp && fp.value);
    if (!/^010\d{8}$/.test(to)) return false;
    try { localStorage.setItem('rk_815t_friend_v1', telFmt(to)); } catch (e0) {}
    var p = { lat: 37.3345, lng: 126.8636 };
    try { if (window.__goNowPos && isFinite(window.__goNowPos.lat)) p = { lat: Number(window.__goNowPos.lat), lng: Number(window.__goNowPos.lng) }; } catch (e1) {}
    var my = digits((id('rk860gMyPhone') || {}).value || '');
    var sender = /^010\d{8}$/.test(my) ? ('\n보내는 사람: ' + telFmt(my)) : '';
    var url = 'https://rekka24h.kr/rekka-24h/talk.html?loc=' + p.lat.toFixed(5) + ',' + p.lng.toFixed(5) + '&nav=1';
    var body = '[렉카연대] 내 위치를 보냈어요.' + (window.__goNowAddr ? ('\n주소: ' + window.__goNowAddr) : '') + sender + ' 아래 링크를 누르면 티맵·카카오내비·네이버지도로 바로 길찾기 돼요.\n' + url;
    var href = 'sms:' + to + '?body=' + encodeURIComponent(body);
    try { window.__rk815tLastSms = href; window.__rk860g7bLastSms = href; } catch (e2) {}
    try { if (window.__rk815t) { window.__rk815t.closeSheet(true); window.__rk815t.setStep(2); window.__rk815t.toast('친구·가족에게 위치를 보냈어요 (' + telFmt(to) + ') — 주변 CCTV로 이동했어요', 2800); } } catch (e3) {}
    try { setTimeout(function () { try { location.href = href; } catch (e4) {} }, 30); } catch (e5) {}
    return true;
  }

  /* ── 클릭 가로채기 (window capture — 다른 레이어보다 먼저) ── */
  function onGlobalClick7b(e) {
    try {
      var t = e.target; if (!t || !t.closest) return;
      var stop = function () { try { e.preventDefault(); } catch (e0) {} try { e.stopPropagation(); } catch (e1) {} try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e2) {} };
      var send = t.closest('#dvSendBtn');
      if (send) { stop(); openShareScreen7b(); return; }
      var rsub = t.closest('#dvRekkaSubmit');
      if (rsub) {
        if (String(rsub.textContent || '').indexOf('접수 중') >= 0) return;
        var inp = id('dvRekkaPhone'), ck = id('dvRekkaConsent');
        if (!telOk(inp && inp.value)) {
          stop();
          try { if (inp) inp.focus(); } catch (e3) {}
          pulseEl(inp && inp.closest ? inp.closest('.dv-fld') : null, 'rk860g-pulse');
          toastMain('연락처(010)를 입력해 주세요!', 2600);
          try { window.__rk860g7bLast = { kind: 'needPhone', at: now() }; } catch (e4) {}
          return;
        }
        if (!(ck && ck.checked)) {
          stop();
          var lblC = id('dvRekkaConsentLb');
          pulseEl(lblC, 'rk860g-pulse');
          try { if (lblC) lblC.classList.add('rk860z-consent-hl'); } catch (eHl) {}
          try { if (lblC && lblC.scrollIntoView) lblC.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eSc) {}
          var hintC = id('rk860zConsentHint');
          if (!hintC && rsub.parentNode) {
            hintC = document.createElement('div'); hintC.id = 'rk860zConsentHint'; hintC.className = 'rk860z-consent-hint'; hintC.setAttribute('role', 'status'); hintC.setAttribute('aria-live', 'polite');
            rsub.parentNode.insertBefore(hintC, rsub);
          }
          if (hintC) { hintC.textContent = '☝ 개인정보 이용 동의에 체크하시면 바로 접수돼요'; hintC.hidden = false; hintC.classList.remove('is-on'); void hintC.offsetWidth; hintC.classList.add('is-on'); }
          try { if (ck) ck.focus(); } catch (e5) {}
          try { window.__rk860g7bLast = { kind: 'needConsent', at: now(), hint: true, scrolled: true }; } catch (e6) {}
          return;
        }
        try { window.__rk860g7bLast = { kind: 'submit', at: now() }; } catch (e7) {}
        return;   /* 정상 접수는 기존 흐름 그대로 */
      }
      var fsend = t.closest('#dvFriendSend');
      if (fsend) {
        var fp = id('dvFriendPhone');
        if (!telOk(fp && fp.value)) {
          stop();
          try { if (fp) fp.focus(); } catch (e8) {}
          pulseEl(fp && fp.closest ? fp.closest('.dv-fld') : null, 'rk860g-pulse');
          toastMain('받는 번호(010)를 입력해 주세요!', 2600);
          try { window.__rk860g7bLast = { kind: 'needFriendPhone', at: now() }; } catch (e9) {}
          return;
        }
        stop(); sendFriendSms7b(); return;
      }
    } catch (err) {}
  }
  function wire7b() {
    if (window.__rk860gClick7b) return;
    window.__rk860gClick7b = 1;
    window.addEventListener('click', onGlobalClick7b, true);
  }

  /* ── 시작 ──────────────────────────────────────────────────────────────── */
  var tickT = 0;
  function start() {
    ensurePill();
    installFetchHook();
    wireCopy();
    wire7b();
    if (!tickT) tickT = setInterval(tick, 120);
    tick();
  }

  window.__rk860g = {
    V: V,
    lpCopy: true,          /* rk-v855 가운데 꾹(450ms) «답장» 대신 카톡처럼 «복사»로 통일 */
    LABELS: LABELS,
    state: function () {
      return {
        on: S.on, kind: S.kind, text: S.kind ? (LABELS[S.kind] || '') : '',
        hidden: S.hidden, reason: S.reason, view: S.view, active: {
          fast: S.active.fast, think: S.active.think, analyze: S.active.analyze,
          search: S.active.search, open: S.active.open, calc: S.active.calc, make: S.active.make
        }, turnKind: S.turnKind, at: S.at
      };
    },
    set: function (kind, ms) {
      S.forceKind = kind || ''; S.forceUntil = kind ? (now() + (Number(ms) || 4000)) : 0;
      tick(); return this.state();
    },
    hide: function () { S.forceKind = ''; S.forceUntil = 0; tick(); return this.state(); },
    copyBubble: function (el) {
      var msg = el ? (el.classList && el.classList.contains('tr-msg') ? el : closestMsg(el)) : null;
      if (!msg) return Promise.resolve(false);
      return copyMessage(msg);
    },
    bubbleText: function (el) { return bubbleText(el); },
    tick: tick,
    _debug: S
  };

  window.__rk860g7b = {
    V: '860g-7b',
    openShare: openShareScreen7b,
    sync: function () { syncGoNowTop(); ensureRekkaUi(); ensureShareUi(); syncChatPad(true); return true; },
    padState: function () {
      var b = id('bubbles'); var cs = b ? getComputedStyle(b) : null;
      return { on: !!S.padOn, val: S.padVal, cls: H.className, pt: H.style.getPropertyValue('--rk860g-pt'), padTopCss: cs ? cs.paddingTop : '' };
    },
    last: function () { return window.__rk860g7bLast || null; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
