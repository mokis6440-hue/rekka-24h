/* ══════════════════════════════════════════════════════════════════════════
   v675 — 상하 2배열 · 레이저 사각 줌 포커스 대문 (사장님 확정 시안 그대로)
     · 좁은 화면(폰): 헤더 → 1번 메인 모니터 → 3D 레키 음성 대화 바 →
       상하 2×2 멀티 모니터(01~04, 좌우 스와이프 05~20) → 하단 20개 메뉴 스와이프 독
     · 넓은 화면(PC·태블릿·TV): 헤더 → 레키 실시간 대화 바 →
       상단 4개(01~04) + 하단 4개(05~08) 상하 2배열(스와이프·화살표로 09~20) → 독
     · 음성·글로 메뉴·업무를 말하면 그 모니터 타일에 레이저 사각 줌 포커스
       (네온 사각 #5CE1FF · 코너 조준 브래킷 · 대각 레이저 스캔 라인 · 줌 · PC LOCK 배지)
     · 타일 탭 = 기존 안내 화면/기능 그대로 · 닫으면 대문으로
   기존 대문 모듈(gate-v604·gate-tv-v611·menu-v610 …)의 요소·이벤트는 그대로 두고
   배치와 겉모양만 이 모듈이 바꾼다. 이모지 금지 — SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkLaser675) return;
  window.__rkLaser675 = 1;

  var WIDE_MQ = '(min-width: 768px) and (min-aspect-ratio: 1/1)';

  /* 20개 메뉴 — 대문 타일(data-k)과 같은 순서 · 시안의 짧은 이름 */
  var ITEMS = [
    { k: 'cctv',    no: '01', chip: '고속도로 CCTV',  name: '고속도로 CCTV' },
    { k: 'fee',     no: '02', chip: '표준요금',        name: '국토부 표준계산서' },
    { k: 'cam',     no: '03', chip: 'AI 카메라',       name: 'AI 카메라 판독' },
    { k: 'talk',    no: '04', chip: '레키 상담',       name: '레키 상담' },
    { k: 'carreg',  no: '05', chip: '내 차 등록',      name: '내 차 등록' },
    { k: 'carinfo', no: '06', chip: '내 차 정보',      name: '내 차 정보' },
    { k: 'reg',     no: '07', chip: '업체·고객 등록',  name: '업체·고객 등록' },
    { k: 'search',  no: '08', chip: '업체 검색',       name: '업체 검색' },
    { k: 'erp',     no: '09', chip: '법인·물류 ERS',   name: '법인·물류 ERS' },
    { k: 'meet',    no: '10', chip: '물류 관제',       name: '물류 관제' },
    { k: 'grp',     no: '11', chip: '가족·모임',       name: '가족·모임' },
    { k: 'now',     no: '12', chip: '실시간 위치',     name: '실시간 위치' },
    { k: 'docs',    no: '13', chip: '문서·동의서',     name: '문서·동의서' },
    { k: 'tax',     no: '14', chip: '세금계산서',      name: '세금계산서' },
    { k: 'card',    no: '15', chip: '명함 저장',       name: '명함 저장' },
    { k: 'search2', no: '16', chip: '유튜브·네이버',   name: '유튜브·네이버' },
    { k: 'call',    no: '17', chip: '전화·비상콜',     name: '전화·비상콜' },
    { k: 'life',    no: '18', chip: '생활·기상',       name: '생활·기상' },
    { k: 'faq',     no: '19', chip: '이용안내·FAQ',    name: '이용안내·FAQ' },
    { k: 'bill',    no: '20', chip: '개선·피드백',     name: '개선·피드백' }
  ];
  var BY_KEY = {};
  ITEMS.forEach(function (it) { BY_KEY[it.k] = it; });

  /* 말·글에서 메뉴를 찾는 규칙 — 구체적인 것부터 차례로 */
  var REGEX = [
    ['tax',     /세금\s*계산서|세금계산|전자세금|부가세|부가가치세|홈택스/],
    ['fee',     /표준\s*계산서|표준게산서|표준요금|요금\s*계산서|운임\s*계산서|운임\s*요금|국토\s*부?\s*(요금표|계산서)|견인\s*요금|구난\s*요금|요금\s*계산기|견인요금계산기|요금표|계산기|견인비/],
    ['docs',    /구난\s*동의서|견인\s*동의서|작업\s*동의서|동의서|만능\s*문서|문서\s*만들기|문서\s*작성|확인서/],
    ['card',    /명함/],
    ['carreg',  /내\s*차\s*등록|차량\s*등록|등록증\s*등록/],
    ['carinfo', /내\s*차\s*정보|정비\s*이력|폐차|보험사/],
    ['reg',     /업체.{0,2}등록|고객\s*등록|사업자\s*등록|업체\s*등록|입점/],
    ['search',  /업체\s*검색|정비소\s*검색|가까운\s*업체|주변\s*업체|업체\s*찾/],
    ['erp',     /법인|물류\s*ers|이알에스|\bers\b/],
    ['meet',    /물류\s*관제|배차\s*상황|관제/],
    ['grp',     /가족|모임방|모임|그룹\s*채팅/],
    ['now',     /실시간\s*위치|내\s*위치|현위치|위치|지도/],
    ['search2', /유튜브|유투브|네이버/],
    ['call',    /전화|비상콜|1599|4984/],
    ['life',    /날씨|기상|생활\s*정보|미세먼지/],
    ['faq',     /이용\s*안내|사용\s*법|사용\s*방법|faq|매뉴얼|설명서/],
    ['bill',    /개선|피드백|관리자|청구|정산/],
    ['cam',     /카메라|사진\s*판독|판독|촬영/],
    ['talk',    /레키\s*상담|상담|음성\s*대화/],
    ['cctv',    /cctv|씨씨티비|씨시티비|고속도로|도로\s*상황|교통\s*상황|정체|도로/]
  ];

  var SVG = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.8" width="6" height="10.6" rx="3"/><path d="M5.4 11.4v1.2a6.6 6.6 0 0 0 13.2 0v-1.2M12 19.2v2.2"/></svg>',
    chevUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 15l7-7 7 7"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 5l7 7-7 7"/></svg>',
    cross: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.5" y="5" width="19" height="12.5" rx="2.5"/><path d="M8.5 21h7M12 17.5V21"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); }

  var S = {
    gate: null, ready: 0, wide: false, page: 0, laser: '', dockFold: false,
    listening: false, rec: null, heard: '', talkUntil: 0, scrollT: 0, tiles: []
  };

  /* ── 말·글에서 메뉴 찾기 ──────────────────────────────────────────────── */
  function matchKey(raw) {
    var s = norm(raw);
    if (!s) return '';
    for (var i = 0; i < REGEX.length; i++) {
      if (REGEX[i][1].test(s)) return REGEX[i][0];
    }
    return '';
  }

  /* ── 지금 대문이 맨 앞에 떠 있는지 ──────────────────────────────────── */
  function gateFront() {
    var g = S.gate;
    if (!g || g.hidden) return false;
    if (document.body.classList.contains('rk-gate-back-on')) return false;
    if (document.documentElement.classList.contains('rk-tv-big')) return false;
    var rkm = $('rkm'); if (rkm && !rkm.hidden) return false;
    var v = $('rk-vs'); if (v && !v.hidden) return false;
    var apps = $('rk-apps'); if (apps && !apps.hidden) return false;
    return true;
  }

  /* ══ ① 만든다 ═════════════════════════════════════════════════════════ */
  function buildMLabel(g) {
    if (g.querySelector('.rkl-mlabel')) return;
    var top = g.querySelector('.gt-top'), stage = g.querySelector('.gt-stage');
    if (!top || !stage) return;
    var ml = el('div', 'rkl-mlabel');
    ml.innerHTML = '<span class="rkl-mno">1</span><b>메인 모니터</b>'
      + '<span class="rkl-msub">실시간 영상 · CCTV</span>'
      + '<span class="rkl-mr"><i></i>지금 방송 중</span>';
    top.insertBefore(ml, stage);
  }

  function buildWallHead(g) {
    if (g.querySelector('.rkl-whd')) return;
    var wall = g.querySelector('.gt-wall');
    if (!wall) return;
    var whd = el('div', 'rkl-whd');
    whd.innerHTML = '<b>상황별 멀티 모니터</b>'
      + '<span class="rkl-wcnt" id="rkl-wcnt">01~04</span>'
      + '<span class="rkl-wsw" id="rkl-wsw"></span>';
    wall.insertBefore(whd, wall.firstChild);
  }

  function buildHint(g) {
    if (g.querySelector('.rkl-hint')) return;
    var wall = g.querySelector('.gt-wall');
    if (!wall) return;
    var hint = el('div', 'rkl-hint');
    hint.innerHTML = '<button type="button" class="rkl-hb" id="rkl-hl" aria-label="이전 모니터 장">' + SVG.left + '</button>'
      + '<span class="rkl-dots" id="rkl-dots"></span>'
      + '<span class="rkl-htx" id="rkl-htx"></span>'
      + '<button type="button" class="rkl-hb" id="rkl-hr" aria-label="다음 모니터 장">' + SVG.right + '</button>';
    wall.appendChild(hint);
    $('rkl-hl').addEventListener('click', function (ev) { ev.preventDefault(); gotoPage(S.page - 1); });
    $('rkl-hr').addEventListener('click', function (ev) { ev.preventDefault(); gotoPage(S.page + 1); });
  }

  function buildDock(g) {
    if (g.querySelector('.rkl-dock')) return;
    var wrap = g.querySelector('.gt-wrap');
    var bar = g.querySelector('.gt-bar');
    if (!wrap || !bar) return;
    var dock = el('div', 'rkl-dock');
    dock.id = 'rkl-dock';
    dock.innerHTML = '<button type="button" class="rkl-handle" id="rkl-handle" aria-expanded="true" aria-label="메뉴 20 접기 또는 펼치기">'
      + '<span class="rkl-bars" aria-hidden="true"><i></i><i></i><i></i></span>' + SVG.chevUp
      + '<span>메뉴 20 · 접기/펼치기</span></button>'
      + '<div class="rkl-dockin">'
      +   '<span class="rkl-dl"><b>전체 메뉴 20</b><span>좌우로 밀어 고르기</span></span>'
      +   '<div class="rkl-chips" id="rkl-chips" role="group" aria-label="전체 메뉴 20 — 좌우로 밀어 고르기"></div>'
      +   '<button type="button" class="rkl-dnext" id="rkl-dnext" aria-label="다음 메뉴 더 보기">' + SVG.right + '</button>'
      + '</div>';
    var chips = dock.querySelector('#rkl-chips');
    ITEMS.forEach(function (it) {
      var b = el('button', 'rkl-chip');
      b.type = 'button';
      b.setAttribute('data-k', it.k);
      b.setAttribute('data-no', it.no);
      b.setAttribute('aria-label', it.no + ' ' + it.name);
      b.innerHTML = '<span class="cn">' + it.no + '</span>' + esc(it.chip);
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        openItem(it.k);
      });
      chips.appendChild(b);
    });
    wrap.insertBefore(dock, bar);

    $('rkl-handle').addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      S.dockFold = !S.dockFold;
      dock.classList.toggle('fold', S.dockFold);
      var h = $('rkl-handle');
      if (h) h.setAttribute('aria-expanded', S.dockFold ? 'false' : 'true');
    });
    $('rkl-dnext').addEventListener('click', function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      try { chips.scrollBy({ left: Math.max(180, Math.round(chips.clientWidth * 0.7)), behavior: 'smooth' }); } catch (e) { chips.scrollLeft += 200; }
    });
    bindChipDrag(chips);
  }

  /* 마우스로도 좌우로 끌어 넘기기 (터치는 기본 가로 스크롤) */
  function bindChipDrag(elx) {
    var drag = null;
    elx.classList.add('rkl-drag');
    elx.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
      drag = { x: ev.clientX, l: elx.scrollLeft, moved: 0, id: ev.pointerId };
      try { elx.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    elx.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x;
      if (Math.abs(dx) > 3) drag.moved = 1;
      if (drag.moved) elx.scrollLeft = drag.l - dx;
    });
    function end(ev) {
      if (!drag) return;
      if (drag.moved) { elx.__rklSkipClick = Date.now(); }
      drag = null;
    }
    elx.addEventListener('pointerup', end);
    elx.addEventListener('pointercancel', end);
    elx.addEventListener('click', function (ev) {
      if (elx.__rklSkipClick && Date.now() - elx.__rklSkipClick < 400) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);
  }

  function openItem(k) {
    var t = tileOf(k);
    if (!t) return;
    var pi = pageOfTile(t);
    /* v710 — 옆에 가려진 메뉴는 부드럽게 스크롤되어 들어온 뒤 선택된다 */
    if (pi >= 0 && pi !== S.page) gotoPage(pi);
    try { t.click(); } catch (e) {}
  }

  function buildWideBits(g) {
    if (g.querySelector('#rkl-hdtv')) return;
    var hd = g.querySelector('.gt-hd');
    var appBtn = $('gt-app');
    if (!hd) return;
    var meta = el('span', 'rkl-hdmeta');
    meta.id = 'rkl-hdmeta';
    meta.innerHTML = '<span class="rkl-wxslot" id="rkl-wxslot"></span><span class="rkl-clock" id="rkl-clock"></span>';
    var tv = el('button', 'rkl-hdtv');
    tv.type = 'button'; tv.id = 'rkl-hdtv';
    tv.setAttribute('aria-label', '메인 모니터 — 실시간 TV · 유튜브 · 라디오 · 내 주변 CCTV 열기');
    tv.innerHTML = SVG.tv + '<span>메인 모니터</span>';
    tv.addEventListener('click', function (ev) { ev.preventDefault(); openTV(); });
    if (appBtn) { hd.insertBefore(meta, appBtn); hd.insertBefore(tv, appBtn); }
    else { hd.appendChild(meta); hd.appendChild(tv); }

    var back = el('div', 'rkl-tvback');
    back.id = 'rkl-tvback'; back.hidden = true;
    back.addEventListener('click', function () { closeTV(); });
    g.appendChild(back);

    var stage = g.querySelector('.gt-stage');
    var x = el('button', 'rkl-tvx');
    x.type = 'button'; x.id = 'rkl-tvx'; x.textContent = '닫기';
    x.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); closeTV(); });
    if (stage) stage.appendChild(x);

    tickClock();
    setInterval(tickClock, 20000);
    watchTv();
  }

  function watchTv() {
    var g = S.gate;
    var tvp = $('rk-tv611');
    if (!g || !tvp || tvp.__rklWatch) return;
    tvp.__rklWatch = 1;
    var was = !tvp.hidden && tvp.classList.contains('on');
    try {
      new MutationObserver(function () {
        var on = !tvp.hidden && tvp.classList.contains('on');
        if (on) { g.classList.add('rkl-tvon'); }
        else if (was && g.classList.contains('rkl-tvon')) { g.classList.remove('rkl-tvon'); closeTV(); }
        was = on;
      }).observe(tvp, { attributes: true, attributeFilter: ['hidden', 'class'] });
    } catch (e0) {}
  }

  function tickClock() {
    var c = $('rkl-clock'); if (!c) return;
    try {
      var d = new Date();
      c.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } catch (e) {}
  }

  function openTV() {
    if (!S.gate) return;
    S.gate.classList.add('rkl-tvopen');
    var back = $('rkl-tvback'); if (back) back.hidden = false;
    try { if (window.rkTV611 && typeof window.rkTV611.open === 'function') window.rkTV611.open(); } catch (e) {}
  }
  function closeTV() {
    if (!S.gate) return;
    try { if (window.rkTV611 && typeof window.rkTV611.close === 'function') window.rkTV611.close(); } catch (e) {}
    S.gate.classList.remove('rkl-tvopen', 'rkl-tvon');
    var back = $('rkl-tvback'); if (back) back.hidden = true;
  }

  /* ── 3D 레키 음성 대화 바 ───────────────────────────────────────────── */
  function buildTalk(g) {
    if (g.querySelector('#rkl-tb')) return;
    var hello = g.querySelector('.gt-hello');
    if (!hello) return;
    var tx = hello.querySelector('.gt-hello-tx');
    var eq = $('gt-hello-eq');
    var say = $('gt-hello-say');
    var meet = $('gt-meet');

    var tb = el('div', 'rkl-tb'); tb.id = 'rkl-tb';
    var uchar = el('div', 'rkl-uchar'); uchar.id = 'rkl-uchar'; uchar.hidden = true;
    uchar.innerHTML = SVG.mic + '<span id="rkl-uchar-tx"></span>';
    var lbub = el('div', 'rkl-lbub'); lbub.id = 'rkl-lbub'; lbub.hidden = true;
    lbub.setAttribute('role', 'status'); lbub.setAttribute('aria-live', 'polite');
    var sub = el('div', 'rkl-sub'); sub.id = 'rkl-sub'; sub.hidden = true;
    var wrow = el('div', 'rkl-wrow'); wrow.id = 'rkl-wrow';
    var lk = el('span', 'rkl-leki'); lk.textContent = '레키';
    wrow.appendChild(lk);
    if (eq) wrow.appendChild(eq);
    var wst = el('span', 'rkl-wstate'); wst.id = 'rkl-wstate';
    wst.textContent = '레키 · 파란 파장 · 말 걸어 보세요';
    wrow.appendChild(wst);
    tb.appendChild(uchar);
    if (tx) tb.appendChild(tx);
    tb.appendChild(lbub);
    tb.appendChild(sub);
    tb.appendChild(wrow);

    var vcol = el('div', 'rkl-vcol'); vcol.id = 'rkl-vcol';
    if (meet) vcol.appendChild(meet);
    if (say) vcol.appendChild(say);

    if (say && say.parentNode === hello) hello.insertBefore(tb, say);
    else hello.appendChild(tb);
    hello.appendChild(vcol);
    if (tx && tx.parentNode !== tb) tb.insertBefore(tx, tb.children[1] || null);

    /* 대화 바를 톡 누르면 이 자리에서 바로 듣는다 (음성 대화 단추·레키·회의 모드는 기존 그대로) */
    hello.addEventListener('click', function (ev) {
      if (!S.ready) return;
      var t = ev.target;
      if (t && t.closest && (t.closest('#gt-rk') || t.closest('#gt-hello-say') || t.closest('#gt-meet'))) return;
      if (S.listening) { stopListen(); ev.preventDefault(); ev.stopPropagation(); return; }
      if (startListen()) { ev.preventDefault(); ev.stopPropagation(); }
    }, true);
  }

  function decorateTiles(g) {
    var ts = g.querySelectorAll('.gt-ch');
    for (var i = 0; i < ts.length; i++) {
      var t = ts[i];
      if (t.querySelector('.rkl-tdots')) continue;
      var it = BY_KEY[t.getAttribute('data-k')];
      if (!it) continue;
      var d = el('span', 'rkl-tdots');
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<i class="on"></i><i></i>';
      t.appendChild(d);
    }
  }

  /* ══ ② 배치 (폰 4개씩 5장 ↔ 넓은 화면 8개씩 3장) ══════════════════════ */
  function pageElsAll() {
    var pe = $('gt-pages');
    if (!pe) return [];
    return [].slice.call(pe.querySelectorAll(':scope > .gt-page')).filter(function (p) { return !p.hidden; });
  }
  function dataPages() {
    var pe = $('gt-pages');
    if (!pe) return [];
    return [].slice.call(pe.querySelectorAll(':scope > .gt-page[data-pg]'));
  }
  function visiblePages() { return pageElsAll(); }

  function redistribute(wide) {
    var pages = dataPages();
    if (!pages.length) return;
    var tiles = [].slice.call(S.gate.querySelectorAll('#gt-pages > .gt-page[data-pg] .gt-ch'));
    tiles.sort(function (a, b) {
      var ia = 99, ib = 99;
      var ka = a.getAttribute('data-k'), kb = b.getAttribute('data-k');
      for (var i = 0; i < ITEMS.length; i++) { if (ITEMS[i].k === ka) ia = i; if (ITEMS[i].k === kb) ib = i; }
      return ia - ib;
    });
    S.tiles = tiles;
    var sizes = wide ? [8, 8, 4] : [4, 4, 4, 4, 4];
    tiles.forEach(function (t) { if (t.parentNode) t.parentNode.removeChild(t); });
    var off = 0;
    for (var p = 0; p < pages.length; p++) {
      if (p < sizes.length) {
        pages[p].hidden = false;
        for (var n = 0; n < sizes[p] && off < tiles.length; n++, off++) pages[p].appendChild(tiles[off]);
      } else {
        pages[p].hidden = true;
      }
    }
    var pe = $('gt-pages');
    if (pe) { try { pe.scrollLeft = 0; } catch (e0) {} }
    S.page = 0;
    buildMyDots(sizes.length);
    setPage(0);
    activatePage(0);
  }

  function buildMyDots(n) {
    var box = $('rkl-dots');
    if (!box) return;
    box.innerHTML = '';
    for (var i = 0; i < n; i++) {
      (function (ix) {
        var b = el('button');
        b.type = 'button';
        b.setAttribute('aria-label', (ix + 1) + '번째 모니터 장');
        b.addEventListener('click', function (ev) { ev.preventDefault(); gotoPage(ix); });
        box.appendChild(b);
      })(i);
    }
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function pageRanges() {
    var sizes = S.wide ? [8, 8, 4] : [4, 4, 4, 4, 4];
    var out = [], off = 0;
    for (var i = 0; i < sizes.length; i++) { out.push([off + 1, off + sizes[i]]); off += sizes[i]; }
    return out;
  }

  function setPage(ix) {
    var pages = visiblePages();
    if (!pages.length) return;
    ix = Math.max(0, Math.min(pages.length - 1, ix));
    S.page = ix;
    var dots = $('rkl-dots');
    if (dots) {
      for (var i = 0; i < dots.children.length; i++) dots.children[i].classList.toggle('on', i === ix);
    }
    var rg = pageRanges();
    var cur = rg[ix] || rg[0];
    var cnt = $('rkl-wcnt');
    if (cnt) cnt.textContent = pad2(cur[0]) + '~' + pad2(cur[1]);
    var wsw = $('rkl-wsw');
    if (wsw) {
      var nxt = rg[ix + 1], prv = rg[ix - 1];
      if (S.wide) wsw.textContent = '‹ 좌우 스와이프 · 화살표로 09~20까지 ›';
      else if (nxt) wsw.textContent = '‹ 좌우 스와이프 ' + pad2(nxt[0]) + '~' + pad2(nxt[1]) + ' ›';
      else if (prv) wsw.textContent = '‹ 좌우 스와이프 ' + pad2(prv[0]) + '~' + pad2(prv[1]) + ' ›';
      else wsw.textContent = '';
    }
    var ht = $('rkl-htx');
    if (ht) {
      var nxt2 = rg[ix + 1];
      var names = '';
      if (nxt2) {
        var arr = [];
        for (var q = nxt2[0]; q <= nxt2[1]; q++) { var it = ITEMS[q - 1]; if (it) arr.push(it.chip); }
        names = arr.join(' · ');
        ht.textContent = pad2(cur[0]) + '~' + pad2(cur[1]) + ' · 좌우로 밀면 ' + pad2(nxt2[0]) + '~' + pad2(nxt2[1]) + (names ? ' (' + names + ')' : '');
      } else {
        var prv2 = rg[ix - 1];
        ht.textContent = pad2(cur[0]) + '~' + pad2(cur[1]) + (prv2 ? ' · 좌우로 밀면 ' + pad2(prv2[0]) + '~' + pad2(prv2[1]) : '');
      }
    }
    var hl = $('rkl-hl'), hr = $('rkl-hr');
    if (hl) hl.disabled = ix <= 0;
    if (hr) hr.disabled = ix >= pages.length - 1;
  }

  function gotoPage(ix, quiet) {
    var pe = $('gt-pages');
    if (!pe) return;
    var pages = visiblePages();
    ix = Math.max(0, Math.min(pages.length - 1, ix));
    try { pe.scrollTo({ left: ix * pe.clientWidth, behavior: quiet ? 'auto' : 'smooth' }); }
    catch (e) { pe.scrollLeft = ix * pe.clientWidth; }
    setPage(ix);
    activatePage(ix);
  }

  function isShownEl(v) {
    try {
      var r = v.getBoundingClientRect();
      return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < (window.innerHeight || 900);
    } catch (e) { return false; }
  }

  function activatePage(ix) {
    var pages = visiblePages();
    var pg = pages[ix];
    if (!pg) return;
    var vs = pg.querySelectorAll('video.gt-ch-v');
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      if (!v.getAttribute('src')) {
        var src = v.getAttribute('data-vid');
        if (src) {
          try { v.setAttribute('poster', src.replace(/\.mp4$/, '.jpg') + '?v=gv5'); } catch (eP) {}
          v.setAttribute('src', src + '?v=gv5');
        }
      }
      try { if (isShownEl(v)) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
    }
  }

  function bindScroll() {
    var pe = $('gt-pages');
    if (!pe || pe.__rklBound) return;
    pe.__rklBound = 1;
    pe.addEventListener('scroll', function () {
      if (S.scrollT) clearTimeout(S.scrollT);
      S.scrollT = setTimeout(function () {
        var w = pe.clientWidth || 1;
        var ix = Math.round(pe.scrollLeft / w);
        if (ix !== S.page) { S.page = ix; setPage(ix); activatePage(ix); }
      }, 80);
    }, { passive: true });
  }

  function tileOf(k) {
    if (!S.gate) return null;
    return S.gate.querySelector('#gt-pages > .gt-page .gt-ch[data-k="' + k + '"]');
  }
  function chipOf(k) {
    return $('rkl-chips') ? $('rkl-chips').querySelector('.rkl-chip[data-k="' + k + '"]') : null;
  }
  function pageOfTile(t) {
    var pg = t && t.closest ? t.closest('.gt-page') : null;
    return visiblePages().indexOf(pg);
  }

  /* ══ ③ 레이저 사각 줌 포커스 ═══════════════════════════════════════════ */
  function addLaserBits(tile) {
    if (tile.querySelector(':scope > .rkl-sweep')) return;
    ['tl', 'tr', 'bl', 'br'].forEach(function (c) {
      var b = el('span', 'rkl-br ' + c);
      b.setAttribute('aria-hidden', 'true');
      tile.appendChild(b);
    });
    var sw = el('i', 'rkl-sweep');
    sw.setAttribute('aria-hidden', 'true');
    tile.appendChild(sw);
    var lk = el('span', 'rkl-lock');
    lk.innerHTML = SVG.cross + '<span>레이저 조준 · LOCK</span>';
    tile.appendChild(lk);
  }
  function removeLaserBits(tile) {
    if (!tile) return;
    [].slice.call(tile.querySelectorAll(':scope > .rkl-br, :scope > .rkl-sweep, :scope > .rkl-lock')).forEach(function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
  }

  function showUser(text) {
    var uc = $('rkl-uchar'), tx = $('rkl-uchar-tx');
    if (!uc || !tx) return;
    var t = String(text == null ? '' : text).trim();
    if (t.length > 30) t = t.slice(0, 29) + '…';
    tx.textContent = t ? ('나 · “' + t + '”') : '나 · 듣고 있어요…';
    uc.hidden = false;
  }

  function paintWState() {
    var w = $('rkl-wstate');
    if (!w) return;
    var pre = S.wide ? '' : '레키 · 파란 파장 · ';
    if (S.listening) w.textContent = pre + '듣고 있어요';
    else if (S.laser && Date.now() < S.talkUntil) w.textContent = pre + '말하는 중';
    else w.textContent = pre + '말 걸어 보세요';
  }

  function speakOut(text) {
    try {
      if (window.rk607Muted && window.rk607Muted()) return;
      window._rkSpeakForceAt = Date.now() + 4500;
      if (typeof window.speak === 'function') { window.speak(text, 'ko-KR'); return; }
      if (typeof window.say === 'function') window.say(text);
    } catch (e) {}
  }

  function focus(k, text, opts) {
    opts = opts || {};
    if (!S.gate) return false;
    var it = BY_KEY[k];
    if (!it) return false;
    clearLaser(true);
    var tile = tileOf(k);
    if (!tile) return false;
    S.laser = k;
    decorateTiles(S.gate);
    var pi = pageOfTile(tile);
    if (pi >= 0 && pi !== S.page) gotoPage(pi, true);
    tile.classList.add('rkl-laser');
    addLaserBits(tile);
    var ch = chipOf(k);
    if (ch) {
      ch.classList.add('on');
      try { ch.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e0) {}
    }
    S.gate.classList.add('rkl-act');
    showUser(text || (it.name + ' 보여 줘'));
    var lb = $('rkl-lbub');
    if (lb) {
      lb.innerHTML = '<span class="rkl-tg" aria-hidden="true">' + SVG.cross + '</span>'
        + '<em>' + it.no + '번 ' + esc(it.name) + '</em>를 레이저로 잡아 열었습니다!';
      lb.hidden = false;
    }
    var sub = $('rkl-sub');
    if (sub) {
      sub.textContent = '레이저 사각 포커스로 ' + it.no + '번 모니터를 조준했어요 — 말로 시키면 화면이 바로 반응합니다.';
      sub.hidden = false;
    }
    S.talkUntil = Date.now() + 4200;
    paintWState();
    setTimeout(paintWState, 4400);
    if (opts.speak) speakOut(it.no + '번 ' + it.name + '를 레이저로 잡아 열었습니다!');
    return true;
  }

  function clearLaser(keepTalk) {
    if (!S.gate) return;
    [].slice.call(S.gate.querySelectorAll('.gt-ch.rkl-laser')).forEach(function (t) {
      t.classList.remove('rkl-laser');
      removeLaserBits(t);
    });
    S.laser = '';
    var on = S.gate.querySelector('.rkl-chip.on');
    if (on) on.classList.remove('on');
    if (!keepTalk) {
      var lb = $('rkl-lbub'); if (lb) { lb.hidden = true; lb.innerHTML = ''; }
      var sub = $('rkl-sub'); if (sub) sub.hidden = true;
      var uc = $('rkl-uchar'); if (uc) uc.hidden = true;
      S.gate.classList.remove('rkl-act');
      paintWState();
    }
  }

  /* ══ ④ 말·글로 명령이 들어오면 — 레이저 조준 ═══════════════════════════ */
  function onCmd(raw, from) {
    if (!S.ready || !S.gate) return false;
    var text = String(raw == null ? '' : raw).trim();
    if (!text) return false;
    var k = matchKey(text);
    if (!k) return false;
    if (gateFront()) {
      focus(k, text, { speak: (from === 'voice' || from === 'vs' || from === 'gate') });
      return true;            /* 대문에서는 시트를 바로 띄우지 않고 레이저로 잡아 보여 준다 */
    }
    /* 상담방·시트가 떠 있으면 하던 일은 그대로 두고, 대문 타일에도 조준 상태를 남긴다 */
    focus(k, text, { speak: false });
    return false;
  }

  function wrapSmart() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkl675) return;
    var w = function (raw, from) {
      var r;
      try { r = onCmd(raw, from); } catch (e) { r = false; }
      if (r === true) return true;
      return f.apply(this, arguments);
    };
    w.__rkl675 = 1;
    try { if (f.__rkMap710) w.__rkMap710 = 1; if (f.__rkRoom678) w.__rkRoom678 = 1; } catch (eCp) {}
    window.rkSmartCmd = w;
  }

  /* ── 대문에서 바로 듣기 (마이크 — 메뉴·업무가 아니면 상담방으로 넘긴다) ── */
  function startListen() {
    if (S.listening) return true;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return false;
    try {
      var rec = new SR();
      rec.lang = 'ko-KR';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      S.rec = rec;
      S.listening = true;
      S.heard = '';
      S.gate.classList.add('rkl-listen');
      S.gate.classList.add('rkl-act');
      showUser('');
      paintWState();
      rec.onresult = function (e) {
        var txt = '';
        for (var i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
        txt = String(txt || '').trim();
        if (txt) { S.heard = txt; showUser(txt); }
      };
      rec.onerror = function () { endListen(); };
      rec.onend = function () {
        var txt = S.heard || '';
        S.heard = '';
        endListen();
        if (txt) handleHeard(txt);
      };
      rec.start();
      return true;
    } catch (e) {
      S.listening = false; S.rec = null;
      if (S.gate) { S.gate.classList.remove('rkl-listen'); S.gate.classList.remove('rkl-act'); }
      return false;
    }
  }
  function stopListen() { try { if (S.rec) S.rec.stop(); } catch (e) {} }
  function endListen() {
    S.listening = false; S.rec = null;
    if (S.gate) S.gate.classList.remove('rkl-listen');
    paintWState();
  }
  function handleHeard(text) {
    /* v710 — 메인 모니터 가벼운 채널(유튜브·라디오·내 위치·CCTV·주변 검색·날씨)은 레이저 조준 뒤
       1번 메인 모니터로 올려 쏘고, 복잡한 서류·상담은 1:1 대화방으로 (rk-map-v710.js 가 이어 받는다) */
    try { if (typeof window.rkGateSay === 'function' && window.rkGateSay(text) === true) return; } catch (eGS) {}
    var k = matchKey(text);
    if (k) { focus(k, text, { speak: true }); return; }
    /* 메뉴·업무 명령이 아니면 — 기존 레키 음성 상담방으로 넘긴다 */
    try { if (typeof window.rkVsOpen === 'function') window.rkVsOpen(); } catch (e) {}
    setTimeout(function () {
      try {
        var inp = $('vt-in');
        if (inp) {
          inp.value = text;
          if (typeof window.rkVtSend === 'function') window.rkVtSend();
          else inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        }
      } catch (e2) {}
    }, 700);
  }

  /* ══ ⑤ 넓은 화면 전환 · 날씨 배지 자리 ════════════════════════════════ */
  function moveWx() {
    if (!S.gate) return;
    var slot = $('rkl-wxslot');
    if (!slot) return;
    var wx = document.getElementById('gt-wx');
    if (S.wide) {
      if (wx && wx.parentNode !== slot) slot.appendChild(wx);
      var dups = slot.querySelectorAll('.gt-wx');
      for (var i = 0; i < dups.length; i++) if (dups[i] !== wx && dups[i].parentNode) dups[i].parentNode.removeChild(dups[i]);
    } else {
      var sg = S.gate.querySelector('.gt-slogan');
      if (wx && sg && wx.parentNode !== sg) sg.appendChild(wx);
    }
  }

  function paintHeaderSub() {
    if (!S.gate) return;
    var em = S.gate.querySelector('.gt-hd-tx em');
    if (em && /24\s*시간/.test(em.textContent || '')) em.textContent = '24시긴급출동 · rekka24h.kr';
  }

  /* v680 — 좌우 화살표를 카드 «글씨 띠»가 아니라 첫 줄 썸네일 띠 가운데에 둔다(폰·PC 공통) */
  function placeArrows() {
    if (!S.gate) return;
    try {
      var wall = S.gate.querySelector('.gt-wall');
      var pages = $('gt-pages');
      if (!wall || !pages) return;
      var card = pages.querySelector('.gt-page:not([hidden]) .gt-ch');
      if (!card) return;
      var scr = card.querySelector('.gt-ch-scr');
      var arws = wall.querySelectorAll('.gt-arw');
      if (!scr || !arws.length) return;
      var wr = wall.getBoundingClientRect(), sr = scr.getBoundingClientRect();
      if (!sr.height) return;
      var ah = arws[0].offsetHeight || 28;
      var top = Math.round(sr.top - wr.top + sr.height / 2 - ah / 2);
      if (!isFinite(top) || top < 0) return;
      for (var i = 0; i < arws.length; i++) arws[i].style.top = top + 'px';
    } catch (e) {}
  }

  function applyLayout() {
    if (!S.gate) return;
    var wide = false;
    try { wide = window.matchMedia(WIDE_MQ).matches; } catch (e) { wide = window.innerWidth >= 768; }
    var changed = (S.wide !== wide);
    S.wide = wide;
    S.gate.classList.toggle('rkl-wide', wide);
    if (changed || !S.gate.__rklLaid) {
      S.gate.__rklLaid = 1;
      redistribute(wide);
    }
    moveWx();
    paintHeaderSub();
    paintWState();
    placeArrows();
  }

  /* ══ ⑥ 시작 ═══════════════════════════════════════════════════════════ */
  function init() {
    if (S.ready) return true;
    var g = $('rk-gate');
    if (!g) return false;
    if (!g.querySelector('.gt-ch') || !g.querySelector('.gt-hello')) return false;
    S.ready = 1;
    S.gate = g;
    g.classList.add('rkl675');

    buildMLabel(g);
    buildWallHead(g);
    buildHint(g);
    buildDock(g);
    buildWideBits(g);
    buildTalk(g);
    decorateTiles(g);
    bindScroll();
    applyLayout();
    wrapSmart();
    placeArrows();
    setTimeout(placeArrows, 350);
    setTimeout(placeArrows, 1200);
    try { window.addEventListener('resize', placeArrows); } catch (ePR) {}
    try { window.addEventListener('orientationchange', function () { setTimeout(placeArrows, 280); }); } catch (ePO) {}

    try {
      window.matchMedia(WIDE_MQ).addEventListener('change', applyLayout);
    } catch (eM) {
      try { window.matchMedia(WIDE_MQ).addListener(applyLayout); } catch (eM2) {}
      window.addEventListener('resize', applyLayout);
    }

    /* 다른 모듈이 늦게 붙는 것들(회의 모드 단추 · 날씨 배지 · 명령 입구)을 따라간다 */
    var n = 0;
    var iv = setInterval(function () {
      wrapSmart();
      moveWx();
      paintHeaderSub();
      try { watchTv(); } catch (e0) {}
      try { decorateTiles(g); } catch (e1) {}
      try { placeArrows(); } catch (e2) {}
      var hello = g.querySelector('.gt-hello');
      var meet = $('gt-meet'), vcol = $('rkl-vcol');
      if (hello && meet && vcol && meet.parentNode !== vcol) vcol.insertBefore(meet, vcol.firstChild);
      if (++n > 50) clearInterval(iv);
    }, 400);

    return true;
  }

  var tries = 0;
  (function waitGate() {
    if (init()) return;
    if (++tries < 400) setTimeout(waitGate, 150);
  })();

  /* 바깥에서도 부를 수 있게 (검증·음성 연결) */
  window.rkLaser675 = {
    items: ITEMS,
    match: matchKey,
    focus: function (kOrNo, text, opts) {
      var k = kOrNo;
      if (typeof kOrNo === 'number') k = (ITEMS[kOrNo - 1] || {}).k || '';
      else if (BY_KEY[kOrNo]) k = kOrNo;
      else {
        k = matchKey(kOrNo);
      }
      return focus(k, text || (BY_KEY[k] ? BY_KEY[k].name + ' 보여 줘' : ''), opts || {});
    },
    clear: function () { clearLaser(false); },
    listen: startListen,
    goto: gotoPage,
    state: function () {
      return { ready: !!S.ready, wide: S.wide, page: S.page, laser: S.laser, dockFold: S.dockFold, listening: S.listening };
    }
  };
})();
