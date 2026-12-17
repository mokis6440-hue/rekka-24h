/* ══════════════════════════════════════════════════════════════════════════
   v784 — 2중 분할 3단계 비율 시스템 (사장님 지시 2026-12-17 20:09)
     "전체 그렇게 하자" · "우리앱은 화면속의 화면도 접목 되니깐"

     ① 1:1  레키 | 보는 화면 = 50 : 50  (지금 그대로)
     ② 1:3  레키 | 보는 화면 = 25 : 75  — 자료를 볼 때 화면을 넓게
     ③ 전체 보는 화면 = 100%, 레키는 오른쪽 아래 «화면 속 작은 창(PiP)»
             · 작은 창 본문 톡 = 레키와 1:1 대화 (기존 그대로)
             · 작은 창 [축소] 톡 = 1:3 으로 복귀
             · 비율 칩에서 1:1 / 1:3 / 전체 를 바로 골라도 된다(저장되어 다음에도 그 비율)

   · 대상 : #rkla-live-panes 의 2칸 모니터 — 첫 화면 3탭(유리 폴더 · 레키 TV ·
            멀티 모니터)과 세로로 크게 늘린 확장 뷰가 모두 같은 무대를 쓴다.
   · 레키 칸 = data-pane="rk3d" (없으면 먼저 놓인 칸), 보는 화면 = 나머지 한 칸.
   · 한 칸짜리(단독)·4분할·가득 채운 칸(S.full)·모니터 4분할에서는 칩을 감춘다.
   그림문자(이모지) 금지 — 그림은 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkSplit13V784) return;
  global.__rkSplit13V784 = 1;

  var V = '784';
  var KEY = 'rk-split13-v784';          /* 마지막으로 고른 비율 — 다음에 열어도 그대로 */
  var STAGES = ['11', '13', 'full'];
  var TIPS = { '11': '레키와 보는 화면을 반반 (1:1)', '13': '레키 1 · 보는 화면 3 (1:3)', 'full': '보는 화면 가득 · 레키는 화면 속 작은 창' };

  var SVG = {
    shrink: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M20 9h-3.4A1.6 1.6 0 0 1 15 7.4V4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M4 15h3.4A1.6 1.6 0 0 1 9 16.6V20"/></svg>'
  };

  var S = {
    stage: '11',
    panesEl: null,
    wiredPanes: 0,
    last: '',            /* 마지막으로 화면에 반영한 상태 문자열 — 필요 없으면 다시 그리지 않는다 */
    busy: 0
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }

  /* ── 저장된 비율 ─────────────────────────────────────────────────────── */
  function load() {
    var v = '';
    try { v = localStorage.getItem(KEY) || ''; } catch (e) {}
    S.stage = STAGES.indexOf(v) >= 0 ? v : '11';
  }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  /* ── 비율 칩 ─────────────────────────────────────────────────────────── */
  function chipHtml() {
    return '<button type="button" data-rks13="11" aria-pressed="false" aria-label="' + TIPS['11'] + '">1:1</button>'
      + '<button type="button" data-rks13="13" aria-pressed="false" aria-label="' + TIPS['13'] + '">1:3</button>'
      + '<button type="button" data-rks13="full" aria-pressed="false" aria-label="' + TIPS['full'] + '">전체' + SVG.shrink + '</button>';
  }
  function ensureChip(stage) {
    var c = $('rks13-ctl');
    if (c && c.parentNode === stage) return c;
    if (c && c.parentNode) { try { c.parentNode.removeChild(c); } catch (e0) {} }
    c = document.createElement('div');
    c.id = 'rks13-ctl';
    c.setAttribute('role', 'group');
    c.setAttribute('aria-label', '화면 비율 — 1:1 · 1:3 · 전체(화면 속 레키)');
    c.innerHTML = chipHtml();
    c.addEventListener('click', onChip, true);
    c.addEventListener('touchend', onChipEnd, true);
    try { stage.appendChild(c); } catch (e1) { return null; }
    return c;
  }
  function onChipEnd(ev) {
    /* 폰에서 touchend 뒤 click 이 씹히는 경우가 있어 두 길 모두 받는다(중복은 setStage 가 막는다) */
    onChip(ev);
  }
  function onChip(ev) {
    var t = ev && ev.target;
    if (!t || !t.closest) return;
    var b = t.closest('#rks13-ctl [data-rks13]');
    if (!b) return;
    try { ev.preventDefault(); } catch (e0) {}
    try { ev.stopPropagation(); } catch (e1) {}
    try { ev.stopImmediatePropagation(); } catch (e2) {}
    setStage(b.getAttribute('data-rks13'));
  }
  function paintChip(c) {
    if (!c) return;
    var on = c.querySelectorAll('[data-rks13]');
    for (var i = 0; i < on.length; i++) {
      var k = on[i].getAttribute('data-rks13');
      on[i].setAttribute('aria-pressed', k === S.stage ? 'true' : 'false');
    }
  }

  /* ── 칸 고르기 — 레키 칸 + 보는 칸 ───────────────────────────────────── */
  function visiblePanes(panes) {
    var out = [];
    var all = panes.querySelectorAll('.rkla-live-pane');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.hidden) continue;
      var k = el.getAttribute('data-pane');
      if (!k) continue;
      out.push(el);
    }
    return out;
  }
  function pickPair(list) {
    if (list.length < 2) return null;
    var pri = null, view = null, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].getAttribute('data-pane') === 'rk3d') { pri = list[i]; break; }
    }
    if (!pri) {
      /* 레키 칸이 없으면 먼저 놓인 칸이 «작아지는» 칸 — 나머지가 보는 화면 */
      pri = list[0];
    }
    for (i = 0; i < list.length; i++) if (list[i] !== pri) { view = list[i]; break; }
    if (!view) return null;
    return { p: pri, v: view };
  }

  /* ── 작은 창(PiP) 단추 ───────────────────────────────────────────────── */
  function ensurePipBtn(pri, on) {
    if (!pri) return;
    var b = pri.querySelector('.rks13-pipbtn');
    if (!on) { if (b) { try { b.parentNode.removeChild(b); } catch (e0) {} } return; }
    if (b) return;
    b = document.createElement('button');
    b.type = 'button';
    b.className = 'rks13-pipbtn';
    b.setAttribute('aria-label', '레키 창 줄이기 — 레키 1 · 보는 화면 3 으로');
    b.innerHTML = SVG.shrink;
    try { pri.appendChild(b); } catch (e1) {}
  }

  /* 작은 창의 [축소] 는 레키 칸의 «대화 열기»(rk-home3 의 capture 리스너)보다 먼저 받아야 한다.
     → 칸이 아니라 그 위(#rkla-live-panes)의 capture 에서 가로챈다. */
  function onPipHit(ev) {
    var t = ev && ev.target;
    if (!t || !t.closest) return;
    if (!t.closest('.rks13-pipbtn')) return;
    if (S.stage !== 'full') return;
    try { ev.preventDefault(); } catch (e0) {}
    try { ev.stopPropagation(); } catch (e1) {}
    try { ev.stopImmediatePropagation(); } catch (e2) {}
    setStage('13');
  }
  function wirePanes(panes) {
    if (!panes || S.panesEl === panes) return;
    S.panesEl = panes;
    panes.addEventListener('click', onPipHit, true);
    panes.addEventListener('touchend', onPipHit, true);
  }

  /* ── 레키 칸 글씨 — 좁은 폭에서는 줄여 쓴다 ─────────────────────────── */
  function labelBubble(pri) {
    if (!pri) return;
    var b = pri.querySelector('.rkh3-bubble');
    if (!b) return;
    if (!b.getAttribute('data-rks13-t')) {
      b.setAttribute('data-rks13-t', (b.textContent || '톡 하면 레키와 1:1 대화').trim());
    }
    var full = b.getAttribute('data-rks13-t');
    var want = full;
    if (S.stage === '13') want = '레키와 대화';
    else if (S.stage === 'full') want = '대화';
    if (b.textContent !== want) b.textContent = want;
  }

  /* ── 지도·영상 다시 잡기 — 칸 폭이 바뀌면 지도 타일이 옛 크기로 남는다 ── */
  function relayout() {
    var t = [40, 220, 620];
    for (var i = 0; i < t.length; i++) {
      (function (ms) {
        setTimeout(function () {
          try { global.dispatchEvent(new Event('resize')); } catch (e) {}
          try { if (global.RK_PUB && global.RK_PUB.nowMapFix) global.RK_PUB.nowMapFix(); } catch (e2) {}
        }, ms);
      })(t[i]);
    }
  }

  /* ── 화면에 반영 ─────────────────────────────────────────────────────── */
  function apply(force) {
    var stage = $('rkla-live-stage');
    var panes = $('rkla-live-panes');
    var chip = $('rks13-ctl');

    if (!stage || !panes) {
      if (chip) chip.hidden = true;
      S.last = 'none';
      return false;
    }

    /* 모니터가 다시 그려졌으면(3탭 전환·remount) 칸·칩을 새로 잇는다 */
    wirePanes(panes);
    chip = ensureChip(stage);

    /* 「가득 채운 칸」(칸 [⛶]·두 번 톡) 중에는 우리 비율을 내려놓는다 */
    var st = null;
    try { st = (global.rklaLive && global.rklaLive.state) ? global.rklaLive.state() : null; } catch (e0) {}
    var paneFull = (st && st.full) ? String(st.full) : '';

    var list = visiblePanes(panes);
    var pair = paneFull ? null : pickPair(list);

    if (!pair) {
      /* 2칸이 아니면 비율 칩 없음 — 남아 있는 표시도 지운다 */
      if (panes.getAttribute('data-r13')) panes.removeAttribute('data-r13');
      var marked = panes.querySelectorAll('.rks13-p, .rks13-v');
      for (var i = 0; i < marked.length; i++) {
        marked[i].classList.remove('rks13-p', 'rks13-v');
        ensurePipBtn(marked[i], false);
      }
      if (chip) { chip.hidden = true; }
      S.last = 'off:' + list.length;
      return false;
    }

    /* 두 칸 표시 */
    var all = panes.querySelectorAll('.rkla-live-pane');
    for (var j = 0; j < all.length; j++) {
      var el = all[j];
      var isP = el === pair.p, isV = el === pair.v;
      if (el.classList.contains('rks13-p') !== isP) el.classList.toggle('rks13-p', isP);
      if (el.classList.contains('rks13-v') !== isV) el.classList.toggle('rks13-v', isV);
      ensurePipBtn(el, isP && S.stage === 'full');
    }
    if (panes.getAttribute('data-r13') !== S.stage) panes.setAttribute('data-r13', S.stage);
    if (chip) chip.hidden = false;
    paintChip(chip);
    labelBubble(pair.p);

    var sig = S.stage + '|' + (pair.p.getAttribute('data-pane')) + '|' + (pair.v.getAttribute('data-pane')) + '|' + panes.getAttribute('data-n');
    if (force || sig !== S.last) { S.last = sig; relayout(); }
    return true;
  }

  function setStage(k) {
    if (STAGES.indexOf(k) < 0) return false;
    if (k === S.stage && S.last && S.last.indexOf(k + '|') === 0) { apply(true); return true; }
    S.stage = k;
    save(k);
    apply(true);
    return true;
  }

  /* ── 첫 화면이 그려질 때마다 조용히 맞춘다 ───────────────────────────── */
  var timer = 0, scheduled = 0;
  function safeApply() {
    if (S.busy) return;
    S.busy = 1;
    try { apply(false); } catch (e) {} finally { S.busy = 0; }
  }
  function schedule() {
    if (scheduled) return;
    scheduled = setTimeout(function () { scheduled = 0; safeApply(); }, 120);
  }
  function start() {
    load();
    safeApply();
    if (!timer) timer = setInterval(safeApply, 700);
    [80, 300, 900, 1800].forEach(function (ms) { setTimeout(safeApply, ms); });
    /* 모니터 안을 톡 하거나(칸 고르기·[⛶]) 크기가 바뀌면 곧바로 다시 맞춘다 */
    try { document.addEventListener('click', function (ev) {
      var t = ev && ev.target;
      if (t && t.closest && t.closest('#rkla-live')) schedule();
    }, true); } catch (e0) {}
    try { global.addEventListener('resize', schedule, { passive: true }); } catch (e1) {}
    try { global.addEventListener('orientationchange', schedule, { passive: true }); } catch (e2) {}
    /* 모니터가 다시 그려지면(3탭 전환) 늦지 않게 */
    try {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) {
          var t = ms[i].target;
          if (!t || !t.id) continue;
          if (t.id === 'rkla-live' || t.id === 'rkla-live-stage' || t.id === 'rkla-live-panes') { schedule(); return; }
        }
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e3) {}
  }

  global.rkSplit13 = {
    version: V,
    stage: function () { return S.stage; },
    set: setStage,
    next: function () { return setStage(STAGES[(STAGES.indexOf(S.stage) + 1) % STAGES.length]); },
    reset: function () { return setStage('11'); },
    state: function () {
      var panes = $('rkla-live-panes');
      var pair = panes ? pickPair(visiblePanes(panes)) : null;
      return {
        stage: S.stage,
        attr: panes ? (panes.getAttribute('data-r13') || '') : '',
        pri: pair ? pair.p.getAttribute('data-pane') : '',
        view: pair ? pair.v.getAttribute('data-pane') : '',
        chip: !!$('rks13-ctl'),
        pip: !!q('#rks13-ctl'),
        mounted: !!$('rkla-live')
      };
    },
    sync: function () { return apply(true); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  setTimeout(start, 1200);
})(window);
