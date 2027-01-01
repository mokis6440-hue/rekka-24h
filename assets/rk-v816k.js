/* ══════════════════════════════════════════════════════════════════════════════
   v816k — 31차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·worker.js 배포 금지)
     ① 홈 캐러셀 10장 65:35 제목 자동 맞춤 — 긴 제목도 «…» 잘림 0 (인라인 !important)
     ② 미세 세로 이퀄라이저 바 (#rk816kEq)
        · 대기: CSS 잔잔한 숨쉬기(transform:scaleY)
        · 듣는 중(state.rec / chatPane.is-rec): 마이크 AnalyserNode 값(window.__rkMicSpec · talk-mode tickEq)
          에 실시간 반응 · 미지원/무음이면 부드러운 자동 파동
        · 막대는 pointer-events:none → #grabber 가 기존 위아래 드래그 높이 조절 그대로 수행
     ③ 배경 물방울(bokeh) 삭제 — CSS + DOM 정리
     (CCTV · 노래방 · LIFO 뒤로가기 · 실시간 뉴스는 아래 뒷부분에 이어서 구현)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816k) return;

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function rootEl() { return document.getElementById('talkRoot'); }
  function stateOf() { try { return (window.__talk && window.__talk.state) || null; } catch (e) { return null; } }

  /* ══ ① 홈 카드 제목 자동 맞춤 (65:35 제목 칸 위아래 정중앙 · 넘침 0) ══════════ */
  function fitHomeTitles() {
    try {
      var cards = document.querySelectorAll('#pfDeck .tr-pf-card');
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var b = c.querySelector('.tr-pf-lb b');
        if (!b) continue;
        if (c.getAttribute('data-pf') === 'cctv') continue;   /* CCTV 는 CSS 2줄 균형 고정 */
        if (!b.getClientRects || !b.getClientRects().length) continue;
        /* CSS 기본 크기로 되돌린 뒤(인라인 !important 제거) 실제 크기를 잰다 */
        try { b.style.removeProperty('font-size'); } catch (e0) {}
        var fs = parseFloat(getComputedStyle(b).fontSize) || 13;
        var base = fs;
        var guard = 0;
        try { b.style.setProperty('font-size', fs.toFixed(2) + 'px', 'important'); } catch (e1) {}
        while (b.scrollWidth > b.clientWidth + 0.5 && fs > 7.5 && guard < 40) {
          fs -= 0.4;
          try { b.style.setProperty('font-size', fs.toFixed(2) + 'px', 'important'); } catch (e2) {}
          guard++;
        }
        try { window.__rk816kFit = window.__rk816kFit || {}; window.__rk816kFit[c.getAttribute('data-pf') || i] = { base: base, fit: Math.round(fs * 10) / 10, sw: b.scrollWidth, cw: b.clientWidth }; } catch (e3) {}
      }
    } catch (e) {}
  }
  var fitTimers = [];
  function scheduleFit() {
    fitHomeTitles();
    var ds = [80, 320, 800, 1500, 2600];
    for (var i = 0; i < ds.length; i++) {
      (function (ms) { fitTimers.push(setTimeout(fitHomeTitles, ms)); })(ds[i]);
    }
  }

  /* ══ ② 미세 세로 이퀄라이저 바 ══════════════════════════════════════════════ */
  var EQ_N = 23;
  var eqBox = null;
  var eqRaf = 0, eqListen = false, eqPh = 0;
  function ensureEq() {
    var gb = document.getElementById('grabber');
    if (!gb) return null;
    if (eqBox && eqBox.parentNode === gb) return eqBox;
    var old = document.getElementById('rk816kEq');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    eqBox = document.createElement('span');
    eqBox.id = 'rk816kEq';
    eqBox.setAttribute('aria-hidden', 'true');
    var h = '';
    for (var i = 0; i < EQ_N; i++) {
      var d = (2.1 + ((i * 7) % 9) * 0.16).toFixed(2) + 's';
      var dl = (-(i * 0.11 + ((i * 5) % 7) * 0.13)).toFixed(2) + 's';
      h += '<i style="--d:' + d + ';--dl:' + dl + '"></i>';
    }
    eqBox.innerHTML = h;
    gb.appendChild(eqBox);
    /* 레거시 손잡이 UI — DOM 안에 남아도 완전히 숨김(추가 생성 방지용 표식) */
    try {
      var gh = gb.querySelector('#grabHint'); if (gh) gh.hidden = true;
      var can = gb.querySelector('#rk816hWave'); if (can && can.parentNode) can.parentNode.removeChild(can);
    } catch (e0) {}
    return eqBox;
  }
  function isListening() {
    try {
      var st = stateOf();
      if (st && st.rec) return true;
      var cp = document.getElementById('chatPane');
      if (cp && cp.classList.contains('is-rec')) return true;
      return false;
    } catch (e) { return false; }
  }
  function bars() { return eqBox ? eqBox.querySelectorAll('i') : []; }
  function eqIdleReset() {
    var bs = bars();
    for (var i = 0; i < bs.length; i++) { try { bs[i].style.removeProperty('transform'); } catch (e) {} }
    try { var r = rootEl(); if (r) r.classList.remove('rk816k-listen'); } catch (e1) {}
  }
  function eqFrame(ts) {
    eqRaf = 0;
    if (!eqBox) return;
    if (!isListening()) {
      if (eqListen) { eqListen = false; eqIdleReset(); }
      return;
    }
    if (!eqListen) {
      eqListen = true;
      try { var r = rootEl(); if (r) r.classList.add('rk816k-listen'); } catch (e2) {}
    }
    var bs = bars(), N = bs.length;
    if (!N) return;
    var spec = null;
    try { spec = window.__rkMicSpec; } catch (e3) {}
    var lv = 0;
    try { lv = Number(window.__talkMicLevel || 0); } catch (e4) {}
    var hasSpec = false;
    if (spec && spec.length) {
      hasSpec = true;
      /* 실제 AnalyserNode 값이 한 프레임이라도 들어왔는지 — 0 만 있으면 자동 파동 폴백 */
      for (var k = 0; k < 40 && k < spec.length; k++) { if ((spec[k] | 0) > 0) { hasSpec = true; break; } }
    }
    var t = ts * 0.001;
    for (var i = 0; i < N; i++) {
      var u = N > 1 ? i / (N - 1) : 0;
      var v;
      if (hasSpec && spec && spec.length) {
        var bi = Math.round(1 + Math.pow(u, 1.7) * 70);
        v = (spec[bi] || 0) / 255;
        v = Math.pow(v, 0.85) * 0.82 + Math.max(0, Math.min(1, lv * 5)) * 0.18;
      } else if (lv > 0.001) {
        v = Math.max(0.12, Math.min(1, lv * 7)) * (0.62 + 0.38 * Math.abs(Math.sin(t * 6.2 + i * 0.9)));
      } else {
        /* 마이크 미지원/음량 없음 → 부드러운 자동 파동 */
        v = 0.22 + 0.44 * Math.abs(Math.sin(t * 3.4 * (1 + (i % 4) * 0.18) + i * 0.72));
      }
      var sc = Math.max(0.14, Math.min(1, 0.14 + v * 0.86));
      try { bs[i].style.transform = 'scaleY(' + sc.toFixed(3) + ')'; } catch (e5) {}
    }
    try {
      window.__rk816kEqState = { listen: true, hasSpec: hasSpec, lv: Math.round(lv * 1000) / 1000, at: Date.now() };
    } catch (e6) {}
    eqRaf = requestAnimationFrame(eqFrame);
  }
  function eqWatch() {
    ensureEq();
    if (isListening()) {
      if (!eqRaf) eqRaf = requestAnimationFrame(eqFrame);
    } else if (eqListen) {
      eqListen = false;
      eqIdleReset();
    }
    try {
      window.__rk816kEqInfo = { listen: isListening(), on: eqListen, n: eqBox ? eqBox.children.length : 0, at: Date.now() };
    } catch (e0) {}
  }

  /* ══ ⑤ 도로 CCTV 4종 — 거짓 LIVE 금지 · 연결 중 표시 · 전체화면 제목 동기 ═══ */
  function _stillLive(im) {
    try { return !!(im && im.complete && im.naturalWidth > 0 && im.style.display !== 'none' && getComputedStyle(im).display !== 'none'); } catch (e) { return false; }
  }
  function _vidLive(v) {
    try { return !!(v && v.readyState >= 2 && v.videoWidth > 0 && !v.error); } catch (e) { return false; }
  }
  function geoFallbackHint() {
    try {
      var sh = document.getElementById('cctv-sheet'); if (!sh || sh.hidden) return;
      var C = window.rkCctv || {}; var p = C.point || null;
      var need = !!(p && p.fallback);
      var el = document.getElementById('rk816kGeoHint');
      if (!need) { if (el && el.parentNode) el.parentNode.removeChild(el); return; }
      if (!el) { el = document.createElement('div'); el.id = 'rk816kGeoHint'; el.className = 'rk816k-geohint'; el.setAttribute('role', 'status'); sh.appendChild(el); }
      var tx = '📍 기본 위치(' + ((p && p.label) || '안산 부곡동') + ') 기준이에요 — [현위치]를 눌러 지금 위치로 다시 찾아 주세요';
      if (el.textContent !== tx) el.textContent = tx;
      try { window.__rk816kGeoHint = { text: tx, at: Date.now() }; } catch (e0) {}
    } catch (e1) {}
  }
  function cctvLiveGate() {
    try {
      geoFallbackHint();
      var sh = document.getElementById('cctv-sheet');
      if (!sh || sh.hidden) return;
      var st = document.getElementById('cctv-stage');
      if (st) {
        var live = _vidLive(document.getElementById('cctv-video')) || _stillLive(document.getElementById('cctv-still'));
        if (live && st.querySelector('.cctv-blank:not([hidden])')) live = false;
        if (live && st.querySelector('.cctv-pane1-fallback')) live = false;
        st.classList.toggle('rk816k-live', live);
        var stEl = document.getElementById('cctv-state'), stTx = document.getElementById('cctv-state-tx');
        if (!live) {
          var blank = document.getElementById('cctv-blank');
          var blankOn = !!(blank && !blank.hidden);
          var fb = !!st.querySelector('.cctv-pane1-fallback');
          if (stEl && stEl.hidden && !fb && !blankOn) {
            if (stTx) stTx.textContent = '연결 중…';
            stEl.hidden = false; stEl.dataset.rk816kConn = '1'; stEl.classList.add('rk816k-conn');
            st.classList.add('rk816k-conn');
            try { window.__rk816kConn = { at: Date.now(), text: stTx ? stTx.textContent : '' }; } catch (eC0) {}
          }
        } else {
          if (stEl && stEl.dataset.rk816kConn) { stEl.hidden = true; delete stEl.dataset.rk816kConn; }
          st.classList.remove('rk816k-conn');
        }
      }
      var st2 = document.getElementById('cctv-stage2');
      if (st2 && !document.getElementById('cctv-slot2').hidden) {
        var live2 = _vidLive(document.getElementById('cctv-video2')) || _stillLive(document.getElementById('cctv-still2'));
        if (live2 && st2.querySelector('.cctv-blank:not([hidden])')) live2 = false;
        st2.classList.toggle('rk816k-live', live2);
        var s2 = document.getElementById('cctv-state2');
        if (!live2 && s2 && s2.hidden && !st2.querySelector('.cctv-blank:not([hidden])')) {
          var s2t = document.getElementById('cctv-state2-tx'); if (s2t) s2t.textContent = '연결 중…';
          s2.hidden = false; s2.dataset.rk816kConn = '1'; s2.classList.add('rk816k-conn');
        } else if (live2 && s2 && s2.dataset.rk816kConn) { s2.hidden = true; delete s2.dataset.rk816kConn; s2.classList.remove('rk816k-conn'); }
      }
      /* 방 4칸 — 실제 프레임이 들어온 칸만 LIVE */
      var tiles = document.querySelectorAll('#cctv-room .rkc-rt');
      for (var i = 0; i < tiles.length; i++) {
        var t = tiles[i], im = t.querySelector('.rkc-rt-img'), v = t.querySelector('.rkc-rt-v');
        var tl = t.classList.contains('is-live') && (_stillLive(im) || _vidLive(v));
        t.classList.toggle('rk816k-live', tl);
      }
      /* ② 전체화면 머리줄 제목을 지금 이 타일의 현재 이름(도로 · 지점)으로 계속 맞춘다(바뀌면 즉시 갱신) */
      var ov = document.getElementById('rk814-tilefs');
      if (ov && !ov.hidden) {
        var el = document.querySelector('#cctv-room .rkc-rt.rk814-in-fs');
        if (el) {
          var rdEl = el.querySelector('.rkc-rt-road'), nmEl = el.querySelector('.rkc-rt-nm');
          var rd = (rdEl && rdEl.textContent) || '', nm = (nmEl && nmEl.textContent) || '';
          if (nm && nm !== '—') {
            var full = (rd ? rd + ' · ' : '') + nm;
            var b = document.getElementById('rk814-tfs-nm');
            if (b && b.textContent !== full) { b.textContent = full; try { window.__rk816kTfsTitle = { text: full, at: Date.now() }; } catch (eT0) {} }
          }
        }
      }
    } catch (eAll) {}
  }

  /* ══ ⑥ 레키 노래방 — 공식 원조 파란 레키 최신 무대 (손·발·쇼바·경광등 CSS 모션) ══ */
  function ensureKaraokeStage() {
    try {
      var st = document.getElementById('rkk-stage');
      if (!st || st.hidden) return;
      var cur = document.getElementById('rk816kStage');
      if (cur && cur.parentNode === st) return;
      var d = document.createElement('div');
      d.id = 'rk816kStage';
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<div class="rk816k-lv-glow"></div>'
        + '<div class="rk816k-beam b1"></div><div class="rk816k-beam b2"></div>'
        + '<i class="rk816k-spark s1"></i><i class="rk816k-spark s2"></i><i class="rk816k-spark s3"></i>'
        + '<i class="rk816k-spark s4"></i><i class="rk816k-spark s5"></i><i class="rk816k-spark s6"></i>'
        + '<div class="rk816k-pool"></div>'
        + '<div class="rk816k-rekki">'
        +   '<img class="rk816k-rk-body" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">'
        +   '<span class="rk816k-rk-alarm"></span>'
        +   '<img class="rk816k-rk-roof" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">'
        +   '<img class="rk816k-rk-crane" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">'
        +   '<img class="rk816k-rk-hand" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">'
        +   '<img class="rk816k-rk-wheel" src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">'
        + '</div>';
      st.insertBefore(d, st.firstChild);
      try { window.__rk816kKaraokeStage = { built: 1, at: Date.now() }; } catch (e0) {}
    } catch (e1) {}
  }

  /* ══ ③ 배경 물방울(bokeh) 완전 정리 ═══════════════════════════════════════ */
  function sweepBokeh() {
    try {
      var b = document.getElementById('wxBokeh');
      if (b) { if (b.children && b.children.length) b.innerHTML = ''; b.style.display = 'none'; b.hidden = true; }
    } catch (e) {}
  }

  /* ══ 부팅 ══════════════════════════════════════════════════════════════════ */
  function init() {
    try { var r = rootEl(); if (r) r.setAttribute('data-rk816k', '1'); } catch (e1) {}
    try {
      window.__rk816k = {
        version: '816k', at: Date.now(),
        homeRatio: '65:35',
        homeColors: { car: '#065f46', ai: '#0f2942', 'set:dispatch': '#9f1239', cam: '#5b21b6', 'set:docs': '#1e3a8a', 'set:rest': '#4c1d95', cctv: '#1e40af', scan: '#3730a3', guide: '#92400e', feedback: '#9a3412' },
        features: ['home-65-35-10colors', 'home-9-webp-art', 'eq-micro-bars-listening', 'bubbles-removed', 'cctv-center-title-live-gps', 'karaoke-rekki-stage']
      };
    } catch (e2) {}
    ensureEq();
    sweepBokeh();
    scheduleFit();
    try { window.addEventListener('load', scheduleFit); } catch (e3) {}
    try { window.addEventListener('resize', function () { try { fitHomeTitles(); } catch (e0) {} try { ensureEq(); } catch (e1) {} }); } catch (e4) {}
    try {
      if (window.MutationObserver) {
        var deck = document.getElementById('pfDeck');
        if (deck) {
          var t = 0;
          new MutationObserver(function () {
            if (t) return;
            t = setTimeout(function () { t = 0; fitHomeTitles(); }, 90);
          }).observe(deck, { childList: true, attributes: true, attributeFilter: ['class', 'data-pf-pos'] });
        }
      }
    } catch (e5) {}
    try { setInterval(eqWatch, 120); } catch (e6) {}
    eqWatch();
    try { setInterval(cctvLiveGate, 250); } catch (e7) {}
    cctvLiveGate();
    try { setInterval(ensureKaraokeStage, 350); } catch (e8) {}
    ensureKaraokeStage();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.__rk816kRefresh = scheduleFit;
  window.__rk816kEqTick = eqWatch;
  window.__rk816kCctvGate = cctvLiveGate;
  window.__rk816kKaraokeBuild = ensureKaraokeStage;
})();
