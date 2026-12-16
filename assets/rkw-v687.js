/* ══════════════════════════════════════════════════════════════════════════
   v687 (#105297 · #105310 · #105321 · #105330 · #105336 · #105345)
   맑은 밤하늘 — 날짜에 맞는 달과 가끔 지나가는 별똥별

   · 달의 위상은 음력 주기(29.530588853일)로 계산한다.
     초승달 → 상현달 → 보름달(대보름) → 하현달 → 그믐달이 실제 날짜를 따라간다.
   · 달 표면은 은은한 음영·크레이터·달빛 헤일로로 그리고, 숨 쉬듯 미세하게 일렁인다.
   · 별똥별은 맑은 밤에만 12~20초에 한 번, 하나만 아주 짧게 스르륵 지나간다.
   · 비·눈 오는 밤에는 달도 별똥별도 은은히 감춘다(CSS 가 opacity 로 처리).
   · 이모지·스티커 느낌 금지 — 전부 SVG 도형과 옅은 빛으로만 그린다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var SYNODIC = 29.530588853;                 /* 평균 삭망월(일) */
  var REF_NEW = Date.UTC(2000, 0, 6, 18, 14); /* 2000-01-06 18:14 UTC 삭망(기준) */
  var R = 30;                                 /* 달 반지름(viewBox 100 기준) */
  var CX = 50, CY = 50;

  var scene = null, moonEl = null, termEl = null, shootEl = null, starBox = null;
  var shootTimer = 0, forcePhase = null, lastPhase = -1;

  function $(id) { return document.getElementById(id); }

  /* ── 위상 계산 ─────────────────────────────────────────────────────── */
  function phaseNow() {
    if (forcePhase != null) return forcePhase;
    var days = (Date.now() - REF_NEW) / 86400000;
    var p = (days / SYNODIC) % 1;
    if (p < 0) p += 1;
    return p;
  }

  /* 밝은 쪽(오른쪽=차오름 / 왼쪽=기우는 달)과 그림자(터미네이터) 곡선.
     rx = R·|cos(2πp)| — 상현·하현이면 0(수직선), 삭·망이면 R(온 원). */
  function shadowPath(p) {
    var c = Math.cos(p * Math.PI * 2);
    var rx = Math.abs(c) * R;
    var waxing = p < 0.5;                       /* 0~0.5 차오르는 달(오른쪽이 밝음) */
    var swLimb = waxing ? 0 : 1;                /* 그림자가 덮는 반쪽: 왼쪽 / 오른쪽 */
    var swTerm = waxing ? (c > 0 ? 0 : 1) : (c < 0 ? 0 : 1);
    var t = 'M' + CX + ',' + (CY - R) +
      ' A' + R + ',' + R + ' 0 0 ' + swLimb + ' ' + CX + ',' + (CY + R) +
      ' A' + rx.toFixed(2) + ',' + R + ' 0 0 ' + swTerm + ' ' + CX + ',' + (CY - R) + ' Z';
    return t;
  }

  /* ── 달 DOM ────────────────────────────────────────────────────────── */
  var MOON_SVG =
    '<svg class="rk-moon-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<defs>' +
        '<radialGradient id="rkMoonHalo" cx="50%" cy="50%" r="50%">' +
          '<stop offset="0%" stop-color="#e8f3ff" stop-opacity="0"/>' +
          '<stop offset="52%" stop-color="#e8f3ff" stop-opacity="0"/>' +
          '<stop offset="58%" stop-color="#dcecfd" stop-opacity="0.30"/>' +
          '<stop offset="70%" stop-color="#bcd8f5" stop-opacity="0.12"/>' +
          '<stop offset="100%" stop-color="#93c5fd" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="rkMoonBody" cx="36%" cy="30%" r="80%">' +
          '<stop offset="0%" stop-color="#fffdf4"/>' +
          '<stop offset="44%" stop-color="#f2efdd"/>' +
          '<stop offset="100%" stop-color="#d5d6c6"/>' +
        '</radialGradient>' +
        '<radialGradient id="rkMoonLimb" cx="45%" cy="41%" r="64%">' +
          '<stop offset="62%" stop-color="#1b2331" stop-opacity="0"/>' +
          '<stop offset="100%" stop-color="#1b2331" stop-opacity="0.34"/>' +
        '</radialGradient>' +
        '<filter id="rkMoonCrater" x="-30%" y="-30%" width="160%" height="160%">' +
          '<feGaussianBlur stdDeviation="0.9"/>' +
        '</filter>' +
        '<filter id="rkMoonTerm" x="-45%" y="-45%" width="190%" height="190%">' +
          '<feGaussianBlur stdDeviation="3"/>' +
        '</filter>' +
        '<mask id="rkMoonMask" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120">' +
          '<rect x="-10" y="-10" width="120" height="120" fill="#000"/>' +
          '<circle cx="50" cy="50" r="30.4" fill="#fff"/>' +
          '<path class="rk-moon-term" d="" fill="#000" filter="url(#rkMoonTerm)"/>' +

        '</mask>' +
      '</defs>' +
      '<circle class="rk-moon-halo" cx="50" cy="50" r="56" fill="url(#rkMoonHalo)"/>' +
      '<g mask="url(#rkMoonMask)">' +
        '<circle class="rk-moon-body" cx="50" cy="50" r="30" fill="url(#rkMoonBody)"/>' +
        '<g filter="url(#rkMoonCrater)">' +
          /* 바다(어두운 넓은 지형) */
          '<ellipse cx="42.5" cy="38" rx="12.5" ry="10.5" fill="#929b93" opacity="0.42"/>' +
          '<ellipse cx="60" cy="34" rx="7.6" ry="6.4" fill="#929b93" opacity="0.34"/>' +
          '<ellipse cx="54.5" cy="63.5" rx="12.5" ry="10" fill="#8d968e" opacity="0.38"/>' +
          /* 크레이터 */
          '<ellipse cx="36" cy="57.5" rx="5.4" ry="4.7" fill="#8f978f" opacity="0.28"/>' +
          '<ellipse cx="66.5" cy="54.5" rx="4.4" ry="3.7" fill="#8f978f" opacity="0.24"/>' +
          '<ellipse cx="44" cy="24" rx="4.8" ry="3.9" fill="#c6cabc" opacity="0.34"/>' +
          '<ellipse cx="31" cy="46.5" rx="3.2" ry="2.8" fill="#c9ccbe" opacity="0.32"/>' +
          '<ellipse cx="69" cy="43.5" rx="4" ry="3.4" fill="#9aa29a" opacity="0.24"/>' +
          '<ellipse cx="50.5" cy="50" rx="3.4" ry="2.9" fill="#b8c0b7" opacity="0.26"/>' +
          '<ellipse cx="61.5" cy="18.5" rx="2.6" ry="2.2" fill="#c6cabc" opacity="0.26"/>' +
          /* 크레이터 테두리 밝은 부분 (살짝 입체감) */
          '<ellipse cx="35.2" cy="56.4" rx="5" ry="4.3" fill="none" stroke="#e7ead9" stroke-opacity="0.30" stroke-width="0.9"/>' +
          '<ellipse cx="43.2" cy="23.2" rx="4.4" ry="3.5" fill="none" stroke="#eef1e0" stroke-opacity="0.28" stroke-width="0.8"/>' +
        '</g>' +
        '<circle cx="50" cy="50" r="30" fill="url(#rkMoonLimb)"/>' +
      '</g>' +
    '</svg>';

  /* ── 무대 안 밤하늘 만들기 ─────────────────────────────────────────── */
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function buildScene() {
    var hero = document.querySelector('#rk-vs .vs-hero');
    if (!hero) return false;
    var sc = hero.querySelector('.rk-night-scene');
    if (!sc) {
      sc = document.createElement('div');
      sc.className = 'rk-night-scene';
      sc.setAttribute('aria-hidden', 'true');

      moonEl = document.createElement('span');
      moonEl.className = 'rk-moon';
      moonEl.innerHTML = MOON_SVG;

      starBox = document.createElement('span');
      starBox.className = 'rk-ns-stars';
      var html = '';
      for (var i = 0; i < 15; i++) {
        /* 달 자리(오른쪽 위)는 비워 두고 별을 뿌린다 */
        var x, y, tries = 0;
        do {
          x = rnd(3, 96); y = rnd(2, 52); tries++;
        } while (tries < 14 && x > 76 && y < 26);
        var sz = (i % 5 === 0) ? 2.6 : 2;
        html += '<i class="rk-ns" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;' +
          (sz > 2 ? 'width:2.6px;height:2.6px;' : '') +
          '--ns-d:' + rnd(3.4, 6.8).toFixed(2) + 's;--ns-w:-' + rnd(0, 6).toFixed(2) + 's;' +
          'opacity:' + rnd(0.28, 0.6).toFixed(2) + '"></i>';
      }
      starBox.innerHTML = html;

      shootEl = document.createElement('span');
      shootEl.className = 'rk-shoot';

      sc.appendChild(starBox);
      sc.appendChild(moonEl);
      sc.appendChild(shootEl);
      hero.insertBefore(sc, hero.firstChild);
    }
    scene = sc;
    moonEl = sc.querySelector('.rk-moon');
    termEl = sc.querySelector('.rk-moon-term');
    shootEl = sc.querySelector('.rk-shoot');
    starBox = sc.querySelector('.rk-ns-stars');
    drawMoon(true);
    return true;
  }

  function drawMoon(force) {
    if (!termEl) return;
    var p = phaseNow();
    if (!force && Math.abs(p - lastPhase) < 0.0015) return;
    lastPhase = p;
    termEl.setAttribute('d', shadowPath(p));
  }

  /* ── 별똥별 ───────────────────────────────────────────────────────── */
  function nightClear() {
    var v = $('rk-vs');
    if (!v || v.hidden) return false;
    var cs = window.getComputedStyle(v);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    if (v.getAttribute('data-part') !== 'night') return false;
    var wx = v.getAttribute('data-wx') || '';
    if (wx === 'rain' || wx === 'snow') return false;
    try { if (document.documentElement.getAttribute('data-rkwx') === 'rain' &&
      !wx) return false; } catch (e) {}
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    } catch (e2) {}
    return true;
  }

  function shoot() {
    if (!shootEl || !scene) return;
    if (!nightClear()) return;
    var w = scene.clientWidth || 320, h = scene.clientHeight || 200;
    if (!w || !h) return;
    var sr = scene.getBoundingClientRect();
    var car = document.querySelector('#rk-vs .vs-hero-lekki');
    var cr = car ? car.getBoundingClientRect() : null;
    var carL = cr ? Math.max(0, cr.left - sr.left) : w * 0.3;
    var carR = cr ? Math.min(w, cr.right - sr.left) : w * 0.7;
    var carT = cr ? Math.max(0, cr.top - sr.top) : h * 0.2;
    var freeL = carL, freeR = w - carR;
    var len, dy, x, y, dir;
    if (Math.max(freeL, freeR) > 158) {
      /* 차체 옆 빈 하늘 — 그 자리 안에서만 짧게 스친다 */
      var left = freeL >= freeR;
      len = rnd(90, Math.min(170, (left ? freeL : freeR) - 8));
      dy = rnd(20, 42);
      y = rnd(Math.max(2, h * 0.04), Math.max(6, h * 0.42));
      dir = 1;
      x = left ? rnd(1, Math.max(2, freeL - len - 2)) : rnd(carR + 4, Math.max(carR + 5, w - len - 2));
    } else {
      /* 차체가 화면을 거의 다 채우는 폰 — 차 위쪽 좁은 하늘 띠로만 */
      dir = Math.random() < 0.5 ? 1 : -1;
      len = rnd(110, 190);
      y = rnd(1, Math.max(2.5, Math.min(h * 0.06, carT * 0.32)));
      dy = Math.min(rnd(16, 34), Math.max(6, carT - y - 4));
      x = dir > 0 ? rnd(1, Math.max(2, w - len - 2)) : rnd(Math.min(w - 3, len + 3), w - 2);
    }
    shootEl.style.left = x.toFixed(1) + 'px';
    shootEl.style.top = y.toFixed(1) + 'px';
    shootEl.style.setProperty('--sh-x', (dir > 0 ? len : -len).toFixed(0) + 'px');
    shootEl.style.setProperty('--sh-y', dy.toFixed(0) + 'px');
    shootEl.style.setProperty('--sh-a', (dir > 0 ? rnd(12, 20) : rnd(-20, -12)).toFixed(1) + 'deg');
    shootEl.style.width = Math.round(len * 0.62) + 'px';
    shootEl.classList.remove('on');
    void shootEl.offsetWidth;
    shootEl.classList.add('on');
    clearTimeout(shootEl._t);
    shootEl._t = setTimeout(function () { try { shootEl.classList.remove('on'); } catch (e) {} }, 1700);
  }

  function schedule() {
    clearTimeout(shootTimer);
    shootTimer = setTimeout(function () {
      try { shoot(); } catch (e) {}
      schedule();
    }, rnd(12000, 20000));
  }

  /* ── 달력 위상은 하루에도 조금씩 움직인다 — 10분마다 다시 그린다 ──────── */
  setInterval(function () { try { drawMoon(false); } catch (e) {} }, 600000);

  /* ── 방이 새로 그려지거나 밤/낮·날씨가 바뀌면 ───────────────────────── */
  function tick() {
    try {
      if (!scene || !document.body.contains(scene)) buildScene();
      drawMoon(false);
    } catch (e) {}
  }
  try {
    var v = $('rk-vs');
    if (v && window.MutationObserver) {
      new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) {
          var a = recs[i].attributeName;
          if (a === 'data-part' || a === 'data-wx') { tick(); return; }
        }
      }).observe(v, { attributes: true, attributeFilter: ['data-part', 'data-wx'] });
    }
  } catch (e0) {}

  setInterval(tick, 3000);
  try { buildScene(); } catch (e1) {}
  setTimeout(tick, 1200);
  schedule();

  /* ══ 소프트 키보드 (#105469) — 입력창이 키보드 바로 위 바닥에 붙게 ══════
     · 키보드가 올라오면 #rk-vs 에 .rk-kb-on 을 달고, 보이는 화면 높이
       (visualViewport)에 맞춰 대화방 높이를 잡는다.
     · CSS 가 그동안 레키 무대·시그니처 버튼을 접고 채팅+입력창만 남긴다.
     · 초점이 풀리면(키보드 내려감) 곧바로 원래 화면으로 돌아온다. */
  var KB = { full: 0, t: 0, lay: '', apps: [] };

  function kbInputFocused() {
    var a = document.activeElement;
    if (!a) return false;
    var tag = (a.tagName || '').toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return false;
    var v = $('rk-vs');
    return !!(v && v.contains(a));
  }

  function kbScrollTalk() {
    try {
      var b = document.querySelector('#rk-vs .vs-talk .vt-body');
      if (b) b.scrollTop = b.scrollHeight;
    } catch (e) {}
  }

  /* 키보드가 올라오기 전에 열려 있던 칸(채널)을 기억해 두었다가,
     키보드가 내려가면 그 상태로 되돌린다 — 화면 높이가 줄었다 늘어나면서
     앱이 4채널 칸을 스스로 펼쳐 놓는 일이 있어도 대화방이 흐트러지지 않게. */
  function kbOpenApps() {
    var out = [];
    try {
      var wall = $('vs-wall');
      if (!wall) return out;
      var kids = wall.children;
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
        var app = el.getAttribute('data-app');
        if (!app || app === 'main' || el.hidden) continue;
        if (getComputedStyle(el).display === 'none') continue;
        out.push(app);
      }
    } catch (e) {}
    return out;
  }

  function kbRestore() {
    var v = $('rk-vs');
    if (!v || !KB.lay) return;
    var lay = KB.lay;
    try {
      var now = kbOpenApps();
      var extra = [];
      for (var i = 0; i < now.length; i++) if (KB.apps.indexOf(now[i]) < 0) extra.push(now[i]);
      for (var j = 0; j < extra.length; j++) {
        try { if (window.rkTvClose) window.rkTvClose(extra[j]); } catch (e0) {}
      }
      /* 그래도 4채널이면 대화방은 2분할(레키 | 나)로 되돌린다 */
      setTimeout(function () {
        try {
          var v2 = $('rk-vs');
          if (!v2) return;
          if (!kbOpenApps().length && v2.getAttribute('data-rklay') !== lay) {
            v2.setAttribute('data-rklay', lay);
          }
          kbScrollTalk();
          setTimeout(kbScrollTalk, 200);
        } catch (e1) {}
      }, 260);
    } catch (e2) {}
    KB.lay = '';
    KB.apps = [];
  }

  function kbSync() {
    var v = $('rk-vs');
    if (!v) return;
    var vv = window.visualViewport;
    var h = vv ? vv.height : (window.innerHeight || 0);
    var top = vv ? (vv.offsetTop || 0) : 0;
    if (!KB.full || (!kbInputFocused() && !v.classList.contains('rk-kb-on'))) {
      KB.full = Math.max(window.innerHeight || 0, h || 0);
    }
    var focused = kbInputFocused();
    /* 초점이 있고, 보이는 높이가 원래 화면보다 확실히 줄었을 때만 키보드로 본다
       (안드로이드처럼 레이아웃 자체가 줄어드는 경우도 함께 잡는다) */
    var shrunk = KB.full - h > 90 || (window.innerHeight || 0) - h > 90;
    var on = !!(focused && shrunk) && v.hidden === false;
    if (on) {
      if (!v.classList.contains('rk-kb-on')) {
        KB.lay = v.getAttribute('data-rklay') || '2';
        KB.apps = kbOpenApps();
      }
      v.classList.add('rk-kb-on');
      v.style.setProperty('--rk-vv-h', Math.round(h) + 'px');
      v.style.setProperty('--rk-vv-top', Math.round(top) + 'px');
      kbScrollTalk();
      setTimeout(kbScrollTalk, 120);
      setTimeout(kbScrollTalk, 320);
    } else {
      var was = v.classList.contains('rk-kb-on');
      v.classList.remove('rk-kb-on');
      v.style.removeProperty('--rk-vv-h');
      v.style.removeProperty('--rk-vv-top');
      if (was) setTimeout(function () { try { kbRestore(); } catch (e) {} }, 420);
    }
  }
  function kbSoon(ms) { clearTimeout(KB.t); KB.t = setTimeout(function () { try { kbSync(); } catch (e) {} }, ms || 60); }

  try {
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { kbSoon(30); });
      window.visualViewport.addEventListener('scroll', function () { if (kbInputFocused()) kbSoon(30); });
    }
    window.addEventListener('resize', function () { kbSoon(60); });
    window.addEventListener('orientationchange', function () { kbSoon(240); });
    document.addEventListener('focusin', function (e) {
      var t = e.target;
      if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName || '')) kbSoon(80);
    }, true);
    document.addEventListener('focusout', function (e) {
      var t = e.target;
      if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName || '')) kbSoon(180);
    }, true);
  } catch (eK) {}

  window.rkKbSync = function () { kbSync(); return { on: !!($('rk-vs') || {}).classList && $('rk-vs').classList.contains('rk-kb-on'), h: $('rk-vs') && $('rk-vs').style.getPropertyValue('--rk-vv-h') }; };

  /* 검증용 손잡이(화면에는 영향 없음) */
  window.rkMoonPhase = function (p) {
    forcePhase = (p == null || isNaN(p)) ? null : Math.min(0.999, Math.max(0, +p));
    drawMoon(true);
    return forcePhase;
  };
  window.rkMoonNow = function () { return { phase: phaseNow(), path: shadowPath(phaseNow()) }; };
  window.rkShootNow = function () { shoot(); schedule(); return true; };
  window.rkNightBuild = tick;
})();
