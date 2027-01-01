/*! rk-v8681-hotfix.js — v868.1 핫픽스 10항목 (로컬 미리보기 전용 — 커밋·배포 금지)
    ① 3/3 겹침 0 (CSS 본문 스크롤) · ② ← 뒤로 터치 · ③ 상단 단일 바 [←]📍[●LIVE][🔊]
    ④ 산소방울 1개만 · ⑤ 🔊 아이콘 토글(켤 때 미리듣기 1회) · ⑥ 제목 클리핑
    ⑦ 홈 3모드 탭 여백 · ⑧ 홈 입력창 우측 [마이크] · ⑨ 56번 진동·소리 훅 · ⑩ 최신 아이콘·이미지
    검증 API: window.__rk8681.state() */
(function () {
  'use strict';
  if (window.__rk8681) return;
  var V = 'rk-v8681-hotfix-20261229';
  var H = document.documentElement;
  H.setAttribute('data-rk8681', '1');

  var S = { ticks: 0, sndClicks: 0, ctrlSndClicks: 0, micClicks: 0, symDone: 0, tilesDone: 0, errors: [] };
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function svgUse(href) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="' + href + '"></use></svg>';
  }
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.6 5.2 7.8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

  /* ── ④ 배경 연출 = 산소방울 단일 (저장값이 별·눈이면 부팅 1회만 정리) ── */
  try {
    var bg0 = localStorage.getItem('rk860z_bgfx_v1'), cbg0 = localStorage.getItem('rk866_ctrl_bg_v1');
    if ((bg0 && bg0 !== 'bubbles') || (cbg0 && cbg0 !== 'bubbles')) {
      localStorage.setItem('rk860z_bgfx_v1', 'bubbles');
      localStorage.setItem('rk866_ctrl_bg_v1', 'bubbles');
      if (!sessionStorage.getItem('rk8681_bgfix')) { sessionStorage.setItem('rk8681_bgfix', '1'); try { location.reload(); } catch (e0) {} }
    } else {
      try { localStorage.setItem('rk860z_bgfx_v1', 'bubbles'); localStorage.setItem('rk866_ctrl_bg_v1', 'bubbles'); } catch (e1) {}
    }
  } catch (eB) {}
  function forceBg() {
    try { if (H.getAttribute('data-rk860z-bgfx') !== 'bubbles') H.setAttribute('data-rk860z-bgfx', 'bubbles'); } catch (e0) {}
  }

  /* ── ⑤ 알림음성 — 스피커 아이콘 1개로만 ON/OFF (켤 때 미리듣기 1회는 toggleAlert 가 처리) ── */
  function alertOn() {
    try { if (window.__rk866 && window.__rk866.state) { var s = window.__rk866.state(); if (s && s.alert) return !!s.alert.on; } } catch (e0) {}
    try { return localStorage.getItem('rk866_alert_on_v1') !== '0'; } catch (e1) { return true; }
  }
  function paintSnd(btn, on) {
    if (!btn) return;
    btn.classList.toggle('is-off', !on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? '알림음성 켜짐 — 누르면 끄기' : '알림음성 꺼짐 — 누르면 켜기 (미리듣기 1회)');
    btn.setAttribute('title', on ? '알림음성 켜짐' : '알림음성 꺼짐');
    var u = btn.querySelector('use'); if (u) { var want = on ? '#i-sound' : '#i-mute'; if (u.getAttribute('href') !== want) u.setAttribute('href', want); }
  }
  function toggleAlert67(e) {
    if (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
    S.sndClicks++;
    var b = id('rk86667Alert'); if (b) { try { b.click(); } catch (e1) {} }
    try { window.__rk8681Snd = { where: '67', at: now(), on: alertOn(), n: S.sndClicks }; } catch (e2) {}
  }
  function toggleAlertCtrl(e) {
    if (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
    S.ctrlSndClicks++;
    var b = id('rk866CtrlAlertToggle'); if (b) { try { b.click(); } catch (e1) {} }
    try { window.__rk8681Snd = { where: 'control', at: now(), on: alertOn(), n: S.ctrlSndClicks }; } catch (e2) {}
  }

  /* ── ③ 상단 사각 긴 막대 1개 ── */
  function ensure67Top() {
    var d = id('rk67Top'); if (!d) return;
    var b = d.querySelector(':scope > b'); if (b) { try { b.remove(); } catch (e0) {} }
    var tb = id('rk67TopBack');
    if (tb && tb.getAttribute('data-rk8681') !== '1') { tb.innerHTML = ARROW; tb.setAttribute('data-rk8681', '1'); }
    var loc = id('rk67Loc'), live = id('rk67LiveRow');
    if (loc && loc.parentNode !== d) {
      if (live && live.parentNode === d) d.insertBefore(loc, live); else d.appendChild(loc);
    }
    var snd = id('rk8681Snd');
    if (!snd) {
      snd = document.createElement('button'); snd.type = 'button'; snd.id = 'rk8681Snd'; snd.className = 'rk8681-snd';
      snd.innerHTML = svgUse('#i-sound');
      snd.addEventListener('click', toggleAlert67);
      d.appendChild(snd);
    }
    paintSnd(snd, alertOn());
    var gps = id('rk67Gps');
    if (gps && gps.getAttribute('data-rk8681') !== '1') { gps.innerHTML = svgUse('#i-target'); gps.setAttribute('data-rk8681', '1'); }
  }

  /* ── ⑩ 상단 물결 레키 = 최신 투명 알파 PNG ── */
  function ensure67Wave() {
    var im = q('#rk67 .rk867-wave-rekki');
    if (im) {
      var src = im.getAttribute('src') || '';
      if (src.indexOf('rekki_hair_official.webp') < 0) im.setAttribute('src', 'assets/rekki-mascot/rekki_hair_official.webp');
    }
  }

  /* ── ⑩ 67번 증상 9칸 — 옛 이모지 → 최신 SVG 라인 아이콘 ── */
  var SYM_ICO = { '사고': '#i-siren', '정비': '#i-wrench', '방전': '#i-battery', '빵구': '#i-tire', '잠금해제': '#i-key', '비상급유': '#i-fuel', '구난': '#i-tow', '견인': '#i-truck', '기타': '#i-plus' };
  function ensure67Sym() {
    var grid = id('rk67SymGrid'); if (!grid) return;
    var btns = qa('button[data-rk67sym]', grid);
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i], ico = q('i', b); if (!ico) continue;
      if (ico.getAttribute('data-rk8681') === '1') continue;
      var code = b.getAttribute('data-rk67sym');
      ico.innerHTML = svgUse(SYM_ICO[code] || '#i-wrench');
      ico.setAttribute('data-rk8681', '1');
      S.symDone++;
    }
  }

  /* ── ⑤ 전체 상황실 헤더 알림 토글 — 텍스트 버튼 대신 스피커 아이콘 ── */
  function ensureControlSnd() {
    var tools = q('#rk866Control .rk866-tools'); if (!tools) return;
    var cs = id('rk8681CtrlSnd');
    if (!cs) {
      cs = document.createElement('button'); cs.type = 'button'; cs.id = 'rk8681CtrlSnd'; cs.className = 'rk8681-snd-ctrl';
      cs.innerHTML = svgUse('#i-sound');
      cs.addEventListener('click', toggleAlertCtrl);
      tools.appendChild(cs);
    }
    paintSnd(cs, alertOn());
  }

  /* ── ⑦ 홈 3모드 탭 여백 — 관리자 홈에서 카드 +14px ── */
  function ensureHomeGap() {
    var bar = id('rk866ModeBar');
    var show = !!(bar && bar.classList.contains('is-on') && bar.classList.contains('is-float') && !H.hasAttribute('data-rk67'));
    if (H.classList.contains('rk8681-adminhome') !== show) H.classList.toggle('rk8681-adminhome', show);
  }

  /* ── ⑧ 홈 입력창 우측 [마이크] ── */
  function ensureMic() {
    var wrap = id('typeWrap'); if (!wrap) return;
    var mb = id('rk8681Mic');
    if (!mb) {
      mb = document.createElement('button'); mb.type = 'button'; mb.id = 'rk8681Mic'; mb.className = 'rk8681-mic';
      mb.setAttribute('aria-label', '톡으로 말하기 — 1회 말로 글 쓰기');
      mb.setAttribute('title', '톡으로 말하기');
      mb.innerHTML = '<svg class="rk8681-mic-on" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-mic"></use></svg>'
        + '<svg class="rk8681-mic-stop" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-stop"></use></svg>';
      mb.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        S.micClicks++;
        var src = id('micBtn'); if (src) { try { src.click(); } catch (e1) {} }
        try { window.__rk8681Mic = { at: now(), n: S.micClicks }; } catch (e2) {}
      });
      wrap.appendChild(mb);
    }
    var src = id('micBtn');
    var rec = false;
    try { rec = !!(src && src.classList.contains('rec')); } catch (e3) {}
    try { if (!rec && window.__talk && window.__talk.state) rec = !!window.__talk.state.rec; } catch (e4) {}
    if (mb.classList.contains('is-rec') !== rec) {
      mb.classList.toggle('is-rec', rec);
      mb.setAttribute('aria-label', rec ? '녹음 끝내기' : '톡으로 말하기 — 1회 말로 글 쓰기');
      mb.setAttribute('title', rec ? '녹음 끝내기' : '톡으로 말하기');
    }
  }

  /* ── ⑨ 56번 훅 — 69번 작은 칸(로테이션 탭)을 role=button 으로 (전역 선택자에 잡히게) ── */
  function ensure869() {
    var root = id('rk869Root'); if (!root) return;
    var tiles = qa('.rk869-tile[data-rk869-slot]', root);
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i], slot = Number(t.getAttribute('data-rk869-slot'));
      if (slot > 0 && t.getAttribute('role') !== 'button') {
        t.setAttribute('role', 'button'); t.setAttribute('tabindex', '0'); t.setAttribute('data-rk8681-hook', '1');
        S.tilesDone++;
      }
    }
  }

  function tick() {
    S.ticks++;
    try {
      forceBg();
      if (id('rk67Top')) { ensure67Top(); ensure67Wave(); ensure67Sym(); }
      if (id('rk866Control')) ensureControlSnd();
      if (id('typeWrap')) ensureMic();
      ensureHomeGap();
      if (id('rk869Root')) ensure869();
    } catch (e) { if (S.errors.length < 10) S.errors.push(String(e && e.message || e)); }
  }
  tick();
  try { setInterval(tick, 120); } catch (eT) {}

  window.__rk8681 = {
    ver: V,
    state: function () {
      var top = id('rk67Top'), loc = id('rk67Loc'), snd = id('rk8681Snd'), back = id('rk67Back'), card = id('rk67Card'), body = id('rk67Body');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
      var wave = q('#rk67 .rk867-wave');
      var mic = id('rk8681Mic'), mb = id('rk866ModeBar');
      var overlap = 0, ov = null;
      if (back && card) {
        var sb = id('rk67Submit') || q('#rk866DoneBar');
        if (sb) {
          var a = back.getBoundingClientRect(), c = sb.getBoundingClientRect();
          var ox = Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left));
          var oy = Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top));
          overlap = Math.round(ox * oy); ov = { ox: Math.round(ox), oy: Math.round(oy) };
        }
      }
      return {
        ver: V, ticks: S.ticks, errors: S.errors.slice(0, 5),
        bgfx: H.getAttribute('data-rk860z-bgfx'), bgFxAttr: H.getAttribute('data-rk860z-bgfx'),
        top: R(top), loc: R(loc), locInTop: !!(loc && top && loc.parentNode === top),
        topTitle: !!(top && top.querySelector(':scope > b')),
        live: R(id('rk67LiveRow')), snd: R(snd), sndOn: alertOn(), sndOff: !!(snd && snd.classList.contains('is-off')),
        back: R(back), backPE: back ? getComputedStyle(back).pointerEvents : '', card: R(card), body: R(body),
        wave: R(wave), waveBottomToCard: (wave && card) ? Math.round(wave.getBoundingClientRect().bottom - card.getBoundingClientRect().top) : null,
        overlap: overlap, overlapXY: ov,
        cardScroll: card ? { sh: card.scrollHeight, ch: card.clientHeight } : null,
        bodyScroll: body ? { sh: body.scrollHeight, ch: body.clientHeight, top: body.scrollTop } : null,
        symSvg: qa('#rk67SymGrid button i svg').length, symDone: S.symDone,
        waveRekki: (function () { var im = q('#rk67 .rk867-wave-rekki'); return im ? im.getAttribute('src') : ''; })(),
        oldTopBox: (function () { var b = id('rk866TopBox'); return b ? getComputedStyle(b).display : 'none'; })(),
        oldBubbles: (function () { var b = id('rk67Bubbles'); return b ? getComputedStyle(b).display : 'none'; })(),
        newBubbles: qa('#rk67Card .rk867-bubbles i').length,
        mic: { exists: !!mic, disp: mic ? getComputedStyle(mic).display : 'none', rect: R(mic), rec: !!(mic && mic.classList.contains('is-rec')) },
        rekkiOverlayDisp: (function () { var r = id('rk860vRekki'); return r ? getComputedStyle(r).display : 'none'; })(),
        adminHome: H.classList.contains('rk8681-adminhome'),
        modeBar: R(mb), deckCenter: (function () { var c = q('#pfDeck .tr-pf-card.is-c'); return R(c); })(),
        gapBarToCard: (function () { var c = q('#pfDeck .tr-pf-card.is-c'); if (!mb || !c) return null; var mbr = mb.getBoundingClientRect(); if (mbr.width < 1 || getComputedStyle(mb).display === 'none') return null; return Math.round(c.getBoundingClientRect().top - mbr.bottom); })(),
        tilesRoleBtn: qa('.rk869-tile[data-rk8681-hook="1"]').length,
        sndClicks: S.sndClicks, ctrlSndClicks: S.ctrlSndClicks, micClicks: S.micClicks
      };
    }
  };
})();
