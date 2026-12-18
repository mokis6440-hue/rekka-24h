/* m25209d — index.html L25209 에서 분리 (v621) */
var rkHaz = { raf: 0, key: '', data: null, w: 0, h: 0, iw: 0, ih: 0 };
function rkHazEls() {
  var box = document.getElementById('tv-haz');
  return box ? box.getElementsByTagName('i') : [];
}
function rkHazData() {
  var idx = rkTv.i % (RK_TV_HAZ.length || 1);
  var key = String(idx);
  if (rkHaz.key === key && rkHaz.data) return rkHaz.data;
  var txt = RK_TV_HAZ[idx] || RK_TV_HAZ[0] || '';
  var parts = txt ? String(txt).split(' ') : [];
  var nums = [];
  for (var k = 0; k < parts.length; k++) nums.push(rkTvNum(parts[k], 0));
  rkHaz.key = key;
  rkHaz.data = nums;
  return nums;
}
function rkHazBox() {
  var box = document.getElementById('tv-haz');
  var f = document.getElementById('tv-frame');
  if (!box || !f) return false;
  var cw = f.clientWidth || 1, ch = f.clientHeight || 1;
  var v = rkTvLayers()[rkTv.act];
  var ar = (v && v.videoWidth && v.videoHeight) ? (v.videoWidth / v.videoHeight) : (16 / 9);
  var w = cw, h = cw / ar;
  if (h > ch) { h = ch; w = ch * ar; }
  rkHaz.w = w; rkHaz.h = h; rkHaz.iw = cw; rkHaz.ih = ch;
  try {
    box.style.width = w + 'px';
    box.style.height = h + 'px';
    box.style.left = ((cw - w) / 2) + 'px';
    box.style.top = ((ch - h) / 2) + 'px';
    var els = rkHazEls();
    for (var k = 0; k < els.length; k++) {
      var d = (w * (RK_HAZ_SIZE[k] || 3.4) / 100);
      els[k].style.width = d + 'px';
      els[k].style.height = d + 'px';
    }
  } catch (e) { return false; }
  return true;
}
function rkHazDraw() {
  var els = rkHazEls();
  if (!els.length) return;
  var v = rkTvLayers()[rkTv.act];
  if (!v) return;
  var d = rkHazData();
  var n = Math.floor(d.length / RK_HAZ_PER);
  if (n < 2) return;
  var dur = rkTvNum(v.duration, 0);
  if (!(dur > 0)) dur = 5;
  var ct = rkTvNum(v.currentTime, 0);
  if (ct < 0) ct = 0;
  if (ct > dur - 0.05) ct = dur - 0.05;
  var p = (ct / dur) * (n - 1);
  var i = Math.floor(p);
  if (i < 0) i = 0;
  if (i > n - 2) i = n - 2;
  var u = p - i;
  var a0 = i * RK_HAZ_PER, a1 = (i + 1) * RK_HAZ_PER;
  for (var k = 0; k < els.length && k < RK_HAZ_N; k++) {
    var o = k * 2;
    var x = d[a0 + o] * (1 - u) + d[a1 + o] * u;
    var y = d[a0 + o + 1] * (1 - u) + d[a1 + o + 1] * u;
    var px = x / 100 * rkHaz.w, py = y / 100 * rkHaz.h;
    els[k].style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0) translate(-50%,-50%)';
  }
}
function rkHazLive() {
  if (rkTv.mode !== 'tv') return false;
  try { if (document.hidden) return false; } catch (e0) {}
  try {
    var b = document.body;
    if (b.classList.contains('stage-off') || b.classList.contains('chatting') ||
        b.classList.contains('kb-open') || b.classList.contains('cc-on') ||
        b.classList.contains('details-open')) return false;
  } catch (e1) {}
  /* 영상이 보이는 동안은 시작 전·장면 전환·일시정지 순간에도 끊기지 않고 계속 깜빡인다 */
  return true;
}
function rkHazLoop() {
  rkHaz.raf = 0;
  var box = document.getElementById('tv-haz');
  if (!rkHazLive()) { if (box) box.classList.add('paused'); return; }
  if (box) box.classList.remove('paused');
  var f = document.getElementById('tv-frame');
  if (f && (f.clientWidth !== rkHaz.iw || f.clientHeight !== rkHaz.ih)) rkHazBox();
  if (!rkHaz.w) rkHazBox();
  try { rkHazDraw(); } catch (e2) {}
  try { rkHaz.raf = requestAnimationFrame(rkHazLoop); } catch (e3) { rkHaz.raf = 0; }
}
var rkHazHooked = false;
function rkHazHook() {
  if (rkHazHooked) return;
  rkHazHooked = true;
  var vs = rkTvLayers();
  for (var i = 0; i < vs.length; i++) {
    (function (el) {
      try {
        el.addEventListener('pause', function () {
          var h = document.getElementById('tv-haz');
          if (h) h.classList.add('paused');
        });
        el.addEventListener('playing', function () {
          var h = document.getElementById('tv-haz');
          if (h) h.classList.remove('paused');
          rkHazKick();
        });
      } catch (e0) {}
    })(vs[i]);
  }
}
try { setTimeout(function () { try { rkHazBox(); rkHazDraw(); rkHazKick(); } catch (e) {} }, 80); } catch (eBoot) {}
function rkHazKick() {
  try { rkHazHook(); } catch (e1) {}
  if (rkHaz.raf) return;
  try { rkHaz.raf = requestAnimationFrame(rkHazLoop); } catch (e) { rkHaz.raf = 0; }
}
try {
  window.addEventListener('resize', function () { try { rkHazBox(); } catch (e0) {} });
  window.addEventListener('orientationchange', function () { try { rkHazBox(); } catch (e1) {} });
} catch (eWin) {}
function rkTvNextIdx() { var total = RK_TV_SCENES.length || 1; return (rkTv.i + 1) % total; }
function rkTvScene(n, autoplay) {
  var els = rkTvLayers();
  if (!els.length) return;
  /* v539 — 광고 영상이 떠 있으면 장면 순환을 멈추고 광고 표시를 먼저 내린다 */
  if (window.rkAd && rkAd.on) { try { rkAd.on = 0; rkAd.id = ''; if (typeof rkAdPaint === 'function') rkAdPaint(null); } catch (eAd0) {} }
  var total = RK_TV_SCENES.length || 1;
  var i = ((n % total) + total) % total;
  var sc = RK_TV_SCENES[i] || RK_TV_SCENES[0];
  if (!sc) return;
  var v = els[rkTv.act] || els[0];
  if (!v) return;
  rkTv.i = i;
  rkTv.xfade = 0;
  rkTv.wait = 0;
  var url = rkTvSrc(sc);
  if (v.getAttribute('src') !== url) {
    try { v.setAttribute('src', url); } catch (e1) {}
    try { v.load(); } catch (e2) {}
  }
  for (var k = 0; k < els.length; k++) { try { els[k].classList.toggle('on', els[k] === v); } catch (e3) {} }
  var f = document.getElementById('tv-frame');
  if (f) { f.setAttribute('data-scene', String(i + 1)); f.classList.toggle('tv-drama', !!sc.drama); }
  rkTv.turn++;
  rkBeam.key = '';
  rkSirenHalt(); rkHornHalt();
  rkTvPreload();
  rkBgmPlay(sc.bgm, true);
  rkSirenPlay(sc, sc.sirenAt);                 /* v69 — 7편·8편이면 경광등 사이렌 */
  rkHornPlay(sc, sc.hornAt);                   /* v69 — 7편이면 1.2초 뒤 에어혼 */
  if (autoplay !== false) rkTvPlay();
}
function rkTvNext() { rkTvScene(rkTv.i + 1, true); }
function rkTvPreload() {
  var els = rkTvLayers();
  if (!els.length) return;
  if (window.rkAd && rkAd.on) return;          /* v539 — 광고 중에는 다음 편을 미리 받지 않는다 */
  var total = RK_TV_SCENES.length || 1;
  if (els.length < 2 || total <= 1) {
    /* 미니앱처럼 한 편뿐 — 그 한 편을 loop 로 계속 돌린다 */
    var one = els[rkTv.act] || els[0];
    for (var j = 0; j < els.length; j++) { try { els[j].loop = (els[j] === one); } catch (e0) {} }
    if (els.length > 1) {
      var spare = els[1 - rkTv.act];
      if (spare) { try { spare.pause(); } catch (e1) {} try { spare.removeAttribute('src'); } catch (e2) {} }
    }
    return;
  }
  var nx = RK_TV_SCENES[rkTvNextIdx()];
  if (!nx) return;
  var to = els[1 - rkTv.act];
  if (!to) return;
  try { to.loop = false; } catch (e3) {}
  try { to.autoplay = false; } catch (e3b) {}
  try { to.pause(); } catch (e3c) {}          /* 뒤에서 미리 받는 레이어는 조용히 */
  var url = rkTvSrc(nx);
  if (to.getAttribute('src') === url && to.readyState >= 3) return;   /* 이미 준비 끝 */
  if (to.getAttribute('src') !== url) {
    try { to.setAttribute('src', url); } catch (e4) {}
    try { to.load(); } catch (e5) {}
    try { to.pause(); } catch (e6) {}
  }
}
function rkTvMaybeXfade() {
  if (rkTv.mode !== 'tv') return;
  if (window.rkAd && rkAd.on) return;          /* v539 — 광고 재생 중에는 다음 편으로 넘어가지 않는다 */
  var els = rkTvLayers();
  if (els.length < 2 || RK_TV_SCENES.length <= 1) return;
  var from = els[rkTv.act];
  try {
    var cap = document.getElementById('tv-end-cap');
    if (cap) cap.classList.toggle('on', rkTv.i === (RK_TV_SCENES.length - 1) && !!from && rkTvNum(from.currentTime, 0) >= 3.0);
  } catch (eCap) {}
  if (rkTv.xfade) return;
  if (!from || from.paused || from.ended) return;
  var d = rkTvNum(from.duration, 0);
  if (!(d > 0)) return;
  if (d - rkTvNum(from.currentTime, 0) > RK_TV_LEAD) return;
  var to = els[1 - rkTv.act];
  if (!to) return;
  if (to.readyState >= 3) { rkTvXfade(); return; }
  if (rkTv.wait) return;
  /* 아직 첫 프레임이 안 왔으면 준비되는 그 순간 넘어간다(영상이 끝나기 전에) */
  rkTv.wait = 1;
  var onReady = function () {
    try { to.removeEventListener('canplay', onReady); } catch (e0) {}
    try { to.removeEventListener('canplaythrough', onReady); } catch (e1) {}
    rkTv.wait = 0;
    if (!rkTv.xfade && rkTv.mode === 'tv' && rkTvLayers()[rkTv.act] === from) rkTvXfade();
  };
  try { to.addEventListener('canplay', onReady); } catch (e2) {}
  try { to.addEventListener('canplaythrough', onReady); } catch (e3) {}
}
function rkTvXfade() {
  var els = rkTvLayers();
  if (els.length < 2 || rkTv.xfade) return;
  var from = els[rkTv.act], to = els[1 - rkTv.act];
  if (!from || !to || from === to) return;
  var total = RK_TV_SCENES.length || 1;
  /* v546 — 1번(엑시언트 세트)이 한 바퀴 끝나면 2번 플레이스토어 영상으로 이어서 */
  if (rkTv.i >= total - 1 && typeof rkBaseSetDone === 'function' && rkBaseSetDone()) return;
  var i = (rkTv.i + 1) % total;
  /* v556 — sc(다음 장면)가 빠져 있어 전환마다 ReferenceError 가 났다(장면이 넘어가지 않던 원인) */
  var sc = RK_TV_SCENES[i] || RK_TV_SCENES[0];
  if (!sc) return;
  var url = rkTvSrc(sc);
  if (to.getAttribute('src') !== url) {
    /* 미리 받아 둔 편이 아니면 지금이라도 걸어 두고 넘어간다 */
    try { to.setAttribute('src', url); } catch (e0) {}
    try { to.load(); } catch (e1) {}
  }
  rkTv.xfade = 1;
  rkTv.i = i;
  try { to.currentTime = 0; } catch (e2) {}
  try { to.muted = true; } catch (e3) {}
  var f = document.getElementById('tv-frame');
  if (f) { f.setAttribute('data-scene', String(i + 1)); f.classList.toggle('tv-drama', !!sc.drama); }
  var go = function () {
    /* v548 — 새 영상만 남긴다: 이전 영상은 즉시 멈추고 음소거, 처음으로 되돌려 잔상·소리 겹침을 없앤다 */
    /* v588 — 새 영상을 먼저 켜고, 그 위에서 이전 영상이 0.6초에 걸쳐 사라진다(하얀 깜빡임 없음).
       이전 영상은 크로스페이드가 끝난 뒤(아래 setTimeout) 멈춘다. */
    try { from.muted = true; } catch (eF1) {}
    try { to.style.opacity = ''; } catch (eF3) {}
    try { to.classList.add('on'); } catch (e4) {}
    try { from.classList.remove('on'); } catch (e5) {}
    try { from.style.opacity = ''; } catch (eF2) {}
    rkTv.act = (els.indexOf(to) >= 0) ? els.indexOf(to) : rkTv.act;
    rkTv.turn++;
    rkBeam.key = '';
    rkSirenHalt(); rkHornHalt();
    rkBgmPlay(sc.bgm, true);
    rkSirenPlay(sc, sc.sirenAt);               /* v69 — 새 장면이 7편·8편이면 사이렌 */
    rkHornPlay(sc, sc.hornAt);                 /* v69 — 7편이면 1.2초 뒤 에어혼 */
    setTimeout(function () {
      /* 크로스페이드가 끝난 뒤 — 이전 레이어를 멈추고 그다음 편(idx+2)을 미리 받아 둔다 */
      try { if (from !== rkTvLayers()[rkTv.act]) from.pause(); } catch (e6) {}
      try { if (from !== rkTvLayers()[rkTv.act]) from.currentTime = 0; } catch (e7) {}
      rkTv.xfade = 0;
      rkTvPreload();
    }, RK_TV_FADE + 80);
  };
  var p = null;
  try { p = to.play(); } catch (e8) { p = null; }
  if (p && p.then) {
    p.then(function () { rkTv.fails = 0; go(); })['catch'](function () {
      /* 새 레이어가 막히면(데이터 절약) 예전 레이어를 그대로 두고 ▶ 안내 */
      rkTv.xfade = 0;
      rkTv.i = (i - 1 + total) % total;
      rkTvBlocked();
    });
  } else go();
}
function rkTvEndedFallback() {
  var els = rkTvLayers();
  var total = RK_TV_SCENES.length || 1;
  if (els.length < 2 || total <= 1) { rkTvScene(rkTv.i + 1, true); return; }
  var from = els[rkTv.act], to = els[1 - rkTv.act];
  if (rkTv.i >= total - 1 && typeof rkBaseSetDone === 'function' && rkBaseSetDone()) return;
  var i = (rkTv.i + 1) % total;
  var sc = RK_TV_SCENES[i];
  if (!from || !to || !sc) { rkTvScene(i, true); return; }
  rkTv.i = i;
  rkTv.xfade = 0;
  rkTv.wait = 0;
  try { to.currentTime = 0; } catch (e0) {}
  rkTv.act = (els.indexOf(to) >= 0) ? els.indexOf(to) : rkTv.act;
  try { from.classList.remove('on'); } catch (e1) {}
  try { to.classList.add('on'); } catch (e2) {}
  var f = document.getElementById('tv-frame');
  if (f) { f.setAttribute('data-scene', String(i + 1)); f.classList.toggle('tv-drama', !!sc.drama); }
  var p = null;
  try { p = to.play(); } catch (e3) { p = null; }
  if (p && p.then) p['catch'](function () { rkTvBlocked(); });
  rkTv.turn++;
  rkBeam.key = '';
  rkSirenHalt(); rkHornHalt();
  rkBgmPlay(sc.bgm, true);
  rkSirenPlay(sc, sc.sirenAt);                 /* v69 — 7편·8편이면 사이렌 */
  rkHornPlay(sc, sc.hornAt);                   /* v69 — 7편이면 에어혼 */
  setTimeout(function () {
    try { if (from !== rkTvLayers()[rkTv.act]) from.pause(); } catch (e4) {}
    try { if (from !== rkTvLayers()[rkTv.act]) from.currentTime = 0; } catch (e5) {}
    rkTvPreload();
  }, 120);
}
function rkTvBlocked() {
  /* 자동재생이 막히면(절전·데이터 절약) ▶ 한 번만 눌러 달라고 조용히 알린다 */
  if (rkTv.mode !== 'tv') return;
  if (rkTv.fails++ > 2) return;
  var ov = document.getElementById('tv-play');
  if (ov) ov.hidden = false;
}
function rkTvPlay() {
  if (rkStageHold) return;                   /* v75 — 첫 화면을 떠나 있으면 다시 켜지 않는다 */
  var els = rkTvLayers();
  var v = els[rkTv.act] || els[0];
  if (!v || rkTv.mode !== 'tv') return;
  for (var k = 0; k < els.length; k++) { try { els[k].muted = true; } catch (e0) {} }   /* 영상 자체는 늘 소리 없음 */
  /* v552 — 사용자가 직접 고른 영상(rkAd.sound)만 소리를 살린다(자동 순환은 조용히) */
  var sndOn = !!(window.rkAd && rkAd.on && rkAd.sound);
  if (sndOn) { try { v.muted = false; } catch (eSnd) {} }
  var p = null;
  try { p = v.play(); } catch (e) { p = null; }
  if (p && p.then) {
    p.then(function () {
      rkTv.fails = 0;
      var ov = document.getElementById('tv-play');
      if (ov) ov.hidden = true;
      try { rkHazKick(); } catch (eHz) {}          /* v74 — 비상등 깜빡임 시작 */
      /* v556 — 광고주 영상·기본영상 2·3·4 에서는 기본영상 배경음을 겹쳐 내지 않는다 */
      if (window.rkAd && rkAd.on) { try { rkBgmPauseAll(); } catch (eBgm0) {} }
      else rkBgmPlay((RK_TV_SCENES[rkTv.i] || {}).bgm || 'heavy', false);
      if (sndOn) { try { rkAdSoundUp(v); } catch (eSnd2) {} }   /* v552 — 재생이 시작된 뒤에도 소리 유지 */
    })['catch'](function () { rkTvBlocked(); });
  }
}
function rkTvSet(mode) {
  rkTv.mode = (mode === 'sky') ? 'sky' : 'tv';
  try { document.body.classList.toggle('tv-mode', rkTv.mode === 'tv'); } catch (e) {}
  /* 모드를 바꾸면 화면 맨 위부터 다시 보여 준다 */
  try {
    var pg = document.querySelector('.page');
    if (pg) pg.scrollTop = 0;
    if (window.scrollTo) window.scrollTo(0, 0);
  } catch (e) {}
  rkTvChip();
  var els = rkTvLayers();
  var ov = document.getElementById('tv-play');
  if (rkTv.mode === 'tv') {
    rkTvPlay();
    if (window.rkAd && rkAd.on) { try { rkBgmPauseAll(); } catch (eBgm1) {} }
    else rkBgmPlay((RK_TV_SCENES[rkTv.i] || {}).bgm || 'heavy', false);
  } else {
    if (ov) ov.hidden = true;
    rkTv.wait = 0;
    rkSirenHalt(); rkHornHalt();         /* v69 — 하늘 무대에서는 사이렌·에어혼을 걷는다 */
    try { rkTvExpandTo(false); } catch (e4) {}
    for (var k = 0; k < els.length; k++) { try { els[k].pause(); } catch (e2) {} }
    rkBgmSync();
    var auds = rkBgm.els || [];
    for (var j = 0; j < auds.length; j++) { try { auds[j].pause(); } catch (e3) {} }
  }
  try { if (window.__rkStat) window.__rkStat('tv_mode', rkTv.mode === 'tv' ? 'TV영상' : '하늘'); } catch (e) {}
}
function rkTvZoomOn() {
  var f = document.getElementById('tv-frame');
  if (!f) return false;
  try { return f.classList.contains('tv-expanded'); } catch (e) { return false; }
}
function rkTvExpandTo(on) {
  var f = document.getElementById('tv-frame');
  if (!f) return false;
  var want = (on === undefined) ? !rkTvZoomOn() : !!on;
  if (want === rkTvZoomOn()) return want;
  try { f.classList.toggle('tv-expanded', want); } catch (e0) {}
  try { document.body.classList.toggle('tv-zoom', want); } catch (e1) {}
  /* v80 — 폰이 허락하면 브라우저 전체화면으로(회전도 자동), 안 되면 CSS 전체화면으로 */
  try {
    if (want) {
      if (f.requestFullscreen && !document.fullscreenElement) {
        var pr = f.requestFullscreen({ navigationUI: 'hide' });
        if (pr && pr.catch) pr.catch(function () {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      var ex = document.exitFullscreen();
      if (ex && ex.catch) ex.catch(function () {});
    }
  } catch (eFs) {}
  setTimeout(function () { try { rkHazBox(); rkHazKick(); } catch (e4) {} }, 60);   /* v74 — 확대하면 영상 상자가 바뀐다 */
  /* 확대해도 그 자리에서 이어서 재생한다(멈춰 있었으면 시작) */
  try { var v = rkTvVideo(); if (want && v && v.paused) rkTvPlay(); } catch (e2) {}
  try { if (window.__rkStat) window.__rkStat('tv_zoom', want ? '확대' : '축소'); } catch (e3) {}
  return want;
}
try {
  document.addEventListener('fullscreenchange', function () {
    try {
      var f0 = document.getElementById('tv-frame');
      if (!f0) return;
      if (!document.fullscreenElement && f0.classList.contains('tv-expanded')) {
        f0.classList.remove('tv-expanded');
        document.body.classList.remove('tv-zoom');
        rkTvStopIfHidden();
      }
    } catch (eFc) {}
  });
  document.addEventListener('webkitfullscreenchange', function () {
    try {
      var f1 = document.getElementById('tv-frame');
      if (!f1) return;
      if (!document.webkitFullscreenElement && f1.classList.contains('tv-expanded')) {
        f1.classList.remove('tv-expanded');
        document.body.classList.remove('tv-zoom');
      }
    } catch (eFc2) {}
  });
} catch (eFc0) {}
function rkTvStopIfHidden() { try { rkJunkNoop(); } catch (e) {} }
function rkJunkNoop() {}
function rkTvTap(ev) {
  /* v543 — 영상을 좌우로 쓱 민 경우에는 확대/축소로 받지 않는다 */
  try { if (window.rkAd && rkAd.swipedAt && (Date.now() - rkAd.swipedAt) < 700) return; } catch (eSw) {}
  var t = ev && ev.target;
  try {
    if (t && t.closest && t.closest('.tv-vol, .tv-snd, .tv-play, .tv-close')) return;
  } catch (e) {}
  /* v80 — 한 번 누르면 크게, 다시 누르면 원래대로(토글) */
  rkTvExpandTo();
}
function rkTvZoomCmd(text) {
  var t = String(text == null ? '' : text).toLowerCase().replace(/[\s.,!?~"'“”‘’·…\-_\/]+/g, '');
  if (!t || t.length > 24) return false;
  if (!document.getElementById('tv-frame')) return false;
  if (/(소리|음악|볼륨|브금|배경음악|스피커|노래|마이크|카메라|촬영|녹화|벨|전화|문자)/.test(t)) return false;
  var hasView = /(영상|화면|티비|tv|비디오|동영상)/.test(t);
  var big = /(확대|크게|늘려|늘리|키워|키우|전체화면|풀화면|넓게|최대)/.test(t);
  var small = /(축소|작게|줄여|줄이|원래대로|원래|되돌|복귀|돌려)/.test(t);
  var on = rkTvZoomOn();
  /* 확대 중의 "닫아 | 닫기 | 축소" — 가장 먼저 */
  if (on && /^(닫아|닫기|닫아줘|닫어|닫아주세요|축소|줄여)$/.test(t)) {
    rkTvExpandTo(false);
    try { setToast(' 영상을 원래 크기로 되돌렸어요.'); } catch (e0) {}
    return true;
  }
  if (!hasView) {
    /* 영상·화면을 말하지 않아도, 확대/축소를 확실히 가리키는 짧은 말만 받는다
       (예: "크게 해줘" · "늘려" · "원래대로" · "전체화면") — "조금 더" 같은 볼륨 말은 건드리지 않는다 */
    /* 단 "크게" | "작게" | "키워" | "줄여" 만으로는 볼륨 명령(rkTvMusicCmd)이 먼저 잡도록 남겨 둔다 */
    var bareBig = /^(조금|좀|더|한번|한단계)?(크게해|크게해줘|크게해주세요|늘려|늘려줘|확대|확대해|확대해줘|전체화면|풀화면)$/.test(t);
    var bareSmall = /^(조금|좀|더|한번|한단계)?(작게해|작게해줘|작게해주세요|줄여줘|축소|축소해|축소해줘|원래대로|원래|되돌려|복귀)$/.test(t);
    if (!bareBig && !bareSmall) return false;
  }
  if (small && !big) {
    rkTvExpandTo(false);
    try { setToast(' 영상을 원래 크기로 되돌렸어요.'); } catch (e1) {}
    return true;
  }
  if (big) {
    rkTvExpandTo(true);
    try { setToast(' 영상을 화면 가득 크게 봐요. 다시 터치하거나  를 누르면 원래대로 돌아와요.'); } catch (e2) {}
    return true;
  }
  return false;
}
function rkTvToggle() {
  rkTvSet(rkTv.mode === 'tv' ? 'sky' : 'tv');
  setToast(rkTv.mode === 'tv'
    ? ' TV 영상 화면으로 바꿨어요. 오른쪽 아래 스피커로 배경음악을 맞출 수 있어요.'
    : ' 하늘·캐릭터 무대로 돌아왔어요.');
}
function rkTvBoot() {
  var els = rkTvLayers();
  rkTvChip();
  rkBgmLoad();
  rkBgmSync();
  rkBgmPaint();
  for (var k = 0; k < els.length; k++) {
    (function (el, pos) {
      try { el.muted = true; } catch (e0) {}
      try { el.setAttribute('playsinline', ''); } catch (e1) {}
      el.addEventListener('ended', function () {
        if (rkTv.mode !== 'tv') return;
        if (window.rkAd && rkAd.on) {      /* v546 — 기본영상 2·3·광고도 끝나면 다음 편으로 이어서 */
          /* v593(#86013·#86042) — [고정] 고정 중이면 다음 번호·1번으로 넘어가지 않고 그 고정 영상만 다시 튼다 */
          try {
            if (typeof rkAdBasePin === 'function' && rkAdBasePin()) {
              var _pin = (typeof rkAdBasePinN === 'function' ? rkAdBasePinN() : 0) || parseInt(rkAd.baseN, 10) || 1;
              rkBasePick(_pin, true);
              return;
            }
          } catch (ePinEnd) {}
          try {
            var bn = parseInt(rkAd.baseN, 10) || 0;
            if (bn >= 1) {
              var _ord = rkBaseOrder(), _i = _ord.indexOf(bn);
              if (_ord.length <= 1) { rkBasePick(_ord[0] || bn, true); return; }          /* 한 편만 고른 경우 그 영상만 반복 */
              var _nx = _ord[(_i + 1) % _ord.length];
              if (_i === _ord.length - 1) { if (!rkAdHeroNext()) rkBasePick(_ord[0], true); return; }   /* 순서 마지막 → 광고 한 편 → 처음 */
              rkBasePick(_nx, true); return;
            }
            if (!bkBaseKeep()) { if (!rkAdHeroNext()) rkBasePick(1, true); }
          } catch (eAdEnd) {}
          return;
        }
        if (RK_TV_SCENES.length <= 1) return;              /* 미니앱 한 편은 loop */
        rkTv.bad = 0;
        if (rkTvLayers()[rkTv.act] === el) rkTvEndedFallback();
      });
      el.addEventListener('error', function () {
        if (rkTv.mode !== 'tv') return;
        if (window.rkAd && rkAd.on) { try { rkAdFail(); } catch (eAdF) {} return; }   /* v539 — 광고 영상 오류는 기본 영상으로 */
        if (rkTvLayers()[rkTv.act] !== el) { rkTv.preBad = (rkTv.preBad || 0) + 1; return; }
        /* 한 편이 안 열리면(전송 오류·미니앱) 조용히 다음 편으로 — 편수만큼 실패하면 멈춘다 */
        if (rkTv.bad++ >= RK_TV_SCENES.length) return;
        setTimeout(function () { if (rkTv.mode === 'tv') rkTvScene(rkTv.i + 1, true); }, 600);
      });
      el.addEventListener('loadeddata', function () { if (rkTvLayers()[rkTv.act] === el) rkTvPlay(); });
      el.addEventListener('canplay', function () { if (rkTvLayers()[rkTv.act] === el) rkTvPlay(); });
      el.addEventListener('playing', function () {
        if (rkTvLayers()[rkTv.act] === el) {
          rkTv.bad = 0;
          try { if (rkTv.i === 0 && !rkTv._pre0) { rkTv._pre0 = 1; setTimeout(rkTvPreload, 1200); } } catch (ePre) {}
          return;
        }
        /* v68 — 뒤에서 미리 받는 레이어가 저절로 재생되면(autoplay) 조용히 멈춘다.
           크로스페이드 중에는 두 레이어가 함께 재생되어야 하므로 건드리지 않는다. */
        if (!rkTv.xfade) { try { el.pause(); } catch (e3) {} }
      });
      el.addEventListener('timeupdate', function () {
        if (rkTvLayers()[rkTv.act] !== el) return;
        rkTvMaybeXfade();
        try { rkBeamTick(); } catch (eBeam) {}          /* v73(#30883) 쌍라이트 번쩍 */
      });
      el.addEventListener('pause', function () {
        if (rkStageHold) return;            /* v75 — 우리가 멈춘 것은 스스로 되감지 않는다 */
        if (rkTv.mode !== 'tv' || document.hidden) return;
        if (rkTvLayers()[rkTv.act] !== el) return;
        if (!el.ended && el.readyState > 1) setTimeout(function () { if (rkTv.mode === 'tv' && el.paused) rkTvPlay(); }, 150);
      });
    })(els[k], k);
  }
  /* timeupdate 는 1초에 몇 번뿐이라 — 0.1초마다 한 번씩 끝자락을 살핀다 */
  try {
    setInterval(function () {
      rkTvMaybeXfade();
      if (!rkStageHold) { try { rkHazKick(); } catch (eHz) {} }   /* v74 — 멈췄다 돌아왔을 때 다시 깜빡이게 */
    }, 100);
  } catch (e2) {}
  /* v75 — 첫 화면을 떠나면 영상·음악·사이렌을 멈추고, 첫 화면에 완전히 돌아오면 다시 켠다 */
  try { setInterval(rkStageGate, 250); } catch (e75) {}
  try { rkStageGate(); } catch (e75b) {}
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (rkStageHold) return;               /* v75 — 다음 화면을 보던 중 돌아와도 영상·음악은 그대로 멈춤 */
    if (rkTv.mode === 'tv') { rkTvPlay(); rkBgmPlay(rkBgm.mood || 'heavy', false); }
  });
  /* v69(#29260) — 컴퓨터에서 Esc 로도 크게 보기에서 나온다 */
  try {
    document.addEventListener('keydown', function (e) {
      if (e && (e.key === 'Escape' || e.keyCode === 27)) rkTvExpandTo(false);
    });
  } catch (e3esc) {}
  /* 첫 터치(브라우저가 요구하는 손짓) 한 번이면 영상도 음악도 함께 시작한다 */
  var rkBootSirenFired = false;
  document.addEventListener('pointerdown', function () {
    rkSirenUnlock();                     /* v69 — 첫 손짓에 오디오 잠금을 풀어 둔다 */
    if (rkTv.mode !== 'tv') return;
    var v = rkTvVideo();
    if (v && v.paused) rkTvPlay();
    rkBgmSync();
    if (!rkBootSirenFired) {
      rkBootSirenFired = true;
      setTimeout(function () {
        try {
          var sc0 = RK_TV_SCENES[rkTv.i] || RK_TV_SCENES[0];
          if (sc0 && sc0.siren) rkSirenPlay(sc0, 0);
          if (sc0 && sc0.horn) rkHornPlay(sc0, 0.9);
          if (sc0) rkBeamFire(sc0);
        } catch (eSb) {}
      }, 60);
    }
    var el = rkBgm.el;
    if (!rkBgm.off && (!el || el.paused)) rkBgmPlay(rkBgm.mood || (RK_TV_SCENES[rkTv.i] || {}).bgm || 'heavy', false);
  }, { passive: true });
  rkTvScene(0, true);
}
try { rkTvBoot(); } catch (e) {}
function rkCamSpeechCtor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
function rkCamVoiceHint(msg) {
  var el = rkCamEl('cam-vhint');
  if (!el) return;
  /* v665 — 레키 대답 자막이 떠 있는 동안에는 다른 상태문이 덮어 지우지 않는다 */
  if (!msg && rkCamVoice && rkCamVoice._capUntil && Date.now() < rkCamVoice._capUntil) return;
  if (rkCamVoice.switching && !rkCamVoice.on) { el.textContent = ' 음성으로 실행을 끄고 마이크를 카메라로 넘기는 중이에요…'; el.style.color = '#b8f5dc'; return; }
  if (msg) { el.textContent = msg; el.style.color = '#b8f5dc'; return; }
  el.style.color = '';
  var recSt = rkCam.rec ? rkCam.rec.state : '';
  var recOn = (recSt === 'recording');
  var paused = (recSt === 'paused');
  var s = '';
  if (rkCamRegLive() && !rkCam.shot) {
    s = rkCamVoice.ready
      ? ' 지금 말씀하세요! 어떤 걸 도와드릴까요? — “사진 찍어”·“찰칵”·“촬영해”처럼 말하면 바로 찍힙니다'
      : ' 마이크 준비 중… 이어서 바로 듣겠습니다';
  }
  else if (!rkCamVoice.on) s = rkCamVoice.note || ' 음성을 켜면 “촬영”·“오케이”·“닫아”·“뒤로”로도 조작해요';
  else if (rkCam.shot) s = '“분석”은 레키 판독 · “보내”·“전송”은 상황실 · “삭제”·“다시 찍어”는 재촬영 · “닫아”는 닫기';
  else if (paused) s = '“계속”·“이어서”로 이어 찍고, “정지”로 마무리해요';
  else if (recOn) s = '녹화 중 · “정지”·“스톱”·“오케이” 정지 · “잠깐” 일시정지'
    + (rkCam.audioOn ? '' : ' · 소리 없이 녹화');
  else if (rkCam.mode === 'video') s = '“시작”·“녹화”·“오케이”·“지금”·“굿”으로 녹화 시작'
    + (rkCam.audioOn ? ' (소리도 함께)' : ' · 소리 없이 녹화');
  else s = '“촬영”·“사진”·“오케이”로 찍고, “동영상”·“카메라”라고 하면 모드가 바뀌어요';
  el.textContent = s;
}
var rkCamGreetT = null;
function rkCamVoiceReady(on) {
  rkCamVoice.ready = !!on;
  var btn = rkCamEl('cam-vbtn');
  if (btn && rkCamVoice.on) {
    btn.classList.toggle('on', true);
    btn.setAttribute('aria-pressed', 'true');
    btn.textContent = on ? ' 듣는 중 · 지금 말씀하세요' : ' 마이크 준비 중…';
  }
  try { rkCamVoiceHint(''); } catch (e) {}
}
function rkCamGreetClear() {
  if (rkCamGreetT) { try { clearTimeout(rkCamGreetT); } catch (e) {} rkCamGreetT = null; }
}
function rkCamGreetArm() {
  rkCamGreetClear();
  rkCamGreetT = setTimeout(function () {
    rkCamGreetT = null;
    try {
      if (!rkCamVoice.on || !rkCamIsOpen()) return;
      if (rkCam.shot) return;
      if (rkCamVoice.greeted) return;
      rkCamVoice.greeted = 1;
      if (rkCamSilenceSince && (Date.now() - rkCamSilenceSince) < 900) return;   /* 방금 말이 들렸으면 인사 안 함 */
      if (typeof speak === 'function') speak('어떤 걸 도와드릴까요? 말씀하시면 듣고 알려 드릴게요.', 'ko');
    } catch (e) {}
  }, 1200);
}
function rkCamVoiceFlash(txt) {
  rkCamVoiceHint(' “' + String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 24) + '” 들었어요');
  setTimeout(function () { if (rkCamIsOpen() && !(rkCamVoice._capUntil && Date.now() < rkCamVoice._capUntil)) rkCamVoiceHint(''); }, 1700);
}
function rkCamVoiceStopRec() {
  var rec = rkCamVoice.rec;
  rkCamVoice.rec = null;
  rkCamVoice.sid++;
  if (rec) {
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
  }
}
function rkCamVoiceStop() {
  rkCamVoice.on = false;
  rkCamVoice.switching = false;
  try { rkCamGreetClear(); } catch (eG2) {}
  rkCamVoice.ready = false;
  if (rkCamVoice.timer) { clearTimeout(rkCamVoice.timer); rkCamVoice.timer = null; }
  if (rkCamVoice.wd) { clearInterval(rkCamVoice.wd); rkCamVoice.wd = null; }
  if (rkCamVoice.hearT) { clearTimeout(rkCamVoice.hearT); rkCamVoice.hearT = null; }
  var hEl = rkCamEl('cam-hear');
  if (hEl) { hEl.hidden = true; hEl.textContent = ''; }
  rkCamVoiceStopRec();
  var btn = rkCamEl('cam-vbtn');
  if (btn) { btn.classList.remove('on'); btn.setAttribute('aria-pressed', 'false'); btn.textContent = ' 음성 촬영 대기'; }
}
function rkCamVoiceArm(ms) {
  if (rkCamVoice.timer) { clearTimeout(rkCamVoice.timer); rkCamVoice.timer = null; }
  if (!rkCamVoice.on || !rkCamIsOpen()) return;
  rkCamVoice.timer = setTimeout(function () { rkCamVoiceStart(); }, ms || 320);
}
function rkCamVoiceStart() {
  var C = rkCamSpeechCtor();
  if (!C || !rkCamVoice.on || !rkCamIsOpen()) return;
  if (rkCamVoice.rec) return;
  var rec = null;
  try { rec = new C(); } catch (e) { rkCamVoiceArm(900); return; }
  var sid = ++rkCamVoice.sid;
  rkCamVoice.rec = rec;
  rec.lang = 'ko-KR';
  /* v64(#28052 · #28065) — 말끝나기 전 중간 결과(interim)까지 받는다:
     "뒤로"·"닫기"·"창 닫아"가 말하는 도중에도 바로 먹히고, 들린 말이 화면에 작게 흐른다. */
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  rec.onstart = function () {
    if (sid !== rkCamVoice.sid) return;
    rkCamVoice.fails = 0;
    rkCamVoice.soft = 0;   /* v529 — 마이크를 잡았으니 '전환 중 재시도' 횟수도 비운다 */
    try { rkCamVoiceReady(true); } catch (eR0) {}
    try { if (rkCamIsOpen() && !rkCam.shot) rkCamVoiceHint(''); } catch (eR1) {}
    try { rkCamGreetArm(); } catch (eR2) {}
  };
  rec.onresult = function (ev) {
    if (sid !== rkCamVoice.sid) return;
    /* v520 — 사용자가 말하기 시작하면 첫 인사(1.2초)는 취소하고, 읽고 있던 소리도 바로 멈춘다 */
    try { rkCamGreetClear(); } catch (eG1) {}
    var fin = '', itr = '';
    try {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        var r = ev.results[i];
        var t = (r && r[0] && r[0].transcript) || '';
        if (!t) continue;
        if (r.isFinal) fin += t; else itr += t;
      }
    } catch (e) {}
    if (fin || itr) {
      rkCamTouch();
      try {
        var _heard = String(fin || itr).replace(/\s+/g, '');
        if (_heard.length >= 2) { rkCamSilenceSince = 0; stopSpeaking(); }
        else rkCamSilenceSince = Date.now();
      } catch (eSp) {}
      rkCamHear(fin || itr);
      rkCamVoiceHeard(fin || itr);
    }
  };
  rec.onerror = function (ev) {
    if (sid !== rkCamVoice.sid) return;
    var err = (ev && ev.error) || '';
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      rkCamVoice.note = '마이크 권한이 꺼져 있어 음성 명령을 쓸 수 없어요. 버튼으로 찍어 주세요.';
      rkCamVoiceStop();
      rkCamVoiceHint(rkCamVoice.note);
      return;
    }
    /* v529(#64368) — 카메라를 막 열었을 때(직전까지 메인 음성이 마이크를 쓰던 중) 나는 aborted·audio-capture 는
       고장이 아니라 아직 마이크가 풀리지 않은 것이다. fails 를 올리지 말고 250ms 뒤 바로 다시 건다. */
    if ((err === 'aborted' || err === 'audio-capture' || err === 'audio_capture' || err === 'network') && (rkCamVoice.soft || 0) < 2) {
      rkCamVoice.soft = (rkCamVoice.soft || 0) + 1;
      rkCamVoice.rec = null;
      rkCamVoiceArm(250);
      return;
    }
    /* v64(#28065) — 창이 열려 있는 동안은 계속 다시 듣는다(권한 거부만 예외).
       자주 실패하면 다시 거는 간격만 늘려 배터리·요청을 아낀다. */
    rkCamVoice.rec = null;
    rkCamVoice.fails++;
    var wait = 300;
    if (rkCamVoice.fails > 4) wait = 600;
    if (rkCamVoice.fails > 10) wait = 1500;
    if (rkCamVoice.fails > 20) wait = 3000;
    rkCamVoiceArm(err === 'no-speech' ? 300 : wait);
  };
  rec.onend = function () {
    if (sid !== rkCamVoice.sid) return;
    rkCamVoice.rec = null;
    /* v64(#28052) — 미리보기에서도 인식이 살아 있게: 끝나면 거의 바로 다시 건다 */
    if (rkCamVoice.on && rkCamIsOpen()) rkCamVoiceArm(120);
  };
  try { rec.start(); rkCamVoice.fails = 0; rkCamVoice.note = ''; }
  catch (e) {
    rkCamVoice.rec = null;
    /* v529(#64368) — 열자마자 난 실패는 마이크 전환 지연인 경우가 많아 짧게 다시 건다 */
    if ((rkCamVoice.soft || 0) < 2) {
      rkCamVoice.soft = (rkCamVoice.soft || 0) + 1;
      rkCamVoiceArm(250);
      return;
    }
    rkCamVoice.fails++;
    rkCamVoiceArm(rkCamVoice.fails > 4 ? 1200 : 300);
  }
}
function rkCamVoiceOn() {
  rkCamVoice.switching = false;
  var C = rkCamSpeechCtor();
  if (!C) {
    rkCamVoice.on = false;
    rkCamVoice.note = '이 브라우저는 음성 명령을 지원하지 않아요. 버튼으로 찍어 주세요.';
    var btn0 = rkCamEl('cam-vbtn');
    if (btn0) { btn0.disabled = true; btn0.classList.remove('on'); btn0.textContent = ' 음성 명령 미지원'; }
    rkCamVoiceHint(rkCamVoice.note);
    return;
  }
  rkCamVoice.on = true;
  rkCamVoice.fails = 0;
  rkCamVoice.soft = 0;
  var btn = rkCamEl('cam-vbtn');
  if (btn) { btn.disabled = false; btn.classList.add('on'); btn.setAttribute('aria-pressed', 'true'); btn.textContent = ' 음성 촬영 대기 중'; }
  if (rkCam.mode === 'video') rkCamStart();      /* 마이크 충돌 방지 — 소리 없이 녹화 준비 */
  rkCamVoiceStart();
  rkCamVoiceHint('');
  /* v64(#28065) — 어떤 이유로 조용히 멈춰 있어도 창이 열려 있는 동안은 계속 다시 듣는다 */
  if (rkCamVoice.wd) { clearInterval(rkCamVoice.wd); rkCamVoice.wd = null; }
  rkCamVoice.wd = setInterval(function () {
    if (!rkCamVoice.on || !rkCamIsOpen()) return;
    if (rkCamVoice.rec || rkCamVoice.timer) return;
    rkCamVoiceStart();
  }, 2500);
}
function rkCamVoiceToggle() {
  if (rkCamVoice.on) {
    rkCamVoiceStop();
    rkCamVoiceHint('');
    if (rkCam.mode === 'video' && !rkCam.shot && !(rkCam.rec && rkCam.rec.state !== 'inactive')) {
      rkCamStart();                              /* 이제 소리도 함께 녹화 */
    }
    setToast(' 음성 촬영 대기를 껐어요. 버튼으로 찍어 주세요.');
  } else {
    rkCamVoiceOn();
    setToast(' 음성 촬영 대기를 켰어요. “촬영”·“찰칵”·“오케이”라고 말해 보세요.');
  }
}
(function () {
  var sh = document.getElementById('cam-sheet');
  if (!sh || !sh.addEventListener) return;
  sh.addEventListener('click', function (ev) {
    var t = ev && ev.target;
    var n = 0;
    while (t && t !== sh && n++ < 6) {
      var id = t.id || '';
      if (id === 'cam-tab-video') { try { rkCamMode('video'); } catch (e) {} return; }
      if (id === 'cam-tab-photo') { try { rkCamMode('photo'); } catch (e) {} return; }
      t = t.parentNode;
    }
  });
})();
(function () {
  var sh = document.getElementById('cam-sheet');
  if (!sh || !sh.addEventListener) return;
  var keys = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
  for (var i = 0; i < keys.length; i++) {
    try { sh.addEventListener(keys[i], function () { rkCamTouch(); }, { passive: true }); } catch (e) {}
  }
})();
function rkCamPhoneIn(t) {
  var m = String(t || '').match(new RegExp('(0[0-9]{1,2})[^0-9]{0,2}([0-9]{3,4})[^0-9]{0,2}([0-9]{4})'));
  if (!m) return '';
  return m[1] + '-' + m[2] + '-' + m[3];
}
function rkCamSendTo(num) {
  var shot = rkCam.shot;
  if (!shot) return;
  var isVid = (shot.kind === 'video');
  var body = isVid ? rkCamVideoBody(shot.name) : ('렉카연대 현장 사진 — ' + new Date().toLocaleString('ko-KR'));
  try { rkCamTouch(); } catch (e) {}
  var bySms = function () {
    try { rkCamSaveFile(); } catch (e) {}
    if (num) {
      setToast(' ' + (isVid ? '영상' : '사진') + '을 저장했어요. ' + num + ' 문자에 방금 저장한 파일을 첨부해 주세요.');
      setTimeout(function () {
        try { location.href = 'sms:' + String(num).replace(/[^0-9]/g, '') + '?body=' + encodeURIComponent(body); } catch (e) {}
      }, 500);
    } else {
      setToast(' 저장했어요. 문자·카톡에서 방금 저장한 파일을 골라 보내 주세요.');
    }
  };
  if (!shot.file || !navigator.share) { bySms(); return; }
  try {
    var pr = navigator.share({ files: [shot.file], title: isVid ? '렉카연대 현장 영상' : '렉카연대 현장 사진', text: body });
    if (pr && pr.then) {
      pr.then(function () {
        setToast(num ? (' 공유 창에서 문자를 골라 ' + num + ' 으로 보내 주세요.') : ' 공유 창에서 보낼 곳을 골라 주세요.');
      }, function (err) { if (!err || err.name !== 'AbortError') bySms(); });
    } else {
      setToast(num ? (' 공유 창에서 문자를 골라 ' + num + ' 으로 보내 주세요.') : ' 공유 창에서 보낼 곳을 골라 주세요.');
    }
  } catch (e) { bySms(); }
}
function rkCamSendShot() {
  var shot = rkCam.shot;
  if (!shot) return;
  if (shot.kind === 'video') { rkCamShare(); return; }
  rkCamSendRoom();
}
function rkWmSay(t) {
  return /타임\s*마[크커]|타임\s*스탬프|타임\s*스템프|워터\s*마크|시간\s*표시/.test(String(t || ''));
}
function rkWmCmd(t) {
  var s = String(t || '').toLowerCase();
  if (!rkWmSay(s)) return '';
  /* 끄기 말을 먼저 본다 — "꺼"가 "켜"와 헷갈리는 인식에도 꺼짐 쪽을 놓치지 않게 */
  if (/꺼져|꺼줘|꺼|끄어|끄|취소|해제|중지|정지|없애|없에|빼|지워|오프|off/.test(s)) return 'wm-off';
  if (/실행|동작|시작|켜|적용|표시|넣|보여|나오|온|on/.test(s)) return 'wm-on';
  return 'wm-keep';
}
function rkCamVoiceCmd(txt) {
  var s = String(txt || '').toLowerCase().replace(/[^가-힣a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  /* v520 — "어"·"음"·"네" 같은 짧은 추임새는 질문으로 오해하지 않는다 */
  if (/^(어|음|아|네|예|응|오|어어|음음|아아|그|저|뭐|흠)$/.test(s.replace(/\s+/g, ''))) return '';
  var w = ' ' + s + ' ';
  var has = function (rx) { return rx.test(w); };
  var recSt = rkCam.rec ? rkCam.rec.state : '';
  var recOn = (recSt === 'recording');
  var recPause = (recSt === 'paused');
  /* ⓪-0 v70(#29681 · #29696) 타임마크 켜기 | 끄기 — 최상단에서 무조건 결정한다.
     "타임마커 꺼져·꺼·취소·해제·중지·정지·없애" / "타임마커 실행·동작·시작·켜·적용·표시".
     타임마크 말이 한 글자라도 들어 있으면 닫기(RK_CAM_CLOSE_RX)·셔터·모드 판별로 새지 않고
     여기서 return 한다 — "타임마크 꺼줘"에 카메라가 닫히던 버그(#29681)의 재발 방지. */
  var wmC = rkWmCmd(s);
  if (wmC) return wmC;
  /* v80(#음성 첫화면) — "첫 화면"·"초기화면"·"메인화면"·"전체 닫기"는 카메라를 닫고 첫 화면으로.
     음성인식이 비틀어 놓은 "차타면"·"첫타면"도 같은 뜻으로 받는다(공백 제거 후 비교). */
  var camFlat = s.replace(/\s+/g, '');
  /* v553 — 말로 플래시(손전등): "플래시 켜"·"후레쉬 켜"·"라이트 켜" / "플래시 꺼".
     기본은 꺼짐이고 이 말이나 화면 버튼을 눌렀을 때만 켜진다. */
  if (/(플래시|플레시|후레쉬|후레시|후래쉬|후래시|손전등|라이트)/.test(camFlat)) {
    if (/(켜|켜줘|켜기|온|넬|작동|시작)/.test(camFlat)) return 'torch-on';
    if (/(꺼|꺼줘|끄|끄기|오프|해제|중지|정지|없애)/.test(camFlat)) return 'torch-off';
  }
  /* v553 — 말로 줌(폰이 지원할 때): "줌 확대"·"확대" / "줌 축소"·"줌 아웃" */
  if (/(줌|확대|축소|당겨|멀리|클로즈업)/.test(camFlat)) {
    if (/(축소|멀리|줌아웃|아웃|넓게)/.test(camFlat)) return 'zoom-out';
    if (/(확대|당겨|가까이|줌인|클로즈업|줌)/.test(camFlat)) return 'zoom-in';
  }
  /* v520 — "말로 알려줘"·"읽어 줘"·"내용 알려줘"·"뭔지 알려줘"·"결과 알려줘"·"설명해 줘"·
     "무슨 내용이야"·"뭐라고 나왔어" — 방금 분석 결과를 소리로 읽어 준다(없으면 사진 분석부터).
     v529(#64402) — "내용 말해줘"·"말해줘"·"내용 읽어줘"·"읽어 주세요"도 같은 읽기로 받는다. */
  if (/(말로알려|말로해|말로말해|말로설명|내용알려|내용말해|내용설명|내용을말|내용읽|뭔지알려|결과알려|설명해|읽어줘|읽어주|읽어|소리내|들려줘|들려|음성으로|무슨내용|뭐라고나왔|뭐나왔|어떻게나왔|말해줘|말해봐)/.test(camFlat)
      && !/(보내|전송|발송|저장|삭제|지워|닫|꺼)/.test(camFlat)) return 'read';
  if (/(첫화면|첫화명|첫화연|첫하면|촛화면|첬화면|초기화면|초기화명|초기화|초기상태|리셋|메인화면|메인화명|홈화면|홈화명|첫페이지|차타면|첫타면|첫면|처음화면)/.test(camFlat)) return 'home';
  if (/(전체닫기|전부닫기|모두닫기|다닫기|싹닫기|전체닫아|모두닫아|이전화면|이전화명|이전으로|뒤로가기|뒤로가)/.test(camFlat)) return 'home';
  /* v505 — 용도 전환: "사고 모드"·"차량 모드" / "간판 모드"·"사물 모드" / "문서 모드"·"등록증 모드" / "번역 모드" / "자동 모드"·"만능 모드"
     v529(#64458) — "문서 찍기"·"서류 찍어"·"계약서 찍기"·"문서 촬영"처럼 모드 말 없이 찍기를 말해도
     일반 촬영(shoot)보다 먼저 문서 모드로 가서 네모 가이드라인·초점·자동 촬영을 켜 준다. */
  if (/(문서|서류|계약서|명함|등록증|신분증|영수증|견적서|세금계산서)/.test(camFlat)
      && /(찍기|찍어|찍자|찍어줘|촬영|스캔|맞춰|가이드|모드|카메라)/.test(camFlat)
      && !/(닫|꺼|취소|보내|전송|삭제)/.test(camFlat)) return 'purpose-doc';
  if (/(사고차|사고현장|사고|차량)(모드|카메라)/.test(camFlat)) return 'purpose-accident';
  if (/(간판|사물|건물)(모드|카메라)/.test(camFlat)) return 'purpose-object';
  if (/(문서|등록증|서류)(모드|카메라)/.test(camFlat)) return 'purpose-doc';
  if (/(번역|통역)(모드|카메라)/.test(camFlat)) return 'purpose-trans';
  if (/(자동|만능|일반)(모드|카메라)/.test(camFlat)) return 'purpose-auto';
  /* ⓪ 모드 바꾸기(v64 #28112) — "동영상 전환·동영상 모드·동영상으로 바꿔·영상 모드" /
     "카메라 전환·카메라 모드·카메라로 바꿔·사진 전환·사진 모드·사진으로 바꿔" */
  if (has(/(^|\s)(동영상|영상|비디오)(으로|로)?(\s|$)/)
      && (has(/(^|\s)(전환|바꿔|바꾸|바꿔줘|모드|켜줘|켜)(\s|$)/) || rkCam.mode !== 'video')) return 'mode-video';
  if (has(/(^|\s)(카메라|캠|사진|포토)(으로|로)?(\s|$)/)
      && (has(/(^|\s)(전환|바꿔|바꾸|바꿔줘|모드|켜줘|켜)(\s|$)/) || rkCam.mode === 'video')) return 'mode-photo';
  /* ① 미리보기 — "삭제"·"지워"·"잘못 찍었어"·"다시 찍어"·"취소"는 방금 컷을 버리고 뷰파인더로 */
  if (rkCam.shot) {
    /* v64(#28146) — "010-1234-5678 로 보내" | "보내"·"보내줘"·"전송"·"상황실 보내" */
    if (has(/(^|\s)(보내|보내줘|보내라|보내요|전송|전송해|전송해줘|발송|발송해|문자로|카톡으로|카카오로)(\s|$)/)) {
      var ph = rkCamPhoneIn(s);
      rkCamVoice.num = ph || '';
      return ph ? 'send-num' : 'send';
    }
    /* v519(#61408) — 찍은 사진을 두고 "분석"·"분석해 줘"·"판독"·"알아봐"·"이거 뭐야"·"번역해"·"문의"라고 하면
       레키 판독(rkCamAskPhoto)으로 바로 넘어간다. 사진 분석 문의 버튼과 같은 동작이다. */
    var shotFlat = s.replace(/\s+/g, '');
    /* v520 — "말로 알려줘"·"읽어 줘"·"내용 알려줘" 등은 방금 결과를 소리로 읽는다
       (v529(#64402) — "내용 말해줘"·"말해줘"·"내용 읽어줘"도 포함) */
    if (/(말로알려|말로해|말로말해|말로설명|내용알려|내용말해|내용설명|내용을말|내용읽|뭔지알려|결과알려|설명해|읽어줘|읽어주|읽어|소리내|들려줘|들려|음성으로|무슨내용|뭐라고나왔|뭐나왔|어떻게나왔|말해줘|말해봐)/.test(shotFlat)
        && !/(보내|전송|발송|저장|삭제|지워|닫|꺼)/.test(shotFlat)) return 'read';
    /* v529(#64402) — 찍은 사진에 대해 "분석"·"내용분석"·"내용 분석"·"판독"·"문서 분석"은 모두 레키 판독으로 */
    if (/(분석|판독|내용분석|문서분석|사진분석|알아봐|알아보)/.test(shotFlat)) return 'ask';
    if (has(/(^|\s)(삭제|지워|지우|지움|버려|폐기|잘못|다시|재촬영|새로|또|한번더|취소|아니|오케이|오케|ok|okay)(\s|$)/)) return 'retake';
    if (has(RK_CAM_CLOSE_RX)) return 'close';
    /* v520 — 그 밖의 질문·요청("이거 얼마야?", "어디 쓰는 거야?", "고장인가?", "번역해줘" …)은
       방금 찍은 사진과 함께 그대로 레키에게 물어 답을 말로 읽어 준다. 짧은 추임새는 위에서 걸러졌다. */
    var qRaw = String(txt || '').replace(/\s+/g, ' ').trim();
    if (qRaw.length >= 2 && /(\?|？)|(얼마|어디|언제|누구|왜|어떻게|무엇|뭐|뭔|고장|이상|가능|될까|되나|맞아|인가|이야|나요|까요|알려|설명|비교|추천|차이|용도|쓰는|사용|번역|통역|줘|해|봐)/.test(shotFlat)) {
      return 'askq';
    }
    return '';
  }
  /* ② 닫기 — "닫아" · "꺼" · "취소" */
  if (has(RK_CAM_CLOSE_RX)) return 'close';
  /* ③ 녹화 중 — 일시정지 | 정지 */
  if (recOn) {
    if (has(/(^|\s)(잠깐|잠시|대기|일시정지|pause)(\s|$)/)) return 'pause';
    if (has(/(^|\s)(정지|멈춰|멈춤|멈춰줘|스톱|스탑|중지|그만|끝|종료|완료|stop|오케이|오케|ok|okay)(\s|$)/)) return 'stop';
    return '';
  }
  /* ④ 일시정지 중 — 계속 | 정지 */
  if (recPause) {
    if (has(/(^|\s)(계속|이어서|이어|재개|다시|resume|continue|오케이|오케|ok|okay)(\s|$)/)) return 'resume';
    if (has(/(^|\s)(정지|스톱|스탑|중지|그만|끝|종료|stop)(\s|$)/)) return 'stop';
    return '';
  }
  /* ⑤ 사진 모드 '잠깐' 대기 */
  if (rkCam.mode === 'photo' && rkCam.standby) {
    if (has(/(^|\s)(계속|이어서|이어|재개|다시|오케이|오케|ok|okay)(\s|$)/)) return 'resume';
    return '';
  }
  if (rkCam.mode === 'photo' && has(/(^|\s)(잠깐|잠시|대기|일시정지|pause)(\s|$)/)) return 'pause';
  /* ⑤-2 v519(#61408) — "찍어서 분석"·"찍고 판독"·"촬영 후 분석"·"스캔하고 분석"처럼 촬영+분석을 한 번에 말하면
     셔터를 먼저 누르고, 미리보기가 준비되는 즉시 rkCamAskPhoto()로 레키 판독까지 이어 간다(플래그 rkCamVoice.autoAsk). */
  if (rkCam.mode !== 'video') {
    var vfFlat = s.replace(/\s+/g, '');
    /* v529(#64402) — "분석"·"내용분석"·"내용 분석"·"사진 분석"·"판독"·"문서 분석"은
       해·해줘·해봐가 붙든 안 붙든 모두 "찍고 → 분석해서 → 말로 읽기"로 간다. */
    var vfAskWord = /(분석|판독|내용분석|문서분석|사진분석|알아봐|알아보)/;
    if (((/찍|촬영|스캔|찰칵|컷|사진/).test(vfFlat) && (/(분석|판독|알아봐|알아보|번역|통역)/).test(vfFlat))
        || (vfAskWord.test(vfFlat) && vfFlat.length <= 14 && !/(닫|꺼|취소|삭제|보내|저장)/.test(vfFlat))
        || /^(이거|이것|사진)?(분석|판독)(해|해줘|좀|해봐|해주세요)?$/.test(vfFlat)) {
      rkCamVoice.autoAsk = true;
      window._rkCamVoiceAskAt = Date.now();
      return 'shoot';
    }
  }
  /* ⑥ 오케이 — 사진은 셔터, 동영상은 시작 */
  if (has(/(^|\s)(오케이|오케|ok|okay)(\s|$)/)) return 'ok';
  /* ⑦ 동영상 — 시작 */
  if (rkCam.mode === 'video') {
    if (has(/(^|\s)(시작|시작해|시작해줘|시작하자|녹화|녹화해|촬영|촬영해|찍|찍어|찍어줘|찍자|레코드|돌려|영상|동영상|스타트)(\s|$)|(^|\s)찍/)) return 'start';
    if (has(/(^|\s)(지금|바로|굿|고우|가자)(\s|$)/)) return 'start';   /* v63 #27953 — "지금"·"바로"·"굿" */
    if (has(/(^|\s)(그만|됐어|됐다)(\s|$)/)) return 'close';
    return '';
  }
  /* ⑧ 사진 — 촬영 ("지금"·"바로"·"굿"도 셔터) */
  if (has(/(^|\s)(촬영|촬영해|사진|찰칵|셔터|컷|찍|찍어|찍어줘|찍자|시작|시작해|한컷|한장|스캔|스캔해|준비됐어|준비됐|준비됐습니다|준비되었어|등록해|등록해줘|하나둘셋|하나둘셋에)(\s|$)|(^|\s)(촬영|사진|찰칵|찍|스캔)/)) return 'shoot';
  if (has(/(^|\s)(지금|바로|굿|고우|가자|자)(\s|$)/)) return 'shoot';
  /* v496 — 등록증 촬영 모드에서는 "됐어"도 셔터(닫기가 아니라 찍기) */
  if (rkCamRegLive() && has(/(^|\s)(됐어|됐다|됐습니다|완료|끝)(\s|$)/)) return 'shoot';
  if (has(/(^|\s)(그만|됐어|됐다)(\s|$)/)) return 'close';
  return '';
}
/* v665(사장님 실기기 제보 #150336) — AI 카메라가 열려 있을 때도 "레키야·내키야·래키야" 호출과
   일반 질문("이거 뭐야", "찍어서 봐", "요금표에 넣어" …)에 레키가 답하고 TTS 음성으로 읽어 준다.
   카메라 전용 명령(촬영·닫기·모드…)은 기존 rkCamVoiceCmd 가 그대로 처리한다. */
var rkCamRk = {t: '', flat: '', hasWake: false, stripped: '', timer: 0, busy: false, lastT: '', lastAt: 0};
function rkCamRekkiCaption(t) {
  try { rkCamVoice._capUntil = Date.now() + 14000; } catch (eC0) {}
  try { rkCamVoiceHint(' ' + String(t || '').replace(/\s+/g, ' ').trim().slice(0, 240)); } catch (e) {}
  try {
    if (rkCamVoice._capT) clearTimeout(rkCamVoice._capT);
    rkCamVoice._capT = setTimeout(function () { try { rkCamVoice._capUntil = 0; if (rkCamIsOpen()) rkCamVoiceHint(''); } catch (e1) {} }, 14000);
  } catch (e2) {}
}
function rkCamRekkiSpeak(t) {
  try {
    window._rkSpeakForceAt = Date.now() + 30000;   /* 카메라에서도 대답은 반드시 소리로 */
    if (typeof stopSpeaking === 'function') { try { stopSpeaking(); } catch (e0) {} }
    if (typeof speak === 'function') speak(String(t || ''), 'ko');
  } catch (e1) {}
}
function rkCamRekkiAskAi(raw) {
  if (rkCamRk.busy) return;
  rkCamRk.busy = true;
  var base = (typeof RK_AI_URL !== 'undefined' && RK_AI_URL) ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var mode = 'daily';
  try { if (window.rkEffMode) mode = rkEffMode(raw); } catch (e0) {}
  var ctl = (window.AbortController) ? new AbortController() : null;
  var tm = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (eA) {} }, 14000);
  try {
    fetch(base + '/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appMode: mode, query: raw }),
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (aj) {
      clearTimeout(tm); rkCamRk.busy = false;
      var ans = (aj && !aj.fallback && aj.reply) ? String(aj.reply).trim() : '';
      if (!ans) ans = '잘 못 들었어요. 다시 한 번 말씀해 주세요.';
      rkCamRekkiCaption('레키: ' + ans);
      rkCamRekkiSpeak(ans);
    }).catch(function () {
      clearTimeout(tm); rkCamRk.busy = false;
      var msg = '지금 연결이 약해서 대답을 못 했어요. 잠시 뒤 다시 말씀해 주세요.';
      rkCamRekkiCaption(msg); rkCamRekkiSpeak(msg);
    });
  } catch (eF) { clearTimeout(tm); rkCamRk.busy = false; }
}
function rkCamRekkiFire() {
  var raw = rkCamRk.t || '', flat = rkCamRk.flat || '', hasWake = rkCamRk.hasWake, stripped = rkCamRk.stripped || '';
  if (!flat || !rkCamIsOpen()) return;
  var now = Date.now();
  if (flat === rkCamRk.lastT && now - rkCamRk.lastAt < 4000) return;
  if (now - rkCamRk.lastAt < 700) return;
  rkCamRk.lastT = flat; rkCamRk.lastAt = now;
  rkCamTouch();
  rkCamVoice.last = now;
  try { rkCamVoiceFlash(raw); } catch (e0) {}
  if (!stripped) {
    var hi = '네, 레키! 말씀하세요!';
    rkCamRekkiCaption(hi); rkCamRekkiSpeak(hi);
    return;
  }
  /* 찍어서 봐 / 찍고 분석 / 찍어서 알려 — 촬영 후 바로 레키 판독 */
  if (/(찍어서|찍고|촬영하고|촬영해서|스캔하고|스캔해서).*(봐|보여|보여줘|알려|분석|판독|읽어|뭐|확인)/.test(stripped)
      || /(이거|이것|이게|사진|찍은거|찍은것).*(뭐야|뭐지|뭔가요|뭐에요|무슨|어때|괜찮|고장|이상)/.test(stripped)
      || /^(뭐야|뭐지|이거뭐야|이게뭐야)$/.test(stripped)) {
    if (rkCam.shot && rkCam.shot.kind === 'photo') {
      try { rkCamAskPhoto(); } catch (e1) {}
      rkCamRekkiCaption('찍은 사진을 레키가 읽어 볼게요.');
      return;
    }
    rkCamVoice.autoAsk = true;
    window._rkCamVoiceAskAt = Date.now();
    try { rkCamShoot(); } catch (e2) {}
    rkCamRekkiCaption('찍어서 바로 레키가 읽어 볼게요.');
    return;
  }
  /* 요금표·세금계산서·문서에 넣어/등록해 — 손글씨 자동 입력으로 */
  if (/(요금표|표준요금|요금계산|세금계산서|동의서|명함|문서).*(넣|등록|옮겨|적어|저장|만들)/.test(stripped)
      || /^(요금표|표준요금표)에?(넣어|넣어줘|등록해|등록해줘)$/.test(stripped)) {
    var kind = /세금/.test(stripped) ? 'tax' : (/동의서/.test(stripped) ? 'consent' : (/명함/.test(stripped) ? 'card' : (/문서/.test(stripped) ? 'doc' : 'calc')));
    try { rkCamClose(); } catch (e3) {}
    setTimeout(function () { try { if (window.rkDocScan) window.rkDocScan(kind); } catch (e4) {} }, 280);
    var msg = '손글씨 자동 입력을 열었어요. 사진을 찍거나 고르시면 글씨를 그대로 옮겨 적어 드려요.';
    rkCamRekkiCaption(msg); rkCamRekkiSpeak(msg);
    return;
  }
  /* 그 밖의 질문·요청은 레키 AI 대화로 답하고 소리로 읽어 준다 */
  rkCamRekkiCaption('레키가 생각 중…');
  rkCamRekkiAskAi(raw);
}
function rkCamRekkiListen(txt) {
  var raw = String(txt || '').replace(/\s+/g, ' ').trim();
  if (!raw) return false;
  var flat = raw.replace(/\s+/g, '');
  var wakeRe = /^(?:레키야|레키|렉키야|렉키|렉카야|레카야|레카|네키야|네키|내키야|내키|내가|래키야|래키|리키야|리키|레끼야|레끼|렉끼|레기)(?:야|아)?/;
  var hasWake = wakeRe.test(flat);
  var stripped = flat.replace(wakeRe, '');
  if (hasWake && stripped) {
    /* "레키야 찍어"·"레키야 닫아" 처럼 부름말 뒤가 카메라 동작 명령이면 기존 카메라 명령으로 넘긴다
       (질문이면 카메라 판독으로 새지 않고 레키 AI 대화로 간다) */
    var c2 = '';
    try { c2 = rkCamVoiceCmd(stripped); } catch (e0) {}
    if (c2 && /^(shoot|start|stop|pause|resume|ok|close|home|retake|mode-|purpose-|torch-|zoom-|read)$/.test(c2)) return false;
  }
  if (!hasWake) {
    /* 카메라가 이미 알아듣는 명령(촬영·분석·보내기·모드…)은 그대로 카메라에 맡긴다 */
    var c1 = '';
    try { c1 = rkCamVoiceCmd(raw); } catch (e00) {}
    if (c1) return false;
    var qish = /(뭐|뭔|무슨|왜|어떻게|어디|얼마|언제|누구|알려|해줘|해 줘|보여|넣어|등록|옮겨|읽어|설명|맞아|이야|인가|할까|까\?|어때|좀|줘|봐|있어|없어|돼|되나|가능)/.test(flat);
    if (!qish || flat.length < 2) return false;
  }
  rkCamRk.t = raw; rkCamRk.flat = flat; rkCamRk.hasWake = hasWake; rkCamRk.stripped = stripped;
  if (rkCamRk.timer) clearTimeout(rkCamRk.timer);
  rkCamRk.timer = setTimeout(function () { rkCamRk.timer = 0; rkCamRekkiFire(); }, 520);
  return true;
}

function rkCamVoiceHeard(txt) {
  if (rkCamRekkiListen(txt)) return;
  var cmd = rkCamVoiceCmd(txt);
  if (!cmd) return;
  rkCamTouch();
  var now = Date.now();
  if (now - (rkCamVoice.last || 0) < 700) return;      /* 같은 말이 겹쳐 들어올 때 한 번만 */
  if (cmd === 'send' || cmd === 'send-num') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    if (cmd === 'send-num') { try { rkCamSendTo(rkCamVoice.num); } catch (e) {} }
    else { try { rkCamSendShot(); } catch (e) {} }
    return;
  }
  if (cmd === 'wm-off') { rkCamVoice.last = now; rkCamVoiceFlash(txt); wmSetOn(false); return; }
  if (cmd === 'wm-on') { rkCamVoice.last = now; rkCamVoiceFlash(txt); wmSetOn(true); return; }
  /* v70(#29696) — "타임마크"라고만 했거나 켜기/끄기를 못 알아들었을 때: 카메라는 그대로 두고 한 번만 안내 */
  if (cmd === 'wm-keep') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    rkCamVoiceHint(' “타임마크 켜” 또는 “타임마크 꺼”라고 말해 주세요 — 카메라는 그대로 둘게요.');
    return;
  }
  /* v553 — 말로 플래시·줌 */
  if (cmd === 'torch-on' || cmd === 'torch-off') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    var tOn = (cmd === 'torch-on');
    var tOk = rkCamTorchSet(tOn, false);
    if (tOk) rkCamVoiceHint(tOn ? ' 플래시를 켰어요' : ' 플래시를 껐어요');
    else rkCamVoiceHint(' 이 폰은 앱에서 플래시를 켤 수 없어요. 폰 손전등을 켜 두고 찍어 주세요.');
    return;
  }
  if (cmd === 'zoom-in' || cmd === 'zoom-out') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    var zx = rkCamZoomStep(cmd === 'zoom-in' ? 1 : -1);
    if (zx > 0) rkCamVoiceHint(' 줌 ' + zx + '배');
    else rkCamVoiceHint(' 이 폰은 말로 줌을 바꿀 수 없어요. 두 손가락으로 벌려 확대해 주세요.');
    return;
  }
  /* v520 — "말로 알려줘"·"읽어 줘"·"내용 알려줘" — 방금 분석 결과를 소리로 읽는다 */
  if (cmd === 'read') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    try { rkVisionReadAloud(); } catch (eR) {}
    return;
  }
  /* v520 — "이거 얼마야?"·"고장인가?" 같은 질문은 사진과 함께 레키에게 그대로 물어 답을 읽어 준다 */
  if (cmd === 'askq') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    if (!rkCam.shot) { rkCamVoiceHint('먼저 사진을 찍은 뒤 질문해 주세요.'); return; }
    if (rkCam.shot.kind !== 'photo') { rkCamVoiceHint('사진으로 다시 찍은 뒤 질문해 주세요.'); return; }
    try { rkCamAskPhotoQ(String(txt || '').trim()); } catch (eQ) {}
    return;
  }
  /* v519(#61408) — 미리보기에서 "분석해 줘" — 레키 판독(rkCamAskPhoto)을 바로 실행한다 */
  if (cmd === 'ask') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    if (!rkCam.shot) { rkCamVoiceHint('먼저 사진을 찍은 뒤 “분석해 줘”라고 말해 주세요.'); return; }
    if (rkCam.shot.kind !== 'photo') { rkCamVoiceHint('레키 분석은 사진만 할 수 있어요 — 사진으로 다시 찍어 주세요.'); return; }
    window._rkCamVoiceAskAt = Date.now();
    try { rkCamAskPhoto(); } catch (e) {}
    return;
  }
  if (cmd === 'mode-video') { rkCamVoice.last = now; rkCamMode('video'); rkCamVoiceFlash(txt); return; }
  if (cmd === 'mode-photo') { rkCamVoice.last = now; rkCamMode('photo'); rkCamVoiceFlash(txt); return; }
  /* v505 — "사고 모드"·"문서 모드"·"번역 모드"처럼 말하면 카메라 용도를 바로 바꿔 준다 */
  if (cmd.indexOf('purpose-') === 0) {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    try { rkCamSetPurpose(cmd.slice(8) === 'auto' ? '' : cmd.slice(8)); } catch (eP) {}
    /* v529(#64458) — "문서 찍기"라고 하면 네모 가이드라인 + 자동 초점·자동 촬영까지 바로 켜고 안내한다 */
    if (cmd === 'purpose-doc') {
      try {
        if (typeof rkCamDoc === 'object' && rkCamDoc) {
          if (typeof rkCamDocReset === 'function') rkCamDocReset();
          if (!rkCamDoc.auto && typeof rkCamAutoToggle === 'function') { rkCamAutoToggle(true); }
          if (typeof rkCamDocStart === 'function') rkCamDocStart();
          if (typeof rkCamDocPaintPill === 'function') rkCamDocPaintPill();
        }
      } catch (eDoc0) {}
      try { rkCamVoiceHint(' 문서 가이드라인을 켰어요. 네모 안에 맞추면 자동으로 찍힙니다.'); } catch (eDoc1) {}
      try { setToast(' 문서 가이드라인을 켰어요. 네모 안에 맞추면 자동으로 찍힙니다.'); } catch (eDoc2) {}
    }
    return;
  }
  if (cmd === 'home') {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    try { rkCamClose(); } catch (e) {}                 /* 카메라 스트림·녹화·음성 대기 모두 정지 */
    try { rkHomeReset(); } catch (e2) {}               /* 첫 화면으로 복귀(다른 창도 닫는다) */
    try { setToast(' 음성 명령으로 카메라를 닫고 첫 화면으로 왔어요.'); } catch (e3) {}
    return;
  }
  if (cmd === 'close') {
    /* v80 — 음성으로 닫으면 카메라 스트림을 멈추고 첫 화면(홈)으로 복귀한다 */
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    try { rkCamClose(); } catch (e) {}
    try { rkHomeReset(); } catch (e2) {}
    try { setToast(' 음성 명령으로 카메라를 닫고 첫 화면으로 왔어요.'); } catch (e3) {}
    return;
  }
  if (cmd === 'retake' && rkCam.shot) {
    rkCamVoice.last = now;
    rkCamVoiceFlash(txt);
    rkCamDiscard(false);
    return;
  }
  rkCamVoice.last = now;
  rkCamVoiceFlash(txt);
  if (cmd === 'retake') { rkCamRetake(); return; }
  if (cmd === 'shoot') {
    if (rkCam.standby) { rkCamVoice.autoAsk = false; rkCamVoiceHint('“계속”이라고 말하면 다시 찍을 수 있어요.'); return; }
    /* v519 — 촬영이 늦어져도 다음 컷에 엉뚱하게 판독이 걸리지 않게 6초 뒤 플래그를 비운다 */
    if (rkCamVoice.autoAsk) setTimeout(function () { rkCamVoice.autoAsk = false; }, 6000);
    rkCamShoot();
    return;
  }
  if (cmd === 'start') { rkCamRecStart(); return; }
  if (cmd === 'stop') { rkCamRecStop(); return; }
  if (cmd === 'pause') {
    if (rkCam.mode === 'video') { if (!rkCamRecPause() && !(rkCam.rec && rkCam.rec.state === 'paused')) rkCamVoiceHint('지금은 멈출 녹화가 없어요.'); }
    else {
      rkCam.standby = true;
      rkCamPaint();
      setToast(' 잠깐 대기 중이에요. “계속”이라고 말하면 다시 찍을 수 있어요.');
    }
    return;
  }
  if (cmd === 'resume') {
    if (rkCam.mode === 'video') {
      if (!rkCamRecResume() && !(rkCam.rec && rkCam.rec.state === 'recording')) rkCamRecStart();
    } else {
      rkCam.standby = false;
      rkCamPaint();
      setToast('▶ 다시 찍을 준비가 됐어요.');
    }
    return;
  }
  if (cmd === 'ok') {
    if (rkCam.mode === 'video') {
      if (rkCam.rec && rkCam.rec.state === 'paused') rkCamRecResume();
      else if (rkCam.rec && rkCam.rec.state === 'recording') rkCamRecStop();
      else rkCamRecStart();
    } else rkCamShoot();
    return;
  }
}
var photoMemo = {car: '', note: ''};
var phGeoAsked = false;
function phClean(s, max) {
  return String(s || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max || 120);
}
function phInfoOf(b) {
  var car = null, memo = null;
  try {
    if (b && b.querySelector) { car = b.querySelector('.pf-car'); memo = b.querySelector('.pf-memo'); }
  } catch (e) {}
  return {car: phClean(car && car.value ? car.value : photoMemo.car, 60),
          note: phClean(memo && memo.value ? memo.value : photoMemo.note, 160)};
}
var rkLocSel = null;
function phLocCoords() {
  if (rkLocSel && rkLocSel.lat && rkLocSel.lng) return {lat: String(rkLocSel.lat), lng: String(rkLocSel.lng)};
  if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
    return {lat: String(lastLat), lng: String(lastLng)};
  }
  return null;
}
function phLocText() {
  var c = phLocCoords();
  if (!c) return '';
  var place = '';
  if (rkLocSel && String(rkLocSel.lat) === c.lat && String(rkLocSel.lng) === c.lng) {
    place = rkLocSel.addr || rkLocSel.place || '';
  } else {
    try { place = wmKnown().place || ''; } catch (e) {}
  }
  return (place ? place + ' ' : '') + '(' + c.lat + ', ' + c.lng + ')';
}
function phAskGeo(cb) {
  if (lastLat && lastLng) { if (cb) cb(true); return; }
  if (!navigator.geolocation) { if (cb) cb(false); return; }
  var done = false;
  function fin(ok) { if (done) return; done = true; if (cb) cb(ok); }
  setTimeout(function () { fin(!!(lastLat && lastLng)); }, 9000);
  navigator.geolocation.getCurrentPosition(function (pos) {
    lastLat = pos.coords.latitude.toFixed(6);
    lastLng = pos.coords.longitude.toFixed(6);
    lastAcc = Math.round(pos.coords.accuracy || 0);
    try { wmPlaceName(lastLat, lastLng, function () { fin(true); }); } catch (e) {}
    fin(true);
  }, function () { fin(false); },
  {enableHighAccuracy: true, timeout: 8000, maximumAge: 60000});
}
function phGeoQuiet(upd) {
  if (lastLat && lastLng) { if (upd) upd(true); return; }
  if (phGeoAsked) return;
  phGeoAsked = true;
  try {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({name: 'geolocation'}).then(function (st) {
        if (st && st.state === 'granted') phAskGeo(function (ok) { phGeoAsked = !!ok; if (upd) upd(ok); });
        else if (upd) upd(false);
      }).catch(function () { if (upd) upd(false); });
    } else if (upd) upd(false);
  } catch (e) { if (upd) upd(false); }
}
function photoSmsBody(n, info) {
  var now = new Date();
  var p = function (x) { return (x < 10 ? '0' : '') + x; };
  var t = '[렉카연대 현장 사진 접수]\n';
  t += '• 사진: ' + n + '장\n';
  if (info && info.car) t += '• 차종/차량번호: ' + info.car + '\n';
  if (info && info.note) t += '• 현재 상황: ' + info.note + '\n';
  var loc = phLocText();
  if (loc) {
    var lc2 = phLocCoords();
    t += '• 위치: ' + loc + '\n';
    t += '  https://map.kakao.com/link/map/내위치,' + lc2.lat + ',' + lc2.lng + '\n';
  } else {
    t += '• 위치: 미확인 (아래 위치 줄 |  위치 추가를 누르면 함께 보내 드립니다)\n';
  }
  t += '• 접수 시각: ' + now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()) + ' '
    + p(now.getHours()) + ':' + p(now.getMinutes()) + ' | ' + timeContext().label + '\n';
  t += '• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982';
  return t;
}
var VEH_LINE = "현장 출동을 원하시면 아래 '차량 정보 입력'을 눌러 차종·차량번호·상황을 적어 상황실로 보내 주세요.";
var VEH_TIP = ' 상황실전송은 상황실(010-4949-1079) 문자 화면을 엽니다. 보내기만 누르면 접수됩니다.';
var RK_FOLLOW_PH = '추가 질문을 입력 후 보내기를 눌러 주세요 (예: 20키로면?, 크레인 쓰면?)';
var rkVehSaid = {car: '', at: 0};
var rkVehPanelAt = 0;
function rkVehComposeClean(st) {
  if (!st) return '';
  var veh = PFQ_VEH_KEYS.map(function (k) { return st[k]; }).filter(Boolean).join(' ');
  var load = st.load ? '(' + st.load + ')' : '';
  var out = [veh, load].filter(Boolean).join(' ');
  if (st.type) out += (out ? ' | ' : '') + st.type;
  return out.trim();
}
function rkVehRememberText(text) {
  var q = String(text || '').trim();
  if (!q) return;
  var st = pfqParse(q);
  /* 차종(톤수·브랜드·화물차 이름)을 말했을 때만 기억을 갈아탄다 —
     '크레인'처럼 장비 이름만 나온 말이 차종 기억을 덮어쓰지 않게 한다 */
  if (!st.ton && !st.carDom && !st.carImp && !st.truckDom && !st.truckImp) return;
  var car = rkVehComposeClean(st);
  if (car) rkVehSaid = {car: car, at: Date.now()};
  try { if (car) rkMemBump('vehicle', car); } catch (eMv) {}
}
function rkVehMemText() {
  var car = '', note = '';
  try {
    var log = document.getElementById('v-log');
    var cars = log ? log.querySelectorAll('.ph-form .pf-car') : [];
    for (var i = cars.length - 1; i >= 0 && !car; i--) car = phClean(cars[i].value, 60);
    var memos = log ? log.querySelectorAll('.ph-form .pf-memo') : [];
    for (var j = memos.length - 1; j >= 0 && !note; j--) note = phClean(memos[j].value, 160);
  } catch (e) {}
  if (!car) car = phClean(photoMemo.car, 60);
  if (!note) note = phClean(photoMemo.note, 160);
  /* 채팅에서 더 최근에 말한 차량이 있으면 그것을 쓴다 (#23588) */
  if (rkVehSaid.car && (!car || rkVehSaid.at > rkVehPanelAt)) return {car: rkVehSaid.car, note: note};
  return {car: car, note: note};
}
function rkVehWithContext(t) {
  var q = String(t || '').trim();
  if (!q || q.length > 40) return q;
  /* v186 — 출발→도착 구간(A에서 B까지)을 먼저 말한 경우 기억해 둔다 */
  if (/(?:에서|부터)\s*\S+.*까지/.test(q) && !/전화|번호|날씨/.test(q)) {
    window._rkLastRoute = { text: q, at: Date.now() };
  }
  /* v187 — 직전 견적(차종/구간)에 조건만 추가/변경("특장차", "적재 3톤", "하체 작업 안 했음")하는 짧은 말이면 qctx 꼬리 갱신으로 바로 넘긴다 */
  if (typeof isCondTalk === 'function' && isCondTalk(q) && window._lastQuoteCtx && window._lastQuoteCtx.tier > 0) return q;
  /* v186 — 위치를 먼저 말하고 차종/요금을 뒤에 말하면 직전 구간과 합친다 (적재 N톤은 차종이 아님) */
  var isLoadOnly = /^(?:적재|짐|화물)\s*\d/.test(q);
  var hasCar = (!isLoadOnly && parseTon(q) !== null) || carModelIn(q) || ambModelIn(q);
  if (hasCar && !/(?:에서|부터)\s*\S+.*까지/.test(q) && !/\d+\s*(?:km|킬로|키로)/i.test(q)
      && window._rkLastRoute && (Date.now() - window._rkLastRoute.at < 180000)
      && /요금|비용|얼마|견적|가격|견인|구난/.test(q)) {
    window._rkLastRoute.at = Date.now();
    return window._rkLastRoute.text + ' ' + q;
  }
  var mem = rkVehMemText();
  if (!mem.car) return q;
  /* 차종·톤수를 스스로 말했거나 다른 주제(날씨 | 전화 | 주변 검색)면 그대로 둔다 */
  if (hasCar || sectionFromText(q)) return q;
  /* v47(#24340) — 적재물 | 화물 수습 비용은 차종과 무관한 '현장 변수 상담' 안내다.
     기억한 차종을 앞에 붙이면 견인 요금으로 새므로 그대로 둔다 */
  if (typeof isRecoverCostAsk === 'function' && isRecoverCostAsk(q)) return q;
  if (typeof isWeatherAsk === 'function' && isWeatherAsk(q)) return q;
  if (/전화|번호|연결해|바꿔\s*줘|날씨|기온/.test(q)) return q;
  if (/(?:에서|부터)\s*\S+.*까지/.test(q)) return mem.car + ' ' + q + ' 견인 요금';
  if (!/요금|비용|얼마|견적|가격|키로|km|킬로|거리|크레인|윈치|인양|구난|견인|야간|심야|주말|휴일|적재|특장|고속도로|본선|갓길|추가|그럼|또/.test(q)) return q;
  /* 차종·톤수·적재·출동 유형만 합친다 — 현재상황 글은 요금 해석을 흔들어 넣지 않는다 */
  return mem.car + ' ' + q;
}
function vhFollowRow() {
  var wrap = document.createElement('div');
  wrap.className = 'vh-follow';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'vh-follow-btn';
  btn.textContent = ' 추가질문';
  btn.setAttribute('aria-label', '추가질문 — 아래 채팅 입력창에서 이어서 묻기');
  btn.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    rkVehFollowAsk();
  };
  wrap.appendChild(btn);
  return wrap;
}
function rkVehFollowAsk() {
  var inp = document.getElementById('v-input');
  if (!inp) return;
  try { inp.focus({preventScroll: false}); } catch (e) {}
  inp.setAttribute('placeholder', RK_FOLLOW_PH);
  setToast(RK_FOLLOW_PH);
}
function vehicleSmsBody(info) {
  var now = new Date();
  var p = function (x) { return (x < 10 ? '0' : '') + x; };
  var t = '[렉카연대 현장 출동 접수]\n';
  if (info && info.car) t += '• 차종/차량번호: ' + info.car + '\n';
  if (info && info.note) t += '• 현장 상황: ' + info.note + '\n';
  var askRaw = String((window._lastAsk && window._lastAsk.text) || '').replace(/\s+/g, ' ').trim();
  var ask = askRaw.slice(0, 120);
  if (ask) t += '• 문의 내용: ' + ask + '\n';
  /* v36 — 외국어 문의는 상황실전송 | 내용 복사에도 한국어 번역을 함께 담는다 */
  var fAsk = rkForeignLang(askRaw);
  if (fAsk) {
    var koAsk = rkKoKnown(askRaw, fAsk);
    if (koAsk) t += '• 한국어 번역: ' + String(koAsk).replace(/\n/g, ' ') + '\n';
    if (window._lastKoSub) t += '• 답변 한국어 자막: ' + String(window._lastKoSub).replace(/\n/g, ' ') + '\n';
  }
  var ans = String((window._lastAiReply && window._lastAiReply.text) || '')
    .split(VEH_LINE).join(' ').replace(/[\t ]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
  if (ans) {
    var shortAns = ans.slice(0, 200) + (ans.length > 200 ? '…' : '');
    t += '• 안내 요약: ' + shortAns.replace(/\n/g, ' / ') + '\n';
  }
  var loc = phLocText();
  if (loc) {
    var lc = phLocCoords();
    t += '• 위치: ' + loc + '\n';
    t += '  https://map.kakao.com/link/map/내위치,' + lc.lat + ',' + lc.lng + '\n';
  } else {
    t += '• 위치: 미확인 (아래 위치 줄 |  위치 추가를 누르면 함께 보내 드립니다)\n';
  }
  t += '• 접수 시각: ' + now.getFullYear() + '-' + p(now.getMonth() + 1) + '-' + p(now.getDate()) + ' '
    + p(now.getHours()) + ':' + p(now.getMinutes()) + ' | ' + timeContext().label + '\n';
  t += '• 접수: 1599-4984 | 010-4949-1079 | 010-8753-4982';
  return t;
}
function addVehicleIntake(b) {
  if (!b || !b.querySelector || b.querySelector('.ph-form')) return;
  var form = document.createElement('div');
  form.className = 'ph-form vh-form';
  var tgl = document.createElement('button');
  tgl.type = 'button';
  tgl.className = 'pf-toggle';
  tgl.setAttribute('aria-expanded', 'false');
  tgl.setAttribute('data-veh', '1');
  tgl.innerHTML = '<span class="pf-tgl-txt">차량정보입력 | 현장출동접수 | 추가질문 | 문의작성</span><span class="pf-caret" aria-hidden="true">▾</span>';
  var fbody = document.createElement('div');
  fbody.className = 'pf-body';
  fbody.hidden = true;
  var closePanel = function () {
    rkPhFull(form, false);          /* 전체 화면이었으면 원래 크기로 */
    fbody.hidden = true;
    tgl.setAttribute('aria-expanded', 'false');
    form.classList.remove('open');
    var lg = document.getElementById('v-log');
    if (lg) setTimeout(function () { scrollBubIntoRead(lg, b); }, 60);
  };
  fbody.appendChild(phPanelHead(fbody, closePanel));
  /* v49(#25065) — 차량 정보 입력 패널도 음성으로 전체 작성 + 추가 사항 확인 배너 */
  fbody.appendChild(phVoiceBlock(fbody));
  /* v43 — 사장님 손글씨(#23465 · #23486) 순서: ① 8줄 빠른 선택 막대바(맨 위 '빠른 선택 —
     톡톡 누르면 아래에 들어가요' +  비우기) → ② 문의글 작성하기(작은 라벨) + 입력칸
     '예) 5톤견인 | 20키로견인' + 음성으로 작성 → ③ 현재상황 입력 → ④ 문의글 답변보기 */
  var carRow = phField('문의글 작성하기', 'pf-car', '예) 5톤견인 | 20키로견인', false);
  fbody.appendChild(phQuickBar(fbody, {car: carRow.querySelector('.pf-car')}));
  fbody.appendChild(carRow);
  fbody.appendChild(phField('현재상황 입력', 'pf-memo', '예) 갓길 정차, 시동 불량 — ○○IC 부근', true));
  fbody.appendChild(phAskBtn(fbody, closePanel));
  var loc = document.createElement('button');
  loc.type = 'button';
  loc.className = 'pf-loc';
  loc.setAttribute('aria-label', '위치 추가 — 함께 보낼 위치 고르기');
  loc.onclick = function () {
    openLocPicker();
  };
  fbody.appendChild(loc);
  var echo = document.createElement('div');
  echo.className = 'pf-echo';
  fbody.appendChild(echo);
  var tip = document.createElement('div');
  tip.className = 'pf-tip';
  tip.textContent = VEH_TIP;
  fbody.appendChild(tip);
  fbody.appendChild(phPanelFoot(fbody, closePanel));
  tgl.onclick = function () {
    if (fbody.hidden) {
      /* 처음 열 때는 늘 전체 화면 확장으로 (#22081) */
      fbody.hidden = false;
      tgl.setAttribute('aria-expanded', 'true');
      form.classList.add('open');
      rkPhFull(form, true);
      try { fbody.querySelector('.pf-car').focus({preventScroll: true}); } catch (e) {}
      phScrollPanel(fbody);
      try { rkPrefillVehPanel(fbody); } catch (e) {}
    } else {
      rkPhFull(form, !form.classList.contains('full'));   /* 축소 ↔ 확장 */
    }
  };
  /* 입력칸을 누르면(포커스) 화면 전체로 넓힌다 (#22047) */
  fbody.addEventListener('focusin', function (ev) {
    var t = ev && ev.target;
    if (!t || (t.className !== 'pf-car' && t.className !== 'pf-memo')) return;
    if (fbody.hidden) {
      fbody.hidden = false;
      tgl.setAttribute('aria-expanded', 'true');
      form.classList.add('open');
    }
    rkPhFull(form, true);
  });
  fbody.addEventListener('focusin', function (ev) {
    var t = ev && ev.target;
    if (!t || (t.className !== 'pf-car' && t.className !== 'pf-memo')) return;
    if (fbody.hidden) {
      fbody.hidden = false;
      tgl.setAttribute('aria-expanded', 'true');
      form.classList.add('open');
    }
    rkPhFull(form, true);
  });
  fbody.addEventListener('input', function (ev) {
    var t = ev && ev.target;
    if (t && t.className === 'pf-car' && phClean(t.value, 60)) photoMemo.car = phClean(t.value, 60);
    else if (t && t.className === 'pf-memo' && phClean(t.value, 160)) photoMemo.note = phClean(t.value, 160);
    if (t && (t.className === 'pf-car' || t.className === 'pf-memo')) rkVehPanelAt = Date.now();   /* v43 — 패널이 가장 최근 (#23588) */
    phEcho(b);
  });
  form.appendChild(tgl);
  form.appendChild(fbody);
  /* v44(#23690) — 말풍선 안 ' 추가질문' 알약 버튼은 걷어냈다(아래 고정 입력창으로 바로 쓰면 된다) */

  /* ② 상황실전송 → ③ 공유 | 접수 내용 복사(반반) → ④ 010-8753-4982 전문상담 — 모두 100% 폭 */
  var row = document.createElement('div');
  row.className = 'bub-acts ph-acts vh-acts';
  var vai = document.createElement('button');
  vai.type = 'button';
  vai.className = 'bub-act';
  vai.style.cssText = 'grid-column:1/-1;background:#eff6ff;border-color:#93c5fd;color:#1d4ed8;font-weight:800;';
  vai.textContent = ' 레키 사진 판독 · 견적';
  vai.onclick = function () {
    var im = b ? b.querySelector('img') : null;
    if (typeof rkAnalyzeLastPhoto === 'function') rkAnalyzeLastPhoto(im || null);
  };
  row.appendChild(vai);
  var vtr = document.createElement('button');
  vtr.type = 'button';
  vtr.className = 'bub-act';
  vtr.style.cssText = 'grid-column:1/-1;background:#ecfdf5;border-color:#86efac;color:#15803d;font-weight:800;';
  vtr.textContent = ' 사진 글자 번역';
  vtr.onclick = function () {
    var im = b ? b.querySelector('img') : null;
    if (typeof rkTranslateLastPhoto === 'function') rkTranslateLastPhoto(im || null);
  };
  row.appendChild(vtr);
  var snd = document.createElement('button');
  snd.type = 'button';
  snd.className = 'bub-act sms vh-sms';
  snd.textContent = ' 상황실전송';
  snd.onclick = function () { sendVehicleSms(b); };
  row.appendChild(snd);
  var pair = document.createElement('div');
  pair.className = 'vh-trio';
  var sh = document.createElement('button');
  sh.type = 'button';
  sh.className = 'bub-act share';
  sh.textContent = ' 공유';
  sh.onclick = function () { shareVehicleIntake(b); };
  pair.appendChild(sh);
  var cp = document.createElement('button');
  cp.type = 'button';
  cp.className = 'bub-act copy-intake';
  cp.textContent = ' 내용 복사';
  cp.onclick = function () {
    copyText(vehicleSmsBody(rkIntakeInfo(b)), function (ok) {
      setToast(ok ? '접수 내용을 복사했어요. 문자 | 카톡에 붙여 넣으세요.' : '길게 눌러 복사해 주세요.');
    });
  };
  pair.appendChild(cp);
  row.appendChild(pair);
  vhConsultAction(row);          /* ④ 맨 아래 010-8753-4982 전문상담 (100% 막대) */
  b.appendChild(form);
  b.appendChild(row);
  phLocAll();
  phEcho(b);
  phGeoQuiet(function () { phLocAll(); });   /* 이미 위치를 허용한 고객이면 조용히 위치를 채운다 */
}
function rkIntakeInfo(b) {
  var info = phInfoOf(b) || {car: '', note: ''};
  var mem = {};
  try { mem = rkVehMemText() || {}; } catch (e) {}
  if (!info.car && mem.car) info.car = mem.car;
  if (!info.note && mem.note) info.note = mem.note;
  return info;
}
function rkOpenVehPanel(b, sel) {
  var f = null;
  try { f = (b && b.querySelector) ? b.querySelector('.ph-form') : null; } catch (e) {}
  if (!f) { try { openLocPicker(); } catch (e) {} return; }
  try {
    var body = f.querySelector('.pf-body'), tgl = f.querySelector('.pf-toggle');
    if (body) body.hidden = false;
    f.classList.add('open');
    if (tgl) tgl.setAttribute('aria-expanded', 'true');
    rkPhFull(f, true);
    var t = sel ? f.querySelector(sel) : null;    try { rkPrefillVehPanel(f); } catch (e) {}

    if (t && t.focus) { try { t.focus({preventScroll: true}); } catch (e) {} }
    try { phScrollPanel(body || f); } catch (e) {}
  } catch (e) {}
}
function rkIntakeGate(b, info, go) {
  var car = !!(info && (info.car || info.note));
  var loc = !!phLocText();
  if (car && loc) { go(); return true; }
  if (!car) {
    setToast(' 정확한 출동을 위해 차종·현재 상황을 먼저 적어 주세요!');
    rkOpenVehPanel(b, '.pf-car');
    try { var f = b && b.querySelector ? b.querySelector('.ph-form .pf-loc') : null; if (f) f.classList.add('pf-need'); } catch (e) {}
    return false;
  }
  /* 차량정보는 있는데 위치가 비었다 — 먼저 GPS를 한 번 확인하고, 안 되면 위치 고르기로 */
  setToast(' 정확한 출동을 위해 위치를 먼저 확인해 주세요!');
  var moved = false;
  try {
    phAskGeo(function (ok) {
      moved = true;
      if (ok) { try { phLocAll(); } catch (e) {} go(); }
      else { try { openLocPicker(); } catch (e) {} }
    });
  } catch (e) {}
  setTimeout(function () {
    if (!moved) { try { openLocPicker(); } catch (e) {} }
  }, 9500);
  return false;
}
function sendVehicleSms(b) {
  var info = rkIntakeInfo(b);
  if (!rkIntakeGate(b, info, function () { rkSendVehicleSmsNow(b, info); })) return;
  return;
}
function rkSendVehicleSmsNow(b, info) {
  var text = vehicleSmsBody(info);
  try {
    var a = document.createElement('a');
    a.href = 'sms:01049491079?body=' + encodeURIComponent(text);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (e) {}
  setToast('상황실 010-4949-1079 문자로 접수 내용을 담았어요. 보내기만 누르면 접수됩니다.');
  if (window.__rkStat) { try { window.__rkStat('veh_sms', '출동'); } catch (e) {} }
}
function shareVehicleIntake(b) {
  var text = vehicleSmsBody(rkIntakeInfo(b));
  try {
    if (navigator.share) {
      navigator.share({title: '렉카연대 현장 출동 접수', text: text}).then(function () {
        setToast('접수 내용을 공유했어요.');
      }).catch(function () {
        copyText(text, function (ok) { setToast(ok ? '공유가 안 열려 접수 내용을 복사했어요.' : '길게 눌러 복사해 주세요.'); });
      });
      return;
    }
  } catch (e) {}
  copyText(text, function (ok) { setToast(ok ? '접수 내용을 복사했어요.' : '길게 눌러 복사해 주세요.'); });
}
var RK_WM_KEY = 'rk-cam-wm';
var wmOn = true;
try { if (localStorage.getItem(RK_WM_KEY) === '0') wmOn = false; } catch (e0) {}
function wmPaintBtn() {
  var b = document.getElementById('cam-wm-btn');
  if (!b) return;
  b.textContent = ' 타임마크 ' + (wmOn ? 'ON' : 'OFF');
  try { b.classList.toggle('on', !!wmOn); } catch (e) {}
  b.setAttribute('aria-pressed', wmOn ? 'true' : 'false');
  b.setAttribute('aria-label', wmOn ? '촬영 타임마크 끄기 (지금 ON)' : '촬영 타임마크 켜기 (지금 OFF)');
}
function wmSetOn(on, quiet) {
  wmOn = !!on;
  try { localStorage.setItem(RK_WM_KEY, wmOn ? '1' : '0'); } catch (e) {}
  wmPaintBtn();
  try { rkCamWmPaint(); } catch (e2) {}
  try { rkCamWmRestamp(); } catch (eWm2) {}   /* v70 — 미리보기 사진은 다시 찍지 않고 바로 갱신 */
  if (!quiet) {
    try {
      setToast(wmOn ? ' 타임마크를 켰어요 — 날짜·시간·위치·날씨가 사진·영상에 새겨져요.'
                    : ' 타임마크를 껐어요 — 깨끗한 원본으로 찍혀요.');
    } catch (e3) {}
  }
  try { if (window.__rkStat) window.__rkStat('cam_wm', wmOn ? 'ON' : 'OFF'); } catch (e4) {}
  return wmOn;
}
function wmToggle() { return wmSetOn(!wmOn); }
function wmWeatherText() {
  try {
    var d = (typeof wxHero !== 'undefined' && wxHero.now) ? wxHero.now
          : (typeof wxNow !== 'undefined' ? wxNow : null);
    if (!d || d.temp == null || d.temp === '') return '';
    var lab = String(d.label || '');
    if (!lab || lab === '기상 확인 중') lab = '';
    return Math.round(d.temp) + '℃' + (lab ? ' ' + lab : '');
  } catch (e) { return ''; }
}
function wmPlaceKo(v) {
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (/[가-힣]/.test(s)) return s;
  try { return wxAreaKo(s) || '현재 위치'; } catch (e) { return '현재 위치'; }
}
function wmMarkLines(place) {
  var l1 = wmStampText(new Date());
  var bits = [];
  var p = wmPlaceKo(place);
  if (p) bits.push(p);
  var w = wmWeatherText();
  if (w) bits.push(w);
  bits.push('렉카연대 1599-4984');
  /* v655(사장님 지시) — 날짜·위치 아래에 딱 주소 한 줄: rekka24h.kr */
  return {l1: l1, l2: bits.join(' | '), l3: 'rekka24h.kr'};
}
var wmMarkMemo = {key: '', L: null};
function wmMarkLayout(ctx, cw, ch, place) {
  var t = wmMarkLines(place);
  var key = cw + 'x' + ch + '|' + t.l1 + '|' + t.l2 + '|' + (t.l3 || '');
  if (wmMarkMemo.key === key && wmMarkMemo.L) return wmMarkMemo.L;
  var fam = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';
  var fs = Math.max(15, Math.round(cw * 0.028));     /* 해상도에 비례 — 작은 사진에서도 읽힌다 */
  var f2 = Math.max(12, Math.round(fs * 0.82));
  var mar = Math.max(8, Math.round(Math.min(cw, ch) * 0.032));
  var padX = Math.round(fs * 0.72), padY = Math.round(fs * 0.46);
  var limit = cw - mar * 2 - padX * 2;
  ctx.save();
  ctx.font = '700 ' + fs + 'px ' + fam;
  var t1 = ctx.measureText(t.l1).width;
  ctx.font = '500 ' + f2 + 'px ' + fam;
  var t2 = ctx.measureText(t.l2).width;
  var f3 = Math.max(11, Math.round(fs * 0.74));
  ctx.font = '800 ' + f3 + 'px ' + fam;
  var t3 = t.l3 ? ctx.measureText(t.l3).width : 0;
  var guard = 0;
  while (Math.max(t1, t2, t3) > limit && fs > 11 && guard < 16) {
    guard++;
    fs = Math.round(fs * 0.92);
    f2 = Math.max(10, Math.round(fs * 0.82));
    f3 = Math.max(10, Math.round(fs * 0.74));
    ctx.font = '700 ' + fs + 'px ' + fam; t1 = ctx.measureText(t.l1).width;
    ctx.font = '500 ' + f2 + 'px ' + fam; t2 = ctx.measureText(t.l2).width;
    ctx.font = '800 ' + f3 + 'px ' + fam; t3 = t.l3 ? ctx.measureText(t.l3).width : 0;
  }
  ctx.restore();
  var h1 = Math.round(fs * 1.3), h2 = Math.round(f2 * 1.32), h3 = Math.round(f3 * 1.34), gap = Math.round(fs * 0.16);
  var bw = Math.round(Math.max(t1, t2, t3) + padX * 2);
  var bh = padY * 2 + h1 + gap + h2 + (t.l3 ? h3 + Math.round(gap * 0.7) : 0);
  var L = {l1: t.l1, l2: t.l2, l3: t.l3 || '', fam: fam, fs: fs, f2: f2, f3: f3, mar: mar, padX: padX, padY: padY,
           h1: h1, h2: h2, h3: h3, gap: gap, bw: bw, bh: bh,
           bx: mar, by: ch - mar - bh};
  wmMarkMemo.key = key;
  wmMarkMemo.L = L;
  return L;
}
function wmDrawMark(ctx, cw, ch, place) {
  /* v797 (사장님 지시 2026-12-18 16:0x · BandPhoto 정통 타임마크) — 검정 사각 박스 대신
     사진 위에 직접 얹히는 흰 글씨 + 그림자.
     · 좌측 아래: 큰 시간(HH:MM) | 날짜(DD/MM/YYYY) / 요일  +  아래 주소
     · 우측 아래: 노란 «타임마크»  +  흰색 «시간·위치 인증됨 · rekka24h.kr» */
  var W = cw, H = ch;
  if (!W || !H) return;
  var d = new Date();
  var tw = function (n) { return (n < 10 ? '0' : '') + n; };
  var hhmm = tw(d.getHours()) + ':' + tw(d.getMinutes());
  var dmy = tw(d.getDate()) + '/' + tw(d.getMonth() + 1) + '/' + d.getFullYear();
  var kday = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d.getDay()];
  var addr = String(place == null ? '' : place).replace(/\s+/g, ' ').trim();
  var fam = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif';
  var mar = Math.round(W * 0.035);
  var bm = Math.round(H * 0.05);
  var Ftime = Math.max(26, Math.round(H * 0.098));
  var Fdate = Math.max(11, Math.round(H * 0.034));
  var Fday = Math.max(12, Math.round(H * 0.040));
  var Faddr = Math.max(11, Math.round(H * 0.038));
  var Fbr = Math.max(15, Math.round(H * 0.050));
  var Fsub = Math.max(9, Math.round(H * 0.027));
  var baseY = H - bm;
  var timeBase = baseY - Math.max(10, Math.round(Faddr * 1.55));
  function shadow(on) {
    if (on) {
      ctx.shadowColor = 'rgba(0, 0, 0, .78)';
      ctx.shadowBlur = Math.max(3, Math.round(H * 0.012));
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.max(1, Math.round(H * 0.003));
    } else {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    }
  }
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  /* ── 왼쪽 아래: 큰 시간 | 날짜 / 요일 ── */
  ctx.textAlign = 'left';
  ctx.font = '800 ' + Ftime + 'px ' + fam;
  var twx = ctx.measureText(hhmm).width;
  shadow(true);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(hhmm, mar, timeBase);
  var sepX = mar + twx + Math.round(Ftime * 0.20);
  shadow(false);
  ctx.fillStyle = 'rgba(255, 255, 255, .95)';
  ctx.fillRect(Math.round(sepX), Math.round(timeBase - Ftime * 0.80),
    Math.max(2, Math.round(W * 0.0028)), Math.round(Ftime * 0.86));
  var dateX = sepX + Math.max(8, Math.round(W * 0.011));
  shadow(true);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 ' + Fdate + 'px ' + fam;
  ctx.fillText(dmy, dateX, Math.round(timeBase - Ftime * 0.40));
  ctx.font = '800 ' + Fday + 'px ' + fam;
  ctx.fillText(kday, dateX, Math.round(timeBase + Ftime * 0.06));
  /* ── 오른쪽 아래: 노란 타임마크 + 흰색 인증 문구 ── */
  var subTxt = '시간·위치 인증됨 · rekka24h.kr';
  var brandTxt = '타임마크';
  ctx.textAlign = 'right';
  ctx.font = '700 ' + Fsub + 'px ' + fam;
  shadow(true);
  ctx.fillStyle = 'rgba(255, 255, 255, .95)';
  ctx.fillText(subTxt, W - mar, baseY);
  var subW = ctx.measureText(subTxt).width;
  ctx.font = '900 ' + Fbr + 'px ' + fam;
  ctx.fillStyle = '#fde047';
  ctx.fillText(brandTxt, W - mar, Math.round(timeBase - Ftime * 0.02));
  var brandW = ctx.measureText(brandTxt).width;
  /* ── 왼쪽 맨 아래: 주소 (오른쪽 인증 문구와 겹치지 않게 폭 맞춤) ── */
  if (addr) {
    var rightNeed = Math.max(subW, brandW) + Math.round(W * 0.025);
    var maxW = W - mar * 2 - rightNeed;
    var fa = Faddr;
    ctx.textAlign = 'left';
    ctx.font = '700 ' + fa + 'px ' + fam;
    var guard = 0;
    while (ctx.measureText(addr).width > maxW && fa > 10 && guard < 18) {
      guard++;
      fa = Math.max(10, fa - Math.max(1, Math.round(Faddr * 0.05)));
      ctx.font = '700 ' + fa + 'px ' + fam;
    }
    shadow(true);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(addr, mar, baseY);
  }
  ctx.restore();
}
var wmGeo = {lat: '', lng: '', place: '', t: 0, stamp: 0};
function wmTwo(n) { return (n < 10 ? '0' : '') + n; }
function wmStampText(d) {
  var day = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  return d.getFullYear() + '-' + wmTwo(d.getMonth() + 1) + '-' + wmTwo(d.getDate()) + ' '
    + wmTwo(d.getHours()) + ':' + wmTwo(d.getMinutes()) + ':' + wmTwo(d.getSeconds()) + ' (' + day + ')';
}
function wmKnown() {
  var lat = (typeof lastLat !== 'undefined' && lastLat) ? String(lastLat) : '';
  var lng = (typeof lastLng !== 'undefined' && lastLng) ? String(lastLng) : '';
  if (!lat || !lng) { lat = wmGeo.lat; lng = wmGeo.lng; }
  return {lat: lat, lng: lng, place: (wmGeo.place && wmGeo.lat === lat && wmGeo.lng === lng) ? wmGeo.place : ''};
}
function wmPlaceName(lat, lng, cb) {
  var done = false;
  function fin(v) { if (done) return; done = true; if (cb) cb(String(v || '')); }
  if (!lat || !lng || typeof nearbyReverse !== 'function' || typeof nearbyPlaceName !== 'function') { fin(''); return; }
  var k = wmKnown();
  if (k.place) { fin(k.place); return; }
  setTimeout(function () { fin(''); }, 1600);          /* 사진 처리가 늦지 않게 — 이름이 늦으면 위치 줄만 생략 */
  try {
    nearbyReverse(lat, lng, 1500, function (j) {
      var nm = String(nearbyPlaceName(j) || '').replace(/\s+/g, ' ').trim();
      if (nm) { wmGeo.place = nm; wmGeo.lat = lat; wmGeo.lng = lng; wmGeo.t = Date.now(); }
      fin(nm);
    });
  } catch (e) { fin(''); }
}
function wmRound(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function wmDecode(file, cb) {
  var img = new Image();
  var url = '';
  try { url = URL.createObjectURL(file); } catch (e) { cb(null, 0, 0); return; }
  img.onload = function () { cb(img, img.naturalWidth || img.width, img.naturalHeight || img.height, url); };
  img.onerror = function () { try { URL.revokeObjectURL(url); } catch (e) {} cb(null, 0, 0); };
  try { img.src = url; } catch (e) { try { URL.revokeObjectURL(url); } catch (e2) {} cb(null, 0, 0); }
}
function wmStampOne(file, place, cb) {
  var done = false, objUrl = '';
  function fin(f) { if (done) return; done = true; try { if (objUrl) URL.revokeObjectURL(objUrl); } catch (e) {} if (cb) cb(f || null); }
  setTimeout(function () { fin(null); }, 15000);        /* 15초를 넘기면 원본 그대로 */
  wmDecode(file, function (img, w, h, url) {
    objUrl = url || '';
    if (!img || !w || !h) { fin(null); return; }
    try {
      var max = 4096;                                  /* 폰 사진 최대 해상도는 유지, 그 위만 줄인다 */
      var sc = Math.min(1, max / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
      var cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      var ctx = cv.getContext('2d');
      if (!ctx) { fin(null); return; }
      ctx.drawImage(img, 0, 0, cw, ch);

      wmDrawMark(ctx, cw, ch, place);

      var base = String(file.name || 'photo').replace(/\.[A-Za-z0-9]{1,5}$/, '');
      function out(blob) {
        if (!blob) { fin(null); return; }
        var nf = null;
        try { nf = new File([blob], base + '-stamp.jpg', {type: 'image/jpeg', lastModified: Date.now()}); } catch (e) { nf = null; }
        if (!nf) {                                   /* File 생성자를 못 쓰는 브라우저 — Blob에 이름을 붙여 둔다 */
          try { blob.name = base + '-stamp.jpg'; } catch (e) {}
          nf = blob;
        }
        fin(nf);
      }
      if (cv.toBlob) cv.toBlob(out, 'image/jpeg', 0.9);
      else fin(null);
    } catch (e) { fin(null); }
  });
}
function wmStampPhotos(list, cb) {
  if (!list || !list.length) { if (cb) cb([]); return; }
  var out = [], left = list.length;
  function one(i, f) { out[i] = f || list[i]; left--; if (left <= 0 && cb) cb(out); }
  var k = wmKnown();
  wmPlaceName(k.lat, k.lng, function (place) {
    for (var i = 0; i < list.length; i++) {
      (function (idx) {
        wmStampOne(list[idx], place, function (f) { one(idx, f); });
      })(i);
    }
  });
}
function wmIsFreshShot(inp, f) {
  if (!inp || inp.id !== 'v-photo-cam') return false;
  var t = f && f.lastModified ? f.lastModified : 0;
  return !t || (Date.now() - t) < 600000;
}
function pickPhotos(ev) {
  var inp = (ev && ev.target) ? ev.target : document.getElementById('v-photo');
  closePhotoMenu();
  var list = (inp && inp.files) ? Array.prototype.slice.call(inp.files) : [];
  var imgs = list.filter(function (f) { return /^image\//.test(f.type || ''); });
  if (inp) inp.value = '';
  if (!imgs.length) { setToast('사진 파일만 첨부할 수 있어요.'); return; }
  var stamp = imgs.filter(function (f) { return wmIsFreshShot(inp, f); });
  if (!stamp.length) { photoFiles = imgs; showPhotoBubble(imgs, false); return; }
  setToast('사진에 촬영 시각·위치를 새기는 중…');
  wmStampPhotos(imgs, function (out) {
    var got = 0;
    for (var i = 0; i < out.length; i++) if (out[i]) got++;
    photoFiles = out;
    showPhotoBubble(out, got > 0, got < out.length);
    setToast('');
  });
}
function phField(label, cls, ph, multi) {
  var wrap = document.createElement('label');
  wrap.className = 'pf-row';
  var lab = document.createElement('span');
  lab.className = 'pf-lab';
  lab.textContent = label;
  var inp = multi ? document.createElement('textarea') : document.createElement('input');
  if (!multi) inp.type = 'text';
  else inp.rows = 2;
  inp.className = cls;
  inp.setAttribute('autocomplete', 'off');
  inp.setAttribute('placeholder', ph);
  inp.setAttribute('aria-label', label);
  inp.setAttribute('maxlength', multi ? '160' : '60');
  if (!multi) inp.setAttribute('enterkeyhint', 'next');
  wrap.appendChild(lab);
  var box = document.createElement('span');
  box.className = 'pf-inwrap';
  box.appendChild(inp);
  var mic = document.createElement('button');
  mic.type = 'button';
  mic.className = 'pf-mic' + (multi ? ' v' : '');   /* 아랫칸(메모)은 세로 '음성안내' (#22364) */
  mic.setAttribute('data-on', '0');
  mic.setAttribute('aria-label', label + ' — 말로 입력(받아쓰기)');
  mic.innerHTML = multi ? '음성안내' : '음성으로 작성';   /*  아이콘은 뺀다 (#22352) */
  mic.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (ev && ev.stopPropagation) ev.stopPropagation();
    rkDictToggle(mic, inp);
  };
  box.appendChild(mic);
  /* v46(#24272) '문의글 작성하기' 줄 — 음성으로 작성 옆에  검색(바로 답변) 버튼 */
  if (cls === 'pf-car') {
    var sb = document.createElement('button');
    sb.type = 'button';
    sb.className = 'pf-search';
    sb.textContent = ' 검색';
    sb.setAttribute('aria-label', '적은 문의글로 바로 답변 보기 (검색)');
    sb.onclick = function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var f = null;
      try { f = sb.closest ? sb.closest('.ph-form') : null; } catch (e) {}
      try { if (inp) inp.blur(); } catch (e) {}
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
      /* 입력 패널을 접어 답변이 보이게 (문의글 답변보기와 같게) */
      try {
        if (f) {
          var body = f.querySelector('.pf-body');
          if (body) body.hidden = true;
          f.classList.remove('open');
          var t = f.querySelector('.pf-toggle');
          if (t) t.setAttribute('aria-expanded', 'false');
          rkPhFull(f, false);
        }
      } catch (e) {}
      /* v47(#24473) — 문의글 작성하기 + 현재상황 입력 + 고른 위치를 '문의글 답변보기'와
         똑같이 한 길로 보낸다(같은 함수 rkAskFromPanel) */
      rkAskFromPanel(sb);
    };
    box.appendChild(sb);
  }
  wrap.appendChild(box);
  return wrap;
}
var PFQ_GROUPS = [
  {key: 'ton', label: ['톤수'], options: ['1톤', '2.5톤', '3.5톤', '5톤', '8.5톤', '11톤', '11.5톤', '12톤', '14톤', '15톤', '25톤', '추레라']},
  {key: 'carDom', label: ['국산', '승용·RV'], options: ['승용차', 'RV', 'SUV', '승합차', '경차', '현대', '기아', '제네시스', 'KGM', '르노', '쉐보레', '스타리아', '카니발', '봉고', '포터', '리베로']},
  {key: 'carImp', label: ['수입', '승용'], options: ['벤츠', 'BMW', '아우디', '폭스바겐', '볼보', '렉서스', '테슬라', '포르쉐', '지프', '포드', '링컨', '랜드로버', '미니', '도요타', '혼다', '캐딜락', 'BYD']},
  {key: 'truckDom', label: ['국산', '화물·버스'], options: ['마이티', '메가트럭', '파비스', '엑시언트', '트라고', '프리마', '더쎈', '구쎈', '맥쎈', '노부스', '카운티', '대형버스', '덤프트럭', '카고트럭']},
  {key: 'truckImp', label: ['수입', '화물'], options: ['볼보트럭', '스카니아', '만트럭', '벤츠트럭', '이베코', '헤드', '트레일러']},
  {key: 'special', label: ['특장', '중장비'], options: ['특장차', '윙바디', '탑차', '냉동탑차', '집게차', '스카이', '사다리차', '카고크레인', '크레인', '탱크로리', '레미콘', '펌프카', '덤프트럭', '살수차', '리프트', '지게차', '굴착기', '중장비']},
  {key: 'load', label: ['적재여부'], options: ['적재 있음', '적재 없음', '만짐']},
  /* v583 — 이륜차(오토바이) 세분화: 밧데리충전(소형차량) · 밧데리충전(이륜차) · 이륜차(오토바이) 견인·탁송 */
  {key: 'type', label: ['출동 유형'], options: ['긴급견인', '긴급구난', '출장정비', '출장빵구', '긴출(소형)', '긴출(대형)', '잠금해제', '비상급유', '밧데리충전(소형차량)', '밧데리충전(이륜차)', '이륜차(오토바이) 견인·탁송', '배터리충전', '배터리교체', '타이어펑크', '타이어교체']}
];
var PFQ_VEH_KEYS = ['ton', 'carDom', 'carImp', 'truckDom', 'truckImp', 'special'];
var PFQ_BY = {};
PFQ_GROUPS.forEach(function (g) { PFQ_BY[g.key] = g; });
var PFQ_LOAD_RE = /(?:[(（]\s*)?(적재\s*있음|적재\s*없음|적재\s*가득|적재\s*만짐|적재\s*만재|만짐|만재)\s*(?:[)）])?/;
function pfqTakeLoad(text) {
  var src = String(text || '');
  var m = src.match(PFQ_LOAD_RE);
  if (!m) return {text: src, load: ''};
  var load = m[1].replace(/\s+/g, ' ');
  /* 예전 표기·비슷한 말은 지금 쓰는 '만짐'으로 맞춘다 */
  if (load === '적재 만재' || load === '적재 만짐' || load === '적재 가득' || load === '만재' || load === '적재가득') load = '만짐';
  var rest = src.replace(m[0], ' ').replace(/\s*[·ㆍ,]\s*$/g, ' ').replace(/\s+/g, ' ').trim();
  return {text: rest, load: load};
}
function pfqParse(v) {
  /* v46(#24216) 구난 설정 괄호 '(투입 2대 · 윈치 1대 · 크레인 1대)'는
     차종·특장·출동유형 낱말로 읽지 않는다(크레인 차종으로 잡히던 것 방지) */
  var src0 = String(v || '').replace(/\s*\((?:투입|윈치|크레인)[^)]*\)\s*/g, ' ');
  var parts = src0.split(/[|｜]/).map(function (s) { return s.replace(/\s+/g, ' ').trim(); });
  var out = {ton: '', carDom: '', carImp: '', truckDom: '', truckImp: '', special: '', load: '', type: '', vehExtra: [], typeExtra: []};
  parts.forEach(function (part, idx) {
    if (!part) return;
    if (idx === 0) {
      var t = pfqTakeLoad(part);
      out.load = t.load;
      part = t.text;
      if (!part) return;
    }
    /* v583 — 띄어쓰기가 들어간 선택값(예: '이륜차(오토바이) 견인·탁송')은 낱말로 쪼개기 전에 통째로 읽는다 */
    for (var gi = 0; gi < PFQ_GROUPS.length; gi++) {
      var gg = PFQ_GROUPS[gi];
      for (var oi = 0; oi < gg.options.length; oi++) {
        var ov = gg.options[oi];
        if (ov.indexOf(' ') < 0) continue;
        var at = part.indexOf(ov);
        if (at < 0) continue;
        if (!out[gg.key]) out[gg.key] = ov;
        part = (part.slice(0, at) + ' ' + part.slice(at + ov.length)).replace(/\s+/g, ' ').trim();
        break;
      }
    }
    if (!part) return;
    part.split(' ').filter(Boolean).forEach(function (tok) {
      var val = tok === '승용' ? '승용차' : (tok === '펑크' ? '타이어펑크' : tok);   /* 예전 표기는 지금 말로 읽는다 */
      var key = '';
      for (var i = 0; i < PFQ_GROUPS.length; i++) {
        if (PFQ_GROUPS[i].options.indexOf(val) >= 0) { key = PFQ_GROUPS[i].key; break; }
      }
      var extra = idx === 0 ? out.vehExtra : out.typeExtra;
      if (!key) extra.push(val);
      else if (!out[key]) out[key] = val;
      else extra.push(val);
    });
  });
  return out;
}
function pfqCompose(st) {
  var veh = PFQ_VEH_KEYS.map(function (k) { return st[k]; }).filter(Boolean).concat(st.vehExtra).join(' ').trim();
  var load = st.load ? '(' + st.load + ')' : '';
  var vehAll = [veh, load].filter(Boolean).join(' ').trim();
  var typ = [st.type].concat(st.typeExtra).filter(Boolean).join(' ').trim();
  return [vehAll, typ].filter(Boolean).join(' | ');
}
function pfqCar(bar) {
  if (bar && bar._car && bar._car.parentNode) return bar._car;
  var f = (bar && bar.parentNode && bar.parentNode.closest) ? bar.parentNode.closest('.ph-form') : null;
  var inp = f ? f.querySelector('.pf-car') : null;
  if (bar) bar._car = inp;
  return inp;
}
function pfqSetValue(inp, v) {
  inp.value = String(v || '').slice(0, 60);
  try { inp.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
}
function pfqHint(strip) {
  if (!strip) return;
  /* v62 — 숨어 있는(접힌 시트 안) 계산기 줄은 폭을 읽지 않는다. scrollWidth 를 읽으면
     강제 동기 레이아웃이 걸려 첫 접속이 수백 ms 멈췄다. */
  if (!strip.clientWidth) return;
  var row = strip.parentNode;
  if (!row || !row.classList || !row.classList.contains('pfq-row')) return;
  row.classList.toggle('more', strip.scrollWidth - strip.scrollLeft - strip.clientWidth > 4);
}
function pfqRender(bar) {
  if (!bar) return;
  var inp = pfqCar(bar);
  var st = pfqParse(inp ? inp.value : '');
  var strips = bar.querySelectorAll('.pfq-strip');
  /* v794 — 차종 분류(국산승용·RV / 수입승용 / 국산화물·버스 / 수입화물 / 특장·중장비)를 눌러도
     아래 차종 칩 68개가 안 열리던 죽은 버튼 수정: 고른 분류의 차종 줄만 보이게 한다. */
  var subWrap = bar.querySelector ? bar.querySelector('.pfq-substrips') : null;
  if (subWrap) {
    var catBtns = bar.querySelectorAll('.pfq-cat');
    var pickCat = bar._cat || '';
    if (!pickCat) {
      var orderC = ['carDom', 'carImp', 'truckDom', 'truckImp', 'special'];
      for (var ci0 = 0; ci0 < orderC.length; ci0++) if (st[orderC[ci0]]) { pickCat = orderC[ci0]; break; }
      if (!pickCat) pickCat = 'carDom';
      bar._cat = pickCat;
    }
    for (var cj0 = 0; cj0 < catBtns.length; cj0++) {
      var onc = catBtns[cj0].getAttribute('data-cat') === pickCat;
      catBtns[cj0].classList.toggle('on', onc);
      catBtns[cj0].setAttribute('aria-pressed', onc ? 'true' : 'false');
    }
    for (var sk0 = 0; sk0 < subWrap.children.length; sk0++) {
      var subEl = subWrap.children[sk0];
      if (!subEl || !subEl.classList || !subEl.classList.contains('pfq-strip')) continue;
      var sg0 = subEl.getAttribute('data-g');
      subEl.classList.toggle('on', sg0 === pickCat);
    }
  }
  var hintQ = [];   /* v62 — 칩 상태를 다 바꾼 뒤 › 힌트를 한 번에 계산한다(줄마다 레이아웃을 읽던 것 → 1회) */
  for (var i = 0; i < strips.length; i++) {
    var strip = strips[i];
    if (String(strip.getAttribute('data-g') || '').indexOf('rx-') === 0) continue;   /* 구난 설정 줄은 따로 */
    var val = st[strip.getAttribute('data-g')] || '';
    var chips = strip.querySelectorAll('.pfq-chip');
    var act = null;
    for (var j = 0; j < chips.length; j++) {
      var on = chips[j].getAttribute('data-v') === val;
      chips[j].classList.toggle('on', on);
      chips[j].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) act = chips[j];
    }
    /* 고른 칩이 막대 밖에 있으면 막대만 살짝 밀어 보여 준다 */
    if (act && strip.clientWidth > 0) {
      var r = act.getBoundingClientRect(), bb = strip.getBoundingClientRect();
      if (r.left < bb.left) strip.scrollLeft -= (bb.left - r.left) + 6;
      else if (r.right > bb.right) strip.scrollLeft += (r.right - bb.right) + 6;
    }
    hintQ.push(strip);
  }
  for (var hq = 0; hq < hintQ.length; hq++) pfqHint(hintQ[hq]);
  /* v46(#24216) 긴급구난을 고르면 '구난 설정'(투입·윈치·크레인 대수) 줄이 열린다 */
  var rxRow = bar._rxRow;
  if (rxRow) {
    var isR = st.type === '긴급구난';
    rxRow.hidden = !isR;
    if (isR) {
      var rx0 = rkRxRead(bar, inp ? inp.value : '');
      var rch = rxRow.querySelectorAll('.pfq-chip');
      for (var q0 = 0; q0 < rch.length; q0++) {
        var kk = rch[q0].getAttribute('data-rx');
        var onR = Number(rch[q0].getAttribute('data-v')) === rx0[kk];
        rch[q0].classList.toggle('on', onR);
        rch[q0].setAttribute('aria-pressed', onR ? 'true' : 'false');
      }
    }
  }
}
function pfqRefresh(fbody) {
  var bars = (fbody && fbody.querySelectorAll) ? fbody.querySelectorAll('.pfq') : [];
  for (var i = 0; i < bars.length; i++) {
    try { pfqRender(bars[i]); } catch (e) {}
  }
}
function pfqToggle(btn) {
  var bar = (btn && btn.closest) ? btn.closest('.pfq') : null;
  var inp = bar ? pfqCar(bar) : null;
  if (!bar || !inp) return;
  var key = btn.getAttribute('data-k') || '';
  if (!PFQ_BY[key]) return;
  var v = btn.getAttribute('data-v') || '';
  var prevVal = String(inp.value || '');
  var st = pfqParse(prevVal);
  /* 설정 괄호는 pfqParse가 걸러 내므로, 다시 붙일 값을 먼저 챙긴다 */
  var keepRx = (bar._rxRow && st.type === '긴급구난') ? rkRxRead(bar, prevVal) : null;
  st[key] = st[key] === v ? '' : v;
  /* 방금 고른 말이 직접 적은 자리에 또 남아 있으면 지워 같은 말이 두 번 들어가지 않게 한다 */
  st.vehExtra = st.vehExtra.filter(function (x) { return x !== v; });
  st.typeExtra = st.typeExtra.filter(function (x) { return x !== v; });
  pfqSetValue(inp, pfqCompose(st));
  pfqRender(bar);
  /* v46(#24231 · #24246) 출동 유형을 고르면 '현재상황 입력' 안내글을 그 유형에 맞춘다 */
  if (key === 'type') rkMemoHint(bar, st.type);
  /* 긴급구난을 고르면 설정(투입·윈치·크레인 대수)을 함께 적고, 풀면 설정 글을 뺐다 */
  if (bar._rxRow) {
    if (st.type === '긴급구난') rkRxApply(bar, keepRx || {n: 1, w: 0, c: 1});
    else if (/\(투입/.test(inp.value)) {
      var cl0 = String(inp.value).replace(/\s*\((?:투입|윈치|크레인)[^)]*\)/g, '').trim();
      if (cl0 !== inp.value) { pfqSetValue(inp, cl0); pfqRender(bar); }
    }
  }
  if (bar._after) { try { bar._after(bar, btn); } catch (e) {} }
}
function pfqClear(bar) {
  var inp = pfqCar(bar);
  if (!inp) return;
  var st = pfqParse(inp.value);
  PFQ_GROUPS.forEach(function (g) { st[g.key] = ''; });
  pfqSetValue(inp, pfqCompose(st).replace(/\s*\((?:투입|윈치|크레인)[^)]*\)/g, '').trim());
  pfqRender(bar);
  setToast('빠른 선택을 비웠어요.');
  if (bar._after) { try { bar._after(bar, null); } catch (e) {} }
}
function phQuickBar(fbody, opt) {
  opt = opt || {};
  var bar = document.createElement('div');
  bar.className = 'pfq' + (opt.cls ? ' ' + opt.cls : '');
  if (opt.id) bar.id = opt.id;
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '톤수·차종·적재·출동 유형 빠른 선택');
  if (opt.after) bar._after = opt.after;
  var top = document.createElement('div');
  top.className = 'pfq-top';
  var cap = document.createElement('span');
  cap.className = 'pfq-cap';
  cap.textContent = opt.cap || '빠른 선택 — 톡톡 누르면 아래에 들어가요';   /* v43 — 입력칸이 막대 아래로 내려가 '아래에' (#23465) */
  top.appendChild(cap);
  var clr = document.createElement('button');
  clr.type = 'button';
  clr.className = 'pfq-clr';
  clr.textContent = ' 비우기';
  clr.setAttribute('aria-label', opt.clearLabel || '빠른 선택으로 넣은 차종·적재·출동 유형 비우기');
  clr.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    pfqClear(bar);
  };
  top.appendChild(clr);
  bar.appendChild(top);
  function pfqMakeRow(g) {
    var row = document.createElement('div');
    row.className = 'pfq-row';
    var k = document.createElement('span');
    k.className = 'pfq-k';
    k.setAttribute('data-g', g.key);
    k.innerHTML = g.label.join('<br>');   /* 그룹 이름은 앱이 가진 고정 글자 */
    row.appendChild(k);
    var strip = document.createElement('div');
    strip.className = 'pfq-strip';
    strip.setAttribute('data-g', g.key);
    g.options.forEach(function (o) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'pfq-chip';
      c.setAttribute('data-k', g.key);
      c.setAttribute('data-v', o);
      c.setAttribute('aria-pressed', 'false');
      c.textContent = o;
      c.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        pfqToggle(c);
      };
      strip.appendChild(c);
    });
    strip.addEventListener('scroll', function () { pfqHint(strip); }, {passive: true});
    row.appendChild(strip);
    return row;
  }
  /* v655(사장님 지시) — 견인요금 계산기는 핵심 3줄(톤수·차종·출동유형)만
     적재·구난 설정은 접이식(아코디언)으로 슬립하게 */
  var PFQ_CATS = [
    {k: 'carDom', t: '국산승용·RV'}, {k: 'carImp', t: '수입승용'},
    {k: 'truckDom', t: '국산화물·버스'}, {k: 'truckImp', t: '수입화물'}, {k: 'special', t: '특장·중장비'}
  ];
  if (opt.compact) {
    bar.classList.add('pfq-compact');
    if (PFQ_BY['ton']) bar.appendChild(pfqMakeRow(PFQ_BY['ton']));
    /* 차종 — 대분류 한 줄, 고른 분류의 차종이 바로 아래 한 줄 */
    var carRow = document.createElement('div');
    carRow.className = 'pfq-row pfq-car';
    var ck = document.createElement('span');
    ck.className = 'pfq-k';
    ck.setAttribute('data-g', 'car');
    ck.innerHTML = '차종';
    carRow.appendChild(ck);
    var wrap = document.createElement('div');
    wrap.className = 'pfq-catwrap';
    var cats = document.createElement('div');
    cats.className = 'pfq-cats';
    var subs = document.createElement('div');
    subs.className = 'pfq-substrips';
    PFQ_CATS.forEach(function (cdef) {
      var g = PFQ_BY[cdef.k];
      if (!g) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pfq-cat';
      b.setAttribute('data-cat', cdef.k);
      b.textContent = cdef.t;
      b.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        bar._cat = cdef.k;
        pfqRender(bar);
      };
      cats.appendChild(b);
      var row = pfqMakeRow(g);
      var strip = row.querySelector('.pfq-strip');
      if (strip) subs.appendChild(strip);
    });
    wrap.appendChild(cats);
    wrap.appendChild(subs);
    carRow.appendChild(wrap);
    bar.appendChild(carRow);
    if (PFQ_BY['type']) bar.appendChild(pfqMakeRow(PFQ_BY['type']));
    /* 적재 · 구난 설정 — 접어 둔다 */
    var more = document.createElement('details');
    more.className = 'pfq-more';
    more.innerHTML = '<summary><span>적재 · 구난 설정</span><span class="pfq-more-tx"></span><span class="pfq-more-arw">▼</span></summary>';
    var moreBody = document.createElement('div');
    moreBody.className = 'pfq-more-body';
    more.appendChild(moreBody);
    bar._more = more;
    bar._moreBody = moreBody;
    if (PFQ_BY['load']) moreBody.appendChild(pfqMakeRow(PFQ_BY['load']));
    bar.appendChild(more);
  } else {
    PFQ_GROUPS.forEach(function (g) { bar.appendChild(pfqMakeRow(g)); });
  }
  var inp = opt.car || (fbody ? fbody.querySelector('.pf-car') : null);
  bar._car = inp;
  /* v46(#24216) 긴급구난 추가 설정 — 투입 대수 | 윈치 사용 | 크레인 사용
     '긴급구난' 칩을 고르면 바로 아래에 열리고, 선택 해제하면 닫힌다. */
  var rxRow = document.createElement('div');
  rxRow.className = 'pfq-row pfq-rx';
  rxRow.hidden = true;
  var rk = document.createElement('span');
  rk.className = 'pfq-k';
  rk.setAttribute('data-g', 'rx');
  rk.innerHTML = '구난<br>설정';
  rxRow.appendChild(rk);
  var rxBody = document.createElement('div');
  rxBody.className = 'pfq-rx-body';
  [['n', '투입 대수', [1, 2, 3, 4, 5], false],
   ['w', '윈치 사용', [0, 1, 2, 3, 4, 5], true],
   ['c', '크레인 사용', [0, 1, 2, 3, 4, 5], true]].forEach(function (g) {
    var line = document.createElement('div');
    line.className = 'pfq-rx-line';
    var lab = document.createElement('span');
    lab.className = 'pfq-rx-lab';
    lab.textContent = g[1];
    line.appendChild(lab);
    var strip = document.createElement('div');
    strip.className = 'pfq-strip';
    strip.setAttribute('data-g', 'rx-' + g[0]);
    g[2].forEach(function (v) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'pfq-chip';
      c.setAttribute('data-rx', g[0]);
      c.setAttribute('data-v', v);
      c.setAttribute('aria-pressed', 'false');
      c.textContent = (v === 0 && g[3]) ? '안 함(0대)' : v + '대';
      c.onclick = function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        rkRxPick(bar, g[0], v);
      };
      strip.appendChild(c);
    });
    line.appendChild(strip);
    rxBody.appendChild(line);
  });
  rxRow.appendChild(rxBody);
  (bar._moreBody || bar).appendChild(rxRow);
  bar._rxRow = rxRow;
  /* v46(#24231 · #24246) 출동 유형에 맞춰 '현재상황 입력' 안내글을 바꾸고 커서를 옮긴다 */
  var memoEl = null;
  try { memoEl = fbody ? fbody.querySelector('.pf-memo') : null; } catch (e) {}
  bar._memo = memoEl;
  if (memoEl) bar._memoPh = memoEl.getAttribute('placeholder') || '';
  /* 고객이 칸에 직접 적어도 막대의 선택 표시가 따라간다 */
  if (inp) inp.addEventListener('input', function () { pfqRender(bar); });
  return bar;
}
var PFQ_TYPE_MEMO = {
  '출장정비': '고장 여부를 적어 주세요 (예: 시동 불량, 배터리 방전, 에어/브레이크 이상, 냉각수 누수 등)',
  '출장빵구': '타이어 교체, 펑크 수리, 휠 파손 등 타이어 상태를 적어 주세요 (예: 뒷바퀴 펑크, 타이어 찢어짐)'
};
function rkMemoHint(bar, type) {
  if (!bar) return;
  var memo = bar._memo;
  if (!memo) { try { memo = bar._memo = (bar.closest ? bar.closest('.ph-form') : null).querySelector('.pf-memo'); } catch (e) { memo = null; } }
  if (!memo) return;
  var ph = PFQ_TYPE_MEMO[type];
  memo.setAttribute('placeholder', ph || bar._memoPh || '예) 갓길 정차, 시동 불량, 바퀴 빠짐 등');
  if (ph) { try { memo.focus(); } catch (e) {} }
}
function rkRxRead(bar, t) {
  var s = String(t || '');
  if (!/\(투입/.test(s) && bar && bar._rx) return {n: bar._rx.n, w: bar._rx.w, c: bar._rx.c};
  var u = rescueUnits(s);
  return {n: u.n, w: u.w, c: u.c};
}
function rkRxText(rx) {
  return '(투입 ' + rx.n + '대 · ' + (rx.w ? '윈치 ' + rx.w + '대' : '윈치 안 함') + ' · ' + (rx.c ? '크레인 ' + rx.c + '대' : '크레인 안 함') + ')';
}
function rkRxApply(bar, rx) {
  var inp = pfqCar(bar);
  if (!inp) return;
  bar._rx = {n: rx.n, w: rx.w, c: rx.c};
  var baseVal = String(inp.value).replace(/\s*\((?:투입|윈치|크레인)[^)]*\)/g, '').trim();
  pfqSetValue(inp, (baseVal + ' ' + rkRxText(rx)).trim());
  pfqRender(bar);
  if (bar._after) { try { bar._after(bar, null); } catch (e) {} }
}
function rkRxPick(bar, key, val) {
  var inp = pfqCar(bar);
  if (!inp) return;
  var rx = rkRxRead(bar, inp.value);
  rx[key] = val;
  rkRxApply(bar, rx);
}
function phScrollPanel(fbody) {
  setTimeout(function () {
    try {
      var box = document.getElementById('v-log');
      if (!box || !fbody) return;
      var r = fbody.getBoundingClientRect(), br = box.getBoundingClientRect();
      var top = Math.max(0, box.scrollTop + (r.top - br.top) - 8);
      try { box.scrollTo({top: top, behavior: 'smooth'}); } catch (e) { box.scrollTop = top; }
      setTimeout(function () { if (Math.abs(box.scrollTop - top) > 60) { try { box.scrollTop = top; } catch (e2) {} } }, 380);
    } catch (e) {
      try { fbody.scrollIntoView(); } catch (e3) {}
    }
  }, 90);
}
function phPanelHead(fbody, onClose) {
  var head = document.createElement('div');
  head.className = 'pf-head';
  /* 전체 화면으로 넓혔을 때 원래 말풍선 크기로 되돌리는 '⤢ 축소' (#22059) */
  var sh = document.createElement('button');
  sh.type = 'button';
  sh.className = 'pf-shrink';
  sh.textContent = '⤢ 축소';
  sh.setAttribute('aria-label', '전체 화면 입력을 원래 말풍선 크기로 축소');
  sh.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    var f = fbody.closest ? fbody.closest('.ph-form') : null;
    if (f) rkPhFull(f, !f.classList.contains('full'));   /* 축소 ↔ 확장 번갈아 */
  };
  head.appendChild(sh);
  var cls = document.createElement('button');
  cls.type = 'button';
  cls.className = 'pf-close';
  cls.textContent = ' 닫기';
  cls.setAttribute('aria-label', '차량 정보 입력 닫기');
  cls.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    var f = fbody.closest ? fbody.closest('.ph-form') : null;
    rkPhFull(f, false);
    onClose();
  };
  head.appendChild(cls);
  return head;
}
function phScrollToActs(fbody) {
  var b = null;
  try { b = fbody.closest ? fbody.closest('.bub') : null; } catch (e) {}
  var acts = b ? b.querySelector('.ph-acts') : null;
  var box = document.getElementById('v-log');
  if (!acts || !box) return;
  setTimeout(function () {
    try {
      var r = acts.getBoundingClientRect(), br = box.getBoundingClientRect();
      var top = Math.max(0, box.scrollTop + (r.top - br.top) - 10);
      try { box.scrollTo({top: top, behavior: 'smooth'}); } catch (e) { box.scrollTop = top; }
      acts.classList.remove('pf-hit');
      void acts.offsetWidth;            /* 애니메이션 다시 시작 */
      acts.classList.add('pf-hit');
      setTimeout(function () { acts.classList.remove('pf-hit'); }, 1300);
    } catch (e2) {}
  }, 80);
}
function rkVehFeeReply(info) {
  var car = String((info && info.car) || '').trim();
  var note = String((info && info.note) || '').trim();
  var q = (car + ' ' + note).replace(/\s+/g, ' ').trim();
  q = rkVehWithContext(q);   /* v43(#23588) — 차종 없이 적은 짧은 문의는 기억한 차량과 합쳐 해석 */
  if (!q) { rkAskMoreBubble(); return true; }
  /* v47(#24483) — 출장정비 | 타이어 펑크 | 비상급유 | 잠금해제 | 배터리 같은 현장 출동 요청은
     글자가 짧아도 '더 자세히 적어 주세요'로 보내지 않고 바로 그 출동 안내로 답한다 */
  if (!/요금|비용|얼마|견적|가격|구난|견인|출동|빠짐|빠져|빠진|갇힘|고립|전복|전도|추락|침수|고장|사고|렉카|출장|정비|타이어|펑크|빵구|펑크|잠금|열쇠|급유|주유|연료|기름|배터리|방전|시동|점프|폐차|수리|엔진|오일|브레이크|전조등|라이트|타이어교체/.test(q)) { rkAskMoreBubble(); return true; }
  if (window._rkVehFeeAt && Date.now() - window._rkVehFeeAt < 1500) return false;   /* 연달아 눌러도 한 번만 */
  window._rkVehFeeAt = Date.now();
  window._lastAsk = {text: q, at: Date.now()};
  noteAsk(q);
  var low = q.toLowerCase();
  rkVehLeft = (isBizAsk(low) || !!rkForeignLang(q)) ? 1 : 0;
  rkEnterChat();
  finishAiTyping();
  /* v46(#24284) 입력 패널(전체화면 포함)을 먼저 접어 답변이 가려지지 않게 */
  try { rkPhFullCloseAll(); } catch (e) {}
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
  var sec = sectionFromText(low);
  var feeAsk = /요금|비용|얼마|견적|가격/.test(low);
  /* v46(#24136 · #24164 · #24176) — 차종·톤수 + 긴급구난(빠짐·전복·인양·기울림·물)이면
     '요금'이라는 말이 없어도 바로 그 구간 구난 요금으로 답한다. */
  var rescue = isRescueTalk(low);
  if (rescue && sec) {
    replyRescueFee(sec, riskNotesFor(low), q);
  } else if (feeAsk && sec) {
    /* 차종(톤수)과 상황이 다 들어 있으면 묻지 않고 바로 그 구간 요금으로 안내 */
    replyFee(sec, /사고|구난|크레인|전복|전도|침수|윈치/.test(low), riskNotesFor(low), q);
  } else {
    respond(q);            /* 톤수를 고르거나 더 물어야 하면 평소 대화 흐름으로 */
  }
  /* 새로 만든 말풍선의 차량 정보 칸에도 방금 적은 값을 그대로 채운다 */
  setTimeout(function () {
    var log = document.getElementById('v-log');
    var b = log ? [].slice.call(log.querySelectorAll('.bub.ai')).pop() : null;
    if (!b) return;
    window._rkVehBub = b;                 /* 방금 만든 답변 말풍선 — 음성 듣기가 이 말풍선만 누른다 */
    var c = b.querySelector('.pf-car'), m = b.querySelector('.pf-memo');
    if (c && car) c.value = car;
    if (m && note) m.value = note;
    try { phEcho(b); } catch (e) {}
    try { pfqRefresh(b); } catch (e) {}   /* 새 말풍선의 빠른 선택 칩도 적힌 값에 맞춘다 (v41) */
    /* v46(#24284) 답변 말풍선을 채팅 맨 아래(최신 위치)로 — 패널 뒤로 숨지 않게 */
    try { if (log) log.scrollTop = log.scrollHeight; } catch (e) {}
  }, 0);
  return true;
}
function rkAskFromPanel(scope) {
  var b = null, info = null;
  try { b = scope && scope.closest ? scope.closest('.bub') : null; } catch (e) {}
  try { info = phInfoOf(b); } catch (e) {}
  if (!rkVehFeeReply(info)) setToast('차종이나 현재 상황을 먼저 적어 주세요.');
}
function phPanelFoot(fbody, onClose) {
  var wrap = document.createElement('div');
  wrap.className = 'pf-foot-wrap';
  var foot = document.createElement('div');
  foot.className = 'pf-foot';

  var back = document.createElement('button');
  back.type = 'button';
  back.className = 'pf-back';
  back.textContent = '← 이전';
  back.setAttribute('aria-label', '차량 정보 입력 접기');
  back.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    onClose();
  };

  var clr = document.createElement('button');
  clr.type = 'button';
  clr.className = 'pf-clear';
  clr.textContent = '지우기';
  clr.setAttribute('aria-label', '적은 차량 정보 모두 지우기');
  clr.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    var car = fbody.querySelector('.pf-car'), memo = fbody.querySelector('.pf-memo');
    if (car) car.value = '';
    if (memo) memo.value = '';
    photoMemo.car = '';
    photoMemo.note = '';
    var b = null;
    try { b = fbody.closest ? fbody.closest('.bub') : null; } catch (e) {}
    phEcho(b);
    /* '지우기'도 두 칸을 비우므로 빠른 선택 막대의 선택 표시를 함께 지운다 (v41) */
    try { pfqRefresh(fbody); } catch (e) {}
    setToast('적은 차량 정보를 지웠어요.');
    try { if (car) car.focus(); } catch (e) {}
  };

  var nxt = document.createElement('button');
  nxt.type = 'button';
  nxt.className = 'pf-next';
  nxt.textContent = '다음 →';
  nxt.setAttribute('aria-label', '차량 정보 입력 마치고 공유 | 상황실전송 | 접수 내용 복사로 이동');
  nxt.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    onClose();                 /* 입력값은 이미 입력하는 순간 반영돼 있다 */
    phScrollToActs(fbody);
  };

  foot.appendChild(back);
  foot.appendChild(clr);
  foot.appendChild(nxt);
  wrap.appendChild(foot);
  return wrap;
}
function rkPhFull(form, on) {
  if (!form || !form.classList) return;
  form.classList.toggle('full', !!on);
  try { document.body.classList.toggle('ph-full', !!on); } catch (e) {}
  /* 헤더 버튼은 늘 '누르면 반대' — 확장 중엔 ⤢ 축소, 축소 중엔 ⤢ 확장 (#22059 · #22081) */
  var sh = form.querySelector ? form.querySelector('.pf-shrink') : null;
  if (sh) {
    sh.textContent = on ? '⤢ 축소' : '⤢ 확장';
    sh.setAttribute('aria-label', on ? '원래 말풍선 크기로 축소' : '화면 전체로 확장');
  }
  if (on) {
    try {
      var lg = document.getElementById('v-log');
      if (lg) lg.scrollTop = lg.scrollHeight;
      window.scrollTo(0, 0);
    } catch (e) {}
    /* 화면이 넓어지면 빠른 선택 막대의 › 힌트·선택 칩 위치를 다시 맞는다 (v41) */
    try { pfqRefresh(form); } catch (e) {}
  }
}
function rkPhFullCloseAll() {
  var all = document.querySelectorAll('.bub .ph-form.full');
  for (var i = 0; i < all.length; i++) {
    var f = all[i];
    rkPhFull(f, false);
    var body = f.querySelector('.pf-body');
    if (body) body.hidden = true;
    f.classList.remove('open');
    var t = f.querySelector('.pf-toggle');
    if (t) t.setAttribute('aria-expanded', 'false');
  }
  try { document.body.classList.remove('ph-full'); } catch (e) {}
}
function phAskBtn(fbody, onClose) {
  /* v45(#23981) — 옆에 ' 위치 추가'를 나란히 (문의글 답변보기 |  위치 추가) */
  var row = document.createElement('div');
  row.className = 'pf-ask-row';
  var ask = document.createElement('button');
  ask.type = 'button';
  ask.className = 'pf-ask';
  ask.textContent = '문의글 답변보기';   /* v43 — 사장님 지시(#23465)로 ' 답변 보기'에서 변경 */
  ask.setAttribute('aria-label', '입력한 문의글로 답변 보기 (소리 없이 글로 안내하고, 음성은 답변의 음성 듣기 버튼으로 듣을 수 있어요)');
  ask.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    onClose();
    rkAskFromPanel(fbody);
  };
  row.appendChild(ask);
  var locAdd = document.createElement('button');
  locAdd.type = 'button';
  locAdd.className = 'pf-loc-add';
  locAdd.textContent = ' 위치 추가';
  locAdd.setAttribute('aria-label', '위치 추가 — 지도와 주소를 보고 함께 보낼 위치 고르기');
  locAdd.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    openLocPicker();
  };
  row.appendChild(locAdd);
  /* v47(#24526) — 확인하고 바로 상황실 전송. 값이 비면 그 칸으로 이끌고, 다 채워졌으면
     차량정보 + 현재상황 + 위치(주소·좌표·카카오맵) + 요금 요약을 한 문자로 보낸다. */
  var now = document.createElement('button');
  now.type = 'button';
  now.className = 'pf-send-now';
  now.textContent = ' 확인 · 상황실 전송';
  now.setAttribute('aria-label', '입력한 차량정보·현재상황·위치와 요금 요약을 상황실 010-4949-1079로 문자 전송');
  now.onclick = function (ev) {
    if (ev && ev.preventDefault) ev.preventDefault();
    var b = null;
    try { b = fbody.closest ? fbody.closest('.bub') : null; } catch (e) {}
    var info = null;
    try { info = rkIntakeInfo(b); } catch (e) { info = {car: '', note: ''}; }
    rkIntakeGate(b, info, function () {
      try { onClose(); } catch (e) {}
      rkSendVehicleSmsNow(b, info);
    });
  };
  row.appendChild(now);
  return row;
}
function rkAskMoreBubble() {
  var msg = '차종(또는 톤수)과 현재 상황(견인·구난·이동 거리 등)을 조금 더 자세히 적어 주시면 정확한 요금을 바로 안내해 드릴게요!'
    + '\n예) "5톤 마이티, 고속도로 갓길 정차, 10km 견인"';
  var b = addBub('ai', msg);
  var log = document.getElementById('v-log');
  if (log && b) scrollBubIntoRead(log, b);
  try { var inp = document.getElementById('v-input'); if (inp) inp.focus({preventScroll: true}); } catch (e) {}
  return b;
}
function rkVehAskVoice() {
  function press() {
    var b = window._rkVehBub;
    if (!b || !b.parentNode) return false;
    var sp = b.querySelector('.bub-act.speak');
    if (!sp) return false;
    if (sp.getAttribute('data-on') === '1') return true;   /* 이미 읽는 중 */
    try { sp.click(); } catch (e) {}
    return true;
  }
  setTimeout(function () {
    if (press()) return;
    setTimeout(function () { if (!press()) setTimeout(press, 220); }, 140);
  }, 50);
}
function phEcho(b) {
  var e = (b && b.querySelector) ? b.querySelector('.pf-echo') : null;
  if (!e) return;
  var info = phInfoOf(b);
  var n = ((b && b._photoFiles) ? b._photoFiles : photoFiles).length;
  var parts = [];
  if (n > 0) parts.push('사진 ' + n + '장');   /* 사진 없는 접수(차량 정보만)에는 사진 줄을 만들지 않는다 */
  if (info.car) parts.push(info.car);
  if (info.note) parts.push(info.note);
  if (phLocText()) parts.push('위치');
  e.textContent = (info.car || info.note)
    ? (' 보낼 내용: ' + parts.join(' · '))
    : '선택 입력 — 비워 두고 바로 보내도 됩니다.';
  /* 입력값이 있으면 막대에도 표시 ( 아이콘 없이 깔끔하게) */
  var tgl = (b && b.querySelector) ? b.querySelector('.pf-toggle .pf-tgl-txt') : null;
  if (tgl) {
    /* v43(#23574) — 사장님 지정 문구 한 가지로 고정 (입력 여부는 아래 보낼 내용 줄이 보여 준다) */
    tgl.textContent = '차량정보입력 | 현장출동접수 | 추가질문 | 문의작성';
  }
}
function phLocAll() {
  var t = phLocText();
  var els = document.querySelectorAll('.ph-form .pf-loc');
  for (var i = 0; i < els.length; i++) {
    if (t) {
      els[i].textContent = ' 위치: ' + t + ' — 함께 전송 (누르면 바꾸기)';
      els[i].setAttribute('data-on', '1');
    } else {
      els[i].textContent = ' 위치: 미확인 — 눌러서 함께 보내기';
      els[i].setAttribute('data-on', '0');
    }
  }
  var adds = document.querySelectorAll('.ph-form .pf-loc-add');
  for (var k = 0; k < adds.length; k++) adds[k].setAttribute('data-on', t ? '1' : '0');
  var bubs = document.querySelectorAll('#v-log .bub');
  for (var j = 0; j < bubs.length; j++) if (bubs[j]._photoFiles) phEcho(bubs[j]);
}
var locTmp = null;
var locSearchSeq = 0;
function locApplyBtn(on) {
  var a = document.getElementById('loc-apply');
  if (!a) return;
  a.setAttribute('data-off', on ? '0' : '1');
  a.textContent = on ? ' 이 위치 함께 보내기' : ' 위치를 먼저 확인해 주세요';
}
function locMapUrl(lat, lng) {
  return 'https://maps.google.com/maps?q=' + lat + ',' + lng + '&z=16&hl=ko&output=embed';
}
function locShortAddr(t) {
  var v = String(t || '').replace(/^대한민국\s*/, '').replace(/\s+/g, ' ').trim();
  return v.length > 44 ? v.slice(0, 43) + '…' : v;
}
function locKoreanAddr(t) {
  var parts = String(t || '').split(',').map(function (x) { return x.trim(); }).filter(function (x) { return !!x; });
  if (parts.length && /^(대한민국|south korea|korea|republic of korea)$/i.test(parts[parts.length - 1])) parts.pop();
  if (parts.length > 4) parts = parts.slice(0, 4);
  parts.reverse();
  var v = parts.join(' ').replace(/\s+/g, ' ').trim();
  return locShortAddr(v || t);
}
function locFill() {
  var addr = document.getElementById('loc-addr');
  var coord = document.getElementById('lp-coord');
  swapLocLinks();
  var t = locTmp;
  if (!t || !t.lat || !t.lng) {
    if (addr) addr.textContent = '위치를 확인하는 중…';
    if (coord) coord.textContent = '';
    locShowMap('', '');
    locApplyBtn(false);
    return;
  }
  var name = locShortAddr(t.addr || t.place || '내 위치');
  if (addr) addr.textContent = name;
  if (coord) {
    coord.textContent = '위도 ' + t.lat + ' | 경도 ' + t.lng
      + (t.src === 'search' ? ' | 직접 고른 위치' : ' | 내 위치(GPS)');
  }
  locShowMap(t.lat, t.lng);
  locApplyBtn(true);
}
function locShowMap(lat, lng) {
  var wrap = document.getElementById('lp-map');
  var fr = document.getElementById('loc-map-frame');
  var pin = document.getElementById('loc-pin');
  if (!wrap) return;
  if (!lat || !lng) { wrap.hidden = true; if (fr) fr.removeAttribute('src'); return; }
  wrap.hidden = false;
  var framed = mapFramed();          /* 앱 안(미니앱)에서는 바깥 지도가 막힌다 */
  if (fr) {
    if (framed) { fr.hidden = true; fr.removeAttribute('src'); }
    else { fr.hidden = false; fr.src = locMapUrl(lat, lng); }
  }
  if (pin) {
    pin.hidden = !framed;
    var tx = document.getElementById('loc-pin-tx');
    var sb = document.getElementById('loc-pin-sub');
    if (tx) tx.textContent = (locTmp && locShortAddr(locTmp.addr || locTmp.place)) || '선택한 위치';
    if (sb) sb.textContent = '위도 ' + lat + ' | 경도 ' + lng + '\n아래 지도 앱 버튼으로 실제 지도를 확인하세요';
  }
}
function swapLocLinks() {
  var k = document.getElementById('loc-kakao');
  var n = document.getElementById('loc-naver');
  var g = document.getElementById('loc-google');
  if (!k || !n || !g) return;
  var t = locTmp;
  if (!t || !t.lat || !t.lng) {
    k.href = 'https://map.kakao.com';
    n.href = 'https://map.naver.com';
    g.href = 'https://maps.google.com';
    return;
  }
  var label = encodeURIComponent(locShortAddr(t.place || t.addr || '내 위치'));
  k.href = 'https://map.kakao.com/link/map/' + label + ',' + t.lat + ',' + t.lng;
  n.href = 'https://map.naver.com/?lng=' + t.lng + '&lat=' + t.lat + '&title=' + label;
  g.href = 'https://maps.google.com/?q=' + t.lat + ',' + t.lng;
}
function openLocPicker() {
  var box = document.getElementById('loc-sheet');
  if (!box) return;
  locTmp = rkLocSel ? {lat: String(rkLocSel.lat), lng: String(rkLocSel.lng),
                       place: rkLocSel.place || '', addr: rkLocSel.addr || '', src: 'search'} : null;
  var q = document.getElementById('loc-q');
  if (q) q.value = '';
  locResults('');
  box.hidden = false;
  try { document.body.classList.add('loc-open'); } catch (e) {}
  locFill();
  try { if (rkView !== 'loc') rkPush('loc'); } catch (e) {}
  /* 아직 위치를 모르면 창을 연 김에 한 번 확인한다(허용 창은 이 탭 안에서 뜨다) */
  if (!locTmp) locGps(false);
}
function closeLocPicker(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var box = document.getElementById('loc-sheet');
  if (!box || box.hidden) return false;
  box.hidden = true;
  try { document.body.classList.remove('loc-open'); } catch (e) {}
  var fr = document.getElementById('loc-map-frame');
  if (fr) fr.removeAttribute('src');
  if (rkView === 'loc') rkBack();
  return false;
}
function locGps(force) {
  var addr = document.getElementById('loc-addr');
  if (!force && locTmp && locTmp.lat) { locFill(); return; }
  if (!navigator.geolocation) {
    if (addr) addr.textContent = '이 기기에서는 위치를 확인할 수 없어요. 아래에 주소를 검색해 주세요.';
    setToast('위치 기능이 없어요. 아래에 출발지 주소를 검색해 주세요.');
    return;
  }
  if (addr) addr.textContent = '현재 위치를 확인하는 중…';
  locApplyBtn(false);
  navigator.geolocation.getCurrentPosition(function (pos) {
    var la = pos.coords.latitude.toFixed(6), lo = pos.coords.longitude.toFixed(6);
    lastLat = la; lastLng = lo; lastAcc = Math.round(pos.coords.accuracy || 0);
    locTmp = {lat: la, lng: lo, place: '', addr: '', src: 'gps'};
    locFill();
    phLocAll();
    try {
      nearbyReverse(la, lo, 4500, function (j) {
        var nm = String(nearbyPlaceName(j) || '').replace(/\s+/g, ' ').trim();
        if (!nm) return;
        try { wmGeo.place = nm; wmGeo.lat = la; wmGeo.lng = lo; wmGeo.t = Date.now(); } catch (e) {}
        if (locTmp && String(locTmp.lat) === la) { locTmp.place = nm; locFill(); }
        phLocAll();
      });
    } catch (e) {}
  }, function () {
    if (addr && !(locTmp && locTmp.lat)) addr.textContent = '위치를 확인하지 못했어요. 아래에 출발지 주소를 검색해 주세요.';
    setToast('위치 권한을 허용하시거나, 아래에 출발지 주소를 검색해 주세요.');
  }, {enableHighAccuracy: true, timeout: 9000, maximumAge: 30000});
}
function locResults(html) {
  var box = document.getElementById('loc-results');
  if (!box) return;
  if (!html) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = html;
}
function locSearch() {
  var inp = document.getElementById('loc-q');
  var q = String(inp && inp.value || '').replace(/\s+/g, ' ').trim();
  if (q.length < 2) {
    setToast('주소나 장소 이름을 두 글자 이상 적어 주세요.');
    try { if (inp) inp.focus(); } catch (e) {}
    return;
  }
  locResults('<div class="loc-res-empty">주소를 찾는 중…</div>');
  var seq = ++locSearchSeq;
  /* 미니앱은 백엔드가 대신 찾는다 — 백엔드도 좌표 칸을 받으므로 지금 아는 좌표를 함께 보낸다 */
  var base = phLocCoords() || {lat: '37.5665', lng: '126.9780'};
  nearbyJson('geocode', {q: q, lat: base.lat, lng: base.lng}, 7000, function (j) {
    if (seq !== locSearchSeq) return;
    var rows = (j && (j.results || j.elements)) || (Array.isArray(j) ? j : []);
    var out = [], seen = {};
    for (var i = 0; i < rows.length && out.length < 6; i++) {
      var e = rows[i] || {};
      var la = parseFloat(e.lat), lo = parseFloat(e.lon);
      if (!isFinite(la) || !isFinite(lo)) continue;
      var nm = String(e.display_name || e.name || q).replace(/\s+/g, ' ').trim();
      if (!nm || seen[nm]) continue;
      seen[nm] = 1;
      out.push({lat: la.toFixed(6), lng: lo.toFixed(6), addr: locKoreanAddr(nm)});
    }
    if (!out.length) {
      locResults('<div class="loc-res-empty">‘' + q.replace(/[<>]/g, '') + '’ 주소를 찾지 못했어요. 도로명 | 동 이름으로 다시 검색해 주세요.</div>');
      return;
    }
    var html = '';
    for (var k = 0; k < out.length; k++) {
      html += '<button type="button" class="loc-res" data-i="' + k + '" onclick="locPickResult(' + k + ')"> '
        + locShortAddr(out[k].addr).replace(/[<>]/g, '') + '</button>';
    }
    locResults(html);
    window._locResults = out;
  });
}
function locPickResult(i) {
  var out = window._locResults || [];
  var e = out[i];
  if (!e) return;
  locTmp = {lat: e.lat, lng: e.lng, addr: e.addr, place: e.addr, src: 'search'};
  var btns = document.querySelectorAll('#loc-results .loc-res');
  for (var k = 0; k < btns.length; k++) btns[k].classList.toggle('on', k === i);
  locFill();
  try { var body = document.querySelector('.loc-body'); if (body) body.scrollTop = 0; } catch (e2) {}
}
function locApply() {
  if (!locTmp || !locTmp.lat || !locTmp.lng) {
    setToast('먼저 내 위치를 확인하거나, 아래에서 출발지 주소를 골라 주세요.');
    return;
  }
  if (locTmp.src === 'gps') {
    rkLocSel = null;                    /* 지금 받은 내 위치 그대로 */
  } else {
    rkLocSel = {lat: String(locTmp.lat), lng: String(locTmp.lng),
                place: locTmp.place || '', addr: locTmp.addr || '', t: Date.now()};
  }
  phLocAll();
  try { phEcho(null); } catch (e) {}
  var log = document.getElementById('v-log');
  if (log) {
    var bs = log.querySelectorAll('.bub');
    for (var i = 0; i < bs.length; i++) { try { phEcho(bs[i]); } catch (e) {} }
  }
  closeLocPicker();
  setToast(rkLocSel
    ? (' ' + locShortAddr(rkLocSel.addr || rkLocSel.place) + ' — 접수에 함께 보냅니다.')
    : ' 내 위치를 접수에 함께 보냅니다.');
  if (window.__rkStat) { try { window.__rkStat('loc_pick', '위치'); } catch (e) {} }
}
function showPhotoBubble(list, stamped, partFail) {
  document.body.classList.add('chatting');
  var b = addBub('ai', '');
  if (!b) return;
  b.classList.add('ph-bub');         /* 가 맨 위 그림 옆에 있어 오른쪽 여백을 줄인다 */
  b._photoFiles = list.slice();       /* 이 말풍선의 사진 — 나중에 새 사진을 담아도 섞이지 않게 */
  try { rkMediaRemember({ kind: 'photo', file: list[0], name: (list[0] && list[0].name) || '', bub: b }); } catch (e0) {}
  var strip = document.createElement('div');
  strip.className = 'ph-strip';
  for (var i = 0; i < list.length; i++) {
    var img = document.createElement('img');
    img.alt = '현장 사진 ' + (i + 1);
    try { img.src = URL.createObjectURL(list[i]); } catch (e) {}
    strip.appendChild(img);
  }
  var note = document.createElement('div');
  note.className = 'ph-note';
  note.textContent = '현장 사진 ' + list.length + '장 준비 완료!'
    + (stamped ? '\n 촬영 시각·위치·렉카연대 번호를 사진에 새겼어요.' + (partFail ? ' (일부 사진은 원본 그대로)' : '') : '')
    + '\n차종·현장 상황을 적으면 사진과 함께 전송돼요.';

  /* 차량 정보 입력 막대 — 누르면 그 아래에 입력 칸이 열리고 닫힌다 (선택 입력) */
  var form = document.createElement('div');
  form.className = 'ph-form';
  var tgl = document.createElement('button');
  tgl.type = 'button';
  tgl.className = 'pf-toggle';
  tgl.setAttribute('aria-expanded', 'false');
  tgl.innerHTML = '<span class="pf-tgl-txt">차량정보입력 | 현장출동접수 | 추가질문 | 문의작성</span><span class="pf-caret" aria-hidden="true">▾</span>';
  var fbody = document.createElement('div');
  fbody.className = 'pf-body';
  fbody.hidden = true;
  var closePanel = function () {
    rkPhFull(form, false);          /* 전체 화면이었으면 원래 크기로 */
    fbody.hidden = true;
    tgl.setAttribute('aria-expanded', 'false');
    form.classList.remove('open');
    var lg = document.getElementById('v-log');
    if (lg) setTimeout(function () { scrollBubIntoRead(lg, b); }, 60);
  };
  fbody.appendChild(phPanelHead(fbody, closePanel));
  /* v49(#25065) — 차량 정보 입력 패널도 음성으로 전체 작성 + 추가 사항 확인 배너 */
  fbody.appendChild(phVoiceBlock(fbody));
  /* v43 — 사진 말풍선도 같은 순서(막대바 → 문의글 작성하기 → 현재상황 입력 → 문의글 답변보기) */
  var carRow = phField('문의글 작성하기', 'pf-car', '예) 5톤견인 | 20키로견인', false);
  fbody.appendChild(phQuickBar(fbody, {car: carRow.querySelector('.pf-car')}));
  fbody.appendChild(carRow);
  fbody.appendChild(phField('현재상황 입력', 'pf-memo', '예) 갓길 정차, 시동 불량, 바퀴 빠짐 등', true));
  fbody.appendChild(phAskBtn(fbody, closePanel));
  var loc = document.createElement('button');
  loc.type = 'button';
  loc.className = 'pf-loc';
  loc.setAttribute('aria-label', '위치 추가 — 함께 보낼 위치 고르기');
  loc.onclick = function () {
    openLocPicker();
  };
  fbody.appendChild(loc);
  var echo = document.createElement('div');
  echo.className = 'pf-echo';
  fbody.appendChild(echo);
  var tip = document.createElement('div');
  tip.className = 'pf-tip';
  tip.textContent = ' 상황실전송은 문자 창에서 + 로 사진을 첨부해 주세요.';
  fbody.appendChild(tip);
  fbody.appendChild(phPanelFoot(fbody, closePanel));
  tgl.onclick = function () {
    if (fbody.hidden) {                     /* 처음 열 때는 늘 전체 화면 확장 (#22081) */
      fbody.hidden = false;
      tgl.setAttribute('aria-expanded', 'true');
      form.classList.add('open');
      rkPhFull(form, true);
      try { fbody.querySelector('.pf-car').focus({preventScroll: true}); } catch (e) {}
      phScrollPanel(fbody);
      try { rkPrefillVehPanel(fbody); } catch (e) {}
    } else {
      rkPhFull(form, !form.classList.contains('full'));   /* 축소 ↔ 확장 */
    }
  };
  fbody.addEventListener('input', function (ev) {
    var t = ev && ev.target;
    if (t && t.className === 'pf-car') photoMemo.car = phClean(t.value, 60);
    else if (t && t.className === 'pf-memo') photoMemo.note = phClean(t.value, 160);
    if (t && (t.className === 'pf-car' || t.className === 'pf-memo')) rkVehPanelAt = Date.now();   /* v43 — 패널이 가장 최근 (#23588) */
    phEcho(b);
  });
  form.appendChild(tgl);
  form.appendChild(fbody);
  /* v44(#23690) — 말풍선 안 ' 추가질문' 알약 버튼은 걷어냈다(아래 고정 입력창으로 바로 쓰면 된다) */

  /* ② 상황실전송 → ③ 공유 | 접수 내용 복사(반반) → ④ 010-8753-4982 전문상담 — 모두 100% 폭 */
  var row = document.createElement('div');
  row.className = 'bub-acts ph-acts vh-acts';
  var snd = document.createElement('button');
  snd.type = 'button';
  snd.className = 'bub-act sms vh-sms';
  snd.textContent = ' 상황실전송';
  snd.onclick = function () { sendPhotosSms(b); };
  row.appendChild(snd);
  var pair = document.createElement('div');
  pair.className = 'vh-trio';
  var sh = document.createElement('button');
  sh.type = 'button';
  sh.className = 'bub-act share';
  sh.textContent = ' 공유';
  sh.onclick = function () { sharePhotos(b); };
  pair.appendChild(sh);
  var cp = document.createElement('button');
  cp.type = 'button';
  cp.className = 'bub-act copy-intake';
  cp.textContent = ' 내용 복사';
  cp.onclick = function () {
    copyText(photoSmsBody((b._photoFiles || photoFiles).length, rkIntakeInfo(b)), function (ok) {
      setToast(ok ? '접수 내용을 복사했어요. 문자 | 카톡에 붙여 넣고 사진을 첨부해 주세요.' : '길게 눌러 복사해 주세요.');
    });
  };
  pair.appendChild(cp);
  row.appendChild(pair);
  vhConsultAction(row);          /* ④ 맨 아래 010-8753-4982 전문상담 (100% 막대) */
  b.appendChild(strip);
  b.appendChild(note);
  b.appendChild(form);
  b.appendChild(row);
  phLocAll();
  phEcho(b);
  phGeoQuiet(function () { phLocAll(); });   /* 이미 위치를 허용한 고객이면 조용히 위치를 채운다 */
  addListenAction(b, note.textContent);   /* 사진 안내도 원하면 음성으로 */
  var log = document.getElementById('v-log');
  if (log) scrollBubIntoRead(log, b);
  say('현장 사진 ' + list.length + '장 준비 완료! 차종과 현재 상황을 적으면 사진과 함께 보낼 수 있어요.');
  return b;
}
function sendPhotosSms(b) {
  var info = rkIntakeInfo(b);
  var files0 = (b && b._photoFiles && b._photoFiles.length) ? b._photoFiles : photoFiles;
  if (!files0.length) return;
  if (!rkIntakeGate(b, info, function () { rkSendPhotosSmsNow(b, info); })) return;
  return;
}
function rkSendPhotosSmsNow(b, info) {
  var files = (b && b._photoFiles && b._photoFiles.length) ? b._photoFiles : photoFiles;
  var n = files.length;
  if (!n) return;
  var text = photoSmsBody(n, info);
  try {
    var a = document.createElement('a');
    a.href = 'sms:01049491079?body=' + encodeURIComponent(text);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (e) {}
  setToast('문자 창이 열리면 + 를 눌러 현장 사진 ' + n + '장을 첨부해 주세요.');
}
function sharePhotos(b) {
  var files = ((b && b._photoFiles && b._photoFiles.length) ? b._photoFiles : photoFiles).slice();
  if (!files.length) return;
  var text = photoSmsBody(files.length, rkIntakeInfo(b));
  if (window.navigator && navigator.share) {
    var data = {files: files, text: text, title: '렉카연대 현장 사진 접수'};
    try {
      if (!navigator.canShare || navigator.canShare(data)) {
        navigator.share(data).then(function () {
          setToast('공유 창으로 사진과 접수 내용을 넘겼어요.');
        }).catch(function () { photoFallback(text); });
        return;
      }
    } catch (e) {}
  }
  photoFallback(text);
}
function photoFallback(text) {
  copyText(text, function (ok) {
    setToast(ok ? '접수 내용을 복사했어요. 문자 창에서 + 를 눌러 사진을 첨부해 주세요.' : '문자 창에서 + 를 눌러 사진을 첨부해 주세요.');
  });
  try {
    var a = document.createElement('a');
    a.href = 'sms:01049491079?body=' + encodeURIComponent(text);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (e) {}
}
var rkAskAt = 0;
var rkClickBlockUntil = 0;
function submitVoiceForm(ev) {
  if (ev) ev.preventDefault();
  var inp = document.getElementById('v-input');
  var _ta0 = document.getElementById('v-compose-ta');
  var t = (inp && inp.value) ? inp.value : (_ta0 ? _ta0.value : '');   /* 자막을 지우기 전에 보낼 문장을 먼저 읽는다 */
  /* v44(#23812) — 빈 글에 보내기를 누르면 보내지 않고 커서만 글쓰기 칸으로 돌린다 */
  if (!String(t || '').trim()) {
    try { if (document.body.classList.contains('cc-on')) rkCcFocus(); } catch (e) {}
    return false;
  }
  /* v536(#65808) — 실시간 대화 중 입력칸에 보이는 글은 레키 답변 자막이다. 그대로 보내면
     레키 말이 고객 질문으로 되돌아가므로 보내지 않고 자막만 지운다. */
  if (window._rkSubOwned && /^(?:\[ai\]\s*|\[me\]\s*|\[mic\])/.test(String(t || '').replace(/^\s+/, ''))) {
    try { rkRtSubClear(); } catch (eCap) {}
    try { setLiveCaption('', false); } catch (eCap2) {}
    return false;
  }
  var now = Date.now();
  if (now - rkAskAt < 250) return false;   /* 0.25초 안의 중복 보내기만 버린다 — 바로 다음 질문은 즉시 받는다 */
  rkAskAt = now;
  rkClickBlockUntil = now + 450;
  /* 듣는 중에 보내기를 누르면 인식을 먼저 닫는다 — 같은 말이 두 번 질문되지 않게 */
  if (listening || recog) stopListening();
  setLiveCaption('', false);
  if (inp) inp.value = '';
  /* v532 — 보낸 뒤 입력칸이 비었는데도 has-text 가 남아 입력창 아래 외국어 줄( · Auto Translate)이 숨는 문제 방지 */
  try { var _ab532 = document.getElementById('ask-box'); if (_ab532) _ab532.classList.remove('has-text'); } catch (eAb532) {}
  /* v43(#23553) — ' 추가질문'으로 띄운 안내 문구는 보낸 뒤 원래대로 되돌린다 */
  try {
    if (inp && inp.getAttribute('placeholder') === RK_FOLLOW_PH) inp.setAttribute('placeholder', ' ');
  } catch (e) {}
  try { window.speechSynthesis.cancel(); } catch (e) {}
  handleUser(t, false);
  return false;
}
document.addEventListener('click', function (ev) {
  if (!rkClickBlockUntil || Date.now() > rkClickBlockUntil) return;
  var el = ev.target;
  var hit = (el && el.closest) ? el.closest('.bottom a, .bottom button, .calc-cta, #c-out button') : null;
  if (!hit) return;
  ev.preventDefault();
  ev.stopPropagation();
}, true);
var rkKbMaxH = 0, rkKbChk = null;
function rkKbViewH() {
  return window.visualViewport ? window.visualViewport.height : window.innerHeight;
}
function rkKbVar() {
  var h = rkKbViewH();
  if (h > 0) {
    try { document.documentElement.style.setProperty('--vvh', Math.round(h) + 'px'); } catch (e) {}
  }
  return h;
}
function rkKbSet(on) {
  try { document.body.classList.toggle('kb-open', !!on); } catch (e) {}
}
function rkKbCheck() {
  var h = rkKbVar();
  if (!rkKbMaxH || h > rkKbMaxH) rkKbMaxH = h;
  var focused = document.activeElement;
  var field = !!(focused && (focused.id === 'v-input' || focused.tagName === 'INPUT' ||
                             focused.tagName === 'TEXTAREA' || focused.tagName === 'SELECT'));
  /* 키보드가 떠서 보이는 높이가 100px 이상 줄었거나, 입력 칸에 커서가 있고 높이가 줄었으면 */
  var open = (h < rkKbMaxH - 100) || (field && h < rkKbMaxH - 60);
  rkKbSet(open);
}
function rkKbArm(delay) {
  clearTimeout(rkKbChk);
  rkKbChk = setTimeout(rkKbCheck, delay || 320);
}
(function rkKbInit() {
  rkKbMaxH = rkKbVar();
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function () { rkKbVar(); rkKbCheck(); });
  }
  window.addEventListener('resize', function () { rkKbArm(120); });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () { rkKbMaxH = rkKbVar(); rkKbSet(false); }, 260);
  });
  var inp = document.getElementById('v-input');
  if (inp) {
    inp.addEventListener('focus', function () {
      /* visualViewport 축소를 기다리지 않고 포커스 즉시 키보드 상태로 — 밀려 올라가기 전에 잡는다 */
      rkKbVar();
      rkKbSet(true);
      rkKbArm(320);
      setTimeout(function () {
        if (document.activeElement !== inp) return;
        rkKbVar();
        /* 카드가 남는 높이 안에 이미 들어가 있으면 scrollIntoView를 부르지 않는다(화면이 위로 밀리는 원인) */
        try {
          var pr = inp.getBoundingClientRect();
          var vh = rkKbViewH();
          if (pr.bottom > vh || pr.top < 0) inp.scrollIntoView({block: 'nearest'});
        } catch (e) { try { inp.scrollIntoView(); } catch (e2) {} }
      }, 340);
    });
    /* 포커스가 빠져나간 뒤(blur | focusout) 180ms — 입력창 밖이고 보이는 높이도 돌아왔을 때만 해제 */
    inp.addEventListener('blur', function () {
      setTimeout(function () {
        rkKbVar();
        var ae = document.activeElement;
        var outside = !ae || ae === document.body || ae === document.documentElement;
        if (!outside) { rkKbCheck(); return; }
        if (rkKbViewH() < rkKbMaxH - 60) { rkKbArm(240); return; }   /* 아직 키보드가 내려가는 중 */
        rkKbMaxH = rkKbViewH();
        rkKbSet(false);
      }, 180);
    });
  }
  rkKbCheck();
})();
var rkCcLock = false;
var rkCcArmed = true;
(function () {
  var vv = window.visualViewport;
  if (!vv) return;
  vv.addEventListener('resize', function () {
    if (!document.body.classList.contains('cc-on')) return;
    var sh = window.innerHeight || screen.height || 800;
    if (vv.height < sh * 0.78) {
      window._rkCcKbOpen = 1;
    } else if (window._rkCcKbOpen && vv.height >= sh * 0.86) {
      window._rkCcKbOpen = 0;
      var ta = rkCcTa(), bar = rkCcBar();
      if ((!ta || !ta.value.trim()) && (!bar || !bar.value.trim())) {
        try { rkCcClose(); } catch (e) {}
      }
    }
  });
})();
function rkCcClose() {
  var ta = rkCcTa(), bar = rkCcBar();
  if (ta) { ta.value = ''; try { ta.blur(); } catch (e) {} }
  if (bar) { bar.value = ''; try { bar.blur(); } catch (e) {} }
  document.body.classList.remove('typing', 'cc-on');
  try { rkCcPaint(); } catch (e) {}
}
function rkCcCard() { return document.getElementById('v-compose-card'); }
function rkCcTa() { return document.getElementById('v-compose-ta'); }
function rkCcBar() { return document.getElementById('v-input'); }
function rkCcWant() {
  var b = document.body;
  return b.classList.contains('typing') && !b.classList.contains('chatting') &&
         !b.classList.contains('details-open');
}
function rkCcPaint() {
  var ta = rkCcTa(), card = rkCcCard();
  if (!ta || !card) return;
  var empty = !ta.value;
  if (ta.classList.contains('is-empty') !== empty) ta.classList.toggle('is-empty', empty);
  if (card.classList.contains('cc-empty') !== empty) card.classList.toggle('cc-empty', empty);
}
function rkCcUpdate() {
  var card = rkCcCard();
  if (!card) return;
  var on = rkCcWant();
  var was = document.body.classList.contains('cc-on');
  if (on !== was) {
    document.body.classList.toggle('cc-on', on);
    if (on) {
      window._rkCcKbOpen = 0;
      try { if (!history.state || !history.state.rkCc) history.pushState({rkCc: 1}, ''); } catch (eH) {}
    }
  }
  if (!on) {
    /* 화면을 떠날 때 — 보낸 뒤(아래 입력창이 비었을 때) 카드에 남은 글도 함께 비운다 */
    var ta0 = rkCcTa(), bar0 = rkCcBar();
    if (ta0 && bar0 && !String(bar0.value || '') && ta0.value) { ta0.value = ''; rkCcPaint(); }
    rkCcArmed = true;   /* 다음 들어올 때 다시 커서를 올린다 */
    return;
  }
  var ta = rkCcTa(), bar = rkCcBar();
  /* 카드가 새로 열리면 아래 입력창의 글을 카드로 가져온다(양방향 동기화의 시작점) */
  if (ta && bar && !was && ta.value !== bar.value) { ta.value = bar.value; }
  rkCcPaint();
  rkCcSize();
}
function rkCcSize() {
  var comp = document.getElementById('v-compose'), card = rkCcCard();
  if (!comp || !card || !document.body.classList.contains('cc-on')) return;
  var cs = getComputedStyle(comp);
  var w = comp.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  var h = comp.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
  if (!(w > 0) || !(h > 0)) return;
  card.style.width = Math.floor(w) + 'px';
  card.style.height = Math.max(110, Math.floor(h)) + 'px';
}
function rkCcFocus() {
  var ta = rkCcTa();
  if (!ta) return;
  try { ta.focus({preventScroll: true}); } catch (e) { try { ta.focus(); } catch (e2) { return; } }
  try { var n = ta.value.length; ta.setSelectionRange(n, n); } catch (e) {}
  rkCcPaint();
}
function rkCcFromTa() {
  var ta = rkCcTa(), bar = rkCcBar();
  if (!ta || !bar) return;
  rkCcLock = true;
  if (bar.value !== ta.value) bar.value = ta.value;   /* 카드에 쓴 글이 아래 입력창에도 그대로 */
  try {
    bar.scrollLeft = bar.scrollWidth;
    requestAnimationFrame(function () { try { bar.scrollLeft = bar.scrollWidth; } catch (e0) {} });
  } catch (eSc) {}
  rkCcLock = false;
  rkCcPaint();
}
function rkCcFromBar() {
  var ta = rkCcTa(), bar = rkCcBar();
  if (!ta || !bar) return;
  if (rkCcLock) return;
  if (ta.value !== bar.value) {
    rkCcLock = true;
    ta.value = bar.value;                             /* 아래 입력창에 쓴 글이 카드에도 그대로 */
    rkCcLock = false;
  }
  rkCcPaint();
}
function rkCcSend(ev) {
  if (ev && ev.preventDefault) ev.preventDefault();
  var ta = rkCcTa(), bar = rkCcBar();
  if (ta && bar) bar.value = ta.value;
  if (!bar) return false;
  if (!String(bar.value || '').trim()) { rkCcFocus(); return false; }   /* 빈 글은 보내지 않는다 */
  /* 보내기 전에 커서를 아래 입력창으로 넘겨 — 카드가 사라져도 키보드가 내려가지 않는다 */
  try { bar.focus({preventScroll: true}); } catch (e) { try { bar.focus(); } catch (e2) {} }
  submitVoiceForm(null);            /* 아래 입력창 보내기와 같은 함수 */
  if (ta) { ta.value = ''; }
  rkCcPaint();
  return false;
}
function rkTypeFocus() {
  window._rkSubOwned = false;   /* v536 — 고객이 직접 쓰기 시작하면 자막 지우기 대상에서 뺀다 */
  document.body.classList.add('typing');
  rkCcUpdate();
  if (rkCcWant() && rkCcArmed) {
    var a = document.activeElement;
    if (a && a.id === 'v-input') { rkCcArmed = false; rkCcFocus(); }
  }
}
function rkTypeBlur() {
  setTimeout(function () {
    var a = document.activeElement;
    if (a && (a.id === 'v-input' || a.id === 'v-compose-ta')) return;   /* 카드 ↔ 입력칸 이동은 그대로 */
    /* 카드 안  | 보내기, 입력창 안  같은 버튼으로 옮겨 간 것도 글쓰기 화면 그대로 */
    try {
      if (a && a.closest && (a.closest('#v-compose') || a.closest('form.ask'))) return;
    } catch (e) {}
    document.body.classList.remove('typing');
    rkCcUpdate();
  }, 150);
}
(function rkCcInit() {
  var ta = rkCcTa(), bar = rkCcBar();
  if (!ta) return;
  ta.addEventListener('input', rkCcFromTa);
  ta.addEventListener('compositionend', rkCcFromTa);
  ta.addEventListener('focus', function () {
    document.body.classList.add('typing');
    rkCcUpdate();
  });
  ta.addEventListener('blur', rkTypeBlur);
  ta.addEventListener('keydown', function (e) {
    /* 키보드의 보내기(Enter) — 한글 조합 중 Enter는 조합 확정이므로 건드리지 않는다 */
    if (e.key !== 'Enter' && e.keyCode !== 13) return;
    if (e.shiftKey) return;
    e.preventDefault();
    setTimeout(function () { rkCcSend(e); }, 10);
  });
  if (bar) bar.addEventListener('input', rkCcFromBar);
  /* 대화가 시작되거나(chatting) 상세 안내가 열리는 등 화면 상태가 바뀌면 카드를 접는다 */
  try {
    new MutationObserver(function () { rkCcUpdate(); })
      .observe(document.body, {attributes: true, attributeFilter: ['class']});
  } catch (e) {}
  /* 키보드가 올라오거나 내려가 남는 높이가 바뀔 때마다 카드를 다시 정사각으로 맞춘다 */
  try {
    var comp = document.getElementById('v-compose');
    if (window.ResizeObserver && comp) {
      new ResizeObserver(function () { rkCcSize(); }).observe(comp);
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { rkCcSize(); });
    }
    window.addEventListener('resize', function () { rkCcSize(); });
  } catch (e) {}
  try {
    /* 폰이 화면을 복원하며 입력칸에 커서를 넣어 두는 경우에도 글쓰기 화면으로 맞춘다 */
    if (document.activeElement === bar) rkTypeFocus();
  } catch (e) {}
  rkCcUpdate();
})();
function krw(n) {
  var man = Math.floor(n / 10000), rest = n % 10000;
  if (!man) return n.toLocaleString('ko-KR') + '원';
  return man + '만' + (rest ? ' ' + rest.toLocaleString('ko-KR') : '') + '원';
}
function hbFee(sec) { return (window.HB_FEE && HB_FEE[sec - 1]) || 0; }
var TON_DIGIT = {영: 0, 공: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 칠: 7, 팔: 8, 구: 9};
function koNum(s) {
  var t = String(s || ''), v = 0, cur = 0, has = false, i, c;
  for (i = 0; i < t.length; i++) {
    c = t.charAt(i);
    if (c === '십') { v += (cur || 1) * 10; cur = 0; has = true; }
    else if (c === '백') { v += (cur || 1) * 100; cur = 0; has = true; }
    else if (typeof TON_DIGIT[c] === 'number') { cur = cur * 10 + TON_DIGIT[c]; has = true; }
    else return null;
  }
  return has ? v + cur : null;
}
function tonNormalize(text) {
  var s = String(text || '').toLowerCase();
  s = s.replace(/(\d)\s*,\s*(\d)(?=\s*(?:톤|ton|t(?![a-z])))/g, '$1.$2');   /* '3,5톤' */
  s = s.replace(/,/g, '');                                                  /* '1,000' 자리 구분 */
  /* 한글 수사 + 점/쩜: '삼점 오 톤' → '3.5 톤', '십일 점 오 톤' → '11.5 톤' */
  s = s.replace(/([영공일이삼사오육칠팔구십백]{1,6})\s*[점쩜]\s*([영공일이삼사오육칠팔구십]{1,3})/g,
    function (all, a, b) {
      var x = koNum(a), y = koNum(b);
      if (x === null || y === null || !x || x > 100) return all;
      return x + '.' + y;
    });
  /* 숫자 + 점/쩜: '3점 5톤' → '3.5톤' ('3.5 톤'은 그대로) */
  s = s.replace(/(\d{1,2})\s*[점쩜]\s*(\d{1,2})(?=\s*(?:톤|ton|t(?![a-z])))/g, '$1.$2');
  /* '2톤 반' | '2톤반' | '두 톤 반' = 2.5톤 — 반 톤을 더한 말 (2구간) */
  s = s.replace(/(?<![\d.])(\d{1,2})\s*(?:톤|ton|t(?![a-z]))\s*반/g, function (all, n) {
    return (parseInt(n, 10) + 0.5) + '톤';
  });
  s = s.replace(/([영공일이삼사오육칠팔구십]|한|두|세|네)\s*(?:톤|ton)\s*반/g, function (all, n) {
    var x = ({한: 1, 두: 2, 세: 3, 네: 4})[n];
    if (typeof x !== 'number') x = koNum(n);
    if (x === null || x === undefined || !(x > 0) || x > 100) return all;
    return (x + 0.5) + '톤';
  });
  return s;
}
function maskLoadTon(s) {
  var t = String(s || '');
  /* 적재 무게는 한 번만 가린다 — '14톤 짐 3톤'에서 차량 톤(14톤)까지 지우면 안 된다 */
  var m = t.match(/((?:적재(?:중량|하중)?|짐|화물|무게)\s*(?:은|는|이|가|의|을|를|약|:|,)?\s*)(\d{1,2}(?:\.\d{1,2})?)(\s*(?:톤|ton|t(?![a-z])))(?!\s*(?:짜리)?\s*(?:차|차량|트럭|화물차))/);
  if (m) return t.slice(0, m.index) + m[1] + '＃' + t.slice(m.index + m[0].length);
  var m2 = t.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:톤|ton)\s*(?:을|를|의|정도|가량)?\s*(?:적재|짐)(?!\s*(?:차|차량|트럭))/);
  if (m2) return t.slice(0, m2.index) + '＃' + t.slice(m2.index + m2[0].length);
  return t;
}
function loadTonOf(text) {
  var s = tonNormalize(text);
  var m = s.match(/(?:적재(?:중량|하중)?|짐|화물|무게)\s*(?:은|는|이|가|의|을|를|약|:|,)?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:톤|ton|t(?![a-z]))(?!\s*(?:짜리)?\s*(?:차|차량|트럭|화물차))/);
  if (m) return parseFloat(m[1]);
  m = s.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:톤|ton)\s*(?:을|를|의|정도|가량)?\s*(?:적재|짐)(?!\s*(?:차|차량|트럭))/);
  if (m) return parseFloat(m[1]);
  return null;
}
function parseTon(text) {
  var s = maskLoadTon(tonNormalize(text));
  /* 범위로 말한 경우('1톤~3.5톤' | '5~25톤')는 큰 쪽 톤수로 판단한다 */
  var r = s.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:톤)?\s*[~\-–]\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:톤|ton|t(?![a-z]))/);
  if (r) {
    var a0 = parseFloat(r[1]), b0 = parseFloat(r[2]);
    if (a0 > 0 && b0 > 0 && a0 <= 100 && b0 <= 100) return Math.max(a0, b0);
  }
  var m = s.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?:톤|ton|t(?![a-z]))/);
  if (m) {
    var v = parseFloat(m[1]);
    if (v > 0 && v <= 100) return v;
  }
  /* 한글 발음: 구점오톤(9.5) | 사점오톤(4.5) | 이점오톤(2.5) | 십일점오톤(11.5) */
  m = s.match(/([영공일이삼사오육칠팔구십백]{1,6})(?:점([영공일이삼사오육칠팔구]{1,3}))?\s*톤/);
  if (m) {
    var a = koNum(m[1]), b = m[2] ? koNum(m[2]) : null;
    if (a !== null) {
      var out = a + (b === null ? 0 : Number('0.' + b));
      if (out > 0 && out <= 100) return out;
    }
  }
  return null;
}
var CAR_MODELS = [
  /* 5구간 — 12톤 이상 */
  [/트랙터\s*헤드|트랙터헤드/, '트랙터헤드', 5],
  [/추레라/, '추레라', 5],
  [/트레일러/, '트레일러', 5],
  [/트랙터/, '트랙터', 5],
  [/(^|[^가-힣])헤드([^가-힣]|$)/, '트랙터헤드', 5],
  [/엑시언트/, '엑시언트', 5],
  [/맥쎈|맥센|넥센/, '맥쎈', 5],
  [/유니버스/, '유니버스', 5],
  [/그랜버드/, '그랜버드', 5],
  [/우등\s*버스/, '우등버스', 5],
  [/관광\s*버스/, '관광버스', 5],
  [/고속\s*버스/, '고속버스', 5],
  [/대형\s*버스/, '대형버스', 5],
  [/레미콘|믹서\s*트럭/, '레미콘', 5],
  [/펌프\s*카/, '펌프카', 5],
  /* 3구간 — 4~8톤 미만 */
  [/구쎈|구센/, '구쎈', 3],
  [/파비스|파비드/, '파비스', 3],
  [/메가\s*트럭/, '메가트럭', 3],
  [/에어로\s*타운/, '에어로타운', 3],
  [/그린\s*시티/, '그린시티', 3],
  [/중형\s*버스/, '중형버스', 3],
  /* 2구간 — 2.5~4톤 미만 */
  [/올\s*뉴\s*마이티|이\s*마이티|마이티/, '마이티', 2],
  [/카운티/, '카운티', 2],
  [/솔라티/, '솔라티', 2],
  [/레스타/, '레스타', 2],
  [/더\s*센/, '더센', 2],
  /* 1구간 — 2.5톤 미만 */
  [/카니발/, '카니발', 1],
  [/스타렉스|스타리아/, '스타렉스', 1],
  [/포터/, '포터', 1],
  [/봉고/, '봉고', 1],
  [/다마스/, '다마스', 1],
  [/(^|[^가-힣])라보([^가-힣]|$)/, '라보', 1],
  [/캐스퍼/, '캐스퍼', 1],
  [/(^|[^가-힣])모닝([^가-힣]|$)/, '모닝', 1],
  [/(^|[^가-힣])레이([^가-힣]|$)/, '레이', 1],
  [/아반떼/, '아반떼', 1],
  [/소나타|쏘나타/, '소나타', 1],
  [/그랜저/, '그랜저', 1],
  [/(^|[^가-힣])k\s*[35789](?![0-9])/, 'K시리즈', 1],
  [/투싼/, '투싼', 1],
  [/스포티지/, '스포티지', 1],
  [/싼타페/, '싼타페', 1],
  [/쏘렌토/, '쏘렌토', 1],
  [/팰리세이드/, '팰리세이드', 1],
  [/제네시스/, '제네시스', 1],
  [/승용\s*차|승용차|세단|경차/, '승용차', 1],
  [/suv/, 'SUV', 1],
  [/전기\s*차|전기차/, '전기차', 1],
  /* 수입 | 국산 승용 브랜드·모델 — 이름만 말해도 물지 않고 1구간 (#22386) */
  [/벤츠|벤쪻|메르세데스|benz|mercedes/, '벤츠', 1],
  [/비엠더블유|비엠뮠|bmw/, 'BMW', 1],
  [/아우디|audi/, '아우디', 1],
  [/폭스바겐|폭스\s*바겐|폭스|volkswagen|(^|[^a-z])vw([^a-z]|$)/, '폭스바겐', 1],
  [/봈보|volvo/, '봈보', 1],
  [/포르쉬|포르셔|porsche/, '포르쉬', 1],
  [/렉서스|lexus/, '렉서스', 1],
  [/테슬라|tesla/, '테슬라', 1],
  [/스파크|spark/, '스파크', 1],
  [/셀토스/, '셀토스', 1],
  [/코나/, '코나', 1],
  [/아이오닉/, '아이오닉', 1],
  [/니로/, '니로', 1],
  [/(^|[^a-z])ev\s*[356](?![0-9])/, 'EV', 1],
  [/gv\s*7[0-9]|gv\s*8[0-9]|g\s*[789]0(?![0-9])/, '제네시스', 1],
  [/토레스/, '토레스', 1],
  [/트랙스/, '트랙스', 1],
  [/말리부|임팔라/, '쉐보레', 1],
  [/콜레오스/, '콜레오스', 1],
  [/티볼리|렉스턴/, '쌍용', 1]
];
var AMB_MODELS = [
  [/트라고/, '트라고'],
  [/덤프\s*트럭|덤프/, '덤프트럭'],
  [/카고\s*트럭|카고/, '카고트럭'],
  [/윙\s*바디|윙바디/, '윙바디'],
  [/냉동\s*탑차|냉동탑차|탑차/, '탑차'],
  [/사다리\s*차|사다리차|스카이\s*차|스카이차|고소\s*작업차|고소작업차/, '고소작업차'],
  [/카고\s*크레인|카고크레인|크레인\s*차|크레인차/, '크레인차'],
  [/지게\s*차|지게차|굴삭기|포크레인|중장비/, '중장비'],
  [/탱크\s*로리|탱크로리|활어\s*차|활어차/, '특장차'],
  [/특장\s*차|특장차/, '특장차'],
  [/프리마/, '프리마'],
  [/노부스/, '노부스'],
  [/화물\s*차|화물차/, '화물차'],
  [/트럭/, '트럭'],
  [/버스/, '버스']
];
function secOfTon(ton) {
  if (!(ton > 0)) return 0;
  if (ton >= 12) return 5;
  if (ton >= 8) return 4;
  if (ton >= 4) return 3;
  if (ton >= 2.5) return 2;
  return 1;
}
function loadBasisOn(low) {
  var t = String(low || '').toLowerCase();
  var ton = parseTon(t), ld = loadTonOf(t);
  return (ton !== null && ld !== null && ld > 0);
}
var rkTonPickedSec = 0;
function carBasisNote(low) {
  var t = String(low || '').toLowerCase();
  var ton = parseTon(t);
  var ld = loadTonOf(t);
  if (ton !== null) {
    if (ld !== null && ld > 0) {
      var total = ton + ld;
      return '공차 ' + numTxt(ton) + '톤 + 적재 ' + numTxt(ld) + '톤 = 총 ' + numTxt(total) + '톤 기준 ' + secOfTon(total) + '구간';
    }
    return '';
  }
  var mdl = carModelIn(t);
  if (mdl) return '공차중량 기준 ' + mdl.sec + '구간';
  if (rkTonPickedSec && ambModelIn(t)) return '공차중량 기준 ' + rkTonPickedSec + '구간';
  return '';
}
function feeHeadText(lbl, f, low) {
  var lb = loadBasisOn(low), basis = carBasisNote(low);
  if (lbl && lb) return lbl + josaEun(lbl) + ' ' + basis + '에 해당하며, ';
  if (lbl && basis) return lbl + ' (' + basis + ' · ' + f.range + ')에 해당하며, ';
  if (lbl) return lbl + josaEun(lbl) + ' ' + f.name + ' (' + f.range + ')에 해당하며, ';
  return f.name + ' (' + f.range + ') 차량의 ';
}
function carModelIn(t) {
  var s = String(t || '').toLowerCase();
  for (var i = 0; i < CAR_MODELS.length; i++) {
    if (CAR_MODELS[i][0].test(s)) return {name: CAR_MODELS[i][1], sec: CAR_MODELS[i][2]};
  }
  return null;
}
function ambModelIn(t) {
  var s = String(t || '').toLowerCase();
  for (var i = 0; i < AMB_MODELS.length; i++) {
    if (AMB_MODELS[i][0].test(s)) return {name: AMB_MODELS[i][1]};
  }
  return null;
}
function tonAskNeeded(t) {
  var s = String(t || '').toLowerCase();
  if (parseTon(s) !== null) return null;
  if (carModelIn(s)) return null;
  return ambModelIn(s);
}
var SELF_TOW_RE = /셀프\s*견인|셀프\s*렉카|셀프\s*차|렉카\s*셀프|어부바|캐리어|세이프티\s*로더/;
function isSelfTowAsk(t) { return SELF_TOW_RE.test(String(t || '').toLowerCase()); }
function selfTowBlock(t) {
  var q = String(t || '');
  if (!q && window._lastAsk && window._lastAsk.text) q = window._lastAsk.text;
  if (!isSelfTowAsk(q)) return '';
  return '※ 셀프렉카(어부바카) 견인은 국토교통부 일반 견인 요금표와 상이하므로 실제 비용은 전화·현장 협의가 꼭 필요합니다.\n'
    + '   거리·차종·적재 조건에 따라 별도 협의 요금입니다 —  1599-4984 | 010-4949-1079로 전화 주시면 바로 정확한 견적을 안내해 드리겠습니다.\n';
}
function sectionFromText(t) {
  var s = String(t || '').toLowerCase();
  var ton = parseTon(s);
  if (ton !== null) {
    var ld = loadTonOf(s);
    if (ld !== null && ld > 0) ton += ld;   /* 적재 중이면 공차 + 적재 총중량으로 구간 (#21752) */
    if (/미만|이하|아래/.test(s) && !/이상/.test(s)) ton -= 0.0001;   /* '2.5톤 미만' → 1구간 */
    if (ton >= 12) return 5;
    if (ton >= 8) return 4;
    if (ton >= 4) return 3;
    if (ton >= 2.5) return 2;
    return 1;
  }
  var mdl = carModelIn(s);
  if (mdl) return mdl.sec;
  if (/트랙터|대형\s*버스|시내버스|시외버스|광역버스|관광버스/.test(s)) return 5;
  if (/승용|소형|suv|세단|포터|봉고|수입|전기|승합|경차/.test(s)) return 1;
  /* v75 — '4륜 RV차량' · 캠핑카 · 카라반은 승용과 같은 1구간(2.5톤 미만)으로 본다 */
  if (/rv|알\s*브이|캠핑\s*카|카라반|4\s*륜|사륜/.test(s)) return 1;
  if (isSelfTowAsk(s)) return 1;   /* 셀프렉카 문의는 기본 1구간으로 안내 (#22412) */
  return null;
}
var RECOVER_NOTE = '적재물 | 대형사고 수습에는 크레인 | 인력 | 지게차 | 화물 대차(환적) | 포크레인 | 집게차 등 특수 장비 일체가 현장에 투입될 수 있고,'
  + ' 장비 | 인력 비용과 파손 | 낙하 적재물 및 폐기물 수습 | 처리 비용은 차주(화주) 부담으로 유상 실비 처리됩니다(※ 현장 협의).'
  + ' 보험사에서 수습 비용을 인정 | 지급하지 않더라도, 현장에 투입된 적재물 수습 비용은 차주(피보험자) 부담입니다.'
  + ' 안심운송특약 가입 여부는 보험사별로 다르므로, 차주(피보험자)가 본인 보험 담당자와 지급 기준을 사전에 확인하는 것이 필수입니다.';
var EQUIP_FEE_NOTE = '특수장비 | 제작장비로 구난 작업을 진행할 때는 기본 견인 | 구난 요금과 별도로 구난장비 사용료가 발생합니다. 장비 종류와 현장 여건을 확인해 사전에 안내하고 협의합니다.';
var PHOTO_TIP = '전도 | 전복 | 침수 | 화재 | 논 | 밭 | 가드레일 이탈 등 어떠한 변수의 현장 상황에서도 정확한 장비 선정과 신속한 안내를 위해 현장 차량 사고 상태(전후좌우 | 주변 여건) 사진을 미리 찍어 두시기 바랍니다.';
var ITEMIZE_NOTE = '전도 구난 시 윙이 터져 적재물이 쏟아지는 것을 막기 위해 윙을 감싸는 작업은 "적재물 유실 방지 수습"으로서 구난 작업과 연계해 하나로 볼 수 있습니다.'
  + ' 다만 그 밖의 별도 적재물 수습(인력 | 지게차 | 대차 | 폐기물 처리)과 추가 크레인 | 중장비 투입은 별건 품목(유상 실비)으로 구분 적용됩니다.';
function feeText(sec, withCrane) {
  var f = FEE[sec - 1];
  var tc = timeContext();
  var wx = wxText();
  var s = f.name + ' (' + f.range + ') 국토교통부 표준요금 (부가세 포함)\n';
  s += '• 10km ' + krw(f.d10) + '\n';
  s += '• 20km ' + krw(f.d20) + '\n';
  s += '• 50km ' + krw(f.d50) + '\n';
  s += '• 100km ' + krw(f.d100) + '\n';
  s += '• 100km 초과 10km당 ' + krw(f.add) + ' (10~100km는 5km 단위 요금표)\n';
  if (withCrane) s += '• 크레인 등 구난장비 4시간 ' + krw(f.crane) + ' 별도\n';
  if (withCrane) s += '• 특수장비 | 제작장비 구난 시 기본 견인 | 구난 요금과 별도로 구난장비 사용료 발생(사전 안내 | 협의)\n';
  s += '• 하체작업(에어공급 | 챔버해제 | 프로펠러샤프트 탈착 등) ' + krw(hbFee(sec)) + ' → 1건만 기본 적용해 견인운임에 합산 (추가 작업은 현장 확인 · 고객 협의)\n';
  s += '  ' + RK_HB_NOTICE + '\n';
  s += '할증 | 사전 협의 대상\n';
  s += '• 야간(20~06시) 30%\n';
  s += '• 휴일 30% (야간과 겹치면 합산 60%)\n';
  s += '• 고속도로 본선 10%\n';
  s += '• 눈 | 비 | 안개 | 폭염 | 한파 등 악천후\n';
  s += '• 중 | 대형 특수차 | 특수용도형 화물차(특장차) 30%\n';
  s += '• 화물 적재(12톤 이상 적재중량 30% 이상 30% · 위험물 | 유해화학 | 고압가스 100% · 화약류 200% · 방사선 300%)\n';
  s += '• 위험 | 협소 지역\n';
  s += '지금 연결 시각: ' + tc.label + ' → ' + surgeNow(tc) + '\n';
  if (wx) s += '현재 위치 기상: ' + wx + (wxNow.bad ? ' → 악천후 할증 대상' : '') + '\n';
  s += '※ 현장 상황 | 구난 | 특수장비 | 특이사항에 따른 변동요금은 사전 협의 후 진행됩니다.\n';
  s += BIZ_TAIL;
  return s;
}
function timeContext() {
  var now = new Date();
  var h = now.getHours();
  var day = now.getDay();
  var night = (h >= 20 || h < 6);
  var holiday = (day === 0 || day === 6);
  var label = night ? '야간(20~06시)' : '주간(06~20시)';
  if (day === 0) label += ' | 일요일';
  else if (day === 6) label += ' | 토요일';
  return {night: night, holiday: holiday, rush: (night || holiday), label: label};
}
function surgeNow(tc) {
  if (!tc) tc = timeContext();
  if (tc.night && tc.holiday) return '야간 30% | 휴일 30% 합산 60% 할증 대상';
  if (tc.night) return '야간 30% 할증 대상';
  if (tc.holiday) return '휴일 30% 할증 대상';
  return '할증 시간대 아님';
}
var wxNow = null, wxKey = '';
var RK_WX_FALLBACK = { lat: 37.3345, lng: 126.8636, name: '부곡동' };
var WX_CODE = {0:'맑음',1:'대체로 맑음',2:'구름 조금',3:'흐림',45:'안개',48:'안개(서리)',
  51:'이슬비',53:'이슬비',55:'이슬비',56:'언 이슬비',57:'언 이슬비',
  61:'비',63:'비',65:'강한 비',66:'언 비',67:'언 비',71:'눈',73:'눈',75:'강한 눈',77:'싸락눈',
  80:'소나기',81:'소나기',82:'강한 소나기',85:'눈 소나기',86:'강한 눈 소나기',95:'뇌우',96:'뇌우 | 우박',99:'뇌우 | 우박'};
function wxLabel(code) { return WX_CODE[code] || '기상 확인 중'; }
function wxBad(code) { return code >= 51 || code === 45 || code === 48; }
function wxText() { return wxNow ? (wxNow.temp + '°C ' + wxNow.label) : ''; }
function wxApiUrl(la, lo) {
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo
    + '&current=temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m'
    /* v69(#29124) — 지금 이 시간의 강수확률(hourly)도 함께 받는다 */
    + '&hourly=precipitation_probability'
    + '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code'
    + '&timezone=auto&forecast_days=2';
}
function wxAirUrl(la, lo) {
  return 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + la + '&longitude=' + lo
    + '&current=us_aqi,pm10,pm2_5&timezone=auto';
}
function wxAirGrade(a) {
  a = Number(a);
  if (!isFinite(a)) return null;
  if (a <= 50) return { ico: '', label: '좋음' };
  if (a <= 100) return { ico: '', label: '보통' };
  if (a <= 200) return { ico: '', label: '나쁨' };
  return { ico: '', label: '매우나쁨' };
}
function wxGeoUrl(q) {
  var bias = '';
  try {
    if (isFinite(parseFloat(lastLat)) && isFinite(parseFloat(lastLng))) {
      bias = '&lat=' + encodeURIComponent(lastLat) + '&lon=' + encodeURIComponent(lastLng);
    }
  } catch (e) {}
  return 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=10&bbox=124.0,33.0,132.0,39.5' + bias;
}
var WX_CITY_KO = {
  seoul: '서울', busan: '부산', daegu: '대구', incheon: '인천', gwangju: '광주', daejeon: '대전',
  ulsan: '울산', sejong: '세종', jeju: '제주', seogwipo: '서귀포',
  gyeonggi: '경기', gangwon: '강원', chungbuk: '충북', chungcheongbuk: '충북',
  chungnam: '충남', chungcheongnam: '충남', jeonbuk: '전북', jeollabuk: '전북',
  jeonnam: '전남', jeollanam: '전남', gyeongbuk: '경북', gyeongsangbuk: '경북',
  gyeongnam: '경남', gyeongsangnam: '경남',
  suwon: '수원', seongnam: '성남', yongin: '용인', hwaseong: '화성', pyeongtaek: '평택',
  ansan: '안산', siheung: '시흥', gimpo: '김포', icheon: '이천', anseong: '안성',
  goyang: '고양', bucheon: '부천',
  yangpyeong: '양평', paju: '파주', uijeongbu: '의정부', bundang: '분당', ilsan: '일산',
  ilsandong: '일산', ilsanseo: '일산', pangyo: '판교', dongtan: '동탄', hanam: '하남',
  namyangju: '남양주', gwangmyeong: '광명', gunpo: '군포', osan: '오산', anyang: '안양',
  gwacheon: '과천', guri: '구리', pocheon: '포천', yeoju: '여주', gapyeong: '가평',
  yangpyeonggun: '양평', yeoncheon: '연천', dongducheon: '동두천', gimposi: '김포',
  wonju: '원주', chuncheon: '춘천', gangneung: '강릉', sokcho: '속초', hoengseong: '횡성',
  hongcheon: '홍천', yangyang: '양양', samcheok: '삼척', donghae: '동해', taebaek: '태백',
  jeongseon: '정선', pyeongchang: '평창', yeongwol: '영월', inje: '인제', hwacheon: '화천',
  yanggu: '양구', goseong: '고성', cheorwon: '철원',
  cheongju: '청주', chungju: '충주', jecheon: '제천', eumseong: '음성', boeun: '보은',
  okcheon: '옥천', yeongdong: '영동', jincheon: '진천', goesan: '괴산', danyang: '단양',
  jeungpyeong: '증평', cheonan: '천안', asan: '아산', dangjin: '당진', seosan: '서산',
  nonsan: '논산', hongseong: '홍성', boryeong: '보령', buyeo: '부여', seocheon: '서천',
  yesan: '예산', taean: '태안', geumsan: '금산', gongju: '공주', gyeryong: '계룡',
  cheongyang: '청양',
  jeonju: '전주', iksan: '익산', gunsan: '군산', gimje: '김제', jeongeup: '정읍',
  namwon: '남원', wanju: '완주', gochang: '고창', buan: '부안', imsil: '임실', muju: '무주',
  jangsu: '장수', jinan: '진안', sunchang: '순창',
  mokpo: '목포', suncheon: '순천', yeosu: '여수', gwangyang: '광양', naju: '나주',
  damyang: '담양', gurye: '구례', boseong: '보성', jangheung: '장흥', gangjin: '강진',
  haenam: '해남', yeongam: '영암', muan: '무안', hampyeong: '함평', yeonggwang: '영광',
  jindo: '진도', wando: '완도', sinan: '신안', hwasun: '화순', gokseong: '곡성',
  goheung: '고흥', jangseong: '장성',
  pohang: '포항', gyeongju: '경주', gumi: '구미', andong: '안동', gimcheon: '김천',
  changwon: '창원', gimhae: '김해', yangsan: '양산', geoje: '거제', jinju: '진주',
  tongyeong: '통영', masan: '마산', jinhae: '진해', sacheon: '사천', miryang: '밀양',
  geochang: '거창', haman: '함안', changnyeong: '창녕', hapcheon: '합천', uiryeong: '의령',
  hamyang: '함양', sancheong: '산청', hadong: '하동', namhae: '남해',
  uiseong: '의성', cheongsong: '청송', yeongyang: '영양', yeongdeok: '영덕',
  cheongdo: '청도', goryeong: '고령', seongju: '성주', chilgok: '칠곡', yecheon: '예천',
  bonghwa: '봉화', uljin: '울진', ulleung: '울릉', mungyeong: '문경', sangju: '상주',
  yeongju: '영주', yeongcheon: '영천', gunwi: '군위',
  gangnam: '강남', seocho: '서초', songpa: '송파', gangdong: '강동',
  yeongdeungpo: '영등포', mapo: '마포', nowon: '노원', gangseo: '강서', jongno: '종로',
  yongsan: '용산', seongdong: '성동', gwangjin: '광진', dongdaemun: '동대문',
  jungnang: '중랑', seongbuk: '성북', gangbuk: '강북', dobong: '도봉', eunpyeong: '은평',
  seodaemun: '서대문', yangcheon: '양천', guro: '구로', geumcheon: '금천', dongjak: '동작',
  gwanak: '관악', suseong: '수성', dalseo: '달서', yuseong: '유성', daedeok: '대덕',
  namdong: '남동', bupyeong: '부평', yeonsu: '연수', gwangsan: '광산', ulju: '울주',
  sujeong: '수정', jungwon: '중원', bundanggu: '분당'
};
function wxAreaKo(v) {
  var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (!/[가-힣]/.test(s)) {
    /* 영문 — 소문자 알파벳만 남겨 사전에서 찾는다 (Gwangju-si | Ansan City | SEOUL) */
    var key = s.toLowerCase().replace(/[^a-z]/g, '');
    var hit = WX_CITY_KO[key];
    if (!hit) hit = WX_CITY_KO[key.replace(/(si|gun|gu|city|do)$/, '')];
    if (!hit) hit = WX_CITY_KO[key.replace(/-(si|gun|gu|city|do)$/, '')];
    return hit || '';
  }
  /* 한글 — '경기도 안산시'는 뒤 낱말, '광주광역시'는 앞 낱말을 쓴다 */
  var p = s.split(' ');
  var nm = p[0] || '';
  if (/도$/.test(nm) && p[1]) nm = p[1];
  nm = nm.replace(/(특별시|광역시|특례시|특별자치시|특별자치도|시|군|구)$/, '');
  if (!/[가-힣]/.test(nm)) return '';
  return nm;
}
var WX_PLACES = {
  '서울':[37.5667,126.978], '부산':[35.18,129.075], '대구':[35.8713,128.602], '인천':[37.456,126.705],
  '광주':[35.1595,126.852], '대전':[36.3497,127.385], '울산':[35.5392,129.312], '세종':[36.48,127.289],
  '경기':[37.2885,127.053], '강원':[37.7725,128.382], '충북':[36.8527,127.715], '충남':[36.6593,126.673],
  '전북':[35.8199,127.109], '전남':[34.8707,126.913], '경북':[36.5754,128.506], '경남':[35.3878,128.366],
  '제주':[33.4888,126.499], '수원':[37.2633,127.029], '성남':[37.4202,127.126], '용인':[37.2406,127.179],
  '화성':[37.1995,126.831], '평택':[36.9925,127.113], '안산':[37.3217,126.831], '시흥':[37.3799,126.803],
  '고양':[37.6582,126.832], '부천':[37.5014,126.766], '김포':[37.6156,126.716], '이천':[37.2809,127.443],
  '안성':[37.0078,127.28], '파주':[37.7599,126.78], '의정부':[37.7381,127.034], '분당':[37.3777,127.124],
  '일산':[37.6588,126.775], '판교':[37.397,127.113], '동탄':[37.1872,127.098], '하남':[37.5392,127.215],
  '남양주':[37.6359,127.216], '광명':[37.4785,126.864], '군포':[37.3615,126.935], '오산':[37.1499,127.078],
  '원주':[37.3421,127.92], '춘천':[37.8811,127.73], '강릉':[37.7525,128.876], '속초':[38.207,128.591],
  '청주':[36.6421,127.489], '충주':[36.9907,127.926], '천안':[36.815,127.114], '아산':[36.7899,127.003],
  '당진':[36.8904,126.646], '서산':[36.7845,126.45], '논산':[36.1868,127.099], '전주':[35.8238,127.147],
  '익산':[35.9479,126.958], '군산':[35.968,126.737], '김제':[35.8038,126.881], '목포':[34.7903,126.385],
  '순천':[34.9505,127.487], '여수':[34.7546,127.66], '광양':[34.9406,127.696], '나주':[35.0159,126.711],
  '포항':[36.0189,129.343], '경주':[35.8557,129.225], '구미':[36.1196,128.345], '안동':[36.5635,128.726],
  '김천':[36.1398,128.114], '창원':[35.228,128.682], '김해':[35.2279,128.889], '양산':[35.335,129.037],
  '거제':[34.8805,128.621], '진주':[35.1803,128.108], '통영':[34.8543,128.433], '마산':[35.197,128.567],
  '서귀포':[33.2528,126.561], '강남':[37.5177,127.047], '서초':[37.4835,127.032], '송파':[37.5145,127.106],
  '강동':[37.53,127.124], '영등포':[37.5262,126.896], '마포':[37.5666,126.901], '노원':[37.654,127.057],
  '강서':[37.5614,126.823], '수성':[35.8584,128.631], '달서':[35.8297,128.533], '유성':[36.3621,127.356],
  '대덕':[36.3466,127.416], '남동':[37.4469,126.731], '부평':[37.507,126.722], '연수':[37.4098,126.679],
  '광산':[35.1396,126.794], '울주':[35.5222,129.242], '포천':[37.8948,127.201], '여주':[37.2983,127.637],
  '제천':[37.1326,128.191], '음성':[36.94,127.691], '홍성':[36.6011,126.661], '보령':[36.334,126.613],
  '정읍':[35.5698,126.856], '남원':[35.4163,127.39], '상주':[36.4104,128.159], '영주':[36.8057,128.624],
  '밀양':[35.5038,128.747], '사천':[35.0035,128.065], '거창':[35.6873,127.914], '횡성':[37.4916,127.985],
  '홍천':[37.6967,127.889], '양양':[38.0751,128.619], '삼척':[37.4499,129.165], '동해':[37.5245,129.115],
  '태백':[37.1638,128.986], '보은':[36.489,127.729], '옥천':[36.3062,127.572], '영동':[36.1748,127.783],
  '금산':[36.1087,127.488], '부여':[36.2754,126.91], '서천':[36.0801,126.692], '예산':[36.6809,126.845],
  '태안':[36.7454,126.298], '완주':[35.9039,127.162], '고창':[35.4355,126.702], '부안':[35.7317,126.733],
  '담양':[35.3209,126.988], '구례':[35.2024,127.463], '보성':[34.7711,127.08], '장흥':[34.6812,126.907],
  '강진':[34.6419,126.767], '해남':[34.5734,126.599], '영암':[34.8001,126.697], '무안':[34.9906,126.481],
  '함평':[35.0657,126.517], '영광':[35.2769,126.513], '진도':[34.4868,126.263], '완도':[34.311,126.755],
  '신안':[34.8331,126.352], '의성':[36.3524,128.697], '청송':[36.4358,129.057], '영양':[36.6664,129.113],
  '영덕':[36.4149,129.366], '청도':[35.6473,128.735], '고령':[35.7258,128.263], '성주':[35.919,128.284],
  '칠곡':[35.995,128.402], '예천':[36.6463,128.438], '봉화':[36.8925,128.732], '울진':[36.993,129.401],
  '울릉':[37.4845,130.906], '함안':[35.2727,128.406], '창녕':[35.5444,128.492], '합천':[35.5664,128.166],
  '의령':[35.322,128.262], '함양':[35.5204,127.725], '산청':[35.4155,127.874], '하동':[35.0673,127.751],
  '남해':[34.8374,127.893],
};
var wxCache = {};
var wxAirCache = {}, wxAirBusy = {};
function wxAirQuery(lat, lng, cb) {
  if (!lat || !lng) { if (cb) cb(null); return; }
  var la = Number(lat).toFixed(2), lo = Number(lng).toFixed(2);
  var key = la + ',' + lo, now = Date.now();
  var hit = wxAirCache[key];
  if (hit && (now - (hit.at || 0)) < 600000) { wxAirApply(key, hit); if (cb) cb(hit); return; }
  if (wxAirBusy[key]) return;
  wxAirBusy[key] = 1;
  var done = false, timer = null, ctl = null;
  function fin(v) {
    if (done) return;
    done = true;
    try { delete wxAirBusy[key]; } catch (e0) {}
    try { clearTimeout(timer); } catch (e1) {}
    if (v) { wxAirCache[key] = v; wxAirApply(key, v); }
    if (cb) cb(v || null);
  }
  timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e2) {} fin(null); }, 6000);
  try {
    var opt = {cache: 'no-store'};
    if (window.AbortController) { ctl = new AbortController(); opt.signal = ctl.signal; }
    fetch(wxAirUrl(la, lo), opt).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var c = j && j.current;
      if (!c || typeof c.us_aqi !== 'number') { fin(null); return; }
      fin({aqi: Math.round(c.us_aqi),
           pm10: (typeof c.pm10 === 'number') ? Math.round(c.pm10) : null,
           pm25: (typeof c.pm2_5 === 'number') ? Math.round(c.pm2_5) : null,
           at: Date.now()});
    }).catch(function () { fin(null); });
  } catch (e3) { fin(null); }
}
function wxAirApply(key, v) {
  if (!v) return;
  /* v608 (#94400) — 무대(wxHero)가 없어도 질문 답변에 쓰는 wxNow에는 반드시 붙인다 */
  try {
    if (wxNow) {
      if (wxNow.pm10 == null) wxNow.pm10 = v.pm10;
      if (wxNow.pm25 == null) wxNow.pm25 = v.pm25;
      if (wxNow.aqi == null) wxNow.aqi = v.aqi;
    }
  } catch (eWxN) {}
  if (!wxHero.now) return;
  try {
    if (wxHero.cell && wxHero.cell !== key) return;
    wxHero.now.aqi = v.aqi;
    wxHero.now.pm10 = v.pm10;
    wxHeroChip();
  } catch (e) {}
}
function wxQuery(lat, lng, cb) {
  if (!lat || !lng) { if (cb) cb(null); return; }
  var la = Number(lat).toFixed(2), lo = Number(lng).toFixed(2);
  var key = la + ',' + lo, now = Date.now();
  var hit = wxCache[key] || ((wxKey === key) ? wxNow : null);
  if (hit && (now - (hit.at || 0)) < 600000) { wxNow = hit; wxKey = key; if (cb) cb(hit); return; }
  var done = false, timer = null, ctl = null;
  function finish(v) {
    if (done) return;
    done = true;
    try { clearTimeout(timer); } catch (e) {}
    if (!v) v = hit || null;          /* v608 — 조회가 실패해도 아는 값(예전 캐시)은 쓴다 */
    if (cb) cb(v || null);
  }
  /* v608 (#94400) — 한 번 실패하면 가벼운 주소(현재 기상만)로 한 번 더 받는다.
     폰 네트워크가 잠깐 끊기거나 시간이 오래 걸려도 날씨 답이 '가져오지 못했습니다'로 끝나지 않는다. */
  function retryLight() {
    if (done) return;
    try { if (ctl) ctl.abort(); } catch (eR0) {}
    var ctl2 = null;
    try {
      var o2 = {cache: 'no-store'};
      if (window.AbortController) { ctl2 = new AbortController(); o2.signal = ctl2.signal; }
      setTimeout(function () { try { if (ctl2) ctl2.abort(); } catch (eR1) {} }, 6000);
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo
        + '&current=temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&timezone=auto', o2)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var c = j && j.current;
          if (!c || typeof c.weather_code === 'undefined' || typeof c.temperature_2m === 'undefined') { finish(null); return; }
          var d = {temp: Math.round(c.temperature_2m),
                   feels: Math.round(typeof c.apparent_temperature === 'number' ? c.apparent_temperature : c.temperature_2m),
                   code: c.weather_code, label: wxLabel(c.weather_code), bad: wxBad(c.weather_code),
                   rain: Number(c.precipitation || 0), wind: Math.round(Number(c.wind_speed_10m || 0)),
                   hi: null, lo: null, pop: null, popNow: null, at: Date.now(), light: 1};
          wxCache[key] = d; wxNow = d; wxKey = key;
          try { wxAirQuery(Number(lat), Number(lng)); } catch (eAir2) {}
          try { updateReportPreview(); } catch (e) {}
          try {
            var lines = document.querySelectorAll('.wx-line');
            for (var i = 0; i < lines.length; i++) lines[i].textContent = '기상: ' + wxText() + (wxNow.bad ? ' (악천후 할증 대상)' : '');
          } catch (eL) {}
          finish(d);
        })
        .catch(function () { finish(null); });
    } catch (eR2) { finish(null); }
  }
  timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} retryLight(); }, 8000);
  try {
    var opt = {cache: 'no-store'};
    if (window.AbortController) { ctl = new AbortController(); opt.signal = ctl.signal; }
    fetch(wxApiUrl(la, lo), opt).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      try { clearTimeout(timer); } catch (e) {}
      var c = j && j.current;
      if (!c || typeof c.weather_code === 'undefined' || typeof c.temperature_2m === 'undefined') { retryLight(); return; }
      var dd = j.daily || {};
      function at(a, i) { return (a && typeof a[i] === 'number') ? a[i] : null; }
      /* v69(#29124) — 지금 시각(현지)에 해당하는 시간대의 강수확률 */
      var hh = j.hourly || {};
      var ht = hh.time || [], hp = hh.precipitation_probability || [];
      var hAt = String(c.time || '').slice(0, 13), popNow = null;
      for (var hi = 0; hi < ht.length; hi++) {
        if (String(ht[hi]).slice(0, 13) === hAt && typeof hp[hi] === 'number') { popNow = Math.round(hp[hi]); break; }
      }
      var d = {temp: Math.round(c.temperature_2m),
               feels: Math.round(typeof c.apparent_temperature === 'number' ? c.apparent_temperature : c.temperature_2m),
               code: c.weather_code, label: wxLabel(c.weather_code), bad: wxBad(c.weather_code),
               rain: Number(c.precipitation || 0), wind: Math.round(Number(c.wind_speed_10m || 0)),
               hi: at(dd.temperature_2m_max, 0), lo: at(dd.temperature_2m_min, 0),
               pop: at(dd.precipitation_probability_max, 0),
               popNow: popNow,
               hi2: at(dd.temperature_2m_max, 1), lo2: at(dd.temperature_2m_min, 1),
               code2: at(dd.weather_code, 1),
               pop2: at(dd.precipitation_probability_max, 1),   /* v590 — 내일 강수확률(대화방 기상 패널) */
               at: Date.now()};
      if (d.hi != null) d.hi = Math.round(d.hi);
      if (d.lo != null) d.lo = Math.round(d.lo);
      if (d.hi2 != null) d.hi2 = Math.round(d.hi2);
      if (d.lo2 != null) d.lo2 = Math.round(d.lo2);
      if (d.pop != null) d.pop = Math.round(d.pop);
      if (d.pop2 != null) d.pop2 = Math.round(d.pop2);   /* v590 — 내일 강수확률 */
      wxCache[key] = d;
      wxNow = d;
      wxKey = key;
      try { wxAirQuery(Number(lat), Number(lng)); } catch (eAir) {}   /* v69 — 대기질은 따로 */
      try { updateReportPreview(); } catch (e) {}
      var lines = document.querySelectorAll('.wx-line');
      for (var i = 0; i < lines.length; i++) {
        lines[i].textContent = '기상: ' + wxText() + (wxNow.bad ? ' (악천후 할증 대상)' : '');
      }
      finish(d);
    }).catch(function () { retryLight(); });
  } catch (e) { retryLight(); }
}
function fetchWeather(lat, lng) { wxQuery(lat, lng, null); }
var WX_ICON = {0: '', 1: '', 2: '', 3: '', 45: '', 48: ''};
function wxIcon(code) {
  if (code >= 95) return '';
  if (code >= 85) return '';
  if (code >= 80) return '';
  if (code >= 71) return '';
  if (code >= 51) return '';
  return WX_ICON[code] || '';
}
function wxFxKind(code) {
  if (code >= 71 && code <= 77) return 'snow';
  if (code === 85 || code === 86) return 'snow';
  if (code >= 51 && code <= 67) return 'rain';
  if (code >= 80 && code <= 82) return 'rain';
  if (code >= 95) return 'rain';
  if (code === 2) return 'cloud';
  if (code === 3 || code === 45 || code === 48) return 'cloud';
  return 'sun';
}
var wxHero = {area: '', now: null, cell: '', kind: '', part: '', raf: 0, parts: [], splash: [], gust: [], hot: false, windy: false,
  last: 0, cv: null, ctx: null, w: 0, h: 0, dpr: 1};
var loveLookB = false;
var wxStarSeat = [
  [8, 6, 2.4, 0], [17, 12, 1.8, 1.6], [26, 4, 2.1, 3.1], [38, 9, 1.6, .8],
  [52, 3, 2.6, 2.2], [63, 11, 1.9, 4.4], [72, 5, 2.3, 3.7], [88, 10, 1.7, 1.1],
  [7, 36, 2.0, 2.9], [14, 55, 1.7, 5.2], [9, 74, 2.2, .4],
  [93, 33, 1.8, 3.4], [86, 52, 2.4, 1.9], [95, 70, 1.6, 4.9]
];
function wxSunPlace() {
  var el = document.getElementById('sky-sun');
  if (!el) return;
  var d = new Date();
  var h = d.getHours() + d.getMinutes() / 60;
  var p = Math.max(0, Math.min(1, (h - 6) / 12));
  /* 해가 뜨는 06시엔 왼쪽 아래, 정오엔 하늘 맨 위, 18시엔 오른쪽 아래 */
  el.style.left = (6 + p * 88).toFixed(2) + '%';
  el.style.top = (58 - Math.sin(Math.PI * p) * 58).toFixed(2) + '%';
}
function wxMoonDraw() {
  var p = document.getElementById('sky-moon-lit');
  if (!p || !p.setAttribute) return;
  var SYN = 29.530588853;
  var days = (Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  var ph = ((days % SYN) + SYN) % SYN / SYN;
  var a = 2 * Math.PI * ph, r = 19, k = (1 - Math.cos(a)) / 2;
  var rx = Math.abs(Math.cos(a)) * r;
  var waxing = ph < 0.5;
  var limb = waxing ? 1 : 0;
  /* v62 — 타원 호의 sweep 방향: top→bottom 은 1=오른쪽, bottom→top 은 0=오른쪽 */
  var term = waxing ? (k > 0.5 ? 1 : 0) : (k > 0.5 ? 0 : 1);
  try {
    p.setAttribute('d', 'M22 ' + (22 - r) + ' A' + r + ' ' + r + ' 0 0 ' + limb + ' 22 ' + (22 + r)
      + ' A' + rx.toFixed(2) + ' ' + r + ' 0 0 ' + term + ' 22 ' + (22 - r) + ' Z');
    p.setAttribute('data-phase', ph < 0.03 || ph > 0.97 ? 'new' : ph < 0.22 ? 'waxing-crescent'
      : ph < 0.28 ? 'first-quarter' : ph < 0.47 ? 'waxing-gibbous' : ph < 0.53 ? 'full'
      : ph < 0.72 ? 'waning-gibbous' : ph < 0.78 ? 'last-quarter' : 'waning-crescent');
  } catch (e) {}
}
function wxSkyBuild() {
  var sky = document.getElementById('sky-night');
  if (!sky || sky.getAttribute('data-built')) return;
  sky.setAttribute('data-built', '1');
  var html = '';
  for (var i = 0; i < wxStarSeat.length; i++) {
    var s = wxStarSeat[i];
    html += '<i class="sky-star" style="left:' + s[0] + '%;top:' + s[1] + '%;width:' + s[2]
      + 'px;height:' + s[2] + 'px;animation-delay:' + s[3] + 's"></i>';
  }
  sky.insertAdjacentHTML('beforeend', html);
  try { wxMoonDraw(); } catch (e) {}
  try { wxSunPlace(); } catch (e) {}
}
function wxPartOf(h) {
  /* 겨울(11~2월)은 해가 일찍 져 17시에 노을, 18시부터 바로 밤이다 (#22434) */
  var m = new Date().getMonth() + 1;
  var winter = (m >= 11 || m <= 2);
  if (h >= 6 && h < 17) return 'day';
  if (winter) return (h === 17) ? 'dusk' : 'night';
  if (h >= 17 && h < 19) return 'dusk';
  return 'night';
}
function wxThemeApply() {
  var st = document.querySelector('.wx-stage');
  if (!st) return;
  var oz = st.parentNode;
  /* v590(#85271) — 메인(홈) 화면은 시간대(낮·밤)를 입지 않는다. 밤에도 늘 낮 톤 그대로.
     시간대·기상에 따른 배경 자동 변경은 레키 대화방(#rk-vs)에만 적용한다. */
  var part = 't-day';
  wxHero.part = 'day';
  wxSkyBuild();
  try { wxMoonDraw(); } catch (e) {}   /* v62 — 시간이 바뀌어도 그날 달 모양은 그대로 */
  try { wxSunPlace(); } catch (e) {}   /* v62 — 1분마다 태양 위치를 지금 시각에 맞춘다 */
  var kinds = ['t-day', 't-dusk', 't-night'];
  for (var i = 0; i < kinds.length; i++) {
    var on = (kinds[i] === part);
    try { st.classList.toggle(kinds[i], on); } catch (e) {}
    if (oz && oz.classList) { try { oz.classList.toggle(kinds[i], on); } catch (e) {} }
  }
  /* v62 — 날씨를 받기 전에도 계절 옷차림을 먼저 입혀, 접속 직후 옷이 확 바뀌는 깜빡임을 없앤다 */
  var lsv = document.getElementById('love-stage');
  if (lsv && !/(^|\s)w-(winter|summer|spring|autumn)(\s|$)/.test(lsv.className)) {
    var mo0 = new Date().getMonth() + 1;
    var sc = (mo0 === 12 || mo0 <= 2) ? 'w-winter' : (mo0 >= 6 && mo0 <= 8) ? 'w-summer'
      : (mo0 >= 9 && mo0 <= 11) ? 'w-autumn' : 'w-spring';
    lsv.className = 'love-stage ' + sc;
  }
}
function wxHeroChip() {
  var chip = document.getElementById('wx-chip');
  var d = wxHero.now;
  if (!chip || !d) return;
  var area = wxAreaKo(wxHero.area) || wxHero.area || '';
  var ic = document.getElementById('wx-chip-ico');
  var tx = document.getElementById('wx-chip-txt');
  var sb = document.getElementById('wx-chip-sub');
  var main = (area ? area + ' ' : '') + d.temp + '℃ ' + d.label;
  if (ic) ic.textContent = wxIcon(d.code);
  if (tx) tx.textContent = main;
  var bits = [], aria = [];
  var pop = (typeof d.popNow === 'number') ? d.popNow : ((typeof d.pop === 'number') ? d.pop : null);
  if (pop != null && pop >= 0) { bits.push('' + pop + '%'); aria.push('강수확률 ' + pop + '%'); }
  var g = (typeof d.aqi === 'number') ? wxAirGrade(d.aqi) : null;
  if (g) { bits.push(g.ico + g.label + ' ' + d.aqi); aria.push('대기질 ' + g.label + ' ' + d.aqi); }
  if (sb) { sb.textContent = bits.join(' · '); sb.hidden = !bits.length; }
  chip.hidden = false;
  try { wxChipFit(); } catch (eF) {}     /* v69(#29558) — 어떤 날씨 문구도 잘리지 않게 폰트를 맞춘다 */
  try { chip.setAttribute('aria-label', main + (aria.length ? ' · ' + aria.join(' · ') : '')); } catch (eA) {}
  chip.title = main + (aria.length ? ' · ' + aria.join(' · ') : '');
  try { wxFxStart(wxFxKind(d.code), d); } catch (e) {}
}
function wxChipFit() {
  var c = document.getElementById('wx-chip');
  if (!c || c.hidden) return;
  var sub = document.getElementById('wx-chip-sub');
  var sizes = [[10, 9.5], [9.5, 9], [9, 8.5], [8.5, 8], [8, 7.5], [7.5, 7]];
  for (var i = 0; i < sizes.length; i++) {
    try { c.style.fontSize = sizes[i][0] + 'px'; } catch (e0) {}
    try { if (sub) sub.style.fontSize = sizes[i][1] + 'px'; } catch (e1) {}
    if (c.scrollWidth <= c.clientWidth + 1) return;
  }
}
function wxHeroWeather(lat, lng) {
  if (!lat || !lng) return;
  wxHero.cell = Number(lat).toFixed(2) + ',' + Number(lng).toFixed(2);
  wxQuery(lat, lng, function (d) {
    if (!d) return;
    wxHero.now = d;
    wxHeroChip();
  });
}
function wxHeroAreaSet(lat, lng) {
  if (!lat || !lng) return;
  try {
    nearbyReverse(lat, lng, 3500, function (j) {
      var raw = String(nearbyPlaceName(j) || '').trim();
      var nm = wxAreaKo(raw) || (raw ? '현재 위치' : '');
      if (nm) { wxHero.area = nm; wxHeroChip(); }
    });
  } catch (e) {}
}
function wxFxResize() {
  var cv = wxHero.cv;
  if (!cv) return;
  var r = cv.getBoundingClientRect();
  wxHero.dpr = Math.min(2, window.devicePixelRatio || 1);
  wxHero.w = Math.max(1, Math.round(r.width));
  wxHero.h = Math.max(1, Math.round(r.height));
  cv.width = Math.round(wxHero.w * wxHero.dpr);
  cv.height = Math.round(wxHero.h * wxHero.dpr);
  if (wxHero.ctx) { wxHero.ctx.setTransform(wxHero.dpr, 0, 0, wxHero.dpr, 0, 0); }
}
function wxFxMake() {
  var w = wxHero.w, h = wxHero.h, parts = [], i, n;
  var k = wxHero.kind;
  if (k === 'rain') {
    n = 74;
    for (i = 0; i < n; i++) parts.push({x: Math.random() * (w + 40) - 20, y: Math.random() * h,
      l: 11 + Math.random() * 17, v: 4.4 + Math.random() * 3.6, a: 0.2 + Math.random() * 0.26,
      big: Math.random() < 0.3});
  } else if (k === 'snow') {
    n = 54;
    for (i = 0; i < n; i++) parts.push({x: Math.random() * w, y: Math.random() * h,
      r: 1.2 + Math.random() * 2.2, v: 0.28 + Math.random() * 0.7, ph: Math.random() * 6.28,
      sw: 0.5 + Math.random() * 1.3, a: 0.68 + Math.random() * 0.32});
  } else if (k === 'sun' || k === 'hot') {
    n = (k === 'hot') ? 26 : 16;
    for (i = 0; i < n; i++) parts.push({x: Math.random() * w, y: Math.random() * h,
      r: (k === 'hot' ? 1.1 : 0.9) + Math.random() * (k === 'hot' ? 2.2 : 1.6),
      v: 0.12 + Math.random() * 0.24, ph: Math.random() * 6.28});
  } else if (k === 'cloud') {
    n = 4;
    for (i = 0; i < n; i++) parts.push({x: Math.random() * w, y: h * (0.12 + Math.random() * 0.5),
      s: 34 + Math.random() * 46, v: 0.1 + Math.random() * 0.16, a: 0.1 + Math.random() * 0.08});
  }
  wxHero.parts = parts;

  /* 강풍 — 바람결 곡선만. 낙엽 | 꽃잎 파티클은 뺐다 (#22505)
     → 무대에는 밤하늘(별·달·유성) | 비(빗줄기) | 눈(눈송이)만 남는다 */
  var gust = [];
  if (wxHero.windy) {
    for (i = 0; i < 5; i++) gust.push({x: Math.random() * w, y: 12 + Math.random() * (h - 24),
      len: 26 + Math.random() * 46, v: 1.6 + Math.random() * 1.6, ph: Math.random() * 6.28, a: 0.1 + Math.random() * 0.12});
  }
  wxHero.gust = gust;
  wxFxLayer(w, h);
}
var WX_SF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round">'
  + '<path d="M12 2.4v19.2"/><path d="M3.7 7.2l16.6 9.6"/><path d="M20.3 7.2L3.7 16.8"/>'
  + '<path d="M12 6.2L9.4 3.9M12 6.2l2.6-2.3M12 17.8l-2.6 2.3M12 17.8l2.6 2.3"/>'
  + '<path d="M6.1 8.6L5.4 5.6M17.9 15.4l.7 3M6.1 15.4l-.7 3M17.9 8.6l.7-3"/></svg>';
function wxFxLayer(w, h) {
  var box = document.getElementById('wx-fx');
  if (!box) return;
  var k = wxHero.kind, html = '', i, x, sZ, t, d, o, sw;
  /* v589 — 눈·비는 TV 영상 안쪽(#tv-wx)에서만 그린다. 로고 주변 무대에는 뿌리지 않는다 */
  if (k === 'rain' || k === 'snow') { box.innerHTML = ''; return; }
  try { box.style.setProperty('--h', (h + 26) + 'px'); } catch (e) {}
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  if (k === 'rain') {
    /* 실제 빗방울 38개 — 크기·속도·투명도를 달리해 자연스러운 시차 낙하 */
    for (i = 0; i < 46; i++) {
      x = rnd(-4, 104).toFixed(1);
      sZ = rnd(1.3, 3.5).toFixed(2);
      t = rnd(1.5, 3.4).toFixed(2);
      d = (-rnd(0, 3.4)).toFixed(2);
      o = rnd(0.5, 0.95).toFixed(2);
      html += '<i class="rd" style="--x:' + x + '%;--s:' + sZ + 'px;--t:' + t + 's;--d:' + d + 's;--o:' + o + '"></i>';
    }
    /* 바닥 물튀김 — 4군데에 작은 동심원 2겹씩 */
    var spots = [11, 34, 61, 84];
    for (i = 0; i < spots.length; i++) {
      html += '<i class="rsp" style="--x:' + spots[i] + '%;--d:' + (-(i * 0.8 + 0.2)).toFixed(1) + 's"></i>';
      html += '<i class="rsp rsp2" style="--x:' + (spots[i] + 2) + '%;--d:' + (-(i * 0.8 + 1.3)).toFixed(1) + 's"></i>';
    }
  } else if (k === 'snow') {
    /* 6각 눈결정 11개 */
    for (i = 0; i < 14; i++) {
      x = rnd(0, 100).toFixed(1);
      sZ = rnd(6.5, 12.5).toFixed(1);
      t = rnd(9, 17).toFixed(1);
      d = (-rnd(0, 14)).toFixed(1);
      o = rnd(0.62, 0.95).toFixed(2);
      sw = rnd(8, 20).toFixed(0);
      html += '<i class="sf sf-c" style="--x:' + x + '%;--s:' + sZ + 'px;--t:' + t + 's;--d:' + d + 's;--o:' + o + ';--sw:' + sw + 'px">' + WX_SF_SVG + '</i>';
    }
    /* 함박눈 송이 26개 — 부드럽게 퍼진 흰 송이, 크기·투명도 제각각 */
    for (i = 0; i < 30; i++) {
      x = rnd(0, 100).toFixed(1);
      sZ = rnd(2.6, 9).toFixed(1);
      t = rnd(7, 15).toFixed(1);
      d = (-rnd(0, 13)).toFixed(1);
      o = rnd(0.5, 0.95).toFixed(2);
      sw = rnd(6, 22).toFixed(0);
      html += '<i class="sf sf-s" style="--x:' + x + '%;--s:' + sZ + 'px;--t:' + t + 's;--d:' + d + 's;--o:' + o + ';--sw:' + sw + 'px"></i>';
    }
    /* 바닥 눈언덕 3겹 — 소복이 쌓여 올라가는 루프 */
    html += '<svg class="sf-bank" viewBox="0 0 200 30" preserveAspectRatio="none" aria-hidden="true">'
      + '<path class="bk1" fill="rgba(232,244,255,.8)" d="M0 15c12-9 26 2 40-5s26-8 40 1 22 11 40 5 30-10 40-3 28 8 40 3v19H0z"/>'
      + '<path class="bk2" fill="rgba(255,255,255,.95)" d="M0 21c14-8 28 5 44-1s28-8 44-2 24 10 42 5 30-7 40-2 18 5 30 3v11H0z"/>'
      + '<path class="bk3" fill="#ffffff" d="M0 25c16-6 34 4 54-1s34-5 54 1 30 6 48 2 26-4 44-1v9H0z"/>'
      + '</svg>';
  }
  box.innerHTML = html;
}
function wxFxStop() {
  if (wxHero.raf) { try { cancelAnimationFrame(wxHero.raf); } catch (e) {} }
  wxHero.raf = 0;
}
function rkHelloVisTop() {
  var lg = document.getElementById('v-log');
  if (!lg) return null;
  var hi = lg.querySelector('.bub.ai.hello');
  if (!hi) return null;
  var hr = hi.getBoundingClientRect();
  var lr = lg.getBoundingClientRect();
  if (!lr.height) return null;
  return Math.max(hr.top, lr.top);
}
function wxFxFrame() {
  var st = document.querySelector('.wx-stage');
  var hd = document.querySelector('.top');
  var helloTop = rkHelloVisTop();
  if (!st) return;
  if (hd && helloTop !== null && st.parentNode) {
    var pz = st.parentNode.getBoundingClientRect();
    var top = Math.round(hd.getBoundingClientRect().bottom + 2);
    var bot = Math.round(helloTop - 8);
    if (bot - top < 64) bot = top + 64;
    st.style.top = (top - Math.round(pz.top)) + 'px';
    st.style.bottom = 'auto';
    st.style.height = (bot - top) + 'px';
  }
  var love = document.querySelector('.love-stage');
  if (love) {
    /* v48(#24622) — 무대 바닥선이 인사말 카드 위로 내려오면 우산 쓴 두 사람이 카드 글씨를 덮었다.
       화면 높이 | 글씨 크기에 따라 무대가 내려가도 캐릭터는 늘 카드 위 6px 위에서만 걷게 잡아 준다.
       v51(#25535) — 대화가 몇 줄 쌓여 로그를 스크롤하면 인사 카드가 로그 밖으로 올라가는데,
       그때의 rect(화면 밖 좌표)로 자리를 잡아 캐릭터가 로고 위 전광판까지 떠오르던 문제.
       ① 로그 밖으로 스크롤된 카드는 계산에서 빼고(보이는 로그 위쪽 경계를 쓴다)
       ② 위로는 로고(orb)·전광판 아래, 아래로는 무대 바닥선까지만 오르게 가둔다. */
    var baseLt = st.offsetTop + st.offsetHeight - 24;   /* 무대 바닥선(기본 자리) */
    var minLt = st.offsetTop + 2;
    try {
      var orbEl = st.parentNode ? st.parentNode.querySelector('.orb') : null;
      if (orbEl && st.parentNode) {
        var orbBot = Math.round(orbEl.getBoundingClientRect().bottom - st.parentNode.getBoundingClientRect().top + 2);
        if (orbBot > minLt) minLt = orbBot;
      }
    } catch (e) {}
    var lt = baseLt;
    if (helloTop !== null && st.parentNode) {
      var cardTop = helloTop - st.parentNode.getBoundingClientRect().top;
      if (cardTop > 0 && lt + 26 > cardTop - 6) lt = Math.round(cardTop - 32);
    }
    if (minLt > baseLt) minLt = baseLt;                  /* 무대가 짧아도 바닥선 밖으로는 */

    if (lt < minLt) lt = minLt;                          /* 로고·전광판 위로는 절대 */
    if (lt > baseLt) lt = baseLt;                        /* 무대 바닥선 아래로도 절대 */
    love.style.top = lt + 'px';
  }
  var beach = document.querySelector('.beach');
  if (beach) beach.style.top = (st.offsetTop + st.offsetHeight - 24) + 'px';
  wxFxResize();
  wxFxMake();
}
function wxFxStart(kind, now) {
  var cv = document.getElementById('wx-canvas');
  if (!cv || !cv.getContext) return;
  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  wxHero.cv = cv;
  wxHero.ctx = cv.getContext('2d');
  wxHero.hot = !!(now && now.temp >= 28);
  wxHero.windy = !!(now && now.wind >= 7);
  if (kind === 'sun' && wxHero.hot) kind = 'hot';     /* 28℃ 이상은 강렬한 황금빛 햇살 */
  /* 밤의 맑은[뜨거운] 하늘엔 해가 없다 — 금빛 햇살 대신 달·별이 무대를 맡는다 */
  if (wxHero.part === 'night' && (kind === 'sun' || kind === 'hot')) kind = '';
  wxHero.kind = reduce ? '' : kind;
  /* 비·눈·흐린 밤엔 달·별을 구름에 은은하게 가린다(밤하늘 테마 쪽 CSS) */
  var stg = document.querySelector('.wx-stage');
  if (stg && stg.classList) {
    try { stg.classList.toggle('wx-overcast', kind === 'rain' || kind === 'snow' || kind === 'cloud'); } catch (e) {}
    /* v62(#27713) — 하늘 구름(낮 뭉게구름 · 흐린 밤 밤구름)을 날씨에 맞춰 켠다 */
    try { stg.setAttribute('data-sky', kind || 'clear'); } catch (e) {}
  }
  var beach = document.getElementById('beach');
  if (beach) beach.hidden = !(wxHero.hot && !reduce);  /* 뜨거운 날만 해변 연출 */
  var ls = document.getElementById('love-stage');
  if (ls) {                                 /* 산책 캐릭터도 날씨에 맞춰 소품을 바꾼다 */
    var cls = 'love-stage';
    if (kind === 'rain') cls += ' w-rain';
    else if (kind === 'snow') cls += ' w-snow';
    else if (kind === 'hot') cls += ' w-hot';
    else if (kind === 'cloud') cls += ' w-cloud';
    else cls += ' w-clear';
    if (wxHero.windy) cls += ' w-wind';
    /* 계절 옷차림 — 겨울(12~2월 | 10℃ 이하)은 코트, 봄(3~5월 | 14~24℃)은 화사한 파스텔 */
    var mo = new Date().getMonth() + 1;
    var tp = (now && typeof now.temp === 'number') ? now.temp : null;
    if (tp !== null && tp <= 10) cls += ' w-winter';
    else if (tp !== null && tp >= 25) cls += ' w-summer';
    else if (mo === 12 || mo <= 2) cls += ' w-winter';
    else if (mo >= 6 && mo <= 8) cls += ' w-summer';
    else if (mo >= 9 && mo <= 11 || (tp !== null && tp < 14)) cls += ' w-autumn';
    else if ((mo >= 3 && mo <= 5) || (tp !== null && tp >= 14 && tp < 24)) cls += ' w-spring';
    if (loveLookB) cls += ' w-look-b';                  /* 26초마다 다른 코디로 갈아입는다 */
    ls.className = cls;
    if (!window.__loveLookT) {                          /* 방향이 바뀌는 26초마다 옷 색을 바꾼다 */
      window.__loveLookT = setInterval(function () {
        loveLookB = !loveLookB;
        var el = document.getElementById('love-stage');
        if (el) el.classList.toggle('w-look-b', loveLookB);
      }, 26000);
    }
  }
  wxFxFrame();
  wxFxStop();
  try { rkBootReveal(); } catch (e) {}   /* v62 — 옷·날씨가 다 갖춰진 뒤 무대를 부드럽게 보여 준다 */
  if (!wxHero.kind) { try { wxHero.ctx.clearRect(0, 0, wxHero.w, wxHero.h); } catch (e) {} return; }
  /* 비·눈은 CSS 파티클이 그린다 — 바람결(gust)이 없으면 캔버스 루프도 돌리지 않는다 */
  if ((wxHero.kind === 'rain' || wxHero.kind === 'snow') && !wxHero.windy) { return; }
  wxHero.last = 0;
  wxHero.raf = requestAnimationFrame(wxFxTick);
}
function wxFxTick(ts) {
  wxHero.raf = requestAnimationFrame(wxFxTick);
  if (ts - wxHero.last < 32) return;                      /* 30fps — 배터리 부담 없이 */
  wxHero.last = ts;
  var ctx = wxHero.ctx, w = wxHero.w, h = wxHero.h, i, p, k = wxHero.kind;
  if (!ctx) return;
  if (document.body.classList.contains('chatting') || document.body.classList.contains('details-open')) {
    ctx.clearRect(0, 0, w, h);
    return;
  }
  ctx.clearRect(0, 0, w, h);
  /* v589 — 로고 주변 무대의 눈·비 캔버스 효과는 걷었다(눈·비는 TV 영상 안쪽에서만) */
  if (k === 'rain' || k === 'snow') { return; }

  if (k === 'sun' || k === 'hot') {
    var g = ctx.createRadialGradient(w * 0.78, h * 0.12, 0, w * 0.78, h * 0.12, Math.max(w, h) * (k === 'hot' ? 0.95 : 0.78));
    g.addColorStop(0, k === 'hot' ? 'rgba(255, 190, 70, 0.44)' : 'rgba(255, 208, 110, 0.28)');
    g.addColorStop(0.42, k === 'hot' ? 'rgba(255, 205, 96, 0.20)' : 'rgba(255, 214, 130, 0.11)');
    g.addColorStop(1, 'rgba(255, 214, 130, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (i = 0; i < wxHero.parts.length; i++) {
      p = wxHero.parts[i];
      p.y -= p.v; p.ph += 0.02;
      if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
      var tw = 0.45 + 0.55 * Math.abs(Math.sin(p.ph));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255, ' + (k === 'hot' ? '168, 54' : '196, 92') + ', '
        + ((k === 'hot' ? 0.5 : 0.35) * tw).toFixed(3) + ')';
      ctx.arc(p.x + Math.sin(p.ph) * 3, p.y, p.r, 0, 6.2832);
      ctx.fill();
      if (k === 'hot') {                       /* 뜨거운 날 빛망울 */
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255, 226, 158, ' + (0.4 * tw).toFixed(3) + ')';
        ctx.arc(p.x + Math.sin(p.ph) * 3, p.y, p.r * 0.5, 0, 6.2832);
        ctx.fill();
      }
    }
    wxFxGust(ctx, w, h);
    return;
  }

  if (k === 'cloud') {
    for (i = 0; i < wxHero.parts.length; i++) {
      p = wxHero.parts[i];
      p.x += p.v;
      if (p.x - p.s > w) p.x = -p.s;
      var rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s);
      rg.addColorStop(0, 'rgba(255, 255, 255, ' + p.a.toFixed(3) + ')');
      rg.addColorStop(0.6, 'rgba(236, 240, 248, ' + (p.a * 0.7).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(236, 240, 248, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, 6.2832);
      ctx.fill();
    }
    wxFxGust(ctx, w, h);
    return;
  }

  if (k === 'rain') {
    ctx.lineCap = 'round';
    /* 카드 윗선 부근 물방울이 튀는 자국 */
    if (!wxHero.splash) wxHero.splash = [];
    for (i = 0; i < wxHero.parts.length; i++) {
      p = wxHero.parts[i];
      p.y += p.v; p.x -= p.v * 0.34;
      if (p.y > h + 14) {
        if (Math.random() < 0.5) wxHero.splash.push({x: p.x, y: h - 1, r: 0.6, a: 0.34});
        p.y = -12; p.x = Math.random() * (w + 80) - 10;
      }
      if (p.x < -14) p.x = w + 12;
      var g2 = ctx.createLinearGradient(p.x, p.y, p.x + p.l * 0.34, p.y - p.l);
      g2.addColorStop(0, 'rgba(150, 200, 226, 0)');
      g2.addColorStop(0.45, 'rgba(120, 178, 210, ' + (p.a * 0.9).toFixed(3) + ')');
      g2.addColorStop(1, 'rgba(196, 235, 245, ' + (p.a * 0.55).toFixed(3) + ')');
      ctx.beginPath();
      ctx.strokeStyle = g2;
      ctx.lineWidth = p.big ? 1.7 : 1.15;
      ctx.moveTo(p.x + p.l * 0.34, p.y - p.l);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    /* 튀는 물방울 — 잠깐 퍼졌다 사라진다 */
    for (i = wxHero.splash.length - 1; i >= 0; i--) {
      var sp = wxHero.splash[i];
      sp.r += 0.45; sp.a -= 0.035;
      if (sp.a <= 0) { wxHero.splash.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(120, 178, 210, ' + sp.a.toFixed(3) + ')';
      ctx.lineWidth = 0.9;
      ctx.ellipse(sp.x, sp.y, sp.r, sp.r * 0.42, 0, 0, 6.2832);
      ctx.stroke();
    }
    if (wxHero.splash.length > 26) wxHero.splash.splice(0, wxHero.splash.length - 26);
    wxFxGust(ctx, w, h);
    return;
  }

  if (k === 'snow') {
    for (i = 0; i < wxHero.parts.length; i++) {
      p = wxHero.parts[i];
      p.y += p.v; p.ph += 0.016;
      p.x += Math.sin(p.ph) * p.sw * 0.5;
      if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 8; else if (p.x > w + 10) p.x = -8;
      /* 부드러운 흰 빛무리 + 또렷한 송이 — 연분홍 바탕에서도 눈으로 보이게 */
      var halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.6);
      halo.addColorStop(0, 'rgba(255, 255, 255, ' + p.a.toFixed(3) + ')');
      halo.addColorStop(0.42, 'rgba(242, 249, 255, ' + (p.a * 0.62).toFixed(3) + ')');
      halo.addColorStop(1, 'rgba(232, 243, 255, 0)');
      ctx.beginPath();
      ctx.fillStyle = halo;
      ctx.arc(p.x, p.y, p.r * 2.6, 0, 6.2832);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(1, p.a + 0.1).toFixed(3) + ')';
      ctx.arc(p.x, p.y, p.r * 0.72, 0, 6.2832);
      ctx.fill();
      /* 큰 송이엔 작은 반짝임 */
      if (p.r > 2.6) {
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (p.a * 0.9).toFixed(3) + ')';
        ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.3, 0, 6.2832);
        ctx.fill();
      }
    }
    wxFxGust(ctx, w, h);
  }
}
function wxFxGust(ctx, w, h) {
  var list = wxHero.gust || [], i, p;
  if (!list.length) return;
  for (i = 0; i < list.length; i++) {
    p = list[i];
    p.x += p.v; p.ph += 0.05;
    if (p.x - p.len > w + 20) { p.x = -p.len - 20; p.y = 12 + Math.random() * (h - 26); }
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(226, 246, 255, ' + p.a.toFixed(3) + ')';
    ctx.lineWidth = 1.2;
    ctx.moveTo(p.x - p.len, p.y + Math.sin(p.ph) * 2.4);
    ctx.quadraticCurveTo(p.x - p.len * 0.45, p.y - 3.2, p.x, p.y + Math.sin(p.ph + 1.4) * 2);
    ctx.stroke();
  }
}
function wxIpLocate(cb) {
  var done = false;
  function fin(v) { if (done) return; done = true; if (cb) cb(v || null); }
  setTimeout(function () { fin(null); }, 2500);
  try {
    fetch('https://ipwho.is/', {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || j.success === false || !j.latitude || !j.longitude) { fin(null); return; }
        fin({lat: j.latitude, lng: j.longitude, city: wxAreaKo(j.city) || '현재 위치'});
      }).catch(function () { fin(null); });
  } catch (e) { fin(null); }
}
function wxHeroBegin() {
  if (!document.getElementById('wx-canvas')) return;
  wxThemeApply();                                   /* 시각 테마를 날씨보다 먼저 깔아 둔다 */
  if (!window.__wxPartT) window.__wxPartT = setInterval(wxThemeApply, 60000);
  try {
    document.addEventListener('visibilitychange', function () { if (!document.hidden) wxThemeApply(); });
  } catch (e) {}
  var DEF = {lat: 37.3217, lng: 126.831, city: '안산'};
  function apply(lat, lng, city) {
    if (city) { wxHero.area = city; }
    wxHeroWeather(lat, lng);
    if (!city) wxHeroAreaSet(lat, lng);   /* 동네 이름을 모를 때만 역지오코딩 */
  }
  apply(DEF.lat, DEF.lng, DEF.city);
  try {
    if (!navigator.geolocation) {
      wxIpLocate(function (v) { if (v) apply(v.lat, v.lng, v.city); });
      return;
    }
    function geo() {
      navigator.geolocation.getCurrentPosition(function (p) {
        apply(p.coords.latitude, p.coords.longitude, '');
        /* 촬영 사진 타임마크가 쓸 좌표로 남겨 둔다 — 위치를 허용한 고객이면 사진에 동네 이름까지 새겨진다 */
        try { wmGeo.lat = String(p.coords.latitude.toFixed(6)); wmGeo.lng = String(p.coords.longitude.toFixed(6)); } catch (e) {}
      }, function () {
        wxIpLocate(function (v) { if (v) apply(v.lat, v.lng, v.city); });
      }, {timeout: 6000, maximumAge: 600000});
    }
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({name: 'geolocation'}).then(function (st) {
        if (st && st.state === 'granted') geo();
        else wxIpLocate(function (v) { if (v) apply(v.lat, v.lng, v.city); });   /* 묻지 않고 대략 위치 */
      }).catch(function () {
        wxIpLocate(function (v) { if (v) apply(v.lat, v.lng, v.city); });
      });
    } else {
      geo();
    }
  } catch (e) {}
}
try {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rkBootStart);
  else rkBootStart();
  /* v548 — 문서가 아직 읽히는 중이면 걷지 않는다(덜 만들어진 화면이 보인다). 읽기가 끝나면 바로 걷는다 */
  setTimeout(function () {
    try { if (document.readyState !== 'loading') rkBootReveal(); } catch (e) {}
  }, 1800);
} catch (e) {}
try {
  window.addEventListener('resize', function () { if (wxHero.kind) wxFxFrame(); });
} catch (e) {}
function wxGeoJson(q, ms, cb) {
  var done = false, timer = null, ctl = null;
  function finish(v) {
    if (done) return;
    done = true;
    try { clearTimeout(timer); } catch (e) {}
    if (cb) cb(v || null);
  }
  timer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} finish(null); }, ms || 5000);
  try {
    var opt = {};
    if (window.AbortController) { ctl = new AbortController(); opt.signal = ctl.signal; }
    fetch(wxGeoUrl(q), opt).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { finish(j); }).catch(function () { finish(null); });
  } catch (e) { finish(null); }
}
function wxFindCoord(name, cb) {
  var hit = WX_PLACES[name];
  if (hit) { cb({name: name, lat: hit[0], lng: hit[1]}); return; }
  wxGeoJson(name, 5000, function (j) {
    var fs = (j && j.features) || [], pick = null;
    for (var i = 0; i < fs.length; i++) {
      var p = fs[i].properties || {};
      if (p.countrycode && p.countrycode !== 'KR') continue;
      if (String(p.name || '').indexOf(name) !== 0) continue;
      if (!pick) pick = fs[i];
      if (p.type === 'city' || p.type === 'district' || p.type === 'state') { pick = fs[i]; break; }
    }
    var c = pick && pick.geometry && pick.geometry.coordinates;
    if (!c || c.length < 2) { cb(null); return; }
    cb({name: name, lat: c[1], lng: c[0]});
  });
}
var WX_PLACE_KEYS = null;
function wxPlaceIn(low) {
  if (!WX_PLACE_KEYS) {
    WX_PLACE_KEYS = [];
    for (var k in WX_PLACES) if (Object.prototype.hasOwnProperty.call(WX_PLACES, k)) WX_PLACE_KEYS.push(k);
    WX_PLACE_KEYS.sort(function (a, b) { return b.length - a.length; });
  }
  for (var i = 0; i < WX_PLACE_KEYS.length; i++) {
    if (low.indexOf(WX_PLACE_KEYS[i]) >= 0) return WX_PLACE_KEYS[i];
  }
  return '';
}
var LIFE_TAIL = '필요한 것이 있으면 말씀해 주세요.';
var LIFE_CLOSE = '더 필요한 게 있으면 편하게 말씀해 주세요.';
var RK_LIFE_PLACE_RE = /약국|병원|의원|응급실|편의점|주유소|충전소|카페|커피|식당|맛집|음식점|마트|슈퍼|은행|ATM|화장실|세차|빨래방|세탁|숙소|모텔|호텔|여관|펜션|철물점|공구상|노래방|주차장|휴게소|나들목|IC\b|저수지|낚시터|약사|처방/i;
var BIZ_TAIL = ' 특장차(윙바디·탑차·특수차 등) 여부, 적재 여부(빈 차 / 적재 중량), 위험물 차량 여부를 알려 주시고, 미끄러짐·진흙 등은 윈치만 사용할 수도 있으니 실제 장비 사용 여부(윈치만 / 크레인+윈치 / 미사용)도 다시 확인해 주세요.\n\n자세한 설명이 필요하시면 전화 상담으로 자세하게 안내받으실 수 있습니다.\n전화 연결해 드릴까요?';
function wxSkyWord(code) {
  if (code >= 95) return '천둥번개';
  if (code === 45 || code === 48) return '안개';
  if (code >= 71 && code <= 86) return '눈';
  return '비';
}
function wxAnswerText(place, d, tomorrow) {
  var head = ' ' + (place ? '지금 ' + place + '은 ' : '지금 계신 곳은 ') + d.temp + '℃, ' + d.label + '입니다.';
  if (Math.abs((d.feels == null ? d.temp : d.feels) - d.temp) >= 2) head += ' (체감 ' + d.feels + '℃)';
  var out = [head];
  var one = [];
  if (d.hi != null && d.lo != null) one.push('오늘 최고 ' + d.hi + '℃ / 최저 ' + d.lo + '℃');
  if (d.pop != null) one.push('강수 확률 ' + d.pop + '%');
  if (one.length) out.push('• ' + one.join(' · '));
  /* v608 (#94400) — 사장님 지시: 기온·하늘상태와 함께 **미세먼지**도 반드시 말한다 */
  var air = [];
  try {
    if (d.aqi != null) { var g = wxAirGrade(d.aqi); if (g) air.push('미세먼지 ' + g.label); }
    if (d.pm10 != null) air.push('PM10 ' + d.pm10);
    if (d.pm25 != null) air.push('초미세 ' + d.pm25);
  } catch (eAir) {}
  if (air.length) out.push('• ' + air.join(' · ') + (d.pm10 != null || d.pm25 != null ? ' ㎍/㎥' : ''));
  if (tomorrow && d.hi2 != null && d.lo2 != null) out.push('• 내일 ' + (d.code2 != null ? wxLabel(d.code2) + ' · ' : '') + '최고 ' + d.hi2 + '℃ / 최저 ' + d.lo2 + '℃');
  out.push('• ' + (d.bad
    ? wxSkyWord(d.code) + ' — 악천후 할증(30%) 대상입니다.'
    : '비·눈·안개 없음 — 악천후 할증 대상 아닙니다.'));
  out.push(LIFE_TAIL);
  return out.join('\n');
}
function appendWxLocAction(bub) {
  if (!bub) return;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'bub-act';
  b.textContent = ' 현재 위치로 확인';
  b.onclick = function () {
    b.disabled = true;
    b.classList.add('done');
    b.textContent = ' 위치 확인함';
    replyWeather('날씨');
  };
  row.appendChild(b);
}
function replyWeather(low) {
  var place = wxPlaceIn(String(low || ''));
  var tomorrow = /내일|모레/.test(String(low || ''));
  /* v608 (#94400) — 위치를 못 잡아도 날씨는 반드시 실제 값으로 답한다.
     (예전에는 위치가 없으면 \"기상 정보를 불러오지 못했어요\"로 끝나 사장님이 \"날씨 정보를 가져오는 데
      문제가 있는 것 같아요\"라는 답을 받았다) */
  var FB = (typeof RK_WX_FALLBACK !== 'undefined') ? RK_WX_FALLBACK : { lat: 37.3345, lng: 126.8636, name: '부곡동' };

  /* 좌표 → 기상 + 대기질(미세먼지)까지 모아 한 번에 답한다 */
  function answerAt(bub, lat, lng, name, noGeo) {
    wxQuery(lat, lng, function (d) {
      var done = false;
      function put(air) {
        if (done) return;
        done = true;
        if (air && d) {
          try { if (d.aqi == null) d.aqi = air.aqi; if (d.pm10 == null) d.pm10 = air.pm10; if (d.pm25 == null) d.pm25 = air.pm25; } catch (eA0) {}
        }
        if (!d) {
          setBubText(bub, ' 기상 정보를 불러오지 못했어요. 잠시 뒤 다시 여쭤봐 주시거나 ‘안산 날씨’처럼 지역명을 말씀해 주세요.\n' + LIFE_TAIL);
          appendWxLocAction(bub);
          return;
        }
        var t = wxAnswerText(name || '', d, tomorrow);
        if (noGeo) t += '\n• 위치(GPS)를 확인하지 못해 ' + (FB.name || '부곡동') + ' 기준으로 알려 드렸습니다.';
        setBubText(bub, t);
        /* 4채널(빈 칸·2번 칸)에 기상 카드도 함께 띄운다 */
        try { if (window.rkWeatherCard) window.rkWeatherCard(); } catch (eWC0) {}
        /* 대문 20채널 버스에도 날씨를 알린다 */
        try { if (window.rkDispatchBus) window.rkDispatchBus.emit('weather', { temp: d.temp, label: d.label }); } catch (eWC1) {}
      }
      var airT = setTimeout(function () { put(null); }, 2600);
      try { wxAirQuery(Number(lat), Number(lng), function (a) { try { clearTimeout(airT); } catch (eC) {} put(a); }); }
      catch (eAir) { try { clearTimeout(airT); } catch (eC2) {} put(null); }
    });
  }

  if (place) {
    var b1 = addBub('ai', ' ' + place + ' 날씨를 확인하고 있습니다…');
    wxFindCoord(place, function (g) {
      if (!g) {
        setBubText(b1, ' ‘' + place + '’ 위치를 찾지 못했어요. ‘안산 날씨’처럼 시 | 군 이름으로 다시 말씀해 주시겠어요?\n' + LIFE_TAIL);
        return;
      }
      answerAt(b1, g.lat, g.lng, place, false);
    });
    return;
  }
  if (lastLat && lastLng) {
    var b2 = addBub('ai', ' 현재 위치 날씨를 확인하고 있습니다…');
    answerAt(b2, lastLat, lastLng, '', false);
    return;
  }
  var b3 = addBub('ai', ' 위치를 확인해 날씨를 알려 드릴게요…');
  var settled = false;
  function useFallback() {
    if (settled) return;
    settled = true;
    answerAt(b3, FB.lat, FB.lng, FB.name || '부곡동', true);
  }
  try {
    findMyLocation(function (ok) {
      if (settled) return;
      if (ok && lastLat && lastLng) { settled = true; answerAt(b3, lastLat, lastLng, '', false); return; }
      useFallback();
    });
  } catch (eGeo0) { useFallback(); }
  /* GPS 가 오래 걸리면(3.5초) 기본 좌표로 먼저 답한다 — 빈손으로 돌려보내지 않는다 */
  setTimeout(useFallback, 3500);
}
function riskNotesFor(low) {
  var n = [];
  if (/고속도로|본선|갓길|터널|갓길/.test(low)) n.push('고속도로 본선 | 갓길 작업은 10% 할증에 안전 통제 인력이 필요해 사전 협의 대상입니다.');
  if (/적재|짐|만재|화물|편하중/.test(low)) n.push('적재 상태(만재 | 편하중 | 적재물 고정)에 따라 작업 난이도와 요금이 달라질 수 있습니다. 화물차 적재물 배상 특약에 가입되어 있지 않으면 적재물 보상은 어렵습니다. ' + RECOVER_NOTE + ' ' + ITEMIZE_NOTE);
  if (/지하|주차장|진입\s*불가|좁은|골목|경사|논밭|비포장|산길|야산|진입로/.test(low)) n.push('지하주차장 | 논밭 | 경사 | 비포장 진입로는 윈치 | 크레인 사용과 작업 난이도에 따라 추가 요금이 발생할 수 있습니다.');
  if (/특장|탑차|윙바디|냉동|크레인차|사다리차|버큠/.test(low)) n.push('특수용도형 화물차(특장차)는 적재함 | 상부 구조물 때문에 추가 요금과 사전 협의가 필요합니다.');
  if (/하체|에어\s*공급|에어백|챔버|서스펜션|리프트|하부/.test(low)) n.push('하체작업(에어공급 | 챔버해제 등)은 국토교통부 표준요금표 기준으로 1건만 기본 적용해 기본 견인 | 구난 요금에 합산합니다. ' + RK_HB_NOTICE);
  if (/위험|전복|추락|침수|화재/.test(low)) n.push('위험 지역 | 전복 | 침수 현장은 안전 확보 후 사전 협의로 요금을 확정합니다.');
  return n;
}
var lastDetail = null;
function needsDetail(text) {
  var t = String(text || '');
  var bullets = (t.match(/(^|\n)\s*[ | •]/g) || []).length;
  return t.length > 240 || bullets >= 4;
}
function briefText(text) {
  var sents = splitSentences(String(text || '').replace(/\n+/g, ' ')).filter(function (x) { return x.replace(/\s/g, '').length > 1; });
  var out = [];
  for (var i = 0; i < sents.length && out.length < 3; i++) out.push(sents[i]);
  return out.join(' ') || String(text || '');
}
function appendDetailButton(bub) {
  if (!bub) return null;
  /* v44(#23956) — 이 답변이 직접 만든 상세 내용이 있을 때만 버튼을 단다.
     (지난 질문의 요금 상세를 물려받아 엉뚱한 3구간이 나오던 문제를 막는다) */
  var d = lastDetail;
  if (!d || !(d.full || d.kind === 'fee')) return null;
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'bub-act detail';
  b.textContent = ' 자세히 보기';
  b.onclick = function () {
    showDetail(d);
    b.disabled = true;
    b.classList.add('done');
    b.textContent = ' 자세히 안내함';
  };
  row.appendChild(b);
  return b;
}
function showDetail(detail) {
  var d = detail || lastDetail;
  if (!d) return;
  lastDetail = null;
  if (d.kind === 'fee') {
    var f = FEE[d.sec - 1], tc = timeContext(), cond = d.cond || {};
    var head = '정확한 요금 산정을 위해 아래 조건을 반영합니다\n';
    head += '• 차량: ' + (d.label ? d.label + ' → ' : '') + f.name + ' (' + f.range + ')\n';
    if (cond.load === 1) head += '• 적재: 적재 중(화물 | 짐) → 작업 난이도 현장 확인\n';
    else if (cond.load === 2) head += '• 적재: 적재중량 30% 이상' + (d.sec === 5 ? ' → 30% 할증' : ' → 12톤 이상(5구간)만 30% 할증, 이 구간은 현장 협의') + '\n';
    if (cond.special) head += '• 특장차: 특수용도형 → 30% 할증(상부 구조물 | 작업 난이도 협의)\n';
    if (cond.hwy) head += '• 고속도로 본선: 10% 할증\n';
    if (cond.wx) head += '• 악천후: 30% 할증\n';
    head += '• 현재 시각: ' + tc.label + ' → ' + surgeNow(tc) + '\n';
    var miss = [];
    if (!cond.load) miss.push('적재 여부');
    if (!cond.special) miss.push('특장차 여부');
    if (!cond.hwy) miss.push('고속도로 여부');
    if (miss.length) head += '• 확인: ' + miss.join(' | ') + '를 말씀해 주시면 바로 합산해 드립니다\n';
    var full = head + '\n' + feeText(d.sec, d.crane);
    if (d.risk && d.risk.length) full += '\n' + d.risk.join('\n');
    var bub = addBub('ai', full);
    appendFeeActions(bub, d.sec, d.crane, d.risk, null,
      quoteFeeModel({sec: d.sec, km: d.km || 0, cond: d.cond || {}, label: d.label || '', withCrane: d.crane, hbn: hbCount(qctx())}));
    appendCalcButton(bub, d.sec);
    say('상세 요금표를 화면에 보여 드렸어요. 정확한 금액은 1599-4984로 확인해 주세요.', null, true);
    return;
  }
  addBub('ai', d.full);
  say('자세한 안내를 화면에 보여 드렸어요. 더 궁금한 점은 1599-4984로 문의해 주세요.', null, true);
}
function reply(text, tip) {
  if (needsDetail(text) || tip) {
    lastDetail = {kind: 'text', full: String(text)};
    var brief = briefText(text) + (tip ? '\n ' + tip : '');
    var bub = addBub('ai', brief + '\n\n더 자세히 안내해 드릴까요?');
    appendDetailButton(bub);
    say(brief);
    return;
  }
  addBub('ai', text);
  say(text);
}
function askCar(extra, craneQ) {
  awaiting = 'price';
  priceCrane = !!craneQ;
  vsState('');
  reply('어떤 차량이신가요? 승용차 | 1톤 | 5톤 | 대형트럭처럼 말씀해 주시면 국토교통부 표준요금으로 바로 안내해 드립니다.' + (extra || ''));
}
var FEE5 = [[10, [72200, 100300, 128000, 154400, 174500]], [15, [84000, 117000, 154600, 188300, 216200]], [20, [95600, 133800, 171300, 209600, 242500]], [25, [107400, 150500, 191500, 235300, 274100]], [30, [119100, 167200, 211600, 261000, 305700]], [35, [130900, 184000, 228700, 282800, 332600]], [40, [142700, 200700, 250000, 310000, 366000]], [45, [154400, 217500, 271200, 337100, 399400]], [50, [166200, 234200, 287600, 357900, 425100]], [55, [177900, 250900, 311500, 388500, 462600]], [60, [189700, 267700, 324400, 405000, 482900]], [65, [201500, 284300, 347200, 434000, 518700]], [70, [213200, 301000, 366600, 458800, 549200]], [75, [225000, 317800, 384400, 481500, 577200]], [80, [236700, 334500, 407200, 510600, 613000]], [85, [245000, 351200, 420500, 527600, 633900]], [90, [256600, 368000, 443300, 556700, 669700]], [95, [266400, 384700, 457400, 574600, 691800]], [100, [277800, 401500, 480500, 604200, 728200]]];
var HB_FEE = [36800, 47700, 66100, 80600, 104000];
var WINCH_FEE = [65300, 97400, 149800, 211200, 321900];
var CRANE_HOUR = [40800, 60900, 93600, 132000, 201200];
var DOLLY_FEE = 77000;
var BIZ_KEY = 'rk_biz_stamp';
var RK_SEAL = false;
var RK_FOOT = '';
var RK_CONTACT = '';
function calcGet(id) { return document.getElementById(id); }
function won0(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
function round100(n) { return Math.round(n / 100) * 100; }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function calcStampNow() {
  var d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
         ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function calcDateHint() {
  var now = new Date();
  var p = function (n) { return (n < 10 ? '0' : '') + n; };
  var day = ['일', '월', '화', '수', '목', '금', '토'][now.getDay()];
  var dEl = calcGet('c-date'), tEl = calcGet('c-time');
  var dHint = document.getElementById('c-date-now');
  var tHint = document.getElementById('c-time-now');
  var dv = dEl ? String(dEl.value || '') : '';
  var tv = tEl ? String(tEl.value || '') : '';
  if (dHint) dHint.textContent = dv
    ? ('선택 ' + dv.replace(/-/g, '.'))
    : ('오늘 ' + now.getFullYear() + '.' + p(now.getMonth() + 1) + '.' + p(now.getDate()) + ' (' + day + ') 기준');
  if (tHint) tHint.textContent = tv
    ? ('선택 ' + tv)
    : ('지금 ' + p(now.getHours()) + ':' + p(now.getMinutes()) + ' · 비우면 지금 시각');
}
function calcStampFrom(day, hm) {
  var d = String(day || '').replace(/^\s+|\s+$/g, '').slice(0, 10);
  var t = String(hm || '').replace(/^\s+|\s+$/g, '').slice(0, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) d = '';
  if (!/^\d{2}:\d{2}$/.test(t)) t = '';
  if (!d && !t) return calcStampNow();
  if (d && t) return d + ' ' + t;
  if (d) return d;
  return calcStampNow().slice(0, 10) + ' ' + t;
}
function kmTxt(km) { return String(Math.round(km * 10) / 10); }
function bizLoad() {
  try { var raw = localStorage.getItem(BIZ_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function bizGet(k) {
  var b = bizLoad();
  return (b && b[k]) ? String(b[k]).trim() : '';
}
function bizName() {
  var b = bizLoad();
  return (b && b.name) ? b.name : '렉카연대';
}
function bizTel() {
  var b = bizLoad();
  return (b && b.tel) ? b.tel : '1599-4984 | 010-4949-1079';
}
function bizTradeLine() {
  var t = bizGet('type'), s = bizGet('item');
  if (t && s) return '업태 ' + t + ' | 종목 ' + s;
  if (t) return '업태 ' + t;
  if (s) return '종목 ' + s;
  return '';
}
function bizLines() {
  var b = bizLoad();
  if (!b) return ['렉카연대', '1599-4984'];
  var l = [];
  l.push(b.name ? b.name : '렉카연대');
  if (b.no) l.push('사업자등록번호 ' + b.no);
  if (b.ceo) l.push('대표 ' + b.ceo);
  if (b.mgr) l.push('담당자 ' + b.mgr);
  if (b.addr) l.push('소재지 ' + b.addr);
  var tr = bizTradeLine();
  if (tr) l.push(tr);
  if (b.tel) l.push('연락처 ' + b.tel);
  return l.length ? l : ['렉카연대', '1599-4984'];
}
function bizBoxLines() {
  var b = bizLoad();
  if (!b) return [];
  var l = [];
  if (b.no) l.push('사업자등록번호 ' + b.no);
  l.push('상호 ' + (b.name || '렉카연대'));
  if (b.ceo) l.push('대표자 ' + b.ceo);
  if (b.type) l.push('업태 ' + b.type);
  if (b.item) l.push('종목 ' + b.item);
  if (b.addr) l.push('소재지 ' + b.addr);
  return l;
}
function bizTextBlock() {
  var b = bizLoad();
  if (!b) return ['작성: 렉카연대 | 1599-4984', '문의 1599-4984 | 010-4949-1079'];
  var sl = bizLines(), out = ['작성: ' + sl[0]], i;
  for (i = 1; i < sl.length; i++) out.push('• ' + sl[i]);
  if (!b.tel) out.push('문의 1599-4984 | 010-4949-1079');
  return out;
}
var BIZ_FIELDS = ['name', 'ceo', 'mgr', 'no', 'tel', 'addr', 'type', 'item'];
function bizFillOne(prefix, b) {
  for (var i = 0; i < BIZ_FIELDS.length; i++) {
    var el = calcGet(prefix + BIZ_FIELDS[i]);
    if (el) el.value = b[BIZ_FIELDS[i]] || '';
  }
}
function bizFillForm() {
  var b = bizLoad() || {};
  bizFillOne('bz-', b);
  bizFillOne('bz2-', b);
}
function bizCollect(prefix) {
  var v = {};
  for (var i = 0; i < BIZ_FIELDS.length; i++) {
    var el = calcGet(prefix + BIZ_FIELDS[i]);
    v[BIZ_FIELDS[i]] = el ? String(el.value || '').replace(/^\s+|\s+$/g, '') : '';
  }
  return v;
}
function bizStateAt(id, msg, err) {
  var el = calcGet(id);
  if (!el) return;
  el.textContent = msg || '';
  el.style.color = err ? '#dc2626' : '';
}
function bizState(msg, err) { bizStateAt('bz-state', msg, err); }
function bizSaveFrom(prefix) {
  var stId = prefix + 'state';
  var other = (prefix === 'bz-') ? 'bz2-state' : 'bz-state';
  var v = bizCollect(prefix), any = false, k;
  for (k in v) { if (v.hasOwnProperty(k) && v[k]) { any = true; break; } }
  if (!any) {
    bizStateAt(stId, '입력한 값이 없습니다. 기본 각인(렉카연대 | 1599-4984)을 씁니다.', true);
    return;
  }
  /* v55 — 출동 업체 등록에서 넣은 구난형 차량번호·활동지역·보유 톤수는
     계산서 사업자 정보를 고쳐 저장해도 함께 남긴다 (같은 저장소) */
  var prevBiz = {};
  try { prevBiz = bizLoad() || {}; } catch (e) { prevBiz = {}; }
  ['truck', 'area', 'ton'].forEach(function (ek) {
    if (prevBiz[ek] && !v[ek]) v[ek] = prevBiz[ek];
  });
  var ok = true;
  try { localStorage.setItem(BIZ_KEY, JSON.stringify(v)); } catch (e) { ok = false; }
  if (ok) {
    /* 계산서에서 고친 구난형 차량번호는 구난동의서에도 바로 반영 */
    if (v.truck) {
      try { localStorage.setItem('rk_consent_truck_v1', String(v.truck).replace(/\s+/g, '').slice(0, 16)); } catch (e) {}
      try { if (typeof cnSet === 'function') cnSet('cn-truck', v.truck); } catch (e) {}
    }
    bizStateAt(stId, '저장했어요 | 이 폰에만 보관합니다.');
    bizStateAt(other, '저장했어요 | 산출 내역과 표준요금표 이미지에 그대로 들어갑니다.');
    bizFillForm();
    try { setToast('사업자 정보를 저장했어요. 아래 산출 내역에 바로 반영됐습니다.'); } catch (e) {}
    closeCalcBiz('out');            /* 저장하면 입력 패널을 접고 산출 내역으로 내려간다 */
  } else {
    bizStateAt(stId, '이 브라우저에서는 저장이 안 돼요. 시크릿 모드를 끄고 다시 해 주세요.', true);
  }
  calcRender();
}
function bizClearFrom(prefix) {
  try { localStorage.removeItem(BIZ_KEY); } catch (e) {}
  var stId = prefix + 'state';
  var other = (prefix === 'bz-') ? 'bz2-state' : 'bz-state';
  bizFillOne('bz-', {});
  bizFillOne('bz2-', {});
  bizStateAt(stId, '비웠어요. 기본 각인(렉카연대 | 1599-4984)으로 돌아갑니다.');
  bizStateAt(other, '');
  calcRender();
}
function saveBiz() { bizSaveFrom('bz-'); }
function clearBiz() { bizClearFrom('bz-'); }
function saveBiz2() { bizSaveFrom('bz2-'); }
function clearBiz2() { bizClearFrom('bz2-'); }
var pcLoading = false, pcReady = false, pcWait = [], pcPushed = false;
function pcSay(msg) {
  var el = document.getElementById('bz2-addr-state');
  if (!el) return;
  el.textContent = msg || '';
  if (el._t) { clearTimeout(el._t); el._t = 0; }
  if (msg) el._t = setTimeout(function () { el.textContent = ''; el._t = 0; }, 6000);
}
function pcFlush(ok) {
  var w = pcWait; pcWait = [];
  for (var i = 0; i < w.length; i++) { try { w[i](ok); } catch (e) {} }
}
function loadPostcode(cb) {
  if (window.daum && window.daum.Postcode) { if (cb) cb(true); return; }
  if (pcReady) { if (cb) cb(true); return; }
  if (cb) pcWait.push(cb);
  if (pcLoading) return;
  pcLoading = true;
  var s = document.createElement('script');
  s.src = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  s.async = true;
  s.onload = function () { pcLoading = false; pcReady = !!(window.daum && window.daum.Postcode); pcFlush(pcReady); };
  s.onerror = function () { pcLoading = false; pcFlush(false); };
  try { document.head.appendChild(s); } catch (e) { pcLoading = false; pcFlush(false); return; }
  setTimeout(function () { if (pcLoading) { pcLoading = false; pcFlush(!!(window.daum && window.daum.Postcode)); } }, 9000);
}
function closePostcode() {
  var layer = document.getElementById('postcode-layer');
  if (layer) layer.hidden = true;
  document.body.classList.remove('pc-open');
  var box = document.getElementById('postcode-embed');
  if (box) box.innerHTML = '';
  if (pcPushed) { pcPushed = false; try { history.back(); } catch (e) {} }
}
function bizAddrSearch() {
  if (mapFramed()) { pcSay('앱 안에서는 주소 검색을 열 수 없어요. 소재지를 직접 입력해 주세요.'); return; }
  pcSay('주소 검색을 준비하는 중…');
  loadPostcode(function (ok) {
    if (!ok || !(window.daum && window.daum.Postcode)) {
      pcSay('주소 검색을 불러오지 못했어요. 소재지를 직접 입력해 주세요.');
      return;
    }
    var layer = document.getElementById('postcode-layer');
    var box = document.getElementById('postcode-embed');
    if (!layer || !box) { pcSay('주소 검색 창을 열지 못했어요. 직접 입력해 주세요.'); return; }
    pcSay('');
    box.innerHTML = '';
    layer.hidden = false;
    document.body.classList.add('pc-open');
    if (!pcPushed && !mapFramed()) {
      try { history.pushState({rkView: rkView, rkPostcode: 1}, ''); pcPushed = true; } catch (e) { pcPushed = false; }
    }
    try {
      new daum.Postcode({
        oncomplete: function (data) {
          var addr = String((data && (data.roadAddress || data.jibunAddress || data.address)) || '').replace(/\s+/g, ' ').trim();
          var inp = document.getElementById('bz2-addr');
          if (addr && inp) {
            inp.value = addr;
            try { inp.dispatchEvent(new Event('input', {bubbles: true})); } catch (e) {}
          }
          closePostcode();
          if (addr) {
            pcSay('주소를 넣었어요. 건물명 | 동 | 호 등 상세 주소를 이어 적어 주세요.');
            setTimeout(function () {
              try { inp.focus({preventScroll: true}); } catch (e) { try { inp.focus(); } catch (e2) {} }
              try { var n = inp.value.length; inp.setSelectionRange(n, n); } catch (e) {}
            }, 80);
          }
        },
        onclose: function () { closePostcode(); },
        width: '100%',
        height: '100%'
      }).embed(box);
    } catch (e) {
      closePostcode();
      pcSay('주소 검색을 열지 못했어요. 소재지를 직접 입력해 주세요.');
    }
  });
}
function openCalcBiz() {
  var d = calcGet('calc-biz-bar');
  if (!d) return;
  rkBizPushHist();                        /* 폰의 < 로 먼저 접을 수 있게 히스토리 한 칸 */
  var p = d.parentNode;
  while (p && p.nodeType === 1) {
    if (p.tagName === 'DETAILS' && !p.open) p.open = true;
    p = p.parentNode;
  }
  bizFillOne('bz2-', bizLoad() || {});
  d.open = true;
  var target = null, i, el;
  for (i = 0; i < BIZ_FIELDS.length; i++) {
    el = calcGet('bz2-' + BIZ_FIELDS[i]);
    if (el && !String(el.value || '').replace(/^\s+|\s+$/g, '')) { target = el; break; }
  }
  if (!target) target = calcGet('bz2-name');
  setTimeout(function () {
    try { d.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    catch (e) { try { d.scrollIntoView(); } catch (e2) {} }
  }, 30);
  if (target) {
    setTimeout(function () {
      try { target.focus({ preventScroll: true }); }
      catch (e) { try { target.focus(); } catch (e2) {} }
    }, 430);
  }
  if (window.__rkStat) { try { window.__rkStat('calc_biz_open', '요금'); } catch (e) {} }
}
function calcScrollTo(el, block) {
  if (!el) return;
  setTimeout(function () {
    var box = null;
    try { box = el.closest ? el.closest('.fv-body') : null; } catch (e) {}
    if (!box) {
      try { el.scrollIntoView({behavior: 'smooth', block: block || 'start'}); }
      catch (e2) { try { el.scrollIntoView(); } catch (e3) {} }
      return;
    }
    var r1 = box.getBoundingClientRect(), r2 = el.getBoundingClientRect();
    var pad = (block === 'center') ? Math.max(24, (box.clientHeight - r2.height) / 2) : 10;
    var top = Math.max(0, Math.round(box.scrollTop + (r2.top - r1.top) - pad));
    try { box.scrollTo({top: top, behavior: 'smooth'}); } catch (e4) { box.scrollTop = top; }
    setTimeout(function () {                      /* 부드러운 스크롤이 먹히지 않으면 바로 이동 */
      if (Math.abs(box.scrollTop - top) > 60) { try { box.scrollTop = top; } catch (e5) {} }
    }, 420);
  }, 70);
}
function closeCalcBiz(where) {
  var d = calcGet('calc-biz-bar');
  if (d && d.open) d.open = false;              /* toggle 핸들러가 히스토리 한 칸도 정리한다 */
  calcScrollTo((where === 'bar') ? d : calcGet('c-out'), (where === 'bar') ? 'center' : 'start');
}
var rkDistBusy = false, rkDistGps = null, rkDistRouteAuto = '';
function rkDistState(msg, err) {
  var el = document.getElementById('cd-state');
  if (!el) return;
  el.className = 'cd-state' + (err ? ' err' : '');
  el.innerHTML = msg || '';
}
function rkDistGeo(q, bias, cb) {
  var done = false, timer = null;
  function fin(v) { if (done) return; done = true; try { clearTimeout(timer); } catch (e) {} cb(v || null); }
  function viaNominatim() {
    nearbyJson('geocode', { q: q }, 6000, function (j) {
      var rows = Array.isArray(j) ? j : [];
      for (var i = 0; i < rows.length; i++) {
        var la = parseFloat(rows[i].lat), lo = parseFloat(rows[i].lon);
        if (!isFinite(la) || !isFinite(lo)) continue;
        fin({ name: String(rows[i].name || q), lat: la, lng: lo });
        return;
      }
      fin(null);
    });
  }
  var u = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(q) + '&limit=10&bbox=124.0,33.0,132.0,39.5'
        + (bias ? ('&lat=' + bias.lat + '&lon=' + bias.lng) : '');
  timer = setTimeout(viaNominatim, 5200);
  try {
    fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (done) return;
      try { clearTimeout(timer); } catch (e0) {}
      var fs = (j && j.features) || [], best = null, bestRank = 99, bestKm = 1e9, i;
      for (i = 0; i < fs.length; i++) {
        var f = fs[i] || {}, p = f.properties || {};
        if (p.countrycode && p.countrycode !== 'KR') continue;
        var c = f.geometry && f.geometry.coordinates;
        if (!c || c.length < 2) continue;
        var nm = String(p.name || ''), t = String(p.type || '');
        var rank = /^(state|city|district|locality|town|village|county|region)$/.test(t) ? 0
                 : (/^(street|postcode|street-group)$/.test(t) ? 2 : 3);
        if (nm && q.indexOf(nm) === 0) rank -= 1;      /* ‘매송’ → ‘매송면’을 ‘매송중학교’보다 먼저 */
        var km = bias ? haversineKm(bias.lat, bias.lng, c[1], c[0]) : 0;
        if (rank < bestRank || (rank === bestRank && km < bestKm)) { best = f; bestRank = rank; bestKm = km; }
      }
      if (best) {
        var g = best.geometry.coordinates, bp = best.properties || {};
        var found = String(bp.name || q);
        /* v535 — “비봉”을 찾았는데 “비봉금강펜테리움아파트”처럼 너무 길면 사용자가 쓴 이름으로 보여 준다 */
        var dis = (found.length > q.length + 6 && found.indexOf(q) === 0) ? q : found;
        fin({ name: dis, lat: g[1], lng: g[0] });
      } else viaNominatim();
    }).catch(function () { if (!done) viaNominatim(); });
  } catch (e1) { viaNominatim(); }
}
function rkDistNow() {
  var inp = document.getElementById('cd-from');
  if (!navigator.geolocation) { rkDistState('이 기기에서는 현위치를 쓸 수 없습니다. 출발지를 직접 적어 주세요.', true); return; }
  rkDistState('현위치를 잡는 중…');
  navigator.geolocation.getCurrentPosition(function (pos) {
    rkDistGps = { lat: pos.coords.latitude, lng: pos.coords.longitude, name: '현위치', label: '현위치' };
    if (inp) inp.value = '현위치';
    nearbyReverse(rkDistGps.lat, rkDistGps.lng, 6000, function (r) {
      var nm = '';
      if (r && r.address) {
        var ad = r.address;
        nm = ad.road || ad.neighbourhood || ad.suburb || ad.village || ad.town || ad.city || ad.county || '';
      } else if (r) {
        nm = r.locality || r.city || '';
      }
      if (nm) {
        rkDistGps.name = nm; rkDistGps.label = nm;
        if (inp) inp.value = nm;
        rkDistState('출발지 = 현위치 (' + nm + ') · 도착지를 넣고 [거리 계산]을 누르세요.');
      } else {
        rkDistState('출발지 = 현위치 · 도착지를 넣고 [거리 계산]을 누르세요.');
      }
    });
  }, function () {
    rkDistState('현위치를 잡지 못했습니다. 폰의 위치 권한을 허용하거나 출발지를 직접 적어 주세요.', true);
  }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 });
}
function rkDistViaEls() {
  var wrap = document.getElementById('cd-vias');
  return wrap ? wrap.querySelectorAll('input[data-via]') : [];
}
function rkDistVias() {
  var els = rkDistViaEls(), out = [], i, k;
  for (i = 0; i < els.length; i++) {
    var v = String(els[i].value || '').replace(/^\s+|\s+$/g, '');
    if (!v) continue;
    var parts = v.split(/\s*(?:,|，|、|→|⇒|->|>|~|·|\s경유\s)\s*/);
    for (k = 0; k < parts.length; k++) {
      var q = String(parts[k] || '').replace(/^\s+|\s+$/g, '');
      if (q) out.push(q);
    }
  }
  return out;
}
function rkDistRenumber() {
  var els = rkDistViaEls(), i;
  for (i = 0; i < els.length; i++) {
    var lab = els[i].closest ? els[i].closest('.cd-f') : null;
    var sp = lab ? lab.querySelector('span') : null;
    if (sp) sp.textContent = '경유지 ' + (i + 1);
  }
  var add = document.getElementById('cd-addvia');
  if (add) add.disabled = (els.length >= 4);
}
function rkDistAddVia(val) {
  var wrap = document.getElementById('cd-vias');
  if (!wrap) return;
  var n = wrap.querySelectorAll('input[data-via]').length + 1;
  if (n > 4) { try { setToast('경유지는 4곳까지 넣을 수 있어요.'); } catch (e0) {} return; }
  var lab = document.createElement('label');
  lab.className = 'cd-f';
  lab.innerHTML = '<span>경유지 ' + n + '</span><span class="cd-row">'
    + '<input type="text" data-via="1" autocomplete="off" maxlength="60" placeholder="예) 비봉IC (쉼표로 여러 곳)" aria-label="경유지 ' + n + '">'
    + '<button type="button" class="cd-via-x" onclick="rkDistDelVia(this)" aria-label="경유지 빼기"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button></span>';
  wrap.appendChild(lab);
  var inp = lab.querySelector('input');
  if (inp) { if (val) inp.value = val; else { try { inp.focus(); } catch (e1) {} } }
  rkDistRenumber();
}
function rkDistDelVia(btn) {
  var lab = btn && btn.closest ? btn.closest('.cd-f') : null;
  if (lab && lab.parentNode) lab.parentNode.removeChild(lab);
  rkDistRenumber();
}
function rkDistClearVias() {
  var wrap = document.getElementById('cd-vias');
  if (wrap) wrap.innerHTML = '';
  rkDistRenumber();
}
function rkDistRoute(pts, cb) {
  var coords = [], i;
  for (i = 0; i < pts.length; i++) coords.push(pts[i].lng + ',' + pts[i].lat);
  var u = 'https://router.project-osrm.org/route/v1/driving/' + coords.join(';') + '?overview=full&geometries=geojson&alternatives=false';
  var done = false, timer = null, ac = null;
  function fin(v) { if (done) return; done = true; try { clearTimeout(timer); } catch (e) {} cb(v); }
  function straight() {
    var km = 0, legs = [];
    for (var k = 1; k < pts.length; k++) {
      var seg = haversineKm(pts[k - 1].lat, pts[k - 1].lng, pts[k].lat, pts[k].lng) * 1.28;
      km += seg;
      legs.push({ km: Math.round(seg * 10) / 10, min: 0 });
    }
    fin({ km: Math.round(km * 10) / 10, min: 0, road: false, legs: legs });
  }
  try {
    if (window.AbortController) ac = new AbortController();
    timer = setTimeout(function () { try { if (ac) ac.abort(); } catch (e0) {} straight(); }, 8500);
    fetch(u, { cache: 'no-store', signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (done) return;
        var rt = j && j.routes && j.routes[0];
        if (rt && rt.distance > 0) {
          var legs = [];
          var lgs = rt.legs || [];
          for (var li = 0; li < lgs.length; li++) {
            legs.push({ km: Math.round((lgs[li].distance || 0) / 100) / 10, min: Math.round((lgs[li].duration || 0) / 60) });
          }
          fin({
            km: Math.round(rt.distance / 100) / 10,
            min: Math.round((rt.duration || 0) / 60),
            road: true,
            legs: legs,
            coords: (rt.geometry && rt.geometry.coordinates) || null
          });
        } else straight();
      }).catch(straight);
  } catch (e1) { straight(); }
}
function rkDistApply(res) {
  var km = Math.round(res.km * 10) / 10;
  var pts = res.pts || [];
  var a = pts[0] || { name: '출발지', lat: 0, lng: 0 };
  var b = pts[pts.length - 1] || { name: '도착지', lat: 0, lng: 0 };
  var kmEl = calcGet('c-km');
  if (kmEl) {
    kmEl.value = String(km);
    try { kmEl.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
  }
  try { calcRender(); } catch (e1) {}
  var names = [], n;
  for (n = 0; n < pts.length; n++) names.push(pts[n].name || '');
  var routeEl = calcGet('c-route');
  if (routeEl) {
    var curR = String(routeEl.value || '').replace(/^\s+|\s+$/g, '');
    if (!curR || curR === rkDistRouteAuto) {          /* 직접 고친 견인지는 덮지 않는다 */
      routeEl.value = names.join(' → ');
      rkDistRouteAuto = routeEl.value;
    }
  }
  rkDistRenderMap(res);
  var viaTxt = (pts.length > 2) ? (' · 경유 ' + (pts.length - 2) + '곳') : '';
  var min = res.min ? (' · 약 ' + Math.max(1, Math.round(res.min)) + '분') : '';
  var main = res.road
    ? '<b>도로 ' + km.toFixed(1) + 'km</b>' + viaTxt + min
    : '<b>약 ' + km.toFixed(1) + 'km</b> (직선거리 + 여유)' + viaTxt;
  rkDistState(main + ' — 편도 견인 거리 칸에 넣고 요금을 다시 계산했습니다.'
    + (res.road ? '' : '<br>도로 경로를 받지 못해 구간별 직선거리에 1.28을 곱했습니다. 내비 거리와 대조해 주세요.'), false);
  var links = document.getElementById('cd-links');
  if (links) {
    var kakao = 'https://map.kakao.com/link/from/' + encodeURIComponent(a.name) + ',' + a.lat + ',' + a.lng
              + '/to/' + encodeURIComponent(b.name) + ',' + b.lat + ',' + b.lng;
    var naver = 'https://map.naver.com/p/directions/' + a.lng + ',' + a.lat + ',' + encodeURIComponent(a.name)
              + '/-/' + b.lng + ',' + b.lat + ',' + encodeURIComponent(b.name) + '/-/car';
    links.innerHTML = '<a href="' + kakao + '" target="_blank" rel="noopener">카카오맵 길찾기</a>'
      + '<a href="' + naver + '" target="_blank" rel="noopener">네이버지도 길찾기</a>';
    links.hidden = false;
  }
  if (window.__rkStat) { try { window.__rkStat('dist_calc', res.road ? 'road' : 'line'); } catch (e2) {} }
}
function rkDistRenderMap(res) {
  var box = document.getElementById('cd-map');
  if (!box) return;
  box.innerHTML = '';
  var pts = res.pts || [];
  if (pts.length < 2) { box.hidden = true; return; }
  var fee = '';
  try { var m = calcData(); if (m && m.total > 0 && typeof won0 === 'function') fee = won0(m.equip ? m.totalWithEq : m.total); } catch (e0) {}
  var a = pts[0], b = pts[pts.length - 1];
  function shortName(v) { var x = String(v || ''); return x.length > 14 ? x.slice(0, 13) + '…' : x; }
  var mapPts = pts.map(function (p) { return { name: shortName(p.name), lat: p.lat, lng: p.lng }; });
  box.hidden = false;
  try {
    rkAppendRouteMap(box, {
      from: shortName(a.name) || '출발',
      to: shortName(b.name) || '도착',
      o: a, d: b,
      points: mapPts,
      coords: res.coords || null,
      km: res.km,
      legs: res.legs || null,
      feeText: fee
    });
  } catch (e1) { box.hidden = true; }
}
function rkDistCalc() {
  if (rkDistBusy) return;
  var fromEl = document.getElementById('cd-from'), toEl = document.getElementById('cd-to');
  var fQ = String((fromEl && fromEl.value) || '').replace(/^\s+|\s+$/g, '');
  var tQ = String((toEl && toEl.value) || '').replace(/^\s+|\s+$/g, '');
  var vQs = rkDistVias();
  var from = (rkDistGps && (!fQ || fQ === rkDistGps.label || fQ === '현위치')) ? rkDistGps : null;
  if (!tQ) { rkDistState('도착지를 넣어 주세요. 예) 비봉IC, ○○공업사', true); try { if (toEl) toEl.focus(); } catch (e0) {} return; }
  if (!from && !fQ) { rkDistState('출발지를 넣어 주세요. 예) 매송IC, 경기 화성시 매송면', true); try { if (fromEl) fromEl.focus(); } catch (e1) {} return; }
  rkDistBusy = true;
  var btn = document.getElementById('cd-go');
  if (btn) btn.disabled = true;
  var linksOld = document.getElementById('cd-links');
  if (linksOld) { linksOld.hidden = true; linksOld.innerHTML = ''; }
  function end() { rkDistBusy = false; if (btn) btn.disabled = false; }
  function fail(msg) { rkDistState(msg, true); end(); }
  var tasks = [{ label: '출발지', q: fQ, fixed: from }], i;
  for (i = 0; i < vQs.length; i++) tasks.push({ label: '경유지 ' + (i + 1), q: vQs[i] });
  tasks.push({ label: '도착지', q: tQ });
  var pts = [];
  function goRoute() {
    rkDistState('도로 경로를 계산하는 중…');
    rkDistRoute(pts, function (r) {
      if (!r || !(r.km > 0)) { fail('거리 계산에 실패했습니다. 잠시 뒤 다시 해 보시거나 아래 내비 길찾기로 확인해 주세요.'); return; }
      rkDistApply({ km: r.km, min: r.min, road: r.road, pts: pts, legs: r.legs, coords: r.coords });
      end();
    });
  }
  function step(k) {
    if (k >= tasks.length) { goRoute(); return; }
    var t = tasks[k];
    if (t.fixed) { pts.push(t.fixed); step(k + 1); return; }
    rkDistState(t.label + ' 위치를 찾는 중…');
    var bias = pts.length ? { lat: pts[pts.length - 1].lat, lng: pts[pts.length - 1].lng } : (rkDistGps || null);
    rkDistGeo(t.q, bias, function (pt) {
      if (!pt) { fail(t.label + ' 주소를 찾지 못했습니다. “비봉IC”, “화성시 비봉면”처럼 더 자세히 적어 주세요.'); return; }
      pts.push(pt);
      step(k + 1);
    });
  }
  step(0);
}
function rkDistCleanName(v) {
  return String(v || '')
    .replace(/^\s*(?:에서|부터|까지|거리|계산|좀|그|저|이)\s*/g, '')
    .replace(/\s*(?:까지|로|으로)\s*$/g, '')
    .replace(/\s*(?:거리|계산|재|알려|구해|측정|파악|해\s*줘|해|줘|좀)\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function rkDistParse(s) {
  var t = String(s || '').replace(/[?!.,~…"'“”‘’()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
  var m = t.match(/(.+?)\s*(?:에서|부터)\s*(.+?)\s*(?:을|를)?\s*(?:거쳐|거치|경유해?서?|경유|들려|들러|들렸다가|지나서?|통해서?)\s*(.+?)\s*거리/i);
  if (m) {
    var f1 = rkDistCleanName(m[1]), v1 = rkDistCleanName(m[2]), t1 = rkDistCleanName(m[3]);
    if (f1 && t1) return { from: f1, vias: v1 ? [v1] : [], to: t1 };
  }
  m = t.match(/(.+?)\s*(?:에서|부터)\s*(.+?)\s*(?:까지|로|으로)?\s*(?:거리|몇\s*(?:km|킬로|키로))/i);
  if (m) {
    var f2 = rkDistCleanName(m[1]), t2 = rkDistCleanName(m[2]);
    if (f2 && t2) return { from: f2, vias: [], to: t2 };
  }
  return null;
}
function rkDistVoiceRun(q) {
  q = q || {};
  try { openCalculator(); } catch (e) {}
  setTimeout(function () {
    var box = document.getElementById('calc-dist-box');
    if (box) { try { box.open = true; } catch (e0) {} }
    var f = document.getElementById('cd-from'), t = document.getElementById('cd-to');
    if (f && q.from) f.value = q.from;
    if (t) t.value = q.to || '';
    rkDistClearVias();
    var vias = q.vias || [], i;
    for (i = 0; i < vias.length; i++) rkDistAddVia(vias[i]);
    if (box) { try { calcScrollTo(box, 'start'); } catch (e1) {} }
    setTimeout(function () { try { rkDistCalc(); } catch (e2) {} }, 280);
  }, 420);
}
function rkSetHandleFix(on) {
  window._rkRearTow = !!on;
  var el = calcGet('c-handle');
  if (el) el.checked = !!on;
  try { calcSyncChecks(); } catch (e1) {}
  try { calcRender(); } catch (e2) {}
}
function rkSetSpecial(on) {
  var el = calcGet('c-special');
  if (!el) return;
  el.checked = !!on;
  try { calcSyncChecks(); } catch (e1) {}
  try { calcRender(); } catch (e2) {}
}
var rkSpecAskPending = false;
var rkSpecAskTier = 0;
var RK_SPEC_Q = '특수장비를 이용해서 구난작업을 하셨나요?';
var RK_SPEC_YES_MSG = '별도의 요금을 산정해 주세요.';
var RK_SPEC_SUB = '크레인·토잉바(인양바)·윈치 같은 특수·제작장비로 차량을 들어 올렸다면 [네]를 눌러 주세요.';
function rkVisionRigLines(res) {
  var out = [];
  if (!res) return out;
  var kind = String(res.rigKind || '');
  var detail = String(res.rigDetail || '').replace(/\s+/g, ' ').trim()
    .replace(/^특수구난장비\(토잉바\)\s*사용\s*감지\s*[—-]?\s*/, '')   /* v542 — 같은 문구가 두 번 겹치지 않게 */
    .replace(/^크레인\s*인양\(어부바\)\s*감지\s*[—-]?\s*/, '');
  if (kind === 'towing_bar') {
    out.push('• 특수구난장비(토잉바) 사용 감지: ' + (detail || '차량 위 가로 빔(토잉바)에 4점 슬링을 걸어 공중 인양'));
  } else if (kind === 'crane_lift') {
    out.push('• 크레인 인양(어부바) 감지: ' + (detail || '크레인 슬링으로 차체를 통째로 들어 올림'));
  } else if (res.rigLift === true || res.rigLift === 'true') {
    out.push('• 특수장비 구난 감지: ' + (detail || '크레인·제작장비로 차량 인양'));
  }
  if (res.winchVisible) out.push('• 윈치 사용 감지: 와이어로프로 피견인차를 당기는 장면');
  return out;
}
function rkVisionPartLines(res) {
  var out = [];
  if (!res) return out;
  var parts = [];
  if (Object.prototype.toString.call(res.underParts) === '[object Array]') {
    for (var i = 0; i < res.underParts.length; i++) {
      var p = String(res.underParts[i] || '').replace(/\s+/g, ' ').trim();
      if (p && parts.indexOf(p) < 0) parts.push(p);
    }
  }
  if (parts.length) out.push('• 하체 세부 부품: ' + parts.join(' · '));
  return out;
}
function rkVisionRescueAskNeeded(res) {
  if (!res) return false;
  var kind = String(res.rigKind || '');
  if (kind === 'towing_bar' || kind === 'crane_lift') return true;
  if (res.rigLift === true || res.rigLift === 'true') return true;
  if (/구난/.test(String(res.workType || ''))) return true;
  if (Object.prototype.toString.call(res.rescueSignals) === '[object Array]' && res.rescueSignals.length) return true;
  if (res.winchVisible) return true;
  /* v542 — 크레인·렉카가 투입된 사고·구난 현장도 특수장비 여부를 확인한다 */
  if ((parseInt(res.cranes, 10) || 0) >= 1 && /사고|구난/.test(String(res.workType || ''))) return true;
  return false;
}
function rkSpecButtons(bub) {
  if (!bub) return null;
  var row = document.createElement('div');
  row.setAttribute('data-rk-spec', '1');
  row.style.cssText = 'display:flex;gap:6px;margin-top:8px;';
  var yes = document.createElement('button');
  yes.type = 'button';
  yes.textContent = ' 네 · 특수장비 사용';
  yes.style.cssText = 'flex:1;padding:9px 8px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-size:12.5px;font-weight:800;cursor:pointer;';
  yes.onclick = function () { rkSpecAnswer(true); };
  var no = document.createElement('button');
  no.type = 'button';
  no.textContent = ' 아니오 · 일반 견적';
  no.style.cssText = 'flex:1;padding:9px 8px;border-radius:10px;border:1px solid #94a3b8;background:#fff;color:#0f172a;font-size:12.5px;font-weight:800;cursor:pointer;';
  no.onclick = function () { rkSpecAnswer(false); };
  row.appendChild(yes);
  row.appendChild(no);
  bub.appendChild(row);
  return row;
}
function rkVisionSpecialAskIf(res, opt) {
  if (!rkVisionRescueAskNeeded(res)) return false;
  var st = window._rkSpecState || {};
  if (st.at && (Date.now() - st.at) < 30 * 60 * 1000) return false;   /* 30분 안에 이미 물었으면 그 답을 따른다 */
  rkSpecAskTier = parseInt((opt && opt.tier) || res.tier, 10) || 0;
  return rkSpecAsk(opt || {});
}
function rkSpecAsk(opt) {
  opt = opt || {};
  rkSpecAskPending = true;
  window._rkSpecState = {asked: Date.now()};
  var txt = ' ' + RK_SPEC_Q + '\n' + RK_SPEC_SUB;
  var bub = null;
  try { bub = addBub('ai', txt); } catch (e0) {}
  if (bub) rkSpecButtons(bub);
  var camBox = opt.camBox || document.getElementById('cam-vision-box');
  if (opt.camBox && camBox) rkSpecButtons(camBox);
  try { rkVisionSpeak(RK_SPEC_Q + ' 네, 아니오로 답해 주세요.'); } catch (e1) { try { say(RK_SPEC_Q); } catch (e2) {} }
  return true;
}
function rkSpecAnswer(yes) {
  rkSpecAskPending = false;
  window._rkSpecState = {ans: yes ? 'yes' : 'no', at: Date.now()};
  var rows = document.querySelectorAll('[data-rk-spec]');
  for (var i = 0; i < rows.length; i++) {
    rows[i].textContent = yes ? ' 네 — 특수장비 사용' : ' 아니오 — 일반 견적';
    rows[i].style.cssText = 'display:block;margin-top:8px;font-size:12.5px;font-weight:800;color:' + (yes ? '#0f766e' : '#64748b') + ';';
  }
  if (yes) {
    var msg = RK_SPEC_YES_MSG + '\n요금표 작성 탭을 열어 드릴게요 — 구난장비 사용료를 넣어 계산해 주세요.';
    try { addBub('ai', msg); } catch (e1) {}
    try {
      var camBox = document.getElementById('cam-vision-box');
      if (camBox && !camBox.hidden) camBox.textContent = (camBox.textContent || '') + '\n\n' + msg;
    } catch (e2) {}
    try { rkVisionSpeak(RK_SPEC_YES_MSG + ' 요금표 작성 화면으로 이동합니다.'); } catch (e3) { try { say(RK_SPEC_YES_MSG); } catch (e4) {} }
    setTimeout(function () {
      try {
        if (typeof rkCamClose === 'function') rkCamClose();
        if (typeof window.openCalculator === 'function') window.openCalculator(rkSpecAskTier || 0);
      } catch (e5) {}
    }, 900);
  } else {
    var msg2 = '네, 특수장비 없이 진행한 것으로 보고 일반 견적만 유지할게요.';
    try { addBub('ai', msg2); } catch (e6) {}
    try { rkVisionSpeak('일반 견적만 유지할게요.'); } catch (e7) {}
  }
  return true;
}
function rkSpecAskCmd(t) {
  var s = String(t || '').replace(/[\s.!?~,]/g, '');
  if (!s) return false;
  if (/^(?:네|예|응|응응|어|오|그래|그래요|맞아|맞아요|있어|있어요|있었어|했어|했어요|했습니다|사용했어|사용했어요|인양했어|들어냈어|당연하지|오케이|ok|okay|yes)$/.test(s)) { rkSpecAnswer(true); return true; }
  if (/^(?:아니|아니오|아니요|아뇨|아니야|안했어|안했어요|안했습니다|없어|없어요|없었어|못했어|그냥|no|nope)$/.test(s)) { rkSpecAnswer(false); return true; }
  /* 문장으로 답한 경우 — "특수장비 썼어" · "토잉바로 들어냈어" / "특수장비 안 썼어" */
  if (/특수\s*장비|토잉바|인양바|크레인|윈치/.test(s)) {
    if (/안|없|못|그냥/.test(s)) { rkSpecAnswer(false); return true; }
    if (/썼|사용|있|했|들어냈|인양/.test(s)) { rkSpecAnswer(true); return true; }
  }
  return false;
}
var RK_SPECIAL_NOTICE = '특장차 개조·구조변경 여부에 따라 차량등록증상 공차중량(총중량) 및 적용 구간이 달라질 수 있으므로, 정확한 요금은 차량등록증 확인 후 확정됩니다.';
var RK_SPECIAL_HEAVY_NOTICE = '카고크레인·스카이 등 특장 장비 무게로 공차중량(총중량)이 늘어 기본 톤수보다 상위 구간(예: 5톤 → 5구간 이상)이 적용될 수 있으므로 차량등록증상 총중량/공차중량 확인이 필요합니다.';
function rkVisionSpecialLines(res) {
  var out = [];
  if (!res || !res.specialEquip) return out;
  var ct = String(res.carType || '') + ' ' + String(res.towedVehicle || '') + ' ' + String(res.workDetail || '');
  out.push('• 특장차: 특장 구조 확인 → 특장차 할증 30% 대상');
  out.push('  ※ ' + (/카고\s*크레인|스카이|고소작업|살수|탱크로리|진개|암롤|레미콘|집게/.test(ct) ? RK_SPECIAL_HEAVY_NOTICE : RK_SPECIAL_NOTICE));
  return out;
}
function rkRearRecent() {
  try {
    var v = JSON.parse(localStorage.getItem('rk-vision-ctx-v1') || '{}');
    return !!v.handle && (Date.now() - (v.at || 0) < 3600000);
  } catch (e) { return false; }
}
function calcData() {
  var s = parseInt(((calcGet('c-sec') || {}).value) || '1', 10);
  if (!(s >= 1 && s <= 5)) s = 1;
  var km = parseFloat(((calcGet('c-km') || {}).value) || '10');
  if (!(km > 0)) km = 10;
  if (km > 2000) km = 2000;
  var load = ((calcGet('c-load') || {}).value) || '0';
  var hbNIn = parseInt(((calcGet('c-hb') || {}).value) || '0', 10);
  if (!(hbNIn >= 0)) hbNIn = 0;
  if (hbNIn > 1) hbNIn = 1;               /* v479 — 고객용 앱은 하체작업 1건만 기본 적용(추가는 현장 협의) */
  var eqc = !!((calcGet('c-eq-crane') || {}).checked);
  var eqw = !!((calcGet('c-eq-win') || {}).checked);
  var eqwN = parseInt(((calcGet('c-eq-win-cnt') || {}).value) || '1', 10);
  if (!(eqwN >= 1)) eqwN = 1;
  if (eqwN > 99) eqwN = 99;
  if (eqwN > 1) eqw = true;                 /* 윈치 대수를 적었으면 윈치 사용으로 본다 */
  var eqHours = parseInt(((calcGet('c-eq-hours') || {}).value) || '0', 10);
  if (!(eqHours >= 0)) eqHours = 0;
  if (eqHours > 240) eqHours = 240;
  var eqCount = parseInt(((calcGet('c-eq-cnt') || {}).value) || '1', 10);
  if (!(eqCount >= 1)) eqCount = 1;
  if (eqCount > 99) eqCount = 99;
  if (eqHours > 0) eqc = true;              /* 시간을 적었으면 구난장비 사용으로 본다 */
  var night = !!((calcGet('c-night') || {}).checked);
  var holi = !!((calcGet('c-holi') || {}).checked);
  var hwy = !!((calcGet('c-hwy') || {}).checked);
  var wx = !!((calcGet('c-wx') || {}).checked);
  var special = !!((calcGet('c-special') || {}).checked);
  var haz = parseInt(((calcGet('c-haz') || {}).value) || '0', 10);
  if (haz !== 100 && haz !== 200 && haz !== 300) haz = 0;   /* 고시 바.(4)항 — 한 가지만 택1 */
  var hazName = haz === 100 ? '위험물·유해화학·고압가스' : (haz === 200 ? '화약류' : (haz === 300 ? '방사선 물질' : ''));
  var safe = !!((calcGet('c-safe') || {}).checked);
  var carModel = String(((calcGet('c-model') || {}).value) || '').replace(/\s+/g, ' ').trim().slice(0, 48);
  var carNo = String(((calcGet('c-car') || {}).value) || '').replace(/\s+/g, '').slice(0, 16);
  var route = String(((calcGet('c-route') || {}).value) || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  var dolly = !!((calcGet('c-dolly') || {}).checked) ? DOLLY_FEE : 0;
  /* v541 — 후방(후면) 견인 표시 = 핸들고정작업 필수 */
  var handle = !!((calcGet('c-handle') || {}).checked);
  /* v542 — 핸들고정작업은 0원이 아니라 하체작업 1건 단가로 견인운임에 합산한다.
     에어공급·챔버해제 등 다른 하체작업이 이미 있으면 표준요금표 '하체작업 1건 기본' 규칙대로 중복 없이 1건만 적용한다. */
  var hbFromHandle = handle && hbNIn < 1;
  var hbN = (hbNIn > 0 || handle) ? 1 : 0;
  var storeDays = parseInt(((calcGet('c-store-days') || {}).value) || '0', 10);
  if (!(storeDays >= 0)) storeDays = 0;
  if (storeDays > 60) storeDays = 60;
  var storeRate = parseInt(((calcGet('c-store-rate') || {}).value) || '0', 10);
  if (!(storeRate >= 0)) storeRate = 0;
  if (storeRate > 1000000) storeRate = 1000000;
  var store = storeDays * storeRate;
  var note = String(((calcGet('c-note') || {}).value) || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  var etcCost = parseInt(((calcGet('c-etc-cost') || {}).value) || '0', 10);
  if (!(etcCost >= 0)) etcCost = 0;
  if (etcCost > 10000000) etcCost = 10000000;
  var etc = etcCost > 0 ? [{name: '', cost: etcCost}] : [];
  var etcSum = etcCost > 0 ? etcCost : 0;
  var stamp = calcStampFrom((calcGet('c-date') || {}).value, (calcGet('c-time') || {}).value);

  var i = s - 1, band = 10, fare = 0, over = 0, bi = 0;
  if (km <= 10) {
    band = 10; fare = FEE5[0][1][i];
  } else if (km <= 100) {
    bi = Math.ceil(km / 5) - 2;
    if (bi < 0) bi = 0;
    if (bi > FEE5.length - 1) bi = FEE5.length - 1;
    band = FEE5[bi][0]; fare = FEE5[bi][1][i];
  } else {
    over = Math.ceil((km - 100) / 10);
    band = 100; fare = FEE5[FEE5.length - 1][1][i] + over * FEE[i].add;
  }
  var extra = fare - FEE5[0][1][i];
  var hb = hbN * HB_FEE[i];
  var safeFee = safe ? 15000 : 0;
  var eqList = [];
  if (eqc) {
    var craneUnit = FEE[i].crane + eqHours * CRANE_HOUR[i];
    eqList.push({k: '구난장비 (' + eqCount + '대 · 4시간' + (eqHours ? ' + 추가 ' + eqHours + '시간' : '') + ')',
                 v: craneUnit * eqCount, hours: eqHours, count: eqCount});
  }
  /* 윈치: 1대분(구난장비 1대 기본료의 40%, 100원 단위 반올림 값) × 사용 대수
     1대면 '1대 ·', 2대 이상이면 'N대 ·'로 대수를 분명히 적는다 */
  if (eqw) eqList.push({k: '윈치 사용 (' + eqwN + '대 · 구난장비 40%)', v: WINCH_FEE[i] * eqwN, hours: 0, count: eqwN});
  var equip = 0, eqLabelList = [], ej;
  for (ej = 0; ej < eqList.length; ej++) { equip += eqList[ej].v; eqLabelList.push(eqList[ej].k); }
  var equipLabel = eqLabelList.join(' + ');
  /* 할증 기준금액: 견인운임 + 하체작업비 + 안전조치비 (구난장비 사용료는 제외) */
  var base = fare + hb + safeFee;

  var adjs = [];
  if (night) adjs.push({k: '야간(20~06) 할증 30%', r: 30});
  if (holi) adjs.push({k: '휴일 | 공휴일 할증 30%', r: 30});
  if (wx) adjs.push({k: '악천후(기상특보) 할증 30%', r: 30});
  if (special) adjs.push({k: '중·대형 특수차 | 특장차 할증 30%', r: 30});
  /* 바.(4) 위험물 할증과 바.(5) 적재중량 30% 이상 할증은 중복 가산하지 않는다 */
  if (haz) adjs.push({k: hazName + ' 적재 할증 ' + haz + '%', r: haz});
  else if (load === '2' && s === 5) adjs.push({k: '적재중량 30% 이상 할증 30%', r: 30});
  if (hwy) adjs.push({k: '고속도로 본선 할증 10%', r: 10});
  var adjSum = 0, j;
  for (j = 0; j < adjs.length; j++) {
    adjs[j].amt = round100(base * adjs[j].r / 100);
    adjSum += adjs[j].amt;
  }

  var total = base + adjSum + dolly + store + etcSum;
  var loadLabel = load === '1' ? '적재 중(화물 | 짐)' : (load === '2' ? '적재중량 30% 이상' : '공차(빈 차)');

  var notes = [];
  if (km > 100) notes.push('100km 초과분은 10km마다 가산합니다.');
  else if (gm(km)) notes.push('5km 단위 요금표라 ' + band + 'km 구간 요금을 적용했습니다.');
  if (load === '2' && s !== 5) notes.push('적재중량 30% 이상 할증은 공차중량 12톤 이상 화물차(5구간)에만 적용됩니다. 이 구간은 적재 상태에 따라 현장 협의합니다.');
  else if (load !== '0') notes.push('적재 상태 | 적재물 수습 여부에 따라 작업 난이도와 요금이 달라질 수 있어 현장 확인 후 협의합니다.');
  if (haz && load === '2') notes.push('위험물 적재 할증(고시 바.(4)항)과 적재중량 30% 이상 할증(바.(5)항)은 중복 가산하지 않아 위험물 할증만 적용했습니다.');
  if (haz) notes.push(hazName + ' 적재 할증은 실제로 적재한 상태에서만 적용되고, 위험물질 운송차량을 견인 없이 단독 구난할 때는 구난장비 사용료의 30%까지 가산될 수 있습니다(고시 다.(1)항).');
  if (special) notes.push('중·대형 특수용도형 화물자동차 | 중·대형 특수자동차 해당 여부는 자동차관리법 시행규칙 별표 1 규모별 세부기준으로 판단합니다.');
  if (hbN) notes.push(hbFromHandle
    ? '하체작업 1건은 후방(후면) 견인 핸들고정작업(' + won0(HB_FEE[i]) + ')으로 견인운임에 합산했습니다. ' + RK_HB_NOTICE
    : '하체작업은 국토교통부 표준요금표 기준으로 1건만 기본 적용했습니다. ' + RK_HB_NOTICE);
  if (handle && !hbFromHandle) notes.push('후방(후면) 견인 핸들고정작업은 이미 포함된 하체작업 1건에 함께 적용되어 중복 가산하지 않았습니다.');
  if (equip) notes.push('구난장비 사용료는 기본 4시간 기준이고, 초과 시 1시간마다 ' + won0(CRANE_HOUR[i]) + '이 가산됩니다. 할증 기준금액에는 포함되지 않습니다.');
  if (eqc && eqHours > 0) notes.push('구난장비 추가 ' + eqHours + '시간 × ' + won0(CRANE_HOUR[i]) + ' × ' + eqCount + '대 = ' + won0(eqHours * CRANE_HOUR[i] * eqCount) + '을 기본 4시간 사용료에 더했습니다.');
  if (eqc && eqCount > 1) notes.push('구난장비 ' + eqCount + '대 동원 기준입니다. 대수는 현장 상황에 따라 조정해 다시 계산하세요.');
  if (eqw) notes.push('윈치 사용료는 구난장비 1대분 기본료(4시간 기준)의 40%이고, 사용 대수만큼 합산합니다.');
  if (eqw && eqwN > 1) notes.push('윈치 ' + eqwN + '대 × ' + won0(WINCH_FEE[i]) + ' = ' + won0(WINCH_FEE[i] * eqwN) + '을 적용했습니다.');
  if (night && holi) notes.push('야간 할증 30%와 휴일 | 공휴일 할증 30%는 각각 별건으로 적용되어 합산 60%가 붙습니다.');
  if (dolly || store) notes.push('돌리(견인장비) | 보관료는 할증 대상이 아니며 표준요금에 그대로 합산했습니다.');
  if (etcSum) notes.push('기타 품목 비용은 할증 없이 입력한 금액 그대로 합산했습니다.');
  notes.push('승용차 | 12인승 이하 승합차는 공차중량과 관계없이 1구간이 적용됩니다.');
  notes.push('구난 | 사고 | 특수장비 | 위험물 | 현장 특이사항이 있으면 현장 확인 후 사전 협의로 확정합니다.');

  return {s: s, km: km, band: band, over: over, fare: fare, extra: extra, hbN: hbN, hb: hb, handle: handle, hbFromHandle: hbFromHandle,
          safeFee: safeFee, equip: equip, equipLabel: equipLabel, eqList: eqList,
          craneOn: eqc, winchOn: eqw, winchCount: eqwN, eqHours: eqHours, eqCount: eqCount,
          adjs: adjs, adjSum: adjSum, special: special, haz: haz, hazName: hazName,
          dolly: dolly, storeDays: storeDays, storeRate: storeRate, store: store, etc: etc, etcSum: etcSum,
          carModel: carModel, carNo: carNo, route: route, note: note,
          total: total, totalWithEq: total + equip, loadLabel: loadLabel, notes: notes, stamp: stamp};
}
function gm(km) { return Math.round(km) % 5 !== 0; }
function calcKmLabel(r) {
  if (r.km <= 10) return '0~10km 구간';
  if (r.km <= 100) return '0~' + kmTxt(r.km) + 'km 구간';
  return '0~' + kmTxt(r.km) + 'km 구간 (100km 초과 ' + (r.over * 10) + 'km 가산)';
}
function calcRows(r) {
  var i = r.s - 1, f = FEE[i];
  var rows = [];
  rows.push({k: '견인·구난 일자', v: r.stamp});
  rows.push({k: '차종 구간', v: f.name + ' | ' + f.range});
  if (r.carModel) rows.push({k: '피견인 차종', v: r.carModel});
  if (r.carNo) rows.push({k: '차량번호', v: r.carNo});
  if (r.route) rows.push({k: '견인지 (출발 경유 도착)', v: r.route});
  rows.push({k: '적재 여부', v: r.loadLabel});
  rows.push({k: '편도 거리', v: calcKmLabel(r)});
  rows.push({k: '기본요금(10km까지)', v: won0(FEE5[0][1][i])});
  rows.push({k: '거리추가', v: r.extra > 0 ? won0(r.extra) : '없음(10km 이내)'});
  rows.push({k: '견인운임', v: won0(r.fare), sub: true});
  rows.push({k: '하체작업', v: r.hbN ? (r.hbN + '건 × ' + won0(HB_FEE[i]) + (r.hbFromHandle ? ' (후방견인 핸들고정작업)' : '')) : '없음'});
  if (r.handle) rows.push({k: '핸들고정작업 (후방견인 필수)', v: r.hbFromHandle ? '하체작업 1건에 합산' : '하체작업 1건에 포함 (중복 없음)'});
  rows.push({k: '안전조치비', v: r.safeFee ? won0(r.safeFee) : '없음'});
  for (var j = 0; j < r.adjs.length; j++) rows.push({k: r.adjs[j].k, v: won0(r.adjs[j].amt)});
  if (r.dolly) rows.push({k: '돌리(견인장비)', v: won0(r.dolly)});
  if (r.store) rows.push({k: '보관료 ' + r.storeDays + '일 × ' + won0(r.storeRate), v: won0(r.store)});
  for (var e = 0; e < (r.etc || []).length; e++) {
    rows.push({k: '기타 품목 비용' + (r.etc[e].name ? ' (' + r.etc[e].name + ')' : ''), v: won0(r.etc[e].cost), etc: true});
  }
  for (var q = 0; q < (r.eqList || []).length; q++) {
    rows.push({k: r.eqList[q].k + ' | 별도', v: won0(r.eqList[q].v), eq: true});
  }
  return rows;
}
function calcState(msg, err) {
  var el = calcGet('c-state');
  if (!el) return;
  el.textContent = msg || '';
  el.className = 'calc-state' + (err ? ' err' : '');
}
function calcSyncChecks() {
  var ids = ['c-night', 'c-holi', 'c-hwy', 'c-wx', 'c-special', 'c-safe', 'c-dolly', 'c-handle', 'c-eq-crane', 'c-eq-win'];
  for (var i = 0; i < ids.length; i++) {
    var el = calcGet(ids[i]);
    if (el && el.parentNode && el.parentNode.classList) el.parentNode.classList.toggle('on', !!el.checked);
  }
}
function calcHazSync() {
  var hzEl = calcGet('c-haz');
  if (!hzEl) return;
  var hz = parseInt(hzEl.value || '0', 10);
  if (hz !== 100 && hz !== 200 && hz !== 300) hz = 0;
  var sel = calcGet('c-load');
  if (sel) {
    var opt = null, os = sel.options || [], oi;
    for (oi = 0; oi < os.length; oi++) { if (os[oi].value === '2') opt = os[oi]; }
    if (opt) opt.disabled = hz > 0;
    if (hz > 0 && (sel.value === '2' || sel.value === '0')) sel.value = '1';
  }
}
function calcEqFee() {
  var s = parseInt(((calcGet('c-sec') || {}).value) || '1', 10);
  if (!(s >= 1 && s <= 5)) s = 1;
  var el = calcGet('c-eq-hour-fee');
  if (el) {
    var h = parseFloat(((calcGet('c-eq-hours') || {}).value) || '0');
    if (!(h >= 0)) h = 0;
    var rate = CRANE_HOUR[s - 1];
    el.textContent = h > 0 ? ('+' + h + '시간 ' + won0(h * rate)) : ('1시간당 ' + won0(rate));
    el.setAttribute('data-on', h > 0 ? '1' : '0');
  }
  var wel = calcGet('c-eq-win-fee');
  if (wel) {
    var wn = parseInt(((calcGet('c-eq-win-cnt') || {}).value) || '1', 10);
    if (!(wn >= 1)) wn = 1;
    if (wn > 99) wn = 99;
    wel.textContent = '1대 ' + won0(WINCH_FEE[s - 1]) + (wn > 1 ? ' × ' + wn : '');
    wel.setAttribute('data-on', wn > 1 ? '1' : '0');
  }
}
function calcRender() {
  var out = calcGet('c-out');
  if (!out) return;
  calcEqFee();
  var r = calcData();
  var i = r.s - 1;
  while (out.firstChild) out.removeChild(out.firstChild);

  var head = document.createElement('div');
  head.className = 'co-head';
  var h1 = document.createElement('b'); h1.textContent = ' 표준요금표 산출 내역';
  var h2 = document.createElement('span'); h2.className = 'co-date'; h2.textContent = r.stamp;
  head.appendChild(h1); head.appendChild(h2); out.appendChild(head);

  var rows = calcRows(r);
  for (var j = 0; j < rows.length; j++) {
    var row = rows[j];
    var d = document.createElement('div');
    d.className = 'co-row' + (row.sub ? ' co-sub' : '') + (row.eq ? ' co-eq' : '') + (row.etc ? ' co-etc' : '');
    var k = document.createElement('span'); k.className = 'k'; k.textContent = row.k;
    var v = document.createElement('span'); v.className = 'v'; v.textContent = row.v;
    d.appendChild(k); d.appendChild(v); out.appendChild(d);
  }

  var tot = document.createElement('div');
  tot.className = 'co-total';
  var tk = document.createElement('span'); tk.className = 'k'; tk.textContent = '예상 합계(표준요금)';
  var tv = document.createElement('span'); tv.className = 'v'; tv.textContent = won0(r.total);
  tot.appendChild(tk); tot.appendChild(tv); out.appendChild(tot);

  if (r.equip) {
    var eqRow = document.createElement('div');
    eqRow.className = 'co-row co-eq';
    var ek = document.createElement('span'); ek.className = 'k'; ek.textContent = '구난장비 포함 참고';
    var ev = document.createElement('span'); ev.className = 'v'; ev.textContent = won0(r.totalWithEq);
    eqRow.appendChild(ek); eqRow.appendChild(ev); out.appendChild(eqRow);
  }

  var note = document.createElement('div');
  note.className = 'co-note';
  var lines = [];
  for (var n = 0; n < r.notes.length; n++) lines.push('• ' + r.notes[n]);
  note.textContent = lines.join('\n');
  out.appendChild(note);

  var stamp = document.createElement('div');
  stamp.className = 'co-stamp';
  stamp.setAttribute('role', 'button');
  stamp.setAttribute('tabindex', '0');
  stamp.setAttribute('aria-label', '기사 사업자 정보 입력 | 수정 — 누르면 입력 칸이 열립니다');
  var sl = bizBoxLines();
  var custom = sl.length > 0;
  var stampTxt = custom ? sl.join('\n') : '렉카연대 | 1599-4984';
  var stx = document.createElement('span');
  stx.className = 'cs-tx';
  stx.textContent = stampTxt;
  if (custom) {
    var last = document.createElement('b');
    last.textContent = '  (내 폰에만 저장됨 | 서버 전송 없음)';
    stx.appendChild(last);
  }
  var sbtn = document.createElement('span');
  sbtn.className = 'cs-edit';
  sbtn.setAttribute('aria-hidden', 'true');
  sbtn.textContent = ' 입력 | 수정';
  stamp.appendChild(stx);
  stamp.appendChild(sbtn);
  stamp.onclick = function () { openCalcBiz(); };
  stamp.onkeydown = function (ev) {
    if (ev.key === 'Enter' || ev.key === ' ') {
      if (ev.preventDefault) ev.preventDefault();
      openCalcBiz();
    }
  };
  out.appendChild(stamp);

  /* 계산기 사용 통계 — 실패해도 화면에는 영향 없음 */
  if (window.__rkStat && !window.__rkCalcSent) {
    window.__rkCalcSent = 1;
    try { window.__rkStat('calc', '요금'); } catch (e) {}
  }
  /* v56 — 계산 내용이 바뀔 때마다  홈택스 공급가액 | 세액도 같이 맞춘다 */
  try { htxRender(); } catch (e) {}
}
function calcText() {
  var r = calcData();
  var i = r.s - 1, f = FEE[i];
  var t = '[' + bizName() + '] 표준 견인요금 산출 내역 (' + r.stamp + ')\n';
  t += '• 차종 구간: ' + f.name + ' | ' + f.range + '\n';
  if (r.carModel) t += '• 피견인 차종: ' + r.carModel + '\n';
  if (r.carNo) t += '• 차량번호: ' + r.carNo + '\n';
  if (r.route) t += '• 견인지: ' + r.route + '\n';
  t += '• 적재: ' + r.loadLabel + '\n';
  t += '• 편도 거리: ' + calcKmLabel(r) + '\n';
  t += '• 기본요금(10km까지): ' + won0(FEE5[0][1][i]) + '\n';
  if (r.extra > 0) t += '• 거리추가: ' + won0(r.extra) + '\n';
  t += '• 견인운임: ' + won0(r.fare) + '\n';
  if (r.hbN) t += '• 하체작업 ' + r.hbN + '건' + (r.hbFromHandle ? ' (후방견인 핸들고정작업)' : '') + ': ' + won0(r.hb) + '\n';
  if (r.handle) t += '• 핸들고정작업 (후방견인 필수): ' + (r.hbFromHandle ? '하체작업 1건에 합산' : '하체작업 1건에 포함 (중복 없음)') + '\n';
  if (r.safeFee) t += '• 안전조치비: ' + won0(r.safeFee) + '\n';
  for (var j = 0; j < r.adjs.length; j++) t += '• ' + r.adjs[j].k + ': ' + won0(r.adjs[j].amt) + '\n';
  if (r.dolly) t += '• 돌리(견인장비): ' + won0(r.dolly) + '\n';
  if (r.store) t += '• 보관료 ' + r.storeDays + '일 × ' + won0(r.storeRate) + ': ' + won0(r.store) + '\n';
  for (var e = 0; e < (r.etc || []).length; e++) t += '• 기타 품목 비용' + (r.etc[e].name ? ' (' + r.etc[e].name + ')' : '') + ': ' + won0(r.etc[e].cost) + '\n';
  t += '• 예상 합계: ' + won0(r.total) + '\n';
  for (var q = 0; q < (r.eqList || []).length; q++) t += '• ' + r.eqList[q].k + ' 별도: ' + won0(r.eqList[q].v) + '\n';
  if (r.equip) t += '• 구난장비 합계: ' + won0(r.equip) + ' (포함 참고 ' + won0(r.totalWithEq) + ')\n';
  if (r.note) t += '• 비고: ' + r.note + '\n';
  for (var n = 0; n < r.notes.length; n++) t += '• ' + r.notes[n] + '\n';
  t += bizTextBlock().join('\n');
  return t;
}
function copyCalc() {
  var txt = calcText();
  copyText(txt, function (ok) {
    calcState(ok ? '내역을 복사했어요. 문자 | 카톡에 붙여 넣으세요.' : '복사가 안 되면 이미지 저장으로 보내 주세요.', !ok);
    if (ok) setTimeout(function () { calcState(''); }, 4000);
  });
}
function calcSmsHref() {
  var ua = navigator.userAgent || '';
  var sep = /iPad|iPhone|iPod/.test(ua) ? '&' : '?';
  return 'sms:' + sep + 'body=' + encodeURIComponent(calcText());
}
function sendCalcSms() {
  try { window.location.href = calcSmsHref(); } catch (e) {}
  calcState('문자 앱을 열었어요. 받는 분 번호를 넣고 보내 주세요.');
  if (window.__rkStat) { try { window.__rkStat('calc_sms', '요금'); } catch (e) {} }
}
function calcMailHref() {
  var r = calcData();
  var subject = '[' + bizName() + '] 표준 견인요금표' + (r.carNo ? ' ' + r.carNo : '') + ' ' + r.stamp + ' (' + won0(r.total) + ')';
  return 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(calcText());
}
function sendCalcMail() {
  try { window.location.href = calcMailHref(); } catch (e) {}
  calcState('메일 앱을 열었어요. 받는 분 주소를 넣고 보내 주세요.');
  if (window.__rkStat) { try { window.__rkStat('calc_mail', '요금'); } catch (e) {} }
}
function calcWrapText(ctx, text, maxW) {
  var chars = String(text).split('');
  var lines = [], cur = '';
  for (var i = 0; i < chars.length; i++) {
    var nxt = cur + chars[i];
    if (cur && ctx.measureText(nxt).width > maxW) { lines.push(cur); cur = chars[i]; }
    else cur = nxt;
  }
  if (cur) lines.push(cur);
  return lines;
}
function calcRoundRect(ctx, X, Y, W, H, R) {
  ctx.beginPath();
  ctx.moveTo(X + R, Y);
  ctx.lineTo(X + W - R, Y); ctx.quadraticCurveTo(X + W, Y, X + W, Y + R);
  ctx.lineTo(X + W, Y + H - R); ctx.quadraticCurveTo(X + W, Y + H, X + W - R, Y + H);
  ctx.lineTo(X + R, Y + H); ctx.quadraticCurveTo(X, Y + H, X, Y + H - R);
  ctx.lineTo(X, Y + R); ctx.quadraticCurveTo(X, Y, X + R, Y);
  ctx.closePath();
}
function renderAnswerCardPng(o) {
  o = o || {};
  var FT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  var W = 900, P = 48, AW = W - P * 2;
  var meas = document.createElement('canvas').getContext('2d');
  var q = String(o.question || '').replace(/\s+/g, ' ').trim();
  var body = String(o.text || '').replace(/\r/g, '');
  var raw = body.split('\n');
  var lines = [], i, j;
  meas.font = '700 27px ' + FT;
  var MAXL = 44;                              /* 너무 긴 답변은 44줄까지만 — 아래에 '…' */
  for (i = 0; i < raw.length; i++) {
    var para = raw[i].replace(/[ \t]+$/, '');
    if (!para.trim()) { if (lines.length && lines[lines.length - 1] !== '') lines.push(''); continue; }
    var ls = calcWrapText(meas, para, AW - 6);
    for (j = 0; j < ls.length; j++) lines.push(ls[j]);
  }
  while (lines.length && lines[0] === '') lines.shift();
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  var cut = false;
  if (lines.length > MAXL) { lines = lines.slice(0, MAXL); cut = true; }
  var LH = 44, bodyH = lines.length * LH + (cut ? LH : 0);
  var qLines = [], qH = 0;
  if (q) {
    meas.font = '800 24px ' + FT;
    qLines = calcWrapText(meas, '문의 · ' + q, AW - 64);
    if (qLines.length > 2) { qLines = qLines.slice(0, 2); qLines[1] = qLines[1].slice(0, -1) + '…'; }
    qH = qLines.length * 36 + 34;
  }
  var headH = 148, footH = 150;
  var H = P + headH + (qH ? 20 + qH : 0) + 26 + bodyH + 30 + footH + P;

  var c = document.createElement('canvas');
  c.width = W; c.height = H;
  var x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'middle'; x.textAlign = 'left';

  /* 헤더 */
  x.fillStyle = '#0f2744';
  calcRoundRect(x, P, P, AW, headH, 22); x.fill();
  x.fillStyle = 'rgba(255,255,255,.74)'; x.font = '700 21px ' + FT;
  x.fillText('전국 렉카 | 긴급출동 | 24시간', P + 30, P + 44);
  x.fillStyle = '#ffffff'; x.font = '900 40px ' + FT;
  x.fillText('렉카연대 24시 긴급출동', P + 30, P + 96);
  x.textAlign = 'right';
  x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '700 19px ' + FT;
  x.fillText(o.when || quoteWhenNow(), W - P - 30, P + 40);
  x.fillStyle = '#ffc3d5'; x.font = '900 23px ' + FT;
  x.fillText('1599-4984', W - P - 30, P + 78);
  x.textAlign = 'left';

  var y = P + headH;
  /* 문의(질문) 줄 — 있을 때만 */
  if (qH) {
    y += 20;
    x.fillStyle = '#fdf1f5';
    calcRoundRect(x, P, y, AW, qH, 14); x.fill();
    x.strokeStyle = '#f6d3e0'; x.lineWidth = 1.5;
    calcRoundRect(x, P, y, AW, qH, 14); x.stroke();
    x.fillStyle = '#9d174d'; x.font = '800 24px ' + FT;
    for (i = 0; i < qLines.length; i++) x.fillText(qLines[i], P + 22, y + 28 + i * 36);
    y += qH;
  }
  /* 본문 */
  y += 26;
  x.fillStyle = '#211722'; x.font = '700 27px ' + FT;
  for (i = 0; i < lines.length; i++) {
    if (lines[i] === '') continue;
    x.fillText(lines[i], P + 4, y + 22 + i * LH);
  }
  if (cut) x.fillText('…', P + 4, y + 22 + lines.length * LH);
  y += bodyH + 30;

  /* 하단 대표번호 */
  x.fillStyle = '#fce7f0';
  calcRoundRect(x, P, y, AW, footH, 18); x.fill();
  x.fillStyle = '#c2185b'; x.font = '900 19px ' + FT;
  x.fillText('전국 24시 | 연중무휴', P + 28, y + 36);
  x.fillStyle = '#9d174d'; x.font = '900 44px ' + FT;
  x.fillText('대표번호 1599-4984', P + 28, y + 86);
  x.fillStyle = '#7b6a72'; x.font = '700 20px ' + FT;
  x.fillText('문자 010-4949-1079 | 전문상담 010-8753-4982', P + 28, y + 124);
  return c;
}
function bubCardText(bub) {
  if (!bub) return '';
  var t = (bub._fullText != null) ? String(bub._fullText) : String(bub.innerText || '');
  var vi = t.indexOf(VEH_LINE);
  if (vi > 0) t = t.slice(0, vi);
  t = t.replace(/\u2715|\u00a0/g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return t;
}
function bubQuestionOf(bub) {
  var p = bub ? bub.previousElementSibling : null;
  while (p && !(p.classList && p.classList.contains('bub'))) p = p.previousElementSibling;
  if (!p || !p.classList.contains('me')) return '';
  return String(p.textContent || '').replace(/\u2715/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70);
}
function bubImageSave(bub, btn) {
  var model = null;
  try { if (bub && typeof bub._imgModelMake === 'function') model = bub._imgModelMake(); } catch (e) { model = null; }
  var d = new Date();
  var stamp = '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes());
  var canvas, name;
  try {
    if (model) {
      canvas = renderQuoteTablePng(model);
      name = '렉카연대_요금안내표_' + stamp + '.png';
    } else {
      canvas = renderAnswerCardPng({text: bubCardText(bub), question: bubQuestionOf(bub), when: quoteWhenNow()});
      name = '렉카연대_안내_' + stamp + '.png';
    }
  } catch (e) { setToast('이미지를 만들지 못했어요. 문자 | 카톡 내용 복사로 보내 주세요.'); return null; }
  var pack;
  try { pack = quotePngBytes(canvas); } catch (e) { setToast('이미지를 만들지 못했어요.'); return null; }
  quoteImgState = {src: pack.url, name: name, blob: pack.blob};
  /* v44(#23755 #23769) — 바로 내려받지 않고 미리보기 창을 먼저 
     (크게 보기 | 핀치 줌 |  내 폰에 저장 |  바로 공유 | 닫기) */
  quoteImgOpen(pack.url,
    model ? '요금 안내표를 이미지로 만들었어요. 두 손가락으로 확대해 보고  내 폰에 저장 |  바로 공유하세요.'
          : '답변을 안내 카드로 만들었어요. 두 손가락으로 확대해 보고  내 폰에 저장 |  바로 공유하세요.',
    model ? ' 렉카연대 요금 안내표' : ' 렉카연대 24시 안내 카드');
  if (btn) {
    btn.classList.add('done'); btn.textContent = ' 미리보기 열림';
    setTimeout(function () { btn.classList.remove('done'); btn.textContent = ' 이미지 저장'; }, 2400);
  }
  if (window.__rkStat) { try { window.__rkStat('answer_png', model ? '요금' : '안내'); } catch (e) {} }
  return canvas;
}
function appendSaveImgAction(bub) {
  if (!bub || bub._imgBtn) return null;
  if (RK_BUB_UTIL_OFF) return null;          /* v538(#66708) — 말풍선 이미지 저장 버튼 없음 */
  var row = bub.querySelector('.bub-acts');
  if (!row) { row = document.createElement('div'); row.className = 'bub-acts'; bub.appendChild(row); }
  var host = row.querySelector('.vh-trio') || row;
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'bub-act saveimg';
  b.textContent = ' 이미지 저장';
  b.setAttribute('aria-label', '답변을 이미지로 저장');
  b.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); bubImageSave(bub, b); };
  if (host.classList && host.classList.contains('vh-trio')) {
    var sp = host.querySelector('.bub-act.speak');
    if (sp) host.insertBefore(b, sp); else host.appendChild(b);
  } else host.appendChild(b);
  bub._imgBtn = b;
  return b;
}
function quoteWhenNow() {
  var d = new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
         ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function renderQuoteTablePng(o) {
  var FT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  var W = 1080, P = 56, AW = W - P * 2;
  var meas = document.createElement('canvas').getContext('2d');
  var rows = o.rows || [], notes = o.notes || [], i, j;

  /* 빨간 원형 직인 — 사장님 전용 미니앱 표 이미지에만 (공개 웹앱은 다른 기사님 사업자를 쓰므로 없음) */
  function drawSeal(x, cx, cy, R) {
    var red = '#c62828', inner = R - 7;
    x.save();
    x.translate(cx, cy);
    x.rotate(-0.10);
    x.strokeStyle = red;
    x.lineWidth = 4;
    x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 1.6;
    x.beginPath(); x.arc(0, 0, inner, 0, Math.PI * 2); x.stroke();
    x.fillStyle = red;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = '900 ' + Math.round(R * 0.24) + 'px ' + FT;
    x.fillText('렉카연대', 0, -Math.round(R * 0.30));
    x.font = '900 ' + Math.round(R * 0.44) + 'px ' + FT;
    x.fillText('목지수', 0, Math.round(R * 0.13));
    x.restore();
  }

  /* 작성 박스 모델 — 한 줄에 한 항목씩(업태 | 종목만 한 줄에 나란히), 글씨는 전체 문맥에 맞게 작게 */
  function stampBoxModel(linesOverride) {
    var IW = AW - 44;
    var LH = 24;                      /* 한 줄 높이 */
    var model = {rows: [], h: 0};
    var maxW = IW - (RK_SEAL ? 112 : 0);   /* 직인 자리만큼은 비워 둔다 */
    function txtW(t, font) { meas.font = font; return meas.measureText(t).width; }
    function push(cells) {
      var row = {cells: []}, maxN = 0, k, c;
      for (k = 0; k < cells.length; k++) {
        c = cells[k];
        if (!c.tx) continue;
        meas.font = (c.bold || 700) + ' ' + c.size + 'px ' + FT;
        var ls = calcWrapText(meas, c.tx, c.w || maxW);
        if (!ls.length) continue;
        row.cells.push({lines: ls, x: c.x, size: c.size, color: c.color || '#0f172a', bold: c.bold || 700});
        if (ls.length > maxN) maxN = ls.length;
      }
      if (!row.cells.length) return;
      row.h = maxN * LH + 4;
      model.rows.push(row);
    }
    function line(tx, opts) {
      if (!tx) return;
      opts = opts || {};
      push([{tx: tx, x: 0, size: opts.size || 16, color: opts.color, bold: opts.bold}]);
    }
    /* 사업자 라벨 — 청구·견적서(quote.html 최신본)와 같게 14px 회색, 글자를 균등하게 나눠
       '사업자등록번호' 폭에 꼭 맞춰 오른쪽 끝을 같게 정렬한다 */
    var LAB_FONT = '600 14px ' + FT;
    var LAB_W = txtW('사업자등록번호', LAB_FONT);            /* 라벨 칸 폭 */
    var VAL_X = Math.ceil(LAB_W) + 16;                        /* 값이 시작하는 x */
    function labelCells(label) {
      var chars = String(label).split(''), n = chars.length, cells = [], i, cw, x;
      for (i = 0; i < n; i++) {
        cw = txtW(chars[i], LAB_FONT);
        x = n === 1 ? 0 : i * (LAB_W - cw) / (n - 1);         /* 첫 글자 왼쪽 끝 ~ 끝 글자 오른쪽 끝 */
        cells.push({tx: chars[i], x: x, size: 14, bold: 600, color: '#6b7280'});
      }
      return cells;
    }
    function lab(label, val, opts) {
      if (!val) return [];
      var out = labelCells(label);
      out.push({tx: String(val), x: VAL_X, size: 16, bold: (opts && opts.bold) || 700,
                w: Math.max(80, maxW - VAL_X), color: (opts && opts.color) || '#0f172a'});
      return out;
    }
    var b = (linesOverride && linesOverride.length) ? null : bizLoad();
    if (linesOverride && linesOverride.length) {
      for (var q0 = 0; q0 < linesOverride.length; q0++) {
        line(linesOverride[q0], {size: 16, bold: q0 === 0 ? 900 : 700, color: '#0f172a'});
      }
    } else if (!b) {
      line('렉카연대 | 1599-4984', {size: 17, bold: 900});
    } else {
      /* 사업자등록번호 → 상호 → 대표자(옆에 직인) → 업태 → 종목 → 소재지 — 6줄만
         담당자 | 연락처는 맨 아래 한 줄로 내린다(중복 줄 없이) */
      push(lab('사업자등록번호', b.no));
      push(lab('상호', b.name || '렉카연대', {bold: 900}));
      var ceoRow = model.rows.length;          /* 직인을 이 줄 옆에 둔다 */
      push(lab('대표자', b.ceo));
      push(lab('업태', b.type));
      push(lab('종목', b.item));
      push(lab('소재지', b.addr));
      model.ceoRow = ceoRow;
    }
    model.h = 20;
    for (i = 0; i < model.rows.length; i++) model.h += model.rows[i].h;
    model.h += 12;
    /* 직인은 대표자 줄 옆(오른쪽)에 — 박스 안쪽 좌상단 기준 좌표 */
    if (RK_SEAL) {
      var acc = 20;
      if (model.ceoRow != null) {
        for (i = 0; i < model.ceoRow && i < model.rows.length; i++) acc += model.rows[i].h;
      }
      model.seal = {cx: IW - 54, cy: acc + 16, r: 50};
    }
    return model;
  }

  meas.font = '700 21px ' + FT;
  var noteLines = [];
  for (i = 0; i < notes.length; i++) {
    var ls = calcWrapText(meas, '• ' + notes[i], AW - 20);
    for (j = 0; j < ls.length; j++) noteLines.push(ls[j]);
  }
  /* 작성 (사업자 각인) 박스 — 표준요금계산서 양식:
     사업자등록번호(올 첫 줄·왼쪽) → 상호(단독 큰 글씨) → 대표 | 업태 → 담당자 | 종목(아래 오른쪽) → 연락처 → 소재지 */
  var rowH = 62, headH = 156;
  /* 행 높이 — 긴 '신고사항 | 기타' 항목은 작은 글씨로 줄바꿈해 짤리지 않게 */
  var rowHts = [], rowKs = [], rowHAll = 0, _ri, _row, _vw, _maxK, _kf, _lines;
  for (_ri = 0; _ri < rows.length; _ri++) {
    _row = rows[_ri];
    meas.font = (_row.sub ? '900 25px ' : '800 23px ') + FT;
    _vw = meas.measureText(_row.v).width;
    _maxK = Math.max(150, AW - 18 - 18 - _vw - 24);
    _kf = _row.sub ? '800 23px ' : '700 21px ';
    meas.font = _kf + FT;
    _lines = null;
    if (_row.etc || meas.measureText(_row.k).width > _maxK) {
      _kf = '700 17px ';
      meas.font = _kf + FT;
      if (_row.etc || meas.measureText(_row.k).width > _maxK) _lines = calcWrapText(meas, _row.k, _maxK);
    }
    rowKs.push({font: _kf, lines: _lines});
    rowHts.push(Math.max(rowH, (_lines ? _lines.length : 1) * 24 + 22));
    rowHAll += rowHts[rowHts.length - 1];
  }
  var noteH = noteLines.length * 32 + 22;
  var sb = stampBoxModel(o.stamp);
  var stampH = sb.h;
  var eqH = 0;
  var eqLines = o.eqLines || (o.eqAmount ? [{label: o.eqLabel || '구난장비', amount: o.eqAmount}] : []);
  if (eqLines.length) eqH = 40 * eqLines.length;
  /* 비고 | 특이사항 — 예상 합계 바로 아래 안내 문구 위 */
  var remark = o.remark ? String(o.remark) : '';
  var remarkLines = [];
  if (remark) {
    meas.font = '700 21px ' + FT;
    remarkLines = calcWrapText(meas, remark, AW - 44);
  }
  var remH = remarkLines.length ? (52 + remarkLines.length * 30) : 0;
  var H = P + headH + 24 + rowHAll + 14 + 96 + eqH + (remH ? 12 + remH : 0) + 18 + noteH + 16 + stampH + 16 + 78 + P;

  var c = document.createElement('canvas');
  c.width = W; c.height = H;
  var x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H);
  x.textBaseline = 'middle'; x.textAlign = 'left';

  /* 헤더 — 딥 네이비 카드 */
  x.fillStyle = '#0f2744';
  calcRoundRect(x, P, P, AW, headH, 22); x.fill();
  x.fillStyle = 'rgba(255,255,255,.74)'; x.font = '700 21px ' + FT;
  x.fillText('렉카연대 전국 네트워크 서비스', P + 30, P + 46);
  x.fillStyle = '#ffffff'; x.font = '900 42px ' + FT;
  x.fillText(o.title || '표준 견인요금 산출 내역', P + 30, P + 100);
  x.textAlign = 'right';
  x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '700 19px ' + FT;
  x.fillText(o.when || quoteWhenNow(), W - P - 30, P + 40);
  x.fillStyle = '#ffc3d5'; x.font = '900 23px ' + FT;
  x.fillText('1599-4984', W - P - 30, P + 78);
  x.textAlign = 'left';

  var y = P + headH + 24;
  var avail = AW;
  for (i = 0; i < rows.length; i++) {
    var row = rows[i], rh = rowHts[i] || rowH, ks = rowKs[i] || {font: '700 21px ', lines: null};
    if (i % 2 === 1) { x.fillStyle = '#fdf4f7'; x.fillRect(P, y, avail, rh); }
    x.strokeStyle = '#f3dbe4'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(P, y); x.lineTo(W - P, y); x.stroke();
    x.fillStyle = row.sub ? '#1d4ed8' : '#7b6a72';
    x.font = ks.font + FT;
    if (ks.lines) {
      for (var L = 0; L < ks.lines.length; L++) x.fillText(ks.lines[L], P + 18, y + 22 + L * 24);
    } else {
      x.fillText(row.k, P + 18, y + rh / 2);
    }
    var vFont = row.sub ? '900 25px ' : '800 23px ';
    x.font = vFont + FT;
    x.fillStyle = row.sub ? '#1d4ed8' : (row.eq ? '#c2185b' : '#211722');
    x.textAlign = 'right';
    x.fillText(row.v, W - P - 18, y + rh / 2);
    x.textAlign = 'left';
    y += rh;
  }

  /* 합계 — 연한 핑크 박스 */
  y += 14;
  x.fillStyle = '#fce7f0';
  calcRoundRect(x, P, y, avail, 96, 16); x.fill();
  x.fillStyle = '#c2185b'; x.font = '900 25px ' + FT;
  x.fillText(o.totalLabel || '예상 합계 (표준요금)', P + 24, y + 48);
  x.textAlign = 'right'; x.font = '900 40px ' + FT;
  x.fillText(won0(o.total), W - P - 24, y + 48); x.textAlign = 'left';
  y += 96 + 8;
  if (eqLines.length) {
    x.fillStyle = '#c2185b'; x.font = '700 20px ' + FT;
    for (i = 0; i < eqLines.length; i++) {
      var eqt = '+ ' + eqLines[i].label + ' 별도 ' + won0(eqLines[i].amount);
      if (i === eqLines.length - 1) eqt += '  →  포함 참고 ' + won0(o.eqTotal);
      x.fillText(eqt, P + 6, y + 20 + i * 40);
    }
    y += eqH;
  }

  /* 비고 — 입력한 특이사항이 있을 때만 그린다 */
  if (remH) {
    y += 12;
    x.fillStyle = '#f5f8ff';
    calcRoundRect(x, P, y, avail, remH, 14); x.fill();
    x.strokeStyle = '#d7e4fb'; x.lineWidth = 1.5;
    calcRoundRect(x, P, y, avail, remH, 14); x.stroke();
    x.fillStyle = '#1d4ed8'; x.font = '900 19px ' + FT;
    x.fillText('비고', P + 22, y + 24);
    x.fillStyle = '#2a2230'; x.font = '700 21px ' + FT;
    for (i = 0; i < remarkLines.length; i++) x.fillText(remarkLines[i], P + 22, y + 50 + i * 30);
    y += remH;
  }

  /* 참고 문구 */
  y += 18;
  x.fillStyle = '#7b6a72'; x.font = '700 21px ' + FT;
  for (i = 0; i < noteLines.length; i++) x.fillText(noteLines[i], P + 4, y + 14 + i * 32);
  y += noteH;

  /* 작성 (사업자 각인) — 기사님 사업자 정보가 있으면 그대로, 없으면 렉카연대 | 담당자 목인수 | 1599-4984 */
  y += 16;
  x.setLineDash([9, 7]); x.strokeStyle = '#f2c4d4'; x.lineWidth = 2;
  calcRoundRect(x, P, y, avail, stampH, 14); x.stroke();
  x.setLineDash([]);
  /* 소제목 없이 바로 사업자 정보부터 — 행마다 왼쪽 정렬 */
  var sy = y + 18, row, cell, ty, q;
  for (i = 0; i < sb.rows.length; i++) {
    row = sb.rows[i];
    for (j = 0; j < row.cells.length; j++) {
      cell = row.cells[j];
      x.fillStyle = cell.color;
      x.font = cell.bold + ' ' + cell.size + 'px ' + FT;
      for (q = 0; q < cell.lines.length; q++) {
        ty = sy + 11 + q * 24;
        x.fillText(cell.lines[q], P + 22 + cell.x, ty);
      }
    }
    sy += row.h;
  }
  if (sb.seal) drawSeal(x, P + 22 + sb.seal.cx, y + sb.seal.cy, sb.seal.r);
  y += stampH + 16;

  /* 바닥 연락처 — 렉카연대 대표번호 (+ 기사님이 입력한 연락처가 있을 때만 그 번호), 가운데 정렬
     사장님 개인번호(010-8753-4982)는 기사용 출력물에 절대 넣지 않는다 */
  x.fillStyle = '#7b6a72'; x.font = '700 18px ' + FT;
  x.fillText(o.footer || '국토교통부 고시 「구난형 특수자동차 운임 | 요금표」(2020.10.1 시행 | 부가세 포함) 기준', P + 2, y + 18);
  var footTel = bizGet('tel');
  var footTx = RK_FOOT || ('렉카연대 1599-4984 | ' + ((footTel && footTel.indexOf('1599-4984') !== 0) ? (footTel + ' | ') : '') + '전국 24시간 출동');
  x.fillStyle = '#c2185b';
  /* 미니앱(사장님 전용)은 담당 | 연락처 | 메일까지 한 줄에 — 14px 단정하게 */
  x.font = (RK_FOOT ? '700 14px ' : '900 17px ') + FT;
  x.textAlign = 'center';
  x.fillText(footTx, W / 2, y + 50);
  x.textAlign = 'left';
  return c;
}