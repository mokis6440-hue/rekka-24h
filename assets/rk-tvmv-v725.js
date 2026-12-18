/* ══════════════════════════════════════════════════════════════════════════
   v725 — 대문 「레이저 ↔ 1번 메인 모니터」 맞춤

   사장님 지적: 가운데 레키가 "05번 내 차 등록을 레이저로 잡아 열었습니다!"라고 말하고
   레이저도 05 카드에 쏘는데, 맨 위 1번 메인 모니터는 아직 「주변·검색」 지도 그대로라
   말풍선·레이저·모니터가 서로 어긋났다.

   그래서 — 레이저가 메뉴 카드를 잡으면 1번 메인 모니터에도 그 메뉴의 미리보기
   (같은 안내영상 + 메뉴 이름·설명)를 올린다. 모니터가 채널(주변·검색·CCTV·날씨…)로
   넘어가면 이 미리보기는 지운다. 그래서 화면에 보이는 것이 언제나 하나로 맞는다.

   · 영상은 소리 없이(음소거) 돈다 — 「소리는 언제나 하나」 규칙 그대로.
   · 대문(#rk-gate)이 앞에 있고 1번 모니터가 켜져 있을 때만 올린다.
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkTvMv725) return;
  window.__rkTvMv725 = 1;

  var S = { on: 0, k: '', src: '', prevNow: null, endT: 0, HOLD: 11000 };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tvBox() { return $('rk-tv611'); }
  function tvScreen() {
    var tv = tvBox();
    return tv ? tv.querySelector('.rkt-screen') : null;
  }
  function tvOpen() {
    try {
      var st = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : null;
      if (st) return !!st.open;
    } catch (e) {}
    var tv = tvBox();
    return !!(tv && !tv.hidden && tv.classList.contains('on'));
  }
  function gateFront() {
    var g = $('rk-gate');
    if (!g || g.hidden) return false;
    var rkm = $('rkm'); if (rkm && !rkm.hidden) return false;
    var apps = $('rk-apps'); if (apps && !apps.hidden) return false;
    return true;
  }
  function tileOf(k) {
    try {
      return document.querySelector('#gt-pages .gt-ch[data-k="' + k + '"]');
    } catch (e) { return null; }
  }

  function ensure() {
    var sc = tvScreen();
    if (!sc) return null;
    var box = $('rkt-mv');
    if (box && box.parentNode === sc) return box;
    if (box && box.parentNode) box.parentNode.removeChild(box);
    box = document.createElement('div');
    box.id = 'rkt-mv';
    box.className = 'rkt-mv';
    box.hidden = true;
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<video id="rkt-mv-v" playsinline muted loop preload="metadata"></video>'
      + '<span class="rkt-mv-fade" aria-hidden="true"></span>'
      + '<span class="rkt-mv-tag" id="rkt-mv-tag">레이저 조준 · 미리보기</span>'
      + '<span class="rkt-mv-hd"><b id="rkt-mv-t"></b><em id="rkt-mv-s"></em></span>';
    sc.appendChild(box);
    return box;
  }

  function readTile(tile) {
    var out = { ttl: '', sub: '', src: '' };
    if (!tile) return out;
    try {
      var b = tile.querySelector('.gt-ch-tx b'), em = tile.querySelector('.gt-ch-tx em');
      out.ttl = b ? String(b.textContent || '').trim() : '';
      out.sub = em ? String(em.textContent || '').trim() : '';
      var v = tile.querySelector('video.gt-ch-v, video');
      if (v) out.src = String(v.getAttribute('data-vid') || v.getAttribute('src') || '').trim();
    } catch (e) {}
    return out;
  }

  /* 메뉴 미리보기 올리기 — k 는 대문 카드의 data-k (05 내 차 등록 = carreg) */
  function show(k, ttl, sub) {
    if (!k) return off();
    if (!gateFront() || !tvOpen()) return off();
    var tile = tileOf(k);
    if (!tile) return off();
    var box = ensure();
    if (!box) return off();
    var d = readTile(tile);
    var title = ttl || d.ttl, desc = sub || d.sub;
    var tv = tvBox();
    var now = $('rkt-now');
    if (now && !S.on) S.prevNow = now.textContent;
    if (now && title) now.textContent = title;
    if (tv) tv.classList.add('rkt-mv-on');
    var tb = $('rkt-mv-t'), sb = $('rkt-mv-s'), v = $('rkt-mv-v');
    if (tb) tb.textContent = title || '메뉴 미리보기';
    if (sb) { sb.textContent = desc || ''; sb.hidden = !desc; }
    /* v794 — 안내영상 안의 배경 설명 글씨와 «AI 카메라 / 찍으면 바로 분석» 이 겹치지 않게
       아래 큰 제목은 감추고(뒤 CSS) 오른쪽 위 조준 배지에 메뉴 이름만 작게 붙인다 */
    var tg = $('rkt-mv-tag');
    if (tg) tg.textContent = '레이저 조준 · ' + (title || '미리보기');
    if (v && d.src && S.src !== d.src) {
      S.src = d.src;
      try {
        v.setAttribute('src', d.src);
        v.load();
      } catch (e0) {}
    }
    if (v) {
      try { v.muted = true; v.play().catch(function () {}); } catch (e1) {}
    }
    box.hidden = false;
    S.on = 1; S.k = k;
    S.endT = Date.now() + S.HOLD;
    clearTimeout(S.tm);
    S.tm = setTimeout(function () { if (Date.now() >= S.endT - 20) off(); }, S.HOLD + 40);
    return true;
  }

  /* 지우기 — 모니터가 채널로 넘어가거나, 사장님이 손대거나, 시간이 지나면 */
  function off() {
    clearTimeout(S.tm); S.tm = 0;
    var box = $('rkt-mv');
    if (box) box.hidden = true;
    var v = $('rkt-mv-v');
    if (v) { try { v.pause(); } catch (e0) {} }
    var tv = tvBox();
    if (tv) tv.classList.remove('rkt-mv-on');
    var now = $('rkt-now');
    if (now && S.prevNow != null) { try { now.textContent = S.prevNow; } catch (e1) {} }
    S.prevNow = null;
    S.on = 0; S.k = '';
    return true;
  }

  function onByKey() { return S.on ? S.k : ''; }

  window.rkMenuPreview = show;
  window.rkMenuPreviewOff = off;
  window.rkMenuPreviewOn = onByKey;

  /* 사장님이 화면을 만지면 곧바로 미리보기는 물러난다(내가 보는 것이 먼저) */
  ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) {
    try {
      document.addEventListener(ev, function () { if (S.on) off(); }, { capture: true, passive: true });
    } catch (e) {}
  });
  /* 1번 모니터가 닫히거나 대문이 내려가면 함께 정리 */
  try {
    var tv0 = tvBox();
    if (tv0) new MutationObserver(function () {
      if (S.on && (tv0.hidden || !gateFront())) off();
    }).observe(tv0, { attributes: true, attributeFilter: ['hidden', 'class'] });
  } catch (e) {}
})();
