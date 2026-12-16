/* ══════════════════════════════════════════════════════════════════════════
   v616 — 레키 날씨 모션 붙이기 (대문 #rk-gate · 음성 대화방 #rk-vs)
     · 비   : 손(앞바퀴)으로 앞유리 빗물 닦기
     · 눈   : 목도리 두르고 손으로 여미기
     · 추위 : 범퍼 입에서 입김 / 더위 : 땀방울 + 손부채질
   · 좌표는 레키 그림·영상 원본 512×380 기준이라 대문(52~64px)과 대화방(285px)이
     같은 비율로 똑같이 움직인다.
   · v614 회색 대각선 와이퍼 막대(.vs-wipe)는 남아 있으면 함께 걷어낸다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var GX_HTML =
      '<svg class="gx-armsvg" viewBox="0 0 512 380" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
    +   '<defs><linearGradient id="gxArmG" x1="0" y1="0" x2="1" y2="0">'
    +     '<stop offset="0" stop-color="#0b4a96"/><stop offset=".22" stop-color="#1767c4"/>'
    +     '<stop offset=".5" stop-color="#3f9bee"/><stop offset=".78" stop-color="#1b73cc"/><stop offset="1" stop-color="#0b4a96"/>'
    +   '</linearGradient></defs>'
    +   '<path class="gx-arm-out" d="" fill="none" stroke="#08356c" stroke-width="32" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>'
    +   '<path class="gx-arm-in" d="" fill="none" stroke="url(#gxArmG)" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>'
    +   '<path class="gx-arm-hi" d="" fill="none" stroke="#bfe3ff" stroke-width="5" stroke-linecap="round" opacity=".38" transform="translate(-2.5,-6)"/>'
    +   '<circle class="gx-arm-sh" cx="94" cy="192" r="17" fill="#1767c4" stroke="#08356c" stroke-width="3" stroke-opacity=".6"/>'
    + '</svg>'
    + '<span class="gx-paw" aria-hidden="true"></span>'
    + '<span class="gx-flick" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="gx-scarf" aria-hidden="true"><i class="sc"></i><i class="kn"></i><i class="tk"></i><i class="tk b"></i></span>'
    + '<span class="gx-paw2" aria-hidden="true"></span>'
    + '<span class="gx-breath" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="gx-sweat" aria-hidden="true"><i></i><i></i><i></i></span>'
    + '<span class="gx-fan" aria-hidden="true"><i></i><b></b></span>';

  /* 레키 상자에 날씨 모션 층을 한 번만 만든다 */
  function mount(box, cls) {
    if (!box) return null;
    var gx = box.querySelector(':scope > .rk-gx') || box.querySelector('.rk-gx[data-rkgx]');
    if (gx) return gx;
    gx = document.createElement('span');
    gx.className = 'rk-gx ' + (cls || '');
    gx.setAttribute('data-rkgx', '1');
    gx.setAttribute('aria-hidden', 'true');
    gx.innerHTML = GX_HTML;
    /* 레키 그림/영상 위, 눈·입 덧칠보다는 위에 오도록 맨 끝에 붙인다 */
    box.appendChild(gx);
    return gx;
  }

  /* v614 회색 와이퍼 막대·옛 날씨 소품이 남아 있으면 걷어낸다 */
  function sweepLegacy(root) {
    if (!root) return;
    ['.vs-wipe', '.vs-scarf-tie', '.vs-breath', '.vs-sweat', '.vs-fan'].forEach(function (sel) {
      var old = root.querySelectorAll(sel);
      for (var i = 0; i < old.length; i++) {
        try { old[i].parentNode.removeChild(old[i]); } catch (e) {}
      }
    });
  }

  /* ── 대화방(#rk-vs) ─────────────────────────────────────────────────────── */
  function mountVs() {
    var vs = document.getElementById('rk-vs');
    if (!vs) return;
    var hero = vs.querySelector('.vs-hero');
    if (!hero) return;
    sweepLegacy(hero);
    /* 눈·입·손이 그려진 상자(#vs-face)가 레키 그림과 정확히 같은 상자다.
       3D 영상(.vs-hero-3d)도 이 상자 안에 inset:0 으로 들어간다. */
    var box = vs.querySelector('#vs-face') || hero.querySelector('.vs-hero-in') || hero;
    mount(box, 'rk-gx-vs');
  }

  /* ── 대문(#rk-gate) ──────────────────────────────────────────────────────── */
  function mountGate() {
    var gate = document.getElementById('rk-gate');
    if (!gate) return;
    var box = gate.querySelector('.gt-rk-box');
    if (!box) return;
    mount(box, 'rk-gx-gate');
  }

  function mountAll() {
    try { mountVs(); } catch (e1) {}
    try { mountGate(); } catch (e2) {}
  }

  /* ── 추위(≤5℃) / 더위(≥28℃) — 화면에 보이는 기온 글자를 읽어 켠다 ───────── */
  function tempNow() {
    var els = ['gt-wx', 'wx-chip', 'rk-wxchip'], i, t;
    for (i = 0; i < els.length; i++) {
      var e = document.getElementById(els[i]);
      if (e && !e.hidden && e.textContent) {
        var m = String(e.textContent).match(/(-?\d{1,2})\s*℃/);
        if (m) { var n = parseInt(m[1], 10); if (isFinite(n)) return n; }
      }
    }
    try {
      t = String(document.body.innerText || '').match(/(-?\d{1,2})\s*℃/);
      if (t) { var k = parseInt(t[1], 10); if (isFinite(k)) return k; }
    } catch (e) {}
    return null;
  }

  function paintTemp() {
    var n = tempNow();
    var cold = (n !== null && n <= 5) ? '1' : '0';
    var hot = (n !== null && n >= 28) ? '1' : '0';
    ['rk-vs', 'rk-gate'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (el.getAttribute('data-cold') !== cold) el.setAttribute('data-cold', cold);
      if (el.getAttribute('data-hot') !== hot) el.setAttribute('data-hot', hot);
    });
  }

  /* ══ v620 — 비 올 때 눈 닦는 '팔' ═════════════════════════════════════════
     이전: 앞바퀴 손 그림(잘라 붙인 PNG)만 눈가로 날아다녀 허공에 뜬 손처럼 보였다(사장님 제보).
     이제: 어깨(차체 앞휀더 · 원본 512×380 기준 94,192)에서 손목까지 파란 팔을 매 프레임 따라 그린다.
     손은 CSS 키프레임이 움직이고, 팔은 그 손의 실제 화면 위치를 읽어 길이·각도를 맞춘다(리플로우 없음). */
  var ARM_SX = 0.184, ARM_SY = 0.505;   /* 어깨 고정점(상자 대비 비율) */
  var ARM_BASE = 0.26;                  /* 팔 요소의 실제 높이(CSS height 26%) — scaleY 로 늘었다 줄었다 */

  function rainOn(el) { return !!(el && el.getAttribute('data-wx') === 'rain'); }

  /* 팔 — 어깨에서 손목까지 '구부러진 한 줄'(SVG 곡선)로 그린다.
     직선 막대는 파이프처럼, 두 마디는 브이(V)처럼 보였다(캡처 확인).
     곡선은 매 프레임 경로만 바꾸므로 레이아웃에 영향이 없다. */
  function armFollow(gx) {
    var paw = gx.querySelector(':scope > .gx-paw');
    var svg = gx.querySelector(':scope > .gx-armsvg');
    if (!paw || !svg) return false;
    var g = gx.getBoundingClientRect();
    if (!g.width || !g.height) return false;
    var p = paw.getBoundingClientRect();
    var op = parseFloat(getComputedStyle(paw).opacity || '0');
    var out = svg.querySelector('.gx-arm-out'), inn = svg.querySelector('.gx-arm-in'), hi = svg.querySelector('.gx-arm-hi');
    if (!(op > 0.01) || !p.width) {
      if (svg.style.opacity !== '0') svg.style.opacity = '0';
      return true;
    }
    /* 화면 좌표 → 512×380 원본 좌표 */
    var ux = 512 / g.width, uy = 380 / g.height;
    var sx = ARM_SX * 512, sy = ARM_SY * 380;
    var tx = (p.left + p.width * 0.70 - g.left) * ux;
    var ty = (p.top + p.height * 0.86 - g.top) * uy;
    var dx = tx - sx, dy = ty - sy;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    /* 팔꿈치를 몸 바깥(왼쪽·위)으로 살짝 부풀린 곡선 */
    var cx = (sx + tx) / 2 - len * 0.08;
    var cy = (sy + ty) / 2 - len * 0.20;
    var d = 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1)
          + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1);
    if (out.getAttribute('d') !== d) {
      out.setAttribute('d', d); inn.setAttribute('d', d);
      if (hi) hi.setAttribute('d', d);
    }
    svg.style.opacity = String(Math.min(1, op));
    return true;
  }

  var armRaf = 0;
  function armLoop() {
    armRaf = 0;
    var any = false;
    ['rk-vs', 'rk-gate'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el || el.hidden || !rainOn(el)) return;
      var gx = el.querySelector('.rk-gx');
      if (!gx || !gx.offsetParent) return;
      try { if (armFollow(gx)) any = true; } catch (e) {}
    });
    if (any) armRaf = requestAnimationFrame(armLoop);
  }
  function armStart() {
    if (armRaf) return;
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    } catch (e0) {}
    armRaf = requestAnimationFrame(armLoop);
  }

  function boot() {
    mountAll();
    paintTemp();
    armStart();
    /* 대문은 스크립트보다 늦게(자바스크립트로) 만들어지고, 대화방 상자도 상태에 따라 다시 그려진다.
       가볍게 몇 번 더 확인하고, 그 뒤로는 날씨·기온이 바뀔 때만 다시 손본다. */
    var tries = 0;
    var t = setInterval(function () {
      mountAll();
      if (++tries > 40) clearInterval(t);
    }, 250);
    setInterval(paintTemp, 4000);

    try {
      var lastAt = 0;
      var obs = new MutationObserver(function () {
        var now = Date.now();
        if (now - lastAt < 400) return;
        lastAt = now;
        mountAll();
        armStart();
      });
      ['rk-vs', 'rk-gate'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) obs.observe(el, { attributes: true, attributeFilter: ['data-wx', 'data-part', 'data-cold', 'data-hot'] });
      });
      var gate = document.getElementById('rk-gate');
      if (gate) obs.observe(gate, { childList: true, subtree: true });
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  try {
    window.rkGx = { mount: mountAll, paintTemp: paintTemp, arm: armStart };
  } catch (e) {}
})();
