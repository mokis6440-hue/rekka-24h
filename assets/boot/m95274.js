/* m95274 — index.html L95274 에서 분리 (v621) */
(function () {
  if (typeof window.resetSpeakButtons === 'function') return;
  window.resetSpeakButtons = function () {
    try {
      var els = document.querySelectorAll('.bub.speaking, .bub .spk-on, .bub [data-on="1"].spk, .bub .bub-speak[aria-pressed="true"]');
      for (var i = 0; i < els.length; i++) {
        els[i].classList.remove('speaking', 'spk-on');
        try { if (els[i].getAttribute && els[i].getAttribute('aria-pressed')) els[i].setAttribute('aria-pressed', 'false'); } catch (e0) {}
      }
    } catch (e) {}
  };
  /* helloStop·helloStart·helloFit 도 정의가 사라진 채 호출만 남아 있었다(대화방 진입 때 페이지 오류).
     화면을 깨지 않는 안전한 기본 동작으로 채워 둔다. */
  if (typeof window.helloStop !== 'function') window.helloStop = function () { try { clearTimeout(window.helloTimer); } catch (e) {} };
  if (typeof window.helloStart !== 'function') window.helloStart = function () {};
  if (typeof window.helloFit !== 'function') window.helloFit = function () {};
})();