/* ══════════════════════════════════════════════════════════════════════════════
   rk-v841.js — v841 로컬 미리보기 (커밋·푸시·실서버 배포 금지 · worker.js 무수정)
     ① 홈(대문) 키보드 열림 겹침 — .kb-open / visualViewport 높이 축소 감지 → html.rk841-kbhome
        · 하단 2줄 큰 독 + 파형 띠 숨김 · 1줄 입력창만 키보드 바로 위에 슬림 고정
     ② 홈 대문 위젯 카드 크기 3단(작게 · 보통 · 크게) — ▦ 전체 › 홈 위젯 설정 안에 [작게|보통|크게]
        · localStorage 'rk841_card_size_v1' · html[data-rk841-card] · 기본 «보통»(v840보다 넓게)
        · 공지사항 TV 영상 꽉 차게(CSS)
     ③ 톡방(레키와 대화) 상단 파형 띠(#rk840Eq)를 상단 바 안쪽 중앙 빈 여백으로 이동
        · 상단 바 크럼과 [스마트] 버튼 사이 간격을 실측해 중앙 배치 · 손잡이(#grabber) 0 높이로 본문 확보
        · 홈 큰 화면으로 돌아오면 원래 자리(#grabber)로 복귀
     ④ 하단 3대 버튼 고품격 리디자인 — [만능 카메라]·[말로 다 한다] 포인트 컬러 라인 SVG 아이콘 교체 + LED 점
        · «가+ 큰글씨» 좁은 폰에서도 «톡으로 말하기» 잘림 0 (CSS clamp)
     ⑤ 마이크 불빛 — `__talk.state.rec` → 빨강(듣는 중) / `state.speaking` → 초록(레키 말하는 중)
        · 하단 «톡으로 말하기»(#micBtn) + 입력창 우측 원형 마이크(#rk816sVoiceBtn) 둘 다 연동
     ⑥ «잘 못 들었어요» 연속 2회 이상 무응답/소음 → 짧은 친절 힌트로 교체(복붙 반복 완화)
   검증용: window.__rk841.state() · setCardSize('sm'|'md'|'lg') · cardSize() · micNow() · eqHome()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk841) return;
  var V = '841';
  var SIZE_KEY = 'rk841_card_size_v1';
  var SIZES = ['sm', 'md', 'lg'];
  var SIZE_LB = { sm: '작게', md: '보통', lg: '크게' };
  var MISS_RE = /잘 못 들었어요|주변 소음은 듣지 않았어요|녹음된 소리가 없어요/;
  var NOAUDIO_RE = /녹음된 소리가 없어요/;
  var HINT_2 = '마이크 버튼 누르고 말씀해 주세요';
  var HINT_3 = '아직 안 들렸어요 — 마이크 버튼 누르고 말씀해 주세요';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function rootEl() { return id('talkRoot'); }
  function htmlEl() { return document.documentElement; }
  function log(k, v) { try { window['__rk841' + k] = v; } catch (e) {} }

  var S = {
    cardSize: 'md', sizeClicks: 0, sizeUi: 0,
    mic: 'idle', micChanges: 0,
    eqTop: false, eqMoves: 0, eqRect: null, eqGap: 0,
    kbHome: false, kbRuns: 0, kbOnCount: 0,
    baseH: 0, baseW: 0,
    miss: 0, missRewrites: 0, missLog: [], noAudioRows: [], missFolded: 0,
    icons: { cam: 0, cont: 0, led: 0 },
    ticks: 0, last: null
  };

  /* ══════════════════════════════════════════════════════════════════════════
     ② 카드 크기 3단 — localStorage · html[data-rk841-card]
     ══════════════════════════════════════════════════════════════════════════ */
  function cardSizeLoad() {
    try { var v = localStorage.getItem(SIZE_KEY); if (v === 'sm' || v === 'md' || v === 'lg') return v; } catch (e) {}
    return 'md';
  }
  function applyCardSize(v) {
    if (SIZES.indexOf(v) < 0) v = 'md';
    S.cardSize = v;
    try { htmlEl().setAttribute('data-rk841-card', v); } catch (e0) {}
    qa('#rk841Size [data-rk841size]').forEach(function (b) {
      var on = b.getAttribute('data-rk841size') === v;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.classList.toggle('is-on', on);
    });
    var note = id('rk841SizeNote');
    if (note) note.textContent = '현재 ' + SIZE_LB[v];
    return v;
  }
  function setCardSize(v) {
    if (SIZES.indexOf(v) < 0) return S.cardSize;
    try { localStorage.setItem(SIZE_KEY, v); } catch (e0) {}
    S.sizeClicks++;
    applyCardSize(v);
    log('SizeClick', { v: v, at: now(), clicks: S.sizeClicks });
    return v;
  }
  function buildSizeUi() {
    var body = id('rk834HwBody'); if (!body) return false;
    if (id('rk841Size')) return true;
    var box = document.createElement('div');
    box.id = 'rk841Size'; box.className = 'rk841-size';
    box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', '홈 카드 크기 — 작게 · 보통 · 크게');
    box.innerHTML = '<span class="rk841-size-lb">홈 카드 크기</span>'
      + '<div class="rk841-size-seg">'
      + '  <button type="button" class="rk841-size-btn" role="radio" aria-checked="false" data-rk841size="sm" aria-label="홈 카드 작게">작게</button>'
      + '  <button type="button" class="rk841-size-btn" role="radio" aria-checked="true" data-rk841size="md" aria-label="홈 카드 보통">보통</button>'
      + '  <button type="button" class="rk841-size-btn" role="radio" aria-checked="false" data-rk841size="lg" aria-label="홈 카드 크게">크게</button>'
      + '</div>'
      + '<span class="rk841-size-note" id="rk841SizeNote"></span>';
    var warn = id('rk834HwWarn'), sum = id('rk834HwSum');
    if (sum && sum.parentNode === body) body.insertBefore(box, sum);
    else if (warn && warn.parentNode === body) body.insertBefore(box, warn.nextSibling);
    else body.insertBefore(box, body.firstChild);
    S.sizeUi++;
    applyCardSize(S.cardSize);
    return true;
  }
  document.addEventListener('click', function (e) {
    try {
      var t = e.target && e.target.closest ? e.target.closest('[data-rk841size]') : null;
      if (!t) return;
      e.preventDefault(); e.stopPropagation();
      setCardSize(t.getAttribute('data-rk841size'));
    } catch (e0) {}
  }, true);

  /* ══════════════════════════════════════════════════════════════════════════
     ① 홈 키보드 열림 — .kb-open 또는 visualViewport 높이 축소 → html.rk841-kbhome
     ══════════════════════════════════════════════════════════════════════════ */
  function vvH() {
    var vv = window.visualViewport;
    var h = Math.round((vv && vv.height) || window.innerHeight || 0);
    return h > 0 ? h : 0;
  }
  function syncKbHome() {
    var ih = Math.round(window.innerHeight || 0);
    var vw = Math.round(window.innerWidth || 0);
    var vh = vvH();
    /* 기준 높이(키보드 닫힘) — 가로/세로 전환 시 재기준 */
    if (!S.baseH || S.baseW !== vw) { S.baseH = Math.max(ih, vh); S.baseW = vw; }
    if (Math.max(ih, vh) > S.baseH) S.baseH = Math.max(ih, vh);
    var short = !!(S.baseH >= 300 && vh && vh < S.baseH * 0.78);
    var kbClass = !!(rootEl() && rootEl().classList.contains('kb-open'));
    var isHome = htmlEl().getAttribute('data-rko') === 'home';
    var on = !!(isHome && (kbClass || short));
    if (on !== S.kbHome) {
      S.kbHome = on; S.kbRuns++;
      htmlEl().classList.toggle('rk841-kbhome', on);
      if (on) { S.kbOnCount++; log('KbOn', { vh: vh, base: S.baseH, kbClass: kbClass, at: now() }); }
      else log('KbOff', { vh: vh, base: S.baseH, at: now() });
    }
    if (on) { try { htmlEl().style.setProperty('--rk841-vvh', vh + 'px'); } catch (e0) {} }
    else if (htmlEl().style.getPropertyValue('--rk841-vvh')) { try { htmlEl().style.removeProperty('--rk841-vvh'); } catch (e1) {} }
    S.last = { vh: vh, ih: ih, base: S.baseH, short: short, kbClass: kbClass, isHome: isHome, on: on };
    return on;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 톡방(레키와 대화) — 파형 띠를 상단 바 안쪽 중앙 빈 여백으로
     ══════════════════════════════════════════════════════════════════════════ */
  function isChatOnly() {
    var h = htmlEl();
    return h.getAttribute('data-rko') === 'home' && !h.classList.contains('rko-home-full');
  }
  function eqHome() {
    var eq = id('rk840Eq'), g = id('grabber');
    if (eq && g && eq.parentNode !== g) { try { g.appendChild(eq); } catch (e0) {} }
    if (eq) {
      try {
        eq.style.removeProperty('display');
        eq.style.left = ''; eq.style.width = ''; eq.style.top = ''; eq.style.height = '';
        eq.style.position = ''; eq.style.right = ''; eq.style.visibility = '';
      } catch (e1) {}
    }
    htmlEl().classList.remove('rk841-eqtop');
    S.eqTop = false;
  }
  function syncEqTop() {
    var eq = id('rk840Eq'); if (!eq) { if (S.eqTop) eqHome(); return false; }
    var appbar = id('trAppbar'), crumb = id('rkOCrumb'), mode = id('uiModeBtn'), grab = id('grabber');
    var r = rootEl();
    var kbClass = !!(r && r.classList.contains('kb-open'));
    var on = !!(isChatOnly() && !kbClass && appbar && crumb && mode);
    if (!on) { if (S.eqTop || (eq.style.getPropertyValue('display'))) eqHome(); return false; }
    /* 상단 바에 얹을 때는 먼저 흐름 밖(absolute·display none !important)으로 빼고 간격을 잰다 */
    if (eq.parentNode !== appbar) {
      try {
        eq.style.position = 'absolute'; eq.style.left = '0px'; eq.style.width = '0px';
        eq.style.setProperty('display', 'none', 'important');
        appbar.appendChild(eq); S.eqMoves++;
      } catch (e0) { return false; }
    }
    var ab = appbar.getBoundingClientRect(), cr = crumb.getBoundingClientRect(), md = mode.getBoundingClientRect();
    var gapL = Math.round(cr.right) + 4, gapR = Math.round(md.left) - 4;
    var w = gapR - gapL;
    if (!(w >= 24)) {
      eq.style.setProperty('display', 'none', 'important');
      if (S.eqTop) { S.eqTop = false; htmlEl().classList.remove('rk841-eqtop'); }
      S.eqGap = w;
      return false;
    }
    eq.style.removeProperty('display');
    eq.style.position = 'absolute';
    eq.style.left = (gapL - Math.round(ab.left)) + 'px';
    eq.style.top = Math.round((ab.height - 24) / 2) + 'px';
    eq.style.height = '24px';
    eq.style.width = w + 'px';
    eq.style.right = 'auto';
    if (!S.eqTop) { S.eqTop = true; htmlEl().classList.add('rk841-eqtop'); }
    else if (!htmlEl().classList.contains('rk841-eqtop')) htmlEl().classList.add('rk841-eqtop');
    S.eqGap = w;
    var er = eq.getBoundingClientRect();
    S.eqRect = { l: Math.round(er.left), t: Math.round(er.top), w: Math.round(er.width), h: Math.round(er.height), r: Math.round(er.right), b: Math.round(er.bottom), gapL: gapL, gapR: gapR };
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 포인트 컬러 라인 SVG 아이콘 교체 + LED 점
     ══════════════════════════════════════════════════════════════════════════ */
  var CAM_SVG = '<defs>'
    + '<linearGradient id="rk841CamGrad" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">'
    + '<stop offset="0" stop-color="#2563eb"/><stop offset=".55" stop-color="#0ea5e9"/><stop offset="1" stop-color="#14b8a6"/>'
    + '</linearGradient></defs>'
    + '<path d="M3.4 8.6h3.3l1.7-2.5h7.2l1.7 2.5h3.3v10.3H3.4z" stroke="url(#rk841CamGrad)" stroke-width="1.9"/>'
    + '<circle class="tr-cam-lens" cx="12" cy="13.35" r="3.25" stroke="url(#rk841CamGrad)" stroke-width="1.9"/>'
    + '<circle cx="17.1" cy="10.7" r=".95" fill="#f59e0b" stroke="none"/>'
    + '<circle cx="11.15" cy="12.25" r=".85" fill="#7dd3fc" stroke="none" opacity=".9"/>';
  var CONT_SVG = '<svg class="rk841-cont-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">'
    + '<defs><linearGradient id="rk841ContGrad" gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="22" y2="22">'
    + '<stop offset="0" stop-color="#0d9488"/><stop offset=".55" stop-color="#0891b2"/><stop offset="1" stop-color="#2563eb"/>'
    + '</linearGradient></defs>'
    + '<path d="M3.6 10.2v3.6" stroke="url(#rk841ContGrad)" stroke-width="1.9" stroke-linecap="round"/>'
    + '<path d="M7.5 7.1v9.8" stroke="url(#rk841ContGrad)" stroke-width="1.9" stroke-linecap="round"/>'
    + '<path d="M11.4 4.6v14.8" stroke="url(#rk841ContGrad)" stroke-width="1.9" stroke-linecap="round"/>'
    + '<path d="M15.3 7.7v8.6" stroke="url(#rk841ContGrad)" stroke-width="1.9" stroke-linecap="round"/>'
    + '<path d="M19.2 9.8v4.4" stroke="url(#rk841ContGrad)" stroke-width="1.9" stroke-linecap="round"/>'
    + '</svg>';
  function ensureIcons() {
    /* 만능 카메라 — 구형 작은 카메라(3색 고리 등) 완전 교체 */
    var ico = id('icoCam');
    if (ico && ico.getAttribute('data-rk841') !== '1') {
      ico.setAttribute('data-rk841', '1');
      ico.setAttribute('viewBox', '0 0 24 24');
      ico.setAttribute('fill', 'none');
      ico.setAttribute('stroke-linecap', 'round');
      ico.setAttribute('stroke-linejoin', 'round');
      ico.setAttribute('aria-hidden', 'true');
      ico.innerHTML = CAM_SVG;
      S.icons.cam++;
      log('IconCam', { at: now() });
    }
    /* 말로 다 한다 — CSS 마스크 아이콘(::before) 자리에 포인트 컬러 라인 SVG */
    var cb = id('contBtn');
    if (cb && !q('.rk841-cont-ico', cb)) {
      var holder = document.createElement('span');
      holder.className = 'rk841-cont-icohold';
      holder.setAttribute('aria-hidden', 'true');
      holder.innerHTML = CONT_SVG;
      var lb = id('contLabel');
      if (lb && lb.parentNode === cb) cb.insertBefore(holder.firstChild, lb);
      else cb.appendChild(holder.firstChild);
      S.icons.cont++;
      log('IconCont', { at: now() });
    }
    /* LED 점(●) — 독 마이크 + 입력창 우측 원형 마이크 */
    var mb = id('micBtn');
    if (mb && !q('.rk841-led', mb)) {
      var d1 = document.createElement('i'); d1.className = 'rk841-led'; d1.setAttribute('aria-hidden', 'true');
      mb.appendChild(d1); S.icons.led++;
    }
    var vb = id('rk816sVoiceBtn');
    if (vb && !q('.rk841-led', vb)) {
      var d2 = document.createElement('i'); d2.className = 'rk841-led'; d2.setAttribute('aria-hidden', 'true');
      vb.appendChild(d2); S.icons.led++;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 마이크 불빛 — 듣는 중 빨강 / 레키 말하는 중 초록
     ══════════════════════════════════════════════════════════════════════════ */
  function micNow() {
    var t = T(); var st = t && t.state;
    if (!st) return 'idle';
    if (st.rec) return 'rec';
    if (st.speaking) return 'speak';
    return 'idle';
  }
  function syncMic() {
    var m = micNow();
    if (m !== S.mic) {
      S.mic = m; S.micChanges++;
      htmlEl().setAttribute('data-rk841-mic', m);
      try { var r = rootEl(); if (r) { if (m === 'rec') { r.classList.add('rk841-mic-rec'); r.classList.remove('rk841-mic-speak'); } else if (m === 'speak') { r.classList.add('rk841-mic-speak'); r.classList.remove('rk841-mic-rec'); } else { r.classList.remove('rk841-mic-rec', 'rk841-mic-speak'); } } } catch (e0) {}
      log('Mic', { m: m, at: now(), n: S.micChanges });
    }
    return m;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑥ «잘 못 들었어요» 연속 2회+ → 짧은 친절 힌트
     ══════════════════════════════════════════════════════════════════════════ */
  var HINT_SVG = '<svg class="rk841-hint-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  function bubbleText(row) {
    var sp = row ? row.querySelector('.tr-bub > span') : null;
    if (sp) return String(sp.textContent || '');
    var b = row ? row.querySelector('.tr-bub') : null;
    return b ? String(b.textContent || '') : '';
  }
  function rewriteMiss(row, n) {
    var bub = row ? row.querySelector('.tr-bub') : null; if (!bub) return false;
    var sp = bub.querySelector('span'); if (!sp) { sp = document.createElement('span'); bub.appendChild(sp); }
    var txt = n <= 2 ? HINT_2 : HINT_3;
    sp.textContent = txt;
    try { sp.insertAdjacentHTML('afterbegin', HINT_SVG); } catch (e0) {}
    row.classList.add('rk841-miss-hint');
    row.setAttribute('data-rk841-hint', String(n));
    S.missRewrites++;
    try { S.missLog.push({ n: n, txt: txt, at: now() }); if (S.missLog.length > 12) S.missLog.shift(); } catch (e1) {}
    log('MissHint', { n: n, txt: txt, at: now(), rewrites: S.missRewrites });
    try { if (T() && T().updateRekki) T().updateRekki(); } catch (e2) {}
    return true;
  }
  function onBubbleAdded(node) {
    if (!node || node.nodeType !== 1 || !node.classList || !node.classList.contains('tr-msg')) return;
    if (node.classList.contains('user')) {
      if (!node.classList.contains('tr-utype') && String(node.textContent || '').trim().length > 0) { S.miss = 0; S.noAudioRows = []; }
      return;
    }
    if (node.classList.contains('ai') || node.classList.contains('sys')) {
      var tx = bubbleText(node);
      if (MISS_RE.test(tx)) {
        S.miss++;
        if (NOAUDIO_RE.test(tx)) {
          /* v842 — «녹음된 소리가 없어요» 연속 도배 방지: 1줄만 남기고 접아서 친절 힌트로 교체(내 발화 후 초기화) */
          S.noAudioRows.push(node);
          var nn = S.noAudioRows.length;
          if (nn >= 2) {
            for (var ii = 1; ii < nn; ii++) {
              try { S.noAudioRows[ii].classList.add('rk842-miss-fold'); S.noAudioRows[ii].setAttribute('aria-hidden', 'true'); } catch (eFold) {}
            }
            var first = S.noAudioRows[0];
            if (first.getAttribute('data-rk841-hint') !== String(nn)) { try { rewriteMiss(first, nn); } catch (eFold2) {} }
            S.missFolded = nn - 1;
          }
        } else if (S.miss >= 2) {
          try { rewriteMiss(node, S.miss); } catch (e0) {}
        }
        /* 3회째부터도 짧은 힌트 (2회째: HINT_2 · 3회+: HINT_3) */
      } else if (node.classList.contains('ai') && tx.trim().length > 0) {
        S.miss = 0; S.noAudioRows = [];
      }
    }
  }
  function bindBubbles() {
    var b = id('bubbles'); if (!b || b.getAttribute('data-rk841-obs') === '1') return;
    b.setAttribute('data-rk841-obs', '1');
    try {
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var add = muts[i].addedNodes || [];
          for (var j = 0; j < add.length; j++) onBubbleAdded(add[j]);
        }
      });
      mo.observe(b, { childList: true });
      S.obs = mo;
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     주기 동기화
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { ensureIcons(); } catch (e0) {}
    try { buildSizeUi(); } catch (e1) {}
    try { syncKbHome(); } catch (e2) {}
    try { syncEqTop(); } catch (e3) {}
    try { syncMic(); } catch (e4) {}
    try { bindBubbles(); } catch (e5) {}
  }
  function init() {
    S.cardSize = cardSizeLoad();
    try { applyCardSize(S.cardSize); } catch (e0) {}
    try { tick(); } catch (e1) {}
    try { setInterval(tick, 120); } catch (e2) {}
    try { window.addEventListener('resize', tick); } catch (e3) {}
    try { if (window.visualViewport) { window.visualViewport.addEventListener('resize', tick); window.visualViewport.addEventListener('scroll', tick); } } catch (e4) {}
    try { window.addEventListener('focusin', function () { setTimeout(tick, 60); }); window.addEventListener('focusout', function () { setTimeout(tick, 90); }); } catch (e5) {}
    try { window.addEventListener('orientationchange', function () { S.baseH = 0; setTimeout(tick, 120); setTimeout(tick, 420); }); } catch (e6) {}
    try { document.addEventListener('click', function () { setTimeout(tick, 40); }, true); } catch (e7) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk841 = {
    ver: V,
    tick: tick,
    SIZE_KEY: SIZE_KEY,
    SIZES: SIZES,
    cardSize: function () { return S.cardSize; },
    setCardSize: setCardSize,
    micNow: micNow,
    eqHome: eqHome,
    state: function () {
      var eq = id('rk840Eq');
      var g = id('grabber');
      function R(e) { if (!e) return null; var r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }
      return {
        ver: V, cardSize: S.cardSize, sizeClicks: S.sizeClicks, sizeUi: S.sizeUi,
        mic: S.mic, micChanges: S.micChanges,
        eqTop: S.eqTop, eqMoves: S.eqMoves, eqRect: S.eqRect, eqGap: S.eqGap,
        eqParent: eq && eq.parentNode ? (eq.parentNode.id || eq.parentNode.className || '') : '',
        eqR: R(eq),
        kbHome: S.kbHome, kbRuns: S.kbRuns, kbOnCount: S.kbOnCount, last: S.last,
        miss: S.miss, missRewrites: S.missRewrites, missLog: S.missLog.slice(), missFolded: S.missFolded, noAudioRows: S.noAudioRows.length,
        icons: { cam: S.icons.cam, cont: S.icons.cont, led: S.icons.led },
        htmlClass: htmlEl().className, htmlCard: htmlEl().getAttribute('data-rk841-card'), htmlMic: htmlEl().getAttribute('data-rk841-mic'),
        ticks: S.ticks
      };
    }
  };
})();
