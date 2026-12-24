/*! rk-v832.js — v832 미리보기 (v833·v834 로컬 수정: ① 홈 카드 파도 원복 · ② 톡방 파도 제거 · 로컬 전용 · 커밋·푸시·실서버 배포 금지 · worker.js 무수정)
   ① (v833 원복) 홈 카드 파도 — v832 의 ensureHomeWave(homeLayer·.rk832-wave 생성 · 카드 라벨 z-index 3 인라인) 완전 제거 → ea1c3ba(v831) 원래 홈 카드 그대로
   ② (v834 제거) 레키와 대화 톡방 파도 — #rk832TalkWave(ensureTalkWave·layoutTalkWave·talkLayer) 완전 제거 ·
      v832 가 숨겼던 동심원 파장(#rkListenWave)·답변끝 파장(#rkDoneWave)·물방울(.tr-foam) 숨김도 함께 걷어내 원래 톡방 그대로 복원
   ③ 바로출동 — 관제 배지 3단계 불빛(#rk832Lights: 1파랑→2황색→3빨강) · «레키 누르면 바로 출동» 말풍선 제거 ·
      내 위치 전송 시트 열림 중 뒤 버튼(지인 연락처·공유하기·내비 실행) 숨김(#goNow.rk832-sheet-open)
   ④ 외국인 대화 — TV 모니터·2상태 점등은 CSS(rk-v832.css) + rk-v816p.js 상태값(data-rec-side·data-speak-side)
   ⑤ 댓글 · 소통 창 — visualViewport 높이(--rk832-vvh·--rk832-vvtop) 실시간 반영 (자판 바로 위까지 빈 공간 0)
   검증용 API: window.__rk832.state() · sync()
*/
(function () {
  'use strict';
  if (window.__rk832 && window.__rk832.ver === '833') return;
  var VER = '833';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }

  /* ══ ① 홈 카드 파도 — v833 원복(제거됨 · ea1c3ba 원래 홈 카드 그대로) ═══════════ */
  /* ══ ② 톡방 파도 — v834 제거(원래 톡방 그대로 복원 · 동심원/물방울 숨김도 없음) ══ */

  /* ══ ③ 바로출동 — 3단계 불빛 · 말풍선 0 · 시트 열림 시 뒤 버튼 숨김 ════════════ */
  function syncDispatch() {
    var st = id('dvRadarStatus');
    if (st) {
      var li = id('rk832Lights');
      if (!li) {
        li = document.createElement('span'); li.className = 'rk832-lights'; li.id = 'rk832Lights';
        li.setAttribute('aria-hidden', 'true'); li.innerHTML = '<i></i><i></i><i></i>';
        st.insertBefore(li, st.firstChild);
      }
    }
    /* «레키 누르면 바로 출동» 말풍선 완전 제거 (단독 바로출동·멀티 2/3 포함) */
    qa('#gnPinBubble, .gn-pin-bubble, .tr-mm-pin-bubble').forEach(function (b) {
      try { if (b && b.parentNode) b.parentNode.removeChild(b); } catch (e0) {}
    });
    /* 내 위치 전송 시트 열림 중 — 뒤 버튼 비침/겹침 해소 */
    var g = id('goNow');
    if (g) {
      var sh = id('dvSheet'), bd = id('dvSheetBd');
      var open = !!(sh && !sh.hidden) || !!(bd && !bd.hidden);
      g.classList.toggle('rk832-sheet-open', open);
      try { window.__rk832SheetOpen = open; } catch (e1) {}
    }
  }

  /* ══ ⑤ 댓글 · 소통 창 — visualViewport(자판 열림) 높이 반영 ════════════════════ */
  function syncVV() {
    try {
      var vv = window.visualViewport;
      var h = vv ? vv.height : (window.innerHeight || 0);
      var t = vv ? vv.offsetTop : 0;
      if (h > 0) document.documentElement.style.setProperty('--rk832-vvh', Math.round(h) + 'px');
      document.documentElement.style.setProperty('--rk832-vvtop', Math.round(t || 0) + 'px');
      /* 자판이 올라와 시각영역이 낮으면(≈660px 미만) → 댓글창 위 영상·버튼·분석을 접어 «댓글·소통 창»을 자판 바로 위까지 채운다 */
      document.documentElement.classList.toggle('rk832-vv-short', h > 0 && h < 660);
    } catch (e0) {}
  }

  var ticks = 0, lastAt = 0;
  function sync() {
    try { ticks++; lastAt = now(); } catch (e0) {}
    try { syncDispatch(); } catch (e3) {}
    try { syncVV(); } catch (e4) {}
  }

  function init() {
    try { syncVV(); } catch (e0) {}
    try { sync(); } catch (e1) {}
    try { setInterval(sync, 350); } catch (e2) {}
    try {
      window.addEventListener('resize', function () { syncVV(); });
      window.addEventListener('scroll', syncVV, true);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function () { syncVV(); });
        window.visualViewport.addEventListener('scroll', syncVV);
      }
    } catch (e3) {}
    try { if (window.MutationObserver) { var mo = new MutationObserver(function () { try { sync(); } catch (e4) {} }); mo.observe(document.body, { childList: true, subtree: true }); } } catch (e5) {}
    try { window.__rkVersion = '833'; } catch (e6) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk832 = {
    ver: VER,
    sync: sync,
    state: function () {
      var deck = id('pfDeck');
      var cards = qa('.tr-pf-card', deck);
      var withWave = cards.filter(function (c) { return !!q(':scope > .rk832-wave', c); }).length;
      var eq = id('rkOEq');
      var eqCs = eq ? getComputedStyle(eq) : null;
      var lw = id('rkListenWave');
      var foam = q('.tr-foam');
      var st = id('dvRadarStatus'), tx = id('dvRadarTx');
      var g = id('goNow');
      return {
        homeCards: cards.length, homeWithWave: withWave,
        eqVisible: !!(eq && eqCs && eqCs.display !== 'none' && parseFloat(eqCs.height) > 0),
        talkWave: null,   /* v834 — 톡방 파도 제거 */
        listenWaveVisible: !!(lw && getComputedStyle(lw).display !== 'none' && parseFloat(getComputedStyle(lw).width) !== 0),
        foamVisible: !!(foam && getComputedStyle(foam).display !== 'none' && parseFloat(getComputedStyle(foam).height) !== 0),
        radar: st ? { cls: st.className, hidden: !!st.hidden, txt: tx ? tx.textContent : '', lights: st.querySelectorAll('.rk832-lights i').length,
          whiteSpace: getComputedStyle(tx || st).whiteSpace, badgeBg: getComputedStyle(st).backgroundColor, badgeBf: getComputedStyle(st).backdropFilter || getComputedStyle(st).webkitBackdropFilter || '' } : null,
        bubbles: qa('#gnPinBubble, .gn-pin-bubble, .tr-mm-pin-bubble').length,
        sheetOpen: !!(g && g.classList.contains('rk832-sheet-open')),
        vv: { h: document.documentElement.style.getPropertyValue('--rk832-vvh'), top: document.documentElement.style.getPropertyValue('--rk832-vvtop'), vh: window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight },
        ticks: ticks, at: lastAt
      };
    }
  };
})();
