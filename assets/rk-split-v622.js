/* ══════════════════════════════════════════════════════════════════════════
   v622 (사장님 확정 사양) — 2분할 · 3분할 · 4분할 통일 구조 + 4채널 1/2화면
     · 2분할  위 레키 / 아래 나(채팅·파형·[📷]·입력)
     · 3분할  위 문서·기능 / 아래 반반 좌 레키 | 우 나
     · 4분할  위 반반 좌 촬영 사진 | 우 분석 결과·해결 영상 / 아래 반반 레키 | 나
     · 4채널  위 1/2 에 채널 4개(2×2) / 아래 레키 | 나
     · 칸마다 [⛶] 확장, 다시 누르면 원래 분할로 복귀
   하는 일은 세 가지뿐이다.
     ① 통화 상자(.vs-talk)·시그니처 3버튼(#rk-vs-nav)·도크(.vs-dock)를 벽(#vs-wall) 안으로
        옮겨 한 그리드에 담는다 → 분할이 늘고 줄어도 레키·나 자리가 1px도 흔들리지 않는다.
     ② 지금 열려 있는 칸을 보고 분할 수를 저절로 정한다(#rk-vs[data-rklay]).
     ③ 사진을 찍으면 촬영 칸·분석 칸을 띄운다(4분할).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VS = null, WALL = null, TALK = null, NAV = null, DOCK = null, MAIN = null;
  var EX = { shot: null, vision: null, slot4: null, ret: null, exp: null };
  var S = { on: 0, mode: '', cell: '', tries: 0, poll: null, sig: '', lastTap: '', vidTtl: '',
    intent: 'one', shown: [], restore: [], lock: 0, tucked: {}, full: 0, splitSet: [] };
  var GUIDE = 'assets/guide-videos/';

  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[.!?,~"'“”‘’()\[\]]/g, '');
  }
  function TVviewPage() { try { var st = tvState(); return !!(st && st.view === 'page'); } catch (e) { return false; } }
  function tvState() { try { return window.rkTvState ? window.rkTvState() : null; } catch (e) { return null; } }
  function say(t) {
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + t); } catch (e) {}
    try { if (window.rkVsSpeak) window.rkVsSpeak(t); } catch (e2) {}
  }
  function isOpen() { return !!(VS && !VS.hidden); }

  var EXP_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9"/>'
    + '<path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15"/></svg>';
  var X_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" '
    + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ══ ① 지금 열려 있는 칸 ═════════════════════════════════════════════════ */
  function isExtra(el) { return !!(el && el.classList && el.classList.contains('rk-extra')); }
  function contentApps() {
    var out = [];
    if (!WALL) return out;
    var list = WALL.children;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
      if (el.getAttribute('data-app') === 'main') continue;
      if (isExtra(el)) continue;
      if (el.hidden) continue;
      out.push(el.getAttribute('data-app'));
    }
    return out;
  }
  function shotOn() { return !!(EX.shot && !EX.shot.hidden); }
  function visOn() { return !!(EX.vision && !EX.vision.hidden); }

  /* ══ ② 분할 수 정하기 ════════════════════════════════════════════════════ */
  function shownApps() {
    var out = [], c = contentApps();
    for (var i = 0; i < c.length; i++) if (S.shown.indexOf(c[i]) >= 0) out.push(c[i]);
    return out;
  }
  function compute() {
    var st = tvState() || {};
    if (st.solo) return 'solo';
    if (shotOn() && visOn()) return '4';
    if (shotOn()) return '3s';
    var sh = shownApps();
    var all = contentApps();
    if (S.intent === 'ch4') return (all.length ? 'ch4' : '2');
    if (all.length >= 3) return 'ch4';      /* 채널이 세 개 이상 떠 있으면 4채널 1/2화면 */
    if (sh.length >= 3) return 'ch4';
    if (sh.length === 2) return '3b';
    if (sh.length === 1) return '3';
    return '2';
  }
  /* 지금 분할에서 보여 줄 칸 — 나머지는 접어 둔다(레키·나 자리가 흔들리지 않게) */
  function keepApps(mode) {
    var st = tvState() || {};
    if (mode === 'solo') return st.solo ? [st.solo] : [];
    if (mode === 'ch4') return contentApps();
    if (mode === '3' || mode === '3b') return shownApps();
    return [];
  }
  function tuck(keep) {
    var c = contentApps(), vids = 0;
    for (var i = 0; i < c.length; i++) {
      var app = c[i], pane = WALL.querySelector('.vs-tv[data-app="' + app + '"]');
      if (!pane) continue;
      var hide = (keep.indexOf(app) < 0);
      pane.classList.toggle('rk-tuck', hide);
      if (!hide) continue;
      /* 접힌 칸의 소리·카메라를 남겨 두지 않는다 */
      try {
        var vs = pane.querySelectorAll('video');
        for (var k = 0; k < vs.length; k++) { try { if (!vs[k].paused) vs[k].pause(); } catch (e0) {} }
      } catch (e1) {}
      if (app === 'cam' && !S.tucked[app]) {
        S.tucked[app] = 1;
        try { S.lock++; window.rkTvClose('cam', true); } catch (e2) {} finally { S.lock--; }
      }
    }
    try {
      var others = WALL.querySelectorAll('.vs-tv.rk-tuck');
      for (var j = 0; j < others.length; j++) {
        var a = others[j].getAttribute('data-app');
        if (keep.indexOf(a) >= 0) others[j].classList.remove('rk-tuck');
        if (a === 'cam' && keep.indexOf('cam') >= 0) S.tucked['cam'] = 0;
      }
    } catch (e3) {}
    void vids;
  }

  function apply(force) {
    if (!S.on || !VS || !WALL) return;
    if (S.busy) {
      S.reentry = (S.reentry || 0) + 1;
      if (!S.reentStk) { try { S.reentStk = (new Error().stack || '').split('\n').slice(1, 7).join(' | '); } catch (eS) {} }
      return;
    }
    S.busy = 1;
    try { applyBody(force); } finally { S.busy = 0; }
  }
  function applyBody(force) {
    if (!S.on || !VS || !WALL) return;
    S.n = (S.n || 0) + 1;
    var m = compute();
    if (S.cell === 'main' || S.cell === 'talk' || S.cell === 'shot' || S.cell === 'vision') m = m; /* 칸 확장은 덮어쓴다 */
    var sig = m + '|' + S.cell + '|' + (S.full ? 1 : 0) + '|' + contentApps().join(',') + '|' + S.shown.join(',')
      + '|' + (EX.shot ? (EX.shot.hidden ? 0 : 1) : -1) + (EX.vision ? (EX.vision.hidden ? 0 : 1) : -1)
      + (EX.slot4 ? (EX.slot4.hidden ? 0 : 1) : -1);
    if (!force && sig === S.sig) { paintExp(); return; }
    S.sig = sig;
    S.mode = m;
    try { tuck(keepApps(m)); } catch (eT) {}
    try { place(m); } catch (eP) {}

    if (m === 'solo') VS.setAttribute('data-rklay', 'solo');
    else VS.setAttribute('data-rklay', m);
    if (S.cell) VS.setAttribute('data-rkcell', S.cell);
    else VS.removeAttribute('data-rkcell');

    /* 새 칸(촬영·분석·4채널 빈 칸)은 지금 분할에 맞춰 보이고 감춘다 */
    if (EX.shot) EX.shot.hidden = !(m === '4' || m === '3s');
    if (EX.vision) EX.vision.hidden = !(m === '4');
    if (EX.slot4) EX.slot4.hidden = !(m === 'ch4');
    if (EX.ret) EX.ret.hidden = !S.cell;

    paintExp();
    try { paintStage(); } catch (eSt) {}
    try { if (window.rkTvAf && m !== '2') window.rkTvAf('main', 260); } catch (e) {}
    /* 지도·카메라 칸은 크기가 바뀌면 다시 재어 준다 */
    setTimeout(function () {
      try { if (EX.vision && !EX.vision.hidden) fitVisionVideo(); } catch (e0) {}
    }, 180);
  }

  /* 칸을 템플릿의 자리에 못 박는다 — 앱이 매긴 자리와 상관없이 늘 같은 그림이 되게 */
  function place(mode) {
    if (!WALL) return;
    var st = tvState() || {};
    var c = contentApps();
    var areas = ['sa', 'sb', 'sc', 'sd'];
    if (mode !== 'solo') for (var i = 0; i < Math.min(c.length, 4); i++) {
      var pane = WALL.querySelector('.vs-tv[data-app="' + c[i] + '"]');
      if (!pane) continue;
      var at = (mode === 'ch4' || mode === '2') ? i : Math.max(0, S.shown.indexOf(c[i]));
      pane.style.gridArea = areas[Math.min(3, at)];
    }
    /* 4채널 — 채널이 네 개면 채널 고르기 칸은 자리를 비운다 */
    if (EX.slot4) EX.slot4.hidden = !(mode === 'ch4' && c.length < 4);
    /* 레키 칸은 어느 분할에서도 늘 서 있다(운전모드 5페이지처럼 1번 칸이 없는 페이지에서도) */
    var mp = $('vs-tv-main');
    if (mp) {
      if (mode === 'solo' && st.solo && st.solo !== 'main') mp.hidden = true;
      else mp.hidden = false;
    }
    /* 전체화면 — 나머지 칸은 오른쪽 아래 작은 창으로 계속 산다(사장님 시안 '나') */
    try {
      var soloApp = (mode === 'solo' && st.solo) ? st.solo : '';
      var PIPNAME = { main: '레키', cam: '카메라', map: '위치', doc: '요금·서류', cctv: 'CCTV', naver: '네이버',
        youtube: '유튜브', ads: '광고', meet: '관제', b2b: 'B2B', join: '입점', trans: '통역', admin: '관리자',
        bill: '청구', guide: '설명서', talk: '톡박사', traffic: '교통', wx: '기상', radio: '라디오' };
      var all = WALL.querySelectorAll('.vs-tv');
      var n = 0;
      var set = (S.splitSet && S.splitSet.length) ? S.splitSet : contentApps();
      for (var k = 0; k < all.length; k++) {
        var el = all[k], ap = el.getAttribute('data-app');
        var pip = !!(S.full && soloApp && ap !== soloApp && ap !== 'main' && !isExtra(el) && set.indexOf(ap) >= 0);
        el.classList.toggle('rk-pip', pip);
        if (pip) {
          n++;
          el.hidden = false;
          el.setAttribute('data-pip', String(Math.min(5, n)));
          el.setAttribute('data-pip-name', PIPNAME[ap] || ap);
        } else {
          el.removeAttribute('data-pip');
          el.removeAttribute('data-pip-name');
        }
      }
    } catch (ePip) {}
    /* 확장(solo)한 칸은 벽 전체를 쓴다 */
    if (mode === 'solo' && st.solo) {
      var sp = WALL.querySelector('.vs-tv[data-app="' + st.solo + '"]');
      if (sp) sp.style.gridArea = 'main';
    }
    var mainP = $('vs-tv-main');
    if (mainP && !(mode === 'solo' && st.solo && st.solo !== 'main')) mainP.style.gridArea = 'main';
    if (EX.shot) EX.shot.style.gridArea = 'p1';
    if (EX.vision) EX.vision.style.gridArea = 'p2';
    if (EX.slot4) EX.slot4.style.gridArea = 'sd';
    if (TALK) TALK.style.gridArea = 'talk';
    if (NAV) NAV.style.gridArea = 'nav';
    if (DOCK) DOCK.style.gridArea = 'dock';
  }

  function paintExp() {
    if (!WALL) return;
    var st = tvState() || {};
    var btns = WALL.querySelectorAll('.vs-tv-btn[data-rka="solo"], .vs-tv-btn[data-a="solo"]');
    for (var i = 0; i < btns.length; i++) {
      var pane = btns[i].closest ? btns[i].closest('.vs-tv') : null;
      var app = pane ? pane.getAttribute('data-app') : '';
      var on = (!!st.solo && st.solo === app) || (S.cell && app === 'main' && S.cell === 'main');
      btns[i].setAttribute('data-on', on ? '1' : '0');
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var tx = TALK ? TALK.querySelector('.rk-tx-exp') : null;
    if (tx) { tx.setAttribute('data-on', S.cell === 'talk' ? '1' : '0'); }
  }

  /* ══ ③ 칸 확장 · 복귀 ════════════════════════════════════════════════════ */
  function cellSolo(kind) {
    if (!kind) { cellBack(); return true; }
    S.cell = kind;
    if (S.full) { S.full = 0; try { VS.setAttribute('data-rkfull', '0'); } catch (eF0) {} }
    apply(true);
    try { if (window.setToast) window.setToast(kind === 'talk' ? '나 칸을 전체로 폈어요 — [분할로 복귀]를 누르면 제자리로 돌아갑니다.'
      : kind === 'main' ? '레키 칸을 전체로 폈어요 — [분할로 복귀]를 누르면 제자리로 돌아갑니다.'
      : '칸을 전체로 폈어요 — [분할로 복귀]를 누르면 제자리로 돌아갑니다.'); } catch (e) {}
    return true;
  }
  function cellBack() {
    if (!S.cell) return false;
    S.cell = ''; S.full = 0;
    try { VS.setAttribute('data-rkfull', '0'); } catch (eF) {}
    apply(true);
    try { if (window.setToast) window.setToast('원래 분할 화면으로 돌아왔습니다.'); } catch (e) {}
    return true;
  }
  function paneSolo(app) {
    if (!app) return false;
    var st = tvState() || {};
    /* 같은 칸을 다시 누르면 — 1채널 → 전체화면 → 원래 분할 순서로 오간다 */
    if (app === 'main') {
      if (S.cell === 'main') return (S.full) ? setFull(0) : setFull(1);
      S.full = 0; return cellSolo('main');
    }
    if (app === 'talk') {
      if (S.cell === 'talk') return (S.full) ? setFull(0) : setFull(1);
      S.full = 0; return cellSolo('talk');
    }
    if (app === 'shot' || app === 'vision') {
      if (S.cell === app) return (S.full) ? setFull(0) : setFull(1);
      S.full = 0; return cellSolo(app);
    }
    if (st.solo === app) {
      if (S.full) return setFull(0);
      return setFull(1);
    }
    S.cell = '';
    try { S.splitSet = contentApps().slice(0, 4); } catch (eSS) {}
    try { window.rkTvSolo(app); } catch (e2) { return false; }
    setFull(0);
    paintStage();
    return true;
  }
  /* 톡 탭 — 확장된 칸을 다시 탭하면 제자리(원래 분할)로, 작은 창을 탭하면 그 칸이 커진다 */
  function paneTap(app) {
    if (!app) return false;
    var st = tvState() || {};
    if (S.full) {
      if (st.solo === app) return setFull(0);          /* 큰 칸을 다시 탭 → 작게 복귀 */
      S.cell = ''; S.full = 1;
      try { window.rkTvSolo(app); } catch (e) {}      /* 작은 창을 탭 → 그 칸이 커진다 */
      setFull(1);
      return true;
    }
    if (st.solo === app) { try { window.rkTvUnSolo(); } catch (e2) {} return true; }
    if (S.cell === app) return cellBack();
    S.cell = ''; S.full = 0;
    if (app === 'main' || app === 'talk' || app === 'shot' || app === 'vision') return cellSolo(app);
    try { S.splitSet = contentApps().slice(0, 4); } catch (eSS2) {}
    try { window.rkTvSolo(app); } catch (e3) { return false; }
    return true;
  }
  window.rkSplitTap = paneTap;

  window.rkSplitSolo = paneSolo;
  window.rkSplitBack = function () { return cellBack(); };

  /* ══ ③-b 무슨 분할로 볼지 — 앱이 '이 칸을 펼쳐라' 한 칸(af)을 알아채 기록한다 ═══
     · 문서·기능(구난동의서·세금계산서·카메라 등)을 말이나 버튼으로 열면 그 칸 하나만 위에 크게(3분할)
     · [4채널]·페이지 넘김은 4채널 1/2화면
     · 그 칸을 [✕]로 닫으면 곧바로 2분할 */
  function oneIntent(app) {
    if (!S.on || S.lock) return;
    if (!app || app === 'main') return;
    S.intent = 'one';
    if (S.shown.indexOf(app) < 0) S.shown.push(app);
    while (S.shown.length > 3) S.shown.shift();
    try {
      var c = contentApps();
      for (var i = 0; i < c.length; i++) {
        if (c[i] !== app && S.restore.indexOf(c[i]) < 0) S.restore.push(c[i]);
      }
    } catch (e) {}
    S.sig = '';
    apply(true);
  }
  function ch4Intent() {
    if (!S.on || S.lock) return;
    S.intent = 'ch4';
    S.shown = [];
    S.sig = '';
    /* 지금 페이지에 이미 채널이 떠 있으면(운전모드 5페이지처럼) 그대로 둔다 —
       없다면 아까 접어 둔 채널을 다시 켜서 4채널을 채운다 */
    var back = (contentApps().length < 1) ? S.restore.slice(0) : [];
    S.restore = [];
    for (var i = 0; i < back.length; i++) {
      try { S.lock++; if (window.rkTvOpen) window.rkTvOpen(back[i]); } catch (e) {} finally { S.lock--; }
    }
    S.tucked = {};
    apply(true);
  }
  function dropShown(app) {
    var at = S.shown.indexOf(app);
    if (at >= 0) { S.shown.splice(at, 1); return true; }
    return false;
  }

  /* ══ ③-c 두 단계 확장 — 칸 확대(1채널) → [⛶ 전체화면](100%) → [축소] ═══════
     사장님 제보: 운전모드(5페이지) 4채널에서 칸을 [확대]해 1채널(2중모니터)로 키운 뒤
     한 번 더 화면 전체로 키울 길이 없었다. */
  function inStage() {
    var st = tvState() || {};
    return !!(st.solo || S.cell);
  }
  function setFull(v) {
    S.full = v ? 1 : 0;
    try { VS.setAttribute('data-rkfull', S.full ? '1' : '0'); } catch (e) {}
    try { S.sig = ''; apply(true); } catch (eA) {}
    paintStage();
    try { if (window.setToast) window.setToast(S.full ? '전체화면 — [⛶ 축소]를 누르면 1채널로 돌아갑니다.' : '1채널(2중모니터)로 돌아왔습니다. [← 분할로 복귀]를 누르면 원래 분할입니다.'); } catch (e2) {}
    return true;
  }
  function toggleFull() { return setFull(!S.full); }
  function stageExit() {
    setFull(0);
    if (S.cell) { cellBack(); return true; }
    try { if (window.rkTvUnSolo) window.rkTvUnSolo(); } catch (e) {}
    return true;
  }
  function paintStage() {
    if (!EX.bar) return;
    var on = inStage();
    EX.bar.hidden = !on;
    if (!on && S.full) setFull(0);
    var a = EX.bar.querySelector('[data-rkb="full"]');
    if (a) {
      a.innerHTML = S.full ? EXP_ICO + '<span>작게 복귀</span>' : EXP_ICO + '<span>전체화면</span>';
      a.setAttribute('aria-label', S.full ? '작은 화면(1채널)으로 복귀' : '화면 전체(100%)로 확대');
    }
    var b2 = EX.bar.querySelector('[data-rkb="back"]');
    if (b2) b2.hidden = !!S.full;
    var c2 = EX.bar.querySelector('[data-rkb="close"]');
    if (c2) c2.hidden = !S.full;
  }
  function buildStageBar() {
    if (EX.bar || !VS) return;
    var bar = mk('div', '', '<button type="button" data-rkb="full" aria-label="화면 전체(100%)로 확대">' + EXP_ICO + '<span>전체화면</span></button>'
      + '<button type="button" data-rkb="back" aria-label="원래 분할로 복귀">← 분할로 복귀</button>'
      + '<button type="button" data-rkb="close" class="rk-sb-x" aria-label="확장 끝내고 분할로 복귀" hidden>' + X_ICO + '</button>');
    bar.id = 'rk-stage-bar';
    bar.hidden = true;
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-rkb]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var k = b.getAttribute('data-rkb');
      if (k === 'full') toggleFull();
      else if (k === 'close') stageExit();
      else stageExit();
    });
    VS.appendChild(bar);
    EX.bar = bar;
  }
  window.rkSplitFull = toggleFull;

  /* ══ ④ 새 칸 만들기 ══════════════════════════════════════════════════════ */
  function paneHtml(app, no, ttl, lb, hasClose) {
    return '<div class="vs-tv-hd">'
      + '<b class="vs-tv-no">' + esc(no) + '</b>'
      + '<span class="vs-tv-ttl">' + esc(ttl) + '</span>'
      + '<span class="vs-tv-lb" data-lb>' + esc(lb || '') + '</span>'
      + '<span class="vs-tv-grow"></span>'
      + '<button type="button" class="vs-tv-btn rk-ic" data-rka="solo" aria-label="전체화면으로 확대" aria-pressed="false" title="전체 확장">' + EXP_ICO + '</button>'
      + (hasClose === false ? '' : '<button type="button" class="vs-tv-btn rk-ic x" data-rka="close" aria-label="이 칸 닫기" title="닫기">' + X_ICO + '</button>')
      + '</div>';
  }

  function buildExtras() {
    if (!WALL) return;
    /* 촬영한 사진·영상 */
    if (!EX.shot) {
      var sh = mk('section', 'vs-tv rk-extra', paneHtml('shot', '📷', '촬영한 사진', 'SHOT')
        + '<div class="vs-tv-bd"><div class="rk-shot-bd">'
        + '<div class="rk-shot-imgwrap" id="rk-shot-wrap"><img id="rk-shot-img" alt="촬영한 사진"></div>'
        + '<span class="rk-shot-cap" id="rk-shot-cap">현장 사진</span>'
        + '<div class="rk-vs-btnrow"><button type="button" data-rka="again">📷 다시 찍기</button>'
        + '<button type="button" data-rka="calc">요금·견적</button></div>'
        + '</div></div>');
      sh.id = 'rk-shot';
      sh.setAttribute('data-app', 'shot');
      sh.hidden = true;
      sh.style.gridArea = 'p1';
      WALL.appendChild(sh);
      EX.shot = sh;
    }
    /* 분석 결과 · 해결 안내 영상 */
    if (!EX.vision) {
      var vi = mk('section', 'vs-tv rk-extra', paneHtml('vision', '🔎', '분석 결과·해결값', 'AI')
        + '<div class="vs-tv-bd"><div class="rk-vs-bd">'
        + '<p class="rk-vs-tx" id="rk-vs-tx">사진을 찍으면 레키가 여기에 분석 결과를 적어 드립니다.</p>'
        + '<div class="rk-vs-btnrow" id="rk-vs-acts"></div>'
        + '<div class="rk-vs-vid" id="rk-vs-vid"><video id="rk-vs-vid-tag" controls muted playsinline preload="none" poster="' + GUIDE + '03.jpg?v=gv5"></video>'
        + '<p class="rk-vs-vidcap" id="rk-vs-vidcap">해결 안내 영상 — AI 카메라 판독</p></div>'
        + '</div></div>');
      vi.id = 'rk-vision';
      vi.setAttribute('data-app', 'vision');
      vi.hidden = true;
      vi.style.gridArea = 'p2';
      WALL.appendChild(vi);
      EX.vision = vi;
      var actBox = vi.querySelector('#rk-vs-acts');
      var acts = [['요금·견적 계산', '이 차량 견인 요금과 견적을 계산해 줘'],
        ['보험·사고 접수', '이 사고 건 보험 접수와 청구 도와줘'],
        ['구난동의서', '구난동의서 열어줘'],
        ['세금계산서', '세금계산서 준비해 줘']];
      var h = '';
      for (var i = 0; i < acts.length; i++) h += '<button type="button" data-q="' + esc(acts[i][1]) + '">' + esc(acts[i][0]) + '</button>';
      actBox.innerHTML = h;
      actBox.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-q]') : null;
        if (!b) return;
        var q = b.getAttribute('data-q') || '';
        try { if (window.rkVtPushMe) window.rkVtPushMe(q); } catch (e) {}
        try { if (window.respond) window.respond(q); } catch (e2) {}
      });
    }
    /* 4채널의 네 번째 칸 — 채널 고르기 */
    if (!EX.slot4) {
      var s4 = mk('section', 'vs-tv rk-extra', paneHtml('slot4', '4', '채널 고르기', 'PICK', false)
        + '<div class="vs-tv-bd"><div class="rk-pick" id="rk-pick">'
        + '<p>이 칸에 켤 채널을 고르세요</p>'
        + '<div class="rk-pick-row">'
        + '<button type="button" data-app="cctv">도로 CCTV</button>'
        + '<button type="button" data-app="naver">네이버 검색</button>'
        + '<button type="button" data-app="youtube">유튜브</button>'
        + '<button type="button" data-app="guide">이용설명서</button>'
        + '<button type="button" data-app="map">실시간 위치</button>'
        + '<button type="button" data-app="doc">요금·서류</button>'
        + '</div></div></div>');
      s4.id = 'rk-slot4';
      s4.setAttribute('data-app', 'slot4');
      s4.hidden = true;
      s4.style.gridArea = 'sd';
      WALL.appendChild(s4);
      EX.slot4 = s4;
      s4.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-app]') : null;
        if (!b) return;
        var app = b.getAttribute('data-app');
        try { if (window.rkTvOpen) window.rkTvOpen(app); } catch (e) {}
      });
    }
    /* 칸 확장 해제 버튼 */
    if (!EX.ret) {
      var rt = mk('div', '', '<button type="button">← 분할로 복귀</button>');
      rt.id = 'rk-cell-ret';
      rt.hidden = true;
      rt.addEventListener('click', function (e) { if (e) e.preventDefault(); cellBack(); });
      VS.insertBefore(rt, VS.firstChild ? VS.firstChild.nextSibling : null);
      EX.ret = rt;
    }
    /* 레키 칸 구석의 [⛶] — 2분할에서는 칸 머리줄이 숨겨지므로 따로 둔다 */
    if (!EX.exp && MAIN) {
      var bx = mk('button', 'rk-main-exp', EXP_ICO);
      bx.type = 'button';
      bx.setAttribute('aria-label', '레키 칸 전체화면으로 확대');
      bx.setAttribute('title', '레키 확장');
      bx.addEventListener('click', function (e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        paneSolo('main');
      });
      MAIN.appendChild(bx);
      EX.exp = bx;
    }
  }

  /* ══ ⑤ 사진 → 촬영 칸 · 분석 칸 ══════════════════════════════════════════ */
  function showShot(src, name, kind) {
    buildExtras();
    if (!EX.shot) return;
    var wrap = EX.shot.querySelector('#rk-shot-wrap');
    var cap = EX.shot.querySelector('#rk-shot-cap');
    if (!wrap) return;
    var isVid = kind === 'video';
    wrap.innerHTML = isVid
      ? '<video id="rk-shot-vid" src="' + esc(src) + '" controls muted loop playsinline></video>'
      : '<img id="rk-shot-img" src="' + esc(src) + '" alt="촬영한 사진">';
    if (cap) cap.textContent = name || (isVid ? '현장 영상' : '현장 사진');
    EX.shot.hidden = false;
    if (EX.vision && EX.vision.hidden) { EX.vision.hidden = false; visionBusy(isVid ? '영상 분석 중… (한 장면을 골라 보고 있어요)' : '사진 분석 중… (레키가 사진을 보고 있어요)'); }
    apply(true);
    try { if (isVid) { var v = wrap.querySelector('video'); if (v) v.play().catch(function () {}); } } catch (e) {}
  }
  window.rkSplitShot = function (src, name, kind) { showShot(src, name, kind); };

  function visionBusy(t) {
    if (!EX.vision) return;
    var p = EX.vision.querySelector('#rk-vs-tx');
    if (p) p.innerHTML = '<span class="rk-vs-spin" aria-hidden="true"></span>' + esc(t || '사진 분석 중…');
    var lb = EX.vision.querySelector('[data-lb]');
    if (lb) { lb.textContent = 'AI 분석'; }
    if (EX.vision.hidden) { EX.vision.hidden = false; if (EX.shot) EX.shot.hidden = false; apply(true); }
  }
  function visionDone(t) {
    if (!EX.vision) return;
    var p = EX.vision.querySelector('#rk-vs-tx');
    if (p) p.textContent = String(t || '').trim() || '분석을 마쳤습니다.';
    var lb = EX.vision.querySelector('[data-lb]');
    if (lb) lb.textContent = '해결값';
    if (EX.vision.hidden) { EX.vision.hidden = false; apply(true); }
  }
  window.rkSplitVision = function (t) { visionDone(t); };

  function fitVisionVideo() {
    var v = EX.vision ? EX.vision.querySelector('#rk-vs-vid-tag') : null;
    if (!v) return;
    if (!v.getAttribute('src')) setGuide('03');
  }
  function setGuide(no, cap) {
    var v = EX.vision ? EX.vision.querySelector('#rk-vs-vid-tag') : null;
    if (!v) return;
    var n = String(no || '03');
    v.setAttribute('src', GUIDE + n + '.mp4?v=gv5');
    try { v.setAttribute('poster', GUIDE + n + '.jpg?v=gv5'); } catch (e) {}
    var c = EX.vision.querySelector('#rk-vs-vidcap');
    if (c) c.textContent = '해결 안내 영상 — ' + (cap || {
      '01': '고속도로 CCTV', '02': '표준요금 계산', '03': 'AI 카메라 판독', '04': '레키 상담',
      '05': '내 차 등록', '14': '세금계산서', '19': '피드백'
    }[n] || '안내 영상');
  }

  function takeShot(inp) {
    try {
      var f = inp && inp.files && inp.files[0];
      if (!f) return;
      var isVid = (f.type || '').indexOf('video') === 0;
      var nm = (isVid ? '현장 영상 · ' : '현장 사진 · ') + (f.name || '');
      if (nm.length > 42) nm = nm.slice(0, 41) + '…';
      if (isVid) {
        try { showShot(URL.createObjectURL(f), nm, 'video'); } catch (e0) { showShot('', nm, 'video'); }
        return;
      }
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var src = String(fr.result || '');
          try {
            var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            var k = Math.min(1, 1280 / Math.max(w, h));
            var c = document.createElement('canvas');
            c.width = Math.round(w * k); c.height = Math.round(h * k);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            src = c.toDataURL('image/jpeg', 0.84);
          } catch (e1) {}
          showShot(src, nm, 'photo');
        };
        img.onerror = function () { showShot(String(fr.result || ''), nm, 'photo'); };
        img.src = String(fr.result || '');
      };
      fr.onerror = function () { showShot('', nm, 'photo'); };
      fr.readAsDataURL(f);
    } catch (e) {}
  }

  /* ══ ⑥ 벽에 붙은 버튼들 ══════════════════════════════════════════════════ */
  function decoPanes() {
    if (!WALL) return;
    var hds = WALL.querySelectorAll('.vs-tv-hd');
    for (var i = 0; i < hds.length; i++) {
      var hd = hds[i];
      var pane = hd.parentNode;
      var app = pane ? pane.getAttribute('data-app') : '';
      var soloB = hd.querySelector('[data-a="solo"]');
      if (soloB) {
        soloB.className = 'vs-tv-btn rk-ic';
        soloB.setAttribute('data-rka', 'solo');
        soloB.innerHTML = EXP_ICO;
        soloB.setAttribute('aria-label', (app === 'main' ? '레키' : '이 칸') + ' 전체화면으로 확대');
        soloB.setAttribute('title', '전체 확장');
      }
      var closeB = hd.querySelector('[data-a="close"]');
      if (closeB) {
        closeB.className = 'vs-tv-btn rk-ic x';
        closeB.setAttribute('data-rka', 'close');
        closeB.innerHTML = X_ICO;
        closeB.setAttribute('aria-label', '이 칸 닫기');
        closeB.setAttribute('title', '닫기');
      }
      if (!hd.querySelector('[data-rka="solo"]') && app && app !== 'main') {
        var nb = mk('button', 'vs-tv-btn rk-ic', EXP_ICO);
        nb.type = 'button';
        nb.setAttribute('data-rka', 'solo');
        nb.setAttribute('aria-label', '전체화면으로 확대');
        hd.appendChild(nb);
      }
    }
  }
  function decoTalk() {
    if (!TALK || TALK.querySelector('.rk-tx-exp')) return;
    var hd = TALK.querySelector('.vt-head');
    if (!hd) return;
    var b = mk('button', 'rk-tx-exp', EXP_ICO);
    b.type = 'button';
    b.setAttribute('aria-label', '나 칸 전체화면으로 확대');
    b.setAttribute('title', '전체 확장');
    b.addEventListener('click', function (e) { if (e) { e.preventDefault(); e.stopPropagation(); } paneSolo('talk'); });
    hd.appendChild(b);
  }

  function onPaneAct(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-rka]') : null;
    if (!b) return false;
    var pane = b.closest('.vs-tv');
    var app = pane ? pane.getAttribute('data-app') : '';
    var a = b.getAttribute('data-rka');
    if (a === 'solo') { ev.preventDefault(); ev.stopPropagation(); paneSolo(app); return true; }
    if (a === 'close') {
      ev.preventDefault(); ev.stopPropagation();
      if (app === 'shot' || app === 'vision') closeShot(app);
      else if (app === 'slot4') { EX.slot4.hidden = true; apply(true); }
      else if (app === 'main') { try { if (window.rkVsMin) window.rkVsMin(); } catch (e) {} }
      else { try { window.rkTvClose(app); } catch (e2) {} }
      return true;
    }
    if (a === 'again') {
      ev.preventDefault();
      var fi = $('vt-file');
      if (fi) { try { fi.click(); } catch (e3) {} }
      return true;
    }
    if (a === 'calc') {
      ev.preventDefault();
      try { if (window.rkTvOpen) window.rkTvOpen('doc', { tab: 'calc' }); } catch (e4) {}
      return true;
    }
    return false;
  }
  function closeShot(which) {
    if (which === 'vision') {
      if (EX.vision) EX.vision.hidden = true;
      apply(true);
      return;
    }
    if (EX.shot) EX.shot.hidden = true;
    if (EX.vision) EX.vision.hidden = true;
    var v = EX.vision ? EX.vision.querySelector('#rk-vs-vid-tag') : null;
    if (v) { try { v.pause(); } catch (e) {} }
    apply(true);
    try { if (window.setToast) window.setToast('원래 2분할 화면으로 돌아왔습니다.'); } catch (e2) {}
  }

  /* ══ ⑦ 말로: 2·3·4분할 · 칸 확장 ═════════════════════════════════════════ */
  function onlyTwo() {
    S.intent = 'one'; S.shown = []; S.sig = '';
    closeShot('all');
    cellBack();
    apply(true);
    return true;
  }
  function forceThree() {
    if (shownApps().length) { apply(true); return true; }
    try { if (window.rkTvOpen) window.rkTvOpen('doc', { tab: 'calc' }); } catch (e) { return false; }
    apply(true);
    return true;
  }
  function myCmd(raw) {
    if (!S.on || !isOpen()) return false;
    var s = norm(raw);
    if (!s || s.length > 30) return false;
    if (/^(2분할|이분할|두분할)$/.test(s)) {
      onlyTwo(); say('네, 2분할 — 위 레키, 아래 나 화면입니다.'); return true;
    }
    if (/^(3분할|삼분할|세분할)$/.test(s)) {
      if (forceThree()) say('네, 3분할 — 위에 문서, 아래는 레키와 나, 나란히 폈습니다.');
      return true;
    }
    if (/^(4분할|사분할|네분할)$/.test(s)) {
      if (shotOn()) { apply(true); say('네, 4분할 — 위에 촬영한 사진과 분석 결과, 아래는 레키와 나입니다.'); return true; }
      try { window.rkTvOpen('cam'); } catch (e) {}
      say('4분할은 카메라로 찍은 사진과 분석 결과를 위에 나란히 폅니다. 카메라를 켰으니 [📷]로 찍어 주세요.'); return true;
    }
    if (/(레키|1번)(만|칸)?(크게|확대|전체)|레키만/.test(s)) { paneSolo('main'); say('레키 칸을 전체로 폈습니다. “분할로 복귀”라고 하면 돌아옵니다.'); return true; }
    if (/(채팅|글창|글칸|나칸|내칸|나만)(만)?(크게|확대|전체)/.test(s)) { paneSolo('talk'); say('나 칸을 전체로 폈습니다. “분할로 복귀”라고 하면 돌아옵니다.'); return true; }
    return false;
  }

  /* ══ ⑧ 다른 모듈과 이어 붙이기 ═══════════════════════════════════════════ */
  function wrapGlobals() {
    try {
      var prevCmd = window.rkTvVoiceCmd;
      if (typeof prevCmd === 'function' && !prevCmd._rk622) {
        var c = function () { try { if (myCmd(arguments[0])) return true; } catch (e) {} return prevCmd.apply(this, arguments); };
        c._rk622 = 1; window.rkTvVoiceCmd = c;
      }
    } catch (e0) {}
    try {
      var prevSolo = window.rkTvSolo;
      if (typeof prevSolo === 'function' && !prevSolo._rk622) {
        var sf = function () { S.cell = ''; var r = prevSolo.apply(this, arguments); apply(true); return r; };
        sf._rk622 = 1; window.rkTvSolo = sf;
      }
    } catch (e1) {}
    try {
      var prevUn = window.rkTvUnSolo;
      if (typeof prevUn === 'function' && !prevUn._rk622) {
        var uf = function () { if (S.cell) { cellBack(); return true; } var r = prevUn.apply(this, arguments); apply(true); return r; };
        uf._rk622 = 1; window.rkTvUnSolo = uf;
      }
    } catch (e2) {}
    try {
      var prevBack = window.rkTvBack;
      if (typeof prevBack === 'function' && !prevBack._rk622) {
        var bf = function () { if (S.cell) { cellBack(); return true; } var r = prevBack.apply(this, arguments); apply(true); return r; };
        bf._rk622 = 1; window.rkTvBack = bf;
      }
    } catch (e3) {}
    try {
      var prevClose = window.rkTvClose;
      if (typeof prevClose === 'function' && !prevClose._rk622) {
        var cf = function (app) {
          var r = prevClose.apply(this, arguments);
          try { dropShown(app); S.sig = ''; apply(true); } catch (e) {}
          return r;
        };
        cf._rk622 = 1; window.rkTvClose = cf;
      }
    } catch (eC) {}
    ['rkTvPage', 'rkTvNextPage', 'rkTvPrevPage', 'rkTvChannel'].forEach(function (nm) {
      try {
        var f = window[nm];
        if (typeof f !== 'function' || f._rk622) return;
        var w = function () {
          var r = f.apply(this, arguments);
          try { if (TVviewPage()) ch4Intent(); } catch (e) {}
          return r;
        };
        w._rk622 = 1; window[nm] = w;
      } catch (e0) {}
    });
    try {
      var prevSplit = window.rkTvNavSplit;
      if (typeof prevSplit === 'function' && !prevSplit._rk622) {
        var nf = function () {
          var r = prevSplit.apply(this, arguments);
          try { ch4Intent(); } catch (e) {}
          return r;
        };
        nf._rk622 = 1; window.rkTvNavSplit = nf;
      }
    } catch (eS) {}
    /* 사진을 올리면 촬영 칸과 분석 칸이 함께 뜬다 */
    try {
      var prevFile = window.rkVtOnFile;
      if (typeof prevFile === 'function' && !prevFile._rk622) {
        var ff = function (inp) {
          try { var f = inp && inp.files && inp.files[0]; if (f) S.lastTap = f.name || ''; } catch (e4) {}
          try { takeShot(inp); } catch (e5) {}
          return prevFile.apply(this, arguments);
        };
        ff._rk622 = 1; window.rkVtOnFile = ff;
      }
    } catch (e6) {}
    try {
      var prevBusy = window.rkVtBusy;
      if (typeof prevBusy === 'function' && !prevBusy._rk622) {
        var bf2 = function (t) { try { visionBusy(t); } catch (e7) {} return prevBusy.apply(this, arguments); };
        bf2._rk622 = 1; window.rkVtBusy = bf2;
      }
    } catch (e8) {}
    try {
      var prevEnd = window.rkVtBusyEnd;
      if (typeof prevEnd === 'function' && !prevEnd._rk622) {
        var bf3 = function (t) { try { visionDone(t); } catch (e9) {} return prevEnd.apply(this, arguments); };
        bf3._rk622 = 1; window.rkVtBusyEnd = bf3;
      }
    } catch (e10) {}
  }

  /* ══ ⑨ 시작 ══════════════════════════════════════════════════════════════ */
  function hold() {
    /* 통화 상자·3버튼·도크를 벽 안으로 — 한 그리드에서 분할을 그린다 */
    if (!WALL) return false;
    TALK = VS.querySelector('.vs-talk');
    NAV = $('rk-vs-nav');
    DOCK = VS.querySelector('.vs-dock');
    MAIN = $('vs-tv-main');
    if (!TALK) return false;
    try {
      if (TALK.parentNode !== WALL) WALL.appendChild(TALK);
      if (NAV && NAV.parentNode !== WALL) WALL.appendChild(NAV);
      if (DOCK && DOCK.parentNode !== WALL) WALL.appendChild(DOCK);
    } catch (e) { return false; }
    TALK.style.gridArea = 'talk';
    if (NAV) NAV.style.gridArea = 'nav';
    if (DOCK) DOCK.style.gridArea = 'dock';
    return true;
  }

  function start() {
    if (S.on) return true;
    VS = $('rk-vs');
    WALL = $('vs-wall');
    if (!VS || !WALL) return false;
    if (!hold()) return false;
    VS.classList.add('rk-lay-on');
    VS.setAttribute('data-rklay', '2');
    S.on = 1;
    try { buildExtras(); } catch (e0) {}
    try { buildStageBar(); } catch (eSB) {}
    try { decoPanes(); } catch (e1) {}
    try { decoTalk(); } catch (e2) {}
    try { wrapGlobals(); } catch (e3) {}
    try { bindAll(); } catch (e4) {}
    apply(true);
    try { if (window.rkTvState && window.rkTvState().view === 'page') {} } catch (e5) {}
    return true;
  }

  function bindAll() {
    if (!WALL || WALL._rk622bind) return;
    WALL._rk622bind = 1;
    /* 확장·닫기 버튼은 우리가 먼저 받는다(같은 칸을 다시 누르면 복귀) */
    WALL.addEventListener('click', function (ev) {
      if (!S.on) return;
      onPaneAct(ev);
    }, true);
    /* 칸을 톡 누르면 그 칸이 전체로 — 마지막에 누른 칸은 테두리로 강조 */
    WALL.addEventListener('pointerup', function (ev) {
      if (!S.on) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      var pane = t.closest('.vs-tv');
      if (!pane) return;
      try {
        var olds = WALL.querySelectorAll('.vs-tv.rk-focus');
        for (var i = 0; i < olds.length; i++) olds[i].classList.remove('rk-focus');
        pane.classList.add('rk-focus');
        S.lastTap = pane.getAttribute('data-app') || '';
      } catch (e0) {}
      var app = pane.getAttribute('data-app');
      if (!app || app === 'slot4' || isExtra(pane)) return;
      if (t.closest('button, a, input, select, textarea, iframe, label, .leaflet-container, .leaflet-control, .vt-scroll, .vt-pad, .rk-vs-bd, .vt-tabs, .cctv-list, .yt-grid, .vt-inp')) return;
      paneTap(app);
    }, true);
    try {
      var obs = new MutationObserver(function (recs) {
        /* '이 칸을 펼쳐라'(class af) 가 붙으면 그 칸이 지금 주인공이다 */
        try {
          for (var i = 0; i < recs.length; i++) {
            var t = recs[i].target;
            if (!t || !t.classList || !t.classList.contains('vs-tv')) continue;
            if (!t.classList.contains('af')) continue;
            var app = t.getAttribute('data-app');
            if (app && app !== 'main') { oneIntent(app); break; }
          }
        } catch (eA) {}
        schedule(40);
      });
      obs.observe(WALL, { attributes: true, subtree: true, attributeFilter: ['data-tv', 'hidden', 'style', 'class'] });
      obs.observe(VS, { attributes: true, attributeFilter: ['hidden', 'data-st', 'data-part', 'data-wx'] });
    } catch (e1) {}
  }

  var scheduleT = null;
  function schedule(ms) {
    try { clearTimeout(scheduleT); } catch (e) {}
    scheduleT = setTimeout(function () {
      if (!S.on) return;
      try { if (!hold()) return; } catch (e0) {}
      try { decoPanes(); decoTalk(); } catch (e1) {}
      apply(false);
    }, ms || 60);
  }

  function tick() {
    if (!S.on) {
      if (start()) { /* 첫 시작 */ }
      return;
    }
    try {
      if (!hold()) return;
      decoPanes();
      apply(false);
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  function boot() {
    S.poll = setInterval(tick, 500);
    /* 첫 화면에서 한 번 더(대화방을 열면 곧바로) */
    setTimeout(tick, 120);
  }

  try {
    window.rkSplit = {
      state: function () {
        return { n: S.n || 0, reentry: S.reentry || 0, reentStk: S.reentStk || '', on: S.on, mode: S.mode, cell: S.cell, lay: VS ? VS.getAttribute('data-rklay') : '',
          shot: shotOn(), vision: visOn(), content: contentApps() };
      },
      mode: compute,
      apply: function () { apply(true); },
      two: onlyTwo, three: forceThree,
      ch4: ch4Intent, one: oneIntent,
      solo: paneSolo, back: cellBack,
      guide: setGuide
    };
  } catch (e) {}
})();
