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
      '<span class="gx-paw" aria-hidden="true"></span>'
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

  function boot() {
    mountAll();
    paintTemp();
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
    window.rkGx = { mount: mountAll, paintTemp: paintTemp };
  } catch (e) {}
})();
