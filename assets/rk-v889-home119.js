/*! rk-v889-home119.js — v889 묶음 (112c + 109 + 119)
   ──────────────────────────────────────────────────────────────────────────────
   · 119 — 홈 7:3 최종 레이아웃 보조
       - 로드뷰 버튼(#rk103Road) → 기존 «레키로드뷰»(__rk872.open) 열기
       - 공지사항 TV 카드 썸네일 → 클린 도로주행 순찰 레키(rk-v889 CSS 와 짝)
       - 홈 캐러셀 [작업중] 대화방(wipchat) · [작업중] 로드뷰(wiproadview) 카드 숨김(13 → 11장)
         ※ 카드 데이터·기능(open 등)·음성·경로는 100% 보존 — 화면 노출만 숨김(PF_HIDDEN_KEYS)
   · 109 — 레키톡 진입 정리
       - 레키톡 버튼으로 톡방에 들어온 직후 자동 focus()(안드로이드 자판 선행) 차단
       - visualViewport 높이/위치를 CSS 변수(--rk889-vvh · --rk889-vvt)로 반영 → 자판 올라와도 흰 화면 0
   검증 API: window.__rk889 = { ver, state(), hideWip(), swapTv(), openRoad() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk889 && window.__rk889.ver === '889') return;

  var VER = '889';
  /* v892 — 실폰에서 공지사항 TV 썸네일이 깨진 이미지(작은 깨진 아이콘)로 뜨던 버그 수정:
     · 1.6MB PNG 대신 같은 그림의 212KB WebP 를 먼저 (CDN 캐시버스트 ?v=892)
     · 실패하면 원본 PNG(?v=892)로 한 번 더, 또 실패하면 깨진 아이콘 대신 깔끔한 폴백 그레이디언트 */
  /* v930 (256번) — «공지사항 TV» 카드: 사장님 지정 «레키 사계절 전천후 60초» 단일 영상 + tv_poster 1장 고정
     (예전 04_cheer_beacon 단편으로 덮던 swapTv 소스 교체를 같은 단일 소스로 묶는다) */
  var TV_ASSET = 'assets/rekki-mascot/tv_poster.webp?v=930';
  var TV_CLIP = 'assets/rekki-mascot/rekki-season-60s-web.mp4?v=930';
  var TV_FALLBACK = 'assets/rekki-mascot/tv_poster.webp?v=915';
  var WIP_KEYS = ['wipchat', 'wiproadview'];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function H() { return document.documentElement; }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }

  var S = {
    enterAt: 0, inputPointerAt: 0, focusBlocked: 0, focusAllowed: 0, bridgeTimer: 0, bridges: 0,
    vv: null, vvKb: 0, vvTicks: 0, kbKeep: 0,
    road: 0, roadFail: 0, roadLast: null,
    tvSwaps: 0, wipHides: 0, wipTries: 0, wipDone: false,
    last: null
  };

  /* ══ ① 109 — 레키톡 진입 시 자동 자판(focus) 차단 ═══════════════════════════
     · 레키톡(#rk103Rekki) / 홈 원형 레키(#rk860vRekki) 를 누르면 enterAt 기록
     · 그 직후 2초 안에 «사용자가 입력칸을 직접 만지지 않은» focusin 은 즉시 blur
     · 사용자가 «메시지 입력»을 직접 탭(pointerdown/touchstart)하면 정상 허용      */
  function markEnter() {
    S.enterAt = now();
    try {
      var ae = document.activeElement;
      if (ae && ae.id === 'textInput' && typeof ae.blur === 'function') ae.blur();
      else if (ae && ae !== document.body && typeof ae.blur === 'function' && ae.tagName === 'TEXTAREA') ae.blur();
    } catch (e0) {}
    /* 구버전 톡방 UI 깜빡임 제거 — 톡방 전환 순간부터 신버전 «레키 ● 온라인» 미니멀 톡방(rk71-min)
       클래스를 먼저 걸어 두고, 868 의 syncActive 가 늦게 따라와도 그 사이를 1200ms 다리 놓는다 */
    bridgeMin();
  }
  function bridgeMin() {
    var h = H();
    if (!h.classList.contains('rk71-min')) h.classList.add('rk71-min');
    if (S.bridgeTimer) return;
    var until = now() + 1200;
    S.bridgeTimer = setInterval(function () {
      if (now() > until) { clearInterval(S.bridgeTimer); S.bridgeTimer = 0; return; }
      try {
        if (!h.classList.contains('rko-hometalk')) return;              /* 톡방 안 열렸으면 그만 */
        var cp = id('chatPane'); if (!cp) return;
        var full = cp.getBoundingClientRect().height >= (window.innerHeight || 0) * 0.85;
        if (!full) return;                                             /* 아직 레이아웃 전환 중 */
        if (!h.classList.contains('rk71-min')) h.classList.add('rk71-min');
      } catch (e0) {}
    }, 40);
  }
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#rk103Rekki') || t.closest('#rk860vRekki')) markEnter();
  }, true);
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#textInput')) S.inputPointerAt = now();
  }, true);
  document.addEventListener('touchstart', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#textInput')) S.inputPointerAt = now();
  }, { capture: true, passive: true });
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || t.id !== 'textInput') return;
    var recentEnter = (now() - S.enterAt) < 2200;
    var userTap = (now() - S.inputPointerAt) < 900;
    if (recentEnter && !userTap) {
      S.focusBlocked++;
      S.last = { what: 'focus-blocked', at: now() };
      try { t.blur(); } catch (e1) {}
      try { window.scrollTo(0, 0); } catch (e2) {}
    } else {
      S.focusAllowed++;
    }
  }, true);

  /* ══ ② 109 — visualViewport 높이 연동(자판 올라와도 흰 화면 0) ═══════════════ */
  function vvApply() {
    try {
      var vv = window.visualViewport;
      if (!vv) return;
      var h = Math.round(vv.height), top = Math.round(vv.offsetTop || 0), ih = window.innerHeight || 0;
      var kb = (ih - h) > 120;
      var el = H();
      if (el.style.getPropertyValue('--rk889-vvh') !== (h + 'px')) el.style.setProperty('--rk889-vvh', h + 'px');
      if (el.style.getPropertyValue('--rk889-vvt') !== (top + 'px')) el.style.setProperty('--rk889-vvt', top + 'px');
      if (el.classList.contains('rk889-kb') !== kb) el.classList.toggle('rk889-kb', kb);
      /* 자판 올라오면서 톡방 높이가 줄면 868 syncActive 가 rk71-min 을 벗길 수 있으므로 다시 붙잡는다 */
      if (kb && el.classList.contains('rko-hometalk') && !el.classList.contains('rk71-min')) {
        el.classList.add('rk71-min'); S.kbKeep++;
      }
      if (kb && S.vvKb !== h) { S.vvKb = h; try { if (window.scrollY) window.scrollTo(0, 0); } catch (eS) {} }
      S.vvTicks++;
      S.vv = { h: h, top: top, kb: kb, ih: ih };
    } catch (e) {}
  }
  if (window.visualViewport) {
    try { window.visualViewport.addEventListener('resize', vvApply); window.visualViewport.addEventListener('scroll', vvApply); } catch (e0) {}
  }
  window.addEventListener('resize', vvApply);
  window.addEventListener('orientationchange', function () { setTimeout(vvApply, 60); });
  vvApply();

  /* ══ ③ 119 — 로드뷰 버튼 → 레키로드뷰 열기 ═══════════════════════════════════ */
  function openRoad() {
    var ok = false;
    try {
      if (window.__rk872 && typeof window.__rk872.open === 'function') { window.__rk872.open(); ok = true; }
    } catch (e0) {}
    if (!ok) {
      try {
        if (window.__rk872 && typeof window.__rk872.ensureWidget === 'function') window.__rk872.ensureWidget();
        if (window.__rk872 && typeof window.__rk872.open === 'function') { window.__rk872.open(); ok = true; }
      } catch (e1) {}
    }
    if (ok) S.road++; else S.roadFail++;
    S.roadLast = { ok: ok, at: now() };
    return ok;
  }
  function bindRoad() {
    var b = id('rk103Road');
    if (!b || b.__rk889b) return;
    b.__rk889b = 1;
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      openRoad();
    });
  }

  /* ══ ④ 119 — 공지사항 TV 카드: 공식 마스코트 레키 썸네일·클립 ══════════════ */
  function swapTv() {
    /* v915 (161번) — 부팅 «지난 영상(옛 파란 트럭) 겹침» 제거:
       · v906 이 되살렸던 옛 60초 트럭 영상(7.5MB) 설정·play() 와
         PF_INDEX['ai'].poster 옛 JPG 덮어쓰기를 삭제한다.
       · 카드 <video> 는 새 마스코트 클립 04_cheer_beacon.mp4(0.88MB),
         <img.tr-pf-poster> 와 <video poster> 는 같은 tv_poster.webp 1장으로 일원화. */
    var card = document.querySelector('#pfDeck .tr-pf-card[data-pf="ai"]');
    if (!card) return false;
    if (card.getAttribute('data-rk906-tvplay') === '1') return false;
    var poster = card.querySelector('.tr-pf-poster');
    if (poster) poster.setAttribute('src', TV_ASSET);
    var bg = card.querySelector('.tr-pf-reelbg');
    if (bg) { try { bg.style.backgroundImage = 'url("' + TV_ASSET + '")'; bg.style.display = 'none'; } catch (e0) {} }
    var reel = card.querySelector('video.tr-pf-reel');
    if (reel) {
      try { reel.setAttribute('poster', TV_ASSET); } catch (eP0) {}
      var srcEl = reel.querySelector('source');
      var curSrc = (srcEl && srcEl.getAttribute('src')) || reel.getAttribute('src') || '';
      if (!curSrc || /rekki-60s-silent/.test(curSrc)) {
        if (srcEl) srcEl.setAttribute('src', TV_CLIP); else reel.setAttribute('src', TV_CLIP);
      }
      try { reel.muted = true; reel.loop = true; reel.playsInline = true; var pr = reel.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (eP) {}
    }
    try {
      var T = window.__talk;
      if (T && T.PF_INDEX && T.PF_INDEX['ai']) {
        T.PF_INDEX['ai'].video = TV_CLIP;
        T.PF_INDEX['ai'].poster = TV_ASSET;
      }
    } catch (e1) {}
    card.setAttribute('data-rk906-tvplay', '1');
    S.tvSwaps++;
    return true;
  }

  /* ══ ⑤ 119 — [작업중] 대화방·로드뷰 카드 숨김 (13 → 11장) ═══════════════════
     · talk-mode 기본 숨김 방식 그대로: PF_HIDDEN_KEYS[key]=1 + PF_VISIBLE_ORDER 에서 제거
     · 점 인디케이터(pfDots) 재구성 + renderPf() → «N / 11»
     · 두 카드 DOM 은 그대로 두어(v-css display:none) 각 모듈의 ensureWidget 재주입 루프를 멈춘다 */
  function wipPresent() {
    var T = window.__talk;
    if (!T || !T.PF_DECK_ORDER || !T.PF_VISIBLE_ORDER || !T.PF_HIDDEN_KEYS) return false;
    var deck = id('pfDeck'); if (!deck) return false;
    var n = 0;
    for (var i = 0; i < WIP_KEYS.length; i++) {
      if (deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEYS[i] + '"]')) n++;
    }
    return n === WIP_KEYS.length;
  }
  function hideWip() {
    if (!wipPresent()) return false;
    var T = window.__talk;
    var ord = T.PF_DECK_ORDER, vis = T.PF_VISIBLE_ORDER, hk = T.PF_HIDDEN_KEYS;
    var changed = false;
    for (var i = 0; i < WIP_KEYS.length; i++) {
      var k = WIP_KEYS[i];
      if (!hk[k]) { hk[k] = 1; changed = true; }
      var j = vis.indexOf(k);
      while (j >= 0) { vis.splice(j, 1); changed = true; j = vis.indexOf(k); }
    }
    if (!changed) { S.wipDone = true; return false; }
    var dots = id('pfDots');
    if (dots) dots.innerHTML = ord.map(function (k) { return '<i' + (hk[k] ? ' class="is-hidden"' : '') + '</i>'; }).join('');
    try {
      var cur = T.state ? T.state.pfIdx : -1;
      if (cur >= 0 && hk[ord[cur]]) {
        var ai = ord.indexOf('ai');
        if (ai >= 0 && typeof T.setPfIdx === 'function') T.setPfIdx(ai); else T.renderPf();
      } else if (typeof T.renderPf === 'function') T.renderPf();
    } catch (e0) {}
    S.wipHides++;
    S.wipDone = true;
    return true;
  }

  function desiredDots() {
    var T = window.__talk; if (!T || !T.PF_DECK_ORDER || !T.PF_HIDDEN_KEYS) return null;
    var ord = T.PF_DECK_ORDER, hk = T.PF_HIDDEN_KEYS;
    return ord.map(function (k) { return !!hk[k]; });
  }
  function dotsOk() {
    var dots = id('pfDots'); if (!dots) return true;
    var want = desiredDots(); if (!want) return true;
    if (dots.children.length !== want.length) return false;
    for (var i = 0; i < want.length; i++) {
      if (dots.children[i].classList.contains('is-hidden') !== want[i]) return false;
    }
    return true;
  }
  function syncDots() {
    var dots = id('pfDots'); if (!dots) return false;
    var want = desiredDots(); if (!want) return false;
    if (dotsOk()) return false;
    dots.innerHTML = want.map(function (h) { return '<i' + (h ? ' class="is-hidden"' : '') + '></i>'; }).join('');
    try { if (window.__talk && typeof window.__talk.renderPf === 'function') window.__talk.renderPf(); } catch (e0) {}
    return true;
  }

  /* ══ ⑥ 시작 ═════════════════════════════════════════════════════════════════
     ※ 871·872·876·878 등 [작업중] 위젯 모듈이 각자의 ensure 루프에서 점을 다시 그리는
       경우가 있어(점에 is-hidden 이 날아감) → 우리 점 국면을 주기적으로 확인해 되돌린다 */
  function tickAll() {
    S.wipTries++;
    try { bindRoad(); } catch (e0) {}
    try { swapTv(); } catch (e1) {}
    try { hideWip(); } catch (e2) {}
    try { syncDots(); } catch (e3) {}
    vvApply();
  }
  function init() {
    bindRoad();
    swapTv();
    hideWip();
    syncDots();
    /* wip 카드는 각 모듈(871·872)이 350ms·1100ms 뒤에 다시 넣는다 → 그 뒤에 확실히 숨김 */
    setTimeout(tickAll, 500);
    setTimeout(tickAll, 1400);
    setTimeout(tickAll, 2600);
    setTimeout(tickAll, 4200);
    setInterval(function () { try { hideWip(); } catch (e3) {} }, 1500);
    setInterval(function () { try { syncDots(); } catch (e4) {} }, 1200);
    setInterval(vvApply, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══ ⑦ 검증 API ═════════════════════════════════════════════════════════════ */
  function rect(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10, Math.round(r.right * 10) / 10, Math.round(r.bottom * 10) / 10];
  }
  window.__rk889 = {
    ver: VER,
    openRoad: openRoad, swapTv: swapTv, hideWip: hideWip, syncDots: syncDots, vvApply: vvApply,
    state: function () {
      var T = window.__talk || {};
      var vh = window.innerHeight || 0;
      var app = id('appPane'), chat = id('chatPane'), inbar = id('inputBar'), bar = id('rk103Bar');
      var talk = id('rk103Talk'), cam = id('rk103Cam'), road = id('rk103Road'), rekki = id('rk103Rekki');
      var badge = id('rk103Badge');
      var ar = app ? app.getBoundingClientRect() : null, cr = chat ? chat.getBoundingClientRect() : null;
      var deck = id('pfDeck');
      var cards = deck ? qa('.tr-pf-card', deck) : [];
      var visCards = cards.filter(function (c) { return !c.classList.contains('is-hidden') && !c.classList.contains('is-far'); });
      var cardC = deck ? deck.querySelector('.tr-pf-card.is-c') : null;
      return {
        ver: VER,
        vh: vh, vw: window.innerWidth,
        app: rect(app), chat: rect(chat), inputBar: rect(inbar), bar: rect(bar),
        ratio: { app: ar ? Math.round((ar.height / vh) * 1000) / 1000 : null, chat: cr ? Math.round((cr.height / vh) * 1000) / 1000 : null },
        btns: { talk: rect(talk), cam: rect(cam), road: rect(road), rekki: rect(rekki), badge: rect(badge),
          badgeObj: badge ? { w: Math.round(badge.getBoundingClientRect().width), h: Math.round(badge.getBoundingClientRect().height) } : null,
          talkLb: rect(talk ? talk.querySelector('.rk103-talk-lb') : null),
          talkSub: rect(talk ? talk.querySelector('.rk103-talk-sub') : null),
          subOverflow: (function () { var s = talk ? talk.querySelector('.rk103-talk-sub') : null; return s ? (s.scrollWidth - s.clientWidth) : null; })(),
          roadSvg: road ? road.querySelectorAll('svg').length : 0,
          emojiText: bar ? /[\uD800-\uDFFF]/.test(bar.textContent || '') : null },
        cards: { total: cards.length, visible: T.PF_VISIBLE_ORDER ? T.PF_VISIBLE_ORDER.length : -1,
          orderLen: T.PF_DECK_ORDER ? T.PF_DECK_ORDER.length : -1,
          hiddenWip: !!(T.PF_HIDDEN_KEYS && T.PF_HIDDEN_KEYS.wipchat && T.PF_HIDDEN_KEYS.wiproadview),
          visHasWip: !!(T.PF_VISIBLE_ORDER && (T.PF_VISIBLE_ORDER.indexOf('wipchat') >= 0 || T.PF_VISIBLE_ORDER.indexOf('wiproadview') >= 0)),
          countText: (id('pfCount') || {}).textContent || '',
          dots: id('pfDots') ? id('pfDots').children.length : 0,
          dotsHidden: id('pfDots') ? qa('i.is-hidden', id('pfDots')).length : 0,
          dotsVisible: id('pfDots') ? qa('i:not(.is-hidden)', id('pfDots')).length : 0,
          center: cardC ? cardC.getAttribute('data-pf') : null, centerRect: rect(cardC),
          under: cards.filter(function (c) { return !c.classList.contains('is-hidden') && !c.classList.contains('is-far'); }).map(function (c) { return c.getAttribute('data-pf'); }) },
        tv: (function () {
          var c = deck ? deck.querySelector('.tr-pf-card[data-pf="ai"]') : null; if (!c) return null;
          var still = c.querySelector('.rk889-reel-still'), vid = c.querySelector('video.tr-pf-reel');
          var poster = c.querySelector('.tr-pf-poster');
          return { swapped: c.getAttribute('data-rk889-tv') === '1', still: !!still, stillSrc: still ? still.getAttribute('src') : '', stillComplete: still ? (still.complete && still.naturalWidth > 0) : false, stillNat: still ? (still.naturalWidth + 'x' + still.naturalHeight) : '', video: !!vid,
            posterSrc: poster ? poster.getAttribute('src') : '', posterNat: poster ? (poster.naturalWidth + 'x' + poster.naturalHeight) : '' };
        })(),
        order: rect(id('rk860zOrderBtn')),
        road: { clicks: S.road, fails: S.roadFail, last: S.roadLast, open: !!(window.__rk872 && window.__rk872.state && window.__rk872.state().open) },
        focus: { enterAt: S.enterAt, blocked: S.focusBlocked, allowed: S.focusAllowed, active: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : null },
        vv: S.vv, vvKb: H().classList.contains('rk889-kb'), vvTicks: S.vvTicks,
        tvSwaps: S.tvSwaps, wipHides: S.wipHides, wipDone: S.wipDone, wipTries: S.wipTries,
        homeFull: H().classList.contains('rko-home-full'), rko: H().getAttribute('data-rko'), chatMin: H().classList.contains('rk71-min')
      };
    }
  };
})();
