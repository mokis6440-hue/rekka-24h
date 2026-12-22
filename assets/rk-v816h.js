/* v816h — 28차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·worker.js 배포 금지)
   · 구현 본체:
       ① 멀티 6분할 6번 칸 «전국 야간 관제 · 출동 현황» → assets/talk-mode.js (mmNightHtml/mmNightLoad) + rk-v816h.css
       ② 유튜브 검색 목록 기본 1줄(2개) + [더보기 ▾] → talk.html #ytMore · talk-mode.js (ytSyncFold/ytSetFold) + rk-v816h.css
       ③ 접힌 유튜브·홈 잔상 제거 → rk-v816h.css (rk816f-ask + data-view/ask-src home·youtube 숨김)
       ④ 노래·영상 요청 자동 펼침 + 이전 곡 즉시 교체 → talk-mode.js (openView → rk816fAskExit · ytStopCurrent)
       ⑤ 공지사항 TV 헤더/영상/탭/카드 목록 레이아웃 → talk-mode.js (tvRenderPanel 빈 카드) + rk-v816h.css
       ⑥ 멀티 바로출동 지도 말풍선·칩 겹침 0 → 이 파일(레이아웃 보정: tight / chip right / below)
       ⑦ 황금 퍼짐 손잡이 — ↕ 화살표만 위아래로 + 듣는 중·답변 중 양옆 가로선 음성 파장 → 이 파일(canvas)
*/
(function () {
  'use strict';
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function rootEl() { return document.getElementById('talkRoot'); }

  /* ══ ⑥ 멀티 «바로출동 지도» 타일 — 레키 핀 위 말풍선 ↔ «● 바로출동 · 현위치» 칩 겹침 0 ══
     · 기본: 말풍선 아래끝이 핀 바로 위(≈3px) · 칩 아래끝에서 ≥5px
     · 자리가 좁은 칸: ① 말풍선 살짝 작게(tight) → ② 칩을 오른쪽 위로(tag-right) → ③ 핀 아래로(below) */
  function layoutGonowTile(tile) {
    if (!tile || !tile.parentNode) return;
    var body = tile.querySelector('.tr-mm-body'); if (!body) return;
    var tag = tile.querySelector('.tr-mm-gonow-tag'), bub = tile.querySelector('.tr-mm-pin-bubble'), pin = tile.querySelector('.tr-mm-pin');
    if (!tag || !bub || !pin) return;
    tile.classList.remove('rk816h-tag-right', 'rk816h-bub-tight', 'rk816h-bub-below');
    var bR = body.getBoundingClientRect(); if (bR.height < 20) return;
    function rect(e) { var r = e.getBoundingClientRect(); return { t: r.top - bR.top, b: r.bottom - bR.top, l: r.left - bR.left, r: r.right - bR.left, h: r.height, w: r.width }; }
    var tR = rect(tag), pR = rect(pin);
    function hOv(a, b) { return (a.r > b.l + 0.5) && (a.l < b.r - 0.5); }
    function ok() {
      var b = rect(bub), tt = rect(tag);   /* tight 클래스는 칩 위치(top)도 바꾸므로 매번 다시 잰다 */
      var clashTag = hOv(b, tt) && b.t < tt.b + 5;
      var clashPin = b.b > pR.t - 2;
      return !clashTag && !clashPin && b.t >= 1 && b.b <= bR.height - 1 && b.l >= 0 && b.r <= bR.width + 0.5;
    }
    var mode = '';
    if (ok()) mode = 'ok';
    else {
      tile.classList.add('rk816h-bub-tight');
      if (ok()) mode = 'tight';
      else {
        tile.classList.remove('rk816h-bub-tight');
        tile.classList.add('rk816h-tag-right');
        if (ok()) mode = 'tag-right';
        else {
          tile.classList.remove('rk816h-tag-right');
          tile.classList.add('rk816h-bub-below');
          mode = 'below';
        }
      }
    }
    try {
      var b2 = rect(bub), t2 = rect(tag), p2 = rect(pin);
      tile.setAttribute('data-rk816h-bub', mode);
      window.__talkMmGonowBub = { mode: mode, tile: Number(tile.getAttribute('data-i')), i: Number(tile.getAttribute('data-i')),
        bodyH: Math.round(bR.height), gapTag: Math.round((b2.t - t2.b) * 10) / 10, gapPin: Math.round((p2.t - b2.b) * 10) / 10,
        overlapTag: (hOv(b2, t2) && b2.t < t2.b - 0.5), overlapPin: b2.b > p2.t + 0.5, at: Date.now() };
    } catch (e0) {}
  }
  function layoutGonowAll() {
    try {
      var tiles = $$('#mmGrid .tr-mm-tile[data-kind="gonow"]');
      tiles.forEach(layoutGonowTile);
    } catch (e1) {}
  }

  /* ══ ⑦ 황금 퍼짐 손잡이 — ↕ 양옆 가로선 음성 파장 (듣는 중 · 답변 중) ══════════════ */
  var waveCv = null, wctx = null, waveRaf = 0, waveOn = false;
  function ensureWave() {
    if (waveCv && waveCv.parentNode) return waveCv;
    var gb = document.getElementById('grabber'); if (!gb) return null;
    waveCv = document.createElement('canvas'); waveCv.id = 'rk816hWave'; waveCv.setAttribute('aria-hidden', 'true');
    gb.appendChild(waveCv);
    wctx = waveCv.getContext ? waveCv.getContext('2d') : null;
    return waveCv;
  }
  function waveSize() {
    if (!waveCv) return;
    var r = waveCv.getBoundingClientRect(); var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (waveCv.width !== w || waveCv.height !== h) { waveCv.width = w; waveCv.height = h; }
  }
  function voiceState() {
    var st = (window.__talk && window.__talk.state) || null;
    if (!st) return { on: false, lv: 0 };
    var on = !!(st.rec || st.speaking || st.thinking || st.busy);
    var lv = 0;
    try { var cp = document.getElementById('chatPane'); if (cp) lv = parseFloat(cp.style.getPropertyValue('--rk-mic-lv')) || 0; } catch (e0) {}
    if (st.rec && !(lv > 0)) lv = Math.min(1, (Number(window.__talkMicLevel || 0)) * 7);
    if (!(lv > 0)) lv = 0.32;
    return { on: on, lv: Math.max(0.12, Math.min(1, lv)), rec: !!st.rec, speaking: !!st.speaking };
  }
  function waveColors() {
    /* v816e «황금 퍼짐» 그대로 — 파랑(#2563eb→#38bdf8) → 금(#fbbf24→#f59e0b) */
    return { stops: [[0, 'rgba(37,99,235,0)'], [0.08, '#2563eb'], [0.30, '#38bdf8'], [0.62, '#fbbf24'], [0.82, '#f59e0b'], [1, 'rgba(251,191,36,0)']], glow: 'rgba(251,191,36,.5)' };
  }
  function drawWave(ts) {
    if (!wctx || !waveCv) return;
    waveSize();
    var w = waveCv.width, h = waveCv.height, dpr = Math.min(2, window.devicePixelRatio || 1);
    wctx.clearRect(0, 0, w, h);
    var vs = voiceState();
    var t = ts * 0.001;
    var lv = vs.lv;
    var cy = h / 2;
    var amp = (1.0 + lv * 4.6) * dpr;        /* 음량(RMS)에 따라 파장 높이 — 1~5.6px 은은하게 */
    var cx = w / 2, gap = 19 * dpr;          /* ↕ 화살표 칩 양옆은 비운다 */
    var col = waveColors();
    var grad = wctx.createLinearGradient(0, 0, w, 0);
    for (var si = 0; si < col.stops.length; si++) grad.addColorStop(col.stops[si][0], col.stops[si][1]);
    var sides = [[0, cx - gap], [cx + gap, w]];
    wctx.lineCap = 'round';
    for (var s = 0; s < 2; s++) {
      var x0 = sides[s][0], x1 = sides[s][1];
      var len = x1 - x0; if (len <= 2) continue;
      var steps = Math.max(10, Math.round(len / (3 * dpr)));
      for (var pass = 0; pass < 2; pass++) {
        wctx.beginPath();
        for (var i = 0; i <= steps; i++) {
          var u = i / steps;
          var x = x0 + len * u;
          var fade = Math.min(1, Math.min(u, 1 - u) * 5.5);          /* 양끝·가운데 칩 쪽은 부드럽게 */
          var f = (s === 0 ? Math.min(1, (1 - u) * 9 + 0.12) : Math.min(1, u * 9 + 0.12));
          var env = fade * f;
          var ph = (x / dpr) * 0.058 - t * (3.4 + lv * 2.6);
          var y = cy + Math.sin(ph) * amp * env * (0.62 + 0.38 * Math.sin(ph * 0.47 + t * 1.9));
          if (i === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
        }
        if (pass === 0) {
          wctx.lineWidth = 4.6 * dpr; wctx.strokeStyle = col.glow; wctx.shadowColor = col.glow; wctx.shadowBlur = 9 * dpr; wctx.globalAlpha = 0.55;
        } else {
          wctx.lineWidth = 1.9 * dpr; wctx.strokeStyle = grad; wctx.shadowColor = col.glow; wctx.shadowBlur = 5 * dpr; wctx.globalAlpha = 0.96;
        }
        wctx.stroke();
      }
    }
    wctx.globalAlpha = 1; wctx.shadowBlur = 0;
  }
  function waveLoop(ts) {
    waveRaf = 0;
    if (!waveCv || document.hidden) return;
    var vs = voiceState();
    if (!vs.on) { if (waveOn) { waveOn = false; try { rootEl().classList.remove('rk816h-voice'); } catch (e0) {} } return; }
    if (!waveOn) { waveOn = true; try { rootEl().classList.add('rk816h-voice'); } catch (e1) {} }
    drawWave(ts);
    waveRaf = requestAnimationFrame(waveLoop);
  }
  function waveTick() {
    ensureWave();
    var vs = voiceState();
    if (vs.on) {
      if (!waveRaf) waveRaf = requestAnimationFrame(waveLoop);
    } else if (waveOn || (rootEl() && rootEl().classList.contains('rk816h-voice'))) {
      waveOn = false;
      try { rootEl().classList.remove('rk816h-voice'); } catch (e0) {}
      try { if (wctx && waveCv) wctx.clearRect(0, 0, waveCv.width, waveCv.height); } catch (e1) {}
    }
    try { window.__rk816hVoice = { on: vs.on, lv: Math.round(vs.lv * 100) / 100, wave: waveOn, rec: vs.rec, speaking: vs.speaking, at: Date.now() }; } catch (e2) {}
  }

  /* ══ 부팅 ═══════════════════════════════════════════════════════════════════ */
  function init() {
    try { var r = rootEl(); if (r) r.setAttribute('data-rk816h', '1'); } catch (e1) {}
    try { window.__rkVersion = window.__rkVersion || '816h'; } catch (e2) {}
    try {
      window.__rk816h = { version: '816h', at: Date.now(),
        features: ['multi6-night-watch', 'yt-list-1row-more', 'ask-ghost-none', 'yt-autoexpand-replace', 'notice-tv-layout', 'gonow-bubble-gap', 'gold-wave-voice'] };
    } catch (e3) {}
    ensureWave();
    layoutGonowAll();
    waveTick();
    try { window.addEventListener('resize', function () { setTimeout(layoutGonowAll, 120); }); } catch (e4) {}
    try { window.addEventListener('orientationchange', function () { setTimeout(layoutGonowAll, 380); }); } catch (e5) {}
    try {
      var grid = document.getElementById('mmGrid');
      if (grid && window.MutationObserver) {
        var mo = new MutationObserver(function () { setTimeout(layoutGonowAll, 60); });
        mo.observe(grid, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      }
    } catch (e6) {}
    try { setInterval(function () { layoutGonowAll(); waveTick(); }, 400); } catch (e7) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.__rk816hGonow = layoutGonowAll;
  window.__rk816hWave = waveTick;
})();
