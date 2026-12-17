/* ══════════════════════════════════════════════════════════════════════════
   v790 — 공통 틀 (사장님 확정 2026-12-18)
     ① PC·TV 와이드(min-width:1024px) — `1` · `2-1` · `2-2` 가로 3단 나란히
     ② 폰 — `2-1`·`2-2`의 카드를 [꺼내기] 또는 0.35초 꾹 눌러 `1페이지` 맨 위 작업대로
        · [닫기] = 원래 자리로 복귀 · [고정] = 1페이지에 계속
     ③ 유리 폴더·바둑판·대문 타일을 누르면 «▷ 바로 실행» 중간 안내 없이 기능이 곧장 열린다
   기존 기능은 지우지 않고 자리만 옮긴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.RK3) return;

  var MW = 1024;
  var S = { sur: [], wide: null, boosted: 0 };
  var NAVS = [];          /* 뒤로가기 역순용 표면 목록 (맨 위에서 미리 만든다) */

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function toast(m) { try { if (typeof window.setToast === 'function') setToast(m); } catch (e) {} }
  function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 16); } catch (e) {} }
  function isWide() {
    try { return window.matchMedia('(min-width:' + MW + 'px)').matches; } catch (e) { return window.innerWidth >= MW; }
  }
  function ico(id, w) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:' + (w || 10) + 'px;height:' + (w || 10) + 'px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round"><use href="#' + id + '"/></svg>';
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ══ ① 폰 작업대(꺼내기) ═════════════════════════════════════════════════ */
  function plateFor(su) {
    var p1 = su.pages()[0];
    if (!p1) return null;
    var pl = p1.querySelector(':scope > .rk3-dock');
    if (!pl) {
      pl = document.createElement('div');
      pl.className = 'rk3-dock';
      pl.id = 'rk3-dock-' + su.key;
      pl.setAttribute('aria-live', 'polite');
      p1.insertBefore(pl, p1.firstChild);
    }
    return pl;
  }

  function idOf(su, pageIdx, el, i) {
    if (el.getAttribute('data-rk3id')) return el.getAttribute('data-rk3id');
    var id = su.key + ':' + pageIdx + ':' + i;
    el.setAttribute('data-rk3id', id);
    return id;
  }

  function cleanTitle(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    /* «Quick pick · 비우기» 같은 단추·배지는 제목에서 빼고, 제목 뒤는 모두 자른다 */
    t = t.replace(/\s*(Quick pick|Voice fill|Not entered|None|비우기|펼치기|접기)\b[\s\S]*$/gi, '').trim();
    t = t.replace(/\s*[A-Za-z][A-Za-z0-9 .]{1,18}$/, '').trim();
    return (t || '내용').slice(0, 26);
  }

  function titleOf(el) {
    var t = el.getAttribute('data-rk3title');
    if (t) return cleanTitle(t);
    var sm = el.querySelector(':scope > summary');
    if (sm) {
      var tt = sm.querySelector('.fh-title, b, strong');
      t = (tt ? tt.textContent : sm.textContent) || '';
      t = t.replace(/\s+/g, ' ').trim();
      if (t) return cleanTitle(t);
    }
    var b = el.querySelector('b, strong, h3, h4');
    t = ((b ? b.textContent : '') || el.textContent || '');
    return cleanTitle(t);
  }

  function dockable(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.classList.contains('rk3-dock') || el.classList.contains('rk3-dk')) return false;
    if (el.classList.contains('rkc789-lead') || el.classList.contains('cctv-p2head') || el.classList.contains('cctv-p3head')) return false;
    /* 피드백 줄은 «꺼내기» 대상이 아니다(작은 단추 하나라 끌어와도 쓸 게 없다) */
    if (el.classList.contains('sheet-fb') || el.classList.contains('fv-fb')) return false;
    if (el.hasAttribute('data-rk3skip')) return false;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'TEMPLATE') return false;
    var cs = null;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (!el.textContent.replace(/\s+/g, '').length && !el.querySelector('img, svg, table, input, button, a')) return false;
    return true;
  }

  function mkPinBtn(su, el) {
    /* 단추를 «그 카드 안»에 띄우려면 카드가 기준점(position)이어야 한다.
       CSS 로 안 잡히는 카드는 inline 으로 잡고, 그것도 막히면 단추를 달지 않는다
       (엉뚱한 자리에 떠서 화면을 가리는 일 방지). */
    try {
      var pos = getComputedStyle(el).position;
      if (pos === 'static') el.style.setProperty('position', 'relative', 'important');
      pos = getComputedStyle(el).position;
      if (pos === 'static') return null;
    } catch (eP) { return null; }
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rk3-mdf';
    b.innerHTML = ico('i-pin', 9) + '<span>꺼내기</span>';
    b.setAttribute('aria-label', titleOf(el) + ' — 1페이지로 꺼내기');
    b.addEventListener('click', function (ev) {
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
      try { ev.stopImmediatePropagation(); } catch (e) {}
      haptic(14);
      dock(su, el);
    }, true);
    b.addEventListener('pointerdown', function (ev) { try { ev.stopPropagation(); } catch (e) {} }, true);
    return b;
  }

  function bindLongPress(su, el) {
    if (el.__rk3lp) return;
    el.__rk3lp = 1;
    var t = 0, sx = 0, sy = 0, moved = 0, down = 0;
    function clr() { if (t) { clearTimeout(t); t = 0; } }
    el.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (ev.target && ev.target.closest && ev.target.closest('.rk3-mdf')) return;
      down = 1; moved = 0; sx = ev.clientX; sy = ev.clientY;
      clr();
      t = setTimeout(function () {
        t = 0;
        if (!down || moved) return;
        try { el.classList.add('rk3-lp'); setTimeout(function () { el.classList.remove('rk3-lp'); }, 220); } catch (e0) {}
        haptic(18);
        dock(su, el);
      }, 350);
    }, { passive: true });
    el.addEventListener('pointermove', function (ev) {
      if (!down) return;
      if (Math.abs(ev.clientX - sx) > 10 || Math.abs(ev.clientY - sy) > 10) { moved = 1; clr(); }
    }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) {
      el.addEventListener(n, function () { down = 0; clr(); }, { passive: true });
    });
    /* 포인터가 없는 옛 브라우저 — 손가락 이벤트로도 */
    el.addEventListener('touchstart', function (ev) {
      var tp = ev.touches && ev.touches[0]; if (!tp) return;
      if (ev.target && ev.target.closest && ev.target.closest('.rk3-mdf')) return;
      sx = tp.clientX; sy = tp.clientY; moved = 0; down = 1; clr();
      t = setTimeout(function () { t = 0; if (!down || moved) return; haptic(18); dock(su, el); }, 350);
    }, { passive: true });
    el.addEventListener('touchmove', function (ev) {
      var tp = ev.touches && ev.touches[0]; if (!tp) return;
      if (Math.abs(tp.clientX - sx) > 10 || Math.abs(tp.clientY - sy) > 10) { moved = 1; clr(); }
    }, { passive: true });
    el.addEventListener('touchend', function () { down = 0; clr(); }, { passive: true });
  }

  function pins(su, ids) {
    var k = 'rk3pin:' + su.key;
    var cur = [];
    try { cur = JSON.parse(store(k) || '[]') || []; } catch (e) { cur = []; }
    if (!ids) return cur;
    var out = [];
    for (var i = 0; i < ids.length; i++) if (cur.indexOf(ids[i]) >= 0) out.push(ids[i]);
    store(k, JSON.stringify(out));
    return out;
  }

  function dock(su, el, silent) {
    if (!el || el.closest('.rk3-dk')) return null;
    if (isWide()) return null;
    var pl = plateFor(su);
    if (!pl) return null;
    var rec = { el: el, parent: el.parentNode, next: el.nextSibling, id: el.getAttribute('data-rk3id') || '' };
    var item = document.createElement('div');
    item.className = 'rk3-dk';
    item.setAttribute('data-k', rec.id);
    item.innerHTML = '<div class="rk3-dk-h">' + ico('i-pin', 11)
      + '<b></b>'
      + '<button type="button" data-a="pin" title="이 자리에 계속 남겨 두기">고정</button>'
      + '<button type="button" data-a="close" title="원래 자리로 돌려놓기">닫기</button></div>'
      + '<div class="rk3-dk-b"></div>';
    item.querySelector('b').textContent = titleOf(el);
    item.querySelector('.rk3-dk-b').appendChild(el);
    pl.appendChild(item);
    pl.classList.add('has');
    el.__rk3rec = rec;
    item.__rk3rec = rec;
    var pinOn = pins(su).indexOf(rec.id) >= 0;
    item.querySelector('[data-a="pin"]').classList.toggle('on', pinOn);
    item.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button[data-a]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      if (b.getAttribute('data-a') === 'pin') {
        var on = !b.classList.contains('on');
        b.classList.toggle('on', on);
        var list = pins(su);
        var i = list.indexOf(rec.id);
        if (on && i < 0) list.push(rec.id);
        if (!on && i >= 0) list.splice(i, 1);
        pins(su, list);
        toast(on ? '이 카드는 1페이지에 계속 남겨 둡니다.' : '고정을 풀었습니다 — 닫으면 원래 자리로 돌아갑니다.');
        return;
      }
      undock(su, item);
    }, true);
    if (!silent) toast(titleOf(el) + ' — 1페이지 작업대로 꺼냈습니다. [닫기]를 누르면 원래 자리로 돌아갑니다.');
    try { if (pl.scrollIntoView) pl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e2) {}
    return item;
  }

  function undock(su, item) {
    if (!item) return;
    var rec = item.__rk3rec;
    try { item.classList.add('out'); } catch (e0) {}
    setTimeout(function () {
      try {
        if (rec && rec.el && rec.parent) {
          if (rec.next && rec.next.parentNode === rec.parent) rec.parent.insertBefore(rec.el, rec.next);
          else rec.parent.appendChild(rec.el);
          try { rec.el.__rk3rec = null; } catch (e1) {}
        }
      } catch (e2) {}
      try { if (item.parentNode) item.parentNode.removeChild(item); } catch (e3) {}
      var pl = plateFor(su);
      if (pl && !pl.children.length) pl.classList.remove('has');
    }, 200);
    var list = pins(su);
    if (rec && rec.id) {
      var i = list.indexOf(rec.id);
      if (i >= 0) { list.splice(i, 1); pins(su, list); }
    }
    toast('원래 자리로 돌려놓았습니다.');
  }

  /* ══ ② 표면(surface) 붙이기 ═════════════════════════════════════════════ */
  function scan(su) {
    var pages = su.pages();
    if (!pages || pages.length < 3 || !pages[0]) return;
    var from = su.from || [1, 2];
    for (var p = 0; p < from.length; p++) {
      var pi = from[p], pg = pages[pi];
      if (!pg) continue;
      var kids = qa(':scope > *', pg);
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (!dockable(el)) continue;
        idOf(su, pi, el, i);
        if (!el.classList.contains('rk3-mod')) el.classList.add('rk3-mod');
        if (isWide()) continue;
        if (!el.querySelector(':scope > .rk3-mdf') && !el.classList.contains('rk3-nopin')) {
          try { var pb = mkPinBtn(su, el); if (pb) el.appendChild(pb); } catch (e) {}
        }
        if (su.longpress !== false) bindLongPress(su, el);
      }
    }
    /* 고정해 둔 카드 되살리기 */
    var want = pins(su);
    if (want.length && !isWide()) {
      for (var w = 0; w < want.length; w++) {
        var tgt = qa('[data-rk3id="' + want[w] + '"]', pages[0].parentNode || document)[0];
        if (tgt && !tgt.closest('.rk3-dk')) dock(su, tgt, true);
      }
    }
  }

  function paint(su) {
    var pages = su.pages();
    if (!pages || pages.length < 3 || !pages[0]) return false;
    var wrap = pages[0].parentNode;
    if (!wrap) return false;
    var wide = isWide();
    try { wrap.classList.toggle('rk3-wide', wide); } catch (e0) {}
    for (var i = 0; i < pages.length; i++) {
      if (!pages[i]) continue;
      try { pages[i].setAttribute('data-rk3lb', (su.labels && su.labels[i]) || ''); } catch (e1) {}
    }
    try {
      var sh = wrap.closest('.reg-sheet, .fold-view') || wrap;
      if (sh) sh.classList.toggle('rk3-wide-host', wide);
    } catch (e2) {}
    try { document.body.classList.toggle('rk3w', wide); } catch (e3) {}
    if (!wide) {
      try { var pl = plateFor(su); if (pl && !pl.children.length) pl.classList.remove('has'); } catch (e4) {}
    }
    scan(su);
    return true;
  }

  function attach(cfg) {
    if (!cfg || !cfg.key || !cfg.pages) return null;
    var su = { key: cfg.key, pages: cfg.pages, labels: cfg.labels || [], from: cfg.from || [1, 2], longpress: cfg.longpress, done: 0 };
    S.sur.push(su);
    return su;
  }

  function tick() {
    for (var i = 0; i < S.sur.length; i++) {
      var su = S.sur[i];
      var pages = null;
      try { pages = su.pages(); } catch (e) { pages = null; }
      if (!pages || pages.length < 3 || !pages[0] || !pages[0].parentNode) { su.done = 0; continue; }
      /* 화면이 새로 그려져 다른 상자에 붙었으면 다시 */
      if (su.done && su.host === pages[0].parentNode) continue;
      su.host = pages[0].parentNode;
      su.done = paint(su) ? 1 : 0;
    }
  }

  var iv = setInterval(tick, 700);
  function boot() { tick(); setTimeout(tick, 900); setTimeout(tick, 2200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  try {
    window.matchMedia('(min-width:' + MW + 'px)').addEventListener('change', function () { for (var i = 0; i < S.sur.length; i++) S.sur[i].done = 0; tick(); });
  } catch (eMW) {
    try { window.matchMedia('(min-width:' + MW + 'px)').addListener(function () { for (var i = 0; i < S.sur.length; i++) S.sur[i].done = 0; tick(); }); } catch (eMW2) {}
  }
  window.addEventListener('resize', function () { for (var i = 0; i < S.sur.length; i++) S.sur[i].done = 0; setTimeout(tick, 120); }, { passive: true });

  /* ══ ③ 대문·전체 메뉴 타일 → 기능 직행 (▷ 바로 실행 중간 화면 없이) ══════ */
  function directKey(k, from) {
    if (!k) return false;
    if (typeof window.rkMenuRunKey !== 'function') return false;
    var list = window.RK_MENU610 || [];
    var it = null;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].k === k) { it = list[i]; break; }
    if (!it) return false;
    /* 관리자·잠금 메뉴는 반드시 잠금(PIN·관리자 키)을 먼저 통과한다 */
    var locked = !!it.lock;
    var haveKey = false;
    try { haveKey = !!(window.admKey && window.admKey()); } catch (e0) { haveKey = false; }
    if (!haveKey) { try { haveKey = String(localStorage.getItem('rk_admin_key_v1') || '') !== ''; } catch (e1) {} }
    if (locked && !haveKey) {
      try {
        if (window.rkAdminWarn) window.rkAdminWarn();
        else if (window.rkPinAsk) window.rkPinAsk({ sub: '「' + it.t + '」은 관리자 인증이 필요합니다', onOk: function () { directKey(k, from); } });
        else toast('관리자 인증이 필요합니다.');
      } catch (e2) {}
      return true;
    }
    try { if (window.rkAppsClose) window.rkAppsClose(); } catch (e3) {}
    try { if (window.rkGateHide) window.rkGateHide(); } catch (e4) {}
    var ok = false;
    try { ok = !!window.rkMenuRunKey(k, from === 'apps' ? 'apps' : 'gate'); } catch (e5) { ok = false; }
    /* 「네이버·유튜브」처럼 전체 메뉴(APPS)에만 있는 열쇠는 그쪽 표에서도 찾는다 */
    if (!ok) { try { ok = !!window.rkMenuRunKey(k, from === 'apps' ? 'gate' : 'apps'); } catch (e6) { ok = false; } }
    return ok;
  }
  window.rkDirectOpen = directKey;

  /* 대문 20타일 · 전체 메뉴 20칸 — 캡처 단계에서 먼저 가로챈다(안내 화면 대신 기능 직행) */
  function onClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var tile = t.closest('#rk-gate .gt-ch[data-k], #rk-apps .rka-tile[data-k]');
    if (!tile) return;
    var k = tile.getAttribute('data-k');
    if (!k) return;
    var from = tile.closest('#rk-apps') ? 'apps' : 'gate';
    if (directKey(k, from)) {
      try { ev.preventDefault(); } catch (e0) {}
      try { ev.stopPropagation(); } catch (e1) {}
      try { ev.stopImmediatePropagation(); } catch (e2) {}
      return;
    }
    /* 기능을 못 열면 원래 안내 화면으로 */
    try { if (window.rkMenuOpenKey) { window.rkMenuOpenKey(k, from); ev.preventDefault(); ev.stopPropagation(); } } catch (e3) {}
  }
  window.addEventListener('click', onClick, true);

  /* 유리 폴더·바둑판·모니터 카드(런처) — 바깥에서 부르는 통로도 직행으로 */
  function wrapLauncherApi() {
    /* 대문·음성·바로가기가 부르는 통로(rkGateOpen)도 «직행» — 안내 화면을 거치지 않는다.
       관리자·잠금 메뉴는 directKey 안에서 레키 경고 + 비밀번호 입력으로 이어진다. */
    if (typeof window.rkGateOpen === 'function' && !window.rkGateOpen.__rk3w) {
      var og = window.rkGateOpen;
      var wg = function (k) { if (k && directKey(k, 'gate')) return true; return og.apply(null, arguments); };
      wg.__rk3w = 1;
      try { window.rkGateOpen = wg; } catch (eG) {}
    }
    var keep = {};
    ['rkMenuOpen', 'rkMenuOpenKey'].forEach(function (n) {
      var o = window[n];
      if (typeof o !== 'function' || o.__rk3w) return;
      keep[n] = o;
      var w = function () {
        var a = arguments;
        if (n === 'rkMenuOpenKey') { if (directKey(a[0], a[1])) return true; return o.apply(null, a); }
        var idx = a[0], list = window.RK_MENU610 || [], it = list[idx];
        if (it && it.k && directKey(it.k, a[1])) return true;
        return o.apply(null, a);
      };
      w.__rk3w = 1;
      try { window[n] = w; } catch (e) {}
    });
  }
  setTimeout(wrapLauncherApi, 1200);
  setTimeout(wrapLauncherApi, 4000);

  /* ── 표면 연결 — 예상 견인요금 계산기 · 01 고속도로 CCTV ─────────────────── */
  /* 뒤로가기 역순 — 계산기(1 → 2-1 → 2-2) */
  nav({
    key: 'calc',
    idx: function () {
      if (!(window.rkCalcTabNow && document.querySelector('#fold-view[data-panel="calc"]'))) return -1;
      var fv = $('#fold-view');
      if (!fv || fv.hidden) return -1;
      var p = window.rkCalcTabNow ? window.rkCalcTabNow() : 'calc';
      return p === 'calc' ? 0 : (p === 'opt' ? 1 : 2);
    },
    goTo: function (i) {
      var k = i <= 0 ? 'calc' : (i === 1 ? 'opt' : 'fee');
      try { window.rkCalcTab && window.rkCalcTab(k); } catch (e) {}
    }
  });
  /* 뒤로가기 역순 — CCTV(1 → 2-1 → 2-2) */
  nav({
    key: 'cctv',
    idx: function () {
      var sh = $('#cctv-sheet');
      if (!sh || sh.hidden) return -1;
      var n = window.rkCctvPageNow ? window.rkCctvPageNow() : 1;
      return (n === 2) ? 1 : (n === 3 ? 2 : 0);
    },
    goTo: function (i) { try { window.rkCctvPageSet && window.rkCctvPageSet(i + 1); } catch (e) {} }
  });

  attach({
    key: 'calc',
    labels: ['1 계산기 · 실행', '2-1 종별·옵션', '2-2 요금표·설명'],
    from: [1, 2],
    pages: function () {
      var w = $('#fold-view[data-panel="calc"] .rkc789-wrap');
      if (!w) return null;
      return [w.querySelector('.rkc789-page[data-p="calc"]'),
              w.querySelector('.rkc789-page[data-p="opt"]'),
              w.querySelector('.rkc789-page[data-p="fee"]')];
    }
  });
  attach({
    key: 'cctv',
    labels: ['1 모니터', '2-1 목록', '2-2 설명서'],
    from: [1, 2],
    pages: function () {
      return [document.getElementById('cctv-pane1'),
              document.getElementById('cctv-pane2'),
              document.getElementById('cctv-pane3')];
    }
  });

  /* ══ ④ 뒤로가기 = 역순 (1 → 2-1 → 2-2 에서 2-2 → 2-1 → 1) ═════════════
     사장님 지시 2026-12-18 「뒤로가기 하면 역순배열 / 순서 1.2.3 · 역순 2.1」
     페이지를 한 칸 넘길 때마다 히스토리에 표시를 하나 쌓아 두고, 뒤로가기가 오면
     앱을 닫거나 1로 건너뛰지 않고 «한 칸씩» 되돌린다. */
  function nav(reg) {
    if (!reg || !reg.key || typeof reg.idx !== 'function' || typeof reg.goTo !== 'function') return;
    reg.last = -1; reg.depth = 0;
    NAVS.push(reg);
  }
  function openSurs() {
    var out = [];
    for (var i = 0; i < NAVS.length; i++) {
      var n = NAVS[i];
      try { if (n.isOpen ? n.isOpen() : true) out.push(n); } catch (e) {}
    }
    return out;
  }
  function pollNav() {
    for (var i = 0; i < NAVS.length; i++) {
      var n = NAVS[i];
      var cur = -1;
      try { cur = n.isOpen && !n.isOpen() ? -1 : (+n.idx() || 0); } catch (e) { cur = -1; }
      if (cur < 0) { n.last = -1; n.depth = 0; continue; }
      if (n.last < 0) { n.last = cur; continue; }
      if (cur > n.last) {
        /* 한 칸(또는 여러 칸) 앞으로 → 그 만큼 히스토리 표시 */
        for (var k = n.last; k < cur; k++) {
          try { history.pushState({ rk3p: n.key, i: k + 1 }, ''); n.depth++; } catch (e2) {}
        }
      }
      n.last = cur;
    }
  }
  setInterval(pollNav, 260);
  /* 뒤로가기 한 번 = 페이지 한 칸 되돌리기 (rk-back-v768 이 창을 닫기 전에 이걸 먼저 부른다) */
  window.rk3BackStep = function () {
    var list = openSurs();
    for (var i = list.length - 1; i >= 0; i--) {
      var n = list[i];
      var cur = -1;
      try { cur = +n.idx() || 0; } catch (e) { cur = 0; }
      if (cur > 0) {
        n.depth = Math.max(0, (n.depth || 0) - 1);
        n.last = cur - 1;
        try { n.goTo(cur - 1); } catch (e1) {}
        return true;
      }
    }
    return false;
  };

  window.addEventListener('popstate', function (ev) {
    var list = openSurs();
    for (var i = list.length - 1; i >= 0; i--) {
      var n = list[i];
      var cur = -1;
      try { cur = +n.idx() || 0; } catch (e) { cur = 0; }
      if (n.depth > 0 && cur > 0) {
        n.depth--;
        n.last = cur - 1;                       /* 우리가 되돌린 상태를 «현재»로 */
        try { n.goTo(cur - 1); } catch (e1) {}
        return;
      }
    }
  }, true);

  window.RK3 = {
    nav: nav,
    attach: attach,
    wide: isWide,
    tick: tick,
    dock: function (key, el) { for (var i = 0; i < S.sur.length; i++) if (S.sur[i].key === key) return dock(S.sur[i], el); return null; },
    direct: directKey
  };
})();
