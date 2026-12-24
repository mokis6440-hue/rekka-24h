/*! rk-appearance-v818.js — 앱 전역 외관(색·투명도·크기·모양) 음성 도구 (v818 · 2026-12-23)
   사장님 지시:
     · "모든 메뉴 탭·제목·소분류·버튼 하나하나까지 다, 글자가 투명으로 해 줘" → --rk-text-alpha
     · "이 버튼 노란색으로 / 제목 노란색으로 / 표 머리글 파란색으로" → 대상별 색
     · "CCTV 반투명으로 / 영상 투명하게 / 투명도 40%" → 영상 레이어 --rk-video-alpha
     · "원래대로" → 전부 복귀
     · 관리자(4984 관리자 인증)에게만 저장·적용 · 고객 화면으로 새어 나가지 않음
     · 기기(localStorage, IP 아님)에 저장 → 다시 열어도 유지
   구조: 대상(TARGETS) × 속성(color / opacity / size / shape) → CSS 규칙 + 전역 CSS 변수
        새 화면·새 요소도 셀렉터로 자동 적용(뮤테이션 감시). */
(function () {
  'use strict';
  if (window.RkAppearance) return;

  var VERSION = 'v818';
  var KEY = 'rk_appearance_v818';

  /* ── 대상 셀렉터 — 앱의 모든 화면(탭·버튼·제목·소분류·표·카드·CCTV·영상·지도·시트)을 미리 다 덮는다 ── */
  var TARGETS = {
    button: { label: '버튼', paint: 'bg', sel: 'button, [role="button"], .cctv-tool, .cctv-tab, .rkc-rb-n, .rkc-pg-b, .rkl796-sync, .rkl796-vid, .rkl796-add, .rkk-fx-btn, .rkc-pg-dot, .rkl796-add2, .rkl796-vid2' },
    title:  { label: '제목', paint: 'fg', sel: 'h1, h2, h3, h4, h5, h6, .rg-title, .tr-pf-tt, .rkc-rt-nm, .rkc-rt-big, .rkl796-song, #cctv-now-name, #cctv-now-name2, .rkk-say, .rkkb-tx b, .ds-title, .ds-ph-l b, .ds-ph-l i, .ds-ph-r em, .rkk-echo-top b, [class*="-title"], [class*="-ttl"]' },
    tab:    { label: '탭', paint: 'bg', sel: '[role="tab"], .cctv-tab, #rkk-lyr-btn, #rkk-vid-btn, .rkl796-vid, .rkl796-add, .rkc-pg-b, .rkc-pg-dot, .tr-tab, .rkk-tab, .rk-chip, .tr-chip' },
    thead:  { label: '표 머리글', paint: 'bg', sel: 'thead th, th, .ds-thead, .ds-th, [class*="thead"] th, [class*="table"] th, table tr:first-child td' },
    table:  { label: '표', paint: 'bg', sel: 'table, .ds-table, .ds-row, .ds-cell, [class*="table"]' },
    card:   { label: '카드', paint: 'bg', sel: '.tr-pf-card, .rg-card, .tr-tile, .tr-mm-tile, .rk-card, [class*="card"]' },
    sub:    { label: '소분류', paint: 'fg', sel: '.rg-sub, .tr-pf-sub, small, .rkk-echo-top span, .rkl796-none span, .rkc-rb-t, .rkc-rb-s, [class*="sub"]' },
    text:   { label: '글자', paint: 'fg', sel: 'p, span, b, strong, em, label, li, td, th, .tr-bub, .rkc-rt-st, .rkc-rt-road' },
    cctv:   { label: 'CCTV', paint: 'bg', sel: '#cctv-stage, #cctv-stage2, #cctv-room .rkc-rt, #cctv-room, .cctv-stage' },
    video:  { label: '영상', paint: 'opacity', sel: '#cctv-still, #cctv-video, #cctv-video2, #cctv-room .rkc-rt-v, #cctv-room .rkc-rt-img, #ytFrame, #ytFrame2, #rkyo-frame iframe' },
    map:    { label: '지도', paint: 'bg', sel: '.cctv-map, #routeMap, .rk-map, .rk-mapbox, [class*="map"]' },
    sheet:  { label: '시트', paint: 'bg', sel: '.reg-sheet, .rg-card, .rkk-lyr796, [class*="sheet"]' },
    all:    { label: '전체', paint: 'bg', sel: 'body *' }
  };

  /* ── 색 이름 표 (지원 색 다수) ── */
  var COLORS = {
    yellow: { label: '노란색', bg: '#facc15', fg: '#111827' },
    red:    { label: '빨간색', bg: '#ef4444', fg: '#ffffff' },
    blue:   { label: '파란색', bg: '#2563eb', fg: '#ffffff' },
    green:  { label: '초록색', bg: '#16a34a', fg: '#ffffff' },
    black:  { label: '검정색', bg: '#111827', fg: '#ffffff' },
    white:  { label: '흰색',   bg: '#ffffff', fg: '#111827' },
    gray:   { label: '회색',   bg: '#6b7280', fg: '#ffffff' },
    orange: { label: '주황색', bg: '#f97316', fg: '#111827' },
    purple: { label: '보라색', bg: '#7c3aed', fg: '#ffffff' },
    sky:    { label: '하늘색', bg: '#38bdf8', fg: '#0b2540' },
    pink:   { label: '분홍색', bg: '#ec4899', fg: '#ffffff' },
    navy:   { label: '남색',   bg: '#0b2540', fg: '#ffffff' }
  };
  var COLOR_WORDS = [
    ['yellow', /노란색|노란|노랗게|노랗|노랑|yellow/i],
    ['red', /빨간색|빨간|빨강|빨갛게|빨갛|레드|red/i],
    ['blue', /파란색|파란|파랑|파랗게|파랗|블루|blue/i],
    ['green', /초록색|초록|그린|green/i],
    ['black', /검정색|검정|검은|까맣게|까맣|블랙|black/i],
    ['white', /흰색|흰\s|하얀|하얗게|화이트|white/i],
    ['gray', /회색|그레이|gray|grey/i],
    ['orange', /주황색|주황|오렌지|orange/i],
    ['purple', /보라색|보라|퍼플|purple/i],
    ['sky', /하늘색|하늘|스카이|sky/i],
    ['pink', /분홍색|분홍|핑크|pink/i],
    ['navy', /남색|네이비|navy/i]
  ];

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function stripWake(s) {
    return clean(s).replace(/^(?:레키야|레키|렉키야|렉키|레카야|레카|네티야|네티|내키야|내키|래키야|래키|백희야|백희)[,]?\s*/, '');
  }
  function cssEsc(s) { try { return (window.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/([^a-zA-Z0-9_-])/g, '\\$1'); } catch (e) { return String(s); } }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function round2(v) { return Math.round(Number(v) * 100) / 100; }

  /* ── 관리자 확인 — 4984 관리자 인증(잠금 해제) 기준 ── */
  function isAdmin() {
    try { if (window.__talk && typeof window.__talk.isOwnerAdmin === 'function' && window.__talk.isOwnerAdmin()) return true; } catch (e0) {}
    try { if (window.__talk && window.__talk.state && window.__talk.state.adminUnlocked) return true; } catch (e1) {}
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') return true; } catch (e2) {}
    try { var dt = localStorage.getItem('rk_admin_device_v1'); if (dt && String(dt).length >= 8) return true; } catch (e2b) {}
    return false;
  }
  var REMOTE_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/appearance';
  /* 원격 저장(관리자만) — 모든 사용자 화면이 시동 시 내려받아 같은 모양으로 적용 */
  function remotePush() {
    if (!isAdmin()) return;
    try {
      var body = JSON.stringify({ appearance: { textAlpha: D.textAlpha, videoAlpha: D.videoAlpha, bgTheme: D.bgTheme || '', rules: D.rules } });
      fetch(REMOTE_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': '4984' }, body: body })
        .then(function (r) { return r.json(); })
        .then(function (j) { try { window.__rkAppearanceRemote = { ok: !!(j && j.ok), at: Date.now(), push: true }; } catch (e0) {} })
        ['catch'](function (e) { try { window.__rkAppearanceRemote = { ok: false, error: String(e && e.message || e), at: Date.now(), push: true }; } catch (e1) {} });
    } catch (e2) {}
  }
  var _pulling = 0;
  function remotePull() {
    if (_pulling) return;
    _pulling = 1;
    try {
      fetch(REMOTE_URL, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        _pulling = 0;
        try { window.__rkAppearanceRemote = { ok: !!(j && j.ok), pulled: true, at: Date.now() }; } catch (e0) {}
        if (!j || !j.ok) return;
        var a = j.appearance;
        if (a && typeof a === 'object') {
          /* 원격 설정 우선 — 모든 사용자 화면에 같은 모양 적용 */
          D.textAlpha = clamp(Number(a.textAlpha == null ? 1 : a.textAlpha), 0.05, 1);
          D.videoAlpha = clamp(Number(a.videoAlpha == null ? 1 : a.videoAlpha), 0.05, 1);
          D.bgTheme = (typeof a.bgTheme === 'string' && BG_THEMES[a.bgTheme]) ? a.bgTheme : '';
          D.rules = Array.isArray(a.rules) ? a.rules.filter(function (x) { return x && x.selector && x.kind; }) : [];
          try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, textAlpha: D.textAlpha, videoAlpha: D.videoAlpha, rules: D.rules, bgTheme: D.bgTheme, remote: true, at: Date.now() })); } catch (eC) {}
          applyAll();
        } else if (a === null) {
          /* 원격 설정 없음 → 기본 */
          D.textAlpha = 1; D.videoAlpha = 1; D.bgTheme = ''; D.rules = [];
          applyAll();
        }
      })['catch'](function () { _pulling = 0; try { window.__rkAppearanceRemote = { ok: false, pulled: false, at: Date.now() }; } catch (e1) {} });
    } catch (e2) { _pulling = 0; }
  }

  var D = { textAlpha: 1, videoAlpha: 1, rules: [], bgTheme: '' };

  /* ── 배경 화면 테마(사장님 22:40) — 기본·밤하늘·검정·회색·파랑·그라데이션 + 앱에 이미 있는 사진 ── */
  var BG_THEMES = {
    night:    { label: '밤하늘', dark: true, css: 'radial-gradient(1.6px 1.6px at 12% 18%, #fff 50%, transparent 52%), radial-gradient(1.4px 1.4px at 32% 42%, #fff 50%, transparent 52%), radial-gradient(1.8px 1.8px at 58% 22%, #fff 50%, transparent 52%), radial-gradient(1.3px 1.3px at 78% 36%, #fff 50%, transparent 52%), radial-gradient(1.5px 1.5px at 88% 68%, #fff 50%, transparent 52%), radial-gradient(1.2px 1.2px at 45% 76%, #fff 50%, transparent 52%), linear-gradient(180deg, #020617 0%, #0b1226 48%, #1e293b 100%)' },
    black:    { label: '검정', dark: true, css: '#05070d' },
    gray:     { label: '회색', dark: true, css: 'linear-gradient(180deg, #374151 0%, #1f2937 100%)' },
    blue:     { label: '파랑', dark: true, css: 'linear-gradient(180deg, #0b3b7a 0%, #1d4ed8 100%)' },
    gradient: { label: '그라데이션', dark: true, css: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 45%, #7c3aed 100%)' },
    car:      { label: '자동차 사진', dark: true, css: 'linear-gradient(rgba(2,8,20,.55), rgba(2,8,20,.78)), url("assets/shorts/road.jpg") center / cover no-repeat' },
    crane:    { label: '크레인 사진', dark: true, css: 'linear-gradient(rgba(2,8,20,.55), rgba(2,8,20,.78)), url("assets/shorts/crane.jpg") center / cover no-repeat' },
    white:    { label: '흰색', dark: false, css: '#ffffff' },
    drops:    { label: '물방울', dark: true, anim: 'drops', css: 'radial-gradient(120% 90% at 20% 0%, rgba(56,189,248,.55) 0%, rgba(14,116,144,0) 55%), linear-gradient(180deg, #0b3b5e 0%, #0e7490 55%, #155e75 100%)' },
    stream:   { label: '맑은 시냇물', dark: true, anim: 'stream', css: 'radial-gradient(120% 90% at 78% 4%, rgba(186,230,253,.5) 0%, rgba(14,165,233,0) 55%), linear-gradient(180deg, #0c4a6e 0%, #0e7490 50%, #0891b2 100%)' },
    beach:    { label: '한여름 바닷가', dark: false, anim: 'beach', css: 'linear-gradient(180deg, #7dd3fc 0%, #bae6fd 34%, #38bdf8 44%, #0ea5e9 58%, #fde68a 61%, #fcd34d 100%)' },
    /* v818b — 계절 프리셋(실폰 #802 «겨울풍경화면» 요청): 가벼운 CSS 그라데이션 + 눈·꽃잎·단풍잎 떨어짐 */
    winter:   { label: '겨울 풍경', dark: true, anim: 'snow', css: 'radial-gradient(90% 60% at 50% 100%, rgba(240,249,255,.55) 0%, rgba(240,249,255,0) 60%), linear-gradient(180deg, #0b1e3a 0%, #1d3b63 40%, #5b7fa6 74%, #dbeafe 100%)' },
    spring:   { label: '봄 꽃길', dark: false, anim: 'petal', css: 'linear-gradient(180deg, #fde2ef 0%, #fbcfe8 30%, #f9a8d4 52%, #bbf7d0 74%, #86efac 100%)' },
    autumn:   { label: '가을 단풍', dark: true, anim: 'leaf', css: 'linear-gradient(180deg, #7c2d12 0%, #c2410c 36%, #f59e0b 68%, #fde68a 100%)' },
    forest:   { label: '숲', dark: true, anim: 'stream', css: 'radial-gradient(120% 80% at 70% 0%, rgba(190,242,100,.35) 0%, rgba(22,163,74,0) 55%), linear-gradient(180deg, #0f3d2e 0%, #166534 48%, #15803d 100%)' }
  };
  var S = { lastEl: null, lastSel: '', timer: 0, fsTimer: 0, colTimer: 0, ready: 0 };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var j = JSON.parse(raw);
      if (!j || typeof j !== 'object') return;
      D.textAlpha = clamp(Number(j.textAlpha == null ? 1 : j.textAlpha), 0.05, 1);
      D.videoAlpha = clamp(Number(j.videoAlpha == null ? 1 : j.videoAlpha), 0.05, 1);
      D.rules = Array.isArray(j.rules) ? j.rules.filter(function (r) { return r && r.selector && r.kind; }) : [];
      D.bgTheme = (typeof j.bgTheme === 'string' && BG_THEMES[j.bgTheme]) ? j.bgTheme : '';
    } catch (e) {}
  }
  function save() {
    if (!isAdmin()) return false;   /* 저장(원격 쓰기 포함)은 관리자 4984 인증에서만 */
    var ok = false;
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, textAlpha: D.textAlpha, videoAlpha: D.videoAlpha, rules: D.rules, bgTheme: D.bgTheme, at: Date.now() })); ok = true; } catch (e) {}
    remotePush();
    return ok;
  }

  /* ── CSS 규칙 생성 ── */
  function styleEl() {
    var st = document.getElementById('rk-appearance-style');
    if (!st) {
      st = document.createElement('style');
      st.id = 'rk-appearance-style';
      (document.head || document.documentElement).appendChild(st);
    }
    return st;
  }
  function buildCss() {
    var out = [];
    D.rules.forEach(function (r) {
      if (r.kind === 'color') {
        if (r.mode === 'fg') out.push(r.selector + '{color:' + r.fg + ' !important;}');
        else out.push(r.selector + '{background-color:' + r.bg + ' !important;background-image:none !important;color:' + r.fg + ' !important;border-color:' + r.bg + ' !important;}');
      } else if (r.kind === 'radius') {
        out.push(r.selector + '{border-radius:' + r.radius + ' !important;}');
      } else if (r.kind === 'opacity') {
        out.push(r.selector + '{opacity:' + r.alpha + ' !important;}');
      }
    });
    if (D.bgTheme && BG_THEMES[D.bgTheme]) {
      var bc = BG_THEMES[D.bgTheme].css;
      out.push('body.rk-bg-theme-on, body.rk-bg-theme-on .tr-root { background: ' + bc + ' !important; }');
      out.push('body.rk-bg-theme-on .sky::before { background: ' + bc + ' !important; }');
      out.push('body.rk-bg-theme-on .sky .cloud { opacity: 0 !important; }');
    }
    try { styleEl().textContent = out.join('\n'); } catch (e) {}
  }

  /* ── 색 규칙 — id 기반 !important 문서 스타일(#dsWrap #dsConsentPaper ...)도 이기도록 매칭 요소에 인라인 !important 적용 ── */
  function applyColors() {
    var old = [];
    try { old = document.querySelectorAll('[data-rk-colored]'); } catch (e0) { old = []; }
    for (var i = 0; i < old.length; i++) {
      try { var st = old[i].style;
        st.removeProperty('color'); st.removeProperty('background-color'); st.removeProperty('background-image'); st.removeProperty('border-color');
        old[i].removeAttribute('data-rk-colored');
      } catch (e1) {}
    }
    var rs = D.rules.filter(function (r) { return r.kind === 'color'; });
    rs.forEach(function (r) {
      var els = [];
      try { els = document.querySelectorAll(r.selector); } catch (e2) { els = []; }
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        try {
          if (el.closest && el.closest('svg, video, canvas')) continue;
          if (r.mode === 'fg') {
            el.style.setProperty('color', r.fg, 'important');
          } else {
            el.style.setProperty('background-color', r.bg, 'important');
            el.style.setProperty('background-image', 'none', 'important');
            el.style.setProperty('color', r.fg, 'important');
            el.style.setProperty('border-color', r.bg, 'important');
          }
          el.setAttribute('data-rk-colored', r.target || 'x');
        } catch (e3) {}
      }
    });
  }
  function scheduleColors() {
    if (S.colTimer) return;
    S.colTimer = setTimeout(function () { S.colTimer = 0; try { applyColors(); } catch (e0) {} }, 120);
  }

  /* ── 크기(글자 크기 배율) — 계산된 font-size 기준으로 인라인 적용 ── */
  function applySizes() {
    var old = document.querySelectorAll('[data-rk-fs-base]');
    for (var i = 0; i < old.length; i++) { try { old[i].style.removeProperty('font-size'); old[i].removeAttribute('data-rk-fs-base'); } catch (e0) {} }
    var rs = D.rules.filter(function (r) { return r.kind === 'size'; });
    if (!rs.length) return;
    rs.forEach(function (r) {
      var els = [];
      try { els = document.querySelectorAll(r.selector); } catch (e1) { els = []; }
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        try {
          if (el.closest && el.closest('svg, video, canvas')) continue;
          var base = parseFloat(getComputedStyle(el).fontSize) || 12;
          if (el.hasAttribute('data-rk-fs-base')) base = parseFloat(el.getAttribute('data-rk-fs-base')) || base;
          el.setAttribute('data-rk-fs-base', String(base));
          el.style.setProperty('font-size', (Math.round(base * r.factor * 10) / 10) + 'px', 'important');
        } catch (e2) {}
      }
    });
  }
  function scheduleSizes() {
    if (S.fsTimer) return;
    S.fsTimer = setTimeout(function () { S.fsTimer = 0; try { applySizes(); } catch (e0) {} }, 100);
  }

  function applyAll() {
    var root = document.documentElement;
    try {
      root.style.setProperty('--rk-text-alpha', String(D.textAlpha));
      root.style.setProperty('--rk-video-alpha', String(D.videoAlpha));
    } catch (e0) {}
    try { document.body.classList.toggle('rk-text-alpha-on', D.textAlpha < 0.999); } catch (e1) {}
    try { document.body.classList.toggle('rk-video-alpha-on', D.videoAlpha < 0.999); } catch (e2) {}
    var bgt = (D.bgTheme && BG_THEMES[D.bgTheme]) ? BG_THEMES[D.bgTheme] : null;
    try {
      document.body.classList.toggle('rk-bg-theme-on', !!bgt); document.body.classList.toggle('rk-bg-dark', !!(bgt && bgt.dark)); document.body.setAttribute('data-rk-bg', D.bgTheme || 'default');
      document.body.classList.remove('rk-bg-anim-drops', 'rk-bg-anim-stream', 'rk-bg-anim-beach', 'rk-bg-anim-snow', 'rk-bg-anim-petal', 'rk-bg-anim-leaf');
      if (bgt && bgt.anim) document.body.classList.add('rk-bg-anim-' + bgt.anim);
    } catch (e2b) {}
    buildCss();
    applyColors();
    applySizes();
    try { window.__rkAppearanceState = { admin: isAdmin(), textAlpha: D.textAlpha, videoAlpha: D.videoAlpha, rules: D.rules.length, bgTheme: D.bgTheme || '', at: Date.now() }; } catch (e3) {}
    S.ready = 1;
    return true;
  }

  /* ── 마지막으로 누른·포커스한 요소(«이 버튼» 대상) ── */
  function onHit(ev) {
    try {
      var t = ev && ev.target;
      if (!t || t.nodeType !== 1) return;
      var el = t.closest ? (t.closest('button, [role="button"], a, input, select, textarea, [tabindex], h1, h2, h3, h4, h5, h6, th, .rkc-rt, .cctv-tab, .rg-card, .tr-pf-card, .rkl796-vid, .rkl796-add') || t) : t;
      if (el === document.body || el === document.documentElement) return;
      S.lastEl = el;
      S.lastSel = cssPath(el);
      S.lastKind = classifyEl(el);
    } catch (e0) {}
  }
  function classifyEl(el) {
    if (!el || el.nodeType !== 1) return '';
    var tag = el.tagName.toLowerCase();
    if (tag === 'button' || tag === 'a' || /(^|\s)(btn|button|cctv-tool|cctv-tab|rkc-rb-n|rkc-pg-b|rkl796-sync|rkl796-vid|rkl796-add|rkk-fx-btn)(\s|$)/.test(el.className || '') || el.getAttribute('role') === 'button' || el.getAttribute('role') === 'tab') return 'button';
    if (/^h[1-6]$/.test(tag)) return 'title';
    if (tag === 'th') return 'thead';
    if (tag === 'td' || tag === 'tr' || tag === 'table') return 'table';
    return 'element';
  }
  function cssPath(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return '#' + cssEsc(el.id);
    var parts = [], cur = el, guard = 0;
    while (cur && cur.nodeType === 1 && cur !== document.body && guard++ < 8) {
      if (cur.id) { parts.unshift('#' + cssEsc(cur.id)); break; }
      var tag = cur.tagName.toLowerCase();
      var sel = tag;
      var cls = (typeof cur.className === 'string' ? cur.className.trim().split(/\s+/) : [])
        .filter(function (c) { return c && !/^(rk-act|is-on|on|focus|active|rk-hit|hover|selected|drag|is-live|rk816k-live)$/.test(c) && /^[A-Za-z_][\w-]*$/.test(c); }).slice(0, 2);
      if (cls.length) sel += '.' + cls.map(cssEsc).join('.');
      var par = cur.parentElement;
      if (par && par !== document.body) {
        var sibs = Array.prototype.slice.call(par.children).filter(function (x) { return x.tagName === cur.tagName; });
        if (sibs.length > 1) sel += ':nth-of-type(' + (sibs.indexOf(cur) + 1) + ')';
      }
      parts.unshift(sel);
      cur = par;
    }
    return parts.join(' > ');
  }

  /* ── 말귀 분석: 대상·속성·값 ── */
  function detectColor(s) {
    for (var i = 0; i < COLOR_WORDS.length; i++) if (COLOR_WORDS[i][1].test(s)) return COLOR_WORDS[i][0];
    return '';
  }
  function detectTarget(s, t) {
    /* «이 버튼·그 버튼·방금 누른» → 마지막으로 누른 요소 */
    if (/(이\s*버튼|이버튼|그\s*버튼|그버튼|이\s*제목|이\s*탭|이\s*카드|이\s*표|방금|눌렀던|누른\s*거|선택한|이거|이\s*요소|이\s*칸)/.test(s)) {
      if (S.lastEl && document.contains(S.lastEl)) return { key: 'last', el: S.lastEl };
      if (S.lastSel) return { key: 'last', selector: S.lastSel };
    }
    if (/(표\s*머리글|머리글|헤더|thead|컬럼|칼럼)/.test(s)) return { key: 'thead' };
    if (/(소분류|부제|서브|안내문|설명문)/.test(s)) return { key: 'sub' };
    if (/(버튼|단추)/.test(s)) return { key: 'button' };
    if (/(제목|타이틀|헤드라인)/.test(s)) return { key: 'title' };
    if (/(탭|메뉴|칩)/.test(s)) return { key: 'tab' };
    if (/(카드)/.test(s)) return { key: 'card' };
    if (/(cctv|씨씨티비|시씨티비|타일)/i.test(s)) return { key: 'cctv' };
    if (/(영상|비디오|유튜브|플레이어)/.test(s)) return { key: 'video' };
    if (/(지도|맵\b)/.test(s)) return { key: 'map' };
    if (/(시트|패널|창\b|판\b)/.test(s)) return { key: 'sheet' };
    if (/(표|테이블|셀|행|열)/.test(s)) return { key: 'table' };
    if (/(글자|글씨|문구|텍스트|폰트)/.test(s)) return { key: 'text' };
    if (/(전체|모두|전부|다\b)/.test(s)) return { key: 'all' };
    return null;
  }
  function selectorOf(tg) {
    if (!tg) return null;
    if (tg.key === 'last') {
      if (tg.el) return { sel: cssPath(tg.el), kind: classifyEl(tg.el) || 'button', target: 'last', el: tg.el };
      if (tg.selector) return { sel: tg.selector, kind: /(btn|button|tab|rkc-rb-n|rkc-pg-b|rkl796|rkk-fx)/.test(tg.selector) ? 'button' : 'element', target: 'last' };
      return null;
    }
    var T = TARGETS[tg.key]; if (!T) return null;
    return { sel: T.sel, kind: T.paint, target: tg.key };
  }

  function upsertRule(rule) {
    D.rules = D.rules.filter(function (r) { return !(r.kind === rule.kind && r.selector === rule.selector); });
    D.rules.push(rule);
    if (D.rules.length > 80) D.rules = D.rules.slice(D.rules.length - 80);
  }

  /* ── 명령 적용 ── */
  function setTextAlpha(a, targetKey) {
    a = clamp(Number(a), 0.05, 1);
    D.textAlpha = round2(a);
    if (targetKey === 'cctv' || targetKey === 'video') { /* handled by video */ }
    applyAll(); save();
    return { ok: true, textAlpha: D.textAlpha };
  }
  function setVideoAlpha(a) {
    a = clamp(Number(a), 0.05, 1);
    D.videoAlpha = round2(a);
    applyAll(); save();
    return { ok: true, videoAlpha: D.videoAlpha };
  }
  function setColor(targetKey, colorKey, opts) {
    opts = opts || {};
    var c = COLORS[colorKey]; if (!c) return null;
    var info = selectorOf({ key: targetKey, el: opts.el, selector: opts.selector }) || selectorOf(detectTarget(opts.raw || '', ''));
    if (!info) return null;
    var mode = opts.mode || (info.kind === 'fg' ? 'fg' : (info.kind === 'bg' ? 'bg' : 'bg'));
    if (mode === 'fg') upsertRule({ kind: 'color', selector: info.sel, target: info.target, mode: 'fg', fg: c.bg, label: c.label });
    else upsertRule({ kind: 'color', selector: info.sel, target: info.target, mode: 'bg', bg: c.bg, fg: c.fg, label: c.label });
    applyAll(); save();
    return { ok: true, target: info.target, color: colorKey, label: c.label, selector: info.sel, mode: mode };
  }
  function setRadius(targetKey, radius, opts) {
    opts = opts || {};
    var info = selectorOf({ key: targetKey, el: opts.el, selector: opts.selector });
    if (!info) return null;
    upsertRule({ kind: 'radius', selector: info.sel, target: info.target, radius: radius });
    applyAll(); save();
    return { ok: true, target: info.target, radius: radius, selector: info.sel };
  }
  function setSize(targetKey, factor, opts) {
    opts = opts || {};
    var info = selectorOf({ key: targetKey, el: opts.el, selector: opts.selector });
    if (!info) return null;
    factor = clamp(Number(factor), 0.5, 2.2);
    upsertRule({ kind: 'size', selector: info.sel, target: info.target, factor: round2(factor) });
    applyAll(); save();
    return { ok: true, target: info.target, factor: factor, selector: info.sel };
  }
  function setPanelAlpha(targetKey, alpha, opts) {
    opts = opts || {};
    var info = selectorOf({ key: targetKey, el: opts.el, selector: opts.selector });
    if (!info) return null;
    alpha = clamp(Number(alpha), 0.05, 1);
    upsertRule({ kind: 'opacity', selector: info.sel, target: info.target, alpha: round2(alpha) });
    applyAll(); save();
    return { ok: true, target: info.target, alpha: alpha, selector: info.sel };
  }
  function setBgTheme(key) {
    if (!key || !BG_THEMES[key]) return null;
    D.bgTheme = key;
    applyAll(); save();
    return { ok: true, bgTheme: key, label: BG_THEMES[key].label };
  }
  function addBgTheme(key, def) {
    if (!key || !def) return null;
    BG_THEMES[key] = Object.assign({ label: key, dark: true, css: 'linear-gradient(180deg, #0b1220 0%, #1e293b 100%)' }, def, { custom: true });
    try { var ex = JSON.parse(localStorage.getItem('rk_bg_custom_v818') || '{}'); ex[key] = BG_THEMES[key]; localStorage.setItem('rk_bg_custom_v818', JSON.stringify(ex)); } catch (e0) {}
    setBgTheme(key);
    return BG_THEMES[key];
  }
  function loadCustomThemes() {
    try { var ex = JSON.parse(localStorage.getItem('rk_bg_custom_v818') || '{}'); for (var k in ex) if (ex[k] && ex[k].css) BG_THEMES[k] = ex[k]; } catch (e0) {}
  }
  loadCustomThemes();

  function reset() {
    D.textAlpha = 1; D.videoAlpha = 1; D.rules = []; D.bgTheme = '';
    applyAll();
    try { localStorage.removeItem(KEY); } catch (e) {}
    if (isAdmin()) {
      try {
        fetch(REMOTE_URL, { method: 'DELETE', headers: { 'X-Rekka-Key': '4984' } })
          .then(function (r) { return r.json(); })
          .then(function (j) { try { window.__rkAppearanceRemote = { ok: !!(j && j.ok), at: Date.now(), reset: true }; } catch (e0) {} })
          ['catch'](function () {});
      } catch (eR) {}
    }
    try { window.__rkAppearanceState = { admin: isAdmin(), textAlpha: 1, videoAlpha: 1, rules: 0, reset: true, at: Date.now() }; } catch (e1) {}
    return { ok: true };
  }

  /* ── 말 한 마디 → 실행 (RkVoiceTools 가 호출) ── */
  function parsePct(s) {
    var m = String(s).match(/(\d{1,3})\s*(?:%|퍼센트|프로)/);
    if (m) return parseInt(m[1], 10);
    var m2 = String(s).match(/투명도\s*(\d{1,3})/);
    if (m2) return parseInt(m2[1], 10);
    return null;
  }
  function currentRuleFactor(sel) {
    for (var i = D.rules.length - 1; i >= 0; i--) if (D.rules[i].kind === 'size' && D.rules[i].selector === sel) return D.rules[i].factor;
    return 1;
  }

  /* 돌려주는 값: { matched, reply, ... } — matched=false 이면 RkVoiceTools 가 다른 도구로 넘긴다 */
  function handle(text, opts) {
    opts = opts || {};
    var s = stripWake(text); if (!s) return { matched: false };
    var t = s.replace(/\s+/g, '');
    var lower = s.toLowerCase();
    /* v820 (#164265·#164292) — 전역 외관·화면·버튼 변경 가드는 문장에 «관리자»가 명시된 경우에만 동작.
       «유튜브 … 노래 틀어 그리고 음성버튼은 밑에 보이게 놔둬» 같은 일반 기능 요청을 절대 가로채지 않는다 */
    if (!/관리자/.test(s) || /(놔둬|놓아둬|그냥\s*둬|그대로\s*둬|유지해|건드리지\s*마)/.test(s)) return { matched: false };

    /* 0) "원래대로" — 외관 규칙이 있을 때만 가로챈다(확대·축소 원복 등 다른 도구는 양보)
       v818b — 실폰 «원래화면변경»·«원래화면»·«기본배경»·«배경 빼줘/지워» 도 같은 초기화로 인식 */
    var hasRules = D.rules.length > 0 || D.textAlpha < 0.999 || D.videoAlpha < 0.999 || !!(D.bgTheme && D.bgTheme !== '');
    if (/(원래대로|원복|되돌려|외관초기화|디자인초기화|리셋|원래화면변경|원래화면|원래\s*화면|원래대로\s*돌려|기본\s*배경|기본배경|배경\s*초기화|배경\s*(빼|지워|없애|꺼|끄)|원래\s*배경)/.test(s)) {
      if (/(배율|확대|축소|화면크기|크기조절)/.test(s)) return { matched: false };
      if (!hasRules && !/(외관|디자인|색|투명|글자|모양|크기|배경|화면)/.test(s)) return { matched: false };
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      reset();
      return { matched: true, reply: '외관 설정을 모두 원래대로 되돌렸어요. 배경·색·투명도·크기·모양이 기본으로 돌아왔어요.' };
    }

    var colorKey = detectColor(s);
    var pct = parsePct(s);
    var alphaVerb = /(투명|반투명|흐리|흐려|연하게|연해|진하게|보이게|선명|선명하게)/.test(s);
    var sizeVerb = /(크게|작게|커지게|작아지게|키워|키우|줄여|줄여줘|글씨크기|글자크기|폰트크기|키워줘)/.test(s);
    var shapeVerb = /(둥글게|동그랗게|동그랗|라운드|각지게|각지게|네모나게|네모나|뾰족하게|모양)/.test(s);
    var tg = detectTarget(s, t);

    /* 0-b) 배경 화면 테마 — "배경 화면 바꿔 줘 / 밤하늘로 / 자동차 사진으로 / 단색으로 / 그라데이션으로 / 어둡게" */
    var bgMention = /(배경|바탕|월페이퍼|wallpaper)/.test(s);
    var bgPick = '';
    if (/물방울|방울|이슬|물\s*방울/.test(s)) bgPick = 'drops';
    else if (/시냇물|시넷물|냇물|시내|계곡|맑은\s*물/.test(s)) bgPick = 'stream';
    else if (/바닷가|바다|해수욕장|해변|파도|해수욕/.test(s)) bgPick = 'beach';
    else if (/겨울|눈\s*오|눈\s*내|눈\s*풍경|설경|성탄|크리스마스|눈사람/.test(s)) bgPick = 'winter';
    else if (/벚꽃|봄\s*꽃|봄\s*풍경|꽃\s*길|봄\s*화면|봄으로|봄\s*배경|^봄$|\s봄(으로|로|\s)/.test(s)) bgPick = 'spring';
    else if (/가을|단풍|낙엽/.test(s)) bgPick = 'autumn';
    else if (/숲|나무\s*숲|산림|숲속/.test(s)) bgPick = 'forest';
    else if (/밤하늘|별밤|밤\s*하늘|우주|별\s*보이/.test(s)) bgPick = 'night';
    else if (/자동차\s*사진|자동차|차\s*사진|도로\s*사진|도로|차\s*그림/.test(s) && (bgMention || /사진|그림/.test(s))) bgPick = 'car';
    else if (/크레인\s*사진|렉카\s*사진|크레인|렉카/.test(s) && (bgMention || /사진|그림/.test(s))) bgPick = 'crane';
    else if (/그라데이션|그라디언트|무지개/.test(s)) bgPick = 'gradient';
    else if (/단색|검정|검은|블랙|깔끔|어둡게|어두운/.test(s) && (bgMention || /어둡게|단색/.test(s))) bgPick = /검정|검은|블랙/.test(s) ? 'black' : (/어둡게|어두운/.test(s) ? 'black' : 'black');
    else if (/회색|그레이/.test(s) && bgMention) bgPick = 'gray';
    else if (/파랑|파란|블루/.test(s) && bgMention) bgPick = 'blue';
    else if (/흰색|하얀|화이트/.test(s) && bgMention) bgPick = 'white';
    else if (bgMention && /(바꿔|바꾸|변경|다른\s*걸로|다른\s*것으로|돌려|설정)/.test(s)) bgPick = 'night';
    if (bgPick && BG_THEMES[bgPick] && (bgMention || /(밤하늘|그라데이션|단색|어둡게|물방울|시냇물|냇물|시내|계곡|바닷가|바다|해수욕장|해변|파도|자동차\s*사진|크레인\s*사진|렉카\s*사진|도로\s*사진|차\s*사진|겨울|눈\s*오|눈\s*내|설경|벚꽃|봄|가을|단풍|숲|풍경)/.test(s))) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      setBgTheme(bgPick);
      return { matched: true, reply: '배경 화면을 «' + BG_THEMES[bgPick].label + '»으로 바꿨어요.' + (BG_THEMES[bgPick].dark ? ' 어두운 배경이라 글자는 밝게 유지했어요.' : '') + ' 「원래대로」라고 하면 기본 하늘 배경으로 돌아가요.', bgTheme: bgPick };
    }

    /* 1) 영상·CCTV 투명도 (영상 레이어 --rk-video-alpha) */
    if (alphaVerb && /(cctv|씨씨티비|시씨티비|타일|영상|비디오|카메라|유튜브|플레이어|화면\s*자체|영상\s*패널)/i.test(s) && tg && /(cctv|video|영상|카메라|유튜브|화면|타일)/i.test(s)) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var va = 1;
      if (/(다시\s*보이게|선명하게|원래대로|원복)/.test(s)) va = 1;
      else if (pct != null) va = pct / 100;
      else if (/반투명/.test(s)) va = 0.5;
      else if (/투명하게|투명으로|투명해|투명으/.test(s)) va = 0.4;
      else if (/(연하게|연해|흐리게|흐려)/.test(s)) va = clamp(D.videoAlpha - 0.15, 0.1, 1);
      else if (/(진하게|선명)/.test(s)) va = clamp(D.videoAlpha + 0.15, 0.1, 1);
      setVideoAlpha(va);
      var pctTxt = Math.round(D.videoAlpha * 100);
      return { matched: true, reply: (D.videoAlpha >= 0.999 ? 'CCTV·영상 화면을 원래대로 또렷하게 되돌렸어요.' : 'CCTV·영상 화면을 ' + pctTxt + '% 투명도(반투명)로 바꿨어요. 「원래대로」라고 하면 되돌려요.'), videoAlpha: D.videoAlpha };
    }

    /* 2) 글자 투명도 (--rk-text-alpha) */
    if (alphaVerb && (/(글자|글씨|문구|텍스트|라벨|폰트)/.test(s) || pct != null || !tg)) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var a = D.textAlpha;
      if (/(다시\s*보이게|보이게|선명하게|원래대로|원복|진하게)/.test(s)) a = 1;
      else if (pct != null) a = pct / 100;
      else if (/반투명/.test(s)) a = 0.5;
      else if (/투명하게|투명으로|투명해/.test(s)) a = 0.35;
      else if (/(연하게|연해|흐리게|흐려)/.test(s)) a = clamp(D.textAlpha - 0.15, 0.1, 1);
      setTextAlpha(a);
      var at = Math.round(D.textAlpha * 100);
      return { matched: true, reply: (D.textAlpha >= 0.999 ? '글자를 다시 또렷하게 보이게 되돌렸어요.' : '앱의 모든 글자(탭·제목·소분류·버튼 글자)를 ' + at + '% 투명도로 바꿨어요. 버튼 배경·테두리와 아이콘·영상·지도는 그대로예요.'), textAlpha: D.textAlpha };
    }

    /* 3) 크기(글자 크기 배율) */
    if (sizeVerb && tg && !/(배율|확대|축소)\s*(?:해|줘)/.test(t) || (sizeVerb && /(글자|글씨|폰트|버튼|제목|탭|표|카드|소분류)/.test(s) && /(크게|작게|키워|줄여|키우)/.test(s))) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var info = selectorOf(tg);
      if (info) {
        var cur = currentRuleFactor(info.sel) || 1;
        var factor = cur;
        if (/(작게|작아지게|줄여|줄여줘)/.test(s)) factor = cur / 1.15;
        else factor = cur * 1.15;
        factor = clamp(round2(factor), 0.55, 2.0);
        setSize(tg.key, factor);
        return { matched: true, reply: (TARGETS[tg.key] ? TARGETS[tg.key].label : '선택한 요소') + ' 크기를 ' + Math.round(factor * 100) + '%로 바꿨어요.' + (factor > 1 ? ' (더 크게)' : ' (더 작게)'), factor: factor };
      }
    }

    /* 4) 모양(둥글게·각지게) */
    if (shapeVerb && tg) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var r = /(각지게|네모나게|네모나|뾰족하게)/.test(s) ? '4px' : (/둥글게|동그랗게|동그랗|원형|라운드/.test(s) ? '999px' : '12px');
      setRadius(tg.key, r);
      return { matched: true, reply: (TARGETS[tg.key] ? TARGETS[tg.key].label : '선택한 요소') + ' 모양을 ' + (/999px/.test(r) ? '둥글게' : '각지게') + ' 바꿨어요.', radius: r };
    }

    /* 5) 일반 투명도(패널·시트·표·카드 등 대상 자체 opacity) */
    if (alphaVerb && tg && /(반투명|투명|흐리게|연하게)/.test(s)) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var pa = pct != null ? pct / 100 : (/반투명/.test(s) ? 0.55 : 0.4);
      setPanelAlpha(tg.key, pa);
      return { matched: true, reply: (TARGETS[tg.key] ? TARGETS[tg.key].label : '선택한 요소') + '을 ' + Math.round(pa * 100) + '% 투명도로 바꿨어요.', alpha: pa };
    }

    /* 6) 색 바꾸기 */
    if (colorKey && tg) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var res = setColor(tg.key, colorKey, { el: tg.el });
      if (res) {
        var tl = (tg.key === 'last') ? (classifyEl(tg.el) === 'title' ? '제목' : '선택한 요소') : (TARGETS[tg.key] ? TARGETS[tg.key].label : '요소');
        return { matched: true, reply: tl + '을 ' + COLORS[colorKey].label + '으로 바꿨어요. 「원래대로」라고 하면 되돌려요.', color: colorKey, target: res.target, selector: res.selector };
      }
    }

    /* 「이 버튼 노랗게」처럼 색 단어 + 지시대어(대상 미검출) → 마지막 요소 */
    if (colorKey && /(이\s*버튼|이거|방금|눌렀던|선택한|이\s*요소)/.test(s) && S.lastEl && document.contains(S.lastEl)) {
      if (!isAdmin()) return { matched: true, reply: '관리자만 바꿀 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
      var res2 = setColor('last', colorKey, { el: S.lastEl });
      if (res2) return { matched: true, reply: '선택한 요소를 ' + COLORS[colorKey].label + '으로 바꿨어요. 「원래대로」라고 하면 되돌려요.', color: colorKey, target: 'last' };
    }
    return { matched: false };
  }

  /* ── 새 화면·새 요소도 자동으로 대상 ── */
  function observe() {
    try {
      if (window.MutationObserver && !S.observer) {
        S.observer = new MutationObserver(function () {
          if (S.timer) return;
          if (!D.rules.length) return;
          S.timer = setTimeout(function () {
            S.timer = 0;
            if (D.rules.some(function (r) { return r.kind === 'size' || r.kind === 'opacity' || r.kind === 'color' || r.kind === 'radius'; })) {
              try { applyColors(); } catch (e0) {}
              try { applySizes(); } catch (e1) {}
            }
          }, 140);
        });
        S.observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
      }
    } catch (e) {}
  }

  function boot() {
    load();
    try {
      document.addEventListener('pointerdown', onHit, true);
      document.addEventListener('click', onHit, true);
      document.addEventListener('focusin', onHit, true);
      document.addEventListener('keydown', onHit, true);
    } catch (e0) {}
    /* v818 (22:43 사장님 정정) — 원격 설정은 전국 모든 사용자 화면에 적용된다.
       시동 시 캐시(localStorage)를 먼저 입히고, 곧바로 원격 /api/appearance 를 내려받아 원격 우선으로 덮는다. */
    applyAll();
    remotePull();
    observe();
    /* 관리자가 나중에 잠금 해제(4984)하면 저장값을 바로 적용 */
    setInterval(function () {
      try {
        var adm = isAdmin();
        if (adm && !document.body.classList.contains('rk-app-admin-on')) {
          document.body.classList.add('rk-app-admin-on');
          applyAll();
        } else if (!adm && document.body.classList.contains('rk-app-admin-on')) {
          document.body.classList.remove('rk-app-admin-on');
        }
      } catch (e1) {}
    }, 1200);
    try { window.__rkAppearanceReady = 1; } catch (e2) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.RkAppearance = {
    version: VERSION,
    storageKey: KEY,
    isAdmin: isAdmin,
    remoteUrl: REMOTE_URL,
    remotePull: remotePull,
    remotePush: remotePush,
    handle: handle,
    command: function (text) { return handle(text, { raw: true }); },
    setTextAlpha: setTextAlpha,
    setVideoAlpha: setVideoAlpha,
    setBgTheme: setBgTheme,
    addBgTheme: addBgTheme,
    bgThemes: BG_THEMES,
    setColor: setColor,
    setSize: setSize,
    setRadius: setRadius,
    reset: reset,
    apply: applyAll,
    state: function () {
      return { admin: isAdmin(), textAlpha: D.textAlpha, videoAlpha: D.videoAlpha, bgTheme: D.bgTheme || '', rules: D.rules.slice(), lastSel: S.lastSel, lastTag: S.lastEl ? S.lastEl.tagName : '', lastText: S.lastEl ? (S.lastEl.innerText || '').slice(0, 40) : '' };
    },
    targets: TARGETS,
    colors: COLORS,
    colorOf: function (name) { var c = COLORS[name]; return c ? c.bg : ''; }
  };
})();
