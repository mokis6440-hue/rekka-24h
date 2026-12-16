/* ══════════════════════════════════════════════════════════════════════════
   v611b (#96773) — 폰 하단 < 뒤로가기 한 단계씩 · 알약 감지
     · 대문 → [전체 메뉴] → 1~20번 안내 화면 → 실행 창(모달·시트) 순서로 열리면
       history 에 한 칸씩 쌓아 두고, 폰의 < 뒤로가기를 누르면 앱이 닫히지 않고
       "실행 창 닫기 → 안내 화면 → 전체 메뉴 → 대문" 순서로 한 단계씩 돌아간다.
     · [메뉴로][대문으로] 알약(#rkm-pill)이 뜨면 body.rk-pill-on 을 붙여
       시트 아래 여백(nav-v611.css)이 그만큼 비워지게 한다.
   이모지 금지 — 그림문자 없이 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkNav611) return;
  window.__rkNav611 = 1;

  function $(id) { return document.getElementById(id); }
  function shown(el) {
    if (!el || el.hidden) return false;
    try {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8;
    } catch (e) { return false; }
  }
  function gateOpen() { var g = $('rk-gate'); return !!(g && !g.hidden); }
  function anyOpen(sel) { return shown(document.querySelector(sel)); }

  /* ── ① 뒤로가기 한 단계씩 — 위에서부터 차례로 닫는다 ─────────────────── */
  function closeReport() { try { if (window.rkReportClose) window.rkReportClose(); } catch (e) {} }
  function closeSos() { try { if (window.rkEmergencyClose) window.rkEmergencyClose(); } catch (e) {} }
  /* v613 — 확장(전체화면) 상태에서 폰 < 는 한 단계만: 먼저 [축소], 그다음에 [닫기] */
  function closeTV() {
    try {
      if (!window.rkTV611) return;
      var st = window.rkTV611.state ? window.rkTV611.state() : null;
      if (st && st.big && window.rkTV611.shrink) { window.rkTV611.shrink(); return; }
      window.rkTV611.close();
    } catch (e) {}
  }
  function hideSheet(id, bodyCls) {
    var e = $(id);
    if (e) e.hidden = true;
    if (bodyCls) { try { document.body.classList.remove(bodyCls); } catch (e2) {} }
  }
  function closeAdmin() { try { if (typeof window.closeAdminSheet === 'function') closeAdminSheet(); } catch (e) { hideSheet('admin-sheet'); } }
  function closeMenuScreen() {
    /* 안내 화면은 자기 [메뉴로] 단추가 정확히 처리한다(어디서 왔든 그 자리로) */
    /* v724 — 폰의 < 로 닫히는 중임을 알려, 화면이 히스토리를 또 back() 하지 않게 */
    try { window.rkMenuPopClosing = 1; setTimeout(function () { window.rkMenuPopClosing = 0; }, 420); } catch (ePc) {}
    var b = $('rkm-back');
    if (b) { b.click(); return true; }
    var m = $('rkm');
    if (m) m.hidden = true;
    return false;
  }
  function closeApps() {
    try {
      if (window.rkAppsClose) { window.rkAppsClose(); return true; }
    } catch (e) {}
    hideSheet('rk-apps');
    return false;
  }

  /* 위(최근에 연 것) → 아래 순서 */
  var LAYERS = [
    /* v724 — 레키 음성 대화방(멀티방)도 한 층으로: 뒤로가기 = 방 닫고 대문(확장 중이면 먼저 분할로) */
    { sel: '#rk-vs:not([hidden])', close: function () {
        try {
          if (window.rkSplit && window.rkSplit.state) {
            var st = window.rkSplit.state();
            if (st && st.cell && window.rkSplit.back) { window.rkSplit.back(); return; }
          }
          if (window.rkVsEnd) window.rkVsEnd(); else hideSheet('rk-vs');
        } catch (e) {}
      } },
    /* v622 — 유튜브 전용 모니터를 가장 위층으로 */
    { sel: '#rkyo:not([hidden])', close: function () { try { if (window.rkYtClose) window.rkYtClose('back'); else hideSheet('rkyo', 'rk-yt-on'); } catch (e) { hideSheet('rkyo', 'rk-yt-on'); } } },
    { sel: '#rkr-sheet', close: closeReport },
    { sel: '#rkr-sos', close: closeSos },
    { sel: '#rk-tv611:not([hidden])', close: closeTV, skipIf: function () { var t = $('rk-tv611'); if (!t || t.hidden) return true; try { var st = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : null; return !!(st && st.home && !st.big); } catch (e) { return false; } } },
    { sel: '#rkl-sheet', close: function () { hideSheet('rkl-sheet', 'rkl-open'); } },
    { sel: '#admin-sheet', close: closeAdmin },
    { sel: '#cctv-sheet', close: function () { hideSheet('cctv-sheet', 'cctv-open'); } },
    { sel: '#customer-reg-sheet', close: function () { hideSheet('customer-reg-sheet', 'rg-open'); } },
    { sel: '#partner-reg-sheet', close: function () { hideSheet('partner-reg-sheet', 'rg-open'); } },
    { sel: '#guide-sheet', close: function () { try { if (typeof closeGuideSheet === 'function') closeGuideSheet(); else hideSheet('guide-sheet'); } catch (e) { hideSheet('guide-sheet'); } } },
    { sel: '#rk-now-sheet', close: function () { try { if (typeof rkNowClose === 'function') rkNowClose(); else hideSheet('rk-now-sheet'); } catch (e) { hideSheet('rk-now-sheet'); } } },
    { sel: '#rk-fleet-sheet', close: function () { hideSheet('rk-fleet-sheet'); } },
    { sel: '#group-loc-sheet', close: function () { hideSheet('group-loc-sheet'); } },
    { sel: '#shop-search-sheet', close: function () { hideSheet('shop-search-sheet'); } },
    { sel: '#rk-fb-sheet', close: function () { hideSheet('rk-fb-sheet'); } },
    { sel: '#fold-view', close: function () { hideSheet('fold-view'); } },
    { sel: '#call-ask', close: function () { hideSheet('call-ask'); } },
    { sel: '#ton-ask', close: function () { hideSheet('ton-ask'); } },
    { sel: '#rkm', close: closeMenuScreen },
    { sel: '#rk-apps', close: closeApps }
  ];

  function openLayers() {
    var out = [];
    for (var i = 0; i < LAYERS.length; i++) {
      var L = LAYERS[i];
      if (L.skipIf && L.skipIf()) continue;
      if (anyOpen(L.sel)) out.push(L);
    }
    return out;
  }

  /* ── ② 열린 층 수만큼 history 한 칸씩 ─────────────────────────────────── */
  var depth = 0;
  /* 앱(index.html)이 이미 rkView·rkGuard 로 히스토리를 쌓고 popstate 를 처리한다.
     우리는 그 위에 '버팀목 한 칸'만 쌓아, 창이 열려 있는 동안 < 가 앱을 닫지 않게 한다.
     (층마다 쌓지 않는다 — 앱의 화면 정리와 어긋나지 않게) */
  var armed = false, topAt = 0;
  /* 앱이 스스로 쌓는 칸(rkView·rkGuard)을 건드리지 않는다 — 우리는 '대문에서 앱이 닫히지 않게'
     지키는 버팀목 한 칸만, 뒤로가기가 이미 지나간 뒤에 다시 세운다. */
  function arm() {
    if (armed) return;
    armed = true;
    try { history.pushState({ rkNav611: Date.now() }, ''); } catch (e) {}
  }
  function syncDepth() {
    var n = openLayers().length;
    if (n !== depth) { if (n > depth) topAt = Date.now(); depth = n; }
    if (n === 0) armed = false;   /* 창 위에서는 앱이 쌓은 칸으로 충분하다 */
  }

  /* v712 — 실행 창을 닫은 뒤 '그 안내 화면'으로 한 단계만 돌아가기 */
  function wantMenuBack() {
    try {
      if (!window.rkMenuPending || !window.rkMenuReturn) return false;
      if (!window.rkMenuPending()) return false;
      var m = $('rkm');
      return !(m && !m.hidden);          /* 안내 화면이 지금 안 보일 때만 되돌린다 */
    } catch (e) { return false; }
  }
  function doMenuBack() {
    restoring++;
    setTimeout(function () {
      try { window.rkMenuReturn(); } catch (e) {}
      setTimeout(function () { restoring = Math.max(0, restoring - 1); }, 80);
    }, 40);
  }

  var pops = 0, suppressUntil = 0, restoring = 0;
  var DBG = {};
  window.addEventListener('popstate', function (ev) {
    pops++;
    armed = false;
    /* [메뉴로]·[대문으로]·[← 메뉴로]를 눌러 옮겨 다니는 중에는 앱이 스스로 부르는 back() 소음이
       함께 온다 — 그때는 화면을 건드리지 않는다 */
    if (Date.now() < suppressUntil) {
      DBG.suppressed = (DBG.suppressed || 0) + 1;
      /* v724 — [바로 실행]을 누른 직후 곧바로 < 를 눌러도 한 단계씩 돌아가야 한다.
         (그 창이 이미 닫혔고 그 창을 연 안내 화면이 있으면 곧바로 그 화면으로) */
      if (wantMenuBack()) {
        DBG.menuBackEarly = 1;
        doMenuBack();
        return;
      }
      /* 안내 화면(#rkm)이 떠 있으면 미루지 않는다 — 그 화면은 한 단계씩 확실히 닫는다 */
      if (!anyOpen('#rkm')) return;
    }
    var list = openLayers();
    DBG.entry = list.map(function (l) { return l.sel; });
    DBG.sheetHiddenAtPop = (function () { var e = document.getElementById('rkl-sheet'); return e ? e.hidden : 'none'; })();
    if (!list.length) {
      depth = 0;
      /* 앱의 옛 뒤로가기 처리가 기능 창을 먼저 닫았을 수 있다 —
         그때는 [메뉴로] 알약을 눌러 안내 화면으로 정확히 한 단계 돌아간다 */
      /* v712 (사장님 지시 #106458·#106470) — 실행 창이 방금 닫혔고 그 창을 연 '안내 화면'이
         있었다면, 대문이 아니라 그 안내 화면으로 정확히 한 단계 돌아온다. */
      DBG.menuPending = !!(window.rkMenuPending && window.rkMenuPending());
      if (wantMenuBack()) {
        DBG.menuBack = 1;
        doMenuBack();
        setTimeout(arm, 260);
        return;
      }
      var pl = $('rkm-pill'), pml = $('rkm-p-menu');
      if (pl && !pl.hidden && pml) {
        DBG.restore = 1;
        restoring++;
        setTimeout(function () { try { pml.click(); } catch (e4) {} setTimeout(function () { restoring = Math.max(0, restoring - 1); }, 60); }, 80);
      }
      /* 대문에서 < 를 눌렀을 때 앱이 곧바로 닫히지 않게 버팀목 한 칸을 다시 세운다 */
      setTimeout(arm, 260);
      return;
    }
    var top = list[0];                          /* 가장 위에 있는 창부터 */
    if (Date.now() - topAt < 700) return;   /* 방금 연 창은 앱이 스스로 정리 중 — 건너뛴다 */
    depth = Math.max(0, depth - 1);
    try { top.close(); } catch (e) {}
    /* 전체 메뉴를 닫았으면 대문으로 — 앱의 [← 대문으로] 단추와 같은 결과 */
    if (top.sel === '#rk-apps') setTimeout(function () { try { if (window.rkGateShow) window.rkGateShow(); } catch (e5) {} }, 70);
    /* 실행 창을 닫았으면 그 창을 열기 직전 화면(안내 화면)으로 돌아온다 —
       [메뉴로] 알약이 떠 있으면 그 단추를 눌러 정확히 같은 자리로 되돌린다 */
    if (top.sel !== '#rkm' && top.sel !== '#rk-apps') {
      /* v712 — 안내 화면에서 [바로 실행]한 창이면 그 안내 화면 그대로 되돌린다 */
      if (wantMenuBack()) {
        DBG.menuBack = 1;
        doMenuBack();
        setTimeout(function () { syncDepth(); if (openLayers().length) arm(); }, 200);
        return;
      }
      var pill = $('rkm-pill'), pm = $('rkm-p-menu');
      DBG.back = { top: top.sel, pill: !!pill, pillHidden: pill ? pill.hidden : null, pm: !!pm };
      if (pill && !pill.hidden && pm) setTimeout(function () {
        try { pm.click(); DBG.clicked = 1; } catch (e3) { DBG.err = String(e3); }
      }, 90);
    }
    /* 창이 남아 있으면 버팀목 한 칸을 다시 세워, 다음 < 가 앱을 닫지 않게 한다 */
    setTimeout(function () {
      syncDepth();
      if (openLayers().length) arm();
    }, 200);
  }, false);

  /* ── ②-1 v614 — 창을 어느 경로로 닫아도 새 대문으로 되돌린다 ──────────
     사장님 제보(#page1 구대문 노출): 시트를 ✕·<·Esc·바깥 터치 어느 쪽으로 닫아도
     대문(#rk-gate)을 다시 띄우지 않아 뒤에 깔린 옛 화면이 드러났다.
     → 개별 시트마다 붙이지 않고, '열린 창 0개'가 되는 순간을 한 곳에서 감시해
       무조건 window.rkGateShow() 로 되돌린다(새 메뉴를 나중에 붙여도 그대로 작동). */
  var RESTORE_SEL = '#rkl-sheet,#cctv-sheet,#cam-sheet,#wx-sheet,#guide-sheet,#rk-vs,#admin-sheet,'
    + '#customer-reg-sheet,#partner-reg-sheet,#rk-now-sheet,#rk-fleet-sheet,#group-loc-sheet,'
    + '#shop-search-sheet,#rk-fb-sheet,#fold-view,#call-ask,#ton-ask,#doc-pick-sheet,#txt-sheet,'
    + '#loc-sheet,#install-sheet,#voice-fix-sheet,#prt-benefit-sheet,#rk-camguide-sheet,#rk-pin-ask,'
    + '#rk-duo,#rk-ol,#rk-nc,#rk-tv611,#rkyo,#rkr-sheet,#rkr-sos,#rk-apps,#rkm,#rk-crop,#adi-png,#rk-vmini';
  function anySheetOpen() {
    try {
      var list = document.querySelectorAll(RESTORE_SEL);
      for (var i = 0; i < list.length; i++) { if (shown(list[i])) return true; }
      var mods = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      for (var j = 0; j < mods.length; j++) { if (shown(mods[j])) return true; }
    } catch (e) {}
    return false;
  }
  var restoreT = null, restoringGate = 0;
  /* 화면에 떠 있는 '창류'(이름이 -sheet 인 것 + role=dialog)까지 넓게 본다 */
  function anyOverlayOpen() {
    if (anySheetOpen()) return true;
    try {
      var list = document.querySelectorAll('[class*="-sheet"],[class*="sheet-"]');
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (!e || e.id === 'rk-gate') continue;
        if (shown(e)) return true;
      }
    } catch (e2) {}
    return false;
  }
  function restoreGate(force) {
    var g = $('rk-gate');
    if (!g) return false;
    if (!g.hidden && !force) return false;
    if (!force && anyOverlayOpen()) return false;
    if (document.documentElement.classList.contains('rk-firstpaint')) return false;
    restoringGate++;
    try { if (window.rkGateShow) window.rkGateShow(); else g.hidden = false; } catch (e) { g.hidden = false; }
    setTimeout(function () { restoringGate = Math.max(0, restoringGate - 1); }, 80);
    return true;
  }
  function scheduleRestore(ms) {
    if (restoreT) clearTimeout(restoreT);
    restoreT = setTimeout(function () { restoreT = null; restoreGate(false); }, ms == null ? 160 : ms);
  }
  window.rkGateRestore = function () { return restoreGate(true); };
  window.rkGateDbg = function () {
    var g = $('rk-gate');
    return { any: anyOverlayOpen(), hidden: g ? g.hidden : 'none', restoring: restoringGate,
      fp: document.documentElement.classList.contains('rk-firstpaint'), t: !!restoreT };
  };
  window.rkGateRestoreSoon = function () { scheduleRestore(120); return true; };
  /* 안전망 ② — 0.8초마다 지켜본다. 창이 하나도 없는데 대문이 숨겨져 있으면 무조건 다시 띄운다.
     (개별 시트마다 복귀 코드를 붙이지 않아도 새 메뉴가 자동으로 지켜진다) */
  var keeperN = 0, keeperAt = 0;
  setInterval(function () {
    try {
      var g = $('rk-gate');
      if (!g) return;
      /* v615 — 대문이 다시 보이면 횟수 제한을 풀어 둔다.
         전에는 40번 되돌린 뒤 영영 포기해서, 홈화면 앱(TWA)으로 오래 쓰다 보면
         옛 화면(#page1)이 하얗게 드러난 채로 남았다(실기기 제보 08:38). */
      if (!g.hidden) { keeperN = 0; return; }
      if (restoringGate) return;
      if (document.documentElement.classList.contains('rk-firstpaint')) return;
      if (anyOverlayOpen()) return;
      var tNow = Date.now();
      if (!keeperAt || tNow - keeperAt > 300000) { keeperAt = tNow; keeperN = 0; }   /* 5분마다 새로 센다 */
      keeperN++;
      if (keeperN > 40) return;                  /* 5분 안 40회까지 — 폭주 방지 */
      restoreGate(false);
      setTimeout(function () { restoreGate(false); }, 420);
    } catch (e) {}
  }, 800);

  /* 안전망 — body 안에서 hidden/class 가 바뀔 때마다(모든 시트·모달 공통) 확인한다 */
  try {
    new MutationObserver(function () { if (!restoringGate) scheduleRestore(170); })
      .observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class'] });
  } catch (eRG) {}

  /* ── ③ 열림/닫힘 감시 ────────────────────────────────────────────────── */
  var lastN = -1;
  function watch() {
    var n = openLayers().length;
    if (n !== lastN) {
      if (lastN > 0 && n === 0) scheduleRestore(140);
      lastN = n; syncDepth();
    }
    var pill = $('rkm-pill');
    var on = !!(pill && !pill.hidden);
    try { document.body.classList.toggle('rk-pill-on', on); } catch (e) {}
  }
  try {
    new MutationObserver(function () { setTimeout(watch, 30); })
      .observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden', 'class'] });
  } catch (e) {}
  setInterval(watch, 700);
  setTimeout(watch, 600);

  /* ── ③-1 대문으로 돌아오면 기능 창은 모두 닫는다 ─────────────────────
     (창을 대문 위로 올린 뒤로, 닫히지 않고 남은 창이 대문을 가리는 일이 없게) */
  var SHEET_CLOSERS = [
    ['rkGrpClose'], ['rkLocHide'], ['rkCctvClose'], ['rkCamClose'], ['rkNowClose'],
    ['closeCustReg'], ['closeVehShare'], ['closePartnerReg'], ['closeShopSearch'],
    ['closeFleet'], ['closeAdminSheet'], ['closeGuideSheet'], ['closePrtBenefit'],
    ['closeRadioSheet'], ['closeDispatchAdmin'], ['closeCallAsk'], ['closeVoiceFix'],
    ['rkDspClose'], ['closeSignPad'], ['closeDocPick']
  ];
  var SHEET_IDS = ['rkl-sheet', 'rk-vs', 'wx-sheet', 'cam-sheet', 'prt-benefit-sheet', 'cctv-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'guide-sheet',
    'rk-now-sheet', 'rk-fb-sheet', 'rk-fleet-sheet', 'group-loc-sheet', 'shop-search-sheet',
    'rk-camguide-sheet', 'txt-sheet', 'loc-sheet', 'install-sheet', 'doc-pick-sheet',
    'voice-fix-sheet', 'fold-view', 'call-ask', 'ton-ask', 'rk-pin-ask'];
  function tidyForGate() {
    for (var i = 0; i < SHEET_CLOSERS.length; i++) {
      try { if (typeof window[SHEET_CLOSERS[i][0]] === 'function') window[SHEET_CLOSERS[i][0]](); } catch (e0) {}
    }
    for (var j = 0; j < SHEET_IDS.length; j++) {
      var e = $(SHEET_IDS[j]);
      if (e && !e.hidden) e.hidden = true;
    }
    try { document.body.classList.remove('rkl-open', 'rg-open', 'cctv-open'); } catch (e1) {}
  }
  var gateWasHidden = null;
  function watchGate() {
    var g = $('rk-gate');
    if (!g) return;
    var hid = !!g.hidden;
    if (gateWasHidden === null) { gateWasHidden = hid; return; }
    if (gateWasHidden && !hid) {
      /* 대문이 다시 떴다 → 남아 있던 기능 창 정리 */
      setTimeout(function () {
        if (anyOpen('#rkr-sheet') || anyOpen('#rkr-sos')) return;   /* 자체 창은 그대로 */
        tidyForGate();
        setTimeout(watch, 60);
      }, 120);
    }
    gateWasHidden = hid;
  }
  try {
    var gateEl = $('rk-gate');
    if (gateEl) new MutationObserver(function () { setTimeout(watchGate, 30); }).observe(gateEl, { attributes: true, attributeFilter: ['hidden'] });
  } catch (e2) {}

  /* [대문으로]·[← 메뉴로]를 누르면 남아 있던 기능 창을 확실히 닫는다 */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#rkm-p-gate') || t.closest('#rkm-gate') || t.closest('#rkm-back') || t.closest('#rka-back')) {
      setTimeout(tidyForGate, 140);
      setTimeout(tidyForGate, 420);
    }
    if (!restoring && (t.closest('#rkm-p-menu') || t.closest('#rkm-p-gate') || t.closest('#rkm-gate') ||
        t.closest('#rkm-back') || t.closest('#rka-back') || t.closest('#rkm-run'))) {
      /* v724 — [바로 실행]은 열린 창이 곧 닫히므로 짧게만(곧바로 < 를 눌러도 한 단계씩) */
      suppressUntil = Date.now() + (t.closest('#rkm-run') ? 700 : 1500);
    }
  }, true);

  /* ── ④ 밖에 내주는 손잡이 ────────────────────────────────────────────── */
  window.rkNav611 = {
    depth: function () { return depth; },
    pops: function () { return pops; },
    dbg: function () { return DBG; },
    layers: function () { return openLayers().map(function (l) { return l.sel; }); },
    pill: function () { return document.body.classList.contains('rk-pill-on'); }
  };
})();
