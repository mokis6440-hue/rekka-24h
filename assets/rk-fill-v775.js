/* ══════════════════════════════════════════════════════════════════════════
   v775 — 화면 크기 손잡이(고무줄) · 오른쪽 세로 크기 막대 · LIVE TV 음량/크기 통일
     · 01 고속도로 CCTV — 메인 1화면(고무줄 + 오른쪽 세로 막대) · 4분할 · 지도 를
       손가락으로 끌어 늘리고 줄인다. 높이는 기기에 기억(localStorage)한다.
     · 소리 없는 화면의 오른쪽 세로 막대 = «크기» / 소리 있는 TV 화면 = «음량»
     · 살짝 톡(7px 이내) 누르면 기본 크기로 복원.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var KEY_MAIN = 'rk-cctv-mainh-v775';
  var KEY_TILE = 'rk-cctv-tileh-v775';
  var KEY_MAP = 'rk-cctv-maph-v775';
  var KEY_TV = 'rkla-live-h';

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function $all(s) { try { return [].slice.call(document.querySelectorAll(s)); } catch (e) { return []; } }
  function ls(k, v) {
    try {
      if (v == null) return localStorage.getItem(k);
      localStorage.setItem(k, String(v));
    } catch (e) { return null; }
  }
  function num(v) { var n = parseInt(v, 10); return isFinite(n) ? n : 0; }
  function vh() { return window.innerHeight || 800; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function px(el) { return el && el.getBoundingClientRect ? Math.round(el.getBoundingClientRect().height) : 0; }

  /* ══ 공통 — 끌기(고무줄) 한 벌 ══════════════════════════════════════════
     gripEl : 손잡이 요소 · onChange(px) : 끄는 동안 실시간 · onEnd(px, tapped) */
  function wireDrag(el, opt) {
    if (!el || el.__rkWired) return;
    el.__rkWired = 1;
    var d = null;
    function down(ev) {
      if (ev.button != null && ev.button !== 0) return;
      ev.preventDefault();
      ev.stopPropagation();
      d = { id: ev.pointerId, y0: ev.clientY, h0: opt.get(), moved: 0, h: opt.get() };
      try { el.setPointerCapture(ev.pointerId); } catch (e0) {}
      el.classList.add('on', 'drag');
      if (opt.onDown) opt.onDown();
    }
    function move(ev) {
      if (!d || ev.pointerId !== d.id) return;
      ev.preventDefault();
      var dy = ev.clientY - d.y0;
      d.moved = Math.max(d.moved, Math.abs(dy));
      var mx = opt.max(), mn = opt.min();
      var h = d.h0 + dy * (opt.invert ? -1 : 1);
      if (h > mx) h = mx + (h - mx) * 0.3;          /* 고무줄 — 넘어가도 탄력으로 */
      else if (h < mn) h = mn - (mn - h) * 0.3;
      d.h = h;
      opt.set(h, false);
    }
    function up(ev) {
      if (!d) return;
      if (ev && ev.pointerId != null && ev.pointerId !== d.id) return;
      var moved = d.moved, h = d.h;
      d = null;
      el.classList.remove('on', 'drag');
      if (moved < 7) { opt.set(opt.def(), true); if (opt.onTap) opt.onTap(); return; }
      opt.set(clamp(h, opt.min(), opt.max()), true);
    }
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('keydown', function (ev) {
      var mx = opt.max(), mn = opt.min();
      if (ev.key === 'ArrowDown') { ev.preventDefault(); opt.set(clamp(opt.get() + (opt.invert ? -24 : 24), mn, mx), true); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); opt.set(clamp(opt.get() - (opt.invert ? -24 : 24), mn, mx), true); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); opt.set(opt.def(), true); }
    });
  }

  /* ══ ① CCTV 메인 1화면 — 아래 고무줄 + 오른쪽 세로 크기 막대 ═════════════ */
  var mainH = 0;          /* 0 = 기본(고무줄 안 당김) */

  function mainStages() {
    var p = $('#cctv-player');
    if (!p) return [];
    var out = [];
    var s1 = $('#cctv-slot1 .cctv-stage');
    var s2 = $('#cctv-slot2 .cctv-stage');
    if (s1 && s1.offsetParent !== null) out.push(s1);
    if (s2 && s2.offsetParent !== null) out.push(s2);
    return out;
  }
  function mainDef() {
    var st = $('#cctv-slot1 .cctv-stage');
    var p = $('#cctv-player');
    if (!st || !p) return 160;
    var was = p.classList.contains('rkc-sized');
    var prior = p.style.getPropertyValue('--rkc-h');
    if (was) { p.classList.remove('rkc-sized'); p.style.removeProperty('--rkc-h'); }
    var h = px(st) || Math.round((st.getBoundingClientRect().width || 360) * 9 / 16);
    if (was) { p.classList.add('rkc-sized'); if (prior) p.style.setProperty('--rkc-h', prior); }
    return h || 160;
  }
  function mainMax() { return Math.max(200, Math.round(vh() * 0.74)); }

  function mainApply(h, save) {
    var p = $('#cctv-player');
    if (!p) return;
    if (!h) { mainH = 0; p.classList.remove('rkc-sized'); p.style.removeProperty('--rkc-h'); }
    else {
      mainH = Math.round(h);
      p.classList.add('rkc-sized');
      p.style.setProperty('--rkc-h', mainH + 'px');
    }
    paintMainBar();
    var g = $('#cctv-grip');
    if (g) g.setAttribute('aria-valuenow', String(mainH || mainDef()));
    if (save) { if (mainH) ls(KEY_MAIN, mainH); else { try { localStorage.removeItem(KEY_MAIN); } catch (e) {} } }
  }
  function mainSet(h, save) { mainApply(h, save); }
  function paintMainBar() {
    var bar = $('#cctv-vbar'), fill = $('#cctv-vbar-fill'), knob = $('#cctv-vbar-knob'), tx = $('#cctv-vbar-num');
    if (!bar) return;
    var mn = 110, mx = mainMax(), h = mainH || mainDef();
    var pct = Math.round(((h - mn) / (mx - mn)) * 100);
    pct = clamp(pct, 0, 100);
    if (fill) fill.style.height = pct + '%';
    if (knob) knob.style.bottom = pct + '%';
    if (tx) tx.innerHTML = pct + '<i>%</i>';
    bar.setAttribute('aria-valuenow', String(pct));
    bar.setAttribute('aria-valuetext', '화면 크기 ' + pct + '% · ' + h + 'px');
  }

  function wireMain() {
    var g = $('#cctv-grip');
    if (g) {
      wireDrag(g, {
        get: function () { return mainH || mainDef(); },
        def: mainDef, min: function () { return 110; }, max: mainMax,
        set: function (h, save) { mainSet(h, save); },
        onTap: function () { toast('CCTV 화면을 기본 크기로'); }
      });
    }
    var bar = $('#cctv-vbar');
    if (bar) {
      /* 위로 밀면 커지고 아래로 밀면 작아진다 */
      wireDrag(bar, {
        invert: true,
        get: function () { return mainH || mainDef(); },
        def: mainDef, min: function () { return 110; }, max: mainMax,
        set: function (h, save) { mainSet(h, save); },
        onTap: function () { toast('CCTV 화면을 기본 크기로'); }
      });
    }
  }

  /* ══ ② 4분할 — 칸 아래 고무줄 ═══════════════════════════════════════════ */
  var tileH = 0;
  function tileBox() { return $('#cctv-room'); }
  function tileDef() {
    var r = tileBox();
    if (!r) return 150;
    var p = $('#cctv-player');
    var was = p && p.classList.contains('rkc-tiles');
    if (was) { p.classList.remove('rkc-tiles'); p.style.removeProperty('--rkc-th'); }
    var h = px(r) || 150;
    if (was) { p.classList.add('rkc-tiles'); p.style.setProperty('--rkc-th', h + 'px'); }
    return h;
  }
  function tileMax() { return Math.max(220, Math.round(vh() * 0.6)); }
  function tileApply(h, save) {
    var p = $('#cctv-player');
    if (!p) return;
    if (!h) { tileH = 0; p.classList.remove('rkc-tiles'); p.style.removeProperty('--rkc-th'); }
    else { tileH = Math.round(h); p.classList.add('rkc-tiles'); p.style.setProperty('--rkc-th', tileH + 'px'); }
    var g = $('#cctv-tile-grip');
    var bar = $('#cctv-tile-vbar');
    var mn = 90, mx = tileMax(), cur = tileH || tileDef();
    var pct = clamp(Math.round(((cur - mn) / (mx - mn)) * 100), 0, 100);
    if (g) g.setAttribute('aria-valuenow', String(tileH || tileDef()));
    if (bar) {
      var f = $('#cctv-tile-vbar-fill'), k = $('#cctv-tile-vbar-knob'), t = $('#cctv-tile-vbar-num');
      if (f) f.style.height = pct + '%';
      if (k) k.style.bottom = pct + '%';
      if (t) t.innerHTML = pct + '<i>%</i>';
      bar.setAttribute('aria-valuenow', String(pct));
    }
    if (save) { if (tileH) ls(KEY_TILE, tileH); else { try { localStorage.removeItem(KEY_TILE); } catch (e) {} } }
  }

  /* ══ ③ 지도 — 지도 아래 고무줄 ═══════════════════════════════════════════ */
  var mapH = 0;
  function mapEl() { return $('#cctv-map'); }
  function mapDef() {
    var m = mapEl();
    if (!m) return 268;
    m.classList.remove('rkc-sized');
    m.style.removeProperty('--rkc-mh');
    var h = px(m) || 268;
    return h;
  }
  function mapMax() { return Math.max(260, Math.round(vh() * 0.72)); }
  function mapApply(h, save) {
    var m = mapEl();
    if (!m) return;
    if (!h) { mapH = 0; m.classList.remove('rkc-sized'); m.style.removeProperty('--rkc-mh'); }
    else { mapH = Math.round(h); m.classList.add('rkc-sized'); m.style.setProperty('--rkc-mh', mapH + 'px'); }
    var g = $('#cctv-map-grip');
    var mn = 140, mx = mapMax(), cur = mapH || mapDef();
    var pct = clamp(Math.round(((cur - mn) / (mx - mn)) * 100), 0, 100);
    if (g) g.setAttribute('aria-valuenow', String(mapH || mapDef()));
    var bar = $('#cctv-map-vbar');
    if (bar) {
      var f = $('#cctv-map-vbar-fill'), k = $('#cctv-map-vbar-knob'), t = $('#cctv-map-vbar-num');
      if (f) f.style.height = pct + '%';
      if (k) k.style.bottom = pct + '%';
      if (t) t.innerHTML = pct + '<i>%</i>';
      bar.setAttribute('aria-valuenow', String(pct));
    }
    /* 지도 타일은 새 높이에 맞춰 다시 그린다 */
    try { if (window.rkCmap && window.rkCmap.resize) window.rkCmap.resize(); } catch (e) {}
  }

  /* ══ ④ 손잡이·막대 만들기 — 4분할·지도에는 없으니 여기서 붙인다 ══════════ */
  function mkGrip(id, label) {
    var d = document.createElement('div');
    d.className = 'cctv-grip';
    d.id = id;
    d.setAttribute('role', 'separator');
    d.setAttribute('tabindex', '0');
    d.setAttribute('aria-orientation', 'horizontal');
    d.setAttribute('aria-label', label);
    d.setAttribute('aria-valuemin', '90');
    d.setAttribute('aria-valuemax', String(Math.round(vh() * 0.7)));
    d.setAttribute('aria-valuenow', '150');
    d.innerHTML = '<i></i><i></i><i></i>';
    return d;
  }
  function mkBar(prefix, label) {
    var d = document.createElement('div');
    d.className = 'cctv-vbar';
    d.id = prefix;
    d.setAttribute('role', 'slider');
    d.setAttribute('tabindex', '0');
    d.setAttribute('aria-orientation', 'vertical');
    d.setAttribute('aria-valuemin', '0');
    d.setAttribute('aria-valuemax', '100');
    d.setAttribute('aria-valuenow', '50');
    d.setAttribute('aria-label', label);
    d.innerHTML = '<span class="cctv-vbar-num" id="' + prefix + '-num">50<i>%</i></span>'
      + '<div class="cctv-vbar-rail" id="' + prefix + '-rail">'
      + '<i class="cctv-vbar-fill" id="' + prefix + '-fill"></i>'
      + '<b class="cctv-vbar-knob" id="' + prefix + '-knob"></b></div>';
    return d;
  }

  function buildExtras() {
    /* 4분할 — 칸 바로 아래 고무줄 + 첫 칸 오른쪽 세로 크기 막대 */
    var room = tileBox();
    if (room && !$('#cctv-tile-grip')) {
      var g = mkGrip('cctv-tile-grip', '4분할 화면 크기 — 아래로 끌면 커지고, 살짝 누르면 기본 크기로 돌아갑니다');
      if (room.parentNode) room.parentNode.insertBefore(g, room.nextSibling);
      wireDrag(g, {
        get: function () { return tileH || tileDef(); },
        def: tileDef, min: function () { return 90; }, max: tileMax,
        set: function (h, save) { tileApply(h, save); },
        onTap: function () { toast('4분할을 기본 크기로'); }
      });
    }
    var cell = room && room.firstElementChild;
    if (cell && !$('#cctv-tile-vbar')) {
      /* 4분할은 아래 고무줄 하나로만 — 칸 안 세로 막대는 영상·이름을 가려서 두지 않는다 */
    }

    /* 지도 — 지도 바로 아래 고무줄 + 오른쪽 세로 크기 막대 */
    var map = mapEl();
    if (map && !$('#cctv-map-grip')) {
      var g2 = mkGrip('cctv-map-grip', '지도 크기 — 아래로 끌면 지도가 커지고, 살짝 누르면 기본 크기로 돌아갑니다');
      if (map.parentNode) map.parentNode.insertBefore(g2, map.nextSibling);
      wireDrag(g2, {
        get: function () { return mapH || mapDef(); },
        def: mapDef, min: function () { return 140; }, max: mapMax,
        set: function (h, save) { mapApply(h, save); },
        onTap: function () { toast('지도를 기본 크기로'); }
      });
    }
    if (map && !$('#cctv-map-vbar')) {
      /* 지도는 아래 고무줄 하나로만 — 지도 안 단추(＋·－·확대)와 겹치지 않게 */
    }
  }

  /* ══ ⑤ LIVE TV 모니터 — 소리 화면은 «음량», 소리 없는 화면은 «크기» ═════ */
  var SOUND_CH = { promo: 1, ad: 1, movie: 1, radio: 1, ytn: 1, yonhap: 1, kbs: 1 };

  function rklaState() {
    try { return window.rklaLive && window.rklaLive.state ? window.rklaLive.state() : null; } catch (e) { return null; }
  }
  function liveNeedsSize() {
    var st = rklaState();
    if (!st || !st.mounted) return false;
    var panes = $all('#rkla-live-panes .rkla-live-pane');
    if (!panes.length) return false;
    /* 보이는 칸 중에 «소리 있는 칸»이 하나라도 있으면 음량, 전부 소리 없는 칸(내 위치·앱 카드)이면 크기 */
    var any = false, sound = false;
    for (var i = 0; i < panes.length; i++) {
      var el = panes[i];
      if (el.hidden) continue;
      any = true;
      var k = el.getAttribute('data-pane');
      if (k === 'tv') { if (SOUND_CH[st.ch]) sound = true; }
      else if (k === 'yt' || k === 'shorts') sound = true;
    }
    return any && !sound;
  }

  function stageOf(card) { return card ? card.querySelector('.rkla-live-stage') : null; }
  function tvDef() {
    var card = $('#rkla-live'); if (!card) return 200;
    var st = stageOf(card); if (!st) return 200;
    var was = st.classList.contains('rkc-sized');
    if (was) { st.classList.remove('rkc-sized'); st.style.removeProperty('--rkla-rkc-h'); }
    var h = px(st) || 200;
    if (was) { st.classList.add('rkc-sized'); st.style.setProperty('--rkla-rkc-h', h + 'px'); }
    return h;
  }
  function tvMax() {
    var card = $('#rkla-live'); var st = stageOf(card);
    var top = st ? Math.max(0, st.getBoundingClientRect().top) : 120;
    return Math.max(240, Math.round(Math.min(vh() * 0.86, vh() - top - 90)));
  }
  function tvApply(h, save) {
    var card = $('#rkla-live'), st = stageOf(card);
    if (!st) return;
    if (!h) { st.classList.remove('rkc-sized'); st.style.removeProperty('--rkla-rkc-h'); }
    else { st.classList.add('rkc-sized'); st.style.setProperty('--rkla-rkc-h', Math.round(h) + 'px'); }
    paintSizebar();
    if (save !== false) {
      if (h) ls(KEY_TV, Math.round(h)); else { try { localStorage.removeItem(KEY_TV); } catch (e) {} }
    }
  }
  function paintSizebar() {
    var card = $('#rkla-live'); if (!card) return;
    var st = stageOf(card); if (!st) return;
    var bar = card.querySelector('.rkla-sizebar'); if (!bar) return;
    var mn = 120, mx = tvMax(), cur = px(st);
    var pct = clamp(Math.round(((cur - mn) / (mx - mn)) * 100), 0, 100);
    var f = bar.querySelector('.rkla-sizebar-fill'), k = bar.querySelector('.rkla-sizebar-knob'),
        t = bar.querySelector('.rkla-sizebar-num');
    if (f) f.style.height = pct + '%';
    if (k) k.style.bottom = pct + '%';
    if (t) t.innerHTML = pct + '<i>%</i>';
    bar.setAttribute('aria-valuenow', String(pct));
    bar.setAttribute('aria-valuetext', '모니터 크기 ' + pct + '% · ' + cur + 'px');
  }

  function buildTvBar(card) {
    /* v786(사장님 지시 2026-12-17 21:19 "화면키우기 세로막대 필요없어") —
       모니터 오른쪽 «화면 크기» 세로 막대를 만들지 않는다. 크기는 아래 고무줄(손잡이)과
       두 손가락 핀치가 맡는다. 소리 조절(음량)은 리모컨·모니터 음량 바 그대로 둔다. */
    return;
    /* eslint-disable no-unreachable */
    if (!card || card.querySelector('.rkla-sizebar')) return;
    var st = stageOf(card); if (!st) return;
    var bar = document.createElement('div');
    bar.className = 'rkla-sizebar';
    bar.setAttribute('role', 'slider');
    bar.setAttribute('tabindex', '0');
    bar.setAttribute('aria-orientation', 'vertical');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    bar.setAttribute('aria-valuenow', '50');
    bar.setAttribute('aria-label', '모니터 크기 — 위아래로 밀면 커지고 작아집니다(소리 없는 화면)');
    bar.innerHTML = '<span class="rkla-sizebar-num">50<i>%</i></span>'
      + '<div class="rkla-sizebar-rail"><i class="rkla-sizebar-fill"></i><b class="rkla-sizebar-knob"></b></div>';
    st.appendChild(bar);
    wireDrag(bar, {
      invert: true,
      get: function () { return px(stageOf(card)) || tvDef(); },
      def: tvDef,
      min: function () { return 120; },
      max: tvMax,
      set: function (h, save) { tvApply(h, save); },
      onTap: function () { toast('모니터를 기본 크기로'); }
    });
  }

  function syncLive() {
    var card = $('#rkla-live');
    if (!card) return;
    /* v786 — «크기» 모드 없음: 세로 막대는 늘 «음량»(있으면) 이고 화면 크기는 고무줄·핀치가 맡는다 */
    card.classList.remove('rkla-size-mode');
    var stale = card.querySelector('.rkla-sizebar');
    if (stale) { try { stale.parentNode.removeChild(stale); } catch (e0) {} }
  }

  /* LIVE TV 자체 고무줄을 잡으면 우리 크기 고정은 풀고 그쪽 고무줄에 맡긴다 */
  function watchTvGrip() {
    var g = $('#rkla-live-grip');
    if (!g || g.__rkV774) return;
    g.__rkV774 = 1;
    g.addEventListener('pointerdown', function () {
      var st = $('#rkla-live-stage');
      if (st) { st.classList.remove('rkc-sized'); st.style.removeProperty('--rkla-rkc-h'); }
      try { localStorage.removeItem(KEY_TV); } catch (e) {}
    }, true);
  }

  /* ══ ⑥ 작은 안내(토스트) ═════════════════════════════════════════════════ */
  var tEl = null, tTm = 0;
  function toast(msg) {
    try {
      if (!tEl) {
        tEl = document.createElement('div');
        tEl.id = 'rk-v775-toast';
        tEl.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:99999;'
          + 'padding:7px 13px;border-radius:999px;background:rgba(2,20,36,.86);color:#eaf6ff;'
          + 'font-size:11.5px;font-weight:900;letter-spacing:-.3px;pointer-events:none;'
          + 'box-shadow:0 6px 18px rgba(2,12,26,.45);opacity:0;transition:opacity .18s ease;'
          + 'font-family:inherit;white-space:nowrap';
        document.body.appendChild(tEl);
      }
      tEl.textContent = msg;
      tEl.style.opacity = '1';
      clearTimeout(tTm);
      tTm = setTimeout(function () { if (tEl) tEl.style.opacity = '0'; }, 1600);
    } catch (e) {}
  }

  /* ══ ⑦ 시작 · 기억한 크기 되살리기 ═══════════════════════════════════════ */
  var restored = false;
  function restoreSaved() {
    var p = $('#cctv-player');
    if (!p) return;
    var savedMain = num(ls(KEY_MAIN));
    if (savedMain >= 110 && !p.classList.contains('rkc-sized')) { restored = true; mainApply(savedMain, false); }
    if (!restored) { restored = true; paintMainBar(); }
    var savedTile = num(ls(KEY_TILE));
    if (savedTile >= 90 && !p.classList.contains('rkc-tiles')) tileApply(savedTile, false);
    var savedMap = num(ls(KEY_MAP));
    var m = mapEl();
    if (savedMap >= 140 && m && !m.classList.contains('rkc-sized')) mapApply(savedMap, false);
  }

  function boot() {
    var p = $('#cctv-player');
    if (!p) return false;
    wireMain();
    buildExtras();
    restoreSaved();
    watchTvGrip();
    syncLive();
    return true;
  }

  /* ══ ⑧ 観심 단추 글씨를 짧게(앨이 매번 길게 되돌려 놓는다) ═══════ */
  function shortFav() {
    var b = $('#cctv-favadd');
    if (!b) return;
    var on = b.classList.contains('on');
    var want = on ? '− 관심' : '+ 관심';
    if (b.textContent.replace(/\s+/g, ' ').trim() !== want) {
      b.innerHTML = (on ? '−' : '+') + ' 관심';
      b.setAttribute('aria-label', on ? '지금 보고 있는 CCTV를 관심 CCTV에서 해제' : '지금 보고 있는 CCTV를 관심 CCTV에 추가');
    }
  }

  /* ══ ⑪ CCTV 목록이 새로 오면 — 4분할·메인 1화면·지도 배지를 «즉시» 그 목록으로 ══
     · 돌발 배너 [CCTV 보기]·지역 검색으로 다른 좌표의 목록이 오면, 예전에 고른
       CCTV(sel)가 새 목록에 없을 때 화면이 검은 채로 멈춘다(사장님 15:35 캐처).
     · 새 목록이 오면 ①메인 1화면 = 목록 1번 ②4분할 = 2~5번 ③지도 핀·«카메라 N곳»
       배지를 바로 그 목록으로 맞춘다. */
  var lastList = '';
  function mapBadgeNow() {
    var C = window.rkCctv || {};
    var items = C.items || [], n = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      if (isFinite(Number(it.lat)) && isFinite(Number(it.lng))) n++;
    }
    var e = document.getElementById('cctv-cam-n');
    if (e && items.length) e.textContent = String(n);
    try { if (typeof window.rkCmapPaint === 'function') window.rkCmapPaint(); } catch (e2) {}
  }
  function cctvBindWatch() {
    var C = window.rkCctv;
    if (!C || !C.items) return;
    var items = C.items;
    var p = C.point || {};
    var sig = items.length + '#' + (p.lat || '') + '/' + (p.lng || '') + '#'
      + items.slice(0, 4).map(function (i) { return (i && i.name) || ''; }).join('|');
    if (sig === lastList) return;
    var first = !lastList;
    lastList = sig;
    if (!items.length) return;
    mapBadgeNow();
    var selOk = false;
    if (C.sel) {
      for (var i = 0; i < items.length; i++) { if (items[i] && items[i].name === C.sel.name) { selOk = true; break; } }
    }
    if (!selOk) {
      try { if (typeof window.rkCctvPlay === 'function') window.rkCctvPlay(0); } catch (eP) {}
      try { if (typeof window.rkCctvDuoAuto === 'function') window.rkCctvDuoAuto(); } catch (eD) {}
    }
    if (first) { setTimeout(mapBadgeNow, 900); return; }
    setTimeout(function () {
      mapBadgeNow();
      try { if (window.rkRoomReset) window.rkRoomReset(); else if (window.rkRoomRefresh) window.rkRoomRefresh(); } catch (eR) {}
    }, 500);
    setTimeout(function () {
      mapBadgeNow();
      try { if (window.rkRoomReset) window.rkRoomReset(); } catch (eR2) {}
    }, 1800);
  }
  setInterval(cctvBindWatch, 1200);

  /* ══ ⑫ 영상 «원본 비율» 그대로 — 꽉 차면서도 짤림 0 ══════════════════════════
     국가교통정보센터 CCTV는 3:2(720×480)·16:9(853×480)가 삭이고, 프레임을 16:9로
     고정하면 cover 가 위아래를 잘라 «도로명·안내 글씨» 가 잘린다.
     → 영상 메타데이터가 오면 그 비율로 프레임을 맞춘다(사장님 「짤리지 않게 채워」). */
  function arOf(v) {
    if (!v || !v.videoWidth || !v.videoHeight) return 0;
    return v.videoWidth / v.videoHeight;
  }
  function applyAR(v) {
    var ar = arOf(v);
    if (!ar) return;
    ar = Math.max(1.30, Math.min(1.86, ar));
    var p = $('#cctv-player');
    if (!p) return;
    p.style.setProperty('--rkc-ar', ar.toFixed(3));
    p.classList.add('rkc-ar-set');
    paintMainBar();
  }
  /* 영상 메타데이터가 늦게 와도 놓치지 않게 문서 전체에서 잡는다(loadedmetadata 는 버블 안 함) */
  try {
    document.addEventListener('loadedmetadata', function (ev) {
      var v = ev.target;
      if (!v || v.tagName !== 'VIDEO') return;
      try { if (!v.closest || !v.closest('#cctv-sheet')) return; } catch (e0) { return; }
      applyAR(v);
    }, true);
  } catch (eAr) {}

  function watchAR() {
    var vids = ['cctv-video', 'cctv-video2'].map(function (id) { return document.getElementById(id); });
    $all('#cctv-room video').forEach(function (v) { vids.push(v); });
    var p = $('#cctv-player');
    vids.forEach(function (v) {
      if (!v || v.__rkV775ar) return;
      v.__rkV775ar = 1;
      v.addEventListener('loadedmetadata', function () { applyAR(v); });
      if (v.readyState >= 1) applyAR(v);
    });
    /* 4분할은 한 비율로 통일 */
    if (p) {
      var ar = p.style.getPropertyValue('--rkc-ar');
      if (ar) { var r = $('#cctv-room'); if (r) r.style.setProperty('--rkc-tar', ar); }
    }
  }

  function tick() {
    try {
      if ($('#cctv-player')) {
        wireMain();
        buildExtras();
        restoreSaved();
        shortFav();
        watchAR();
      }
      watchTvGrip();
    } catch (e) {}
    try { syncLive(); } catch (e) {}
  }

  /* 観심 단추 글씨가 길게 다시 그려지면 바로 짧게 (깜박임 없이) */
  try {
    var fmo = new MutationObserver(function () {
      clearTimeout(fmo._t);
      fmo._t = setTimeout(shortFav, 60);
    });
    setTimeout(function () {
      var b = $('#cctv-favadd');
      if (b) fmo.observe(b, { childList: true, subtree: true, characterData: true });
    }, 1500);
    setInterval(function () {
      var b = $('#cctv-favadd');
      if (b && !b.__rkV774obs) { b.__rkV774obs = 1; try { fmo.observe(b, { childList: true, subtree: true, characterData: true }); } catch (e) {} }
    }, 2000);
  } catch (e) {}

  var lastResize = 0;
  window.addEventListener('resize', function () {
    var t = Date.now();
    if (t - lastResize < 120) return;
    lastResize = t;
    try {
      if (mainH) mainApply(clamp(mainH, 110, mainMax()), false);
      if (tileH) tileApply(clamp(tileH, 90, tileMax()), false);
      if (mapH) mapApply(clamp(mapH, 140, mapMax()), false);
      paintMainBar();
      paintSizebar();
    } catch (e) {}
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
  setTimeout(tick, 1500);
  setTimeout(tick, 4000);
  setInterval(tick, 2000);

  /* LIVE TV 칸이 바뀌면 바로 «음량 ↔ 크기» 를 바꾼다 */
  try {
    var lmo = null;
    function watchLive() {
      var box = $('#rkla-live-panes');
      if (!box || (lmo && lmo.__box === box)) return;
      if (lmo) { try { lmo.disconnect(); } catch (e) {} }
      lmo = new MutationObserver(function () { try { syncLive(); } catch (e) {} });
      lmo.__box = box;
      lmo.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'data-n'] });
    }
    setInterval(watchLive, 1200);
    setTimeout(watchLive, 900);
  } catch (e) {}

  /* CCTV 창이 열릴 때마다 */
  try {
    var prevOpen = window.rkCctvOpen;
    if (typeof prevOpen === 'function' && !prevOpen.__rkV775) {
      var nf = function () {
        var r = prevOpen.apply(this, arguments);
        setTimeout(boot, 350);
        setTimeout(boot, 1400);
        return r;
      };
      nf.__rkV775 = 1;
      window.rkCctvOpen = nf;
    }
  } catch (e) {}

  /* 바탕(유리 폴더)이 새로 그려질 때 */
  try {
    var mo = new MutationObserver(function () {
      clearTimeout(mo._t);
      mo._t = setTimeout(tick, 400);
    });
    document.addEventListener('DOMContentLoaded', function () {
      try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    });
    setTimeout(function () { try { mo.observe(document.body, { childList: true, subtree: true }); } catch (e) {} }, 1200);
  } catch (e) {}

  window.rkV775 = window.rkV774 = {
    main: function (h) { mainApply(h == null ? 0 : clamp(h, 110, mainMax()), true); return mainH; },
    tiles: function (h) { tileApply(h == null ? 0 : clamp(h, 90, tileMax()), true); return tileH; },
    map: function (h) { mapApply(h == null ? 0 : clamp(h, 140, mapMax()), true); return mapH; },
    state: function () {
      return {
        main: mainH, mainDef: mainDef(), mainMax: mainMax(),
        tiles: tileH, tileDef: tileDef(), map: mapH, mapDef: mapDef(),
        tvSizeMode: !!(function () { var c = $('#rkla-live'); return c && c.classList.contains('rkla-size-mode'); })()
      };
    }
  };
})();
