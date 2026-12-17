/* ══════════════════════════════════════════════════════════════════════════
   v789 — 예상 견인요금 계산기: 빠른 선택(종별 선택)·손글씨를 1페이지 위쪽에서 바로
     사장님 지시 2026-12-18 「종별선택」 · 「손글씨 버튼과 빠른 선택 블록이 빠졌거나 아래로 밀려」
     · 계산기를 열면 [빠른 선택 · 차종·구간·적재·할증]과 [계산 조건 입력] 접힘을 펼쳐 둔다
     · 피드백 줄은 화면에 붙지 않고 계산기 문서 맨 끝으로 내린다(입력칸을 덮지 않는다)
     · 요소를 옮기거나 접힘만 풀 뿐, 계산 로직은 건드리지 않는다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCalcQuick789) return;
  window.__rkCalcQuick789 = 1;

  var OPEN_WORDS = ['빠른 선택', '계산 조건 입력', '적재 · 구난 설정', '적재·구난 설정'];

  function panel() {
    try { return document.getElementById('fold-view'); } catch (e) { return null; }
  }
  function isCalc() {
    var p = panel();
    if (!p) return false;
    return p.getAttribute('data-panel') === 'calc' || !p.hidden;
  }

  function openQuick() {
    var p = panel();
    if (!p) return false;
    var touched = false;
    var ds = p.querySelectorAll('details');
    for (var i = 0; i < ds.length; i++) {
      var s = ds[i].querySelector('summary');
      var t = s ? String(s.textContent || '') : '';
      for (var w = 0; w < OPEN_WORDS.length; w++) {
        if (t.indexOf(OPEN_WORDS[w]) >= 0) {
          if (!ds[i].open) { ds[i].open = true; touched = true; }
          break;
        }
      }
    }
    return touched;
  }

  function feedbackToEnd() {
    var p = panel();
    if (!p) return;
    var fb = p.querySelector('.sheet-fb, .fv-fb');
    if (!fb) return;
    if (fb.closest && fb.closest('.rkc789-page')) return;   /* 3장 넘김의 2-2 설명서 장이 이미 받았다 */
    var body = p.querySelector('.fold-body') || p;
    if (body && fb.parentNode !== body) { try { body.appendChild(fb); } catch (e0) {} }
  }

  function tick() {
    if (!isCalc()) return;
    openQuick();
    feedbackToEnd();
  }

  var iv = setInterval(tick, 900);
  try {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('#fold-view, .calc-box, [onclick*="openCalculator"]')) {
        setTimeout(tick, 120); setTimeout(tick, 500);
      }
    }, true);
  } catch (e1) {}
  window.rkCalcQuick = openQuick;
})();
