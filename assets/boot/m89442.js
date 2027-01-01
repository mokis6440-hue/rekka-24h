/* m89442 — index.html L89442 에서 분리 (v621) */
(function () {
  'use strict';
  var SLOW_MS = 2800;
  var COOLDOWN = 60000;
  var LABEL = { boot: '첫 화면 부팅', chat: '레키 응답', photo: '카메라 사진 판독', doc: '계산서·구난동의서 이미지 생성', cctv: 'CCTV 로딩' };
  var startAt = {};
  var sentAt = {};
  var bannerTid = 0;

  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  /* ── ① [PERF_SLOW] 로그 ────────────────────────────────────────────── */
  function perfLog(key, ms) {
    try {
      var t = Date.now();
      if (sentAt[key] && (t - sentAt[key]) < COOLDOWN) return false;
      sentAt[key] = t;
      var url = '';
      try { url = (typeof RK_LEARN_URL === 'string') ? RK_LEARN_URL : ''; } catch (e0) {}
      if (!url) { try { url = (window.RK_LEARN_URL || '') + ''; } catch (e1) {} }
      if (!url) { try { url = RK_AI_URL + '/api/learn/log'; } catch (e2) {} }
      if (!url) return false;
      var raw = '[PERF_SLOW] ' + key + ' ' + Math.round(ms) + 'ms' + (LABEL[key] ? ' — ' + LABEL[key] : '')
        + ' | ' + (navigator.userAgent || '').slice(0, 120) + ' | net ' + ((navigator.connection && navigator.connection.effectiveType) || '-');
      fetch(url, {
        method: 'POST', mode: 'cors', keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ver: 'v81', events: [{ ts: t, kind: 'feedback', raw: raw, v: 'v588b' }] })
      })['catch'](function () {});
      return true;
    } catch (e) { return false; }
  }

  /* ── ② 안내 배너 ──────────────────────────────────────────────────── */
  function bannerOn() {
    try {
      var el = document.getElementById('rk-slow-tip');
      if (!el) {
        el = document.createElement('div');
        el.id = 'rk-slow-tip';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        el.onclick = function () { bannerOff(); };
        document.body.appendChild(el);
      }
      el.innerHTML = '<b>잠시만요!</b> 데이터를 안전하게 불러오고 있어요.'
        + '<i>급하시면 <em>1599-4984</em> 바로 전화도 가능해요.</i>';
      el.classList.add('on');
    } catch (e) {}
  }
  function bannerOff() {
    try {
      clearTimeout(bannerTid);
      var el = document.getElementById('rk-slow-tip');
      if (el) el.classList.remove('on');
    } catch (e) {}
  }
  function bannerAuto(ms) {
    try { clearTimeout(bannerTid); bannerTid = setTimeout(bannerOff, ms || 2600); } catch (e) {}
  }

  /* ── ③ 레키 자막으로 먼저 말 걸기(음성 대화방이 열려 있을 때만) ──────── */
  function rekkiLine() {
    try {
      var vs = document.getElementById('rk-vs');
      var open = !!(vs && !vs.hidden && (vs.className || '').indexOf('on') >= 0);
      if (!open) return false;
      if (window.rkVsSub) { window.rkVsSub('[wait] 잠시만요, 꼼꼼히 확인하고 있어요!'); return true; }
    } catch (e) {}
    return false;
  }

  /* ── 구간 계측 ────────────────────────────────────────────────────── */
  function slowStart(key) { try { startAt[key] = now(); } catch (e) {} }
  function slowDone(key, quiet) {
    try {
      if (!startAt[key]) return 0;
      var ms = now() - startAt[key];
      startAt[key] = 0;
      if (ms >= SLOW_MS) {
        bannerOff();
        perfLog(key, ms);
        if (!quiet) { bannerOn(); bannerAuto(3200); }
        rekkiLine();
      } else if (!quiet) {
        bannerOff();
      }
      return ms;
    } catch (e) { return 0; }
  }
  window.rkSlowStart = slowStart;
  window.rkSlowDone = slowDone;
  window.rkSlowLog = function (key, ms) { try { perfLog(key, ms); } catch (e) {} return true; };

  /* ── 동기 함수(이미지 생성 등) 감싸기 ──────────────────────────────── */
  function wrapSync(name, key) {
    try {
      var f = window[name];
      if (typeof f !== 'function' || f.__rkSlowW) return;
      var w = function () {
        var t0 = now();
        var tid = setTimeout(function () { bannerOn(); rekkiLine(); }, SLOW_MS);
        try { return f.apply(this, arguments); }
        finally {
          try { clearTimeout(tid); } catch (e0) {}
          var ms = now() - t0;
          if (ms >= SLOW_MS) { perfLog(key, ms); bannerAuto(2200); }
          else { try { if (!startAt[key]) bannerOff(); } catch (e1) {} }
        }
      };
      w.__rkSlowW = 1;
      w.__rkOrig = f;
      window[name] = w;
      try { if (typeof eval(name) !== 'undefined') { /* top-level function binding */ } } catch (e2) {}
    } catch (e) {}
  }

  /* ── 첫 화면 부팅 계측 ─────────────────────────────────────────────── */
  try {
    var nav = (window.performance && performance.timing && performance.timing.navigationStart) || 0;
    var bootMs = nav ? (Date.now() - nav) : 0;
    var bootCheck = function () {
      try {
        var m = bootMs || ((window.performance && performance.timing && performance.timing.navigationStart)
          ? (Date.now() - performance.timing.navigationStart) : 0);
        if (m >= SLOW_MS) { perfLog('boot', m); }
      } catch (e) {}
    };
    if (document.readyState === 'complete') setTimeout(bootCheck, 60);
    else window.addEventListener('load', function () { setTimeout(bootCheck, 60); }, { once: true });
  } catch (eBoot) {}

  /* ── ④ 레키 미니 말풍선 안내(세션당 1회) ───────────────────────────── */
  var TIPS = {
    calc: '예상 요금 확인 중이신가요? 헷갈리는 항목은 레키에게 바로 물어보세요!',
    consent: '내용 확인 후 아래에 서명해 주시면 바로 저장·전송됩니다!',
    cctv: '보고 싶은 도로명이나 IC를 말로 하셔도 바로 찾아 드려요!'
  };
  var tipTid = 0;
  var tipShown = {};
  function tipSeen(k) {
    try { return sessionStorage.getItem('rk-tip-' + k) === '1'; } catch (e) { return !!tipShown[k]; }
  }
  function tipMark(k) {
    tipShown[k] = 1;
    try { sessionStorage.setItem('rk-tip-' + k, '1'); } catch (e) {}
  }
  function tipHide() {
    try {
      clearTimeout(tipTid); tipTid = 0; activeKey = '';
      var el = document.getElementById('rk-idle-tip');
      if (el) el.classList.remove('on');
    } catch (e) {}
  }
  function tipShow(k) {
    try {
      if (!TIPS[k]) return;
      tipMark(k);
      var el = document.getElementById('rk-idle-tip');
      if (!el) {
        el = document.createElement('div');
        el.id = 'rk-idle-tip';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        document.body.appendChild(el);
      }
      el.innerHTML = '<img src="assets/rekki-mascot/rekki_hair_official.webp?v=600" alt="" aria-hidden="true">'
        + '<span>' + TIPS[k] + '</span>'
        + '<button type="button" aria-label="안내 닫기"></button>';
      var btn = el.querySelector('button');
      if (btn) btn.onclick = function (ev) { try { ev.stopPropagation(); } catch (e0) {} tipHide(); };
      el.onclick = function (ev) {
        try { ev.stopPropagation(); } catch (e1) {}
        tipHide();
        try { if (typeof window.rkModePanelOpen === 'function') window.rkModePanelOpen('tip'); } catch (e2) {}
      };
      el.classList.add('on');
      try { if (window.rkPlaceIdleTip) window.rkPlaceIdleTip(el); } catch (ePl) {}
      tipTid = setTimeout(tipHide, 12000);   /* 12초 뒤에는 저절로 사라진다 */
    } catch (e) {}
  }
  /* 시트를 열면 5.5초 조용할 때 한 번 — 터치/스크롤/입력이 있으면 다시 센다 */
  var activeKey = '';
  var evsBound = false;
  function tipRestart() {
    try { clearTimeout(tipTid); } catch (e0) {}
    if (!activeKey) return;
    tipTid = setTimeout(function () { var k = activeKey; activeKey = ''; tipShow(k); }, 5500);
  }
  function tipBindOnce() {
    if (evsBound) return;
    evsBound = true;
    var evs = ['touchstart', 'mousedown', 'keydown', 'scroll', 'input', 'wheel'];
    var ons = function () {
      if (!activeKey) return;
      var el = document.getElementById('rk-idle-tip');
      if (el && el.classList.contains('on')) { tipHide(); return; }
      tipRestart();
    };
    for (var i = 0; i < evs.length; i++) document.addEventListener(evs[i], ons, { passive: true });
  }
  window.rkIdleTip = function (k) {
    try {
      tipHide();
      if (!TIPS[k] || tipSeen(k)) return false;
      tipBindOnce();
      activeKey = k;
      tipRestart();
      return true;
    } catch (e) { return false; }
  };
  window.rkIdleTipHide = tipHide;

  /* ── 감쌀 동기 함수들(계산서 · 구난동의서 이미지) ──────────────────── */
  ['consentPngOpen', 'renderConsentPng', 'saveCalcPng', 'shareCalcPng',
   'shareCalcTablePng', 'calcPngCanvas'].forEach(function (n) { wrapSync(n, 'doc'); });

  /* ── 스타일 ──────────────────────────────────────────────────────── */
  try {
    var st = document.createElement('style');
    st.id = 'rk-v588b-style';
    st.textContent = [
      '#rk-slow-tip{position:fixed;left:50%;bottom:18px;transform:translate(-50%,26px);z-index:2147483000;',
      'max-width:min(92vw,420px);padding:11px 15px;border-radius:15px;background:rgba(12,22,43,.94);',
      'color:#eaf2ff;font:600 13px/1.45 system-ui,-apple-system,"Malgun Gothic",sans-serif;',
      'box-shadow:0 10px 30px rgba(0,0,0,.34),0 0 0 1px rgba(120,170,255,.28);',
      'opacity:0;pointer-events:none;transition:opacity .22s ease,transform .28s cubic-bezier(.2,.9,.25,1);text-align:center}',
      '#rk-slow-tip.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}',
      '#rk-slow-tip b{color:#8ec5ff;margin-right:4px}',
      '#rk-slow-tip i{display:block;font-style:normal;font-weight:500;color:#b9cbe6;font-size:12px;margin-top:3px}',
      '#rk-slow-tip em{font-style:normal;color:#ffd48a;font-weight:800}',
      '#rk-idle-tip{position:fixed;right:12px;bottom:86px;z-index:2147482999;display:flex;align-items:flex-start;gap:9px;',
      'max-width:min(78vw,300px);padding:10px 30px 10px 11px;border-radius:16px;background:linear-gradient(180deg,#f7fbff,#e9f2ff);',
      'color:#0d2338;font:600 12.5px/1.5 system-ui,-apple-system,"Malgun Gothic",sans-serif;',
      'box-shadow:0 12px 30px rgba(9,25,50,.26),0 0 0 1px rgba(37,99,235,.18);',
      'opacity:0;transform:translateY(12px) scale(.97);pointer-events:none;',
      'transition:opacity .26s ease,transform .3s cubic-bezier(.2,.9,.25,1)}',
      '#rk-idle-tip.on{opacity:1;transform:none;pointer-events:auto}',
      '#rk-idle-tip img{width:38px;height:38px;flex:0 0 38px;border-radius:50%;object-fit:contain;',
      'background:#0c162b;box-shadow:0 2px 8px rgba(37,99,235,.3)}',
      '#rk-idle-tip span{flex:1 1 auto;padding-top:2px}',
      '#rk-idle-tip button{position:absolute;top:6px;right:7px;width:18px;height:18px;padding:0;border:0;',
      'background:transparent;color:#6b7f96;font:700 14px/1 system-ui;cursor:pointer}',
      '#rk-idle-tip button::before{content:"\\00d7"}',
      '@media (prefers-reduced-motion:reduce){#rk-slow-tip,#rk-idle-tip{transition:none}}'
    ].join('');
    document.head.appendChild(st);
  } catch (eSt) {}

  /* ── 다른 화면으로 넘어가면 말풍선은 바로 정리 ────────────────────── */
  try {
    document.addEventListener('click', function (ev) {
      var el = document.getElementById('rk-idle-tip');
      if (!el || !el.classList.contains('on')) return;
      if (el.contains(ev.target)) return;
      tipHide();
    }, true);
  } catch (eC) {}
})();