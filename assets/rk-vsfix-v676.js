/* ══════════════════════════════════════════════════════════════════════════
   v676 (사장님 지시 #103153) — 대화방 분할(3 실시간 위치 등) 화면 정리
     1) 상단에 떠서 페이지 탭(3 제휴·입점 / 4 관리·안내 / X)을 덮던
        [전체화면] [← 분할로 복귀] (#rk-stage-bar)를 → 확대한 카드 머리줄 안으로 옮긴다.
     2) 하단 좌측에 떠서 카메라 버튼·"글로 적어도 됩니다" 입력창을 덮던
        [← 분할로 복귀] (#vs-tv-ret · #rk-cell-ret) → 머리줄 안 [← 분할로 복귀]가 생기면 숨긴다.
        (#rk-vs[data-rk-stage="1"] 로 표시 → CSS 가 숨김)
   이모지 금지 — 기존 버튼/아이콘 그대로, 위치만 옮긴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkVsFix676) return;
  window.__rkVsFix676 = 1;

  function vis(el) {
    if (!el || el.hidden) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function soloPane() {
    var wall = document.getElementById('vs-wall');
    if (!wall) return null;
    for (var i = 0; i < wall.children.length; i++) {
      var k = wall.children[i];
      if (!k.classList || !k.classList.contains('vs-tv')) continue;
      /* 전체화면일 때 다른 칸은 오른쪽 아래 작은 창(rk-pip)으로 남는다 — 그 칸 머리줄은 숨김이라 건너뜀 */
      if (k.classList.contains('rk-pip') || k.classList.contains('rk-tuck')) continue;
      if (!vis(k)) continue;
      var hd0 = k.querySelector('.vs-tv-hd');
      if (!hd0 || !vis(hd0)) continue;
      return k;
    }
    return null;
  }
  function tick() {
    var vs = document.getElementById('rk-vs');
    if (!vs) return;
    var sb = document.getElementById('rk-stage-bar');
    if (!sb) return;
    var on = !sb.hidden;
    if (on) vs.setAttribute('data-rk-stage', '1'); else vs.removeAttribute('data-rk-stage');
    if (!on) {
      /* 단계가 끝나면 원래 자리(#rk-vs 바로 아래)로 돌려놓는다 */
      if (sb.parentNode !== vs && sb.parentNode) {
        try { vs.appendChild(sb); } catch (e0) {}
      }
      return;
    }
    var pane = soloPane(); if (!pane) return;
    var hd = pane.querySelector('.vs-tv-hd'); if (!hd) return;
    if (sb.parentNode === hd) return;
    try {
      var grow = hd.querySelector('.vs-tv-grow');
      hd.insertBefore(sb, grow ? grow.nextSibling : null);
    } catch (e1) {}
  }

  try {
    var t = null;
    function soon() { if (t) return; t = setTimeout(function () { t = null; try { tick(); } catch (e) {} }, 60); }
    var vs0 = document.getElementById('rk-vs');
    if (vs0 && window.MutationObserver) {
      try {
        new MutationObserver(soon).observe(vs0, { attributes: true, attributeFilter: ['data-rklay', 'data-rkfull', 'data-rk-stage', 'hidden', 'class'], subtree: true, childList: true });
      } catch (e2) {}
    }
    setInterval(function () { try { tick(); } catch (e3) {} }, 450);
    if (document.readyState !== 'loading') soon();
    else document.addEventListener('DOMContentLoaded', soon);
  } catch (e4) {}
})();
