/* m75898 — index.html L75898 에서 분리 (v621) */
var RK_STACK_IDS = ['rk-now-sheet', 'prt-benefit-sheet', 'bf-guide-sheet', 'group-loc-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'shop-search-sheet',
  'guide-sheet', 'rk-fleet-sheet', 'dsp-sheet', 'rkl-sheet', 'cam-sheet', 'vision-sheet', 'rk-fb-sheet', 'call-ask',
  'doc-pick-sheet', 'px-sheet', 'loc-sheet', 'tr-sheet', 'admin-sheet', 'adm-ctr-sheet', 'sign-sheet', 'qimg-sheet', 'sms-to-sheet',
  'navi-sheet', 'navi-ask', 'fee-send-sheet', 'voice-fix-sheet', 'quote-open-sheet', 'place-ask', 'ton-ask', 'install-sheet', 'cctv-sheet'];
function rkStackPushSheet(id) {
  /* v533 — 이 함수는 이제 rkHistPush 로 넘긴다(제스처 안에서·중복 없이) */
  return (typeof rkHistPush === 'function') ? rkHistPush(id) : false;
}
var rkHistStack = [], rkHistSkipPop = 0, rkHistSkipTimer = 0;
function rkHistState() { try { return history.state || {}; } catch (e) { return {}; } }
function rkHistStateId() { var s = rkHistState(); return String(s && s.rkSheet ? s.rkSheet : ''); }
function rkHistPush(id) {
  id = String(id || '');
  if (!id) return false;
  var st = rkHistState();
  if (String(st.rkSheet || '') === id) { if (rkHistStack.indexOf(id) < 0) rkHistStack.push(id); return false; }
  try { history.pushState({ rkView: (typeof rkView !== 'undefined' ? rkView : 'home'), rkSheet: id }, ''); }
  catch (e) { return false; }
  if (rkHistStack.indexOf(id) < 0) rkHistStack.push(id);
  return true;
}
function rkHistPushOpen(id) {
  var el = document.getElementById(id);
  if (!el || el.hidden) return false;
  try { if (getComputedStyle(el).display === 'none') return false; } catch (e) {}
  return rkHistPush(id);
}
function rkHistWithdraw(id) {
  id = String(id || '');
  var i = rkHistStack.indexOf(id);
  if (i >= 0) rkHistStack.splice(i, 1);
  if (rkHistStateId() !== id) return false;
  /* popstate 처리 중에 부른 것이면(폰 < 로 닫는 중) 또 back() 하지 않는다 — 한 칸 더 건너뛰게 된다 */
  try { if (window._rkPopAt && (Date.now() - window._rkPopAt) < 200) return false; } catch (eP) {}
  /* v534 — 「한 번만 쉬고, popstate 가 안 오면 스스로 푼다」.
     (예전에는 back() 직후 같은 턴에 다른 칸을 push 하면 popstate 가 사라져
      rkHistSkipPop 이 영구히 남아, 그 뒤 ← 이전으로·폰 < 를 통째로 먹어 버렸다) */
  rkHistSkipPop = 1;
  if (rkHistSkipTimer) { try { clearTimeout(rkHistSkipTimer); } catch (eT0) {} rkHistSkipTimer = 0; }
  try { history.back(); } catch (e) { rkHistSkipPop = 0; return false; }
  rkHistSkipTimer = setTimeout(function () { rkHistSkipTimer = 0; rkHistSkipPop = 0; }, 700);
  return true;
}
function rkHistForget(id) {
  var i = rkHistStack.indexOf(String(id || ''));
  if (i >= 0) rkHistStack.splice(i, 1);
}
function rkHistOnClick() {
  var pushedNow = 0;
  try {
    for (var i = 0; i < RK_STACK_IDS.length; i++) {
      var id = RK_STACK_IDS[i], el = document.getElementById(id);
      if (!el || el.hidden) continue;
      if (rkHistStateId() === id) continue;
      if (rkHistStack.indexOf(id) >= 0) continue;
      if (rkHistPush(id)) pushedNow++;
    }
  } catch (e) {}
  /* v533 — 안내 카드에서 실행했는데 새 창이 안 열렸으면 되살릴 필요가 없다 */
  try { if (window._rkBfGuideBack && !pushedNow) window._rkBfGuideBack = ''; } catch (eBf) {}
  return pushedNow;
}
function rkBfGuideMark(key) { try { window._rkBfGuideBack = String(key || ''); } catch (e) {} }
function rkBfGuideRestore() {
  var key = '';
  try { key = String(window._rkBfGuideBack || ''); } catch (e) {}
  if (!key) return false;
  try { window._rkBfGuideBack = ''; } catch (e2) {}
  var box = document.getElementById('bf-guide-sheet');
  if (box && !box.hidden) return false;              /* 이미 떠 있으면 그대로 */
  var par = document.getElementById('below-fold');
  if (!par) return false;
  try {
    if (typeof openBfGuide === 'function' && BF_GUIDE && BF_GUIDE[key]) { openBfGuide(key); return true; }
  } catch (e3) {}
  return false;
}
try { document.addEventListener('click', rkHistOnClick, false); } catch (eHC) {}
try { document.addEventListener('pointerup', function (ev) { if (ev && ev.pointerType === 'touch') rkHistOnClick(); }, { passive: true }); } catch (eHP) {}
(function () {
  if (!window.MutationObserver) return;
  var obs = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var el = list[i].target;
      if (!el || !el.id) continue;
      if (el.hidden) {
        try { el.classList.remove('rk-above'); el.setAttribute('data-rkstacked', '0'); } catch (e0) {}
        continue;
      }
      if (RK_STACK_IDS.indexOf(el.id) < 0) continue;
      if (el.getAttribute('data-rkstacked') === '1') continue;
      var panelOpen = document.body.classList.contains('bf-panel-open');
      var justClosed = window._rkBfClosedAt && (Date.now() - window._rkBfClosedAt) < 900;
      if (panelOpen || justClosed) {
        if (!panelOpen && justClosed) {
          /* 메뉴판을 끄고 연 경우 — 메뉴판을 다시 아래에 깔아 둔다(히스토리 칸은 시트 것을 쓴다) */
          try { toggleBelowFold(true, false, true); } catch (e1) {}
        }
        window._rkBfClosedAt = 0;
        try { el.classList.add('rk-above'); } catch (e2) {}
      }
      try { el.setAttribute('data-rkstacked', '1'); } catch (e3) {}
      /* v533 — 여기서 history.pushState 하지 않는다(비동기 = 제스처 없음 판정).
         히스토리 칸은 위 rkHistOnClick(클릭 순간)과 열기 함수가 맡는다. */
    }
  });
  RK_STACK_IDS.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) { try { obs.observe(el, {attributes: true, attributeFilter: ['hidden']}); } catch (e) {} }
  });
})();
try {
  window.rkStackPushSheet = rkStackPushSheet;
  window.rkHistPush = rkHistPush; window.rkHistPushOpen = rkHistPushOpen;
  window.rkHistWithdraw = rkHistWithdraw; window.rkHistForget = rkHistForget;
  window.rkBfGuideMark = rkBfGuideMark; window.rkBfGuideRestore = rkBfGuideRestore;
} catch (eS) {}