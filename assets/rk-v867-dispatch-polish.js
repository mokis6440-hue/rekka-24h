/* ══════════════════════════════════════════════════════════════════════════
   rk-v867-dispatch-polish.js — 66·67번 출동 서비스 · 관제 마감 보정 3건
   [로컬 미리보기 전용 — 커밋·배포 전용 아님]  새 파일 독립 추가 (기존 파일 수정 0)
   ──────────────────────────────────────────────────────────────────────────
   ① 신선 GPS 우선 — 전체 상황실(#rk866CtrlLoc) · 기사용(#rk866DrvLoc) 헤더 위치 알약이
        옛 기본좌표 캐시 주소(부곡동 …)보다 «지금 잡은 GPS 좌표 → 한글 지명» 을 우선 표시.
        (기본좌표 37.3345,126.8636 에서 나온 캐시 주소는 아예 표시하지 않는다)
   ② 알림 토스트 안 겹침 — 전체 상황실 새 접수 토스트(#rk866Toast)를 헤더 실측 높이
        아래(= 고객 | 기사 | 전체 상황실 탭 아래)로 내려 탭을 덮지 않게.
   ③ 완료(done) 후 깔끔한 PIP — 67번 접수 완료 카드 2초 자동 내림 뒤 옛 접수 시트
        (#dvSheet · 접수 완료/관제 링크 복사…) 를 숨기고 홈에 «관제 PIP» 한 줄 알약만.
        · done 카드의 [관제 PIP] 1탭도 같은 깔끔 상태로.
        · PIP 를 탭하면 옛 접수 시트 없이 «실시간 관제» 화면만 연다(67 접수 마법사 재오픈 0).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var V = 'rk867-polish-20261228';
  var GEO_WHERE = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var DEF = { lat: 37.3345, lng: 126.8636 };   /* 옛 기본좌표(부곡동) — 캐시 주소로 쓰지 않는다 */
  var FRESH_MS = 15000;                         /* 상황실·기사용 화면 열려 있는 동안 15초마다 새 GPS */

  function id(x) { return document.getElementById(x); }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function htmlEl() { return document.documentElement; }
  function modeNow() { return htmlEl().getAttribute('data-rk866-mode') || 'customer'; }
  function onDuty() { var m = modeNow(); return m === 'control' || m === 'driver'; }
  function isDefaultLL(lat, lng) {
    return isFinite(lat) && isFinite(lng) && Math.abs(Number(lat) - DEF.lat) < 0.0004 && Math.abs(Number(lng) - DEF.lng) < 0.0004;
  }
  function rk67Open() { try { return !!(window.__rk67 && window.__rk67.state && window.__rk67.state().open); } catch (e) { return false; } }
  function goNowOpen() { var g = id('goNow'); return !!(g && !g.hidden); }

  var S = {
    locName: '', locSrc: '', locAt: 0,
    gpsBusy: false, gpsAt: 0,
    lastMode: modeNow(),
    toastTop: 0,
    was67Open: false, handledClosedAt: 0,
    pipTrack: false,
    pipCompact: false,
    pipRowTop: -1,
    ticks: 0,
    /* 67 단계 전환 유리 디졸브(0KB CSS) */
    mo67: null, last67Stage: -1, last67Html: '', glassOut: 0, glassIn: 0,
    /* 67 재접수 — 새 접수 시작 시각(이전 접수장 receipt 를 새 접수로 오인하지 않게) */
    submitAt: 0,
    /* 72번 — 새 [작업중] 출동접수 위젯에서만 새 66·67번 오버레이 열림 (기존 바로출동 경로는 원복·차단) */
    wipSession: false, oldBlocked: 0, open67Flag: false, moAttr: null, lastWipTick: 0,
    /* 67번 비주얼 업그레이드 — 증상 선택 발광 순간 */
    symPickBusy: false, symPickPass: false
  };
  function prefersReduced() {
    try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  /* ── ① 위치: 신선 GPS 최초 우선 ─────────────────────────────────────── */
  function geoWhere(lat, lng, cb, cbErr) {
    try {
      fetch(GEO_WHERE + '?lat=' + encodeURIComponent(lat) + '&lng=' + encodeURIComponent(lng), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var nm = clean([
            (j && (j.city || j.province || '')),
            (j && (j.gu || j.city || j.dong || '')),
            (j && (j.name || j.dong || ''))
          ].filter(Boolean).join(' '));
          if (nm) { if (cb) cb(nm); } else if (cbErr) cbErr();
        })['catch'](function () { if (cbErr) cbErr(); });
    } catch (e) { if (cbErr) cbErr(); }
  }
  function paintLoc(forcePending) {
    var tx = forcePending ? '📍 위치 확인 중…' : (S.locName ? ('📍 ' + S.locName) : '');
    if (!tx) return;
    var pair = [id('rk866CtrlLoc'), id('rk866DrvLoc')];
    for (var i = 0; i < pair.length; i++) {
      if (pair[i] && pair[i].textContent !== tx) pair[i].textContent = tx;
    }
  }
  function adoptLoc(name, src) {
    name = clean(name); if (!name) return;
    S.locName = name; S.locSrc = src || ''; S.locAt = now();
    try {
      window.__goNowAddr = name;
      window.__goNowPos = Object.assign(window.__goNowPos || {}, { addr: name });
    } catch (e0) {}
    paintLoc(false);
    try { window.__rk867Loc = { name: name, src: S.locSrc, at: S.locAt }; } catch (e1) {}
  }
  /* 실제 GPS 좌표 캐시(기본좌표 부곡동 아님)만 폴백 후보 */
  function cachedRealPos() {
    try {
      var gp = window.__goNowPos;
      if (gp && isFinite(gp.lat) && isFinite(gp.lng) && Math.abs(gp.lat) > 0.001 && !isDefaultLL(gp.lat, gp.lng)) {
        return { lat: Number(gp.lat), lng: Number(gp.lng), addr: clean(gp.addr || '') };
      }
    } catch (e0) {}
    try {
      var j = JSON.parse(localStorage.getItem('rk_gonow_pos_v1') || 'null');
      if (j && isFinite(j.lat) && isFinite(j.lng) && Math.abs(j.lat) > 0.001 && !isDefaultLL(j.lat, j.lng)) {
        return { lat: Number(j.lat), lng: Number(j.lng), addr: '' };
      }
    } catch (e1) {}
    return null;
  }
  function freshGps() {
    if (S.gpsBusy) return;
    if (S.gpsAt && now() - S.gpsAt < 3500) return;
    if (!navigator.geolocation || !navigator.geolocation.getCurrentPosition) return;
    S.gpsBusy = true; S.gpsAt = now();
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        S.gpsBusy = false;
        var la = p && p.coords ? p.coords.latitude : NaN, ln = p && p.coords ? p.coords.longitude : NaN;
        if (!isFinite(la) || !isFinite(ln)) return;
        try { window.__goNowPos = Object.assign(window.__goNowPos || {}, { lat: la, lng: ln, source: 'gps-v867', at: now() }); } catch (e0) {}
        try { window.__goNowGps = { lat: la, lng: ln, at: now() }; } catch (e1) {}
        geoWhere(la, ln, function (nm) { adoptLoc(nm, 'gps'); }, function () {
          adoptLoc('현재 위치 (' + la.toFixed(4) + ', ' + ln.toFixed(4) + ')', 'gps-ll');
        });
      }, function () {
        /* GPS 실패 — 기본좌표 캐시는 절대 쓰지 않는다. 실제 GPS 캐시만 폴백 */
        S.gpsBusy = false;
        var cf = cachedRealPos();
        if (!cf) return;
        if (cf.addr) { adoptLoc(cf.addr, 'cache'); return; }
        geoWhere(cf.lat, cf.lng, function (nm) { adoptLoc(nm, 'cache'); });
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 6000 });
    } catch (e2) { S.gpsBusy = false; }
  }
  function onModeOpen() {
    S.locName = ''; S.locSrc = ''; S.locAt = 0;   /* 옛 캐시 주소가 남아 있지 않게 즉시 비움 */
    paintLoc(true);
    S.gpsAt = 0;
    S.gpsBusy = false;
    freshGps();
  }

  /* ── ② 토스트: 헤더(탭 포함) 아래로 ────────────────────────────────── */
  function paintToastTop() {
    var c = id('rk866Control'); if (!c) return;
    var hd = q('.rk866-head', c); if (!hd) return;
    var r = hd.getBoundingClientRect();
    if (!r || !r.height) return;
    var top = Math.round(r.bottom) + 8;
    if (top !== S.toastTop) {
      S.toastTop = top;
      c.style.setProperty('--rk867-toast-top', top + 'px');
    }
  }

  /* ── ③ done → 깔끔한 관제 PIP ───────────────────────────────────────── */
  /* v892 120번 — 홈 «● 관제 중 · #번호 ×» 검은 알약: 카드 우상단 ★ 를 덮지 않게
     «⇄ 순서 바꾸기» 와 같은 윗줄 왼쪽 빈 띠로 이동 (홈 큰화면에서만) */
  function placePipInRow() {
    var p = id('rk866Pip');
    if (!p) return;
    if (!p.classList.contains('is-on')) { S.pipRowTop = -1; return; }
    var h = htmlEl();
    var home = h.getAttribute('data-rko') === 'home' && h.classList.contains('rko-home-full');
    var ob = id('rk860zOrderBtn');
    var ok = !!(home && ob && !ob.hidden && ob.getBoundingClientRect().width > 10);
    if (!ok) {
      if (p.classList.contains('rk892-pip-row')) p.classList.remove('rk892-pip-row');
      S.pipRowTop = -1;
      return;
    }
    var r = ob.getBoundingClientRect();
    var top = Math.round(r.top + (r.height - 26) / 2);
    if (p.style.getPropertyValue('--rk892-pip-top') !== (top + 'px')) p.style.setProperty('--rk892-pip-top', top + 'px');
    if (!p.classList.contains('rk892-pip-row')) p.classList.add('rk892-pip-row');
    S.pipRowTop = top;
  }
  function compactPip() {
    var p = id('rk866Pip'); if (!p || S.pipCompact) return;
    if (p.getAttribute('data-rk867') === '1') { S.pipCompact = true; return; }
    /* 한 줄 컴팩트 알약: ● 관제 중 · #123456  [✕] — id(#rk866PipCode/#rk866PipX) 유지 */
    p.innerHTML = '<span class="rk866-pip-dot" aria-hidden="true"></span>'
      + '<b class="rk867-pip-tx">관제 중 · #<i id="rk866PipCode">—</i></b>'
      + '<button type="button" class="rk866-pip-x" id="rk866PipX" aria-label="관제 미니창 닫기">✕</button>';
    p.setAttribute('data-rk867', '1');
    p.setAttribute('title', '탭하면 실시간 관제 화면 열기');
    S.pipCompact = true;
    try { window.__rk867PipCompact = { at: now() }; } catch (e0) {}
  }
  function cleanToPip(code) {
    /* 옛 접수 시트(#dvSheet · 접수 완료/관제 링크 복사) 숨김 → 바로출동 오버레이 내림 → 홈에 PIP 만 */
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e0) {}
    if (goNowOpen()) { try { window.__talk.closeGoNow(); } catch (e1) {} }
    try { if (window.__rk866 && window.__rk866.showPip) window.__rk866.showPip(code || ''); } catch (e2) {}
    compactPip();
    try { window.__rk867DoneClean = { code: code || '', at: now() }; } catch (e3) {}
  }
  function on67Closed() {
    var closed = null; try { closed = window.__rk67Closed; } catch (e0) {}
    var autoDone = !!(closed && closed.code && closed.at && (now() - closed.at) < 2500 && closed.at !== S.handledClosedAt);
    var pipOn = false; try { pipOn = !!(window.__rk866Pip && window.__rk866Pip.on); } catch (e1) {}
    /* v906 — 방금 «관제 미니창» 버튼으로 실시간 관제를 연 경우: 자동 닫힘으로 오인해 홈으로 튕기지 않는다 */
    var pipTap = null; try { pipTap = window.__rk906PipTap || null; } catch (ePt) {}
    var fromPipTap = !!(pipTap && pipTap.at && (now() - pipTap.at) < 1200);
    if (autoDone) {
      S.handledClosedAt = closed.at;
      if (fromPipTap) { try { window.__rk906PipTap = null; } catch (ePt2) {} return; }
      cleanToPip(closed.code);
      return;
    }
    /* done 카드 [관제 PIP] 1탭: rk866 이 이미 showPip 한 뒤 → 옛 시트/오버레이 정리 */
    if (pipOn && goNowOpen()) {
      var code = ''; try { code = (window.__rk866Pip && window.__rk866Pip.code) || ''; } catch (e2) {}
      cleanToPip(code);
    }
  }

  /* ── 67 재접수: 이전 접수장(receipt)을 새 접수로 오인하지 않게 ───────── */
  function lastOkSubmit() {
    try { var j = window.__rk866 && window.__rk866.state ? window.__rk866.state().lastSubmit : null; return (j && j.ok && j.id) ? j : null; } catch (e) { return null; }
  }
  function wrap815State() {
    try {
      var t = window.__rk815t; if (!t || t.__rk867Wrapped || typeof t.state !== 'function') return;
      var orig = t.state;
      t.state = function () {
        var s = orig.apply(t, arguments);
        try {
          var st = (window.__rk67 && window.__rk67.state) ? window.__rk67.state() : null;
          if (s && s.receipt && s.receipt.code && st && st.open && st.stage === 3) {
            var l = lastOkSubmit();
            var fresh = !!(l && l.at && S.submitAt && l.at >= S.submitAt && String(l.id) === String(s.receipt.code));
            if (!fresh) {   /* 3단계(연결 중) — 새 접수 전 옛 receipt 는 숨김 */
              var c = {}; for (var k in s) c[k] = s[k]; c.receipt = null; return c;
            }
          }
        } catch (e1) {}
        return s;
      };
      t.__rk867Wrapped = true;
    } catch (e0) {}
  }

  /* ── 72번 → v900(47번) 출동접수 위젯 — «바로출동요청» 카드 삭제 후 이 카드 하나로 통합 ──
     망치·스패너 이모지/[작업중] 배지 제거 → 빨간 경광등·핀 이미지(assets/widgets/03_dispatch.webp) · 깔끔한 «출동접수» */
  var WIP_KEY = 'wipdispatch';
  var WIP_ICON_SRC = 'assets/widgets/03_dispatch.webp';
  var WIP_ITEM = { key: WIP_KEY, label: '출동접수', sub: '위치기반 원터치 접수', tag: '', emoji: '', ico: 'i-dispatch', grad: 'linear-gradient(160deg,#fb7185 0%,#e11d48 58%,#9f1239 100%)', act: '' };
  function wipCardHtml() {
    return '<div class="tr-pf-card is-wip" role="button" tabindex="-1" data-pf="' + WIP_KEY + '" aria-label="출동접수 — 톡 하면 출동접수 열기">'
      + '<span class="tr-pf-art rk867-wip-art">'
      + '<img class="rk867-wip-img" src="' + WIP_ICON_SRC + '" alt="" draggable="false" aria-hidden="true">'
      + '</span>'
      + '<span class="tr-pf-lb"><b>출동접수</b></span>'
      + '<button type="button" class="tr-pf-fav" data-pf="' + WIP_KEY + '" aria-pressed="false" aria-label="출동접수 즐겨찾기">☆</button>'
      + '</div>';
  }
  function ensureWip() {
    try {
      var T = window.__talk; if (!T || !T.PF_DECK_ORDER || !T.PF_DECK_ITEMS || !T.PF_VISIBLE_ORDER || !T.PF_DECK_INDEX || !T.PF_INDEX) return;
      var deck = id('pfDeck'); if (!deck) return;
      var ord = T.PF_DECK_ORDER, items = T.PF_DECK_ITEMS, vis = T.PF_VISIBLE_ORDER;
      if (!T.PF_DECK_INDEX[WIP_KEY]) T.PF_DECK_INDEX[WIP_KEY] = WIP_ITEM;
      if (!T.PF_INDEX[WIP_KEY]) T.PF_INDEX[WIP_KEY] = WIP_ITEM;
      var changed = false;
      if (ord.indexOf(WIP_KEY) < 0) {
        var ao = ord.indexOf('ai'); ord.splice(ao >= 0 ? ao + 1 : ord.length, 0, WIP_KEY); changed = true;
      }
      var hasItem = false; for (var i = 0; i < items.length; i++) if (items[i] && items[i].key === WIP_KEY) { hasItem = true; break; }
      if (!hasItem) {
        var ai = -1; for (var j = 0; j < items.length; j++) if (items[j] && items[j].key === 'ai') { ai = j; break; }
        items.splice(ai >= 0 ? ai + 1 : items.length, 0, WIP_ITEM); changed = true;
      }
      if (vis.indexOf(WIP_KEY) < 0) {
        var av = vis.indexOf('ai'); vis.splice(av >= 0 ? av + 1 : vis.length, 0, WIP_KEY); changed = true;
      }
      var card = q('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]', deck);
      if (!card) {
        var wrap = document.createElement('div'); wrap.innerHTML = wipCardHtml(); card = wrap.firstChild;
        var aiCard = q('#pfDeck .tr-pf-card[data-pf="ai"]', deck);
        if (aiCard && aiCard.parentNode === deck && aiCard.nextSibling) deck.insertBefore(card, aiCard.nextSibling); else deck.appendChild(card);
        changed = true;
      }
      if (card.classList.contains('is-hidden')) { card.classList.remove('is-hidden'); changed = true; }
      var dots = id('pfDots');
      if (dots) {
        if (dots.children.length === ord.length - 1) {
          var oi = ord.indexOf(WIP_KEY);
          var di = document.createElement('i');
          dots.insertBefore(di, dots.children[oi] || null); changed = true;
        } else if (dots.children.length !== ord.length) {
          dots.innerHTML = ord.map(function () { return '<i></i>'; }).join(''); changed = true;
        }
      }
      if (changed && typeof T.renderPf === 'function') { try { T.renderPf(); } catch (eR) {} }
    } catch (e0) {}
  }
  function openWip() {
    ensureWip();
    S.wipSession = true;
    try { window.__talk.openGoNow({}); } catch (e0) {}
    try { window.__rk867WipOpen = { at: now() }; } catch (e1) {}
  }

  /* ── ④ 67 단계 전환 모션: 나감=유리 빛 분해 · 들어옴=카펫+필름 펴침 ── */
  function cur67Stage() { try { var s = window.__rk67.state(); return s.open ? s.stage : -1; } catch (e) { return -1; } }
  function apply67Bars(body) {
    var bars = [];
    var modes = q('#rk67Modes', body);
    if (modes) {
      var ch = modes.children;
      for (var i = 0; i < ch.length; i++) if (ch[i] && ch[i].tagName === 'BUTTON') bars.push(ch[i]);
    }
    var sub = q('#rk67Submit', body); if (sub) bars.push(sub);
    for (var j = 0; j < bars.length; j++) {
      var el = bars[j];
      el.classList.remove('rk867-bar');
      void el.offsetWidth;
      el.style.animationDelay = (j * 40) + 'ms';
      el.classList.add('rk867-bar');
      (function (e2) { setTimeout(function () { try { e2.classList.remove('rk867-bar'); e2.style.animationDelay = ''; } catch (x) {} }, 420 + j * 40); })(el);
    }
    try { window.__rk867Bars = { n: bars.length, at: now() }; } catch (e3) {}
  }
  function enter67(body) {
    if (!body || prefersReduced()) return;
    body.classList.remove('rk867-in'); void body.offsetWidth; body.classList.add('rk867-in');
    setTimeout(function () { try { body.classList.remove('rk867-in'); } catch (e2) {} }, 300);
    apply67Bars(body);
    S.glassIn++;
  }
  function ensure67Decor() {
    try {
      var r = id('rk67'); if (!r) return;
      if (!q('.rk867-wave', r)) {
        var w = document.createElement('div');
        w.className = 'rk867-wave'; w.setAttribute('aria-hidden', 'true');
        w.innerHTML = '<svg viewBox="0 0 412 72" preserveAspectRatio="none">'
          + '<defs><linearGradient id="rk867WaveA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a5f3fc"/><stop offset=".28" stop-color="#c4b5fd"/><stop offset=".52" stop-color="#fbcfe8"/><stop offset=".76" stop-color="#bae6fd"/><stop offset="1" stop-color="#bbf7d0"/></linearGradient></defs>'
          + '<path d="M0,46 C58,14 118,58 206,36 C288,16 344,54 412,32 L412,72 L0,72 Z" fill="url(#rk867WaveA)" opacity=".72"/>'
          + '<path d="M0,42 C58,10 118,54 206,32 C288,12 344,50 412,28" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".92"/>'
          + '<path d="M0,50 C58,20 122,64 206,42 C290,22 346,58 412,36" fill="none" stroke="url(#rk867WaveA)" stroke-width="4" stroke-linecap="round" opacity=".55"/>'
          + '</svg>'
          + '<img class="rk867-wave-rekki" src="assets/rekki-mascot/01_wave_greet.webp?v=902" alt="" draggable="false">';
        r.appendChild(w);
      }
      var c = id('rk67Card');
      if (c && !q('.rk867-bubbles', c)) {
        var b = document.createElement('div'); b.className = 'rk867-bubbles'; b.setAttribute('aria-hidden', 'true');
        var pos = [[5, 16, 15], [94, 9, 9], [11, 58, 20], [86, 66, 11], [46, 91, 8], [22, 33, 6], [72, 38, 5], [94, 86, 13], [3, 88, 10]];
        var h = '';
        for (var i = 0; i < pos.length; i++) {
          h += '<i style="--x:' + pos[i][0] + '%;--y:' + pos[i][1] + '%;--s:' + pos[i][2] + 'px;--d:' + (5.5 + i * 0.7).toFixed(1) + 's;--dl:-' + (i * 0.9).toFixed(1) + 's"></i>';
        }
        b.innerHTML = h;
        c.insertBefore(b, c.firstChild);
      }
    } catch (e0) {}
  }
  function on67Opened() {
    var body = id('rk67Body'); if (!body) return;
    ensure67Decor();
    if (!S.mo67) attach67Observer();
    S.last67Stage = cur67Stage();
    S.last67Html = body.innerHTML;
    if (S.last67Stage >= 0) {
      enter67(body);
      try { window.__rk867Glass = { from: -1, to: S.last67Stage, out: S.glassOut, in: S.glassIn, at: now() }; } catch (e3) {}
    }
  }
  function on67Mut() {
    try {
      var body = id('rk67Body'); if (!body) return;
      var st = cur67Stage();
      if (st < 0) { S.last67Stage = -1; S.last67Html = ''; return; }
      var html = body.innerHTML;
      var prev = S.last67Stage;
      if (prev >= 0 && st !== prev && S.last67Html) {
        var red = prefersReduced();
        if (!red) {
          var card = id('rk67Card');
          if (card) {
            var olds = card.querySelectorAll('.rk867-ghost');
            for (var i = 0; i < olds.length; i++) { try { olds[i].remove(); } catch (e0) {} }
            var g = document.createElement('div');
            g.className = 'rk867-ghost'; g.setAttribute('aria-hidden', 'true');
            g.innerHTML = S.last67Html;
            g.style.left = body.offsetLeft + 'px'; g.style.top = body.offsetTop + 'px';
            g.style.width = body.offsetWidth + 'px'; g.style.height = body.offsetHeight + 'px';
            card.appendChild(g);
            setTimeout(function () { try { g.remove(); } catch (e1) {} }, 240);
            S.glassOut++;
          }
          enter67(body);
        }
        try { window.__rk867Glass = { from: prev, to: st, out: S.glassOut, in: S.glassIn, at: now() }; } catch (e3) {}
      }
      S.last67Stage = st; S.last67Html = html;
    } catch (e4) {}
  }
  function attach67Observer() {
    try {
      var b = id('rk67Body'); if (!b) return;
      S.mo67 = new MutationObserver(function () { on67Mut(); });
      S.mo67.observe(b, { childList: true });
    } catch (e0) {}
  }
  /* 72번 — 67 오버레이 열림 감시: 출동접수 위젯 세션에서만 허용 · 옛 «바로출동» 경로는 즉시 닫아 원복 */
  function onAttr67() {
    try {
      var open = htmlEl().getAttribute('data-rk67') === '1';
      if (!open) { S.open67Flag = false; S.last67Stage = -1; S.last67Html = ''; return; }
      if (!S.wipSession) {
        S.oldBlocked++;
        try { if (window.__rk67 && window.__rk67.close) window.__rk67.close(); } catch (e0) {}
        try { window.__rk867OldBlocked = { count: S.oldBlocked, at: now() }; } catch (e1) {}
        return;
      }
      if (!S.open67Flag) { S.open67Flag = true; on67Opened(); }
    } catch (e2) {}
  }
  function install67AttrWatch() {
    try {
      if (S.moAttr) return;
      S.moAttr = new MutationObserver(function () { onAttr67(); });
      S.moAttr.observe(htmlEl(), { attributes: true, attributeFilter: ['data-rk67'] });
    } catch (e0) {}
  }

  /* ── PIP 탭 → 옛 접수 시트 없이 «실시간 관제» 화면만 ───────────────── */
  function onPipTapCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk67Submit')) { S.submitAt = now(); return; }   /* 새 접수 시작 시각 */
    /* 67번 2단계 — 증상 버튼 1탭: 파란 3D 발광·파동 링 보여 주고 190ms 뒤 다음 단계 */
    var sb = t.closest('#rk67SymGrid button[data-rk67sym]');
    if (sb) {
      if (S.symPickPass) { S.symPickPass = false; return; }
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
      if (S.symPickBusy) return;
      S.symPickBusy = true;
      try { sb.classList.add('rk867-pick'); window.__rk867SymPick = { sym: sb.getAttribute('data-rk67sym'), at: now() }; } catch (e1) {}
      setTimeout(function () {
        try { S.symPickPass = true; sb.click(); } catch (e2) {}
        setTimeout(function () { S.symPickBusy = false; try { sb.classList.remove('rk867-pick'); } catch (e3) {} }, 320);
      }, 190);
      return;
    }
    /* v900(47번) 출동접수 위젯 카드 → 새 66·67번 출동접수 열기 */
    var wc = t.closest('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]');
    if (wc) {
      if (t.closest('.tr-pf-fav')) return;   /* ☆ 즐겨찾기는 기본 동작 */
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
      if (!wc.classList.contains('is-c')) {
        try { window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf(WIP_KEY)); } catch (e1) {}
        return;
      }
      openWip();
      return;
    }
    if (t.closest('#rk866PipX')) return;                 /* ✕ 는 rk866 기본 닫기 */
    if (!t.closest('#rk866Pip')) return;
    try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
    S.pipTrack = true;
    try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (e1) {}
    try { window.__talk.openGoNow({}); } catch (e2) {}
    try { if (rk67Open()) window.__rk67.close(); } catch (e3) {}
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e4) {}
    try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(3); } catch (e5) {}
    try { window.__rk867PipTap = { at: now() }; } catch (e6) {}
  }

  /* ── 주기 틱 ─────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try {
      if (!S.moAttr) install67AttrWatch();
      if (S.ticks - S.lastWipTick > 6) { S.lastWipTick = S.ticks; ensureWip(); }
      if (S.wipSession && !goNowOpen()) { S.wipSession = false; S.open67Flag = false; }
      var m = modeNow();
      if (m !== S.lastMode) {
        S.lastMode = m;
        if (m === 'control' || m === 'driver') onModeOpen();
      }
      if (onDuty()) {
        paintLoc(!S.locName);
        if (S.locAt && (now() - S.locAt) > FRESH_MS) freshGps();
        if (m === 'control') paintToastTop();
      }
      /* 관제 PIP 한 줄 컴팩트(생성 직후 1회) */
      var pp = id('rk866Pip');
      if (pp && pp.getAttribute('data-rk867') !== '1') compactPip();
      if (pp && pp.classList.contains('is-on')) placePipInRow();   /* v892 120번 — ★ · 카드 안 됨 */
      /* PIP 탭으로 연 실시간 관제 세션에서는 67 접수 마법사 재오픈을 막는다 */
      if (S.pipTrack) {
        if (!goNowOpen()) { S.pipTrack = false; }
        else if (rk67Open()) { try { window.__rk67.close(); } catch (e0) {} S.was67Open = false; }
      }
      /* 67 닫힘 감지 → done 자동 내림이면 깔끔 PIP */
      if (!S.mo67) attach67Observer();
      var o67 = rk67Open();
      if (o67) { S.was67Open = true; }
      else {
        if (S.last67Stage !== -1) { S.last67Stage = -1; S.last67Html = ''; }
        if (S.was67Open) { S.was67Open = false; on67Closed(); }
      }
    } catch (e) {}
  }

  function init() {
    wrap815State();
    install67AttrWatch();
    try { document.addEventListener('click', onPipTapCapture, true); } catch (e0) {}
    try {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && onDuty()) { S.gpsAt = 0; freshGps(); }
      });
    } catch (e1) {}
    try {
      window.addEventListener('resize', function () { S.toastTop = 0; });
    } catch (e2) {}
    tick();
    setInterval(tick, 110);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검수용 상태 노출 ────────────────────────────────────────────────── */
  window.__rk867 = {
    version: V, DEF: DEF, openWip: openWip,   /* v922 (169) — 현행 출동접수 3:7(#rk67) 진입 API */
    isDefaultLL: isDefaultLL,
    state: function () {
      return {
        version: V, ticks: S.ticks, mode: modeNow(),
        loc: { name: S.locName, src: S.locSrc, at: S.locAt },
        locPill: clean((id('rk866CtrlLoc') || {}).textContent || ''),
        drvPill: clean((id('rk866DrvLoc') || {}).textContent || ''),
        toastTop: S.toastTop,
        was67Open: S.was67Open, pipTrack: S.pipTrack, pipCompact: S.pipCompact, pipRowTop: S.pipRowTop,
        wip: (function () { var T = window.__talk || {}; var ord = T.PF_DECK_ORDER || [], vis = T.PF_VISIBLE_ORDER || []; var c = document.querySelector('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]'); return { inOrder: ord.indexOf(WIP_KEY), inVis: vis.indexOf(WIP_KEY), inDeck: !!c, centered: !!(c && c.classList.contains('is-c')), session: S.wipSession, oldBlocked: S.oldBlocked }; })(),
        decor: { wave: !!q('#rk67 .rk867-wave'), rekki: !!q('#rk67 .rk867-wave-rekki'), bubbles: document.querySelectorAll('#rk67Card .rk867-bubbles i').length },
        submitAt: S.submitAt, glass: { out: S.glassOut, in: S.glassIn, stage: S.last67Stage },
        wrap815: !!(window.__rk815t && window.__rk815t.__rk867Wrapped),
        doneClean: (function () { try { return window.__rk867DoneClean || null; } catch (e) { return null; } })(),
        pip: (function () { try { return window.__rk866Pip || null; } catch (e) { return null; } })()
      };
    },
    freshGps: function () { S.gpsAt = 0; freshGps(); },
    ensureWip: ensureWip, openWip: openWip,
    wipIndex: function () { try { return window.__talk.PF_DECK_ORDER.indexOf(WIP_KEY); } catch (e) { return -1; } }
  };
})();
