/* ══════════════════════════════════════════════════════════════════════════
   v768 — 안드로이드 뒤로가기 «앱 밖으로 튕김» 수정 (사장님 제보 2026-12-17 11:18)
     "뒤로가기시 폰 밖으로 튕김"

   왜 튕겼나
     · 옛 대문 시절 코드(rkOnPopstate → rkLeaveIfHome)가 «대문(home)» 에서 뒤로가기를
       누르면 곧바로 history.back() 을 또 불러 앱을 빠져 나가게 되어 있었다.
     · 새 대문(멀티 모니터 · 유리 폴더 · 레키 TV)과 메신저 · 숏폼 · 노래방 · 대화방은
       rkView 를 쓰지 않아 늘 home 으로 보였다 → 무조건 앱 밖으로 튕겼다.

   이 모듈이 하는 일
     · history 에 «버팀목» 한 칸을 항상 세운다(pushState sentinel).
     · popstate 를 캡처 단계에서 먼저 받아(옛 핸들러들보다 앞서) — 열린 창을
       최근에 연 것부터 차례로 닫는다:
         메신저 → 숏폼 → 생활편의 → 1:1 대화방 → 유튜브/노래방(노래방 모드 먼저) →
         앱 서랍 · 폴더 · 패널 · 스타일시트 → 전체 메뉴 → 시트들 →
         멀티 모니터 분할(3분할→2분할→2×2) → 확장된 TV → 1번 모니터 →
         스타일 바꾸기 시트
       하나를 닫은 뒤에는 버팀목을 다시 세워 다음 뒤로가기도 안전하다.
     · 창이 하나도 없으면(대문·바탕) “한 번 더 누르면 앱을 나갑니다” 안내를 띄우고
       곧바로 나가지 않고 머문다. 2.5초 안에 한 번 더 누르면 그때만 나간다.
     · 옛 핸들러(rkLeaveIfHome · rkArmGuard · rkOnPopstate)는 이 모듈이
       대신 막으므로 더 이상 앱을 강제로 내보내지 않는다.
   이모지 금지 — 그림문자 없이 글자만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkBack768) return;
  window.__rkBack768 = 1;
  var D = document;

  function $(id) { try { return D.getElementById(id); } catch (e) { return null; } }
  function shown(id) {
    var e = $(id); if (!e || e.hidden) return false;
    try {
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      var r = e.getBoundingClientRect();
      return r.width > 24 && r.height > 24;
    } catch (e0) { return false; }
  }
  function shownEl(e) {
    if (!e || e.hidden) return false;
    try {
      var cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      var r = e.getBoundingClientRect();
      return r.width > 24 && r.height > 24;
    } catch (e0) { return false; }
  }
  var TOST = null, TOHIDE = 0;
  function toast(m) {
    try {
      if (!TOST) {
        TOST = D.createElement('div');
        TOST.id = 'rk-back-toast';
        TOST.setAttribute('role', 'status');
        TOST.style.cssText = 'position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9999;max-width:86vw;padding:10px 16px;border-radius:999px;background:rgba(12,24,44,.94);color:#fff;font-size:13px;font-weight:800;letter-spacing:-.2px;text-align:center;box-shadow:0 8px 20px rgba(2,20,45,.28);pointer-events:none;opacity:0;transition:opacity .16s';
        D.body.appendChild(TOST);
      }
      TOST.textContent = m;
      TOST.style.opacity = '1';
      if (TOHIDE) { try { clearTimeout(TOHIDE); } catch (e) {} }
      TOHIDE = setTimeout(function () { if (TOST) TOST.style.opacity = '0'; }, 2400);
    } catch (e1) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e2) {} }
  }
  function hide(id) { var e = $(id); if (e) e.hidden = true; }
  function clickFirst(sel) {
    try { var b = D.querySelector(sel); if (b && shownEl(b)) { b.click(); return true; } } catch (e) {}
    return false;
  }
  var S = { lastRoot: 0, selfClose: 0, rearmT: 0, leaving: false };
  /* v929 (248 P1-4 · 249-2) — talk.html «본 앱» iframe(embed=1) 안에서는 버팀목 히스토리 칸을 쌓지 않는다.
     (iframe 이 history.pushState 를 하면 브라우저 뒤로가기가 talk.html 대신 iframe 안으로 먼저 들어가
      회원결재 같은 화면에서 뒤로 1번이 무반응이 된다 · 바깥 talk.html 이 LIFO 를 관리) */
  var EMBED92 = /[?&]embed=1(&|$)/.test(location.search);

  /* ── 버팀목(센티널) — 항상 한 칸 ─────────────────────────────────────── */
  function arm() {
    if (EMBED92) return;
    if (S.rearmT) { try { clearTimeout(S.rearmT); } catch (e) {} S.rearmT = 0; }
    try { history.pushState({ rkView: 'home', rkGuard: 1, rk768: 1 }, ''); } catch (e0) {}
  }
  function rearmSoon() { if (EMBED92) return; if (S.rearmT) return; S.rearmT = setTimeout(function () { S.rearmT = 0; if (EMBED92) return; try { history.pushState({ rkView: 'home', rkGuard: 1, rk768: 1 }, ''); } catch (e0) {} }, 60); }

  /* ── 멀티 모니터 분할 단계 (rk-mv-v723) ─────────────────────────────── */
  function mvStep() {
    try { return (window.rkMV723 && window.rkMV723.state) ? (window.rkMV723.state().step || 0) : 0; } catch (e) { return 0; }
  }

  /* ── 닫을 창 목록 — 최근에 연(맨 위) 것부터 ──────────────────────────── */
  function layers() {
    var out = [];
    /* ① 레키 메신저 — 채팅방이면 목록으로, 목록이면 닫기 */
    if (shown('rkmsg')) {
      out.push(function () {
        var v = $('rkmg-viewer'), m = $('rkmg-modal'), bk = $('rkmg-back');
        if (v && !v.hidden) { v.hidden = true; v.innerHTML = ''; return true; }
        if (m && !m.hidden) { try { m.click(); } catch (e) {} return true; }
        var st = window.rkMessenger && window.rkMessenger.state ? window.rkMessenger.state() : null;
        if (st && st.view === 'chat' && bk) { bk.click(); return true; }
        try { if (window.rkMessenger && window.rkMessenger.close) window.rkMessenger.close(); else hide('rkmsg'); } catch (e2) { hide('rkmsg'); }
        return true;
      });
    }
    /* ② 레키 숏폼 */
    if (shown('rks')) {
      out.push(function () {
        var sh = $('rks-shade'), sheet = $('rks-sheet');
        if (sh && !sh.hidden) { try { sh.hidden = true; } catch (e) {} return true; }   /* 시트(댓글 등) 먼저 닫기 */
        S.selfClose = Date.now();
        try { if (window.rkShortsClose) window.rkShortsClose(); else hide('rks'); } catch (e2) { hide('rks'); }
        return true;
      });
    }
    /* ③ 생활편의 허브 */
    if (shown('rkl')) {
      out.push(function () {
        try { if (window.rkLifeClose) window.rkLifeClose(); else hide('rkl'); } catch (e) { hide('rkl'); }
        return true;
      });
    }
    /* ④ 1:1 레키 대화방 */
    if (shown('rk-vs')) {
      out.push(function () {
        try {
          if (window.rkSplit && window.rkSplit.state) {
            var st = window.rkSplit.state();
            if (st && st.cell && window.rkSplit.back) { window.rkSplit.back(); return true; }
          }
          if (window.rkVsEnd) window.rkVsEnd(); else hide('rk-vs');
        } catch (e) { hide('rk-vs'); }
        return true;
      });
    }
    /* ⑤ 유튜브 전용 모니터 · 레키 노래방 */
    if (shown('rkyo')) {
      out.push(function () {
        if (D.body.classList.contains('rk-karaoke')) {
          try { if (window.rkKaraoke730 && window.rkKaraoke730.close) { window.rkKaraoke730.close(); return true; } } catch (e) {}
        }
        try { if (window.rkYtClose) window.rkYtClose('back'); else hide('rkyo'); } catch (e) { hide('rkyo'); }
        return true;
      });
    }
    /* ⑥ 새 앱 서랍 · 폴더 · 패널 · 스타일 고르기 */
    if (shown('rkla-drawer')) {
      out.push(function () { try { if (window.rkLauncher753 && window.rkLauncher753.closeDrawer) window.rkLauncher753.closeDrawer(); else hide('rkla-drawer'); } catch (e) { hide('rkla-drawer'); } return true; });
    }
    if (shown('rkla-folder')) {
      out.push(function () { var e = $('rkla-folder'); if (e) { e.hidden = true; e.innerHTML = ''; } return true; });
    }
    if (shown('rkla-panel')) {
      out.push(function () { hide('rkla-panel'); return true; });
    }
    if (shown('rkla-stylesheet')) {
      out.push(function () { hide('rkla-stylesheet'); return true; });
    }
    /* ⑦ 전체 메뉴 안내 화면 · 옛 앱 전체 */
    if (shown('rkm')) {
      out.push(function () { try { if (!clickFirst('#rkm-back')) hide('rkm'); } catch (e) { hide('rkm'); } return true; });
    }
    if (shown('rk-apps')) {
      out.push(function () { try { if (window.rkAppsClose) window.rkAppsClose(); else hide('rk-apps'); } catch (e) { hide('rk-apps'); } return true; });
    }
    /* ⑧ 각종 시트 (위에 뜬 것부터) */
    var SHEETS = [
      ['rk-fb-sheet', null], ['rkr-sheet', 'rkReportClose'], ['rkr-sos', 'rkEmergencyClose'],
      ['admin-sheet', 'closeAdminSheet'], ['cctv-sheet', 'rkCctvClose'], ['cam-sheet', 'rkCamClose'],
      ['guide-sheet', 'closeGuideSheet'], ['radio-sheet', 'closeRadioSheet'], ['rk-now-sheet', 'rkNowClose'],
      ['rk-fleet-sheet', 'closeFleet'], ['group-loc-sheet', 'rkGrpClose'], ['shop-search-sheet', 'closeShopSearch'],
      ['customer-reg-sheet', 'closeCustReg'], ['partner-reg-sheet', 'closePartnerReg'],
      ['call-ask', 'closeCallAsk'], ['ton-ask', 'closeTonAsk'], ['prt-benefit-sheet', 'closePrtBenefit'],
      ['rk-duo', 'rkDuoClose'], ['rk-ol', 'rkOlClose'], ['rk-nc', 'rkNcClose'], ['rk-pip', 'rkPipClose'],
      ['rk-docpick', null], ['rk-crop', null], ['rk-settle', null], ['rkyo', null],
      ['fold-view', null], ['wx-sheet', 'closeWxSheet'], ['dsp-sheet', 'rkDspClose'],
      ['rkl-sheet', 'rkLocHide'], ['loc-sheet', null], ['install-sheet', null], ['txt-sheet', null],
      ['doc-pick-sheet', 'closeDocPick'], ['voice-fix-sheet', 'closeVoiceFix'], ['rk-camguide-sheet', 'rkCamGuideClose']
    ];
    for (var i = 0; i < SHEETS.length; i++) {
      (function (id, fn) {
        if (id === 'rkyo') return;
        if (!shown(id)) return;
        if (id === 'rk-duo' || id === 'rk-ol' || id === 'rk-nc') {
          /* 새 2분할·원링크·관제 화면은 먼저 열려 있는 앱 화면이 아니다 — 뒤로가기로 닫지 않는다 */
          return;
        }
        out.push(function () {
          var ok = false;
          if (fn && typeof window[fn] === 'function') { try { window[fn](); ok = true; } catch (e) { ok = false; } }
          if (!ok) {
            try { if (window.rkLayersClose) { window.rkLayersClose('#' + id); ok = true; } } catch (e2) {}
          }
          hide(id);
          return true;
        });
      })(SHEETS[i][0], SHEETS[i][1]);
    }
    /* ⑨ 멀티 모니터 분할(3화면 → 2분할 → 2×2) */
    var stp = mvStep();
    if (stp >= 3) {
      out.push(function () { try { if (window.rkGateLayoutSet) window.rkGateLayoutSet('bottom-full'); else hide('rkmv-bot'); } catch (e) {} return true; });
    } else if (stp === 2) {
      out.push(function () { try { if (window.rkGateLayoutSet) window.rkGateLayoutSet('grid'); } catch (e) {} return true; });
    }
    /* ⑩ 1번 메인 모니터 — 전체화면이면 축소, 다른 채널이면 닫기 */
    var tv = $('rk-tv611');
    if (tv && !tv.hidden && shownEl(tv)) {
      var st = null;
      try { st = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : null; } catch (e) {}
      if (tv.classList.contains('big')) {
        out.push(function () { try { if (window.rkTV611 && window.rkTV611.shrink) window.rkTV611.shrink(); else window.rkTV611.big(false); } catch (e) {} return true; });
      } else if (st && st.open && !st.home) {
        out.push(function () { try { if (window.rkTV611 && window.rkTV611.close) window.rkTV611.close(); else hide('rk-tv611'); } catch (e) { hide('rk-tv611'); } return true; });
      }
    }
    return out;
  }

  /* ── 대문 · 바탕에서의 «나가기 확인» ─────────────────────────────────── */
  function atRootConfirm() {
    var now = Date.now();
    if (now - S.lastRoot < 2600) {
      S.lastRoot = 0;
      /* 두 번째 뒤로가기 — 이제 진짜 나간다 (버팀목을 다시 세우지 않는다) */
      S.leaving = true;
      try { window.__rk768Leaving = 1; } catch (e) {}
      try { history.back(); } catch (e0) {}
      return;
    }
    S.lastRoot = now;
    toast('한 번 더 누르면 앱을 나갑니다.');
    rearmSoon();
  }

  var HANDLING = 0;
  function onPop(ev) {
    /* «나간다» 로 정한 뒤 도착한 popstate — 버팀목도 안내도 없이 그대로 둔다 */
    if (S.leaving) { try { ev.stopImmediatePropagation(); } catch (eLv) {} return; }
    /* v790 (사장님 지시 2026-12-18 「뒤로가기 하면 역순배열 / 순서 1.2.3 · 역순 2.1」)
       3단 화면(1 · 2-1 · 2-2)이 열려 있으면 창을 닫기 «전에» 한 칸씩 되돌린다. */
    try {
      if (typeof window.rk3BackStep === 'function' && window.rk3BackStep(ev)) {
        S.lastRoot = 0;
        try { ev.stopImmediatePropagation(); } catch (eB0) {}
        try { ev.stopPropagation(); } catch (eB2) {}
        rearmSoon();
        return;
      }
    } catch (eB1) {}
    /* 우리가 방금 우리 손으로 닫은 창이 history.back() 을 부르는 경우엔 조용히 버팀목만 다시 */
    if (S.selfClose && Date.now() - S.selfClose < 500) { S.selfClose = 0; rearmSoon(); try { ev.stopImmediatePropagation(); } catch (e0) {} return; }
    if (HANDLING) return;
    HANDLING = 1;
    try { ev.stopImmediatePropagation(); } catch (e1) {}
    try { ev.stopPropagation(); } catch (e2) {}
    var list = [];
    try { list = layers(); } catch (eL) { list = []; }
    try { (window.__rkBackLog = window.__rkBackLog || []).push({ t: Date.now(), n: list.length, rootAge: S.lastRoot ? Date.now() - S.lastRoot : -1, sc: S.selfClose ? Date.now() - S.selfClose : -1 }); } catch (eLog) {}
    if (list.length) {
      try { list[0](); } catch (eC) {}
      S.lastRoot = 0;
      rearmSoon();
    } else {
      atRootConfirm();
    }
    HANDLING = 0;
  }

  /* ── 설치 ────────────────────────────────────────────────────────────── */
  try { history.replaceState(Object.assign({}, (history.state || {}), { rkView: 'home', rkBase: 1, rk768base: 1 }), ''); } catch (e3) {}
  arm();
  /* 옛 핸들러들이 또 앱을 내보내지 못하게 길을 막아 둔다(방어용) —
     부팅 모듈(assets/boot/*)은 늦게 붙으므로 몇 번 더 덮어쓴다 */
  function neutralize() {
    try { if (typeof window.rkLeaveIfHome === 'function' && !window.rkLeaveIfHome.__rk768) window.rkLeaveIfHome = function (m) { }; window.rkLeaveIfHome.__rk768 = 1; } catch (e4) {}
    try { window.rkArmGuard = function () {}; } catch (e5) {}
  }
  neutralize();
  var nt = 0; setInterval(function () { neutralize(); if (++nt > 20) { } }, 400);
  try { window.addEventListener('popstate', onPop, true); } catch (e7) {}
  /* DOM 이 준비되면 바로 버팀목이 남아 있는지 한 번 더 확인 */
  try { D.addEventListener('DOMContentLoaded', function () { if (!history.state || !history.state.rk768) { try { history.replaceState(Object.assign({}, (history.state || {}), { rkView: 'home', rkBase: 1 }), ''); } catch (eD0) {} arm(); } }); } catch (eD1) {}

  window.rkBack768 = {
    layers: function () { try { return layers().length; } catch (e) { return -1; } },
    state: function () { return { lastRoot: S.lastRoot, hasGuard: true }; }
  };
})();
