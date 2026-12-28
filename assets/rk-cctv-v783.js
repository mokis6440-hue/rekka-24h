/* ══════════════════════════════════════════════════════════════════════════
   v782 — 01 고속도로 CCTV «1줄 헤더 + 색상탭 + 2-1/2-2 가로 넘김 + 상황실 4+1»
   사장님 확정(2026-12-17)
     ① 맨 위 «1줄» — [도로 CCTV] [모니터] [2-1 목록] [2-2 설명서] [✕]
        (예전: 제목 줄 + [모니터|목록·안내] 탭 줄 = 2줄 → 1줄)
     ② 페이지를 셋으로 — 1 모니터 / 2-1 목록 / 2-2 설명서 · 좌우로 밀어 넘김
     ③ 1페이지 맨 아래 «불편사항·개선사항 피드백» 줄은 2-2 설명서로 (1페이지를 더 넓게)
     ④ 2-1·2-2 에서 «안내 펼치기» 칩이 «레키가 읽어드려요» 줄을 덮던 겹침 제거
     ⑤ 상황실(4+1) — 상단 메인 1 + 하단 4채널 · 칸을 톡 하면 메인에 «15초» 일시 전면노출
        (메인 테두리에만 형광 불빛 점멸 · [고정/해제] · 15초 뒤 원래 화면으로)
     ⑥ 메인 모니터 [전체화면]·[톡톡]·[회전] 실기기에서 안 되던 문제 수정
        — tv-full-v625 가 남의 전체화면을 즉시 걷어내 CCTV 창의 네이티브 전체화면이
          곧바로 취소되고(rk-fs 클래스가 지워짐), 게다가
          body #cctv-sheet #cctv-player{position:relative} 가 .rk-fs 의 fixed 를 눌러
          화면이 커지지 않던 것 → 앱 안 «CSS 전체화면»으로 확실히 크게
     ⑦ 국가교통정보센터 영상 목록 한도(950/950)로 목록이 비어도 «최근 목록»은 그대로 보이고
        영상만 한도 안내 (목록 자체는 정상 노출)
   기존 rkCctv* 기능은 건드리지 않고 화면만 다시 묶는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctv783) return;
  window.__rkCctv783 = 1;

  var PAGE_KEY = 'rk-cctv-page782';
  var LIST_KEY = 'rk-cctv-list782';
  var S = {
    page: 1, built: 0, busy: 0, ro: 0, swipe: null, painted: 0,
    hop: 0, hopAt: 0, stuckAt: 0, quota: null, noteAt: 0, orderAt: 0,
    spot: { on: 0, pinned: 0, left: 0, tid: 0, back: null, bar: null, btn: null, tx: null },
    preMain: null, tapX: 0, tapY: 0
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
  function qa(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function toast(m) { try { if (typeof setToast === 'function') setToast(m); } catch (e) {} }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cctv() { try { return window.rkCctv || null; } catch (e) { return null; } }
  function roomOn() { try { return !!(window.rkRoomState && rkRoomState().on); } catch (e) { return false; } }

  var TABS = [
    { p: 1, cls: 't1', lb: '모니터', ico: 'i-eye' },
    { p: 2, cls: 't2', lb: '2-1 목록', ico: 'i-folder' },
    { p: 3, cls: 't3', lb: '2-2 설명서', ico: 'i-clipboard' }
  ];

  /* ── ① 맨 위 1줄 헤더 ───────────────────────────────────────────────────── */
  function ensureBar(card) {
    var bar = $('cctv-hd782');
    if (bar) return bar;
    if (!card) return null;
    bar = document.createElement('div');
    bar.className = 'rk782-hd';
    bar.id = 'cctv-hd782';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '24시간 도로 CCTV — 모니터 / 2-1 목록 / 2-2 설명서');
    var tt = '<b class="rk782-tt"><svg class="rk-ico" width="14" height="14" aria-hidden="true" focusable="false" style="color:#dc2626"><use href="#i-cctv"/></svg><i>도로 CCTV</i></b>';
    var tb = TABS.map(function (t) {
      return '<button type="button" class="rk782-tb ' + t.cls + (t.p === 1 ? ' on' : '') + '" id="cctv-tb782-' + t.p + '"'
        + ' role="tab" aria-selected="' + (t.p === 1 ? 'true' : 'false') + '" data-p="' + t.p + '"'
        + ' aria-controls="cctv-pane' + t.p + '" aria-label="' + t.lb + ' 페이지">'
        + '<svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#' + t.ico + '"/></svg><span>' + t.lb + '</span></button>';
    }).join('');
    bar.innerHTML = tt + tb + '<span class="rk782-pg" aria-hidden="true" id="cctv-pg782"><i class="on"></i><i></i><i></i></span>';
    var head = q('.rg-head', card);
    if (head && head.parentNode === card) card.insertBefore(bar, head);
    else card.insertBefore(bar, card.firstChild);
    /* 원래 [✕] 닫기 단추를 그대로 이 줄로 옮긴다 (동작·aria 그대로) */
    var x = head ? q('.rg-x', head) : null;
    if (x) { try { bar.appendChild(x); } catch (eX) {} }
    else {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rg-x rk782-x';
      b.setAttribute('aria-label', '주변 도로 CCTV 창 닫기');
      b.innerHTML = '<svg class="rk-ico" width="15" height="15" aria-hidden="true" focusable="false"><use href="#i-x"/></svg>';
      b.onclick = function () { try { rkCctvClose(); } catch (e) {} return false; };
      bar.appendChild(b);
    }
    if (x) { x.classList.add('rk782-x'); try { x.onclick = function () { try { rkCctvClose(); } catch (e) {} return false; }; } catch (eXo) {} }
    bar.addEventListener('click', function (ev) {
      var b2 = ev.target && ev.target.closest ? ev.target.closest('.rk782-tb') : null;
      if (!b2) return;
      if (ev.preventDefault) ev.preventDefault();
      setPage(parseInt(b2.getAttribute('data-p'), 10) || 1);
    });
    /* 예전 2페이지 탭·머리줄은 감춘다 */
    var old = $('cctv-pager');
    if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (eO) {} }
    return bar;
  }

  /* ── ② 페이지 셋 ───────────────────────────────────────────────────────── */
  function ensurePanes(card) {
    var panes = $('cctv-panes');
    if (!panes) {
      if (!card) return null;
      panes = document.createElement('div');
      panes.className = 'cctv-panes';
      panes.id = 'cctv-panes';
      card.appendChild(panes);
    }
    if (!$('cctv-pane1')) {
      var p1 = document.createElement('div');
      p1.className = 'cctv-pane on';
      p1.id = 'cctv-pane1';
      p1.setAttribute('role', 'tabpanel');
      p1.setAttribute('aria-label', '모니터 — 실시간 영상 · 4분할 · 지도');
      panes.appendChild(p1);
    }
    if (!$('cctv-pane2')) {
      var p2 = document.createElement('div');
      p2.className = 'cctv-pane';
      p2.id = 'cctv-pane2';
      p2.setAttribute('role', 'tabpanel');
      p2.setAttribute('aria-label', '2-1 목록 — 관심 CCTV · 가까운 도로 CCTV · 지도 링크');
      panes.appendChild(p2);
    }
    if (!$('cctv-pane3')) {
      var p3 = document.createElement('div');
      p3.className = 'cctv-pane';
      p3.id = 'cctv-pane3';
      p3.setAttribute('role', 'tabpanel');
      p3.setAttribute('aria-label', '2-2 설명서 — 녹화 설정 · 상세 사용 안내');
      p3.innerHTML = '<div class="cctv-p3head">'
        + '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-clipboard"/></svg>'
        + '<b>2-2 설명서</b><span>녹화 설정 · 상세 사용 안내 — 왼쪽으로 밀면 목록으로 돌아갑니다</span></div>';
      panes.appendChild(p3);
    }
    var p2e = $('cctv-pane2');
    if (p2e && !q('.cctv-p2head', p2e)) {
      var h2 = document.createElement('div');
      h2.className = 'cctv-p2head';
      h2.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-cctv"/></svg>'
        + '<b>2-1 목록</b><span>관심 CCTV · 가까운 도로 CCTV — 오른쪽으로 밀면 설명서</span>';
      p2e.insertBefore(h2, p2e.firstChild);
    }
    return panes;
  }

  function into(host, el) {
    if (!el || !host) return 0;
    if (el.parentNode === host) return 0;
    try { host.appendChild(el); return 1; } catch (e) { return 0; }
  }

  /* 순서 매기기 — 같은 순위끼리는 지금 순서를 지킨다 */
  function rankOf(host, el) {
    var id = el.id || '', cls = String(el.className || '');
    var tx = '';
    try { tx = String(el.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e0) {}
    if (host === 'p1') {
      if (cls.indexOf('cctv-search') >= 0) return 1;
      if (id === 'cctv-vhint') return 2;
      if (id === 'cctv-player') return 3;
      if (id === 'cctv-mapbox') return 4;
      return 99;
    }
    if (host === 'p2') {
      if (cls.indexOf('cctv-p2head') >= 0) return 0;
      if (cls.indexOf('cctv-now') >= 0) return 1;
      if (cls.indexOf('cctv-favhead') >= 0) return 2;
      if (cls.indexOf('cctv-favacts') >= 0) return 3;
      if (id === 'cctv-chips') return 4;
      if (cls.indexOf('rk-subfold') >= 0 || cls.indexOf('rk-foldguide') >= 0) return 5;
      if (cls.indexOf('cctv-listhead') >= 0) return 6;
      if (id === 'cctv-list') return 7;
      if (cls.indexOf('cctv-acts') >= 0) return 8;
      if (id === 'cctv-copy') return 9;
      return 60;
    }
    /* p3 = 2-2 설명서 */
    if (cls.indexOf('cctv-p3head') >= 0) return 0;
    if (cls.indexOf('rk-read-bar') >= 0) return 1;
    if ((cls.indexOf('rktog-chip') >= 0 || id === 'cctv-recbox-open') && /녹화/.test(tx)) return 3;
    if (cls.indexOf('rktog-chip') >= 0 && /안내/.test(tx)) return 2;
    if (cls.indexOf('rk-foldguide') >= 0) return 4;
    if (id === 'cctv-recbox' || cls.indexOf('rk-recfold') >= 0) return 5;
    if (id === 'cctv-sched' || id === 'cctv-long') return 6;
    if (cls.indexOf('cctv-note') >= 0) return 7;
    if (cls.indexOf('rk-tipfold') >= 0 || cls.indexOf('cctv-tip') >= 0) return 8;
    if (cls.indexOf('rk-freejoin') >= 0) return 9;
    /* v783f — 피드백 줄은 설명서의 «맨 끝»(붙박이 바). 뒤에 오는 접이 상자보다 뒤여야
       스크롤을 끝까지 내렸을 때도 화면 하단에 그대로 붙어 있다. */
    if (cls.indexOf('sheet-fb') >= 0) return 90;
    if (cls.indexOf('rktog-chip') >= 0) return 11;
    if (cls.indexOf('rk-subfold') >= 0) return 30;
    return 20;
  }
  function orderKids(host, key) {
    var kids = qa(':scope > *', host);
    if (kids.length < 2) return 0;
    var wrapped = kids.map(function (el, i) { return { el: el, r: rankOf(key, el), i: i }; });
    wrapped.sort(function (a, b) { return (a.r - b.r) || (a.i - b.i); });
    var same = true;
    for (var k = 0; k < wrapped.length; k++) { if (kids[k] !== wrapped[k].el) { same = false; break; } }
    if (same) return 0;
    var moved = 0;
    for (var j = 0; j < wrapped.length; j++) {
      try { host.appendChild(wrapped[j].el); moved++; } catch (eM) {}
    }
    return moved;
  }

  try { window.rkCctvArrange782 = function (card) { return arrange(card || q('#cctv-sheet .rg-card.cctv-card')); }; } catch (eArrEx) {}
  function arrange(card) {
    var p1 = $('cctv-pane1'), p2 = $('cctv-pane2'), p3 = $('cctv-pane3');
    if (!p1 || !p2 || !p3) return 0;
    var player = $('cctv-player');
    if (!player) return 0;
    var moved = 0;
    var search = q('.cctv-search', card), vhint = $('cctv-vhint'), mapbox = $('cctv-mapbox');

    /* 1페이지 = 검색줄 · 영상 · 지도 (순수 모니터) */
    [search, vhint, player, mapbox].forEach(function (el) { moved += into(p1, el); });

    /* 2-1 목록 = 주소 · 관심 CCTV · 가까운 목록 · 지도 링크 · 주소 복사 */
    var now = q('.cctv-now', card), favhead = q('.cctv-favhead', card),
        chips = $('cctv-chips'), favacts = q('.cctv-favacts', card),
        listhead = q('.cctv-listhead', card), list = $('cctv-list'),
        acts = q('.cctv-acts', card), copyb = $('cctv-copy');
    /* v860w — rk860h 상단 탭(4구분·보조줄) 안으로 옮겨진 관심·상황실(.cctv-favacts)은 2-1 목록으로 되돌리지 않는다(무한 이동·깜빡임 제거) */
    var favInTabs = !!(favacts && favacts.closest && favacts.closest('#cctv-tabs'));
    [now, favhead, favInTabs ? null : favacts, chips, listhead, list, acts, copyb].forEach(function (el) { moved += into(p2, el); });

    /* 2-2 설명서 = 읽어 주기 · 안내 펼치기 · 녹화 설정 · 상세 안내 · 피드백 */
    var read = qa('.rk-read-bar', card)[0] || null,
        recbox = $('cctv-recbox'), sched = $('cctv-sched'), longb = $('cctv-long'),
        tipwrap = q('.rk-tipfold', card),
        fj = $('cctv-freejoin'), fb = $('rk-fb-cctv'), note = q('.cctv-note', card),
        recopen = $('cctv-recbox-open'), foldg = q('.rk-foldguide', card);
    var p3list = [read, foldg, recopen, recbox, tipwrap, fj, note, fb];
    /* 접이 상자가 아직 없으면 안의 것들을 그대로 올린다 (상자가 있으면 상째로) */
    if (!recbox) p3list.push(sched, longb);
    p3list.forEach(function (el) { moved += into(p3, el); });
    qa('.rktog-chip', card).forEach(function (el) { moved += into(p3, el); });
    if (!tipwrap) qa('.cctv-tip', card).forEach(function (el) { moved += into(p3, el); });
    /* «안내» 칩(숨긴 소개 문구용)은 이 화면에서 쓰지 않는다 */
    qa('.rktog-chip', card).forEach(function (el) {
      var t = '';
      try { t = String(el.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) {}
      if (t.indexOf('안내') === 0 && t.indexOf('상세') < 0) { try { el.classList.add('rk782-off'); } catch (eH) {} }
    });

    /* 카드에 남은 딴 것도 2-2 로 (머리줄·탭·페이지 상자·손잡이는 그대로) */
    qa(':scope > *', card).forEach(function (el) {
      if (!el || el.nodeType !== 1) return;
      if (el.id === 'cctv-hd782' || el.id === 'cctv-panes' || el.id === 'cctv-pager') return;
      if (el.classList.contains('rg-head') || el.classList.contains('rg-grip')) return;
      if (p1.contains(el) || p2.contains(el) || p3.contains(el)) return;
      moved += into(p3, el);
    });
    /* 1페이지에 딴 것이 끼어들면 2-2 로 */
    qa(':scope > *', p1).forEach(function (el) {
      if (!el || el.nodeType !== 1) return;
      /* v790 — 폰에서 꺼내 온 카드의 «작업대» 는 1페이지 그대로 둔다(2-2 로 밀면 안 된다) */
      if (el.classList.contains('rk3-dock') || el.id === 'rk3-dock-cctv') return;
      /* v812 — 1번 창 영상 폴백(.cctv-pane1-fallback)은 2-2 설명서로 옮기지 않는다(설명서 까맣게 덮힘 버그) */
      if (el.classList.contains('cctv-pane1-fallback')) return;
      if (el.id === 'cctv-player' || el.id === 'cctv-mapbox' || el.classList.contains('cctv-search') || el.id === 'cctv-vhint') return;
      if (player && el.contains(player)) return;
      moved += into(p3, el);
    });
    moved += orderKids(p1, 'p1');
    moved += orderKids(p2, 'p2');
    moved += orderKids(p3, 'p3');
    /* 빈 접기 상자는 감춘다 */
    var fold = $('cctv-topfold');
    if (fold && !fold.querySelector('.cctv-search, .cctv-now, .cctv-chips, .cctv-favhead')) {
      try { fold.hidden = true; fold.style.display = 'none'; } catch (e) {}
    }
    return moved;
  }

  /* ── ③ 페이지 넘기기 ───────────────────────────────────────────────────── */
  function paint() {
    var panes = $('cctv-panes');
    if (!panes) return;
    var n = S.page;
    try { document.body.classList.toggle('cctv-p2', n !== 1); } catch (e0) {}
    /* v812 — 모니터(1)가 아닌 페이지에서는 1번 창 에러 토스트·폴백을 보이지 않게(설명서/목록 깔끔) */
    try {
      var stx = $('cctv-state'); if (stx && stx.parentNode) stx.parentNode.classList.toggle('rk812-offpage', n !== 1);
      var stx2 = $('cctv-state2'); if (stx2 && stx2.parentNode) stx2.parentNode.classList.toggle('rk812-offpage', n !== 1);
    } catch (eOff) {}
    [1, 2, 3].forEach(function (i) {
      var pane = $('cctv-pane' + i);
      if (pane) pane.classList.toggle('on', i === n);
      var tb = $('cctv-tb782-' + i);
      if (tb) { tb.classList.toggle('on', i === n); tb.setAttribute('aria-selected', i === n ? 'true' : 'false'); }
      var d = q('#cctv-pg782 i:nth-child(' + i + ')');
      if (d) d.classList.toggle('on', i === n);
    });
    try { localStorage.setItem(PAGE_KEY, String(n)); } catch (e1) {}
    /* v783g — «페이지가 실제로 바뀔 때만» 그 페이지를 맨 위로. 예전에는 다시 그릴 때마다(paint)
       scrollTop=0 으로 되돌려, 설명서(2-2)를 읽으려고 밀어도 몇 초마다 처음으로 튀었다. */
    if (n !== S.painted) {
      if (n !== 1) { var pn = $('cctv-pane' + n); if (pn) { try { pn.scrollTop = 0; } catch (e2) {} } }
      S.painted = n;
    }
    setTimeout(fitPage1, 120);
    setTimeout(function () {
      try { if (rkCmap && rkCmap.map) { rkCmap.map.invalidateSize(); rkCmapPaint(); } } catch (e3) {}
    }, 90);
  }
  function setPage(n, silent) {
    S.page = (n === 2) ? 2 : (n === 3 ? 3 : 1);
    paint();
    if (!silent) {
      try {
        toast(S.page === 1 ? '모니터 — 실시간 영상·4분할·지도입니다. 오른쪽으로 밀면 목록이 나옵니다.'
          : S.page === 2 ? '2-1 목록 — 관심 CCTV와 가까운 도로 CCTV 목록입니다.'
          : '2-2 설명서 — 녹화 설정과 상세 사용 안내입니다.');
      } catch (e) {}
    }
    return false;
  }

  /* ── ④ 손가락으로 넘기기 ───────────────────────────────────────────────── */
  function bindSwipe(panes) {
    if (!panes || panes.__rkSw782) return;
    panes.__rkSw782 = 1;
    var t0 = 0, x0 = 0, y0 = 0, dx = 0, dy = 0, lock = 0, skip = 0;
    function noSwipe(t) {
      try {
        if (!t || !t.closest) return false;
        /* v824 (#166130) — «지도 영역만» 스와이프 제외(실폰에서 지도·4+1 무대가 화면 대부분을 덮어 스와이프가 안 되던 것 보정).
           나머지 화면(4+1 모니터 무대·칩·목록·설명서) 어디서 밀어도 모니터 ↔ 2-1 목록 ↔ 2-2 설명서 3탭 전환 */
        if (t.closest('#cctv-map, .leaflet-container, .leaflet-pane, .leaflet-map-pane, input, textarea, select')) return true;
        return !!t.closest('.cctv-vbar, .cctv-grip, .cctv-chips, #cctv-spot782, #cctv-mapbox .leaflet-control, #cctv-mapbox .cctv-map-toggle');   /* 4+1 모니터(.rkc-rt)에서도 스와이프 허용 */
      } catch (e) { return false; }
    }
    panes.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) { skip = 1; return; }
      skip = noSwipe(ev.target) ? 1 : 0;
      if (skip) return;
      t0 = Date.now(); lock = 0; dx = 0; dy = 0;
      x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY;
    }, { passive: true });
    panes.addEventListener('touchmove', function (ev) {
      if (skip || ev.touches.length !== 1) return;
      dx = ev.touches[0].clientX - x0;
      dy = ev.touches[0].clientY - y0;
      if (!lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        /* v787 — 대각선으로 밀어도 넘어가게 (1.35 → 1.05) · 세로 스크롤과 겹치면 18px 넘을 때만 포기 */
        if (Math.abs(dx) > Math.abs(dy) * 1.05 && Math.abs(dx) > 6) lock = 1;
        else if (Math.abs(dy) > 18) { skip = 1; return; }
      }
      try { ev.preventDefault(); } catch (e0) {}
    }, { passive: false });
    function end() {
      if (skip) { skip = 0; return; }
      /* v787 — 짧게 밀어도 넘어가게(48 → 34 · 빠르면 10) */
      var moved = Math.abs(dx) > Math.abs(dy) * 1.02;
      if (moved && (Math.abs(dx) > 34 || (Math.abs(dx) > 10 && Date.now() - t0 < 400))) {
        if (dx < 0) setPage(Math.min(3, S.page + 1)); else setPage(Math.max(1, S.page - 1));
      }
      dx = 0; dy = 0; lock = 0;
    }
    panes.addEventListener('touchend', end);
    panes.addEventListener('touchcancel', end);
    var md = 0, mx0 = 0;
    panes.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
      if (noSwipe(ev.target)) return;
      md = 1; mx0 = ev.clientX;
    });
    panes.addEventListener('pointerup', function (ev) {
      if (!md || ev.pointerType !== 'mouse') return;
      md = 0;
      var d = ev.clientX - mx0;
      if (Math.abs(d) > 90) { if (d < 0) setPage(Math.min(3, S.page + 1)); else setPage(Math.max(1, S.page - 1)); }
    });
  }

  /* ── ⑤ 1페이지 지도 «남는 만큼» ─────────────────────────────────────────── */
  function fitPage1() {
    try {
      var p1 = $('cctv-pane1'), map = $('cctv-map'), mb = $('cctv-mapbox');
      if (!p1 || !map || !mb) return;
      if (!p1.classList.contains('on')) return;
      if (map.classList.contains('rkc-sized')) return;
      if (!p1.clientHeight) return;
      var used = 0, n = 0, gap = 0;
      try { gap = parseFloat(getComputedStyle(p1).rowGap) || 0; } catch (eG) { gap = 0; }
      Array.prototype.forEach.call(p1.children, function (c) {
        if (c === mb) return;
        var cs = null;
        try { cs = getComputedStyle(c); } catch (e0) { return; }
        if (!cs || cs.display === 'none') return;
        var r = c.getBoundingClientRect();
        if (!r.height) return;
        n++;
        used += r.height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      });
      /* 지도 상자 안에서 지도 말고 딴 줄(지도 접기·출처)이 차지하는 높이 */
      var chrome = 0;
      try { chrome = Math.max(0, mb.getBoundingClientRect().height - map.getBoundingClientRect().height); } catch (eC) { chrome = 0; }
      var extra = 14;
      var h = Math.floor(p1.clientHeight - used - (gap * n) - chrome - extra);
      if (h < 84) h = 84;
      if (Math.abs((parseFloat(map.style.height) || 0) - h) > 2) {
        map.style.height = h + 'px';
        map.style.minHeight = '0px';
        setTimeout(function () {
          try { if (window.rkCmap && rkCmap.map) rkCmap.map.invalidateSize(); } catch (e1) {}
        }, 60);
      }
    } catch (e) {}
  }
  try { window.rkCctvFitPage1 = fitPage1; } catch (eF) {}

  function watchFit() {
    if (S.ro || !window.ResizeObserver) return;
    try {
      S.ro = new ResizeObserver(function () { fitPage1(); });
      var c = q('#cctv-sheet .rg-card.cctv-card');
      if (c) S.ro.observe(c);
      var p = $('cctv-pane1');
      if (p) S.ro.observe(p);
    } catch (e) { S.ro = 0; }
  }

  /* ── ⑥ 「다시 연결 중…」 이 길면 다음 가까운 CCTV로 ─────────────────────── */
  function watchStuck() {
    if (S.timer) return;
    S.timer = setInterval(function () {
      var sh = $('cctv-sheet');
      if (!sh || sh.hidden) { S.stuckAt = 0; return; }
      var st = $('cctv-state');
      if (!st || st.hidden) { S.stuckAt = 0; S.hop = 0; return; }
      var tx = (($('cctv-state-tx') || {}).textContent || '');
      if (tx.indexOf('다시 연결') < 0 && tx.indexOf('연결 중') < 0) { S.stuckAt = 0; return; }
      if (!S.stuckAt) S.stuckAt = Date.now();
      if (Date.now() - S.stuckAt < 8000) return;
      S.stuckAt = 0;
      var C = cctv();
      var items = (C && C.items) || [];
      var now2 = Date.now();
      if (S.hop < 2 && items.length > 1 && (now2 - S.hopAt) > 3000) {
        S.hop++; S.hopAt = now2;
        try { toast('이 CCTV가 응답하지 않아 다음 가까운 CCTV로 넘어갑니다.'); } catch (e0) {}
        try { if (typeof window.rkCctvStep === 'function') window.rkCctvStep(1); } catch (e1) {}
      } else if (S.hop >= 2) {
        try {
          if (typeof window.rkCctvState === 'function') {
            rkCctvState('지금은 이 지역 영상이 어렵습니다 — [다시 찾기]를 누르거나 2-1 목록에서 다른 CCTV를 골라 주세요.');
          }
        } catch (e2) {}
      }
    }, 1500);
  }

  /* ── ⑦ 전체화면 · 회전 · 톡톡 — 앱 안 CSS 전체화면으로 확실히 ─────────────── */
  /* tv-full-v625 는 «우리 앱 컨테이너(rk-tv611·rkyo-stage) 밖»의 전체화면을 즉시 걷어낸다.
     그래서 CCTV 창이 네이티브 전체화면을 요청하면 곧바로 취소되고 rk-fs 클래스까지 지워져
     [전체화면]·[톡톡]·[회전]이 아무 일도 안 했다. → CCTV 창은 네이티브 요청을 쓰지 않고
     앱 안 CSS 전체화면(position:fixed)으로만 크게 본다. */
  function blockNativeForCctv() {
    var proto = null, prev = null;
    try { proto = Element.prototype; prev = proto.requestFullscreen; } catch (e) { return; }
    if (typeof prev !== 'function' || prev.__rk782) return;
    var w = function () {
      try { if (this && this.id === 'cctv-player') { return Promise.resolve(); } } catch (e0) {}
      return prev.apply(this, arguments);
    };
    w.__rk782 = 1;
    try { proto.requestFullscreen = w; } catch (e1) {}
  }
  function fsLabel() {
    var C = cctv() || {};
    var fb = $('cctv-full');
    if (fb) {
      fb.innerHTML = C.fs
        ? '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-collapse"/></svg>이전 화면'
        : '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-eye"/></svg>전체화면';
      fb.setAttribute('aria-label', C.fs ? '전체화면을 닫고 이전 화면으로 돌아가기' : '영상 전체화면으로 보기');
    }
    var z = $('cctv-zoomin'), x = $('cctv-fsx');
    if (z) z.hidden = !!C.fs;
    if (x) x.hidden = !C.fs;
  }
  function fsSet(on) {
    var p = $('cctv-player'), C = cctv();
    if (!p || !C) return false;
    on = (on !== false);
    if (on === !!C.fs && (on ? p.classList.contains('rk-fs') : !p.classList.contains('rk-fs'))) { fsLabel(); return false; }
    C.fs = on;
    try { p.classList.toggle('rk-fs', on); } catch (e0) {}
    if (!on) {
      if (C.rot) { C.rot = 0; try { p.classList.remove('rk-rot'); } catch (e1) {} }
      try { if (window.rkCctvZoomReset) rkCctvZoomReset(); } catch (eZ) {}
      try { if (window.rkCctvRotLabel) rkCctvRotLabel(); } catch (eZ2) {}
    }
    fsLabel();
    try {
      /* v815f — talk.html 은 1곳 공통 rkStack 브리지로 통일(직접 pushState 금지) */
      if (on && !C.__fs782hist) {
        C.__fs782hist = 1;
        if (typeof window.rkHistPushFn === 'function' && window.__talkExt) window.rkHistPushFn('cctv-fs', function () { try { if (typeof window.rkCctvFull === 'function') window.rkCctvFull(false); else fsSet(false); } catch (e0) {} });
        else history.pushState({ rkCctvFs782: 1 }, '');
      }
      if (!on) { if (C.__fs782hist) { try { if (typeof window.rkHistWithdraw === 'function' && window.__talkExt) window.rkHistWithdraw('cctv-fs'); } catch (eW) {} } C.__fs782hist = 0; }
    } catch (e2) {}
    return false;
  }
  function rotSet(on) {
    var p = $('cctv-player'), C = cctv();
    if (!p || !C) return false;
    var want = (on === true) ? true : (on === false ? false : !C.rot);
    if (!want) {
      C.rot = 0;
      try { p.classList.remove('rk-rot'); } catch (e0) {}
      fsSet(false);
      try { if (window.rkCctvRotLabel) rkCctvRotLabel(); } catch (e1) {}
      var t0 = $('cctv-rot-tx'); if (t0) t0.textContent = '회전';
      try { toast('세로 화면으로 돌아왔습니다.'); } catch (e2) {}
      return false;
    }
    C.rot = 1;
    fsSet(true);
    try { p.classList.add('rk-rot'); } catch (e3) {}
    var t = $('cctv-rot-tx'); if (t) t.textContent = '복원';
    var b = $('cctv-rot');
    if (b) b.setAttribute('aria-label', '세로 화면으로 복원 — 누르면 원래 세로 화면으로 돌아옵니다');
    try { toast('가로 꽉찬 화면 — [복원]을 누르면 세로로 돌아옵니다.'); } catch (e4) {}
    return false;
  }
  function tapToggle() {
    var C = cctv();
    if (!C) return;
    if (S.spot.on) { spotEnd(false); return; }
    fsSet(!C.fs);
  }
  function bindFs() {
    if (bindFs.done) return;
    bindFs.done = 1;
    blockNativeForCctv();
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var inPlayer = !!(t.closest('#cctv-player') || t.closest('#cctv-sheet'));
      if (!inPlayer) return;
      var done = false;
      if (t.closest('#cctv-full')) { fsSet(!((cctv() || {}).fs)); done = true; }
      else if (t.closest('#cctv-zoomin')) { fsSet(true); done = true; }
      else if (t.closest('#cctv-fsx')) { fsSet(false); done = true; }
      else if (t.closest('#cctv-fsback')) { fsSet(false); try { toast('이전 화면으로 돌아왔습니다.'); } catch (e0) {} done = true; }
      else if (t.closest('#cctv-rot')) { rotSet(); done = true; }
      else if (t.closest('#cctv-zoomin2')) { try { if (window.rkCctvFull2) rkCctvFull2(); } catch (e1) {} done = true; }
      if (done) {
        try { ev.preventDefault(); } catch (e2) {}
        try { ev.stopPropagation(); } catch (e3) {}
        try { ev.stopImmediatePropagation(); } catch (e4) {}
      }
    }, true);
    /* 메인 화면 톡/톡톡 — 한 번에 한 번만 전환 (빠르게 두 번 쳐도 진입·해제가 한 번) */
    var tapT = 0;
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('button')) return;
      if (!t.closest('#cctv-stage') && !t.closest('#cctv-stage2')) return;
      if (cctv() && cctv()._swipeAt && (Date.now() - cctv()._swipeAt) < 480) return;
      try { ev.preventDefault(); } catch (e0) {}
      try { ev.stopPropagation(); } catch (e1) {}
      try { ev.stopImmediatePropagation(); } catch (e2) {}
      if (S.spot.on) { spotEnd(false); return; }
      /* 톡 = 바로 전환 · 톡톡(빠른 두 번째 톡)은 한 번으로 친다(진입했다가 곧바로 꺼지지 않게) */
      var now = Date.now();
      if (tapT && (now - tapT) < 650) return;
      tapT = now;
      tapToggle();
    }, true);
    try {
      window.addEventListener('popstate', function () {
        var C = cctv(), p = $('cctv-player');
        if (C && C.fs && p && p.classList.contains('rk-fs') && !(window.__talkExt && typeof window.rkHistPushFn === 'function')) { C.__fs782hist = 0; fsSet(false); }
      });
    } catch (eP) {}
    try {
      document.addEventListener('fullscreenchange', function () {
        var C = cctv(), p = $('cctv-player');
        if (!C || !p) return;
        if (C.fs && !p.classList.contains('rk-fs')) { try { p.classList.add('rk-fs'); } catch (e0) {} }
        if (C.rot && !p.classList.contains('rk-rot')) { try { p.classList.add('rk-rot'); } catch (e1) {} }
      });
    } catch (eFC) {}
  }

  /* ── ⑧ 상황실 4+1 — 상단 메인 1 + 하단 4채널 · 15초 일시 전면노출 ─────────── */
  function orderRoom() {
    var p = $('cctv-player'), duo = $('cctv-duo'), room = $('cctv-room');
    if (!p || !duo || !room) return;
    try {
      var pos = duo.compareDocumentPosition(room);
      if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return;   /* 이미 메인이 위 */
      p.insertBefore(duo, room);
    } catch (e) {}
  }

  function spotBar() {
    var st = $('cctv-stage');
    if (!st) return null;
    var bar = $('cctv-spot782');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.className = 'rk782-spot';
    bar.id = 'cctv-spot782';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '일시 확대 — 15초 뒤 원래 화면으로 돌아갑니다. 고정하면 계속 봅니다');
    bar.innerHTML = '<b class="rk782-spot-nm" id="cctv-spot782-nm"></b>'
      + '<span class="rk782-spot-tx" id="cctv-spot782-tx">15초</span>'
      + '<button type="button" class="rk782-spot-b" id="cctv-spot782-b">'
      + '<svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-lock"/></svg><span>고정</span></button>';
    st.appendChild(bar);
    var b = q('.rk782-spot-b', bar);
    if (b) {
      b.addEventListener('click', function (ev) {
        if (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {} }
        if (S.spot.pinned) spotEnd(false);
        else spotPin();
        return false;
      });
    }
    S.spot.bar = bar; S.spot.btn = b; S.spot.tx = $('cctv-spot782-tx');
    return bar;
  }
  function spotPaint() {
    var p = $('cctv-player');
    var bar = S.spot.bar || spotBar();
    if (!bar) return;
    var tx = $('cctv-spot782-tx'), b = q('.rk782-spot-b', bar);
    bar.style.display = S.spot.on ? 'flex' : 'none';
    if (p) {
      p.classList.toggle('rkc-spot', !!S.spot.on);
      p.classList.toggle('rkc-spot-pin', !!(S.spot.on && S.spot.pinned));
    }
    if (b) {
      var sp = q('span', b);
      if (sp) sp.textContent = S.spot.pinned ? '해제' : '고정';
      b.setAttribute('aria-pressed', S.spot.pinned ? 'true' : 'false');
      b.setAttribute('aria-label', S.spot.pinned ? '고정을 풀고 원래 화면으로 돌아가기' : '이 화면을 계속 고정해서 보기');
      var use = q('use', b);
      if (use) use.setAttribute('href', S.spot.pinned ? '#i-x' : '#i-lock');
    }
    if (tx) tx.textContent = S.spot.pinned ? '고정' : (S.spot.left > 0 ? S.spot.left + '초' : '');
    var nm = $('cctv-spot782-nm'), C = cctv();
    if (nm) {
      var name = (S.spot.on && C && C.sel) ? String(C.sel.name || '').replace(/^\[[^\]]*\]\s*/, '') : '';
      nm.textContent = name;
    }
  }
  function spotStart() {
    if (!roomOn()) return;
    var C = cctv();
    if (!C) return;
    if (!S.spot.on && !S.spot.back) S.spot.back = C.sel ? C.sel.name : null;
    S.spot.on = 1;
    S.spot.pinned = 0;
    S.spot.left = 15;
    spotPaint();
    if (S.spot.tid) { try { clearInterval(S.spot.tid); } catch (e0) {} }
    S.spot.tid = setInterval(function () {
      if (!S.spot.on || S.spot.pinned) return;
      S.spot.left -= 1;
      if (S.spot.left <= 0) { spotEnd(true); return; }
      spotPaint();
    }, 1000);
    try {
      var nm = C.sel ? String(C.sel.name || '').replace(/^\[[^\]]*\]\s*/, '') : '';
      if (nm) toast(nm + ' — 15초 동안 크게 보여 드려요. [고정]을 누르면 계속 봅니다.');
    } catch (e1) {}
  }
  function spotPin() {
    if (!S.spot.on) return;
    S.spot.pinned = 1;
    if (S.spot.tid) { try { clearInterval(S.spot.tid); } catch (e0) {} S.spot.tid = 0; }
    spotPaint();
    try { toast('고정했습니다 — [해제]를 누르면 원래 4+1 화면으로 돌아갑니다.'); } catch (e1) {}
  }
  function playByName(name) {
    if (!name) return false;
    var C = cctv();
    if (!C) return false;
    var i, items = C.items || [], fav = C.fav || [];
    for (i = 0; i < items.length; i++) { if (items[i] && items[i].name === name) { try { rkCctvPlay(i); return true; } catch (e0) { return false; } } }
    for (i = 0; i < fav.length; i++) { if (fav[i] && fav[i].name === name) { try { rkCctvFavPlay(i); return true; } catch (e1) { return false; } } }
    return false;
  }
  function spotEnd(auto) {
    if (!S.spot.on) return false;
    var back = S.spot.back;
    S.spot.on = 0; S.spot.pinned = 0; S.spot.left = 0;
    S.spot.back = null;
    if (S.spot.tid) { try { clearInterval(S.spot.tid); } catch (e0) {} S.spot.tid = 0; }
    spotPaint();
    if (back) playByName(back);
    try { toast(auto ? '15초가 지나 원래 4+1 화면으로 돌아왔습니다.' : '원래 4+1 화면으로 돌아왔습니다.'); } catch (e1) {}
    return false;
  }
  /* 칸 톡 → 메인에 올라간 뒤 15초 전면노출 */
  function bindSpot() {
    if (bindSpot.done) return;
    bindSpot.done = 1;
    document.addEventListener('pointerdown', function (ev) {
      try {
        var t = ev.target;
        if (!t || !t.closest || !t.closest('#cctv-room .rkc-rt')) return;
        var C = cctv();
        S.preMain = (C && C.sel) ? C.sel.name : null;
        S.tapX = ev.clientX; S.tapY = ev.clientY;
      } catch (e) {}
    }, true);
    document.addEventListener('pointerup', function (ev) {
      try {
        var t = ev.target;
        if (!t || !t.closest || !t.closest('#cctv-room .rkc-rt')) return;
        if (!roomOn()) return;
        if (Math.abs(ev.clientX - S.tapX) + Math.abs(ev.clientY - S.tapY) > 14) return;
        setTimeout(function () {
          if (!roomOn()) return;
          if (!S.spot.on && S.preMain) S.spot.back = S.preMain;
          spotStart();
        }, 90);
      } catch (e) {}
    }, false);
    /* 전면노출 중 메인 화면을 다시 톡 하면 해제 (전체화면 토글보다 먼저) */
    document.addEventListener('click', function (ev) {
      if (!S.spot.on) return;
      try {
        var t = ev.target;
        if (!t || !t.closest) return;
        if (t.closest('#cctv-spot782')) return;
        if (!t.closest('#cctv-stage')) return;
        if (ev.preventDefault) ev.preventDefault();
        if (ev.stopPropagation) ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
        spotEnd(false);
      } catch (e) {}
    }, true);
  }

  /* ── ⑨ 영상 목록 한도(950/950)여도 «최근 목록»은 그대로 ──────────────────── */
  function saveList(items) {
    try {
      var cut = items.slice(0, 40).map(function (it) {
        return { name: it.name, lat: it.lat, lng: it.lng, distKm: it.distKm, kind: it.kind, format: it.format, url: it.url, stream: it.stream };
      });
      localStorage.setItem(LIST_KEY, JSON.stringify({ at: Date.now(), items: cut }));
    } catch (e) {}
  }
  function loadList() {
    try {
      var j = JSON.parse(localStorage.getItem(LIST_KEY) || 'null');
      if (!j || !j.items || !j.items.length) return null;
      return j.items;
    } catch (e) { return null; }
  }
  function quotaNote(qt) {
    if (!qt) return;
    S.quota = qt;
    var note = $('cctv-listnote');
    if (!note) return;
    var n = (cctv() && cctv().items) ? cctv().items.length : 0;
    if (!n) return;
    var lim = qt.limit ? String(qt.limit) : '950';
    try {
      note.textContent = n + '곳 · 최근 목록 유지 — 영상 목록 한도(' + lim + '/' + lim + ')로 새 영상만 잠시 안 됩니다.';
    } catch (e) {}
  }
  function patchFetch() {
    if (!window.fetch || window.__rkFetch782) return;
    var of = window.fetch;
    window.__rkFetch782 = 1;
    window.fetch = function (u) {
      var url = '';
      try { url = String((u && u.url) ? u.url : u); } catch (e0) {}
      var pr = of.apply(this, arguments);
      if (url.indexOf('/api/cctv?') < 0 || url.indexOf('/api/cctv/stream') >= 0) return pr;
      return pr.then(function (res) {
        var ct = '';
        try { ct = String(res.headers.get('content-type') || ''); } catch (e1) {}
        if (ct.indexOf('json') < 0) return res;
        return res.clone().json().then(function (j) {
          if (!j || typeof j !== 'object') return res;
          var items = Array.isArray(j.items) ? j.items : [];
          if (items.length) { saveList(items); return res; }
          var cached = loadList();
          if (cached && cached.length) {
            j.items = cached;
            j.cached = 1;
            setTimeout(function () { quotaNote(j.quota); }, 80);
            try {
              return new Response(JSON.stringify(j), { status: 200, headers: { 'Content-Type': 'application/json' } });
            } catch (e2) { return res; }
          }
          return res;
        })['catch'](function () { return res; });
      });
    };
  }
  function watchList() {
    var box = $('cctv-list');
    if (!box || box.__rk782w) return;
    box.__rk782w = 1;
    try {
      new MutationObserver(function () {
        if (!S.quota) return;
        if (Date.now() - S.noteAt < 900) return;
        S.noteAt = Date.now();
        if (box.querySelector('.cctv-row')) quotaNote(S.quota);
      }).observe(box, { childList: true });
    } catch (e) {}
  }

  /* ── ⑩ 시트 열림/닫힘 ───────────────────────────────────────────────────── */
  function build() {
    var card = q('#cctv-sheet .rg-card.cctv-card');
    if (!card) return false;
    if (!$('cctv-player') && !$('cctv-mapbox')) return false;
    S.busy = 1;
    try {
      var bar = ensureBar(card);
      var panes = ensurePanes(card);
      if (bar && card.firstChild !== bar) { try { card.insertBefore(bar, card.firstChild); } catch (e0) {} }
      arrange(card);
      orderRoom();
      bindSwipe(panes);
      paint();
      spotBar(); spotPaint();
    } finally { S.busy = 0; }
    watchFit();
    watchStuck();
    watchList();
    fitPage1();
    setTimeout(fitPage1, 260);
    setTimeout(fitPage1, 900);
    S.built = 1;
    watchDeep();
    watchCard();
    return true;
  }
  function onOpen() {
    var sh = $('cctv-sheet');
    if (!sh || sh.hidden) return;
    build();
    if (!$('cctv-pane' + S.page)) S.page = 1;
    setPage(1, true);
    try { if (window.rkRoomRefresh) rkRoomRefresh(); } catch (e) {}
  }
  function watchSheet() {
    var sh = $('cctv-sheet');
    if (!sh || sh.__rk782w) return;
    sh.__rk782w = 1;
    try {
      new MutationObserver(function () {
        if (!sh.hidden) setTimeout(onOpen, 40);
      }).observe(sh, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
  }
  function watchDeep() {
    var sh = $('cctv-sheet');
    if (!sh || sh.__rk782d) return;
    sh.__rk782d = 1;
    var pend = 0, last = 0;
    try {
      new MutationObserver(function () {
        if (S.busy || pend) return;
        if (sh.hidden) return;
        var now = Date.now();
        if (now - last < 500) return;
        pend = 1;
        setTimeout(function () {
          pend = 0; last = Date.now();
          try { build(); } catch (e0) {}
        }, 260);
      }).observe(sh, { childList: true, subtree: true });
    } catch (e) {}
  }
  function watchCard() {
    var card = q('#cctv-sheet .rg-card.cctv-card');
    if (!card || card.__rk782w) return;
    card.__rk782w = 1;
    var pend = 0;
    try {
      new MutationObserver(function () {
        if (S.busy || pend) return;
        pend = 1;
        setTimeout(function () { pend = 0; try { build(); } catch (e) {} }, 220);
      }).observe(card, { childList: true, subtree: false });
    } catch (e) {}
    var ply = $('cctv-player');
    if (ply && !ply.__rk782w) {
      ply.__rk782w = 1;
      try {
        new MutationObserver(function () {
          if (Date.now() - S.orderAt < 400) return;
          S.orderAt = Date.now();
          orderRoom();
        }).observe(ply, { childList: true });
      } catch (e1) {}
    }
  }

  function boot() {
    bindFs();
    patchFetch();
    bindSpot();
    watchSheet();
    build();
    watchCard();
    var k = 0;
    var t2 = setInterval(function () {
      k++;
      if (build() || k > 40) { try { clearInterval(t2); } catch (e) {} }
    }, 400);
    /* 네이티브 전체화면 변화가 와도 우리 CSS 전체화면은 유지 */
    try {
      document.addEventListener('fullscreenchange', function () {
        var C = cctv(), p = $('cctv-player');
        if (!C || !p) return;
        if (C.fs && !p.classList.contains('rk-fs')) { try { p.classList.add('rk-fs'); } catch (e0) {} }
        if (C.rot && !p.classList.contains('rk-rot')) { try { p.classList.add('rk-rot'); } catch (e1) {} }
      });
    } catch (eFC) {}
    try { window.addEventListener('resize', function () { orderRoom(); fitPage1(); }, { passive: true }); } catch (eR) {}
  }

  try {
    window.rkCctvPage = function (n) { build(); return setPage(n); };
    window.rkCctvPageSet = function (n) { build(); return setPage(n, true); };
    window.rkCctvPageNow = function () { return S.page; };
    window.rkCctv2pBuild = build;
    window.rkCctvSpot = function () { return { on: S.spot.on, pinned: S.spot.pinned, left: S.spot.left }; };
    window.rkCctvSpotEnd = function () { return spotEnd(false); };
  } catch (e) {}

  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (e) {}
  } else { boot(); }
})();
