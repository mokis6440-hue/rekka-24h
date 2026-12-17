/* ══════════════════════════════════════════════════════════════════════════
   v711 — 앱 자동 업데이트 + 1번 메인 모니터 상단 한 줄 신기능 안내
     · 새 버전으로 처음 열리면(저장된 판본과 다르면) 1번 메인 모니터(.gt-stage)
       맨 위에 "새로워졌어요: ○○○ 업데이트 완료" 한 줄을 약 6.5초 조용히 띄운다.
     · 같은 판본에서는 다시 뜨지 않는다(localStorage rk_seen_ver_v1).
     · 화면 터치·채널·버튼을 가리지 않는다(pointer-events:none, 상단 LIVE·소리줄 아래).
     · 이모지 금지 규칙 — 그림문자 대신 SVG 반짝임 아이콘만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkUpd711) return;
  window.__rkUpd711 = 1;

  var VER = 'v786';
  var MSG = '새로워졌어요: 스마트폰처럼 — 톡은 탄력, 0.4초 꾹 누르면 칸이 들썩이며 자리를 바꾸고(못 놓으면 스프링 복귀), 모니터를 손으로 아래로 늘리면 바둑판이 2 → 4 → 6 → 8칸으로 저절로 늘어납니다. 두 손가락으로 오므리면 칸이 늘고 벌리면 커져요. 위쪽 제목줄을 아래로 쓸어내리면 최근 본 창이 부채꼴 독으로 모이고, 방마다 기본 화면도 다릅니다(유리 폴더·레키 TV·멀티 관제 1:2/1:4)';
  var KEY = 'rk_seen_ver_v1';
  var SHOW_MS = 6500;
  var SVG_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">'
    + '<path d="M12 2.2l2.2 6.1 6.1 2.2-6.1 2.2L12 18.8l-2.2-6.1-6.1-2.2 6.1-2.2L12 2.2Z"/>'
    + '<path d="M19.2 15.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" opacity=".85"/></svg>';

  function addCss() {
    if (document.getElementById('rk-upd711-css')) return;
    var st = document.createElement('style');
    st.id = 'rk-upd711-css';
    st.textContent =
      '#rk-upd-banner{position:absolute;left:50%;top:34px;transform:translateX(-50%) translateY(-6px);z-index:85;'
      + 'display:flex;align-items:center;gap:5px;max-width:calc(100% - 18px);box-sizing:border-box;'
      + 'padding:6px 12px;border-radius:999px;background:linear-gradient(135deg,rgba(14,116,144,.95),rgba(2,132,199,.95));'
      + 'color:#fff;font-size:11.5px;font-weight:800;line-height:1.25;letter-spacing:-.2px;white-space:nowrap;'
      + 'overflow:hidden;pointer-events:none;opacity:0;transition:opacity .35s ease,transform .35s ease;'
      + 'box-shadow:0 6px 16px rgba(2,132,199,.35),inset 0 0 0 1px rgba(255,255,255,.28);'
      + 'font-family:Pretendard,"Noto Sans KR",-apple-system,BlinkMacSystemFont,system-ui,sans-serif}'
      + '#rk-upd-banner.on{opacity:1;transform:translateX(-50%) translateY(0)}'
      + '#rk-upd-banner.float{position:fixed;top:12px;left:50%;z-index:9999;max-width:calc(100vw - 240px)}'
      + '#rk-upd-banner svg{flex:0 0 auto;width:14px;height:14px;color:#FDE68A}'
      + '#rk-upd-banner span{min-width:0;overflow:hidden;text-overflow:ellipsis}'
      + '@media (prefers-reduced-motion:reduce){#rk-upd-banner{transition:none}}';
    (document.head || document.documentElement).appendChild(st);
  }

  var hideT = 0, waitT = 0;
  function hide() {
    var el = document.getElementById('rk-upd-banner');
    if (hideT) { try { clearTimeout(hideT); } catch (e0) {} hideT = 0; }
    if (!el) return;
    el.classList.remove('on');
    setTimeout(function () { try { if (el && el.parentNode && !el.classList.contains('on')) el.parentNode.removeChild(el); } catch (e1) {} }, 420);
  }
  function show(force) {
    try {
      var stage = document.querySelector('#rk-gate .gt-stage');
      if (!stage) return false;
      addCss();
      /* PC 와이드 화면처럼 1번 메인 모니터(.gt-stage)가 접혀 안 보일 때는
         깔끔한 상단 토스트 바로 같은 한 줄을 띄운다 */
      var vis = false;
      try { var sr = stage.getBoundingClientRect(); vis = sr.width > 40 && sr.height > 40; } catch (eSR) {}
      var el = document.getElementById('rk-upd-banner');
      if (!el) {
        el = document.createElement('div');
        el.id = 'rk-upd-banner';
        el.setAttribute('role', 'status');
        el.setAttribute('aria-live', 'polite');
        el.innerHTML = SVG_SPARK + '<span></span>';
      }
      if (vis) {
        el.classList.remove('float');
        if (el.parentNode !== stage) stage.appendChild(el);
      } else {
        el.classList.add('float');
        if (el.parentNode !== document.body) document.body.appendChild(el);
      }
      var sp = el.querySelector('span');
      if (sp) sp.textContent = MSG;
      /* 강제로 다시 띄울 때도 한 번 더 애니메이션이 보이도록 */
      el.classList.remove('on');
      void el.offsetWidth;
      requestAnimationFrame(function () { try { el.classList.add('on'); } catch (e2) {} });
      if (hideT) { try { clearTimeout(hideT); } catch (e3) {} }
      hideT = setTimeout(hide, SHOW_MS);
      if (force) { try { localStorage.setItem(KEY, VER); } catch (e4) {} }
      return true;
    } catch (e) { return false; }
  }

  function gateVisible() {
    var g = document.getElementById('rk-gate');
    if (!g || g.hidden) return false;
    try { var cs = getComputedStyle(g); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } catch (e0) {}
    return !!g.querySelector('.gt-stage');
  }

  var shown = false;
  function maybe() {
    if (shown) return;
    if (!gateVisible()) return;
    shown = true;
    if (waitT) { try { clearInterval(waitT); } catch (e0) {} waitT = 0; }
    show(false);
  }

  try {
    var seen = '';
    try { seen = localStorage.getItem(KEY) || ''; } catch (e1) { seen = ''; }
    if (seen !== VER) {
      try { localStorage.setItem(KEY, VER); } catch (e2) {}
      waitT = setInterval(maybe, 300);
      setTimeout(maybe, 600);
      setTimeout(function () { if (waitT) { try { clearInterval(waitT); } catch (e3) {} waitT = 0; } }, 45000);
    }
  } catch (eTop) {}

  window.rkUpd711 = { ver: VER, text: MSG, show: show, hide: hide, key: KEY };
})();
