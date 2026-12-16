/* ══════════════════════════════════════════════════════════════════════════
   v723 — 대문 「멀티비전」 3단계 화면 나누기

   사장님 확정 지시
     #106146  "화면 두번터치하면 밑에 통으로쓰자 상하버젼"
     #106163  "3번하면 위에화면 2분활"
     #106174  "기본 3개는 한 화면 써도될듯"
     #106185  "위에서도 숨기기도 하고"
     #106198  "렉키한테도 알려줘"
     #106207  "사용법 물어 볼수도 있으니"

   · 1번 터치 — 위쪽 1번 메인 모니터(#rk-tv611)에 그 채널이 뜬다(기존 그대로).
   · 2번 터치 — 아래 2×2 네 칸이 «하나의 큰 하단 모니터(통화면)»로 합쳐져
                위 1번 모니터 + 아래 통화면 = 상·하 2분할. 아래 칸에서 그 메뉴의
                실제 기능 화면(계산기·세금계산서·구난동의서·AI 카메라·CCTV·모임방·
                실시간 위치·라디오·레키 상담 등)을 그대로 조작한다.
   · 3번 터치 — 위 1번 모니터까지 좌·우 2분할(왼쪽 지금 채널 · 오른쪽 새 화면)
                → 위 2개 + 아래 1개 = 3화면 동시 실행.
   · 위 모니터 [접기] — 위 화면을 얇은 한 줄로 접어 아래 통화면을 넓게 쓰고,
                [펼치기] 한 번으로 되돌린다.
   · [⛶ 전체] — 하단 통화면을 화면 전체로. [1칸]·[2×2] — 위 2분할 해제 / 격자 복귀.

   · 높이는 황금비(위 38.2% : 아래 61.8%)로 잡아 폰(393×852)에서도 3화면이
     스크롤 없이 한 화면에 들어온다.
   · 말로도 된다 — window.rkGateLayoutSet('grid' | 'top' | 'bottom-full' |
     'top-2split' | 'top-hide' | 'top-show' | 'full' | 'full-off')
   이모지 금지 — 그림문자 없이 SVG/도형만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkMV723) return;
  window.__rkMV723 = 1;

  var GOLD = 0.382;          /* 황금비 — 위 38.2% : 아래 61.8% */
  var HDB = 27;              /* 아래 통화면 머리줄 높이(px) */
  var HDT = 23;              /* 위 오른쪽 칸 머리줄 높이(px) */
  var GAP = 4;               /* 통화면 테두리와 화면 사이 여백 */
  var GUT = 14;              /* v736 — 칸 맨 아래 «경계 손잡이 여백»(입력창을 덮지 않게) */
  var TOPPAD = 12;           /* v736 — 위 화면 아래에 두는 «경계 손잡이 여백» */

  /* 단계 이름 — 0/1=기본 격자, 2=상하 2분할, 3=위 2분할 + 아래 통화면 */
  var STEP = { grid: 0, top: 1, 'bottom-full': 2, 'top-2split': 3 };

  var MV = {
    step: 0, fold: false, full: false, on: false, tick: 0,
    key: { topR: '', bot: '' },
    host: { topR: null, bot: null },
    orig: { topR: null, bot: null },
    wait: { topR: 0, bot: 0 },
    lastOv: ''
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }
  function rectOf(el) { try { return el ? el.getBoundingClientRect() : null; } catch (e) { return null; } }
  function gate() { return $('rk-gate'); }
  function gateFront() {
    var g = gate();
    if (!g || g.hidden) return false;
    var rkm = $('rkm'); if (rkm && !rkm.hidden) return false;
    var apps = $('rk-apps'); if (apps && !apps.hidden) return false;
    return true;
  }

  var SVG = {
    x: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    one: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.4"/><path d="M12 5v14"/></svg>',
    full: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M20 9V5.6A1.6 1.6 0 0 0 18.4 4H15"/><path d="M4 15v3.4A1.6 1.6 0 0 0 5.6 20H9"/></svg>',
    grid: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.2" y="3.2" width="7.6" height="7.6" rx="1.6"/><rect x="13.2" y="3.2" width="7.6" height="7.6" rx="1.6"/><rect x="3.2" y="13.2" width="7.6" height="7.6" rx="1.6"/><rect x="13.2" y="13.2" width="7.6" height="7.6" rx="1.6"/></svg>',
    fold: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 9l7-5 7 5"/><path d="M5 15l7 5 7-5"/></svg>',
    up: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6"/></svg>'
  };

  /* ══ ① 판 만들기 ═════════════════════════════════════════════════════ */
  function build() {
    var g = gate(); if (!g) return false;
    var wall = g.querySelector('.gt-wall'), stage = g.querySelector('.gt-stage'), top = g.querySelector('.gt-top');
    if (!wall || !stage || !top) return false;

    /* ── 아래 통화면(2×2 네 칸 자리를 통째로 쓰는 한 화면) ── */
    if (!$('rkmv-bot')) {
      var bot = document.createElement('section');
      bot.id = 'rkmv-bot';
      bot.className = 'rkmv-bot';
      bot.hidden = true;
      bot.setAttribute('role', 'region');
      bot.setAttribute('aria-label', '아래 통화면 — 이 칸에서 메뉴를 그대로 씁니다');
      bot.innerHTML = '<div class="rkmv-empty" id="rkmv-empty">'
        + '<b>아래 통화면</b>'
        + '<span>2×2 카드를 두 번 터치하면 그 메뉴의 화면이 이 칸에 열립니다.</span>'
        + '</div>';
      wall.appendChild(bot);
    }

    /* ── 아래 통화면 머리줄 — 화면(시트) 위에 떠야 해서 body 바로 아래 고정 ── */
    if (!$('rkmv-hd-b')) {
      var hd = document.createElement('div');
      hd.id = 'rkmv-hd-b';
      hd.className = 'rkmv-hd rkmv-hd-b';
      hd.hidden = true;
      hd.setAttribute('role', 'toolbar');
      hd.setAttribute('aria-label', '아래 통화면 조작 — 위 화면 접기 · 1칸으로 · 전체화면 · 2×2 복귀');
      hd.innerHTML = '<span class="rkmv-lb"><i></i><b>아래 통화면</b><em id="rkmv-nm-b"></em></span>'
        + '<span class="rkmv-sp"></span>'
        + '<button type="button" class="rkmv-btn" id="rkmv-fold" aria-label="위 1번 모니터 접기 — 접으면 아래 통화면이 넓어집니다">' + SVG.fold + '<span>접기</span></button>'
        + '<button type="button" class="rkmv-btn" id="rkmv-one" aria-label="위 2분할을 1칸으로 되돌리기">' + SVG.one + '<span>1칸</span></button>'
        + '<button type="button" class="rkmv-btn" id="rkmv-full" aria-label="아래 통화면 전체화면 — 화면 전체로 크게">' + SVG.full + '<span>전체</span></button>'
        + '<button type="button" class="rkmv-btn rkmv-btn-x" id="rkmv-grid" aria-label="2×2 복귀 — 원래 네 칸 카드 격자로 돌아갑니다">' + SVG.grid + '<span>2×2</span></button>';
      document.body.appendChild(hd);
    }

    /* ── 위 오른쪽 칸(3번 터치) ── */
    if (!$('rkmv-t2')) {
      var t2 = document.createElement('section');
      t2.id = 'rkmv-t2';
      t2.className = 'rkmv-t2';
      t2.hidden = true;
      t2.setAttribute('role', 'region');
      t2.setAttribute('aria-label', '위 2분할 오른쪽 화면 — 새로 연 메뉴');
      stage.appendChild(t2);
    }
    if (!$('rkmv-hd-t')) {
      var ht = document.createElement('div');
      ht.id = 'rkmv-hd-t';
      ht.className = 'rkmv-hd rkmv-hd-t';
      ht.hidden = true;
      ht.setAttribute('role', 'toolbar');
      ht.setAttribute('aria-label', '위 2분할 오른쪽 화면 조작');
      ht.innerHTML = '<span class="rkmv-lb"><b>위 2번</b><em id="rkmv-nm-t"></em></span>'
        + '<span class="rkmv-sp"></span>'
        + '<button type="button" class="rkmv-btn rkmv-btn-x" id="rkmv-tx" aria-label="위 2분할 오른쪽 화면 닫기 — 1칸으로">' + SVG.x + '<span>닫기</span></button>';
      document.body.appendChild(ht);
    }

    /* ── 위 모니터 접었을 때의 얇은 한 줄 ── */
    if (!$('rkmv-tb')) {
      var tb = document.createElement('div');
      tb.id = 'rkmv-tb';
      tb.className = 'rkmv-tb';
      tb.hidden = true;
      tb.innerHTML = '<span class="rkmv-tb-lb"><i></i><b>1번 메인 모니터 접힘</b></span>'
        + '<span class="rkmv-sp"></span>'
        + '<button type="button" class="rkmv-btn" id="rkmv-show" aria-label="위 1번 모니터 펼치기 — 접었던 화면을 다시 켭니다">' + SVG.up + '<span>펼치기</span></button>';
      top.insertBefore(tb, top.firstChild);
    }

    bindOnce();
    return true;
  }

  function bindOnce() {
    var g = gate(); if (!g || g.__rkmvBound) return;
    g.__rkmvBound = 1;
    function on(id, fn) { var b = $(id); if (b && !b.__rkmv) { b.__rkmv = 1; b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); fn(); }); } }
    on('rkmv-fold', function () { set('top-hide'); });
    on('rkmv-show', function () { set('top-show'); });
    on('rkmv-one', function () {
      if (MV.step >= 3) { set('bottom-full'); toast('위 2분할을 1칸으로 되돌렸습니다.'); }
      else { set('top-2split', ''); toast('위 화면을 좌·우 2분할로 나눴습니다 — 오른쪽 칸에 열 메뉴를 터치하세요.'); }
    });
    on('rkmv-tx', function () { set('bottom-full'); });
    on('rkmv-grid', function () { set('grid'); });
    on('rkmv-full', function () {
      MV.full = !MV.full;
      var b = $('rkmv-full');
      if (b) b.classList.toggle('on', MV.full);
      layout(true);
      toast(MV.full ? '아래 통화면을 전체화면으로 넓혔습니다.' : '전체화면을 닫았습니다.');
    });
    /* 하단 독 [뒤로가기] 는 나눈 화면을 한 단계씩 되돌린다 */
    var back = $('gt-b-back');
    if (back && !back.__rkmv) {
      back.__rkmv = 1;
      back.addEventListener('click', function () {
        if (MV.step >= 3) { set('bottom-full'); return; }
        if (MV.step === 2) { set('grid'); }
      }, true);
    }
  }

  /* ══ ② 열린 화면(시트) 찾기 ══════════════════════════════════════════ */
  function visibleOverlays() {
    var out = [];
    var vw = window.innerWidth || 1, vh = window.innerHeight || 1;
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      var e = kids[i];
      if (!e || !e.tagName) continue;
      if (!/^(DIV|SECTION|ASIDE|MAIN|FORM)$/.test(e.tagName)) continue;
      if (e.id === 'rk-gate' || e.id === 'page1' || e.id === 'rk-boot-veil') continue;
      if (e.id === 'rk-perm' || e.id === 'rk-gate-back' || e.id === 'rk-toast') continue;   /* 권한 창·안내는 메뉴 화면이 아니다 */
      if (e.id && e.id.indexOf('rkmv-') === 0) continue;
      if (e.classList && e.classList.contains('rkmv-host')) continue;
      /* 메뉴 화면(시트·개별창)만 — 페이지 본문·배경은 빼고 */
      var cls2 = (e.className && typeof e.className === 'string') ? e.className : '';
      var isSheet = !!(e.id && /sheet|view|doc|-vs$|^rk-|^rkd-|^rkl-|^cctv|^cam-|^guide|^radio|^dsp|^call|^ton/.test(e.id))
        || /(^|[\s-])sheet([\s-]|$)/.test(cls2) || /fold-view|reg-sheet|dsp-sheet/.test(cls2)
        || (e.getAttribute && e.getAttribute('role') === 'dialog' && e.getAttribute('aria-modal') === 'true');
      if (!isSheet) continue;
      if (e.hidden) continue;
      var cs; try { cs = getComputedStyle(e); } catch (e0) { continue; }
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
      var r = rectOf(e); if (!r) continue;
      if (r.width * r.height < vw * vh * 0.14) continue;
      out.push({ el: e, z: parseInt(cs.zIndex, 10) || 0, area: r.width * r.height });
    }
    return out;
  }
  function sig(list) {
    return list.map(function (o) { return (o.el.id || o.el.className || '?') + ':' + o.z; }).join('|');
  }

  /* 앱이 스스로 닫는 문 — 시트마다 제 정리 함수를 부른다(영상·위치·마이크를 남기지 않게) */
  var CLOSER = {
    'cctv-sheet': ['rkCctvClose'], 'cam-sheet': ['rkCamClose'], 'rk-vs': ['rkVsEnd'],
    'rkl-sheet': ['rkLocHide'], 'customer-reg-sheet': ['closeCustReg'], 'partner-reg-sheet': ['closePartnerReg'],
    'shop-search-sheet': ['closeShopSearch'], 'rk-now-sheet': ['rkNowClose'], 'rk-fleet-sheet': ['closeFleet'],
    'group-loc-sheet': ['rkGrpClose'], 'admin-sheet': ['closeAdminSheet'], 'guide-sheet': ['closeGuideSheet'],
    'prt-benefit-sheet': ['closePrtBenefit'], 'radio-sheet': ['closeRadioSheet'], 'call-ask': ['closeCallAsk'],
    'dsp-sheet': ['rkDspClose'], 'wx-sheet': ['closeWxSheet'], 'rkyo': ['rkYtClose']
  };
  function closeOverlay(el) {
    if (!el || el === document.body) return false;
    var id = el.id || '';
    var fn = CLOSER[id];
    if (fn) {
      for (var i = 0; i < fn.length; i++) {
        try { if (typeof window[fn[i]] === 'function') { window[fn[i]](); return true; } } catch (e0) {}
      }
    }
    /* 앱의 층 닫기(rkb-eager 의 LAYERS) — 시트마다 정해진 방식으로 닫는다 */
    try { if (window.rkLayersClose && id) window.rkLayersClose('#' + id); } catch (e1) {}
    try { el.hidden = true; } catch (e2) {}
    try { document.body.classList.remove('cctv-open', 'rg-open', 'rkl-open', 'vs-open', 'chatting', 'cam-open', 'fold-open'); } catch (e3) {}
    return true;
  }

  /* ══ ③ 메뉴의 실제 기능 열기 ════════════════════════════════════════ */
  /* 기능 창을 열면 앱이 대문을 내리고(rkGateHide) 모든 영상을 멈춘다 —
     이 칸에서는 대문·위 모니터가 살아 있어야 하므로 그 동안만 잠긴다 */
  function guardHide(ms) {
    var orig = window.rkGateHide;
    if (typeof orig !== 'function' || orig.__rkmvGuard) return;
    var w = function () { return false; };
    w.__rkmvGuard = 1;
    window.rkGateHide = w;
    setTimeout(function () { if (window.rkGateHide === w) window.rkGateHide = orig; }, ms || 2200);
  }
  function tvNow() {
    try { return (window.rkTV611 && window.rkTV611.state) ? window.rkTV611.state() : null; } catch (e) { return null; }
  }
  function keepTopChannel() {
    var s = tvNow();
    if (!s || !MV.topCh) return;
    if (!s.open || s.ch !== MV.topCh) {
      try { if (window.rkTV611 && window.rkTV611.play) window.rkTV611.play(MV.topCh); } catch (e0) {}
    }
  }

  function openFeature(k) {
    guardHide(2400);
    var ok = false;
    try {
      if (typeof window.rkMenuRunKey === 'function') ok = !!window.rkMenuRunKey(k);
    } catch (e0) { ok = false; }
    if (!ok) {
      try {
        /* 옛 경로 — 메뉴 안내 → 바로 실행 (안내 화면이 잠깐 떠도 이 칸에는 기능 화면이 온다) */
        var origEnd = window.rkVsEnd;
        try { window.rkVsEnd = function () { return false; }; } catch (e1) {}
        try {
          if (typeof window.rkMenuOpenKey === 'function' && window.rkMenuOpenKey(k, 'gate')) {
            if (typeof window.rkMenuRun === 'function') window.rkMenuRun();
            ok = true;
          }
        } finally { try { window.rkVsEnd = origEnd; } catch (e2) {} }
      } catch (e3) { ok = false; }
    }
    return ok;
  }

  /* ══ ④ 칸에 화면 얹기 ═══════════════════════════════════════════════ */
  function geom(cell) {
    if (cell === 'bot') {
      var b = $('rkmv-bot'); if (!b || b.hidden) return null;
      var r = rectOf(b); if (!r || r.height < 40) return null;
      /* v736 — 칸 맨 아래 GUT 만큼은 «경계 손잡이» 자리로 비워 둔다.
         그래야 화면 안 맨 아래 입력창(글로 적어도 됩니다)을 손잡이가 덮지 않는다. */
      return { top: r.top + HDB, left: r.left + GAP, w: r.width - GAP * 2, h: r.height - HDB - GAP - GUT };
    }
    var t = $('rkmv-t2'); if (!t || t.hidden) return null;
    var q = rectOf(t); if (!q || q.height < 40) return null;
    return { top: q.top + HDT, left: q.left + GAP, w: q.width - GAP * 2, h: q.height - HDT - GAP };
  }

  function place(el, g) {
    if (!el || !g || g.w < 40 || g.h < 40) return false;
    var s = el.style;
    s.setProperty('position', 'fixed', 'important');
    s.setProperty('top', Math.round(g.top) + 'px', 'important');
    s.setProperty('left', Math.round(g.left) + 'px', 'important');
    s.setProperty('right', 'auto', 'important');
    s.setProperty('bottom', 'auto', 'important');
    s.setProperty('width', Math.round(g.w) + 'px', 'important');
    s.setProperty('height', Math.round(g.h) + 'px', 'important');
    s.setProperty('max-height', 'none', 'important');
    s.setProperty('margin', '0', 'important');
    s.setProperty('border-radius', '12px', 'important');
    s.setProperty('overflow', 'hidden', 'important');
    s.setProperty('transform', 'translateZ(0)', 'important');   /* 시트 안의 position:fixed 막대(하단 줄·버튼)도 이 칸 안에 붙게 */
    s.setProperty('z-index', '620', 'important');
    return true;
  }

  function hostInto(cell, el, k) {
    if (!el) return false;
    MV.orig[cell] = { style: el.getAttribute('style'), cls: el.getAttribute('class') };
    MV.host[cell] = el;
    MV.key[cell] = k || '';
    try { el.classList.add('rkmv-host'); } catch (e0) {}
    try { el.setAttribute('data-rkmv-cell', cell); } catch (e1) {}
    /* 시트 자체 여백·배경이 칸을 넘지 않게 */
    sync(true);
    var nm = (k && window.RK_MENU610) ? menuName(k) : '';
    var t = $(cell === 'bot' ? 'rkmv-nm-b' : 'rkmv-nm-t');
    if (t) t.textContent = nm ? ('· ' + nm) : '';
    var em = $('rkmv-empty'); if (em) em.hidden = true;
    /* 기능을 열면 앱이 대문을 내리는 경우가 있다 — 이 칸에서는 대문이 깔려 있어야 하므로 다시 올린다 */
    setTimeout(function () {
      keepTopChannel();
      var g = gate();
      if (MV.step >= 2 && g && g.hidden) { try { if (window.rkGateShow) window.rkGateShow(); } catch (e0) {} }
      layout(true);
    }, 60);
    setTimeout(function () {
      keepTopChannel();
      var g = gate();
      if (MV.step >= 2 && g && g.hidden) { try { if (window.rkGateShow) window.rkGateShow(); } catch (e0) {} }
      layout(true);
    }, 320);
    setTimeout(keepTopChannel, 900);
    return true;
  }

  function menuName(k) {
    try {
      var list = window.RK_MENU610 || [];
      for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i].t || '';
    } catch (e) {}
    return '';
  }

  function unhost(cell) {
    var el = MV.host[cell]; if (!el) { MV.key[cell] = ''; return null; }
    try { el.classList.remove('rkmv-host'); } catch (e0) {}
    try { el.removeAttribute('data-rkmv-cell'); } catch (e1) {}
    var o = MV.orig[cell];
    if (o) {
      try { if (o.style == null) el.removeAttribute('style'); else el.setAttribute('style', o.style); } catch (e2) {}
      try { if (o.cls == null) el.removeAttribute('class'); else el.setAttribute('class', o.cls); } catch (e3) {}
    }
    MV.host[cell] = null; MV.orig[cell] = null; MV.key[cell] = '';
    return el;
  }

  function closeCell(cell) {
    var el = unhost(cell);
    if (el) closeOverlay(el);
  }

  /* 기능을 열고 → 새로 뜬 화면을 그 칸에 얹는다(최대 2.6초 기다림) */
  function fill(cell, k) {
    if (!k) return false;
    closeCell(cell);
    var before = sig(visibleOverlays());
    MV.lastOv = before;
    var ok = openFeature(k);
    if (!ok) {
      note(cell, '이 메뉴는 지금 이 칸에서 열리지 않아요 — 2×2로 돌아가 카드를 터치해 주세요.');
      return false;
    }
    MV.key[cell] = k;
    var t0 = Date.now(), n = 0;
    var other = (cell === 'bot' ? 'topR' : 'bot');
    var timer = setInterval(function () {
      n++;
      var list = visibleOverlays();
      var now = sig(list);
      if (now !== before && list.length) {
        clearInterval(timer);
        /* 가장 위(z 큰 것) · 앱의 정식 시트를 우선 */
        list.sort(function (a, b) { return (b.z - a.z) || 0; });
        var pick = list[0];
        for (var i = 0; i < list.length; i++) { if (list[i].el.id && CLOSER[list[i].el.id]) { pick = list[i]; break; } }
        hostInto(cell, pick.el, k);
      } else if (Date.now() - t0 > 3600) {
        clearInterval(timer);
        /* 새 화면 감지가 늦는 메뉴(CCTV·문서처럼 첫 로딩이 느린 것) — 지금 떠 있는 것 중
           다른 칸에 안 얹힌 화면을 그대로 이 칸에 올린다 */
        var cand = visibleOverlays().filter(function (o) { return o.el !== MV.host[other]; });
        if (cand.length) {
          cand.sort(function (a, b) { return (b.z - a.z) || 0; });
          hostInto(cell, cand[0].el, k);
        } else if (MV.step >= 2) {
          note(cell, '이 메뉴는 위 1번 모니터에서 열립니다 — 카드 한 번 터치로 띄워 주세요.');
        }
      }
    }, 130);
    return true;
  }

  function note(cell, msg) {
    var em = $('rkmv-empty');
    if (!em || cell !== 'bot') return;
    em.hidden = false;
    em.innerHTML = '<b>아래 통화면</b><span>' + esc(msg) + '</span>';
  }

  /* ══ ⑤ 배치 ═════════════════════════════════════════════════════════ */
  function clearLayout() {
    var g = gate(); if (!g) return;
    var top = g.querySelector('.gt-top'), wall = g.querySelector('.gt-wall');
    if (top) { top.style.height = ''; top.style.flex = ''; top.style.minHeight = ''; }
    if (wall) { wall.style.flex = ''; wall.style.minHeight = ''; }
    g.classList.remove('rkmv-on', 'rkmv-2', 'rkmv-3', 'rkmv-fold', 'rkmv-full');
  }

  function layout(force) {
    var g = gate(); if (!g) return;
    if (MV.step < 2) { clearLayout(); positionFrames(); return; }
    var top = g.querySelector('.gt-top'), wall = g.querySelector('.gt-wall'), body = g.querySelector('.gt-body');
    if (!top || !wall || !body) return;

    g.classList.add('rkmv-on');
    g.classList.toggle('rkmv-2', MV.step === 2);
    g.classList.toggle('rkmv-3', MV.step === 3);
    g.classList.toggle('rkmv-fold', MV.fold);
    g.classList.toggle('rkmv-full', MV.full);

    /* 넓은 화면(PC·태블릿)은 상하가 아니라 «좌우 2분할» — 왼쪽 위 1번 모니터 · 오른쪽 아래 통화면 */
    var wide = (window.innerWidth >= 900) && !MV.full;
    g.classList.toggle('rkmv-wide', wide);
    if (wide) {
      top.style.height = ''; top.style.flex = ''; top.style.minHeight = '';
      wall.style.flex = ''; wall.style.minHeight = '';
      try { g.style.setProperty('--rkmv-colw', (MV.colW || 52) + '%'); } catch (eW) {}
      ensureGrips();
      positionFrames(); sync(false); syncHead(); posGrips();
      return;
    }
    try { g.style.removeProperty('--rkmv-colw'); } catch (eW2) {}

    /* 위·아래 높이 — 황금비(손으로 늘린 높이가 있으면 그 높이). 접었으면 내용 높이만, 전체화면이면 위는 0 */
    var bh = body.clientHeight || (window.innerHeight - 120);
    var topH;
    if (MV.full) topH = 0;
    else if (MV.fold) topH = -1;                      /* 내용 높이(auto) */
    else if (MV.hTop) topH = Math.max(96, Math.min(bh - 152, Math.round(MV.hTop)));
    else topH = Math.max(150, Math.min(bh - 190, Math.round(bh * GOLD)));
    /* v736 — 위 칸 안의 레키·마이크·파형이 칸 밖으로 넘쳐 «아래 통화면 머리줄»에
       가려지지 않도록, 위 칸이 실제로 담고 있는 내용 높이만큼은 반드시 확보한다. */
    if (topH > 0) {
      var need = topNeedH(top, bh);
      if (need > topH) topH = need;
      topH = Math.min(topH, Math.max(150, bh - 152));
    }

    if (topH < 0) { top.style.height = ''; top.style.flex = '0 0 auto'; }
    else { top.style.height = Math.round(topH) + 'px'; top.style.flex = '0 0 auto'; }
    wall.style.flex = '1 1 auto'; wall.style.minHeight = '0';
    ensureGrips();
    positionFrames();
    sync(false);
    syncHead();
    posGrips();
  }

  /* v736 — 위 칸(.gt-top)이 «넘치지 않고» 담아야 하는 높이를 잰다.
     레키 무대(min-height) + 마이크/파형 줄(.gt-hello) + 간격 + 경계 손잡이 여백(TOPPAD).
     현재 높이를 다시 재면 늘어난 만큼 또 늘어나는 되먹임이 생기므로,
     무대의 min-height 처럼 «변하지 않는 값»만으로 계산한다. */
  function topNeedH(top, bh) {
    if (!top) return 0;
    var stage = top.querySelector('.gt-stage');
    var hello = top.querySelector('.gt-hello');
    var cs = null, ts = null;
    try { cs = stage ? getComputedStyle(stage) : null; ts = getComputedStyle(top); } catch (e0) { return 0; }
    var minH = cs ? (parseFloat(cs.minHeight) || 0) : 0;
    if (!(minH > 0)) minH = 200;
    var gap = ts ? (parseFloat(ts.rowGap) || 0) : 6;
    var hh = 0;
    if (hello) { var q = rectOf(hello); if (q && q.height > 4) hh = q.height; }
    if (!hh) return 0;
    var need = Math.ceil(minH + hh + gap + TOPPAD);
    var cap = Math.max(150, (bh || 700) - 152);
    return Math.min(need, cap);
  }

  function syncHead() {
    var one = $('rkmv-one');
    if (one) { var sp = one.querySelector('span'); if (sp) sp.textContent = MV.step >= 3 ? '1칸' : '2분할'; }
    var full = $('rkmv-full'); if (full) full.classList.toggle('on', MV.full);
    buildPick();
  }

  function positionFrames() {
    /* 아래 통화면 머리줄 — 판 위쪽에 딱 붙인다 */
    var hd = $('rkmv-hd-b'), bot = $('rkmv-bot');
    if (hd) {
      var on = MV.step >= 2;
      hd.hidden = !on;
      if (on && bot) {
        var r = rectOf(bot);
        if (r) {
          hd.style.left = Math.round(r.left) + 'px';
          hd.style.top = Math.round(r.top) + 'px';
          hd.style.width = Math.round(r.width) + 'px';
        }
      }
    }
    var ht = $('rkmv-hd-t'), t2 = $('rkmv-t2');
    if (ht) {
      var on2 = MV.step >= 3;
      ht.hidden = !on2;
      if (on2 && t2) {
        var q = rectOf(t2);
        if (q) {
          ht.style.left = Math.round(q.left) + 'px';
          ht.style.top = Math.round(q.top) + 'px';
          ht.style.width = Math.round(q.width) + 'px';
        }
      }
    }
  }

  function sync(forceReposition) {
    if (MV.step < 2) return;
    ['bot', 'topR'].forEach(function (cell) {
      var el = MV.host[cell]; if (!el) return;
      var g = geom(cell);
      if (g) place(el, g);
    });
    /* 판(칸)이 움직였으면 매번 다시 맞춘다 */
    positionFrames();
    posGrips();
  }

  /* ══ ⑤-2 아래로 쓸어내려 늘리기(#106342) — 모든 분할 화면 아래 경계에 고무줄 손잡이 ══ */
  var DR = { on: 0, which: '', y0: 0, h0: 0, id: null, moved: 0 };

  function ensureGrips() {
    if (!build()) return false;
    if (!$('rkmv-gA')) {
      ['rkmv-gA', 'rkmv-gB'].forEach(function (id) {
        var b = document.createElement('div');
        b.id = id;
        b.className = 'rkmv-grip';
        b.hidden = true;
        b.setAttribute('role', 'slider');
        b.setAttribute('aria-label', id === 'rkmv-gA' ? '위 화면 높이 조절 — 아래로 쓸어내리면 위 화면이 커집니다' : '아래 통화면 높이 조절 — 아래로 쓸어내리면 통화면이 커집니다');
        b.innerHTML = '<i></i>';
        document.body.appendChild(b);
        b.addEventListener('pointerdown', gripDown);
      });
      var gv = document.createElement('div');
      gv.id = 'rkmv-gV';
      gv.className = 'rkmv-grip rkmv-grip-v';
      gv.hidden = true;
      gv.setAttribute('role', 'slider');
      gv.setAttribute('aria-label', '좌우 폭 조절 — 오른쪽으로 끌면 왼쪽 화면이 넓어집니다');
      gv.innerHTML = '<i></i>';
      document.body.appendChild(gv);
      gv.addEventListener('pointerdown', gripDown);
      window.addEventListener('pointermove', gripMove, { capture: true, passive: false });
      window.addEventListener('pointerup', gripUp, true);
      window.addEventListener('pointercancel', gripUp, true);
    }
    return true;
  }

  function avail() {
    var g = gate(); var body = g ? g.querySelector('.gt-body') : null;
    return (body && body.clientHeight) || (window.innerHeight - 120);
  }
  function topHNow() {
    var g = gate();
    var top = g ? g.querySelector('.gt-top') : null;
    if (!top) return 0;
    var r = rectOf(top);
    return r ? r.height : 0;
  }
  function setTopPx(px, snapFull) {
    var g = gate(); if (!g) return;
    var top = g.querySelector('.gt-top'); if (!top) return;
    var A = avail();
    var minT = 96, maxT = A - 152;
    if (maxT < minT + 40) maxT = minT + 40;
    px = Math.max(minT, Math.min(maxT, px));
    MV.full = false;
    MV.fold = false;
    var tb = $('rkmv-tb'); if (tb) tb.hidden = true;
    MV.hTop = Math.round(px);
    top.style.height = MV.hTop + 'px';
    top.style.flex = '0 0 auto';
    g.classList.remove('rkmv-fold', 'rkmv-full');
    positionFrames(); sync(false);
  }
  function snapFull() {
    MV.full = true; MV.fold = false;
    var tb = $('rkmv-tb'); if (tb) tb.hidden = true;
    layout(true);
    toast('아래 통화면을 전체화면으로 넓혔습니다 — [전체]를 다시 누르면 돌아옵니다.');
  }
  function snapFold() {
    MV.fold = true; MV.full = false; MV.hTop = 0;
    var tb = $('rkmv-tb'); if (tb) tb.hidden = false;
    layout(true);
    toast('위 1번 모니터를 접었습니다.');
  }

  function gripDown(ev) {
    try {
      if (MV.step < 2) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      DR.on = 1; DR.which = this.id; DR.y0 = ev.clientY; DR.h0 = topHNow(); DR.id = ev.pointerId; DR.moved = 0;
      try { this.setPointerCapture(ev.pointerId); } catch (e0) {}
      if (ev.cancelable) ev.preventDefault();
    } catch (e) {}
  }
  function gripMove(ev) {
    if (!DR.on) return;
    if (DR.id !== null && ev.pointerId !== DR.id) return;
    try {
      var g = gate();
      if (DR.which === 'rkmv-gV') {
        /* 넓은 화면 — 좌우 경계를 끌어 왼쪽(1번 모니터) 폭을 늘린다 */
        var body = g ? g.querySelector('.gt-body') : null;
        var br = body ? rectOf(body) : null;
        if (!br) return;
        var pct = ((ev.clientX - br.left) / br.width) * 100;
        pct = Math.max(26, Math.min(76, pct));
        MV.colW = Math.round(pct);
        try { g.style.setProperty('--rkmv-colw', MV.colW + '%'); } catch (e0) {}
        positionFrames(); sync(false); posGrips();
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      var dy = ev.clientY - DR.y0;
      if (Math.abs(dy) > 3) DR.moved = 1;
      var A = avail();
      /* 아래로 쓸어내리면 그 화면이 커진다 — 위 경계는 위 화면, 아래 경계는 통화면 */
      var px = DR.which === 'rkmv-gA' ? DR.h0 + dy : DR.h0 - dy;
      if (ev.cancelable) ev.preventDefault();
      if (DR.which === 'rkmv-gA') {
        /* 위 화면 아래 경계 — 위로 끝까지 밀면 접힘, 아래로는 통화면 최소(152px)까지만 */
        if (px < 78) { snapFold(); DR.on = 0; return; }
        setTopPx(Math.min(px, A - 152));
        return;
      }
      /* 통화면 아래 경계 — 아래로 끝까지 당기면 전체화면, 위로 쓸면 기본(황금비)으로 원복 */
      if (px < 96) { snapFull(); DR.on = 0; return; }
      if (px > A - 130) { MV.hTop = 0; MV.full = false; layout(true); toast('화면 높이를 기본으로 되돌렸습니다.'); DR.on = 0; return; }
      setTopPx(px);
    } catch (e) {}
  }
  function gripUp(ev) {
    if (!DR.on) return;
    if (DR.id !== null && ev.pointerId !== undefined && ev.pointerId !== DR.id) return;
    DR.on = 0; DR.id = null;
    if (DR.which === 'rkmv-gV') { DR.moved = 0; return; }
    /* 손을 떼면 잡은 높이 그대로 · 기본(황금비) 근처면 기본으로 복원 */
    if (!MV.fold && !MV.full) {
      var gold = Math.round(avail() * GOLD);
      if (DR.moved && Math.abs(topHNow() - gold) < 14) { MV.hTop = 0; layout(true); }
    }
    DR.moved = 0;
  }

  function posGrips() {
    var on = MV.step >= 2 && !MV.full;
    var wide = gate() && gate().classList.contains('rkmv-wide');
    var ga = $('rkmv-gA'), gb = $('rkmv-gB'), gv = $('rkmv-gV');
    if (ga) ga.hidden = !on || wide;
    if (gb) gb.hidden = !on || wide;
    if (gv) gv.hidden = !on || !wide;
    if (!on) return;
    if (wide) {
      if (gv) {
        var b = $('rkmv-bot'); var q = b ? rectOf(b) : null;
        if (q) {
          gv.style.left = Math.round(q.left - 11) + 'px';
          gv.style.top = Math.round(q.top) + 'px';
          gv.style.height = Math.round(q.height) + 'px';
        }
      }
      return;
    }
    if (ga) {
      var bot = $('rkmv-bot'); var r = bot ? rectOf(bot) : null;
      if (r) {
        ga.style.left = Math.round(r.left) + 'px';
        ga.style.width = Math.round(r.width) + 'px';
        ga.style.top = Math.round(r.top - 9) + 'px';
      }
    }
    if (gb) {
      var bot2 = $('rkmv-bot'); var q2 = bot2 ? rectOf(bot2) : null;
      if (q2) {
        gb.style.left = Math.round(q2.left) + 'px';
        gb.style.width = Math.round(q2.width) + 'px';
        gb.style.top = Math.round(q2.bottom - 9) + 'px';
      }
    }
  }

  /* ══ ⑥ 단계 바꾸기 ═══════════════════════════════════════════════════ */
  function set(mode, k) {
    if (!build()) return false;
    var g = gate(); if (!g) return false;
    if (mode === 'top-hide') {
      if (MV.step < 2) return false;
      MV.fold = true;
      var tb = $('rkmv-tb'); if (tb) tb.hidden = false;
      var fb = $('rkmv-fold'); if (fb) fb.classList.add('on');
      layout(true); toast('위 1번 모니터를 접었습니다 — 한 번 누르면 다시 펼칩니다.');
      return true;
    }
    if (mode === 'top-show') {
      MV.fold = false;
      var tb2 = $('rkmv-tb'); if (tb2) tb2.hidden = true;
      var fb2 = $('rkmv-fold'); if (fb2) fb2.classList.remove('on');
      layout(true); toast('위 1번 모니터를 펼쳤습니다.');
      return true;
    }
    if (mode === 'full') {
      if (MV.step < 2) return false;
      MV.full = true; layout(true); return true;
    }
    if (mode === 'full-off') { MV.full = false; layout(true); return true; }

    var step = STEP[mode];
    if (step == null) return false;

    if (step === 0) {
      closeCell('bot'); closeCell('topR');
      MV.step = 0; MV.fold = false; MV.full = false; MV.on = false;
      var bot0 = $('rkmv-bot'); if (bot0) bot0.hidden = true;
      var t20 = $('rkmv-t2'); if (t20) t20.hidden = true;
      var tb0 = $('rkmv-tb'); if (tb0) tb0.hidden = true;
      var hb0 = $('rkmv-hd-b'); if (hb0) hb0.hidden = true;
      var ht0 = $('rkmv-hd-t'); if (ht0) ht0.hidden = true;
      MV.hTop = 0;
      if (MV.openedTV) { try { var bb = $('rkl-tvback'); if (bb) bb.click(); } catch (eTV0) {} MV.openedTV = 0; }
      clearLayout();
      positionFrames();
      if ($('rkmv-gA')) $('rkmv-gA').hidden = true;
      if ($('rkmv-gB')) $('rkmv-gB').hidden = true;
      if ($('rkmv-gV')) $('rkmv-gV').hidden = true;
      try { g.classList.remove('rkmv-t2on'); } catch (e0) {}
      try { if (window.rkMap710 && window.rkMap710.auto) window.rkMap710.auto(true); } catch (e1) {}
      toast('2×2 카드 격자로 돌아왔습니다.');
      return true;
    }

    if (step === 1) {
      /* 1번 터치 — 위 1번 모니터. 격자는 그대로 */
      closeCell('bot'); closeCell('topR');
      MV.step = 1; MV.fold = false; MV.full = false;
      var bot1 = $('rkmv-bot'); if (bot1) bot1.hidden = true;
      var t21 = $('rkmv-t2'); if (t21) t21.hidden = true;
      var tb1 = $('rkmv-tb'); if (tb1) tb1.hidden = true;
      var hb1 = $('rkmv-hd-b'); if (hb1) hb1.hidden = true;
      var ht1 = $('rkmv-hd-t'); if (ht1) ht1.hidden = true;
      MV.hTop = 0;
      try { g.classList.remove('rkmv-t2on'); } catch (e2) {}
      clearLayout();
      positionFrames();
      if ($('rkmv-gA')) $('rkmv-gA').hidden = true;
      if ($('rkmv-gB')) $('rkmv-gB').hidden = true;
      return true;
    }

    /* ── 2·3단계 — 아래 통화면이 열린다 ── */
    var wasStep = MV.step;
    MV.step = step; MV.on = true;
    if (mode !== 'full') { MV.full = false; var fbtn = $('rkmv-full'); if (fbtn) fbtn.classList.remove('on'); }
    MV.fold = MV.fold && step >= 2;
    var bot = $('rkmv-bot'); if (bot) bot.hidden = false;
    var tb3 = $('rkmv-tb'); if (tb3) tb3.hidden = !MV.fold;
    try { if (window.rkMap710 && window.rkMap710.auto) window.rkMap710.auto(false); } catch (e3) {}
    try { if (window.rkLaser675 && window.rkLaser675.clear) window.rkLaser675.clear(); } catch (e4) {}

    var t2 = $('rkmv-t2');
    if (step >= 3) {
      if (t2) t2.hidden = false;
      try { g.classList.add('rkmv-t2on'); } catch (e5) {}
    } else {
      if (t2) t2.hidden = true;
      try { g.classList.remove('rkmv-t2on'); } catch (e6) {}
      if (wasStep === 3) closeCell('topR');
    }
    var em = $('rkmv-empty');
    if (em && !MV.host.bot) em.hidden = false;
    var pick = $('rkmv-t2') ? $('rkmv-t2').querySelector('.rkmv-pick') : null;
    if (pick) pick.hidden = (step < 3 || !!MV.host.topR);
    layout(true);
    setTimeout(function () { layout(true); }, 120);
    /* 넓은 화면 — 모니터는 가운데 팝업으로만 뜨므로, 나눈 화면에서는 왼쪽 칸에 들어오게 연다 */
    if (window.innerWidth >= 900) {
      try {
        var tvv = $('rk-tv611'), hb2 = $('rkl-hdtv');
        if (tvv && tvv.hidden && hb2) { hb2.click(); MV.openedTV = 1; }
      } catch (eTV) {}
      setTimeout(function () { keepTopChannel(); layout(true); }, 300);
    }

    if (k) {
      if (step >= 3) fill('topR', k);
      else if (!MV.host.bot || MV.key.bot !== k) fill('bot', k);
    }
    return true;
  }

  /* ══ ⑦ 카드 터치 — 1·2·3단계 ═════════════════════════════════════════
     1번 터치: 위 1번 모니터(기존 레이저 → 올려 쏘기 흐름을 그대로 쓰게 false 를 돌려준다)
     2번 터치: 아래 통화면에 그 메뉴의 실제 화면
     3번 터치: 위 2분할 오른쪽 칸에 그 화면(위 2개 + 아래 1개) */
  function tap(k, forceFirst) {
    if (!k) return false;
    if (!build()) return false;
    if (MV.full && !forceFirst) { MV.full = false; layout(true); return true; }
    if (MV.step === 0) {
      /* ① 1번 터치 — 위 1번 모니터(기존 흐름). 오른 뒤 그 채널을 기억해 둔다 */
      set('top', '');
      setTimeout(function () { var s = tvNow(); if (s && s.open && s.ch) MV.topCh = s.ch; }, 1500);
      setTimeout(function () { var s = tvNow(); if (s && s.open && s.ch) MV.topCh = s.ch; }, 2600);
      return false;
    }    if (forceFirst) return false;                              /* 위로 끌어 올리기는 언제나 ① */
    if (MV.step === 1) {                                       /* ② 2번 터치 — 아래 통화면 */
      set('bottom-full', k);
      toast('아래 2×2를 하나로 합쳐 상·하 2분할로 나눴습니다.');
      return true;
    }
    if (MV.step === 2) {                                       /* ③ 3번 터치 — 위 2분할 */
      set('top-2split', k);
      toast('위 화면을 좌·우 2분할로 나눴습니다 — 위 2개 · 아래 1개.');
      return true;
    }
    set('top-2split', k);                                      /* ③ 이상 — 오른쪽 칸 내용 교체 */
    toast('위 오른쪽 화면을 바꿨습니다.');
    return true;
  }

  /* ══ ⑧ 말로 시키기(#106198) ═════════════════════════════════════════ */
  function layCmd(raw) {
    var s = String(raw == null ? '' : raw).toLowerCase()
      .replace(/[\s.,!?~"'“”‘’()\[\]·…\-_\/]+/g, '');
    if (!s || s.length > 44) return '';
    /* 사용법을 묻는 말은 가로채지 않는다 — 레키가 설명한다(#106207) */
    if (/(어떻게|어떤|뭐야|뭐가|무엇|무슨|가르쳐|알려|쓰는법|사용법|방법|되나|돼\?|가능)/.test(s) && !/(해줘|해라|해봐|열어|켜줘|숨겨|접어|펼쳐|나눠|복귀)/.test(s)) return '';
    if (/(2x2|2×2|네칸|4칸|사칸|격자|카드로|원래화면|처음화면|기본화면)/.test(s) && /(돌아|복귀|되돌|풀어|해제|취소|닫아|보여|가|와)/.test(s)) return 'grid';
    if (/(3분할|삼분할|세화면|세개화면|세칸|위에두개|위두개|위도나눠|위화면도)/.test(s)) return 'top-2split';
    if (/(위|상단|모니터)/.test(s) && /(숨겨|숨기|접어|접기|감춰|가려|치워)/.test(s)) return 'top-hide';
    if (/(위|상단|모니터)/.test(s) && /(펼쳐|펼치|펴|다시켜|켜줘|보여줘|다시보)/.test(s)) return 'top-show';
    if (/(위|상단|아래|하단|밑|상하)/.test(s) && /(2분할|2등분|이분할|분할|나눠|나누)/.test(s)) return 'bottom-full';
    if (/(아래|하단|밑|통화면|아랫칸)/.test(s) && /(전체|크게|넓게|꽉)/.test(s)) return 'full';
    return '';
  }
  function sayLayout(raw) {
    var mode = layCmd(raw);
    if (!mode) return false;
    if (mode === 'grid') { set('grid'); return true; }
    if (mode === 'top-2split') { if (MV.step < 2) set('bottom-full'); set('top-2split'); toast('위 화면을 좌·우 2분할로 나눴습니다 — 위 2개 · 아래 1개.'); return true; }
    if (mode === 'bottom-full') { set('bottom-full'); toast('아래 2×2를 하나로 합쳐 상·하 2분할로 나눴습니다.'); return true; }
    set(mode);
    return true;
  }

  /* ── 위 오른쪽 칸이 비었을 때 — 여기에 열 메뉴 고르기(지금 장의 4칸) ── */
  function buildPick() {
    var t2 = $('rkmv-t2'); if (!t2) return;
    var old = t2.querySelector('.rkmv-pick');
    if (MV.host.topR) { if (old) old.hidden = true; return; }
    if (old) { old.hidden = false; return; }
    var box = document.createElement('div');
    box.className = 'rkmv-pick';
    box.innerHTML = '<b>이 칸에 열 메뉴를 터치하세요</b><span>아래 메뉴 칩으로 골라도 됩니다</span>';
    var page = document.querySelector('#gt-pages .gt-page:not([hidden])');
    var tiles = page ? [].slice.call(page.querySelectorAll('.gt-ch[data-k]')) : [];
    tiles.forEach(function (t) {
      var k = t.getAttribute('data-k');
      var nm = t.querySelector('.gt-ch-tx b');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rkmv-pickb';
      b.setAttribute('data-k', k);
      b.innerHTML = '<i></i>' + esc(nm ? nm.textContent : k);
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        fill('topR', k);
        toast('위 오른쪽 칸에 「' + (nm ? nm.textContent : k) + '」을 열었습니다.');
      });
      box.appendChild(b);
    });
    t2.appendChild(box);
  }

  /* ══ ⑨ 바깥에 내주는 손잡이 ════════════════════════════════════════ */
  window.rkGateLayoutSet = function (mode, k) {
    try {
      var m = String(mode || '').toLowerCase();
      if (STEP[m] == null && ['top-hide', 'top-show', 'full', 'full-off'].indexOf(m) < 0) return false;
      return set(m, k || '');
    } catch (e) { return false; }
  };
  window.rkMV723 = {
    tap: tap,
    set: window.rkGateLayoutSet,
    state: function () {
      return {
        step: MV.step, fold: MV.fold, full: MV.full,
        key: { topR: MV.key.topR, bot: MV.key.bot },
        host: { topR: MV.host.topR ? (MV.host.topR.id || 'el') : '', bot: MV.host.bot ? (MV.host.bot.id || 'el') : '' },
        bot: (function () { var b = $('rkmv-bot'), r = b ? rectOf(b) : null; return r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null; })(),
        top2: (function () { var b = $('rkmv-t2'), r = b ? rectOf(b) : null; return r && !b.hidden ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null; })()
      };
    },
    layCmd: layCmd
  };

  function wrapSay() {
    var prev = window.rkGateSay;
    if (typeof prev !== 'function' || prev.__rkmv) return;
    var w = function (raw) {
      try { if (sayLayout(raw)) return true; } catch (e0) {}
      return prev.apply(this, arguments);
    };
    w.__rkmv = 1;
    window.rkGateSay = w;
  }

  /* ══ ⑩ 시작 ═════════════════════════════════════════════════════════ */
  function boot() {
    build();
    /* 말 — 대문 음성 명령 사슬에 끼어든다(나중에 다시 감싸도 계속 사슬에 남게) */
    wrapSay();
    setInterval(function () { if (MV.step >= 0) wrapSay(); }, 2500);
    /* 화면 크기가 바뀌면 다시 맞춘다 */
    window.addEventListener('resize', function () { setTimeout(function () { layout(true); }, 60); }, { passive: true });
    window.addEventListener('orientationchange', function () { setTimeout(function () { layout(true); }, 260); });
    /* 칸이 움직이거나 앱이 대문을 내리면 다시 올려 맞춘다 */
    setInterval(function () {
      if (MV.step < 2) return;
      var g = gate();
      if (g && g.hidden) { try { if (window.rkGateShow) window.rkGateShow(); } catch (e0) {} }
      sync(false);
      if (MV.host.bot && !$('rkmv-bot').hidden) {
        var st = window.rkMap710 && window.rkMap710.state ? null : null;
      }
    }, 480);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
