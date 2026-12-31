/*! rk-v914-icon.js — v914 (150번) 최신형 아이콘 재적용
   · 카메라 화면 하단 [갤러리]·[메뉴] 버튼이 v8881(rk-cam112) 미니멀 라인 SVG 로 덮어써져
     사장님이 «옛 선 아이콘»이라고 본 상태 → v884 최신형 «색 유리 타일» SVG(rk-cam-gal · rk-cam-menu)로 되돌린다.
   · 내 정보 프로필 사진(사진 촬영·갤러리·직접) 아이콘은 rk-v896-vault101.js 에서 최신형 스프라이트 사용(#rk914Sprite).
   · «보류»된 17번(88번 독자 아이콘 2단계 전체 적용) 세트는 접목하지 않는다. */
(function () {
  'use strict';
  if (window.__rk914ico) return;
  var S = { n: 0, ticks: 0 };

  function setIco(el, sym, vb, cls, label) {
    if (!el) return;
    el.innerHTML = '<svg class="' + (cls || 'rk914-cam-ico') + '" viewBox="' + (vb || '0 0 48 48') + '" aria-hidden="true" focusable="false"><use href="#' + sym + '"></use></svg>'
      + (label != null ? '<span>' + label + '</span>' : '');
    el.setAttribute('data-rk914-ico', '1');
    el.setAttribute('data-rk112-ico', '1');   /* rk-cam112 라인 SVG 재덮어쓰기 차단 */
    el.setAttribute('data-rkcr-icon', '1');   /* v884 컬러 스프라이트 재주입 차단(같은 그림이라 무방) */
    S.n++;
  }

  function tick() {
    S.ticks++;
    try {
      var gal = document.getElementById('rk860zGal');
      if (gal && gal.getAttribute('data-rk914-ico') !== '1') setIco(gal, 'rk-cam-gal', '0 0 48 48', 'rk914-cam-ico', '갤러리');
      var mb = document.getElementById('rk860zMenuBtn');
      if (mb && mb.getAttribute('data-rk914-ico') !== '1') setIco(mb, 'rk-cam-menu', '0 0 48 48', 'rk914-cam-ico', '메뉴');
    } catch (e) {}
  }

  setInterval(tick, 350);
  try { document.addEventListener('click', function () { setTimeout(tick, 60); }, true); } catch (e0) {}

  window.__rk914ico = {
    ver: '914', tick: tick,
    state: function () { return { n: S.n, ticks: S.ticks, sprite: !!document.getElementById('rk914Sprite') }; }
  };
})();
