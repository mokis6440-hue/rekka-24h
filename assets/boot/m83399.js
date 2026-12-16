/* m83399 — index.html L83399 에서 분리 (v621) */
function rkCctvGuide() {
  var g = document.getElementById('cctv-guide');
  if (!g) { try { rkCctvOpen(); } catch (e0) {} return false; }
  g.hidden = false;
  try { if (typeof rkHistPushOpen === 'function') rkHistPushOpen('cctv-guide'); } catch (e1) {}
  return false;
}
function rkCctvGuideClose() {
  var g = document.getElementById('cctv-guide');
  if (g) g.hidden = true;
  try { if (typeof rkHistWithdraw === 'function') rkHistWithdraw('cctv-guide'); } catch (e0) {}
  return false;
}
function rkCctvGuideGo() {
  rkCctvGuideClose();
  try { rkCctvOpen(); } catch (e) {}
  return false;
}
function rkCctvGuideFb() {
  rkCctvGuideClose();
  try { openFeedback(); } catch (e) {}
  return false;
}
try {
  window.rkCctvGuide = rkCctvGuide;
  window.rkCctvGuideClose = rkCctvGuideClose;
  window.rkCctvGuideGo = rkCctvGuideGo;
  window.rkCctvGuideFb = rkCctvGuideFb;
  if (window.RK_OVERLAYS && RK_OVERLAYS.push) RK_OVERLAYS.push({ id: 'cctv-guide', fn: 'rkCctvGuideClose' });
} catch (eCG) {}
var RK_SCHED = { on: 0, kind: '', total: 0, seg: 0, segIdx: 0, segTotal: 1, startAt: 0, segAt: 0, t: 0 };
try { window.RK_SCHED = RK_SCHED; } catch (eS0) {}
function rkSchedIds(kind) {
  var p = (kind === 'cam') ? 'cam' : 'cctv';
  return { box: p + '-sched', run: p + '-sched-run', left: p + '-sched-left', seg: p + '-sched-seg' };
}
function rkSchedFmt(ms) {
  var t = Math.max(0, Math.round(ms / 1000)), m = Math.floor(t / 60), s = t % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}
