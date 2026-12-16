/* m91342 — index.html L91342 에서 분리 (v621) */
(function () {
  var KEY = 'rk_vs_history_v1', MAX = 300;
  var WAKE = ['레키','렉키','렉카','레카','네키','내키','레끼','렉끼','레기','래키','리키','레키야','렉키야','렉카야','레카야','네키야','내키야','래키야','리키야','렉끼야','레끼야','렉카아','레카아','내키아','네키아'];
  try { window.RK_WAKE_WORDS = WAKE; } catch (eW) {}

  /* ── 부름말: 뭉개진 발음을 '레키야'로 되돌린다 ── */
  function isName(w) {
    w = String(w || '').replace(/\s/g, '');
    if (!w) return false;
    if (WAKE.indexOf(w) >= 0) return true;
    return /^[렉레네내래리][키카케기끼][야아]?$/.test(w) || /^[렉레래]카[야아]?$/.test(w);
  }
  function fixWake(q) {
    var s = String(q == null ? '' : q).trim();
    var m = s.match(/^([가-힣]{2,4})\s*(?:야|아)?\s*[,!?.~]*\s*/);
    if (m && isName(m[1])) {
      var rest = s.slice(m[0].length).trim();
      return rest ? '레키야 ' + rest : '레키야';
    }
    return s;
  }
  function wakeOnly(q) {
    var s = String(q || '').replace(/[\s,!?.~]/g, '');
    return isName(s);
  }
  window.rkFixWakeWord = fixWake;
  window.rkWakeOnly = wakeOnly;

  /* ── 저장 ── */
  function load() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX))); } catch (e) {} }
  function stamp() {
    var d = new Date(); function p(n) { return (n < 10 ? '0' : '') + n; }
    return p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function add(who, tx) {
    tx = String(tx || '').replace(/\s+/g, ' ').trim();
    if (!tx) return;
    var a = load(), last = a[a.length - 1];
    if (last && last.who === who && last.tx === tx) return;
    a.push({ t: stamp(), who: who, tx: tx }); save(a);
    var c = document.getElementById('rkhist-cnt'); if (c) c.textContent = a.length + '건';
  }
  window.rkVsHistAdd = add;
  window.rkVsHistLoad = load;

  /* ── 화면 감시: 한 턴이 끝나면 1건씩 저장 ── */
  var timers = {};
  function schedule(who, tx) {
    clearTimeout(timers[who]);
    timers[who] = setTimeout(function () { add(who, tx); }, who === 'ai' ? 1200 : 750);
  }
  function autoScroll(el) {
    if (el.__rkUserUp) return;
    try { el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }
    catch (e) { el.scrollTop = el.scrollHeight; }
  }
  function hookAns() {
    var ul = document.getElementById('vs-ans');
    if (!ul || ul.__rkHistObs) return;
    ul.__rkHistObs = 1;
    ul.addEventListener('scroll', function () {
      var near = (ul.scrollHeight - ul.scrollTop - ul.clientHeight) < 26;
      ul.__rkUserUp = !near;
    }, { passive: true });
    new MutationObserver(function () {
      var txt = '';
      for (var i = 0; i < ul.children.length; i++) {
        var li = ul.children[i];
        if (li.classList && li.classList.contains('vs-ans-head')) continue;
        txt += ' ' + (li.textContent || '');
      }
      txt = txt.replace(/\s+/g, ' ').trim();
      autoScroll(ul);
      if (!txt) return;
      if (/^말씀하시면 바로 대답해 드려요\.?$/.test(txt)) return;
      if (/연결되면 바로 듣고/.test(txt)) return;
      schedule('ai', txt);
    }).observe(ul, { childList: true, subtree: true, characterData: true });
  }
  function hookHeard() {
    var t = document.getElementById('vs-heard-tx');
    if (!t || t.__rkHistObs) return;
    t.__rkHistObs = 1;
    new MutationObserver(function () {
      var tx = t.textContent || '';
      if (!tx.trim()) return;
      if (/^(대화\s*)?(지난\s*)?(대화\s*)?기록\s*(보여|보자|열어)/.test(tx.trim())) { try { openHist(); } catch (e) {} }
      schedule('me', tx);
    }).observe(t, { childList: true, characterData: true, subtree: true });
  }

  /* ── 시트 ── */
  function render() {
    var list = document.getElementById('rkhist-list');
    if (!list) return;
    var a = load();
    var cnt = document.getElementById('rkhist-cnt'); if (cnt) cnt.textContent = a.length + '건';
    if (!a.length) { list.innerHTML = '<p class="vh-empty">아직 저장된 대화가 없어요.<br>레키와 이야기하면 여기에 차곡차곡 쌓입니다.</p>'; return; }
    var html = '';
    for (var i = a.length - 1; i >= 0; i--) {
      var r = a[i];
      var who = (r.who === 'me') ? '나' : '레키';
      html += '<div class="vh-row ' + (r.who === 'me' ? 'me' : 'ai') + '"><span class="vh-meta">' + r.t + ' · ' + who + '</span>'
        + '<span class="vh-tx">' + String(r.tx).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</span></div>';
    }
    list.innerHTML = html;
    try { list.scrollTop = 0; } catch (e) {}
  }
  function openHist() {
    render();
    var sh = document.getElementById('rkhist-sheet');
    if (sh) { sh.hidden = false; try { sh.scrollTop = 0; } catch (e) {} }
    return false;
  }
  function closeHist() {
    var sh = document.getElementById('rkhist-sheet');
    if (sh) sh.hidden = true;
    return false;
  }
  function clearHist() {
    try {
      if (!confirm('지난 대화 기록을 모두 지울까요? (되돌릴 수 없습니다)')) return false;
    } catch (e) {}
    save([]); render();
    return false;
  }
  function copyHist() {
    var a = load();
    if (!a.length) { try { alert('복사할 기록이 없어요.'); } catch (e0) {} return false; }
    var txt = a.map(function (r) { return '[' + r.t + '] ' + (r.who === 'me' ? '나' : '레키') + ': ' + r.tx; }).join('\n');
    function ok() { try { if (window.setToast) setToast('대화 기록 ' + a.length + '건을 복사했어요'); } catch (e1) {} }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(ok, function () { fallback(); });
        return false;
      }
    } catch (e2) {}
    fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); ok();
      } catch (e3) {}
    }
    return false;
  }
  window.rkVsHistOpen = openHist;
  window.rkVsHistClose = closeHist;
  window.rkVsHistClear = clearHist;
  window.rkVsHistCopy = copyHist;

  /* ── 메인 채팅창(#v-log) 말풍선도 같은 기록에 쌓는다(#86868) ── */
  function hookLog() {
    var log = document.getElementById('v-log');
    if (!log || log.__rkHistObs) return;
    log.__rkHistObs = 1;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes || [];
        for (var k = 0; k < added.length; k++) {
          var el = added[k];
          if (!el || el.nodeType !== 1 || !el.classList || !el.classList.contains('bub')) continue;
          if (el.classList.contains('hello')) continue;
          if (el.__rkHistBound) continue;
          el.__rkHistBound = 1;
          var who = el.classList.contains('me') ? 'me' : 'ai';
          (function (node, who2) {
            var tm = null;
            function flush() {
              var t = (node._fullText || node.textContent || '').replace(/\s+/g, ' ').trim();
              if (t && !/준비하고|확인하고 있습니다|잠시만 기다려/.test(t.slice(0, 40))) add(who2, t);
            }
            new MutationObserver(function () {
              clearTimeout(tm); tm = setTimeout(flush, 1300);
            }).observe(node, { childList: true, subtree: true, characterData: true });
            clearTimeout(tm); tm = setTimeout(flush, 1500);
          })(el, who);
        }
      }
    }).observe(log, { childList: true });
  }

  function boot() { hookAns(); hookHeard(); hookLog(); var c = document.getElementById('rkhist-cnt'); if (c) c.textContent = load().length + '건'; }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setInterval(boot, 3000);
})();