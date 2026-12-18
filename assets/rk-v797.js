/* ══════════════════════════════════════════════════════════════════════════
   v797 — 8분할·4분할 칸 [⤢] 1분할 크게 보기 (사장님 실기기 지시 2026-12-18)
     · 레키 TV 8분할(및 4분할) 칸마다 우상단에 작은 [⤢] 확대 아이콘 단추를 둔다
       → 한 번 톡으로 바로 1분할 크게 보기
     · 소리가 켜진 칸을 한 번 더 톡 (첫 톡 = 소리 켜짐 · 둘째 톡 = 확대)
       → 그 칸 하나만 모니터를 가득 채워 1분할로 크게 보여 준다
     · 확대한 칸 오른쪽 위 [축소 · 8분할 복귀] 단추로 원래 분할로 돌아간다
     · 4분할(상황판 quad) 칸도 같은 [⤢] 단추 · 1분할 확대 · [축소 · 4분할 복귀]
   기존 모듈(rk-v792·rk-ux786·rklaLive)은 건드리지 않고 이 판에서 덧입힌다.
   이모지 금지 — 그림문자 대신 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkV797) return;
  global.__rkV797 = 1;

  var SVG_EXP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4.2 9.2V4.4h4.8"/><path d="M19.8 9.2V4.4H15"/><path d="M4.2 14.8v4.8h4.8"/><path d="M19.8 14.8v4.8H15"/></svg>';
  var SVG_MIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M9.2 4.4v4.8H4.4"/><path d="M14.8 4.4v4.8h4.8"/><path d="M9.2 19.6v-4.8H4.4"/><path d="M14.8 19.6v-4.8h4.8"/></svg>';

  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }

  function makeExpBtn() {
    var b = document.createElement('span');
    b.className = 'rk797-exp';
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.setAttribute('aria-label', '1분할 크게 보기 — 이 칸 확대');
    b.innerHTML = SVG_EXP;
    return b;
  }

  /* ── ① 바둑판(8분할·4분할) 칸마다 [⤢] 단추 ─────────────────────────────── */
  function ensureGrid() {
    var grid = document.getElementById('rkux-grid');
    if (!grid) return;
    /* 그리는 도중 칸이 새로 그려져 «확대» 표시만 남았으면 깔끔히 되돌린다 */
    if (grid.classList.contains('rk797-one') && !grid.querySelector('.rkux-cell.rk797-expanded')) shrinkGrid();
    var n = parseInt(grid.getAttribute('data-n') || '0', 10) || 0;
    if (n < 4) return;
    var cells = qa('.rkux-cell', grid);
    for (var i = 0; i < cells.length; i++) {
      if (!cells[i].querySelector('.rk797-exp')) {
        try { cells[i].appendChild(makeExpBtn()); } catch (e) {}
      }
    }
  }

  /* ── ② 4분할(상황판 quad) 칸마다 [⤢] 단추 ───────────────────────────────── */
  function ensureQuad() {
    var panes = document.getElementById('rkla-live-panes');
    if (!panes) return;
    if (!panes.classList.contains('rkh3-quad')) {
      if (panes.classList.contains('rk797-one')) {
        panes.classList.remove('rk797-one');
        qa('.rkh3-cell.rk797-expanded', panes).forEach(function (c) { c.classList.remove('rk797-expanded'); });
        var om = panes.querySelector('.rk797-min');
        if (om && om.parentNode) om.parentNode.removeChild(om);
      }
      return;
    }
    var cells = qa('.rkh3-cell', panes);
    for (var i = 0; i < cells.length; i++) {
      if (!cells[i].querySelector('.rk797-exp')) {
        try { cells[i].appendChild(makeExpBtn()); } catch (e) {}
      }
    }
  }

  function refresh() {
    try { ensureGrid(); } catch (e0) {}
    try { ensureQuad(); } catch (e1) {}
    try { camTick(); } catch (e2) {}
  }

  /* ── ③ 1분할 크게 보기 / 축소 ───────────────────────────────────────────── */
  function minBtn(label) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rk797-min';
    btn.id = 'rk797-min';
    btn.setAttribute('aria-label', label + '로 돌아가기 — 축소');
    btn.innerHTML = SVG_MIN + '<span>' + label + '</span>';
    return btn;
  }

  function expandCell(cell) {
    var grid = cell && cell.closest ? cell.closest('#rkux-grid') : null;
    if (!grid) return false;
    var old = grid.querySelector('.rkux-cell.rk797-expanded');
    if (old && old !== cell) old.classList.remove('rk797-expanded');
    var oldMin = grid.querySelector('.rk797-min');
    if (oldMin && oldMin.parentNode) oldMin.parentNode.removeChild(oldMin);
    grid.classList.add('rk797-one');
    cell.classList.add('rk797-expanded');
    var n = parseInt(grid.getAttribute('data-n') || '4', 10) || 4;
    var btn = minBtn('축소 · ' + n + '분할 복귀');
    btn.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      shrinkGrid();
      return false;
    }, true);
    grid.appendChild(btn);
    return true;
  }

  function shrinkGrid() {
    var grid = document.getElementById('rkux-grid');
    if (!grid) return false;
    grid.classList.remove('rk797-one');
    qa('.rkux-cell.rk797-expanded', grid).forEach(function (c) { c.classList.remove('rk797-expanded'); });
    var mn = grid.querySelector('.rk797-min');
    if (mn && mn.parentNode) mn.parentNode.removeChild(mn);
    return true;
  }

  function expandQuad(cell) {
    var panes = cell && cell.parentNode;
    if (!panes || !panes.classList || !panes.classList.contains('rkh3-quad')) return false;
    var old = panes.querySelector('.rkh3-cell.rk797-expanded');
    if (old && old !== cell) old.classList.remove('rk797-expanded');
    var oldMin = panes.querySelector('.rk797-min');
    if (oldMin && oldMin.parentNode) oldMin.parentNode.removeChild(oldMin);
    panes.classList.add('rk797-one');
    cell.classList.add('rk797-expanded');
    var btn = minBtn('축소 · 4분할 복귀');
    btn.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      shrinkQuad();
      return false;
    }, true);
    panes.appendChild(btn);
    return true;
  }

  function shrinkQuad() {
    var panes = document.getElementById('rkla-live-panes');
    if (!panes) return false;
    panes.classList.remove('rk797-one');
    qa('.rkh3-cell.rk797-expanded', panes).forEach(function (c) { c.classList.remove('rk797-expanded'); });
    var mn = panes.querySelector('.rk797-min');
    if (mn && mn.parentNode) mn.parentNode.removeChild(mn);
    return true;
  }

  function shrinkAll() { try { shrinkGrid(); } catch (e0) {} try { shrinkQuad(); } catch (e1) {} return true; }

  /* ── ④ 톡 처리 — 창 캡처 단계에서 먼저 받는다 ───────────────────────────────
     · [⤢] 아이콘 = 한 번 톡으로 바로 확대
     · [축소 · n분할 복귀] = 원래 분할로
     · 이미 소리가 켜진 칸(rk792-snd-on)을 한 번 더 톡 = 1분할 확대
     (첫 톡 = 소리 켜짐은 rk-v792 의 onCellTap 이 먼저 가져간다) */
  function onClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var exp = t.closest('.rk797-exp');
    if (exp) {
      var c = exp.closest('.rkux-cell') || exp.closest('.rkh3-cell');
      ev.preventDefault();
      try { ev.stopPropagation(); ev.stopImmediatePropagation(); } catch (e0) {}
      if (c) {
        if (c.closest('#rkux-grid')) expandCell(c);
        else expandQuad(c);
      }
      return;
    }

    var mn = t.closest('.rk797-min');
    if (mn) {
      ev.preventDefault();
      try { ev.stopPropagation(); ev.stopImmediatePropagation(); } catch (e1) {}
      shrinkAll();
      return;
    }

    var grid = document.getElementById('rkux-grid');
    var cell = t.closest('#rkux-grid .rkux-cell');
    if (grid && cell) {
      if (grid.classList.contains('rk797-one')) {
        /* 확대 화면 — 입력칸·링크·안쪽 단추는 그대로 쓰게 두고, 빈 곳 톡만 흡수
           (칸 자체가 <button> 이라 t.closest('button') 은 cell 자신일 수 있다 → 제외) */
        var inner = t.closest('input, textarea, select, a, iframe, .rk792-srch, .rk792-fi, .rk797-exp, button');
        if (inner && inner !== cell && !inner.classList.contains('rkux-cell')) return;
        ev.preventDefault();
        try { ev.stopPropagation(); ev.stopImmediatePropagation(); } catch (e2) {}
        return;
      }
      if (t.closest('.rk792-srch, input, textarea, select')) return;
      if (cell.classList.contains('rk792-snd-on')) {
        ev.preventDefault();
        try { ev.stopPropagation(); ev.stopImmediatePropagation(); } catch (e3) {}
        expandCell(cell);
        return;
      }
      return;                 /* 첫 톡은 rk-v792 가 소리 켜기로 가져간다 */
    }

    /* 4분할(상황판 quad) — 칸 빈 곳 톡 = 1분할 확대 */
    var qc = t.closest('#rkla-live-panes.rkh3-quad > .rkh3-cell');
    if (qc) {
      if (t.closest('button, a, input, iframe, .c-btn')) return;
      var p = qc.parentNode;
      if (p && p.classList.contains('rk797-one')) return;
      ev.preventDefault();
      try { ev.stopPropagation(); ev.stopImmediatePropagation(); } catch (e4) {}
      expandQuad(qc);
    }
  }

  try { global.addEventListener('click', onClick, true); } catch (eW) {}
  /* 키보드 접근성 — [⤢] · [축소] Enter/Space */
  try {
    global.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('.rk797-exp') || t.closest('.rk797-min')) { try { t.click(); } catch (e) {} }
    }, true);
  } catch (eK) {}

  /* ── ⑥ 만능 카메라: 특이사항 입력·말로 자막 박스 (뷰파인더 위쪽 유리 + 커서) ────
     · 소프트 키보드가 올라오면 visualViewport.height 가 줄어든다 → 그 높이의 30% 지점
       (화면 중앙 위쪽)에 fixed 로 놓아 키보드에 절대 가리지 않는다. */
  var SUB = null, VOICE = null, VPOLL = 0, SUB_BOUND = 0;
  var VOICE_RE = /듣는중|듣는 중/;

  /* ── v801j — [말로] 버튼 미니 파장 막대 4개 + 듣는 중 상태 유지 ───────────
     기존 rkCamNoteVoice() 가 textContent 로 글자만 갈아끼워 아이콘·파장을 지우므로,
     누른 직후와 듣는 동안(voiceTick)·매 틱(camTick)마다 파장 구조를 다시 그려 준다. */
  var MIC_ICON = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-mic"/></svg>';
  function micInner(listen) {
    return '<span class="rk-mic-wave" aria-hidden="true">' + MIC_ICON + '<i></i><i></i><i></i><i></i></span>'
      + '<span class="rk-mic-txt">' + (listen ? '듣는중' : '말로') + '</span>';
  }
  function paintMic(btn, listen) {
    if (!btn || btn.getAttribute('data-rk801j-busy')) return;
    listen = !!listen;
    var wave = btn.querySelector('.rk-mic-wave');
    var txe = btn.querySelector('.rk-mic-txt');
    var cls = btn.classList.contains('rk-listening') || btn.classList.contains('listening');
    var wantTxt = listen ? '듣는중' : '말로';
    var curTxt = String(txe ? txe.textContent : (btn.textContent || '')).trim();
    if (wave && txe && cls === listen && curTxt === wantTxt) {
      try { btn.style.removeProperty('background'); } catch (e0) {}
      return;
    }
    btn.setAttribute('data-rk801j-busy', '1');
    try {
      btn.innerHTML = micInner(listen);
      btn.classList.toggle('rk-listening', listen);
      btn.classList.remove('listening');
      try { btn.style.removeProperty('background'); } catch (e1) {}
    } catch (e2) {}
    btn.removeAttribute('data-rk801j-busy');
  }
  function micSync() {
    var btn = document.getElementById('cam-note-mic');
    if (!btn) return null;
    var listening = VOICE_RE.test(btn.textContent || '');
    if (listening) paintMic(btn, true);
    else if (btn.classList.contains('rk-listening') || btn.classList.contains('listening')
      || !btn.querySelector('.rk-mic-wave') || !btn.querySelector('.rk-mic-txt')) paintMic(btn, false);
    return btn;
  }

  function ensureSub() {
    var card = document.querySelector('#cam-sheet .cam-card');
    if (!card) return null;
    var old = document.getElementById('rk797-sub');
    if (old) { SUB = old; return SUB; }
    var stage = card.querySelector('.cam-stage') || card;
    var el = document.createElement('div');
    el.id = 'rk797-sub';
    el.className = 'rk797-sub';
    el.hidden = true;
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<span class="rk797-sub-lb" id="rk797-sub-lb">특이사항</span>'
      + '<div class="rk797-sub-line"><span id="rk797-sub-tx"></span><i class="rk797-cur" aria-hidden="true"></i><em id="rk797-sub-ph">특이사항을 입력하세요…</em></div>';
    try { stage.appendChild(el); } catch (e0) {}
    SUB = el;
    return el;
  }

  /* visualViewport 기준 — 키보드가 올라와도 안 가리는 «화면 중앙 위쪽(30%)» */
  function subPlace() {
    if (!SUB || SUB.hidden) return;
    try {
      var vv = global.visualViewport;
      var vh = (vv && vv.height) ? vv.height : (global.innerHeight || 852);
      var vw = (vv && vv.width) ? vv.width : (global.innerWidth || 393);
      var offT = (vv && vv.offsetTop) ? vv.offsetTop : 0;
      var offL = (vv && vv.offsetLeft) ? vv.offsetLeft : 0;
      var top = Math.round(offT + vh * 0.30);
      var left = Math.round(offL + 10);
      var width = Math.max(120, Math.round(vw - 20));
      SUB.style.position = 'fixed';
      SUB.style.top = top + 'px';
      SUB.style.left = left + 'px';
      SUB.style.right = 'auto';
      SUB.style.bottom = 'auto';
      SUB.style.width = width + 'px';
      SUB.style.maxWidth = 'none';
    } catch (e1) {}
  }

  function subPaint() {
    if (!SUB) return;
    var inp = document.getElementById('cam-note-input');
    var tx = inp ? String(inp.value || '') : '';
    var e = document.getElementById('rk797-sub-tx');
    var ph = document.getElementById('rk797-sub-ph');
    if (e) e.textContent = tx;
    if (ph) ph.style.display = tx ? 'none' : 'inline';
    subPlace();
  }
  function subShow() {
    var el = ensureSub();
    if (!el) return;
    el.hidden = false;
    subPlace();
    subPaint();
  }
  function subHide() {
    if (SUB) SUB.hidden = true;
    if (VPOLL) { try { clearInterval(VPOLL); } catch (e0) {} VPOLL = 0; }
    VOICE = null;
  }

  function voiceTick() {
    if (!VOICE || !SUB || SUB.hidden) return;
    subPaint();
    var btn = document.getElementById('cam-note-mic');
    var listening = !!(btn && VOICE_RE.test(btn.textContent || ''));
    if (listening) { paintMic(btn, true); VOICE.wasL = 1; VOICE.until = Date.now() + 1200; return; }
    if (VOICE.wasL) { paintMic(btn, false); VOICE.wasL = 0; }
    if (Date.now() > (VOICE.until || 0)) {
      var inp = document.getElementById('cam-note-input');
      if (document.activeElement === inp) return;
      subHide();
    }
  }

  function wrapVoice() {
    var o = global.rkCamNoteVoice;
    if (typeof o !== 'function' || o.__rk797) return;
    var w = function () {
      try {
        subShow();
        var lb = document.getElementById('rk797-sub-lb'); if (lb) lb.textContent = '특이사항 · 말로 입력';
        var ph = document.getElementById('rk797-sub-ph'); if (ph) ph.textContent = '말씀하세요… (마이크 준비 중)';
        subPaint();
        VOICE = { at: Date.now(), until: Date.now() + 2000, wasL: 0 };
        if (!VPOLL) VPOLL = setInterval(voiceTick, 110);
      } catch (e0) {}
      var r = o.apply(this, arguments);
      try {
        var mb = document.getElementById('cam-note-mic');
        if (mb && VOICE_RE.test(mb.textContent || '')) { paintMic(mb, true); if (VOICE) VOICE.wasL = 1; }
      } catch (e1) {}
      return r;
    };
    w.__rk797 = 1;
    try { global.rkCamNoteVoice = w; } catch (e) {}
  }

  function bindSub() {
    if (SUB_BOUND) return;
    SUB_BOUND = 1;
    document.addEventListener('focusin', function (ev) {
      var t = ev.target;
      if (t && t.id === 'cam-note-input') {
        var lb = document.getElementById('rk797-sub-lb'); if (lb) lb.textContent = '특이사항';
        var ph = document.getElementById('rk797-sub-ph'); if (ph) ph.textContent = '특이사항을 입력하세요…';
        subShow();
      }
    }, true);
    document.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t && t.id === 'cam-note-input') subPaint();
    }, true);
    document.addEventListener('focusout', function (ev) {
      var t = ev.target;
      if (!t || t.id !== 'cam-note-input') return;
      setTimeout(function () {
        var inp = document.getElementById('cam-note-input');
        if (document.activeElement === inp) return;
        if (VOICE && VOICE.until && Date.now() < VOICE.until) return;
        if (!VOICE) subHide();
      }, 90);
    }, true);
    /* 뷰파인더 빈 곳 톡 → 자막 박스 접기(값은 입력칸에 그대로) */
    document.addEventListener('pointerdown', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (!t.closest('#cam-sheet .cam-stage')) return;
      if (t.closest('#rk797-sub')) return;
      var inp = document.getElementById('cam-note-input');
      if (inp && document.activeElement === inp) { try { inp.blur(); } catch (e0) {} }
      if (!(VOICE && VOICE.until && Date.now() < VOICE.until)) subHide();
    }, true);
    /* 키보드·화면 회전 — visualViewport 가 바뀌면 자리를 다시 잡는다 */
    try {
      if (global.visualViewport) {
        global.visualViewport.addEventListener('resize', subPlace);
        global.visualViewport.addEventListener('scroll', subPlace);
      }
    } catch (eV) {}
    global.addEventListener('resize', function () { setTimeout(subPlace, 60); }, { passive: true });
    global.addEventListener('orientationchange', function () { setTimeout(subPlace, 260); }, { passive: true });
  }

  function ensureMicObs() {
    var btn = document.getElementById('cam-note-mic');
    if (!btn || btn.__rk801jObs) return;
    btn.__rk801jObs = 1;
    try {
      new MutationObserver(function () { setTimeout(function () { try { micSync(); } catch (eM) {} }, 0); })
        .observe(btn, { childList: true, subtree: true, characterData: true });
    } catch (eO) {}
  }

  function camTick() {
    bindSub();
    wrapVoice();
    try { ensureMicObs(); } catch (eObs) {}
    try { micSync(); } catch (eMic) {}
    var sheet = document.getElementById('cam-sheet');
    if (sheet && sheet.hidden && SUB && !SUB.hidden) subHide();
  }

  /* ── ⑤ 새 칸이 그려지면 단추를 다시 붙인다 ───────────────────────────────── */
  var tmr = 0;
  function soon() {
    if (tmr) return;
    tmr = setTimeout(function () { tmr = 0; refresh(); }, 90);
  }
  function boot() {
    refresh();
    setInterval(refresh, 900);
    try {
      new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
    } catch (eM) {}
  }
  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (eD) {}
  } else { boot(); }
  setTimeout(boot, 1500);

  global.rkV797 = {
    version: '797',
    refresh: refresh,
    expand: expandCell,
    shrink: shrinkGrid,
    expandQuad: expandQuad,
    shrinkQuad: shrinkQuad,
    state: function () {
      var grid = document.getElementById('rkux-grid');
      var panes = document.getElementById('rkla-live-panes');
      var ex = grid ? grid.querySelector('.rkux-cell.rk797-expanded') : null;
      var mn = grid ? grid.querySelector('.rk797-min') : null;
      return {
        gridN: grid ? grid.getAttribute('data-n') : null,
        one: !!(grid && grid.classList.contains('rk797-one')),
        expanded: ex ? ex.getAttribute('data-uxk') : null,
        min: mn ? (mn.textContent || '').trim() : null,
        expBtn: qa('#rkux-grid .rk797-exp').length,
        quadOne: !!(panes && panes.classList.contains('rk797-one')),
        quadExpBtn: qa('#rkla-live-panes .rkh3-cell .rk797-exp').length
      };
    }
  };
})(window);
