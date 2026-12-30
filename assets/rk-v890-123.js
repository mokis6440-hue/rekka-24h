/*! rk-v890-123.js — v890 묶음 (123번 · 124번)
   ──────────────────────────────────────────────────────────────────────────────
   123 — 레키톡 상단 «2안 캘리그래피 서명» 로고 옆 실시간 모드 점등 배지
       · «● 온라인» 바로 옆에 «● 고속모드» / «● 기본모드» (v882 98번 엔진 상태와 연동)
       · 상태 원본: window.__rk882Engine (rk-v871-chat-next.js 가 engineSet 마다 갱신)
                    없으면 localStorage 'rk882_engine_v1' (10분 TTL) — 98번과 같은 규칙
   124 — 공지사항 TV 내부 불량 0:59 영상 흔적이 남지 않게 후처리(포스터·썸네일 문구)
   검증 API: window.__rk890 = { ver, syncMode(), state() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk890 && window.__rk890.ver === '890') return;

  var VER = '890';
  var ENG_KEY = 'rk882_engine_v1', ENG_TTL = 10 * 60 * 1000;
  var CLEAN_TV = 'assets/rekki-notice-tv-v892.webp?v=892';   /* v892 — 1.6MB PNG → 212KB WebP (?v=892 캐시버스트) */
  var S = { builds: 0, paints: 0, basic: 0, fast: 0, last: null, ticks: 0 };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }

  function isBasic() {
    try {
      var e = window.__rk882Engine;
      if (e && e.mode) return e.mode === 'basic';
    } catch (e0) {}
    try {
      var j = JSON.parse(localStorage.getItem(ENG_KEY) || 'null');
      if (j && j.mode === 'basic' && j.at && (now() - j.at) < ENG_TTL) return true;
    } catch (e1) {}
    return false;
  }

  function ensureBadge() {
    var tx = document.querySelector('.rk71-head .rk71-id-tx');
    if (!tx) return null;
    var el = tx.querySelector('.rk71-mode');
    if (!el) {
      el = document.createElement('span');
      el.className = 'rk71-mode';
      el.id = 'rk71Mode';
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<i></i>';
      tx.appendChild(el);
      S.builds++;
    }
    return el;
  }

  function modeTextNode(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3) return n;
    }
    var t = document.createTextNode('');
    el.appendChild(t);
    return t;
  }

  function syncMode() {
    var el = ensureBadge();
    if (!el) return false;
    var basic = isBasic();
    var label = basic ? '기본모드' : '고속모드';
    var tx = modeTextNode(el);
    if (tx.nodeValue !== label) { tx.nodeValue = label; S.paints++; }
    if (el.classList.contains('is-basic') !== basic) el.classList.toggle('is-basic', basic);
    el.setAttribute('data-mode', basic ? 'basic' : 'fast');
    el.setAttribute('title', basic
      ? '기본모드 — 무료 기본 음성으로 응답 중 (고속모드 대기)'
      : '고속모드 — 고속엔진 정상 응답 중');
    var mode = basic ? 'basic' : 'fast';
    if (S.last !== mode) { S.last = mode; if (basic) S.basic++; else S.fast++; }
    return true;
  }

  /* 124 — 혹시 다른 곳에 남은 옛 60초 영상 포스터 참조를 클린 스틸로 바꾼다(안전망)
     v901(58번) — 공지사항 TV 가 공식 마스코트 모션으로 다시 살아 움직이므로
     rk-v901-mascot.js 가 있으면 이 스틸 고정(source 제거·play 스텁)은 건너뛴다 */
  function cleanTvPoster() {
    try {
      if (window.__rk901Tv) return;
      var v = id('reelVideo');
      if (!v) return;
      if (v.getAttribute('poster') !== CLEAN_TV) v.setAttribute('poster', CLEAN_TV);
      var src = v.querySelector('source');
      if (src && src.parentNode) src.parentNode.removeChild(src);
      /* source 없는 스틸 께데기 — play() 가 거절 약속을 만들지 않도록 무동작 스텁(재생 상태는 항상 정지) */
      if (!v.getAttribute('src') && !v.querySelector('source') && !v.__rk890Stub) {
        v.__rk890Stub = 1;
        try { v.play = function () { return Promise.resolve(); }; v.pause = function () {}; } catch (eS) {}
      }
    } catch (e0) {}
  }

  function tick() {
    S.ticks++;
    try { syncMode(); } catch (e0) {}
    try { cleanTvPoster(); } catch (e1) {}
  }
  function init() {
    tick();
    setInterval(tick, 350);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk890 = {
    ver: VER,
    syncMode: syncMode,
    state: function () {
      var el = id('rk71Mode') || document.querySelector('.rk71-head .rk71-mode');
      var tx = document.querySelector('.rk71-head .rk71-id-tx');
      var b = tx ? tx.querySelector('b') : null;
      var onl = tx ? tx.querySelector('span:not(.rk71-mode)') : null;
      var rc = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return {
        ver: VER,
        mode: isBasic() ? 'basic' : 'fast',
        label: el ? el.textContent : '',
        isBasic: el ? el.classList.contains('is-basic') : null,
        badge: rc(el), badgeTitle: el ? el.getAttribute('title') : '',
        logo: rc(b), logoFont: b ? getComputedStyle(b).fontFamily : '',
        logoSize: b ? getComputedStyle(b).fontSize : '',
        logoClip: b ? (getComputedStyle(b).webkitBackgroundClip || getComputedStyle(b).backgroundClip) : '',
        logoBg: b ? getComputedStyle(b).backgroundImage : '',
        logoColor: b ? getComputedStyle(b).color : '',
        fontLoaded: (document.fonts && document.fonts.check ? document.fonts.check('400 31px "RK Rekki Brush"') : null),
        tx: rc(tx), txScrollW: tx ? tx.scrollWidth : 0, txClientW: tx ? tx.clientWidth : 0,
        online: rc(onl), onlineText: onl ? onl.textContent.trim() : '',
        row: tx ? getComputedStyle(tx).flexDirection : '',
        header: rc(document.querySelector('.rk71-head')),
        builds: S.builds, paints: S.paints, basic: S.basic, fast: S.fast, ticks: S.ticks,
        engineGlobal: (function () { try { return window.__rk882Engine ? window.__rk882Engine.mode : null; } catch (e) { return null; } })()
      };
    }
  };
})();
