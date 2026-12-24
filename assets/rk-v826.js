/* ══════════════════════════════════════════════════════════════════════════════
   rk-v826.js — 53차 미리보기 보조 레이어 (로컬 전용 · 배포 보류 · 커밋/푸시 금지)
     ① 도로 CCTV · 경로 지도 상단 밝은 반투명 유리(투명) — 옆 칸 [메인으로 끌어오기] 바가
        지도 위에 겹쳐 유리로 비치게 (.rk826-glass · CSS와 짝)
     ② «‹ 좌우 스와이프 ›» 글씨 알약 숨김(CSS) → 좌우 가장자리 반투명 화살표(‹ ›)만 유지
     ③ 개별 화면 터치 → 100% 전체화면 확대 (#rk826Fs)
        · 경로 지도  — 지도/헤더 탭 → 100% 전체화면 (다시 탭 = 원래대로)
        · 도로 CCTV  — 헤더/안내 탭 → 100% 전체화면 6분할 (다시 탭 = 원래대로)
        · CCTV 개별 타일 — 타일 탭 → 그 타일만 100% 전체화면 (16:9 원본 비율)
        · 모두 LIFO 1겹(rkHistPushFn) — 뒤로가기 1번 = 확대만 닫고 원래 화면·자리 복귀
     ④ 검증용: window.__rk826.state() / glassState() / openRoute() / openCctvView() / openTile(i) / close()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk826) return;
  var VERSION = '826';
  var root = document.getElementById('talkRoot');
  if (!root) return;

  function id(x) { return document.getElementById(x); }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function st() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function cs(el) { try { return el ? getComputedStyle(el) : null; } catch (e) { return null; } }
  function rect(el) { try { var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; } catch (e) { return null; } }

  var F = { errors: 0, opens: 0, closes: 0, toggles: 0, lastKind: '', lastOpenAt: 0, lastCloseAt: 0 };
  var ZS = [];        /* 확대 스택: [{ id, kind:'route'|'cctvview'|'tile', el, parent, next, title, viewAt, paneAt, saved }] */
  var SEQ = 0;

  /* ══════════════════════════════════════════════════════════════════════════════
     ① 옆 칸(경로 지도 · 도로 CCTV) 상단 바 투명 유리 클래스 토글
     ══════════════════════════════════════════════════════════════════════════════ */
  function paneGlassSync() {
    ['paneLeftIn', 'paneRightIn'].forEach(function (idn) {
      var el = id(idn); if (!el) return;
      var on = false;
      if (el.classList.contains('is-view')) {
        if (el.querySelector('.tr-view-route, .tr-view-cctv')) on = true;
        else {
          var sv = null; try { sv = window.__talkSideView; } catch (e0) {}
          if (sv && sv.mounted && sv.side === (idn === 'paneRightIn' ? 'right' : 'left') && (sv.key === 'route' || sv.key === 'cctv')) on = true;
        }
      }
      el.classList.toggle('rk826-glass', on);
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ③ 100% 전체화면 레이어
     ══════════════════════════════════════════════════════════════════════════════ */
  function ensureFs() {
    var ov = id('rk826Fs');
    if (ov && ov.parentNode === root) return ov;
    if (ov && ov.parentNode) { try { ov.parentNode.removeChild(ov); } catch (e0) {} }
    ov = document.createElement('div');
    ov.id = 'rk826Fs'; ov.className = 'rk826-fs'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '100% 전체화면 보기');
    ov.setAttribute('data-rk823-noswipe', '1');
    ov.innerHTML = ''
      + '<div class="rk826-fs-bar">'
      + '  <button type="button" class="rk826-fs-close" id="rk826FsClose" aria-label="전체화면 닫고 원래 화면으로 돌아가기"><span class="chev" aria-hidden="true">‹</span>닫기</button>'
      + '  <span class="rk826-fs-ttl"><b id="rk826FsTtl">화면</b><span class="rk826-fs-badge" id="rk826FsBadge">100% 전체화면</span></span>'
      + '</div>'
      + '<div class="rk826-fs-host" id="rk826FsHost"></div>'
      + '<div class="rk826-fs-top" id="rk826FsTop"></div>';
    root.appendChild(ov);
    var cb = id('rk826FsClose');
    if (cb) cb.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      closeTop('user');
    }, false);
    return ov;
  }

  function topRec() { return ZS.length ? ZS[ZS.length - 1] : null; }
  function isZoomed(el) { for (var i = 0; i < ZS.length; i++) if (ZS[i].el === el && !ZS[i].closed) return true; return false; }

  function refreshFs() {
    var ov = id('rk826Fs'); if (!ov) return;
    var t = topRec();
    if (!t) { ov.hidden = true; ov.classList.remove('is-tile'); var tp0 = id('rk826FsTop'); if (tp0) tp0.classList.remove('is-on'); return; }
    ov.hidden = false;
    var tile = (t.kind === 'tile');
    ov.classList.toggle('is-tile', tile);
    var ttl = id('rk826FsTtl'); if (ttl) ttl.textContent = t.title || '화면';
    var tp = id('rk826FsTop'); if (tp) tp.classList.toggle('is-on', tile);
  }

  function pushHist(rec) {
    try {
      if (window.rkHistPushFn) window.rkHistPushFn(rec.id, function () { closeRec(rec, 'back'); });
    } catch (e0) {}
  }

  /* 경로 지도 다시 그리기 — 가운데(메인) 경로 지도는 talk-mode ResizeObserver(mapRO)가 자동 재그리기.
     옆 칸 경로 지도(state.view !== 'route')는 mapRO 가 건너뛰므로 여기서 현재 크기로 다시 그린다. */
  function redrawRoute(rec, after) {
    try {
      var s = st();
      if (s.view === 'route') return;                    /* 메인 경로 지도 = mapRO 자동 */
      var t = window.__talk; if (!t) return;
      var savedRv = rec && rec.saved ? rec.saved.routeView : null;
      if (s.route) {
        if (savedRv && after) {
          t.state.routeView = { lat: savedRv.lat, lng: savedRv.lng, z: savedRv.z };
          if (typeof t.mapZoomStep === 'function') t.mapZoomStep(0);
          return;
        }
        if (savedRv && !after) { if (typeof t.mapZoomStep === 'function') t.mapZoomStep(0); return; }
        var rhs = (typeof t.routeHist === 'function' ? t.routeHist() : []) || [];
        var last = rhs.length ? rhs[rhs.length - 1] : null;
        if (last && s.route && last.key === s.route.key && typeof t.routeHistActivate === 'function') {
          t.state.routeView = null; t.state.routeFit = null;
          t.routeHistActivate(last);                     /* 현재(전체화면/원래) 크기에 맞춰 자동 fit */
          return;
        }
        if (typeof t.mapZoomStep === 'function') t.mapZoomStep(0);
        return;
      }
      if (typeof t.mapZoomStep === 'function') t.mapZoomStep(0);
    } catch (e) { F.errors++; }
  }

  function closeRec(rec, mode) {
    if (!rec || rec.closed) return false;
    rec.closed = true;
    var i = ZS.indexOf(rec); if (i >= 0) ZS.splice(i, 1);
    var el = rec.el;
    if (rec.kind === 'tile') {
      el.classList.remove('rk826-fs-tile');
      var pg = rec.parent;
      if (pg && pg.isConnected) { if (rec.next && rec.next.parentNode === pg) pg.insertBefore(el, rec.next); else pg.appendChild(el); }
    } else {
      el.classList.remove('rk826-fs-view');
      var pa = rec.parent, s = st();
      var sameCtx = (s.view === rec.viewAt && s.pane === rec.paneAt);
      if (sameCtx && pa && pa.isConnected) {
        if (rec.next && rec.next.parentNode === pa) pa.insertBefore(el, rec.next); else pa.appendChild(el);
      } else {
        var av = id('appViews'); if (av) av.appendChild(el);
        el.classList.remove('tr-view-in-pane');
      }
      if (rec.kind === 'route') {
        (function (r) { setTimeout(function () { redrawRoute(r, true); }, 70); })(rec);
      }
    }
    refreshFs();
    if (mode === 'user') { try { if (window.rkHistWithdraw) window.rkHistWithdraw(rec.id); } catch (e1) {} }
    else if (mode === 'forget') { try { if (window.rkHistForget) window.rkHistForget(rec.id); } catch (e2) {} }
    else if (mode === 'back') {
      /* 브라우저 뒤로가기가 꺼낸 경우 = 이미 rkStack 에서 빠짐.
         그런데 talk-mode 가 화면 전환 시 extCloseById(silent) 로 닫은 경우엔 x: 겹이 rkStack 에 남으므로 정리 */
      var still = false;
      try {
        var rs = (window.__talk && window.__talk.rkStack) || [];
        for (var qi = 0; qi < rs.length; qi++) if (rs[qi] && rs[qi].key === 'x:' + rec.id) { still = true; break; }
      } catch (e5) {}
      if (still) { try { if (window.rkHistForget) window.rkHistForget(rec.id); } catch (e6) {} }
    }
    F.closes++; F.lastCloseAt = now();
    try { window.__rk826LastClose = { kind: rec.kind, mode: mode, at: now(), depth: ZS.length }; } catch (e3) {}
    return true;
  }

  function closeTop(mode) {
    var t = topRec(); if (!t) return false;
    return closeRec(t, mode || 'user');
  }

  function pickViewEl(kind) {
    var sel = kind === 'route' ? '.tr-view-route' : '.tr-view-cctv';
    var s = st();
    if (s.pane === 'left') { var hl = q('#paneLeftView'); var e1 = hl && hl.querySelector(sel); if (e1) return e1; }
    if (s.pane === 'right') { var hr = q('#paneRightView'); var e2 = hr && hr.querySelector(sel); if (e2) return e2; }
    var a = q('#appViews > ' + sel); if (a && !a.closest('#rk826Fs')) return a;
    var all = qa(sel);
    for (var i = 0; i < all.length; i++) {
      var e = all[i]; if (e.closest('#rk826Fs')) continue;
      var c = cs(e), r = e.getBoundingClientRect();
      if (c && c.display !== 'none' && c.pointerEvents !== 'none' && r.width > 60 && r.height > 60) return e;
    }
    return null;
  }

  function openViewZoom(kind, elMaybe) {
    if (ZS.length && topRec().kind === 'tile') return false;
    for (var k = 0; k < ZS.length; k++) if (ZS[k].kind === kind && !ZS[k].closed) return false;
    var el = elMaybe || pickViewEl(kind);
    if (!el || el.closest('#rk826Fs')) return false;
    var r = el.getBoundingClientRect(); if (r.width < 60 || r.height < 60) return false;
    var s = st();
    var host = ensureFs().querySelector('#rk826FsHost');
    var rec = {
      id: 'rk826-zoom:' + kind + ':' + (++SEQ), kind: kind, el: el,
      parent: el.parentNode, next: el.nextSibling,
      viewAt: s.view, paneAt: s.pane,
      title: kind === 'route' ? '경로 지도' : '도로 CCTV',
      saved: { routeView: s.routeView ? { lat: s.routeView.lat, lng: s.routeView.lng, z: s.routeView.z } : null }
    };
    ZS.push(rec);
    el.classList.add('rk826-fs-view');
    host.appendChild(el);
    refreshFs();
    pushHist(rec);
    if (kind === 'route') {
      (function (rr) {
        setTimeout(function () { if (!rr.closed) redrawRoute(rr, false); }, 140);
        setTimeout(function () { if (!rr.closed) redrawRoute(rr, false); }, 460);
      })(rec);
    }
    F.opens++; F.lastKind = kind; F.lastOpenAt = now();
    try { window.__rk826LastOpen = { kind: kind, title: rec.title, at: now() }; } catch (e4) {}
    return true;
  }

  function openTileZoom(card) {
    if (!card || !card.parentNode || card.parentNode.id !== 'cctvGrid') return false;
    if (card.closest('#rk826FsTop')) return false;
    var r = card.getBoundingClientRect(); if (r.width < 30 || r.height < 20) return false;
    var ov = ensureFs();
    var top = ov.querySelector('#rk826FsTop');
    var nmEl = card.querySelector('.tr-cctv-name');
    var nm = nmEl && nmEl.textContent ? String(nmEl.textContent).trim() : '';
    var s = st();
    var rec = {
      id: 'rk826-zoom:tile:' + (++SEQ), kind: 'tile', el: card,
      parent: card.parentNode, next: card.nextSibling,
      viewAt: s.view, paneAt: s.pane,
      title: nm || '도로 CCTV'
    };
    ZS.push(rec);
    card.classList.add('rk826-fs-tile');
    top.appendChild(card);
    refreshFs();
    pushHist(rec);
    F.opens++; F.lastKind = 'tile'; F.lastOpenAt = now();
    try { window.__rk826LastOpen = { kind: 'tile', title: rec.title, at: now() }; } catch (e4) {}
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ③-b 탭 감지 — 드래그·핀치가 아닌 «톡»만 (pointerdown → click 좌표·시간 검사)
     ══════════════════════════════════════════════════════════════════════════════ */
  var G = { id: null, x: 0, y: 0, t: 0, multi: false, valid: false };

  document.addEventListener('pointerdown', function (e) {
    try {
      if (e.pointerType === 'mouse' && e.button !== 0) { G.valid = false; return; }
      if (G.valid && G.id !== e.pointerId) { G.multi = true; return; }   /* 두 번째 손가락 = 핀치 → 탭 아님 */
      G.id = e.pointerId; G.x = e.clientX; G.y = e.clientY; G.t = now(); G.multi = false; G.valid = true;
    } catch (e0) {}
  }, true);
  document.addEventListener('pointercancel', function () { G.valid = false; }, true);
  document.addEventListener('click', function (e) {
    try {
      var t0 = e.target;
      /* 확대(#rk826Fs) 중 경로 지도 하단 [도로 CCTV] · [전국 관제] 를 누르면:
         먼저 확대를 정상 닫고(rkHistWithdraw) → 잠시 뒤 그 칩을 다시 눌러 화면 전환(히스토리 깨끗) */
      if (ZS.length && t0 && t0.closest && t0.closest('#routeBar [data-nw]')) {
        var chip = t0.closest('#routeBar [data-nw]');
        try { e.preventDefault(); e.stopPropagation(); } catch (e0p) {}
        closeTop('user');
        setTimeout(function () { try { chip.click(); } catch (e0c) {} }, 150);
        return;
      }
      var tapOk = G.valid && !G.multi && (now() - G.t) <= 900 && Math.abs(e.clientX - G.x) <= 12 && Math.abs(e.clientY - G.y) <= 12;
      G.valid = false;
      if (!tapOk) return;
      if (handleTap(e.target)) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} }
    } catch (e1) { F.errors++; }
  }, true);

  var EXCLUDE_ROUTE = 'button, a, input, select, textarea, [role="button"], .tr-map-pop, #routeBar, #routeToast, #routeLocBanner, .tr-map-cpin, #routeSum';

  function handleTap(t) {
    if (!t || !t.closest) return false;
    var inFs = !!t.closest('#rk826Fs');

    /* 1) 도로 CCTV 6분할 개별 타일 → 그 타일만 100% 전체화면 */
    var card = t.closest('.tr-cctv-card');
    if (card && card.closest('#cctvGrid') && !card.closest('#rk826FsTop')) {
      var tp = topRec();
      if (tp && tp.kind === 'tile') return false;
      return openTileZoom(card) ? true : false;
    }

    /* 2) 경로 지도 — 지도·헤더(버튼·핀·팝업·하단 바 제외) 톡 → 100% 전체화면 (다시 톡 = 닫기) */
    var rv = t.closest('.tr-view-route');
    if (rv) {
      if (t.closest('.tr-pane-bar')) return false;
      if (t.closest(EXCLUDE_ROUTE)) return false;
      if (isZoomed(rv)) { F.toggles++; return closeTop('user'); }
      if (inFs) return false;
      return openViewZoom('route', rv);
    }

    /* 3) 도로 CCTV 화면 — 헤더·안내줄 톡 → 100% 전체화면 (다시 톡 = 닫기) */
    var cv = t.closest('.tr-view-cctv');
    if (cv) {
      if (t.closest('.tr-pane-bar')) return false;
      if (t.closest('button, a, input, select, textarea, [role="button"]')) return false;
      if (isZoomed(cv)) { F.toggles++; return closeTop('user'); }
      if (inFs) return false;
      return openViewZoom('cctvview', cv);
    }
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     주기 점검 — 옆 칸 유리 클래스 · 확대 중 화면 전환/분리 시 자동 정리
     ══════════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      paneGlassSync();
      for (var i = ZS.length - 1; i >= 0; i--) {
        var rec = ZS[i];
        if (!rec || rec.closed) continue;
        if (!rec.el || !rec.el.isConnected) { closeRec(rec, 'forget'); continue; }
        var s = st();
        if (s.view !== rec.viewAt || s.pane !== rec.paneAt) closeRec(rec, 'forget');
      }
    } catch (e0) { F.errors++; }
  }

  function init() {
    tick();
    setInterval(tick, 150);
    window.addEventListener('load', tick);
    try { window.addEventListener('resize', function () { refreshFs(); }); } catch (e0) {}
    try { document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); }); } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     검증용 API
     ══════════════════════════════════════════════════════════════════════════════ */
  function alphaOf(col) {
    var m = String(col || '').match(/rgba?\(([^)]+)\)/); if (!m) return null;
    var p = m[1].split(',').map(parseFloat); return p.length > 3 ? p[3] : 1;
  }

  window.__rk826 = {
    ver: VERSION,
    openRoute: function () { return openViewZoom('route'); },
    openCctvView: function () { return openViewZoom('cctvview'); },
    openTile: function (i) { var c = qa('#cctvGrid .tr-cctv-card')[Number(i) || 0]; return c ? openTileZoom(c) : false; },
    close: function () { return closeTop('user'); },
    closeForget: function () { return closeTop('forget'); },
    state: function () {
      var t = topRec();
      var ov = id('rk826Fs');
      var tr = t && t.el ? rect(t.el) : null;
      var vr = null; if (t) { try { vr = getComputedStyle(t.el); } catch (e0) {} }
      return {
        open: ZS.length > 0, depth: ZS.length,
        kind: t ? t.kind : '', title: t ? t.title : '',
        stack: ZS.map(function (r) { return { kind: r.kind, title: r.title, id: r.id, el: r.el ? (r.el.id || String(r.el.className || '').slice(0, 40)) : '' }; }),
        rect: tr, view: t ? t.viewAt : '', pane: t ? t.paneAt : '',
        ovHidden: !ov || ov.hidden, ovCls: ov ? ov.className : '',
        elPos: vr ? vr.position : '', elDisplay: vr ? vr.display : '',
        errors: F.errors, opens: F.opens, closes: F.closes, toggles: F.toggles, lastKind: F.lastKind,
        lastOpenAt: F.lastOpenAt, lastCloseAt: F.lastCloseAt
      };
    },
    glassState: function () {
      var out = {};
      var rh = q('.tr-view-route > .tr-view-head');
      if (rh) {
        var c = cs(rh), rb = rh.querySelector('b'), rs = rh.querySelector('.tr-sub'), rm = rh.querySelector('.tr-mini-btn');
        out.routeHead = { bg: c.backgroundColor, a: alphaOf(c.backgroundColor), bf: c.backdropFilter || c.webkitBackdropFilter, pos: c.position, top: rect(rh).t, h: rect(rh).h,
          bCol: rb ? cs(rb).color : '', bSh: rb ? cs(rb).textShadow : '', subCol: rs ? cs(rs).color : '', subSh: rs ? cs(rs).textShadow : '',
          btnBg: rm ? cs(rm).backgroundColor : '', btnCol: rm ? cs(rm).color : '' };
      }
      var ch = q('.tr-view-cctv > .tr-view-head');
      if (ch) {
        var c2 = cs(ch), cb = ch.querySelector('b'), csb = ch.querySelector('.tr-sub');
        out.cctvHead = { bg: c2.backgroundColor, a: alphaOf(c2.backgroundColor), bf: c2.backdropFilter || c2.webkitBackdropFilter, h: rect(ch).h, br: c2.borderRadius,
          bCol: cb ? cs(cb).color : '', bSh: cb ? cs(cb).textShadow : '', subCol: csb ? cs(csb).color : '' };
      }
      var pb = q('.tr-pane-in.rk826-glass > .tr-pane-bar') || q('.tr-pane-bar');
      if (pb) {
        var c3 = cs(pb), pbb = pb.querySelector('b'), pbl = pb.querySelector('.tr-pane-live');
        out.paneBar = { bg: c3.backgroundColor, a: alphaOf(c3.backgroundColor), bf: c3.backdropFilter || c3.webkitBackdropFilter, pos: c3.position, glass: !!pb.parentNode.classList.contains('rk826-glass'), r: rect(pb),
          bCol: pbb ? cs(pbb).color : '', bSh: pbb ? cs(pbb).textShadow : '', liveBg: pbl ? cs(pbl).backgroundColor : '', liveCol: pbl ? cs(pbl).color : '' };
      }
      var pv = q('.tr-pane-in.rk826-glass .tr-pane-host .tr-view-route > .tr-view-head');
      if (pv) {
        var c4 = cs(pv);
        out.paneRouteHead = { bg: c4.backgroundColor, a: alphaOf(c4.backgroundColor), bf: c4.backdropFilter || c4.webkitBackdropFilter, top: rect(pv).t, h: rect(pv).h };
      }
      var rm2 = q('.tr-view-route > #routeMap');
      if (rm2) out.routeMap = rect(rm2);
      out.glassPanes = qa('.tr-pane-in.rk826-glass').map(function (e) { return e.id; });
      /* «‹ 좌우 스와이프 ›» 글씨 알약 — 화면에 보이는 것 0 */
      var pills = qa('.rk824-swhint, #rk824ViewHint, #rk824CctvHint').map(function (e) {
        var c = cs(e); var r = e.getBoundingClientRect();
        return { id: e.id, disp: c.display, vis: c.visibility, op: c.opacity, w: Math.round(r.width), h: Math.round(r.height), shown: c.display !== 'none' && r.width > 2 && r.height > 2 };
      });
      out.pills = pills;
      out.pillShown = pills.filter(function (x) { return x.shown; }).length;
      /* 좌우 가장자리 화살표 */
      function arr(el) { if (!el) return null; var c = cs(el); var b = el.querySelector('b'); var bc = b ? cs(b) : null; var r = b ? b.getBoundingClientRect() : null; return { op: c.opacity, disp: c.display, pe: c.pointerEvents, bBg: bc ? bc.backgroundColor : '', bA: bc ? alphaOf(bc.backgroundColor) : null, bBf: bc ? (bc.backdropFilter || bc.webkitBackdropFilter) : '', bW: r ? Math.round(r.width) : 0, bH: r ? Math.round(r.height) : 0, bPe: bc ? bc.pointerEvents : '', bR: r ? { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) } : null }; }
      out.edgeL = arr(id('edgeHoldL')); out.edgeR = arr(id('edgeHoldR'));
      var r = root.getBoundingClientRect();
      out.rootW = Math.round(r.width); out.rootH = Math.round(r.height);
      out.sw = document.documentElement.scrollWidth; out.iw = window.innerWidth;
      out.hasEdgeNav = root.classList.contains('has-edge-nav');
      return out;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
