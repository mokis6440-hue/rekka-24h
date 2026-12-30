/* ══════════════════════════════════════════════════════════════════════════
   v773 — 01 고속도로 CCTV 확정 구조 + 상황실 모니터 월
     사장님 확정(2026-12-17)
       · 기본(모바일): ① 위 4분할(2×2) → ② 가운데 메인 1화면 → ③ 아래 카메라 지도
       · [상황실] 모드: PC·대형 와이드에서 최대 100칸까지 바둑판으로 깔아 관제
         (20 / 30 / 40 / 50 / 100칸 선택 · 화면에 보이는 칸부터 지연 연결 · 동시 스트림 상한)
       · 칸을 톡 누르거나 손으로 메인 창에 끌어 놓으면 그 CCTV가 메인 1화면으로
         (기존 메인은 그 칸으로) → 메인 창이 한 단계 커진다
       · 머리줄 [● LIVE]·지점명·[✕]·보기 단추 겹침 0px (‹ 좌우 스와이프 › 배지 없음)
       · 기능(녹화·촬영·전체화면·영상 끄기·보기 전환)은 모니터 프레임 안 컴팩트 바
   v796 — 대형 PC·TV 멀티 와이드 50·100칸 상황실 뼈대(사장님 지시 2026-12-18):
       · 칸 수 2 · 4 · 8 · 10 · 20 · 30 · 40 · 50 · 100 — 작은 분할은 기본, 20칸부터가 «모니터 월»
       · 100칸은 넓은 화면에서 12열까지 — CSS 그리드 뼈대(grid-template-columns)로 깔고
         칸은 16:9 비율 유지 · 화면 밖 칸은 content-visibility 로 그리기 비용을 줄인다
       · 성능 보호: 화면에 보이는 칸(IntersectionObserver + 스크롤 위치)만 라이브 연결,
         동시 스트림 3개 상한 · 나머지는 «대기 · 보이면 연결» 경량 카드(영상 없이 이름만)
       · 사고·IC통제 돌발이 잡힌 칸은 경광등 테두리 점멸(rkc-alert) + 빨간 배지,
         일반 돌발은 조용한 호박색 점 하나(rkc-watch) — 소리는 내지 않는다
   기존 rkCctv* 기능은 건드리지 않고 화면을 만들고 얹기만 한다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkRoom773) return;
  window.__rkRoom773 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var ROOM_KEY = 'rk-cctv-room';
  var COUNT_KEY = 'rk-cctv-count';
  var VIEW_KEY = 'rk-cctv-view';
  var MAX_STREAM = 3;               /* 동시에 붙이는 영상 수 상한(브라우저·ITS 보호) */
  /* v815n — 모바일 4+1 순환: 동시 상한(liveCap 2)은 유지하되 9초마다 «다음 차례» 칸으로 넘어가 2~4번도 곧 연결된다 */
  var ROT_MS = 9000;
  var WAIT_TXT = '다음 차례 · 잠시 후 자동 연결';
  /* v796 — 칸 수(작은 분할 → 대형 와이드 모니터 월) 과 칸 수별 기본 열 수 */
  var COUNTS = [2, 4, 8, 10, 20, 30, 40, 50, 100];
  var GRID_BASE = { 2: 2, 4: 2, 8: 4, 10: 5, 20: 5, 30: 6, 40: 8, 50: 10, 100: 10 };

  var R = {
    on: 0, built: 0, cells: [], timer: 0, bootTimer: 0, sig: '', glowT: 0, drag: null,
    obs: 0, lastFit: 0, count: 0, cols: 2, pool: [], fetching: 0, queue: [], busy: 0,
    io: null, mask: 0, alerts: {}, alertSig: '', alertAt: 0, alertN: 0, liveSet: {}, inc: null,
    override: {}, failed: {}, swaps: 0, healthy: {}, mainAt: 0, pumpT: 0,
    rotStep: 0, rotAt: 0, mirrorRaf: 0, mirrorWait: 0, mobWant: 0, paged: 0, page: 0, pages: 0, pageSize: 10, forced: 0
  };
  /* v813 — 4+1(모바일 4칸)에서는 4칸 모두 라이브 허용(넓은 상황실만 MAX_STREAM=3 유지)
     v815f — ＋화면(6칸)에서도 4채널은 꽉 채워 라이브 유지(5·6번은 썸네일/미리보기)
     v815h ③ — 실폰 «연결 중… / 지금은 어렵습니다» 병목 해소: 모바일은 방 라이브 2칸만(메인 1 + 방 2 = 동시 3)
       · 멀티 6분할과 같은 «스틸·썸네일 먼저 → 메인·활성 순 라이브 승격» (pump 380ms 간격 + 메인 우선 700ms 게이트) */
  function liveCap() {
    var n = (R.cells && R.cells.length) || 0;
    if (wide()) return MAX_STREAM;
    /* v900 — 4+1(모바일 4칸 · 시내 1칸 제외 3칸)은 3칸 모두 라이브(메인 포함 동시 4). 9초 순환 교체 제거는 chooseLive 참고 */
    if (n === 4) return 4;
    if (n >= 1 && n <= 6) return 4;
    return MAX_STREAM;
  }

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function cctv() { try { return window.rkCctv || null; } catch (e) { return null; } }
  function itemsAll() { var C = cctv(); return (C && C.items) || []; }
  function mainItem() { var C = cctv(); return (C && C.sel) || null; }
  function toast(m) { try { if (typeof setToast === 'function') setToast(m); } catch (e) {} }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shortName(n) {
    return String(n || '').replace(/^\[[^\]]*\]\s*/, '').replace(/_/g, ' ').trim() || 'CCTV';
  }
  function roadName(n) {
    var m = String(n || '').match(/^\s*\[([^\]]*)\]/);
    return m ? m[1].trim() : '';
  }
  function distTxt(km) {
    km = Number(km);
    if (!isFinite(km) || km < 0) return '';
    return km < 1 ? Math.round(km * 1000) + 'm' : km.toFixed(1) + 'km';
  }
  function wide() { return (window.innerWidth || 400) >= 900; }

  /* ── ① 머리줄 폭 — 오른쪽 단추를 실제로 재어 이름 칸을 그 앞에서 끊는다 ───── */
  function hdFit(st) {
    if (!st) return;
    var r = st.getBoundingClientRect();
    if (r.width < 40) return;
    var minL = r.right - 8, nodes = [], i;
    var sels = ['.cctv-swhint', '.cctv-slotx', '#cctv-duotoggle'];
    for (i = 0; i < sels.length; i++) {
      var el = st.querySelector(sels[i]);
      if (el) nodes.push(el);
    }
    if ($('cctv-player') && $('cctv-player').classList.contains('rk-fs')) {
      var tabs = $('cctv-tabs');
      if (tabs) nodes.push(tabs);
    }
    for (i = 0; i < nodes.length; i++) {
      var el2 = nodes[i], cs = null;
      try { cs = getComputedStyle(el2); } catch (e0) {}
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue;
      var b = el2.getBoundingClientRect();
      if (b.width > 0 && b.height > 0 && b.left < minL) minL = b.left;
    }
    var inset = Math.max(64, Math.round(r.right - minL + 6));
    try {
      if (st.style.getPropertyValue('--rkc-hd-r') !== inset + 'px') st.style.setProperty('--rkc-hd-r', inset + 'px');
    } catch (e1) {}
  }
  function hdFitAll(force) {
    var now = Date.now();
    if (!force && now - R.lastFit < 220) return;
    R.lastFit = now;
    hdFit($('cctv-stage'));
    hdFit($('cctv-stage2'));
  }

  /* ── ② 기능 단추를 모니터 프레임 안으로 ─────────────────────────────────── */
  function compactControls() {
    var st = $('cctv-stage');
    if (!st) return;
    var tg = $('cctv-duotoggle');
    if (tg && tg.parentNode !== st) { try { st.appendChild(tg); } catch (e0) {} }
    var on = $('cctv-duo-on'), off = $('cctv-duo-off'), rb = $('cctv-room-on');
    if (on && !on.__rkcShort) { on.__rkcShort = 1; on.textContent = '2창'; }
    if (off && !off.__rkcShort) { off.__rkcShort = 1; off.textContent = '1창'; }
    if (rb && !rb.__rkcShort) {
      rb.__rkcShort = 1;
      rb.textContent = wide() ? '상황실' : '4+1';
      rb.setAttribute('title', '상황실 모니터 월 — PC·와이드에서는 20~100칸까지 깔아 봅니다');
    }
    var tools = document.querySelector('#cctv-player .cctv-tools');
    if (tools && tools.parentNode !== st) { try { st.appendChild(tools); } catch (e1) {} }
  }

  /* ── ③ 화면 만들기 ─────────────────────────────────────────────────────── */
  function ensureUI() {
    var tg = $('cctv-duotoggle');
    if (tg && !$('cctv-room-on')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'cctv-room-on';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '상황실 — 여러 CCTV를 바둑판으로 깔아 함께 봅니다');
      b.innerHTML = '<span class="rkc-rb-dot" aria-hidden="true"></span>4+1';
      b.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        return rkRoomSet(!R.on);
      };
      tg.appendChild(b);
    }
    var duo = $('cctv-duo');
    if (duo && duo.parentNode) {
      var g = $('cctv-room');
      if (!g) {
        g = document.createElement('div');
        g.id = 'cctv-room';
        g.hidden = true;
        g.setAttribute('role', 'group');
        g.setAttribute('aria-label', '상황실 모니터 — 칸을 톡 누르거나 메인 창으로 끌어 놓으면 그 CCTV가 메인 1화면으로 올라옵니다');
        duo.parentNode.insertBefore(g, duo);
      }
      if (!$('cctv-room-bar')) {
        var bar = document.createElement('div');
        bar.id = 'cctv-room-bar';
        bar.hidden = true;
        bar.setAttribute('role', 'group');
        bar.setAttribute('aria-label', '상황실 칸 수 — 2 · 4 · 8 · 10 · 20 · 30 · 40 · 50 · 100 (PC·TV 대형 와이드에서 최대 100칸)');
        bar.innerHTML = '<span class="rkc-rb-t">상황실</span>'
          + COUNTS.map(function (n, ix) {
            var sep = (ix === 4) ? '<span class="rkc-rb-sep" aria-hidden="true"></span>' : '';
            return sep + '<button type="button" class="rkc-rb-n' + (n >= 20 ? ' big' : '') + '" data-n="' + n + '"'
              + ' aria-label="' + n + '칸 모니터 월">' + n + '</button>';
          }).join('')
          + '<span class="rkc-rb-s" id="cctv-room-note"></span>';
        g.parentNode.insertBefore(bar, g);
        bar.addEventListener('click', function (ev) {
          var b2 = ev.target && ev.target.closest ? ev.target.closest('.rkc-rb-n') : null;
          if (!b2) return;
          ev.preventDefault(); ev.stopPropagation();
          setCount(parseInt(b2.getAttribute('data-n'), 10) || 20);
          return false;
        });
      }
      bindTiles(g);
    }
    var d1 = $('cctv-duo-on'), d0 = $('cctv-duo-off');
    if (d1 && !d1.__rkRoomTick) {
      d1.__rkRoomTick = 1;
      d1.addEventListener('click', function () {
        if (R.on) setRoom(false, true);
        try { localStorage.setItem(VIEW_KEY, '2'); } catch (e1) {}
      });
    }
    if (d0 && !d0.__rkRoomTick) {
      d0.__rkRoomTick = 1;
      d0.addEventListener('click', function () {
        if (R.on) setRoom(false, true);
        try { localStorage.setItem(VIEW_KEY, '1'); } catch (e0) {}
      });
    }
    var pl = $('cctv-player');
    if (pl && !R.obs) {
      try {
        R.obs = new MutationObserver(function () { hdFitAll(true); });
        R.obs.observe(pl, { attributes: true, attributeFilter: ['class'] });
      } catch (eO) { R.obs = 0; }
    }
    compactControls();
    R.built = ($('cctv-room') && $('cctv-room-on')) ? 1 : 0;
    hdFitAll(true);
    return R.built;
  }

  /* ── ④ 칸 수 · 격자 ────────────────────────────────────────────────────── */
  function defaultCount() {
    try {
      var v = parseInt(localStorage.getItem(COUNT_KEY), 10);
      if (v && COUNTS.indexOf(v) >= 0) return wide() ? v : 4;
    } catch (e) {}
    return wide() ? 20 : 4;
  }
  function setCount(n) {
    n = parseInt(n, 10) || 20;
    if (COUNTS.indexOf(n) < 0) n = n >= 100 ? 100 : (n >= 50 ? 50 : (n >= 40 ? 40 : (n >= 30 ? 30 : (n >= 20 ? 20 : 8))));
    if (!wide()) n = 4;
    R.forced = 0; R.page = 0;
    R.count = n;
    try { localStorage.setItem(COUNT_KEY, String(n)); } catch (e) {}
    paintBar();
    R.sig = '';
    buildGrid(R.count);
    paintRoom(true);
    var note = $('cctv-room-note');
    if (note) note.textContent = R.count + '칸 · 보이는 칸부터 연결 · 동시 최대 ' + liveCap() + '개';
    return false;
  }
  function paintBar() {
    var bar = $('cctv-room-bar');
    if (!bar) return;
    bar.hidden = !(R.on && wide());
    var btns = bar.querySelectorAll('.rkc-rb-n');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', parseInt(btns[i].getAttribute('data-n'), 10) === R.count);
    }
  }
  /* 화면 폭과 칸 수로 열 수를 정한다 — 100칸도 넓은 PC·TV 에서는 12열까지 펴진다 */
  function colsFor(n, w) {
    n = parseInt(n, 10) || R.count || 20;
    w = w || window.innerWidth || 400;
    var cols = GRID_BASE[n] || 5;
    if (w >= 1700) {
      if (n >= 100) cols = 12;
      else if (n >= 50) cols = 10;
    } else if (w >= 1400) {
      if (n >= 50) cols = 10;
      else if (n >= 40) cols = 8;
    } else if (w >= 1150) {
      if (n >= 50) cols = 8;
      else if (n >= 40) cols = 8;
      else if (n >= 30) cols = 6;
      else cols = Math.min(cols, 5);
    } else if (w >= 1000) {
      cols = Math.min(cols, 6);
    } else if (w >= 900) {
      cols = Math.min(cols, 5);
    } else {
      cols = 2;
    }
    if (cols < 1) cols = 1;
    return cols;
  }
  function buildGrid(n) {
    var g = $('cctv-room');
    if (!g) return;
    R.paged = ((n | 0) > (R.pageSize || 10)) ? 1 : 0;   /* v818 — 10칸 넘으면 한 화면 10개씩 좌우 스와이프 페이지 */
    if (R.paged || g.querySelector('.rkc-page')) unwrapPages(g);
    R.cols = colsFor(n);
    if (!R.paged) { try { g.style.gridTemplateColumns = 'repeat(' + R.cols + ', minmax(0, 1fr))'; } catch (e0) {} }
    try {
      g.setAttribute('data-wall', String(n | 0));
      document.body.classList.toggle('rk-wall-lg', (n | 0) >= 50);
    } catch (eB) {}
    var want = Math.max(1, n | 0);
    var cur = g.querySelectorAll('.rkc-rt').length;
    while (cur < want) {
      var d = document.createElement('div');
      d.className = 'rkc-rt';
      d.setAttribute('data-k', String(cur));
      d.setAttribute('role', 'button');
      d.setAttribute('tabindex', '0');
      d.setAttribute('aria-label', 'CCTV 칸 ' + (cur + 1));
      d.innerHTML = '<video class="rkc-rt-v" playsinline muted preload="none" aria-hidden="true"></video>'
        + '<span class="rkc-rt-hd"><i class="rkc-rt-live"><i aria-hidden="true"></i>LIVE</i><em class="rkc-rt-road"></em><b class="rkc-rt-nm">—</b></span>'
        + '<b class="rkc-rt-big" aria-hidden="true"></b>'
        + '<span class="rkc-rt-st" data-st hidden></span>'
        + '<button type="button" class="rkc-rt-re" data-rk900-re hidden aria-label="이 칸 영상 다시 연결">↻ 다시 시도</button>'
        + '<span class="rkc-rt-num" aria-hidden="true">' + (cur + 1) + '</span>';
      g.appendChild(d);
      try { if (R.io) R.io.observe(d); } catch (eObs) {}
      R.cells.length = 0;
      cur++;
    }
    while (cur > want) {
      var last = g.querySelector('.rkc-rt:last-child');
      if (!last) break;
      var k = parseInt(last.getAttribute('data-k'), 10) || 0;
      var c = R.cells[k];
      if (c) { try { if (c.h) c.h.destroy(); } catch (e1) {} try { c.v.pause(); } catch (e2) {} }
      last.parentNode.removeChild(last);
      R.cells.length = 0;
      cur--;
    }
    if (!R.cells.length) cellsInit();
    if (R.paged) applyPaging(); else paintPager();
  }
  /* ══ v818 — 상황실 모니터 월 페이징: 한 화면 10칸(rkc-page) · 좌우 스와이프 · 페이저 바 ══ */
  function pageColsFor() { return wide() ? 5 : 2; }
  function unwrapPages(g) {
    if (!g) return;
    var pages = g.querySelectorAll('.rkc-page');
    if (!pages.length) { try { g.classList.remove('is-paged'); } catch (e0) {} return; }
    for (var i = 0; i < pages.length; i++) {
      var kids = Array.prototype.slice.call(pages[i].children);
      for (var j = 0; j < kids.length; j++) g.insertBefore(kids[j], pages[i]);
      if (pages[i].parentNode) pages[i].parentNode.removeChild(pages[i]);
    }
    try { g.classList.remove('is-paged'); } catch (e1) {}
  }
  function applyPaging() {
    var g = $('cctv-room'); if (!g) return;
    var cells = Array.prototype.slice.call(g.querySelectorAll('.rkc-rt'));
    unwrapPages(g);
    var ps = R.pageSize || 10;
    var total = cells.length;
    var pages = Math.max(1, Math.ceil(total / ps));
    R.pages = pages;
    R.page = Math.max(0, Math.min(pages - 1, R.page || 0));
    var pc = pageColsFor();
    for (var p = 0; p < pages; p++) {
      var wrap = document.createElement('div');
      wrap.className = 'rkc-page'; wrap.setAttribute('data-page', String(p));
      try { wrap.style.gridTemplateColumns = 'repeat(' + pc + ', minmax(0, 1fr))'; } catch (e0) {}
      for (var k = p * ps; k < Math.min(total, (p + 1) * ps); k++) wrap.appendChild(cells[k]);
      g.appendChild(wrap);
    }
    g.classList.add('is-paged');
    try { g.style.gridTemplateColumns = ''; } catch (e1) {}
    if (!g.__rkPgScroll) {
      g.__rkPgScroll = 1;
      g.addEventListener('scroll', function () {
        if (!R.paged) return;
        var w = (g.clientWidth || 1) + 8;
        var p2 = Math.round(g.scrollLeft / w);
        p2 = Math.max(0, Math.min((R.pages || 1) - 1, p2));
        if (p2 !== R.page) { R.page = p2; paintPager(); try { window.__rkRoomPager = pageState(); } catch (eS) {} }
      }, { passive: true });
    }
    paintPager();
    goPage(R.page, true);
  }
  function pageState() {
    return { ok: !!(R.paged && R.pages > 1), on: !!R.on, paged: !!R.paged, count: (R.cells && R.cells.length) || 0,
      perPage: R.pageSize || 10, pages: R.pages || 1, page: (R.page || 0) + 1, index: R.page || 0, wide: wide(), forced: R.forced || 0 };
  }
  function paintPager() {
    var g = $('cctv-room'); if (!g) return;
    var bar = $('rkc-pager');
    if (!R.paged || (R.pages || 1) <= 1) { if (bar) bar.hidden = true; return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'rkc-pager'; bar.className = 'rkc-pager';
      bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '상황실 화면 넘기기');
      bar.innerHTML = '<button type="button" class="rkc-pg-b" data-dir="-1" aria-label="앞 화면">‹ 앞</button>'
        + '<span class="rkc-pg-dots"></span>'
        + '<span class="rkc-pg-tx"></span>'
        + '<button type="button" class="rkc-pg-b" data-dir="1" aria-label="다음 화면">다음 ›</button>';
      if (g.parentNode) g.parentNode.insertBefore(bar, g.nextSibling);
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.rkc-pg-b,.rkc-pg-dot') : null;
        if (!b) return;
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {}
        if (b.classList.contains('rkc-pg-dot')) goPage(parseInt(b.getAttribute('data-p'), 10) || 0);
        else goPage((R.page || 0) + (parseInt(b.getAttribute('data-dir'), 10) || 1));
      });
    }
    bar.hidden = false;
    var dots = '';
    for (var i = 0; i < R.pages; i++) dots += '<button type="button" class="rkc-pg-dot' + (i === R.page ? ' on' : '') + '" data-p="' + i + '" aria-label="' + (i + 1) + '번째 화면"></button>';
    var dl = bar.querySelector('.rkc-pg-dots'); if (dl) dl.innerHTML = dots;
    var tx = bar.querySelector('.rkc-pg-tx'); if (tx) tx.textContent = (R.page + 1) + ' / ' + R.pages + ' 화면 · 전체 ' + ((R.cells && R.cells.length) || 0) + '개 (한 화면 ' + (R.pageSize || 10) + '개)';
  }
  function goPage(p, silent) {
    var g = $('cctv-room'); if (!g) return null;
    var pages = Math.max(1, R.pages || 1);
    p = Math.max(0, Math.min(pages - 1, parseInt(p, 10) || 0));
    R.page = p;
    var w = g.clientWidth || 0;
    try { if (g.scrollTo) g.scrollTo({ left: p * (w + 8), behavior: silent ? 'auto' : 'smooth' }); else g.scrollLeft = p * (w + 8); } catch (e1) { try { g.scrollLeft = p * (w + 8); } catch (e2) {} }
    paintPager();
    try { window.__rkRoomPager = pageState(); } catch (e3) {}
    return pageState();
  }
  /* 음성 “상황실 50칸”·“모니터 20칸” — 와이드/폰 모두 요청 칸 수로 깔고 10칸 넘으면 페이지로 나눈다 */
  function rkRoomWall(n) {
    ensureUI();
    n = parseInt(n, 10) || 10;
    var okN = false; for (var i = 0; i < COUNTS.length; i++) if (COUNTS[i] === n) okN = true;
    if (!okN && n >= 2 && n <= 12) okN = true;   /* v818 — “CCTV 6개 틀어줘” 같은 임의 칸 수(최대 12) 허용 */
    if (!okN) n = n >= 100 ? 100 : (n >= 50 ? 50 : (n >= 40 ? 40 : (n >= 30 ? 30 : (n >= 20 ? 20 : 10))));
    R.forced = n; R.mobWant = n; R.pageSize = 10; R.page = 0;
    R.paged = (n > R.pageSize) ? 1 : 0;
    if (!R.on) {
      setRoom(true, true);
    }
    R.forced = n; R.count = n; R.paged = (n > R.pageSize) ? 1 : 0;
    buildGrid(n);
    R.sig = ''; paintRoom(true); startTimer();
    if (wide() && needMore(n)) fetchMore(n);
    var note = $('cctv-room-note');
    if (note) note.textContent = n + '칸 · ' + ((R.pages > 1) ? (R.pages + '화면 · 한 화면 ' + R.pageSize + '개 · 좌우로 넘겨 보세요') : ('보이는 칸부터 연결 · 동시 최대 ' + liveCap() + '개'));
    setTimeout(function () { try { hdFitAll(true); } catch (e0) {} }, 120);
    try { window.__rkRoomPager = pageState(); } catch (e4) {}
    return pageState();
  }
  function cellsInit() {
    R.cells = [];
    var g = $('cctv-room');
    if (!g) return;
    var els = g.querySelectorAll('.rkc-rt');
    for (var i = 0; i < els.length; i++) {
      R.cells.push({
        el: els[i], v: els[i].querySelector('.rkc-rt-v'),
        nm: els[i].querySelector('.rkc-rt-nm'), rd: els[i].querySelector('.rkc-rt-road'),
        st: els[i].querySelector('[data-st]'), re: els[i].querySelector('[data-rk900-re]'), item: null, h: null,
        lastT: 0, lastMove: 0, tries: 0, hook: 0, queued: 0, vis: 0,
        deadSince: 0, deadRetryAt: 0, everAlive: 0
      });
    }
    R.liveSet = {};
  }

  /* ── ⑤ 후보 CCTV — 20곳 목록 + (많이 볼 때) 반경을 넓혀 더 받아 온다 ─────── */
  function pool() { return R.pool && R.pool.length ? R.pool : itemsAll(); }
  function needMore(n) { return n > itemsAll().length; }
  function fetchMore(n) {
    if (R.fetching) return;
    var C = cctv();
    if (!C || C.point == null) return;
    var la = C.point && C.point.lat, ln = C.point && C.point.lng;
    if (la == null) { try { if (window.rkn) { la = rkn.lat; ln = rkn.lng; } } catch (e) {} }
    if (la == null) return;
    var radu = n >= 100 ? 60 : (n >= 50 ? 45 : 30);
    R.fetching = 1;
    var url = API + '/api/cctv?lat=' + encodeURIComponent(Number(la).toFixed(5)) +
      '&lng=' + encodeURIComponent(Number(ln).toFixed(5)) + '&radiusKm=' + radu;
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        R.fetching = 0;
        if (!j || !j.ok || !Array.isArray(j.items)) return;
        var have = {}, out = [], i;
        var base = itemsAll();
        for (i = 0; i < base.length; i++) { if (base[i]) { have[base[i].name] = 1; out.push(base[i]); } }
        for (i = 0; i < j.items.length; i++) {
          var it = j.items[i];
          if (!it || !it.name || have[it.name]) continue;
          have[it.name] = 1;
          out.push(it);
        }
        R.pool = out;
        R.sig = '';
        paintRoom(true);
        /* v796 — 한 번에 20곳까지만 오므로, 50·100칸은 주변 여러 점을 돌며 더 모은다 */
        if (n >= 30 && R.pool.length < n) ringMore(n, Number(la), Number(ln));
      })
      .catch(function () { R.fetching = 0; });
  }
  /* 주변 8방(위·아래·대각)으로 반경을 나눠 CCTV 목록을 이어 붙인다 — 화면에는 조용히 */
  var RING = [[0.22, 0], [-0.22, 0], [0, 0.26], [0, -0.26], [0.2, 0.22], [0.2, -0.22], [-0.2, 0.22], [-0.2, -0.22],
    [0.4, 0], [-0.4, 0], [0, 0.46], [0, -0.46]];
  function ringMore(n, la, ln) {
    if (R.ringing) return;
    R.ringing = 1;
    var k = 0;
    var step = function () {
      if (!R.on && R.pool && R.pool.length >= n) { R.ringing = 0; return; }
      if (k >= RING.length || (R.pool && R.pool.length >= n)) { R.ringing = 0; return; }
      var d = RING[k++];
      var url = API + '/api/cctv?lat=' + encodeURIComponent((la + d[0]).toFixed(5)) +
        '&lng=' + encodeURIComponent((ln + d[1]).toFixed(5)) + '&radiusKm=25';
      fetch(url, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (j && j.ok && Array.isArray(j.items)) {
            var have = {}, out = [], i, base = R.pool || [];
            for (i = 0; i < base.length; i++) { if (base[i]) { have[base[i].name] = 1; out.push(base[i]); } }
            for (i = 0; i < j.items.length; i++) {
              var it = j.items[i];
              if (!it || !it.name || !have[it.name]) {
                if (it && it.name) have[it.name] = 1;
                if (it) out.push(it);
              }
            }
            R.pool = out;
            R.sig = '';
            if (out.length > base.length) { try { paintRoom(true); } catch (e0) {} }
          }
          setTimeout(step, 320);
        })
        .catch(function () { setTimeout(step, 500); });
    };
    setTimeout(step, 400);
  }

  /* ── ⑥ 칸 그리기 ──────────────────────────────────────────────────────── */
  function candidates(n) {
    var items = pool(), main = mainItem(), out = [], i;
    var uniq = [];
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || !it.stream) continue;
      if (main && (it.name === main.name || (main.stream && it.stream === main.stream))) continue;
      uniq.push(it);
      out.push(it);
      if (out.length >= n) return out;
    }
    /* v796 — 이 지역 CCTV 가 칸 수보다 적으면(Worker 가 한 번에 20곳) 남는 칸을 같은 곳으로
       돌려 깔아 «검은 칸»이 남지 않게 한다. 주변이 더 받아지면 그때 진짜 카메라로 바뀐다. */
    if (uniq.length && out.length < n) {
      var k = 0;
      while (out.length < n) {
        var base = uniq[k % uniq.length];
        var cp = {};
        for (var kk in base) { if (Object.prototype.hasOwnProperty.call(base, kk)) cp[kk] = base[kk]; }
        cp._rep = 1;
        out.push(cp);
        k++;
      }
    }
    return out;
  }
  function cellPaint(c, i) {
    if (!c) return;
    var it = c.item;
    if (c.nm) c.nm.textContent = it ? shortName(it.name) : '—';
    if (c.rd) {
      /* v860 #188561 — 각 칸 좌상단 얇은 구분 라벨: 고속도로 · 도로명 / 국도 · 도로명 / 시내 */
      var kindLb = '';
      if (it && it._city) kindLb = '시내';
      else if (it) {
        var rnLab = roadName(it.name);
        /* v860 2b — «고속도로 · 국도 43호선» 오표기 수정: 이름이 «국도…» 이면 road 필드가 비어도 국도 */
        var isNatRd = String(it.road || '') === 'rd' || /국도/.test(String(it.road || '')) || /국도/.test(rnLab) || /국도/.test(String(it.name || ''));
        var kdLab = isNatRd ? '국도' : '고속도로';
        kindLb = kdLab + (rnLab ? (' · ' + rnLab) : '');
      }
      c.rd.textContent = kindLb;
      c.rd.hidden = !kindLb;
      try { if (it) c.el.setAttribute('data-rk860-kind', it._city ? '시내' : ((String(it.road || '') === 'rd' || /국도/.test(String(it.road || '')) || /국도/.test(String(it.name || ''))) ? '국도' : '고속도로')); } catch (eKl) {}
    }
    /* v796 — 사고·IC통제(경광등 점멸) / 일반 돌발(조용한 표시) 배지 */
    var al = R.alerts[i];
    var big = c.el.querySelector('.rkc-rt-big');
    if (big) big.textContent = it ? shortName(it.name) : '';
    try {
      var bg = c.el.querySelector('.rkc-rt-inc');
      if (!bg) {
        bg = document.createElement('span');
        bg.className = 'rkc-rt-inc';
        bg.setAttribute('aria-hidden', 'true');
        c.el.appendChild(bg);
      }
      c.el.classList.toggle('rkc-alert', !!(al && al.s >= 2));
      c.el.classList.toggle('rkc-watch', !!(al && al.s === 1));
      if (al) { bg.hidden = false; bg.textContent = (al.s >= 2) ? (al.ic ? 'IC통제' : '사고') : '돌발'; }
      else bg.hidden = true;
    } catch (eA) {}
    try {
      var extra = al ? ((al.s >= 2 ? (al.ic ? ' — IC통제 ' : ' — 사고 ') : ' — 돌발 ') + al.t) : '';
      c.el.setAttribute('aria-label', it
        ? shortName(it.name) + ' ' + distTxt(it.distKm) + extra + ' — 톡 누르거나 메인 창으로 끌어 놓으면 크게 재생'
        : 'CCTV 칸 ' + (i + 1) + ' — 아직 고를 CCTV가 없습니다');
      c.el.setAttribute('aria-disabled', it ? 'false' : 'true');
    } catch (e0) {}
  }
  /* v815f — «대기 · 보이면 연결» 검은 칸 대신: 그 CCTV의 정지 썸네일(이미지형 스트림)을 미리 채우고
     이미지가 없으면 하늘빛 유리 카드로 이름·대기 안내를 보여 준다 */
  function cellPreview(c, it) {
    try {
      if (!c || !c.el) return;
      if (c.item !== it) return;
      var ix0 = R.cells.indexOf(c);
      if (ix0 >= 0 && R.liveSet[ix0]) return;   /* 라이브 승격된 칸은 cellBind(img/video)가 그림 */
      var prev = c.el.querySelector('.rkc-rt-prev');
      var url = (it && it.stream) ? String(it.stream) : '';
      var isImg = !!(url && (it.kind === 'img' || (it.kind !== 'hls' && !/\.m3u8(\?|$)/i.test(url))));
      if (isImg) {
        if (!prev) { prev = document.createElement('img'); prev.className = 'rkc-rt-prev'; prev.alt = ''; prev.setAttribute('aria-hidden', 'true'); prev.loading = 'lazy'; prev.decoding = 'async'; c.el.insertBefore(prev, c.el.firstChild); }
        if (prev.getAttribute('src') !== url) prev.setAttribute('src', url);
      } else if (prev && prev.parentNode) { prev.parentNode.removeChild(prev); }
    } catch (e0) {}
  }
  /* v815h ③ — 스틸 미리보기 순차 로딩(220ms + 칸순서 × 320ms): 4~6칸 동시 요청 폭주를 막는다 */
  function queuePreview(c, i, it) {
    if (!c || !c.el) return;
    var url = (it && it.stream) ? String(it.stream) : '';
    var isImg = !!(url && (it.kind === 'img' || (it.kind !== 'hls' && !/\.m3u8(\?|$)/i.test(url))));
    if (!isImg) { try { cellPreview(c, it); } catch (e0) {} return; }
    if (c._prevUrl === url) return;
    c._prevUrl = url;
    clearTimeout(c._prevT);
    c._prevT = setTimeout(function () {
      if (!R.on || c.item !== it) return;
      try { cellPreview(c, it); } catch (e1) {}
    }, 220 + Math.min(6, i) * 320);
  }
  function paintRoom(force) {
    if (!R.on) return;
    ensureUI();
    if (!R.cells.length) cellsInit();
    paintAlerts();
    var main = mainItem();
    var want = candidates(R.cells.length);
    /* v860(실폰 09:53 긴급) — 메인 화면에 표시 중인 CCTV 는 아래 4칸 목록에서 제외한다(같은 곳 중복 노출 0).
       메인과 같은 이름·같은 스트림이 남아 있으면 다른 인접 CCTV(spareItem)로 채운다. (v815n 미러 칸 유지 제거) */
    function isMainIt(x) { return !!(x && main && (x.name === main.name || (main.stream && x.stream === main.stream))); }
    var wi;
    for (wi = 0; wi < R.cells.length; wi++) { if (want[wi] && isMainIt(want[wi])) want[wi] = null; }
    for (wi = 0; wi < R.cells.length; wi++) {
      if (R.override[wi] && isMainIt(R.override[wi])) R.override[wi] = null;
      if (!want[wi] && !R.override[wi]) { var sp0 = null; try { sp0 = spareItem(wi); } catch (eSp0) { sp0 = null; } if (sp0 && !isMainIt(sp0)) want[wi] = sp0; }
    }
    /* v860(실폰 10:14 승인 #188553 · #188561) — 모바일 4+1 기본 배치:
       상단 메인 = 고속도로(내 주변 1순위 · 메인과 중복 금지) / 1번 칸 = 국도 1순위 /
       2번 칸 = 시내(UTIC 연동 전 정직한 빈 상태 — 다른 영상으로 채우지 않음) / 3·4번 칸 = 인접 고속도로·국도 */
    var isMob4 = (!wide() && R.cells.length === 4);
    if (isMob4) {
      var allP = pool(), hwL = [], rdL = [], usedN = {};
      if (main) usedN[main.name] = 1;
      for (var pi = 0; pi < allP.length; pi++) {
        var pit = allP[pi];
        if (!pit || !pit.stream || pit._city) continue;
        if (isMainIt(pit)) continue;
        if (/국도/.test(String(pit.road || ''))) rdL.push(pit); else hwL.push(pit);
      }
      var pickL = function (arr) { for (var k = 0; k < arr.length; k++) { if (!usedN[arr[k].name]) { usedN[arr[k].name] = 1; return arr[k]; } } return null; };
      var cityIt = { name: '시내도로', road: '시내도로', kind: 'city', stream: '', _city: 1, distKm: 0 };
      var layM = [pickL(rdL) || pickL(hwL), cityIt, pickL(hwL) || pickL(rdL), pickL(hwL) || pickL(rdL)];
      for (var li = 0; li < 4; li++) {
        if (R.override[li]) continue;
        if (li === 1) { want[li] = cityIt; continue; }
        if (layM[li]) want[li] = layM[li];
        else { var spL = null; try { spL = spareItem(li); } catch (eSpL) { spL = null; } want[li] = (spL && !isMainIt(spL)) ? spL : null; }
      }
    }
    var ovNames = Object.keys(R.override).map(function (k) { return (R.override[k] && R.override[k].name) || ''; }).join(',');
    var sig = (main ? main.name : '') + '|' + want.map(function (x) { return x ? x.name : ''; }).join(',') + '|' + ovNames;
    if (!force && sig === R.sig) return;
    R.sig = sig;
    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i], it = R.override[i] || want[i] || null;
      var same = (c.item && it && c.item.name === it.name);
      if (!same) {
        /* v815n ① — 칸의 CCTV가 바뀌면 예전 스트림을 반드시 떼어낸다(옛 영상이 새 이름 아래 계속 재생되던 이중 연결 제거) */
        if (R.liveSet[i]) { try { detach(i); } catch (eD0) {} }
        c.item = it;
        c.tries = 0; c.errN = 0; c.lastT = 0; c.lastMove = 0;
        c.queued = 0; c.deadSince = 0; c.deadRetryAt = 0; c.everAlive = 0;
        if (c.re) c.re.hidden = true;
        try { c.el.classList.remove('rk900-dead'); } catch (eD1) {}
      }
      if (it && it._city) {
        /* 시내도로 — UTIC(경찰청) 연동 전: 다른 영상으로 채우지 않고 정직한 빈 상태만 */
        try { if (R.liveSet[i]) detach(i); } catch (eCty0) {}
        if (c.re) c.re.hidden = true;
        c.deadSince = 0; c.deadRetryAt = 0;
        try { c.el.classList.add('rkc-city-wait'); c.el.classList.remove('is-live', 'is-wait', 'rk900-dead'); } catch (eCty1) {}
        c.item = it;
        cellPaint(c, i);
        if (c.st) { c.st.textContent = '시내도로 연동 준비 중이에요 · 고속도로·일반국도를 확인하거나 지역 이름으로 검색해 주세요'; c.st.hidden = false; }
        continue;
      }
      try { if (c.el && c.el.classList.contains('rkc-city-wait')) c.el.classList.remove('rkc-city-wait'); } catch (eCty2) {}
      cellPaint(c, i);
      queuePreview(c, i, it);   /* v815h ③ — 스틸·썸네일을 순차로 먼저(동시 요청 폭주 0) */
      if (same) continue;
      /* v796 — 라이브는 «보이는 칸 + 사고 칸» 중 상한까지만. 나머지는 경량 카드로 기다린다
         v815f — 검은 빈 칸 대신 썸네일/하늘빛 미리보기 카드(.is-wait)로 채운다 */
      /* v816k ④ — CCTV 목록이 0곳(ITS 실패·재시도 중)이면 «다음 차례» 대신 정직하게 «다시 찾는 중» */
      if (!R.liveSet[i]) { try { c.el.classList.add('is-wait'); } catch (eW0) {} if (c.st) { c.st.textContent = it ? WAIT_TXT : 'CCTV 목록 다시 찾는 중…'; c.st.hidden = false; } }
      c.queued = 0;
    }
    applyLive();
    paintBar();
    var note = $('cctv-room-note');
    if (note) note.textContent = noteText();
  }
  function noteText() {
    var pn = pool().length;
    return (R.cells.length || R.count) + '칸 · 보이는 칸부터 연결'
      + (pn ? ' · CCTV ' + pn + '곳' : '')
      + (R.alertN ? ' · 사고 ' + R.alertN + '칸 경광등' : '')
      + ' · 동시 최대 ' + liveCap() + '개';
  }
  function visibleCell(c) {
    if (!wide()) return true;
    try {
      var r = c.el.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      return r.bottom > -80 && r.top < vh + 120;
    } catch (e) { return true; }
  }
  function queueCell(i) {
    var c = R.cells[i];
    if (!c || c.queued) return;
    c.queued = 1;
    R.queue.push(i);
    pump();
  }
  function pump() {
    if (!R.on) return;
    /* v815h ③ — 메인 1화면이 먼저 붙을 시간을 준다(최대 700ms 게이트) → 그 뒤 방 칸을 순차 승격 */
    if (R.mainAt && (Date.now() - R.mainAt) < 700) {
      if (!R.pumpT) R.pumpT = setTimeout(function () { R.pumpT = 0; pump(); }, 170);
      return;
    }
    while (R.busy < liveCap() && liveN() < liveCap() && R.queue.length) {
      var i = R.queue.shift();
      var c = R.cells[i];
      if (!c || !c.item) continue;
      if (R.liveSet[i]) continue;
      R.busy++;
      (function (idx) {
        setTimeout(function () {
          try { cellBind(R.cells[idx]); } catch (e) {}
          R.busy = Math.max(0, R.busy - 1);
          pump();
        }, 380);
      })(i);
    }
  }

  /* 보이는 칸만 연결 — v796: 실제 «동시 라이브 개수»를 상한(MAX_STREAM)으로 잡는다 */
  function ensureIO() {
    if (R.io || !window.IntersectionObserver) return;
    try {
      R.io = new IntersectionObserver(function (list) {
        var hit = 0;
        for (var i = 0; i < list.length; i++) { if (list[i].isIntersecting) { hit = 1; break; } }
        if (hit) applyLive();
      }, { root: null, rootMargin: '180px', threshold: 0.01 });
      var g = $('cctv-room');
      var els = g ? g.querySelectorAll('.rkc-rt') : [];
      for (var i = 0; i < els.length; i++) { try { R.io.observe(els[i]); } catch (e0) {} }
    } catch (e) { R.io = 0; }
  }
  function wake() { applyLive(); }
  /* v796 — 지금 «라이브로 붙일» 칸 고르기: 사고 칸 먼저 → 화면 위쪽부터, 상한(3)개만 */
  function chooseLive() {
    if (!R.on) return [];
    var vh = window.innerHeight || 800, vis = [], i;
    for (i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      if (!c || !c.item) continue;
      if (c.item._city) continue;
      var r = null;
      try { r = c.el.getBoundingClientRect(); } catch (e0) { continue; }
      if (!r || r.bottom < -40 || r.top > vh + 60) continue;
      var lv = R.alerts[i] ? (R.alerts[i].s >= 2 ? 0 : 1) : 2;
      vis.push({ i: i, top: r.top, left: r.left, lv: lv });
    }
    vis.sort(function (a, b) { return (a.lv - b.lv) || (a.top - b.top) || (a.left - b.left); });
    var cap = liveCap(), out = [], mk = sameMainCell();
    /* v815n — 모바일 4+1(보이는 칸 > 동시 상한): 9초마다 «다음 차례» 칸으로 순환 — 2~4번이 대기로 멈추지 않는다
       · 메인과 영상을 공유(미러) 중인 칸(mk)은 맨 앞 고정, 나머지 칸들만 한 칸씩 돌아가며 차례를 받는다 */
    var rot = (!wide() && vis.length > cap && !R.alertN);
    if (rot) {
      var now = Date.now();
      var pool2 = vis.map(function (x) { return x.i; });
      if (mk >= 0) pool2 = pool2.filter(function (x) { return x !== mk; });
      var need = Math.max(1, cap - (mk >= 0 ? 1 : 0));
      if (!R.rotAt) R.rotAt = now;
      if (now - R.rotAt >= ROT_MS) { R.rotAt = now; R.rotStep = ((R.rotStep || 0) + need) % Math.max(1, pool2.length); }
      var st0 = (R.rotStep || 0) % Math.max(1, pool2.length);
      var order = mk >= 0 ? [mk] : [];
      for (i = 0; i < pool2.length && order.length < cap; i++) order.push(pool2[(st0 + i) % pool2.length]);
      out = order.slice(0, cap);
      try { window.__rkRoomRotDbg = { vis: vis.map(function (x) { return x.i; }), cap: cap, st0: st0, mk: mk, order: order, out: out.slice(), step: R.rotStep || 0 }; } catch (eDbg) {}
      return out;
    }
    R.rotStep = 0; R.rotAt = 0;
    for (i = 0; i < vis.length && out.length < cap; i++) out.push(vis[i].i);
    if (mk >= 0 && out.indexOf(mk) < 0) { out = [mk].concat(out).slice(0, cap); }
    return out;
  }
  /* v813 — 예비 카메라 찾기: 메인·다른 칸·실패한 카메라 제외 */
  function spareItem(forIdx) {
    var items = pool(), main = mainItem(), used = {}, i, pass;
    for (i = 0; i < R.cells.length; i++) {
      var cc = R.cells[i];
      if (i !== forIdx && cc && cc.item) used[cc.item.name] = 1;
    }
    /* v860(#188553) — 1번 칸 국도 / 3·4번 칸 고속도로 자리를 지킨다: 같은 도로 종류를 먼저 고름 */
    var curIt = R.cells[forIdx] && R.cells[forIdx].item;
    var curRoad = curIt ? String(curIt.road || '') : '';
    if (curRoad) {
      var sameR = [], otherR = [];
      for (i = 0; i < items.length; i++) {
        var xi = items[i]; if (!xi) continue;
        if (String(xi.road || '') === curRoad) sameR.push(xi); else otherR.push(xi);
      }
      items = sameR.concat(otherR);
    }
    var now = Date.now();
    /* v815h ③ — 정상 스트림 우선 교체: ① 최근 성공(healthy) 카메라 → ② 정지영상(img, 빠름) → ③ 나머지(실패 2분 제외) */
    for (pass = 0; pass < 3; pass++) {
      for (i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it || !it.stream) continue;
        if (main && (it.name === main.name || (main.stream && it.stream === main.stream))) continue;
        if (used[it.name]) continue;
        if (R.cells[forIdx] && R.cells[forIdx].item && it.name === R.cells[forIdx].item.name) continue;
        if (pass < 2 && R.failed[it.name] && (now - R.failed[it.name]) < 120000) continue;
        if (pass === 0 && !R.healthy[it.name]) continue;
        var isImgI = (it.kind === 'img' || /\.(jpg|jpeg|png)(\?|$)/i.test(String(it.stream || '')));
        if (pass === 1 && !isImgI) continue;
        return it;
      }
    }
    /* 한 바퀴 돌아 오래된 실패만 남았으면 그래도 한 번 더 */
    for (i = 0; i < items.length; i++) {
      var it2 = items[i];
      if (!it2 || !it2.stream) continue;
      if (main && (it2.name === main.name || (main.stream && it2.stream === main.stream))) continue;
      if (used[it2.name]) continue;
      if (R.cells[forIdx] && R.cells[forIdx].item && it2.name === R.cells[forIdx].item.name) continue;
      return it2;
    }
    return null;
  }
  /* v813 — 4번 타일(부곡1교 등) 빈 대기 칸 자동 보완: 재시도 → 예비 카메라 자동 교체 */
  function swapCell(i, why) {
    var c = R.cells[i];
    if (!c || !c.item || !R.on) return false;
    if ((c.swaps || 0) >= 3) return false;
    var oldName = c.item.name;
    var sp = spareItem(i);
    if (!sp) return false;
    R.failed[oldName] = Date.now();
    c.swaps = (c.swaps || 0) + 1;
    c.item = sp; R.override[i] = sp;
    c.tries = 0; c.errN = 0; c.queued = 0; c.lastT = 0; c.lastMove = 0;
    try { c.el.classList.remove('is-live'); } catch (eCl) {}
    cellPaint(c, i);
    if (c.st) { c.st.textContent = '예비 카메라 연결 중…'; c.st.hidden = false; }
    try { c.el.classList.remove('is-wait'); cellPreview(c, sp); } catch (eCl2) {}
    R.sig = '';
    /* v815h ③ — 교체도 동시 상한(liveCap) 안에서: liveSet 비우고 큐로 승격 */
    delete R.liveSet[i];
    c.queued = 0;
    R.swaps = (R.swaps || 0) + 1;
    try {
      var st = window.__rkRoom813 || { swaps: 0, lastSwap: null };
      st.swaps = R.swaps; st.lastSwap = { cell: i, from: oldName, to: sp.name, why: why || 'auto', at: Date.now() };
      window.__rkRoom813 = st;
    } catch (eS) {}
    queueCell(i);
    return true;
  }
  function detach(i) {
    var c = R.cells[i];
    if (!c) return;
    try { if (c.h) { c.h.destroy(); c.h = null; } } catch (e0) {}
    try { c.v.pause(); c.v.removeAttribute('src'); c.v.load(); } catch (e1) {}
    if (c.st) { c.st.textContent = WAIT_TXT; c.st.hidden = false; }
    try { c.el.classList.remove('is-live'); c.el.classList.add('is-wait'); } catch (e2) {}
    try { cellPreview(c, c.item); } catch (e2b) {}
    c.imgOn = 0;
    c.queued = 0; c.errN = 0; c.tries = 0; c.lastMove = 0; c.lastT = 0;
    delete R.liveSet[i];
  }
  function liveN() { var n = 0, k; for (k in R.liveSet) { if (R.liveSet[k]) n++; } return n; }
  function applyLive() {
    if (!R.on || !R.cells.length) return;
    var want = chooseLive(), wm = {}, i;
    for (i = 0; i < want.length; i++) wm[want[i]] = 1;
    for (var k in R.liveSet) { if (!wm[Number(k)]) detach(Number(k)); }
    for (i = 0; i < want.length; i++) {
      var idx = want[i], c = R.cells[idx];
      if (!c || !c.item) continue;
      if (c.item._city) continue;
      if (R.liveSet[idx]) continue;
      if (c.h) { R.liveSet[idx] = 1; continue; }
      if (!c.queued) { c.queued = 0; queueCell(idx); }
    }
  }

  /* ── ⑥-c v796 — 사고·IC통제 돌발과 칸 맞추기 ────────────────────────────── */
  function kmTo(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return 1e9;
    var R0 = 6371, dLa = (lat2 - lat1) * Math.PI / 180, dLn = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R0 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function incidents() {
    /* 시험·직접 넣기(rkRoomAlertPush)가 있으면 그것을 먼저 본다 */
    if (R.inc && R.inc.length) return R.inc;
    try { if (typeof window.rkIncidentItems === 'function') return window.rkIncidentItems() || []; } catch (e) {}
    return [];
  }
  /* 사고·통제(경광등 점멸), 그 밖의 돌발(공사·정체·낙하물)인지 */
  function incLevel(it) {
    var tx = String((it && (it.title || it.type || '')) + ' ' + ((it && it.road) || ''));
    if (it && it.kind === 'accident') return 2;
    if (/(사고|추돌|전복|화재|충돌|역주행|통제)/.test(tx)) return 2;
    return 1;
  }
  function incIsIC(it) {
    var tx = String((it && (it.title || it.type || '')) + ' ' + ((it && it.road) || ''));
    return /(IC|나들목|분기점|JC|톨게이트|TG)/.test(tx) && /통제/.test(tx);
  }
  function cellHit(c, it) {
    var nm = String((c.item && c.item.name) || '');
    /* v796f — 좌표가 둘 다 있으면 «거리»로만 붙인다. 이름(노선)만으로 붙이면
       서해안선 사고 하나에 그 노선 카메라가 전부 빨갛게 물든다. */
    if (it && it.lat != null && it.lng != null && c.item && c.item.lat != null && c.item.lng != null) {
      return kmTo(Number(it.lat), Number(it.lng), Number(c.item.lat), Number(c.item.lng)) <= 8 ? 1 : 0;
    }
    var road = roadName(nm).replace(/\s+/g, '').replace(/선$/, '');
    var flat = (String((it && it.road) || '') + ' ' + String((it && it.title) || '')).replace(/\s+/g, '');
    if (road && road.length >= 2 && flat.indexOf(road) >= 0) return 1;
    try {
      var m = nm.replace(/^\[[^\]]*\]/, '').match(/([가-힣A-Za-z0-9]{2,8}(?:IC|JC|TG|SA|분기점|나들목|터널|휴게소|교))/) || roadName(nm).match(/([가-힣A-Za-z0-9]{2,8}(?:IC|JC|TG))/);
      if (m && m[1] && flat.indexOf(m[1]) >= 0) return 1;
    } catch (e1) {}
    return 0;
  }
  function paintAlerts() {
    var list = incidents();
    var sig = '', i;
    for (i = 0; i < list.length; i++) {
      var it0 = list[i] || {};
      sig += String(it0.id || '') + String(it0.lat || '') + String(it0.lng || '') + String(it0.title || '') + '|';
    }
    if (sig === R.alertSig && R.alertAt && (Date.now() - R.alertAt) < 5000) return R.alertN;
    R.alertSig = sig; R.alertAt = Date.now();
    var next = {}, n = 0, k, j, hits = [];
    for (k = 0; k < R.cells.length; k++) {
      var c = R.cells[k];
      if (!c || !c.item) continue;
      for (j = 0; j < list.length; j++) {
        var it2 = list[j];
        if (!it2 || !cellHit(c, it2)) continue;
        var lv = incLevel(it2), cur = next[k];
        var dd = (it2.lat != null && c.item.lat != null)
          ? kmTo(Number(it2.lat), Number(it2.lng), Number(c.item.lat), Number(c.item.lng)) : 99;
        if (!cur || lv > cur.s) next[k] = { s: lv, ic: incIsIC(it2), t: String(it2.title || it2.type || '돌발'), d: dd };
        hits.push(k);
      }
    }
    /* v796h — 사고 칸이 화면을 다 덮지 않게: 가장 가까운 8칸까지만 경광등 */
    var keys = Object.keys(next).map(Number);
    if (keys.length > 8) {
      keys.sort(function (a, b) { return (next[a].s - next[b].s) || (next[a].d - next[b].d); });
      for (i = 8; i < keys.length; i++) delete next[keys[i]];
    }
    for (var kk in next) { if (next[kk] && next[kk].s >= 2) n++; }
    R.alerts = next; R.alertN = n;
    return n;
  }

  /* ══ v815n ① — 메인 창 «1번 칸과 같은 CCTV» 이중 연결 제거 + 그 칸 영상 공유(미러) ══════════
     실폰 캡처(2026-12-21 16:11): 위 메인 창([서해안선] 노하1교)은 빈 어두운 화면인데 바로 아래
     1번 칸(서해안선·노하1교)은 실시간 영상이 나옴 → 같은 ITS 스트림을 두 곳에서 따로 연결해 멈춤.
       · mainItem() 과 같은 이름의 칸이 이미 붙어 있으면 메인은 새 연결을 열지 않고 그 칸의 살아 있는
         영상(프레임)을 <canvas id="cctv-mirror"> 로 공유 → 메인 창이 빈 화면으로 멈추지 않는다
       · 그 칸을 톡 누르면(rkCctvPlay 재호출 없음) 즉시 미러로 포커스 전환 · 순환에서도 빠지지 않는다 */
  function sameMainCell() {
    var main = mainItem(); if (!main) return -1;
    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      if (c && c.item && (c.item.name === main.name || (main.stream && c.item.stream === main.stream))) return i;
    }
    return -1;
  }
  function cellFrameReady(c) {
    if (!c || !c.item) return false;
    try {
      if (c.item.kind === 'img') return !!(c.imgOn && c.el && c.el.classList.contains('is-live'));
      return !!(c.v && c.v.readyState >= 2 && c.v.videoWidth > 0);
    } catch (e) { return false; }
  }
  function cellFrameSource(c) {
    if (!c || !c.item) return null;
    try {
      if (c.item.kind === 'img') {
        var im = c.el.querySelector('.rkc-rt-img');
        return (im && im.complete && im.naturalWidth > 0) ? im : null;
      }
      return (c.v && c.v.readyState >= 2 && c.v.videoWidth > 0) ? c.v : null;
    } catch (e) { return null; }
  }
  function mirrorCanvas(create) {
    var st = $('cctv-stage'); if (!st) return null;
    var cv = $('cctv-mirror');
    if (!cv && create) {
      cv = document.createElement('canvas');
      cv.id = 'cctv-mirror'; cv.className = 'cctv-mirror'; cv.setAttribute('aria-hidden', 'true');
      cv.hidden = true;
      try { st.appendChild(cv); } catch (e0) { return null; }
    }
    return cv;
  }
  function mirrorStop() {
    if (R.mirrorRaf) { try { if (window.cancelAnimationFrame) cancelAnimationFrame(R.mirrorRaf); else clearTimeout(R.mirrorRaf); } catch (e0) {} R.mirrorRaf = 0; }
    if (R.mirrorWait) { try { clearTimeout(R.mirrorWait); } catch (e1) {} R.mirrorWait = 0; }
    var cv = mirrorCanvas(false);
    if (cv) { cv.hidden = true; try { var cx = cv.getContext('2d'); if (cx) cx.clearRect(0, 0, cv.width, cv.height); } catch (e2) {} }
    var st = $('cctv-stage'); if (st) { try { st.classList.remove('rkc-mirrored'); st.removeAttribute('data-mirror'); } catch (e3) {} }
    try { window.__rkRoomMirror = { on: false, from: '', cell: -1, at: Date.now() }; } catch (e4) {}
  }
  function mirrorTick() {
    R.mirrorRaf = 0; R.mirrorWait = 0;
    if (!R.on) { mirrorStop(); return; }
    var k = sameMainCell(), c = k >= 0 ? R.cells[k] : null;
    if (k < 0) { mirrorStop(); return; }
    var src = cellFrameSource(c);
    var cv = mirrorCanvas(!!src), st = $('cctv-stage');
    if (!src || !cv || !st) {
      if (cv) cv.hidden = true;
      try { if (st) { st.classList.remove('rkc-mirrored'); st.removeAttribute('data-mirror'); } } catch (e0) {}
      try { window.__rkRoomMirror = { on: false, from: c && c.item ? c.item.name : '', cell: k, waiting: true, at: Date.now() }; } catch (e1) {}
      R.mirrorWait = setTimeout(mirrorTick, 300);
      return;
    }
    var sw = st.clientWidth || 0, sh = st.clientHeight || 0;
    if (sw < 4 || sh < 4) { R.mirrorWait = setTimeout(mirrorTick, 250); return; }
    if (cv.width !== sw || cv.height !== sh) { cv.width = sw; cv.height = sh; }
    var vw = src.videoWidth || src.naturalWidth || sw, vh = src.videoHeight || src.naturalHeight || sh;
    var sa = vw / vh, da = sw / sh, sx = 0, sy = 0, cwid = vw, chg = vh;
    if (sa > da) { cwid = vh * da; sx = (vw - cwid) / 2; } else { chg = vw / da; sy = (vh - chg) / 2; }
    try {
      var cx = cv.getContext('2d');
      cx.drawImage(src, sx, sy, cwid, chg, 0, 0, sw, sh);
      cv.hidden = false;
      st.classList.add('rkc-mirrored');
      st.setAttribute('data-mirror', '1');
      /* 미러가 살아 있으면 메인 자체 상태 문구(연결 중…/다시 연결 중…/어렵습니다)·빈 화면 카드는 숨긴다 */
      var stEl = $('cctv-state'); if (stEl && !stEl.hidden) { try { if (window.rkCctvState) window.rkCctvState(''); else stEl.hidden = true; } catch (e1) {} }
      var bl = $('cctv-blank'); if (bl && !bl.hidden) bl.hidden = true;
      /* v818b — 미러가 그려졌는데도 메인의 자체 스트림 실패로 만들어진 «실시간 영상이 지금은 어렵습니다»
         폴백 카드(.cctv-pane1-fallback, z3)가 캔버스(z1) 위를 덮어 타일은 LIVE인데 큰 창만 오류로 보였다(실폰 23:09 캡처).
         미러가 살아 있는 동안은 폴백 카드를 들어낸다 */
      try {
        var fbs = st.querySelectorAll('.cctv-pane1-fallback');
        for (var fbi = 0; fbi < fbs.length; fbi++) { if (fbs[fbi].parentNode) fbs[fbi].parentNode.removeChild(fbs[fbi]); }
        st.classList.remove('rk816r-fb-on');
      } catch (eFb) {}
      if (!window.__rkRoomMirror || !window.__rkRoomMirror.on || window.__rkRoomMirror.from !== c.item.name) {
        try { window.__rkRoomMirror = { on: true, from: c.item.name, cell: k, kind: c.item.kind || 'hls', at: Date.now(), w: sw, h: sh, srcW: vw, srcH: vh, frames: 1 }; } catch (e2) {}
      } else {
        try { window.__rkRoomMirror.frames++; window.__rkRoomMirror.at = Date.now(); } catch (e2b) {}
      }
    } catch (e3) {}
    R.mirrorRaf = (window.requestAnimationFrame || function (f) { return setTimeout(f, 150); })(mirrorTick);
  }
  function startMirror() {
    if (!R.on) return;
    if (R.mirrorRaf || R.mirrorWait) return;
    mirrorTick();
  }
  function mainStopOwn() {
    var C = cctv();
    try { if (C && C.hls) { C.hls.destroy(); C.hls = null; } } catch (e0) {}
    try { var v = $('cctv-video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } } catch (e1) {}
    try { if (C) C.still = 0; } catch (e2) {}
    try { var si = $('cctv-still'); if (si) { si.onload = null; si.onerror = null; si.style.display = 'none'; si.removeAttribute('src'); } } catch (e3) {}
  }
  /* m73327.rkCctvPlay 가 호출됐을 때: 방 칸에서 이미 실시간으로 붙어 있는 같은 CCTV 면
     새 연결을 열지 않고 그 칸의 영상과 공유(미러)한다 → true(공유함) / false(평소대로 새 연결) */
  window.rkRoomShareMain = function (name) {
    if (!R.on) return false;
    var k = -1, i;
    for (i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      if (c && c.item && c.item.name === name && (R.liveSet[i] || cellFrameReady(c))) { k = i; break; }
    }
    if (k < 0) return false;
    var it = R.cells[k].item, C = cctv();
    mainStopOwn();
    if (C) {
      C.sel = it;
      try { if (window.rkCctvName) window.rkCctvName(window.rkCctvLabel ? window.rkCctvLabel(it.name, it.distKm) : (it.name + (distTxt(it.distKm) ? ' · ' + distTxt(it.distKm) : ''))); } catch (e1) {}
    }
    try { if (window.rkCctvState) window.rkCctvState(''); } catch (e2) {}
    try { var bl = $('cctv-blank'); if (bl) bl.hidden = true; } catch (e3) {}
    try { var p = $('cctv-player'); if (p) p.hidden = false; } catch (e4) {}
    try { window.__rkRoomShare = { at: Date.now(), name: name, cell: k }; } catch (e5) {}
    R.sig = '';
    startMirror();
    return true;
  };

  /* ── ⑦ 영상 연결 ──────────────────────────────────────────────────────── */
  function playSafe(v) {
    try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  function withHls(cb) {
    if (window.Hls) { cb(); return; }
    try { if (typeof window.rkCctvHls === 'function') { window.rkCctvHls(cb); return; } } catch (e0) {}
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.async = true;
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }
  /* v900 — 검은 화면 방치 0: 유예(첫 프레임 9초 · video.error 2.5초)를 넘기면 «영상이 나오지 않아요 · 자동 재연결» + [↻ 다시 시도]
     같은 CCTV 를 6초마다 자동 재연결한다(예비 카메라로 몰래 바꾸지 않음) */
  function markDead(c, now) {
    if (!c) return false;
    if (!c.deadSince) c.deadSince = now;
    var err = !!(c.v && c.v.error);
    var grace = c.everAlive ? 9000 : (err ? 2500 : 9000);
    if ((now - c.deadSince) < grace) {
      if (c.st && c.st.hidden) { c.st.textContent = '영상 연결 중…'; c.st.hidden = false; }
      return false;
    }
    if (c.st) {
      var t = '영상이 나오지 않아요 · 자동 재연결';
      if (c.st.textContent !== t) c.st.textContent = t;
      if (c.st.hidden) c.st.hidden = false;
    }
    try { c.el.classList.add('rk900-dead'); c.el.classList.remove('is-live'); } catch (e0) {}
    if (c.re) c.re.hidden = false;
    if (!c.deadRetryAt) c.deadRetryAt = now;
    if ((now - c.deadRetryAt) >= 6000) {
      c.deadRetryAt = now; c.tries = 0; c.errN = 0;
      try { window.__rk900TileAuto = { k: R.cells.indexOf(c), at: now }; } catch (e1) {}
      cellBind(c);
    }
    return true;
  }
  function cellBind(c) {
    var v = c.v, it = c.item;
    var ix = R.cells.indexOf(c);
    if (ix >= 0) R.liveSet[ix] = 1;
    try { if (c.h) { c.h.destroy(); c.h = null; } } catch (e0) {}
    if (!v) return;
    try { v.pause(); } catch (e1) {}
    try { v.removeAttribute('src'); v.load(); } catch (e2) {}
    if (!it) {
      if (ix >= 0) delete R.liveSet[ix];
      if (c.st) { c.st.textContent = 'CCTV 없음'; c.st.hidden = false; }
      return;
    }
    if (c.st) { c.st.textContent = '영상 연결 중…'; c.st.hidden = false; }
    c.deadSince = 0; c.deadRetryAt = 0; c.bindAt = Date.now(); c.gAt = 0; c.gHits = 0;
    if (c.re) c.re.hidden = true;
    try { c.el.classList.remove('is-live'); c.el.classList.remove('is-wait'); c.el.classList.remove('rk900-dead'); } catch (eLv0) {}
    /* v815f — 정지영상(img) 소스: <img class="rkc-rt-img"> 로 즉시 표시 */
    var imEl = c.el.querySelector('.rkc-rt-img');
    if (it.kind === 'img') {
      if (!imEl) { imEl = document.createElement('img'); imEl.className = 'rkc-rt-img'; imEl.alt = ''; imEl.setAttribute('aria-hidden', 'true'); c.el.insertBefore(imEl, c.el.firstChild); }
      try { v.style.display = 'none'; } catch (eI0) {}
      try { imEl.style.display = 'block'; } catch (eI1) {}
      var imgTok = (c.imgTok = (c.imgTok || 0) + 1);
      if (c._prevT) { try { clearTimeout(c._prevT); } catch (eIpt) {} c._prevT = 0; }
      c._prevUrl = it.stream;
      imEl.onload = function () { if (c.imgTok !== imgTok) return; c.imgOn = 1; c.lastMove = Date.now(); c.tries = 0; c.errN = 0; R.healthy[it.name] = Date.now(); try { window.__rkRoomHealthy = R.healthy; } catch (eH0) {} if (c.st) c.st.hidden = true; try { c.el.classList.add('is-live'); c.el.classList.remove('is-wait'); } catch (eI2) {} };
      imEl.onerror = function () { if (c.imgTok !== imgTok) return; c.imgOn = 0; c.errN = (c.errN || 0) + 1;
        delete R.healthy[it.name];
        try { c.el.classList.remove('is-live'); } catch (eI3) {}
        if (c.st) { c.st.textContent = (c.errN >= 2) ? '예비 카메라 찾는 중…' : '다시 연결 중…'; c.st.hidden = false; }
        if (c.errN === 1) setTimeout(function () { if (R.on && c.item === it) cellBind(c); }, 2200);
        else { c.errN = 0; setTimeout(function () { if (R.on && c.item === it) swapCell(R.cells.indexOf(c), 'error'); }, 350); } };
      /* v815n — data:/blob: 스트림에는 ?t= 를 붙이지 않는다(로컬·검증용 스트림 보호) */
      imEl.src = /^(data|blob):/i.test(it.stream) ? it.stream : (it.stream + (it.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now());
      if (ix >= 0) R.liveSet[ix] = 1;
      return;
    } else {
      if (imEl) { try { imEl.style.display = 'none'; imEl.removeAttribute('src'); } catch (eI4) {} }
      c.imgOn = 0;
      try { v.style.display = ''; } catch (eI5) {}
    }
    if (!c.hook) {
      c.hook = 1;
      v.addEventListener('playing', function () {
        if (c.st) c.st.hidden = true;
        c.lastMove = Date.now(); c.tries = 0; c.errN = 0; c.deadSince = 0; c.deadRetryAt = 0; c.everAlive = 1;
        if (c.re) c.re.hidden = true;
        try { c.el.classList.remove('rk900-dead'); } catch (eLv1b) {}
        R.healthy[it.name] = Date.now(); try { window.__rkRoomHealthy = R.healthy; } catch (eH1) {}
        try { c.el.classList.add('is-live'); } catch (eLv1) {}
      });
      v.addEventListener('canplay', function () { if (c.st) c.st.hidden = true; c.deadSince = 0; R.healthy[it.name] = Date.now(); try { window.__rkRoomHealthy = R.healthy; } catch (eH2) {} });
      v.addEventListener('error', function () {
        var cur = c.item;
        c.errN = (c.errN || 0) + 1;
        c.lastMove = 0;
        if (!c.deadSince) c.deadSince = Date.now();
        try { c.el.classList.remove('is-live'); } catch (eLv2) {}
        if (c.st) { c.st.textContent = '영상이 나오지 않아요'; c.st.hidden = false; }
        /* v900 — 예비 카메라 자동 교체 대신 같은 칸에서 재연결(2.6초 1회 → tick 이 6초마다 자동 재연결) */
        if (c.errN === 1) setTimeout(function () { if (R.on && c.item === cur) { c.deadSince = 0; cellBind(c); } }, 2600);
      });
    }
    var src = it.stream;
    if (it.kind !== 'hls') {
      try {
        v.loop = true;
        v.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 't=' + Date.now();
        playSafe(v); c.lastMove = Date.now();
      } catch (e3) {}
      return;
    }
    if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
      try { v.src = src; playSafe(v); c.lastMove = Date.now(); } catch (e4) {}
      return;
    }
    withHls(function () {
      if (!R.on || c.item !== it) return;
      if (!window.Hls || !Hls.isSupported()) {
        try { v.src = src; playSafe(v); c.lastMove = Date.now(); } catch (e5) {}
        return;
      }
      try {
        var h = new Hls({
          enableWorker: true, lowLatencyMode: false,
          maxBufferLength: 16, backBufferLength: 12,
          liveSyncDurationCount: 5, liveMaxLatencyDurationCount: 16,
          manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 18000,
          manifestLoadingMaxRetry: 1, fragLoadingMaxRetry: 2
        });
        c.h = h;
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (!(d && d.fatal)) return;
          if (!c.deadSince) c.deadSince = Date.now();
          if (c.st) { c.st.textContent = '영상이 나오지 않아요'; c.st.hidden = false; }
          /* v900 — 같은 칸에서 1.8초 1회 재연결 → 후에는 tick 의 markDead 가 6초마다 자동 재연결 */
          if (c.tries < 1 && R.on) {
            c.tries++;
            setTimeout(function () { if (R.on && c.item === it) { c.deadSince = 0; cellBind(c); } }, 1800);
          }
        });
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { playSafe(v); } catch (e6) {} });
        h.attachMedia(v);
        h.loadSource(src);
        h.startLoad();
        playSafe(v);
        c.lastMove = Date.now();
      } catch (e7) {
        try { v.src = src; playSafe(v); } catch (e8) {}
      }
    });
  }

  /* ── ⑧ 메인 1화면으로 올리기 ──────────────────────────────────────────── */
  function promote(k, how) {
    if (!R.on) return false;
    var c = R.cells[k];
    if (!c || !c.item) { toast('아직 이 칸에 올릴 CCTV가 없습니다 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    var it = c.item, all = itemsAll(), at = -1, i;
    /* v815n ① — 이미 메인 창과 같은 CCTV(1번 칸 = 메인)면 새로 연결하지 않고 즉시 미러(공유)로 포커스 전환 */
    var main0 = mainItem();
    if (main0 && main0.name === it.name) {
      R.sig = '';
      startMirror();
      var p0 = $('cctv-player');
      if (p0) {
        p0.classList.add('rkc-big');
        p0.classList.add('rkc-glow');
        try { clearTimeout(R.glowT); } catch (e1m) {}
        R.glowT = setTimeout(function () { try { p0.classList.remove('rkc-glow'); } catch (e2m) {} }, 2200);
      }
      toast(shortName(it.name) + ' — 메인 창과 같은 CCTV라 새로 연결하지 않고 1번 칸 영상을 그대로 크게 보여 드려요.');
      setTimeout(function () { if (R.on) { R.sig = ''; paintRoom(true); } }, 520);
      return false;
    }
    for (i = 0; i < all.length; i++) { if (all[i] && all[i].name === it.name) { at = i; break; } }
    if (at < 0) {
      /* 20곳 목록 밖(넓혀 받은 카메라) — 이 카메라만 목록에 넣어 바로 재생 */
      var C = cctv();
      if (C) { C.items = [it].concat(C.items || []); at = 0; }
    }
    try {
      if (typeof window.rkCctvFocusSet === 'function') rkCctvFocusSet(0, true);
      if (typeof window.rkCctvPlay === 'function') window.rkCctvPlay(at);
    } catch (e0) {}
    var p = $('cctv-player');
    if (p) {
      p.classList.add('rkc-big');
      p.classList.add('rkc-glow');
      try { clearTimeout(R.glowT); } catch (e1) {}
      R.glowT = setTimeout(function () { try { p.classList.remove('rkc-glow'); } catch (e2) {} }, 2200);
    }
    toast((how === 'drag' ? '끌어 내렸습니다 — ' : '') + shortName(it.name) + '를 메인 1화면으로 올렸습니다.');
    try { var st = $('cctv-stage'); if (st && wide()) st.scrollIntoView({ block: 'center' }); } catch (e3) {}
    setTimeout(function () { if (R.on) { R.sig = ''; paintRoom(true); } }, 520);
    return false;
  }

  /* ── ⑨ 칸 조작 — 톡 / 끌어서 메인으로 ─────────────────────────────────── */
  function hitMain(x, y) {
    var st = $('cctv-stage');
    if (!st) return false;
    var r = st.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  function bindTiles(g) {
    if (g.__rkRoomBound) return;
    g.__rkRoomBound = 1;
    var clear = function (el) {
      if (!el) return;
      el.classList.remove('rkc-drag');
      el.style.transform = '';
      var st = $('cctv-stage');
      if (st) { st.classList.remove('rkc-drop-on'); st.classList.remove('rkc-drop-hot'); }
    };
    g.addEventListener('pointerdown', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('[data-rk900-re]')) return;   /* v900 — 칸 [↻ 다시 시도] 버튼은 메인 승격 제외 */
      var el = ev.target && ev.target.closest ? ev.target.closest('.rkc-rt') : null;
      if (!el) return;
      R.drag = { k: parseInt(el.getAttribute('data-k'), 10) || 0, el: el, x0: ev.clientX, y0: ev.clientY, id: ev.pointerId, active: 0, over: 0 };
      try { el.setPointerCapture(ev.pointerId); } catch (e0) {}
    });
    g.addEventListener('pointermove', function (ev) {
      var d = R.drag;
      if (!d || d.id !== ev.pointerId) return;
      var dx = ev.clientX - d.x0, dy = ev.clientY - d.y0;
      if (!d.active && Math.abs(dx) + Math.abs(dy) > 10) {
        d.active = 1;
        d.el.classList.add('rkc-drag');
        var s0 = $('cctv-stage');
        if (s0) s0.classList.add('rkc-drop-on');
      }
      if (!d.active) return;
      try { ev.preventDefault(); } catch (e1) {}
      d.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.86)';
      d.over = hitMain(ev.clientX, ev.clientY) ? 1 : 0;
      var s = $('cctv-stage');
      if (s) s.classList.toggle('rkc-drop-hot', !!d.over);
    }, { passive: false });
    g.addEventListener('pointerup', function (ev) {
      var d = R.drag;
      if (!d || d.id !== ev.pointerId) return;
      R.drag = null;
      clear(d.el);
      if (d.active) { if (d.over) promote(d.k, 'drag'); }
      else promote(d.k, 'tap');
    });
    g.addEventListener('pointercancel', function (ev) {
      var d = R.drag;
      if (!d || d.id !== ev.pointerId) return;
      R.drag = null;
      clear(d.el);
    });
    /* v900 — 칸 [↻ 다시 시도]: 같은 CCTV 로 즉시 재연결(100% 확장·메인 승격 아님) */
    g.addEventListener('click', function (ev) {
      var rb = ev.target && ev.target.closest ? ev.target.closest('[data-rk900-re]') : null;
      if (!rb) return;
      ev.preventDefault(); ev.stopPropagation();
      var tile = rb.closest('.rkc-rt'); if (!tile) return;
      var k = parseInt(tile.getAttribute('data-k'), 10) || 0;
      var c2 = R.cells[k]; if (!c2) return;
      c2.deadSince = 0; c2.deadRetryAt = 0; c2.tries = 0; c2.errN = 0; c2.everAlive = 0;
      if (c2.re) c2.re.hidden = true;
      try { c2.el.classList.remove('rk900-dead'); } catch (eR0) {}
      cellBind(c2);
      try { window.__rk900TileManual = { k: k, at: Date.now(), n: ((window.__rk900TileManual && window.__rk900TileManual.n) || 0) + 1 }; } catch (eR1) {}
    });
    g.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var el = ev.target && ev.target.closest ? ev.target.closest('.rkc-rt') : null;
      if (!el) return;
      ev.preventDefault();
      promote(parseInt(el.getAttribute('data-k'), 10) || 0, 'tap');
    });
    /* 스크롤해서 보이면 그때 연결 — v796: 칸을 실제로 관찰(observe)하고, 벽 안쪽 스크롤도 함께 */
    ensureIO();
    var g2 = $('cctv-room');
    if (g2 && !g2.__rkScroll796) {
      g2.__rkScroll796 = 1;
      g2.addEventListener('scroll', function () {
        if (!R.on) return;
        var now = Date.now();
        if (now - (R.scrollAt || 0) < 240) return;
        R.scrollAt = now;
        wake();
      }, { passive: true });
    }
  }

  /* ── ⑩ 모드 켜기/끄기 ────────────────────────────────────────────────── */
  function collapseDuo() {
    var C = cctv();
    try { if (typeof rkCctvStop2 === 'function') rkCctvStop2(); } catch (e0) {}
    if (C) C.duo = false;
    var s2 = $('cctv-slot2');
    if (s2) s2.hidden = true;
    var p = $('cctv-player');
    if (p) p.classList.remove('duo');
    try { if (typeof rkCctvDuoPaint === 'function') rkCctvDuoPaint(); } catch (e1) {}
  }
  function stopAll() {
    var mOn = !!(window.__rkRoomMirror && window.__rkRoomMirror.on);
    var mFrom = mOn ? window.__rkRoomMirror.from : '';
    var mIt = null;
    if (mOn) { for (var mi = 0; mi < R.cells.length; mi++) { if (R.cells[mi] && R.cells[mi].item && R.cells[mi].item.name === mFrom) { mIt = R.cells[mi].item; break; } } }
    mirrorStop();
    R.rotStep = 0; R.rotAt = 0;
    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      try { if (c.h) { c.h.destroy(); c.h = null; } } catch (e0) {}
      try { c.v.pause(); c.v.removeAttribute('src'); c.v.load(); } catch (e1) {}
      c.item = null; c.queued = 0; c.errN = 0;
      c.deadSince = 0; c.deadRetryAt = 0; c.everAlive = 0;
      if (c.st) c.st.hidden = true;
      if (c.re) c.re.hidden = true;
      try { c.el.classList.remove('rk900-dead'); } catch (eD2) {}
    }
    R.queue = []; R.busy = 0; R.sig = ''; R.liveSet = {};
    R.override = {}; R.failed = {}; R.healthy = {}; R.swaps = 0; R.mainAt = 0;
    try { window.__rkRoomHealthy = R.healthy; } catch (eHr0) {}
    /* v815n ① — 영상 공유(미러)를 닫으면 메인 창이 자기 스트림으로 다시 연결한다(빈 화면 0) */
    if (mOn && mFrom) {
      setTimeout(function () {
        try {
          var C = cctv(), all = itemsAll(), at = -1, j;
          for (j = 0; j < all.length; j++) if (all[j] && all[j].name === mFrom) { at = j; break; }
          if (at < 0 && mIt && C) { C.items = [mIt].concat(C.items || []); at = 0; }
          if (at >= 0 && typeof window.rkCctvPlay === 'function') window.rkCctvPlay(at);
        } catch (eRm) {}
      }, 80);
    }
  }
  function startTimer() { if (!R.timer) R.timer = setInterval(tick, 1400); }
  function stopTimer() { if (R.timer) { try { clearInterval(R.timer); } catch (e0) {} R.timer = 0; } }
  function tick() {
    if (!R.on) { stopTimer(); return; }
    var sh = $('cctv-sheet');
    if (!sh || sh.hidden) { setRoom(false, true); return; }
    var C = cctv();
    if (C && C.duo) collapseDuo();
    if (!R.built) ensureUI();
    hdFitAll();
    paintRoom(false);
    wake();
    /* v815n ① — 메인 창이 방 칸과 같은 CCTV 면 새 연결 없이 그 칸 영상을 공유(미러) / 아니면 정리 */
    if (sameMainCell() >= 0) startMirror();
    else if (window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting)) mirrorStop();
    /* 메인 1화면이 비어 있으면 가까운 CCTV를 한 번 올린다 */
    if (!mainItem() && itemsAll().length && !R.mainTried) {
      R.mainTried = 1;
      try { if (typeof window.rkCctvPlay === 'function') window.rkCctvPlay(0); } catch (eM) {}
    }
    var pl = $('cctv-player');
    var arch = !!(pl && pl.classList.contains('tab-arch'));
    if (arch !== R.mask) {
      R.mask = arch;
      for (var a = 0; a < R.cells.length; a++) {
        var ca = R.cells[a];
        if (!ca.item || !ca.v) continue;
        if (arch) { try { ca.v.pause(); } catch (eA) {} }
        else { try { playSafe(ca.v); } catch (eA2) {} }
      }
      return;
    }
    if (arch) return;
    var now = Date.now();
    for (var i = 0; i < R.cells.length; i++) {
      var c = R.cells[i];
      if (!c.item || !c.v) continue;
      if (c.item.kind === 'img' && c.imgOn) { c.lastMove = now; c.deadSince = 0; continue; }   /* v815f — 정지영상 칸은 이미지 로드됨 */
      if (Math.abs(c.v.currentTime - c.lastT) > 0.05) {
        c.lastT = c.v.currentTime; c.lastMove = now; c.tries = 0; c.deadSince = 0; c.deadRetryAt = 0; c.everAlive = 1;
        if (c.st && !c.st.hidden) c.st.hidden = true;
        try { if (c.el.classList.contains('rk900-dead')) { c.el.classList.remove('rk900-dead'); if (c.re) c.re.hidden = true; } } catch (eD0) {}
        /* v900 — 보라색 세로줄 글리치 프레임 가드(50번 rv50 과 같은 공통 감지 함수): 1.2초 간격 샘플 · 2회 연속이면 그 카메라를 건너뛰고 예비 카메라로 교체 */
        if (c.item.kind !== 'img' && typeof window.__rk900Glitch === 'function') {
          if (!c.gAt || (now - c.gAt) >= 1200) {
            c.gAt = now;
            var gf = null; try { gf = window.__rk900Glitch(c.v); } catch (eG0) {}
            if (gf && gf.glitch) {
              c.gHits = (c.gHits || 0) + 1;
              if (c.gHits >= 2) {
                c.gHits = 0;
                try { window.__rk900TileGlitch = { k: i, id: c.item.id || '', name: c.item.name || '', at: now, info: gf }; } catch (eG1) {}
                if (!swapCell(i, 'glitch')) { c.deadSince = now - 9000; markDead(c, now); }
                continue;
              }
            } else { c.gHits = 0; }
          }
        }
        continue;
      }
      if (!c.lastMove) { c.lastMove = now; continue; }
      /* v900 — 검은 화면 방치 0: 연결 칸이 유예(9초 · 오류 2.5초)를 넘겨 첫 프레임을 못 받거나 재생 중 멈추면
         «영상이 나오지 않아요 · 자동 재연결» + [↻ 다시 시도] · 6초마다 같은 CCTV 자동 재연결(예비 카메라 교체 없음) */
      if (!R.liveSet[i]) { c.deadSince = 0; continue; }
      if (!c.deadSince && (now - c.lastMove) > 9000) c.deadSince = now - 9000;
      if (c.deadSince) { markDead(c, now); continue; }
    }
    applyLive();
    /* 넓은 화면에서 많이 볼 때는 아직 모자란 목록을 한 번씩 더 받아 온다 */
    if (wide() && needMore(R.count) && (now - (R.lastFetch || 0)) > 60000) {
      R.lastFetch = now;
      fetchMore(R.count);
    }
  }
  function setRoom(on, silent) {
    on = (on !== false);
    ensureUI();
    R.on = on ? 1 : 0;
    try { localStorage.setItem(ROOM_KEY, R.on ? '1' : '0'); } catch (eL) {}
    try { if (R.on) localStorage.setItem(VIEW_KEY, '4'); } catch (eV) {}
    var p = $('cctv-player');
    if (p) {
      p.classList.toggle('room', !!R.on);
      if (!R.on) { p.classList.remove('rkc-big'); p.classList.remove('rkc-glow'); }
    }
    var g = $('cctv-room');
    if (g) g.hidden = !R.on;
    var b = $('cctv-room-on');
    if (b) {
      b.classList.toggle('on', !!R.on);
      b.setAttribute('aria-pressed', R.on ? 'true' : 'false');
      b.textContent = (wide() ? '상황실' : '4+1');
    }
    if (!R.on) {
      stopAll(); stopTimer(); paintBar();
      hdFitAll(true);
      if (!silent) toast('1창만 보기·2창 동시 보기로 돌아갔습니다.');
      return false;
    }
    collapseDuo();
    try {
      if (typeof rkCctvFocusSet === 'function') rkCctvFocusSet(0, true);
      var mm = mainItem();
      if ((!mm || !mm.stream) && itemsAll().length && typeof window.rkCctvPlay === 'function') window.rkCctvPlay(0);
    } catch (eM0) {}
    R.count = defaultCount();
    if (!wide()) R.count = (R.mobWant && R.mobWant > 4) ? R.mobWant : 4;
    if (R.forced) R.count = R.forced;   /* v818 — 음성 “상황실 50칸” 등 */
    R.mainAt = Date.now();   /* v815h ③ — 메인 1화면 먼저(방 칸 라이브 승격은 700ms 뒤부터 순차) */
    buildGrid(R.count);
    R.sig = '';
    paintRoom(true);
    if (wide() && needMore(R.count)) fetchMore(R.count);
    startTimer();
    paintBar();
    if (sameMainCell() >= 0) startMirror();
    setTimeout(function () { hdFitAll(true); }, 280);
    if (!silent) {
      toast(wide()
        ? '상황실 모니터 — 위 칸을 누르면 메인 1화면에서 크게 재생합니다. 칸 수는 [2·4·8·10·20·30·40·50·100]에서 고르세요.'
        : '4분할 — 위 칸을 톡 누르거나 메인 창으로 끌어 내리면 그 CCTV가 메인 1화면으로 올라옵니다.');
    }
    return false;
  }
  function rkRoomSet(on) {
    ensureUI();
    if (on === undefined) on = !R.on;
    return setRoom(on);
  }
  /* v814 — [＋ 화면 추가] (CCTV 1줄 도구 바): 모바일 4→6칸(+2·최대 6) · 와이드 상황실은 다음 칸 수 단계로
     v816a — 모바일도 6칸 이후 [＋ 화면 추가] 한 번에 +1칸(7·8·…·12) 실제 추가 · 16:9 비율 유지(CSS rk-v816a.css) */
  function rkRoomAdd() {
    ensureUI();
    if (!R.on) { setRoom(true, true); }
    if (!wide()) {
      var cur = R.cells.length || ($('cctv-room') ? $('cctv-room').querySelectorAll('.rkc-rt').length : 4);
      var MOB_MAX = 12;
      if (cur >= MOB_MAX) { toast('화면은 최대 ' + MOB_MAX + '칸까지 추가할 수 있어요.'); return false; }
      var next = cur < 6 ? 6 : cur + 1;
      R.count = next;
      R.mobWant = next;
      buildGrid(next);
      R.sig = '';
      paintRoom(true);
      startTimer();
      var note = $('cctv-room-note');
      if (note) note.textContent = noteText();
      var g816 = $('cctv-room');
      if (g816) { try { g816.scrollTop = g816.scrollHeight; } catch (eScr) {} }
      /* 새로 붙은 칸은 잠깐 반짝 강조 — 어디에 추가됐는지 한눈에 */
      try {
        var cels816 = g816 ? g816.querySelectorAll('.rkc-rt') : [];
        for (var ci = cur; ci < cels816.length; ci++) {
          (function (el) {
            if (!el) return;
            el.classList.remove('rk816-new'); void el.offsetWidth; el.classList.add('rk816-new');
            setTimeout(function () { try { el.classList.remove('rk816-new'); } catch (e0) {} }, 1700);
          })(cels816[ci]);
        }
      } catch (eNw) {}
      toast(next === 6 ? '화면을 6칸(2×3)으로 늘렸어요 — 칸을 톡 누르면 100% 크게 봅니다.'
        : ('CCTV 칸을 ' + next + '칸으로 늘렸어요 — 새 칸은 아래로 스크롤해 볼 수 있어요.'));
      try { window.__rkRoom814add = { n: next, at: Date.now(), prev: cur }; } catch (eA0) {}
      return true;
    }
    var idx = COUNTS.indexOf(R.count);
    var next = COUNTS[Math.min(COUNTS.length - 1, (idx < 0 ? 0 : idx) + 1)];
    if (next === R.count) { toast('이미 최대 칸 수입니다.'); return false; }
    try { window.__rkRoom814add = { n: next, at: Date.now() }; } catch (eA1) {}
    return setCount(next);
  }

  /* ── ⑪ 확정 구조 — 창을 열면 ① 4분할 → ② 메인 1화면 → ③ 지도 ────────────── */
  function viewPref() { try { return localStorage.getItem(VIEW_KEY) || '4'; } catch (e) { return '4'; } }
  function watchSheet() {
    var sh = $('cctv-sheet');
    if (!sh || sh.__rkRoomWatch) return;
    sh.__rkRoomWatch = 1;
    try {
      new MutationObserver(function () {
        if (sh.hidden) return;
        setTimeout(function () {
          if (R.on) return;
          if (viewPref() === '4') setRoom(true, true);
          else if (viewPref() === '1') { try { if (typeof rkCctvDuoSet === 'function') rkCctvDuoSet(false, true); } catch (e0) {} }
        }, 600);
        setTimeout(function () { ensureUI(); hdFitAll(true); }, 1400);
      }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e1) {}
  }

  /* ── ⑫ 바깥으로 ──────────────────────────────────────────────────────── */
  try {
    window.rkRoomSet = rkRoomSet;
    window.rkRoomCount = function (n) { return setCount(n); };
    window.rkRoomAdd = rkRoomAdd;
    window.rkRoomWall = rkRoomWall;   /* v818 — 음성 상황실 모니터 월 */
    window.rkRoomPage = function (d) { return goPage((R.page || 0) + (parseInt(d, 10) || 0)); };
    window.rkRoomPageGo = function (p) { return goPage((parseInt(p, 10) || 1) - 1); };
    window.rkRoomPageState = function () { return pageState(); };
    /* 사고 CCTV 칸을 레이저로 딱 조준한 뒤(1.2초) 메인 1화면으로 올린다 */
    window.rkRoomHighlight = function (name, opts) {
      opts = opts || {};
      var at = -1, i;
      for (i = 0; i < R.cells.length; i++) {
        var c = R.cells[i];
        if (c && c.item && c.item.name === name) { at = i; break; }
      }
      if (at < 0) {
        /* 아직 칸에 없으면 목록에서 찾아 그 칸에 먼저 붙인다 */
        var all = pool();
        for (i = 0; i < all.length; i++) {
          if (all[i] && all[i].name === name) {
            if (R.cells[0]) { R.cells[0].item = all[i]; cellPaint(R.cells[0], 0); cellBind(R.cells[0]); at = 0; }
            break;
          }
        }
      }
      if (at < 0) return false;
      var cell = R.cells[at];
      if (!cell) return false;
      try {
        cell.el.classList.add('rkc-hit');
        if (wide() && cell.el.scrollIntoView) cell.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        setTimeout(function () { try { cell.el.classList.remove('rkc-hit'); } catch (e0) {} }, 3400);
      } catch (e1) {}
      if (opts.promote !== false) {
        setTimeout(function () {
          try {
            promote(at, 'laser');
            var st = $('cctv-stage');
            if (st) { st.classList.add('rkc-lock-on'); setTimeout(function () { try { st.classList.remove('rkc-lock-on'); } catch (e2) {} }, 1900); }
          } catch (e3) {}
        }, opts.delay != null ? opts.delay : 1250);
      }
      return true;
    };
    window.rkRoomState = function () {
      var s1 = $('cctv-stage'), s2 = $('cctv-stage2');
      return {
        on: R.on, count: R.cells.length, cols: R.cols, wide: wide(),
        want: R.count, wall: (R.cells.length >= 20),
        alerts: R.alertN, alertMap: (function () {
          var o = {};
          for (var k in R.alerts) { if (R.alerts[k]) o[k] = { s: R.alerts[k].s, ic: !!R.alerts[k].ic, t: R.alerts[k].t }; }
          return o;
        })(),
        big: !!($('cctv-player') && $('cctv-player').classList.contains('rkc-big')),
        roomClass: !!($('cctv-player') && $('cctv-player').classList.contains('room')),
        pool: pool().length, busy: R.busy, queue: R.queue.length,
        cells: R.cells.map(function (c) { return c.item ? c.item.name : null; }),
        states: R.cells.map(function (c) {
          return { t: c.st ? c.st.textContent : '', hidden: c.st ? !!c.st.hidden : null, w: c.v ? c.v.videoWidth : 0, ct: c.v ? +c.v.currentTime.toFixed(1) : 0, img: c.imgOn ? 1 : 0 };
        }),
        inset1: s1 ? s1.style.getPropertyValue('--rkc-hd-r') : '',
        inset2: s2 ? s2.style.getPropertyValue('--rkc-hd-r') : ''
      };
    };
    window.rkRoomRefresh = function () { R.sig = ''; paintRoom(true); return true; };
    try { window.__rkRoomHealthy = R.healthy; } catch (eHx) {}
    window.__rkRoom815h = function () {
      return { liveCap: liveCap(), live: liveN(), queue: R.queue.length, busy: R.busy, healthy: Object.keys(R.healthy || {}), failed: Object.keys(R.failed || {}), swaps: R.swaps || 0, mainAt: R.mainAt || 0 };
    };
    window.__rkRoom815n = function () {
      var lk = [], qk = []; for (var kk in R.liveSet) { if (R.liveSet[kk]) lk.push(Number(kk)); }
      for (var qq = 0; qq < R.queue.length; qq++) qk.push(R.queue[qq]);
      return { rotStep: R.rotStep || 0, rotAt: R.rotAt || 0, rotMs: ROT_MS, liveCap: liveCap(), live: liveN(), liveKeys: lk, queue: qk,
        busy: R.busy, mirror: window.__rkRoomMirror || null, share: window.__rkRoomShare || null, waitTxt: WAIT_TXT,
        sameMainCell: sameMainCell(), main: (mainItem() && mainItem().name) || '' };
    };
    /* v796 — 돌발 목록을 직접 넣어 칸 강조를 바로 확인·시험할 수 있게 */
    window.rkRoomAlertPush = function (list) {
      R.inc = Array.isArray(list) ? list : [];
      R.alertSig = ''; R.alertAt = 0;
      try { paintRoom(true); } catch (e0) {}
      return true;
    };
    window.rkRoomAlertDemo = function () {
      var it = { id: 'demo796', kind: 'accident', title: '추돌 사고 · 2차로 통제', road: '서해안선 목감IC 부근', lat: 37.3967, lng: 126.871, at: Date.now() };
      return window.rkRoomAlertPush([it]);
    };
    window.rkRoomCols = colsFor;
    /* v775 — 새 좌표의 CCTV 목록으로 갈아탈 때: 예전 목록(pool)·메인 시도 흔적을 지우고 다시 채운다 */
    window.rkRoomReset = function () {
      R.pool = null; R.mainTried = 0; R.sig = ''; R.rotStep = 0; R.rotAt = 0;
      mirrorStop();
      if (!R.on) return true;
      paintRoom(true);
      try { if (typeof window.rkCctvPlay === 'function') window.rkCctvPlay(0); } catch (eR0) {}
      return true;
    };
  } catch (eX) {}

  function boot() {
    ensureUI();
    watchSheet();
    if (!R.bootTimer) {
      R.bootTimer = setInterval(function () {
        if (!R.built) { ensureUI(); return; }
        var sh = $('cctv-sheet');
        if (sh && !sh.hidden) hdFitAll();
        if (R.built) { try { clearInterval(R.bootTimer); } catch (e0) {} R.bootTimer = 0; }
      }, 900);
    }
    try {
      window.addEventListener('resize', function () { hdFitAll(true); if (R.on) { buildGrid(R.count = wide() ? Math.max(4, R.count) : (R.count === 6 ? 6 : 4)); R.sig = ''; paintRoom(true); } });
      window.addEventListener('orientationchange', function () { setTimeout(function () { hdFitAll(true); }, 320); });
    } catch (eR) {}
  }
  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (eB) {}
  } else { boot(); }
})();
