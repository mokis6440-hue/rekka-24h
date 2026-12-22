/* ══════════════════════════════════════════════════════════════════════════════
   v816j — 30차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·worker.js 배포 금지)
     · 구현 본체:
         ① 지도 위 오버레이 30~42% 반투명 유리 통일 → assets/rk-v816j.css
         ② «내 차 정보» 사진 즉시 자동 저장 + «저장됨» 배지·썸네일·라이트박스·삭제
            → assets/talk-mode.js (suPhotoAutoSave · suPhotoPrevHtml · openPhotoViewer 재사용)
         steering #152855 — 홈 카드 5/10 «견인요금계산기» (set:docs)
         steering #152886 — 홈 카드 6/10 «유튜브공식채널» (set:rest) → 탭 시 «공식채널 · 제보영상» 단일 전체화면
     · 이 파일: 새 긴 제목 2장이 카드 폭에 1줄로 깔끔히 맞도록 v816i fitTitles 재실행(resize) 보강 ·
                버전 표식(window.__rk816j) · 사진 자동 저장 상태 확인용 창구
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816j) return;

  /* 새 제목(견인요금계산기 · 유튜브공식채널)이 카드 폭에 넘쳐 «…» 로 잘리지 않게
     v816i 의 fitTitles(resize 리스너)를 여러 시점에 다시 돌린다 — 카드 렌더·폰트 적용 뒤 */
  function refit() {
    try { window.dispatchEvent(new Event('resize')); } catch (e0) {}
  }
  /* 직접 안전망 — v816i 가 없더라도 긴 제목 2장만은 말줄임 0 으로 맞춘다 */
  function fitLongTitles() {
    try {
      var cards = document.querySelectorAll('#pfDeck .tr-pf-card');
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i]; var k = c.getAttribute('data-pf');
        if (k !== 'set:docs' && k !== 'set:rest') continue;
        var b = c.querySelector('.tr-pf-lb b'); if (!b) continue;
        if (!b.offsetParent && (!c.getClientRects || c.getClientRects().length === 0)) continue;
        if (!b.style.getPropertyValue('font-size')) {
          var fs0 = parseFloat(getComputedStyle(b).fontSize) || 14;
          b.style.fontSize = fs0 + 'px';
        }
        var fs = parseFloat(b.style.fontSize) || 14;
        var guard = 0;
        b.style.whiteSpace = 'nowrap';
        while (b.scrollWidth > b.clientWidth + 0.5 && fs > 8 && guard < 40) {
          fs -= 0.5; b.style.fontSize = fs + 'px'; guard++;
        }
      }
    } catch (e1) {}
  }
  var timers = [];
  function schedule() {
    refit(); fitLongTitles();
    var d = [120, 480, 1100, 2200];
    for (var i = 0; i < d.length; i++) {
      (function (ms) { timers.push(setTimeout(function () { refit(); fitLongTitles(); }, ms)); })(d[i]);
    }
  }
  function init() {
    try { var root = document.getElementById('talkRoot'); if (root) root.setAttribute('data-rk816j', '1'); } catch (e2) {}
    try {
      window.__rk816j = {
        version: '816j', at: Date.now(),
        glass: { light: 'rgba(255,255,255,.34~.44)', dark: 'rgba(15,23,42,.38~.48)' },
        labels: { 'set:docs': '견인요금계산기', 'set:rest': '유튜브공식채널' },
        features: ['map-glass-30-42', 'signup-photo-autosave', 'home-docs-title', 'home-rest-youtube-full', 'rest-single-offsheet']
      };
    } catch (e3) {}
    schedule();
    try {
      window.addEventListener('load', schedule);
      if (window.MutationObserver && document.getElementById('pfDeck')) {
        var t = 0;
        new MutationObserver(function () {
          if (t) return;
          t = setTimeout(function () { t = 0; refit(); fitLongTitles(); }, 120);
        }).observe(document.getElementById('pfDeck'), { childList: true, attributes: true, attributeFilter: ['class', 'data-pf-pos'] });
      }
    } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.__rk816jRefresh = schedule;
})();
