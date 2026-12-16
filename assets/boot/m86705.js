/* m86705 — index.html L86705 에서 분리 (v621) */
var rkMo = { t: 0, cur: '', w: 0, last: '', n: 0 };
var RK_MO_DUR = { tilt: 1050, hop: 800, swing: 1150, rumble: 640, shiver: 1270, peek: 1220 };
function rkMoState() {
  var vs = document.getElementById('rk-vs');
  return vs ? String(vs.getAttribute('data-st') || 'idle') : 'idle';
}
function rkMoWx() {
  var vs = document.getElementById('rk-vs');
  return vs ? String(vs.getAttribute('data-wx') || '') : '';
}
function rkMoVisible() {
  var vs = document.getElementById('rk-vs');
  if (!vs || vs.hidden) return false;
  if (vs.classList.contains('vs-rise')) return true;
  try { return vs.getBoundingClientRect().height > 20; } catch (e) { return false; }
}
function rkMoPick() {
  var wx = rkMoWx(), st = rkMoState();
  var talk = (st === 'answer' || st === 'speak' || st === 'listen' || st === 'hear');
  var pool;
  if (wx === 'snow') pool = ['shiver', 'shiver', 'hop', 'tilt', 'lamp', 'swing', 'peek', 'rumble'];
  /* v616 — 비 올 때의 눈 닦기는 손 모션(.rk-gx .gx-paw)이 직접 한다. 여기서는 몸만 무작위로 움직인다. */
  else if (wx === 'rain') pool = ['tilt', 'lamp', 'swing', 'rumble', 'peek'];
  else pool = ['tilt', 'hop', 'swing', 'lamp', 'rumble', 'peek', 'tilt', 'swing'];
  if (talk) {
    /* 말하는 중에는 크게 튀는 동작을 줄이고 잔잔한 동작 위주로 */
    pool = pool.filter(function (m) { return m !== 'hop' && m !== 'shiver'; });
    if (!pool.length) pool = ['tilt', 'swing'];
    popEvery(pool, 'shiver');
    if (wx === 'snow') pool.push('shiver');
  }
  function popEvery(arr, v) { for (var i = arr.length - 1; i >= 0; i--) if (arr[i] === v) arr.splice(i, 1); }
  var pick = pool[Math.floor(Math.random() * pool.length)] || 'tilt';
  /* 같은 동작이 연달아 나오지 않게 한 번 더 고른다 */
  if (pick === rkMo.last && pool.length > 1) pick = pool[Math.floor(Math.random() * pool.length)] || pick;
  return pick;
}
function rkMoRun(name) {
  var box = document.getElementById('vs-hero-in');
  if (!box) return;
  if (name === 'lamp' || name === 'wink') {
    box.classList.remove('mo-lamp');
    try { void box.offsetWidth; } catch (e0) {}
    box.classList.add('mo-lamp');
    rkMo.cur = 'mo-lamp';
    setTimeout(function () { try { box.classList.remove('mo-lamp'); } catch (e1) {} }, 1000);
    return;
  }
  var dur = RK_MO_DUR[name] || 1000;
  box.classList.remove('mo-tilt', 'mo-hop', 'mo-swing', 'mo-rumble', 'mo-shiver', 'mo-peek');
  try { void box.offsetWidth; } catch (e2) {}
  box.classList.add('mo-' + name);
  rkMo.cur = 'mo-' + name;
  if (rkMo.w) { try { clearTimeout(rkMo.w); } catch (e3) {} }
  rkMo.w = setTimeout(function () {
    try { box.classList.remove('mo-' + name); } catch (e4) {}
    if (rkMo.cur === 'mo-' + name) rkMo.cur = '';
  }, dur + 30);
}
function rkMoTick() {
  if (!rkMoVisible()) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var st = rkMoState();
  if (st === 'boot') return;
  var name = rkMoPick();
  rkMo.last = name;
  rkMoRun(name);
  var base = (st === 'listen' || st === 'hear' || st === 'answer' || st === 'speak') ? 2400 : 3400;
  var wait = base + Math.random() * (base * 0.85);
  if (rkMoWx() === 'snow') wait *= 0.82;
  if (rkMoWx() === 'rain') wait *= 0.88;
  rkMo.t = setTimeout(rkMoTick, Math.max(1500, wait));
}
function rkMoStart() {
  if (rkMo.t) { try { clearTimeout(rkMo.t); } catch (e) {} }
  rkMo.t = setTimeout(rkMoTick, 1800);
}
try {
  window.rkMoRun = rkMoRun; window.rkMoStart = rkMoStart;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', rkMoStart);
  else rkMoStart();
} catch (eMo) {}