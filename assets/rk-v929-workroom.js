/*! rk-v929-workroom.js — v929 (245번) «작업관리실» — 레키 + 방장단 단체 작업방 (로컬 전용 · 푸시/배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   · 제목 «작업관리실» · 2px #EF4444 빨간 테두리 · 100dvh 전체화면 · 밝고 깨끗한 톤
   · 멤버: 레키 + 방장단 (Gemini · OpenAI · Claude · Perplexity · CLOVA OCR · 무료 폴백단)
   · 원칙 배너 한 줄: «모든 지시는 관리자(목인수 님) 뜻 최우선 · 결제/외부 발송/삭제/배포만 승인 후 실행»
   · 첫 메시지: v927 풀 자체검사 요약(읽기 전용) — P0 2건 v928 수리 완료 · P1 잔여 · 이번 v929 수리 내역
   · 보내기: 실제 POST /api/chat (mode:'admin') — 서버가 답한 글만 표시(가짜 답장 0)
   · 진입: ① 내 정보 → 🔐 관리자 전용 메뉴 «작업관리실»  ② 🔐 관리자 실행 머리줄 «작업관리실» / 홈 가로 메뉴 띠
   · LIFO: 뒤로 1번 = 작업관리실 닫힘 → 이전 겹(관리자 실행·내 정보) 또는 홈
   검증 API: window.__rkV929Work = { ver, state(), open(where), close(), send(text), el() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV929Work && window.__rkV929Work.ver === '929') return;

  var VER = '929';
  var KEY = 'x:rk929work';
  var H = document.documentElement;
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var AVATAR = 'assets/rekki-avatars/r01_official_blue.webp?v=902';

  var S = {
    built: false, open: false, held: false, busy: false, opens: 0, closes: 0, sends: 0, errors: [],
    msgs: [], lastReq: null, lastReply: null, source: '', from: ''
  };
  var root = null;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }
  function pulse(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e0) {} }

  /* ── 권한 — 관리자(목인수 님)만. PIN 문자열은 새로 적지 않고 기존 인증값을 그대로 읽는다 ── */
  function adminPass() { try { return String((window.__talk && window.__talk.ADMIN_PASS) || ''); } catch (e) { return ''; } }
  function isAdmin() {
    try { if (window.__rk906Admin && typeof window.__rk906Admin.isAdmin === 'function' && window.__rk906Admin.isAdmin()) return true; } catch (e0) {}
    try { if (window.__talk && window.__talk.state && window.__talk.state.adminUnlocked) return true; } catch (e1) {}
    try { var p = adminPass(); if (p && localStorage.getItem('rk_admin_key_v1') === p) return true; } catch (e2) {}
    return false;
  }

  /* ── LIFO 스택 (talk-mode rkStack 공용) ─────────────────────────────────── */
  function stkArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = stkArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    return true;
  }
  function stkRemove(key) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e0) {} }
    return true;
  }

  /* ── 첫 요약(읽기 전용) — v927 풀 자체검사 + v928/v929 수리 내역 ── */
  var MEMBERS = [
    { k: 'rekki', label: '레키' },
    { k: 'gem', label: 'Gemini', cls: 'is-gem' },
    { k: 'oai', label: 'OpenAI', cls: 'is-oai' },
    { k: 'cla', label: 'Claude', cls: 'is-cla' },
    { k: 'per', label: 'Perplexity', cls: 'is-per' },
    { k: 'clo', label: 'CLOVA OCR', cls: 'is-clo' },
    { k: 'free', label: '무료 폴백단', cls: 'is-free' }
  ];

  function summaryHtml() {
    /* v938 — 구버전 v929·249·남은 항목 긴 안내글 다이어트 → 최신 v938 · Worker v381 1줄 상태 요약 */
    return '<div class="rk929-sum-hd"><b><svg viewBox="0 0 24 24" width="15" height="15" style="width:15px;height:15px;vertical-align:-2px;margin-right:4px" aria-hidden="true" focusable="false"><rect x="4.6" y="4.6" width="14.8" height="16.2" rx="2.6" fill="#2563eb"/><rect x="8.2" y="2.8" width="7.6" height="4" rx="1.6" fill="#93c5fd"/><path d="M8 11h8M8 14.4h8M8 17.2h5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>최신 상태 요약</b><span class="rk929-ro">읽기 전용</span></div>'
      + '<div class="rk929-sum">'
      +   '<p><span class="rk929-ok">v938</span> · <b>Worker v381</b> — 앱·서버 모두 최신 상태예요.</p>'
      + '</div>';
  }

  function membersHtml() {
    var h = '<span class="rk929-mem-rekki"><img src="' + AVATAR + '" alt="레키" draggable="false">레키 <span aria-hidden="true">+</span> 방장단</span>';
    for (var i = 0; i < MEMBERS.length; i++) {
      var m = MEMBERS[i];
      if (m.k === 'rekki') continue;
      h += '<span class="rk929-chip ' + (m.cls || '') + '">' + esc(m.label) + '</span>';
    }
    return h;
  }

  /* ── DOM ─────────────────────────────────────────────────────────────────── */
  function build() {
    if (root && root.parentNode) return root;
    root = id('rk929Root');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'rk929Root'; root.hidden = true;
    root.setAttribute('data-ver', VER);
    root.innerHTML =
      '<section class="rk929-room" role="dialog" aria-modal="true" aria-label="작업관리실 — 레키 + 방장단">'
      + '<header class="rk929-hd">'
      +   '<button type="button" id="rk929Back" aria-label="뒤로 — 작업관리실 닫기">‹</button>'
      +   '<div class="rk929-ttl"><b>작업관리실</b><i>레키 + 방장단 단체 작업방</i></div>'
      +   '<span class="rk929-hdstat" id="rk929HdStat">관리자 전용</span>'
      + '</header>'
      + '<div class="rk929-members" id="rk929Members" role="group" aria-label="참여 멤버 — 레키 + 방장단">' + membersHtml() + '</div>'
      + '<div class="rk929-rule" role="note">모든 지시는 관리자(목인수 님) 뜻 최우선 · 결제/외부 발송/삭제/배포만 승인 후 실행</div>'
      + '<main class="rk929-list" id="rk929List" aria-label="작업관리실 대화">'
      +   '<article class="rk929-msg is-sys rk929-summary" id="rk929Summary" aria-label="자체검사 요약 — 읽기 전용">' + '<div class="rk929-bub">' + summaryHtml() + '</div></article>'
      + '</main>'
      + '<form class="rk929-form" id="rk929Form" autocomplete="off">'
      +   '<input id="rk929Input" type="text" enterkeyhint="send" placeholder="관리자님 지시를 적어 주세요" aria-label="작업관리실 지시 입력">'
      +   '<button type="submit" id="rk929Send">보내기</button>'
      + '</form>'
      + '</section>';
    (document.body || H).appendChild(root);
    root.addEventListener('click', onRootClick, true);
    root.addEventListener('submit', onRootSubmit, true);
    S.built = true;
    return root;
  }

  function listEl() { return root ? q('#rk929List', root) : null; }
  function scrollEnd() { try { var l = listEl(); if (l) l.scrollTop = l.scrollHeight; } catch (e0) {} }

  /* v938 — 안드로이드 소프트 키보드가 visualViewport만 줄여도 입력칸·[보내기]가 반쯤 가려지던 문제 수리:
     작업관리실 높이를 보이는 영역(visualViewport)에 맞추고(scroll 포함) 화면 위치를 따라간다 → 가려짐 0px */
  function vvSync() {
    if (!root) return;
    try {
      var vv = window.visualViewport;
      var h = (vv && vv.height ? Math.round(vv.height) : 0) || (window.innerHeight || 0);
      var top = (vv && typeof vv.offsetTop === 'number') ? Math.round(vv.offsetTop) : 0;
      if (h > 0) root.style.setProperty('--rk929-vvh', h + 'px');
      root.style.setProperty('--rk929-vvt', top + 'px');
      var kb = !!(vv && vv.height && (window.innerHeight || 0) - vv.height > 100);
      S.kb = kb; S.vvh = h;
      if (hlKb !== kb) { hlKb = kb; try { H.classList.toggle('rk929-kb', kb); } catch (e0) {} }
      if (S.lastVvH !== h) { S.lastVvH = h; scrollEnd(); }
    } catch (e1) {}
  }
  var hlKb = null;

  function addMsg(kind, text, meta) {
    var list = listEl(); if (!list) return null;
    var el = document.createElement('article');
    el.className = 'rk929-msg ' + (kind === 'user' ? 'is-user' : (kind === 'sys' ? 'is-sys' : 'is-ai'));
    el.setAttribute('data-who', kind);
    var h = '';
    if (kind === 'ai') h += '<span class="rk929-name"><img src="' + AVATAR + '" alt="" draggable="false">레키 · 방장단</span>';
    h += '<div class="rk929-bub">' + esc(text || '').replace(/\n/g, '<br>') + '</div>';
    if (meta) h += '<span class="rk929-meta">' + esc(meta) + '</span>';
    el.innerHTML = h;
    list.appendChild(el);
    scrollEnd();
    if (kind !== 'sys') S.msgs.push({ who: kind, text: text || '' });
    return el;
  }

  function addErr(text, why) {
    var list = listEl(); if (!list) return null;
    var el = document.createElement('article');
    el.className = 'rk929-msg is-ai';
    el.setAttribute('data-rk929-error', '1'); el.setAttribute('data-rk929-why', String(why || ''));
    el.innerHTML = '<span class="rk929-name"><img src="' + AVATAR + '" alt="" draggable="false">레키 · 방장단</span>'
      + '<div class="rk929-bub">' + esc(text) + ' <button type="button" class="rk929-retry" style="height:32px;padding:0 10px;border-radius:10px;border:1.5px solid #fca5a5;background:#fff;color:#b91c1c;font:inherit;font-weight:900;font-size:12.5px;">↻ 다시 보내기</button></div>'
      + '<span class="rk929-meta">서버가 답하지 않아 지어낸 답을 적지 않았어요 · ' + esc(String(why || '')) + '</span>';
    list.appendChild(el); scrollEnd();
    var btn = q('.rk929-retry', el);
    if (btn) btn.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} if (el.parentNode) el.parentNode.removeChild(el); sendLast(); });
    S.lastRetryText = text;
    return el;
  }

  /* ── 실제 POST /api/chat (mode:'admin') ──────────────────────────────────── */
  function apiPost(path, payload, timeoutMs) {
    return new Promise(function (resolve) {
      var ctl = null, tm = 0, done = false;
      function fin(ok, status, j, why) {
        if (done) return; done = true; clearTimeout(tm);
        resolve({ ok: !!ok, status: status || 0, j: j || null, why: why || '' });
      }
      try {
        if (typeof AbortController === 'function') {
          ctl = new AbortController();
          tm = setTimeout(function () { try { ctl.abort(); } catch (e0) {} fin(false, 0, null, 'timeout'); }, timeoutMs || 45000);
        }
      } catch (e1) {}
      try {
        fetch(API + path, {
          method: 'POST', mode: 'cors', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          signal: ctl ? ctl.signal : undefined,
          body: JSON.stringify(payload || {})
        }).then(function (r) {
          return r.json()['catch'](function () { return null; }).then(function (j) { fin(r.ok, r.status, j, r.ok ? '' : ('http_' + r.status)); });
        })['catch'](function (e2) { fin(false, 0, null, 'net:' + String((e2 && (e2.name || e2.message)) || e2).slice(0, 24)); });
      } catch (e3) { fin(false, 0, null, 'ex'); }
    });
  }

  function buildReq(text) {
    var hist = S.msgs.filter(function (m) { return m.who === 'user' || m.who === 'ai'; }).slice(-12).map(function (m) {
      return { role: m.who === 'user' ? 'user' : 'assistant', content: m.text };
    });
    if (hist.length && hist[hist.length - 1].role === 'user' && hist[hist.length - 1].content === clean(text)) hist.pop();
    hist.push({ role: 'user', content: clean(text) });
    var p = adminPass();
    return {
      mode: 'admin', query: clean(text), history: hist, messages: hist,
      sid: 'rk929-workroom', domain: 'admin-workroom',
      role: 'admin', roles: ['admin'], roleLabel: '작업관리실',
      team: ['rekki', 'gemini', 'openai', 'claude', 'perplexity', 'clova', 'free-fallback'],
      ai: ['gemini', 'openai', 'claude', 'perplexity', 'clova', 'free-fallback'],
      adminKey: (isAdmin() ? p : ''), stream: false
    };
  }

  function send(rawText) {
    return new Promise(function (resolve) {
      var text = clean(rawText);
      if (!text) { resolve({ ok: false, reason: 'empty' }); return; }
      if (S.busy) { resolve({ ok: false, reason: 'busy' }); return; }
      if (!isAdmin()) { resolve({ ok: false, reason: 'locked' }); return; }
      S.busy = true; S.sends++;
      var sendBtn = root ? q('#rk929Send', root) : null; if (sendBtn) sendBtn.disabled = true;
      var t0 = now();
      addMsg('user', text);
      var typing = addMsg('sys', '생각 중…');
      if (typing) typing.classList.add('rk929-typing');
      var req = buildReq(text); S.lastReq = req;
      apiPost('/api/chat', req, 45000).then(function (r) {
        if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
        S.busy = false; if (sendBtn) sendBtn.disabled = false;
        var j = r.j || {};
        var reply = (typeof j.reply === 'string') ? j.reply.trim() : '';
        if (!r.ok || !reply || j.fallback === true) {
          var why = r.why || (j.fallback === true ? ('fallback:' + String(j.reason || '')) : 'empty');
          addErr('지금 AI 서버에 연결하지 못했어요. 잠시 뒤 다시 보내 주세요.', why);
          resolve({ ok: false, reason: 'ai_unreachable', why: why });
          return;
        }
        var sec = ((now() - t0) / 1000).toFixed(2);
        var meta = '실서버 응답 /api/chat' + (j.model ? (' · 모델 ' + String(j.model)) : '') + ' · ' + sec + '초';
        var el = addMsg('ai', reply, meta);
        if (el) { try { el.setAttribute('data-rk929-live', '1'); } catch (eL) {} }
        S.lastReply = { ok: true, at: now(), model: j.model || '', ms: now() - t0 };
        try { window.__rk929LastReply = { ok: true, model: j.model || '', len: reply.length, at: now() }; } catch (eLr) {}
        resolve({ ok: true, reply: reply });
      });
    });
  }
  function sendLast() {
    var inp = root ? q('#rk929Input', root) : null;
    var t = inp && inp.value ? clean(inp.value) : '';
    if (!t) t = clean(S.lastUserText || '');
    if (t) { if (inp) inp.value = ''; send(t); }
  }

  /* ── 열기 · 닫기 (LIFO) ─────────────────────────────────────────────────── */
  function holdProfile(on) {
    try {
      if (on) {
        var prof = id('rk101Profile');
        var vis = !!(prof && !prof.hidden && getComputedStyle(prof).display !== 'none');
        if (vis && window.__rk101 && typeof window.__rk101.holdScreen === 'function') { window.__rk101.holdScreen(true); S.held = true; }
        else S.held = false;
      } else if (S.held) {
        S.held = false;
        try { if (window.__rk101 && typeof window.__rk101.holdScreen === 'function') window.__rk101.holdScreen(false); } catch (e0) {}
      }
    } catch (e1) { S.held = false; }
  }

  function open(where) {
    build();
    S.from = where || 'api';
    if (!isAdmin()) {
      /* 관리자 전용 — 잠금 화면(관리자 실행)으로 안내 */
      try { if (window.__rk906Admin && typeof window.__rk906Admin.open === 'function') window.__rk906Admin.open(); } catch (e0) {}
      try { window.__rk929Locked = { at: now(), where: S.from }; } catch (e1) {}
      return false;
    }
    if (S.open) return true;
    S.open = true; S.opens++;
    try { if (root._rkGate) { var g = q('.rk929-gate', root); if (g) g.parentNode.removeChild(g); root._rkGate = 0; } } catch (e2) {}
    root.hidden = false;
    try { H.classList.add('rk929-on'); } catch (e3) {}
    holdProfile(true);
    stkPush(KEY, function () { close(true); });
    try { window.__rkV929WorkState = { open: true, from: S.from, at: now() }; } catch (e4) {}
    pulse(8);
    setTimeout(function () { try { var inp = q('#rk929Input', root); if (inp && S.open) inp.focus({ preventScroll: true }); } catch (e5) {} }, 80);
    return true;
  }

  function close(fromHist) {
    if (!S.open) return false;
    S.open = false; S.closes++;
    if (root) root.hidden = true;
    try { H.classList.remove('rk929-on'); } catch (e0) {}
    holdProfile(false);
    if (!fromHist) stkRemove(KEY);
    try { window.__rkV929WorkState = { open: false, at: now() }; } catch (e1) {}
    return true;
  }

  function onRootClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk929Back')) { e.preventDefault(); e.stopPropagation(); pulse(8); close(false); return; }
    var gbtn = t.closest('#rk929GateOpen');
    if (gbtn) { e.preventDefault(); e.stopPropagation(); try { if (window.__rk906Admin && window.__rk906Admin.open) window.__rk906Admin.open(); } catch (e0) {} return; }
  }
  function onRootSubmit(e) {
    var t = e.target; if (!t || t.id !== 'rk929Form') return;
    e.preventDefault(); e.stopPropagation();
    var inp = q('#rk929Input', root); var v = inp ? inp.value : '';
    v = clean(v);
    if (!v) { if (inp) try { inp.focus(); } catch (e0) {} return; }
    if (inp) inp.value = '';
    pulse(8);
    S.lastUserText = v;
    send(v);
  }

  /* ── 진입 연결: ① 내 정보 관리자 메뉴 ② 관리자 실행 머리줄 ③ 홈 가로 메뉴 띠 ── */
  function injectAdminHeaderBtn() {
    try {
      /* v929 — 머리줄 첫 줄(.rk99-hdrow)은 v928 그대로 두고(제목 잘림 0), 둘째 줄(.rk99-hdsub · 줄바꿈 허용)에 빨간 «작업관리실» 칩을 단다 */
      var subrow = q('#rk99Hd .rk99-hdsub'); if (!subrow) return 0;
      if (q('#rk929FromAdmin', subrow)) return 1;
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'rk929FromAdmin'; b.className = 'rk99-hbtn rk99-htxt';
      b.setAttribute('aria-label', '작업관리실 — 레키 + 방장단 단체 작업방 열기');
      b.innerHTML = '<svg class="rk99-hico" aria-hidden="true"><use href="#rk99-ic-split"/></svg><span>작업관리실</span>';
      var stage = q('#rk99Hd .rk99-hdsub .rk99-stage', subrow);
      if (stage && stage.parentNode) stage.parentNode.insertBefore(b, stage);
      else subrow.appendChild(b);
      b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} open('admin'); });
      return 1;
    } catch (e) { return 0; }
  }
  function injectMarquee() {
    try {
      var track = id('marqueeTrack'); if (!track) return 0;
      var sets = qa('.tr-mq-set', track); if (!sets.length) return 0;
      var made = 0;
      sets.forEach(function (set) {
        if (set.querySelector('[data-rk929-entry]')) return;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tr-mqf rk929-mq-entry';
        b.setAttribute('data-rk929-entry', '1');
        b.setAttribute('aria-label', '작업관리실 — 레키 + 방장단 단체 작업방');
        b.innerHTML = '<span class="tr-fico tr-fico-sm rk929-mq-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5V20"/><path d="M8 9h8M8 13h5"/></svg></span><b>작업관리실</b>';
        var ref = set.querySelector('[data-rk99-entry]');
        if (ref && ref.nextSibling) set.insertBefore(b, ref.nextSibling);
        else if (ref) set.appendChild(b);
        else set.appendChild(b);
        made++;
      });
      return made;
    } catch (e) { return 0; }
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-rk929-entry]') : null;
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    open('marquee');
  }, true);

  function tick() {
    try { injectAdminHeaderBtn(); } catch (e0) {}
    try { injectMarquee(); } catch (e1) {}
  }

  function init() {
    try { build(); } catch (e) {}
    tick();
    try { vvSync(); } catch (eV0) {}
    try {
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', vvSync);
        window.visualViewport.addEventListener('scroll', vvSync);
      }
      window.addEventListener('resize', vvSync);
      window.addEventListener('orientationchange', function () { setTimeout(vvSync, 80); });
      if (root) root.addEventListener('focusin', function () { setTimeout(function () { vvSync(); scrollEnd(); }, 80); });
    } catch (eV1) {}
    try { setInterval(tick, 300); } catch (e2) {}
    setTimeout(tick, 600); setTimeout(tick, 1800); setTimeout(tick, 3200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검증 API ────────────────────────────────────────────────────────────── */
  window.__rkV929Work = {
    ver: VER,
    el: function () { return root; },
    isAdmin: isAdmin,
    open: open,
    close: function () { return close(false); },
    send: send,
    MEMBERS: MEMBERS.map(function (m) { return m.label; }),
    state: function () {
      var r = root;
      var list = r ? q('#rk929List', r) : null;
      var back = r ? q('#rk929Back', r) : null;
      var mem = r ? q('#rk929Members', r) : null;
      return {
        ver: VER, open: S.open, opens: S.opens, closes: S.closes, sends: S.sends, busy: S.busy, held: !!S.held,
        kb: !!S.kb, vvh: S.vvh || 0,
        from: S.from, msgs: S.msgs.length, errors: S.errors.slice(),
        lastReq: S.lastReq ? { mode: S.lastReq.mode, query: S.lastReq.query, sid: S.lastReq.sid, domain: S.lastReq.domain } : null,
        lastReply: S.lastReply,
        rect: r && !r.hidden ? (function () { var b = r.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; })() : null,
        members: mem ? String(mem.innerText || '').replace(/\s+/g, ' ').trim() : '',
        summary: !!(r && q('#rk929Summary', r)),
        title: r ? String((q('.rk929-ttl b', r) || {}).textContent || '') : '',
        rule: r ? String((q('.rk929-rule', r) || {}).textContent || '') : '',
        backVis: back ? window.__h ? window.__h.vis(back) : !!(back.offsetWidth) : false,
        listH: list ? list.clientHeight : 0,
        stack: (function () { try { return (window.__talk.rkStack || []).map(function (x) { return x.key; }); } catch (e) { return []; } })(),
        layer: stkIdx(KEY) >= 0
      };
    }
  };
})();
