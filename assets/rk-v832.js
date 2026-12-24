/*! rk-v832.js — v832 미리보기 (로컬 전용 · 커밋·푸시·실서버 배포 금지 · worker.js 무수정)
   ① 홈 카드 파도 — 어두운 이퀄라이저(#rkOEq) 제거 후 3겹 반투명 블루 파도(.rk832-wave) 밀려왔다 빠짐 (카드 글씨 위층 유지)
   ② 레키와 대화 톡방 파도 — 동심원 파장(#rkListenWave)·답변끝 파장(#rkDoneWave)·물방울(.tr-foam) 제거 후
      #rk832TalkWave (평소 잔잔 · 듣는 중/말하는 중 출렁임 · 높이 상한 = 마지막 말풍선 아래까지만)
   ③ 바로출동 — 관제 배지 3단계 불빛(#rk832Lights: 1파랑→2황색→3빨강) · «레키 누르면 바로 출동» 말풍선 제거 ·
      내 위치 전송 시트 열림 중 뒤 버튼(지인 연락처·공유하기·내비 실행) 숨김(#goNow.rk832-sheet-open)
   ④ 외국인 대화 — TV 모니터·2상태 점등은 CSS(rk-v832.css) + rk-v816p.js 상태값(data-rec-side·data-speak-side)
   ⑤ 댓글 · 소통 창 — visualViewport 높이(--rk832-vvh·--rk832-vvtop) 실시간 반영 (자판 바로 위까지 빈 공간 0)
   검증용 API: window.__rk832.state() · sync() · waveColors
*/
(function () {
  'use strict';
  if (window.__rk832 && window.__rk832.ver === '832') return;
  var VER = '832';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }

  /* 파도 SVG — 800px 주기(400px 두 번) · 양끝 기울기 같아 이음매 없음 · path 길이·요소 최소(transform만) */
  var D_FILL = 'M0 58 C100 20 300 96 400 58 C500 20 700 96 800 58 L800 100 L0 100 Z';
  var D_FOAM = 'M0 58 C100 20 300 96 400 58 C500 20 700 96 800 58';

  function homeLayer(n) {
    var fill = 'sw-fill-' + (n === 1 ? 'back' : (n === 2 ? 'mid' : 'front'));
    var foam = n === 1 ? '' : ('<path class="' + (n === 2 ? 'sw-foam sw-foam-mid' : 'sw-foam') + '" d="' + D_FOAM + '" vector-effect="non-scaling-stroke"/>');
    return '<span class="rk832-swl swl' + n + '"><svg viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
      + '<path class="' + fill + '" d="' + D_FILL + '"/>' + foam + '</svg></span>';
  }
  function talkLayer(n) {
    var fill = 'tw-fill-' + (n === 1 ? 'back' : (n === 2 ? 'mid' : 'front'));
    var foam = n === 1 ? '' : ('<path class="tw-foam" d="' + D_FOAM + '" vector-effect="non-scaling-stroke"/>');
    return '<span class="rk832-tw-l tl' + n + '"><svg viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">'
      + '<path class="' + fill + '" d="' + D_FILL + '"/>' + foam + '</svg></span>';
  }

  /* ══ ① 홈 카드 파도 ═══════════════════════════════════════════════════════ */
  function ensureHomeWave() {
    var deck = id('pfDeck'); if (!deck) return 0;
    var n = 0;
    qa('.tr-pf-card', deck).forEach(function (card) {
      var w = q(':scope > .rk832-wave', card);
      if (!w) {
        w = document.createElement('div');
        w.className = 'rk832-wave'; w.setAttribute('aria-hidden', 'true'); w.setAttribute('data-rk832-wave', '1');
        w.innerHTML = '<div class="rk832-wave-in">' + homeLayer(1) + homeLayer(2) + homeLayer(3) + '</div>';
        card.appendChild(w);
      }
      /* 파도 위층 글씨 — .tr-pf-lb 는 CSS 로 z-index 3 · 배경 투명 */
      var lb = q(':scope > .tr-pf-lb', card);
      if (lb && lb.style.zIndex !== '3') lb.style.zIndex = '3';
      n++;
    });
    return n;
  }

  /* ══ ② 레키와 대화 톡방 파도 ═══════════════════════════════════════════════ */
  function ensureTalkWave() {
    var chat = id('chatPane'); if (!chat) return null;
    var w = id('rk832TalkWave');
    if (w && w.parentNode === chat) return w;
    if (!w) {
      w = document.createElement('div'); w.id = 'rk832TalkWave'; w.setAttribute('aria-hidden', 'true');
      w.setAttribute('data-rk832-wave', '1');
      w.innerHTML = '<div class="rk832-tw-in">' + talkLayer(1) + talkLayer(2) + talkLayer(3) + '</div>';
    }
    chat.insertBefore(w, chat.firstChild);
    return w;
  }

  function layoutTalkWave() {
    var chat = id('chatPane'); if (!chat) return null;
    var w = ensureTalkWave(); if (!w) return null;
    var cr = chat.getBoundingClientRect();
    if (!(cr.height > 80)) return null;
    /* 파도 바닥 = 입력바 바로 위 (입력바가 없으면 채팅 영역 바닥) */
    var bar = id('inputBar');
    var bt = cr.height;
    if (bar) { var br = bar.getBoundingClientRect(); if (br.height > 0) bt = Math.max(60, br.top - cr.top); }
    /* 글씨(말풍선) 있는 영역의 맨 아래 — 파도 윗선은 이 아래까지만 올라온다 */
    var maxB = 0;
    var msgs = chat.querySelectorAll('#bubbles .tr-msg');
    for (var i = 0; i < msgs.length; i++) {
      var r = msgs[i].getBoundingClientRect();
      if (r.height > 1 && r.bottom > cr.top + 1 && r.bottom < cr.bottom) {
        var rb = r.bottom - cr.top; if (rb > maxB) maxB = rb;
      }
    }
    var gap = 10;
    var avail = Math.floor(bt - maxB - gap);       /* 글씨 아래 남은 높이 */
    var cap = Math.floor(bt * 0.40);               /* 최대 높이 상한(채팅 영역의 40%) */
    /* 출렁임(scaleY 최대 1.15)을 감안해 미리 나눠 둔다 → 최대로 출렁여도 글씨 아래 유지 */
    var h = Math.floor(Math.min(avail, cap) / 1.15);
    if (h < 26) h = Math.max(0, Math.min(26, Math.floor(avail / 1.15)));
    if (h < 0) h = 0;
    w.style.height = h + 'px';
    w.style.bottom = Math.max(0, Math.round(cr.height - bt)) + 'px';
    var state = chat.classList.contains('is-rec') ? 'listen' : (chat.classList.contains('is-speaking') ? 'speak' : 'idle');
    w.setAttribute('data-state', state);
    w.setAttribute('data-h', String(h));
    w.setAttribute('data-text-bottom', String(Math.round(maxB)));
    w.setAttribute('data-bar-top', String(Math.round(bt)));
    var topAtPeak = bt - h * 1.15;
    w.setAttribute('data-safe', (topAtPeak >= maxB - 0.5) ? '1' : '0');
    try {
      var lv = Number(window.__talkMicLevel || 0); if (!(lv >= 0)) lv = 0; if (lv > 1) lv = 1;
      w.style.setProperty('--rk832-lv', String(Math.round(lv * 100) / 100));
    } catch (e0) {}
    try {
      window.__rk832Talk = { h: h, state: state, textBottom: Math.round(maxB), barTop: Math.round(bt), topAtPeak: Math.round(topAtPeak), safe: topAtPeak >= maxB - 0.5 };
    } catch (e1) {}
    return window.__rk832Talk;
  }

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
    try { ensureHomeWave(); } catch (e1) {}
    try { layoutTalkWave(); } catch (e2) {}
    try { syncDispatch(); } catch (e3) {}
    try { syncVV(); } catch (e4) {}
  }

  function init() {
    try { syncVV(); } catch (e0) {}
    try { sync(); } catch (e1) {}
    try { setInterval(sync, 350); } catch (e2) {}
    try {
      window.addEventListener('resize', function () { syncVV(); layoutTalkWave(); });
      window.addEventListener('scroll', syncVV, true);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', function () { syncVV(); layoutTalkWave(); });
        window.visualViewport.addEventListener('scroll', syncVV);
      }
    } catch (e3) {}
    try { if (window.MutationObserver) { var mo = new MutationObserver(function () { try { sync(); } catch (e4) {} }); mo.observe(document.body, { childList: true, subtree: true }); } } catch (e5) {}
    try { window.__rkVersion = '832'; } catch (e6) {}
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
      var tw = id('rk832TalkWave');
      var lw = id('rkListenWave');
      var foam = q('.tr-foam');
      var st = id('dvRadarStatus'), tx = id('dvRadarTx');
      var g = id('goNow');
      return {
        homeCards: cards.length, homeWithWave: withWave,
        eqVisible: !!(eq && eqCs && eqCs.display !== 'none' && parseFloat(eqCs.height) > 0),
        talkWave: tw ? { h: parseFloat(tw.style.height) || 0, state: tw.getAttribute('data-state'), safe: tw.getAttribute('data-safe') === '1',
          textBottom: Number(tw.getAttribute('data-text-bottom') || 0), barTop: Number(tw.getAttribute('data-bar-top') || 0) } : null,
        listenWaveVisible: !!(lw && getComputedStyle(lw).display !== 'none' && parseFloat(getComputedStyle(lw).width) !== 0),
        foamVisible: !!(foam && getComputedStyle(foam).display !== 'none' && parseFloat(getComputedStyle(foam).height) !== 0),
        radar: st ? { cls: st.className, hidden: !!st.hidden, txt: tx ? tx.textContent : '', lights: st.querySelectorAll('.rk832-lights i').length,
          whiteSpace: getComputedStyle(tx || st).whiteSpace, badgeBg: getComputedStyle(st).backgroundColor, badgeBf: getComputedStyle(st).backdropFilter || getComputedStyle(st).webkitBackdropFilter || '' } : null,
        bubbles: qa('#gnPinBubble, .gn-pin-bubble, .tr-mm-pin-bubble').length,
        sheetOpen: !!(g && g.classList.contains('rk832-sheet-open')),
        vv: { h: document.documentElement.style.getPropertyValue('--rk832-vvh'), top: document.documentElement.style.getPropertyValue('--rk832-vvtop'), vh: window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight },
        ticks: ticks, at: lastAt
      };
    },
    waveColors: { back: 'rgba(10,88,205,.20)', mid: 'rgba(0,158,224,.18)', front: 'rgba(70,200,250,.20)', title: '#0b2540', cardBg: '#ffffff' }
  };
})();
