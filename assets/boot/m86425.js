/* m86425 — index.html L86425 에서 분리 (v621) */
var rkLong = {
  on: 0, min: 30, slot: 0, name: '', rec: null, stream: null,
  cv: null, ctx: null, drawT: 0, tickT: 0, segAt: 0, totalAt: 0, chunksAt: 0,
  seg: 1, saved: 0, chunks: [], stopping: 0, spaceAt: 0, fail: 0,
  /* v581 — 조각(part)을 4MB 마다 보관소에 먼저 쌓아 메모리를 비운다 */
  segId: '', partNo: 0, bufBytes: 0, pending: 0
};
var RK_LONG_PART_BYTES = 4 * 1024 * 1024;
function rkLongDiskOn() {
  var c = document.getElementById('cctv-long-disk');
  return !!(c && c.checked);
}
function rkLongDiskSave() {
  try { setToast(rkLongDiskOn() ? '녹화 조각을 보관함과 PC의 Download 폴더에 함께 저장합니다.' : '녹화 조각을 지난 녹화 보관함에만 저장합니다.'); } catch (e) {}
  return false;
}
function rkLongVid() { return document.getElementById(rkLong.slot === 1 ? 'cctv-video2' : 'cctv-video'); }
function rkLongDraw() {
  var v = rkLongVid();
  if (!v || !v.videoWidth) return false;
  var w = v.videoWidth, h = v.videoHeight;
  /* v581 — 24시간 상시 녹화라 해상도를 960px 로 제한해 용량·메모리를 아낀다 */
  if (w > 960) { h = Math.round(h * (960 / w)); w = 960; }
  if (!rkLong.cv) { try { rkLong.cv = document.createElement('canvas'); } catch (e0) { return false; } }
  if (rkLong.cv.width !== w || rkLong.cv.height !== h) {
    rkLong.cv.width = w; rkLong.cv.height = h; rkLong.ctx = null;
  }
  if (!rkLong.ctx) { try { rkLong.ctx = rkLong.cv.getContext('2d'); } catch (e1) { return false; } }
  if (!rkLong.ctx) return false;
  try { rkLong.ctx.drawImage(v, 0, 0, w, h); } catch (e2) { return false; }
  return true;
}
function rkLongMinTx(min) {
  return (min === 60) ? '1시간마다 자동 저장' : ((min === 30) ? '30분마다 자동 저장' : (Math.round(min * 60) + '초마다 자동 저장(시험용)'));
}
function rkLongStart(min) {
  min = Number(min) || 30;
  if (rkLong.on && Math.abs(rkLong.min - min) < 1e-6) return rkLongStop();
  if (rkLong.on) rkLongStop(true);
  if (window.RK_SCHED && RK_SCHED.on && RK_SCHED.kind === 'cctv') {
    try { setToast('예약 녹화 중입니다 — [예약 취소·지금 저장]을 먼저 누른 뒤 연속 녹화를 시작해 주세요.'); } catch (e0) {}
    return false;
  }
  if (rkCctv.rec) {
    try { setToast('지금 녹화 중입니다 — [녹화 중지]를 먼저 누르면 이어서 연속 녹화를 시작할 수 있습니다.'); } catch (e1) {}
    return false;
  }
  var it = rkCctvFocusItem(), v = rkCctvVid();
  if (!it || !v || !v.videoWidth) {
    try { setToast('먼저 목록·지도에서 CCTV를 눌러 영상을 재생한 뒤 연속 녹화를 눌러 주세요.'); } catch (e2) {}
    return false;
  }
  if (!window.MediaRecorder || !document.createElement('canvas').captureStream) {
    try { setToast('이 브라우저는 연속 녹화를 지원하지 않습니다 — PC 크롬·엣지에서 이용해 주세요.'); } catch (e3) {}
    return false;
  }
  rkLong.slot = rkCctvFocusSlot();
  rkLong.name = String(it.name || '24시간 도로 CCTV');
  rkLong.min = min;
  rkLong.on = 1; rkLong.seg = 1; rkLong.saved = 0; rkLong.stopping = 0; rkLong.fail = 0;
  rkLong.totalAt = Date.now(); rkLong.segAt = Date.now();
  if (!rkLongDraw()) {
    rkLong.on = 0;
    try { setToast('영상이 아직 나오지 않았습니다 — 재생된 뒤에 다시 눌러 주세요.'); } catch (e4) {}
    return false;
  }
  try { rkLong.stream = rkLong.cv.captureStream(10); } catch (e5) { rkLong.stream = null; }
  if (!rkLong.stream || !rkLong.stream.getVideoTracks().length) {
    rkLong.stream = null; rkLong.on = 0;
    try { setToast('연속 녹화를 시작하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e6) {}
    return false;
  }
  rkLongSegBegin();
  if (!rkLong.rec) {
    rkLong.on = 0;
    try { rkLong.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e7) {} }); } catch (e8) {}
    rkLong.stream = null;
    return false;
  }
  if (rkLong.drawT) { try { clearInterval(rkLong.drawT); } catch (e9) {} }
  rkLong.drawT = setInterval(function () { rkLongDraw(); }, 100);
  if (rkLong.tickT) { try { clearInterval(rkLong.tickT); } catch (e10) {} }
  rkLong.tickT = setInterval(rkLongTick, 500);
  rkLongPaint();
  rkArchSpace();
  try { setToast('24시간 연속 분할 녹화 시작 — ' + rkLongMinTx(min) + ', 저장하고 곧바로 이어서 계속합니다.'); } catch (e11) {}
  try { if (navigator.vibrate) navigator.vibrate(30); } catch (e12) {}
  return false;
}
function rkLongSegBegin() {
  if (!rkLong.on || !rkLong.stream) return;
  var mime = '';
  try {
    if (window.MediaRecorder && MediaRecorder.isTypeSupported) {
      var list = ['video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      for (var i = 0; i < list.length; i++) {
        try { if (MediaRecorder.isTypeSupported(list[i])) { mime = list[i]; break; } } catch (e0) {}
      }
    }
  } catch (e1) {}
  var rec = null;
  try {
    rec = mime ? new MediaRecorder(rkLong.stream, { mimeType: mime, videoBitsPerSecond: 700000 })
      : new MediaRecorder(rkLong.stream);
  } catch (e2) {
    try { rec = new MediaRecorder(rkLong.stream); } catch (e3) { rec = null; }
  }
  if (!rec) {
    rkLong.fail++;
    rkLongFail('녹화 조각을 시작하지 못했습니다 — 잠시 뒤 저절로 다시 시도합니다.');
    return;
  }
  rkLong.chunks = [];
  rkLong.partNo = 0; rkLong.bufBytes = 0; rkLong.segId = 's' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
  rec.ondataavailable = function (ev) {
    if (!ev.data || !ev.data.size) return;
    rkLong.chunks.push(ev.data);
    rkLong.bufBytes += ev.data.size;
    if (rkLong.bufBytes >= RK_LONG_PART_BYTES) rkLongFlushPart(rkLong.segId);
  };
  rec.onstop = rkLongSegSaved;
  rec.onerror = function () { rkLong.fail++; };
  try { rec.start(2000); } catch (e4) {
    try { rec.start(); } catch (e5) {
      rkLong.rec = null; rkLong.fail++;
      rkLongFail('녹화를 이어 가지 못했습니다 — 잠시 뒤 저절로 다시 시도합니다.');
      return;
    }
  }
  rkLong.rec = rec;
  rkLong.chunksAt = Date.now();
  rkLong.segAt = rkLong.chunksAt;
}
function rkLongFail(msg) {
  try { setToast(msg); } catch (e0) {}
  if (!rkLong.on) return;
  if (rkLong.fail > 6) { rkLongStop(true); try { setToast('연속 녹화를 계속할 수 없어 멈췄습니다 — 지금까지 저장한 조각은 보관함에 있습니다.'); } catch (e1) {} return; }
  if (rkLong.retryT) { try { clearTimeout(rkLong.retryT); } catch (e2) {} }
  rkLong.retryT = setTimeout(function () {
    rkLong.retryT = 0;
    if (rkLong.on && (!rkLong.rec || rkLong.rec.state === 'inactive')) rkLongSegBegin();
  }, 2500);
}
function rkLongFlushPart(segId) {
  var ch = rkLong.chunks || [];
  rkLong.chunks = []; rkLong.bufBytes = 0;
  if (!ch.length) return;
  var type = (ch[0] && ch[0].type) || 'video/webm';
  var blob = null;
  try { blob = new Blob(ch, { type: type }); } catch (e0) { return; }
  if (!blob || !blob.size) return;
  var n = rkLong.partNo++;
  rkLong.pending++;
  try {
    rkArchPartPut(segId, n, blob, function () {
      rkLong.pending = Math.max(0, rkLong.pending - 1);
    });
  } catch (e1) { rkLong.pending = Math.max(0, rkLong.pending - 1); }
}
function rkLongSegSaved() {
  var segId = rkLong.segId || ('s' + Date.now());
  var at = rkLong.chunksAt || Date.now();
  var dur = Math.max(1, Math.round((Date.now() - at) / 1000));
  var buf = rkLong.chunks || [];
  rkLong.chunks = []; rkLong.bufBytes = 0;
  var hadParts = rkLong.partNo > 0;
  var meta = { at: at, dur: dur, name: rkLong.name, slot: rkLong.slot + 1, kind: 'long' };
  function deliver(blob) {
    rkLongPaint();
    if (!blob || !blob.size) return;
    rkLong.saved++;
    rkLongPaint();
    try { rkArchSave(blob, meta); } catch (e1) {}
    if (rkLongDiskOn()) {
      var ext = /mp4/i.test(blob.type || '') ? 'mp4' : 'webm';
      try { rkCctvSave(blob, 'rekka-cctv-long-' + rkCctvStamp() + '.' + ext); } catch (e2) {}
    }
  }
  if (!hadParts) {
    var one = null;
    if (buf.length) { try { one = new Blob(buf, { type: (buf[0] && buf[0].type) || 'video/webm' }); } catch (e3) { one = null; } }
    deliver(one);
  } else {
    var tail = null;
    if (buf.length) { try { tail = new Blob(buf, { type: (buf[0] && buf[0].type) || 'video/webm' }); } catch (e4) { tail = null; } }
    var need = rkLong.partNo, tries = 0;
    (function assemble() {
      if (rkLong.pending > 0 && tries++ < 25) { setTimeout(assemble, 160); return; }
      rkArchPartList(segId, function (list) {
        if (list.length < need && tries++ < 25) { setTimeout(assemble, 160); return; }
        var all = list.slice();
        if (tail) all.push(tail);
        var blob = null;
        try { blob = all.length ? new Blob(all, { type: (all[0] && all[0].type) || 'video/webm' }) : null; } catch (e5) { blob = null; }
        rkArchPartClear(segId);
        deliver(blob);
      });
    })();
  }
  if (rkLong.on && !rkLong.stopping) {
    rkLong.seg++;
    rkLongSegBegin();
  }
}
function rkLongSegCut() {
  var rec = rkLong.rec;
  if (!rec) { rkLongSegBegin(); return; }
  if (rec.state === 'inactive') { rkLongSegSaved(); return; }
  try { rec.stop(); } catch (e) { rkLongSegSaved(); }
}
function rkLongTick() {
  if (!rkLong.on) return;
  var now = Date.now();
  if (now - rkLong.segAt >= rkLong.min * 60000) rkLongSegCut();
  if (now - (rkLong.spaceAt || 0) > 9000) { rkLong.spaceAt = now; rkArchSpace(); }
  rkLongPaint(now);
}
function rkLongPaint(now) {
  now = now || Date.now();
  var run = document.getElementById('cctv-long-run');
  if (run) run.hidden = !rkLong.on;
  var box = document.getElementById('cctv-long');
  if (box) {
    var bs = box.querySelectorAll('.rk-long-btns button');
    for (var i = 0; i < bs.length; i++) {
      var on = !!rkLong.on && Math.abs(Number(bs[i].getAttribute('data-min')) - rkLong.min) < 1e-6;
      bs[i].classList.toggle('on', on);
      bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  if (!rkLong.on) return;
  var el = document.getElementById('cctv-long-el');
  if (el) {
    var t = Math.max(0, Math.floor((now - rkLong.totalAt) / 1000));
    var h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    el.textContent = rkArchPad(h) + ':' + rkArchPad(m) + ':' + rkArchPad(s);
  }
  var sg = document.getElementById('cctv-long-seg');
  if (sg) sg.textContent = String(rkLong.seg);
  var sv = document.getElementById('cctv-long-saved');
  if (sv) sv.textContent = String(rkLong.saved);
}
function rkLongStop(quiet) {
  if (!rkLong.on) return false;
  var saved = rkLong.saved;
  rkLong.on = 0; rkLong.stopping = 1;
  if (rkLong.tickT) { try { clearInterval(rkLong.tickT); } catch (e0) {} rkLong.tickT = 0; }
  if (rkLong.drawT) { try { clearInterval(rkLong.drawT); } catch (e1) {} rkLong.drawT = 0; }
  if (rkLong.retryT) { try { clearTimeout(rkLong.retryT); } catch (e2) {} rkLong.retryT = 0; }
  var rec = rkLong.rec;
  rkLong.rec = null;
  if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e3) { try { rkLongSegSaved(); } catch (e4) {} } }
  else if (rec) { try { rkLongSegSaved(); } catch (e5) {} }
  setTimeout(function () {
    try { if (rkLong.stream) rkLong.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e6) {} }); } catch (e7) {}
    rkLong.stream = null;
    rkLong.stopping = 0;
  }, 1200);
  rkLongPaint();
  if (!quiet) {
    try { setToast('연속 녹화를 멈췄습니다 — 조각 ' + saved + '건을 지난 녹화 보관함에 저장했습니다.'); } catch (e8) {}
  }
  return false;
}
try {
  window.rkLongStart = rkLongStart; window.rkLongStop = rkLongStop;
  window.rkLongPaint = rkLongPaint; window.rkLongDiskSave = rkLongDiskSave;
  window.rkLongTest = function (sec) { return rkLongStart(Math.max(0.02, Number(sec || 4) / 60)); };
} catch (eW581b) {}