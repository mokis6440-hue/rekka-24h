/*! rk-v927-fix236.js — v927 (236번) 로컬 수리 보조 레이어 (로컬 전용 · 푸시·배포 없음 · 실발송/실과금 0)
   · ② «실시간 뉴스» 타일 무반응 수리 — 전체 메뉴에서 눌러도 아무 일 없던 원인(이미 열린 유리 폴더를 다시 그려
     rkStack 길이가 그대로 → 바깥 클릭 핸들러가 패널을 닫아 홈으로 튐)을 없애고,
     KBS · YTN · 연합뉴스TV 공식 라이브를 «한 자리에서» 고르는 «실시간 뉴스» 화면(#rk927News)을 연다.
     · 채널 카드 1탭 → 기존 라이브 경로 그대로 window.__talk.openView('youtube', {raw, live}) (새 재생 로직 0)
     · 뒤로가기 LIFO: 뒤로 1번 = 실시간 뉴스 화면 닫기, 라이브 화면에서 뒤로 1번 = 실시간 뉴스 화면 복귀
   · ③ 상단 칩 겹침 해소(전체 메뉴 ✕ ↔ [전체] · 만능 카메라 닫기 ↔ [전체] · 로드뷰 톡 소리 ↔ 앞길 CCTV):
     유리 폴더 · 만능 카메라 · 레키로드뷰 · 실시간 뉴스가 열려 있는 동안 홈 상단 고정 칩
     (#rk914HomeAll «전체» · #rkV921HomeBtn «드라이브» · #pfStage .tr-pf-top «렉카연대·톡 소리»)을 숨긴다.
     → html.rk927-topoff (rk-v927-fix236.css)
   검증용 API: window.__rkV927 = { ver, state(), openLiveNews(), closeLiveNews(), pickChannel(k), tick() } */
