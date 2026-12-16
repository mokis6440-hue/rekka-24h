/* ══════════════════════════════════════════════════════════════════════════
   v655 (사장님 지시) — 메뉴 [▷ 바로 실행]을 누를 때마다 레키가 인사하고
   오른쪽 아래 [레키] 단추 자리로 날아가 앉는 입장 연출.
     1단계 0.0 ~ 1.0초 : 화면 가운데에 뽕! 하고 크게 나타나 손인사(반짝 링)
     2단계 1.0 ~ 1.6초 : 스르륵 작아지며 오른쪽 아래 [레키] 단추로 포물선을 그리며 내려와 안착
   · 안착 뒤에는 지금까지처럼 하단 내용과 겹치지 않게 CSS 여백(rk-clean-v655.css)이 받쳐 준다.
   · 이모지 금지 — 그림문자 없이 그림·도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkEntry655) return;
  window.__rkEntry655 = 1;
  /* v655 — 분홍 상단 바 잔존 방지: theme-color 를 밝은 톤으로 못 박는다 */
  try {
    var mt = document.querySelector('meta[name="theme-color"]');
    if (!mt) {
      mt = document.createElement('meta');
      mt.setAttribute('name', 'theme-color');
      document.head.appendChild(mt);
    }
    mt.setAttribute('content', '#EFF6FF');
  } catch (eTC) {}

  var IMG = 'assets/rekki-3d-body.png?v=655';
  var RUN = 0;

  function byId(id) { return document.getElementById(id); }
  function reduced() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }

  /* [레키] 단추가 지금 보이면 그 자리 — 안 보이면 늘 앉는 자리(오른쪽 아래)로 */
  function fabHome() {
    var f = byId('rk-all-mic');
    if (f) {
      try {
        var cs = getComputedStyle(f);
        if (cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity) > 0) {
          var r = f.getBoundingClientRect();
          if (r.width > 4 && r.height > 4) return {x: r.left + r.width / 2, y: r.top + r.height / 2, el: f};
        }
      } catch (e) {}
    }
    return {x: window.innerWidth - 50, y: window.innerHeight - 36, el: null};
  }

  function intro() {
    if (RUN || reduced()) return false;
    if (document.hidden) return false;
    RUN = 1;
    var box = document.createElement('div');
    box.id = 'rk-intro';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<span class="rki-burst"></span>'
      + '<div class="rki-say">레키 왔습니다!</div>'
      + '<img class="rki-lekki" src="' + IMG + '" alt="">';
    try { document.body.appendChild(box); } catch (e) { RUN = 0; return false; }
    var img = box.querySelector('.rki-lekki');
    var say = box.querySelector('.rki-say');
    var burst = box.querySelector('.rki-burst');

    /* ── 1단계 (0 ~ 1.0초) : 가운데에서 뽕! ────────────────────────────── */
    try {
      if (img && img.animate) {
        img.animate([
          {transform: 'translate(-50%,-50%) scale(.18) rotate(-8deg)', opacity: 0, offset: 0},
          {transform: 'translate(-50%,-57%) scale(1.22) rotate(5deg)', opacity: 1, offset: .42},
          {transform: 'translate(-50%,-50%) scale(1) rotate(0deg)', opacity: 1, offset: .72},
          {transform: 'translate(-50%,-52%) scale(1.04)', opacity: 1, offset: 1}
        ], {duration: 1000, easing: 'cubic-bezier(.22,.9,.3,1)', fill: 'forwards'});
      }
      if (burst && burst.animate) {
        burst.animate([
          {transform: 'translate(-50%,-50%) scale(1)', opacity: 0},
          {opacity: .85, offset: .28},
          {transform: 'translate(-50%,-50%) scale(28)', opacity: 0}
        ], {duration: 720, easing: 'ease-out'});
      }
      if (say && say.animate) {
        say.animate([
          {opacity: 0, transform: 'translate(-50%,66px) scale(.84)'},
          {opacity: 1, transform: 'translate(-50%,52px) scale(1)'}
        ], {duration: 440, delay: 190, fill: 'forwards', easing: 'cubic-bezier(.2,1.2,.4,1)'});
      }
    } catch (e1) {}

    /* ── 2단계 (1.0 ~ 1.6초) : 오른쪽 아래 [레키] 자리로 포물선 안착 ────── */
    setTimeout(function () {
      var home = fabHome();
      var sx = window.innerWidth / 2, sy = window.innerHeight * 0.46;
      var dx = Math.round(home.x - sx), dy = Math.round(home.y - sy);
      try { box.classList.add('out'); } catch (e2) {}
      try {
        if (say && say.animate) say.animate([{opacity: 1}, {opacity: 0}], {duration: 170, fill: 'forwards'});
      } catch (e3) {}
      try {
        if (img && img.animate) {
          img.animate([
            {transform: 'translate(-50%,-50%) translate(0px,0px) scale(1)', opacity: 1, offset: 0},
            {transform: 'translate(-50%,-50%) translate(' + Math.round(dx * .5) + 'px,' + (Math.round(dy * .3) - 42) + 'px) scale(.62)', opacity: 1, offset: .45},
            {transform: 'translate(-50%,-50%) translate(' + dx + 'px,' + dy + 'px) scale(.15)', opacity: .2, offset: 1}
          ], {duration: 620, easing: 'cubic-bezier(.36,.06,.5,1)', fill: 'forwards'});
        }
      } catch (e4) {}
      setTimeout(function () {
        try { box.remove ? box.remove() : box.parentNode.removeChild(box); } catch (e5) {}
        RUN = 0;
        /* 안착한 [레키] 단추가 톡 튀어 오른다 */
        var f = home.el || byId('rk-all-mic');
        if (f) {
          try {
            f.classList.remove('rk-landed');
            void f.offsetWidth;
            f.classList.add('rk-landed');
            setTimeout(function () { try { f.classList.remove('rk-landed'); } catch (e6) {} }, 520);
          } catch (e7) {}
        }
      }, 620);
    }, 1000);
    return true;
  }

  window.rkLekkiIntro = intro;

  /* 메뉴 안내 화면의 [▷ 바로 실행] — 누르는 그 순간 시작한다 */
  try {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('#rkm-run')) setTimeout(intro, 40);
    }, true);
  } catch (e0) {}
})();
