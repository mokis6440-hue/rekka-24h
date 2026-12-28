/*! rk-aurora-shell.js — 렉카연대 공통 «오로라 크리스탈 셸» (80 / 15 / 5) [로컬 미리보기 전용 — 커밋·배포 금지]
   ──────────────────────────────────────────────────────────────────────────
   재사용 API (window.RkAuroraShell)
     · bubbles(el, n)               배경 산소방울 1겹 생성
     · pulse()                      56번: 8ms 진동 + «톡» 소리 (기존 전역 훅 rk860x 에 합류)
     · attachSnapStack(stack, opts) 세로 자석 스냅 추적·점프 컨트롤러
                                      opts.onChange(idx, prev, kind:'scroll'|'jump')
                                      opts.layers()  (기본: .rk-shell-layer 자식)
     · goLayer(stack, i, byUser)
   · CSS 계약은 rk-aurora-shell.css 상단 주석 참조.
   · 73번 전체 상황실 3층(rk-v870-control-3layer.js)이 첫 사용자.
     다음 메뉴(만능 카메라 · 가입/내 차 · 요금표 · 정산/관리자)도 같은 DOM 계약 + 이 API 만으로 붙는다.
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.RkAuroraShell && window.RkAuroraShell.version === '870') return;

  var VERSION = '870';
  var PULSE_ID = 'rkShellPulseBtn';
  var controllers = typeof WeakMap === 'function' ? new WeakMap() : null;
  var S = { pulses: 0, lastPulseAt: 0 };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }

  /* ── 1. 배경 산소방울 1겹 (0KB CSS) ────────────────────────────────────── */
  function bubbles(el, n) {
    if (!el) return 0;
    var exist = el.querySelectorAll('.b');
    if (exist && exist.length) return exist.length;
    n = n || 26;
    var h = '';
    for (var i = 0; i < n; i++) {
      var x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 100;
      var s = 5 + ((i * 7) % 10), ss = 4 + ((i * 3) % 6);
      var d = (7 + ((i * 13) % 11));
      var dl = '-' + ((i * 17) % 20) * 0.5;
      h += '<i class="b" style="--x:' + x + '%;--y:' + y + '%;--s:' + s + 'px;--ss:' + ss + 'px;--d:' + d + 's;--dl:' + dl + 's"></i>';
    }
    el.innerHTML = h;
    return n;
  }

  /* ── 2. 56번: 8ms 진동 + «톡» 소리 ────────────────────────────────────────
     0KB 사운드·진동 엔진은 rk-v860x.js 의 전역 pointerdown 훅(rk860x)에 그대로 합류한다.
     숨은 1×1 버튼에 합성 pointerdown 을 보내면, 같은 56번 엔진(8ms + 760Hz 톡)이 1회 돈다. */
  function ensurePulseBtn() {
    var p = id(PULSE_ID);
    if (p) return p;
    if (!document.body) return null;
    p = document.createElement('button');
    p.type = 'button'; p.id = PULSE_ID; p.tabIndex = -1;
    p.setAttribute('aria-hidden', 'true'); p.setAttribute('data-rk-shell-pulse', '1');
    p.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
    document.body.appendChild(p);
    return p;
  }
  function pulse() {
    try {
      var p = ensurePulseBtn();
      if (!p) return false;
      var ev;
      try {
        ev = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, view: window });
      } catch (e0) {
        ev = document.createEvent('Event');
        ev.initEvent('pointerdown', true, true);
      }
      p.dispatchEvent(ev);
      S.pulses++; S.lastPulseAt = Date.now();
      try { window.__rkShellPulse = { at: S.lastPulseAt, n: S.pulses }; } catch (e1) {}
      return true;
    } catch (e2) { return false; }
  }

  /* ── 3. 세로 자석 스냅 컨트롤러 ────────────────────────────────────────── */
  function isWide() {
    try { return window.matchMedia('(min-width:1024px)').matches; } catch (e) { return false; }
  }
  function attachSnapStack(stack, opts) {
    if (!stack) return null;
    if (controllers && controllers.has(stack)) return controllers.get(stack);
    opts = opts || {};
    var St = { idx: 0, raf: 0, suppressUntil: 0 };

    function layers() {
      if (opts.layers) return opts.layers();
      return Array.prototype.slice.call(stack.children).filter(function (x) {
        return x && x.classList && x.classList.contains('rk-shell-layer');
      });
    }
    function tops() {
      var sr = stack.getBoundingClientRect(); var out = []; var ls = layers();
      for (var i = 0; i < ls.length; i++) {
        var r = ls[i].getBoundingClientRect();
        out.push(Math.round(r.top - sr.top + stack.scrollTop));
      }
      return out;
    }
    function nearest() {
      var t = tops(), st = stack.scrollTop, best = 0, bd = Infinity;
      for (var i = 0; i < t.length; i++) {
        var d = Math.abs(t[i] - st);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }
    function sync() {
      if (isWide()) return St.idx;
      var i = nearest();
      if (i !== St.idx) {
        var prev = St.idx; St.idx = i;
        if (opts.onChange) {
          try { opts.onChange(i, prev, Date.now() < St.suppressUntil ? 'jump' : 'scroll'); } catch (e0) {}
        }
      }
      return St.idx;
    }
    function goto(i, byUser) {
      var ls = layers(); if (!ls.length) return false;
      i = Math.max(0, Math.min(ls.length - 1, Number(i) || 0));
      if (byUser) St.suppressUntil = Date.now() + 900;
      if (isWide()) {
        if (i !== St.idx) { var pv = St.idx; St.idx = i; if (opts.onChange) { try { opts.onChange(i, pv, 'jump'); } catch (e1) {} } }
        return true;
      }
      var t = tops();
      /* «즉시 점프» — scroll-snap-stop: always 를 지나 여러 층을 건너뛸 때도 확실히 도착하도록 바로 이동 */
      try { stack.scrollTop = t[i]; } catch (e2) {}
      sync();
      setTimeout(function () {
        try {
          var tt = tops();
          if (Math.abs(stack.scrollTop - tt[i]) > 2) { stack.scrollTop = tt[i]; }
          sync();
        } catch (e3) {}
      }, 420);
      return true;
    }
    function onScroll() {
      if (St.raf) return;
      St.raf = (window.requestAnimationFrame || setTimeout)(function () { St.raf = 0; sync(); }, 16);
    }
    stack.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { try { sync(); } catch (e4) {} });

    var ctrl = {
      sync: sync, goto: goto, nearest: nearest, tops: tops, layers: layers,
      idx: function () { return St.idx; },
      suppress: function (ms) { St.suppressUntil = Date.now() + (ms || 900); }
    };
    if (controllers) controllers.set(stack, ctrl);
    try { sync(); } catch (e5) {}
    return ctrl;
  }
  function goLayer(stack, i, byUser) {
    var c = stack && controllers ? controllers.get(stack) : null;
    if (!c) c = attachSnapStack(stack, {});
    return c ? c.goto(i, byUser) : false;
  }

  window.RkAuroraShell = {
    version: VERSION,
    bubbles: bubbles,
    pulse: pulse,
    attachSnapStack: attachSnapStack,
    goLayer: goLayer,
    isWide: isWide,
    state: function () { return { version: VERSION, pulses: S.pulses, lastPulseAt: S.lastPulseAt, wide: isWide() }; }
  };
})();
