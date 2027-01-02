/* ══════════════════════════════════════════════════════════════════════════════
   rk-v860z.js — v860z 로컬 미리보기 (커밋·푸시·배포 금지 · sw.js 승격 금지 · Worker 배포 금지)
     기준: work/wt-v804 ad8c674 (v860y)
     45번 — 모든 화면 핀치 줌 기본 ON(viewport 허용) · 좌우 < > 스와이프 화살표 작고 연하게(CSS) ·
            홈 화면 글자크기 «가 보통» 고정(안쪽 화면만 가 크게) · 레키 기사님 흰 원판 연하게
     62번 — 홈 위젯(9장 부채꼴/카드) 순서 직접 바꾸기 UI(◀ ▶ + 드래그 · localStorage 저장 · 초기화)
     63번 — 누적 투명 VP9 alpha .webm 12편(rain_drops·searching 포함) 음성 대화방·톡방 상황별 반응
     64번 — 만능 카메라 최종: 하단 4버튼 [갤러리][● 촬영][🎙 음성][메뉴] · 반투명 유리 바둑판 [메뉴] ·
            하단 썸네일 트레이(자동 누적) · 단일 결과 시트(● 분석결과 불빛 점 · 음성 기본 OFF 글로우 스위치 ·
            본문 세로 스크롤 · [저장][다시 찍기][패스/삭제][닫기] · 카드 포개기 금지 · LIFO)
     65번 — 3지점 경유(비봉→매송→목감) · «들려서» 유튜브 오분기 차단 · 11톤 거리 미확인 안내/원문 action 버그 ·
            단순 질문 접수번호·동의서 자동 생성 금지 · 홈버튼/뒤로가기 LIFO · #1381 스트림 실패 재시도/갤러리 ·
            #1382/#1383 위치 추정/이전 표시 + 다시 알려줘 최신 GPS 강제 · #1389 렉카 콜미 1599-4984 직결
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk860z) return;
  var V = '860z';
  var H = document.documentElement;
  try { H.setAttribute('data-rk860z', '1'); } catch (eH0) {}
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var VISION_URL = API + '/api/vision';
  var GEO_WHERE = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var TTS_KEY = 'rk860z_camtts_v1';
  var AUTO_KEY = 'rk860z_camauto_v1';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function st() { try { var t = T(); return (t && t.state) || {}; } catch (e) { return {}; } }
  function rootEl() { return id('talkRoot') || H; }
  function viewName() { try { var s = st(); return s.view || rootEl().getAttribute('data-view') || 'home'; } catch (e) { return 'home'; } }
  function roleLog(k, v) { try { Z.logs.push({ k: k, v: v, at: now() }); if (Z.logs.length > 60) Z.logs.shift(); } catch (e) {} }

  /* ══ LIFO 스택 (talk-mode rkStack 공용 — rk-v834 와 같은 형식) ═════════════ */
  function stackPath() { try { return T().rkStack.map(function (x) { return x.key; }); } catch (e) { return []; } }
  function stackHas(key) { try { return T().rkStack.some(function (x) { return x && x.key === key; }); } catch (e) { return false; } }
  function stackPush(key, closeFn) {
    var t = T(); if (!t || !t.rkStack) return -1;
    var s = t.rkStack, i = -1;
    for (var k = 0; k < s.length; k++) if (s[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') s[i].closeFn = closeFn; return i; }
    s.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: s.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = s.length; window.__talkNavPath = stackPath(); } catch (e1) {}
    return s.length - 1;
  }
  function stackRemove(key) {
    var t = T(); if (!t || !t.rkStack) return false;
    var s = t.rkStack, i = -1;
    for (var k = 0; k < s.length; k++) if (s[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === s.length - 1);
    s.splice(i, 1);
    try { window.__talkNavDepth = s.length; window.__talkNavPath = stackPath(); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }

  var Z = {
    logs: [],
    bigWanted: true,
    home: { orderOpen: false, dragKey: '' },
    loc: null,
    cam: {
      active: false, openAt: 0, prevIds: [], sheetOpen: false, curId: '', curIdx: -1,
      menuOpen: false, autoOpen: true, tts: false, reqSeq: 0, results: {}, spokenId: '',
      errShown: false, retries: 0, retrying: 0, keepRetry: 0, pendingIds: [], sheetState: ''
    },
    quoteGuardUntil: 0
  };
  try { Z.cam.tts = localStorage.getItem(TTS_KEY) === '1'; } catch (e0) {}
  try { Z.cam.autoOpen = localStorage.getItem(AUTO_KEY) !== '0'; } catch (e1) {}
  Z.bigWanted = true;

  /* ══════════════════════════════════════════════════════════════════════════
     45 — 홈 «가 보통» 고정 · 핀치 줌 · 기사님 원판 연하게
     ══════════════════════════════════════════════════════════════════════════ */
  var TXT_LB = { sm: '가 작게', md: '가 보통', lg: '가 크게' };
  function tickHomeFont() {
    var onHome = (viewName() === 'home');
    var btn = id('uiModeBtn');
    if (onHome) {
      if (H.classList.contains('rk-big')) { Z.bigWanted = true; H.classList.remove('rk-big'); }
      if (H.getAttribute('data-rk860z-home') !== '1') H.setAttribute('data-rk860z-home', '1');
      /* 홈은 항상 «가 보통» 타이포(md)로 고정 · 안쪽 화면만 사용자 선택(가 크게/작게) */
      if (H.getAttribute('data-rk847-txt') !== 'md') H.setAttribute('data-rk847-txt', 'md');
      if (btn) {
        if (!btn.classList.contains('rk860z-homefont')) btn.classList.add('rk860z-homefont');
        if (btn.getAttribute('aria-label') !== '글자크기 가 보통 고정 (홈)') btn.setAttribute('aria-label', '글자크기 가 보통 고정 (홈)');
      }
    } else {
      if (H.getAttribute('data-rk860z-home') === '1') H.removeAttribute('data-rk860z-home');
      if (btn && btn.classList.contains('rk860z-homefont')) btn.classList.remove('rk860z-homefont');
      var wantBig = true, curTxt = 'lg';
      try {
        if (window.__rk847 && window.__rk847.state) { var rs = window.__rk847.state(); curTxt = rs.txt || 'lg'; wantBig = (curTxt === 'lg'); }
      } catch (e0) { wantBig = !!Z.bigWanted; }
      if (H.getAttribute('data-rk847-txt') !== curTxt) H.setAttribute('data-rk847-txt', curTxt);
      if (wantBig && !H.classList.contains('rk-big')) H.classList.add('rk-big');
      if (!wantBig && H.classList.contains('rk-big')) H.classList.remove('rk-big');
    }
    /* 레키 기사님 뒤 연한 흰 원판 → 더 투명하게 */
    try {
      qa('#dvDrvG > circle').forEach(function (c) {
        if (c.getAttribute('fill') !== 'rgba(255,255,255,.16)') c.setAttribute('fill', 'rgba(255,255,255,.16)');
      });
    } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     62 — 홈 위젯 순서 직접 바꾸기
     ══════════════════════════════════════════════════════════════════════════ */
  function widgetMeta(key) {
    var it = null; try { var t = T(); it = t && t.PF_DECK_INDEX && t.PF_DECK_INDEX[key]; } catch (e0) {}
    if (!it) it = { label: key, sub: '' };
    return { key: key, label: it.label || key, sub: it.sub || '', ico: it.ico || 'i-book', emoji: it.emoji || '', grad: it.grad || 'rgba(125,211,252,.22)' };
  }
  function orderKeys() {
    try { var s = window.__rk834 && window.__rk834.state ? window.__rk834.state() : null; if (s && s.on && s.on.length) return s.on.slice(); } catch (e0) {}
    try { var st0 = T(); if (st0 && st0.PF_VISIBLE_ORDER) return st0.PF_VISIBLE_ORDER.slice(); } catch (e1) {}
    return qa('#pfDeck .tr-pf-card[data-pf]').filter(function (c) { return !c.classList.contains('is-hidden'); }).map(function (c) { return c.getAttribute('data-pf'); });
  }
  function tickHomeOrderBtn() {
    /* v907 (2026-12-31 13:35 통화 지시) — 홈 «⇄ 순서 바꾸기» 알약 완전 삭제(버튼·문자열·기능 0) */
    var btn = id('rk860zOrderBtn');
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
  }
  function ensureOrderSheet() {
    var el = id('rk860zOrder');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk860zOrder'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '홈 위젯 순서 바꾸기');
    el.innerHTML = '<div class="z-ord-card">'
      + '<div class="z-ord-hd"><div><b>홈 위젯 순서 바꾸기</b><span>◀ ▶ 버튼 또는 카드를 꾹 눌러 끌어서 순서를 바꿔요 · 바로 홈에 적용·이 폰에 저장</span></div><button type="button" class="z-ord-x" id="rk860zOrdX" aria-label="홈 위젯 순서 바꾸기 닫기">✕</button></div>'
      + '<div class="z-ord-list" id="rk860zOrdList"></div>'
      + '<div class="z-ord-foot"><button type="button" class="warn" id="rk860zOrdReset">기본값으로 되돌리기</button><button type="button" class="main" id="rk860zOrdDone">완료</button></div>'
      + '</div>';
    el.addEventListener('click', onOrderClick);
    (document.body || H).appendChild(el);
    return el;
  }
  function renderOrderList() {
    var el = id('rk860zOrder'); if (!el) return;
    var list = id('rk860zOrdList'); if (!list) return;
    var keys = orderKeys();
    list.innerHTML = keys.map(function (k, i) {
      var m = widgetMeta(k);
      var art = m.emoji ? esc(m.emoji) : '<svg width="15" height="15" aria-hidden="true"><use href="#' + esc(m.ico) + '"/></svg>';
      return '<div class="z-ord-row" data-zord="' + esc(k) + '" data-zidx="' + i + '" draggable="false">'
        + '<span class="z-ord-grip" aria-hidden="true">⠿</span>'
        + '<span class="z-ord-ico" style="background:' + esc(m.grad) + '" aria-hidden="true">' + art + '</span>'
        + '<span class="z-ord-tx"><b>' + esc(m.label) + '</b><span>' + esc(m.sub) + '</span></span>'
        + '<span class="z-ord-num" aria-hidden="true">' + (i + 1) + '</span>'
        + '<button type="button" class="z-ord-mv" data-zmv="' + esc(k) + '" data-zdir="-1" aria-label="' + esc(m.label) + ' 앞으로 이동"' + (i <= 0 ? ' disabled' : '') + '>◀</button>'
        + '<button type="button" class="z-ord-mv" data-zmv="' + esc(k) + '" data-zdir="1" aria-label="' + esc(m.label) + ' 뒤로 이동"' + (i >= keys.length - 1 ? ' disabled' : '') + '>▶</button>'
        + '</div>';
    }).join('');
    var sum = q('.z-ord-hd span', el);
    if (sum) sum.textContent = '지금 홈 카드 ' + keys.length + '장 · ◀ ▶ 버튼 또는 카드를 꾹 눌러 끌어서 순서를 바꿔요 · 바로 홈에 적용·이 폰에 저장';
  }
  function openOrder() {
    var el = ensureOrderSheet(); if (!el) return false;
    if (!el.hidden) return true;
    renderOrderList(); el.hidden = false; Z.home.orderOpen = true;
    stackPush('rk860z-order', function () { closeOrder(true); });
    try { window.__rk860zOrder = { open: true, keys: orderKeys(), at: now() }; } catch (e0) {}
    return true;
  }
  function closeOrder(fromStack) {
    var el = id('rk860zOrder'); if (!el || el.hidden) return false;
    el.hidden = true; Z.home.orderOpen = false; Z.home.dragKey = '';
    if (!fromStack) stackRemove('rk860z-order');
    try { window.__rk860zOrder = { open: false, keys: orderKeys(), at: now() }; } catch (e0) {}
    return true;
  }
  function moveWidget(key, keyTo, dir) {
    var st834 = window.__rk834 && window.__rk834.state ? window.__rk834.state() : null;
    if (!st834) return false;
    var keys = st834.on.slice();
    var i = keys.indexOf(key); if (i < 0) return false;
    var j = (keyTo != null) ? keys.indexOf(keyTo) : (i + dir);
    if (j < 0 || j >= keys.length || i === j) return false;
    var step = (j > i) ? 1 : -1;
    var ok = true;
    while (i !== j) {
      if (typeof window.__rk834.moveKey === 'function') ok = window.__rk834.moveKey(key, step);
      i += step;
      if (!ok) break;
    }
    renderOrderList();
    try { window.__rk860zOrderLast = { key: key, to: j, keys: orderKeys(), at: now() }; } catch (e0) {}
    return ok;
  }
  function onOrderClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk860zOrdX') || t.closest('#rk860zOrdDone')) { e.preventDefault(); e.stopPropagation(); closeOrder(false); return; }
    if (t.closest('#rk860zOrdReset')) {
      e.preventDefault(); e.stopPropagation();
      try { if (window.__rk834 && window.__rk834.resetHomeWidget) window.__rk834.resetHomeWidget(); } catch (e0) {}
      renderOrderList();
      try { window.__rk860zOrderReset = { keys: orderKeys(), at: now() }; } catch (e1) {}
      return;
    }
    var mv = t.closest('[data-zmv]');
    if (mv) {
      e.preventDefault(); e.stopPropagation();
      moveWidget(mv.getAttribute('data-zmv'), null, Number(mv.getAttribute('data-zdir')) || 1);
      return;
    }
  }
  /* 드래그 순서 바꾸기 — 포인터(터치/마우스)로 행을 끌어 다른 행에 놓는다 */
  function bindOrderDrag() {
    var el = id('rk860zOrder'); if (!el || el.__zDrag) return; el.__zDrag = 1;
    var dragKey = '', dragOver = '';
    function rowAt(x, y) {
      try { var e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.z-ord-row') : null; } catch (e0) { return null; }
    }
    el.addEventListener('pointerdown', function (e) {
      var row = e.target && e.target.closest ? e.target.closest('.z-ord-row') : null;
      if (!row || (e.target.closest && e.target.closest('button'))) return;
      dragKey = row.getAttribute('data-zord'); dragOver = '';
      try { row.setPointerCapture(e.pointerId); } catch (e0) {}
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragKey) return;
      var row = rowAt(e.clientX, e.clientY); if (!row) return;
      var k = row.getAttribute('data-zord'); if (!k || k === dragKey) return;
      dragOver = k;
      qa('.z-ord-row', el).forEach(function (r) { r.classList.toggle('is-drag', r.getAttribute('data-zord') === dragKey); r.classList.toggle('is-over', r.getAttribute('data-zord') === dragOver); });
    }, { passive: true });
    function end(e) {
      if (!dragKey) return;
      var k = dragKey; dragKey = '';
      qa('.z-ord-row', el).forEach(function (r) { r.classList.remove('is-drag', 'is-over'); });
      if (dragOver && dragOver !== k) moveWidget(k, dragOver, 0);
      dragOver = '';
    }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     63 — 음성 대화방 · 톡방 상황별 투명 레키 모션
     ══════════════════════════════════════════════════════════════════════════ */
  var SIT_LABEL = { rain: '🌧 비', snow: '❄️ 눈', searching: '🔎 위치·검색', calc: '🧮 계산', cheer: '🎉 응원', empathy: '🤗 위로', alert: '🚨 경고', peek: '👀 궁금', brake: '🛑 정지', happy: '😊 인사', speaking: '💬 말하기', listening: '👂 듣기', idle: '⏳ 대기' };
  var SIT_RE = [
    ['alert', /(사고|긴급|위험|경고|조심|구난|전복|화재|폭발|큰일|응급)/],
    ['empathy', /(힘들|아휴|슬퍼|슬프|위로|괜찮|걱정|죄송|미안|아쉽|속상)/],
    ['cheer', /(화이팅|응원|잘\s*했|수고했|최고|축하|성공|완료|해냈|잘\s*됐|멋져)/],
    ['rain', /(비\s*(?:가\s*)?(?:오|와|내리)|우산|장마|소나기|폭우)/],
    ['snow', /(눈\s*(?:이\s*)?(?:오|와|내리)|빙판|제설|눈길|대설|폭설)/],
    ['calc', /(요금|견적|계산|얼마|비용|운임|단가|할증)/],
    ['searching', /(위치|어디|찾아|검색|주소|경로|길\s*안내|CCTV|씨씨티브이)/],
    ['brake', /(정지|멈춰|멈춰요|잠깐|정차|대기해)/],
    ['peek', /(뭐야|뭐지|궁금|혹시|어떻게|왜\s*그래)/]
  ];
  var SIT_FILE = {
    rain: '01_wave_greet.webm', snow: '04_cheer_beacon.webm', searching: '03_peek_a_boo.webm',
    calc: '05_typing_laptop.webm', cheer: '04_cheer_beacon.webm', empathy: '10_wink.webm',
    alert: '04_cheer_beacon.webm', peek: '03_peek_a_boo.webm', brake: '02_run_dispatch.webm',
    happy: '04_cheer_beacon.webm', idle: '01_wave_greet.webm', listening: '01_wave_greet.webm', speaking: '04_cheer_beacon.webm'
  };
  function sitClassify(txt) {
    var s = String(txt || ''); if (!s) return '';
    for (var i = 0; i < SIT_RE.length; i++) if (SIT_RE[i][1].test(s)) return SIT_RE[i][0];
    return '';
  }
  function weatherSit() {
    try { var w = window.__rekkiWeatherState || null; if (w && w.kind === 'rain') return 'rain'; if (w && w.kind === 'snow') return 'snow'; } catch (e0) {}
    return '';
  }
  /* rk-v860x syncBubbleVideos 가 이 함수를 불러 마지막 AI 말풍선 영상을 상황에 맞게 고른다 */
  window.__rk860zBubbleSrc = function (row, idx) {
    try {
      var rows = qa('#bubbles .tr-msg.ai');
      var last = rows.length ? rows[rows.length - 1] : null;
      if (!row || row !== last) return 'assets/rekki-mascot/01_wave_greet.webm?v=860x';
      var txt = clean(row.textContent || '');
      var sit = sitClassify(txt);
      if (!sit) {
        /* 직전 사용자 말풍선도 함께 본다 */
        var us = qa('#bubbles .tr-msg.user'); var ut = us.length ? clean(us[us.length - 1].textContent || '') : '';
        sit = sitClassify(ut);
      }
      if (!sit) sit = weatherSit();
      var f = sit ? SIT_FILE[sit] : '';
      if (f) return 'assets/rekki-mascot/' + f + '?v=860z';
      return 'assets/rekki-mascot/01_wave_greet.webm?v=860x';
    } catch (e0) { return 'assets/rekki-mascot/01_wave_greet.webm?v=860x'; }
  };
  function ensureSitChip() {
    var room = id('rk816lRoom'); if (!room) return null;
    var c = id('rk860zSitChip');
    if (!c) {
      c = document.createElement('div'); c.id = 'rk860zSitChip'; c.setAttribute('aria-hidden', 'true');
      room.appendChild(c);
    }
    return c;
  }
  function tickMotionChip() {
    var room = id('rk816lRoom');
    if (!room || !room.classList.contains('is-on')) { var c0 = id('rk860zSitChip'); if (c0) c0.classList.remove('is-on'); return; }
    var chip = ensureSitChip(); if (!chip) return;
    var s = null; try { s = window.__rk835 && window.__rk835.state ? window.__rk835.state() : null; } catch (e0) {}
    if (!s || !s.roomOn) { chip.classList.remove('is-on'); return; }
    var cur = s.cur || 'idle';
    var txt = SIT_LABEL[cur] || cur;
    var keyS = (cur === 'rain' || cur === 'snow') ? cur : (s.sit || cur);
    if (SIT_FILE[keyS]) txt = (SIT_LABEL[keyS] || keyS) + ' (' + SIT_FILE[keyS].replace('rk-alpha-', '').replace('.webm', '') + ')';
    if (clean(chip.textContent) !== txt) chip.textContent = '레키 반응 · ' + txt;
    chip.classList.add('is-on');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     64 — 만능 카메라: 하단 4버튼 · 유리 바둑판 [메뉴] · 트레이 · 단일 결과 시트
     ══════════════════════════════════════════════════════════════════════════ */
  var MENU_ITEMS = [
    { code: 'auto', ico: '✨', lb: '자동 분류', sub: '무엇이든' },
    { code: 'accident', ico: '💥', lb: '사고·부품', sub: '파손·견적' },
    { code: 'tow', ico: '🚛', lb: '차량·특장', sub: '렉카·특장' },
    { code: 'plate', ico: '🔢', lb: '번호판', sub: '차량 번호' },
    { code: 'warning', ico: '⚠️', lb: '계기판', sub: '경고등' },
    { code: 'tire', ico: '🛞', lb: '타이어', sub: '공기압' },
    { code: 'partprice', ico: '🔧', lb: '부품 가격', sub: '수리비' },
    { code: 'carreg', ico: '📗', lb: '차량등록증', sub: '자동차등록증' },
    { code: 'bizreg', ico: '📘', lb: '사업자등록증', sub: '업체 정보' },
    { code: 'card', ico: '💳', lb: '명함', sub: '업체 명함' },
    { code: 'hand', ico: '✍️', lb: '손글씨', sub: '메모·문서' },
    { code: 'bundle4', ico: '🧩', lb: '현장 4컷', sub: '여러 장 한번에' },
    { code: 'doc', ico: '🧾', lb: '영수증·계산서', sub: '금액·사업자번호' },
    { code: 'scan', ico: '📄', lb: '서류 스캔', sub: '반듯하게 펴기' },
    { code: 'tr', ico: '🌐', lb: '외국어', sub: '간판·대화' },
    { code: 'voice', ico: '🎙', lb: '말로 촬영', sub: '음성 명령' }
  ];
  function camOpen() {
    try {
      var c = id('ctCam');
      return !!(c && !c.hidden && window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen());
    } catch (e) { return false; }
  }
  function camState() { try { return (window.__talkCam && window.__talkCam.state) || {}; } catch (e) { return {}; } }
  function camLive() { try { return !!(window.__talkCam && window.__talkCam.hasLiveStream && window.__talkCam.hasLiveStream()); } catch (e) { return false; } }

  function ensureCamUi() {
    var frame = id('ctCamFrame'); if (!frame) return;
    if (!id('rk860zBar')) {
      var bar = document.createElement('div');
      bar.id = 'rk860zBar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '만능 카메라 — 갤러리 · 촬영 · 음성 · 메뉴');
      bar.innerHTML = '<button type="button" class="z-bar-side" id="rk860zGal" aria-label="갤러리 — 내 사진에서 고르기"><i aria-hidden="true">🖼</i><span>갤러리</span></button>'
        + '<button type="button" id="rk860zShoot" aria-label="사진 찍기"><b aria-hidden="true"></b><span>촬영</span></button>'
        + '<button type="button" class="z-bar-side" id="rk860zVoice" aria-pressed="false" aria-label="음성 — 말로 촬영·질문"><i aria-hidden="true">🎙</i><span>음성</span></button>'
        + '<button type="button" class="z-bar-side" id="rk860zMenuBtn" aria-expanded="false" aria-label="메뉴 — 촬영·분류 전체 기능"><i aria-hidden="true" style="font-size:12px;font-style:normal">▦</i><b>메뉴</b></button>';
      frame.appendChild(bar);
      bar.addEventListener('click', onBarClick);
    }
    if (!id('rk860zCamTop')) {
      var ctop = document.createElement('div'); ctop.id = 'rk860zCamTop';
      ctop.innerHTML = '<span class="z-live"><i></i>LIVE · 만능 카메라</span><button type="button" id="rk860zCamClose" aria-label="카메라 닫기">✕</button>';
      frame.appendChild(ctop);
      ctop.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (!t.closest('#rk860zCamClose')) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        if (Z.cam.sheetOpen) closeSheet(true);
        if (Z.cam.menuOpen) toggleMenu(false, true);
        try { window.__talkCam && window.__talkCam.close && window.__talkCam.close(); } catch (e1) {}
        stackRemove('cam');
      });
    }
    if (!id('rk860zAutoChip')) {
      var ac = document.createElement('button');
      ac.type = 'button'; ac.id = 'rk860zAutoChip';
      ac.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleAutoOpen(); });
      frame.appendChild(ac);
    }
    if (!id('rk860zMenu')) {
      var mn = document.createElement('div');
      mn.id = 'rk860zMenu'; mn.hidden = true;
      mn.setAttribute('role', 'dialog'); mn.setAttribute('aria-modal', 'true'); mn.setAttribute('aria-label', '촬영·분류 메뉴 — 반투명 유리 바둑판');
      var tiles = MENU_ITEMS.map(function (it) {
        return '<button type="button" class="z-menu-tile" data-zcode="' + it.code + '" aria-label="' + esc(it.lb) + ' — ' + esc(it.sub) + '"><i aria-hidden="true">' + it.ico + '</i><span>' + esc(it.lb) + '</span></button>';
      }).join('');
      mn.innerHTML = '<div class="z-menu-hd"><div><b>촬영·분류 메뉴</b><span>누르면 그 촬영 모드로 바로 바뀌어요 · 바깥을 누르면 닫혀요</span></div><button type="button" class="z-menu-x" id="rk860zMenuX" aria-label="메뉴 닫기">✕</button></div>'
        + '<div class="z-menu-grid" id="rk860zMenuGrid">' + tiles + '</div>'
        + '<div class="z-menu-ft"><button type="button" class="z-menu-sw" id="rk860zMenuAuto" role="switch" aria-checked="true">자동 펼침 · 켜짐</button><span id="rk860zMenuNow">현재 · 자동 분류</span></div>';
      frame.appendChild(mn);
      mn.addEventListener('click', onMenuClick);
    }
    if (!id('rk860zSheet')) {
      var sh = document.createElement('div');
      sh.id = 'rk860zSheet'; sh.hidden = true;
      sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', '분석 결과 — 단일 결과 시트');
      sh.innerHTML = '<div class="z-sheet-hd">'
        + '<div class="z-sheet-ttl"><i class="z-eyedot" aria-hidden="true"></i><span>분석결과</span><em class="z-sheet-cutno" id="rk860zSheetNo"></em></div>'
        + '<button type="button" id="rk860zTts" role="switch" aria-checked="false" aria-label="음성 읽기 켜기"><span class="z-tts-knob" aria-hidden="true"></span><span id="rk860zTtsTx">음성 켜기</span></button>'
        + '</div>'
        + '<div class="z-sheet-body" id="rk860zSheetBody"></div>'
        + '<div class="z-sheet-ft">'
        + '<button type="button" class="z-save" id="rk860zSave">저장</button>'
        + '<button type="button" id="rk860zAgain">다시 찍기</button>'
        + '<button type="button" class="z-del" id="rk860zDel">패스/삭제</button>'
        + '<button type="button" class="z-close" id="rk860zClose">닫기</button>'
        + '</div>';
      frame.appendChild(sh);
      sh.addEventListener('click', onSheetClick);
    }
    if (!id('rk860zCamErr')) {
      var er = document.createElement('div');
      er.id = 'rk860zCamErr'; er.hidden = true; er.setAttribute('role', 'alertdialog'); er.setAttribute('aria-label', '카메라 영상을 불러오지 못했어요');
      er.innerHTML = '<div class="z-err-card"><div class="z-err-ic" aria-hidden="true">📵</div><b>카메라 영상을 불러오지 못했어요</b>'
        + '<p>자동으로 두 번 다시 시도했어요. 권한을 확인하시거나 잠시 뒤 [다시 시도]를 눌러 주세요. 급하면 [갤러리 열기]로 사진을 골라도 돼요.</p>'
        + '<div class="z-err-btns"><button type="button" class="main" id="rk860zCamRetry">다시 시도</button><button type="button" id="rk860zCamGal">갤러리 열기</button></div></div>';
      frame.appendChild(er);
      er.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk860zCamRetry')) { e.preventDefault(); e.stopPropagation(); retryCamera(true); }
        else if (t.closest('#rk860zCamGal')) { e.preventDefault(); e.stopPropagation(); pickGalleryZ(); }
      });
    }
    if (!id('rk860zGalInput')) {
      var fi = document.createElement('input');
      fi.type = 'file'; fi.id = 'rk860zGalInput'; fi.accept = 'image/*'; fi.hidden = true;
      fi.setAttribute('aria-hidden', 'true'); fi.tabIndex = -1;
      frame.appendChild(fi);
      fi.addEventListener('change', function () {
        var f = fi.files && fi.files[0]; if (!f) return;
        var fr = new FileReader();
        fr.onload = function () { try { addExternalShot(String(fr.result || '')); } catch (e0) {} try { fi.value = ''; } catch (e1) {} };
        /* v925 (S5) — 실패해도 아무 반응 없는 것처럼 보이지 않게 안내 + 입력 초기화 */
        fr.onerror = function () { try { showToastZ('사진을 불러오지 못했어요 · 다른 사진으로 다시 골라 주세요'); } catch (e2) {} try { fi.value = ''; } catch (e3) {} try { window.__rk925GalErr = { name: String(f && f.name || ''), at: now() }; } catch (e4) {} };
        try { fr.readAsDataURL(f); } catch (e5) { fr.onerror(); }
      });
    }
    paintTtsBtn();
    paintAutoChip();
    paintMenuState();
  }
  function paintTtsBtn() {
    var b = id('rk860zTts'); if (!b) return;
    b.setAttribute('aria-checked', Z.cam.tts ? 'true' : 'false');
    b.setAttribute('aria-label', Z.cam.tts ? '음성 읽기 끄기' : '음성 읽기 켜기');
    var tx = id('rk860zTtsTx'); if (tx) tx.textContent = Z.cam.tts ? '음성 끄기' : '음성 켜기';
  }
  function paintAutoChip() {
    var b = id('rk860zAutoChip'); if (!b) return;
    b.classList.toggle('is-on', !!Z.cam.autoOpen);
    b.setAttribute('aria-pressed', Z.cam.autoOpen ? 'true' : 'false');
    b.textContent = Z.cam.autoOpen ? '자동 펼침 ON' : '자동 펼침 OFF';
    var m = id('rk860zMenuAuto');
    if (m) { m.classList.toggle('is-on', !!Z.cam.autoOpen); m.setAttribute('aria-checked', Z.cam.autoOpen ? 'true' : 'false'); m.textContent = Z.cam.autoOpen ? '자동 펼침 · 켜짐' : '자동 펼침 · 꺼짐'; }
  }
  function curModeLabel() {
    var code = ''; try { code = window.__talkCam && window.__talkCam.getVisionMode ? window.__talkCam.getVisionMode() : 'auto'; } catch (e0) { code = 'auto'; }
    for (var i = 0; i < MENU_ITEMS.length; i++) if (MENU_ITEMS[i].code === code) return MENU_ITEMS[i].lb;
    return code || '자동 분류';
  }
  function paintMenuState() {
    var mn = id('rk860zMenu'); if (!mn) return;
    var code = ''; try { code = window.__talkCam && window.__talkCam.getVisionMode ? window.__talkCam.getVisionMode() : 'auto'; } catch (e0) { code = 'auto'; }
    qa('.z-menu-tile', mn).forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-zcode') === code); });
    var nw = id('rk860zMenuNow'); if (nw) nw.textContent = '현재 · ' + curModeLabel();
    paintAutoChip();
  }
  function toggleAutoOpen() {
    Z.cam.autoOpen = !Z.cam.autoOpen;
    try { localStorage.setItem(AUTO_KEY, Z.cam.autoOpen ? '1' : '0'); } catch (e0) {}
    paintAutoChip();
    try { window.__rk860zAuto = { on: Z.cam.autoOpen, at: now() }; } catch (e1) {}
  }
  function toggleTts() {
    Z.cam.tts = !Z.cam.tts;
    try { localStorage.setItem(TTS_KEY, Z.cam.tts ? '1' : '0'); } catch (e0) {}
    paintTtsBtn();
    try { window.__rk860zTts = { on: Z.cam.tts, at: now() }; } catch (e1) {}
    if (Z.cam.tts) {
      var r = Z.cam.results[Z.cam.curId];
      if (r && r.reply && Z.cam.spokenId !== Z.cam.curId) speakResult(Z.cam.curId, r.reply);
    } else {
      try { if (T() && typeof T().stopSpeak === 'function') T().stopSpeak(false); } catch (e2) {}
    }
  }
  function speakResult(idKey, reply) {
    if (!Z.cam.tts || !reply) return;
    Z.cam.spokenId = idKey;
    try { if (T() && typeof T().speak === 'function') T().speak(reply); } catch (e0) {}
    try { window.__rk860zSpoke = { id: idKey, len: String(reply).length, at: now() }; } catch (e1) {}
  }
  function onBarClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk860zShoot')) {
      e.preventDefault(); e.stopPropagation();
      try { if (window.__talkCam && typeof window.__talkCam.shoot === 'function') window.__talkCam.shoot(); } catch (e0) {}
      return;
    }
    if (t.closest('#rk860zGal')) { e.preventDefault(); e.stopPropagation(); pickGalleryZ(); return; }
    if (t.closest('#rk860zVoice')) {
      e.preventDefault(); e.stopPropagation();
      try { if (window.__talkCam && typeof window.__talkCam.toggleCont === 'function') window.__talkCam.toggleCont(); } catch (e0) {}
      try { var on = window.__talkCam && window.__talkCam.getCont ? !!window.__talkCam.getCont() : false; var vb = id('rk860zVoice'); if (vb) { vb.setAttribute('aria-pressed', on ? 'true' : 'false'); vb.classList.toggle('is-on', on); } } catch (e1) {}
      return;
    }
    if (t.closest('#rk860zMenuBtn')) { e.preventDefault(); e.stopPropagation(); toggleMenu(); return; }
  }
  function pickGalleryZ() {
    /* v925 (S5) — 같은 사진을 다시 골라도 change 가 오도록 열기 전에 값 비우기(안드로이드 크롬) */
    try { var fi = id('rk860zGalInput'); if (fi) { try { fi.value = ''; } catch (e00) {} fi.click(); return; } } catch (e0) {}
    try { if (window.__talkCam && window.__talkCam.pickGallery) window.__talkCam.pickGallery(); } catch (e1) {}
  }
  function addExternalShot(dataUrl) {
    if (!dataUrl || dataUrl.length < 100) return null;
    var tc = window.__talkCam; if (!tc) return null;
    var S = camState();
    if (!S.shots) S.shots = [];
    var shot = { id: 'g' + now().toString(36), dataUrl: dataUrl, at: now(), loc: S.locName || '' };
    S.shots.push(shot);
    renderTrayFromShots();
    Z.cam.prevIds = S.shots.map(function (x) { return x.id; });
    /* v925 (S5) — 갤러리 사진도 촬영과 같은 «분석 모드» 칩·무응답 자동 저장 흐름을 타게 */
    try { window.__talkCamLastShot = { at: now(), via: 'gallery', id: shot.id }; } catch (e7) {}
    try { Z.cam.curId = shot.id; Z.cam.curIdx = S.shots.length - 1; } catch (e8) {}
    if (Z.cam.autoOpen) openCut(S.shots.length - 1); else showToastZ('사진을 트레이에 담았어요 · 썸네일을 누르면 판독해요');
    try { window.__rk925GalShot = { id: shot.id, n: S.shots.length, at: now() }; } catch (e9) {}
    return shot;
  }
  function renderTrayFromShots() {
    var stripEl = id('ctShotStrip'); var S = camState(); var shots = S.shots || [];
    if (!stripEl) return;
    stripEl.hidden = shots.length <= 0;
    if (shots.length > 0) {
      stripEl.innerHTML = shots.map(function (sh, i) {
        return '<div class="ct-shot-thumb' + (sh.id === Z.cam.curId ? ' is-cur' : '') + '" role="listitem" data-shot-idx="' + i + '"><img src="' + sh.dataUrl + '" alt="촬영 ' + (i + 1) + '번째 사진" draggable="false"><b>' + (i + 1) + '</b><button type="button" class="ct-shot-x" data-shot-x="' + i + '" aria-label="' + (i + 1) + '번째 사진 삭제">×</button></div>';
      }).join('');
    } else stripEl.innerHTML = '';
  }
  function showToastZ(msg) {
    try {
      var el = id('ctCamToast');
      if (el) { el.textContent = msg; el.classList.add('is-on'); clearTimeout(showToastZ._t); showToastZ._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e0) {} }, 2200); }
    } catch (e0) {}
    try { window.__rk860zToast = { msg: msg, at: now() }; } catch (e1) {}
  }
  function toggleMenu(force) {
    var mn = id('rk860zMenu'); if (!mn) return false;
    var want = (force == null) ? mn.hidden : !!force;
    if (want === !mn.hidden) return true;
    if (want) {
      Z.cam.menuOpen = true; mn.hidden = false; paintMenuState();
      var mb = id('rk860zMenuBtn'); if (mb) mb.setAttribute('aria-expanded', 'true');
      stackPush('rk860z-menu', function () { toggleMenu(false, true); });
    } else {
      Z.cam.menuOpen = false; mn.hidden = true;
      var mb2 = id('rk860zMenuBtn'); if (mb2) mb2.setAttribute('aria-expanded', 'false');
      if (!force) stackRemove('rk860z-menu');   /* force=뒤로가기로 이미 pop 됨 */
    }
    try { window.__rk860zMenu = { open: Z.cam.menuOpen, at: now() }; } catch (e0) {}
    return true;
  }
  function onMenuClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk860zMenuX')) { e.preventDefault(); e.stopPropagation(); toggleMenu(false); return; }
    if (t.closest('#rk860zMenuAuto')) { e.preventDefault(); e.stopPropagation(); toggleAutoOpen(); return; }
    var tile = t.closest('[data-zcode]'); if (!tile) { /* 바깥 = 메뉴 배경 자체 */ if (t.id === 'rk860zMenu') toggleMenu(false); return; }
    e.preventDefault(); e.stopPropagation();
    var code = tile.getAttribute('data-zcode');
    if (code === 'voice') { toggleMenu(false); try { if (window.__talkCam && window.__talkCam.toggleCont) window.__talkCam.toggleCont(); } catch (e0) {} return; }
    if (code === 'scan') { toggleMenu(false); try { if (window.__rk816z && window.__rk816z.docScan) window.__rk816z.docScan(''); else showToastZ('서류 스캔은 다음 촬영부터 자동으로 펴 드려요'); } catch (e1) {} showToastZ('서류 스캔 모드'); return; }
    if (code === 'tr') { toggleMenu(false); try { if (typeof window.rk816pTrOpen === 'function') window.rk816pTrOpen({}); else showToastZ('외국어 대화를 열었어요'); } catch (e2) {} return; }
    if (code === 'doc') {
      try { if (window.__talkCam && window.__talkCam.setVisionMode) window.__talkCam.setVisionMode('auto'); } catch (e3) {}
      try { if (window.__talkCam && window.__talkCam.setGuide) window.__talkCam.setGuide('영수증·세금계산서 금액과 사업자번호를 읽어 드려요'); } catch (e4) {}
      toggleMenu(false); paintMenuState(); showToastZ('영수증·세금계산서 판독'); return;
    }
    try { if (window.__talkCam && window.__talkCam.setVisionMode) window.__talkCam.setVisionMode(code); } catch (e5) {}
    toggleMenu(false);
    paintMenuState();
    showToastZ(curModeLabel() + ' 모드');
    try { window.__rk860zMenuPick = { code: code, at: now() }; } catch (e6) {}
  }
  function pushMenuCloseOnOutside() {
    try {
      document.addEventListener('pointerdown', function (e) {
        var mn = id('rk860zMenu'); if (!mn || mn.hidden) return;
        if (e.target && e.target.closest && (e.target.closest('#rk860zMenu') || e.target.closest('#rk860zMenuBtn'))) return;
        toggleMenu(false);
      }, true);
    } catch (e0) {}
  }
  function refreshCurTray() {
    qa('#ctShotStrip .ct-shot-thumb').forEach(function (el, i) { el.classList.toggle('is-cur', i === Z.cam.curIdx && Z.cam.sheetOpen); });
  }
  function sheetStateCls(s) {
    var sh = id('rk860zSheet'); if (!sh) return;
    sh.classList.toggle('is-analyzing', s === 'analyzing');
    Z.cam.sheetState = s;
  }
  function sheetNoTxt(idx, total) {
    /* 112번 #217188 — 실제 총 장수가 0으로 들어와도 «(1 / 0)» 금지 → Math.max(total, current) */
    var cur = (Number(idx) || 0) + 1;
    var tot = Math.max(Number(total) || 0, cur, 1);
    return '(' + cur + ' / ' + tot + ')';
  }
  function openCut(idx) {
    var tc = window.__talkCam; if (!tc) return false;
    var shots = tc.getShots ? tc.getShots() : [];
    var sh = shots[idx]; if (!sh) return false;
    Z.cam.curIdx = idx; Z.cam.curId = sh.id;
    Z.cam.sheetOpen = true;
    var sheet = id('rk860zSheet'); if (!sheet) return false;
    sheet.hidden = false;
    requestAnimationFrame(function () { try { sheet.classList.add('is-open'); } catch (e0) {} });
    var no = id('rk860zSheetNo'); if (no) no.textContent = sheetNoTxt(idx, shots.length);
    stackPush('rk860z-sheet', function () { closeSheet(true); });
    refreshCurTray();
    var cached = Z.cam.results[sh.id];
    if (cached && cached.lines) {
      showSheetResult(idx, sh, cached.lines, cached.reply, cached.res);
    } else {
      analyzeCut(idx, sh);
    }
    try { window.__rk860zSheet = { open: true, idx: idx, id: sh.id, state: Z.cam.sheetState, at: now() }; } catch (e1) {}
    return true;
  }
  function analyzeCut(idx, sh) {
    var seq = ++Z.cam.reqSeq;
    sheetStateCls('analyzing');
    var body = id('rk860zSheetBody');
    if (body) body.innerHTML = '<div class="z-wait"><span class="z-spin" aria-hidden="true"></span><span>레키가 사진을 판독하고 있어요…</span></div><div class="z-line" style="opacity:.65">문서 판독값 · 차량 대수 · 파손 부품 · 요금 조건이 여기에 정리돼요.</div>';
    var no = id('rk860zSheetNo'); if (no) no.textContent = sheetNoTxt(idx, (window.__talkCam.getShotCount && window.__talkCam.getShotCount()) || 0);
    try { window.__rk860zSheet = { open: true, idx: idx, id: sh.id, state: 'analyzing', at: now() }; } catch (e0) {}
    var mode = 'auto'; try { mode = window.__talkCam.getVisionMode ? window.__talkCam.getVisionMode() : 'auto'; } catch (e1) {}
    compressForVision(sh.dataUrl).then(function (img) {
      return fetch(VISION_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ image: img, mode: mode || 'auto' }) });
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (seq !== Z.cam.reqSeq || Z.cam.curId !== sh.id || !Z.cam.sheetOpen) return;
      var res = (j && j.ok && j.result) ? j.result : null;
      if (!res) { showSheetFail(idx, sh); return; }
      var reply = ''; try { reply = window.__talkCam.formatVision ? window.__talkCam.formatVision(res) : ''; } catch (e2) {}
      var lines = []; try { lines = window.__talkCam.anaPanelLines ? window.__talkCam.anaPanelLines(res, reply) : String(reply).split(/\n+/); } catch (e3) { lines = String(reply).split(/\n+/); }
      if (!lines.length) lines = ['판독을 마쳤어요.'];
      Z.cam.results[sh.id] = { res: res, reply: reply, lines: lines };
      showSheetResult(idx, sh, lines, reply, res);
    }).catch(function () {
      if (seq !== Z.cam.reqSeq || Z.cam.curId !== sh.id || !Z.cam.sheetOpen) return;
      showSheetFail(idx, sh);
    });
  }
  function showSheetFail(idx, sh) {
    sheetStateCls('fail');
    var body = id('rk860zSheetBody');
    if (body) body.innerHTML = '<div class="z-line z-hd">판독 응답이 지연됐어요</div><div class="z-line">인터넷 연결을 확인하시고 [다시 찍기]로 다시 시도해 주세요.</div><div class="z-line">찍어 둔 사진은 아래 트레이에 그대로 남아 있어요 — 썸네일을 다시 누르면 다시 판독해요.</div>';
    try { window.__rk860zSheet = { open: true, idx: idx, id: sh.id, state: 'fail', at: now() }; } catch (e0) {}
  }
  function showSheetResult(idx, sh, lines, reply, res) {
    sheetStateCls('done');
    var body = id('rk860zSheetBody');
    if (body) {
      body.innerHTML = lines.map(function (ln, i) {
        return '<div class="z-line' + (i === 0 ? ' z-hd' : '') + '">' + esc(String(ln || '').trim()) + '</div>';
      }).join('');
      try { body.scrollTop = 0; } catch (e0) {}
    }
    var no = id('rk860zSheetNo');
    var shots = (window.__talkCam.getShots && window.__talkCam.getShots()) || [];
    if (no) no.textContent = sheetNoTxt(idx, shots.length);
    try { window.__rk860zSheet = { open: true, idx: idx, id: sh.id, state: 'done', lines: lines.slice(), reply: reply, at: now() }; } catch (e1) {}
    if (Z.cam.tts && Z.cam.spokenId !== sh.id) speakResult(sh.id, reply);
  }
  function closeSheet(fromStack, keepOpenNext) {
    var sheet = id('rk860zSheet'); if (!sheet || sheet.hidden) return false;
    sheet.classList.remove('is-open');
    Z.cam.sheetOpen = false; Z.cam.reqSeq++;
    if (!fromStack) stackRemove('rk860z-sheet');
    var hideDelay = 240;
    setTimeout(function () { try { if (!Z.cam.sheetOpen && sheet) sheet.hidden = true; } catch (e0) {} }, hideDelay);
    Z.cam.curId = ''; Z.cam.curIdx = -1; Z.cam.spokenId = '';
    refreshCurTray();
    try { if (T() && typeof T().stopSpeak === 'function') T().stopSpeak(false); } catch (e1) {}
    try { window.__rk860zSheet = { open: false, at: now() }; } catch (e2) {}
    return true;
  }
  function onSheetClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk860zTts')) { e.preventDefault(); e.stopPropagation(); toggleTts(); return; }
    if (t.closest('#rk860zClose')) { e.preventDefault(); e.stopPropagation(); closeSheet(false); return; }
    if (t.closest('#rk860zAgain')) {
      e.preventDefault(); e.stopPropagation();
      closeSheet(false);
      setTimeout(function () { try { if (window.__talkCam && window.__talkCam.toFull) window.__talkCam.toFull(false); if (window.__talkCam && window.__talkCam.armIdle) window.__talkCam.armIdle(); } catch (e0) {} }, 260);
      try { window.__rk860zCamAgain = (window.__rk860zCamAgain || 0) + 1; } catch (e1) {}
      return;
    }
    if (t.closest('#rk860zDel')) {
      e.preventDefault(); e.stopPropagation();
      var idx = Z.cam.curIdx;
      closeSheet(false);
      try { if (idx >= 0 && window.__talkCam && window.__talkCam.removeShot) window.__talkCam.removeShot(idx); } catch (e2) {}
      try { window.__rk860zCamDel = (window.__rk860zCamDel || 0) + 1; } catch (e3) {}
      return;
    }
    if (t.closest('#rk860zSave')) {
      e.preventDefault(); e.stopPropagation();
      var curId = Z.cam.curId, curIdx = Z.cam.curIdx;
      var r = Z.cam.results[curId]; if (!r) { showToastZ('아직 판독 중이에요 — 잠시만 기다려 주세요'); return; }
      var tK = T();
      try { window.__rk860zSaveInfo = { bubBefore: document.querySelectorAll('#bubbles .tr-msg').length, hasAdd: !!(tK && typeof tK.addBubble === 'function'), replyLen: String(r.reply || '').length, userLen: ((curIdx || 0) + 1) }; } catch (eSdbg) {}
      try {
        if (tK && tK.addBubble) {
          tK.addBubble('user', '사진을 찍었어요 — 만능 카메라 판독 (' + ((curIdx || 0) + 1) + '번째 컷)');
          tK.addBubble('ai', r.reply || r.lines.join('\n'));
        }
        if (tK && tK.state && tK.state.history) { tK.state.history.push({ role: 'user', content: '사진을 찍었어요 — 만능 카메라 판독' }); tK.state.history.push({ role: 'assistant', content: r.reply || r.lines.join('\n') }); }
      } catch (e4) { try { window.__rk860zSaveErr = String(e4 && e4.message || e4); } catch (e4b) {} }
      Z.cam.results[curId].saved = true;
      closeSheet(false);
      showToastZ('저장됨 · 대화에 남겼어요');
      try { window.__rk860zCamSaved = (window.__rk860zCamSaved || 0) + 1; window.__rk860zCamSavedId = curId; } catch (e5) {}
      return;
    }
  }
  function compressForVision(dataUrl) {
    return new Promise(function (resolve) {
      try {
        var im = new Image();
        im.onload = function () {
          try {
            var w = im.naturalWidth || im.width || 1, h = im.naturalHeight || im.height || 1;
            var sc = Math.min(1, 1024 / Math.max(w, h));
            var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
            var x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.82));
          } catch (e0) { resolve(dataUrl); }
        };
        im.onerror = function () { resolve(dataUrl); };
        im.src = dataUrl;
      } catch (e1) { resolve(dataUrl); }
    });
  }
  /* ══ #1381 카메라 스트림 실패: 자동 재시도 2회 → [다시 시도] · [갤러리 열기] ══ */
  function retryCamera(manual) {
    var er = id('rk860zCamErr'); if (er) er.hidden = true;
    Z.cam.errShown = false;
    if (manual) Z.cam.retries = 0;
    Z.cam.retrying = 1; Z.cam.keepRetry = 1;
    try { if (window.__talkCam && window.__talkCam.isOpen()) window.__talkCam.close(); } catch (e0) {}
    setTimeout(function () {
      Z.cam.lastClosedAt = 0;   /* 자동 재시도 사이의 짧은 닫힘은 retries 유지 */
      try { if (window.__talkCam && window.__talkCam.open) window.__talkCam.open(); } catch (e1) {}
      Z.cam.openAt = now(); Z.cam.retrying = 0; Z.cam.keepRetry = 0;
      try { window.__rk860zCamRetries = Z.cam.retries; } catch (e2) {}
    }, 180);
  }
  function tickCam() {
    var open = camOpen();
    if (!open) {
      if (Z.cam.active) {
        Z.cam.active = false;
        Z.cam.lastClosedAt = now();
        if (Z.cam.errShown) { var er0 = id('rk860zCamErr'); if (er0) er0.hidden = true; Z.cam.errShown = false; }
        if (Z.cam.sheetOpen) closeSheet(true);
        if (Z.cam.menuOpen) toggleMenu(false, true);
        H.removeAttribute('data-rk860z-cam');
        refreshCurTray();
      }
      /* 진짜로 오래 닫힌 경우에만 재시도 횟수 초기화 (자동 재시도 사이 180ms 닫힘은 유지) */
      if (!Z.cam.keepRetry && Z.cam.lastClosedAt && (now() - Z.cam.lastClosedAt > 1500) && !Z.cam.errShown) Z.cam.retries = 0;
      return;
    }
    try {
      if (!Z.cam.active) {
        Z.cam.active = true; Z.cam.openAt = now(); Z.cam.lastClosedAt = 0;
        var shots0 = (window.__talkCam && window.__talkCam.getShots && window.__talkCam.getShots()) || [];
        Z.cam.prevIds = shots0.map(function (x) { return x.id; });
        Z.cam.errShown = false;
      }
      H.setAttribute('data-rk860z-cam', '1');
      ensureCamUi();
      /* 새 컷 자동 감지 → 트레이 누적(+자동 펼침 ON이면 단일 결과 시트) */
      var shots = (window.__talkCam && window.__talkCam.getShots && window.__talkCam.getShots()) || [];
      var ids = shots.map(function (x) { return x.id; });
      var grew = (ids.length > Z.cam.prevIds.length && ids[ids.length - 1] !== Z.cam.prevIds[Z.cam.prevIds.length - 1]);
      if (grew) {
        var lastIdx = shots.length - 1;
        Z.cam.prevIds = ids;
        try { window.__rk860zCamNewShot = { idx: lastIdx, id: shots[lastIdx].id, n: shots.length, at: now() }; } catch (eN0) {}
        if (Z.cam.autoOpen) openCut(lastIdx);
        else { showToastZ('촬영 · 트레이에 담았어요 (' + shots.length + ')'); }
      } else if (ids.length < Z.cam.prevIds.length) {
        Z.cam.prevIds = ids;
      }
      /* 트레이 현재 컷 표시 */
      refreshCurTray();
      /* 자동 펼침 칩: 시트 닫혀 있을 때만 보임 */
      var ac = id('rk860zAutoChip'); if (ac) ac.hidden = !!(Z.cam.sheetOpen || Z.cam.menuOpen);
      paintAutoChip();
      try { var vb = id('rk860zVoice'); if (vb) { var onV = !!(window.__talkCam && window.__talkCam.getCont && window.__talkCam.getCont()); vb.classList.toggle('is-on', onV); vb.setAttribute('aria-pressed', onV ? 'true' : 'false'); } } catch (eV0) {}
      /* #1381 스트림 없음 → 자동 재시도 후 안내 */
      var S = camState();
      if (!S.streamOff && !camLive() && !Z.cam.retrying) {
        var waited = now() - (Z.cam.openAt || now());
        if (waited > 1200) {
          if (Z.cam.retries < 2 && !Z.cam.errShown) {
            Z.cam.retries++;
            roleLog('camNoStreamRetry', Z.cam.retries);
            retryCamera(false);
          } else if (!Z.cam.errShown) {
            var er = id('rk860zCamErr'); if (er) er.hidden = false;
            Z.cam.errShown = true;
            try { window.__rk860zCamErrShown = { retries: Z.cam.retries, at: now() }; } catch (eE0) {}
          }
        }
      } else if (camLive()) {
        if (Z.cam.errShown) { var er2 = id('rk860zCamErr'); if (er2) er2.hidden = true; Z.cam.errShown = false; }
        if (Z.cam.retries && !Z.cam.retrying) Z.cam.retries = 0;
      }
    } catch (e0) {}
  }
  /* 기존 낱장 자동 분석/저장 파이프라인이 결과 시트와 중복되지 않게 차단 */
  function wrapOldCam() {
    try {
      var tc = window.__talkCam; if (!tc || tc.analyzeShot.__rk860zWrap) return;
      var prev = tc.analyzeShot;
      var w = function (dataUrl, keepCam, opts) {
        var bg = !!(opts && opts.bg);
        if (bg) return prev.apply(this, arguments);
        if (camOpen()) {
          /* v860z 64 — 기존 낱장 자동 분석 경로는 결과 시트와 중복(추가 촬영·알약·TTS)이라 차단만 한다 (샷 추가 금지) */
          Z.oldAnalyzeBlocked = (Z.oldAnalyzeBlocked || 0) + 1;
          return false;
        }
        return prev.apply(this, arguments);
      };
      w.__rk860zWrap = 1; tc.analyzeShot = w;
      if (tc.saveAnalyze && !tc.saveAnalyze.__rk860zWrap) {
        var prevS = tc.saveAnalyze;
        var ws = function () {
          if (camOpen()) {
            var s = (tc.getShots && tc.getShots()) || [];
            if (s.length) openCut(s.length - 1);
            return true;
          }
          return prevS.apply(this, arguments);
        };
        ws.__rk860zWrap = 1; tc.saveAnalyze = ws;
      }
    } catch (e1) {}
  }
  function bindTrayClick() {
    var strip = id('ctShotStrip'); if (!strip || strip.__zClick) return; strip.__zClick = 1;
    strip.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-shot-x]')) return;   /* × 삭제는 기존 핸들러 */
      var th = t.closest('[data-shot-idx]'); if (!th) return;
      e.preventDefault(); e.stopPropagation();
      openCut(Number(th.getAttribute('data-shot-idx')) || 0);
    }, true);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     65 — 위치(#1382/#1383) · 콜미(#1389) · 견적 가드 · 홈버튼/LIFO
     ══════════════════════════════════════════════════════════════════════════ */
  var LOC_KEY = 'rk_cctv_pos_v1';
  var DEFAULT_LL = { lat: 37.3345, lng: 126.8636 };
  function isDefaultLL(lat, lng) { return Math.abs(Number(lat) - DEFAULT_LL.lat) < 0.002 && Math.abs(Number(lng) - DEFAULT_LL.lng) < 0.002; }
  function isLocQuestion(text) {
    var s = clean(text); if (!s || s.length > 34) return false;
    var t = s.replace(/\s+/g, '');
    if (/(cctv|씨씨티브이|유튜브|유투브|요금|견적|표준|까지|보내|전송|공유|구난|동의서|노선|경로|검색|날씨)/i.test(t)) return false;
    if (/(내위치|현재위치|현위치|지금위치|여기어디|지금어디|좌표|위도|경도|위치좌표)/.test(t) && /(알려|어디|뭐|보여|복사|확인|찍어|말해|궁금|있어|어야|다시|새로|재확인)/.test(t)) return true;
    return false;
  }
  function cachedPos() {
    try {
      var j = JSON.parse(localStorage.getItem(LOC_KEY) || 'null');
      if (j && isFinite(j.lat) && isFinite(j.lng) && !isDefaultLL(j.lat, j.lng)) return { lat: Number(j.lat), lng: Number(j.lng), name: j.name || '' };
    } catch (e0) {}
    try { var mp = st().mapPos; if (mp && isFinite(mp.lat) && isFinite(mp.lng) && !isDefaultLL(mp.lat, mp.lng)) return { lat: Number(mp.lat), lng: Number(mp.lng), name: mp.name || '' }; } catch (e1) {}
    return null;
  }
  function addLocPair(text, reply, meta) {
    var t = T(); if (!t) return;
    try { t.addBubble('user', text); } catch (e0) {}
    try { if (t.addBubble) t.addBubble('ai', reply); } catch (e1) {}
    try { if (t.state && t.state.history) { t.state.history.push({ role: 'user', content: text }); t.state.history.push({ role: 'assistant', content: reply }); } } catch (e2) {}
    try { if (t.state) { t.state.busy = false; t.state.thinking = false; t.state.turns = (t.state.turns || 0) + 1; } } catch (e3) {}
    Z.loc = Object.assign({ text: text, reply: reply, at: now() }, meta || {});
    try { window.__rk860zLoc = Z.loc; window.__talkLocFresh = Z.loc; } catch (e4) {}
  }
  function reverseWhere(lat, lng) {
    return new Promise(function (resolve) {
      var done = false;
      function fin(x) { if (done) return; done = true; resolve(x || ''); }
      try {
        var ctl = window.AbortController ? new AbortController() : null;
        var tm = setTimeout(function () { try { ctl && ctl.abort(); } catch (e0) {} fin(''); }, 3500);
        fetch(GEO_WHERE + '?lat=' + Number(lat).toFixed(5) + '&lng=' + Number(lng).toFixed(5), { method: 'GET', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
          .then(function (r) { return r.json(); }).then(function (j) {
            clearTimeout(tm);
            fin((j && j.ok) ? [j.city, j.gu, j.name].filter(Boolean).join(' ') : '');
          }).catch(function () { clearTimeout(tm); fin(''); });
      } catch (e1) { fin(''); }
    });
  }
  function handleLocQuestion(text) {
    var freshReq = /(다시|새로|재확인|지금|현재)/.test(String(text || ''));
    var c0 = cachedPos();
    function finish(ok, pos, why) {
      if (!ok) {
        if (c0) {
          var cn = c0.name || '좌표만 확인됨';
          var cr = '📍 이전에 확인한 위치(추정 · 이전 캐시)는 ' + cn + ' (위도 ' + c0.lat.toFixed(4) + ', 경도 ' + c0.lng.toFixed(4) + ')이에요.\n· 지금 실제 위치와 다를 수 있어요 — 위치 권한을 허용한 뒤 「현재 위치 다시 알려줘」라고 말하면 최신 GPS로 다시 확인해 드려요.';
          addLocPair(text, cr, { source: 'cached-estimate', fresh: false, forcedHigh: true, why: why || 'geo-fail', lat: c0.lat, lng: c0.lng });
        } else {
          var nr = '📍 현재 위치를 확인할 수 없어요 — 위치 권한을 허용해 주세요.\n· 권한을 허용한 뒤 「현재 위치 다시 알려줘」라고 말하면 최신 GPS로 다시 확인해 드려요.';
          addLocPair(text, nr, { source: 'none', fresh: false, forcedHigh: true, why: why || 'geo-fail' });
        }
        return;
      }
      reverseWhere(pos.lat, pos.lng).then(function (addr) {
        if (addr) {
          try { st().mapPos = { lat: pos.lat, lng: pos.lng, name: addr }; } catch (e0) {}
          try { localStorage.setItem(LOC_KEY, JSON.stringify({ lat: pos.lat, lng: pos.lng, name: addr })); } catch (e1) {}
        }
        var rr = '📍 현재 위치(최신 GPS 확인)는 ' + (addr || '주소 확인 중') + ' (위도 ' + pos.lat.toFixed(4) + ', 경도 ' + pos.lng.toFixed(4) + ')이에요.';
        addLocPair(text, rr, { source: 'gps-fresh', fresh: true, forcedHigh: true, acc: pos.acc, lat: pos.lat, lng: pos.lng, addr: addr });
      });
    }
    if (!navigator.geolocation) { finish(false, null, 'unsupported'); return; }
    var opts = { enableHighAccuracy: true, maximumAge: 0, timeout: 5500 };
    try { window.__rk860zGeoReq = { at: now(), opts: opts, freshReq: freshReq }; } catch (e0) {}
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        var lat = Number(p.coords.latitude), lng = Number(p.coords.longitude);
        if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) { finish(false, null, 'bad-coord'); return; }
        try { if (window.__rk829 && typeof window.__rk829.onGps === 'function') window.__rk829.onGps(lat, lng, 'v860z-fresh'); } catch (e2) {}
        finish(true, { lat: lat, lng: lng, acc: p.coords.accuracy || null }, 'ok');
      }, function (err) { finish(false, null, 'geo-error-' + ((err && err.code) || 0)); }, opts);
    } catch (e3) { finish(false, null, 'geo-throw'); }
  }

  function callmeFast(text) {
    var s = clean(text); var t = s.replace(/\s+/g, '').replace(/^(?:레키야?|렉키야?|렉카야?|레카야?)[,]?/, '');
    if (!t || t.length > 24) return null;
    if (/(유튜브|노래|영상|광고|틀어)/.test(t)) return null;
    if (!/(?:렉카|레카|렉카연대|렉키|레키)?콜미|callme/i.test(t)) return null;
    return { intent: 'chat', command: '렉카연대 콜미 연결',
      reply: '렉카연대 24시 대표번호 1599-4984로 바로 연결해 드릴게요.\n· 지금 전화하시면 관제사가 바로 받아요 — [📞 전화하기]를 눌러도 연결됩니다.\n· 전화가 어려우면 「바로출동」이라고 말씀해 주세요 — 현재 위치로 출동 접수를 바로 도와드려요.' };
  }
  function wrapFastCallme() {
    try {
      var tt = window.__rk860t; if (!tt || typeof tt.fast !== 'function' || tt.fast.__rk860zWrap) return false;
      var prev = tt.fast;
      var w = function (text) {
        var cm = null; try { cm = callmeFast(text); } catch (e0) {}
        if (cm) return cm;
        return prev.apply(this, arguments);
      };
      w.__rk860zWrap = 1; tt.fast = w;
      return true;
    } catch (e1) { return false; }
  }
  function isQuoteQuestion(text) {
    var s = clean(text);
    if (!s) return false;
    if (/(접수|출동\s*(?:요청|해|부탁|시켜)|동의서|계약|견적서\s*(?:만들|발급|보내)|청구서|예약)/.test(s)) return false;
    return /(요금|견적|얼마|비용|운임|단가|견인하면|견인\s*요금|구난비)/.test(s);
  }
  function feeExplicitText(s) {
    var t = String(s || '').replace(/\s+/g, '');
    return /(요금표|운임표|표준요금표|요금계산표)/.test(t) && /(보여|열어|띄워|켜|꺼내|보자|볼래|화면|창|팝업|크게|열람)/.test(t);
  }
  function feeExplicitNow() {
    try { if (/(?:^|[?&])view=fee/.test(location.search || '')) return true; } catch (e0) {}
    try {
      var lu = window.__rk860zLastUserText || Z.lastUserText || '';
      var la = Number(window.__rk860zLastUserAt || Z.lastUserAt || 0);
      if (lu && la && (now() - la < 8000)) return feeExplicitText(lu);
    } catch (e1) {}
    return true;   /* 최근 일반 질문과 무관한 수동 열기(홈 위젯 등)는 허용 */
  }
  function logFeeBlock(src) { try { window.__rk860zFeeOpenBlocked = (window.__rk860zFeeOpenBlocked || 0) + 1; Z.logs.push({ k: 'feeDocBlocked', v: src, at: now() }); if (Z.logs.length > 60) Z.logs.shift(); } catch (e0) {} }
  function wrapTalkCore() {
    var t = T(); if (!t) return false;
    if (!t.__rk860zWrapped) {
      t.__rk860zWrapped = 1;
      /* 70 — 요금·견적 일반 질문으로 표준 요금표 서류가 자동으로 열리지 않게(명시 요청·?view=fee 만 허용) */
      if (typeof t.openDocSet === 'function' && !t.openDocSet.__rk860zWrap) {
        var od = t.openDocSet;
        var wod = function (page) {
          if (String(page || '') === 'fee' && !feeExplicitNow()) { logFeeBlock('openDocSet'); return false; }
          return od.apply(this, arguments);
        };
        wod.__rk860zWrap = 1; t.openDocSet = wod;
      }
      /* openView 가드: 단순 견적 질문 직후 접수/문서 화면이 자동으로 열리지 않게 */
      if (typeof t.openView === 'function' && !t.openView.__rk860zWrap) {
        var ov = t.openView;
        var wv = function (name, opts) {
          try {
            if (name === 'docset' && String((opts && opts.dsPage) || '') === 'fee' && !feeExplicitNow()) { logFeeBlock('openView'); return; }
            if ((name === 'gonow' || name === 'docset') && Z.quoteGuardUntil > now()) {
              roleLog('quoteOpenBlocked', name);
              try { window.__rk860zQuoteOpenBlocked = { view: name, at: now() }; } catch (e0) {}
              return;
            }
          } catch (e1) {}
          return ov.apply(this, arguments);
        };
        wv.__rk860zWrap = 1; t.openView = wv;
      }
      /* handleUserText 가드: 위치 질문은 최신 GPS 강제 · 견적 질문 시간 기록 */
      if (typeof t.handleUserText === 'function' && !t.handleUserText.__rk860zWrap) {
        var hu = t.handleUserText;
        var wh = function (text, opts) {
          try {
            var rawT = String(text || '');
            Z.lastUserText = rawT; Z.lastUserAt = now();
            try { window.__rk860zLastUserText = rawT; window.__rk860zLastUserAt = now(); } catch (eLU) {}
            if (!Z.inLoc && isLocQuestion(text)) {
              Z.inLoc = 1;
              try { handleLocQuestion(String(text || '')); } finally { Z.inLoc = 0; }
              return;
            }
            /* 65 — «유튜브에서 기봉에서 매송 들려서 틀어줘» 같이 지명+«에서 … 들려서» 경유 표현은 유튜브 명령이 아니다(엄격 분리) */
            if (/(유튜브|유투브|youtube)/i.test(rawT) && /(틀어|재생|들려|검색|열어|켜)/.test(rawT) && /(?:에서|부터)[^,.!?]{0,16}(?:들려서|들러서|들렀다가|들려|들러|거쳐서|거쳐|경유)/.test(rawT) && !/(노래|음악|곡|뮤비|뮤직비디오|가수|앨범|플레이리스트|메들리|노래방)/.test(rawT)) {
              var cleanedT = rawT.replace(/(유튜브|유투브|youtube)\s*에서?/gi, '').replace(/(틀어\s*줘|틀어|재생해?\s*줘|재생|검색해?\s*줘|검색|열어\s*줘|열어|켜\s*줘|켜)/g, '').replace(/\s+/g, ' ').trim();
              try { window.__rk860zYtViaBlocked = { raw: rawT, cleaned: cleanedT, at: now() }; Z.logs.push({ k: 'ytViaBlocked', v: cleanedT, at: now() }); } catch (eYtB) {}
              if (cleanedT) {
                /* 경유 문장은 유튜브 검색으로 보내지 않고 경로 안내로 직접 처리 */
                try { if (t.addBubble) { t.addBubble('user', rawT); t.addBubble('ai', '유튜브 재생이 아니라 경유 길 안내예요 — ' + cleanedT + ' 경유 경로를 확인해 드릴게요.'); } } catch (eYtC) {}
                try { if (t.openView) t.openView('route', { cmd: cleanedT, raw: '' }); } catch (eYtD) {}
                try { if (t.state) { t.state.turns = (t.state.turns || 0) + 1; t.state.busy = false; t.state.thinking = false; } } catch (eYtE) {}
                return;
              }
            }
            if (isQuoteQuestion(text)) Z.quoteGuardUntil = now() + 9000;
          } catch (e0) {}
          return hu.apply(this, arguments);
        };
        wh.__rk860zWrap = 1; t.handleUserText = wh;
      }
    }
    return true;
  }
  function bindHomeBtn() {
    var hb = id('homeBtn'); if (!hb || hb.__zHome) return; hb.__zHome = 1;
    hb.addEventListener('click', function () {
      setTimeout(function () {
        try {
          /* 열려 있는 유리 패널·아크가 홈 클릭을 먹고 «팝업만» 남는 경우 보정 */
          var st0 = st();
          if ((st0.view || rootEl().getAttribute('data-view')) !== 'home') {
            if (T() && T().openView) T().openView('home', {});
          }
          if (!H.classList.contains('rko-home-full')) {
            try { var ib = id('inputBar'); /* 톡 펼침 상태를 접는다 */ var bg = q('.tr-chat-head'); } catch (e0) {}
            H.classList.add('rko-home-full');
          }
          try { window.__rk860zHomeClick = { view: viewName(), full: H.classList.contains('rko-home-full'), at: now() }; } catch (e1) {}
        } catch (e2) {}
      }, 90);
    });
  }
  /* 콜미 응답에 전화 연결 버튼(있으면) 부착 — 채팅 말풍선에 1599-4984 링크가 있으면 전화 링크로 */
  function tickCallmeLink() {
    try {
      qa('#bubbles .tr-msg.ai a, #bubbles .tr-msg.ai .tr-bub').forEach(function (el) {
        if (el.__zCall) return;
        if (el.tagName === 'A') return;
      });
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v860z 67 — 바로출동 첫 화면 3단계 원터치 접수
       ① 큰 지도 + ● LIVE · 한글 위치 + 등록 고객(원) · 비회원(사각) · 개인
       ② 9칸 증상 → ③ 접수 확인·동의 → 연결 대기 연출(산소방울·LIVE 링) → 큰 접수번호 카드 → 관제 PIP
     기존 화면·파일은 지우지 않고 덮어쓰기만 한다(기존 시트·기능 그대로).
     ══════════════════════════════════════════════════════════════════════════ */
  var G67 = { open: false, stage: 0, mode: '', symptom: '', symptomLabel: '', startedAt: 0, waitStep: 0, code: '', receiptAt: 0, doneHideAt: 0, back: 0, loc: '', guestForm: false, guest: { phone: '', name: '', model: '', plate: '' }, stages: [] };
  var BG_FX = ['bubbles', 'stars', 'snow'];
  var BG_FX_LB = { bubbles: '산소방울', stars: '별·우주', snow: '눈' };
  function bgfxGet() { try { var v = localStorage.getItem('rk860z_bgfx_v1') || 'bubbles'; return BG_FX.indexOf(v) >= 0 ? v : 'bubbles'; } catch (e0) { return 'bubbles'; } }
  function bgfxPaint() {
    var v = bgfxGet(); try { H.setAttribute('data-rk860z-bgfx', v); } catch (e0) {}
    try { qa('[data-rkfx]').forEach(function (b) { if (b.textContent !== BG_FX_LB[v]) b.textContent = BG_FX_LB[v]; }); } catch (e1) {}
  }
  function bgfxCycle() {
    var cur = bgfxGet(); var nxt = BG_FX[(BG_FX.indexOf(cur) + 1) % BG_FX.length];
    try { localStorage.setItem('rk860z_bgfx_v1', nxt); } catch (e0) {}
    bgfxPaint(); try { window.__rk860zBgFx = { fx: nxt, at: now() }; } catch (e1) {}
  }
  function bindBgFx() {
    if (document.__zBgFx) return; document.__zBgFx = 1;
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-rkfx]')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} bgfxCycle(); }
    }, true);
    bgfxPaint();
  }
  var G67_SYMS = [
    { code: '사고', ic: '💥', lb: '사고' }, { code: '정비', ic: '🔧', lb: '고장·정비' }, { code: '방전', ic: '🔋', lb: '배터리' },
    { code: '빵구', ic: '🛞', lb: '타이어 펑크' }, { code: '잠금해제', ic: '🔑', lb: '잠김·키' }, { code: '비상급유', ic: '⛽', lb: '연료·급유' },
    { code: '구난', ic: '🆘', lb: '전복·구난' }, { code: '견인', ic: '🇭🇺', lb: '견인' }, { code: '기타', ic: '➕', lb: '기타' }
  ];
  G67_SYMS[7].ic = '🚛';
  function gn67Visible() { try { var gn = id('goNow'); if (!gn || gn.hidden) return false; var c = getComputedStyle(gn); return c.display !== 'none' && c.visibility !== 'hidden'; } catch (e0) { return false; } }
  function gn67LocText() {
    var s = '';
    try { s = clean(window.__goNowAddr || ''); } catch (e0) {}
    if (!s) { try { var al = id('rk859AddrLine'); if (al) s = clean(String(al.textContent || '').replace(/^[^\s]*\s*/, '')); } catch (e1) {} }
    if (!s) { try { var a = id('dvAddr'); if (a) s = clean(a.textContent || ''); } catch (e2) {} }
    if (!s) { try { s = clean((window.__rk860zLoc && window.__rk860zLoc.addr) || (window.__goNowPos && window.__goNowPos.addr) || ''); } catch (e3) {} }
    if (!s) s = '위치 미연결';
    return s;
  }
  function gn67StackDrop() {
    try {
      var t = T(); if (!t || !t.rkStack) return;
      for (var i = t.rkStack.length - 1; i >= 0; i--) if (t.rkStack[i] && t.rkStack[i].key === 'rk67') {
        var wasTop = (i === t.rkStack.length - 1);
        t.rkStack.splice(i, 1);
        /* v929 (248 P1-4) — 스택에서만 빼면 히스토리 d 가 한 칸 남아 뒤로가기 1번이 빈손이 된다 → 맨 위였으면 히스토리도 되돌림 */
        if (wasTop) { try { history.back(); } catch (eH92) {} }
        break;
      }
    } catch (e0) {}
  }
  /* v929 (249-3) — 출동 화면 «홈» 버튼: 출동 화면·지도를 닫고 처음 화면으로 (LIFO 스택·히스토리 깔끔 정리) */
  function goHomeFromG67() {
    var t = T();
    try { if (t && t.closeGoNow) t.closeGoNow(); } catch (eGH0) {}
    try { closeG67(true); } catch (eGH1) {}
    try { gn67StackDrop(); } catch (eGH1b) {}
    try { var dv = id('dvSheet'); if (dv) dv.style.display = 'none'; } catch (eGH2) {}
    try { if (t && t.openView) t.openView('home', { raw: '' }); } catch (eGH3) {}
    try { window.__rk929GovHome = { at: now(), n: ((window.__rk929GovHome && window.__rk929GovHome.n) || 0) + 1 }; } catch (eGH4) {}
  }
  function ensureG67() {
    if (id('rk67')) return;
    bindBgFx();
    var d = document.createElement('div'); d.id = 'rk67'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '바로출동 3단계 원터치 접수');
    d.innerHTML = '<div id="rk67Top"><button type="button" id="rk67TopBack" aria-label="뒤로">←</button><b>바로출동</b><span id="rk67LiveRow"><i></i>● LIVE</span></div>'
      + '<div id="rk67Loc">📍 현재 위치 확인 중…</div>'
      + '<button type="button" id="rk67FxBtn" class="rk860z-fxbtn" data-rkfx="1" aria-label="배경 연출 바꾸기 — 산소방울·별·우주·눈">산소방울</button>'
      + '<button type="button" id="rk67Gps" aria-label="현재 위치 다시 잡기">◎</button>'
      + '<div id="rk67Card"><div id="rk67Bubbles" aria-hidden="true"></div><div id="rk67Body"></div></div>'
      + '<div id="rk67Toast" role="status" aria-live="polite" hidden></div>'
      + '<button type="button" id="rk67Back" aria-label="뒤로 — 이전 단계로">← 뒤로</button>'
      + '<button type="button" id="rk929GovHome" aria-label="홈으로 — 출동 화면 닫고 처음 화면으로"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2 3.2 10.6h2.6V20h5v-5.6h2.4V20h5v-9.4h2.6Z" fill="currentColor"/></svg><span>홈</span></button>';
    document.body.appendChild(d);
    var bub = id('rk67Bubbles'); if (bub) { var bh = ''; for (var i = 0; i < 10; i++) bh += '<i style="--b0:' + i + '"></i>'; bub.innerHTML = bh; }
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk67Back') || t.closest('#rk67TopBack')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} gn67Back(); return; }
      if (t.closest('#rk929GovHome')) { try { e.preventDefault(); e.stopPropagation(); } catch (eGH9) {} goHomeFromG67(); return; }
      if (t.closest('#rk67Gps')) { try { e.preventDefault(); e.stopPropagation(); } catch (eG) {} gn67FreshGps(); return; }
      var mb = t.closest('[data-rk67mode]');
      if (mb) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} gn67PickMode(mb.getAttribute('data-rk67mode')); return; }
      var sb = t.closest('[data-rk67sym]');
      if (sb) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} gn67PickSym(sb.getAttribute('data-rk67sym')); return; }
      if (t.closest('#rk67ModeChange')) { try { e.preventDefault(); e.stopPropagation(); } catch (eMC) {} G67.guestForm = false; G67.back++; gn67Render(false); return; }
      if (t.closest('#rk67GuestGo')) { try { e.preventDefault(); e.stopPropagation(); } catch (eGG) {} gn67GuestGo(); return; }
      if (t.closest('#rk67ShareLoc')) { try { e.preventDefault(); e.stopPropagation(); } catch (eSH) {} gn67ShareLoc(); return; }
      if (t.closest('#rk67Submit')) { try { e.preventDefault(); e.stopPropagation(); } catch (e3) {} gn67Submit(); return; }
    });
  }
  function gn67FreshGps() {
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        var la = p.coords.latitude, ln = p.coords.longitude;
        fetch(GEO_WHERE + '?lat=' + encodeURIComponent(la) + '&lng=' + encodeURIComponent(ln)).then(function (r) { return r.json(); }).then(function (j) {
          var nm = clean([(j && (j.city || j.province || '')), (j && (j.gu || j.city || '')), (j && (j.name || j.dong || ''))].filter(Boolean).join(' ')) || '현재 위치';
          try { window.__goNowAddr = nm; window.__goNowPos = Object.assign(window.__goNowPos || {}, { lat: la, lng: ln, addr: nm }); } catch (e1) {}
          var loc = id('rk67Loc'); if (loc) loc.textContent = '📍 ' + nm;
          try { window.__rk67GpsAt = { lat: la, lng: ln, addr: nm, at: now() }; } catch (e2) {}
        }).catch(function () { try { window.__goNowAddr = '현재 위치 (' + la.toFixed(4) + ', ' + ln.toFixed(4) + ')'; } catch (e3) {} });
      }, function () {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 6000 });
    } catch (e0) {}
  }
  /* ══ v914 (154번) — 1·2단계 «내 위치 공유하기» 버튼 ═════════════════════════
     · 기존 바로출동 «내위치공유하기»(#dvSendBtn) 핸들러가 쓰는 것과 같은 구성:
       현재 GPS 좌표 + 한글 주소 + 지도 링크(네이버·구글·렉카연대 관제 링크) → Web Share(navigator.share),
       미지원·실패 시 클립보드 복사 + 안내 토스트. GPS 미수신이면 재측위 안내. */
  function gn67Toast(msg) {
    var t = id('rk67Toast'); if (!t) return;
    t.textContent = String(msg || ''); t.hidden = false; t.classList.add('is-on');
    if (gn67Toast._t) clearTimeout(gn67Toast._t);
    gn67Toast._t = setTimeout(function () { try { t.classList.remove('is-on'); setTimeout(function () { t.hidden = true; }, 220); } catch (e0) {} }, 2400);
  }
  function gn67ShareLoc() {
    var pos = null;
    try { pos = window.__goNowPos || window.__rk67GpsAt || null; } catch (e0) {}
    var lat = pos ? Number(pos.lat) : NaN, lng = pos ? Number(pos.lng) : NaN;
    if (!isFinite(lat) || !isFinite(lng) || (Math.abs(lat) < 0.01 && Math.abs(lng) < 0.01)) {
      gn67Toast('위치를 아직 못 잡았어요 — 잠시 뒤 다시 눌러 주세요');
      try { gn67FreshGps(); } catch (e1) {}
      return;
    }
    var addr = gn67LocText(); if (/확인 중/.test(addr)) addr = (pos && pos.addr) || '';
    var url = '';
    try { if (window.__rk815t && typeof window.__rk815t.locUrl === 'function') url = window.__rk815t.locUrl(lat, lng); } catch (e2) {}
    if (!url) url = 'https://rekka24h.kr/rekka-24h/talk.html?loc=' + lat.toFixed(5) + ',' + lng.toFixed(5) + '&nav=1';
    var naver = 'https://map.naver.com/p/search/' + encodeURIComponent(addr || (lat.toFixed(5) + ',' + lng.toFixed(5)));
    var google = 'https://www.google.com/maps?q=' + lat.toFixed(6) + ',' + lng.toFixed(6);
    var title = '렉카연대 내 위치';
    var text = '[렉카연대] 내 위치를 보냈어요.' + (addr ? ('\n주소: ' + addr) : '') + '\n지도: ' + google + '\n네이버지도: ' + naver + '\n렉카연대 관제: ' + url;
    try { window.__rk67Share = { lat: lat, lng: lng, addr: addr, url: url, at: now() }; } catch (e3) {}
    function copied(ok) {
      if (ok) gn67Toast('내 위치 주소를 복사했어요');
      else gn67Toast('위치 링크는 아래 칸에 있어요 — 길게 눌러 복사해 주세요');
    }
    function copyFallback() {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          var pr = navigator.clipboard.writeText(text);
          if (pr && pr.then) { pr.then(function () { copied(true); })['catch'](function () { copied(false); }); return; }
        }
      } catch (e4) {}
      try {
        var ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px';
        document.body.appendChild(ta); ta.select(); var okc = false; try { okc = document.execCommand('copy'); } catch (e5) {}
        document.body.removeChild(ta); copied(okc);
      } catch (e6) { copied(false); }
    }
    if (typeof navigator.share === 'function') {
      try {
        var sh = navigator.share({ title: title, text: text, url: url });
        if (sh && sh.then) {
          sh.then(function () { gn67Toast('내 위치를 공유했어요'); })['catch'](function (err) {
            if (err && err.name === 'AbortError') return;
            copyFallback();
          });
          return;
        }
        gn67Toast('내 위치를 공유했어요'); return;
      } catch (e7) {}
    }
    copyFallback();
  }
  var G67_MODE_LB = { member: '등록 고객(회원)', guest: '비회원', personal: '개인' };
  /* ══ v913 121번 — 수동 접수 순서를 음성과 똑같이 ═══════════════════════════════
     · 1단계(0) = 「고장 여부(증상 선택)」 + 「전화로 상담하기」 두 갈래
     · 2단계(1) = 회원 / 개인 고객 · 비회원(가입 등록: 전화번호·차종·번호판)   · 단 등록된 분(내 정보에 전화번호 있음)은 2단계 자체가 없음 → 증상만 고르면 바로 접수 확인(단계 번호도 표시 안 함)
     · 3단계(2) = 접수 확인 → 접수   · 등록된 번호·차량은 내 정보(rk101_profile_v1)·기록에 누적(다음부터 자동 채움) */
  function gn67Profile() {
    var out = { phone: '', name: '', model: '', plate: '', car: '' };
    try {
      var p = JSON.parse(localStorage.getItem('rk101_profile_v1') || 'null') || {};
      var v = (p.vehicle && typeof p.vehicle === 'object') ? p.vehicle : {};
      var c = (p.car && typeof p.car === 'object') ? p.car : {};
      out.phone = clean(p.phone || p.tel || '');
      out.name = clean(p.name || p.nick || '');
      out.model = clean(v.model || c.model || '');
      out.plate = clean(v.plate || c.plate || '');
      var ton = clean(v.ton || c.ton || '');
      out.car = [out.model, (ton && !/톤$/.test(out.model) ? (ton + '톤') : ''), out.plate].filter(Boolean).join(' · ');
    } catch (e0) {}
    if (!out.phone) {
      try {
        var o = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null') || {};
        out.phone = clean(o.phone || ''); if (!out.name) out.name = clean(o.name || ''); if (!out.car) out.car = clean(o.car || '');
      } catch (e1) {}
    }
    if (!out.phone) {
      try {
        var cc = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null') || {};
        out.phone = clean(cc.tel || cc.phone || ''); if (!out.name) out.name = clean(cc.name || '');
        if (!out.car) out.car = clean([cc.model || cc.car || '', cc.plate || cc.number || ''].filter(Boolean).join(' · '));
      } catch (e2) {}
    }
    return out;
  }
  function gn67RegPhone() { var d = String(gn67Profile().phone || '').replace(/[^0-9]/g, ''); return d.length >= 10; }
  function gn67FmtTel(s) { var d = String(s || '').replace(/[^0-9]/g, '').slice(0, 11); if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7); return d; }
  function gn67SaveReg(r) {
    try {
      r = r || {};
      var p = {}; try { p = JSON.parse(localStorage.getItem('rk101_profile_v1') || 'null') || {}; } catch (e0) {}
      var v = (p.vehicle && typeof p.vehicle === 'object') ? p.vehicle : {};
      var c = (p.car && typeof p.car === 'object') ? p.car : {};
      var d = String(r.phone || '').replace(/[^0-9]/g, '').slice(0, 11);
      if (d.length < 10) return false;
      var ftel = gn67FmtTel(d);
      p.phone = ftel;
      if (r.name) p.name = String(r.name).slice(0, 24);
      var model = clean(r.model || ''), plate = clean(r.plate || '').replace(/\s+/g, '');
      if (model) { v.model = model.slice(0, 24); c.model = v.model; }
      if (plate) { v.plate = plate.slice(0, 16); c.plate = v.plate; }
      p.vehicle = v; p.car = c; p.updatedAt = now();
      try { localStorage.setItem('rk101_profile_v1', JSON.stringify(p)); } catch (e1) {}
      try { localStorage.setItem('rk853_profile_v1', JSON.stringify({ name: p.name || p.nick || '', phone: ftel, car: [v.model || '', v.plate || ''].filter(Boolean).join(' · ') })); } catch (e2) {}
      try { localStorage.setItem('rk_cust_car_v1', JSON.stringify({ name: p.name || '', tel: ftel, model: v.model || '', car: v.plate || '', plate: v.plate || '', area: '', ins: '', savedAt: now() })); } catch (e3) {}
      try { localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carType: v.model || '', carNo: v.plate || '', ton: v.ton || '' })); } catch (e4) {}
      try { window.__rk913RegSaved = { phone: ftel, model: v.model || '', plate: v.plate || '', at: now() }; } catch (e5) {}
      return true;
    } catch (e6) { return false; }
  }
  function gn67GuestGo() {
    if (!G67.open) return;
    var phEl = id('rk67GPhone'), moEl = id('rk67GModel'), plEl = id('rk67GPlate'), err = id('rk67GErr');
    var phone = clean(phEl ? phEl.value : '');
    var d = phone.replace(/\D/g, '');
    if (d.length < 10) {
      if (err) { err.hidden = false; err.textContent = '전화번호(010 번호)를 입력해 주세요 — 가입 등록에 꼭 필요해요.'; }
      if (phEl) { try { phEl.focus(); } catch (e0) {} }
      return;
    }
    var model = clean(moEl ? moEl.value : '');
    var plate = clean(plEl ? plEl.value : '').replace(/\s+/g, '');
    G67.guest = { phone: gn67FmtTel(d), name: G67.guest ? (G67.guest.name || '') : '', model: model, plate: plate };
    gn67SaveReg(G67.guest);
    G67.mode = 'guest'; G67.stage = 2; G67.guestForm = false;
    try { window.__rk67Pick = { mode: 'guest', symptom: G67.symptom, symptomLabel: G67.symptomLabel, phone: G67.guest.phone, model: model, plate: plate, at: now() }; } catch (e1) {}
    gn67Render(false);
  }
  function gn67Render(back) {
    ensureG67();
    var body = id('rk67Body'); if (!body) return;
    var st = G67.stage, h = '';
    var locEsc = esc(gn67LocText());
    var reg = gn67RegPhone();
    /* 등록된 분(2단계를 건너뛰는 분)은 단계 번호를 아예 표시하지 않는다 — 번호가 보이는 건 «1단계를 실제로 거친» 경우만 */
    var showProg = (!reg || G67.stepped);
    var prog = function (n, total) { return showProg ? ('<span class="rk67-prog" id="rk67Prog">' + n + ' / ' + total + '</span>') : ''; };
    if (st === 0) {
      var g = '';
      G67_SYMS.forEach(function (s) {
        g += '<button type="button" data-rk67sym="' + s.code + '" aria-label="' + esc(s.lb) + '"><i aria-hidden="true">' + s.ic + '</i><b>' + esc(s.lb) + '</b></button>';
      });
      h = '<div class="rk67-hd">' + prog(1, 3) + '<span class="rk67-ttl" id="rk67Ttl">어떤 고장인가요?</span></div>'
        + '<p class="rk67-sub">' + (reg ? '증상 하나만 누르면 내 차·번호로 바로 접수돼요.' : '고장·펑크·견인 중 맞는 것 하나를 누르면 다음으로 넘어가요.') + '</p>'
        + '<div id="rk67SymGrid" role="group" aria-label="증상 9칸">' + g + '</div>'
        + '<div class="rk67-foot">'
        + '<a id="rk67CallAsk" class="rk67-callask" href="tel:15994984" aria-label="전화로 상담하기 — 1599-4984"><span aria-hidden="true">📞</span> 전화로 상담하기</a>'
        + '<button type="button" id="rk67ShareLoc" class="rk67-share" aria-label="내 위치 공유하기 — 현재 위치 주소·지도 링크를 카톡·문자로 보내기"><i aria-hidden="true"></i>내 위치 공유하기</button>'
        + '</div>';
    } else if (st === 1) {
      if (G67.guestForm) {
        /* v939 (273번 · #256669) — 선택을 마친 뒤에는 큰 4칸 버튼을 접고 «선택: 개인 [변경]» 1줄 요약만 남긴다 */
        var gfm = G67.mode || 'guest';
        var gflb = G67_MODE_LB[gfm] || (gfm === 'personal' ? '개인' : '비회원');
        h = '<div class="rk67-hd">' + prog(2, 3) + '<span class="rk67-ttl" id="rk67Ttl">고객 정보를 입력해 주세요</span></div>'
          + '<p class="rk67-sub">선택한 유형 그대로 접수해요 — 필요한 칸만 채워 주세요.</p>'
          + '<div id="rk67Picked" class="rk67-picked"><span class="rk67-picked-tx">선택: <b>' + esc(gflb) + '</b></span><button type="button" id="rk67ModeChange" aria-label="고객 유형 다시 고르기">변경</button></div>'
          + '<button type="button" id="rk67ShareLoc" class="rk67-share is-big" aria-label="내 위치 공유하기 — 현재 위치 주소·지도 링크를 카톡·문자로 보내기"><i aria-hidden="true"></i>내 위치 공유하기</button>'
          + '<div id="rk67GuestForm">'
          + '<div id="rk67Fields">'
          + '<label><span>전화번호 <em style="color:#be123c;font-style:normal">필수</em></span><input type="tel" id="rk67GPhone" inputmode="tel" autocomplete="tel" value="' + esc((G67.guest && G67.guest.phone) || '') + '" placeholder="010-0000-0000"></label>'
          + '<label><span>차종</span><input type="text" id="rk67GModel" autocomplete="off" value="' + esc((G67.guest && G67.guest.model) || '') + '" placeholder="예: 1톤 트럭 · 5톤 윙바디"></label>'
          + '<label><span>번호판</span><input type="text" id="rk67GPlate" autocomplete="off" value="' + esc((G67.guest && G67.guest.plate) || '') + '" placeholder="예: 82가0291"></label>'
          + '</div>'
          + '<p id="rk67GErr" hidden role="alert"></p>'
          + '<button type="button" id="rk67GuestGo">등록하고 다음 →</button>'
          + '</div>';
      } else {
        h = '<div class="rk67-hd">' + prog(2, 3) + '<span class="rk67-ttl" id="rk67Ttl">어떤 고객이세요?</span></div>'
          + '<p class="rk67-sub">처음이시면 비회원·개인으로 가입 등록할게요. 급하면 바로 전화하세요.</p>'
          + '<div id="rk67Modes" role="group" aria-label="고객 구분 선택 — 4버튼">'
          + '<button type="button" id="rk67ModeMember" data-rk67mode="member" aria-label="등록 고객(회원) — 내 차·번호 자동 채움"><span>등록 고객(회원)</span><small>내 차·번호 자동 채움</small></button>'
          + '<button type="button" id="rk67ModeGuest" data-rk67mode="guest" aria-label="비회원 — 번호·차량 가입 등록"><span>비회원</span><small>번호·차량 가입 등록</small></button>'
          + '<button type="button" id="rk67ModePersonal" data-rk67mode="personal" aria-label="개인 — 번호만 넣고 바로 접수"><span>개인</span><small>번호만 넣고 바로 접수</small></button>'
          + '<button type="button" id="rk67ModeCall" data-rk67mode="call" aria-label="전화 상담 — 눌러서 바로 전화 연결"><span>전화 상담</span><small class="rk67-callpad" aria-hidden="true">&#160;</small></button>'
          + '</div>'
          + '<button type="button" id="rk67ShareLoc" class="rk67-share is-big" aria-label="내 위치 공유하기 — 현재 위치 주소·지도 링크를 카톡·문자로 보내기"><i aria-hidden="true"></i>내 위치 공유하기</button>';
      }
    } else if (st === 2) {
      var m = G67.mode || 'guest', mlb = G67_MODE_LB[m] || '개인 고객 · 비회원';
      var prof = gn67Profile();
      var gph = (G67.guest && G67.guest.phone) || '';
      var gcar = (G67.guest && G67.guest.model) ? [G67.guest.model, G67.guest.plate].filter(Boolean).join(' · ') : '';
      var ph = m === 'member' ? prof.phone : (gph || prof.phone);
      var carV = m === 'member' ? prof.car : (gcar || prof.car);
      if (!carV) {
        try { var sc0 = (window.__rk859 && window.__rk859.savedCustomer) ? (window.__rk859.savedCustomer() || {}) : {}; if (sc0.car) carV = clean(sc0.car); if (!ph && sc0.phone) ph = clean(sc0.phone); } catch (eS0) {}
      }
      var fields = '';
      if (m === 'member') {
        fields = '<div id="rk67Fields"><label><span>내 연락처 (자동 채움)</span><input type="tel" id="rk67Phone" inputmode="tel" autocomplete="tel" value="' + esc(ph) + '" placeholder="010-0000-0000"></label>'
          + '<label><span>내 차 (자동 채움)</span><input type="text" id="rk67Car" value="' + esc(carV) + '" placeholder="예: 5톤 메가트럭 · 82가0291"></label></div>';
      } else {
        fields = '<div id="rk67Fields"><label><span>연락처 <em style="color:#be123c;font-style:normal">필수</em></span><input type="tel" id="rk67Phone" inputmode="tel" autocomplete="tel" value="' + esc(ph) + '" placeholder="010-0000-0000"></label>'
          + '<label><span>차종 · 번호판</span><input type="text" id="rk67Car" value="' + esc(carV) + '" placeholder="예: 1톤 트럭 · 82가0291"></label>'
          + '<label><span>이름 (선택)</span><input type="text" id="rk67Name" autocomplete="name" value="' + esc((G67.guest && G67.guest.name) || '') + '" placeholder="레키친구"></label></div>';
      }
      h = '<div class="rk67-hd">' + prog(3, 3) + '<span class="rk67-ttl" id="rk67Ttl">접수 확인</span></div>'
        + '<p class="rk67-sub">' + (m === 'member' ? '내 정보로 채웠어요 — 확인하고 바로 접수해요.' : '위치와 증상을 확인하고 바로 접수해요.') + '</p>'
        + '<div id="rk67Sum"><span>' + esc(mlb) + '</span><span>' + esc(G67.symptomLabel || G67.symptom || '출동') + '</span><span>📍 ' + locEsc + '</span></div>'
        + fields
        + '<label id="rk67ConsentLb"><input type="checkbox" id="rk67Consent"><span><b>[필수]</b> 개인정보 이용 동의 — 배정된 기사님 연락처에만 사용해요</span></label>'
        + '<p id="rk67Err" hidden role="alert"></p>'
        + '<button type="button" id="rk67Submit">렉카연대 접수하기</button>';
    } else if (st === 3) {
      var steps = ['위치 확인', '관제 연결', '레키 깨우는 중'];
      var sh = '';
      for (var i = 0; i < steps.length; i++) sh += '<span class="' + (i < G67.waitStep ? 'done' : (i === G67.waitStep ? 'on' : '')) + '">' + steps[i] + '</span>';
      h = '<div id="rk67Wait" role="status" aria-live="polite"><div id="rk67WaitRing"><b>●</b><span>LIVE</span></div>'
        + '<div class="rk67-hd" style="justify-content:center"><span class="rk67-prog">연결 중</span><span class="rk67-ttl">' + esc(G67.symptomLabel || '출동') + ' 접수 연결</span></div>'
        + '<div id="rk67WaitSteps">' + sh + '</div>'
        + '<p class="rk67-sub" style="margin:0">잠시만 기다려 주세요 — 연결되면 바로 접수번호를 띄워 드려요.</p></div>';
    } else if (st === 4) {
      h = '<div id="rk67Wait" role="status" aria-live="polite" style="gap:8px"><div id="rk67WaitRing"><b>✓</b><span>접수</span></div>'
        + '<div class="rk67-hd" style="justify-content:center"><span class="rk67-prog">접수 완료</span><span class="rk67-ttl">관제 연결 중</span></div>'
        + '<div id="rk67DoneCode" style="font-size:44px;font-weight:900;letter-spacing:1px;color:#0b3a5c;line-height:1.05">접수 완료 · 번호 ' + esc(G67.code || '—') + '</div>'
        + '<p class="rk67-sub" style="margin:0">우측 상단 관제 PIP에 올리는 중… <span style="font-weight:800;color:#b45309">(로컬 미리보기 모의 접수)</span></p></div>';
    }
    body.innerHTML = h;
    var card = id('rk67Card');
    if (card && back) { card.classList.remove('is-back'); void card.offsetWidth; card.classList.add('is-back'); }
    var loc = id('rk67Loc'); if (loc) loc.textContent = '📍 ' + gn67LocText();
    try { H.setAttribute('data-rk67-stage', st === 3 ? 'wait' : (st === 4 ? 'done' : String(st))); } catch (eSt) {}
    try { if (G67.stages[G67.stages.length - 1] !== st) G67.stages.push(st); } catch (eStg) {}
    try { window.__rk67State = { open: G67.open, stage: st, mode: G67.mode, modeLabel: G67_MODE_LB[G67.mode] || '', symptom: G67.symptom, symptomLabel: G67.symptomLabel, code: G67.code, waitStep: G67.waitStep, loc: gn67LocText(), registered: reg, at: now() }; } catch (e0) {}
  }
  function openG67() {
    if (G67.open) return;
    ensureG67();
    G67.open = true; G67.stage = 0; G67.mode = ''; G67.symptom = ''; G67.symptomLabel = ''; G67.code = ''; G67.waitStep = 0; G67.startedAt = now(); G67.doneHideAt = 0;
    G67.guestForm = false; G67.guest = { phone: '', name: '', model: '', plate: '' }; G67.stages = [0]; G67.stepped = false;
    try { window.__rk67Closed = null; } catch (eClr) {}
    H.setAttribute('data-rk67', '1');
    gn67Render(false);
    var t = T();
    if (t && t.rkStack) {
      var closeFn = function () {
        if (G67.open && G67.stage > 0 && G67.stage < 3) { G67.stage--; G67.back++; gn67Render(true); stackPush('rk67', closeFn); }
        else { closeG67(true); try { if (t.closeGoNow) t.closeGoNow(); } catch (e0) {} }
      };
      if (!stackHas('rk67')) stackPush('rk67', closeFn);
    }
  }
  function closeG67(silent) {
    G67.open = false; G67.stage = 0; G67.code = ''; G67.waitStep = 0; G67.guestForm = false;
    H.removeAttribute('data-rk67'); H.removeAttribute('data-rk67-stage');
    try { window.__rk67State = { open: false, stage: 0, at: now() }; } catch (e0) {}
    if (!silent) gn67StackDrop();
  }
  function gn67Back() {
    if (!G67.open) return;
    if (G67.stage === 3 || G67.stage === 4) return;
    if (G67.stage === 1 && G67.guestForm) {
      /* v939 (273번) — «변경» 없이 뒤로가면 4버튼 선택 화면으로 */
      G67.guestForm = false; G67.back++; gn67Render(true); return;
    }
    if (G67.stage === 2) {
      /* 등록된 분은 2단계가 없으니 확인 → 증상(1단계)으로 바로 */
      G67.stage = (G67.mode === 'member' && gn67RegPhone()) ? 0 : 1;
      G67.guestForm = false; G67.back++; gn67Render(true); return;
    }
    if (G67.stage === 1) {
      if (G67.guestForm) { G67.guestForm = false; G67.back++; gn67Render(true); return; }
      G67.stage = 0; G67.back++; gn67Render(true); return;
    }
    /* v913 — goNow 를 먼저 닫아 LIFO 스택·히스토리가 한꺼번에 정리되게(뒤로가기 1회분 어긎남 0) */
    try { if (T() && T().closeGoNow) T().closeGoNow(); } catch (e0) {}
    closeG67(false);
  }
  function gn67PickMode(m) {
    if (!G67.open) return;
    /* v914 (154번 · #238001·#238004) — 2단계 4버튼: 등록 고객(회원) · 비회원 · 개인 · 전화 상담(전화번호 글씨 없이 tel:15994984 연결) */
    if (m === 'call') { try { location.href = 'tel:15994984'; } catch (eC0) {} return; }
    m = (m === 'member') ? 'member' : (m === 'personal' ? 'personal' : 'guest');
    G67.mode = m;
    try { window.__rk67Pick = { mode: m, at: now() }; } catch (e0) {}
    if (m === 'guest' || m === 'personal') { G67.guestForm = true; G67.stage = 1; gn67Render(false); return; }   /* 2단계 = 가입 등록(전화번호·차종·번호판) 입력 칸 펼침 */
    G67.guestForm = false; G67.stage = 2;
    gn67Render(false);
  }
  function gn67PickSym(code, opts) {
    if (!G67.open) return;
    G67.symptom = code || '기타';
    var lb = code || '기타';
    for (var i = 0; i < G67_SYMS.length; i++) if (G67_SYMS[i].code === code) { lb = G67_SYMS[i].lb; break; }
    G67.symptomLabel = lb;
    if (opts && opts.mode) {
      /* 음성 속도전 — 번호·차량을 이미 말로 받았으면 2단계 없이 바로 접수 확인 */
      G67.mode = (opts.mode === 'member') ? 'member' : 'guest';
      G67.guest = { phone: String(opts.phone || ''), name: String(opts.name || ''), model: String(opts.model || ''), plate: String(opts.plate || '') };
      G67.guestForm = false; G67.stage = 2;
      if (G67.mode === 'guest' && G67.guest.phone) gn67SaveReg(G67.guest);
    } else if (gn67RegPhone()) {
      /* 등록된 분은 아예 2단계 자체가 없음 — 내 차·번호가 이미 있으니 곧바로 접수 확인 */
      G67.mode = 'member'; G67.stage = 2; G67.guestForm = false;
    } else {
      G67.mode = ''; G67.stage = 1; G67.guestForm = false; G67.stepped = true;
    }
    try { window.__rk67Pick = { mode: G67.mode, symptom: code, symptomLabel: lb, at: now() }; } catch (e1) {}
    gn67Render(false);
  }
  function gn67SetVal(el, val) {
    if (!el) return;
    try { var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); if (d && d.set) d.set.call(el, val); else el.value = val; } catch (e0) { el.value = val; }
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e2) {}
  }
  function gn67Submit() {
    if (!G67.open || G67.stage === 3 || G67.stage === 4) return;
    var phEl = id('rk67Phone'); var phone = clean(phEl ? phEl.value : '');
    var digits = phone.replace(/\D/g, '');
    var ck = id('rk67Consent'); var err = id('rk67Err'); var clb = id('rk67ConsentLb');
    if (digits.length < 10) {
      if (err) { err.hidden = false; err.textContent = '연락처(010 번호)를 입력해 주세요 — 비회원 접수에 꼭 필요해요.'; }
      if (phEl) { try { phEl.focus(); } catch (e0) {} }
      return;
    }
    if (!(ck && ck.checked)) {
      if (err) { err.hidden = false; err.textContent = '개인정보 이용 동의에 체크하시면 바로 접수돼요.'; }
      if (clb) clb.classList.add('is-miss');
      return;
    }
    if (clb) clb.classList.remove('is-miss');
    var carEl = id('rk67Car'); var car = clean(carEl ? carEl.value : '');
    var nameEl = id('rk67Name'); var name = clean(nameEl ? nameEl.value : '');
    /* 121번 ⑮ — 비회원이 입력한 번호·차량은 내 정보·기록에 누적 (다음부터 자동 채움 · 2단계 없음) */
    if (G67.mode !== 'member' && digits.length >= 10) {
      try {
        var parts = String(car || '').split(/\s*[·,]\s*/).filter(Boolean);
        var mdl = '', plt = '';
        if (parts.length > 1) { mdl = parts[0]; plt = parts.slice(1).join(' '); }
        else if (parts.length === 1) { if (/\d{2,3}\s*[가-힣]\s*\d{4}/.test(parts[0])) plt = parts[0]; else mdl = parts[0]; }
        gn67SaveReg({ phone: phone, name: name, model: mdl, plate: plt });
      } catch (eReg) {}
    }
    G67.stage = 3; G67.waitStep = 0; G67.receiptAt = 0; G67.doneHideAt = 0;
    try { window.__rk67Closed = null; } catch (eClr2) {}
    gn67Render(false);
    try { window.__rk67Submit = { mode: G67.mode, symptom: G67.symptom, phone: phone, car: car, name: name, at: now() }; } catch (e0) {}
    /* 실제 기존 접수 흐름을 그대로 사용한다(기존 화면·파일 유지) — 우리 오버레이가 그 위에서 연출만 */
    setTimeout(function () {
      try {
        if (window.__rk815t && typeof window.__rk815t.openSheet === 'function') window.__rk815t.openSheet('rekka', { sym: G67.symptom || '견인' });
      } catch (eO) {}
      try { if (window.__rk859 && window.__rk859.setRekkaMode) window.__rk859.setRekkaMode((G67.mode === 'member') ? 'member' : 'personal'); } catch (eM) {}
      setTimeout(function () {
        try { gn67SetVal(id('dvRekkaPhone'), phone); } catch (eP) {}
        try { if (car) gn67SetVal(id('dvRekkaCar'), car); } catch (eC) {}
        try { var dc = id('dvRekkaConsent'); if (dc) { dc.checked = true; dc.dispatchEvent(new Event('change', { bubbles: true })); } } catch (eD) {}
        try { var dc2 = id('dvRekkaConsent'); if (dc2) dc2.checked = true; } catch (eD2) {}
        try { var btn = id('dvRekkaSubmit'); if (btn) { btn.disabled = false; btn.click(); } } catch (eB) {}
      }, 60);
    }, 420);
  }
  var G67_GN_WAS = false;
  function tickG67() {
    var on = gn67Visible();
    if (!on) {
      G67_GN_WAS = false;
      if (G67.open) { closeG67(true); gn67StackDrop(); }
      return;
    }
    if (!G67_GN_WAS) { G67_GN_WAS = true; if (!G67.open) openG67(); return; }
    if (!G67.open) return;   /* 이번 goNow 세션에서 이미 닫힘(접수 완료 등) — 다시 열지 않음 */
    var loc = id('rk67Loc'); if (loc) { var lt = '📍 ' + gn67LocText(); if (loc.textContent !== lt) loc.textContent = lt; }
    if (G67.stage === 3) {
      var step = 0;
      try { if (window.__rk815tLastPost || window.__rk816fDispatchPost) step = 1; } catch (e0) {}
      try { var stt = (window.__rk815t && window.__rk815t.state) ? window.__rk815t.state() : null; if (stt && stt.receipt && stt.receipt.code) step = 2; } catch (e1) {}
      if (step > G67.waitStep) { G67.waitStep = step; gn67Render(false); }
      if (step >= 2) {
        var code = ''; try { var s2 = window.__rk815t.state(); code = String((s2 && s2.receipt && s2.receipt.code) || ''); } catch (e2) {}
        if (!G67.receiptAt) { G67.receiptAt = now(); G67.code = code || 'MOCK'; }
      }
      if (G67.receiptAt && now() - G67.receiptAt > 260 && G67.stage === 3) {
        G67.stage = 4; G67.waitStep = 3; gn67Render(false);
        try { window.__rk67Done = { code: G67.code, at: now() }; } catch (e3) {}
        setTimeout(function () { try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(3); } catch (e4) {} }, 1400);
        /* v892 120번 — 예전에는 2초 뒤 자동으로 닫혀 홈으로 튕겼다(«접수 중 홈 이탈» #218778).
           이제 접수 완료 카드는 사용자가 [← 뒤로]·[관제 PIP] 로 직접 닫을 때까지 그대로 유지한다. */
        G67.doneHideAt = 0;
      }
    } else if (G67.stage === 4) {
      /* v892 120번 — 접수 완료 카드 자동 닫힘(2초) 제거: 홈 튕김 0 · 사용자가 직접 닫을 때만 닫힘 */
    }
  }
  window.__rk67 = {
    state: function () { return { open: G67.open, stage: G67.stage, mode: G67.mode, symptom: G67.symptom, symptomLabel: G67.symptomLabel, code: G67.code, waitStep: G67.waitStep, back: G67.back, loc: gn67LocText(), registered: gn67RegPhone(), guestForm: !!G67.guestForm, guest: { phone: G67.guest.phone || '', model: G67.guest.model || '', plate: G67.guest.plate || '' }, stages: G67.stages.slice() }; },
    open: openG67, close: function () { closeG67(false); }, back: gn67Back, pickMode: gn67PickMode, pickSym: gn67PickSym, submit: gn67Submit,
    profile: gn67Profile, saveReg: gn67SaveReg, isReg: gn67RegPhone
  };

  /* ══════════════════════════════════════════════════════════════════════════
     #203501 / #203583 — 관제 신규 접수 알림음(Web Audio 0KB) + 레키 음성 안내
     ══════════════════════════════════════════════════════════════════════════ */
  var AL = { on: true, armed: false, unlocked: false, ctx: null, log: [], observed: {}, lastCodeAlert: 0, lastCode: '', fetchWrapped: false };
  try { AL.on = localStorage.getItem('rk860z_alert_on_v1') !== '0'; } catch (e_al0) {}
  function alCtx() {
    try {
      if (!AL.ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; AL.ctx = new AC(); }
      if (AL.ctx.state === 'suspended') { try { AL.ctx.resume(); } catch (e0) {} }
      return AL.ctx;
    } catch (e1) { return null; }
  }
  function alBeep(freq, t0, dur, gainV, type) {
    var c = AL.ctx; if (!c) return;
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gainV, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e0) {}
  }
  function alVoice(msg) {
    try {
      window.__rk860zAlertTts = msg; window.__rk860zAlertTtsAt = now();
      var syn = window.speechSynthesis;
      if (syn && window.SpeechSynthesisUtterance) {
        try { if (syn.cancel) syn.cancel(); } catch (e0) {}
        var u = new window.SpeechSynthesisUtterance(msg);
        u.lang = 'ko-KR'; u.rate = 1.02; u.pitch = 1.02;
        try { var vv = syn.getVoices ? syn.getVoices() : []; for (var i = 0; i < vv.length; i++) if (/ko/i.test(vv[i].lang || '')) { u.voice = vv[i]; break; } } catch (e1) {}
        try { syn.speak(u); window.__rk860zAlertTtsSpoke = (window.__rk860zAlertTtsSpoke || 0) + 1; return true; } catch (e2) {}
      }
    } catch (e3) {}
    return false;
  }
  function zPlayAlert(source, info) {
    info = info || {};
    var ok = false, running = false;
    try {
      var c = alCtx();
      if (c) {
        var t = c.currentTime + 0.03;
        for (var b = 0; b < 2; b++) { var tt = t + b * 0.5; alBeep(880, tt, 0.16, 0.15, 'sine'); alBeep(1318.5, tt + 0.15, 0.22, 0.15, 'sine'); }
        running = (c.state === 'running'); ok = true;
      }
    } catch (e0) {}
    var msg = '';
    if (source === 'new-request' || source === 'rk816f-ring') {
      var area = clean(info.area || info.addr || ''), sym = clean(info.symptom || '');
      msg = (area || sym) ? ('새 출동 접수가 들어왔어요! ' + (area ? area + ' ' : '') + (sym ? sym + ' ' : '') + '요청입니다.') : '새 출동 접수가 들어왔어요! 확인해 주세요.';
      var spoke = alVoice(msg);
      if (!running) { /* 첫 탭 전엔 브라우저 정책상 무음 — 상태 버튼으로 1탭 켜기 */ }
    } else {
      msg = '알림 테스트입니다. 새 출동 접수가 들어오면 이렇게 알려드려요.';
      alVoice(msg);
    }
    var rec = { source: source || 'test', code: info.code || '', ok: ok, running: running, state: AL.ctx ? AL.ctx.state : 'none', voice: msg, at: now() };
    AL.log.push(rec); if (AL.log.length > 40) AL.log.shift();
    try {
      window.__rk860zAlertLog = AL.log.slice(); window.__rk860zAlertLast = rec;
      window.__rk860zAlertCalls = (window.__rk860zAlertCalls || 0) + 1;
    } catch (e1) {}
    paintAlertBar();
    return ok;
  }
  window.playAlert = function (info) { return zPlayAlert('test', (info && typeof info === 'object') ? info : {}); };
  window.__rk860zPlayAlert = window.playAlert;
  function handleDispatchResp(j) {
    try {
      if (!j || !j.ok || !Array.isArray(j.items)) return;
      for (var i = 0; i < j.items.length; i++) {
        var it = j.items[i] || {}; var code = String(it.code || ''); if (!code) continue;
        if (AL.observed[code]) continue;
        AL.observed[code] = 1;
        var status = String(it.status || 'new');
        if (status === 'new') {
          if (now() - (AL.lastCodeAlert || 0) > 600) {
            AL.lastCodeAlert = now(); AL.lastCode = code;
            try { window.__rk860zAlertedCodes = (window.__rk860zAlertedCodes || []).concat([code]); } catch (e0) {}
            zPlayAlert('new-request', { code: code, area: it.addr || it.area || '', symptom: it.symptom || '' });
          }
        }
      }
    } catch (e1) {}
  }
  function wrapDispatchFetch() {
    try {
      if (AL.fetchWrapped || typeof window.fetch !== 'function') return;
      AL.fetchWrapped = true;
      var orig = window.fetch;
      window.fetch = function (url, opts) {
        var u = String(url || '');
        var p = orig.apply(this, arguments);
        if (u.indexOf('/api/admin/dispatch/requests') >= 0 && u.indexOf('/status') < 0) {
          try { p.then(function (r) { try { r.clone().json().then(handleDispatchResp).catch(function () {}); } catch (e0) {} }); } catch (e1) {}
        }
        return p;
      };
    } catch (e2) {}
  }
  function wrapInboxSfx() {
    try {
      var f = window.__rk816fSfx;
      if (typeof f !== 'function' || f.__zWrap) return;
      var prev = f;
      var w = function (kind) {
        var r = prev.apply(this, arguments);
        if (kind === 'ring' && now() - (AL.lastCodeAlert || 0) > 1500) { AL.lastCodeAlert = now(); zPlayAlert('rk816f-ring', {}); }
        return r;
      };
      w.__zWrap = 1; window.__rk816fSfx = w;
    } catch (e0) {}
  }
  function alRunning() { try { return !!(AL.ctx && AL.ctx.state === 'running'); } catch (e0) { return false; } }
  function alUnlock() {
    try { alCtx(); } catch (e0) {}
    AL.unlocked = true;
    try { if (window.speechSynthesis && typeof window.speechSynthesis.resume === 'function') window.speechSynthesis.resume(); } catch (e1) {}
  }
  function paintAlertBar() {
    var tg = id('rk860zAlertToggle'); if (!tg) return;
    var run = alRunning();
    var active = !!(AL.on && AL.armed && run);
    tg.classList.toggle('is-on', active);
    tg.classList.toggle('is-off', !active);
    tg.setAttribute('aria-pressed', active ? 'true' : 'false');
    tg.textContent = active ? '🔔 알림음·음성 ON — 누르면 끄기' : '🔔 알림음·음성 꺼짐 — 터치해서 켜기';
  }
  function onAlertToggle(e) {
    try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
    if (!AL.on || !AL.armed) {
      AL.on = true; AL.armed = true; alUnlock();
      try { localStorage.setItem('rk860z_alert_on_v1', '1'); } catch (e1) {}
      paintAlertBar(); zPlayAlert('test', {});
    } else {
      AL.on = false; AL.armed = false;
      try { localStorage.setItem('rk860z_alert_on_v1', '0'); } catch (e2) {}
      try { if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel(); } catch (e3) {}
      paintAlertBar();
    }
    try { window.__rk860zAlertOn = AL.on; window.__rk860zAlertArmed = AL.armed; } catch (e4) {}
  }
  function tickAlertBar() {
    try { wrapDispatchFetch(); } catch (e0) {}
    try { wrapInboxSfx(); } catch (e1) {}
    try {
      var gn = id('goNow');
      var on = !!(gn && !gn.hidden);
      var bar = id('rk860zAlertBar');
      if (!bar && on && gn) {
        bar = document.createElement('div'); bar.id = 'rk860zAlertBar';
        bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '관제 알림음·레키 음성 설정');
        bar.innerHTML = '<button type="button" id="rk860zAlertToggle" aria-pressed="false">🔔 알림음·음성 ON — 터치해서 켜기</button>'
          + '<button type="button" id="rk860zAlertTest">🔔 알림 테스트</button>';
        gn.appendChild(bar);
        bar.addEventListener('click', function (e) {
          var t = e.target; if (!t || !t.closest) return;
          if (t.closest('#rk860zAlertToggle')) { onAlertToggle(e); return; }
          if (t.closest('#rk860zAlertTest')) {
            try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
            alUnlock(); AL.on = true; AL.armed = true; paintAlertBar(); zPlayAlert('test', {});
          }
        });
      }
      if (bar) { if (bar.hidden === on) bar.hidden = !on; if (on) paintAlertBar(); }
      var ck = id('dvRekkaConsent'), hint = id('rk860zConsentHint');
      if (ck && ck.checked) {
        if (hint && !hint.hidden) hint.hidden = true;
        var hl = id('dvRekkaConsentLb'); if (hl) hl.classList.remove('rk860z-consent-hl');
      }
    } catch (e2) {}
  }

  function tickHomeGuard() {
    /* 65-LIFO — 홈(스택 0)이 맨 밑 기본 엔트리(base)에 있을 때 뒤로가기 1번이면 앱을 벗어나던 구멍 보강:
       스택 0 이면 항상 가드 엔트리를 한 겹 적재한다(rkOnPop 이 다시 적재하는 기존 구조와 합치) */
    try {
      var tt = T(); if (!tt || !tt.rkStack || !tt.hal || !tt.hal.ready) return;
      if (tt.rkStack.length !== 0) return;
      var hs = history.state;
      if (!hs || hs.base === 1 || !hs.rkTalk) {
        history.pushState({ rkTalk: 1, d: 0, k: '' }, '', location.href);
        try { window.__rk860zGuardPushed = (window.__rk860zGuardPushed || 0) + 1; } catch (e0) {}
      }
    } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     종합 틱
     ══════════════════════════════════════════════════════════════════════════ */
  var TICK = 0;
  function tick() {
    TICK++;
    try { tickHomeFont(); } catch (e0) {}
    try { tickHomeOrderBtn(); } catch (e1) {}
    try { bindOrderDrag(); } catch (e2) {}
    try { tickMotionChip(); } catch (e3) {}
    try { tickCam(); } catch (e4) {}
    try { bindTrayClick(); } catch (e5) {}
    try { wrapOldCam(); } catch (e6) {}
    try { wrapFastCallme(); } catch (e7) {}
    try { wrapTalkCore(); } catch (e8) {}
    try { bindHomeBtn(); } catch (e9) {}
    try { bindBgFx(); } catch (e9b) {}
    try { tickAlertBar(); } catch (e10) {}
    try { tickHomeGuard(); } catch (e11) {}
    try { tickG67(); } catch (e12) {}
  }
  function init() {
    try { pushMenuCloseOnOutside(); } catch (e0) {}
    try { document.addEventListener('pointerdown', function (ev) { try { var tg = ev.target; var isAlertBtn = !!(tg && tg.closest && tg.closest('#rk860zAlertToggle,#rk860zAlertTest')); alUnlock(); if (!isAlertBtn && AL.on) AL.armed = true; } catch (eA) {} }, { capture: true, passive: true }); } catch (eA0) {}
    try { tick(); } catch (e1) {}
    try { setInterval(tick, 160); } catch (e2) {}
    try { window.addEventListener('resize', function () { try { tickHomeOrderBtn(); } catch (e0) {} }); } catch (e3) {}
    try { window.addEventListener('popstate', function () { setTimeout(function () { try { tickCam(); } catch (e0) {} }, 60); }); } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk860z = {
    version: V,
    state: function () {
      var c = Z.cam;
      return {
        version: V, ticks: TICK,
        view: viewName(), homeFont: { onHome: H.getAttribute('data-rk860z-home') === '1', attr: H.getAttribute('data-rk847-txt') || '', btn: clean((id('uiModeBtn') || {}).textContent || ''), after: (function () { try { return getComputedStyle(id('uiModeBtn'), '::after').content; } catch (e0) { return ''; } })(), rkBig: H.classList.contains('rk-big') },
        order: { open: Z.home.orderOpen, keys: orderKeys() },
        cam: {
          open: camOpen(), active: c.active, sheetOpen: c.sheetOpen, sheetState: c.sheetState, curId: c.curId, curIdx: c.curIdx,
          menuOpen: c.menuOpen, autoOpen: c.autoOpen, tts: c.tts, retries: c.retries, errShown: c.errShown,
          shots: (window.__talkCam && window.__talkCam.getShotCount) ? window.__talkCam.getShotCount() : 0,
          saved: window.__rk860zCamSaved || 0
        },
        sit: (function () { try { var s = window.__rk835 && window.__rk835.state ? window.__rk835.state() : null; return s ? { cur: s.cur, sit: s.sit, srcCount: s.srcCount } : null; } catch (e0) { return null; } })(),
        loc: Z.loc,
        quoteGuardUntil: Z.quoteGuardUntil,
        g67: { open: G67.open, stage: G67.stage, mode: G67.mode, symptom: G67.symptom, code: G67.code, waitStep: G67.waitStep },
        alert: { on: AL.on, armed: AL.armed, ctxState: AL.ctx ? AL.ctx.state : 'none', calls: window.__rk860zAlertCalls || 0, alertedCodes: window.__rk860zAlertedCodes || [], log: AL.log.slice(-6) },
        logs: Z.logs.slice(-12)
      };
    },
    openOrder: openOrder, closeOrder: closeOrder, moveWidget: moveWidget,
    openCut: openCut, closeSheet: closeSheet, toggleMenu: toggleMenu, toggle: toggleMenu,
    toggleTts: toggleTts, toggleAuto: toggleAutoOpen, retryCamera: retryCamera,
    handleLocQuestion: handleLocQuestion, callmeFast: callmeFast,
    stackPath: stackPath
  };
})();
