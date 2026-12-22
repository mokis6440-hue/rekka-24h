/* ══════════════════════════════════════════════════════════════════════════════
   v816n — 34차 미리보기(로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
   오프닝 인트로 타이머·진행 게이지·건너뛰기
     · 첫 방문 3000ms · 재방문 1500ms (localStorage 'rk_intro_seen_v1')
     · 화면 아무 곳이나 톡(pointerdown) / [건너뛰기 ›] / Esc·Enter·Space → 즉시 부드럽게 페이드아웃
     · 인트로는 talk.html 홈 위에 겹쳐 뜨는 고정 유리 오버레이 — 홈은 뒤에서 그대로 로딩(지연 0초)
     · 종료 시 document 에 'rk816n:done' CustomEvent(detail=result) 발생
     · 검증용: window.__rk816n.state() / .result() / .skip(reason) / .replay()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var KEY = 'rk_intro_seen_v1';
  var FIRST_MS = 3000;
  var REVISIT_MS = 1500;
  var FADE_MS = 320;
  var VERSION = '816n';

  var el = document.getElementById('rk816nIntro');
  if (!el) return;

  /* 중복 2중 인트로 금지 — 같은 id 가 둘 이상이면 첫 번째만 남긴다 */
  var dup = document.querySelectorAll('#rk816nIntro');
  for (var di = 1; di < dup.length; di++) { if (dup[di].parentNode) dup[di].parentNode.removeChild(dup[di]); }

  var root = document.documentElement;
  var bar = document.getElementById('rk816nBar');
  var durEl = document.getElementById('rk816nDur');
  var skipBtn = document.getElementById('rk816nSkip');
  var barWrap = el.querySelector('.ri-bar');

  function lsGet() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function lsSet() { try { window.localStorage.setItem(KEY, '1'); } catch (e) {} }
  function qParam(n) {
    try {
      var m = new RegExp('[?&]' + n + '=([^&]*)').exec(location.search || '');
      return m ? decodeURIComponent(m[1]) : null;
    } catch (e) { return null; }
  }

  var st = {
    state: 'init',            /* init → in → out → done */
    mode: 'first',            /* first | revisit */
    duration: FIRST_MS,
    reason: '',               /* auto | tap | skip | key | bypass */
    startedWall: 0, startedPerf: 0,
    endedWall: 0, endedPerf: 0,
    elapsed: 0,               /* startedWall → endedWall (ms, 실측) */
    doneWall: 0, donePerf: 0,
    first: true,
    autoFired: false
  };
  var seenBefore = lsGet() === '1';
  var rafId = 0, autoTid = 0, doneTid = 0;

  /* ?intro=0 — 회귀 검증·딥링크용 즉시 통과(저장값은 건드리지 않음) */
  if (qParam('intro') === '0' || qParam('noIntro') === '1') {
    st.state = 'done'; st.reason = 'bypass'; st.mode = seenBefore ? 'revisit' : 'first'; st.first = !seenBefore;
    el.classList.add('is-done'); el.setAttribute('hidden', ''); el.setAttribute('data-state', 'done');
    root.classList.remove('rk816n-show', 'rk816n-first', 'rk816n-revisit');
    expose();
    return;
  }

  function setMode(first) {
    st.first = first;
    st.mode = first ? 'first' : 'revisit';
    st.duration = first ? FIRST_MS : REVISIT_MS;
    root.classList.toggle('rk816n-first', first);
    root.classList.toggle('rk816n-revisit', !first);
    el.setAttribute('data-mode', st.mode);
    el.setAttribute('data-dur-ms', String(st.duration));
    el.style.setProperty('--rk816n-dur', st.duration + 'ms');
    if (durEl) durEl.textContent = (st.duration / 1000).toFixed(1) + '초';
    if (barWrap) {
      barWrap.setAttribute('aria-valuemin', '0');
      barWrap.setAttribute('aria-valuemax', '100');
      barWrap.setAttribute('aria-valuenow', '0');
    }
  }

  function paintBar(p) {
    if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (barWrap) barWrap.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  }

  function tick() {
    if (st.state !== 'in') return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var p = (now - st.startedPerf) / st.duration;
    if (p >= 1) { p = 1; }
    if (p < 0) { p = 0; }
    paintBar(p);
    if (p < 1) {
      rafId = window.requestAnimationFrame(tick);
    } else if (!st.autoFired) {
      st.autoFired = true;
      dismiss('auto');
    }
  }

  function onPointer(e) {
    if (st.state !== 'in') return;
    /* 인트로 위 톡은 홈 화면으로 절대 새지 않는다 */
    try { e.preventDefault(); } catch (e0) {}
    try { e.stopPropagation(); } catch (e1) {}
    var isSkip = false;
    try { isSkip = !!(e.target && e.target.closest && e.target.closest('.ri-skip')); } catch (e2) {}
    dismiss(isSkip ? 'skip' : 'tap');
  }
  function onClick(e) {
    if (st.state === 'in') {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      return;
    }
    /* 페이드아웃 중(0.3초) — 인트로 위 클릭이 아래 홈 버튼으로 새지 않게 삼킨다 */
    if (st.state === 'out') { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} }
  }
  function onKey(e) {
    if (st.state !== 'in') return;
    var k = e.key || '';
    if (k === 'Escape' || k === 'Enter' || k === ' ' || k === 'Spacebar') {
      try { e.preventDefault(); } catch (e0) {}
      dismiss(k === 'Escape' ? 'key' : (skipBtn && document.activeElement === skipBtn ? 'skip' : 'key'));
    }
  }
  function onKeyClick(e) {
    /* 키보드로 [건너뛰기] 활성화(click) */
    if (st.state === 'in') { dismiss('skip'); }
  }

  function dismiss(reason) {
    if (st.state !== 'in') return;
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e) {} rafId = 0; }
    if (autoTid) { try { clearTimeout(autoTid); } catch (e1) {} autoTid = 0; }
    var nowW = Date.now();
    var nowP = (window.performance && performance.now) ? performance.now() : nowW;
    st.state = 'out';
    st.reason = reason || 'skip';
    st.endedWall = nowW; st.endedPerf = nowP;
    st.elapsed = Math.max(0, nowW - st.startedWall);
    paintBar(Math.max(0, Math.min(1, st.elapsed / st.duration)));
    el.setAttribute('data-state', 'out');
    el.setAttribute('data-reason', st.reason);
    el.classList.add('is-out');
    el.setAttribute('aria-hidden', 'true');
    root.classList.remove('rk816n-show');
    var finish = function () {
      st.state = 'done';
      st.doneWall = Date.now();
      st.donePerf = (window.performance && performance.now) ? performance.now() : st.doneWall;
      el.classList.add('is-done');
      el.setAttribute('hidden', '');
      el.setAttribute('data-state', 'done');
      try {
        document.dispatchEvent(new CustomEvent('rk816n:done', { detail: result() }));
      } catch (e2) {}
    };
    doneTid = window.setTimeout(finish, FADE_MS);
  }

  function start(forceFirst) {
    if (doneTid) { try { clearTimeout(doneTid); } catch (e) {} doneTid = 0; }
    if (autoTid) { try { clearTimeout(autoTid); } catch (e1) {} autoTid = 0; }
    if (rafId) { try { cancelAnimationFrame(rafId); } catch (e2) {} rafId = 0; }
    var seen = lsGet() === '1';
    var first = (typeof forceFirst === 'boolean') ? forceFirst : !seen;
    setMode(first);
    if (first) lsSet();   /* 첫 방문 표시 즉시 저장 → 다음 방문부터 1.5초 */
    el.removeAttribute('hidden');
    el.removeAttribute('aria-hidden');
    el.classList.remove('is-out', 'is-done');
    el.setAttribute('data-state', 'in');
    el.setAttribute('data-reason', '');
    root.classList.add('rk816n-show');
    st.state = 'in';
    st.reason = '';
    st.autoFired = false;
    st.startedWall = Date.now();
    st.startedPerf = (window.performance && performance.now) ? performance.now() : st.startedWall;
    st.endedWall = 0; st.endedPerf = 0; st.elapsed = 0; st.doneWall = 0;
    paintBar(0);
    autoTid = window.setTimeout(function () {
      if (st.state === 'in' && !st.autoFired) { st.autoFired = true; dismiss('auto'); }
    }, st.duration + 24);
    rafId = window.requestAnimationFrame(tick);
  }

  function result() {
    return {
      version: VERSION, state: st.state, mode: st.mode, first: st.first, duration: st.duration,
      reason: st.reason, elapsed: st.elapsed, startedWall: st.startedWall, endedWall: st.endedWall,
      doneWall: st.doneWall, fadeMs: FADE_MS, key: KEY, seen: lsGet() === '1'
    };
  }
  function state() {
    var nowP = (window.performance && performance.now) ? performance.now() : Date.now();
    return {
      state: st.state, mode: st.mode, first: st.first, duration: st.duration, reason: st.reason,
      elapsed: st.state === 'in' ? Math.max(0, Date.now() - st.startedWall) : st.elapsed,
      progress: st.state === 'in' ? Math.max(0, Math.min(1, (nowP - st.startedPerf) / st.duration)) : (st.state === 'init' ? 0 : 1),
      seen: lsGet() === '1', key: KEY, visible: st.state === 'in',
      firstMs: FIRST_MS, revisitMs: REVISIT_MS, fadeMs: FADE_MS,
      bar: bar ? bar.style.transform : '', durLabel: durEl ? durEl.textContent : ''
    };
  }
  function expose() {
    window.__rk816n = {
      version: VERSION, KEY: KEY, FIRST_MS: FIRST_MS, REVISIT_MS: REVISIT_MS, FADE_MS: FADE_MS,
      state: state, result: result,
      skip: function (reason) { dismiss(reason || 'skip'); return true; },
      replay: function (forceFirst) { start(typeof forceFirst === 'boolean' ? forceFirst : false); return state(); },
      clearSeen: function () { try { localStorage.removeItem(KEY); } catch (e) {} }
    };
  }

  el.addEventListener('pointerdown', onPointer, true);
  el.addEventListener('click', onClick, true);
  if (skipBtn) skipBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); dismiss('skip'); } });
  if (skipBtn) skipBtn.addEventListener('click', onKeyClick);
  document.addEventListener('keydown', onKey, true);

  expose();
  start();
})();
