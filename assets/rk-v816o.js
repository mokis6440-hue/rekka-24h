/* ══════════════════════════════════════════════════════════════════════════════
   rk-v816o.js — 35차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지)
     ① 화면 상태 감지 → html[data-rko] / html[data-rko-kind="menu|home|other"]
        · 모든 메뉴 화면: 하단 입력창·이퀄 숨김 + 본문 꽉 (CSS와 짝)
        · 홈: 채팅 접힘 «큰 화면» 기본(rko-home-full) — 입력/음성 시작 시 채팅 펼침
     ② 공통 상단 바 크럼(#rkOCrumb) · 모드/새로고침(#rkOExtra) 마운트
        · 인앱 화면: #trAppbar 안에 크럼 · 오버레이: 각 화면 자체 헤더를 .rk-o-hd 로 통일
     ③ 홈 전용 EL-LED 분할 칸 이퀄라이저(#rkOEq, 16~20px · 말할 때 반응)
     ④ 바로출동 «내 위치 전송» GPS 불(🟢/🔴) + LIFO 1겹(rkHistPushFn 'rko-gnsheet')
     ⑤ 말로 다 한다 전면 음성방 LIFO 1겹('rko-room' → roomEnd)
     ⑥ 멀티 모니터 국도 CCTV 멈춤(is-thumb) → 일정 시간 미수신 시 «연결 안 됨» + 다시 시도
        (거짓 LIVE 금지 — is-live 타일만 LIVE 표시)
     ⑦ 검증용: window.__rk816o.state() / screen() / setGps() / eqTest()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816o) return;
  var VERSION = '816o';
  var html = document.documentElement;
  var root = document.getElementById('talkRoot');
  if (!root) return;

  var SCREENS = {
    home:     { folder: '홈',        name: '홈' },   /* v840 — 상단 바 «홈 · 레키와 대화» → «홈» 로 통일(승인 시안: [홈] · 홈 · [스마트] · [새로고침]) */
    reel:     { folder: '방송·정보', name: '공지사항 TV' },
    gonow:    { folder: '출동·CCTV', name: '바로출동' },
    cam:      { folder: '만능·서류', name: '만능 카메라' },
    simpfee:  { folder: '만능·서류', name: '견인요금계산기' },
    docset:   { folder: '만능·서류', name: '3장 세트' },
    youtube:  { folder: '방송·정보', name: '유튜브공식채널' },
    cctv:     { folder: '출동·CCTV', name: '도로 CCTV' },
    cctvfull: { folder: '출동·CCTV', name: 'CCTV 전체화면' },
    docscan:  { folder: '만능·서류', name: '자동인식 카메라' },
    guide:    { folder: '생활·내차', name: '사용설명서' },
    feedback: { folder: '생활·내차', name: '피드백·개선 문의' },
    signup:   { folder: '생활·내차', name: '내 차 정보' },
    multi:    { folder: '출동·CCTV', name: '멀티 모니터' },
    route:    { folder: '출동·CCTV', name: '경로·지도' },
    karaoke:  { folder: '방송·정보', name: '레키 노래방' },
    voice:    { folder: '방송·정보', name: '말로 다 한다' },
    tr:       { folder: '만능·서류', name: '외국인 대화' }   /* v816p — 36차 미리보기 오버레이(#rkTr816p) */
  };
  var MENU = { reel: 1, simpfee: 1, docset: 1, youtube: 1, cctv: 1, cctvfull: 1, docscan: 1, multi: 1, route: 1, guide: 1, feedback: 1, signup: 1, karaoke: 1, cam: 1, gonow: 1, tr: 1 };
  var INAPP = { home: 1, reel: 1, simpfee: 1, docset: 1, youtube: 1, cctv: 1, docscan: 1, multi: 1, route: 1, tr: 1 };

  function q(id) { return document.getElementById(id); }
  function vis(el) {
    if (!el) return false;
    if (el.hasAttribute && el.hasAttribute('hidden')) return false;
    var cs; try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity || '1') === 0) return false;
    var r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }
  function detect() {
    if (vis(q('rkTr816p'))) return 'tr';   /* v816p — 36차 «외국인 대화» 오버레이(상단 40px 바 + 메뉴형 본문 95%) */
    if (vis(q('rk816lRoom'))) return 'voice';
    if (vis(q('goNow'))) return 'gonow';
    if (vis(q('ctCam'))) return 'cam';
    var sh = q('cctv-sheet'); if (sh && vis(sh)) return 'cctvfull';
    if (vis(q('rk816mManual'))) return 'guide';
    var fb = q('talkFb'); if (fb && fb.classList.contains('is-on') && vis(fb)) return 'feedback';
    if (vis(q('signupPanel'))) return 'signup';
    var rk = q('rkyo'); if (rk && rk.classList.contains('rkk-on') && vis(rk)) return 'karaoke';
    var v = root.getAttribute('data-view') || 'home';
    if (v === 'docset') return 'docset';
    if (v === 'simpfee') return 'simpfee';
    if (v === 'reel') return 'reel';
    if (v === 'youtube') return 'youtube';
    if (v === 'cctv') return 'cctv';
    if (v === 'multi') return 'multi';
    if (v === 'route') return 'route';
    if (v === 'docscan') return 'docscan';
    return 'home';
  }

  /* ── DOM 조각: 크럼 · 모드/새로고침 · 홈 버튼 ─────────────────────────────── */
  var HOME_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/></svg>';
  var crumb = document.createElement('div');
  crumb.id = 'rkOCrumb';
  crumb.innerHTML = '<small>홈</small><b>레키와 대화</b>';

  var extra = document.createElement('span');
  extra.id = 'rkOExtra'; extra.className = 'rk-o-extra';
  extra.innerHTML = '<button type="button" class="rk-o-mode" id="rkOModeBtn" aria-label="큰글씨·스마트 모드 전환" title="큰글씨·스마트 모드 전환">가+</button>'
    + '<button type="button" class="rk-o-refresh" id="rkORefreshBtn" aria-label="새로고침 — 최신 버전으로 다시 불러오기" title="새로고침">↻</button>';

  var homeBtn2 = document.createElement('button');
  homeBtn2.type = 'button'; homeBtn2.className = 'rk-o-home'; homeBtn2.id = 'rkOHomeBtn';
  homeBtn2.setAttribute('aria-label', '처음 화면(홈)'); homeBtn2.innerHTML = HOME_SVG;

  var fbTop = document.createElement('div');
  fbTop.id = 'rkOFbTop'; fbTop.className = 'rk-o-hd';
  fbTop.appendChild(crumb);
  fbTop.appendChild(extra);

  function bindExtra() {
    var mb = q('rkOModeBtn'); if (mb && !mb.__rkBound) { mb.__rkBound = 1; mb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); var u = q('uiModeBtn'); if (u) u.click(); syncModeBtn(); }); }
    var rb = q('rkORefreshBtn'); if (rb && !rb.__rkBound) { rb.__rkBound = 1; rb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); var r = q('refreshBtn'); if (r) r.click(); syncModeBtn(); }); }
    var hb = q('rkOHomeBtn'); if (hb && !hb.__rkBound) { hb.__rkBound = 1; hb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); goHome(); }); }
  }
  function syncModeBtn() {
    var mb = q('rkOModeBtn'); if (!mb) return;
    var big = html.classList.contains('rk-big');
    mb.textContent = big ? '스마트' : '가+';
    mb.setAttribute('aria-pressed', big ? 'true' : 'false');
    var rb = q('rkORefreshBtn'); var realR = q('refreshBtn');
    if (rb && realR) rb.classList.toggle('is-arm', realR.classList.contains('is-arm'));
  }

  /* ── 상단 바 마운트 (화면별) ──────────────────────────────────────────────── */
  function detachCommon() {
    try { if (crumb.parentNode) crumb.parentNode.removeChild(crumb); } catch (e0) {}
    try { if (extra.parentNode) extra.parentNode.removeChild(extra); } catch (e1) {}
    try { if (homeBtn2.parentNode) homeBtn2.parentNode.removeChild(homeBtn2); } catch (e2) {}
    try { if (fbTop.parentNode) fbTop.parentNode.removeChild(fbTop); } catch (e3) {}
  }
  function addHdClass(el, on) {
    if (el) el.classList.toggle('rk-o-hd', !!on);
  }
  var hdTouched = [];
  function markHd(el) { if (el && hdTouched.indexOf(el) < 0) hdTouched.push(el); return el; }
  function clearHd() {
    for (var i = 0; i < hdTouched.length; i++) { try { hdTouched[i].classList.remove('rk-o-hd'); } catch (e) {} }
    hdTouched = [];
    try { var card = document.querySelector('#talkFb .tr-fb-card'); if (card) card.classList.remove('rk-o-hd-card'); } catch (e1) {}
    try { var fbt = q('rkOFbTop'); if (fbt) fbt.classList.remove('rk-o-hd'); } catch (e2) {}
  }
  function mountTopbar(s) {
    detachCommon(); clearHd();
    var appbar = q('trAppbar');
    var mb = q('uiModeBtn');
    if (INAPP[s]) {
      if (appbar && mb && appbar.parentNode) {
        appbar.insertBefore(crumb, mb);
      } else if (appbar) {
        appbar.appendChild(crumb);
      }
      updateCrumb(s);
      return;
    }
    if (s === 'gonow') {
      var gt = document.querySelector('#goNow .gn-top');
      if (gt) {
        markHd(gt); gt.classList.add('rk-o-hd');
        var lang = q('dvLangBtn');
        gt.insertBefore(crumb, lang || null);
        gt.insertBefore(extra, lang || null);
      }
    } else if (s === 'cam') {
      var row = document.querySelector('#ctCam .ct-top-row');
      var top = q('ctCamTop');
      if (top) { markHd(top); top.classList.add('rk-o-hd'); }   /* v816q — .rk-o-hd 누락 보정(40px 상단 바 적용) */
      if (row) { row.insertBefore(crumb, q('ctCamBack') || null); row.insertBefore(extra, q('ctCamBack') || null); }
    } else if (s === 'cctvfull') {
      var hd = q('cctv-hd782');
      if (hd) {
        markHd(hd); hd.classList.add('rk-o-hd');
        hd.insertBefore(homeBtn2, hd.firstChild);
        var x = hd.querySelector('.rk782-x');
        hd.insertBefore(extra, x || null);
      }
    } else if (s === 'guide') {
      var mab = document.querySelector('#rk816mManual header.m-appbar');
      if (mab) {
        markHd(mab); mab.classList.add('rk-o-hd');
        var abr = mab.querySelector('.m-ab-r');
        if (abr) abr.insertBefore(extra, abr.firstChild);
      }
    } else if (s === 'feedback') {
      var card = document.querySelector('#talkFb .tr-fb-card');
      if (card) {
        card.classList.add('rk-o-hd-card');
        fbTop.appendChild(crumb); fbTop.appendChild(extra);
        card.insertBefore(fbTop, card.firstChild);
      }
    } else if (s === 'signup') {
      var shd = document.querySelector('#signupPanel .tr-pfld-hd');
      if (shd) {
        markHd(shd); shd.classList.add('rk-o-hd');
        shd.insertBefore(homeBtn2, shd.firstChild);
        shd.insertBefore(extra, shd.querySelector('.tr-pfld-x') || null);
      }
    } else if (s === 'karaoke') {
      var khd = document.querySelector('#rkyo .rkyo-hd');
      if (khd) {
        markHd(khd); khd.classList.add('rk-o-hd');
        khd.insertBefore(extra, q('rkyo-x') || null);
      }
    }
    if (SCREENS[s]) updateCrumb(s);
  }
  function updateCrumb(s) {
    var m = SCREENS[s] || SCREENS.home;
    var nm = m.name;
    /* v818b — 홈 뷰라도 포트폴리오 무대가 안 보이고 채팅만 쓰는 중이면 상단 제목을 «레키와 대화» 로
       (실폰 23:39 캡처: 채팅 화면인데 상단 제목 «포트폴리오 무대» 로 남아 어색) */
    if (s === 'home') {
      var chatOn = false, pfVis = false;
      try { var st = window.__talk && window.__talk.state; chatOn = !!(st && (st.started || (st.turns || 0) > 0)); } catch (eC0) {}
      try { var pf = q('pfStage'); if (pf && !pf.hidden) { var rr = pf.getBoundingClientRect(); pfVis = rr.width > 40 && rr.height > 40 && vis(pf); } } catch (eC1) {}
      if (chatOn && !pfVis) nm = '레키와 대화';
    }
    var sm = crumb.querySelector('small'), bb = crumb.querySelector('b');
    if (sm && sm.textContent !== m.folder) sm.textContent = m.folder;
    if (bb && bb.textContent !== nm) bb.textContent = nm;
    crumb.setAttribute('data-screen', s);
  }

  function goHome() {
    var s = cur;
    try {
      if (s === 'gonow') { var b = q('gnBack'); if (b) b.click(); }
      else if (s === 'cam') { var c = q('ctCamBack'); if (c) c.click(); }
      else if (s === 'cctvfull') { var xx = document.querySelector('#cctv-sheet .rk782-x'); if (xx) xx.click(); }
      else if (s === 'guide') { var gb = q('rk816mBack'); if (gb) gb.click(); }
      else if (s === 'feedback') { var fx = document.querySelector('#talkFb .tr-fb-x'); if (fx) fx.click(); }
      else if (s === 'signup') { var sx = document.querySelector('#signupPanel .tr-pfld-x'); if (sx) sx.click(); }
      else if (s === 'karaoke') { var kb = q('rkyo-back'); if (kb) kb.click(); }
      else if (s === 'voice') { var ve = q('rk816lRoomEnd'); if (ve) ve.click(); }
      else if (s === 'tr') { try { if (typeof window.__rk816pTrClose === 'function') window.__rk816pTrClose(); } catch (eTrH) {} }
      var hb = q('homeBtn'); if (hb) hb.click();
      chatOpen = false;
    } catch (e0) {}
  }

  /* ── 홈 EL-LED 이퀄라이저 (16~20px · 파랑→민트→노랑→핑크 분할 칸) ─────────── */
  var eqEl = null, eqCols = [];
  function buildEq() {
    var g = q('grabber'); if (!g || q('rkOEq')) return;
    eqEl = document.createElement('div');
    eqEl.id = 'rkOEq'; eqEl.className = 'rk-o-eled'; eqEl.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var c = 0; c < 16; c++) {
      h += '<i class="rk-o-col" data-c="' + c + '"><b class="c1"></b><b class="c2"></b><b class="c3"></b><b class="c4"></b></i>';
    }
    eqEl.innerHTML = h;
    g.appendChild(eqEl);
    eqCols = Array.prototype.slice.call(eqEl.querySelectorAll('.rk-o-col'));
  }
  var eqForced = null, eqLevels = [];
  function paintEq(levels) {
    eqLevels = levels;
    for (var c = 0; c < eqCols.length; c++) {
      var kids = eqCols[c].children, lv = levels[c] | 0;
      for (var k = 0; k < 4; k++) kids[k].classList.toggle('on', k < lv);
    }
  }
  function eqActive() {
    try {
      var chat = q('chatPane');
      if (chat && (chat.classList.contains('is-speaking') || chat.classList.contains('is-rec') || chat.classList.contains('is-listening'))) return true;
      if (root.classList.contains('rk816k-listen') || root.classList.contains('is-cont')) return true;
      var st = window.__talk && window.__talk.state && window.__talk.state();
      if (st && (st.speaking || st.rec || st.continuous)) return true;
    } catch (e0) {}
    return false;
  }
  var eqT0 = performance.now();
  function tickEq(ts) {
    if (eqEl) {
      var t = (ts - eqT0) / 1000;
      if (eqForced) {
        paintEq(eqForced);
      } else {
        var act = eqActive();
        var lv = [];
        for (var c = 0; c < 16; c++) {
          var v;
          if (act) {
            v = 0.5 + 0.5 * Math.sin(t * 7.5 + c * 0.85) * Math.sin(t * 3.1 + c * 0.37);
            v = Math.abs(v) * 4 + (c % 3 === 0 ? 0.6 : 0);
            v = Math.max(1, Math.min(4, Math.round(v)));
          } else {
            v = 0.5 + 0.5 * Math.sin(t * 1.4 + c * 0.55);
            v = Math.max(1, Math.min(2, Math.floor(v * 2) + 1));
          }
          lv.push(v);
        }
        paintEq(lv);
      }
    }
    requestAnimationFrame(tickEq);
  }

  /* ── 홈 «큰 화면» 기본 — 입력/음성 시작하면 채팅 펼침 ───────────────────── */
  var chatOpen = false;
  function applyHomeFull() {
    var on = (cur === 'home') && !chatOpen;
    html.classList.toggle('rko-home-full', on);
  }
  /* v836 fix — 「톡방」도 뒤로가기 1겹('x:rk816ochat') : 뒤로가기 1번 = 톡방 닫고 홈 캐러셀(홈 위젯 화면)
     · rkHistPushFn(extPush) 를 쓰지 않는다 — talk-mode 의 rkTabCloseNonTabExts 가 화면 전환 때
       talkExt 오버레이를 전부 닫아(closeFn 실행) 톡방이 «튕기듯» 닫히던 원인. rkStack 에 직접 1겹만 얹는다. */
  var CHAT_KEY = 'rk816ochat';
  function chatLayerSync() {
    try {
      if (cur !== 'home') return;
      var key = 'x:' + CHAT_KEY;
      var has = false;
      try { has = ((window.__talk && window.__talk.rkStack) || []).some(function (x) { return x && x.key === key; }); } catch (e0) {}
      if (chatOpen && !has) {
        if (rkDirectPush(key, function () { chatOpen = false; applyHomeFull(); try { window.__rk816oChatBack = { at: Date.now(), via: 'back' }; } catch (e1) {} })) {
          try { window.__rk816oChatLayer = { on: true, at: Date.now() }; } catch (e2) {}
        }
      } else if (!chatOpen && has) {
        if (rkDirectRemove(key)) { try { window.__rk816oChatLayer = { on: false, at: Date.now() }; } catch (e3) {} }
      }
    } catch (e) {}
  }
  function bindChatOpen() {
    try {
      var ib = q('inputBar');
      if (ib) ib.addEventListener('submit', function () { chatOpen = true; applyHomeFull(); }, true);
      var mic = q('micBtn'); if (mic) mic.addEventListener('click', function () { chatOpen = true; applyHomeFull(); });
      var cont = q('contBtn'); if (cont) cont.addEventListener('click', function () { chatOpen = true; applyHomeFull(); });
      var hb = q('homeBtn'); if (hb) hb.addEventListener('click', function () { chatOpen = false; setTimeout(applyHomeFull, 30); });
      var bg = document.querySelector('.tr-chat-head'); if (bg) bg.addEventListener('pointerdown', function () { chatOpen = true; applyHomeFull(); });
    } catch (e0) {}
  }

  /* ── LIFO 보조: 스택 조회/푸시/철회 ───────────────────────────────────────── */
  function stackHas(id) {
    try {
      var st = (window.__talk && window.__talk.rkStack) || [];
      var key = 'x:' + id;
      for (var i = 0; i < st.length; i++) if (st[i].key === key) return true;
    } catch (e0) {}
    return false;
  }
  function lifoPush(id, closeFn) {
    try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn(id, closeFn); } catch (e0) {}
  }
  function lifoWithdraw(id) {
    try { if (stackHas(id) && typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw(id); } catch (e0) {}
  }
  /* v836 fix — talkExt(extPush)를 거치지 않는 «직접 LIFO 겹».
     talk-mode 의 rkTabCloseNonTabExts 가 화면을 바꿀 때 talkExt 오버레이를 전부 closeFn 실행(겹은 유령으로 남김)
     → 음성방이 화면 전환에서 끝나고 뒤로가기가 유령 겹을 만나 먹통/튕김 되던 문제. 직접 rkStack 에만 얹는다. */
  function rkDirectPush(key, closeFn) {
    try {
      var t = window.__talk; if (!t || !t.rkStack || !(t.hal && t.hal.ready)) return false;
      var st = t.rkStack;
      for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) return false;
      st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
      try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
      try { t.__talkNavDepth = st.length; window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
      return true;
    } catch (e2) { return false; }
  }
  function rkDirectRemove(key) {
    try {
      var t = window.__talk; if (!t || !t.rkStack) return false;
      var st = t.rkStack; var idx = -1;
      for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) { idx = i; break; }
      if (idx < 0) return false;
      if (t.hal && t.hal.reverting > 0) return false;
      var wasTop = (idx === st.length - 1);
      st.splice(idx, 1);
      try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e0) {}
      if (wasTop) { try { history.back(); } catch (e1) {} }
      else { try { history.replaceState({ rkTalk: 1, d: st.length, k: st.length ? String(st[st.length - 1].key || '') : '' }, '', location.href); } catch (e2) {} }
      return true;
    } catch (e3) { return false; }
  }

  /* ④ 바로출동 «내 위치 전송» 시트 — 뒤로가기 1번 = 시트만 닫힘 */
  var GN_SHEET_ID = 'rko-gnsheet';
  function syncGonowSheet() {
    var sh = q('dvSheet');
    if (!sh) return;
    var open = vis(sh) && !sh.hidden;
    var has = stackHas(GN_SHEET_ID);
    if (open && !has) {
      lifoPush(GN_SHEET_ID, function () {
        try { var x = q('dvSheetX'); if (x) x.click(); else if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e0) {}
      });
    } else if (!open && has) {
      lifoWithdraw(GN_SHEET_ID);
    }
  }

  /* ⑤ 말로 다 한다 전면 음성방 — 뒤로가기 1번 = 방 종료 */
  var ROOM_ID = 'rko-room';
  function syncVoiceRoom() {
    var rm = q('rk816lRoom');
    var open = !!(rm && rm.classList.contains('is-on'));
    var has = stackHas(ROOM_ID);
    if (open && !has) {
      /* v836 fix — 직접 LIFO 겹(화면 전환 때 talkExt 정리로 유령 겹이 되지 않게) */
      rkDirectPush('x:' + ROOM_ID, function () {
        try { if (window.__rk816lRoom && window.__rk816lRoom.end) window.__rk816lRoom.end(); else { var e = q('rk816lRoomEnd'); if (e) e.click(); } } catch (e0) {}
      });
    } else if (!open && has) {
      rkDirectRemove('x:' + ROOM_ID);
    }
  }

  /* ⑥ 멀티 모니터 국도 CCTV 멈춤 — 미수신 안내 + 다시 시도 (거짓 LIVE 금지) */
  var mmTimers = {};
  function mmMarkStale() {
    var tiles = document.querySelectorAll('#mmGrid .tr-mm-tile');
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      var kind = t.getAttribute('data-kind') || '';
      if (kind !== 'rdcctv' && kind !== 'hwcctv') continue;
      var live = t.classList.contains('is-live') && !t.classList.contains('is-thumb');
      if (live) { t.classList.remove('rko-stale'); continue; }
      if (t.classList.contains('rko-stale')) continue;
      if (!t.querySelector('.rk-o-retry')) {
        var rb = document.createElement('button');
        rb.type = 'button'; rb.className = 'rk-o-retry'; rb.textContent = '다시 시도';
        rb.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var tile = this.parentNode; if (!tile) return;
          tile.classList.remove('rko-stale');
          var idx = tile.getAttribute('data-i');
          try { if (window.__talk && window.__talk.mm && window.__talk.mm.tiles && window.__talk.mmRender) window.__talk.mmRender(); } catch (e0) {}
          try { var full = tile.querySelector('.tr-mm-full'); if (idx == null) {} } catch (e1) {}
          scheduleStale(tile, 4000);
        });
        t.appendChild(rb);
      }
      scheduleStale(t, 4000);
    }
  }
  function scheduleStale(tile, ms) {
    if (tile.__rkOT) return;
    tile.__rkOT = setTimeout(function () {
      tile.__rkOT = 0;
      try {
        var live = tile.classList.contains('is-live') && !tile.classList.contains('is-thumb');
        if (!live && document.querySelector('#mmGrid') && root.getAttribute('data-view') === 'multi') tile.classList.add('rko-stale');
      } catch (e0) {}
    }, ms);
  }
  function resetMm() {
    var tiles = document.querySelectorAll('#mmGrid .tr-mm-tile');
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      if (t.__rkOT) { try { clearTimeout(t.__rkOT); } catch (e) {} t.__rkOT = 0; }
      t.classList.remove('rko-stale');
    }
  }

  /* ④b 내 위치 전송 버튼 GPS 불 — 잡힘=🟢 / 대기·미연결=🔴 */
  var gps = 'pending', gpsForced = null, gpsTimer = 0;
  function gpsPaint() {
    var b = q('dvSendBtn'); if (!b) return;
    var on = (gpsForced != null) ? !!gpsForced : (gps === 'on');
    b.classList.toggle('is-gps-on', on);
    b.setAttribute('data-gps', on ? 'on' : 'off');
    b.setAttribute('aria-label', '내 위치 전송 — ' + (on ? 'GPS 잡힘(초록불)' : '위치 대기·미연결(빨간불)'));
  }
  function gpsCheck() {
    if (!('geolocation' in navigator)) { gps = 'off'; gpsPaint(); return; }
    try {
      navigator.geolocation.getCurrentPosition(
        function () { gps = 'on'; gpsPaint(); },
        function () { gps = 'off'; gpsPaint(); },
        { timeout: 4000, maximumAge: 20000 }
      );
    } catch (e0) { gps = 'off'; gpsPaint(); }
  }
  function startGps() {
    gpsCheck();
    if (gpsTimer) clearInterval(gpsTimer);
    gpsTimer = setInterval(gpsCheck, 8000);
  }
  function stopGps() { if (gpsTimer) { clearInterval(gpsTimer); gpsTimer = 0; } }

  /* ── 메인 상태 동기화 ─────────────────────────────────────────────────────── */
  var cur = '';
  var lastApply = 0;
  function sync() {
    var s = detect();
    if (s !== cur) {
      var prev = cur;
      cur = s;
      html.setAttribute('data-rko', s);
      html.setAttribute('data-rko-kind', MENU[s] ? 'menu' : (s === 'home' ? 'home' : 'other'));
      root.classList.toggle('rko-menu', !!MENU[s]);
      /* v836 fix — 화면에서 홈으로 돌아올 때 chatOpen 을 강제로 끄지 않는다.
         (예전: 톡방에서 모니터·카드를 열고 뒤로가기 → chatOpen=false → 톡방이 닫히고 메인 캐러셀로 «튕김»)
         chatOpen 은 사용자가 [홈]을 누르거나(closeChat) 톡방 뒤로가기 겹('x:rk816ochat')으로만 닫힌다. */
      mountTopbar(s);
      bindExtra();
      applyHomeFull();
      if (s === 'gonow') startGps(); else stopGps();
      if (s === 'multi') setTimeout(mmMarkStale, 200); else resetMm();
    }
    if (s === 'gonow') { gpsPaint(); syncGonowSheet(); }
    try { chatLayerSync(); } catch (eChatS) {}
    if (s === 'voice' || !s || q('rk816lRoom')) syncVoiceRoom();
    syncModeBtn();
    if (s === 'home') { try { updateCrumb('home'); } catch (eCrb0) {} }   /* v818b — 채팅 중 제목 «레키와 대화» 동기 */
  }

  /* ── 초기화 ──────────────────────────────────────────────────────────────── */
  buildEq();
  try {
    var ti = q('textInput');
    if (ti && !ti.getAttribute('placeholder')) ti.setAttribute('placeholder', '글로 적어도 됩니다');
  } catch (ePh) {}
  bindChatOpen();
  // 초기 화면은 즉시 반영(크럼이 홈에 바로 보이게)
  html.setAttribute('data-rko', 'home');
  html.setAttribute('data-rko-kind', 'home');
  mountTopbar('home');
  bindExtra();
  cur = 'home';
  html.classList.add('rko-home-full');
  requestAnimationFrame(tickEq);
  // 화면 전환은 120ms 주기 + 클릭/키보드/뒤로가기 즉시
  setInterval(sync, 120);
  ['click', 'pointerup', 'keydown', 'popstate'].forEach(function (ev) {
    try { document.addEventListener(ev, function () { setTimeout(sync, 30); }, true); } catch (e0) {}
    try { window.addEventListener(ev, function () { setTimeout(sync, 30); }, true); } catch (e1) {}
  });

  window.__rk816o = {
    version: VERSION,
    screen: function () { return cur; },
    state: function () {
      return {
        version: VERSION, screen: cur, kind: MENU[cur] ? 'menu' : (cur === 'home' ? 'home' : 'other'),
        homeFull: html.classList.contains('rko-home-full'), chatOpen: !!chatOpen,
        crumb: crumb.parentNode ? (crumb.parentNode.id || crumb.parentNode.className || '') : '',
        crumbText: (crumb.innerText || '').replace(/\s+/g, ' ').trim(),
        extraIn: extra.parentNode ? (extra.parentNode.id || extra.parentNode.className || '') : '',
        gps: gpsForced != null ? (gpsForced ? 'on' : 'off') : gps,
        gpsBtn: (function () { var b = q('dvSendBtn'); return b ? b.classList.contains('is-gps-on') : null; })(),
        eq: { cols: eqCols.length, levels: eqLevels.slice(), active: eqActive() },
        lifo: (window.__talk && window.__talk.rkStack ? window.__talk.rkStack.map(function (x) { return x.key; }) : []),
        stale: document.querySelectorAll('#mmGrid .tr-mm-tile.rko-stale').length
      };
    },
    setGps: function (v) { gpsForced = (v == null) ? null : !!v; gpsPaint(); return window.__rk816o.state().gps; },
    eqTest: function (levels) { eqForced = levels || null; if (levels) paintEq(levels); return eqLevels.slice(); },
    openChat: function () { chatOpen = true; applyHomeFull(); try { chatLayerSync(); } catch (eOc) {} },
    closeChat: function () { chatOpen = false; applyHomeFull(); try { chatLayerSync(); } catch (eCc) {} },
    sync: sync
  };
})();
