/* ══════════════════════════════════════════════════════════════════════════
   v796b — 실기기 지시 묶음 동작 (2026-12-18)
     ① 유리 폴더 4·8분할 — 칸 폭을 재어 「작은 칸」 표시(rk3d-small)
     ② 하단 플로팅 조종 캡슐 — 기본은 우측 아래 46px 원형 단추 하나로 접힘,
        톡 하면 [4채널 | 홈 | 뒤로] 캡슐이 펼쳐지고, 다시 톡 하거나 바깥을 누르면 접힌다.
        (끌어서 옮기는 동작은 rk-chrome-v793 그대로 — 접힌 단추에서도 끌 수 있다)
     ③ 공개 라이브 전국관제 — 열린 직후 지도 칸을 실제 크기로 다시 재고(invalidateSize),
        캐시된 목록을 먼저 그려 즉시 반응하게 (모듈이 이미 그리므로 «크기만» 손본다)
   이모지 금지 — 그림문자 대신 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkV796b) return;
  window.__rkV796b = 1;

  var FOLD_KEY = 'rk-cap-fold-v796';
  var SVG_FOLD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="3.2" y="4.4" width="7.2" height="6.4" rx="1.6"/><rect x="13.6" y="4.4" width="7.2" height="6.4" rx="1.6"/>'
    + '<rect x="3.2" y="13.2" width="7.2" height="6.4" rx="1.6"/><rect x="13.6" y="13.2" width="7.2" height="6.4" rx="1.6"/></svg>';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function ls(k, v) {
    try {
      if (v == null) return localStorage.getItem(k);
      localStorage.setItem(k, String(v));
    } catch (e) { return null; }
  }

  /* ── ① 작은 칸 3D 레키 ────────────────────────────────────────────────── */
  function markPanes() {
    var panes = $('rkla-live-panes');
    if (!panes) return;
    var list = panes.querySelectorAll('.rk3d-pane, .rks13-p');
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var w = 0;
      try { w = p.getBoundingClientRect().width; } catch (e) { w = 0; }
      try { p.classList.toggle('rk3d-small', w > 0 && w < 250); } catch (e2) {}
    }
  }

  /* ── ② 플로팅 캡슐 접기/펴기 ───────────────────────────────────────────── */
  function folded() { return ls(FOLD_KEY) !== '0'; }     /* 기본 = 접힘 */
  function setFold(on, tell) {
    var cap = $('rk-cap');
    if (!cap) return false;
    try { cap.classList.toggle('is-folded', !!on); } catch (e) {}
    try { document.body.classList.toggle('rk-cap-fold796', !!on); } catch (e2) {}
    ls(FOLD_KEY, on ? '1' : '0');
    var mini = q('.rkcap-mini', cap);
    if (mini) mini.setAttribute('aria-expanded', on ? 'false' : 'true');
    if (on) {
      /* 접을 때는 «구석» 으로 보내지 않고 지금 자리에 그대로 둔다(끌어 둔 자리 존중) */
      var r = null;
      try { r = cap.getBoundingClientRect(); } catch (e3) {}
      if (r) {
        var W = window.innerWidth || 393, H = window.innerHeight || 852;
        var x = Math.max(6, Math.min(W - 52, r.left + (r.width - 46) / 2));
        var y = Math.max(6, Math.min(H - 52, r.top + (r.height - 46)));
        cap.style.left = Math.round(x) + 'px';
        cap.style.top = Math.round(y) + 'px';
        cap.style.right = 'auto';
        cap.style.bottom = 'auto';
        cap.setAttribute('data-moved', '1');
      }
    }
    return true;
  }
  function ensureMini() {
    var cap = $('rk-cap');
    if (!cap) return;
    if (!q('.rkcap-mini', cap)) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rkcap-mini';
      b.setAttribute('aria-label', '조종 캡슐 펼치기 — 4채널 · 홈 · 뒤로가기');
      b.setAttribute('aria-expanded', 'false');
      b.innerHTML = SVG_FOLD;
      b.addEventListener('click', function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        setFold(false);
        return false;
      });
      cap.appendChild(b);
    }
    if (!cap.__fold796) {
      cap.__fold796 = 1;
      /* 접힌 채로 바깥을 누르면 그대로 / 펼친 상태에서 바깥을 누르면 접힌다 */
      document.addEventListener('pointerdown', function (ev) {
        var cap2 = $('rk-cap');
        if (!cap2) return;
        if (cap2.contains(ev.target)) return;
        if (!cap2.classList.contains('is-folded')) setFold(true);
      }, true);
      /* 캡슐 안 [4채널·홈·뒤로]를 누르면 한 번 일하고 다시 접힌다 */
      cap.addEventListener('click', function (ev) {
        var b2 = ev.target && ev.target.closest ? ev.target.closest('.rkcap-b') : null;
        if (!b2) return;
        setTimeout(function () { setFold(true); }, 260);
      }, false);
    }
    var mini = q('.rkcap-mini', cap);
    if (mini) mini.setAttribute('aria-expanded', cap.classList.contains('is-folded') ? 'false' : 'true');
  }
  function capTick() {
    var cap = $('rk-cap');
    if (!cap) return;
    ensureMini();
    /* 캡슐이 안 보이는 화면에서도 접힘 상태는 늘 맞춰 둔다 */
    var want = folded();
    var has = cap.classList.contains('is-folded');
    if (want !== has) {
      try { cap.classList.toggle('is-folded', want); } catch (e) {}
      try { document.body.classList.toggle('rk-cap-fold796', want); } catch (e2) {}
      var mini = q('.rkcap-mini', cap);
      if (mini) mini.setAttribute('aria-expanded', want ? 'false' : 'true');
    }
  }

  /* ── ③ 공개 관제 지도 크기 다시 재기 ───────────────────────────────────── */
  var mapT = 0;
  function fixMaps() {
    var root = $('rkpb-root');
    if (!root || root.hidden) return;
    var boxes = root.querySelectorAll('.leaflet-container');
    for (var i = 0; i < boxes.length; i++) {
      var el = boxes[i];
      try {
        if (el._leaflet_id && window.L && L.Map && L.Map.prototype) {
          /* Leaflet 은 지도 개체를 el._leaflet_events 로 들고 있지 않다 — 전역 목록이 없으므로
             크기만 다시 재도록 resize 이벤트를 한 번 흘려보낸다 */
        }
      } catch (e) {}
    }
    try { window.dispatchEvent(new Event('resize')); } catch (e2) {}
  }
  function watchPub() {
    if (mapT) return;
    mapT = setInterval(function () {
      var root = $('rkpb-root');
      if (root && !root.hidden) fixMaps();
    }, 1200);
  }

  /* ── 시계 ─────────────────────────────────────────────────────────────── */
  function tick() {
    try { markPanes(); } catch (e0) {}
    try { capTick(); } catch (e1) {}
    try { watchPub(); } catch (e2) {}
  }
  function boot() {
    try { document.body.classList.toggle('rk-cap-fold796', folded()); } catch (e) {}
    tick();
    setInterval(tick, 900);
  }
  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (e) {}
  } else { boot(); }

  window.rkV796b = {
    setFold: setFold,
    folded: folded,
    state: function () {
      var cap = $('rk-cap');
      return {
        cap: !!cap, fold: !!(cap && cap.classList.contains('is-folded')),
        mini: !!q('.rkcap-mini', cap || document.createElement('div')),
        small: [...document.querySelectorAll('#rkla-live-panes .rk3d-pane')].map(p => p.classList.contains('rk3d-small'))
      };
    }
  };
})();