(function () {
  'use strict';
  if (window.__rkV927 && window.__rkV927.ver === '927') return;

  var VER = '927';
  var H = document.documentElement;
  var NEWS_KEY = 'x:rk927News';
  try { H.setAttribute('data-rk927', '1'); } catch (e0) {}

  var S = { ticks: 0, open: false, opens: 0, closes: 0, picks: 0, topOff: null, lastPick: '', errors: [] };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function vis(el) {
    try {
      if (!el) return false;
      var cs = getComputedStyle(el), r = el.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05 && r.width > 1 && r.height > 1;
    } catch (e) { return false; }
  }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }

  /* ── LIFO 스택 (talk-mode rkStack 공용 · rk-v920-studio 와 같은 방식) ───────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkRemove(key) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }

  /* ── 실시간 뉴스 채널 3곳 (기존 talk-mode LIVE_TV 와 같은 라벨 · 같은 열기 경로) ── */
  var CH = [
    { k: 'kbs', label: 'KBS 실시간', name: 'KBS News', sub: 'LIVE · KBS News 24', tone: 'red', mark: 'KBS' },
    { k: 'ytn', label: 'YTN 실시간', name: 'YTN', sub: 'LIVE · YTN 24시간 뉴스', tone: 'blue', mark: 'YTN' },
    { k: 'ytv', label: '연합뉴스TV 실시간', name: '연합뉴스TV', sub: 'LIVE · 연합뉴스TV 24시간', tone: 'orange', mark: '연합' }
  ];
  var CH_BY_KEY = {};
  CH.forEach(function (c) { CH_BY_KEY[c.k] = c; });

  /* ── DOM ─────────────────────────────────────────────────────────────────── */
  function cardHtml(c) {
    return '<button type="button" class="rk927n-ch is-' + c.tone + '" data-rk927ch="' + c.k + '" aria-label="' + c.label + ' — 지금 공식 라이브 보기">'
      + '<span class="rk927n-ch-badge" aria-hidden="true">' + c.mark + '</span>'
      + '<span class="rk927n-ch-tx"><b>' + c.label + '</b><em><i class="rk927n-live-dot" aria-hidden="true"></i>' + c.sub + '</em></span>'
      + '<span class="rk927n-ch-go" aria-hidden="true">▶</span>'
      + '</button>';
  }
  function build() {
    var el = id('rk927News');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk927News'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '실시간 뉴스');
    el.innerHTML = '<div class="rk927n-bd" aria-hidden="true"></div>'
      + '<section class="rk927n-card">'
      +   '<header class="rk927n-hd">'
      +     '<span class="rk927n-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="16" rx="3"/><path d="M6 8.5h7M6 12h9M6 15.5h5"/><rect x="15.2" y="8.2" width="4.2" height="4.2" rx="1"/></svg></span>'
      +     '<div class="rk927n-ttl"><b>실시간 뉴스</b><i>KBS · YTN · 연합뉴스TV 공식 라이브</i></div>'
      +     '<button type="button" class="rk927n-x" id="rk927NewsX" aria-label="실시간 뉴스 닫기">✕</button>'
      +   '</header>'
      +   '<div class="rk927n-list">' + CH.map(cardHtml).join('') + '</div>'
      +   '<p class="rk927n-note">방송사 공식 유튜브 라이브예요 · 앱 안에서 재생이 막히면 «유튜브 앱으로 열기» 버튼이 나와요.</p>'
      + '</section>';
    (document.body || document.documentElement).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === el || t.closest('.rk927n-bd') || t.closest('#rk927NewsX')) { e.preventDefault(); closeLiveNews(false); return; }
      var ch = t.closest('[data-rk927ch]');
      if (ch) { e.preventDefault(); pickChannel(ch.getAttribute('data-rk927ch')); return; }
    });
    return el;
  }

  /* ── 열기 / 닫기 / 채널 선택 ─────────────────────────────────────────────── */
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || 'home'; } catch (e) { return 'home'; } }
  function paintSheet() {
    var el = id('rk927News'); if (!el) return;
    /* 라이브(유튜브) 화면이 위에 열려 있으면 이 화면은 잠시 숨긴다 — 뒤로 돌아오면 다시 보인다(LIFO) */
    var show = !!S.open && viewNow() === 'home';
    if (el.hidden !== !show) el.hidden = !show;
    try { H.classList.toggle('rk927-news-on', show); } catch (e0) {}
  }
  function openLiveNews() {
    build();
    if (!S.open) {
      /* 유리 폴더(전체 메뉴)에서 눌렀을 때: 다른 타일(view:*)과 똑같이 유리 폴더는 조용히 닫는다 */
      try { if (window.__talk && typeof window.__talk.closeGlassPanel === 'function') window.__talk.closeGlassPanel(true); } catch (e1) {}
      try { if (typeof window.__talk.closeQuickPanels === 'function') window.__talk.closeQuickPanels(true); } catch (e1b) {}
      /* 다른 화면 위에서 불렸으면 홈으로 온 뒤 연다 */
      try { if (viewNow() !== 'home' && window.__talk && typeof window.__talk.openView === 'function') window.__talk.openView('home', { raw: '' }); } catch (e1c) {}
      S.open = true; S.opens++;
      paintSheet();
      stkPush(NEWS_KEY, function () { closeLiveNews(true); });
      try { window.__talkLiveNews = { at: now(), open: true, labels: CH.map(function (c) { return c.label; }) }; } catch (e2) {}
    }
    return true;
  }
  function closeLiveNews(fromHist) {
    if (!S.open) return false;
    S.open = false;
    paintSheet();
    if (!fromHist) stkRemove(NEWS_KEY);
    S.closes++;
    try { window.__talkLiveNews = { at: now(), open: false }; } catch (e0) {}
    return true;
  }
  function pickChannel(k) {
    var c = CH_BY_KEY[k]; if (!c) return false;
    S.picks++; S.lastPick = k;
    /* 기존 라이브 경로 그대로 — 유튜브 뷰 위에 라이브 화면이 열린다. 실시간 뉴스 겹은 스택 아래에 남아
       뒤로가기 1번 = 실시간 뉴스 화면 복귀(LIFO) */
    var ok = false;
    try {
      if (window.__talk && typeof window.__talk.openView === 'function') {
        window.__talk.openView('youtube', { raw: c.label, live: k });
        ok = true;
      }
    } catch (e0) { logErr('pick', e0); }
    try { window.__talkLiveNewsPick = { k: k, label: c.label, at: now(), ok: ok }; } catch (e1) {}
    return ok;
  }

  /* ── ③ 상단 칩 겹침 해소 — 유리 폴더 · 만능 카메라 · 레키로드뷰 · 실시간 뉴스 동안 홈 칩 숨김 ── */
  function overlayOnNow() {
    try {
      var gp = id('glassPop'); if (gp && !gp.hidden) return true;
      var cam = id('ctCam'); if (cam && !cam.hidden) return true;
      if (H.classList.contains('rk872-on')) return true;
      var rv = id('rk872Root'); if (rv && !rv.hidden) return true;
      if (S.open) return true;
    } catch (e0) {}
    return false;
  }
  function syncTopOff() {
    var off = overlayOnNow();
    if (off !== S.topOff) {
      S.topOff = off;
      try { H.classList.toggle('rk927-topoff', off); } catch (e1) {}
      try { window.__rk927TopOff = { on: off, at: now() }; } catch (e2) {}
    }
    return off;
  }

  /* ── 238번 — 음성대화방(말로 다 한다) 하단 «한 자리 상태 알약» — LED 점 + 글씨 1개만 상황따라 교체 ──
     · 기본/고속(대기·엔진) → 듣는중 → 생각중 → 답변중 : 동시에 3개를 늘어놓지 않고 한 글자만 바뀐다.
     · 왼쪽 작은 LED 점(8px · 과한 glow 금지) v945 (322번·349번): 듣는중 코랄레드 #F43F5E · 생각중 퍼플 #A855F7 · 답변중 민트시안 #14B8A6 · 기본/고속 파랑 */
  var VLAB = { listen: '듣는중', think: '생각중', speak: '답변중', fast: '고속', basic: '기본' };
  var VK = '';
  function ensureVoicePill() {
    var root = id('rk104Root'); if (!root) return null;
    var strip = q('.rk104-strip', root); if (!strip) return null;
    var pill = id('rk927vState');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'rk927vState'; pill.className = 'rk927v-state';
      pill.setAttribute('role', 'status'); pill.setAttribute('aria-live', 'polite'); pill.setAttribute('aria-label', '레키 상태: 듣는중');
      pill.innerHTML = '<i class="rk927v-led" aria-hidden="true"></i><b class="rk927v-tx" id="rk927vTx">듣는중</b>';
      strip.appendChild(pill);
    }
    return pill;
  }
  function voicePillTick() {
    var root = id('rk104Root'); if (!root) return;
    if (root.hidden) return;
    var pill = ensureVoicePill(); if (!pill) return;
    var st = {}; try { st = (window.__talk && window.__talk.state) || {}; } catch (e0) {}
    var eng = (root.getAttribute('data-engine') === 'basic') ? 'basic' : 'fast';
    var k;
    if (st.speaking) k = 'speak';
    else if (st.thinking || st.busy) k = 'think';
    else if (st.rec) k = 'listen';
    else k = eng;                      /* 듣고 있지 않을 때(대기·음소거)는 엔진 모드 글씨: 고속 / 기본 */
    if (k !== VK || pill.getAttribute('data-k') !== k) {
      VK = k;
      try { pill.setAttribute('data-k', k); } catch (e1) {}
      var tx = id('rk927vTx'); if (tx) tx.textContent = VLAB[k];
      try { pill.setAttribute('aria-label', '레키 상태: ' + VLAB[k]); } catch (e2) {}
    }
  }

  /* ── ① 보조 — 도로 CCTV 5분할(#rk869Root)이 화면을 덮은 동안, 뒤에 숨어 있는 4+1 시트(#cctv-sheet)·상황실
     (rk-room-v773)이 같은 스트림을 또 붙여 동시 연결이 4+4+1=9창으로 늘지 않게 잠시 멈춘다(동시 재생 최대 4창 약속).
     · 화면을 덮은 5분할이 사라지고 4+1 시트가 다시 보이면 4+1 방은 원래대로 돌린다. ── */
  function stopSheetMain() {
    try { if (window.rkCctv && window.rkCctv.hls) { try { window.rkCctv.hls.destroy(); } catch (e0) {} window.rkCctv.hls = null; } } catch (e1) {}
    try { var v = id('cctv-video'); if (v) { v.pause(); try { v.removeAttribute('src'); v.load(); } catch (e2) {} } } catch (e3) {}
  }
  function cctvPlayWrap() {
    /* 5분할(#rk869Root)이 화면을 덮은 동안은 메인 1화면(rkCctvPlay)이 스트림을 다시 붙이지 못하게 막는다 */
    try {
      if (window.rkCctvPlay && !window.rkCctvPlay.__rk927w) {
        var op = window.rkCctvPlay;
        var wp = function () { if (H.classList.contains('rk869-on')) return false; return op.apply(this, arguments); };
        wp.__rk927w = 1; window.rkCctvPlay = wp;
      }
    } catch (e0) {}
  }
  function cctvRoomHold() {
    try {
      installStreamGate();
      if (!H.classList.contains('rk869-on')) { S.cctvHeld = false; return; }
      /* ① 뒤에 깔린 4+1 상황실(rk-room-v773)·메인 1화면(rkCctvPlay)을 잠시 닫아 둔다 — 5분할 4창 + 4+1 4창 + 메인 1창 = 9창으로 늘지 않게 */
      var R = window.rkRoomState ? window.rkRoomState() : null;
      if (R && R.on && typeof window.rkRoomSet === 'function') { try { window.rkRoomSet(false); } catch (e0) {} }
      if (!S.cctvHeld) { S.cctvHeld = true; stopSheetMain(); }
      cctvPlayWrap();
    } catch (e3) {}
  }

  /* ── ① 보조2 — 5분할(#rk869Root)이 화면을 덮은 동안에는 «다른(숨은) 옛 CCTV 렌더러»(톡뷰 카드 그리드 talk-mode
     buildCctvCard · rk-v847 cctvRender · rk-v853 cctvCardRelease · 2창 duo · 4+1 상황실)가 같은 스트림을 또 붙이지
     못하게 Hls.loadSource · video.src 를 잠근다. 5분할 자기 타일(attachTile)은 __rk927Own 로 통과. ── */
  function cctvGateOn() {
    try {
      if (H.classList.contains('rk869-on')) return true;
      var T = window.__talk;
      if (T && T.state && T.state.view === 'cctv') return true;
      /* 화면 전환이 state.view 보다 먼저 그려지는 순간(개장 직후) — 옛 CCTV 보기 판(.tr-view-cctv)이 보이면 이미 CCTV 화면 */
      var vc = q('.tr-view-cctv');
      if (vc && vc.offsetParent !== null) { var r = vc.getBoundingClientRect(); if (r.width > 10 && r.height > 10) return true; }
      return false;
    } catch (e) { return false; }
  }
  function installStreamGate() {
    try {
      var Hls = window.Hls;
      if (Hls && Hls.prototype && !Hls.prototype.__rk927Gate) {
        var ol = Hls.prototype.loadSource;
        if (typeof ol === 'function') {
          var nl = function (u) {
            try {
              if (!window.__rk927Own && cctvGateOn()) { S.gateBlocked = (S.gateBlocked || 0) + 1; return; }
            } catch (e0) {}
            return ol.apply(this, arguments);
          };
          nl.__rk927Gate = 1;
          Hls.prototype.loadSource = nl;
        }
      }
    } catch (e1) {}
    try {
      if (!S.srcGate) {
        var d = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
        if (d && d.set) {
          Object.defineProperty(HTMLMediaElement.prototype, 'src', {
            configurable: true,
            get: function () { return d.get.call(this); },
            set: function (v) {
              try {
                if (!window.__rk927Own && cctvGateOn() && typeof v === 'string' && v.indexOf('/api/cctv/stream') >= 0) { S.gateBlocked = (S.gateBlocked || 0) + 1; return; }
              } catch (e0) {}
              return d.set.call(this, v);
            }
          });
          S.srcGate = true;
        }
      }
    } catch (e2) {}
  }

  /* ── 239번 — 레키 톡방(1:1 대화방) 머리줄 정리 + 구슬 레키 «가운데 대기 · 자유 드래그 · 쉬면 중앙 복귀» ── */
  var orbRestSince = 0;
  function chatClean() {
    try {
      if (!H.classList.contains('rk71-min')) return;
      var idb = q('#chatPane .rk71-head .rk71-id');
      if (!idb) return;
      var kids = idb.children;
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        /* v929 (249-1) — 239번에 숨겼던 머리줄을 되돌린다: 레키 아바타(img)와 «레키» 이름 칩(.rk71-id-tx)은 항상 보이게 */
        if (k.style.getPropertyValue('display') === 'none' && k.style.getPropertyPriority('display') === 'important') {
          k.style.removeProperty('display');
        }
      }
      /* «온라인» 상태 줄만 숨기고 «레키» 이름·«레키 외출 중» 문패·고속 모드 배지는 그대로 보인다 */
      var sp = q('.rk71-id-tx > span', idb);
      if (sp) {
        var cls = String(sp.className || '');
        if (cls.indexOf('rk926-awaytx') < 0 && cls.indexOf('rk71-mode') < 0) {
          if (sp.style.getPropertyValue('display') !== 'none') sp.style.setProperty('display', 'none', 'important');
        }
      }
    } catch (e0) {}
  }
  function orbChatIdle() {
    try {
      if (!H.classList.contains('rk71-min')) { orbRestSince = 0; return; }
      var T = window.__rkOrb; if (!T || typeof T.state !== 'function') return;
      if (T.state().view !== 'chat') { orbRestSince = 0; return; }
      var st = T.state();
      if (st.drag || st.mode !== 'user') { orbRestSince = 0; return; }
      /* 손을 떨었고 도크 밖 «user» 자리 → 가만히 쉬면(2.2초) 다시 가운데 대기 자리로 */
      if (!orbRestSince) orbRestSince = Date.now();
      if (Date.now() - orbRestSince >= 2200 && typeof T.returnDock === 'function') {
        orbRestSince = 0;
        S.orbReturns = (S.orbReturns || 0) + 1;
        try { T.returnDock('rk927-idle'); } catch (e1) {}
      }
    } catch (e2) {}
  }

  /* ── 240번 — «내 정보» 화면 맨 위 원터치 서류 3버튼: 구난·특수작업 동의서 · 표준 요금표 · 표준 요금 계산서 ──
     한 번 누르면 바로 그 화면이 100% 로 열린다(기존 docset 3장 세트는 그대로). */
  var RKD = { doc: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#f59e0b"/><path d="M6.4 4.4h7.4l4 4v11.2H6.4z" fill="#fff"/><path d="M13.6 4.4v4.2h4.2" fill="none" stroke="#f59e0b" stroke-width="1.6"/><path d="M9 12.4h6M9 15.6h4.4" stroke="#f59e0b" stroke-width="1.7" stroke-linecap="round"/></svg>', pen: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#38bdf8"/><path d="M5.4 16.9l1.1-4 7-7a1.9 1.9 0 0 1 2.7 0l1.9 1.9a1.9 1.9 0 0 1 0 2.7l-7 7-4 1.1z" fill="#fff"/><path d="m13.6 6.6 3.8 3.8" stroke="#0284c7" stroke-width="1.6"/></svg>', list: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#8b5cf6"/><rect x="6" y="4.6" width="12" height="14.8" rx="2.2" fill="#fff"/><path d="M8.8 9h6.4M8.8 12h6.4M8.8 15h4" stroke="#7c3aed" stroke-width="1.7" stroke-linecap="round"/></svg>', bill: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#0ea5e9"/><path d="M6.6 4.4h10.8v15.2l-2.7-1.8-2.7 1.8-2.7-1.8-2.7 1.8z" fill="#fff"/><path d="M9.2 9.2h5.6M9.2 12.6h5.6" stroke="#0284c7" stroke-width="1.7" stroke-linecap="round"/></svg>' };
  function ensureMyDocs() {
    try {
      var body0 = id('rkHubHubBody'); if (!body0) return;
      var have = id('rk927MyDocs');
      /* v929b (254번) — 관리자 모드 ON 이면 «관리자 전용 메뉴» 가 맨 위 1번 자리(순서는 v916 orderCards916 이 소유) → 여기서 맨 앞으로 당기지 않는다 */
      var admOn = false; try { admOn = !!(window.__rk909Admin && window.__rk909Admin.state && window.__rk909Admin.state().admin); } catch (eAdm) {}
      /* v942f (312번) — «관리자 모드» 박스(#rk925AdminBox)가 잠금 상태에서도 맨 위 1번 자리 → 그 바로 뒤에 둔다 */
      if (have) {
        if (!admOn) {
          var top0 = body0.firstElementChild;
          if (top0 && top0.id === 'rk925AdminBox') { if (top0.nextElementSibling !== have) { try { body0.insertBefore(have, top0.nextElementSibling); } catch (eMv0) {} } }
          else if (top0 !== have) { try { body0.insertBefore(have, top0); } catch (eMv) {} }
        }
        return;
      }
      var body = body0;
      var sec = document.createElement('section');
      sec.id = 'rk927MyDocs'; sec.className = 'rk101-pcard rk927-docs';
      sec.setAttribute('aria-label', '원터치 서류 — 구난·특수작업 동의서 · 표준 요금표 · 표준 요금 계산서');
      sec.innerHTML = '<div class="rk927-docs-hd"><span class="rk927-docs-hico" aria-hidden="true">' + RKD.doc + '</span><b>원터치 서류</b><em>한 번 누르면 바로 열려요</em></div>'
        + '<button type="button" class="rk927-doc-btn" id="rk927DocConsent" data-rk927doc="consent">'
        +   '<span class="rk927-doc-ic" aria-hidden="true">' + RKD.pen + '</span>'
        +   '<span class="rk927-doc-tx"><b>구난·특수작업 동의서</b><em>현장 서명 · 바로 쓰는 공식 양식</em></span>'
        +   '<span class="rk927-doc-go" aria-hidden="true">›</span>'
        + '</button>'
        + '<button type="button" class="rk927-doc-btn" id="rk927DocFee" data-rk927doc="fee">'
        +   '<span class="rk927-doc-ic" aria-hidden="true">' + RKD.list + '</span>'
        +   '<span class="rk927-doc-tx"><b>표준 요금표</b><em>국토교통부 기준 · 한눈에 보기</em></span>'
        +   '<span class="rk927-doc-go" aria-hidden="true">›</span>'
        + '</button>'
        + '<button type="button" class="rk927-doc-btn" id="rk927DocInvoice" data-rk927doc="invoice">'
        +   '<span class="rk927-doc-ic" aria-hidden="true">' + RKD.bill + '</span>'
        +   '<span class="rk927-doc-tx"><b>표준 요금 계산서</b><em>공식 양식 · 1원 단위까지</em></span>'
        +   '<span class="rk927-doc-go" aria-hidden="true">›</span>'
        + '</button>';
      /* 맨 위(인결 상태 카드 바로 위) — 들어가자마자 보이는 첫 카드 */
      var first = body.firstElementChild;
      var admOn2 = false; try { admOn2 = !!(window.__rk909Admin && window.__rk909Admin.state && window.__rk909Admin.state().admin); } catch (eAdm2) {}
      if (admOn2) { body.appendChild(sec); }
      else if (first && first.id === 'rk925AdminBox') { body.insertBefore(sec, first.nextElementSibling || null); }
      else if (first && first.id !== 'rk909AdminMenu') body.insertBefore(sec, first); else body.appendChild(sec);
      sec.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-rk927doc]') : null;
        if (!t) return;
        e.preventDefault(); e.stopPropagation();
        openMyDoc(t.getAttribute('data-rk927doc'));
      });
    } catch (e0) {}
  }
  function openMyDoc(k) {
    k = (k === 'consent' || k === 'invoice') ? k : 'fee';
    var ok = false; var how = '';
    try {
      var T = window.__talk;
      if (T && typeof T.openDocSet === 'function') { var r = T.openDocSet(k); ok = (r !== false); how = 'openDocSet'; }
      if (!ok && T && typeof T.openView === 'function') { T.openView('docset', { dsPage: k, raw: '' }); ok = true; how = 'openView'; }
    } catch (e0) {}
    if (ok) { S.docOpens = (S.docOpens || 0) + 1; S.docLast = { k: k, how: how, at: Date.now() }; }
    try { window.__rk927DocOpen = { k: k, ok: ok, how: how, at: Date.now(), view: (window.__talk && window.__talk.state && window.__talk.state.view) || '' }; } catch (e1) {}
    return ok;
  }
  function tick() {
    S.ticks++;
    try { paintSheet(); } catch (e0) {}
    try { syncTopOff(); } catch (e1) {}
    try { voicePillTick(); } catch (e2) {}
    try { cctvRoomHold(); } catch (e3) {}
    try { chatClean(); } catch (e4) {}
    try { orbChatIdle(); } catch (e5) {}
    try { ensureMyDocs(); } catch (e6) {}
  }

  document.addEventListener('keydown', function (e) {
    if (e && e.key === 'Escape' && S.open && viewNow() === 'home') {
      try { e.preventDefault(); } catch (e0) {}
      closeLiveNews(false);
    }
  });

  function init() {
    tick();
    try { setInterval(tick, 200); } catch (e0) {}
    setTimeout(tick, 500); setTimeout(tick, 1400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rkV927 = {
    ver: VER,
    state: function () {
      var el = id('rk927News');
      return {
        ver: VER, ticks: S.ticks, open: S.open, opens: S.opens, closes: S.closes, picks: S.picks, lastPick: S.lastPick,
        sheet: el ? { hidden: el.hidden, vis: vis(el) } : null,
        topOff: !!S.topOff, topOffEls: {
          homeAll: (function () { var e = id('rk914HomeAll'); return e ? vis(e) : null; })(),
          drive: (function () { var e = id('rkV921HomeBtn'); return e ? vis(e) : null; })(),
          top: (function () { var e = q('#pfStage .tr-pf-top'); return e ? vis(e) : null; })(),
          snd: (function () { var e = id('rk860xSndBtn'); return e ? vis(e) : null; })()
        },
        lastPickInfo: window.__talkLiveNewsPick || null,
        voice: (function () {
          var r = id('rk104Root'), p = id('rk927vState');
          if (!r) return null;
          return { on: !r.hidden || H.classList.contains('rk104-on'), state: r.getAttribute('data-state'), engine: r.getAttribute('data-engine'),
            k: p ? p.getAttribute('data-k') : '', label: (id('rk927vTx') || {}).textContent || '', pillVis: p ? vis(p) : false };
        })(),
        cfm: { held: !!S.cctvHeld, gateBlocked: S.gateBlocked || 0, srcGate: !!S.srcGate },
        docs: { opens: S.docOpens || 0, last: S.docLast || null, card: !!id('rk927MyDocs'), btns: document.querySelectorAll('#rk927MyDocs .rk927-doc-btn').length },
        chat: (function () {
          var o = (window.__rkOrb && typeof window.__rkOrb.state === 'function') ? window.__rkOrb.state() : null;
          var idb = q('#chatPane .rk71-head .rk71-id');
          var ir = null; try { ir = idb ? idb.getBoundingClientRect() : null; } catch (eR0) {}
          return { min: H.classList.contains('rk71-min'), orbReturns: S.orbReturns || 0,
            orb: o ? { view: o.view, mode: o.mode, k: o.k, x: o.x, y: o.y, atDock: o.atDock, dock: o.dock, drag: o.drag, chatAway: o.chatAway } : null,
            idRect: ir ? [Math.round(ir.left), Math.round(ir.top), Math.round(ir.width), Math.round(ir.height)] : null };
        })(),
        stack: (function () { try { return (window.__talk.rkStack || []).map(function (x) { return x.key; }); } catch (e) { return []; } })(),
        view: (function () { try { return window.__talk.state.view; } catch (e) { return ''; } })(),
        errors: S.errors.slice(-5)
      };
    },
    openLiveNews: openLiveNews, closeLiveNews: closeLiveNews, pickChannel: pickChannel, openMyDoc: openMyDoc, tick: tick
  };
})();
