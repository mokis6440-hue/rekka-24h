/* ══════════════════════════════════════════════════════════════════════════════
   v816t — 40차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 금지)
     ① 말로 다 한다 오로라 방 극미니멀 — 힌트 칩 3개 · 오늘의 레키 버튼 DOM 제거
        (EL-LED 테두리·배경 제거는 rk-v816t.css)
     ③ 유튜브 실패/빈 화면 중앙 원형 톡마이크 (🔵 대기 · 🟢 듣고 있음 · 🔴 실패/재시도)
        · 평소 영상 재생 중엔 숨김 · 탭하면 즉시 #micBtn(톡으로 말하기) 연결
     ⑤ 톡방 상단 끝까지 확장(90%+) — 홈/채팅에서 톡방 열기(chatOpen) · 위로 드래그 시 html.rk816t-chat90
     ⑥ «바로출동 지도» 진입 직후 + 5초 간격 ×2 (총 3회) 점→유리 말풍선 확장 → 레키 빨간 원형 라이트 파장 1회
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816t) return;
  var V = '816t';
  var html = document.documentElement;

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function $id(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function root() { return $id('talkRoot'); }
  function now() { return Date.now(); }

  /* ══ ① 말로 다 한다 — 극미니멀: 힌트 칩 · 오늘의 레키 버튼 제거 ══════════════════ */
  function minimizeRoom() {
    var hints = $id('rk816sHints');
    if (hints && hints.parentNode) { try { hints.parentNode.removeChild(hints); } catch (e0) {} }
    var daily = $id('rk816sDaily');
    if (daily && daily.parentNode) { try { daily.parentNode.removeChild(daily); } catch (e1) {} }
    var pop = $id('rk816sDailyPop');
    if (pop && !pop.hidden) pop.hidden = true;
  }

  /* ══ ③ 유튜브 실패/빈 화면 중앙 원형 톡마이크 ═══════════════════════════════════ */
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var MIC_TX = { idle: '톡 하고 다시 말하기', listen: '듣고 있어요…', fail: '다시 말해 볼까요?' };

  function ensureYtMic() {
    var view = $('.tr-view[data-view="youtube"]');
    if (!view) return null;
    var b = $id('rk816tYtMic');
    if (b && b.parentNode === view) return b;
    if (b && b.parentNode) { try { b.parentNode.removeChild(b); } catch (e0) {} }
    b = document.createElement('button');
    b.type = 'button'; b.id = 'rk816tYtMic'; b.className = 'rk816t-ytmic'; b.setAttribute('data-st', 'idle');
    b.setAttribute('aria-label', '톡마이크 — 눌러서 다시 말하기');
    b.innerHTML = '<span class="rk816t-ytm-ring" aria-hidden="true"></span>'
      + '<span class="rk816t-ytm-ic" aria-hidden="true">' + MIC_SVG + '</span>'
      + '<span class="rk816t-ytm-tx" id="rk816tYtMicTx">' + MIC_TX.idle + '</span>';
    view.appendChild(b);
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      var mb = $id('micBtn');
      if (mb) { try { mb.click(); } catch (e1) {} }
      try { window.__rk816tYtMicTap = { at: now(), n: ((window.__rk816tYtMicTap && window.__rk816tYtMicTap.n) || 0) + 1 }; } catch (e2) {}
    });
    return b;
  }

  function ytMicNow() {
    var r = root();
    if (!r || (r.getAttribute('data-view') || '') !== 'youtube') return { show: false, st: 'idle', reason: 'view' };
    var fb = $id('ytFallback'), wrap = $id('ytPlayerWrap'), frame = $id('ytFrame'), empty = $id('ytEmpty');
    var failed = !!(fb && !fb.hidden);
    var playing = !!(frame && !frame.hidden && frame.getAttribute('data-vid') && !(wrap && (wrap.hidden || wrap.classList.contains('is-empty'))));
    if (playing) return { show: false, st: 'idle', reason: 'playing', playing: true };
    var emptyScreen = !!(empty && !empty.hidden);
    var show = failed || emptyScreen;
    var st = 'idle';
    var rec = false; try { rec = !!(window.__talk && window.__talk.state && window.__talk.state.rec); } catch (e0) {}
    if (rec) st = 'listen';
    else if (failed || r.classList.contains('rk816t-yt-fail')) st = 'fail';
    return { show: show, st: st, failed: failed, emptyScreen: emptyScreen, playing: false, rec: rec };
  }

  function syncYtMic() {
    var r = root();
    if (!r || (r.getAttribute('data-view') || '') !== 'youtube') {
      var old = $id('rk816tYtMic'); if (old) old.classList.remove('is-on');
      var vw0 = $('.tr-view[data-view="youtube"]'); if (vw0 && vw0.classList) vw0.classList.remove('rk816t-ytmic-on');
      return;
    }
    var b = ensureYtMic();
    if (!b) return;
    var n = ytMicNow();
    b.classList.toggle('is-on', !!n.show);
    var view = b.parentNode;
    if (view && view.classList) view.classList.toggle('rk816t-ytmic-on', !!n.show);
    if (b.getAttribute('data-st') !== n.st) b.setAttribute('data-st', n.st);
    var tx = $id('rk816tYtMicTx');
    if (tx && tx.textContent !== MIC_TX[n.st]) tx.textContent = MIC_TX[n.st];
    b.setAttribute('aria-label', n.st === 'fail' ? '톡마이크 — 다시 말해 볼까요? (눌러서 말하기)'
      : (n.st === 'listen' ? '톡마이크 — 듣고 있어요…' : '톡마이크 — 눌러서 다시 말하기'));
  }

  /* ══ ⑤ 톡방 상단 끝까지 확장(90%+) ═════════════════════════════════════════════ */
  function isChat90() {
    var r = root();
    if (!r) return false;
    if (html.getAttribute('data-rko') !== 'home') return false;
    if (html.classList.contains('rko-home-full')) return false;      /* 홈 «큰 화면»: 채팅 접힘 */
    if (r.classList.contains('is-dragging')) return false;
    if (r.classList.contains('tr-mini')) return false;
    /* v816t ⑤ — 홈에서 톡방이 열려 있으면(홈 «큰 화면» 아님) 항상 상단 슬림 바 40px 아래까지 90%+ 톡방 */
    return true;
  }
  function syncChat90() {
    var on = isChat90();
    if (html.classList.contains('rk816t-chat90') !== on) html.classList.toggle('rk816t-chat90', on);
  }

  function openHomeChat() {
    if (!(html.getAttribute('data-rko') === 'home' && html.classList.contains('rko-home-full'))) return false;
    var hd = $('.tr-chat-head');
    if (!hd) return false;
    try { hd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }
    catch (e0) { try { hd.dispatchEvent(new Event('pointerdown', { bubbles: true })); } catch (e1) {} }
    try { window.__rk816tChatDrag = { at: now(), n: ((window.__rk816tChatDrag && window.__rk816tChatDrag.n) || 0) + 1 }; } catch (e2) {}
    return true;
  }

  /* 홈 «큰 화면»에서 손잡이(EL-LED 줄)를 위로 끌어 올리면 톡방 열기 → 90%+ */
  var GD = { y0: 0, armed: false, fired: false };
  function bindGrabDragOpen() {
    var g = $id('grabber');
    if (!g || g.__rk816tGrabBound) return;
    g.__rk816tGrabBound = 1;
    function down(y) {
      GD.armed = html.classList.contains('rko-home-full') && html.getAttribute('data-rko') === 'home';
      GD.y0 = y; GD.fired = false;
    }
    function move(y) {
      if (!GD.armed || GD.fired) return;
      if (GD.y0 - y > 26) { GD.fired = true; openHomeChat(); }
    }
    g.addEventListener('pointerdown', function (e) { down(e.clientY); }, true);
    document.addEventListener('pointermove', function (e) { if (GD.armed) move(e.clientY); }, true);
    g.addEventListener('touchstart', function (e) { var t = e.touches && e.touches[0]; if (t) down(t.clientY); }, { capture: true, passive: true });
    document.addEventListener('touchmove', function (e) { if (GD.armed && e.touches && e.touches[0]) move(e.touches[0].clientY); }, { capture: true, passive: true });
    document.addEventListener('pointerup', function () { GD.armed = false; }, true);
    document.addEventListener('touchend', function () { GD.armed = false; }, true);
    document.addEventListener('pointercancel', function () { GD.armed = false; }, true);
  }

  /* ══ ⑥ «바로출동 지도» 3회 점→유리 말풍선 확장 + 레키 빨간 원형 라이트 파장 1회 ═══ */
  var GON = { tile: null, timers: [], active: false, done: false, log: [] };

  function gonowTile() {
    var r = root();
    if (!r || r.getAttribute('data-view') !== 'multi') return null;
    return $('#mmGrid .tr-mm-tile[data-kind="gonow"]');
  }
  function clearGonTimers() {
    for (var i = 0; i < GON.timers.length; i++) { try { clearTimeout(GON.timers[i]); } catch (e0) {} }
    GON.timers = [];
  }
  function stopGonSeq(reset) {
    clearGonTimers();
    if (GON.tile) {
      try { GON.tile.classList.remove('rk816t-gn-dot', 'rk816t-gn-open', 'rk816t-gn-wave'); } catch (e0) {}
    }
    GON.active = false;
    if (reset) { GON.done = false; GON.log = []; }
  }
  function ensureGonEls(tile) {
    var map = tile.querySelector('.tr-mm-map');
    if (!map) return null;
    var bub = tile.querySelector('.tr-mm-pin-bubble'), pin = tile.querySelector('.tr-mm-pin');
    if (!bub || !pin) return null;
    if (!map.querySelector('.rk816t-gndot')) {
      var d = document.createElement('i'); d.className = 'rk816t-gndot'; d.setAttribute('aria-hidden', 'true'); map.appendChild(d);
    }
    if (!pin.querySelector('.rk816t-gnwave')) {
      var w = document.createElement('i'); w.className = 'rk816t-gnwave'; w.setAttribute('aria-hidden', 'true'); pin.appendChild(w);
    }
    return { map: map, bub: bub, pin: pin };
  }
  function startGonSeq(tile) {
    if (!ensureGonEls(tile)) return false;
    clearGonTimers();
    GON.tile = tile; GON.active = true; GON.done = false; GON.log = [];
    tile.classList.remove('rk816t-gn-open', 'rk816t-gn-wave');
    tile.classList.add('rk816t-gn-dot'); GON.log.push('dot0');
    function push(fn, ms) { GON.timers.push(setTimeout(fn, ms)); }
    var cycles = [120, 5120, 10120];
    cycles.forEach(function (t, i) {
      push(function () {
        if (!GON.active || GON.tile !== tile || !tile.isConnected) return;
        tile.classList.remove('rk816t-gn-dot'); tile.classList.add('rk816t-gn-open'); GON.log.push('expand' + (i + 1));
        push(function () {
          if (!GON.active || GON.tile !== tile) return;
          tile.classList.remove('rk816t-gn-open'); tile.classList.add('rk816t-gn-dot'); GON.log.push('shrink' + (i + 1));
        }, 1900);
      }, t);
    });
    push(function () {
      if (!GON.active || GON.tile !== tile) return;
      tile.classList.remove('rk816t-gn-dot', 'rk816t-gn-open');
      tile.classList.add('rk816t-gn-wave'); GON.log.push('redwave');
      push(function () {
        if (GON.tile === tile) { try { tile.classList.remove('rk816t-gn-wave'); } catch (e0) {} }
        GON.log.push('done'); GON.done = true; GON.active = false;
        try { window.__rk816tGonow = { done: true, log: GON.log.slice(), at: now() }; } catch (e1) {}
      }, 1750);
    }, 10120 + 1900 + 320);
    return true;
  }
  function syncGonSeq() {
    var tile = gonowTile();
    if (!tile) { if (GON.tile || GON.active) { stopGonSeq(true); GON.tile = null; } return; }
    if (GON.tile !== tile) { stopGonSeq(true); GON.tile = tile; GON.done = false; }
    if (GON.done || GON.active) return;
    if (tile.querySelector('.tr-mm-map .tr-mm-pin-bubble') && tile.querySelector('.tr-mm-pin')) startGonSeq(tile);
  }

  /* ══ 부팅 ══════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { minimizeRoom(); } catch (e0) {}
    try { syncYtMic(); } catch (e1) {}
    try { syncChat90(); } catch (e2) {}
    try { bindGrabDragOpen(); } catch (e3) {}
    try { syncGonSeq(); } catch (e4) {}
  }
  function init() {
    tick();
    setInterval(tick, 110);
    window.addEventListener('resize', function () { try { syncChat90(); syncYtMic(); } catch (e0) {} });
    window.addEventListener('load', function () { tick(); });
  }

  window.__rk816t = {
    version: V,
    state: function () {
      var y = ytMicNow();
      var tt = root();
      var tile = gonowTile();
      return {
        room: { hints: !!$id('rk816sHints'), daily: !!$id('rk816sDaily'), ledBox: !!(function () { var e = $id('rk816lEq'); if (!e) return null; var c = getComputedStyle(e); return { bg: c.backgroundColor, border: c.borderTopWidth, shadow: c.boxShadow }; })() },
        ytMic: { show: !!y.show, st: y.st, failed: !!y.failed, playing: !!y.playing, onClass: !!(function () { var b = $id('rk816tYtMic'); return b && b.classList.contains('is-on'); })() },
        chat90: html.classList.contains('rk816t-chat90'),
        gonow: { active: GON.active, done: GON.done, log: GON.log.slice(), cls: tile ? tile.className : '' }
      };
    },
    openHomeChat: openHomeChat,
    minimizeRoom: minimizeRoom,
    syncChat90: syncChat90,
    syncYtMic: syncYtMic
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
