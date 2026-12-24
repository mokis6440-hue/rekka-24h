/*! rk-v822.js — v822 미리보기 (로컬 전용 · 커밋·푸시·배포 없음 · worker.js 무수정)
   · rk-v820.css / rk-v820.js 위에 덧씌우는 보조 레이어 (v820·v821 파일은 그대로 둠)
   ① 레키 핀 위 안내 1줄 «레키 누르면 바로 출동»
       — 바로출동 단독(#gnPinBubble) · 멀티 모니터 2/3(.tr-mm-pin-bubble) 모두 처음부터 항상 표시
       — 지도가 다시 그려져도(innerHTML 교체) 문구 유지
   ② 통합 버튼 실행 전 / 실행 후 구분 (두 화면 통일)
       — 실행 전: 초록 점 #16a34a + «내 위치 전송 · 바로 출동»
       — 실행 후: 빨강/코랄 점 #dc2626 + «위치 전송됨 · 출동 요청 중»
       — 실행 후 = 출동 시트가 열려 있거나 / 위치 전송·접수(접수번호 발급)가 진행 중일 때
       — 시트를 다시 닫으면(취소) 실행 전 초록으로 복귀 · 바로출동 화면을 닫거나 새로 열면 초기화
*/
(function () {
  'use strict';
  if (window.__rk822 && window.__rk822.ver === '822') return;
  var VER = '822';
  var TX_BEFORE = '내 위치 전송 · 바로 출동';
  var TX_AFTER = '위치 전송됨 · 출동 요청 중';
  var BUBBLE_TX = '레키 누르면 바로 출동';
  var S = { after: false, sent: false, gnWas: false, openAt: 0, lastAfterAt: 0, ticks: 0 };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function norm(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }

  /* ── 상태 판정 ─────────────────────────────────────────────────────────── */
  function sheetOpen() {
    try {
      var sh = id('dvSheet');
      if (sh && !sh.hidden) {
        var cs = window.getComputedStyle ? getComputedStyle(sh) : null;
        if (!cs || (cs.display !== 'none' && cs.visibility !== 'hidden')) return true;
      }
      if (window.__rk815tSheet && window.__rk815tSheet.open) return true;
    } catch (e) {}
    return false;
  }
  function activeReceipt() {
    try {
      var r = window.__rk815tReceipt;
      if (r && r.code && r.status && r.status !== 'done') return true;
      var st = (window.__rk815t && typeof window.__rk815t.state === 'function') ? window.__rk815t.state() : null;
      if (st && st.receipt && st.receipt.status && st.receipt.status !== 'done') return true;
      var ls = null; try { ls = JSON.parse(localStorage.getItem('rk_815t_receipt_v1') || 'null'); } catch (e0) {}
      if (ls && ls.code && ls.status && ls.status !== 'done') return true;
    } catch (e) {}
    return false;
  }
  function gnOpen() {
    var g = id('goNow');
    if (g && !g.hidden) return true;
    try { return !!(window.__goNow && window.__goNow.open); } catch (e) { return false; }
  }

  /* ── 버튼 문구·클래스 ──────────────────────────────────────────────────── */
  function applyBtnText() {
    var after = !!S.after;
    var want = after ? TX_AFTER : TX_BEFORE;
    var sb = id('dvSendBtn');
    if (sb && norm(sb.textContent) !== want) {
      sb.textContent = want;
    }
    var ub = id('rk820UniTile');
    if (ub) {
      var sp = ub.querySelector('span');
      if (sp) { if (norm(sp.textContent) !== want) sp.textContent = want; }
      else if (norm(ub.textContent) !== want) ub.textContent = want;
    }
  }
  function applyBtnClass() {
    var after = !!S.after;
    var sb = id('dvSendBtn');
    if (sb) {
      sb.classList.toggle('rk822-after', after);
      sb.classList.toggle('rk822-before', !after);
      sb.setAttribute('data-rk822-state', after ? 'after' : 'before');
    }
    var ub = id('rk820UniTile');
    if (ub) {
      ub.classList.toggle('rk822-after', after);
      ub.classList.toggle('rk822-before', !after);
      ub.setAttribute('data-rk822-state', after ? 'after' : 'before');
      ub.setAttribute('aria-label', after
        ? '위치 전송됨 · 출동 요청 중 — 렉카연대 출동 요청이 접수됐어요'
        : '내 위치 전송 · 바로 출동 — 누르면 내 위치를 보내고 렉카연대 출동을 요청합니다');
    }
  }

  /* ── 레키 핀 위 안내 문구 ──────────────────────────────────────────────── */
  function applyBubbles() {
    var list = qa('#gnPinBubble, .gn-pin-bubble, .tr-mm-pin-bubble');
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b) continue;
      if (norm(b.textContent) !== BUBBLE_TX) b.textContent = BUBBLE_TX;
      if (b.getAttribute('data-rk822-bubble') !== '1') b.setAttribute('data-rk822-bubble', '1');
    }
    /* 지도가 다시 그려지며 말풍선이 잠시 사라졌으면 보강 (rk-v816g 와 같은 방식) */
    var pin = id('gnPin');
    if (pin && pin.parentNode && !pin.parentNode.querySelector('.gn-pin-bubble')) {
      var nb = document.createElement('span');
      nb.className = 'gn-pin-bubble'; nb.id = 'gnPinBubble'; nb.setAttribute('aria-hidden', 'true');
      nb.setAttribute('data-rk822-bubble', '1'); nb.textContent = BUBBLE_TX;
      if (pin.nextSibling) pin.parentNode.insertBefore(nb, pin.nextSibling); else pin.parentNode.appendChild(nb);
    }
    qa('.tr-mm-tile[data-kind="gonow"] .tr-mm-map').forEach(function (m) {
      if (!m.querySelector('.tr-mm-pin-bubble')) {
        var pb = document.createElement('span');
        pb.className = 'tr-mm-pin-bubble'; pb.setAttribute('aria-hidden', 'true');
        pb.setAttribute('data-rk822-bubble', '1'); pb.textContent = BUBBLE_TX;
        m.appendChild(pb);
      }
    });
  }

  /* ── 상태 동기화 (50ms 틱) ─────────────────────────────────────────────── */
  function computeAfter() {
    if (sheetOpen()) return true;
    if (activeReceipt()) return true;
    if (gnOpen()) {
      var g = id('goNow');
      var step = Number((g && g.getAttribute('data-dvstep')) || 1) || 1;
      if (step > 1) return true;
      if (S.sent) return true;
    }
    return false;
  }

  function sync() {
    try {
      S.ticks++;
      var g = id('goNow');
      var open = !!(g && !g.hidden);
      if (open && !S.gnWas) { S.sent = false; S.openAt = now(); }      /* 바로출동 새로 열림 = 초기화 */
      if (!open && S.gnWas) { S.sent = false; }                        /* 바로출동 닫힘 = 초기화 */
      S.gnWas = open;
      if (open) {
        var step = Number(g.getAttribute('data-dvstep') || 1) || 1;
        /* 실제 전송·접수 흔적만 S.sent 로 기억 — 시트만 열었다 닫으면(취소) 실행 전 초록으로 복귀 */
        if (step > 1 || activeReceipt()) S.sent = true;
      }
      var after = computeAfter();
      if (after !== S.after) {
        S.after = after; S.lastAfterAt = now();
        try { window.__rk822State = { after: after, at: S.lastAfterAt }; } catch (e0) {}
      }
      applyBtnClass();
      applyBtnText();
      applyBubbles();
    } catch (e) {}
  }

  /* rk-v820.js 의 syncGonowUni 가 80ms 마다 «내 위치 전송 · 바로 출동» 으로 되돌리므로
     버튼 텍스트 변경을 즉시(마이크로태스크) 감지해 실행 후 문구를 다시 붙인다 */
  function watchBtn(btn) {
    if (!btn || btn.__rk822Obs) return;
    try {
      var mo = new MutationObserver(function () { try { applyBtnText(); } catch (e) {} });
      mo.observe(btn, { childList: true, characterData: true, subtree: true });
      btn.__rk822Obs = 1;
    } catch (e0) {}
  }
  function watchAll() {
    watchBtn(id('dvSendBtn'));
    watchBtn(id('rk820UniTile'));
  }

  function init() {
    try { sync(); } catch (e0) {}
    try { setInterval(sync, 50); } catch (e1) {}
    try { setInterval(watchAll, 200); } catch (e2) {}
    try { window.addEventListener('load', sync); } catch (e3) {}
    try { document.addEventListener('click', function () { setTimeout(sync, 0); setTimeout(sync, 120); }, true); } catch (e4) {}
    try { window.addEventListener('popstate', function () { setTimeout(sync, 60); }); } catch (e5) {}
    try { window.__rkVersion = '822'; } catch (e6) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk822 = {
    ver: VER,
    sync: sync,
    textBefore: TX_BEFORE,
    textAfter: TX_AFTER,
    bubbleText: BUBBLE_TX,
    state: function () {
      var sb = id('dvSendBtn'), ub = id('rk820UniTile'), g = id('goNow');
      return {
        after: !!S.after,
        sent: !!S.sent,
        gnOpen: gnOpen(),
        step: g ? Number(g.getAttribute('data-dvstep') || 1) || 1 : 0,
        sheetOpen: sheetOpen(),
        receipt: activeReceipt(),
        sendBtn: sb ? { text: norm(sb.textContent), cls: sb.className, state: sb.getAttribute('data-rk822-state') } : null,
        uniTile: ub ? { text: norm((ub.querySelector('span') || ub).textContent), cls: ub.className, state: ub.getAttribute('data-rk822-state') } : null,
        bubbles: qa('#gnPinBubble, .tr-mm-pin-bubble').map(function (b) { return norm(b.textContent); }),
        at: now()
      };
    }
  };
})();
