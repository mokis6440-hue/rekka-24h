/*! rk-v929-fix.js — v929 (248 P2-3 · 249-4) 레키 구슬(#rkOrb)이 오버레이를 가리지 않게 잠시 숨김 (로컬 전용)
   · 유리 폴더(전체 메뉴 64타일)가 열려 «긴급 비상콜» 타일을 덮던 문제
   · 가입 카드(#signupPanel)가 열려 입력 칸·버튼을 덮던 문제
   · 🔐 관리자 실행(#rk99Root) 빨간 구분선 위에 뜨던 문제 (CSS html.rk99-on 도 함께)
   · 작업관리실(#rk929Root) 위에 겹치지 않게
   → html.rk929-orbhide 클래스 하나로 rk-v929-workroom.css 가 #rkOrb 를 display:none */
(function () {
  'use strict';
  if (window.__rkV929Fix && window.__rkV929Fix.ver === '929') return;
  var VER = '929';
  var H = document.documentElement;
  var S = { ticks: 0, on: false, since: 0, changes: 0 };
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function vis(el) {
    try {
      if (!el) return false;
      var cs = getComputedStyle(el), r = el.getBoundingClientRect();
      return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05 && r.width > 1 && r.height > 1;
    } catch (e) { return false; }
  }
  function hideNow() {
    try {
      if (H.classList.contains('rk99-on') || H.classList.contains('rk929-on')) return true;
      var gp = id('glassPop'); if (gp && !gp.hidden && vis(gp)) return true;
      var su = id('signupPanel'); if (su && !su.hidden && vis(su)) return true;
    } catch (e) {}
    return false;
  }
  function tick() {
    S.ticks++;
    var on = hideNow();
    if (on !== S.on) {
      S.on = on; S.changes++;
      try { H.classList.toggle('rk929-orbhide', on); } catch (e0) {}
      if (on) S.since = Date.now();
      try { window.__rk929OrbHide = { on: on, at: Date.now(), n: S.changes }; } catch (e1) {}
    }
  }
  function init() {
    tick();
    try { setInterval(tick, 150); } catch (e0) {}
    setTimeout(tick, 400); setTimeout(tick, 1100);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rkV929Fix = {
    ver: VER,
    state: function () { return { ver: VER, ticks: S.ticks, hideOrb: S.on, changes: S.changes, cls: H.classList.contains('rk929-orbhide'), since: S.since }; },
    tick: tick
  };
})();
