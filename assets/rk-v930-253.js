/* ══════════════════════════════════════════════════════════════════════════
   rk-v930-253.js — 253번 (로컬 전용 · v930)
     ① 첫 화면 레키 표정 영상 3종(대기·생각·말하기) 지연 로드
        — talk.html 의 <video class="tr-rv"> 는 data-lz-webm / data-lz-mp4 로 주소만 들고 있고,
          화면이 다 뜬 뒤(load + 유휴)에 지금 켜져 있는 표정(is-on) 것부터 붙여 재생한다.
          (표정 전환 동작은 기존 talk-mode.js setRekkiMotion 이 그대로 처리)
     ② 새 버전 불빛 배지 — 새 버전이 실제로 감지됐을 때만 홈 상단 알림창(🔔 톡) 옆에
        작은 불빛 + «새 버전» 배지가 뜬다. 평소(최신 버전)에는 완전 숨김.
        누르면 CacheStorage 만 비우고(대화·사진 = localStorage·IndexedDB 는 그대로)
        새로 열어 최신 버전으로 바꾼다. 새 버전으로 열리면 배지는 자동으로 사라진다.
     · 실패해도 앱 동작에는 영향 없음(전부 try/catch)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.__rk253Badge) return;   /* v935 — 250 상담 스크립트가 쓰는 window.__rk930 과 겹치지 않게 가드 이름 분리 */
  W.__rk253Badge = 1;

  /* ───────────────────────── ① 레키 영상 3종 지연 로드 ───────────────────────── */
  function loadRekkiVideos() {
    try {
      var vs = D.querySelectorAll('#rekkiBadge video.tr-rv[data-lz-webm], #rekkiBadge video.tr-rv[data-lz-mp4]');
      if (!vs || !vs.length) return 0;
      var on = null, n = 0;
      for (var i = 0; i < vs.length; i++) {
        var v = vs[i];
        if (!v.getAttribute('data-lz-done')) {
          v.setAttribute('data-lz-done', '1');
          var w = v.getAttribute('data-lz-webm'), m = v.getAttribute('data-lz-mp4');
          if (w) { var s1 = D.createElement('source'); s1.src = w; s1.type = 'video/webm'; v.appendChild(s1); }
          if (m) { var s2 = D.createElement('source'); s2.src = m; s2.type = 'video/mp4'; v.appendChild(s2); }
          n++;
        }
        if (v.classList.contains('is-on') && !on) on = v;
      }
      if (!on) on = vs[0];
      try { W.__rk930videos = { at: Date.now(), attached: n, loaded: on ? on.getAttribute('data-motion') : '' }; } catch (e0) {}
      if (on) {
        try {
          on.muted = true;
          on.load();
          var pr = on.play();
          if (pr && pr.catch) pr.catch(function () {});
        } catch (e1) {}
      }
      return n;
    } catch (e) { return 0; }
  }
  function whenIdle(fn) {
    try {
      if (W.requestIdleCallback) W.requestIdleCallback(fn, { timeout: 900 });
      else setTimeout(fn, 350);
    } catch (e) { setTimeout(fn, 350); }
  }

  /* ───────────────────────── ② 새 버전 불빛 배지 ───────────────────────── */
  /* 이 화면의 버전 = 묶음 스크립트 주소의 ?v= (빌드할 때 자동으로 맞춰진다) — v940: 번들 이름 하드코딩 제거 */
  function detectAppVer() {
    try {
      var b = D.querySelector('script[src*="assets/bundle/"][src*="-app.js"]') || D.querySelector('script[src*="assets/bundle/"]');
      var u = b && b.getAttribute('src') || '';
      /* v943b — 버전 문자열이 영숫자(v943b)여도 그대로 읽는다(구 \d+ 는 v943b 를 v943 으로 잘라 rk-ver.txt 와 달라 늘 «새 버전» 배지가 떴다) */
      var mm = /[?&]v=([0-9A-Za-z._-]+)/.exec(u);
      if (mm) return 'v' + mm[1];
      var m2 = /v(\d+)-/.exec(u);
      if (m2) return 'v' + m2[1];
    } catch (e0) {}
    return '';
  }
  var APP_VER = detectAppVer();
  var SEL = '#rk930NewVer';
  var st = { detected: '', why: '', busy: 0, reg: null, lastCheck: 0, lastSwUpdate: 0, checks: 0, checksRemote: '' };

  function addCss() {
    if (D.getElementById('rk930NewVerCss')) return;
    var css = ''
      + SEL + '{position:fixed;left:8px;top:2px;z-index:9997;display:inline-flex;align-items:center;gap:5px;'
      + 'height:26px;padding:0 10px 0 9px;margin:0;border-radius:999px;box-sizing:border-box;cursor:pointer;'
      + 'font-family:Pretendard,"Noto Sans KR",-apple-system,BlinkMacSystemFont,system-ui,sans-serif;'
      + 'font-size:11.5px;font-weight:900;line-height:1;letter-spacing:-.3px;white-space:nowrap;color:#075985;'
      + 'background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(224,242,254,.96));'
      + 'border:1px solid rgba(56,189,248,.85);'
      + 'box-shadow:0 3px 10px rgba(2,132,199,.28),0 0 0 3px rgba(56,189,248,.16);'
      + '-webkit-tap-highlight-color:transparent;touch-action:manipulation;animation:rk930NvIn .28s ease-out}'
      + SEL + '[hidden]{display:none !important}'
      + SEL + ':active{transform:scale(.96)}'
      + SEL + ' .rk930-dot{flex:0 0 auto;width:8px;height:8px;border-radius:50%;'
      + 'background:radial-gradient(circle at 35% 35%,#86efac 0%,#22c55e 45%,#16a34a 100%);'
      + 'box-shadow:0 0 0 2px rgba(34,197,94,.22),0 0 8px 2px rgba(34,197,94,.75);animation:rk930Glow 1.1s ease-in-out infinite}'
      + SEL + ' .rk930-tx{display:inline-block}'
      + '@keyframes rk930Glow{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.55;transform:scale(.86)}}'
      + '@keyframes rk930NvIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}'
      + '@media (prefers-reduced-motion:reduce){' + SEL + '{animation:none}' + SEL + ' .rk930-dot{animation:none}}';
    var el = D.createElement('style');
    el.id = 'rk930NewVerCss';
    el.textContent = css;
    (D.head || D.documentElement).appendChild(el);
  }

  function badgeEl() {
    var el = D.querySelector(SEL);
    if (el) return el;
    addCss();
    el = D.createElement('button');
    el.type = 'button';
    el.id = 'rk930NewVer';
    el.className = 'rk930-newver';
    el.hidden = true;
    el.setAttribute('aria-label', '새 버전이 나왔어요 — 눌러서 최신 버전으로 새로 열기');
    el.title = '새 버전이 나왔어요 · 눌러서 최신 버전으로';
    el.innerHTML = '<i class="rk930-dot" aria-hidden="true"></i><span class="rk930-tx">새 버전</span>';
    el.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      applyUpdate();
    });
    (D.body || D.documentElement).appendChild(el);
    return el;
  }

  /* v940 — «새 버전» 알약 자리: 겹치는 버튼·주소 알약을 피해 빈 자리를 찾아 놓는다(출동접수 상단 «위치 미연결» 알약과 겹침 0) */
  function _badgeOcc(el) {
    var out = [];
    try {
      var els = D.querySelectorAll('button,a,input,select,textarea,[role="button"],#rk67Loc,#rk937HomeSearch,.tr-pf-top > *');
      var vw = W.innerWidth || 412;
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        if (e === el || (el && el.contains && el.contains(e))) continue;
        var cs = W.getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
        var r = e.getBoundingClientRect();
        if (r.width < 6 || r.height < 6) continue;
        if (r.bottom <= 0 || r.top > 110 || r.right <= 0 || r.left >= vw) continue;
        out.push(r);
      }
    } catch (e0) {}
    return out;
  }
  function place() {
    var el = D.querySelector(SEL);
    if (!el || el.hidden) return;
    var w = el.offsetWidth || 72, h = el.offsetHeight || 26;
    var vw = W.innerWidth || 412;
    /* v943b (345 스티어링 #267362) — rk71-min 간편 톡방에서는 «새 버전» 알약을 항상 우측 상단 1곳에 고정
       (헤더의 뒤로가기·아바타·저장 서랍 버튼과 겹침 0 · 화면 상태에 따라 자리가 움직이지 않는다: top = 헤더 버튼 줄 중앙, right = 버튼 40px + 여백 8px + 간격 8px) */
    try {
      if (D.documentElement.classList.contains('rk71-min')) {
        el.style.left = Math.max(8, Math.round(vw - w - 56)) + 'px';
        el.style.top = '18px';
        try { el.setAttribute('data-from', 'rk71-top-right'); } catch (e71) {}
        return;
      }
    } catch (e71b) {}
    var cands = [];
    try {
      var bell = D.getElementById('rk860xSndBtn');
      if (bell) {
        var r = bell.getBoundingClientRect();
        var cs = W.getComputedStyle(bell);
        var seen = r.width > 8 && r.height > 8 && r.bottom > 0 && r.right > 0 && r.top < W.innerHeight && r.left < W.innerWidth
                   && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
        if (seen) cands.push({ left: Math.round(r.right + 10), top: Math.round(r.top + (r.height - h) / 2), from: 'bell' });
      }
    } catch (e1) {}
    cands.push({ left: 8, top: 2, from: 'corner' });
    cands.push({ left: vw - w - 8, top: 2, from: 'top-right' });
    cands.push({ left: 80, top: 66, from: 'row2-right' });
    cands.push({ left: 8, top: 62, from: 'row2-left' });
    cands.push({ left: Math.round(vw / 2 - w / 2), top: 62, from: 'row2-mid' });
    cands.push({ left: 8, top: 44, from: 'below' });
    cands.push({ left: Math.round(vw / 2 - w / 2), top: 2, from: 'top-mid' });
    var occ = _badgeOcc(el);
    var pick = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.left < 0 || c.left + w > vw) continue;
      var hit = false;
      for (var j = 0; j < occ.length; j++) {
        var o = occ[j];
        if (!(c.left + w <= o.left + 1 || o.right + 1 <= c.left || c.top + h <= o.top + 1 || o.bottom + 1 <= c.top)) { hit = true; break; }
      }
      if (!hit) { pick = c; break; }
    }
    if (!pick) pick = cands[1];
    el.style.left = pick.left + 'px';
    el.style.top = Math.max(0, pick.top) + 'px';
    try { el.setAttribute('data-from', pick.from); } catch (e2) {}
  }

  function show(why, ver) {
    try {
      var el = badgeEl();
      if (ver) st.detected = String(ver);
      if (why) st.why = String(why);
      el.hidden = false;
      el.setAttribute('data-ver', st.detected || 'new');
      place();
    } catch (e) {}
  }
  function hide() {
    try {
      st.detected = ''; st.why = '';
      var el = D.querySelector(SEL);
      if (el) { el.hidden = true; el.removeAttribute('data-ver'); }
    } catch (e) {}
  }

  /* 새로 열기 — CacheStorage(캐시)만 비우고 새로고침. localStorage·IndexedDB(대화·사진)는 건드리지 않는다 */
  function applyUpdate() {
    if (st.busy) return;
    st.busy = 1;
    try {
      var el = D.querySelector(SEL);
      if (el) { var tx = el.querySelector('.rk930-tx'); if (tx) tx.textContent = '여는 중'; el.disabled = true; }
    } catch (e0) {}
    var go = function () { try { W.location.reload(); } catch (e1) {} };
    var done = false;
    var finish = function () { if (done) return; done = true; go(); };
    var work = (async function () {
      try {
        if (W.caches && typeof W.caches.keys === 'function') {
          var ks = await W.caches.keys();
          for (var i = 0; i < ks.length; i++) { try { await W.caches.delete(ks[i]); } catch (eD) {} }
        }
      } catch (eC) {}
      try {
        if (st.reg && typeof st.reg.update === 'function') await st.reg.update();
      } catch (eU) {}
      try {
        if (st.reg && st.reg.waiting) st.reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      } catch (eW) {}
    })();
    try { work.then(function () { setTimeout(finish, 220); }, function () { setTimeout(finish, 60); }); } catch (e2) {}
    setTimeout(finish, 2600);   /* 어떤 경우에도 2.6초 안에는 새로 연다 */
  }

  /* ── 감지 ① 버전 파일(rk-ver.txt) 비교 ── */
  function check() {
    try { st.checks++; } catch (e0) {}
    st.lastCheck = Date.now();
    if (st.why === 'sw') return;   /* 이미 새 워커 대기 중이면 그대로 보임 */
    if (!W.fetch) return;
    var url = 'rk-ver.txt?ts=' + Date.now();
    try {
      W.fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
        if (!r || !r.ok) return null;
        return r.text();
      }).then(function (t) {
        if (t == null) return;
        var v = String(t).trim();
        try { st.checksRemote = v; } catch (e1) {}
        if (v && v !== APP_VER) show('file', v);
        else if (st.why === 'file') hide();
      }).catch(function () {});
    } catch (e2) {}
  }

  /* ── 감지 ② 서비스 워커(sw.js) 새 워커 대기 ── */
  function watchReg(reg) {
    if (!reg || !reg.addEventListener) return;
    st.reg = reg;
    var hadCtl = !!navigator.serviceWorker.controller;   /* 첫 설치(컨트롤 없음)는 새 버전이 아니다 */
    var kick = function () {
      try {
        /* 이 갱신이 시작되는 '지금' 이미 이전 워커가 화면을 잡고 있었는지 — 있으면 새 버전, 없으면 첫 설치 */
        hadCtl = !!navigator.serviceWorker.controller;
        if (reg.waiting && hadCtl) show('sw', 'sw-new');
        if (reg.installing) {
          var w = reg.installing;
          var onState = function () {
            try {
              if ((w.state === 'installed' || w.state === 'activated') && hadCtl) show('sw', 'sw-new');
            } catch (e0) {}
          };
          w.addEventListener('statechange', onState);
          onState();
        }
      } catch (e) {}
    };
    try { reg.addEventListener('updatefound', kick); } catch (e1) {}
    kick();
    try {
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        /* 첫 설치(컨트롤 없음 → 생김)는 here(hadCtl=false)라 배지를 띄우지 않는다. hadCtl 은 바꾸지 않는다 */
        try { if (hadCtl) show('sw', 'sw-new'); } catch (e) {}
      });
    } catch (e2) {}
  }

  function afterLoad() {
    /* ① 영상 지연 로드 — 화면이 다 뜬 뒤 유휴 시간에 */
    whenIdle(function () { loadRekkiVideos(); });
    /* ② 버전 감시 시작 (첫 화면 로딩에는 영향 0 — load 뒤에 시작) */
    setTimeout(function () {
      try {
        if (!('serviceWorker' in navigator)) { check(); return; }
        navigator.serviceWorker.getRegistration().then(function (reg) {
          if (reg) { watchReg(reg); try { reg.update(); } catch (eU0) {} }
          else {
            navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (r2) {
              watchReg(r2);
            }).catch(function () {});
          }
        }).catch(function () { check(); });
      } catch (e) { check(); }
      check();
      try {
        setInterval(check, 60000);                       /* 1분마다 버전 파일 확인(작은 글자 1줄) */
        setInterval(function () { try { if (st.reg && st.reg.update) st.reg.update(); } catch (e) {} }, 300000);
        var wake = function () { try { if (D.visibilityState === 'visible') check(); } catch (e) {} };
        D.addEventListener('visibilitychange', wake);
        W.addEventListener('focus', wake);
        W.addEventListener('online', function () { try { if (st.reg && st.reg.update) st.reg.update(); } catch (e) {} check(); });
        W.addEventListener('pageshow', wake);
        W.addEventListener('resize', place);
        W.addEventListener('orientationchange', place);
        setInterval(place, 900);                        /* 떠 있는 동안 알림창 자리 따라가기 */
      } catch (e4) {}
    }, 600);
  }

  if (D.readyState === 'complete') setTimeout(afterLoad, 0);
  else W.addEventListener('load', function () { setTimeout(afterLoad, 0); });

  /* 검증·모의 감지용 (화면에서 부를 수 있게) */
  W.rkNewVer = {
    version: APP_VER,
    check: check,
    show: show,
    hide: hide,
    apply: applyUpdate,
    videos: loadRekkiVideos,
    state: function () { return { version: APP_VER, detected: st.detected, why: st.why, busy: st.busy, checks: st.checks, checksRemote: st.checksRemote, lastCheck: st.lastCheck }; }
  };
})();
