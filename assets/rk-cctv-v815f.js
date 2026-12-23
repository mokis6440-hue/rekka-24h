/* ══════════════════════════════════════════════════════════════════════════════
   rk-cctv-v815f.js — 4+1 CCTV v815f 마감 (2026-12-21)
     ① [이 지역 CCTV 더 보기] 바로 아래 2줄 바:
          윗줄  출발 → 경유 → 도착 · 총 N.N km (약 N분) — 한 줄 쭉(nowrap · 넘치면 말줄임)
          아랫줄 [경로 검색] — 톡 누르면 CCTV 창을 접고 자막·채팅 입력창을 즉시 연다
        · state.route 가 있으면 별도 터치 없이 «기본» 으로 항상 표시(지도에도 노선 선 + 핀)
     ② 지도 상단 [전체·고속도로·국도] 옆 [노선만] 토글 — 다른 포인트 색 + 활성 시 형광 점
     ③ 메인 CCTV 5.5초 무프레임 워치독: 살아 있는 바로 아래 1번 CCTV(room cell 0)로 자동 교체
     ④ [+ 화면 추가] · [+화면] 누름 피드백(눌림 스케일)
   ★ 프론트 전용 · 새 모듈 — rkCctv·rkRoom·rkCmapPaint(rk-cctv-v812/v813 래퍼) 위에 얹기만 한다.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctv815f) return;
  window.__rkCctv815f = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function sheetOn() {
    var sh = $('cctv-sheet'); if (!sh || sh.hidden) return false;
    try { if (getComputedStyle(sh).display === 'none') return false; var r = sh.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (e) { return false; }
  }
  function talkState() { try { return (window.__talk && window.__talk.state) || null; } catch (e) { return null; } }
  function routeNow() { var st = talkState(); return (st && st.route) ? st.route : null; }

  /* ── ① [이 지역 CCTV 더 보기] 바로 아래 경로 1줄 + [경로 검색] ─────────── */
  var BAR_ID = 'rk815fRouteBar';
  function routeText(R) {
    /* v815h — 경로 줄을 [경로 검색]·[전국 관제 실행]과 1줄로 합체: 짧고 분명하게 (넘치면 paintRouteBar 가 단계적으로 더 줄임) */
    if (!R) return '경로 없음 — 출발→도착';
    var o = (R.o && R.o.name) ? R.o.name : '출발';
    var via = (R.via && R.via.name) ? R.via.name : '';
    var d = (R.d && R.d.name) ? R.d.name : '도착';
    var km = (R.km != null && isFinite(Number(R.km))) ? (Math.round(Number(R.km) * 10) / 10) : null;
    var min = (R.min != null && isFinite(Number(R.min))) ? Math.round(Number(R.min)) : null;
    return o + ' → ' + (via ? via + ' → ' : '') + d + (km != null ? ' · ' + km.toFixed(1) + 'km' : '') + (min != null ? ' · ' + min + '분' : '');
  }
  function ensureRouteBar() {
    var box = $('cctv-mapbox'), more = $('cctv-more'), map = $('cctv-map');
    if (!box || !map) return null;
    var bar = $(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID; bar.className = 'rk815f-rb';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '경로 요약 — 출발 경유 도착 거리 · 경로 검색');
      bar.innerHTML = '<div class="rk815f-rb-txt" id="rk815fRbTxt">경로 없음 — 출발→도착</div>'
        + '<div class="rk815f-rb-row">'
        +   '<button type="button" class="rk815f-rb-search" id="rk815fRbSearch" aria-label="경로 검색 — 누르면 채팅 입력창이 열립니다"><i class="rk815f-dot" aria-hidden="true"></i><span>경로 검색</span></button>'
        +   '<span class="rk815f-rb-note" id="rk815fRbNote">노선은 기본 표시 · 주변 1.8km CCTV만</span>'
        + '</div>';
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('#rk815fRbSearch') : null;
        if (!b) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        routeSearchGo();
      });
      try {
        if (more && more.parentNode === box) box.insertBefore(bar, more.nextSibling);
        else box.appendChild(bar);
      } catch (e1) { try { box.appendChild(bar); } catch (e2) {} }
    } else {
      try { if (more && more.parentNode === box && bar.previousElementSibling !== more) box.insertBefore(bar, more.nextSibling); } catch (e1b) {}
    }
    return bar;
  }
  function paintRouteBar() {
    var bar = ensureRouteBar(); if (!bar) return;
    var R = routeNow();
    var tx = $('rk815fRbTxt');
    if (tx) {
      var t = routeText(R);
      if (tx.textContent !== t) tx.textContent = t;
      tx.setAttribute('title', t);
      /* v815h — 1줄 합체로 좁아진 자리: 넘치면 소요시간·공백 순으로 단계적으로 줄여 글자 잘림 0 (전문은 title 에 유지) */
      try {
        if (tx.scrollWidth > tx.clientWidth + 1) {
          var c1 = t.replace(/\s?·\s?\d+분$/, '');
          var c2 = c1.replace(/\s*→\s*/g, '→');
          var c3 = c2.replace(/\s·\s/g, ' ');
          var c4 = c3.replace(/\s?·\s?/g, ' ');
          var cands = [t, c1, c2, c3, c4];
          for (var ci = 1; ci < cands.length; ci++) {
            if (cands[ci] === cands[ci - 1]) continue;
            tx.textContent = cands[ci];
            if (tx.scrollWidth <= tx.clientWidth + 1) break;
          }
          if (tx.scrollWidth > tx.clientWidth + 1) tx.textContent = t;
        }
      } catch (eSh) {}
      tx.classList.toggle('is-on', !!R);
    }
    var bs = $('rk815fRbSearch'); if (bs) bs.classList.toggle('is-on', !!R);
    try { window.__rk815fRouteBar = { shown: !bar.hidden && getComputedStyle(bar).display !== 'none', route: !!R, text: tx ? tx.textContent : '', on: !!R }; } catch (e0) {}
  }
  function routeSearchGo() {
    var focusNow = function () {
      try {
        var inp = document.getElementById('textInput');
        if (!inp) { try { window.__rk815fRouteSearch = { at: Date.now(), found: false }; } catch (e5) {} return; }
        try { inp.scrollIntoView({ block: 'center' }); } catch (e1) {}
        try { inp.focus(); } catch (e2) {}
        try { inp.click(); } catch (e3) {}
        var gkb = document.getElementById('glassKb'), rootEl = document.getElementById('talkRoot');
        try { window.__rk815fRouteSearch = { at: Date.now(), found: true, active: document.activeElement === inp, gkb: !!(gkb && !gkb.hidden) || !!(rootEl && rootEl.classList.contains('gkb-open')), value: inp.value || '' }; } catch (e4) {}
      } catch (e6) {}
    };
    try { if (typeof window.rkCctvClose === 'function') window.rkCctvClose(); } catch (e0) {}
    try { if (window.setToast) window.setToast('경로를 말하거나 입력하세요 — 예: 매송IC에서 천안IC까지'); } catch (eTa) {}
    setTimeout(focusNow, 70);
    setTimeout(focusNow, 280);
  }

  /* ── ② [노선만] 토글 — [전체·고속도로·국도] 옆 · 다른 색 + 활성 시 형광 점 ── */
  var TO_ID = 'rk815fRouteOnly';
  function ensureRouteOnly() {
    var box = $('cctv-roadtabs'); if (!box) return null;
    var b = $(TO_ID);
    if (b && b.parentNode === box) return b;
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = TO_ID; b.className = 'rk815f-ro';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '노선만 — CCTV 핀을 숨기고 경로 노선 선만 보기');
      b.innerHTML = '<i class="rk815f-dot" aria-hidden="true"></i><span class="rt-lb">노선만</span>';
      b.addEventListener('click', function (ev) {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e0) {}
        toggleRouteOnly();
      });
    }
    try { box.appendChild(b); } catch (e1) { return null; }
    return b;
  }
  function toggleRouteOnly() {
    var map = $('cctv-map'); if (!map) return false;
    var R = routeNow();
    if (!R) { try { if (window.setToast) window.setToast('먼저 경로를 검색하면 노선만 보기로 바꿀 수 있어요.'); } catch (e0) {} return false; }
    var next = map.getAttribute('data-routeonly') === '1' ? '0' : '1';
    map.setAttribute('data-routeonly', next);
    try { if (window.rkCmapPaint) window.rkCmapPaint(); } catch (e1) {}
    paintRouteOnly();
    try { if (window.setToast) window.setToast(next === '1' ? '노선만 표시합니다 — CCTV 핀을 숨겼어요.' : '노선 주변 CCTV 핀을 다시 표시합니다.'); } catch (e2) {}
    return true;
  }
  function paintRouteOnly() {
    var map = $('cctv-map'); if (!map) return;
    var on = map.getAttribute('data-routeonly') === '1';
    var b = $(TO_ID);
    if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    try { window.__rk815fRouteOnly = { on: on }; } catch (e0) {}
  }

  /* ── ③ 메인 CCTV 5.5초 무프레임 워치독: 살아 있는 1번 CCTV로 자동 교체 ────── */
  var W = { since: 0, lastT: -1, lastTry: 0, attempts: 0, last: null };
  function idxOf(arr, name) { for (var i = 0; i < (arr || []).length; i++) if (arr[i] && arr[i].name === name) return i; return -1; }
  function mainVid() { return $('cctv-video'); }
  function cctvWatchTick() {
    try {
      if (!sheetOn()) { W.since = 0; W.lastT = -1; return; }
      /* v815n ① — 메인이 4+1 방 칸 영상을 공유(미러) 중이면 워치독이 다른 CCTV로 갈아타지 않는다
         v818b — 칸 준비 대기(waiting) 중에도 갈아타지 않는다 */
      if (window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting)) { W.since = 0; W.lastT = -1; return; }
      var v = mainVid(); if (!v) return;
      var now = Date.now();
      /* v815f — 정지영상(img) 소스는 이미지 로드로 건강 판정 */
      var si = $('cctv-still');
      if (si && si.style.display !== 'none' && si.getAttribute('src')) {
        if (si.complete && si.naturalWidth > 0) { W.since = 0; W.lastT++; return; }
      } else {
        var adv = (v.currentTime > W.lastT + 0.02);
        if (adv) W.lastT = v.currentTime;
        var healthy = !!(v.readyState >= 2 && v.videoWidth > 0 && adv);
        if (healthy) { W.since = 0; return; }
      }
      if (!W.since) W.since = now;
      if (now - W.since < 5600) return;
      if (now - W.lastTry < 6500) return;
      W.lastTry = now;
      var C = window.rkCctv || null; var items = (C && C.items) || [];
      if (!items.length) return;
      var curName = (C.sel && C.sel.name) || '';
      var st = (window.rkRoomState && window.rkRoomState()) || null;
      var pick = -1, via = '';
      if (st && st.cells && st.cells[0] && st.cells[0] !== curName) {
        var i0 = idxOf(items, st.cells[0]); var s0 = st.states && st.states[0];
        if (i0 >= 0 && s0 && (s0.w > 0 || s0.ct > 0 || s0.img)) { pick = i0; via = 'room1'; }
      }
      if (pick < 0 && st && st.cells) {
        for (var k = 1; k < st.cells.length; k++) {
          var sk = st.states && st.states[k];
          if (st.cells[k] && st.cells[k] !== curName && sk && (sk.w > 0 || sk.ct > 0 || sk.img)) { var ik = idxOf(items, st.cells[k]); if (ik >= 0) { pick = ik; via = 'room' + (k + 1); break; } }
        }
      }
      /* v815h ③ — 정상 스트림 우선 교체: 방에서 살아 있는 칸(healthy) → 정지영상(img) → 다음 순서 */
      if (pick < 0) {
        var hm = window.__rkRoomHealthy || {};
        for (var jh = 0; jh < items.length; jh++) if (items[jh] && items[jh].name !== curName && hm[items[jh].name]) { pick = jh; via = 'healthy'; break; }
      }
      if (pick < 0) {
        for (var ji = 0; ji < items.length; ji++) {
          var iti = items[ji];
          if (iti && iti.name !== curName && (iti.kind === 'img' || /\.(jpg|jpeg|png)(\?|$)/i.test(String(iti.stream || '')))) { pick = ji; via = 'img'; break; }
        }
      }
      if (pick < 0) for (var j = 0; j < items.length; j++) if (items[j] && items[j].name !== curName) { pick = j; via = 'next'; break; }
      if (pick < 0) return;
      W.attempts++;
      W.since = now;
      W.last = { at: now, from: curName, to: items[pick].name, via: via, attempts: W.attempts };
      try { if (window.rkCctvBlank) window.rkCctvBlank(false); } catch (e1) {}
      try { if (window.rkCctvState) window.rkCctvState('영상 연결이 늦어 인근 CCTV로 바꾸는 중…'); } catch (e2) {}
      /* 2번 창에 포커스가 가 있으면 rkCctvPlay 가 2번 창으로 재생하므로 잠깐 메인(1번 창)으로 돌린다 */
      var hadFocus2 = false;
      try { hadFocus2 = !!(C && C.duo && typeof window.rkCctvFocusSlot === 'function' && window.rkCctvFocusSlot() === 1); if (hadFocus2) C.focus = 0; } catch (eF2) {}
      try { window.rkCctvPlay(pick); } catch (e3) {}
      try { if (hadFocus2) C.focus = 1; } catch (eF3) {}
      try { if (window.setToast) window.setToast('연결이 늦어 인근 CCTV(' + items[pick].name + ')로 자동 교체했어요'); } catch (e4) {}
      try { window.__rk815fCctvWatch = W.last; } catch (e5) {}
    } catch (eAll) {}
  }

  /* ── ④ [+ 화면 추가] · [+화면] 누름 피드백 ───────────────────────────────── */
  function pressFx(el) {
    if (!el || el.__rk815fPress) return;
    el.__rk815fPress = 1;
    var down = function () { try { el.classList.add('is-pressing'); } catch (e0) {} };
    var up = function () { setTimeout(function () { try { el.classList.remove('is-pressing'); } catch (e1) {} }, 160); };
    el.addEventListener('pointerdown', down, { passive: true });
    el.addEventListener('pointerup', up, { passive: true });
    el.addEventListener('pointercancel', up, { passive: true });
    el.addEventListener('pointerleave', up, { passive: true });
  }
  function btnFxTick() {
    pressFx($('rk814-add')); pressFx($('cnvb-add')); pressFx($('rk815fRbSearch')); pressFx($('rk815fRouteOnly'));
  }

  function tick() {
    try { ensureRouteBar(); paintRouteBar(); } catch (e0) {}
    try { ensureRouteOnly(); paintRouteOnly(); } catch (e1) {}
    try { btnFxTick(); } catch (e2) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
    setInterval(tick, 500);
    setInterval(cctvWatchTick, 900);
  } catch (eInit) {}

  window.__rkCctv815fapi = {
    routeText: function () { return routeText(routeNow()); },
    routeBar: function () { return window.__rk815fRouteBar || null; },
    routeOnly: function () { return window.__rk815fRouteOnly || { on: false }; },
    toggleRouteOnly: toggleRouteOnly,
    routeSearch: routeSearchGo,
    watch: function () { return window.__rk815fCctvWatch || null; },
    watchTick: cctvWatchTick
  };
})();