function rkSchedPaint() {
  ['cctv', 'cam'].forEach(function (k) {
    var ids = rkSchedIds(k);
    var run = document.getElementById(ids.run), box = document.getElementById(ids.box);
    var mine = !!(RK_SCHED.on && RK_SCHED.kind === k);
    if (run) run.hidden = !mine;
    if (box) {
      var btns = box.querySelectorAll('.rk-sched-chips button');
      for (var i = 0; i < btns.length; i++) {
        var on = !!mine && Number(btns[i].getAttribute('data-min')) === RK_SCHED.total;
        btns[i].classList.toggle('on', on);
        btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
  });
  if (!RK_SCHED.on) return;
  var ids2 = rkSchedIds(RK_SCHED.kind);
  var left = RK_SCHED.startAt + RK_SCHED.total * 60000 - Date.now();
  var l = document.getElementById(ids2.left); if (l) l.textContent = rkSchedFmt(left);
  var sg = document.getElementById(ids2.seg); if (sg) sg.textContent = (RK_SCHED.segIdx + 1) + '/' + RK_SCHED.segTotal;
}
function rkSchedIsRec(kind) {
  try {
    if (kind === 'cctv') return !!(typeof rkCctv !== 'undefined' && rkCctv.rec);
    return !!(typeof rkCam !== 'undefined' && rkCam.rec);
  } catch (e) { return false; }
}
function rkSchedRecStart(kind) {
  if (kind === 'cctv') {
    try { rkCctvRecStart(); } catch (e) {}
  } else {
    try {
      if (typeof rkCam === 'undefined' || !rkCamIsOpen()) { setToast('먼저 현장 카메라를 열어 주세요.'); return false; }
      if (rkCam.mode !== 'video') rkCamMode('video');
    } catch (e2) {}
    try { rkCamRecStart(); } catch (e3) {}
  }
  /* v581 — 지난 녹화 보관함에 '예약 녹화'로 남기기 위한 표시 */
  try { if (kind === 'cctv') rkCctv.kind = 'sched'; } catch (eK1) {}
  return rkSchedIsRec(kind);
}
function rkSchedRecStop(kind) {
  try {
    if (kind === 'cctv') { if (typeof rkCctvRecStop === 'function') rkCctvRecStop(); }
    else if (typeof rkCamRecStop === 'function') rkCamRecStop();
  } catch (e) {}
}
function rkSchedStart(kind, minutes, btn) {
  kind = (kind === 'cam') ? 'cam' : 'cctv';
  minutes = parseInt(minutes, 10) || 5;
  if ([5, 10, 15, 30].indexOf(minutes) < 0) minutes = 5;
  /* v581 — 24시간 연속 녹화와 예약 녹화는 한 캔버스를 함께 쓰므로 겹치지 않게 안내 */
  if (kind === 'cctv' && typeof rkLong !== 'undefined' && rkLong.on) {
    try { setToast('24시간 연속 녹화 중입니다 — [연속 녹화 중지]를 먼저 누른 뒤 예약 녹화를 시작해 주세요.'); } catch (eLg3) {}
    return false;
  }
  /* 같은 버튼을 다시 누르면 예약을 끝낸다(지금까지 저장) */
  if (RK_SCHED.on && RK_SCHED.kind === kind && RK_SCHED.total === minutes) { rkSchedFinish(); return false; }
  if (RK_SCHED.on) rkSchedFinish(true);
  var wasRec = rkSchedIsRec(kind);
  if (!wasRec && !rkSchedRecStart(kind)) return false;
  var seg = (minutes >= 30) ? 15 : minutes;
  RK_SCHED.on = 1;
  RK_SCHED.kind = kind;
  RK_SCHED.total = minutes;
  RK_SCHED.seg = seg;
  RK_SCHED.segIdx = 0;
  RK_SCHED.segTotal = Math.ceil(minutes / seg);
  RK_SCHED.startAt = Date.now();
  RK_SCHED.segAt = Date.now();
  window._rkSchedQuietShot = false;
  if (RK_SCHED.t) { try { clearInterval(RK_SCHED.t); } catch (e0) {} }
  RK_SCHED.t = setInterval(rkSchedTick, 500);
  rkSchedPaint();
  try {
    setToast('예약 녹화 ' + minutes + '분 시작 — 화면이 켜져 있는 동안만 녹화되고, 끝나면 자동으로 저장됩니다'
      + (minutes >= 30 ? ' (15분씩 2조각)' : ''));
  } catch (e1) {}
  try { if (navigator.vibrate) navigator.vibrate(25); } catch (e2) {}
  return false;
}
function rkSchedTick() {
  if (!RK_SCHED.on) return;
  rkSchedPaint();
  var now = Date.now();
  var kind = RK_SCHED.kind;
  if (now - RK_SCHED.startAt >= RK_SCHED.total * 60000) { rkSchedFinish(); return; }
  if (now - RK_SCHED.segAt >= RK_SCHED.seg * 60000) {
    /* 중간 조각 경계 — 지금까지를 파일로 저장하고 곧바로 이어서 찍는다 */
    RK_SCHED.segIdx++;
    RK_SCHED.segAt = now;
    window._rkSchedQuietShot = (kind === 'cam');
    rkSchedRecStop(kind);
    rkSchedPaint();
    try { setToast('예약 녹화 — ' + RK_SCHED.seg + '분 조각을 저장했습니다. 이어서 녹화합니다.'); } catch (e0) {}
    setTimeout(function () {
      window._rkSchedQuietShot = false;
      if (!RK_SCHED.on || RK_SCHED.kind !== kind) return;
      if (!rkSchedRecStart(kind)) { rkSchedFinish(true); }
    }, 1200);
  }
}
function rkSchedFinish(quiet) {
  var was = RK_SCHED.on, kind = RK_SCHED.kind, total = RK_SCHED.total;
  if (RK_SCHED.t) { try { clearInterval(RK_SCHED.t); } catch (e0) {} RK_SCHED.t = 0; }
  RK_SCHED.on = 0;
  if (was) rkSchedRecStop(kind);
  RK_SCHED.kind = '';
  RK_SCHED.total = 0;
  RK_SCHED.segIdx = 0;
  rkSchedPaint();
  if (was && !quiet) {
    try { setToast('예약 녹화를 마쳤습니다 — ' + total + '분 녹화를 폰의 Download 폴더에 저장했습니다.'); } catch (e1) {}
  }
  return false;
}
function rkSchedStopKind(kind) { if (RK_SCHED.on && RK_SCHED.kind === kind) rkSchedFinish(true); }
try {
  window.rkSchedStart = rkSchedStart;
  window.rkSchedFinish = rkSchedFinish;
  window.rkSchedStopKind = rkSchedStopKind;
  window.rkSchedPaint = rkSchedPaint;
} catch (eS1) {}
try { rkSchedPaint(); } catch (eS2) {}
var RK_READ_SHEETS = [
  'guide-sheet', 'bf-guide-sheet', 'rk-camguide-sheet', 'cctv-sheet', 'cctv-guide',
  'tr-sheet', 'install-sheet', 'rkacc-sheet', 'prt-benefit-sheet',
  'ad-pam-sheet', 'qimg-sheet', 'adm-ctr-sheet', 'ad-ctr-sheet', 'below-fold'
];
var RK_READ_API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/tts';
var RK_READ_VOICE = 'marin';
var RK_READ_TONE = '당신은 24시 긴급출동 서비스 렉카연대의 씩씩하고 장난기 많은 말괄량이 출동비서 레키입니다. 밝고 통통 튀는 톤으로, 또렷하고 친절하게 설명서를 읽어 주세요.';
var RK_READ_SKIP_TAGS = { SCRIPT: 1, STYLE: 1, SVG: 1, BUTTON: 1, INPUT: 1, SELECT: 1, TEXTAREA: 1, OPTION: 1, VIDEO: 1, IFRAME: 1, IMG: 1, CANVAS: 1, AUDIO: 1, NOSCRIPT: 1 };
var RK_READ_BLOCK = { DIV: 1, P: 1, LI: 1, UL: 1, OL: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, SECTION: 1, ARTICLE: 1, HEADER: 1, FOOTER: 1, TABLE: 1, TR: 1, TD: 1, TH: 1, DL: 1, DT: 1, DD: 1, BR: 1, DETAILS: 1, SUMMARY: 1 };
var rkRead = { on: false, id: '', token: 0, audio: null, chunks: [], cache: null, booting: false };
function rkReadCard(sid) {
  var s = document.getElementById(sid);
  if (!s) return null;
  var c = s.querySelector('.rg-card, .tr-card, .is-card, .rkacc-card, .qi-card, .ca-card, .adm-ctr-card, .cam-card, [role="document"]');
  return c || s.firstElementChild || null;
}
function rkReadWalk(node, out) {
  for (var n = node.firstChild; n; n = n.nextSibling) {
    if (n.nodeType === 3) {
      var t = String(n.nodeValue || '').replace(/[\s\u00a0]+/g, ' ').trim();
      if (t) out.push(t);
      continue;
    }
    if (n.nodeType !== 1) continue;
    if (RK_READ_SKIP_TAGS[n.tagName]) continue;
    if (n.hidden) continue;
    if (n.getAttribute && n.getAttribute('aria-hidden') === 'true') continue;
    if (n.classList && (n.classList.contains('rk-read-bar') || n.classList.contains('rg-grip') || n.classList.contains('rg-x') || n.classList.contains('sheet-fb') || n.classList.contains('rg-sticky') || n.classList.contains('rg-title') || n.classList.contains('is-title') || n.classList.contains('qi-title'))) continue;
    if (!n.getClientRects || !n.getClientRects().length) continue;
    var blk = RK_READ_BLOCK[n.tagName] ? 1 : 0;
    if (blk) out.push('\n');
    rkReadWalk(n, out);
    if (blk) out.push('\n');
  }
}
function rkReadTidy(t) {
  var s = String(t || '');
  s = s.replace(/[\uE000-\uF8FF]/g, '');          /* 앱 글꼴 전용 아이콘 글자 */
  s = s.replace(/[\u200b-\u200f\uFE0E\uFE0F\u20E3]/g, '');
  s = s.replace(/[\u25b6\u25c0\u2039\u203a\u00bb\u00ab\u25aa\u25fe]/g, ' ');
  s = s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
  return s;
}
function rkReadTextBelowFold() {
  var fold = document.getElementById('below-fold');
  if (!fold) return '';
  var head = fold.querySelector('.bf-head');
  var hb = head ? head.querySelector('b') : null;
  var hs = head ? head.querySelector('span') : null;
  var name = rkReadTidy(hb ? hb.textContent : '');
  var desc = rkReadTidy(hs ? hs.textContent : '');
  var items = [], i;
  var tiles = fold.querySelectorAll('.bf-tile');
  for (i = 0; i < tiles.length; i++) {
    var tt = tiles[i].querySelector('.t-tx');
    var ts = tiles[i].querySelector('.t-sub');
    var a = rkReadTidy(tt ? tt.textContent : '');
    var b = rkReadTidy(ts ? ts.textContent : '');
    if (a) items.push(b ? (a + ', ' + b) : a);
  }
  var rows = fold.querySelectorAll('.rk-tr-row, .rk-qrow, .install-row, .prt-benefit-row');
  for (i = 0; i < rows.length; i++) {
    var r1 = rows[i].querySelector('.qr-ttl, .trr-ttl');
    var r2 = rows[i].querySelector('.qr-sub, .trr-sub');
    var r = '';
    if (r1) {
      r = rkReadTidy(r1.textContent);
      var r2t = rkReadTidy(r2 ? r2.textContent : '');
      if (r && r2t) r += ', ' + r2t;
    } else {
      r = rkReadTidy(rows[i].textContent);
    }
    if (r) items.push(r);
  }
  if (!items.length) return '';
  return '안녕하세요, 레키입니다! “' + (name || '앱 사용방법') + '” 메뉴판을 읽어드릴게요. '
    + (desc ? (desc + ' ') : '')
    + '메뉴는 ' + items.join(', ') + ' 입니다.';
}
function rkReadText(sid) {
  if (sid === 'below-fold') return rkReadTextBelowFold();
  var card = rkReadCard(sid);
  if (!card) return '';
  var parts = [];
  try { rkReadWalk(card, parts); } catch (e) { return ''; }
  var body = rkReadTidy(parts.join(' '));
  if (!body) return '';
  var tEl = card.querySelector('.rg-title, .is-title, .qi-title, .tr-head b, h3');
  var title = rkReadTidy(tEl ? tEl.textContent : '').replace(/\s+/g, ' ');
  var head = '안녕하세요, 레키입니다! ' + (title ? ('“' + title + '” 설명서를 ') : '설명서를 ') + '읽어드릴게요. ';
  var max = 9000;
  var rest = '';
  if (body.length > max) {
    var cut = body.slice(0, max);
    var dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'));
    if (dot > max * 0.6) cut = cut.slice(0, dot + 1);
    body = cut;
    rest = ' 나머지 자세한 내용은 화면에서 확인해 주세요.';
  }
  return (head + ' ' + body + rest).slice(0, 9600);
}
function rkReadChunks(txt) {
  var s = '';
  try { s = speechFriendly(txt); } catch (e) { s = String(txt || ''); }
  var sents = [];
  try { sents = splitForSpeech(s); } catch (e) { sents = [s]; }
  var out = [], cur = '';
  for (var i = 0; i < sents.length; i++) {
    var x = String(sents[i] || '').trim();
    if (!x) continue;
    var cap = out.length ? 420 : 190;   /* 첫 조각은 짧게 — 소리 나오는 데까지 기다리는 시간을 줄인다 */
    if (cur && (cur.length + x.length + 1) > cap) { out.push(cur); cur = x; }
    else cur = cur ? (cur + ' ' + x) : x;
  }
  if (cur) out.push(cur);
  return out;
}
function rkReadPaint(on) {
  for (var i = 0; i < RK_READ_SHEETS.length; i++) {
    var sid = RK_READ_SHEETS[i];
    var b = document.getElementById('rk-read-btn-' + sid);
    if (!b) continue;
    var mine = !!on && rkRead.id === sid;
    b.classList.toggle('on', mine);
    b.setAttribute('aria-pressed', mine ? 'true' : 'false');
    b.setAttribute('aria-label', mine ? '레키가 읽는 중 — 누르면 바로 멈춥니다' : '레키가 이 설명서를 처음부터 끝까지 읽어 줍니다');
    var tx = b.querySelector('.rk-read-tx');
    if (tx) tx.textContent = mine ? (rkRead.booting ? '레키가 준비 중' : '읽기 멈춤') : '레키가 읽어드려요';
    var use = b.querySelector('use');
    if (use) use.setAttribute('href', mine ? '#i-pause' : '#i-sound');
    /* v564 — 버튼 안 파도 옆 숫자는 지금 설정된 실제 음량(기본 100%) */
    var vw = b.querySelector('.rk-read-vol em');
    if (vw) {
      var lv = 100;
      try { lv = Math.round(rkGetVoiceVol() * 100); } catch (eLv) {}
      vw.textContent = lv + '%';
      b.classList.toggle('zero', lv <= 0);
    }
  }
}
function rkReadFetch(i) {
  var rk = rkRead;
  if (rk.cache[i]) return rk.cache[i];
  var p = fetch(RK_READ_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: rk.chunks[i], voice: RK_READ_VOICE, model: 'gpt-4o-mini-tts', instructions: RK_READ_TONE, speed: 1.04 })
  }).then(function (r) {
    if (!r.ok) throw new Error('tts_' + r.status);
    return r.blob();
  });
  rk.cache[i] = p;
  p.catch(function () { try { delete rk.cache[i]; } catch (e) {} });
  return p;
}
function rkReadBrowserFrom(i) {
  if (!rkRead.on) return;
  if (!window.speechSynthesis) { rkReadStop(); return; }
  var my = rkRead.token;
  var voice = null;
  try { voice = pickKoVoice(); } catch (e) {}
  var k = i;
  var next = function () {
    if (my !== rkRead.token || !rkRead.on) return;
    if (k >= rkRead.chunks.length) { rkReadStop(); return; }
    if (rkRead.booting) { rkRead.booting = false; rkReadPaint(true); }
    var u = new SpeechSynthesisUtterance(rkRead.chunks[k++]);
    u.lang = 'ko-KR';
    if (voice) u.voice = voice;
    u.rate = 1.07; u.pitch = 1.12;
    u.volume = Math.max(0, Math.min(1, rkGetVoiceVol()));   /* v564 — 단위 0~1(100% = 1.0) */
    u.onend = function () { if (my !== rkRead.token) return; setTimeout(next, 120); };
    u.onerror = function () { if (my !== rkRead.token) return; setTimeout(next, 120); };
    try { window.speechSynthesis.speak(u); } catch (e) { rkReadStop(); }
  };
  next();
}
function rkReadPlay(i) {
  var rk = rkRead;
  if (!rk.on) return;
  if (i >= rk.chunks.length) { rkReadStop(); return; }
  var my = rk.token;
  rkReadFetch(i).then(function (blob) {
    if (my !== rk.token || !rk.on) return;
    try { if (i + 1 < rkRead.chunks.length) rkReadFetch(i + 1); } catch (e0) {}
    var url = URL.createObjectURL(blob);
    var a = new Audio(url);
    rk.audio = a;
    window._rkTtsAudio = a;
    a.volume = Math.max(0, Math.min(1, rkGetVoiceVol()));   /* v564 — 단위 0~1(100% = 1.0) */
    /* v564 — 부스트 그래프를 거치면 음량은 gain 이 맡는다(요소 볼륨 1 = 최대) */
    try { if (rkLoudBoost(a)) a.volume = 1; } catch (eB) {}
    try { if (window._rkAC && window._rkAC.state === 'suspended') window._rkAC.resume(); } catch (eR) {}
    if (rkRead.booting) { rkRead.booting = false; rkReadPaint(true); }
    a.onended = function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (my !== rk.token) return;
      rkReadPlay(i + 1);
    };
    a.onerror = function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (my !== rk.token) return;
      rkReadBrowserFrom(i);
    };
    var p = a.play();
    if (p && p.catch) p.catch(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
      if (my !== rk.token) return;
      rkReadBrowserFrom(i);
    });
  }).catch(function () {
    if (my !== rk.token || !rk.on) return;
    rkReadBrowserFrom(i);
  });
}
function rkReadStop() {
  var was = rkRead.on;
  rkRead.on = false;
  rkRead.booting = false;
  rkRead.token++;
  rkRead.chunks = [];
  rkRead.cache = null;
  try { if (rkRead.audio) { rkRead.audio.onended = null; rkRead.audio.onerror = null; rkRead.audio.pause(); } } catch (e) {}
  try { if (rkRead.audio) rkRead.audio.src = ''; } catch (e) {}
  rkRead.audio = null;
  try {
    if (window._rkTtsAudio && !window._rkTtsAudio.paused) window._rkTtsAudio.pause();
  } catch (e) {}
  try {
    if (window.speechSynthesis) {
      try { window.speechSynthesis.pause(); } catch (e1) {}
      window.speechSynthesis.cancel();
      try { window.speechSynthesis.resume(); } catch (e2) {}
    }
  } catch (e) {}
  try { rkBgmDuck('tts', false); } catch (e) {}
  try { if (typeof rkRtAudio !== 'undefined' && rkRtAudio && rkRead.rtVol != null) { rkRtAudio.volume = rkRead.rtVol; rkRead.rtVol = null; } } catch (eRt2) {}
  try { rkHfSpeakEnd(); } catch (e) {}
  rkReadPaint(false);
  return was;
}
function rkReadStart(sid) {
  rkReadStop();
  var txt = rkReadText(sid);
  if (!txt) { try { setToast('이 창에는 읽어 드릴 설명이 없습니다.'); } catch (e) {} return; }
  var chunks = rkReadChunks(txt);
  if (!chunks.length) { try { setToast('읽어 드릴 설명을 찾지 못했습니다.'); } catch (e) {} return; }
  rkRead.id = sid;
  rkRead.chunks = chunks;
  rkRead.cache = {};
  rkRead.token++;
  rkRead.on = true;
  rkRead.booting = true;
  try { stopSpeaking(); } catch (e) {}
  /* 실시간 음성 대화가 켜져 있어도 설명서를 읽는 동안은 그 목소리를 잠시 낮춘다(겹쳐 들리지 않게) */
  try { if (typeof rkRtAudio !== 'undefined' && rkRtAudio) { rkRead.rtVol = rkRtAudio.volume; rkRtAudio.volume = 0; } } catch (eRt) {}
  try { rkSpeakMark(600000); } catch (e) {}
  try { rkBgmDuck('tts', true); } catch (e) {}
  try { rkHfSpeakBegin(); } catch (e) {}
  rkReadPaint(true);
  rkReadPlay(0);
  try { if (window.__rkStat) window.__rkStat('guide_read', sid); } catch (e) {}
}
function rkReadToggle(sid) {
  if (rkRead.on && rkRead.id === sid) { rkReadStop(); return; }
  rkReadStart(sid);
}
function rkReadMountBelowFold() {
  var fold = document.getElementById('below-fold');
  if (!fold || document.getElementById('rk-read-btn-below-fold')) return;
  var bar = document.createElement('div');
  bar.className = 'rk-read-bar rk-read-bar-bf';
  bar.id = 'rk-read-bar-below-fold';
  bar.setAttribute('data-rkread-skip', '1');
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'rk-read-btn';
  btn.id = 'rk-read-btn-below-fold';
  btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', '레키가 이 메뉴판을 처음부터 끝까지 읽어 줍니다');
  btn.innerHTML = '<svg class="rk-ico" width="14" height="14" aria-hidden="true" focusable="false"><use href="#i-sound"/></svg><span class="rk-read-tx">레키가 읽어드려요</span><span class="rk-read-vol" aria-hidden="true"><i class="rk-read-wave"><b></b><b></b><b></b><b></b></i><em>100%</em></span>';
  btn.onclick = function (ev) {
    if (ev) { if (ev.stopPropagation) ev.stopPropagation(); if (ev.preventDefault) ev.preventDefault(); }
    rkReadToggle('below-fold');
  };
  bar.appendChild(btn);
  var head = fold.querySelector('.bf-head');
  if (head && head.parentNode === fold) fold.insertBefore(bar, head);
  else fold.appendChild(bar);
  try { rkIcoSweepEl(bar, 14); } catch (eIco) {}
}
function rkReadInstall() {
  for (var i = 0; i < RK_READ_SHEETS.length; i++) {
    (function (sid) {
      var s = document.getElementById(sid);
      if (!s) return;
      if (sid === 'below-fold') { try { rkReadMountBelowFold(); } catch (eBF) {} return; }
      var card = rkReadCard(sid);
      if (!card || document.getElementById('rk-read-btn-' + sid)) return;
      var bar = document.createElement('div');
      bar.className = 'rk-read-bar';
      bar.id = 'rk-read-bar-' + sid;
      bar.setAttribute('data-rkread-skip', '1');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rk-read-btn';
      btn.id = 'rk-read-btn-' + sid;
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', '레키가 이 설명서를 처음부터 끝까지 읽어 줍니다');
      btn.innerHTML = '<svg class="rk-ico" width="14" height="14" aria-hidden="true" focusable="false"><use href="#i-sound"/></svg><span class="rk-read-tx">레키가 읽어드려요</span><span class="rk-read-vol" aria-hidden="true"><i class="rk-read-wave"><b></b><b></b><b></b><b></b></i><em>100%</em></span>';
      btn.onclick = function (ev) {
        if (ev) { if (ev.stopPropagation) ev.stopPropagation(); if (ev.preventDefault) ev.preventDefault(); }
        rkReadToggle(sid);
      };
      bar.appendChild(btn);
      var head = card.querySelector('.rg-head');
      if (head && head.parentNode === card) card.insertBefore(bar, head);
      else card.insertBefore(bar, card.firstChild);
      try { rkIcoSweepEl(bar, 14); } catch (eIco) {}
    })(RK_READ_SHEETS[i]);
  }
  /* 창이 닫히면 읽던 소리를 바로 멈춘다 */
  if (window.MutationObserver) {
    try {
      var mo = new MutationObserver(function (muts) {
        if (!rkRead.on) return;
        for (var k = 0; k < muts.length; k++) {
          var t = muts[k].target;
          if (!t || t.id !== rkRead.id) continue;
          if (t.hidden || t.style.display === 'none' || t.getAttribute('aria-hidden') === 'true') { rkReadStop(); return; }
        }
      });
      for (var j = 0; j < RK_READ_SHEETS.length; j++) {
        var el = document.getElementById(RK_READ_SHEETS[j]);
        if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'style', 'class', 'aria-hidden'] });
      }
    } catch (eMO) {}
  }
}
try { window.rkReadInstall = rkReadInstall; window.rkReadStop = rkReadStop; window.rkReadToggle = rkReadToggle; } catch (eRI) {}
try { rkReadPaint(false); } catch (eRV) {}
try { rkReadInstall(); } catch (eRI2) {}
try {
  document.addEventListener('DOMContentLoaded', function () { try { rkReadInstall(); } catch (e) {} });
  window.addEventListener('load', function () { try { rkReadInstall(); } catch (e) {} });
} catch (eRI3) {}