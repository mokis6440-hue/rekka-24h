/* ══════════════════════════════════════════════════════════════════════════
   v790 — 관리자 창도 «1 · 2-1 · 2-2» 3단 (사장님 지시 2026-12-18 「관리자도 같이 해놔」)
     · 1 작업            — 사고제보 · 정회원 · 출동업체 · 배차내역 · 전국관제 · 정산 · 라이드청구 · 청구·견적
     · 2-1 설정·단가·권한 — ERP(연동키·회사코드) · 광고 · 영상·속보 · 공지(문자) · 약정서 · 제휴 · 프로그램
     · 2-2 서류함·장부·매뉴얼 — 명부(장부) · 홍보·도메인 현황 · IT 용어사전(매뉴얼) · 이전 제작 보관함
   · 탭 단추 19개는 하나도 지우지 않고 세 칸으로 «나누어» 옮긴다(기능·id·onclick 그대로).
   · PC·TV(min-width:1024px) — 세 칸을 가로로 나란히 펼치고, 고른 탭의 내용은 그 칸 안에 뜬다.
   · 폰 — `1`을 크게 쓰고, `2-1`·`2-2` 카드를 [꺼내기] 또는 0.35초 꾹 누르면 그 내용이
           `1페이지` 맨 위 작업대로 올라오고 [닫기]면 보던 자리로 돌아간다.
   · 잠금 — 인증(관리자 키/PIN) 전에는 이 3단 화면이 «절대» 열리지 않는다(#adm-body 안에만 있다).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk3adm) return;
  window.__rk3adm = 1;

  var GROUPS = {
    '1': { lb: '1 작업', hint: '청구·견적·결재·라이드 — 지금 하는 일', keys: ['tip', 'vip', 'prt', 'dsp', 'obs', 'settle', 'inv', 'bill'] },
    '21': { lb: '2-1 설정·단가·권한', hint: '계약단가·연동키·광고·문자', keys: ['erp', 'ads', 'vid', 'ntc', 'agt', 'pact', 'sys'] },
    '22': { lb: '2-2 서류함·장부·매뉴얼', hint: '명부·보관함·용어사전·현황', keys: ['mng', 'promo', 'itdic', 'arc'] }
  };
  var S = { page: '1', built: 0, lastWarn: 0, suppress: 0, prevTab: 'tip', dockTab: '' };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function toast(m) { try { if (typeof window.setToast === 'function') setToast(m); } catch (e) {} }
  function keyOfTab(t) {
    for (var g in GROUPS) if (GROUPS[g].keys.indexOf(t) >= 0) return g;
    return '1';
  }
  function tabOfBtn(b) {
    var id = b && b.id || '';
    var m = /^adm-t-(.+)$/.exec(id);
    if (m) return m[1];
    var oc = b && b.getAttribute && (b.getAttribute('onclick') || '');
    var m2 = /admTab\('([^']+)'\)/.exec(oc);
    return m2 ? m2[1] : '';
  }
  function isWide() { try { return window.matchMedia('(min-width:1024px)').matches; } catch (e) { return window.innerWidth >= 1024; } }
  function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 16); } catch (e) {} }

  /* ── ① 3단 상자 만들기 ─────────────────────────────────────────────────── */
  function build() {
    var body = $('adm-body');
    if (!body) return false;
    var wrap = $('rk3adm');
    if (wrap && body.contains(wrap)) { S.built = 1; return true; }

    wrap = document.createElement('div');
    wrap.id = 'rk3adm';
    wrap.className = 'rk3adm';
    wrap.setAttribute('data-page', '1');

    var bar = '<div class="rk3adm-bar" role="tablist" aria-label="관리자 — 작업 / 설정·단가·권한 / 서류함·장부·매뉴얼">';
    ['1', '21', '22'].forEach(function (g) {
      bar += '<button type="button" role="tab" class="rk3adm-b' + (g === '1' ? ' on' : '') + '" data-g="' + g + '"'
        + ' aria-selected="' + (g === '1' ? 'true' : 'false') + '">' + GROUPS[g].lb + '</button>';
    });
    bar += '</div>';
    wrap.innerHTML = bar;

    ['1', '21', '22'].forEach(function (g) {
      var col = document.createElement('section');
      col.className = 'rk3adm-col' + (g === '1' ? ' on' : '');
      col.setAttribute('data-g', g);
      col.innerHTML = '<header class="rk3adm-h"><b>' + GROUPS[g].lb + '</b><span>' + GROUPS[g].hint + '</span></header>'
        + '<div class="rk3adm-tabs" role="group" aria-label="' + GROUPS[g].lb + ' 탭"></div>'
        + '<div class="rk3adm-slot"></div>';
      wrap.appendChild(col);
    });

    var tabs = $('adm-tabs');
    if (tabs && tabs.parentNode === body) body.insertBefore(wrap, tabs);
    else body.insertBefore(wrap, body.firstChild);
    if (tabs) { try { tabs.classList.add('rk3adm-hide'); tabs.style.display = 'none'; } catch (e0) {} }

    /* 안내 바 — 폰에서 칸 넘기기 */
    wrap.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rk3adm-b') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      setPage(b.getAttribute('data-g'));
    }, true);

    /* 칸 안의 탭 단추 — 폰에서는 «꺼내기»(1페이지 작업대), PC에서는 그 칸에 내용 */
    wrap.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.cr-tab') : null;
      if (!t || !wrap.contains(t)) return;
      var g = t.closest('.rk3adm-col');
      g = g ? g.getAttribute('data-g') : '1';
      if (isWide() || g === '1') return;              /* PC·1번 칸은 원래 admTab 이 그대로 처리 */
      var k = tabOfBtn(t);
      if (!k) return;
      ev.preventDefault(); ev.stopPropagation();
      ev.stopImmediatePropagation && ev.stopImmediatePropagation();
      pullOut(k, t.textContent.trim());
    }, true);

    S.built = 1;
    arrange();
    return true;
  }

  /* 탭 단추를 세 칸으로 나누어 옮긴다 (19개·나중에 붙는 «이전 제작 보관함»까지) */
  function arrange() {
    var wrap = $('rk3adm');
    var tabs = $('adm-tabs');
    if (!wrap || !tabs) return;
    qa('.cr-tab', tabs).forEach(function (b) {
      var t = tabOfBtn(b), g = keyOfTab(t);
      var host = wrap.querySelector('.rk3adm-col[data-g="' + g + '"] .rk3adm-tabs');
      if (host && b.parentNode !== host) { try { host.appendChild(b); } catch (e0) {} }
    });
    /* 내용(#adm-list)은 고른 탭이 든 칸으로 */
    placeList();
    /* 잠그기 단추는 «1 작업» 칸 맨 아래 */
    var body = $('adm-body');
    var out = (body && body.querySelector('.adm-logout')) || wrap.querySelector('.adm-logout');
    var col1 = wrap.querySelector('.rk3adm-col[data-g="1"]');
    if (out && col1 && out.parentNode !== col1) { try { col1.appendChild(out); } catch (e1) {} }
    /* 빈 칸은 감춘다 */
    qa('.rk3adm-col', wrap).forEach(function (c) {
      var has = !!c.querySelector('.cr-tab');
      c.classList.toggle('rk3adm-empty', !has);
    });
  }

  function placeList() {
    var wrap = $('rk3adm'), list = $('adm-list');
    if (!wrap || !list) return;
    var g = keyOfTab((window.admState && window.admState.tab) || 'tip');
    if (!isWide()) g = '1';                            /* 폰은 언제나 1페이지가 내용 자리 */
    var slot = wrap.querySelector('.rk3adm-col[data-g="' + g + '"] .rk3adm-slot');
    if (slot && list.parentNode !== slot) { try { slot.appendChild(list); } catch (e) {} }
  }

  function setPage(g) {
    S.page = g;
    var wrap = $('rk3adm'); if (!wrap) return;
    wrap.setAttribute('data-page', g);
    qa('.rk3adm-b', wrap).forEach(function (b) {
      var on = b.getAttribute('data-g') === g;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    qa('.rk3adm-col', wrap).forEach(function (c) {
      c.classList.toggle('on', c.getAttribute('data-g') === g);
    });
    if (!isWide()) placeList();
  }

  /* ── ② 폰 — 카드를 1페이지 작업대로 꺼내기 ─────────────────────────────── */
  function dockPlate() {
    var wrap = $('rk3adm'); if (!wrap) return null;
    var col1 = wrap.querySelector('.rk3adm-col[data-g="1"] .rk3adm-slot');
    if (!col1) return null;
    var pl = $('rk3adm-dock');
    if (!pl) {
      pl = document.createElement('div');
      pl.id = 'rk3adm-dock';
      pl.className = 'rk3-dock';
      col1.insertBefore(pl, col1.firstChild);
    }
    return pl;
  }

  function pullOut(k, label) {
    if (isWide()) { if (window.admTab) window.admTab(k); return true; }
    var pl = dockPlate(); if (!pl) return false;
    S.prevTab = (window.admState && window.admState.tab) || 'tip';
    S.dockTab = k;
    var item = $('rk3adm-dk');
    if (!item) {
      item = document.createElement('div');
      item.id = 'rk3adm-dk';
      item.className = 'rk3-dk';
      item.innerHTML = '<div class="rk3-dk-h">'
        + '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><use href="#i-pin"/></svg>'
        + '<b></b>'
        + '<button type="button" data-a="pin" title="1페이지에 계속 남겨 두기">고정</button>'
        + '<button type="button" data-a="close" title="보던 자리로 돌려놓기">닫기</button></div>';
      item.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-a]') : null;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        if (b.getAttribute('data-a') === 'close') { closeDock(); return; }
        var on = !b.classList.contains('on');
        b.classList.toggle('on', on);
        try { localStorage.setItem('rk3adm-pin', on ? S.dockTab : ''); } catch (e) {}
        toast(on ? '이 설정 화면은 1페이지에 계속 남겨 둡니다.' : '고정을 풀었습니다 — 닫으면 원래 자리로 돌아갑니다.');
      }, true);
      pl.appendChild(item);
      pl.classList.add('has');
    }
    item.querySelector('b').textContent = (label || k) + ' 설정';
    setPage('1');
    if (window.admTab) window.admTab(k);
    setTimeout(placeList, 30);
    toast(label + ' — 1페이지 작업대로 꺼냈습니다. [닫기]를 누르면 원래 자리로 돌아갑니다.');
    haptic(16);
    return true;
  }

  function closeDock() {
    var item = $('rk3adm-dk'), pl = $('rk3adm-dock');
    if (!item) return;
    try { item.classList.add('out'); } catch (e0) {}
    setTimeout(function () {
      try { if (item.parentNode) item.parentNode.removeChild(item); } catch (e1) {}
      if (pl && !pl.children.length) pl.classList.remove('has');
    }, 200);
    S.dockTab = '';
    if (window.admTab) window.admTab(S.prevTab || 'tip');
    setTimeout(placeList, 30);
    toast('보던 자리로 돌려놓았습니다.');
  }

  /* ── ③ admTab · openAdminSheet 감싸기 ──────────────────────────────────── */
  function wrapApi() {
    if (typeof window.admTab === 'function' && !window.admTab.__rk3) {
      var oa = window.admTab;
      var wa = function () {
        /* v790 — 관리자 키가 없는데 창이 닫혀 있으면 «토스트만» 띄우지 말고
           레키 잠금 경고 + 비밀번호 입력창을 바로 열어 준다 */
        var has = false;
        try { has = !!(window.admKey && window.admKey()); } catch (eK) { has = false; }
        if (!has && !S.suppress) {
          var sh = $('admin-sheet');
          if (!sh || sh.hidden) { try { if (window.openAdminSheet) window.openAdminSheet(); } catch (eK2) {} return false; }
        }
        try {
          var g = keyOfTab(arguments[0] || 'tip');
          var wrap = $('rk3adm');
          if (wrap && !isWide()) { /* 폰은 1페이지 자리에 그대로 */ }
          else if (wrap) {
            var slot = wrap.querySelector('.rk3adm-col[data-g="' + g + '"] .rk3adm-slot');
            var list = $('adm-list');
            if (slot && list && list.parentNode !== slot) slot.appendChild(list);
          }
        } catch (e0) {}
        var r = oa.apply(null, arguments);
        try { placeList(); arrange(); } catch (e1) {}
        return r;
      };
      wa.__rk3 = 1;
      try { window.admTab = wa; } catch (e2) {}
    }
    /* 인증 전에는 «반드시» 레키 경고 + 잠금을 거친다 (모든 진입 경로 공통) */
    if (typeof window.openAdminSheet === 'function' && !window.openAdminSheet.__rk3) {
      var oo = window.openAdminSheet;
      var wo = function () {
        var has = false;
        try { has = !!(window.admKey && window.admKey()); } catch (e0) { has = false; }
        if (!has) { try { has = String(localStorage.getItem('rk_admin_key_v1') || '') !== ''; } catch (e1) {} }
        if (!has && !S.suppress && typeof window.rkAdminWarn === 'function') {
          S.suppress = 1;
          try {
            window.rkAdminWarn(function () {
              S.suppress = 0;
              try { oo.apply(null, []); } catch (e2) { S.suppress = 0; }
            });
          } catch (e3) { S.suppress = 0; }
          return;
        }
        var r = oo.apply(null, arguments);
        try { if (has) { build(); arrange(); } } catch (e4) {}
        return r;
      };
      wo.__rk3 = 1;
      try { window.openAdminSheet = wo; } catch (e5) {}
    }
    /* 경고가 뜬 동안에는 시트 머리줄을 아래로 내려 겹치지 않게 */
    if (typeof window.rkAdminWarn === 'function' && !window.rkAdminWarn.__rk3) {
      var ow = window.rkAdminWarn;
      var ww = function () {
        S.lastWarn = Date.now();
        try { document.body.classList.add('rk-adm-warn-on'); } catch (e0) {}
        setTimeout(function () { try { document.body.classList.remove('rk-adm-warn-on'); } catch (e1) {} }, 2600);
        return ow.apply(null, arguments);
      };
      ww.__rk3 = 1;
      try { window.rkAdminWarn = ww; } catch (e2) {}
    }
  }

  /* ── ④ 폰에서 꾹 누르면 꺼내기 (PC는 숨김) ────────────────────────────── */
  function addPins() {
    if (isWide()) { qa('.rk3adm-tabs .rk3-mdf').forEach(function (b) { b.remove(); }); return; }
    ['21', '22'].forEach(function (g) {
      var host = document.querySelector('#rk3adm .rk3adm-col[data-g="' + g + '"] .rk3adm-tabs');
      if (!host) return;
      qa('.cr-tab', host).forEach(function (b) {
        b.classList.add('rk3-mod');
        /* 좁은 탭 카드에는 [꺼내기] 단추를 달지 않는다 — 글자를 가린다.
           대신 «톡» 또는 «0.35초 꾹» 이면 그대로 1페이지 작업대로 올라온다(위 클릭 처리). */
        if (!b.__rk3lp) {
          b.__rk3lp = 1;
          var t = 0, sx = 0, sy = 0, moved = 0, down = 0;
          function clr() { if (t) { clearTimeout(t); t = 0; } }
          b.addEventListener('pointerdown', function (ev) {
            if (ev.pointerType === 'mouse' && ev.button !== 0) return;
            if (ev.target.closest && ev.target.closest('.rk3-mdf')) return;
            down = 1; moved = 0; sx = ev.clientX; sy = ev.clientY; clr();
            t = setTimeout(function () { t = 0; if (!down || moved) return; haptic(18); pullOut(tabOfBtn(b), b.textContent.trim()); }, 350);
          }, { passive: true });
          b.addEventListener('pointermove', function (ev) {
            if (!down) return;
            if (Math.abs(ev.clientX - sx) > 10 || Math.abs(ev.clientY - sy) > 10) { moved = 1; clr(); }
          }, { passive: true });
          ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
            b.addEventListener(n, function () { down = 0; clr(); }, { passive: true });
          });
          b.addEventListener('touchstart', function (ev) {
            var tp = ev.touches && ev.touches[0]; if (!tp) return;
            if (ev.target.closest && ev.target.closest('.rk3-mdf')) return;
            sx = tp.clientX; sy = tp.clientY; moved = 0; down = 1; clr();
            t = setTimeout(function () { t = 0; if (!down || moved) return; haptic(18); pullOut(tabOfBtn(b), b.textContent.trim()); }, 350);
          }, { passive: true });
          b.addEventListener('touchmove', function (ev) {
            var tp = ev.touches && ev.touches[0]; if (!tp) return;
            if (Math.abs(tp.clientX - sx) > 10 || Math.abs(tp.clientY - sy) > 10) { moved = 1; clr(); }
          }, { passive: true });
          b.addEventListener('touchend', function () { down = 0; clr(); }, { passive: true });
        }
      });
    });
  }

  /* ── ⑤ 켜기 ────────────────────────────────────────────────────────────── */
  function tick() {
    wrapApi();
    var body = $('adm-body');
    if (!body) return;
    var wide = isWide();
    try { body.classList.toggle('rk3adm-on', true); } catch (e0) {}
    build();
    arrange();
    addPins();
    /* 칸 머리말 — 폰에서는 «톡·꾹» 안내까지 */
    try {
      ['1', '21', '22'].forEach(function (g) {
        var sp = document.querySelector('#rk3adm .rk3adm-col[data-g="' + g + '"] .rk3adm-h span');
        if (!sp) return;
        var base = GROUPS[g].hint;
        if (!isWide() && g !== '1') base += ' · 카드를 톡/0.35초 꾹 누르면 1페이지로 올라옵니다';
        if (sp.textContent !== base) sp.textContent = base;
      });
    } catch (eH) {}
    if (wide) {
      qa('.rk3adm-col', $('rk3adm')).forEach(function (c) { c.classList.add('on'); });
    } else {
      setPage(S.page || '1');
    }
  }
  var iv = setInterval(tick, 900);
  function boot() { tick(); setTimeout(tick, 1200); setTimeout(tick, 3000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('resize', function () { setTimeout(tick, 150); }, { passive: true });

  window.rk3admPull = pullOut;
  window.rk3admPage = setPage;

  /* 뒤로가기 역순 — 관리자 1 작업 → 2-1 → 2-2 (2-2 → 2-1 → 1) */
  try {
    if (window.RK3 && window.RK3.nav) {
      window.RK3.nav({
        key: 'adm',
        idx: function () {
          var sh = $('admin-sheet');
          if (!sh || sh.hidden) return -1;
          if (!$('adm-body') || $('adm-body').hidden) return -1;
          var p = S.page || '1';
          return p === '1' ? 0 : (p === '21' ? 1 : 2);
        },
        goTo: function (i) { setPage(i <= 0 ? '1' : (i === 1 ? '21' : '22')); }
      });
    }
  } catch (eNav) {}
})();
