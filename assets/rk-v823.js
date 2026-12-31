/*! rk-v823.js — v823 미리보기 (로컬 전용 · 커밋·푸시·배포 없음 · worker.js 무수정 · HEAD 5bd6cb6 유지)
   · rk-v819/rk-v820/rk-v821/rk-v822 무수정 — 덧씌우기 보조 레이어(rk-v823.css 와 함께)
   ① 문서 세트(1 동의서 · 2 계산서[표준요금표 포함]) — «처음엔 모든 메뉴/섹션 기본 접힘(▸) → 제목 누르면 부드럽게 펼침(▾)/접힘»
       · 대상: #r819ConsentCar(rk820-fold 사고 차량·공급자 정보) · .r819-big(피견인차·공급자·견인차) ·
               .r819-acc(견인운임·할증적용·하체작업·구난장비·추가장비사용료·안전조치·동의서 요금 세부)
       · 문서 세트에 들어올 때마다 모든 섹션을 접힘으로 시작(rk820 의 «미입력 자동 펼침» 첫 틱을 덮어씀)
       · «작성된 완료표»(#rk820InvSec) 는 그대로(접지 않음)
   ② 전역 좌우 스와이프 공통 레이어 — 1면이 아닌 모든 화면
       · 1 동의서 ↔ 2 계산서 ↔ ⇄ 견적조회(열기/뒤로)
       · 공지사항 TV 4탭(긴급공지 ↔ 업데이트 ↔ 기상·특보 ↔ 이용안내)
       · 바로출동 4탭(① 위치·전송 ↔ ② 주변 CCTV ↔ ③ 실시간 관제 ↔ ④ 사고대응·보험)
       · 공식채널·제보영상 3종(현장 긴급출동 ↔ 도로·사고 ↔ 표준요금)
       · 멀티 모니터 3장 · 홈 캐러셀 · CCTV 4+1(1↔2-1 목록) · 유리 폴더 탭 = 기존 핸들러 유지(중복 전환 0)
       · 터치 충돌 방지: input[type=range]/슬라이더 · 지도(leaflet) · 캔버스(서명판·필기판) · 가로 스크롤바 시작 터치는 제외
       · 스와이프 판정: dx > 55px && |dx| > |dy| * 1.6 (단일 손가락 · 1.5초 이내)
       · 각 화면에 은은하고 얇은 «‹ 좌우 스와이프 ›» 힌트(.rk823-swhint · pointer-events:none · 버튼/탭/입력 겹침 0)
   ③ 홈 «▦ 전체» 칩 — 전화 캡슐(1599-4984 ● 24시 | 접수 ›) 바로 오른쪽 · 100% 전체화면 전체메뉴 바둑판(#rk823All)
       · 가로 3칸 × 세로 5줄 = 15개 묶음 × 8묶음 = 120개 타일 (앱의 실제 메뉴·기능 전수 · 관리자 전용은 4984 잠금 그대로)
       · 묶음 사이 20px 여백 + 연한 제목/구분선 · 타일 탭 → 실제 화면 열림 + 뒤로가기(LIFO) 복귀
*/
(function () {
  'use strict';
  if (window.__rk823) return;
  var V = '823';
  var HINT_TX = '‹ 좌우 스와이프 ›';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function view() { try { var t = T(); return (t && t.state && t.state.view) || ''; } catch (e) { return ''; } }
  function log(k, v) { try { window['__rk823' + k] = v; } catch (e) {} }
  function vis(el) {
    if (!el) return false;
    try {
      if (el.hidden) return false;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      var r = el.getBoundingClientRect();
      return r.width > 2 && r.height > 2;
    } catch (e) { return false; }
  }

  /* ══ 뒤로가기 LIFO 스택 (rk-v819.js 와 같은 형식 · qtalk.rkStack 공용) ═══════ */
  function stackPush(key, closeFn) {
    var t = T(); if (!t || !t.rkStack) return -1;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    return st.length - 1;
  }
  function stackRemove(key) {
    var t = T(); if (!t || !t.rkStack) return false;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 문서 세트 — 처음엔 모든 메뉴/섹션 기본 접힘
     ══════════════════════════════════════════════════════════════════════════ */
  var FOLD_SEL = '#rk819Host .rk820-fold, #rk819Host .r819-acc, #rk819Host .r819-big';
  var D = { on: false, enterAt: 0, userAt: 0, passes: [], lastCount: 0 };

  function docsetOn() { try { return view() === 'docset'; } catch (e) { return false; } }
  function foldEls() { return qa(FOLD_SEL); }
  function syncFoldAria() {
    var els = foldEls();
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; var open = el.classList.contains('open');
      var h = el.querySelector('.rk820-fold-h, .acc-h, .bh');
      if (h && h.setAttribute) h.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  }
  function collapseDocset(pass) {
    var host = id('rk819Host'); if (!host) return 0;
    var els = foldEls(); var n = 0;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.__rk823Touched) continue;     /* 사용자가 이미 연/닫은 섹션은 건드리지 않는다 */
      if (el.classList.contains('open')) { el.classList.remove('open'); n++; }
    }
    syncFoldAria();
    D.lastCount = els.length;
    return n;
  }
  function scheduleDocsetCollapse() {
    for (var i = 0; i < D.passes.length; i++) { try { clearTimeout(D.passes[i]); } catch (e0) {} }
    D.passes = [];
    [0, 90, 200, 360, 560, 820, 1200].forEach(function (ms) {
      D.passes.push(setTimeout(function () {
        if (!docsetOn()) return;
        if (D.userAt && (now() - D.userAt) < 2500) return;   /* 진입 직후 사용자가 먼저 눌렀으면 그 상태 존중 */
        collapseDocset(ms);
      }, ms));
    });
  }
  function resetFoldTouched() {
    var els = foldEls();
    for (var i = 0; i < els.length; i++) { try { delete els[i].__rk823Touched; } catch (e0) { els[i].__rk823Touched = false; } }
  }
  function docsetTexts() {
    try {
      var sp = q('#rk820FeeHead small');
      if (sp && sp.textContent !== '처음엔 접힘 · 제목 누르면 펼치기') sp.textContent = '처음엔 접힘 · 제목 누르면 펼치기';
      var inv = q('#r819Sc0 .r819-invnote');
      if (inv && inv.textContent.indexOf('처음엔 접힘') < 0) inv.textContent = '제목을 누르면 펼쳐져요. 총 금액은 자동으로 다시 계산돼요.';
    } catch (e0) {}
  }

  /* 접힘/펼침 클릭 — 사용자 탭 표시 + amber(추가장비사용료) 직접 토글 */
  function onFoldClickCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    var h = t.closest('#rk819Host .rk820-fold > .rk820-fold-h, #rk819Host .r819-acc > .acc-h, #rk819Host .r819-big > .bh');
    if (!h) return;
    var fold = h.closest('.rk820-fold, .r819-acc, .r819-big');
    if (!fold) return;
    D.userAt = now();
    try { fold.__rk823Touched = true; } catch (e0) {}
    if (fold.classList.contains('amber')) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (e1) {}
      fold.classList.toggle('open');
      var cs = fold.querySelector('.cv');
      if (cs) cs.textContent = fold.classList.contains('open') ? '▾' : '▸';
      syncFoldAria();
      log('FoldTap', { key: 'amber', open: fold.classList.contains('open'), at: now() });
      return;
    }
    /* rk820(document capture 선등록)·rk819(bubble) 가 실제 토글 → 다음 틱에 aria 맞춤 */
    setTimeout(syncFoldAria, 0);
    setTimeout(syncFoldAria, 60);
    var key = fold.getAttribute('data-rk820fold') || fold.getAttribute('data-r819big') || fold.getAttribute('data-r819acc') || '';
    setTimeout(function () {
      log('FoldTap', { key: key, open: fold.classList.contains('open'), at: now() });
    }, 20);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 전역 좌우 스와이프 공통 레이어
     ══════════════════════════════════════════════════════════════════════════ */
  var SW = { on: false, x: 0, y: 0, t: 0, def: null, snap: null, blockGn: false, gnCancelled: false };

  function excluded(tg) {
    if (!tg || !tg.closest) return true;
    try {
      if (tg.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], canvas, video, audio')) return true;
      if (tg.closest('[type="range"]')) return true;
      if (tg.closest('[role="slider"], .tr-vol-track, .tr-mb-gauge, #volPop, #musicBar, .ds-kmbar, .ds-zoom, #dsZoomBar, .r819-kmrow')) return true;
      if (tg.closest('.leaflet-container, .leaflet-pane, .leaflet-map-pane, #gnMap, .gn-map, #dvTrack, #dvTrackMap, #dvRadarWrap, #routeMap, .tr-route-map, .tr-mm-map, #dvMap, #cctv-map, #cctv-map2')) return true;
      if (tg.closest('#cnSignWrap, #cnSign, .r819-signrow, #dsSigModal, #dsSigPad, #rk819Pick, #rk819Print, #dsSheet, #dsPrev, #dsFull, .ds-zoomin, .ds-zoomed, #rk819Pad, #r819Pad, #rk818cPad, #rk818cCanvas')) return true;
      if (tg.closest('[data-rk823-noswipe]')) return true;
      if (tg.closest('.rk820-cctvfull, .rk820-cfv-stage')) return true;
    } catch (e0) { return true; }
    return false;
  }
  function inHScroll(tg, stopEl) {
    var el = tg;
    while (el && el.nodeType === 1 && el !== document.body && el !== stopEl) {
      try {
        var cs = getComputedStyle(el);
        if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
      } catch (e0) {}
      el = el.parentElement;
    }
    return false;
  }

  var SCREENS = {
    lookup: {
      id: 'lookup', rootSel: '#rk819Lookup',
      snap: function () { var det = id('r819LkDetail'); return { detail: !!(det && det.classList.contains('on')) }; },
      go: function (dir) {
        /* 오른쪽으로 밀기 = 뒤로(상세 → 목록 → 계산서) */
        if (dir < 0) {
          var det = id('r819LkDetail');
          if (det && det.classList.contains('on')) { var b = id('r819LkBack'); if (b) b.click(); log('Swipe', { scr: 'lookup', act: 'detail->list', dir: dir, at: now() }); }
          else { var c = id('r819LkClose'); if (c) c.click(); log('Swipe', { scr: 'lookup', act: 'close', dir: dir, at: now() }); }
        }
      }
    },
    docset: {
      id: 'docset', rootSel: '#rk819Host',
      snap: function () { var st = window.__rk819 && window.__rk819.state ? window.__rk819.state() : null; return { page: st ? (Number(st.page) || 0) : 0 }; },
      go: function (dir) {
        if (!docsetOn()) return;
        if (id('dsFull') && !id('dsFull').hidden) return;      /* 전면 개방 화면은 자체 화살표/스와이프 유지 */
        if (id('dsPrev') && !id('dsPrev').hidden) return;
        if (id('dsSheet') && !id('dsSheet').hidden) return;
        if (id('rk819Pick') && !id('rk819Pick').hidden) return;
        if (id('rk819Print') && !id('rk819Print').hidden) return;
        if (id('dsSigModal') && !id('dsSigModal').hidden) return;
        var st = window.__rk819 && window.__rk819.state ? window.__rk819.state() : null;
        var page = st ? (Number(st.page) || 0) : 0;
        var t = T();
        if (dir > 0) {
          if (page === 0) { if (t && t.dsSetPage) t.dsSetPage(1); log('Swipe', { scr: 'docset', from: 0, to: 1, at: now() }); }
          else { var b = id('rk819LookupBtn'); if (b) b.click(); log('Swipe', { scr: 'docset', from: page, to: 'lookup', at: now() }); }
        } else {
          if (page === 1) { if (t && t.dsSetPage) t.dsSetPage(0); log('Swipe', { scr: 'docset', from: 1, to: 0, at: now() }); }
        }
      }
    },
    reel: {
      id: 'reel', rootSel: '.tr-view-reel',
      snap: function () { var on = q('#tvTabs .tv-tab.on'); return { tab: on ? on.getAttribute('data-tvt') : 'urgent' }; },
      go: function (dir, snap) {
        var TABS = ['urgent', 'updates', 'weather', 'guide'];
        var on = q('#tvTabs .tv-tab.on');
        var cur = on ? on.getAttribute('data-tvt') : 'urgent';
        if (snap && snap.tab && cur !== snap.tab) return;      /* rk-v816q 자체 스와이프가 먼저 넘겼으면 중복 금지 */
        var i = TABS.indexOf(cur); if (i < 0) i = 0;
        var n = (i + dir + TABS.length) % TABS.length;
        var b = q('#tvTabs .tv-tab[data-tvt="' + TABS[n] + '"]');
        if (b) b.click();
        log('Swipe', { scr: 'reel', from: cur, to: TABS[n], at: now() });
      }
    },
    gonow: {
      id: 'gonow', rootSel: '#goNow',
      snap: function () { var g = id('goNow'); return { step: Number(g && g.getAttribute('data-dvstep')) || 1 }; },
      go: function (dir, snap) {
        /* v860r — 바로출동 탭 전환은 상단 ①②③④ 버튼·양쪽 ‹ › 화살표로만 (스와이프 탭 튐 0) */
        if (!window.__rk860rSwipeOn) return;
        var g = id('goNow'); if (!g) return;
        if (!(window.__goNow && window.__goNow.open) && g.hidden) return;
        if (id('dvSheet') && !id('dvSheet').hidden) return;
        if (id('dvNav') && !id('dvNav').hidden) return;
        var step = Number(g.getAttribute('data-dvstep')) || 1;
        if (snap && snap.step && step !== snap.step) return;   /* rk-dispatch 자체 스와이프가 먼저 넘겼으면 중복 금지 */
        var max = id('dvP4') ? 4 : (id('dvP3') ? 3 : 2);
        var n = Math.max(1, Math.min(max, step + dir));
        if (n === step) return;
        try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(n); } catch (e0) {}
        log('Swipe', { scr: 'gonow', from: step, to: n, at: now() });
      }
    },
    offsheet: {
      id: 'offsheet', rootSel: '#rkOffSheet .tr-off-card',
      snap: function () { var on = q('#rkOffSheet .tr-off-v.on'); return { vid: on ? on.getAttribute('data-ov') : '' }; },
      go: function (dir) {
        var btns = qa('#rkOffSheet .tr-off-v'); if (btns.length < 2) return;
        var i = 0; for (var k = 0; k < btns.length; k++) if (btns[k].classList.contains('on')) { i = k; break; }
        var n = (i + dir + btns.length) % btns.length;
        btns[n].click();
        log('Swipe', { scr: 'offsheet', to: btns[n].getAttribute('data-ov'), at: now() });
      }
    }
  };

  function activeScreen() {
    var t = T(); if (!t || !t.state) return null;
    var v = t.state.view;
    /* 맨 위 오버레이부터 */
    if (vis(id('rk819Lookup'))) return SCREENS.lookup;
    if (id('goNow') && vis(id('goNow')) && ((window.__goNow && window.__goNow.open) || !id('goNow').hidden)) return SCREENS.gonow;
    if (vis(id('rkOffSheet'))) return SCREENS.offsheet;
    if (v === 'docset') return SCREENS.docset;
    if (v === 'reel') return SCREENS.reel;
    return null;   /* 멀티·홈 캐러셀·CCTV 4+1·유리 폴더 = 기존 자체 스와이프 유지 */
  }

  function onTouchStart(e) {
    SW.on = false; SW.blockGn = false; SW.gnCancelled = false;
    try {
      if (!e.touches || e.touches.length !== 1) return;
      var tg = e.target;
      /* 바로출동(rk-dispatch 자체 스와이프) — 지도·캔버스·슬라이더·가로스크롤에서 시작한 터치는
         rk-dispatch 핸들러도 반응하지 않게 «그 상태만» 조용히 비운다(실제 터치는 그대로 통과 → 지도 드래그 정상) */
      try {
        var gn = id('goNow');
        if (gn && vis(gn) && (window.__goNow && window.__goNow.open)) {
          if (excluded(tg) || inHScroll(tg, gn)) SW.blockGn = true;
        }
      } catch (eG0) {}
      if (excluded(tg)) return;
      var def = activeScreen(); if (!def) return;
      var root = q(def.rootSel); if (!root) return;
      if (inHScroll(tg, root)) return;
      SW.x = e.touches[0].clientX; SW.y = e.touches[0].clientY; SW.t = now();
      SW.def = def; SW.snap = def.snap(); SW.on = true;
    } catch (e0) {}
  }
  /* capture(window) — touchmove 첫 순서(rk-dispatch gnRoot capture 보다 먼저)에서 제외 제스처의 rk-dispatch 상태만 비움 */
  function onTouchMoveCapture(e) {
    if (!SW.blockGn || SW.gnCancelled) return;
    SW.gnCancelled = true;
    try {
      var gn = id('goNow');
      if (gn) gn.dispatchEvent(new Event('touchcancel'));
      log('MapBlock', { at: now() });
    } catch (e0) {}
  }
  function onTouchEnd(e) {
    if (!SW.on) return; SW.on = false;
    try {
      var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
      var dx = tt.clientX - SW.x, dy = tt.clientY - SW.y;
      if (Math.abs(dx) <= 55) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.6) return;      /* 세로 스크롤 우세 → 통과 */
      if (now() - SW.t > 1500) return;
      var def = SW.def; if (!def) return;
      var cur = activeScreen();
      if (!cur || cur.id !== def.id) return;               /* 그새 다른 화면으로 바뀌었으면 무시 */
      def.go(dx < 0 ? 1 : -1, SW.snap);
      log('LastSwipe', { scr: def.id, dx: Math.round(dx), dy: Math.round(dy), at: now() });
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ②-b «‹ 좌우 스와이프 ›» 힌트 (화면별 컨테이너 안 · pointer-events:none)
     ══════════════════════════════════════════════════════════════════════════ */
  function mkHint(hid) {
    var el = id(hid);
    if (!el) {
      el = document.createElement('div');
      el.id = hid; el.className = 'rk823-swhint';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = HINT_TX;
    }
    if (el.textContent !== HINT_TX) el.textContent = HINT_TX;
    return el;
  }
  function ensureHint(hid, host, afterSel) {
    if (!host) return null;
    var el = mkHint(hid);
    if (el.parentNode === host) return el;
    if (afterSel) { var ref = q(afterSel, host); if (ref && ref.nextSibling) { host.insertBefore(el, ref.nextSibling); return el; } }
    host.appendChild(el);
    return el;
  }
  function ensureStrip(sid, hid, container, beforeEl) {
    if (!container || !beforeEl) return null;
    var strip = id(sid);
    if (!strip) {
      strip = document.createElement('div');
      strip.id = sid; strip.className = 'rk823-swrow';
      strip.setAttribute('data-rk823-hint', '1');
    }
    var h = mkHint(hid);
    if (h.parentNode !== strip) strip.appendChild(h);
    if (strip.parentNode !== container) container.insertBefore(strip, beforeEl);
    else if (strip.nextSibling !== beforeEl) container.insertBefore(strip, beforeEl);
    return strip;
  }
  function ensureHints() {
    try {
      /* 문서 세트 — 탭 줄 바로 아래 전용 20px 띠(내용 가림 0) */
      var dw = q('.ds-wrap'), top = id('rk819Top'), host = id('rk819Host');
      if (dw && top && host && host.parentNode === dw) ensureStrip('rk823StripDocset', 'rk823HintDocset', dw, host);
      /* 견적조회 — 헤더 바로 아래 전용 띠 */
      var lk = id('rk819Lookup');
      if (lk) { var lkBody = q('.lk-body', lk); if (lkBody) ensureStrip('rk823StripLookup', 'rk823HintLookup', lk, lkBody); }
      /* 공지사항 TV — 영상과 4탭 사이 전용 20px 띠(패널이 길어져도 항상 보임 · 겹침 0) */
      var rv = q('.tr-view-reel');
      if (rv) {
        var tvT = id('tvTabs');
        if (tvT && tvT.parentNode === rv) ensureStrip('rk823StripReel', 'rk823HintReel', rv, tvT);
        else ensureHint('rk823HintReel', rv, null);
      }
      /* 바로출동 — 4탭 바 아래 중앙 */
      var gn = id('goNow');
      if (gn) ensureHint('rk823HintGonow', gn, null);
      /* 공식채널·제보영상 — 헤더 바로 아래 전용 줄(카드 흐름 · 버튼·입력칸·스크롤 겹침 0 · 모든 규격에서 항상 보임) */
      var oc = q('#rkOffSheet .tr-off-card');
      if (oc) {
        var hoff = mkHint('rk823HintOff');
        var hd = oc.firstElementChild;
        if (hoff.parentNode !== oc) oc.insertBefore(hoff, hd ? hd.nextSibling : oc.firstChild);
      }
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 홈 «▦ 전체» 칩 + 100% 전체화면 «전체메뉴 바둑판»
     ══════════════════════════════════════════════════════════════════════════ */
  function runGlass(lb) { var t = T(); if (t && typeof t.runGlassItem === 'function') return t.runGlassItem(lb); return false; }
  /* v824 — 관리자 인증(4984)된 기기에서만 «8 🔒 관리자 전용» 묶음을 렌더링한다.
     · 기준: state.adminUnlocked(이 세션 잠금 해제) 또는 localStorage rk_admin_key_v1='4984' 또는 기기 토큰 rk_admin_device_v1
     · 비관리자 기기에서는 8번 묶음(15타일 + 제목 + «4984 잠금» 문구)을 아예 만들지 않는다(1~7묶음만 노출) */
  function isAdmin() {
    try { if (T() && T().state && T().state.adminUnlocked) return true; } catch (e0) {}
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') return true; } catch (e1) {}
    try { var dt = localStorage.getItem('rk_admin_device_v1'); if (dt && String(dt).length >= 8) return true; } catch (e2) {}
    return false;
  }
  function admGroups() {
    var adm = isAdmin(), out = [];
    for (var g = 0; g < GROUPS.length; g++) { if (GROUPS[g].adm && !adm) continue; out.push({ gi: g, grp: GROUPS[g] }); }
    return out;
  }

  function multiPage(n) {
    var t = T(); if (!t || !t.runHomeSet) return;
    if (n > 1) n = 1;   /* v922 169 — 옛 «바로출동 지도(2/3)» 페이지 삭제 → 멀티는 CCTV 4칸(0)·6분할(1) 2장 */
    t.runHomeSet('dispatch');
    var apply = function () {
      try { var rc = window.__rk817c; if (view() === 'multi' && rc && typeof rc.multiApply === 'function' && rc.multiPage() !== n) rc.multiApply(n); } catch (e0) {}
    };
    setTimeout(apply, 450); setTimeout(apply, 800); setTimeout(apply, 1200); setTimeout(apply, 1700);
  }
  function cctvPage(n) {
    var t = T(); if (!t || !t.openGenuineCctv) return;
    t.openGenuineCctv('');
    var k = 0;
    var iv = setInterval(function () {
      k++;
      try {
        if (typeof window.rkCctvPage === 'function' && typeof window.rkCctvPageNow === 'function') {
          if (window.rkCctvPageNow() !== n) window.rkCctvPage(n);
          else if (k > 3) clearInterval(iv);
        }
      } catch (e0) {}
      if (k > 24) clearInterval(iv);
    }, 250);
  }
  function openReel() { var t = T(); if (t && t.openReelAd) t.openReelAd(); }
  function openCctvView() { var t = T(); if (!t) return; try { t.openViewFrom('cctv', 'right'); } catch (e0) {} try { t.openGenuineCctv(''); } catch (e1) {} }
  function openYtSplit() {
    var t = T(); if (!t) return;
    try { t.openViewFrom('youtube', 'right'); } catch (e0) {}
    setTimeout(function () { try { t.ytSplitSet(true); } catch (e1) {} }, 350);
  }
  function openReksaReceipt() {
    var t = T(); if (!t) return;
    try { t.openGoNow({}); } catch (e0) {}
    setTimeout(function () { try { if (window.__rk815t && window.__rk815t.openSheet) window.__rk815t.openSheet('rekka'); } catch (e1) {} }, 500);
  }
  function openSecretRoom() { try { if (window.__rk817a && window.__rk817a.openEntry) window.__rk817a.openEntry(); } catch (e0) {} }
  function openHandPad() { try { if (window.__rk818c && window.__rk818c.open) window.__rk818c.open(); } catch (e0) {} }
  function openBizSheet() { try { if (window.__rk817c && window.__rk817c.openBiz) window.__rk817c.openBiz(); } catch (e0) {} }
  function openQuote() { var t = T(); if (t && typeof t.openQuoteLookup === 'function') { try { t.openQuoteLookup({}); return; } catch (e0) {} } try { window.__rk819 && window.__rk819.openLookup && window.__rk819.openLookup({}); } catch (e1) {} }
  function openReport() { try { if (typeof window.rkReportOpen === 'function') window.rkReportOpen('video'); } catch (e0) {} }
  function openTr() { try { if (typeof window.rk816pTrOpen === 'function') { window.rk816pTrOpen(); return; } } catch (e0) {} var t = T(); if (t && t.runGlassItem) t.runGlassItem('5개국어 통역'); }
  function openDocSet(page) { var t = T(); if (t && t.openDocSet) t.openDocSet(page); }
  function openSimple() { var t = T(); if (t && t.openSimpleFee) t.openSimpleFee(); }
  function openOnelink(kind) { var t = T(); if (t && t.openOnelink) t.openOnelink(kind); }
  function openGlassFolder(n) { var t = T(); if (t && t.openGlassPanel) t.openGlassPanel(n, true); }
  function openAdminFolder() { var t = T(); if (t && t.openAllMenu) t.openAllMenu('admin'); }
  function openAllMenuPanel() { var t = T(); if (t && t.openAllMenu) t.openAllMenu(); }
  function openSignupInfo() { var t = T(); if (t && t.signupOpen) t.signupOpen('', { info: true }); }
  function openSignupNew() { var t = T(); if (t && t.signupOpen) t.signupOpen(''); }
  function openCam() { var t = T(); if (t && t.openTalkCam) t.openTalkCam(); }
  function openStudio() { try { if (window.__rkV920 && typeof window.__rkV920.open === 'function') window.__rkV920.open('video'); } catch (e0) {} }   /* v920 128·129 — 앱 안 통합 제작소 */
  function openPresets() { try { if (window.__rkV923 && typeof window.__rkV923.open === 'function') window.__rkV923.open(); } catch (e0) {} }   /* v923 178·180·181 — 전 업종 공통 뼈대·10개 업종 프리셋 */
  function openApprovals() { try { if (window.__rkV924 && typeof window.__rkV924.openApprovals === 'function') window.__rkV924.openApprovals(); } catch (e0) {} }   /* v924 203번 — 📬 결재함 한 방 승인 */
  function openDocsScan() { var t = T(); if (t && t.openTalkBundle) t.openTalkBundle('docscan'); }
  function openGuide() { var t = T(); if (t && t.openGuide) t.openGuide(); }
  function openFeedback() { var t = T(); if (t && t.openFeedback) t.openFeedback(); }
  function openGoNow() { try { if (window.__rk867 && typeof window.__rk867.openWip === 'function' && window.__rk867.openWip()) return; } catch (eW) {} var t = T(); if (t && t.openGoNow) t.openGoNow({}); }   /* v922 169 — 현행 출동접수 3:7 */
  function openHome() { var t = T(); if (t && t.openView) t.openView('home', { raw: '' }); }
  function openOffSheet() { var t = T(); if (t && t.openOffSheet) t.openOffSheet('video'); }
  function openPhotoFolders() { var t = T(); if (t && t.openPhotoFolders) t.openPhotoFolders(); }
  function openMultiSet() { var t = T(); if (t && t.runHomeSet) t.runHomeSet('dispatch'); }
  function openDocsSet() { var t = T(); if (t && t.runHomeSet) t.runHomeSet('docs'); }
  function openRestSet() { var t = T(); if (t && t.runHomeSet) t.runHomeSet('rest'); }

  /* 타일 정의: { ic: 이모지, lb: 라벨, glass: runGlassItem 라벨 } 또는 { ic, lb, run: fn } 또는 { ic, lb, adm: 관리자 라벨 } */
  var GROUPS = [
    { title: '홈 11장 카드 · 유리 폴더', items: [
      { rk920: 1, ic: '🎨', lb: '통합 제작소', sub: '영상·아바타·이미지·문서', run: openStudio },   /* v920 128·129 — 앱 안 통합 제작소 */
      { rk923: 1, ic: '🏬', lb: '내 가게 앱 만들기', sub: '전 업종 10개 프리셋', run: openPresets },   /* v923 178·180·181 — 전 업종 공통 뼈대·10개 업종 프리셋 */
      { rk924: 1, ic: '📬', lb: '결재함', sub: '한 방 승인', run: openApprovals },   /* v924 203번 — AI 초안 결재함 한 방 승인 */
      { ic: '🏷️', lb: '가입하기', run: openSignupInfo },
      { ic: '📺', lb: '공지사항 TV', run: openReel },
      { ic: '🚨', lb: '바로출동요청', sub: '원터치', run: openGoNow },   /* v922 169 — 현행 출동접수 3:7 바로 열기 */
      { ic: '📷', lb: '만능 카메라', run: openCam },
      { ic: '🧾', lb: '견인요금계산기', sub: '1 동의서·2 계산서', run: openDocsSet },
      { ic: '▶️', lb: '유튜브공식채널', sub: '공식채널·제보영상', run: openRestSet },
      { ic: '🛣️', lb: '고속도로·국도 CCTV', run: openCctvView },
      { ic: '🔎', lb: '자동인식 카메라', run: openDocsScan },
      { ic: '📘', lb: '사용설명서', run: openGuide },
      { ic: '💬', lb: '피드백·개선 문의', run: openFeedback },
      { ic: '🌐', lb: '외국인 대화', run: openTr },
      { ic: '🗂️', lb: '출동·CCTV 폴더', run: function () { openGlassFolder(0); } },
      { ic: '🧰', lb: '만능·서류 폴더', run: function () { openGlassFolder(1); } },
      { ic: '📡', lb: '방송·정보 폴더', run: function () { openGlassFolder(2); } },
      { ic: '🏡', lb: '생활·내차 폴더', run: function () { openGlassFolder(3); } }
    ] },
    { title: '바로출동 · 관제 · CCTV', items: [
      { ic: '🚨', lb: '바로출동', run: openGoNow },
      { ic: '🧭', lb: 'CCTV 4칸', sub: '멀티 1/2', run: function () { multiPage(0); } },
      { ic: '🎞️', lb: '6분할 CCTV', sub: '멀티 2/2', run: function () { multiPage(1); } },
      { ic: '🖥️', lb: '멀티 모니터', run: openMultiSet },
      { ic: '📹', lb: 'CCTV 4+1 모니터', run: function () { var t = T(); if (t && t.openGenuineCctv) t.openGenuineCctv(''); } },
      { ic: '📋', lb: '2-1 목록', sub: 'CCTV 4+1', run: function () { cctvPage(2); } },
      { ic: '🗺️', lb: 'CCTV 카메라 지도', run: function () { var t = T(); if (t && t.openGenuineCctv) t.openGenuineCctv('map'); } },
      { ic: '⏺️', lb: 'CCTV 녹화 검색', run: function () { var t = T(); if (t && t.openGenuineCctv) t.openGenuineCctv('arch'); } },
      { ic: '📍', lb: '내 위치', glass: '내 위치' },
      { ic: '🧭', lb: '내비게이션', glass: '내비게이션' },
      { ic: '📤', lb: '실시간 위치 공유', glass: '실시간 위치 공유' },
      { ic: '📣', lb: '사고 제보', run: openReport }
    ] },
    { title: '도로 CCTV · 길 · 날씨', items: [
      { ic: '📹', lb: '전국 도로 CCTV', glass: '전국 도로 CCTV' },
      { ic: '🛣️', lb: '경로 지도', glass: '경로 지도' },
      { ic: '🛤️', lb: '고속도로 CCTV', glass: '고속도로 CCTV' },
      { ic: '🚗', lb: '고속도로 정체·소통', glass: '고속도로 정체·소통' },
      { ic: '🚦', lb: '교통 정보', glass: '교통 정보' },
      { ic: '🖥️', lb: 'CCTV 모니터', glass: 'CCTV 모니터' },
      { ic: '🗺️', lb: '도로 CCTV 지도', glass: '도로 CCTV 지도' },
      { ic: '⛅', lb: '날씨', glass: '날씨' },
      { ic: '😷', lb: '미세먼지', glass: '미세먼지' },
      { ic: '🧊', lb: '도로 노면·빙결', glass: '도로 노면·빙결' },
      { ic: '🌫️', lb: '안개·시정', glass: '안개·시정' },
      { ic: '🌧️', lb: '강수·레이더', glass: '강수·레이더' },
      { ic: '⚠️', lb: '사고·돌발 정보', glass: '사고·돌발 정보' },
      { ic: '🌤️', lb: '생활·기상 정보', glass: '생활·기상 정보' },
      { ic: '🏠', lb: '생활편의 통합', glass: '생활편의 통합' }
    ] },
    { title: '카메라 · AI 판독 · 번역', items: [
      { ic: '💥', lb: '사고·부품 판독', glass: '사고·부품 판독' },
      { ic: '🚚', lb: '차량·특장 판독', glass: '차량·특장 판독' },
      { ic: '🔢', lb: '번호판 인식', glass: '번호판 인식' },
      { ic: '⚡', lb: '계기판 경고등 판독', glass: '계기판 경고등 판독' },
      { ic: '🌐', lb: '5개국어 통역', glass: '5개국어 통역' },
      { ic: '🖼️', lb: '사진 번역', glass: '사진 번역' },
      { ic: '📄', lb: '문서 스캔', glass: '문서 스캔' },
      { ic: '💳', lb: '명함 판독', glass: '명함 판독' },
      { ic: '🚗', lb: '차량등록증 촬영', glass: '차량등록증 촬영' },
      { ic: '🧾', lb: '사업자등록증 인식', glass: '사업자등록증 인식' },
      { ic: '✍️', lb: '손글씨 판독', glass: '손글씨 판독' },
      { ic: '🛞', lb: '타이어·공기압', glass: '타이어·공기압' },
      { ic: '⛽', lb: '주변 유가 조회', glass: '주변 유가 조회' },
      { ic: '🔧', lb: '부품 가격 조회', glass: '부품 가격 조회' },
      { ic: '📸', lb: '현장 4컷 촬영', glass: '현장 4컷 촬영' }
    ] },
    { title: '요금 · 서류 · 내 차', items: [
      { ic: '💴', lb: '표준 요금표', glass: '표준 요금표' },
      { ic: '🧮', lb: '요금 계산기', glass: '요금 계산기' },
      { ic: '🧾', lb: '표준요금계산서', glass: '표준요금계산서' },
      { ic: '✍️', lb: '구난동의서', glass: '구난동의서' },
      { ic: '📑', lb: '만능 문서·동의서', glass: '만능 문서·동의서' },
      { ic: '📝', lb: '견인·구난 동의서', sub: '1/2 세트', run: function () { openDocSet('consent'); } },
      { ic: '🧾', lb: '표준요금 계산서', sub: '2/2 세트', run: function () { openDocSet('invoice'); } },
      { ic: '🔎', lb: '견적조회', run: openQuote },
      { ic: '📁', lb: '사업자·차량 등록증', sub: '내 서류함', run: openBizSheet },
      { ic: '🏪', lb: '업체·고객 등록', glass: '업체·고객 등록' },
      { ic: '🔍', lb: '업체 검색', glass: '업체 검색' },
      { ic: '🚗', lb: '내 차 등록', glass: '내 차 등록' },
      { ic: '🚛', lb: '내 차 정보', glass: '내 차 정보' },
      { ic: '💳', lb: '명함 저장', glass: '명함 저장' },
      { ic: '✍️', lb: '손글씨 필기판', run: openHandPad }
    ] },
    { title: '방송 · 노래 · 안내', items: [
      { ic: '▶️', lb: '유튜브', glass: '유튜브' },
      { ic: '🟢', lb: '네이버', glass: '네이버' },
      { ic: '📺', lb: '레키 TV', glass: '레키 TV' },
      { ic: '🎤', lb: '노래방', glass: '노래방' },
      { ic: '📻', lb: '라디오·음악', glass: '라디오·음악' },
      { ic: '🎬', lb: '레키 숏폼', glass: '레키 숏폼' },
      { ic: '💬', lb: '레키 메신저', glass: '레키 메신저' },
      { ic: '🤝', lb: '무료 입점', glass: '무료 입점' },
      { ic: '📣', lb: '광고·제휴 안내', glass: '광고·제휴 안내' },
      { ic: '📖', lb: '이용안내·FAQ', glass: '이용안내·FAQ' },
      { ic: '📻', lb: 'KBS 실시간', glass: 'KBS 실시간' },
      { ic: '📻', lb: 'YTN 실시간', glass: 'YTN 실시간' },
      { ic: '📻', lb: '연합뉴스TV 실시간', glass: '연합뉴스TV 실시간' },
      { ic: '📰', lb: '실시간 뉴스', glass: '실시간 뉴스' },
      { ic: '🎪', lb: '동영상 렉카 장터', glass: '동영상 렉카 장터' }
    ] },
    { title: '소통 · 연락 · 기타', items: [
      { ic: '📞', lb: '전화·비상콜', glass: '전화·비상콜' },
      { ic: '🆘', lb: '긴급 비상콜', glass: '긴급 비상콜' },
      { ic: '👨‍👩‍👧', lb: '가족·모임방', glass: '가족·모임방' },
      { ic: '🔐', lb: '비밀방', run: openSecretRoom },
      { ic: '📺', lb: '공식채널 · 제보영상', run: openOffSheet },
      { ic: '🗣️', lb: '레키와 대화', glass: '레키와 대화' },
      { ic: '🚨', lb: '렉카연대 출동 접수', run: openReksaReceipt },
      { ic: '🎧', lb: '원링크 출동 상황실', run: function () { openOnelink('cust'); } },
      { ic: '🚛', lb: '원링크 기사 관제', run: function () { openOnelink('drv'); } },
      { ic: '🗂️', lb: '원링크 NC 관제', run: function () { openOnelink('nc'); } },
      { ic: '🪟', lb: '유튜브 2분할', run: openYtSplit },
      { ic: '🧺', lb: '유리 폴더 전체 메뉴', run: openAllMenuPanel },
      { ic: '🪪', lb: '4갈래 가입 · 등록', run: openSignupNew },
      { ic: '🖼️', lb: '내 서류함 (촬영 폴더)', run: openPhotoFolders },
      { ic: '💡', lb: '이용안내 · 팁', glass: '사용설명서' }
    ] },
    { title: '🔒 관리자 전용 (4984 잠금 그대로)', adm: true, items: [
      { ic: '🔒', lb: '관리자 열기', sub: '4984 잠금', adm: null, run: openAdminFolder },
      { ic: '📱', lb: '본 앱 열기 (구버전)', adm: '본 앱 열기(구버전)' },
      { ic: '📱', lb: '본 앱 열기', adm: '본 앱 열기' },
      { ic: '🚚', lb: '물류 관제', adm: '물류 관제' },
      { ic: '🧾', lb: '청구서·견적서', adm: '청구서·견적서' },
      { ic: '🚛', lb: '라이드 청구·정산', adm: '라이드 청구·정산' },
      { ic: '🧮', lb: '세금계산서·홈택스', adm: '세금계산서·홈택스' },
      { ic: '💰', lb: '회원결재·정산', adm: '회원결재·정산' },
      { ic: '📒', lb: '내 작업일보', adm: '내 작업일보' },
      { ic: '📁', lb: '만능 문서함(서류함)', adm: '만능 문서함(서류함)' },
      { ic: '🗃️', lb: '라이드 ERP', adm: '라이드 ERP' },
      { ic: '📊', lb: '광고현황 관리', adm: '광고현황 관리' },
      { ic: '📋', lb: '광고주·광고목록', adm: '광고주·광고목록' }
    ] }
  ];

  var ALL = { open: false, built: false, sheet: null, count: 0, adm: false, groups: 0 };

  function buildSheet(force) {
    var admNow = isAdmin();
    if (ALL.built && !force && ALL.adm === admNow) return ALL.sheet;
    var el = id('rk823All');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk823All'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', '전체 메뉴 — 앱의 모든 메뉴와 기능 바둑판');
      document.body.appendChild(el);
    }
    var total = 0;
    var vg = admGroups();
    var h = '<div class="rk823-all-hd">'
      + '<button type="button" class="rk823-all-x" id="rk823AllX" aria-label="전체 메뉴 닫기">✕</button>'
      + '<div class="rk823-all-ttl"><b>▦ 전체 메뉴</b><span>가로 3칸 × 세로 5줄 묶음 · 누르면 바로 열림</span></div>'
      + '</div><div class="rk823-all-body" id="rk823AllBody">';
    for (var vi = 0; vi < vg.length; vi++) {
      var g = vg[vi].gi, grp = vg[vi].grp; total += grp.items.length;
      h += '<section class="rk823-grp' + (grp.adm ? ' is-adm' : '') + '" data-rk823grp="' + g + '">'
        + '<div class="rk823-grphd"><span class="no">' + (vi + 1) + '</span><b>' + grp.title + '</b><em>' + grp.items.length + '개</em></div>'
        + '<div class="rk823-grid">';
      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        var kind = it.adm ? 'adm' : (it.glass ? 'glass' : 'run');
        h += '<button type="button" class="rk823-tile' + (grp.adm ? ' is-adm' : '') + '" data-rk823g="' + g + '" data-rk823i="' + i + '" data-rk823kind="' + kind + '"'
          + ' aria-label="' + (it.lb + (it.sub ? ' — ' + it.sub : '')) + '">'
          + '<i class="ic" aria-hidden="true">' + it.ic + '</i>'
          + '<span class="lb">' + it.lb + '</span>'
          + (it.sub ? '<span class="sub">' + it.sub + '</span>' : '')
          + '</button>';
      }
      h += '</div></section>';
    }
    h += '</div>';
    el.innerHTML = h;
    ALL.sheet = el; ALL.built = true; ALL.count = total; ALL.adm = admNow; ALL.groups = vg.length;
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#rk823AllX') || t === el) { closeAll(false); return; }
      var tile = t.closest('.rk823-tile');
      if (tile) {
        var g = Number(tile.getAttribute('data-rk823g')), i = Number(tile.getAttribute('data-rk823i'));
        var it = GROUPS[g] && GROUPS[g].items[i];
        if (!it) return;
        e.preventDefault(); e.stopPropagation();
        /* v922 (168③) — «통합 제작소» 는 ≡전체 메뉴를 밑에 둔 채 연다.
           뒤로가기 1번 = 제작소 닫고 ≡전체 복귀, 한 번 더 = 전체 메뉴 닫고 홈 (LIFO) */
        if (it.rk920) { setTimeout(function () { runTile(it); }, 0); log('TileRun', { kind: 'run', label: it.lb, keepAll: true, at: now() }); return; }
        closeAll(false);
        setTimeout(function () { runTile(it); }, 120);
      }
    });
    log('SheetBuilt', { groups: GROUPS.length, tiles: total, at: now() });
    return el;
  }

  function runTile(it) {
    var t = T(); if (!t) return;
    if (it.adm) {
      if (!isAdmin()) { try { openAdminFolder(); } catch (e0) {} log('TileAdmLocked', { label: it.adm, at: now() }); return; }
      try { t.runGlassItem(it.adm); } catch (e1) {}
      log('TileRun', { kind: 'adm', label: it.adm, at: now() });
      return;
    }
    if (it.run) { try { it.run(); } catch (e2) {} log('TileRun', { kind: 'run', label: it.lb, at: now() }); return; }
    if (it.glass) { try { t.runGlassItem(it.glass); } catch (e3) {} log('TileRun', { kind: 'glass', label: it.glass, at: now() }); return; }
    if (it.run) { try { it.run(); } catch (e4) {} }
  }

  function openAll() {
    var el = buildSheet(false);
    if (!el.hidden) return true;
    el.hidden = false;
    ALL.open = true;
    try { document.documentElement.classList.add('rk823-all-open'); } catch (e0) {}
    try { var bd = id('rk823AllBody'); if (bd) bd.scrollTop = 0; } catch (e1) {}
    stackPush('rk823all', function () { closeAll(true); });
    log('AllOpen', { at: now(), tiles: ALL.count, groups: ALL.groups, admin: ALL.adm });
    return true;
  }
  function closeAll(byBack) { 
    var el = id('rk823All'); if (!el || el.hidden) return false;
    el.hidden = true; ALL.open = false;
    try { document.documentElement.classList.remove('rk823-all-open'); } catch (e0) {}
    if (!byBack) stackRemove('rk823all');
    log('AllClose', { byBack: !!byBack, at: now() });
    return true;
  }

  /* 홈 «▦ 전체» 칩 — 전화 캡슐(#rk816sCallWrap) 안 접수 버튼 바로 오른쪽 */
  function ensureAllChip() {
    var wrap = id('rk816sCallWrap');
    if (!wrap) return false;
    if (!id('rk823AllBtn')) {
      var sep = wrap.querySelector('.rk823-allsep');
      if (!sep) { sep = document.createElement('span'); sep.className = 'rk823-allsep'; sep.setAttribute('aria-hidden', 'true'); wrap.appendChild(sep); }
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'rk823AllBtn'; b.className = 'rk823-allbtn';
      b.setAttribute('aria-label', '전체 메뉴 — 앱의 모든 메뉴와 기능 바둑판 열기');
      b.innerHTML = '<span class="ic" aria-hidden="true">▦</span><span>전체</span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openAll(); });
      wrap.appendChild(b);
    }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     틱 — 화면 진입 감지 · 기본 접힘 · 힌트 · 칩
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      var on = docsetOn();
      if (on && !D.on) {
        D.on = true; D.enterAt = now(); D.userAt = 0;
        resetFoldTouched();
        scheduleDocsetCollapse();
      } else if (!on && D.on) {
        D.on = false;
      }
      if (on) {
        docsetTexts();
        ensureHints();
      } else {
        ensureHints();
      }
      ensureAllChip();
    } catch (e0) {}
  }

  function init() {
    document.addEventListener('click', onFoldClickCapture, true);
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });   /* capture = window 첫 순서 */
    window.addEventListener('touchmove', onTouchMoveCapture, { passive: true, capture: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', function () { SW.on = false; SW.blockGn = false; SW.gnCancelled = false; }, { passive: true });
    tick();
    try { setInterval(tick, 250); } catch (e0) {}
    try { window.addEventListener('load', tick); } catch (e1) {}
    try { document.addEventListener('visibilitychange', tick); } catch (e2) {}
    log('Ready', { at: now(), ver: V });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk823 = {
    ver: V,
    state: function () {
      var els = foldEls();
      var folds = els.map(function (el) {
        return {
          k: el.getAttribute('data-rk820fold') || el.getAttribute('data-r819big') || el.getAttribute('data-r819acc') || (el.classList.contains('amber') ? 'amber' : ''),
          open: el.classList.contains('open'), hidden: !!el.hidden
        };
      });
      var hint = id('rk823HintDocset');
      return {
        view: view(), docsetOn: D.on, folds: folds, foldCount: els.length,
        allOpen: !!(ALL.sheet && !ALL.sheet.hidden), allTiles: ALL.count, allGroups: ALL.groups, allAdmin: ALL.adm,
        chip: !!id('rk823AllBtn'),
        hintDocset: hint ? { txt: hint.textContent, pe: getComputedStyle(hint).pointerEvents, vis: vis(hint) } : null,
        lastSwipe: window.__rk823LastSwipe || null
      };
    },
    openAll: openAll, closeAll: closeAll, rebuild: function () { ALL.built = false; return buildSheet(true); },
    collapseAll: function () { resetFoldTouched(); return collapseDocset(0); },
    isAdmin: isAdmin,
    groups: function () { return GROUPS; },
    visibleGroups: function () { return admGroups().map(function (x) { return x.grp.title; }); },
    allState: function () { return { open: !!(ALL.sheet && !ALL.sheet.hidden), tiles: ALL.count, groups: ALL.groups, admin: ALL.adm, totalGroups: GROUPS.length }; }
  };
})();
