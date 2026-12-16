/* ══════════════════════════════════════════════════════════════════════════
   v611 — 대문 환영 바 배지 · 하단 파장 마이크 그림 · 공식 시그니처 문구 통일
     · 윗줄 「무엇이든 말씀만 하세요」 옆에 강조 배지 [말로 다 하는 멀티앱]
     · 아랫줄 「마이크를 누르세요」
     · 하단 「말로 다 합니다」 중복 문구는 지우고 마이크 그림만 남긴다
     · 화면 끝 문구는 한 줄로 통일: 「렉카연대 레키와 함께 · 미래를 보다, 미래를 산다!」
   · 대문 모듈(gate-v604.js)이 화면을 만든 뒤에 붙으므로, 요소가 생길 때까지 짧게 기다렸다 붙인다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkGate611) return;
  window.__rkGate611 = 1;

  var SIG = '렉카연대 레키와 함께 · 미래를 보다, 미래를 산다!';
  var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".25"/>'
    + '<path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8v3.6"/></svg>';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── ① 환영 바 — 윗줄 끝에 배지 ─────────────────────────────────────── */
  function paintHello() {
    var tx = document.querySelector('#rk-gate .gt-hello-tx');
    if (!tx) return false;
    var b = tx.querySelector('b');
    if (b && b.textContent !== '무엇이든 말씀만 하세요') b.textContent = '무엇이든 말씀만 하세요';
    var em = tx.querySelector('em');
    if (em && em.textContent !== '마이크를 누르세요') em.textContent = '마이크를 누르세요';
    if (!tx.querySelector('.gt-hello-badge')) {
      var badge = document.createElement('span');
      badge.className = 'gt-hello-badge';
      badge.textContent = '말로 다 하는 멀티앱';
      badge.setAttribute('aria-label', '말로 다 하는 멀티앱');
      if (b && b.parentNode === tx) tx.insertBefore(badge, b.nextSibling);
      else tx.appendChild(badge);
    }
    return true;
  }

  /* ── ② 하단 파장 — 중복 문구 대신 마이크 그림 ───────────────────────── */
  function paintWave() {
    var lb = document.querySelector('#rk-gate .gt-wave-lb');
    if (!lb) return false;
    if (lb.getAttribute('data-mic') === '1') return true;
    lb.setAttribute('data-mic', '1');
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = MIC;
    lb.textContent = '';
    lb.innerHTML = MIC;
    return true;
  }

  /* ── ③ 공식 시그니처 — 대문 슬로건 ─────────────────────────────────── */
  function paintSlogan() {
    var sg = document.querySelector('#rk-gate .gt-slogan');
    if (!sg) return false;
    if (sg.getAttribute('data-sig') === '611') return true;
    sg.setAttribute('data-sig', '611');
    sg.setAttribute('aria-label', SIG);
    sg.innerHTML = '<span class="gt-wx" id="gt-wx" hidden></span>'
      + '<span class="gt-sg-1">렉카연대 레키와 함께</span>'
      + '<span class="gt-sg-3" aria-hidden="true">·</span>'
      + '<span class="gt-sg-2">미래를 보다, 미래를 산다!</span>';
    /* v615 — 슬로건을 다시 그린 뒤에도 왼쪽 기상 배지가 살아 있게 바로 채운다 */
    try { if (window.rkGateWx) window.rkGateWx(); } catch (eWx) {}
    return true;
  }

  /* ── ④ 전 화면 끝 문구 — 화면 아래 작은 안내줄까지 같은 문장으로 ─────── */
  /* 화면 끝 '문구'만 바꾼다 — 단추가 들어 있는 하단 바(.rkm-foot 등)는 절대 건드리지 않는다 */
  var FOOT_SEL = ['.rka-foot', '#rk-apps .rka-foot'];
  function paintFeet() {
    for (var i = 0; i < FOOT_SEL.length; i++) {
      var els = document.querySelectorAll(FOOT_SEL[i]);
      for (var j = 0; j < els.length; j++) {
        var e = els[j];
        if (e.getAttribute('data-sig') === '611') continue;
        if (e.querySelector('button, a, input, video')) continue;   /* 단추·링크가 있으면 손대지 않는다 */
        e.setAttribute('data-sig', '611');
        e.textContent = SIG;
      }
    }
  }

  /* ── ⑤ 새 도메인 rekka24h.kr — 화면 끝 링크 + 상단 머리줄 부제
     v615(사장님 지시): 모니터 위 워터마크(.gt-dom)는 걷어냈다.
     TV·유튜브·영상이 큰 모니터에 품목·조작이 늘어나 글자가 영상을 가리기 때문이다.
     도메인은 모니터 밖 — 상단 머리줄 부제(전국 긴급출동 24시간 · rekka24h.kr)에 깔끔히 빼 둔다. */
  var DOMAIN = 'rekka24h.kr';
  function paintDomain() {
    var stage = document.querySelector('#rk-gate .gt-stage');
    var old = stage && stage.querySelector('.gt-dom');
    if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (e0) {} }
    /* 상단 머리줄 부제 — 대표 도메인을 모니터 밖에서 보여 준다 */
    var sub = document.querySelector('#rk-gate .gt-hd-tx em');
    if (sub && sub.getAttribute('data-dom') !== '615') {
      sub.setAttribute('data-dom', '615');
      sub.textContent = '전국 긴급출동 24시간 · ' + DOMAIN;
    }
    var foot = document.querySelector('#rk-gate .gt-foot');
    if (foot && !foot.querySelector('.gt-dom-ft')) {
      var f = document.createElement('a');
      f.className = 'gt-dom-ft';
      f.href = 'https://rekka24h.kr';
      f.target = '_blank';
      f.rel = 'noopener';
      f.textContent = DOMAIN;
      f.setAttribute('aria-label', '공식 주소 rekka24h.kr');
      var priv = foot.querySelector('a');
      if (priv && priv.parentNode === foot) foot.insertBefore(f, priv);
      else foot.appendChild(f);
    }
  }

  function tick() {
    try { paintHello(); } catch (e0) {}
    try { paintWave(); } catch (e1) {}
    try { paintSlogan(); } catch (e2) {}
    try { paintFeet(); } catch (e3) {}
    try { paintDomain(); } catch (e4) {}
  }

  var tries = 0;
  var t = setInterval(function () {
    tick();
    if (++tries > 60) clearInterval(t);
  }, 250);
  document.addEventListener('DOMContentLoaded', tick);
  window.rkSig611 = function () { return SIG; };
})();
