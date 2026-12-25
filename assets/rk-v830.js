/* ══════════════════════════════════════════════════════════════════════════════
   v830 — 2026-12-24 (로컬 미리보기 전용 · 커밋/푸시/실서버 배포 절대 금지)
   ① (rk-v816s.js 패치와 함께) 음성방 실시간 자막 상시 노출
   ② 요금표 위 톡바 최상단 노출 · 뒤로가기 시 메인 대신 직전 음성방 복귀(LIFO)
   ④ 사진 갤러리 뷰어(최대 10장 · 좌우 스와이프 · [✕] · 뒤로가기 1겹)
   ⑤ 바로출동 2열 [👥 지인 연락처] · [📤 공유하기] · 내 위치 전송 시트 좌우 스와이프 전환
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk830) return;
  var V = '830';
  function id(x) { return document.getElementById(x); }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk; } catch (e) { return null; } }
  function view() { try { var t = T(); return (t && t.state && t.state.view) || 'home'; } catch (e) { return 'home'; } }
  function log(ev, d) { try { (window.__rk830Log = window.__rk830Log || []).push({ ev: ev, tag: d || null, at: now() }); if (window.__rk830Log.length > 80) window.__rk830Log.shift(); } catch (e) {} }

  var ST = {
    tick: 0, voiceActive: false, voiceCont: false, fromVoice: false, restoring: false,
    lastView: 'home', forced: 0, reopened: 0, sheetSwipe: 0, voiceViews: []
  };

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 바로출동 — 지도 하단(내비 실행 바로 위) 2열 [👥 지인 연락처] · [📤 공유하기]
     ══════════════════════════════════════════════════════════════════════════ */
  function quickFriend() {
    try {
      if (window.__rk815t && typeof window.__rk815t.openSheet === 'function') window.__rk815t.openSheet('friend');
      log('gonowQuickFriend', {});
      return true;
    } catch (e) { return false; }
  }
  function quickShare() {
    try {
      if (!window.__rk815t || typeof window.__rk815t.openSheet !== 'function') return false;
      window.__rk815t.openSheet('share');
      /* 폰 기본 공유 시트를 쓸 수 있으면 기존 [공유하기] 버튼을 그대로 실행 */
      setTimeout(function () {
        try { if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') { var b = id('dvShareBtn'); if (b) b.click(); } } catch (e0) {}
      }, 90);
      log('gonowQuickShare', {});
      return true;
    } catch (e) { return false; }
  }
  function ensureGonowQuick() {
    var gn = id('goNow'); if (!gn) return null;
    var acts = q('#dvP1 .dv-p1-actions', gn) || q('.dv-p1-actions', gn);
    if (!acts) return null;
    var box = id('rk830GonowQuick');
    if (!box) {
      box = document.createElement('div');
      box.id = 'rk830GonowQuick'; box.className = 'rk830-gq-row';
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', '빠른 연락 · 공유');
      box.innerHTML = '<button type="button" class="rk830-gq" id="rk830GnFriend" aria-label="지인 연락처 — 내 위치를 지인에게 전송"><span class="rk830-gq-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8.2" r="3.1"/><path d="M3.4 19.4c0-3.1 2.5-5.4 5.6-5.4s5.6 2.3 5.6 5.4"/><path d="M16 5.4a3.1 3.1 0 0 1 0 5.6M17.8 14.4c1.9.7 3 2.5 3 5"/></svg></span> 지인 연락처</button>'
        + '<button type="button" class="rk830-gq" id="rk830GnShare" aria-label="공유하기 — 내 위치 공유"><span class="rk830-gq-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14.6V3.4"/><path d="m8 7.2 4-4 4 4"/><path d="M5.2 12.2v6.6a1.4 1.4 0 0 0 1.4 1.4h10.8a1.4 1.4 0 0 0 1.4-1.4v-6.6"/></svg></span> 공유하기</button>';
      var nav = id('dvNavBtn');
      if (nav && nav.parentNode === acts) acts.insertBefore(box, nav);   /* 내비 실행 바로 위 */
      else acts.insertBefore(box, acts.firstChild);
      var bf = id('rk830GnFriend'), bs = id('rk830GnShare');
      if (bf) bf.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); quickFriend(); });
      if (bs) bs.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); quickShare(); });
      log('gonowQuickMount', { at: now() });
    } else if (box.parentNode !== acts) {
      var nav2 = id('dvNavBtn');
      if (nav2 && nav2.parentNode === acts) acts.insertBefore(box, nav2); else acts.insertBefore(box, acts.firstChild);
    }
    return box;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 내 위치 전송 시트 — 좌우 스와이프로 3가지 전송 방법 전환
     ══════════════════════════════════════════════════════════════════════════ */
  var SHEET_SEQ = ['', 'friend', 'rekka', 'share'];
  function sheetSub() { try { return (window.__rk815tSheet && window.__rk815tSheet.sub) || ''; } catch (e) { return ''; } }
  function sheetOpen() { var sh = id('dvSheet'); return !!(sh && !sh.hidden); }
  function sheetSwipe(dir) {
    try {
      if (!sheetOpen()) return false;
      if (!window.__rk815t || typeof window.__rk815t.openSheet !== 'function') return false;
      var cur = sheetSub(); var i = SHEET_SEQ.indexOf(cur); if (i < 0) i = 0;
      var n = Math.max(0, Math.min(SHEET_SEQ.length - 1, i + (dir < 0 ? -1 : 1)));
      if (n === i) return false;
      window.__rk815t.openSheet(SHEET_SEQ[n]);
      ST.sheetSwipe++;
      try { window.__rk830SheetSwipe = { from: cur, to: SHEET_SEQ[n], dir: dir < 0 ? -1 : 1, n: ST.sheetSwipe, at: now() }; } catch (e0) {}
      log('sheetSwipe', { from: cur, to: SHEET_SEQ[n] });
      return true;
    } catch (e) { return false; }
  }
  function bindSheetSwipe() {
    var sh = id('dvSheet'); if (!sh || sh.__rk830sw) return;
    sh.__rk830sw = 1;
    var sx = 0, sy = 0, st = 0, act = false;
    function start(x, y) { sx = x; sy = y; st = now(); act = true; }
    function end(x, y) {
      if (!act) return; act = false;
      var dx = x - sx, dy = y - sy;
      if (now() - st > 900) return;
      if (Math.abs(dx) < 50) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.35) return;
      sheetSwipe(dx < 0 ? 1 : -1);
    }
    sh.addEventListener('touchstart', function (e) {
      try { if (e.target && e.target.closest && e.target.closest('input,textarea,select')) return; } catch (e0) {}
      if (e.touches && e.touches.length === 1) { var t = e.touches[0]; start(t.clientX, t.clientY); }
    }, { passive: true });
    sh.addEventListener('touchend', function (e) {
      var t = e.changedTouches && e.changedTouches[0]; if (t) end(t.clientX, t.clientY);
    }, { passive: true });
    sh.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
        try { if (e.target && e.target.closest && e.target.closest('input,textarea,select')) return; } catch (e1) {}
        start(e.clientX, e.clientY);
      }
    });
    sh.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') end(e.clientX, e.clientY);
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 요금표 등 화면 위에서 뒤로가기 → 메인으로 튕기지 않고 직전 음성방 복귀 (LIFO)
     ══════════════════════════════════════════════════════════════════════════ */
  function stackKeys() { try { return ((T() && T().rkStack) || []).map(function (x) { return x && x.key; }); } catch (e) { return []; } }
  function roomFront() {
    try {
      var r = id('rk816lRoom'); if (!r) return false;
      if (!r.classList.contains('is-on')) return false;
      if (r.classList.contains('is-away') || r.classList.contains('rk824-away') || r.classList.contains('rk825-away')) return false;
      return (r.getAttribute('data-pos') || 'center') === 'center';
    } catch (e) { return false; }
  }
  function restoreVoiceRoom(src) {
    try {
      ST.restoring = true;
      var room = id('rk816lRoom'); if (!room) { ST.restoring = false; return false; }
      room.classList.remove('rk825-away', 'rk824-away', 'is-away');
      if ((room.getAttribute('data-pos') || '') !== 'center') room.setAttribute('data-pos', 'center');
      if (!room.classList.contains('is-on')) {
        try { if (window.__rk816lRoom && typeof window.__rk816lRoom.open === 'function') window.__rk816lRoom.open('button'); } catch (e0) {}
        ST.reopened++;
      }
      /* 음성방이 떠 있으면 톡바·가드가 다시 방을 앞으로 인식하게 */
      try { if (window.__rk825 && typeof window.__rk825.tick === 'function') window.__rk825.tick(); } catch (e1) {}
      var cont = !!ST.voiceCont;
      if (cont) {
        try { var t = T(); if (t && t.setContinuous && t.state && !t.state.continuous) t.setContinuous(true); } catch (e2) {}
      }
      try {
        var kb = id('rk827Talk');
        window.__rk830VoiceReturn = { src: src || 'return', at: now(), cont: cont, view: view(), roomOn: room.classList.contains('is-on'), stack: stackKeys(), talk: kb ? !kb.hidden : null };
      } catch (e3) {}
      log('voiceReturn', { src: src || 'return', cont: cont });
      setTimeout(function () { ST.restoring = false; }, 700);
      return true;
    } catch (e4) { ST.restoring = false; return false; }
  }
  /* 경유 화면(예: route)을 거쳐 popstate 가 중간 화면에 떨어지면 바로 음성방으로 되돌린다 */
  function forceVoiceHome() {
    try {
      var stk = (T() && T().rkStack) || [];
      var idx = -1;
      for (var i = 0; i < stk.length; i++) { if (stk[i] && stk[i].key === 'x:rko-room') idx = i; }
      if (idx >= 0) {
        stk.length = idx + 1;
        try { history.replaceState({ rkTalk: 1, d: stk.length, k: 'x:rko-room' }, '', location.href); } catch (e0) {}
      }
      try { var t = T(); if (t && typeof t.syncHistory === 'function') t.syncHistory(); } catch (e1) {}
      try { var t2 = T(); if (t2 && typeof t2.openView === 'function') t2.openView('home', { raw: '', _rkRestore: true }); } catch (e2) {}
      ST.forced++;
      log('voiceForceHome', { stack: stackKeys() });
      return true;
    } catch (e3) { return false; }
  }
  function onPop() {
    setTimeout(function () {
      try {
        if (ST.voiceActive && ST.fromVoice && view() !== 'home') {
          var vNow = view();
          var stk = (T() && T().rkStack) || [];
          var topK = stk.length ? String(stk[stk.length - 1].key || '') : '';
          /* v836 fix — 지금 화면이 자기 겹('view:화면')을 스택 맨 위에 그대로 두고 있으면
             정상 LIFO(예: 음성방에서 연 서류 화면 안의 시트·미리보기를 닫은 것) → 끌어내리지 않는다.
             스택과 화면이 어긋난 «경유 화면»에 떨어진 popstate 만 음성방으로 정리한다. */
          if (topK !== 'view:' + vNow) forceVoiceHome();
        }
      } catch (e0) {}
    }, 35);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 사진 갤러리 뷰어 (최대 10장 · 좌우 스와이프 · [✕] · 뒤로가기 1겹)
     ══════════════════════════════════════════════════════════════════════════ */
  var GAL = { photos: [], i: 0, title: '', on: false };
  function galEl() {
    var el = id('rk830Gallery');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk830Gallery'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '업장 사진 갤러리');
    el.innerHTML = '<div class="rk830-g-top"><span class="rk830-g-ttl" id="rk830GTitle">업장 사진</span><span class="rk830-g-cnt" id="rk830GCnt">1 / 1</span>'
      + '<button type="button" class="rk830-g-x" id="rk830GX" aria-label="사진 닫기">✕</button></div>'
      + '<img class="rk830-g-img" id="rk830GImg" alt="업장 사진">'
      + '<div class="rk830-g-nav"><button type="button" class="rk830-g-btn" id="rk830GPrev" aria-label="이전 사진">‹</button><button type="button" class="rk830-g-btn" id="rk830GNext" aria-label="다음 사진">›</button></div>';
    document.body.appendChild(el);
    id('rk830GX').addEventListener('click', function (e) { e.preventDefault(); closeGallery(); });
    id('rk830GPrev').addEventListener('click', function (e) { e.preventDefault(); galStep(-1); });
    id('rk830GNext').addEventListener('click', function (e) { e.preventDefault(); galStep(1); });
    el.addEventListener('click', function (e) { if (e.target === el) closeGallery(); });
    var sx = 0, sy = 0, st = 0;
    el.addEventListener('touchstart', function (e) { if (e.touches && e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = now(); } }, { passive: true });
    el.addEventListener('touchend', function (e) {
      var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.3) galStep(dx < 0 ? 1 : -1);
    }, { passive: true });
    try {
      el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' || e.pointerType === 'pen') { sx = e.clientX; sy = e.clientY; st = now(); } });
      el.addEventListener('pointerup', function (e) {
        if (!(e.pointerType === 'mouse' || e.pointerType === 'pen')) return;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.3) galStep(dx < 0 ? 1 : -1);
      });
    } catch (eP) {}
    return el;
  }
  function galRender() {
    try {
      var n = GAL.photos.length; if (!n) return;
      if (GAL.i < 0) GAL.i = 0; if (GAL.i > n - 1) GAL.i = n - 1;
      var img = id('rk830GImg'); if (img) { img.src = GAL.photos[GAL.i]; img.alt = (GAL.title || '업장 사진') + ' ' + (GAL.i + 1); }
      var c = id('rk830GCnt'); if (c) c.textContent = (GAL.i + 1) + ' / ' + n;
      var tt = id('rk830GTitle'); if (tt) tt.textContent = GAL.title || '업장 사진';
      var pv = id('rk830GPrev'), nx = id('rk830GNext');
      if (pv) pv.disabled = (GAL.i <= 0);
      if (nx) nx.disabled = (GAL.i >= n - 1);
      try { window.__rk830Gallery = { on: GAL.on, i: GAL.i, n: n, title: GAL.title }; } catch (e0) {}
    } catch (e1) {}
  }
  function galStep(dir) {
    if (!GAL.on) return false;
    var n = GAL.photos.length; if (!n) return false;
    var ni = Math.max(0, Math.min(n - 1, GAL.i + (dir < 0 ? -1 : 1)));
    if (ni === GAL.i) return false;
    GAL.i = ni; galRender();
    return true;
  }
  function closeGalleryDom() {
    GAL.on = false;
    var el = id('rk830Gallery'); if (el) el.classList.remove('is-on');
    try { window.__rk830Gallery = { on: false, i: GAL.i, n: GAL.photos.length, title: GAL.title }; } catch (e0) {}
    log('galleryClose', {});
  }
  function openGallery(photos, idx, title) {
    try {
      var arr = (photos || []).filter(function (p) { return typeof p === 'string' && /^data:image\//.test(p); }).slice(0, 10);
      if (!arr.length) return false;
      GAL.photos = arr; GAL.i = Math.max(0, Math.min(arr.length - 1, Number(idx) || 0)); GAL.title = String(title || '업장 사진');
      var el = galEl(); GAL.on = true; el.classList.add('is-on'); galRender();
      if (!el.__rk830hist) {
        el.__rk830hist = 1;
        try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rk830-gallery', function () { closeGalleryDom(); }); } catch (eH) {}
      }
      log('galleryOpen', { n: arr.length, i: GAL.i });
      return true;
    } catch (e) { return false; }
  }
  function closeGallery() {
    if (!GAL.on) return false;
    try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rk830-gallery'); } catch (e0) {}
    closeGalleryDom();
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick — 음성방 복귀 추적 · 바로출동 2열 버튼 · 시트 스와이프 바인딩
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    ST.tick++;
    try {
      var v = view();
      var front = roomFront();
      if (v === 'home') {
        if (ST.fromVoice && !ST.restoring) {
          restoreVoiceRoom('back');
          ST.fromVoice = false;
          ST.voiceViews = [];
        }
        if (front) {
          ST.voiceActive = true;
          try { if (T() && T().state && T().state.continuous) ST.voiceCont = true; } catch (e0) {}
        } else if (!ST.restoring && ST.voiceActive && !ST.fromVoice) {
          /* 홈인데 방이 없으면 사용자가 음성방을 닫은 것 → 추적 초기화 */
          ST.voiceActive = false; ST.voiceCont = false;
        }
      } else {
        if (front) ST.voiceActive = true;
        if (ST.voiceActive && v !== ST.lastView) {
          if (ST.voiceViews.indexOf(v) < 0) ST.voiceViews.push(v);
          ST.fromVoice = true;
          try { window.__rk830VoiceView = { view: v, at: now(), stack: stackKeys() }; } catch (e1) {}
        }
      }
      ST.lastView = v;
    } catch (e2) {}
    try { if (id('goNow')) ensureGonowQuick(); } catch (e3) {}
    try { bindSheetSwipe(); } catch (e4) {}
    /* 자막 있음 클래스 보장(배경 위 노출) — rk816s 가 이미 붙이지만 늦게 뜰 때 대비 */
    try {
      var room = id('rk816lRoom');
      if (room && room.classList.contains('is-on') && q('#rk816sSubATx', room) && String(q('#rk816sSubATx', room).textContent || '').trim()) room.classList.add('rk816s-has-sub');
    } catch (e5) {}
  }

  function init() {
    try { window.addEventListener('popstate', onPop); } catch (e0) {}
    try { document.addEventListener('visibilitychange', function () { try { tick(); } catch (e1) {} }); } catch (e2) {}
    setInterval(tick, 120);
    tick();
    log('init', { v: V });
  }

  window.__rk830 = {
    version: V,
    state: function () {
      return {
        voiceActive: ST.voiceActive, voiceCont: ST.voiceCont, fromVoice: ST.fromVoice, restoring: ST.restoring,
        lastView: ST.lastView, forced: ST.forced, reopened: ST.reopened, sheetSwipe: ST.sheetSwipe,
        voiceReturn: window.__rk830VoiceReturn || null, voiceView: window.__rk830VoiceView || null,
        sheet: (function () { try { return window.__rk815tSheet || null; } catch (e) { return null; } })(),
        talk: (function () { var t = id('rk827Talk'); return t ? { hidden: t.hidden, disp: getComputedStyle(t).display, z: getComputedStyle(t).zIndex } : null; })(),
        stack: stackKeys(), view: view()
      };
    },
    sheetSwipe: sheetSwipe, sheetSub: sheetSub,
    openGallery: openGallery, closeGallery: closeGallery, galleryStep: galStep,
    restoreVoice: restoreVoiceRoom, forceVoiceHome: forceVoiceHome,
    quickFriend: quickFriend, quickShare: quickShare
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
