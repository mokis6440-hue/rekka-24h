/* ══════════════════════════════════════════════════════════════════════════
   v789 — 「관리자」 단추를 미인증 상태에서 누르면 레키가 먼저 경고한다 (사장님 지시 2026-12-18)
     · 레키 얼굴 + 「관리자 전용 구역이에요! 관리자 비밀번호 또는 전용 코드를 입력해 주세요」
     · 약 2.2초 경고한 뒤 잠금 입력창(openAdminSheet)이 저절로 열린다
     · 경고 중에는 화면을 가리지 않는다(위쪽에 잠깐 떠 있다 사라짐)
     · 쓰는 법:  window.rkAdminWarn()                 — 경고 후 잠금창
                window.rkAdminWarn(function(){ ... }) — 경고 후 다른 일
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.rkAdminWarn) return;

  var TTL = '잠깐! 여기는 관리자 전용 구역이에요!';
  var MSG = '비밀번호가 없으면 못 들어가요! 관리자 비밀번호 또는 전용 코드를 넣어 주세요.';
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M12 3.2 2.9 19.4h18.2L12 3.2Z"/><path d="M12 9.4v4.6"/><circle cx="12" cy="16.9" r="1"/></svg>';

  function css() {
    if (document.getElementById('rk-adm-warn-css')) return;
    var st = document.createElement('style');
    st.id = 'rk-adm-warn-css';
    st.textContent =
      '#rk-adm-warn{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));z-index:100007;'
      + 'transform:translateX(-50%) translateY(-14px);opacity:0;pointer-events:none;'
      + 'display:flex;align-items:center;gap:9px;width:min(430px,calc(100vw - 24px));max-width:min(430px,calc(100vw - 24px));box-sizing:border-box;'
      + 'padding:10px 13px;border-radius:16px;border:1.5px solid rgba(254,205,211,.95);'
      + 'background:linear-gradient(160deg,rgba(255,247,248,.98),rgba(255,231,235,.97));'
      + 'box-shadow:0 14px 32px -12px rgba(120,10,30,.45),0 0 0 2.5px rgba(225,29,72,.55),inset 0 1px 0 rgba(255,255,255,.9);'
      + 'font-family:Pretendard,"Noto Sans KR",system-ui,-apple-system,sans-serif;'
      + 'transition:opacity .22s ease,transform .26s cubic-bezier(.2,.8,.2,1)}'
      + '#rk-adm-warn.on{opacity:1;transform:translateX(-50%) translateY(0);animation:rkawShake .42s ease-in-out 2}'
      + '@keyframes rkawShake{0%,100%{margin-left:0}15%{margin-left:-5px}30%{margin-left:5px}45%{margin-left:-4px}'
      + '60%{margin-left:4px}75%{margin-left:-2px}}'
      + '#rk-adm-warn .rkaw-rk{flex:0 0 auto;width:64px;height:54px;border-radius:12px;overflow:hidden;'
      + 'background:linear-gradient(180deg,#eaf7ff,#d6ecff);box-shadow:0 0 0 2px rgba(225,29,72,.6),0 4px 10px rgba(120,10,30,.22)}'
      + '#rk-adm-warn .rkaw-rk video,#rk-adm-warn .rkaw-rk img{width:100%;height:100%;object-fit:contain;'
      + 'object-position:50% 100%;display:block}'
      + '#rk-adm-warn .rkaw-rk img[hidden]{display:none!important}'
      + '#rk-adm-warn .rkaw-tx{min-width:0;display:flex;flex-direction:column;gap:1px}'
      + '#rk-adm-warn .rkaw-tx b{font-size:12.5px;font-weight:900;color:#9f1239;letter-spacing:-.3px;'
      + 'display:flex;align-items:center;gap:4px}'
      + '#rk-adm-warn .rkaw-tx b svg{width:13px;height:13px;flex:0 0 auto;color:#e11d48}'
      + '#rk-adm-warn .rkaw-tx i{font-style:normal;font-size:11.5px;font-weight:800;color:#881337;'
      + 'letter-spacing:-.2px;line-height:1.42;word-break:keep-all}'
      + '#rk-adm-warn .rkaw-snd{margin-top:4px;align-self:flex-start;height:24px;padding:0 9px;border-radius:999px;'
      + 'border:1px solid rgba(225,29,72,.55);background:#fff;color:#9f1239;font-family:inherit;font-size:10.5px;font-weight:900;'
      + 'letter-spacing:-.2px;cursor:pointer;box-shadow:0 2px 6px rgba(120,10,30,.18);pointer-events:auto}'
      + '#rk-adm-warn .rkaw-snd[hidden]{display:none!important}'
      + '@media (prefers-reduced-motion:reduce){#rk-adm-warn{transition:none}}';
    (document.head || document.documentElement).appendChild(st);
  }

  function show() {
    css();
    var d = document.getElementById('rk-adm-warn');
    if (!d) {
      d = document.createElement('div');
      d.id = 'rk-adm-warn';
      d.setAttribute('role', 'alert');
      d.setAttribute('aria-live', 'assertive');
      d.innerHTML = '<span class="rkaw-rk"><video id="rkaw-v" src="assets/rekki-mascot/04_cheer_beacon.mp4" loop '
        + 'playsinline preload="auto" aria-hidden="true"></video>'
        + '<img src="assets/rekki-mascot/rekki_hair_official.webp?v=600" alt="" hidden '
        + 'onerror="this.onerror=null;this.src=\'assets/rekki-mascot/rekki_hair_official.webp\'"></span>'
        + '<span class="rkaw-tx"><b>' + SVG + TTL + '</b><i>' + MSG + '</i>'
        + '<button type="button" id="rkaw-snd" class="rkaw-snd" hidden>🔊 소리 켜기</button></span>';
      (document.body || document.documentElement).appendChild(d);
      var sb0 = document.getElementById('rkaw-snd');
      if (sb0) sb0.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (eS0) {}
        var vv = document.getElementById('rkaw-v');
        if (vv) { try { vv.muted = false; vv.volume = 0.9; var pp = vv.play(); if (pp && pp['catch']) pp['catch'](function () {}); } catch (eS1) {} }
        sb0.hidden = true;
      });
    }
    var vid = document.getElementById('rkaw-v');
    var sb = document.getElementById('rkaw-snd');
    if (vid) {
      if (!vid.__rkawBound) {
        vid.__rkawBound = 1;
        vid.addEventListener('error', function () {
          vid.hidden = true;
          var im = vid.parentNode && vid.parentNode.querySelector('img');
          if (im) im.hidden = false;
        });
      }
      if (sb) sb.hidden = true;
      /* v807i — 레키 경고 접근 영상 목소리: 그동안 muted 속성이 박혀 있어 소리가 안 나왔다.
         · 기본은 소리 켬(muted=false, volume 0.9) · 터치 직후 재생이면 그대로 소리 나옴
         · 브라우저가 소리 켠 자동재생을 막으면 무음으로 먼저 틀고 [🔊 소리 켜기] 버튼을 보여 준다 */
      try { vid.muted = false; vid.defaultMuted = false; vid.volume = 0.9; } catch (eM0) {}
      try {
        vid.currentTime = 0;
        var pr = vid.play();
        if (pr && pr['catch']) pr['catch'](function () {
          try {
            vid.muted = true; var p2 = vid.play(); if (p2 && p2['catch']) p2['catch'](function () {});
            if (sb) sb.hidden = false;
          } catch (eM1) {}
        });
      } catch (e0) {}
    }
    /* 다시 떠도 애니메이션이 살아나게 */
    d.classList.remove('on');
    void d.offsetWidth;
    d.classList.add('on');
    if (show.t) clearTimeout(show.t);
    show.t = setTimeout(function () { try { d.classList.remove('on'); } catch (e0) {} }, 2200);
  }

  window.rkAdminWarn = function (after) {
    show();
    setTimeout(function () {
      if (typeof after === 'function') { try { after(); } catch (e) {} return; }
      try { if (typeof window.openAdminSheet === 'function') window.openAdminSheet(); } catch (e2) {}
    }, 900);
  };
})();
