/* v816g — 27차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 안 함 · worker.js 배포 금지)
   · 구현 본체:
       ① 주소 복사 알림 띠(숫자 좌표 없이 주소 글만 · 밝은 반투명 슬림 띠) → assets/talk-mode.js copyMapCoord + rk-v816g.css
       ② 홈 «공지사항 TV» 카드 옆으로 밀렸을 때 대표 썸네일 <img> 유지 → talk-mode.js pfCardHtml + rk-v816g.css
       ③ «바로출동요청» 카드 문구(원터치 / 바로출동요청 / 위치기반서비스) → talk-mode.js HOME_SET_CARDS
       ④ 멀티 고속도로 CCTV 1·2 중복 제거(road=hw 보강 · id/URL/이름/좌표 중복 제거) → talk-mode.js mmCctvSplit/mmCctvHwPick
       ⑤ 레키 핀 위 «누르면 바로 출동합니다» 말풍선(바로출동 지도 · 멀티 지도) → talk-mode.js gnDrawMap/mmMiniMapHtml + rk-v816g.css
       ⑥ 바로출동 모든 시트·팝업·단계 화면 맑은 밝은 반투명 유리 + 연한 막(.08 이하) → rk-v816g.css
   · 이 파일: 말풍선 누락 보강(MutationObserver) · 버전 표식(data-rk816g) · 상태 창
*/
(function () {
  'use strict';
  var BUBBLE_TX = '누르면 바로 출동합니다';
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }

  /* ⑤ 말풍선 보강 — 지도가 다시 그려지거나(innerHTML 교체) 멀티 타일이 늦게 붙어도 항상 «누르면 바로 출동합니다» */
  function ensureBubbles() {
    try {
      var pin = document.getElementById('gnPin');
      if (pin && pin.parentNode) {
        var wrap = pin.parentNode;
        if (!wrap.querySelector('.gn-pin-bubble')) {
          var b = document.createElement('span');
          b.className = 'gn-pin-bubble'; b.id = 'gnPinBubble'; b.setAttribute('aria-hidden', 'true');
          b.textContent = BUBBLE_TX;
          if (pin.nextSibling) wrap.insertBefore(b, pin.nextSibling); else wrap.appendChild(b);
        }
      }
      $$('.tr-mm-tile[data-kind="gonow"] .tr-mm-map').forEach(function (m) {
        if (!m.querySelector('.tr-mm-pin-bubble')) {
          var pb = document.createElement('span');
          pb.className = 'tr-mm-pin-bubble'; pb.setAttribute('aria-hidden', 'true');
          pb.textContent = BUBBLE_TX;
          m.appendChild(pb);
        }
      });
      try {
        var gb = $('.gn-pin-bubble'), mb = $('.tr-mm-pin-bubble');
        window.__rk816gBubbles = {
          main: gb ? { text: (gb.textContent || '').trim(), w: Math.round(gb.getBoundingClientRect().width), h: Math.round(gb.getBoundingClientRect().height) } : null,
          multi: mb ? { text: (mb.textContent || '').trim(), w: Math.round(mb.getBoundingClientRect().width), h: Math.round(mb.getBoundingClientRect().height) } : null,
          at: Date.now()
        };
      } catch (e1) {}
    } catch (e0) {}
  }
  var t = 0;
  function schedule() { if (t) return; t = setTimeout(function () { t = 0; ensureBubbles(); }, 80); }
  function init() {
    try { var root = document.getElementById('talkRoot'); if (root) root.setAttribute('data-rk816g', '1'); } catch (e1) {}
    try { window.__rkVersion = window.__rkVersion || '816g'; } catch (e2) {}
    try {
      window.__rk816g = {
        version: '816g', at: Date.now(),
        features: ['addr-copy-toast-text-only', 'notice-tv-side-thumb-img', 'dispatch-card-wording',
          'hw-cctv-dedupe', 'rekki-pin-bubble', 'dispatch-glass-sheets']
      };
    } catch (e3) {}
    ensureBubbles();
    try {
      window.addEventListener('load', ensureBubbles);
      var mo = new MutationObserver(function () { schedule(); });
      mo.observe(document.body, { childList: true, subtree: true });
      setInterval(ensureBubbles, 1200);
    } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.__rk816gEnsure = ensureBubbles;
})();
