/* m85025 — index.html L85025 에서 분리 (v621) */
var RK_CCTV_DUO_KEY = 'rk-cctv-duo';
function rkCctvDuoOn() {
  try { var v = localStorage.getItem(RK_CCTV_DUO_KEY); if (v === '0') return false; if (v === '1') return true; } catch (e) {}
  return rkCctv.duo !== false;
}
function rkCctvFocusSlot() { return rkCctv.focus === 1 ? 1 : 0; }
function rkCctvVid() {
  return document.getElementById(rkCctvFocusSlot() === 1 ? 'cctv-video2' : 'cctv-video');
}
function rkCctvFocusItem() { return rkCctvFocusSlot() === 1 ? rkCctv.sel2 : rkCctv.sel; }
function rkCctvState2(txt) {
  var b = document.getElementById('cctv-state2'), t = document.getElementById('cctv-state2-tx');
  if (!b) return;
  if (!txt) { b.hidden = true; return; }
  if (t) t.textContent = txt;
  b.hidden = false;
}
function rkCctvFocusSet(n, quiet) {
  rkCctv.focus = (n === 1) ? 1 : 0;
  var a = document.getElementById('cctv-slot1'), b = document.getElementById('cctv-slot2');
  if (a) a.classList.toggle('focus', rkCctv.focus === 0);
  if (b) b.classList.toggle('focus', rkCctv.focus === 1);
  if (!quiet) {
    try { setToast((rkCctv.focus === 1 ? '2번 창' : '1번 창') + '을 골랐습니다 — [녹화]·[촬영]·[전체화면]이 이 창에 작동합니다.'); } catch (e) {}
  }
}
function rkCctvDuoPaint() {
  var on = !!rkCctv.duo, b1 = document.getElementById('cctv-duo-on'), b2 = document.getElementById('cctv-duo-off');
  if (b1) { b1.classList.toggle('on', on); b1.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  if (b2) { b2.classList.toggle('on', !on); b2.setAttribute('aria-pressed', !on ? 'true' : 'false'); }
}
function rkCctvItem2() {
  var items = rkCctv.items || [], i;
  for (i = 1; i < items.length; i++) { if (items[i] && items[i].kind !== 'img') return items[i]; }
  for (i = 0; i < items.length; i++) { if (items[i] && items[i].kind !== 'img') return items[i]; }
  return null;
}
function rkCctvStop2() {
  if (rkCctv.watch2) { try { clearInterval(rkCctv.watch2); } catch (e0) {} rkCctv.watch2 = 0; }
  try { if (rkCctv.hls2) { rkCctv.hls2.destroy(); } } catch (e1) {}
  rkCctv.hls2 = null;
  var v = document.getElementById('cctv-video2');
  if (v) { try { v.pause(); } catch (e2) {} try { v.removeAttribute('src'); v.load(); } catch (e3) {} }
  rkCctv.sel2 = null;
  rkCctv.fails2 = 0;
}
function rkCctvAttach2(it) {
  var v = document.getElementById('cctv-video2');
  if (!v || !it) return;
  rkCctv.lastT2 = 0;
  rkCctv.lastMove2 = Date.now();
  try { if (rkCctv.hls2) { rkCctv.hls2.destroy(); } } catch (e0) {}
  rkCctv.hls2 = null;
  try { v.removeAttribute('src'); v.load(); } catch (e1) {}
  try { v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; } catch (e2) {}
  if (!v._rkDuoHook) {
    v._rkDuoHook = 1;
    try {
      v.addEventListener('playing', function () { rkCctvState2(''); rkCctv.fails2 = 0; });
      v.addEventListener('canplay', function () { rkCctvState2(''); });
    } catch (e3) {}
  }
  if (it.kind === 'hls') {
    if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
      v.src = it.stream;
      try { rkCctvPlaySafe(v); } catch (e4) {}
      return;
    }
    rkCctvHls(function () {
      var vv = document.getElementById('cctv-video2');
      if (!vv) return;
      if (!window.Hls || !Hls.isSupported()) {
        vv.src = it.stream;
        try { rkCctvPlaySafe(vv); } catch (e5) {}
        return;
      }
      try {
        var h = new Hls({
          enableWorker: true, lowLatencyMode: false,
          maxBufferLength: 60, maxMaxBufferLength: 120, backBufferLength: 60,
          liveSyncDurationCount: 5, liveMaxLatencyDurationCount: 16,
          manifestLoadingTimeOut: 12000, levelLoadingTimeOut: 12000, fragLoadingTimeOut: 20000,
          manifestLoadingMaxRetry: 2, fragLoadingMaxRetry: 3
        });
        rkCctv.hls2 = h;
        h.on(Hls.Events.ERROR, function (ev, d) { if (d && d.fatal) rkCctvReconnect2('영상 오류'); });
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { rkCctvPlaySafe(vv); } catch (e6) {} });
        h.attachMedia(vv);
        h.loadSource(it.stream);
        h.startLoad();
        try { rkCctvPlaySafe(vv); } catch (e7) {}
      } catch (e8) {
        vv.src = it.stream;
        try { rkCctvPlaySafe(vv); } catch (e9) {}
      }
    });
  } else {
    v.loop = true;
    v.src = it.stream + '&t=' + Date.now();
    try { rkCctvPlaySafe(v); } catch (e10) {}
  }
}
function rkCctvWatch2Start() {
  if (rkCctv.watch2) return;
  rkCctv.watch2 = setInterval(function () {
    var v = document.getElementById('cctv-video2');
    if (!v || !rkCctv.sel2) return;
    var sh = document.getElementById('cctv-sheet');
    if (sh && sh.hidden) return;
    if (v.error) { rkCctv.lastMove2 = 0; rkCctvReconnect2('영상 오류'); return; }
    if (v.paused) { try { rkCctvPlaySafe(v); } catch (e0) {} }
    if (v.currentTime > rkCctv.lastT2 + 0.05) { rkCctv.lastT2 = v.currentTime; rkCctv.lastMove2 = Date.now(); return; }
    if (Date.now() - rkCctv.lastMove2 > 18000) { rkCctv.lastMove2 = Date.now(); rkCctvReconnect2('멈춤'); }
  }, 2500);
}
function rkCctvReconnect2(reason) {
  if (!rkCctv.sel2) return;
  var now = Date.now();
  if (rkCctv.busy2 && (now - rkCctv.retryAt2) < 4000) return;
  rkCctv.busy2 = 1; rkCctv.retryAt2 = now;
  rkCctv.fails2 = (rkCctv.fails2 || 0) + 1;
  if (rkCctv.fails2 > 6) { rkCctv.busy2 = 0; rkCctvState2('이 CCTV는 지금 영상이 어렵습니다 — 다른 CCTV를 골라 주세요.'); return; }
  rkCctvState2('다시 연결 중…');
  var it = rkCctv.sel2;
  setTimeout(function () {
    rkCctv.busy2 = 0;
    if (!rkCctv.sel2) return;
    var live = rkCctvFind(it.name);
    if (live && live.url !== it.url) rkCctv.sel2 = live;
    rkCctvAttach2(rkCctv.sel2);
  }, 600);
}
function rkCctvPlay2(it) {
  if (!it) return false;
  rkCctv.sel2 = it;
  var s2 = document.getElementById('cctv-slot2');
  if (s2) s2.hidden = false;
  var n = document.getElementById('cctv-now-name2');
  if (n) n.textContent = (it.name || 'CCTV') + ' · ' + it.distKm + 'km';
  rkCctvState2('연결 중…');
  rkCctvAttach2(it);
  rkCctvWatch2Start();
  try { rkCmapSel(it); } catch (e0) {}
  return false;
}
function rkCctvDuoSet(on, silent) {
  on = (on !== false);
  rkCctv.duo = on;
  try { localStorage.setItem(RK_CCTV_DUO_KEY, on ? '1' : '0'); } catch (e0) {}
  var p = document.getElementById('cctv-player');
  if (p) p.classList.toggle('duo', on);
  rkCctvDuoPaint();
  if (!on) {
    rkCctvStop2();
    var s = document.getElementById('cctv-slot2');
    if (s) s.hidden = true;
    if (rkCctv.focus === 1) rkCctvFocusSet(0, true);
    if (!silent) { try { setToast('1창만 보기로 바꿨습니다.'); } catch (e1) {} }
    return false;
  }
  var it = rkCctvItem2();
  var s2a = document.getElementById('cctv-slot2');
  if (s2a) s2a.hidden = false;   /* v588(#82099) — 목록이 오기 전에도 2번 창 자리를 먼저 보여 준다 */
  if (it && (!rkCctv.sel2 || rkCctv.sel2.name !== it.name)) rkCctvPlay2(it);
  else {
    var s2 = document.getElementById('cctv-slot2');
    if (s2 && rkCctv.sel2) s2.hidden = false;
  }
  if (!silent) { try { setToast('2창 동시 보기 — 아래(PC는 오른쪽) 창은 그다음 가까운 CCTV입니다. 창을 누르면 그 창이 골라집니다.'); } catch (e2) {} }
  return false;
}
function rkCctvDuoAuto() {
  if (!rkCctvDuoOn()) { rkCctvDuoSet(false, true); return; }
  rkCctvDuoSet(true, true);
}
function rkCctvTap2(ev) {
  var t = ev && ev.target;
  if (t && (t.tagName === 'BUTTON' || (t.closest && t.closest('button')))) return;
  /* v583 — 방금 좌우로 밀어 CCTV를 넘겼으면 전체화면으로 열지 않는다(1번 창과 같은 규칙) */
  if (rkCctv._swipeAt && (Date.now() - rkCctv._swipeAt) < 420) return;
  if (rkCctv._panAt && (Date.now() - rkCctv._panAt) < 420) return;
  rkCctvFocusSet(1, true);
  rkCctvFull(!rkCctv.fs);
}
function rkCctvFull2() {
  rkCctvFocusSet(1, true);
  rkCctvFull(true);
  return false;
}
function rkCctvSlotClose2() {
  rkCctvStop2();
  var s = document.getElementById('cctv-slot2');
  if (s) s.hidden = true;
  if (rkCctv.focus === 1) rkCctvFocusSet(0, true);
  rkCctvDuoSet(false, true);
  try { setToast('2번 창 영상을 껐습니다 — 위 창은 그대로 재생 중입니다.'); } catch (e) {}
  return false;
}
try {
  window.rkCctvDuoSet = rkCctvDuoSet; window.rkCctvPlay2 = rkCctvPlay2;
  window.rkCctvFocusSet = rkCctvFocusSet; window.rkCctvSlotClose2 = rkCctvSlotClose2;
  window.rkCctvFull2 = rkCctvFull2; window.rkCctvTap2 = rkCctvTap2;
  window.rkCctvVid = rkCctvVid; window.rkCctvFocusItem = rkCctvFocusItem;
} catch (eW580) {}