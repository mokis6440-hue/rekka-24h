/* ══════════════════════════════════════════════════════════════════════════
   rk-v871-dispatch-75.js — 75번 · 67번 [작업중] 출동접수 실폰 보정 6건 (75-①④⑤⑥)
   v871 실서버 — 새 파일 독립 추가 (기존 파일 수정 0 · 렌카연대→렉카연대 원문은 rk-v860z.js 에서 교정 완료)
   ──────────────────────────────────────────────────────────────────────────
   ① 파도(.rk867-wave) + 파도 위 작은 레키(.rk867-wave-rekki) 노드 삭제
      (rk-v867-dispatch-polish.js 가 다시 넣어도 틱·옵저버에서 즉시 제거)
   ② 상단 위치·● LIVE·스피커 스타일 → rk-v871-dispatch-75.css
   ③ 3/3 «회원 확인» 박스 안 중복 주소 1줄 → rk-v871-dispatch-75.css
   ④ 빨간 유효성 안내문(#rk67Err)이 sticky [렉카연대 접수하기] 뒤에 가리지 않게
      안내문이 뜰 때마다 #rk67Body 를 계산해 스크롤 → 가림 0px²
   ⑤ 3/3(회원) 라벨 «내 연락처» · «내 차» 1줄 + placeholder «010-0000-0000 (자동 채움)»
      · [렌카연대 접수하기] → «렉카연대 접수하기» 오타 교정 (원본 rk-v860z.js 무수정)
   ⑥ 키보드 ON 감지(짧은 화면 412×535 · 360×460) → data-rk871-kb="1" +
      --rk871-ch75-h 로 하단 입력 폼 카드를 위로 자동 확장
      (키보드 OFF 는 --rk866-card-h 50dvh = 지도:카드 5:5 그대로)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var V = 'rk871-dispatch75-20261229';
  var KB_TOP = 66;                       /* 키보드 ON: 카드 윗선 (상단 바 8 + 50 + 여유 8) */
  var PH_PH = '010-0000-0000 (자동 채움)';
  var S = {
    ticks: 0, kb: false, vh: 0,
    waveRemoved: 0, labelPatched: 0, typoFixed: 0, errScrolls: 0,
    reveals: 0, revealLast: null, focusEl: null, revealTimers: [],
    errLast: '', mo: null, moT: 0
  };

  function id(x) { return document.getElementById(x); }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function H() { return document.documentElement; }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function rk67Open() { try { return !!(window.__rk67 && window.__rk67.state && window.__rk67.state().open); } catch (e) { return false; } }

  /* ── ① 파도 · 파도 위 레키 삭제 ──────────────────────────────────────── */
  function removeWave() {
    var ws = qa('#rk67 .rk867-wave');
    for (var i = 0; i < ws.length; i++) {
      try { ws[i].parentNode.removeChild(ws[i]); S.waveRemoved++; } catch (e) {}
    }
    var rk = qa('#rk67 .rk867-wave-rekki');
    for (var j = 0; j < rk.length; j++) {
      try { rk[j].parentNode.removeChild(rk[j]); } catch (e0) {}
    }
  }

  /* ── ⑤ 라벨 1줄 · placeholder · 렌카연대 → 렉카연대 ──────────────────── */
  function labelSpanOf(input) {
    if (!input || !input.parentNode) return null;
    if (String(input.parentNode.tagName || '').toUpperCase() !== 'LABEL') return null;
    return input.parentNode.querySelector('span');
  }
  function patchLabels() {
    var body = id('rk67Body'); if (!body) return;
    var car = id('rk67Car');
    if (car) {   /* 회원(자동 채움) 모드 필드 */
      var cSp = labelSpanOf(car);
      if (cSp && clean(cSp.textContent) !== '내 차') { cSp.textContent = '내 차'; S.labelPatched++; }
      var ph = id('rk67Phone');
      if (ph) {
        var pSp = labelSpanOf(ph);
        if (pSp && clean(pSp.textContent) !== '내 연락처') { pSp.textContent = '내 연락처'; S.labelPatched++; }
        if (ph.getAttribute('placeholder') !== PH_PH) { ph.setAttribute('placeholder', PH_PH); S.labelPatched++; }
      }
    }
    var sub = id('rk67Submit');
    if (sub && clean(sub.textContent) !== '렉카연대 접수하기') {
      var t = sub.textContent || '';
      if (t.indexOf('렌카연대') >= 0 || t.indexOf('렉카연대') >= 0) {
        sub.textContent = t.replace(/렌카연대/g, '렉카연대').replace(/렉카연대/g, '렉카연대');
      } else if (!t.trim()) {
        sub.textContent = '렉카연대 접수하기';
      }
      if (sub.textContent.indexOf('렌카연대') < 0) S.typoFixed++;
    }
    /* 남아 있는 «렌카연대» 오타 전수 교정(67 오버레이 안) */
    var all = qa('#rk67 *');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.children.length === 0 && el.textContent && el.textContent.indexOf('렌카연대') >= 0) {
        el.textContent = el.textContent.replace(/렌카연대/g, '렉카연대'); S.typoFixed++;
      }
    }
  }

  /* ── ④ 빨간 유효성 안내문 — sticky [렉카연대 접수하기] 뒤 가림 0 ──────── */
  function ensureErr() {
    var err = id('rk67Err'); if (!err || err.hidden) return;
    var body = id('rk67Body'), sub = id('rk67Submit');
    if (!body || !sub) return;
    for (var k = 0; k < 4; k++) {
      var er = err.getBoundingClientRect(); if (er.height < 1) return;
      var sr = sub.getBoundingClientRect(), br = body.getBoundingClientRect();
      var limit = Math.min(sr.top, br.bottom) - 10;
      if (er.bottom > limit) {
        var before = body.scrollTop;
        body.scrollTop = before + (er.bottom - limit);
        if (Math.abs(body.scrollTop - before) < 1) break;
        S.errScrolls++;
        continue;
      }
      if (er.top < br.top + 6) {
        var b2 = body.scrollTop;
        body.scrollTop = b2 - (br.top + 6 - er.top);
        if (Math.abs(body.scrollTop - b2) < 1) break;
        S.errScrolls++;
        continue;
      }
      break;
    }
  }

  /* ── ⑥ 키보드 ON 감지 → 카드 위로 확장 + visualViewport 에 고정 (v892) ────
     v892 120번 — 실폰에서 자판이 열릴 때 레이아웃 뷰포트는 그대로(915)라
     카드(bottom:0)가 자판 뒤로 숨어 상단이 잘렸다(1000040813).
     → 자판이 열린 동안 #rk67 를 «보이는 영역(visualViewport)» 에 그대로 고정한다
       (--rk67-vvh / --rk67-vvt → CSS 가 #rk67 top/height 로 사용). */
  function vvHeight() {
    var vv = window.visualViewport;
    var h = (vv && vv.height) ? vv.height : (window.innerHeight || 0);
    if (window.innerHeight && window.innerHeight < h) h = window.innerHeight;   /* 작은 쪽 = 보이는 높이 */
    return Math.round(h || 0);
  }
  function isKbNow(h) {
    var w = window.innerWidth || 0;
    return w > 0 && w <= 520 && h > 0 && h <= 700 && h < w * 1.55;
  }
  function computeKb() {
    var vv = window.visualViewport;
    var h = vvHeight();
    var kb = isKbNow(h);
    S.vh = h;
    var changed = (kb !== S.kb);
    if (changed) {
      S.kb = kb;
      try {
        if (kb) H().setAttribute('data-rk871-kb', '1');
        else H().removeAttribute('data-rk871-kb');
      } catch (e0) {}
    }
    try {
      if (kb) {
        var vvh = Math.round((vv && vv.height) || h) || h;
        var vvt = Math.max(0, Math.round((vv && vv.offsetTop) || 0));
        if (!isFinite(vvt) || vvt > Math.max(0, (window.innerHeight || vvh) - vvh)) vvt = 0;   /* 기종별 이상 offset 보정 */
        var ch = Math.max(240, vvh - KB_TOP);
        if (H().style.getPropertyValue('--rk871-ch75-h') !== (ch + 'px')) H().style.setProperty('--rk871-ch75-h', ch + 'px');
        if (H().style.getPropertyValue('--rk67-vvh') !== (vvh + 'px')) H().style.setProperty('--rk67-vvh', vvh + 'px');
        if (H().style.getPropertyValue('--rk67-vvt') !== (vvt + 'px')) H().style.setProperty('--rk67-vvt', vvt + 'px');
        if (changed) scheduleReveal();
      } else {
        if (H().style.getPropertyValue('--rk871-ch75-h')) H().style.removeProperty('--rk871-ch75-h');
        if (H().style.getPropertyValue('--rk67-vvh')) H().style.removeProperty('--rk67-vvh');
        if (H().style.getPropertyValue('--rk67-vvt')) H().style.removeProperty('--rk67-vvt');
        if (changed) scheduleReveal();
      }
    } catch (e1) {}
  }

  /* ── ⑥b 포커스된 입력칸(라벨 포함)을 카드 안에 온전히 보이게 — 상단 잘림 0 (v892) ── */
  function scheduleReveal() {
    for (var i = 0; i < S.revealTimers.length; i++) { try { clearTimeout(S.revealTimers[i]); } catch (e0) {} }
    S.revealTimers = [60, 260, 520, 820].map(function (ms) { return setTimeout(revealFocused, ms); });
  }
  function revealFocused() {
    try {
      if (!rk67Open()) return;
      var el = S.focusEl;
      if (!el || !el.isConnected || document.activeElement !== el) return;
      var body = id('rk67Body'); if (!body) return;
      var br = body.getBoundingClientRect();
      if (br.height < 20) return;
      var lab = (el.closest && el.closest('label')) || el;
      var padTop = 8, limitBot = br.bottom - 8;
      var sub = id('rk67Submit');
      if (sub) { var sr = sub.getBoundingClientRect(); if (sr.height > 1 && sr.top > br.top + 30) limitBot = Math.min(limitBot, sr.top - 6); }
      var lr = lab.getBoundingClientRect();
      var delta = 0;
      if (lr.top < br.top + padTop) delta = lr.top - (br.top + padTop);
      else if (lr.bottom > limitBot) delta = lr.bottom - limitBot;
      if (Math.abs(delta) >= 1) {
        var before = body.scrollTop;
        body.scrollTop = Math.max(0, body.scrollTop + delta);
        if (Math.abs(body.scrollTop - before) >= 1) S.reveals++;
      }
      var ar = lab.getBoundingClientRect();
      S.revealLast = { top: Math.round(ar.top), bottom: Math.round(ar.bottom), bodyTop: Math.round(br.top), bodyBottom: Math.round(br.bottom), clipTop: ar.top < br.top - 0.5, clipBot: ar.bottom > br.bottom + 0.5, scroll: Math.round(body.scrollTop), at: Date.now() };
    } catch (eR) { S.revealErr = String(eR && eR.message || eR); }
  }

  /* ── 옵저버: 3/3 렌더 · 안내문 표시를 즉시 잡는다 ─────────────────────── */
  function onMut() {
    if (S.moT) return;
    S.moT = setTimeout(function () {
      S.moT = 0;
      try {
        if (!rk67Open()) return;
        removeWave(); patchLabels(); ensureErr();
      } catch (e0) {}
    }, 30);
  }
  function ensureObserver() {
    if (S.mo) return;
    var r = id('rk67'); if (!r) return;
    try {
      S.mo = new MutationObserver(onMut);
      S.mo.observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'data-rk866-mode'] });
    } catch (e0) {}
  }

  function tick() {
    S.ticks++;
    try {
      if (rk67Open()) {
        ensureObserver();
        removeWave();
        patchLabels();
        var err = id('rk67Err'), body = id('rk67Body');
        var sig = err ? (err.hidden ? 'h' : ('v|' + clean(err.textContent) + '|' + (body ? body.scrollHeight : 0) + '|' + (body ? body.clientHeight : 0))) : '';
        if (sig !== S.errLast) {
          S.errLast = sig;
          if (sig.charAt(0) === 'v') setTimeout(ensureErr, 40);
        }
      }
      computeKb();
    } catch (e) {}
  }

  function init() {
    try {
      document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk67Submit')) {
          setTimeout(ensureErr, 70);
          setTimeout(ensureErr, 240);
        }
      }, true);
    } catch (e0) {}
    try {
      /* v892 — 입력칸 포커스/자판 열림 시 라벨 포함 온전히 보이게 */
      document.addEventListener('focusin', function (e) {
        var t = e.target;
        if (!t || !t.closest || t.tagName !== 'INPUT' || !t.closest('#rk67Body')) return;
        S.focusEl = t; scheduleReveal();
      }, true);
    } catch (e0b) {}
    try { window.addEventListener('resize', computeKb); } catch (e1) {}
    try { if (window.visualViewport) { window.visualViewport.addEventListener('resize', computeKb); window.visualViewport.addEventListener('scroll', computeKb); } } catch (e2) {}
    computeKb();
    tick();
    try { setInterval(tick, 120); } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검수용 상태 ───────────────────────────────────────────────────────── */
  function rectOf(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
  }
  function ovArea(a, b) {
    if (!a || !b) return 0;
    var ox = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l));
    var oy = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    return Math.round(ox * oy);
  }
  function clip(r, box) {
    if (!r || !box) return null;
    var l = Math.max(r.l, box.l), t = Math.max(r.t, box.t), rr = Math.min(r.r, box.r), bb = Math.min(r.b, box.b);
    if (rr <= l || bb <= t) return null;
    return { l: l, t: t, r: rr, b: bb, w: rr - l, h: bb - t };
  }
  window.__rk871_75 = {
    version: V,
    ensureErr: ensureErr, computeKb: computeKb, revealFocused: revealFocused,
    state: function () {
      var loc = id('rk67Loc'), live = id('rk67LiveRow'), dot = live ? live.querySelector('i') : null, snd = id('rk8681Snd');
      var card = id('rk67Card'), body = id('rk67Body'), err = id('rk67Err'), sub = id('rk67Submit'), back = id('rk67Back');
      var top = id('rk67Top'), ttl = q('#rk67Body .rk67-hd');
      var eR = err && !err.hidden ? rectOf(err) : null, bR = rectOf(body), sR = rectOf(sub), kR = rectOf(back);
      var eVis = eR ? clip(eR, bR) : null;
      var ph = id('rk67Phone'), car = id('rk67Car');
      var typo = 0;
      try { var it = (id('rk67') || {}).innerText || ''; var mm = it.match(/렌카연대/g); typo = mm ? mm.length : 0; } catch (eT) {}
      var csLoc = loc ? getComputedStyle(loc) : null, csLive = live ? getComputedStyle(live) : null, csDot = dot ? getComputedStyle(dot) : null, csSnd = snd ? getComputedStyle(snd) : null;
      var sndSvg = snd ? snd.querySelector('svg') : null;
      return {
        version: V, ticks: S.ticks,
        kb: S.kb, vh: S.vh, kbAttr: H().getAttribute('data-rk871-kb') || '', ch75: H().style.getPropertyValue('--rk871-ch75-h') || '',
        viewport: { w: window.innerWidth, h: window.innerHeight, vv: window.visualViewport ? Math.round(window.visualViewport.height) : 0 },
        wave: { count: qa('#rk67 .rk867-wave').length, rekki: qa('#rk67 .rk867-wave-rekki').length, removed: S.waveRemoved, disp: (function () { var w = q('#rk67 .rk867-wave'); return w ? getComputedStyle(w).display : 'none'; })() },
        card: rectOf(card), cardBorderTop: card ? getComputedStyle(card).borderTopWidth : '', cardRadius: card ? getComputedStyle(card).borderTopLeftRadius : '',
        top: rectOf(top), title: rectOf(ttl), submit: sR, back: kR, bodyR: bR,
        body: body ? { sh: body.scrollHeight, ch: body.clientHeight, top: Math.round(body.scrollTop) } : null,
        topStyle: {
          locText: loc ? clean(loc.textContent) : '', locColor: csLoc ? csLoc.color : '', locShadow: csLoc ? csLoc.textShadow : '',
          liveText: live ? clean(live.textContent) : '', liveColor: csLive ? csLive.color : '', liveShadow: csLive ? csLive.textShadow : '',
          dotW: dot ? Math.round(dot.getBoundingClientRect().width * 10) / 10 : 0, dotCW: csDot ? csDot.width : '', dotBg: csDot ? csDot.backgroundColor : '', dotAnim: csDot ? csDot.animationName : '', dotDur: csDot ? csDot.animationDuration : '', dotShadow: csDot ? csDot.boxShadow : '',
          sndColor: csSnd ? csSnd.color : '', sndFilter: sndSvg ? getComputedStyle(sndSvg).filter : ''
        },
        member: {
          mode: body ? (body.getAttribute('data-rk866-mode') || '') : '',
          mloc: (function () { var m = q('#rk866ModeNotice .rk866-mloc'); return m ? getComputedStyle(m).display : 'none'; })(),
          notice: (function () { var n = id('rk866ModeNotice'); return n ? clean(n.innerText) : ''; })(),
          sumLoc: (function () { var s = q('#rk67Sum span:last-child'); return s ? clean(s.textContent) : ''; })()
        },
        fields: {
          phoneLabel: ph ? clean((labelSpanOf(ph) || {}).textContent || '') : '', phonePlaceholder: ph ? (ph.getAttribute('placeholder') || '') : '',
          phoneLabelH: ph && labelSpanOf(ph) ? Math.round(labelSpanOf(ph).getBoundingClientRect().height) : 0,
          carLabel: car ? clean((labelSpanOf(car) || {}).textContent || '') : '', carLabelH: car && labelSpanOf(car) ? Math.round(labelSpanOf(car).getBoundingClientRect().height) : 0,
          carPlaceholder: car ? (car.getAttribute('placeholder') || '') : ''
        },
        submitText: sub ? clean(sub.textContent) : '', typo: typo,
        reveals: S.reveals, revealLast: S.revealLast, revealErr: S.revealErr || '', focusId: S.focusEl ? S.focusEl.id : '', activeId: document.activeElement ? (document.activeElement.id || document.activeElement.tagName) : '',
        err: eR ? { text: clean(err.textContent), rect: eR, vis: eVis, overlapSubmit: ovArea(eVis, sR), overlapBack: ovArea(eVis, kR), overlapSubmitRaw: ovArea(eR, sR) } : null,
        scrolls: S.errScrolls, patched: S.labelPatched, typoFixed: S.typoFixed
      };
    }
  };
})();
