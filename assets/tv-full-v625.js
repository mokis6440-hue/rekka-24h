/* ══════════════════════════════════════════════════════════════════════════
   v625 — TV·영화 전체화면(가로 회전) · PC·스마트TV·모든 폰 「꽉 찬 영화 보기」

   사장님 지시
     · 전체화면(#rk-tv611.big)에서 머리줄·채널바·리모컨·속보자막은 영상 위에 얹는
       오버레이 — 3초 뒤 자동으로 사라지고, 화면을 한 번 터치하거나 마우스를 움직이면
       다시 나타났다가 3초 뒤 또 사라진다.
     · [↻ 가로 전체화면] — requestFullscreen() + screen.orientation.lock('landscape').
     · 메인 모니터의 영상 화면을 톡 터치하면 곧바로 전체화면 창(#rk-tv611.big)으로.
     · 유튜브 전용 모니터(#rkyo)의 영상 판도 톡 터치하면 전체화면으로 — 전체화면 안에서는
       [축소]·[닫기] 막대가 3초 뒤 사라지고 터치하면 다시 나타난다.
   이모지 금지 규칙 — 그림문자 없이 SVG/도형만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkTVFull625) return;
  window.__rkTVFull625 = 1;

  var HIDE_MS = 3000;

  var SVG_LAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<path d="M4.5 9.5A7.5 7.5 0 0 1 19 7.2"/><path d="M19.5 3.6v3.9h-3.9"/>'
    + '<path d="M19.5 14.5A7.5 7.5 0 0 1 5 16.8"/><path d="M4.5 20.4v-3.9h3.9"/></svg>';
  var SVG_SHR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M15 4v3.4A1.6 1.6 0 0 0 16.6 9H20"/><path d="M9 20v-3.4A1.6 1.6 0 0 0 7.4 15H4"/></svg>';
  var SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var SVG_CUP = '<svg class="rktf-rcm-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 15l6-6 6 6"/></svg>';
  var SVG_CDN = '<svg class="rktf-rcm-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';

  var S = {
    hideTimer: 0, wasBig: false, wasList: false, lastMove: 0,
    ytHideTimer: 0, timer: 0, rcInit: false, colBeforeBig: true
  };

  function $(id) { return document.getElementById(id); }
  function de() { return document.documentElement; }
  function tvBox() { return $('rk-tv611'); }
  function isBig() { var b = tvBox(); return !!(b && b.classList.contains('big')); }
  function listOpen() { var l = $('rkt-list'); return !!(l && !l.hidden); }
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function toast(msg) { try { if (typeof window.setToast === 'function') window.setToast(msg); } catch (e) {} }

  /* ── ① TV 전체화면 판 만들기 — [↻ 가로 전체화면] · 터치 깨우기 판 · 열기 판 ── */
  function ensureTv() {
    var box = tvBox();
    if (!box) return false;

    /* 영상 화면 자체를 톡 터치하면 → 전체화면 창(big)으로 (일반 모니터 상태에서만) */
    if (!box.querySelector('.rktf-open')) {
      var sc = box.querySelector('.rkt-screen');
      if (sc) {
        var op = document.createElement('div');
        op.className = 'rktf-open';
        op.setAttribute('role', 'button');
        op.setAttribute('aria-label', '영상 화면 — 누르면 전체화면으로 크게 봅니다');
        op.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (box.classList.contains('big')) return;
          try { if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true); } catch (e) {}
        });
        sc.appendChild(op);
      }
    }

    /* 머리줄의 [↻ 가로 전체화면] — [축소] 왼쪽 */
    var hd = box.querySelector('.rkt-hd');
    if (hd && !$('rkt-land')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rkt-ic rkt-land';
      b.id = 'rkt-land';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '가로 전체화면 — 화면을 가로로 꽉 채워 봅니다');
      b.innerHTML = SVG_LAND + '<span class="rktf-land-lb">가로 전체화면</span>';
      var ref = $('rkt-big');
      if (ref && ref.parentNode === hd) hd.insertBefore(b, ref); else hd.appendChild(b);
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        toggleFull();
      });
    }

    /* v625b — [리모컨 ∨] 을 모니터 머리줄 오른쪽 [소리][크게][닫기] 옆으로 옮겼다.
       접혀 있으면 모니터 아래 리모컨 줄/여백 자체가 없다(버튼을 눌렀을 때만 열림). */
    if (hd && !$('rkt-rc-mini')) {
      var mb = document.createElement('button');
      mb.type = 'button';
      mb.className = 'rkt-ic rkt-rc-mini';
      mb.id = 'rkt-rc-mini';
      mb.setAttribute('aria-expanded', 'false');
      mb.setAttribute('aria-label', '리모컨 열기 — 모니터 아래 리모컨 바 펼치기');
      mb.innerHTML = '<span class="rktf-rcm-lb">리모컨</span>' + SVG_CDN;
      var sndRef = $('rkt-snd');
      if (sndRef && sndRef.parentNode === hd) hd.insertBefore(mb, sndRef); else hd.appendChild(mb);
      mb.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        toggleRemote();
      });
    }

    /* 숨긴 막대를 한 번 터치로 깨우는 투명 판 */
    if (!$('rktf-tap')) {
      var tap = document.createElement('div');
      tap.id = 'rktf-tap';
      tap.className = 'rktf-tap';
      tap.setAttribute('aria-hidden', 'true');
      box.appendChild(tap);
      tap.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        wake();
      });
    }

    /* [🔊] 를 터치하면 나타나는 세로 빨간 볼륨 바(모니터 오른쪽 가장자리) */
    if (!$('rktf-vol')) {
      var vs = document.createElement('div');
      vs.id = 'rktf-vol';
      vs.className = 'rktf-vol';
      vs.hidden = true;
      vs.setAttribute('role', 'slider');
      vs.setAttribute('aria-label', 'TV 음량 — 위아래로 밀어 조절');
      vs.setAttribute('aria-valuemin', '0');
      vs.setAttribute('aria-valuemax', '100');
      vs.setAttribute('aria-valuenow', '80');
      vs.innerHTML = '<span class="rktf-vol-num" id="rktf-vol-num">80</span>'
        + '<div class="rktf-vol-rail" id="rktf-vol-rail"><i class="rktf-vol-fill" id="rktf-vol-fill"></i><b class="rktf-vol-knob" id="rktf-vol-knob"></b></div>';
      box.appendChild(vs);
      bindVol(vs);
    }
    if (hd) {
      var alt = $('rkt-alt');
      var land = $('rkt-land');
      if (alt && alt.nextSibling !== land) hd.insertBefore(land, alt.nextSibling);
    }
    return true;
  }

  /* ── ② 3초 자동 숨김 / 터치·마우스로 다시 보이기 ── */
  function clearHide() { if (S.hideTimer) { clearTimeout(S.hideTimer); S.hideTimer = 0; } }
  function armHide() {
    clearHide();
    if (!isBig() || listOpen()) return;
    S.hideTimer = setTimeout(function () {
      S.hideTimer = 0;
      var b = tvBox();
      if (!b || !b.classList.contains('big')) return;
      if (listOpen()) return;
      b.classList.add('rktf-hide');
    }, HIDE_MS);
  }
  /* ── 리모컨 바 접기/펴기 (머리줄 [리모컨 ∨]) ── */
  function remoteState() {
    try { return (window.rkTVRemote && window.rkTVRemote.state) ? window.rkTVRemote.state() : null; } catch (e) { return null; }
  }
  function remoteCollapsed() {
    var st = remoteState();
    return st ? !!st.collapsed : true;
  }
  function setRemoteCollapsed(v) {
    try {
      if (window.rkTVRemote && window.rkTVRemote.setCollapsed) window.rkTVRemote.setCollapsed(!!v);
    } catch (e) {}
    paintMini();
  }
  function toggleRemote() {
    setRemoteCollapsed(!remoteCollapsed());
  }
  function paintMini() {
    var mb = $('rkt-rc-mini');
    if (!mb) return;
    var col = remoteCollapsed();
    mb.classList.toggle('on', !col);
    mb.setAttribute('aria-expanded', col ? 'false' : 'true');
    mb.setAttribute('aria-label', col ? '리모컨 열기 — 모니터 아래 리모컨 바 펼치기' : '리모컨 접기 — 모니터 아래 리모컨 바 닫기');
    var ic = mb.querySelector('.rktf-rcm-ic');
    if (ic) ic.outerHTML = col ? SVG_CDN : SVG_CUP;
  }

  function wake() {
    var b = tvBox();
    if (!b) return;
    if (!b.classList.contains('big')) { b.classList.remove('rktf-hide'); return; }
    b.classList.remove('rktf-hide');
    armHide();
  }

  function measure() {
    var b = tvBox();
    if (!b || !b.classList.contains('big')) {
      de().style.removeProperty('--rktf-rc-h');
      de().style.removeProperty('--rktf-ch-h');
      return;
    }
    var rc = $('rkt-rc');
    var ch = b.querySelector('.rkt-chbar');
    var rh = rc ? Math.round(rc.getBoundingClientRect().height) : 0;
    var chh = ch ? Math.round(ch.getBoundingClientRect().height) : 0;
    de().style.setProperty('--rktf-rc-h', (rh > 4 ? rh : 48) + 'px');
    de().style.setProperty('--rktf-ch-h', (chh > 4 ? chh : 42) + 'px');
  }

  /* ── [🔊] 터치 → 세로 빨간 볼륨 바(0~100%) · 손가락/마우스 드래그 · 3초 뒤 자동 숨김 ── */
  var S_VOL_HIDE = 0;
  function curVol() {
    try { if (window.rkTVRemote && window.rkTVRemote.state) return Math.max(0, Math.min(100, Math.round(Number(window.rkTVRemote.state().vol) || 0))); } catch (e) {}
    return 80;
  }
  function paintVol(v) {
    v = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    var f = $('rktf-vol-fill'), k = $('rktf-vol-knob'), n = $('rktf-vol-num'), b = $('rktf-vol');
    if (f) f.style.height = v + '%';
    if (k) k.style.bottom = v + '%';
    if (n) n.textContent = String(v);
    if (b) b.setAttribute('aria-valuenow', String(v));
  }
  function armVolHide() {
    if (S_VOL_HIDE) { clearTimeout(S_VOL_HIDE); S_VOL_HIDE = 0; }
    S_VOL_HIDE = setTimeout(function () {
      S_VOL_HIDE = 0;
      var b = $('rktf-vol');
      if (!b || b.hidden) return;
      b.classList.add('rktf-vol-off');
      setTimeout(function () {
        var b2 = $('rktf-vol');
        if (b2 && b2.classList.contains('rktf-vol-off')) { b2.hidden = true; b2.classList.remove('rktf-vol-off'); }
      }, 230);
    }, 3000);
  }
  function openVol() {
    var b = $('rktf-vol'); if (!b) return;
    b.hidden = false;
    b.classList.remove('rktf-vol-off');
    paintVol(curVol());
    setVolAt(curVol(), false);
    armVolHide();
  }
  function closeVol() {
    var b = $('rktf-vol'); if (!b) return;
    if (S_VOL_HIDE) { clearTimeout(S_VOL_HIDE); S_VOL_HIDE = 0; }
    b.classList.add('rktf-vol-off');
    setTimeout(function () {
      var b2 = $('rktf-vol');
      if (b2 && b2.classList.contains('rktf-vol-off')) { b2.hidden = true; b2.classList.remove('rktf-vol-off'); }
    }, 230);
  }
  function volVisible() { var b = $('rktf-vol'); return !!(b && !b.hidden && !b.classList.contains('rktf-vol-off')); }
  function setVolAt(v, notify) {
    v = Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
    paintVol(v);
    try { if (window.rkTVRemote && window.rkTVRemote.setVol) window.rkTVRemote.setVol(v, true); } catch (e) {}
    if (notify) armVolHide();
  }
  function volFromY(clientY) {
    var rail = $('rktf-vol-rail'); if (!rail) return curVol();
    var r = rail.getBoundingClientRect();
    if (r.height <= 0) return curVol();
    var t = (clientY - r.top) / r.height;
    return Math.round(Math.max(0, Math.min(1, 1 - t)) * 100);
  }
  var VOL_DRAG = 0;
  function bindVol(box) {
    var rail = $('rktf-vol-rail'); if (!rail) return;
    vsDown(rail, box);
    function vsDown(el, bx) {
      el.addEventListener('pointerdown', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        VOL_DRAG = 1;
        try { el.setPointerCapture(ev.pointerId); } catch (e0) {}
        setVolAt(volFromY(ev.clientY), true);
      });
      el.addEventListener('pointermove', function (ev) {
        if (!VOL_DRAG) return;
        ev.preventDefault(); ev.stopPropagation();
        setVolAt(volFromY(ev.clientY), true);
      });
      var up = function (ev) { if (!VOL_DRAG) return; VOL_DRAG = 0; try { el.releasePointerCapture(ev.pointerId); } catch (e1) {} armVolHide(); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('touchstart', function (ev) { ev.stopPropagation(); }, { passive: true });
    }
  }

  /* ── ③ [↻ 가로 전체화면] — 진짜 전체화면 + 가로 고정 ── */
  function lockLand() {
    try {
      var so = screen.orientation || screen.webkitOrientation;
      if (so && so.lock) {
        var p = so.lock('landscape');
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) {}
  }
  function toggleFull() {
    var box = tvBox();
    if (!box) return false;
    var fe = fsEl();
    if (fe) {
      try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
      return false;
    }
    var req = box.requestFullscreen || box.webkitRequestFullscreen;
    if (!req) { toast('이 브라우저는 전체화면을 지원하지 않습니다.'); return false; }
    try {
      var p = req.call(box, { navigationUI: 'hide' });
      if (p && p.then) {
        p.then(function () { lockLand(); paintLand(); wake(); })['catch'](function () {});
      } else { lockLand(); paintLand(); wake(); }
    } catch (e2) {}
    return true;
  }
  function paintLand() {
    var b = $('rkt-land');
    if (!b) return;
    var fs = !!(fsEl() && fsEl().id === 'rk-tv611');
    b.classList.toggle('on', fs);
    b.setAttribute('aria-pressed', fs ? 'true' : 'false');
    var lb = b.querySelector('.rktf-land-lb');
    if (lb) lb.textContent = fs ? '전체화면 닫기' : '가로 전체화면';
    b.setAttribute('aria-label', fs ? '전체화면 닫기 — 원래 화면으로' : '가로 전체화면 — 화면을 가로로 꽉 채워 봅니다');
  }

  /* ── ④ 유튜브 전용 모니터(#rkyo) — 영상 판 터치 = 전체화면 · [축소][닫기] ── */
  function ytStage() { return $('rkyo-stage'); }
  function ytEnsure() {
    var st = ytStage();
    if (!st) return false;
    if (!st.querySelector('.rktf-yt-tap')) {
      var tap = document.createElement('div');
      tap.className = 'rktf-yt-tap';
      tap.setAttribute('aria-hidden', 'true');
      st.appendChild(tap);
      tap.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var fe = fsEl();
        if (fe && fe.id === 'rkyo-stage') { ytWake(); return; }
        var bg = $('rkyo-big');
        if (bg) bg.click();
      });
    }
    if (!st.querySelector('.rktf-yt-bar')) {
      var bar = document.createElement('div');
      bar.className = 'rktf-yt-bar';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '유튜브 전체화면 조작');
      bar.innerHTML = '<span class="rktf-yt-lb">유튜브 전체화면</span><span class="rktf-yt-sp"></span>'
        + '<button type="button" class="rktf-yt-b" data-r="shrink">' + SVG_SHR + '<span>축소</span></button>'
        + '<button type="button" class="rktf-yt-b" data-r="close">' + SVG_X + '<span>닫기</span></button>';
      st.appendChild(bar);
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        var r = b.getAttribute('data-r');
        if (r === 'shrink') {
          try { if (document.exitFullscreen) document.exitFullscreen(); } catch (e1) {}
        } else if (r === 'close') {
          try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e2) {}
          var x = $('rkyo-x');
          if (x) x.click();
        }
      });
    }
    return true;
  }
  function ytWake() {
    var st = ytStage();
    if (!st) return;
    var fe = fsEl();
    if (!(fe && fe.id === 'rkyo-stage')) return;
    st.classList.remove('rktf-hide');
    if (S.ytHideTimer) { clearTimeout(S.ytHideTimer); S.ytHideTimer = 0; }
    S.ytHideTimer = setTimeout(function () {
      S.ytHideTimer = 0;
      var s2 = ytStage();
      var f2 = fsEl();
      if (s2 && f2 && f2.id === 'rkyo-stage') s2.classList.add('rktf-hide');
    }, HIDE_MS);
  }
  function syncYtFs(on) {
    var st = ytStage();
    if (!on) {
      if (S.ytHideTimer) { clearTimeout(S.ytHideTimer); S.ytHideTimer = 0; }
      if (st) st.classList.remove('rktf-hide');
      return;
    }
    ytEnsure();
    if (st) { st.classList.remove('rktf-hide'); ytWake(); }
  }

  /* ── ⑤ 전체화면 상태 변화 + 유튜브·네이버 iframe 의 화면 탈취 자동 차단 ──
     · 유튜브·네이버 iframe 이 스스로 전체화면(allowfullscreen)을 열어 폰 화면을 뺏어가면
       곧바로 되돌리고(exitFullscreen), 우리 앱 컨테이너(#rk-tv611 · #rkyo-stage) 안에서만
       크게 보이게 가둔다. iframe 의 allowfullscreen 도 자동으로 걷어 낸다. */
  var ALLOWED_FS = { 'rk-tv611': 1, 'rkyo-stage': 1 };
  S.blocked = 0; S.guarded = 0; S.lastBlock = '';
  function guardIframes() {
    var list = document.querySelectorAll('iframe');
    for (var i = 0; i < list.length; i++) {
      var f = list[i], ch = false;
      if (f.hasAttribute('allowfullscreen')) { f.removeAttribute('allowfullscreen'); ch = true; }
      if (f.hasAttribute('webkitallowfullscreen')) { f.removeAttribute('webkitallowfullscreen'); ch = true; }
      if (f.hasAttribute('mozallowfullscreen')) { f.removeAttribute('mozallowfullscreen'); ch = true; }
      var al = f.getAttribute('allow');
      if (al && /fullscreen/i.test(al)) {
        f.setAttribute('allow', al.replace(/\s*;?\s*fullscreen/ig, '').replace(/^\s*;\s*/, ''));
        ch = true;
      }
      try { if (f.allowFullscreen === true) { f.allowFullscreen = false; ch = true; } } catch (eA) {}
      if (ch) S.guarded++;
    }
  }
  function onFsChange() {
    var fe = fsEl();
    if (fe && !ALLOWED_FS[fe.id]) {
      /* 남의 전체화면(유튜브 iframe · 네이버 등)은 즉시 거둬들이고 우리 창 안으로 가둔다 */
      S.blocked++;
      S.lastBlock = fe.id || fe.tagName || 'iframe';
      try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (eB) {}
      try { if (fe.closest && fe.closest('#rk-tv611') && window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true); } catch (eC) {}
      return;
    }
    var tvFs = !!(fe && fe.id === 'rk-tv611');
    var ytFs = !!(fe && fe.id === 'rkyo-stage');
    de().classList.toggle('rk-tv-fs', tvFs);
    de().classList.toggle('rktf-yt-fs', ytFs);
    if (tvFs) { lockLand(); wake(); }
    else if (!fe) {
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {}
    }
    paintLand();
    syncYtFs(ytFs);
  }
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  document.addEventListener('load', function (ev) {
    var t = ev.target;
    if (t && t.tagName === 'IFRAME') guardIframes();
  }, true);

  /* ── ⑥ 깨우기 손짓 — 터치 · 마우스 · 휠 · 키 ── */
  function anyActive() {
    var fe = fsEl();
    return isBig() || !!(fe && fe.id === 'rkyo-stage');
  }
  function onAct() {
    if (!anyActive()) return;
    var fe = fsEl();
    if (fe && fe.id === 'rkyo-stage') { ytWake(); return; }
    wake();
  }
  function onMove() {
    if (!anyActive()) return;
    var now = Date.now();
    if (now - S.lastMove < 150) return;
    S.lastMove = now;
    var fe = fsEl();
    if (fe && fe.id === 'rkyo-stage') {
      var st = ytStage();
      if (st && st.classList.contains('rktf-hide')) ytWake(); else ytWake();
      return;
    }
    var b = tvBox();
    if (b && b.classList.contains('rktf-hide')) wake(); else wake();
  }
  /* [🔊] 터치 → 음소거 토글 대신 세로 볼륨 바(핸드폰·PC·전체화면 공통) */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var sb = t && t.closest ? t.closest('#rkt-snd') : null;
    if (!sb) return;
    ev.preventDefault(); ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
    if (!ensureTv()) return;
    if (volVisible()) closeVol(); else openVol();
  }, true);

  document.addEventListener('pointerdown', onAct, true);
  document.addEventListener('touchstart', onAct, { capture: true, passive: true });
  document.addEventListener('mousemove', onMove, true);
  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('wheel', onAct, { capture: true, passive: true });
  document.addEventListener('keydown', onAct, true);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      var fe = fsEl();
      if (isBig()) wake();
      if (fe && fe.id === 'rkyo-stage') ytWake();
    }
  });
  window.addEventListener('resize', function () { measure(); if (isBig()) wake(); });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { measure(); if (isBig()) wake(); }, 260);
  });

  /* ── ⑦ 상태 동기화(가볍게 250ms 마다 + 즉시) ── */
  function sync() {
    var box = tvBox();
    if (box) {
      ensureTv();
      var big = box.classList.contains('big');
      if (!S.rcInit && remoteState()) { S.rcInit = true; setRemoteCollapsed(true); }
      if (big !== S.wasBig) {
        S.wasBig = big;
        if (big) {
          ensureTv();
          S.colBeforeBig = remoteCollapsed();
          setRemoteCollapsed(false);          /* 전체화면에서는 리모컨 바를 펼쳐 둔다 */
          measure();
          box.classList.remove('rktf-hide');
          armHide();
        } else {
          clearHide();
          box.classList.remove('rktf-hide');
          setRemoteCollapsed(S.colBeforeBig !== false ? true : false);
          paintLand();
          if (fsEl() && fsEl().id === 'rk-tv611') { try { document.exitFullscreen(); } catch (e0) {} }
        }
      }
      if (big) {
        measure();
        var lo = listOpen();
        if (lo !== S.wasList) {
          S.wasList = lo;
          if (lo) { clearHide(); box.classList.remove('rktf-hide'); }
          else armHide();
        }
      } else S.wasList = false;
    }
    if (ytStage()) ytEnsure();
    guardIframes();
    paintLand();
    paintMini();
  }

  function boot() {
    sync();
    if (S.timer) clearInterval(S.timer);
    S.timer = setInterval(sync, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.rkTVFull = {
    wake: wake,
    volOpen: openVol, volClose: closeVol, volSet: function (v) { setVolAt(v, true); },
    hideNow: function () { var b = tvBox(); if (b && isBig()) b.classList.add('rktf-hide'); },
    toggleFull: toggleFull,
    enterBig: function () { try { if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true); } catch (e) {} },
    state: function () {
      var b = tvBox();
      var fe = fsEl();
      return {
        big: isBig(),
        hidden: !!(b && b.classList.contains('rktf-hide')),
        fullscreen: fe ? (fe.id || fe.tagName) : '',
        orientation: (function () { try { return (screen.orientation && screen.orientation.type) || ''; } catch (e) { return ''; } })(),
        landBtn: !!$('rkt-land'),
        landLabel: ($('rkt-land') ? $('rkt-land').textContent.trim() : ''),
        rcH: (function () { return parseInt(de().style.getPropertyValue('--rktf-rc-h'), 10) || 0; })(),
        chH: (function () { return parseInt(de().style.getPropertyValue('--rktf-ch-h'), 10) || 0; })(),
        yt: $('rkyo') ? !$('rkyo').hidden : false,
        ytStageFs: !!(fe && fe.id === 'rkyo-stage'),
        ytHidden: !!(ytStage() && ytStage().classList.contains('rktf-hide')),
        blocked: S.blocked, guarded: S.guarded, lastBlock: S.lastBlock,
        remoteCollapsed: remoteCollapsed(), miniBtn: !!$('rkt-rc-mini'),
        volVisible: volVisible(), vol: curVol()
      };
    }
  };
})();
