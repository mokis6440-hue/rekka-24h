/* ══════════════════════════════════════════════════════════════════════════
   v786 — 사장님 확정 지시(2026-12-17 21:12~21:21) 한 묶음
     ① 방별 기본 화면(테마) + 다시 들어올 때마다 모듈 순환 + 네이버
        · 유리 폴더 : 3D 레키 | 내 위치·주변 요약   (재접속마다 네이버 · CCTV · 유튜브로 돌아가며)
        · 레키 TV   : 3D 레키 | 실시간 TV·유튜브·홍보영상·네이버
        · 멀티      : 큰 전국 관제 지도 1 + 작은 보조 2분할 / 4분할(1:2 · 1:4)
     ② 바둑판 — 손으로 모니터를 아래로 늘릴수록 2 → 4 → 6 → 8 칸이 자연스럽게 불어나 꽉 찬다
        (폰 세로 <=768 : 2×4·2×5 가벼운 라이브 요약 타일 · PC >=1024 : 3열 대형 상황판)
     ③ 두 손가락 핀치 — 모니터 틀·제목줄에서 오므리면 칸 증가(2→4→6·8), 벌리면 확대(2분할↔1:3↔전체)
        지도 «안» 핀치와 부딪히지 않게 지도·영상 위에서는 받지 않는다.
     ④ 스마트폰 표준 UX — 가벼운 톡 = 탄력 · 0.4초 꾹 = 들썩이며 이동/자리 교환(localStorage 저장) ·
        못 놓는 곳에 놓으면 스프링 원위치.
     ⑤ 상단 바를 아래로 쓸어내리면 → 아래쪽 부채꼴 «최근 창 독»(최대 6 · 톡 = 복원 · 위로 밀면 닫기).
   고침(같은 판) — daily 모드 대화방 빈 화면, 화면 크기 세로 막대 제거, 말하는 레키의 «입»과
   번호판은 CSS·그림(rk-ux786.css · assets/rekki-state-speak.png)이 맡는다.
   이모지 금지 — 그림문자는 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkUx786) return;
  global.__rkUx786 = 1;

  var V = '788';
  var KEY_SWAP = 'rkux-pane-order-v786';     /* 2분할 자리 교환 — 폰/PC 따로 */
  var KEY_ROT = 'rkux-room-rot-v786';        /* 방별 모듈 순환 위치 */
  var KEY_GRID = 'rkux-grid-v786';

  function log(m) {
    try {
      global.__rkuxLog = global.__rkuxLog || [];
      global.__rkuxLog.push(Math.round(performance.now()) + ' ' + m);
      if (global.__rkuxLog.length > 120) global.__rkuxLog.shift();
    } catch (e) {}
  }
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function ls(k, v) {
    try {
      if (v == null) return localStorage.getItem(k);
      localStorage.setItem(k, String(v));
    } catch (e) { return null; }
  }
  function lsj(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; }
  }
  function lsjs(k, o) { try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }
  function dev() { return (global.innerWidth || 393) >= 1024 ? 'pc' : 'phone'; }
  function toast(m) {
    try {
      var t = $('rkla-toast');
      if (!t) { t = document.createElement('div'); t.id = 'rkla-toast'; document.body.appendChild(t); }
      t.textContent = m; t.classList.add('on');
      clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 1900);
    } catch (e) {}
  }

  var SVG = {
    rekki: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 16.4V9.2h6.2l2.1 2.4h8.5v4.8z"/><circle cx="8" cy="18.2" r="1.7"/><circle cx="17" cy="18.2" r="1.7"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.2s6.6-5.4 6.6-10.4A6.6 6.6 0 0 0 5.4 10.8c0 5 6.6 10.4 6.6 10.4z"/><circle cx="12" cy="10.6" r="2.4"/></svg>',
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="7.4" width="18.4" height="12.4" rx="2.6"/><path d="M8 3.6 12 7.4 16 3.6"/></svg>',
    naver: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h4.6l5 7.4V5H19v14h-4.6l-5-7.4V19H5z"/></svg>',
    cctv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="12" height="8" rx="2"/><path d="m15 10 5.2-2.4v8.8L15 14"/><path d="M8 18v3M16 18v3"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6.4 6-2.4 6 2.4 6-2.4v13.6l-6 2.4-6-2.4-6 2.4z"/><path d="M9 4v13.6M15 6.4V20"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6a5.6 5.6 0 0 0-5.6 5.6c0 5-2.2 6.2-2.2 6.2h15.6s-2.2-1.2-2.2-6.2A5.6 5.6 0 0 0 12 3.6z"/><path d="M10 18.6a2.2 2.2 0 0 0 4 0"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.4 5.4v13.2a1 1 0 0 0 1.52.86l10.6-6.6a1 1 0 0 0 0-1.72L9.92 4.54A1 1 0 0 0 8.4 5.4z"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="11" rx="2"/><path d="m8 8 9-4"/><circle cx="15.5" cy="13.5" r="2.6"/></svg>',
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.4" y="3.4" width="15.2" height="17.2" rx="2.4"/><path d="M8 7.6h8M8 12h2M12 12h2M16 12h.01M8 16h2M12 16h2M16 16h.01"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>'
  };

  var TITLE = {
    rk3d: '3D 레키', now: '내 위치', tv: '레키 TV', yt: '유튜브', naver: '네이버',
    cctv: 'CCTV', pub: '전국관제', inc: '돌발', shorts: '숏폼', radio: '라디오',
    fee: '요금계산', docs: '서류', karaoke: '노래방', talk: '레키 대화', ytn: 'YTN',
    yonhap: '연합뉴스TV', kbs: 'KBS 뉴스', movie: '무료영화', promo: '홍보영상', ad: '광고영상'
  };
  var ICON = {
    rk3d: SVG.rekki, now: SVG.pin, tv: SVG.tv, naver: SVG.naver, cctv: SVG.cctv,
    pub: SVG.map, inc: SVG.bell, yt: SVG.play, shorts: SVG.play, radio: SVG.radio,
    fee: SVG.calc, docs: SVG.grid
  };

  /* ══ ① 방별 기본 화면(테마) + 재접속 순환 ══════════════════════════════ */
  /* 방마다 «다시 들어올 때마다» 두 번째 칸에 놓이는 모듈이 돌아간다(식상하지 않게). */
  var ROTATE = {
    folders: ['now', 'naver', 'cctv', 'yt', 'fee'],
    fan: ['tv', 'yt', 'shorts', 'naver', 'cctv'],
    multi: []
  };
  var FIRST = { folders: 'now', fan: 'tv' };

  function roomNow() {
    try { return (global.rkLauncher753 && global.rkLauncher753.state().style) || ''; } catch (e) { return ''; }
  }
  function liveState() { try { return global.rklaLive && global.rklaLive.state ? global.rklaLive.state() : null; } catch (e) { return null; } }
  function mounted() { var s = liveState(); return !!(s && s.mounted); }

  function nextRot(room) {
    var r = lsj(KEY_ROT, {});
    var i = (r[room] == null) ? 0 : r[room];
    r[room] = (i + 1) % Math.max(1, ROTATE[room].length);
    lsjs(KEY_ROT, r);
    return i % Math.max(1, ROTATE[room].length);
  }
  function curRot(room) {
    var r = lsj(KEY_ROT, {});
    var i = (r[room] == null) ? 0 : r[room];
    return i % Math.max(1, (ROTATE[room] || ['now']).length);
  }

  function pickPane(k) {
    var L = global.rklaLive;
    if (!L) return false;
    try {
      if (k === 'naver' || k === 'fee' || k === 'docs' || k === 'talk') {
        if (typeof global.rklaRunApp === 'function') { if (global.rklaRunApp(k)) return true; }
      }
      L.pick(k); return true;
    } catch (e) { return false; }
  }
  function enterRoom(force) {
    var room = roomNow();
    if (!room || room === 'multi') return false;
    if (!mounted()) return false;
    var st = liveState();
    if (!st) return false;
    var want = lsj(KEY_SWAP, {})[dev() + ':' + room];
    if (!force && want && want.length === 2) return false;      /* 손님이 바꿔 둔 자리가 있으면 그대로 */
    var ix = force ? nextRot(room) : curRot(room);
    var second = (ROTATE[room] || ['now'])[ix] || FIRST[room] || 'now';
    try {
      global.rklaLive.setOrder(['rk3d', second]);
    } catch (e) { return false; }
    S.roomApplied = room + ':' + second;
    return true;
  }
  /* 방을 옮길 때마다 한 번씩 — 같은 방에서 잦은 재그림에는 손대지 않는다 */
  var lastRoom = '';
  function watchRoom() {
    var r = roomNow();
    if (r === lastRoom) return;
    lastRoom = r;
    if (r === 'multi') { buildMulti(true); return; }
    removeMulti();
    setTimeout(function () { enterRoom(true); }, 520);
    setTimeout(function () { enterRoom(false); }, 1400);
  }

  /* ══ ② 바둑판 — 높이에 따라 2 → 4 → 6 → 8 ══════════════════════════════ */
  var POOL = {
    folders: ['rk3d', 'now', 'naver', 'cctv', 'pub', 'inc', 'yt', 'fee', 'radio', 'docs'],
    fan: ['rk3d', 'tv', 'yt', 'naver', 'shorts', 'cctv', 'radio', 'inc', 'pub', 'fee'],
    multi: ['pub', 'cctv', 'now', 'inc', 'rk3d', 'naver', 'yt', 'fee', 'radio', 'docs']
  };
  var S = { gridN: 0, cells: [], drag: null, pinch: null, lastRoom: '', roomApplied: '' };

  function stageEl() { return $('rkla-live-stage'); }
  function unitOf(st) {
    var w = st.clientWidth || 393;
    var wide = w >= 1024;
    var cols = wide ? 3 : 2;
    return { unit: (w / cols) * 9 / 16, cols: cols, wide: wide, w: w };
  }
  function gridFor(h, u) {
    /* 2분할은 기본 높이(약 2u)까지 — 그 위로 늘리면 칸이 불어난다 */
    if (h < u.unit * 2.15) return 0;
    if (h < u.unit * 3.05) return u.cols * 2;
    if (h < u.unit * 3.95) return u.cols * 3;
    return u.cols * 4;
  }
  function setStageH(px) {
    var st = stageEl();
    if (!st) return;
    var n = Math.round(px);
    /* 모니터가 쓰는 «같은» 높이 값으로 바꾼다 — 다음 틱에 기본 크기로 되돌아가지 않게 */
    try {
      if (global.rklaLive && global.rklaLive.height) { global.rklaLive.height(n, true); }
      else { st.classList.add('rkc-sized'); st.style.setProperty('--rkla-rkc-h', n + 'px'); }
    } catch (e) {
      st.classList.add('rkc-sized'); st.style.setProperty('--rkla-rkc-h', n + 'px');
    }
    /* 전역 resize 는 쓰지 않는다 — 모니터는 «확장» 상태에서 resize 때마다 맨 끝(maxH)으로
       튀어 오르기 때문(rkla-live-v770 의 규칙). 지도·영상만 골라 다시 잡는다. */
    setTimeout(function () {
      try { if (global.RK_PUB && global.RK_PUB.nowMapFix) global.RK_PUB.nowMapFix(); } catch (e) {}
      try { if (global.rkSplit13 && global.rkSplit13.sync) global.rkSplit13.sync(); } catch (e) {}
    }, 70);
  }
  function stageH() {
    var st = stageEl(); if (!st) return 0;
    return Math.round(st.getBoundingClientRect().height);
  }

  function tileBody(k) {
    var wide = dev() === 'pc';
    var st = liveState();
    var la = (st && st.now && st.now.lat) || 37.3345, ln = (st && st.now && st.now.lng) || 126.8636;
    if (k === 'rk3d') {
      if (wide || S.gridN <= 4) {
        return '<video muted loop autoplay playsinline preload="metadata" poster="assets/rekki-3d-base.png"'
          + ' src="assets/rekki-3d-idle-listen.webm?v=' + V + '"></video>';
      }
      return '<img src="assets/rekki-3d-body.png?v=652" alt="레키">';
    }
    if (k === 'tv') {
      return '<video muted loop autoplay playsinline preload="metadata" src="assets/rekki-family-movie-v794.mp4"'
        + ' poster="assets/opt/rekka-promo-poster-v1-720.webp"></video>';
    }
    if (k === 'now') {
      if (wide || S.gridN <= 4) {
        var d = 0.006;
        return '<iframe loading="lazy" referrerpolicy="no-referrer" title="내 위치 지도" src="https://www.openstreetmap.org/export/embed.html?bbox='
          + (ln - d) + ',' + (la - d) + ',' + (ln + d) + ',' + (la + d) + '&layer=mapnik&marker=' + la + ',' + ln + '"></iframe>';
      }
      var addr = (st && st.now && st.now.addr) || '내 위치';
      return '<div class="rkux-tx"><b>' + esc(addr) + '</b><span>지도 · CCTV · 출동</span><small>톡 하면 크게</small></div>';
    }
    if (k === 'pub' || k === 'inc') {
      var s = null;
      try { s = global.RK_PUB && global.RK_PUB.state ? global.RK_PUB.state() : null; } catch (e) {}
      var n1 = k === 'pub' ? (s && s.hubs) || 0 : (s && s.inc) || 0;
      return '<div class="rkux-tx"><div class="rkux-num">' + n1 + '</div>'
        + '<b>' + (k === 'pub' ? '관제망' : '돌발') + '</b>'
        + '<span>' + (k === 'pub' ? '전국 연결 지점' : (n1 ? '지금 확인 중' : '지금 없음')) + '</span></div>';
    }
    if (k === 'naver') {
      return '<div class="rkux-tx"><b>네이버</b><span>검색 · 뉴스 · 업체</span><small>톡 하면 열림</small></div>';
    }
    if (k === 'yt' || k === 'shorts' || k === 'karaoke') {
      return '<div class="rkux-tx"><b>' + esc(TITLE[k]) + '</b><span>' + (k === 'karaoke' ? '반주 · 노래' : '영상 · 검색') + '</span><small>톡 하면 열림</small></div>';
    }
    if (k === 'cctv') {
      return '<div class="rkux-tx"><b>CCTV</b><span>내 주변 도로 · 고속도로</span><small>톡 하면 4분할</small></div>';
    }
    if (k === 'radio') {
      return '<div class="rkux-tx"><b>라디오</b><span>음악 방송</span><small>톡 하면 열림</small></div>';
    }
    if (k === 'fee') {
      return '<div class="rkux-tx"><b>요금계산</b><span>국토부 표준요금</span><small>톡 하면 열림</small></div>';
    }
    if (k === 'docs') {
      return '<div class="rkux-tx"><b>서류</b><span>동의서 · 계산서</span><small>톡 하면 열림</small></div>';
    }
    return '<div class="rkux-tx"><b>' + esc(TITLE[k] || k) + '</b></div>';
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function cellHtml(k, i) {
    var lb = TITLE[k] || k;
    return '<button type="button" class="rkux-cell" data-uxk="' + esc(k) + '" data-uxi="' + i + '"'
      + ' aria-label="' + esc(lb + ' — 톡 하면 모니터에 크게') + '">'
      + '<span class="rkux-cell-hd" data-rkux-bar="1"><i></i><b>' + esc(lb) + '</b><em>' + (k === 'rk3d' ? 'LIVE' : '') + '</em></span>'
      + '<span class="rkux-cell-bd">' + tileBody(k) + '</span>'
      + '</button>';
  }

  function paintGrid(n) {
    var st = stageEl(), box = $('rkux-grid');
    if (!st) return;
    if (!n) {
      if (box) { box.innerHTML = ''; box.removeAttribute('data-n'); }
      st.classList.remove('rkux-gridding');
      st.removeAttribute('data-uxn');
      try { var h2 = $('rkla'); if (h2) h2.classList.remove('rkux-wide-grid'); } catch (eW2) {}
      S.gridN = 0;
      ls(KEY_GRID, '0');
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.id = 'rkux-grid';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', '바둑판 라이브 상황판');
      st.appendChild(box);
    }
    var room = roomNow() || 'folders';
    var pool = (POOL[room] || POOL.folders).slice();
    /* 손님이 바꿔 둔 칸 순서가 있으면 그대로 */
    var saved = lsj(KEY_GRID + ':' + dev() + ':' + room, null);
    if (saved && saved.length >= n) { pool = saved.slice(0, n).concat(pool.filter(function (x) { return saved.indexOf(x) < 0; })); }
    var cols = (dev() === 'pc') ? 3 : 2;
    var list = pool.slice(0, n);
    S.cells = list;
    S.gridN = n;
    box.setAttribute('data-n', String(n));
    box.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
    box.innerHTML = list.map(cellHtml).join('');
    st.classList.add('rkux-gridding');
    st.setAttribute('data-uxn', String(n));
    try {
      var home = $('rkla');
      if (home) home.classList.toggle('rkux-wide-grid', dev() === 'pc');
    } catch (eW) {}
    ls(KEY_GRID, String(n));
    wireCells();
    setTimeout(function () { try { if (global.RK_PUB && global.RK_PUB.nowMapFix) global.RK_PUB.nowMapFix(); } catch (e) {} }, 80);
  }

  function syncGrid(force) {
    var st = stageEl();
    if (!st) return;
    var h = stageH();
    if (!h) return;
    var u = unitOf(st);
    var n = gridFor(h, u);
    if (!force && n === S.gridN) return;
    paintGrid(n);
    try { if (global.rkSplit13 && global.rkSplit13.sync) global.rkSplit13.sync(); } catch (e) {}
  }

  /* ══ ③ 두 손가락 핀치 — 칸 늘리기 / 비율 ═══════════════════════════════ */
  function wirePinch() {
    var host = $('rkla-live');
    if (!host || host.__rkUxPinch) return;
    host.__rkUxPinch = 1;
    var d0 = 0, y0 = 0, active = 0, lastN = 0;
    function dist(t) {
      var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function onStart(ev) {
      log('pinchStart n=' + ev.touches.length);
      if (ev.touches.length !== 2) return;
      var t = ev.target;
      /* 지도·영상 «안» 핀치는 그쪽 몫 — 우리가 받지 않는다 */
      /* v788 — 지도 칸(내 위치·주변·CCTV 지도)은 그쪽 핀치가 맡는다 */
      if (t && t.closest && t.closest('iframe, .leaflet-container, .rk-cctv-stage, #cctv-player, .rmm-map, .rkn-map, .vt-map, .cctv-map')) return;
      d0 = dist(ev.touches); active = 1; y0 = stageH();
    }
    function onMove(ev) {
      if (!active || ev.touches.length !== 2) return;
      var d = dist(ev.touches);
      if (!d0) return;
      var r = d / d0;
      if (r < 0.72 && !lastN) { lastN = 1; stepGrid(+1); }
      else if (r > 1.34 && !lastN) { lastN = -1; stepGrid(-1); }
      if (r > 0.86 && r < 1.18) lastN = 0;
      try { ev.preventDefault(); } catch (e) {}
    }
    function onEnd(ev) {
      if (ev.touches && ev.touches.length >= 2) return;
      active = 0; d0 = 0; lastN = 0;
    }
    host.addEventListener('touchstart', onStart, { passive: true, capture: true });
    host.addEventListener('touchmove', onMove, { passive: false, capture: true });
    host.addEventListener('touchend', onEnd, { passive: true, capture: true });
    host.addEventListener('touchcancel', onEnd, { passive: true, capture: true });
  }
  function stepGrid(dir) {
    var st = stageEl(); if (!st) return;
    log('stepGrid dir=' + dir + ' h=' + stageH() + ' grid=' + S.gridN);
    var u = unitOf(st);
    var h = stageH();
    var cur = gridFor(h, u);
    var wide = u.wide;
    var steps = wide ? [0, 6, 9, 12] : [0, 4, 6, 8];
    var ix = steps.indexOf(cur);
    if (ix < 0) ix = 0;
    var nx = Math.max(0, Math.min(steps.length - 1, ix + dir));
    if (nx === ix) {
      /* 이미 끝 — 벌리면 비율(1:1 → 1:3 → 전체)로 넘어간다 */
      if (dir > 0 && cur === 0) { try { global.rkSplit13 && global.rkSplit13.next(); } catch (e) {} }
      return;
    }
    if (!nx) {
      /* 2분할로: 기본 높이로 되돌린다 */
      var d = (liveState() && liveState().h) || Math.round(u.unit * 1.9);
      setStageH(d);
      paintGrid(0);
      toast('2분할로 돌아왔어요');
      return;
    }
    var nCells = steps[nx];                       /* 칸 «수» 로 높이를 찾는다(단계 번호 아님) */
    var target = {
      4: u.unit * 2.6, 6: u.unit * 3.5, 8: u.unit * 4.4,
      9: u.unit * 3.5, 12: u.unit * 4.4
    }[nCells] || u.unit * 2.6;
    setStageH(target);
    setTimeout(function () { syncGrid(true); }, 90);
    toast(nCells + '칸 바둑판');
  }

  /* ══ ④ 스마트폰 표준 UX — 톡 = 탄력 · 0.4초 꾹 = 이동/자리 교환 ════════ */
  function paneEls() { return qa('#rkla-live-panes > .rkla-live-pane').filter(function (e) { return !e.hidden; }); }

  function swapPanes(a, b) {
    var L = global.rklaLive;
    if (!L || !L.swap) return false;
    var ka = a.getAttribute('data-pane'), kb = b.getAttribute('data-pane');
    if (!ka || !kb || ka === kb) return false;
    var ok = L.swap(ka, kb);
    if (ok) {
      var m = lsj(KEY_SWAP, {});
      m[dev() + ':' + (roomNow() || 'folders')] = [kb, ka];
      lsjs(KEY_SWAP, m);
      flash(b); flash(a);
      toast('자리를 바꿨어요 · 다음에도 이 자리');
    }
    return ok;
  }
  function swapCells(a, b) {
    var room = roomNow() || 'folders';
    var ia = +a.getAttribute('data-uxi'), ib = +b.getAttribute('data-uxi');
    if (isNaN(ia) || isNaN(ib) || ia === ib) return false;
    var arr = S.cells.slice();
    var t = arr[ia]; arr[ia] = arr[ib]; arr[ib] = t;
    S.cells = arr;
    lsjs(KEY_GRID + ':' + dev() + ':' + room, arr);
    var box = $('rkux-grid');
    if (box) {
      box.innerHTML = arr.map(cellHtml).join('');
      wireCells();
    }
    flash(a); flash(b);
    toast('칸 자리를 바꿨어요');
    return true;
  }
  function flash(el) {
    if (!el || !el.classList) return;
    el.classList.remove('is-moved');
    void el.offsetWidth;
    el.classList.add('is-moved');
    setTimeout(function () { try { el.classList.remove('is-moved'); } catch (e) {} }, 420);
  }
  function springBack(el) {
    if (!el || !el.classList) return;
    el.classList.remove('rkux-holding', 'is-over');
    el.classList.add('rkux-springback');
    setTimeout(function () { try { el.classList.remove('rkux-springback'); } catch (e) {} }, 460);
  }

  /* 0.4초 꾹 — 들썩이며 잡히고, 다른 칸 위에 놓으면 자리 교환, 못 놓는 곳이면 스프링 복귀 */
  function wireDragSwap(el, isPane) {
    if (!el || el.__rkUxDrag) return;
    el.__rkUxDrag = 1;
    var t = 0, start = null, holding = 0, ghost = null, over = null;

    function clearHold() { clearTimeout(t); t = 0; }

    el.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) return;
      var tg = ev.target;
      if (tg && tg.closest && tg.closest('button, a, input, iframe, video, .rkux-cell-go, .rkla-live-exp, .rkux-cell-bd input')) {
        /* 칸 안의 단추·영상·지도는 그쪽 조작을 살린다 — 칸 «제목줄» 을 잡았을 때만 이동 */
        if (!(tg.closest('.rkux-cell-hd') || tg.closest('.rkla-live-live') || tg.closest('.rkla-live-name'))) return;
      }
      var p = ev.touches[0];
      start = { x: p.clientX, y: p.clientY };
      clearHold();
      t = setTimeout(function () {
        holding = 1;
        el.classList.add('rkux-holding');
        try { if (global.navigator.vibrate) navigator.vibrate(12); } catch (e) {}
      }, 400);
    }, { passive: true });

    el.addEventListener('touchmove', function (ev) {
      if (!start) return;
      var p = ev.touches[0];
      var dx = p.clientX - start.x, dy = p.clientY - start.y;
      if (!holding) {
        if (Math.abs(dx) + Math.abs(dy) > 12) { clearHold(); start = null; }
        return;
      }
      try { ev.preventDefault(); } catch (e) {}
      if (!ghost) {
        var r = el.getBoundingClientRect();
        ghost = document.createElement('div');
        ghost.className = 'rkux-ghost';
        ghost.style.width = r.width + 'px';
        ghost.style.height = r.height + 'px';
        ghost.textContent = (el.getAttribute('aria-label') || '').split(' —')[0];
        document.body.appendChild(ghost);
      }
      ghost.style.left = (p.clientX - el.getBoundingClientRect().width / 2) + 'px';
      ghost.style.top = (p.clientY - 24) + 'px';
      var under = document.elementFromPoint(p.clientX, p.clientY);
      var target = under && under.closest ? under.closest(isPane ? '.rkla-live-pane' : '.rkux-cell') : null;
      if (target === el) target = null;
      if (target !== over) {
        if (over) over.classList.remove('is-over');
        over = target;
        if (over) over.classList.add('is-over');
      }
    }, { passive: false });

    function end(ev) {
      clearHold();
      if (ghost) { try { ghost.parentNode.removeChild(ghost); } catch (e) {} ghost = null; }
      var moved = holding;
      holding = 0;
      if (!moved) { start = null; return; }
      if (over) {
        over.classList.remove('is-over');
        var ok = isPane ? swapPanes(el, over) : swapCells(el, over);
        over = null;
        if (!ok) springBack(el);
      } else {
        springBack(el);                    /* 못 놓는 곳 — 스프링 원위치 */
      }
      el.classList.remove('rkux-holding');
      start = null;
    }
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    /* 마우스(PC) — 같은 규칙: 누르고 0.4초 뒤 끌기 */
    el.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'touch') return;
      if (ev.button !== 0) return;
      clearHold(); start = { x: ev.clientX, y: ev.clientY };
      t = setTimeout(function () { holding = 1; el.classList.add('rkux-holding'); }, 400);
    });
    el.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch' || !start || !holding) return;
      var under = document.elementFromPoint(ev.clientX, ev.clientY);
      var target = under && under.closest ? under.closest(isPane ? '.rkla-live-pane' : '.rkux-cell') : null;
      if (target === el) target = null;
      if (target !== over) {
        if (over) over.classList.remove('is-over');
        over = target;
        if (over) over.classList.add('is-over');
      }
    });
    el.addEventListener('pointerup', function (ev) {
      if (ev.pointerType === 'touch') return;
      end(ev);
    });
  }

  function wirePanes() {
    paneEls().forEach(function (el) { wireDragSwap(el, true); });
  }
  function wireCells() {
    qa('#rkux-grid .rkux-cell').forEach(function (el) { wireDragSwap(el, false); });
  }

  /* 칸 톡 = 그 화면을 모니터에 크게 (2분할로 돌아간다) */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var cell = t.closest('#rkux-grid .rkux-cell');
    if (!cell) return;
    if (cell.__rkUxHeld) { cell.__rkUxHeld = 0; return; }
    var k = cell.getAttribute('data-uxk');
    ev.preventDefault(); ev.stopPropagation();
    open(k);
  }, true);

  /* ══ ⑤ 부채꼴 최근 창 독 ═════════════════════════════════════════════════ */
  var MAXREC = 6;
  var REC = [];
  function recPush(k) {
    if (!k) return;
    var lb = TITLE[k] || k;
    REC = REC.filter(function (x) { return x.k !== k; });
    REC.unshift({ k: k, lb: lb, at: Date.now() });
    if (REC.length > MAXREC) REC = REC.slice(0, MAXREC);
    paintDock();
  }
  function dockEl() {
    var d = $('rkux-dock');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'rkux-dock';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', '최근에 본 창 — 부채꼴 독');
    d.innerHTML = '<div class="rkux-fan"><span class="rkux-fan-lb">최근 본 창</span>'
      + '<button type="button" class="rkux-dock-x" data-uxdock="close">닫기</button>'
      + '<div class="rkux-fan-row" style="display:flex;align-items:flex-end;justify-content:center;width:100%"></div></div>';
    document.body.appendChild(d);
    /* 독 카드 — 위로 밀면 그 창을 닫는다(사장님 지시 «위로 밀면 닫기») */
    var ds = null;
    d.addEventListener('touchstart', function (ev) {
      var w = ev.target && ev.target.closest ? ev.target.closest('.rkux-win') : null;
      if (!w || ev.touches.length !== 1) return;
      ds = { el: w, y: ev.touches[0].clientY };
    }, { passive: true });
    d.addEventListener('touchmove', function (ev) {
      if (!ds || ev.touches.length !== 1) return;
      var dy = ev.touches[0].clientY - ds.y;
      if (dy < -6) { try { ds.el.style.transform = 'translateY(' + Math.round(dy) + 'px)'; ds.el.style.opacity = String(Math.max(.2, 1 + dy / 80)); } catch (e) {} }
    }, { passive: true });
    d.addEventListener('touchend', function (ev) {
      if (!ds) return;
      var t = (ev.changedTouches && ev.changedTouches[0]) || null;
      var dy = t ? t.clientY - ds.y : 0;
      var el = ds.el;
      ds = null;
      try { el.style.transform = ''; el.style.opacity = ''; } catch (e) {}
      if (dy < -34) {
        var k = el.getAttribute('data-uxk');
        REC = REC.filter(function (x) { return x.k !== k; });
        el.classList.add('out');
        setTimeout(function () { paintDock(); if (!REC.length) d.classList.remove('on'); }, 260);
      }
    }, { passive: true });
    d.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-uxdock="close"]')) { d.classList.remove('on'); return; }
      var w = t.closest('.rkux-win');
      if (!w) return;
      var k = w.getAttribute('data-uxk');
      d.classList.remove('on');
      open(k);
    }, true);
    return d;
  }
  function paintDock() {
    var d = dockEl();
    var row = q('.rkux-fan-row', d);
    if (!row) return;
    row.innerHTML = REC.map(function (x, i) {
      var mid = (REC.length - 1) / 2;
      var ang = (i - mid) * 7;
      var lift = Math.abs(i - mid) * 3;
      return '<button type="button" class="rkux-win" data-uxk="' + esc(x.k) + '"'
        + ' style="transform: rotate(' + ang + 'deg) translateY(' + lift + 'px)"'
        + ' aria-label="' + esc(x.lb + ' 창 다시 열기') + '">'
        + (ICON[x.k] || SVG.grid) + '<b>' + esc(x.lb) + '</b></button>';
    }).join('');
  }
  function showDock() {
    log('showDock rec=' + REC.length);
    if (!REC.length) return;
    var d = dockEl();
    paintDock();
    d.classList.add('on');
    clearTimeout(showDock._t);
    showDock._t = setTimeout(function () { d.classList.remove('on'); }, 9000);
  }

  /* 상단 바를 아래로 쓸어내리면 독 — 본문 스크롤과 부딪히지 않게 «제목줄» 에서만 */
  function wireBars() {
    if (document.__rkUxBars) return;
    document.__rkUxBars = 1;
    var start = null;
    document.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) return;
      var bar = ev.target && ev.target.closest
        ? ev.target.closest('[data-rkux-bar], .rkla-live-hd, .rkux-cell-hd, .rkla-live-ttl') : null;
      if (!bar) return;
      if (ev.target.closest('button, input, a')) {
        if (!ev.target.closest('[data-rkux-bar="grab"], .rkux-cell-hd')) return;
      }
      var p = ev.touches[0];
      start = { x: p.clientX, y: p.clientY };
    }, { passive: true, capture: true });
    document.addEventListener('touchmove', function (ev) {
      if (!start) return;
      var p = ev.touches[0];
      var dy = p.clientY - start.y, dx = Math.abs(p.clientX - start.x);
      if (dy > 26 && dy > dx * 1.4) { start = null; showDock(); }
      else if (dy < -20 || dx > 30) start = null;
    }, { passive: true, capture: true });
    document.addEventListener('touchend', function () { start = null; }, { passive: true });
    /* PC — 제목줄을 마우스로 아래로 끌어도 */
    var mstart = null;
    document.addEventListener('mousedown', function (ev) {
      var bar = ev.target && ev.target.closest ? ev.target.closest('[data-rkux-bar], .rkla-live-hd') : null;
      if (!bar) return;
      mstart = { y: ev.clientY };
    });
    document.addEventListener('mouseup', function (ev) {
      if (!mstart) return;
      if (ev.clientY - mstart.y > 40) showDock();
      mstart = null;
    });
  }

  /* ══ 열기 — 앱·모니터 칸·관제 ═════════════════════════════════════════════ */
  function open(k) {
    if (!k) return false;
    recPush(k);
    var L = global.rklaLive;
    if (k === 'cctv') {
      try { if (global.rkCctvOpen) { global.rkCctvOpen({}); return true; } } catch (e) {}
    }
    if (k === 'pub') {
      try { if (global.RK_PUB && global.RK_PUB.open) { global.RK_PUB.open(); return true; } } catch (e) {}
    }
    if (k === 'inc') {
      try { if (global.rkCctvOpen) { global.rkCctvOpen({}); return true; } } catch (e) {}
    }
    if (k === 'naver' || k === 'fee' || k === 'docs' || k === 'karaoke' || k === 'talk') {
      try { if (typeof global.rklaRunApp === 'function' && global.rklaRunApp(k)) return true; } catch (e) {}
    }
    if (L && L.pick) {
      try {
        /* 바둑판이 떠 있으면 2분할로 돌아가 그 화면을 크게 본다 */
        if (S.gridN) { var d = (liveState() && liveState().h) || 200; setStageH(d); paintGrid(0); }
        L.pick(k);
        return true;
      } catch (e) {}
    }
    return false;
  }

  /* ══ ⑦ 멀티 모니터 — 전국 관제 판 1:2 / 1:4 ═══════════════════════════════ */
  function userLL() {
    var st = liveState();
    var la = (st && st.now && st.now.lat) || 37.3345, ln = (st && st.now && st.now.lng) || 126.8636;
    return { la: la, ln: ln };
  }
  /* ══ ⑦-1 전국 관제 지도 판 — 사장님 지시(2026-12-18 05:12)
     "서울특별시 지도 모니터 한 번의 터치 시 작동 안 됨, 지도 위치는 이미지?"
     ① 바깥 지도(OpenStreetMap embed iframe)는 톡을 먹어 버려 아무 일도 일어나지 않았다
        → 우리 Leaflet 지도로 바꿔 «짧은 톡 = 공개 라이브 전국관제 열기»,
          끌기·+/− 는 그대로 지도 조작(톡으로 새지 않게 직접 가른다)
     ② 위치가 잡혀 있어도 기본 초록 핀만 보이던 것 → 내 위치(3D 레키)·시·도 경계·
        관제 핀(실시간·돌발·관제망)을 바로 그린다 ══ */
  var PMI = { map: null, me: null, prv: null, pin: null, ll: null, pid: 0 };
  function ensureLeaflet788(cb) {
    if (global.L && global.L.map) { cb(true); return; }
    if (ensureLeaflet788.st === 1) { (ensureLeaflet788.q = ensureLeaflet788.q || []).push(cb); return; }
    if (ensureLeaflet788.st === 2) { cb(false); return; }
    ensureLeaflet788.st = 1; ensureLeaflet788.q = [cb];
    function fin(ok) {
      ensureLeaflet788.st = ok ? 3 : 2;
      var qq = ensureLeaflet788.q || []; ensureLeaflet788.q = [];
      for (var i = 0; i < qq.length; i++) { try { qq[i](ok); } catch (e) {} }
    }
    if (!document.getElementById('rk-leaflet-css') && !document.getElementById('rkpb-leaflet-css')) {
      var css = document.createElement('link');
      css.id = 'rk-leaflet-css'; css.rel = 'stylesheet';
      css.href = 'assets/vendor/leaflet/leaflet.css?v=820';
      document.head.appendChild(css);
    }
    var js = document.createElement('script');
    js.src = 'assets/vendor/leaflet/leaflet.js?v=820';
    js.onload = function () { fin(!!(global.L && global.L.map)); };
    js.onerror = function () { fin(false); };
    document.head.appendChild(js);
    setTimeout(function () { if (ensureLeaflet788.st === 1) fin(!!(global.L && global.L.map)); }, 8000);
  }
  function pubMeIcon() {
    return global.L.divIcon({
      className: 'mx-pub-me', iconSize: [46, 56], iconAnchor: [23, 48],
      html: '<span class="mx-pub-mepin">'
        + '<img src="assets/rekki-mascot/rekki_map_pin_red.webp?v=905" width="160" height="160" alt="" decoding="async"'
        + " onerror=\"this.onerror=null;this.src='assets/rekki-mascot/rekki_map_pin_red.webp?v=905'\">"
        + '<b>내 위치</b></span>'
    });
  }
  function pubPinIcon(status) {
    var cls = 'st-' + (status || 'idle');
    return global.L.divIcon({ className: 'mx-pub-pinwrap', iconSize: [0, 0], iconAnchor: [0, 0],
      html: '<span class="mx-pub-pin ' + cls + '"><i></i></span>' });
  }
  function paintPubMe() {
    if (!PMI.map || !global.L) return;
    var ll = userLL();
    if (!PMI.me) PMI.me = global.L.layerGroup().addTo(PMI.map);
    PMI.me.clearLayers();
    try {
      global.L.circle([ll.la, ll.ln], { radius: 900, color: 'rgba(56,189,248,.85)', weight: 1.4, dashArray: '4 6',
        fillColor: 'rgba(56,189,248,.10)', fillOpacity: 1, interactive: false }).addTo(PMI.me);
      global.L.marker([ll.la, ll.ln], { icon: pubMeIcon(), keyboard: false, interactive: false, zIndexOffset: 900 }).addTo(PMI.me);
    } catch (e) {}
    if (!PMI.ll) { PMI.ll = ll; try { mapFitPub(); } catch (e1) {} }
  }
  function paintPubPins() {
    if (!PMI.map || !global.L) return;
    if (!PMI.pin) PMI.pin = global.L.layerGroup().addTo(PMI.map);
    PMI.pin.clearLayers();
    var list = [];
    try { list = (global.RK_PUB && global.RK_PUB.pins) ? (global.RK_PUB.pins() || []) : []; } catch (e) { list = []; }
    for (var i = 0; i < list.length && i < 80; i++) {
      var p = list[i];
      if (!p || p.lat == null || p.lng == null || !isFinite(p.lat) || !isFinite(p.lng)) continue;
      try { global.L.marker([+p.lat, +p.lng], { icon: pubPinIcon(p.status), keyboard: false, interactive: false }).addTo(PMI.pin); } catch (e2) {}
    }
    var n = q('.mx-pubcount');
    if (n) n.textContent = (list.length ? ('관제 ' + list.length + '곳') : '관제 대기');
  }
  function mapFitPub() {
    if (!PMI.map || !global.L) return;
    var ll = userLL();
    PMI.ll = ll;
    try { PMI.map.setView([ll.la, ll.ln], 11, { animate: false }); } catch (e) {}
  }
  function drawPubProv() {
    if (!PMI.map || !global.L) return;
    if (!PMI.prv) PMI.prv = global.L.layerGroup().addTo(PMI.map);
    PMI.prv.clearLayers();
    var GEO = global.RK_PUB_GEO || [];
    for (var i = 0; i < GEO.length; i++) {
      var g = GEO[i];
      if (!g || !g.r) continue;
      for (var j = 0; j < g.r.length; j++) {
        var pts = (g.r[j] || []).map(function (p) { return [p[1], p[0]]; });
        try { global.L.polygon(pts, { color: 'rgba(56,189,248,.45)', weight: 0.9, dashArray: '4 6', fill: false, interactive: false }).addTo(PMI.prv); } catch (e) {}
      }
    }
  }
  function bindPubTap(bd) {
    if (!bd || bd.__v788tap) return;
    bd.__v788tap = 1;
    var t0 = 0, x0 = 0, y0 = 0, moved = 0;
    bd.addEventListener('pointerdown', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.mx-pubz')) return;
      t0 = Date.now(); x0 = ev.clientX; y0 = ev.clientY; moved = 0;
    }, true);
    bd.addEventListener('pointermove', function (ev) {
      if (!t0) return;
      if (Math.abs(ev.clientX - x0) > 9 || Math.abs(ev.clientY - y0) > 9) moved = 1;
    }, true);
    bd.addEventListener('pointerup', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.mx-pubz')) { t0 = 0; return; }
      var dt = Date.now() - t0; t0 = 0;
      if (moved || dt > 420) return;          /* 끌기·길게 누르기는 지도 조작 */
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
      toast('공개 라이브 전국관제를 엽니다.');
      open('pub');
    }, true);
    bd.addEventListener('pointercancel', function () { t0 = 0; }, true);
  }
  function paintPubMini() {
    var el = $('rkux-multi');
    if (!el) return false;
    var bd = q('.mx-main .rkux-cell-bd', el);
    if (!bd) return false;
    var host = q('.mx-pubmap', bd);
    if (!host) {
      bd.innerHTML = '<div class="mx-pubmap"></div>'
        + '<span class="mx-pubz" role="group" aria-label="전국 관제 지도 확대·축소">'
        + '<button type="button" data-pz="in" aria-label="지도 확대">+</button>'
        + '<button type="button" data-pz="out" aria-label="지도 축소">−</button></span>'
        + '<span class="mx-pubcount"></span>'
        + '<span class="mx-pubhint">톡 = 전국 관제</span>';
      bd.removeAttribute('data-ok');
      host = q('.mx-pubmap', bd);
    }
    bindPubTap(bd);
    if (host.getAttribute('data-ok') === '1') { paintPubMe(); paintPubPins(); return true; }
    ensureLeaflet788(function (ok) {
      if (!ok) {
        host.innerHTML = '<span class="mx-puboff">지도를 불러오지 못했습니다 — 톡 하면 전국 관제가 열립니다.</span>';
        return;
      }
      if (!PMI.map) {
        var ll = userLL();
        try {
          PMI.map = global.L.map(host, {
            center: [ll.la, ll.ln], zoom: 11, zoomControl: false, attributionControl: false,
            doubleClickZoom: false, tap: true, preferCanvas: true, worldCopyJump: true
          });
          /* v859 마무리 — CARTO dark_all 은 API KEY REQUIRED 워터마크(200 플레이스홀더) → Esri World_Dark_Gray_Base 복원(200 확인) · 실패 시 OSM 폴백 */
          var tl = global.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
            { maxZoom: 18, crossOrigin: true }).addTo(PMI.map);
          var terrs788 = 0;
          tl.on('tileerror', function () {
            terrs788++;
            if (terrs788 !== 4) return;
            try { PMI.map.removeLayer(tl); global.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(PMI.map); } catch (eT788) {}
          });
          drawPubProv();
          mapFitPub();
          setTimeout(function () { try { PMI.map.invalidateSize(); } catch (e) {} }, 220);
        } catch (eM) { PMI.map = null; host.innerHTML = '<span class="mx-puboff">지도를 열지 못했습니다 — 톡 하면 전국 관제가 열립니다.</span>'; return; }
      }
      host.setAttribute('data-ok', '1');
      paintPubMe();
      paintPubPins();
      setTimeout(function () { try { PMI.map.invalidateSize(); } catch (e) {} }, 180);
    });
    return true;
  }
  function pubZoom(d) {
    if (!PMI.map) return false;
    try { if (d > 0) PMI.map.zoomIn(); else PMI.map.zoomOut(); } catch (e) {}
    return false;
  }

  function multiCellHtml(k, i) {
    return '<div class="mx-cell" data-uxk="' + esc(k) + '">'
      + '<span class="rkux-cell-hd" data-rkux-bar="1"><i></i><b>' + esc(TITLE[k] || k) + '</b></span>'
      + '<span class="rkux-cell-bd">' + multiBody(k) + '</span></div>';
  }
  function multiBody(k) {
    if (k === 'rk3d') {
      return '<video muted loop autoplay playsinline preload="metadata" src="assets/rekki-3d-idle-listen.webm?v=' + V + '"></video>';
    }
    if (k === 'naver') return '<div class="rkux-tx"><b>네이버</b><span>검색 · 뉴스</span></div>';
    if (k === 'inc') {
      var s = null; try { s = global.RK_PUB && global.RK_PUB.state ? global.RK_PUB.state() : null; } catch (e) {}
      return '<div class="rkux-tx"><div class="rkux-num">' + ((s && s.inc) || 0) + '</div><b>돌발</b><span>지금 접수</span></div>';
    }
    if (k === 'cctv') return '<div class="rkux-tx"><b>CCTV</b><span>내 주변 6곳</span></div>';
    if (k === 'fee') return '<div class="rkux-tx"><b>출동현황</b><span>접수 · 배차</span></div>';
    if (k === 'now') return '<div class="rkux-tx"><b>내 위치</b><span>지도 · 주소</span></div>';
    return '<div class="rkux-tx"><b>' + esc(TITLE[k] || k) + '</b></div>';
  }
  function buildMulti(force) {
    if (roomNow() !== 'multi') return false;
    var gate = $('rk-gate');
    if (!gate) return false;
    var host = q('.gt-top', gate) || gate;
    var el = $('rkux-multi');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rkux-multi';
      el.setAttribute('data-mx', '2');
      el.innerHTML = '<div class="mx-hd"><b>전국 관제</b><span class="mx-seg" role="group" aria-label="보조 화면 2분할 / 4분할">'
        + '<button type="button" data-uxmx="2" aria-pressed="true">1:2</button>'
        + '<button type="button" data-uxmx="4" aria-pressed="false">1:4</button></span></div>'
        + '<div class="mx-body"><div class="mx-main" data-uxk="pub"><span class="rkux-cell-hd" data-rkux-bar="1"><i></i><b>전국 관제 지도</b><em>LIVE</em></span>'
        + '<span class="rkux-cell-bd"></span></div><div class="mx-side"></div></div>';
      host.insertBefore(el, host.firstChild);
      el.addEventListener('click', function (ev) {
        var t = ev.target;
        if (!t || !t.closest) return;
        var b = t.closest('[data-uxmx]');
        if (b) {
          ev.preventDefault(); ev.stopPropagation();
          setMx(+b.getAttribute('data-uxmx'));
          return;
        }
        var zb = t.closest('[data-pz]');
        if (zb) {
          ev.preventDefault(); ev.stopPropagation();
          pubZoom(zb.getAttribute('data-pz') === 'in' ? 1 : -1);
          return;
        }
        /* v788 — 지도 칸은 짧은 톡만 연다(끌기·핀치·확대/축소는 지도 몫, bindPubTap 이 가른다) */
        if (t.closest('.mx-pubmap')) return;
        var cell = t.closest('[data-uxk]');
        if (cell) { ev.preventDefault(); open(cell.getAttribute('data-uxk')); }
      }, true);
    }
    paintMulti();
    return true;
  }
  function removeMulti() {
    var el = $('rkux-multi');
    if (el) { try { el.parentNode.removeChild(el); } catch (e) {} }
  }
  function setMx(n) {
    var el = $('rkux-multi');
    if (!el) return;
    el.setAttribute('data-mx', String(n));
    qa('[data-uxmx]', el).forEach(function (b) { b.setAttribute('aria-pressed', (+b.getAttribute('data-uxmx') === n) ? 'true' : 'false'); });
    paintMulti();
  }
  function paintMulti() {
    var el = $('rkux-multi');
    if (!el) return;
    var n = +el.getAttribute('data-mx') || 2;
    var side = n === 4 ? ['cctv', 'inc', 'fee', 'naver'] : ['cctv', 'inc'];
    var s = q('.mx-side', el);
    if (s) s.innerHTML = side.map(multiCellHtml).join('');
    /* v788 — iframe(정지 지도) 대신 우리 지도를 그린다 — 내 위치(3D 레키)·시·도 경계·관제 핀 */
    paintPubMini();
  }

  /* ══ ⑧ 기록 — 모니터에 새 화면이 올라오면 최근 목록에 ═══════════════════ */
  /* 지금 모니터에 떠 있는 칸도 «최근 창» 이다 — 독이 비어 있지 않게 */
  function syncRecents() {
    var st = null;
    try { st = liveState(); } catch (e) {}
    if (!st || !st.order) return;
    var want = st.order.slice().reverse();
    for (var i = 0; i < want.length; i++) {
      var k = want[i];
      if (!k) continue;
      if (!REC.some(function (x) { return x.k === k; })) recPush(k);
    }
  }
  function watchRecents() {
    try {
      if (global.rklaRunApp && !global.rklaRunApp.__rkUx) {
        var RA = global.rklaRunApp;
        var NRA = function (id) { var r = RA.apply(this, arguments); try { if (r && id) recPush(String(id)); } catch (e) {} return r; };
        NRA.__rkUx = 1;
        global.rklaRunApp = NRA;
      }
    } catch (e2) {}
    var L = global.rklaLive;
    if (!L || L.pick.__rkUx) return;
    var P = L.pick;
    var NP = function (k) {
      var r = P.apply(this, arguments);
      try { if (k) recPush(String(k)); } catch (e) {}
      return r;
    };
    NP.__rkUx = 1;
    L.pick = NP;
  }

  /* ══ ⑨ 시작·감시 ═════════════════════════════════════════════════════════ */
  var t1 = 0;
  function tick() {
    try { watchRecents(); } catch (e0) {}
    try { syncRecents(); } catch (e0b) {}
    try { watchRoom(); } catch (e1) {}
    try { if (!S.drag) syncGrid(false); } catch (e2) {}
    try { wirePanes(); } catch (e3) {}
    try { wirePinch(); } catch (e4) {}
    try {
      var box = $('rkux-grid');
      if (box) { box.querySelectorAll('.rkux-cell').forEach(function (c) { if (!c.__rkUxDrag) wireDragSwap(c, false); }); }
    } catch (e5) {}
    try { if (roomNow() === 'multi' && !$('rkux-multi')) buildMulti(); } catch (e6) {}
  }
  function start() {
    tick();
    try { wireBars(); } catch (e0) {}
    if (!t1) t1 = setInterval(tick, 900);
    [80, 400, 1000, 2200, 4200].forEach(function (ms) { setTimeout(tick, ms); });
    try {
      new MutationObserver(function () {
        clearTimeout(start._t);
        start._t = setTimeout(tick, 260);
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e1) {}
    try { global.addEventListener('resize', function () { clearTimeout(start._r); start._r = setTimeout(function () { syncGrid(false); }, 180); }, { passive: true }); } catch (e2) {}
    try { global.addEventListener('orientationchange', function () { setTimeout(function () { syncGrid(true); }, 260); }, { passive: true }); } catch (e3) {}
  }

  global.RKUX786 = {
    version: V,
    room: roomNow,
    grid: function () { return S.gridN; },
    setGrid: function (n) { stepGrid(n > S.gridN ? 1 : -1); return S.gridN; },
    cells: function () { return S.cells.slice(); },
    recents: function () { return REC.slice(); },
    dock: showDock,
    open: open,
    swap: function (a, b) { return { panes: swapPanes(a, b) }; },
    enterRoom: enterRoom,
    multi: function (n) { buildMulti(true); if (n) setMx(n); return !!$('rkux-multi'); },
    sync: tick
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  setTimeout(start, 1500);
})(window);
