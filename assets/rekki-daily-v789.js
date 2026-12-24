/* ══════════════════════════════════════════════════════════════════════════
   v789 — 오늘의 원조 레키 변신 (사장님 지시 2026-12-18)
     「하루 한 번씩 레키 변하는 모습을 만들어서 업데이트 적용해」
     「레키도 본인이 변하는 걸 입력해서 자기학습 개발하도록 해놔」
     「움직이는 행동도 자기가 만들어서 적용하게끔 만들어」

   무엇을 하나
     ① 대문 인사 줄 아래 「오늘의 레키」 알약 · 1:1 음성방 머리줄 썸네일 칩
     ② 톡하면 시트 — 오늘의 변신(5초 무한 반복 영상 · 실패하면 김 나는 모드 그림)
        + 날짜·테마 배지 + 레키 본인 분석(selfCheck) 결과 + 지난 변신 목록
     ③ 레키 자기학습 — 오늘 변신과 지난 이력을 레키의 말귀 통로 세 곳에 자동 주입
        · rkBizSummaryForAi()  → 실시간 음성 세션 /api/realtime-session 의 bizText(시스템 지침)
        · rkRtCtxNote()        → 세션에 들어가는 [현재 시각·위치] 시스템 메시지
        · rkMemSummary()       → 글 대화 /api/ai 의 memorySummary
        그래서 레키는 "오늘 내 모습이 어때?"·"어제랑 뭐가 달라?"에 스스로 답한다.
     ④ 원조 레키(3D 동작 클립 · 1:1 무대)는 손대지 않는다 — 이 모듈은 얹기만 한다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkDaily789) return;
  window.__rkDaily789 = 1;

  var V = '815z';
  var JSON_URL = 'assets/rekki-daily.json?v=' + V;
  var HIST_URL = 'assets/rekki-daily-history.json?v=' + V;

  /* 오늘 변신 — JSON 이 늦거나 실패해도 화면은 바로 뜨게 기본값을 품고 시작한다 */
  var FALL = {
    date: '2026-12-22', weekday: '화', weekdayKo: '화요일',
    title: '동지 밤 붕어빵·군밤 간식 레키', badge: '12/22 화 · 동지',
    caption: '동지 밤, 붕어빵 한 봉지 들고 따뜻한 출동 준비!',
    features: ['김이 오르는 금빛 붕어빵 종이봉지', '군밤 종이콘', '눈 내린 겨울 밤 골목 · 초승달과 별', '동지 밤 따뜻한 간식'],
    image: 'assets/rekki-daily.png?v=815z', motion: 'assets/rekki-daily-motion.mp4?v=815z'
  };
  var D = FALL;
  var H = { items: [] };
  var EL = {};               /* 붙인 요소들 */
  var built = 0;             /* 0 없음 · 1 알약/칩 · 2 시트 */
  var SYNC = null;           /* 이든↔레키 공유 지식(assets/eden-rekki-sync.json) — 공개(scope:'public') 규칙만 */
  var SYNC_ADMIN = null;     /* P1 ② — 관리자 전용 공유 지식(worker /api/rk-sync-admin · 4984 인증 시에만 응답) */
  var ADMIN_SYNC_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/rk-sync-admin';
  function adminKey() { try { return String(localStorage.getItem('rk_admin_key_v1') || '').trim(); } catch (eA0) { return ''; } }
  function isAdmin() { return adminKey() === '4984'; }
  function isAdminRule(r) { return !!(r && (r.scope === 'admin' || r.admin === true)); }   /* 비공개 표시된 규칙은 인증 없이 절대 주입 금지 */
  function loadAdminSync() {
    var k = adminKey();
    if (!k) return;                       /* 비인증 일반 세션은 관리자 경로를 아예 부르지 않는다 */
    try {
      fetch(ADMIN_SYNC_URL, { cache: 'no-store', headers: { 'X-Rekka-Key': k } })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.ok && j.rules && j.rules.length) SYNC_ADMIN = j; })
        ['catch'](function () {});
    } catch (eA1) {}
  }
  var hooked = {};           /* 자기학습 주입 완료 표시 */
  var hookTries = 0;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function txtDate(d) {
    var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? (Number(m[2]) + '월 ' + Number(m[3]) + '일') : String(d || '');
  }

  /* ── ① 데이터 ─────────────────────────────────────────────────────────── */
  function load() {
    try {
      fetch(JSON_URL, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.date) { D = j; paint(); }
        })['catch'](function () {});
    } catch (e0) {}
    try {
      fetch('assets/eden-rekki-sync.json?v=' + V, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.rules) { SYNC = j; } })
        ['catch'](function () {});
    } catch (eS) {}
    loadAdminSync();   /* 4984 인증 세션일 때만 관리자 규칙을 따로 받는다 */
    try {
      fetch(HIST_URL, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.items) { H = j; paintHist(); paint(); }
        })['catch'](function () {});
    } catch (e1) {}
  }

  /* ── ② 대문 알약 ──────────────────────────────────────────────────────── */
  function ensurePill() {
    var top = document.querySelector('#rk-gate .gt-top');
    if (!top) return false;
    if (EL.pill && top.contains(EL.pill)) return true;
    var b = EL.pill || document.createElement('button');
    b.type = 'button'; b.className = 'rkd-pill'; b.id = 'rkd-pill';
    b.innerHTML = '<span class="rkd-pill-thumb"><img alt="" decoding="async"></span>'
      + '<span class="rkd-pill-tx"><b></b><em></em></span>'
      + '<span class="rkd-pill-date"></span>';
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      open();
    });
    var sg = top.querySelector('.gt-slogan');
    if (sg && sg.parentNode === top) top.insertBefore(b, sg.nextSibling);
    else top.appendChild(b);
    EL.pill = b;
    return true;
  }

  /* ── ③ 대화방 머리줄 썸네일 칩 ───────────────────────────────────────── */
  function ensureChip() {
    var head = document.querySelector('#rk-vs .vs-head');
    if (!head) return false;
    if (EL.chip && head.contains(EL.chip)) return true;
    var b = EL.chip || document.createElement('button');
    b.type = 'button'; b.className = 'rkd-chip'; b.id = 'rkd-chip';
    b.innerHTML = '<img alt="" decoding="async"><i class="rkd-chip-dot" aria-hidden="true"></i>';
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      open();
    });
    head.insertBefore(b, head.firstChild);
    EL.chip = b;
    return true;
  }

  /* ── ③-b 첫 화면(유리 폴더) 3D 레키 칸 배지 ───────────────────────────── */
  function ensureHome() {
    var pane = document.querySelector('#rkla .rk3d-pane, #rkla-live-panes .rk3d-pane, #rkla .rkla-live-pane.rk3d-pane');
    if (!pane) return false;
    if (EL.home && pane.contains(EL.home)) return true;
    var b = EL.home || document.createElement('button');
    b.type = 'button'; b.className = 'rkd-home'; b.id = 'rkd-home';
    b.innerHTML = '<span class="rkd-home-dot" aria-hidden="true"></span><b>오늘의 레키</b><em></em>';
    /* 칸 자체가 «대화방 열기» 단추라, 배지 톡은 문서 캡처 단계에서 먼저 받아 칸으로 새지 않게 한다 */
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      open();
    }, true);
    armHomeGuard();
    try { pane.appendChild(b); } catch (e) { return false; }
    EL.home = b;
    try { paint(); } catch (e1) {}
    return true;
  }

  /* 첫 화면 3D 레키 칸은 «톡 = 1:1 대화방» 이라, 배지 톡이 칸으로 새면 대화방이 열린다.
     문서 캡처 단계에서 배지 톡을 먼저 가로채 «오늘의 레키» 창만 열고, 칸의 열기는 막는다. */
  var homeGuardAt = 0;
  function armHomeGuard() {
    if (window.__rkdHomeGuard) return;
    window.__rkdHomeGuard = 1;
    var hit = function (ev) {
      try {
        var t = ev && ev.target;
        if (!t || !t.closest) return;
        if (!t.closest('#rkd-home')) return;
        ev.stopPropagation();
        if (ev.cancelable) ev.preventDefault();
        var now = Date.now();
        if (now - homeGuardAt < 420) return;      /* 한 번의 톡이 여러 이벤트로 와도 창은 한 번만 */
        homeGuardAt = now;
        open();
      } catch (e0) {}
    };
    ['pointerup', 'mouseup', 'touchend', 'click'].forEach(function (n) {
      try { document.addEventListener(n, hit, true); } catch (e1) {}
    });
  }

  /* ── ④ 시트 ───────────────────────────────────────────────────────────── */
  var SVG_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12.5l5.2 5.2L20 6.6"/></svg>';
  var SVG_NO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var SVG_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2.2l2.2 6.1 6.1 2.2-6.1 2.2L12 18.8l-2.2-6.1-6.1-2.2 6.1-2.2L12 2.2Z"/></svg>';
  var SVG_BRAIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4.6a3.1 3.1 0 0 0-6 1.1 3 3 0 0 0-1.6 5.2A3.2 3.2 0 0 0 6 16.6a3 3 0 0 0 6 .8Z"/><path d="M12 4.6a3.1 3.1 0 0 1 6 1.1 3 3 0 0 1 1.6 5.2A3.2 3.2 0 0 1 18 16.6a3 3 0 0 1-6 .8Z"/></svg>';

  function buildSheet() {
    if (built >= 2) return true;
    if ($('rkd-sheet')) { built = 2; return true; }
    var bd = document.createElement('div');
    bd.className = 'rkd-backdrop'; bd.id = 'rkd-backdrop'; bd.hidden = true;
    bd.addEventListener('click', close);
    var s = document.createElement('div');
    s.id = 'rkd-sheet'; s.setAttribute('role', 'dialog'); s.setAttribute('aria-modal', 'true');
    s.setAttribute('aria-label', '오늘의 레키 — 하루 한 번 변신한 모습');
    s.hidden = true;
    s.innerHTML =
      '<div class="rkd-hd"><b>' + SVG_SPARK + '오늘의 레키</b>'
      + '<span class="rkd-hd-date" id="rkd-hd-date"></span><span class="rkd-sp"></span>'
      + '<button type="button" class="rkd-x" id="rkd-x" aria-label="닫기">×</button></div>'
      + '<div class="rkd-body">'
      + '  <div class="rkd-stage" id="rkd-stage">'
      + '    <video id="rkd-vid" muted loop playsinline preload="none" aria-label="오늘의 레키 움직이는 모습"></video>'
      + '    <img class="rkd-shot" id="rkd-shot" alt="" hidden>'
      + '    <span class="rkd-badge" id="rkd-badge"></span>'
      + '    <span class="rkd-now" id="rkd-now">오늘의 변신</span>'
      + '    <span class="rkd-steam" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
      + '  </div>'
      + '  <p class="rkd-cap" id="rkd-cap"></p>'
      + '  <div class="rkd-checks" id="rkd-checks"></div>'
      + '  <div class="rkd-hist"><div class="rkd-hist-hd">' + SVG_SPARK
      + '    지난 변신 <em id="rkd-hist-cnt"></em></div>'
      + '    <div class="rkd-hist-list" id="rkd-hist-list"></div></div>'
      + '  <p class="rkd-note">' + SVG_BRAIN
      + '    레키가 이 변신을 기억하고 대화에 씁니다 — 「오늘 내 모습 어때?」 하고 물어보세요.</p>'
      + '</div>';
    (document.body || document.documentElement).appendChild(bd);
    (document.body || document.documentElement).appendChild(s);
    EL.back = bd; EL.sheet = s;
    $('rkd-x').addEventListener('click', close);
    var vid = $('rkd-vid');
    if (vid) {
      vid.addEventListener('error', function () { still('video_error'); });
      var so = vid.querySelector('source');
      if (!so) { so = document.createElement('source'); so.type = 'video/mp4'; vid.appendChild(so); }
      so.addEventListener('error', function () { still('source_error'); });
    }
    built = 2;
    paint();
    paintHist();
    return true;
  }

  function still(reason) {
    var st = $('rkd-stage'); if (st) st.classList.add('rkd-still');
    var v = $('rkd-vid'); if (v) { try { v.pause(); } catch (e0) {} v.hidden = true; }
    var im = $('rkd-shot'); if (im) im.hidden = false;
    try { window._rkdVideoFail = String(reason || ''); } catch (e1) {}
  }

  function paint() {
    var badge = D.badge || (txtDate(D.date) + ' ' + (D.weekday || ''));
    var dstr = txtDate(D.date) + (D.weekdayKo ? ' ' + D.weekdayKo : '');
    if (EL.pill) {
      var im = EL.pill.querySelector('.rkd-pill-thumb img');
      if (im && im.getAttribute('src') !== D.image) { im.src = D.image; im.alt = D.title || ''; }
      var b1 = EL.pill.querySelector('.rkd-pill-tx b'), b2 = EL.pill.querySelector('.rkd-pill-tx em');
      if (b1) b1.textContent = '오늘의 레키';
      if (b2) b2.textContent = D.title || '';
      var dd = EL.pill.querySelector('.rkd-pill-date');
      if (dd) dd.textContent = (D.weekday ? (txtDate(D.date).replace('월 ', '/').replace('일', '') + ' ' + D.weekday) : txtDate(D.date));
      EL.pill.setAttribute('aria-label', '오늘의 레키 — ' + (D.title || '') + ' · ' + dstr + ' · 톡하면 움직이는 모습을 봅니다');
    }
    if (EL.chip) {
      var ci = EL.chip.querySelector('img');
      if (ci && ci.getAttribute('src') !== D.image) { ci.src = D.image; ci.alt = ''; }
      EL.chip.setAttribute('aria-label', '오늘의 레키 — ' + (D.title || '') + ' · 톡하면 오늘 변신을 봅니다');
      EL.chip.title = '오늘의 레키 · ' + (D.title || '');
    }
    if (EL.home) {
      var he = EL.home.querySelector('em');
      if (he) he.textContent = D.title || '';
      EL.home.setAttribute('aria-label', '오늘의 레키 — ' + (D.title || '') + ' · ' + dstr + ' · 톡하면 움직이는 모습을 봅니다');
      EL.home.title = '오늘의 레키 · ' + (D.title || '');
    }
    if (built < 2) return;
    var hd = $('rkd-hd-date'); if (hd) hd.textContent = dstr;
    var bg = $('rkd-badge'); if (bg) bg.textContent = badge;
    var cap = $('rkd-cap');
    if (cap) cap.innerHTML = '<span>“</span>' + esc(D.caption || '') + '<span>”</span>';
    var v = $('rkd-vid'), im2 = $('rkd-shot');
    if (im2) { im2.alt = '오늘의 레키 — ' + (D.title || ''); if (im2.getAttribute('src') !== D.image) im2.src = D.image; }
    if (v && !window._rkdVideoFail) {
      var so = v.querySelector('source');
      var src = D.motion || 'assets/rekki-daily-motion.mp4';
      if (so && so.getAttribute('src') !== src) { so.src = src; v.load(); }
      v.poster = D.image || '';
    }
    /* 레키 본인 분석(selfCheck) — 오늘 항목을 그대로 보여 준다 */
    var ck = $('rkd-checks');
    if (ck) {
      var it = todayItem();
      var rows = (it && it.selfCheck && it.selfCheck.items) || [];
      var html = '';
      for (var i = 0; i < rows.length; i++) {
        html += '<span class="rkd-ck' + (rows[i].ok ? '' : ' bad') + '">'
          + (rows[i].ok ? SVG_OK : SVG_NO) + esc(rows[i].k) + '</span>';
      }
      if (!rows.length) {
        var fs = D.features || [];
        for (var j = 0; j < fs.length; j++) html += '<span class="rkd-ck">' + SVG_OK + esc(fs[j]) + '</span>';
      }
      ck.innerHTML = html;
    }
  }

  function todayItem() {
    var items = (H && H.items) || [];
    for (var i = 0; i < items.length; i++) if (items[i] && items[i].date === D.date) return items[i];
    return null;
  }

  function paintHist() {
    if (built < 2) return;
    var list = $('rkd-hist-list'), cnt = $('rkd-hist-cnt');
    if (!list) return;
    var items = ((H && H.items) || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
    if (cnt) cnt.textContent = items.length ? (items.length + '번째 변신') : '첫 변신';
    if (!items.length) { list.innerHTML = '<span class="rkd-empty">오늘의 변신이 첫 기록입니다.</span>'; return; }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var on = (it.date === D.date);
      html += '<div class="rkd-hi' + (on ? ' today' : '') + '">'
        + '<img src="' + esc(it.image || D.image) + '" alt="" loading="lazy" decoding="async">'
        + '<span><b>' + esc(it.title || '') + '</b>'
        + '<em>' + esc(txtDate(it.date) + (it.weekday ? ' ' + it.weekday : '')) + (on ? ' · 오늘' : '') + '</em></span></div>';
    }
    list.innerHTML = html;
  }

  function open() {
    buildSheet();
    if (!EL.sheet) return;
    EL.back.hidden = false; EL.sheet.hidden = false;
    try { document.body.style.overflow = 'hidden'; } catch (e0) {}
    var v = $('rkd-vid');
    if (v && !window._rkdVideoFail) {
      try { v.currentTime = 0; } catch (e1) {}
      var p = v.play();
      if (p && p['catch']) p['catch'](function () { still('autoplay_blocked'); });
    }
    try { window.rkDailySeen && window.rkDailySeen(); } catch (e2) {}
  }

  function close() {
    if (built < 2) return;
    if (EL.sheet) EL.sheet.hidden = true;
    if (EL.back) EL.back.hidden = true;
    try { document.body.style.overflow = ''; } catch (e0) {}
    var v = $('rkd-vid');
    if (v) { try { v.pause(); } catch (e1) {} }
  }

  /* ── ⑤ 레키 자기학습 — 말귀 통로 세 곳에 오늘 변신·이력을 넣는다 ────── */
  /* 이든이 갱신한 공유 지식 — 레키 말귀 세 곳에 함께 들어간다
     P1 ② — 공개 규칙(SYNC)만 일반 세션에 주입. 비공개(scope:'admin') 규칙은 4984 인증 세션에서 worker 가 돌려준 SYNC_ADMIN 으로만 합친다. */
  function syncLine(long) {
    var adminNow = isAdmin();                /* 주입 시점에 다시 확인 — 비인증 세션에는 비공개 규칙 0 */
    var out = [];
    function add(sr) {
      if (!sr || !sr.rules || !sr.rules.length) return;
      for (var i = 0; i < sr.rules.length; i++) {
        var r = sr.rules[i] || {};
        if (isAdminRule(r) && !adminNow) continue;   /* 방어 가드 — 비인증 일반 세션에 비공개 규칙 절대 주입 금지 */
        var t = String(r.text || '').trim();
        if (!t) continue;
        out.push(t);
        if (!long) break;                 /* 글 대화는 예산이 좁아 첫 규칙까지만 */
      }
    }
    add(SYNC);
    if (adminNow && SYNC_ADMIN) add(SYNC_ADMIN);   /* 4984 인증 세션에만 관리자 규칙 합침 */
    if (!out.length) return '';
    var s2 = ' ' + out.join(' ');
    return long ? s2.slice(0, adminNow ? 13500 : 9500) : s2.slice(0, 300);   /* v834 P2 — 공개 실시간 지침 9,500자(39규칙 약 8.3천자) · 관리자(공개+비공개) 13,500자, 글 대화는 300자만 */
  }

  /* v801t — 레키교육(사장님 지시 2026-12-19): 하루 동안 새로 배운 규칙·현장 사례(이력의 education)를 말귀 통로에 넣는다 */
  function eduLine(max) {
    var its = (H && H.items) || [], out = [];
    for (var i = 0; i < its.length; i++) {
      var e = its[i] && its[i].education;
      if (e && e.length) for (var j = 0; j < e.length; j++) { if (e[j] && e[j].text) out.push(String(e[j].text).trim()); }
    }
    if (!out.length) return '';
    var s = ' [레키 교육] ' + out.join(' ');
    return (max && s.length > max) ? s.slice(0, max) : s;
  }
  function shortLine() {
    /* 글 대화(memorySummary)용 — 길이 예산이 좁아 아주 짧게 */
    return '[오늘의 레키] 오늘(' + D.date + (D.weekday ? ' ' + D.weekday : '') + ') 내 모습은 「' + D.title + '」('
      + (D.features || []).join('·') + '). 「오늘 내 모습 어때?」 하고 물으면 이대로 답한다.' + eduLine(1200);
  }
  function longLine() {
    var past = ((H && H.items) || []).filter(function (i) { return i && i.date !== D.date; })
      .sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 6);
    var s = '[오늘의 레키 변신] 오늘 ' + D.date + (D.weekdayKo ? '(' + D.weekdayKo + ')' : '')
      + ' 레키의 모습은 「' + D.title + '」입니다. 겉모습: ' + (D.features || []).join(' · ')
      + '. 오늘 한마디: "' + (D.caption || '') + '". '
      + '손님이 「오늘 레키 모습이 어때」·「너 목도리 왜 둘렀어」처럼 내 겉모습을 물으면 오늘 이 모습 그대로 사실대로 답하고, '
      + '겨울 아침 출동 안전(눈길 미끄럼·블랙아이스)을 한 번 가볍게 덧붙입니다.';
    if (past.length) {
      s += ' [지난 변신 기록] ' + past.map(function (i) {
        return i.date + (i.weekday ? '(' + i.weekday + ')' : '') + ' ' + i.title;
      }).join(' / ') + ' — 오늘과 무엇이 달라졌는지 비교해 말할 수 있습니다(기록에 없는 날은 지어내지 않음).';
    } else {
      s += ' [지난 변신 기록] 오늘이 첫 변신입니다.';
    }
    return s;
  }

  function isBootStub(f) { try { return !!(f && typeof f === 'function' && Object.prototype.hasOwnProperty.call(f, '__rkb')); } catch (eSt) { return false; } }
  function hookOne(name, make) {
    var f = window[name];
    if (typeof f !== 'function' || f.__rkdHook || isBootStub(f)) return false;   /* v801w — 부팅 스텁(own '__rkb' Proxy)은 감싸지 않고 실제 모듈이 올 때까지 기다린다 */
    var w = function () {
      var out = '';
      try { out = f.apply(this, arguments); } catch (e0) {}
      try {
        var add = make(out);
        if (!add) return out;
        return add;
      } catch (e1) { return out; }
    };
    w.__rkdHook = 1;
    try { window[name] = w; } catch (e2) { return false; }
    hooked[name] = 1;
    return true;
  }

  function hookBrain() {
    if (!D) return;
    hookOne('rkMemSummary', function (out) { return shortLine() + syncLine(false) + (out ? (' ' + out) : ''); });
    hookOne('rkBizSummaryForAi', function (out) { return (out ? (out + ' ') : '') + longLine() + syncLine(true); });
    hookOne('rkRtCtxNote', function (out) { return (out ? (out + ' ') : '') + longLine() + syncLine(true); });
  }

  /* ── ⑥ 붙이기 — 대문·대화방은 나중에 만들어지므로 짧게 지켜본다 ─────── */
  function tick() {
    ensurePill();
    ensureChip();
    ensureHome();
    if (!built) buildSheet();
    hookBrain();
    if (hookTries++ > 240) { try { clearInterval(iv); } catch (e0) {} }   /* ~2분이면 충분 */
  }

  var iv = 0;
  function start() {
    try {
      if (!document.getElementById('rkd-css-loaded')) { /* CSS 는 index.html link 로 이미 들어옴 */ }
      load();
      tick();
      iv = setInterval(tick, 500);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { tick(); }
      });
      /* 실시간 세션이 새로 열리면 그때 한 번 더(지침 새로 넣기) */
      try {
        window.addEventListener('rekki-realtime:start', function () { hookBrain(); }, false);
      } catch (e0) {}
      /* Esc 로 닫기 */
      document.addEventListener('keydown', function (ev) {
        if (ev && ev.key === 'Escape' && EL.sheet && !EL.sheet.hidden) { ev.preventDefault(); close(); }
      });
    } catch (e1) {}
  }

  /* 앱 쪽에서 부를 수 있는 손잡이 */
  window.rkDaily = {
    version: V,
    data: function () { return D; },
    history: function () { return H; },
    line: longLine,
    shortLine: shortLine,
    open: open,
    close: close,
    hook: hookBrain
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
