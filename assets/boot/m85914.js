/* m85914 — index.html L85914 에서 분리 (v621) */
var RK_ARCH_DB = 'rk_rec_archive_v1', RK_ARCH_ST = 'recs', RK_ARCH_PT = 'parts';
var RK_ARCH_CAP = 2 * 1024 * 1024 * 1024;
var RK_ARCH_WARN = 0.8;
var RK_ARCH_TARGET = 0.62;
var RK_ARCH_AUTO_KEY = 'rk-rec-autoclean';
var rkArch = { db: null, bad: false, meta: [], url: '', pid: '', ratio: 0, used: 0, limit: RK_ARCH_CAP, busy: 0 };
function rkArchAutoOn() {
  try { var v = localStorage.getItem(RK_ARCH_AUTO_KEY); if (v === '0') return false; } catch (e) {}
  return true;
}
function rkArchAutoSet(on) {
  try { localStorage.setItem(RK_ARCH_AUTO_KEY, on ? '1' : '0'); } catch (e) {}
  try { setToast(on ? '용량이 차면 오래된 녹화부터 자동 정리합니다.' : '자동 정리를 껐습니다 — 용량이 차면 새 녹화가 저장되지 않을 수 있습니다.'); } catch (e2) {}
  rkArchWarnPaint();
  return false;
}
function rkArchPartPut(segId, n, blob, cb) {
  rkArchIdb(function (db) {
    if (!db) { if (cb) cb(false); return; }
    var tx = null;
    try { tx = db.transaction(RK_ARCH_PT, 'readwrite'); } catch (e) { if (cb) cb(false); return; }
    try { tx.objectStore(RK_ARCH_PT).put({ id: segId + '#' + (100000 + n), seg: segId, n: n, at: Date.now(), blob: blob }); }
    catch (e2) { if (cb) cb(false); return; }
    tx.oncomplete = function () { if (cb) cb(true); };
    tx.onerror = function () { if (cb) cb(false); };
    tx.onabort = function () { if (cb) cb(false); };
  });
}
function rkArchPartList(segId, cb) {
  rkArchIdb(function (db) {
    if (!db) { cb([]); return; }
    var out = [];
    var tx = null;
    try { tx = db.transaction(RK_ARCH_PT, 'readonly'); } catch (e) { cb([]); return; }
    var rq = tx.objectStore(RK_ARCH_PT).openCursor();
    rq.onsuccess = function (ev) {
      var c = ev.target.result;
      if (!c) return;
      var v = c.value;
      if (v && v.seg === segId) out.push(v);
      c['continue']();
    };
    tx.oncomplete = function () {
      out.sort(function (a, b) { return (a.n || 0) - (b.n || 0); });
      cb(out.map(function (x) { return x.blob; }));
    };
    tx.onerror = function () { cb([]); };
  });
}
function rkArchPartClear(segId, cb) {
  rkArchIdb(function (db) {
    if (!db) { if (cb) cb(); return; }
    var tx = null;
    try { tx = db.transaction(RK_ARCH_PT, 'readwrite'); } catch (e) { if (cb) cb(); return; }
    var st = tx.objectStore(RK_ARCH_PT);
    var rq = st.openCursor();
    rq.onsuccess = function (ev) {
      var c = ev.target.result;
      if (!c) return;
      if (c.value && c.value.seg === segId) { try { st['delete'](c.value.id); } catch (e2) {} }
      c['continue']();
    };
    tx.oncomplete = function () { if (cb) cb(); };
    tx.onerror = function () { if (cb) cb(); };
  });
}
function rkArchPartPurge() {
  rkArchIdb(function (db) {
    if (!db) return;
    var tx = null;
    try { tx = db.transaction(RK_ARCH_PT, 'readwrite'); } catch (e) { return; }
    var st = tx.objectStore(RK_ARCH_PT);
    var lim = Date.now() - 3 * 3600 * 1000;
    var rq = st.openCursor();
    rq.onsuccess = function (ev) {
      var c = ev.target.result;
      if (!c) return;
      if (c.value && (c.value.at || 0) < lim) { try { st['delete'](c.value.id); } catch (e2) {} }
      c['continue']();
    };
  });
}
try { setTimeout(rkArchPartPurge, 4000); } catch (ePg) {}
function rkArchPad(n) { return (n < 10 ? '0' : '') + n; }
function rkArchYmd(t) {
  var d = new Date(t);
  return d.getFullYear() + '-' + rkArchPad(d.getMonth() + 1) + '-' + rkArchPad(d.getDate());
}
function rkArchHms(t) {
  var d = new Date(t);
  return rkArchPad(d.getHours()) + ':' + rkArchPad(d.getMinutes()) + ':' + rkArchPad(d.getSeconds());
}
function rkArchDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return h + ':' + rkArchPad(m) + ':' + rkArchPad(s);
  return rkArchPad(m) + ':' + rkArchPad(s);
}
function rkArchSize(b) {
  b = Number(b) || 0;
  if (b >= 1073741824) return (b / 1073741824).toFixed(2) + 'GB';
  if (b >= 1048576) return (b / 1048576).toFixed(1) + 'MB';
  if (b >= 1024) return Math.round(b / 1024) + 'KB';
  return b + 'B';
}
function rkArchKindTx(k) {
  if (k === 'long') return '24시간 연속';
  if (k === 'sched') return '예약 녹화';
  if (k === 'cam') return '현장 카메라';
  return '수동 녹화';
}
function rkArchIdb(cb) {
  if (rkArch.db) { cb(rkArch.db); return; }
  if (!window.indexedDB) { rkArch.bad = true; cb(null); return; }
  var rq = null;
  /* v581 — 2: 24시간 연속 녹화의 조각(part)을 조금씩 먼저 넣어 두는 보관소(parts) 추가 */
  try { rq = indexedDB.open(RK_ARCH_DB, 2); } catch (e) { rkArch.bad = true; cb(null); return; }
  rq.onupgradeneeded = function (ev) {
    var db = ev.target.result;
    if (!db.objectStoreNames.contains(RK_ARCH_ST)) {
      var st = db.createObjectStore(RK_ARCH_ST, { keyPath: 'id' });
      try { st.createIndex('at', 'at'); } catch (e0) {}
    }
    if (!db.objectStoreNames.contains(RK_ARCH_PT)) {
      var pt = db.createObjectStore(RK_ARCH_PT, { keyPath: 'id' });
      try { pt.createIndex('seg', 'seg'); } catch (e1) {}
    }
  };
  rq.onsuccess = function () { rkArch.db = rq.result; cb(rkArch.db); };
  rq.onerror = function () { rkArch.bad = true; cb(null); };
}
function rkArchSpace(cb) {
  var used = 0, n = rkArch.meta.length, i;
  for (i = 0; i < n; i++) used += Number(rkArch.meta[i].size) || 0;
  rkArch.used = used;
  var quota = 0, browserUse = 0;
  function after() {
    var limit = RK_ARCH_CAP;
    if (quota && quota < limit) limit = quota;
    rkArch.limit = limit || RK_ARCH_CAP;
    rkArch.ratio = rkArch.limit ? (used / rkArch.limit) : 0;
    rkArch.browser = quota ? (browserUse / quota) : 0;
    rkArchPaint();
    if (cb) cb();
  }
  try {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(function (est) {
        quota = Number(est && est.quota) || 0;
        browserUse = Number(est && est.usage) || 0;
        after();
      })['catch'](function () { after(); });
      return;
    }
  } catch (e) {}
  after();
}
function rkArchPaint() {
  var pct = Math.min(100, Math.round((rkArch.ratio || 0) * 100));
  var bar = document.getElementById('cctv-arch-bar'), pt = document.getElementById('cctv-arch-pct');
  if (bar) bar.style.width = Math.max(2, pct) + '%';
  if (pt) pt.textContent = pct + '%';
  var sp = document.querySelector('.rk-arch-space');
  if (sp) sp.classList.toggle('hot', pct >= 80);
  var us = document.getElementById('cctv-arch-usage');
  if (us) us.textContent = '보관함 ' + rkArchSize(rkArch.used) + ' / ' + rkArchSize(rkArch.limit) + ' · ' + rkArch.meta.length + '건';
  var lp = document.getElementById('cctv-long-pt');
  if (lp) lp.textContent = pct + '%';
  rkArchTrimPaint();
  rkArchWarnPaint();
}
function rkArchTrimPaint() {
  var el = document.getElementById('cctv-arch-trim');
  if (!el) return;
  var t = rkArch.lastTrim;
  if (!t) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = '<svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-clock"/></svg>저장 공간을 지키려고 가장 오래된 녹화 <b>' + t.n + '건</b>을 자동으로 정리했습니다 (' + t.at + ').';
}
function rkArchWarnPaint() {
  var w = document.getElementById('cctv-arch-warn');
  if (!w) return;
  var over = (rkArch.ratio >= RK_ARCH_WARN) || (rkArch.browser >= RK_ARCH_WARN);
  w.hidden = !over;
  if (over && rkArchAutoOn()) {
    w.innerHTML = '<svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-bell"/></svg>저장 공간이 80%를 넘었습니다 — 가장 오래된 녹화부터 자동으로 정리합니다.';
  } else if (over) {
    w.innerHTML = '<svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-bell"/></svg>저장 공간이 80%를 넘었습니다 — 자동 정리가 꺼져 있어 새 녹화가 저장되지 않을 수 있습니다.';
  }
}
function rkArchLoad(cb) {
  rkArchIdb(function (db) {
    if (!db) { rkArch.meta = []; if (cb) cb(); return; }
    var out = [];
    var tx = null;
    try { tx = db.transaction(RK_ARCH_ST, 'readonly'); } catch (e) { rkArch.meta = []; if (cb) cb(); return; }
    var rq = tx.objectStore(RK_ARCH_ST).openCursor();
    rq.onsuccess = function (ev) {
      var cur = ev.target.result;
      if (!cur) return;
      var r = cur.value || {};
      out.push({ id: r.id, at: r.at, date: r.date, start: r.start, end: r.end, name: r.name,
        slot: r.slot, kind: r.kind, dur: r.dur, size: r.size, mime: r.mime });
      cur['continue']();
    };
    tx.oncomplete = function () {
      out.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      rkArch.meta = out;
      rkArchSpace(function () { if (cb) cb(); });
    };
    tx.onerror = function () { rkArch.meta = out; if (cb) cb(); };
  });
}
function rkArchPut(db, rec, tries, done) {
  var tx = null;
  try { tx = db.transaction(RK_ARCH_ST, 'readwrite'); } catch (e) { if (done) done(false); return; }
  try { tx.objectStore(RK_ARCH_ST).put(rec); } catch (e2) { if (done) done(false); return; }
  tx.oncomplete = function () {
    rkArchLoad(function () {
      rkArchRender();
      if (done) done(true);
    });
  };
  tx.onerror = function (ev) {
    try { ev.preventDefault(); } catch (e3) {}
    rkArchQuotaHit(tries || 0, function (ok) {
      if (ok && (tries || 0) < 3) rkArchPut(db, rec, (tries || 0) + 1, done);
      else if (done) done(false);
    });
  };
  tx.onabort = function () {
    rkArchQuotaHit(tries || 0, function (ok) {
      if (ok && (tries || 0) < 3) rkArchPut(db, rec, (tries || 0) + 1, done);
      else if (done) done(false);
    });
  };
}
function rkArchSave(blob, meta, done) {
  if (!blob || !blob.size) { if (done) done(false); return; }
  meta = meta || {};
  var at = Number(meta.at) || Date.now();
  var dur = Math.max(1, Math.round(Number(meta.dur) || 0));
  var rec = {
    id: 'r' + at + '-' + Math.random().toString(36).slice(2, 7),
    at: at, date: rkArchYmd(at), start: rkArchHms(at), end: rkArchHms(at + dur * 1000),
    name: String(meta.name || '24시간 도로 CCTV').slice(0, 80),
    slot: Number(meta.slot) || 1, kind: meta.kind || 'manual',
    dur: dur, size: blob.size, mime: blob.type || 'video/webm', blob: blob
  };
  rkArchIdb(function (db) {
    if (!db) { if (done) done(false); return; }
    rkArchSpace(function () {
      var over = (rkArch.ratio >= RK_ARCH_WARN) || (rkArch.browser >= RK_ARCH_WARN);
      if (over) rkArchWarn(rec.size);
      rkArchTrim(over ? RK_ARCH_WARN : 0, function () {
        rkArchPut(db, rec, 0, function (ok) {
          if (ok) {
            try { setToast('지난 녹화 보관함에 저장 — ' + rkArchYmd(rec.at) + ' ' + rec.start + ' · ' + rec.name + ' (' + rkArchSize(rec.size) + ')'); } catch (eT) {}
          }
          if (done) done(ok);
        });
      });
    });
  });
}
function rkArchWarn(need) {
  var w = document.getElementById('cctv-arch-warn');
  if (w && w.hidden) {
    w.hidden = false;
    w.innerHTML = '<svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-bell"/></svg>저장 공간이 부족해 가장 오래된 녹화부터 자동 정리합니다.';
  }
  try { setToast('저장 공간이 부족해 가장 오래된 녹화부터 자동 정리합니다 — 새 녹화는 계속 저장됩니다.'); } catch (e) {}
}
function rkArchTrim(targetRatio, cb) {
  if (!rkArchAutoOn()) { if (cb) cb(); return; }
  if (!rkArch.meta.length) { if (cb) cb(); return; }
  var over = (rkArch.ratio >= RK_ARCH_WARN) || (rkArch.browser >= RK_ARCH_WARN) || (targetRatio >= RK_ARCH_WARN);
  if (!over) { if (cb) cb(); return; }
  var list = rkArch.meta.slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
  var need = rkArch.used - rkArch.limit * RK_ARCH_TARGET;
  var del = [], i, cut = 0;
  for (i = 0; i < list.length && cut < need; i++) { del.push(list[i].id); cut += Number(list[i].size) || 0; }
  if (!del.length) { if (cb) cb(); return; }
  rkArchDelIds(del, function () {
    rkArch.lastTrim = { n: del.length, at: rkArchHms(Date.now()) };
    try { setToast('저장 공간 확보 — 가장 오래된 녹화 ' + del.length + '건을 자동으로 지웠습니다.'); } catch (e) {}
    rkArchLoad(function () { rkArchTrimPaint(); if (cb) cb(); });
  });
}
function rkArchDelIds(ids, cb) {
  rkArchIdb(function (db) {
    if (!db) { if (cb) cb(); return; }
    var tx = null;
    try { tx = db.transaction(RK_ARCH_ST, 'readwrite'); } catch (e) { if (cb) cb(); return; }
    var st = tx.objectStore(RK_ARCH_ST);
    for (var i = 0; i < ids.length; i++) { try { st['delete'](ids[i]); } catch (e2) {} }
    tx.oncomplete = function () { if (cb) cb(); };
    tx.onerror = function () { if (cb) cb(); };
  });
}
function rkArchQuotaHit(tries, cb) {
  if (!rkArchAutoOn()) { cb(false); return; }
  var old = rkArch.meta.slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); })[0];
  if (!old) { cb(false); return; }
  rkArchWarn();
  rkArchDelIds([old.id], function () {
    rkArchLoad(function () { cb(true); });
  });
}
function rkArchFind(id) {
  for (var i = 0; i < rkArch.meta.length; i++) if (rkArch.meta[i].id === id) return rkArch.meta[i];
  return null;
}
function rkArchBlob(id, cb) {
  rkArchIdb(function (db) {
    if (!db) { cb(null); return; }
    var tx = null;
    try { tx = db.transaction(RK_ARCH_ST, 'readonly'); } catch (e) { cb(null); return; }
    var rq = tx.objectStore(RK_ARCH_ST).get(id);
    rq.onsuccess = function () { cb(rq.result ? rq.result.blob : null); };
    rq.onerror = function () { cb(null); };
  });
}
function rkArchTab(n) {
  var p = document.getElementById('cctv-player');
  var arch = document.getElementById('cctv-arch');
  var live = (Number(n) === 1) ? false : true;
  if (p) p.classList.toggle('tab-arch', !live);
  if (arch) arch.hidden = live;
  /* v586 — 지난 녹화 탭이면 지도 아래의 녹화 박스·무료 입점 배너도 같이 숨긴다 */
  try {
    var rb = document.getElementById('cctv-recbox'); if (rb) rb.classList.toggle('tab-arch', !live);
    var sh0 = document.getElementById('cctv-sheet'); if (sh0) sh0.classList.toggle('rk-arch-on', !live);
  } catch (eA0) {}
  var b1 = document.getElementById('cctv-tab-live'), b2 = document.getElementById('cctv-tab-arch');
  if (b1) { b1.classList.toggle('on', live); b1.setAttribute('aria-selected', live ? 'true' : 'false'); }
  if (b2) { b2.classList.toggle('on', !live); b2.setAttribute('aria-selected', live ? 'false' : 'true'); }
  if (!live) {
    var ac = document.getElementById('cctv-arch-auto');
    if (ac) ac.checked = rkArchAutoOn();
    rkArchLoad(function () { rkArchRender(); });
  } else {
    try { rkArchPlayClose(); } catch (e) {}
  }
  return false;
}
function rkArchRender() {
  var box = document.getElementById('cctv-arch-list');
  var emp = document.getElementById('cctv-arch-empty');
  var nb = document.getElementById('cctv-arch-n');
  if (nb) nb.textContent = String(rkArch.meta.length);
  if (!box) return;
  var q = String((document.getElementById('cctv-arch-q') || {}).value || '').trim().toLowerCase();
  var dt = String((document.getElementById('cctv-arch-date') || {}).value || '').trim();
  var fr = rkArchMinOf((document.getElementById('cctv-arch-from') || {}).value, 0);
  var to = rkArchMinOf((document.getElementById('cctv-arch-to') || {}).value, 24 * 60 - 1);
  if (fr > to) { var t0 = fr; fr = to; to = t0; }
  var out = [], i;
  for (i = 0; i < rkArch.meta.length; i++) {
    var r = rkArch.meta[i];
    if (dt && r.date !== dt) continue;
    var m0 = rkArchMinOf(r.start, 0);
    if (m0 < fr || m0 > to) continue;
    if (q && String(r.name || '').toLowerCase().indexOf(q) < 0) continue;
    out.push(r);
  }
  var h = [];
  for (i = 0; i < out.length; i++) {
    var r2 = out[i];
    var kc = (r2.kind === 'long') ? 'long' : ((r2.kind === 'sched') ? 'sched' : '');
    var nm = rkCctvEsc ? rkCctvEsc(r2.name || '') : String(r2.name || '').replace(/</g, '&lt;');
    h.push('<div class="rk-arch-item" role="listitem" data-id="' + rkCctvEsc(r2.id) + '">' +
      '<div class="ai-top"><span class="ai-name">' + nm + '</span><span class="ai-kind ' + kc + '">' + rkArchKindTx(r2.kind) + '</span></div>' +
      '<div class="ai-meta"><span>' + r2.date + '</span><span>' + r2.start + ' ~ ' + r2.end + '</span><span>' + rkArchDur(r2.dur) + '</span><span>' + rkArchSize(r2.size) + '</span><span>' + r2.slot + '번 창</span></div>' +
      '<div class="ai-btns">' +
      '<button type="button" class="play" onclick="return rkArchPlay(\'' + rkCctvEsc(r2.id) + '\')"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-play"/></svg>바로 재생</button>' +
      '<button type="button" onclick="return rkArchSaveFile(\'' + rkCctvEsc(r2.id) + '\')"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-download"/></svg>파일 저장</button>' +
      '<button type="button" class="del" onclick="return rkArchDel(\'' + rkCctvEsc(r2.id) + '\')"><svg class="rk-ico" width="10" height="10" aria-hidden="true" focusable="false"><use href="#i-trash"/></svg>삭제</button>' +
      '</div></div>');
  }
  box.innerHTML = h.join('');
  if (emp) emp.hidden = (out.length > 0);
  if (emp && !out.length) {
    emp.innerHTML = rkArch.meta.length
      ? '조건에 맞는 녹화가 없습니다 — 날짜·시간대를 넓히거나 검색어를 지워 보세요.'
      : '아직 저장된 녹화가 없습니다 — <b>[녹화 시작]</b>·<b>[예약 녹화]</b>·<b>[24시간 연속 분할 녹화]</b>로 녹화하면 여기에 차곡차곡 쌓입니다.';
  }
}
function rkArchMinOf(v, dflt) {
  var m = String(v || '').match(/^(\d{1,2}):(\d{1,2})/);
  if (!m) return dflt;
  var h = Math.min(24, Number(m[1]) || 0), mi = Math.min(59, Number(m[2]) || 0);
  return h * 60 + mi;
}
function rkArchQuick(a, b) {
  var f = document.getElementById('cctv-arch-from'), t = document.getElementById('cctv-arch-to');
  if (f) f.value = (a < 10 ? '0' : '') + a + ':00';
  if (t) t.value = (b >= 24 ? '23' : (b < 10 ? '0' : '') + b) + ':59';
  rkArchRender();
  return false;
}
function rkArchPlay(id) {
  var r = rkArchFind(id);
  if (!r) return false;
  rkArchBlob(id, function (blob) {
    if (!blob) { try { setToast('녹화 영상을 불러오지 못했습니다.'); } catch (e) {} return; }
    var box = document.getElementById('cctv-arch-player');
    var v = document.getElementById('cctv-arch-video');
    var ti = document.getElementById('cctv-arch-ptitle');
    if (ti) ti.textContent = r.date + ' ' + r.start + '~' + r.end + ' · ' + r.name + ' · ' + r.slot + '번 창';
    try { if (rkArch.url) URL.revokeObjectURL(rkArch.url); } catch (e2) {}
    rkArch.url = URL.createObjectURL(blob);
    rkArch.pid = id;
    if (box) box.hidden = false;
    if (v) {
      v.src = rkArch.url;
      try { var p = v.play(); if (p && p['catch']) p['catch'](function () {}); } catch (e3) {}
    }
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e4) {}
  });
  return false;
}
function rkArchPlayClose() {
  var box = document.getElementById('cctv-arch-player');
  var v = document.getElementById('cctv-arch-video');
  if (v) { try { v.pause(); } catch (e0) {} try { v.removeAttribute('src'); v.load(); } catch (e1) {} }
  if (box) box.hidden = true;
  try { if (rkArch.url) URL.revokeObjectURL(rkArch.url); } catch (e2) {}
  rkArch.url = '';
  rkArch.pid = '';
  return false;
}
function rkArchSaveFile(id) {
  var r = rkArchFind(id);
  if (!r) return false;
  rkArchBlob(id, function (blob) {
    if (!blob) { try { setToast('녹화 영상을 불러오지 못했습니다.'); } catch (e) {} return; }
    var ext = /mp4/i.test(blob.type || '') ? 'mp4' : 'webm';
    var nm = 'rekka-cctv-' + r.date.replace(/-/g, '') + '-' + r.start.replace(/:/g, '') + '.' + ext;
    var ok = rkCctvSave(blob, nm);
    try { setToast(ok ? ('파일 저장 — ' + nm + ' · Download 폴더에서 확인하세요.') : '저장 창이 막혔습니다 — 다운로드를 허용해 주세요.'); } catch (e2) {}
  });
  return false;
}
function rkArchDel(id) {
  var r = rkArchFind(id);
  if (!r) return false;
  if (!window.confirm('이 녹화 영상을 지울까요?\n' + r.date + ' ' + r.start + '~' + r.end + ' · ' + r.name + ' (' + rkArchSize(r.size) + ')')) return false;
  rkArchDelIds([id], function () {
    if (rkArch.pid === id) rkArchPlayClose();
    rkArchLoad(function () { rkArchRender(); });
    try { setToast('녹화 영상 1건을 지웠습니다.'); } catch (e) {}
  });
  return false;
}
function rkArchFormatAll() {
  var n = rkArch.meta.length;
  if (!n) { try { setToast('지울 녹화가 없습니다 — 보관함이 비어 있습니다.'); } catch (e) {} return false; }
  var used = rkArchSize(rkArch.used);
  if (!window.confirm('전체 포맷(초기화) — 저장된 녹화 ' + n + '건(' + used + ')을 모두 지웁니다.\n지운 영상은 되살릴 수 없습니다. 계속할까요?')) return false;
  rkArchIdb(function (db) {
    if (!db) return;
    var tx = null;
    try { tx = db.transaction(RK_ARCH_ST, 'readwrite'); } catch (e) { return; }
    try { tx.objectStore(RK_ARCH_ST).clear(); } catch (e2) { return; }
    tx.oncomplete = function () {
      rkArchPlayClose();
      rkArch.lastTrim = null;
      rkArchLoad(function () {
        rkArchRender();
        try { setToast('보관함을 비웠습니다 — 녹화 ' + n + '건을 모두 지웠습니다.'); } catch (e3) {}
      });
    };
  });
  return false;
}
function rkCctvFreeJoin() {
  try { setToast('견인차·물류회사·보험사 — 사진 한 장으로 무료 입점하고 이 관제를 그대로 쓰세요.'); } catch (e0) {}
  try { if (window.RK_SCHED && RK_SCHED.on) rkSchedFinish(true); } catch (e1) {}
  try { if (typeof rkLongStop === 'function') rkLongStop(true); } catch (e2) {}
  try { rkCctvClose(); } catch (e3) {}
  try { if (typeof openPartnerReg === 'function') { openPartnerReg(); return false; } } catch (e4) {}
  try { if (typeof openPartnerRegCam === 'function') { openPartnerRegCam(); return false; } } catch (e5) {}
  try { if (typeof openBfGuide === 'function') { openBfGuide('partner'); return false; } } catch (e6) {}
  return false;
}
try {
  window.rkArchTab = rkArchTab; window.rkArchRender = rkArchRender; window.rkArchPlay = rkArchPlay;
  window.rkArchPlayClose = rkArchPlayClose; window.rkArchSaveFile = rkArchSaveFile;
  window.rkArchDel = rkArchDel; window.rkArchFormatAll = rkArchFormatAll;
  window.rkArchQuick = rkArchQuick; window.rkArchAutoSet = rkArchAutoSet;
  window.rkArchSave = rkArchSave; window.rkCctvFreeJoin = rkCctvFreeJoin;
} catch (eW581a) {}