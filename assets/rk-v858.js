/* ══════════════════════════════════════════════════════════════════════════════
   rk-v858.js — v858 보조 레이어 (v857 위에 얹음 · 외부 전송 API 0 · UI 보정만)
   · talk-mode.js 본문이 v858 연결(/api/intent 유튜브 3분류 · 견적 quote_calc · 진단 버그)을
     직접 처리하고, 이 파일은 그 화면 보조만 맡는다.
   [A] 표준요금 계산서(docset) 열림 동안 html[data-rk858-docset="1"] → 상태 알약(#rk856Status) 숨김
   [B] 카메라 권한 팝업 [지금 허용하기] 성공 → 만능 카메라 자동 열기 (두 번 누르기 없애기)
   [C] 도로 CCTV [경로 검색](#rk815fRbSearch) → 홈 복귀 후 채팅 입력창(#textInput) 포커스 재시도
   검증 API: window.__rk858.state() · focusInput()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk858) return;
  var V = '858';
  var H = document.documentElement;
  H.setAttribute('data-rk858', V);

  var S = { ticks: 0, docset: 0, permAuto: 0, permAutoAt: 0, routeFocus: 0, lastRouteFocus: null, log: {} };
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function log(k, v) { try { S.log[k] = v; } catch (e) {} }

  /* ── [A] docset 열림 표시 ─────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    var view = String(talkState().view || '');
    var on = (view === 'docset');
    if (on !== !!S.docset) {
      S.docset = on ? 1 : 0;
      try {
        if (on) H.setAttribute('data-rk858-docset', '1'); else H.removeAttribute('data-rk858-docset');
      } catch (e0) {}
      log('Docset', { on: on, at: Date.now() });
    }
    /* v858 — 만능 카메라 «문서 스캔» 모드(rk839 data-rk839-doc=1) 동안은 아래 탭도 «문서» 가 켜져 보이게
       (rk-v817b 가 150ms 마다 CAM.mode 기준으로 되돌려 «영상» 으로 보이던 것) */
    try {
      var c = id('ctCam');
      var docOn = !!(c && c.getAttribute('data-rk839-doc') === '1');
      if (docOn) {
        var tabs = document.querySelectorAll('#rk817bCamTabs [data-rk817b-cam]');
        for (var i = 0; i < tabs.length; i++) {
          var isDoc = tabs[i].getAttribute('data-rk817b-cam') === 'doc';
          if (tabs[i].classList.contains('is-on') !== isDoc) {
            tabs[i].classList.toggle('is-on', isDoc);
            tabs[i].setAttribute('aria-selected', isDoc ? 'true' : 'false');
          }
        }
      }
    } catch (eTab) {}
  }

  /* ── [B] 카메라 권한 허용 → 만능 카메라 자동 열기 ─────────────────────── */
  var permArm = 0;
  function camOpenNow() {
    try { var c = window.__talkCam; return !!(c && typeof c.isOpen === 'function' && c.isOpen()); } catch (e) { return false; }
  }
  function armPermAuto() {
    if (permArm) return;
    permArm = 1;
    var n = 0;
    var iv = setInterval(function () {
      n++;
      var pe = id('rk816lPerm');
      var open = !!(pe && pe.classList.contains('is-on'));
      if (!open) {
        clearInterval(iv); permArm = 0;
        setTimeout(function () {
          try {
            if (camOpenNow()) return;
            if (window.__talk && typeof window.__talk.openTalkCam === 'function') {
              S.permAuto++; S.permAutoAt = Date.now();
              window.__talk.openTalkCam();
              log('PermAutoOpenCam', { n: S.permAuto, at: Date.now() });
            }
          } catch (e0) {}
        }, 260);
      } else if (n > 90) { clearInterval(iv); permArm = 0; }
    }, 100);
  }

  /* ── [C] [경로 검색] → 홈(채팅)으로 보내고 입력창 포커스 재시도 ──────────── */
  var routeFocusArm = 0;
  function inputVisible() {
    try {
      var inp = id('textInput'); if (!inp) return false;
      var r = inp.getBoundingClientRect();
      return r.width > 40 && r.height > 10;
    } catch (e) { return false; }
  }
  function focusInputOnce() {
    try {
      var inp = id('textInput'); if (!inp) return false;
      if (document.activeElement === inp && inputVisible()) return true;
      if (!inputVisible()) return false;
      try { inp.focus({ preventScroll: true }); } catch (e0) { try { inp.focus(); } catch (e1) {} }
      if (document.activeElement !== inp) { try { inp.click(); } catch (e2) {} }
      return document.activeElement === inp;
    } catch (e) { return false; }
  }
  function ensureChatViewForInput() {
    try {
      var st = talkState();
      if (inputVisible()) return true;
      /* CCTV 화면에 남아 입력칸이 0×0 이면 → 홈(대화·입력칸)으로 보낸다 */
      if (st.view !== 'home' && window.__talk && typeof window.__talk.openView === 'function') {
        window.__talk.openView('home', { raw: '' });
        log('RouteFocusToHome', { from: String(st.view || ''), at: Date.now() });
        return true;
      }
    } catch (e) {}
    return false;
  }
  function armRouteFocus() {
    if (routeFocusArm) return;
    routeFocusArm = 1;
    var delays = [120, 320, 560, 820, 1100, 1450, 1800, 2200];
    var hist = [];
    setTimeout(function () { ensureChatViewForInput(); }, 140);
    delays.forEach(function (d, i) {
      setTimeout(function () {
        if (i === delays.length - 1) routeFocusArm = 0;
        if (i >= 1 && i <= 4) ensureChatViewForInput();
        var ok = focusInputOnce();
        hist.push([d, ok]);
        var ae = document.activeElement;
        S.lastRouteFocus = { hist: hist.slice(), active: (ae && (ae.id || ae.tagName)) || '', at: Date.now() };
        if (ok) { S.routeFocus++; log('RouteFocus', S.lastRouteFocus); }
      }, d);
    });
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('#rk816lPermGo')) { armPermAuto(); return; }
    if (t.closest('#rk815fRbSearch')) { armRouteFocus(); return; }
  }, true);

  try { setInterval(tick, 220); } catch (e) {}
  tick();

  window.__rk858 = {
    ver: V,
    tick: tick,
    focusInput: focusInputOnce,
    state: function () {
      return { ver: V, ticks: S.ticks, docset: !!S.docset, permAuto: S.permAuto, permAutoAt: S.permAutoAt,
        routeFocus: S.routeFocus, lastRouteFocus: S.lastRouteFocus, log: S.log };
    }
  };
})();
