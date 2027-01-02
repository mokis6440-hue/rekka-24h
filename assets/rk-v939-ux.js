/*! rk-v939-ux.js — v939 통합 UX 동작 (로컬 전용 · 푸시/배포 없음)
   · 271 입력칸 막대 커서 깜박임 + 예시 실제 타이핑 순환 (누르거나 입력하면 즉시 정지)
   · 톡방: 레키 1마리(상단 고정) · 상태 글씨 0 + 테두리 라이트 색만 · 파형/자동 음성 0 · 톡으로 물으면 글답만
   · 톡방 입력칸: <textarea> 1~5줄 자동 확장 · 모바일 Enter=줄바꿈 · ↑ 버튼만 전송 · 수동 마이크 녹음 중 경과 초
   · 검증 API: window.__rk939 = { ver, state(), ph(), chat(), stopWatch } */
(function () {
  'use strict';
  if (window.__rk939 && window.__rk939.ver === '939') return;
  var V = '939';
  var H = document.documentElement;
  try { H.classList.add('rk939-on'); } catch (e0) {}

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }

  var S = {
    phState: [], phScans: 0, phAnims: 0, errs: [],
    chat: { orbHidden: 0, recBlocked: 0, ttsBlocked: 0, manualMicAt: 0, recT0: 0, elapsedShown: 0, light: '', lightN: 0, lightLog: [] },
    lastChar: {}, doneUntil: 0, lastBusy: false, lastRec: false
  };
  function logErr(t, e) { try { S.errs.push(t + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errs.length > 10) S.errs.shift(); } catch (e0) {} }

  /* ══════════════════════════════════════════════════════════════════════════
     271 — 입력칸 막대 커서 + 예시 타이핑 순환
     ══════════════════════════════════════════════════════════════════════════ */
  var WM = null; try { WM = (typeof WeakMap !== 'undefined') ? new WeakMap() : null; } catch (eW) {}
  var SKIP_IDS = { textInput: 1, rk903KmNum: 1 };   /* 톡방 입력칸은 CSS 깜박 커서, 계산서 km 는 숫자값 칸 */
  function phKey(el) { return el.id || ('c' + (el.className || '').slice(0, 20)); }
  function parseExamples(ph) {
    var s = String(ph || '').trim();
    if (!s) return [];
    if (/^(메시지\s*보내기|검색|찾기|메모)$/.test(s)) return [];
    var mm = s.match(/\(\s*예\s*[:：]?\s*([^)]+)\)/);
    if (mm) return { pref: '예: ', list: [mm[1].trim()] };
    var pref = '';
    var m = s.match(/^(예\s*[:：]?\s*)/);
    if (m) { pref = '예: '; s = s.slice(m[0].length); }
    if (/^[0-9\- ]+$/.test(s)) return { pref: pref, list: [s] };
    var parts = s.split(/\s*[,·]\s*/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length) return [];
    if (parts.length === 1) return { pref: pref, list: parts };
    return { pref: pref, list: parts };
  }
  function isShown(el) {
    try {
      if (!el || !el.isConnected) return false;
      if (el.disabled || el.readOnly) return false;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      var r = el.getBoundingClientRect();
      if (r.width < 20 || r.height < 12) return false;
      return r.bottom > 0 && r.top < (window.innerHeight || 900) + 60;
    } catch (e) { return false; }
  }
  function stOf(el) {
    var st = WM ? WM.get(el) : el.__rk939st;
    if (!st) {
      var orig = el.getAttribute('placeholder') || '';
      var ex = parseExamples(orig);
      st = { orig: orig, pref: ex.pref || '', list: ex.list || [], ei: 0, ci: 0, phase: 'type', next: 0, caretOn: true, caretAt: 0, active: false, el: el };
      if (WM) WM.set(el, st); else el.__rk939st = st;
    }
    return st;
  }
  function restorePh(st) {
    try {
      if (st.el && st.el.getAttribute('placeholder') !== st.orig) st.el.setAttribute('placeholder', st.orig);
      if (st.el) st.el.classList.remove('rk939-ph');
      st.active = false;
    } catch (e0) {}
  }
  var FOCUSED = null;
  function onFocusIn(e) {
    var t = e.target;
    if (t && t.matches && t.matches('input,textarea')) {
      FOCUSED = t;
      var st = WM ? WM.get(t) : t.__rk939st;
      if (st) restorePh(st);
      if (t.id === 'textInput') { try { syncChatInput(); } catch (e0) {} }
    }
  }
  function onFocusOut(e) {
    var t = e.target;
    if (FOCUSED === t) FOCUSED = null;
    if (t && t.matches && t.matches('input,textarea')) {
      var st = WM ? WM.get(t) : t.__rk939st;
      if (st && !t.value) { st.ei = 0; st.ci = 0; st.phase = 'type'; st.next = 0; }
      if (t.id === 'textInput') { try { syncChatInput(); } catch (e0) {} }
    }
  }
  function onInputCap(e) {
    var t = e.target;
    if (t && t.matches && t.matches('input,textarea')) {
      var st = WM ? WM.get(t) : t.__rk939st;
      if (st) { if (t.value) restorePh(st); }
      if (t.id === 'textInput') { try { syncChatInput(); growInput(); } catch (e0) {} }
    }
  }
  function phTick() {
    try {
      var all = qa('input[type="text"],input[type="tel"],input[type="search"],input:not([type]),textarea');
      var t = now();
      var act = [];
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (SKIP_IDS[el.id]) continue;
        if (el.id && /admin|pin|pass|pw/i.test(el.id)) continue;
        if (!isShown(el)) continue;
        var st = stOf(el);
        if (!st.list.length) continue;
        if (el === FOCUSED || document.activeElement === el || (el.value && String(el.value).length)) { restorePh(st); continue; }
        el.classList.add('rk939-ph');
        st.active = true;
        act.push(st);
      }
      if (WM) S._act = act;
      for (var j = 0; j < act.length; j++) animPh(act[j], t);
      S.phScans++;
    } catch (e) { logErr('phTick', e); }
  }
  function animPh(st, t) {
    try {
      var el = st.el;
      if (!st.next) st.next = t + 240 + Math.floor(Math.random() * 240);
      if (t < st.next) { /* 커서 깜박임만 */ }
      else {
        var ex = st.list[st.ei] || '';
        if (st.phase === 'type') {
          st.ci++;
          if (st.ci >= ex.length) { st.ci = ex.length; st.phase = 'hold'; st.next = t + 1150; }
          else st.next = t + 85;
        } else if (st.phase === 'hold') {
          st.phase = 'del'; st.next = t + 30;
        } else {
          st.ci--;
          if (st.ci <= 0) {
            st.ci = 0; st.ei = (st.ei + 1) % st.list.length; st.phase = 'type'; st.next = t + 320;
          } else st.next = t + 34;
        }
      }
      if (!st.caretAt) st.caretAt = t;
      if (t - st.caretAt >= 530) { st.caretAt = t; st.caretOn = !st.caretOn; }
      var exNow = st.list[st.ei] || '';
      var typed = exNow.slice(0, st.ci);
      var txt = st.pref + (st.caretOn ? '|' : ' ') + typed;
      if (el.getAttribute('placeholder') !== txt) { el.setAttribute('placeholder', txt); S.phAnims++; }
      el.setAttribute('data-rk939-ph', String(st.ei) + ':' + st.ci + ':' + (st.caretOn ? '1' : '0'));
    } catch (e0) { logErr('animPh', e0); }
  }
  document.addEventListener('focusin', onFocusIn, true);
  document.addEventListener('focusout', onFocusOut, true);
  document.addEventListener('input', onInputCap, true);

  /* ══════════════════════════════════════════════════════════════════════════
     톡방 — 입력칸(textarea) 1~5줄 자동 확장 · ▶ 모바일 Enter 줄바꿈만
     ══════════════════════════════════════════════════════════════════════════ */
  function inChat() { try { return H.classList.contains('rk71-min'); } catch (e) { return false; } }
  function isMobileKey() {
    try {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return true;
      if (window.matchMedia && window.matchMedia('(hover: none)').matches) return true;
      return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    } catch (e) { return true; }
  }
  function growInput() {
    var ti = id('textInput'); if (!ti) return;
    try {
      /* v939 — 여러 겹 CSS(rk868·rk860v)보다 항상 이기도록 인라인 important 로 직접 지정 */
      ti.style.setProperty('line-height', '22px', 'important');
      ti.style.setProperty('padding-top', '8px', 'important');
      ti.style.setProperty('padding-bottom', '8px', 'important');
      ti.style.setProperty('padding-left', '4px', 'important');
      ti.style.setProperty('padding-right', '4px', 'important');
      ti.style.setProperty('min-height', '40px', 'important');
      ti.style.setProperty('max-height', '126px', 'important');
      ti.style.setProperty('height', 'auto', 'important');
      var lh = 22, pt = 8, pb = 8, maxH = 126, minH = 40;
      var full = ti.scrollHeight;
      var h = Math.max(minH, Math.min(full, maxH));
      ti.style.setProperty('height', h + 'px', 'important');
      ti.style.setProperty('overflow-y', full > maxH + 0.5 ? 'auto' : 'hidden', 'important');
      var lines = Math.max(1, Math.min(5, Math.round((full - pt - pb) / lh)));
      ti.setAttribute('data-rk939-lines', String(lines));
      ti.setAttribute('data-rk939-h', String(Math.round(h)));
      H.setAttribute('data-rk939-multi', lines > 1 ? '1' : '0');
    } catch (e) { logErr('growInput', e); }
  }
  function syncChatInput() {
    var ti = id('textInput'); var tw = id('typeWrap');
    if (!ti || !tw) return;
    var empty = !ti.value;
    var focus = document.activeElement === ti;
    tw.classList.toggle('rk939-empty', empty);
    tw.classList.toggle('rk939-focus', focus);
    /* 옛 타자기 안내(#typePh)가 꺼져 있어 빈 입력칸 안내문이 사라진 경우 되돌림 */
    if (empty && !ti.getAttribute('placeholder')) { try { ti.setAttribute('placeholder', '메시지 보내기'); } catch (eP0) {} }
    try { ti.setAttribute('enterkeyhint', isMobileKey() ? 'enter' : 'send'); } catch (e0) {}
    growInput();
  }
  /* 모바일 톡방: Enter(↵) = 줄바꿈만. 전송은 오른쪽 ↑ 버튼만. (PC = Enter 전송 유지) */
  function keyCapture(e) {
    if (e.key !== 'Enter') return;
    var t = e.target;
    if (!t || t.id !== 'textInput') return;
    if (!inChat()) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.shiftKey) return;                      /* Shift+Enter 는 기본 줄바꿈 */
    if (!isMobileKey()) return;                  /* PC 데스크톱 = Enter 전송 유지 */
    try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {}
    var st = t.selectionStart != null ? t.selectionStart : t.value.length;
    var en = t.selectionEnd != null ? t.selectionEnd : st;
    t.value = t.value.slice(0, st) + '\n' + t.value.slice(en);
    try { t.selectionStart = t.selectionEnd = st + 1; } catch (e1) {}
    try { t.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
    growInput();
  }
  try { window.addEventListener('keydown', keyCapture, true); } catch (eK) {}

  /* 톡방 톡음성(수동 마이크)만 허용 + 경과 초 표시 · 자동 녹음/TTS 차단 */
  function markManualMic(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#micBtn') || t.closest('#rk816sVoiceBtn') || t.closest('#rk8681Mic')) {
      S.chat.manualMicAt = now();
    }
  }
  try { document.addEventListener('click', markManualMic, true); } catch (eM) {}
  try { document.addEventListener('touchend', markManualMic, true); } catch (eM2) {}

  function ensureElapsed() {
    var tw = id('typeWrap'); if (!tw) return null;
    var e = id('rk939Elapsed');
    if (!e) {
      e = document.createElement('span'); e.id = 'rk939Elapsed'; e.className = 'rk939-elapsed';
      e.setAttribute('aria-live', 'off'); e.textContent = '0:00';
      var ti = id('textInput');
      if (ti && ti.parentNode === tw) tw.insertBefore(e, ti); else tw.appendChild(e);
    }
    return e;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function chatTick() {
    try {
      /* 상태 표시(테두리 라이트) */
      var pid = q('#chatPane .rk71-id');
      if (inChat() && pid) {
        try { pid.classList.remove('is-away'); } catch (eA) {}
        var t = (window.__talk && window.__talk.state) || {};
        var busy = !!(t.busy || t.thinking || q('#bubbles .tr-msg.pending'));
        var rec = !!t.rec;
        var speaking = !!t.speaking;
        if (S.lastBusy && !busy && !rec) S.doneUntil = now() + 1050;
        if (busy || rec || speaking) S.doneUntil = 0;
        /* v939.1 (#258212) — 얼굴 테두리 불빛 5단: 대기 연회색 / 듣는 중 파랑 / 생각 중 보라·주황 / 실행 중 초록 / 완료 맑은 파랑 */
        var st = 'idle';
        var ul = String(t.lastUserText || '');
        var actNow = /(열어|틀어|보여|검색|찾아|계산|작성|보내|전화|켜|꺼|실행|출동|접수|지도|영상|CCTV|씨씨티비|사진|유튜브|요금표|계산서|동의서|견적|청구|저장|인쇄)/i.test(ul);
        if (speaking) st = 'run';
        else if (busy) st = actNow ? 'run' : 'think';
        else if (rec) st = 'listen';
        else if (S.doneUntil && now() < S.doneUntil) st = 'done';
        if (pid.getAttribute('data-rk939-st') !== st) {
          pid.setAttribute('data-rk939-st', st);
          S.chat.light = st; S.chat.lightN = (S.chat.lightN || 0) + 1;
          try { S.chat.lightLog = (S.chat.lightLog || []).concat([st]).slice(-8); } catch (eLL) {}
        } else if (!S.chat.light) S.chat.light = st;
        S.lastBusy = busy;
      }
      /* 톡방: 자동 음성(TTS)·자동 녹음 차단 */
      if (inChat()) {
        var anyOrb = id('rkOrb');
        if (anyOrb) S.chat.orbHidden = 1;
        var ts = (window.__talk && window.__talk.state) || {};
        var manualAge = now() - S.chat.manualMicAt;
        if (ts.speaking) {
          S.chat.ttsBlocked++;
          try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (eSp) {}
          try { if (window.__talk && window.__talk.stopSpeak) window.__talk.stopSpeak(false); } catch (eSt) {}
        }
        if (ts.rec) {
          if (!S.chat.manualRec) {
            if (manualAge <= 1800) S.chat.manualRec = true;
            else { S.chat.recBlocked++; try { if (window.__talk && window.__talk.stopRec) window.__talk.stopRec('chat-text-only'); } catch (eR) {} }
          }
        } else {
          S.chat.manualRec = false;
        }
        /* 수동 마이크 녹음 중 경과 초 표시 */
        var tw = id('typeWrap'); var el = ensureElapsed();
        if (ts.rec && S.chat.manualRec) {
          if (!S.chat.recT0) S.chat.recT0 = now();
          var sec = Math.max(0, Math.floor((now() - S.chat.recT0) / 1000));
          var txt = Math.floor(sec / 60) + ':' + pad2(sec % 60);
          if (el && el.textContent !== txt) el.textContent = txt;
          if (tw) tw.classList.add('rk939-rec');
          S.chat.elapsedShown = sec + 1;
          H.setAttribute('data-rk939-rec', '1');
        } else {
          if (S.chat.recT0) { S.chat.recT0 = 0; }
          if (tw) tw.classList.remove('rk939-rec');
          H.removeAttribute('data-rk939-rec');
        }
      }
      /* 레키 숏폼 열림 감지 → 구슬·그늘 오버레이 정리 */
      try {
        var rks = id('rks');
        var son = !!(rks && !rks.hidden && getComputedStyle(rks).display !== 'none');
        if (son !== H.classList.contains('rk939-shorts-on')) H.classList.toggle('rk939-shorts-on', son);
      } catch (eSh) {}
      /* 톡방 입력칸 상태 */
      var ti = id('textInput');
      if (ti && ti.tagName === 'TEXTAREA') {
        syncChatInput();
      }
    } catch (e) { logErr('chatTick', e); }
  }

  /* 톡방에서는 /api/tts 요청 자체를 막는다 (톡으로 물으면 글답만) */
  try {
    var _fetch = window.fetch;
    if (typeof _fetch === 'function' && !_fetch.__rk939) {
      var wf = function (input, init) {
        try {
          var u = (typeof input === 'string') ? input : (input && input.url) || '';
          if (inChat() && /\/api\/tts\b/.test(u)) {
            S.chat.ttsBlocked++;
            return Promise.reject(new Error('rk939_chat_text_only'));
          }
        } catch (e0) {}
        return _fetch.apply(this, arguments);
      };
      wf.__rk939 = 1;
      window.fetch = wf;
    }
  } catch (eF) {}

  /* ══════════════════════════════════════════════════════════════════════════
     홈 — «말로 다 한다» 원(#rk103Badge) 위 구슬 카드 자세 고정 해제(가림 0)
     ══════════════════════════════════════════════════════════════════════════ */
  function homeOrbFix() {
    try {
      var orb = id('rkOrb');
      if (!orb) return;
      if (inChat()) return;
      if (H.getAttribute('data-rko') !== 'home') return;
      var b = id('rk103Badge'); if (!b) return;
      var br = b.getBoundingClientRect(), or = orb.getBoundingClientRect();
      if (br.width < 30) return;
      /* 구슬이 원(#rk103Badge) 밖에 떠 원/카드 테두리를 덮으면 원 안 도크로 되돌린다 */
      var cx = br.left + br.width / 2, cy = br.top + br.height / 2;
      var ox = or.left + or.width / 2, oy = or.top + or.height / 2;
      var dist = Math.sqrt((ox - cx) * (ox - cx) + (oy - cy) * (oy - cy));
      if (dist > 12) {
        try {
          var api = window.__rkOrb;
          if (api && typeof api.returnDock === 'function') api.returnDock('rk939-home-dock');
        } catch (e0) {}
      }
    } catch (e) { logErr('homeOrbFix', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     272 보강 (#257483) — «권한 허용» 포개기 UX
     · 허용 완료(ON) 칩은 바닥 줄에서 빠져 제목 줄 오른쪽 «책 쌓듯» 작은 카드 스택으로
     · 스택을 탭하면 펼쳐서 언제든 해제(누르면 OFF → 다시 바닥 줄로 복귀)
     ══════════════════════════════════════════════════════════════════════════ */
  var PS = { on: [], moved: 0, expanded: false, ticks: 0 };
  function permTick() {
    try {
      var bar = id('rk931PermBar'); if (!bar) return;
      var hd = q('.rk931-perm-hd', bar); var trk = id('rk931PermTrack'); if (!hd || !trk) return;
      var chips = qa('.rk931-perm-chip', bar);
      if (!chips.length) return;
      var stBtn = id('rk939PermStack'), panel = id('rk939PermPanel');
      if (!stBtn) {
        stBtn = document.createElement('button'); stBtn.type = 'button'; stBtn.id = 'rk939PermStack'; stBtn.className = 'rk939-perm-stack';
        stBtn.innerHTML = '<span class="rk939-pstack" aria-hidden="true"><i></i><i></i><i></i></span><span class="rk939-pstack-tx">허용됨 <b>0</b></span>';
        hd.appendChild(stBtn);
        stBtn.addEventListener('click', function (e) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
          PS.expanded = !PS.expanded; permTick();
        });
      }
      if (!panel) {
        panel = document.createElement('div'); panel.id = 'rk939PermPanel'; panel.className = 'rk939-perm-panel'; panel.hidden = true;
        var msg = id('rk931PermMsg');
        if (msg && msg.parentNode === bar) bar.insertBefore(panel, msg); else bar.appendChild(panel);
      }
      var on = [], rest = [];
      for (var i = 0; i < chips.length; i++) {
        var c = chips[i];
        if (c.getAttribute('data-state') === 'on') on.push(c); else rest.push(c);
      }
      on.sort(function (a, b) { return (Number(a.getAttribute('data-n')) || 0) - (Number(b.getAttribute('data-n')) || 0); });
      rest.sort(function (a, b) { return (Number(a.getAttribute('data-n')) || 0) - (Number(b.getAttribute('data-n')) || 0); });
      /* ON 칩 → 패널(스택 펼침), OFF/WAIT 칩 → 바닥 줄 */
      for (var j = 0; j < on.length; j++) { if (on[j].parentNode !== panel) { panel.appendChild(on[j]); PS.moved++; } }
      for (var k = 0; k < rest.length; k++) { if (rest[k].parentNode !== trk) trk.appendChild(rest[k]); }
      var n = on.length;
      PS.on = on.map(function (c) { return (c.querySelector('.rk931-perm-lb') || {}).textContent || ''; });
      stBtn.hidden = n === 0;
      stBtn.setAttribute('aria-expanded', PS.expanded ? 'true' : 'false');
      var cnt = q('.rk939-pstack-tx b', stBtn); if (cnt && cnt.textContent !== String(n)) cnt.textContent = String(n);
      stBtn.setAttribute('aria-label', '허용된 권한 ' + n + '개 — 눌러서 펼쳐 해제하기');
      if (!n) PS.expanded = false;
      panel.hidden = !(PS.expanded && n > 0);
      panel.classList.toggle('is-open', PS.expanded && n > 0);
      if (PS.expanded && n > 0 && !panel.getAttribute('data-built')) {
        var tip = document.createElement('div'); tip.className = 'rk939-perm-tip'; tip.textContent = '허용된 항목 — 누르면 해제돼요';
        panel.insertBefore(tip, panel.firstChild); panel.setAttribute('data-built', '1');
      }
      trk.classList.toggle('rk939-perm-few', rest.length <= 4);
      bar.classList.toggle('rk939-has-stack', n > 0);
      PS.ticks++;
    } catch (e) { logErr('permTick', e); }
  }
  try { setInterval(permTick, 220); } catch (ePT) {}

  /* ══════════════════════════════════════════════════════════════════════════
     유리 폴더(전체 메뉴) — 옛 그림 이모지 정리(★·🔒·✕ → SVG) + 탭 6개 한 줄 표시
     ══════════════════════════════════════════════════════════════════════════ */
  var ICON_STAR = '<svg class="rk939-ic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false"><path d="M12 3.4l2.66 5.4 5.96.86-4.31 4.2 1.02 5.94L12 17.02 6.67 19.8l1.02-5.94-4.31-4.2 5.96-.86z" fill="#f59e0b"/></svg>';
  var ICON_LOCK = '<svg class="rk939-ic" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" focusable="false"><path d="M7.5 10V7.8a4.5 4.5 0 019 0V10" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/><rect x="5" y="10" width="14" height="10" rx="2.6" fill="#475569"/></svg>';
  var ICON_X = '<svg class="rk939-ic" viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  function glassSweep() {
    try {
      var g = id('glassPop'); if (!g) return;
      var fav = q('.tr-fptab-fav', g);
      if (fav && fav.getAttribute('data-rk939') !== '1') {
        fav.setAttribute('data-rk939', '1');
        fav.innerHTML = ICON_STAR + '<span>내 모음</span>';
        fav.setAttribute('aria-label', '내 모음 — 즐겨찾기');
      }
      var adm = q('.tr-fptab-adm', g);
      if (adm && adm.getAttribute('data-rk939') !== '1') {
        adm.setAttribute('data-rk939', '1');
        adm.innerHTML = ICON_LOCK + '<span>관리자</span>';
        adm.setAttribute('aria-label', '관리자 — 잠금');
      }
      var x = q('.tr-fpop-x', g);
      if (x && x.getAttribute('data-rk939') !== '1') {
        x.setAttribute('data-rk939', '1');
        x.innerHTML = ICON_X;
        x.setAttribute('aria-label', '전체 메뉴 닫기');
      }
    } catch (e) { logErr('glassSweep', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     시작 · 주기 tick
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    phTick();
    chatTick();
    homeOrbFix();
    permTick();
    glassSweep();
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick(); } catch (eI) {}
  try { setInterval(function () { phTick(); }, 80); } catch (eT1) {}
  try { setInterval(function () { chatTick(); homeOrbFix(); permTick(); glassSweep(); }, 160); } catch (eT2) {}
  try { window.addEventListener('resize', function () { growInput(); }); } catch (eT3) {}
  /* DOM 추가(모달·시트) 시 스캔 가속 */
  try {
    if (typeof MutationObserver !== 'undefined') {
      var moT = 0;
      new MutationObserver(function () {
        if (moT) return; moT = setTimeout(function () { moT = 0; try { phTick(); chatTick(); } catch (e0) {} }, 120);
      }).observe(document.body || H, { childList: true, subtree: true });
    }
  } catch (eMo) {}

  /* 옛 타자기 안내가 빈 입력칸 안내문을 지우면 즉시 «메시지 보내기»로 되돌림 */
  try {
    var phMo = 0;
    new MutationObserver(function () {
      if (phMo) return; phMo = 1;
      setTimeout(function () {
        phMo = 0;
        try {
          var ti = id('textInput');
          if (ti && inChat() && !ti.value && !ti.getAttribute('placeholder')) ti.setAttribute('placeholder', '메시지 보내기');
        } catch (e0) {}
      }, 0);
    }).observe(id('textInput'), { attributes: true, attributeFilter: ['placeholder'] });
  } catch (ePhMo) {}
  window.__rk939 = {
    ver: V,
    state: function () {
      return {
        ver: V, phScans: S.phScans, phAnims: S.phAnims,
        chat: { orbHidden: S.chat.orbHidden, recBlocked: S.chat.recBlocked, ttsBlocked: S.chat.ttsBlocked, elapsedShown: S.chat.elapsedShown,
          light: (function () { try { var p = q('#chatPane .rk71-id'); return p ? (p.getAttribute('data-rk939-st') || '') : ''; } catch (eL) { return ''; } })(),
          lightN: S.chat.lightN || 0, lightLog: (S.chat.lightLog || []).slice(-8) },
        mobileKey: isMobileKey(), inChat: inChat(), errors: S.errs.slice(-5)
      };
    },
    ph: function () {
      return qa('input.rk939-ph,textarea.rk939-ph').map(function (e) {
        return { id: e.id || '', ph: e.placeholder, act: e.getAttribute('data-rk939-ph') || '' };
      });
    },
    phReset: function () { S.phAnims = 0; },
    chat: function () { chatTick(); return window.__rk939.state().chat; },
    perm: function () { permTick(); return { on: PS.on.slice(), expanded: PS.expanded, moved: PS.moved, stack: !!id('rk939PermStack') && !id('rk939PermStack').hidden, panel: !!id('rk939PermPanel') && !id('rk939PermPanel').hidden }; },
    grow: growInput,
    stopWatch: 1
  };
  try { window.__rk939Ready = now(); } catch (eR) {}
})();
