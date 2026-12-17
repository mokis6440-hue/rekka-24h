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

  var MSG = '관리자 전용 구역이에요! 관리자 비밀번호 또는 전용 코드를 입력해 주세요';
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M12 3.2 2.9 19.4h18.2L12 3.2Z"/><path d="M12 9.4v4.6"/><circle cx="12" cy="16.9" r="1"/></svg>';

  function css() {
    if (document.getElementById('rk-adm-warn-css')) return;
    var st = document.createElement('style');
    st.id = 'rk-adm-warn-css';
    st.textContent =
      '#rk-adm-warn{position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top,0px));z-index:100007;'
      + 'transform:translateX(-50%) translateY(-14px);opacity:0;pointer-events:none;'
      + 'display:flex;align-items:center;gap:9px;max-width:min(430px,calc(100vw - 20px));box-sizing:border-box;'
      + 'padding:10px 13px;border-radius:16px;border:1.5px solid rgba(254,205,211,.95);'
      + 'background:linear-gradient(160deg,rgba(255,247,248,.98),rgba(255,231,235,.97));'
      + 'box-shadow:0 14px 32px -12px rgba(120,10,30,.45),inset 0 1px 0 rgba(255,255,255,.9);'
      + 'font-family:Pretendard,"Noto Sans KR",system-ui,-apple-system,sans-serif;'
      + 'transition:opacity .22s ease,transform .26s cubic-bezier(.2,.8,.2,1)}'
      + '#rk-adm-warn.on{opacity:1;transform:translateX(-50%) translateY(0)}'
      + '#rk-adm-warn .rkaw-rk{flex:0 0 auto;width:38px;height:38px;border-radius:50%;overflow:hidden;'
      + 'background:#e6f6ff;box-shadow:0 0 0 2px rgba(244,63,94,.35),0 3px 8px rgba(120,10,30,.18)}'
      + '#rk-adm-warn .rkaw-rk img{width:100%;height:100%;object-fit:cover;object-position:42% 34%;display:block}'
      + '#rk-adm-warn .rkaw-tx{min-width:0;display:flex;flex-direction:column;gap:1px}'
      + '#rk-adm-warn .rkaw-tx b{font-size:12px;font-weight:900;color:#9f1239;letter-spacing:-.3px;'
      + 'display:flex;align-items:center;gap:4px}'
      + '#rk-adm-warn .rkaw-tx b svg{width:13px;height:13px;flex:0 0 auto;color:#e11d48}'
      + '#rk-adm-warn .rkaw-tx i{font-style:normal;font-size:11px;font-weight:800;color:#881337;'
      + 'letter-spacing:-.2px;line-height:1.42;word-break:keep-all}'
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
      d.innerHTML = '<span class="rkaw-rk"><img src="assets/opt/rekki-3d-base-512.webp?v=600" alt="" '
        + 'onerror="this.onerror=null;this.src=\'assets/rekki-3d-base.png\'"></span>'
        + '<span class="rkaw-tx"><b>' + SVG + '잠깐! 관리자 전용이에요</b><i>' + MSG + '</i></span>';
      (document.body || document.documentElement).appendChild(d);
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
