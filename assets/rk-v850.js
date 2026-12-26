/* ══════════════════════════════════════════════════════════════════════════════
   rk-v850.js — v850 로컬 미리보기 (커밋·푸시·서버 배포 금지 · worker.js 무수정 · v849/v848/v847 무회귀)
     [1] 톡방 통화/듣는 중 «초슬림 전체화면»
          · 평소(톡): 슬림 통화 바(#rk848Call) 숨김(CSS)
          · 통화/듣는 중: 맨 위 헤더 숨김 · 보라 바 top:0 · «보라 ㅇ 얼굴 + 0:09 + [≡ 기록]» 만
            (이름·스피커·빨간 전화·가 제거 · 아래 따로 떠 있던 [≡ 기록] 은 바 안으로 통합)
          · 최신 질문·답변 세트가 실제로 오갈 때만 말풍선 노출(대기 = 하늘+구름+파장만) · 아래 3버튼 줄 숨김
     [2] 음성 통화 상태 색 변화 — html[data-rk850-voice] = talk | listen(듣는 중) | think(말·생각 중)
     [3] 톡방 키보드 열림 시 맨 위 헤더 줄 숨김 — html[data-rk850-chat] · html[data-rk850-kb]
     [4] 톡방 입력창 우측 버튼 1개 스마트 통합 — html[data-rk850-send] = 1 이면 🎤 자리가 ↑ 전송으로
     [5] 만능 카메라 «이 사진, 어디에 쓸까요?» 카드 — [갤러리 저장] 항목 추가 · 탭 즉시 저장 + 토스트
     [6] 홈 — 카드 좌상단 «현장 오후 · 맑음» → 실시간 날씨 상태 + 기온 글씨만(맑음 3° · 비 5° · 눈 -2° · 흐림 1°)
               · 카드 하단 3칸 바 5px 끝선 맞춤 · 하단 버튼 2버튼 통합 «톡으로 · 말로 다 한다»
   검증용 API: window.__rk850.state() · tick() · setKb(on) · gsaveNow() · sayLabel()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk850) return;
  var V = '850';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function stop(e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function log(k, v) { try { (window.__rk850_log = window.__rk850_log || {})[k] = v; } catch (e) {} }
  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  var IC = {
    list: svg('<path d="M8.2 6.6h12M8.2 12h12M8.2 17.4h12"/><path d="M3.8 6.6h.1M3.8 12h.1M3.8 17.4h.1"/>', 2.4),
    gsave: svg('<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.6"/><circle cx="8.4" cy="9.4" r="1.5"/><path d="M4 17.2l4.4-4.2 3.2 3 2.8-2.7 4.8 4.4"/><path d="M12 7.4v5.6M9.5 10.6 12 13.1l2.5-2.5"/>', 1.9)
  };

  var S = {
    chat: '', kb: '', voice: '', qa: '', send: '',
    kbForce: null, pinned: '0', pinTop: -1, pinH: -1,
    sayTxt: '', sayChip: '', sayAt: 0,
    promos: 0, histIn: 0, gsave: 0, gsaveAt: 0, gsaveName: '', contLb: 0, sendEv: 0,
    draft: '', resetN: 0, lastResetAt: 0,
    obs: {}
  };

  function setAttr(k, v) {
    var h = document.documentElement;
    if (h.getAttribute(k) !== v) { try { h.setAttribute(k, v); } catch (e) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] 채팅(톡방) 보임 · 키보드 열림 · 음성 상태 속성
     ══════════════════════════════════════════════════════════════════════════ */
  function chatVisible() {
    try {
      if (window.__rk847 && typeof window.__rk847.chatVisible === 'function') return !!window.__rk847.chatVisible();
    } catch (e0) {}
    var h = document.documentElement;
    if (h.getAttribute('data-rko') !== 'home') return false;
    if (h.classList.contains('rko-home-full')) return false;
    try { if (window.__rk816o && window.__rk816o.state) return !!window.__rk816o.state().chatOpen; } catch (e1) {}
    var cp = id('chatPane');
    if (cp) { var r = cp.getBoundingClientRect(); if (r.height >= innerHeight * 0.55 && r.top <= 90) return true; }
    return h.classList.contains('rk816t-chat90');
  }

  function kbOpen() {
    if (S.kbForce !== null) return !!S.kbForce;
    var root = id('talkRoot'), h = document.documentElement;
    return !!((root && root.classList.contains('kb-open')) || h.classList.contains('rk841-kbhome'));
  }

  function voiceState() {
    var st = talkState();
    if (st.rec) return 'listen';
    if (st.thinking || st.speaking || st.busy) return 'think';
    return 'talk';
  }

  function attrTick() {
    var cv = chatVisible();
    var c = cv ? '1' : '0';
    var prev = S.chat;
    if (prev !== c) {
      /* 톡방 → 홈 복귀 순간: 입력·키보드·접힘 등 임시 상태를 즉시 원복 (#181291) */
      if (prev === '1' && c === '0') {
        try { if (document.documentElement.getAttribute('data-rko') === 'home') homeReset('chat->home'); } catch (eH) {}
      }
      if (prev === '0' && c === '1') { try { restoreDraft(); } catch (eD) {} }
      S.chat = c; setAttr('data-rk850-chat', c); log('Chat', { on: cv, at: now() });
    } else if (document.documentElement.getAttribute('data-rk850-chat') !== c) setAttr('data-rk850-chat', c);

    var k = (c === '1' && kbOpen()) ? '1' : '0';
    if (S.kb !== k) { S.kb = k; setAttr('data-rk850-kb', k); log('Kb', { on: k === '1', at: now() }); }
    else if (document.documentElement.getAttribute('data-rk850-kb') !== k) setAttr('data-rk850-kb', k);

    var v = voiceState();
    if (S.voice !== v) { S.voice = v; setAttr('data-rk850-voice', v); log('Voice', { s: v, at: now() }); }
    else if (document.documentElement.getAttribute('data-rk850-voice') !== v) setAttr('data-rk850-voice', v);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1-⓪] 홈 복귀 상태 초기화 가드 (#181291)
            톡방(입력 중 · 키보드 열림 · 음성 모드)에서 뒤로가기/홈 버튼으로 홈에 돌아오는 순간
            blur → 임시 상태 클래스 해제 → 도구 3아이콘 펼침 · 2버튼 줄 · 우측 버튼 · 이퀄라이저 원복
     ══════════════════════════════════════════════════════════════════════════ */
  function homeReset(reason) {
    var h = document.documentElement, root = id('talkRoot'), bar = id('inputBar'), ti = id('textInput');
    var did = [];
    try {
      if (ti && String(ti.value || '').length > 0) {
        S.draft = ti.value; ti.value = '';
        try { ti.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
        did.push('draft');
      }
    } catch (e1) {}
    try {
      var ae = document.activeElement;
      if (ae && ae !== document.body && typeof ae.blur === 'function' &&
          (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) {
        ae.blur(); did.push('blur:' + (ae.id || ae.tagName));
      }
      if (ti && document.activeElement === ti) { ti.blur(); did.push('blur:textInput'); }
    } catch (e2) {}
    try {
      ['rk841-kbhome', 'rk845-writing'].forEach(function (k) { if (h.classList.contains(k)) { h.classList.remove(k); did.push('h.' + k); } });
      if (root) ['kb-open', 'gkb-open', 'gkb-focus'].forEach(function (k) { if (root.classList.contains(k)) { root.classList.remove(k); did.push('r.' + k); } });
      if (bar) ['rk816s-typing', 'rk816s-expand', 'rk816s-plusopen'].forEach(function (k) { if (bar.classList.contains(k)) { bar.classList.remove(k); did.push('b.' + k); } });
      var col = id('rk816sCollapse'); if (col) col.setAttribute('aria-expanded', 'false');
      var pl = id('rk816sPlusBtn'); if (pl) pl.setAttribute('aria-expanded', 'false');
    } catch (e3) {}
    /* 바깥 pointerdown 신호 — rk816s 내부 펼침(IB.expanded) 상태까지 초기화 */
    try { if (document.body) document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); } catch (e4) {}
    try {
      setTimeout(function () { homeNudge(); }, 40);
      setTimeout(function () { homeNudge(); }, 220);
      setTimeout(function () { homeNudge(); }, 600);
    } catch (e6) {}
    S.resetN++; S.lastResetAt = now();
    log('HomeReset', { why: reason, did: did, n: S.resetN, at: S.lastResetAt });
    return did;
  }

  function homeNudge() {
    if (chatVisible()) return;
    if (document.documentElement.getAttribute('data-rko') !== 'home') return;
    var h = document.documentElement, root = id('talkRoot'), bar = id('inputBar'), ti = id('textInput');
    /* 사용자가 방금 다시 입력칸을 잡았으면 방해 금지 */
    if (ti && document.activeElement === ti) return;
    ['rk841-kbhome', 'rk845-writing'].forEach(function (k) { if (h.classList.contains(k)) h.classList.remove(k); });
    if (root) ['kb-open', 'gkb-open', 'gkb-focus'].forEach(function (k) { if (root.classList.contains(k)) root.classList.remove(k); });
    if (bar) ['rk816s-typing', 'rk816s-expand'].forEach(function (k) { if (bar.classList.contains(k)) bar.classList.remove(k); });
  }

  function restoreDraft() {
    if (!S.draft) return;
    var ti = id('textInput'); if (!ti) return;
    if (String(ti.value || '').length > 0) { S.draft = ''; return; }
    try { ti.value = S.draft; ti.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
    S.draft = '';
    log('DraftRestore', { at: now() });
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1-②] 보라 슬림 바 안 통합 [≡ 기록] 버튼
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureHistBtn() {
    var card = id('rk848Call'); if (!card) return null;
    var b = id('rk850HistBtn');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'rk850HistBtn'; b.className = 'rk850-histbtn';
      b.setAttribute('aria-label', '대화 기록 모아보기 — 전체 대화 내역');
      b.innerHTML = IC.list + '<span>기록</span>';
      b.addEventListener('click', function (e) {
        stop(e);
        try { if (window.__rk849 && typeof window.__rk849.histOpen === 'function') window.__rk849.histOpen(); } catch (e0) {}
      });
    }
    if (b.parentNode !== card) { card.appendChild(b); S.histIn++; log('HistIn', { n: S.histIn, at: now() }); }
    return b;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1-③] 홍보 슬로건·인사 말풍선 숨김 — 실제 질문·답변 1세트가 오갈 때만 노출
     ══════════════════════════════════════════════════════════════════════════ */
  var PROMO_RE = /미래를\s*보다|편리함을\s*내\s*손에|렉카연대\s*[·・]?\s*레키와\s*함께/;

  function rowText(r) {
    var t = q(':scope > .tr-bub:not(.tr-bub-photo)', r);
    return t ? String(t.textContent || '').replace(/\s+/g, ' ').trim() : '';
  }

  function qaTick() {
    var box = id('bubbles'); if (!box) return;
    var call = document.documentElement.getAttribute('data-rk848-call') === '1';
    var rows = qa(':scope > .tr-msg', box), i, r, txt;
    for (i = 0; i < rows.length; i++) {
      r = rows[i]; txt = rowText(r);
      if (txt && PROMO_RE.test(txt) && !r.classList.contains('rk850-promo')) {
        r.classList.add('rk850-promo'); S.promos++;
        log('Promo', { n: S.promos, at: now() });
      }
    }
    if (!call) { setAttr('data-rk850-qa', '0'); S.qa = '0'; return; }
    var iu = -1, ia = -1;
    for (i = rows.length - 1; i >= 0; i--) {
      if (rows[i].classList.contains('user') && !rows[i].classList.contains('rk848-photo') && !rows[i].classList.contains('rk850-promo') && rowText(rows[i])) { iu = i; break; }
    }
    for (i = rows.length - 1; i >= 0; i--) {
      if (rows[i].classList.contains('ai')) { ia = i; break; }
    }
    var ok = !!(iu >= 0 && ia > iu && !rows[ia].classList.contains('rk850-promo') && rowText(rows[ia]).length > 0);
    var v = ok ? '1' : '0';
    if (S.qa !== v) { S.qa = v; setAttr('data-rk850-qa', v); log('Qa', { on: ok, at: now() }); }
    else if (document.documentElement.getAttribute('data-rk850-qa') !== v) setAttr('data-rk850-qa', v);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [3-②] 키보드 열림 시 입력 독을 «키보드 바로 위»에 고정 (#181327)
            — visualViewport 로 실제 키보드 높이를 재어 top 을 실시간 계산 (황금 띠는 CSS 로 숨김)
     ══════════════════════════════════════════════════════════════════════════ */
  var KB_MIN = 80;

  function vvInfo() {
    var vv = window.visualViewport;
    var ih = Math.round(window.innerHeight || 0);
    var vh = Math.round((vv && vv.height) || ih);
    var top = Math.round((vv && vv.offsetTop) || 0);
    var kb = Math.max(0, ih - vh);
    return { ih: ih, vh: vh, top: top, kb: kb };
  }

  function editableFocused() {
    var ae = document.activeElement;
    if (!ae || ae === document.body || ae === document.documentElement) return false;
    return !!(ae.id === 'textInput' || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable === true);
  }

  function kbPinTick() {
    var h = document.documentElement, bar = id('inputBar'), root = id('talkRoot');
    if (!bar) return;
    var info = vvInfo();
    var chat = chatVisible();
    var kbClass = !!((root && root.classList.contains('kb-open')) || h.classList.contains('rk841-kbhome'));
    var pin = !!(chat && info.kb >= KB_MIN && info.vh > 0 && (editableFocused() || kbClass));
    if (pin) {
      var barH = Math.round(bar.offsetHeight || 62);
      var topPx = Math.max(0, Math.round(info.top + info.vh - barH));
      if (S.pinTop !== topPx || S.pinH !== barH || !bar.classList.contains('rk850-pinned')) {
        S.pinTop = topPx; S.pinH = barH;
        h.style.setProperty('--rk850-kb-top', topPx + 'px');
        h.style.setProperty('--rk850-kb-pad', (barH + 6) + 'px');
        if (!bar.classList.contains('rk850-pinned')) bar.classList.add('rk850-pinned');
        log('KbPin', { top: topPx, h: barH, kb: info.kb, vvtop: info.top, at: now() });
      }
      if (S.pinned !== '1') { S.pinned = '1'; setAttr('data-rk850-kbpin', '1'); }
    } else if (S.pinned === '1' || bar.classList.contains('rk850-pinned')) {
      bar.classList.remove('rk850-pinned');
      h.style.removeProperty('--rk850-kb-top');
      h.style.removeProperty('--rk850-kb-pad');
      S.pinned = '0'; S.pinTop = -1; S.pinH = -1;
      setAttr('data-rk850-kbpin', '0');
      log('KbUnpin', { at: now() });
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [4] 입력창 우측 버튼 1개 스마트 통합 — 빈칸 🎤 ↔ 글자 있음 ↑ (같은 자리)
     ══════════════════════════════════════════════════════════════════════════ */
  function sendTick() {
    var ti = id('textInput'), st = talkState();
    var has = !!(ti && String(ti.value || '').trim().length > 0 && !st.rec);
    var v = has ? '1' : '0';
    if (S.send !== v) { S.send = v; setAttr('data-rk850-send', v); log('Send', { on: has, at: now() }); }
    else if (document.documentElement.getAttribute('data-rk850-send') !== v) setAttr('data-rk850-send', v);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [6-①] 홈 카드 좌상단 한마디 — 실시간 날씨 상태 + 기온 «맑음 3°» (순수 글씨만)
     ══════════════════════════════════════════════════════════════════════════ */
  function codeKind(c) {
    c = Number(c);
    if (!isFinite(c)) return '';
    if (c === 0 || c === 1) return 'clear';
    if (c === 2) return 'partly';
    if (c === 3) return 'cloudy';
    if (c === 45 || c === 48) return 'fog';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
    if ((c >= 71 && c <= 77) || (c >= 85 && c <= 86)) return 'snow';
    return '';
  }

  function normKind(k) {
    k = String(k || '').toLowerCase();
    if (!k) return '';
    if (/sun|clear|맑/.test(k)) return 'clear';
    if (/partly|구름조금/.test(k)) return 'partly';
    if (/fog|안개|mist|haze/.test(k)) return 'fog';
    if (/cloud|흐|overcast/.test(k)) return 'cloudy';
    if (/rain|비|shower|storm|thunder/.test(k)) return 'rain';
    if (/snow|눈|sleet/.test(k)) return 'snow';
    if (/wind|바람/.test(k)) return 'wind';
    return '';
  }

  function weatherKind() {
    var k = '';
    try { var st = window.__rekkiWeatherState; if (st && st.kind && st.source && st.source !== 'default') k = st.kind; } catch (e0) {}
    if (!k) {
      try {
        var b = window.__talkBgFx;
        if (b) { if (b.fx === 'rain' || b.fx === 'snow') k = b.fx; else if (b.code != null) k = codeKind(b.code); }
      } catch (e1) {}
    }
    if (!k) { try { var tw = id('talkWx'); if (tw) { var fx = tw.getAttribute('data-fx'); if (fx === 'rain' || fx === 'snow') k = fx; } } catch (e2) {} }
    if (!k) { try { if (window.__talkDaily && window.__talkDaily.weather) k = window.__talkDaily.weather; } catch (e3) {} }
    if (!k) { try { var ds = id('dailyStage'); if (ds) k = ds.getAttribute('data-weather') || ''; } catch (e4) {} }
    if (!k) {
      try {
        var rw = window.__rekkiWeather;
        if (typeof rw === 'string') k = rw;
        else if (rw && typeof rw === 'object') k = rw.kind || rw.weather || rw.fx || '';
      } catch (e5) {}
    }
    return normKind(k);
  }

  function weatherTemp() {
    try {
      var st = window.__rekkiWeatherState;
      if (st && st.temp != null && st.temp !== '' && isFinite(Number(st.temp))) return Number(st.temp);
    } catch (e0) {}
    try {
      var b = window.__talkBgFx;
      if (b && b.temp != null && b.temp !== '' && isFinite(Number(b.temp))) return Number(b.temp);
    } catch (e1) {}
    try {
      var w = window.__talkWeather || window.__rekkiWeatherNow;
      if (w && w.temp != null && isFinite(Number(w.temp))) return Number(w.temp);
    } catch (e2) {}
    return null;
  }

  var WX_KO = { clear: '맑음', partly: '구름조금', cloudy: '흐림', fog: '안개', rain: '비', snow: '눈', wind: '바람' };

  function sayLabel() {
    var k = weatherKind();
    var lab = WX_KO[k] || '맑음';
    var t = weatherTemp();
    if (t !== null) lab = lab + ' ' + Math.round(t) + '°';
    return lab;
  }

  function sayTick() {
    var el = id('rk846Say'); if (!el) return;
    if (!S.obs.say) {
      try {
        if (typeof MutationObserver !== 'undefined') {
          S.obs.say = new MutationObserver(function () { try { sayApply(); } catch (e0) {} });
          S.obs.say.observe(el, { childList: true, characterData: true, subtree: true });
        }
      } catch (e1) {}
    }
    sayApply();
  }

  function sayApply() {
    var el = id('rk846Say'); if (!el) return;
    var want = sayLabel();
    var tx = q('.rk846-say-tx', el);
    if (tx && tx.textContent !== want) { tx.textContent = want; S.sayTxt = want; }
    if (el.getAttribute('data-rk850-text') !== want) {
      el.setAttribute('data-rk850-text', want);
      try { el.setAttribute('aria-label', '날씨 ' + want); } catch (e0) {}
      S.sayAt = now();
      log('Say', { text: want, at: S.sayAt });
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [6-③] 하단 2버튼 통합 라벨 «톡으로 · 말로 다 한다»
     ══════════════════════════════════════════════════════════════════════════ */
  var CONT_LB = '톡으로 · 말로 다 한다';
  function contTick() {
    var lb = id('contLabel');
    if (lb) {
      if (!S.obs.cont && typeof MutationObserver !== 'undefined') {
        try { S.obs.cont = new MutationObserver(function () { try { contApply(); } catch (e0) {} }); S.obs.cont.observe(lb, { childList: true, characterData: true, subtree: true }); } catch (e1) {}
      }
      contApply();
    }
  }
  function contApply() {
    var lb = id('contLabel');
    if (lb && lb.textContent !== CONT_LB) { lb.textContent = CONT_LB; S.contLb++; }
    var cb = id('contBtn');
    if (cb) {
      var on = cb.getAttribute('aria-pressed') === 'true' || cb.classList.contains('on');
      var al = on ? (CONT_LB + ' — 연속 대화 끄기') : (CONT_LB + ' — 연속 대화 켜기');
      if (cb.getAttribute('aria-label') !== al) cb.setAttribute('aria-label', al);
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [5] 만능 카메라 «이 사진, 어디에 쓸까요?» 카드 — [갤러리 저장] 항목
     ══════════════════════════════════════════════════════════════════════════ */
  function gToast(msg) {
    var el = id('ctCamToast');
    if (el) {
      el.textContent = String(msg || '');
      el.classList.add('is-on');
      clearTimeout(gToast._t);
      gToast._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e0) {} }, 2600);
      try { window.__rk850_camToast = String(msg || ''); } catch (e1) {}
    }
    /* 쓰임 고르기 카드(z 65) 위에서도 보이도록 최상위 토스트(#rk850Toast · z 9999)도 함께 표시 */
    try {
      var t = id('rk850Toast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'rk850Toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
        (document.body || document.documentElement).appendChild(t);
      }
      t.textContent = String(msg || '');
      t.classList.add('is-on');
      clearTimeout(gToast._t2);
      gToast._t2 = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e4) {} }, 2600);
    } catch (e5) {}
    try { (window.__rk850_toasts = window.__rk850_toasts || []).push(String(msg || '')); } catch (e2) {}
    try { (window.__rk844_toasts = window.__rk844_toasts || []).push(String(msg || '')); } catch (e3) {}
  }

  function ensureGSave() {
    var box = id('rk844Use'), opts = id('rk844uOpts');
    if (!box || !opts) return;
    if (box.hidden) return;                               /* 카드 닫힘 — 넣지 않음 */
    if (q('.rk850-gsave', opts)) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk850GSave'; b.className = 'rk844u-opt rk850-gsave';
    b.setAttribute('data-rk850-gsave', '1');
    b.setAttribute('aria-label', '갤러리 저장 — 찍은 사진을 갤러리(다운로드)에 바로 저장');
    b.innerHTML = '<span class="ic" aria-hidden="true">' + IC.gsave + '</span>'
      + '<span class="tx"><b>갤러리 저장</b><small>사진을 갤러리(다운로드)에 바로 저장</small></span>'
      + '<span class="rk850-gsave-n">즉시</span>';
    opts.appendChild(b);
    if (!S.obs.use) {
      try {
        if (typeof MutationObserver !== 'undefined') {
          S.obs.use = new MutationObserver(function () { try { ensureGSave(); } catch (e0) {} });
          S.obs.use.observe(opts, { childList: true });
        }
      } catch (e1) {}
    }
    S.gsave++;
    log('GSaveItem', { n: S.gsave, at: now() });
  }

  function gsaveNow() {
    var car = null; try { car = window.__talkCam || null; } catch (e0) {}
    var shots = (car && typeof car.getShots === 'function') ? car.getShots() : [];
    if (!shots || !shots.length) { gToast('저장할 사진이 없어요'); return 'none'; }
    var shot = shots[shots.length - 1] || shots[0];
    var dataUrl = shot && shot.dataUrl;
    if (!dataUrl) { gToast('저장할 사진이 없어요'); return 'none'; }
    var d = new Date();
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    var name = '렉카연대_갤러리_' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '_' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.jpg';
    var ok = false;
    try {
      var a = document.createElement('a');
      a.href = dataUrl; a.download = name; a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e0) {} }, 500);
      ok = true;
    } catch (e) { ok = false; }
    S.gsaveAt = now(); S.gsaveName = name;
    log('GSave', { ok: ok, name: name, at: S.gsaveAt });
    gToast(ok ? '갤러리(다운로드)에 저장했어요' : '저장하지 못했어요 · 다시 시도해 주세요');
    return ok ? 'saved' : 'fail';
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     이벤트 훅 · 틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function wire() {
    try {
      var ti = id('textInput');
      if (ti && !ti.__rk850w) {
        ti.__rk850w = 1;
        ti.addEventListener('input', function () { S.sendEv++; try { sendTick(); } catch (e0) {} });
        ti.addEventListener('change', function () { try { sendTick(); } catch (e0) {} });
      }
    } catch (e1) {}
    try {
      document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk850GSave')) {
          stop(e);
          gsaveNow();
        }
      }, true);
    } catch (e2) {}
    /* 키보드가 올라오고 내려갈 때 곧바로 반응 — visualViewport resize/scroll */
    var onVv = function () { try { tick(); } catch (e0) {} };
    try {
      if (window.visualViewport && window.visualViewport.addEventListener) {
        window.visualViewport.addEventListener('resize', onVv);
        window.visualViewport.addEventListener('scroll', onVv);
      }
      window.addEventListener('resize', onVv);
      window.addEventListener('orientationchange', onVv);
    } catch (e3) {}
  }

  function tick() {
    try { attrTick(); } catch (e0) { log('TickErr0', String(e0)); }
    try { kbPinTick(); } catch (e0b) { log('TickErr0b', String(e0b)); }
    try { ensureHistBtn(); } catch (e1) { log('TickErr1', String(e1)); }
    try { qaTick(); } catch (e2) { log('TickErr2', String(e2)); }
    try { sendTick(); } catch (e3) { log('TickErr3', String(e3)); }
    try { sayTick(); } catch (e4) { log('TickErr4', String(e4)); }
    try { contTick(); } catch (e5) { log('TickErr5', String(e5)); }
    try { ensureGSave(); } catch (e6) { log('TickErr6', String(e6)); }
  }

  function init() {
    wire();
    tick();
    [60, 220, 600, 1200, 2400].forEach(function (d) { setTimeout(function () { try { tick(); } catch (e) {} }, d); });
    setInterval(tick, 220);
    log('Init', { v: V, at: now() });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 검증용 API */
  window.__rk850 = {
    ver: V,
    state: function () {
      var el = id('rk846Say');
      var h = document.documentElement;
      return {
        ver: V,
        chat: h.getAttribute('data-rk850-chat'), kb: h.getAttribute('data-rk850-kb'), kbForce: S.kbForce,
        voice: h.getAttribute('data-rk850-voice'), qa: h.getAttribute('data-rk850-qa'), send: h.getAttribute('data-rk850-send'),
        call: h.getAttribute('data-rk848-call'),
        say: { text: sayLabel(), kind: weatherKind(), temp: weatherTemp(), chip: el ? (el.textContent || '').trim() : null, chipTx: el && q('.rk846-say-tx', el) ? q('.rk846-say-tx', el).textContent : null },
        promos: S.promos, histIn: S.histIn, gsave: S.gsave, gsaveAt: S.gsaveAt, gsaveName: S.gsaveName, contLb: S.contLb, sendEv: S.sendEv,
        resetN: S.resetN, lastResetAt: S.lastResetAt, draft: S.draft,
        pin: { on: S.pinned === '1', top: S.pinTop, h: S.pinH, vv: vvInfo() },
        log: window.__rk850_log || {}
      };
    },
    tick: tick,
    setKb: function (on) { S.kbForce = (on === null || on === undefined) ? null : !!on; tick(); return S.kbForce; },
    sayLabel: sayLabel,
    gsaveNow: gsaveNow,
    voiceState: voiceState,
    homeReset: function () { return homeReset('api'); }
  };
})();
