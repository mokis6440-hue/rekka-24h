/* ══════════════════════════════════════════════════════════════════════════════
   v816u — 41차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 금지)
     ③ «말로 다 한다» 극심플 — 중앙 3색 반투명 유리 원형 «레키» 톡마이크 + 사파이어·하늘빛 Halo
        · EL-LED(#rk816lEq)를 중앙 mic 아래 슬롯으로 옮김 (테두리 0 · 좌우 92% 는 rk-v816u.css)
        · 인사 네모 액자 컷·2D 레키 무대·상태 알약은 CSS 로 숨김 (숨김 0 아님 — DOM 유지·display 0)
     ④ 3색 상태 — 🔵 파랑 대기(idle) · 🟢 초록 듣고 있음(listen) · 🔴 빨강 말하는 중/종료·재시도(speak)
        · 원 한가운데 미니 레키 얼굴(정지 · 바운스 0) · 탭하면 #micBtn(말하기) 연결
     ⑤ [통화 종료] 버튼(#rk816lRoomEnd)은 CSS 로 숨김 — 이 원형 «레키» 톡마이크가 유일한 컨트롤
        (탭 = 말하기 토글 · 방 나가기 = 폰 뒤로가기 LIFO · #rk816lRoomEnd DOM/핸들러는 그대로 유지)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816u) return;
  var V = '816u';
  var html = document.documentElement;

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function $id(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function now() { return Date.now(); }

  var TXT = { idle: '눌러서 말하기', listen: '듣고 있어요…', speak: '말하는 중…' };
  var ARIA = {
    idle: '레키 톡마이크 — 눌러서 말하기',
    listen: '레키 톡마이크 — 듣고 있어요…',
    speak: '레키 톡마이크 — 말하는 중…'
  };

  /* ══ ③ 중앙 3색 유리 원형 레키 톡마이크 ═════════════════════════════════════════ */
  function ensureCenter() {
    var room = $id('rk816lRoom');
    if (!room) return null;
    if (room.getAttribute('data-rk816u') !== '1') {
      room.setAttribute('data-rk816u', '1');
      /* 인사 네모 액자 컷 영상은 숨김 — 재생 중이면 멈춰 둔다 */
      var cv = $id('rk816sCutVid');
      if (cv) { try { cv.pause(); } catch (e0) {} }
    }
    var c = $id('rk816uCenter');
    if (!c || c.parentNode !== room) {
      if (c && c.parentNode) { try { c.parentNode.removeChild(c); } catch (e1) {} }
      c = document.createElement('div');
      c.id = 'rk816uCenter'; c.className = 'rk816u-center';
      c.innerHTML =
        '<div class="rk816u-micwrap" id="rk816uMicWrap">'
        + '<span class="rk816u-halo" aria-hidden="true"></span>'
        + '<button type="button" id="rk816uMic" class="rk816u-mic" data-st="idle" aria-label="' + ARIA.idle + '">'
        +   '<span class="rk816u-ring r1" aria-hidden="true"></span><span class="rk816u-ring r2" aria-hidden="true"></span>'
        +   '<span class="rk816u-av" aria-hidden="true"><img id="rk816uAv" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async"></span>'
        +   '<span class="rk816u-mictx" id="rk816uMicTx">' + TXT.idle + '</span>'
        + '</button>'
        + '</div>'
        + '<div class="rk816u-ledslot" id="rk816uLedSlot"></div>';
      var end = $id('rk816lRoomEnd');
      if (end && end.parentNode === room) room.insertBefore(c, end); else room.appendChild(c);
      var mic = $id('rk816uMic');
      if (mic) mic.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        var mb = $id('micBtn');
        if (mb) { try { mb.click(); } catch (e1) {} }
        try { window.__rk816uMicTap = { at: now(), n: ((window.__rk816uMicTap && window.__rk816uMicTap.n) || 0) + 1 }; } catch (e2) {}
      });
    }
    /* EL-LED(#rk816lEq) 를 중앙 mic 아래 슬롯으로 이동 */
    var eq = $id('rk816lEq'), slot = $id('rk816uLedSlot');
    if (eq && slot && eq.parentNode !== slot) { try { slot.appendChild(eq); } catch (e3) {} }
    return c;
  }

  function stateNow() {
    var s = {};
    try { s = (window.__talk && window.__talk.state) || {}; } catch (e0) {}
    if (s.rec) return 'listen';
    if (s.speaking || s.thinking || s.busy) return 'speak';
    return 'idle';
  }

  function syncMic() {
    var room = $id('rk816lRoom');
    if (!room) return;
    var c = ensureCenter();
    if (!c) return;
    var on = room.classList.contains('is-on');
    if (c.getAttribute('data-on') !== (on ? '1' : '0')) c.setAttribute('data-on', on ? '1' : '0');
    var mic = $id('rk816uMic');
    if (!mic) return;
    var st = on ? stateNow() : 'idle';
    if (mic.getAttribute('data-st') !== st) {
      mic.setAttribute('data-st', st);
      var tx = $id('rk816uMicTx'); if (tx) tx.textContent = TXT[st] || TXT.idle;
      mic.setAttribute('aria-label', ARIA[st] || ARIA.idle);
      try { window.__rk816uStateLog = { st: st, at: now() }; } catch (e0) {}
    }
  }

  /* ══ 부팅 ══════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { syncMic(); } catch (e0) {}
  }
  function init() {
    tick();
    setInterval(tick, 110);
    window.addEventListener('load', function () { tick(); });
    window.addEventListener('resize', function () { tick(); });
  }

  window.__rk816u = {
    version: V,
    ensureCenter: ensureCenter,
    state: function () {
      var room = $id('rk816lRoom'), mic = $id('rk816uMic'), halo = $id('rk816lRoom .rk816u-halo');
      return {
        roomOn: !!(room && room.classList.contains('is-on')),
        micSt: mic ? mic.getAttribute('data-st') : null,
        micTx: $id('rk816uMicTx') ? $id('rk816uMicTx').textContent : '',
        tap: window.__rk816uMicTap || null,
        stateLog: window.__rk816uStateLog || null,
        halo: !!halo
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
