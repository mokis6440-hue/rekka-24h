/* ══════════════════════════════════════════════════════════════════════════
   v816i — 29차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·worker.js 배포 금지)
     ④ 자동인식 카메라 복사 버튼 문구 고정 안전망
        · 빈 화면        : «자동 저장 · 복사»
        · 글자 저장 완료 : «자동 저장됨 · 복사»
        원본 로직은 assets/rk-docscan-v655.js markSaved() 에서 고쳤고,
        이 스크립트는 캐시에 남은 옛 스크립트가 섞여 «복사» 만 다시 보이는 경우까지
        덮어 고정한다. (#rkd-scan 은 닫힘/다시 열기 때 새로 생길 수 있어
         body 의 childList 로 새 패널까지 따라간다)
     ①~③ 은 rk-v816i.css · talk-mode.js(PF_HIDDEN_KEYS) · rk-dispatch-v815t.js(SYMS) 에서 처리
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816i) return;
  var SAVE_ON = '자동 저장됨 · 복사', SAVE_OFF = '자동 저장 · 복사';
  var moRoot = null, rootEl = null;
  function norm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function fixCopyBtn() {
    var b = null;
    try { b = document.getElementById('rkscan-copy'); } catch (e0) { b = null; }
    if (!b) return;
    var on = b.classList.contains('is-saved') || b.getAttribute('data-saved') === '1';
    var cur = norm(b.textContent);
    if (on) {
      if (cur !== SAVE_ON) b.innerHTML = '<i class="rkscan-savedot" aria-hidden="true"></i>' + SAVE_ON;
    } else if (cur !== SAVE_OFF) {
      b.textContent = SAVE_OFF;
    }
  }
  function watchRoot() {
    var r = null;
    try { r = document.getElementById('rkd-scan'); } catch (e1) { r = null; }
    if (r !== rootEl || (r && !moRoot)) {
      if (moRoot) { try { moRoot.disconnect(); } catch (e2) {} moRoot = null; }
      rootEl = r;
      if (r && window.MutationObserver) {
        try {
          moRoot = new MutationObserver(fixCopyBtn);
          moRoot.observe(r, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-saved'] });
        } catch (e3) { moRoot = null; }
      }
    }
    fixCopyBtn();
  }
  /* ③-b 홈 카드 제목 자동 맞춤 — 카드 안에 제목 1줄이 말줄임 없이 꽉 차게 (cctv 는 CSS 2줄 규칙 유지) */
  function fitTitles() {
    try {
      var els = document.querySelectorAll('#pfDeck .tr-pf-card .tr-pf-lb b');
      for (var i = 0; i < els.length; i++) {
        var b = els[i];
        var card = b.closest ? b.closest('.tr-pf-card') : null;
        if (!card || card.getAttribute('data-pf') === 'cctv') continue;
        if (!b.offsetParent && (!card.getClientRects || card.getClientRects().length === 0)) continue;
        b.style.removeProperty('font-size');
        var fs = parseFloat(getComputedStyle(b).fontSize) || 14;
        b.style.fontSize = fs + 'px';
        var guard = 0;
        while (b.scrollWidth > b.clientWidth + 0.5 && fs > 8 && guard < 30) {
          fs -= 0.5; b.style.fontSize = fs + 'px'; guard++;
        }
      }
    } catch (e5) {}
  }
  var deckMO = null, deckEl = null;
  function watchDeck() {
    fitTitles();
    if (!window.MutationObserver) return;
    try {
      var d = document.getElementById('pfDeck');
      if (d === deckEl && deckMO) return;
      if (deckMO) { try { deckMO.disconnect(); } catch (e6) {} deckMO = null; }
      deckEl = d;
      if (d) {
        deckMO = new MutationObserver(function () { fitTitles(); });
        deckMO.observe(d, { subtree: true, attributes: true, attributeFilter: ['class', 'data-pf-pos'] });
      }
    } catch (e7) {}
  }
  function boot() {
    watchRoot();
    watchDeck();
    try { setTimeout(fitTitles, 350); setTimeout(fitTitles, 1100); } catch (e8) {}
    try { window.addEventListener('resize', fitTitles); } catch (e9) {}
    if (window.MutationObserver && document.body) {
      try {
        new MutationObserver(function () { watchRoot(); watchDeck(); }).observe(document.body, { childList: true });
      } catch (e4) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.__rk816i = { version: '816i', saveOn: SAVE_ON, saveOff: SAVE_OFF, fix: fixCopyBtn };
})();
