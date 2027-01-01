/* ══════════════════════════════════════════════════════════════════════════════
   rk-v860r.js — v860r 로컬 미리보기 보조 레이어 (커밋·배포 전용 아님 · sw.js/worker.js 무수정)
     [25] 내 차 정보 상단 초록 띠 · 헤더 라운드 제거 → CSS(rk-v860r.css) 담당
     [26] 스와이프 가드(본문 rk-dispatch-v815t.js · rk-v823.js) + 양쪽 ‹ › 는 단독 바로출동에서
          «탭(①~④) 전환»으로 동작 (멀티 임베드·멀티 뷰에서는 기존 «멀티 페이지 전환» 그대로)
     [27] 구버전 레키 img(3d-pin-160 · 3d-pin · mascot-224 · home-logo) → 최신 공식 알파 PNG
          (assets/rekki-mascot/rekki_hair_official.webp) 로 전수 스윕 + 마커에는 움직이는 webm
          (assets/rekki-mascot/01_wave_greet.webm · VP9 alpha) 을 겹쳐 재생, 실패 시 PNG 자동 폴백
          · ③ 실시간 기사 마커(SVG #dvDrvG) 위 #rk860rDrv 오버레이가 마커를 따라다닌다
          · 내비 실행(내비 시트 열림) / ③ 출발(이동 중 status=moving) → 전조등·경광등 ON
            (가벼운 CSS · prefers-reduced-motion 존중)
     [추가] 내 위치 전송 시트 열림 → data-rk860r-gosheet="1" (플로팅 ENG 숨김 CSS)
     [추가] ③ 실시간 지도 타일 #dvTrackMap 이 카드 상·하 끝까지 덮도록 부족할 때 재그림
            (window.__rk816b.drawTrackMap · 크기 변할 때만 재시도)
   검증 API: window.__rk860r.state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk860r) return;
  try { document.documentElement.setAttribute('data-rk860r', '1'); } catch (eH) {}

  var ALPHA = 'assets/rekki-mascot/rekki_hair_official.webp';
  var WEBM = 'assets/rekki-mascot/01_wave_greet.webm';
  var OLD_RE = /(?:rekki-3d-pin-160\.webp|rekki-3d-pin\.png|rekki-mascot-224\.webp|rekki-home-logo\.png)/;
  /* v900(45번) — .rmm-mepin(지도 «내 위치» 레키 핀)은 rk-map-v710.js 가 직접 모션 순환(56px)으로 담당한다 */
  var HOSTS = '#gnPin, .tr-mm-map .tr-mm-pin, .rkh3-mepin, .rkpb-nowmark, .mx-pub-mepin';

  var S = {
    ticks: 0, sweepRuns: 0, swapped: 0, swappedSrc: {},
    vids: 0, vok: 0, vfail: 0, hostSeen: 0,
    trackRedraws: 0, trackFails: 0, trackLastW: 0, trackLastH: 0,
    arrowClicks: 0, arrowStep: 0, sheet: '0',
    lights: '', drvMoves: 0, beamOn: 0, beaconOn: 0
  };

  function $(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qa(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function noteSwap(src) { S.swapped++; S.swappedSrc[src] = (S.swappedSrc[src] || 0) + 1; }

  /* ══ [27-a] 구버전 레키 이미지 → 최신 공식 알파 PNG (전수 스윕) ══════════════ */
  function sweep() {
    S.sweepRuns++;
    var imgs = qa('img[src]');
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i], src = im.getAttribute('src') || '';
      if (OLD_RE.test(src)) {
        noteSwap(src.replace(/^.*?(rekki-[a-z0-9-]+\.(?:webp|png)).*$/i, '$1'));
        im.setAttribute('src', ALPHA);
        im.setAttribute('data-rk860r-swap', '1');
      }
    }
    /* SVG <image href> (③ 기사 마커 등) */
    var svgs = qa('image');
    for (var j = 0; j < svgs.length; j++) {
      var ie = svgs[j];
      var h = ie.getAttribute('href') || ie.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
      if (OLD_RE.test(h)) {
        noteSwap(h.replace(/^.*?(rekki-[a-z0-9-]+\.(?:webp|png)).*$/i, '$1'));
        ie.setAttribute('href', ALPHA);
        ie.setAttribute('data-rk860r-swap', '1');
      }
    }
  }

  /* ══ [27-b] 마커에 움직이는 webm 얹기 (실패 → PNG 폴백) ═══════════════════ */
  function wireVideo(v, host) {
    try {
      v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('autoplay', '');
      v.setAttribute('aria-hidden', 'true'); v.setAttribute('tabindex', '-1');
      v.preload = 'auto'; v.disablePictureInPicture = true;
    } catch (e0) {}
    var done = false;
    v.addEventListener('loadeddata', function () {
      if (done) return; done = true;
      try { host.classList.add('rk860r-vok'); host.classList.remove('rk860r-vfail'); S.vok++; } catch (e1) {}
      try { var pr = v.play(); if (pr && pr['catch']) pr['catch'](function () {}); } catch (e2) {}
    });
    v.addEventListener('error', function () {
      try { host.classList.add('rk860r-vfail'); host.classList.remove('rk860r-vok'); S.vfail++; } catch (e3) {}
    });
    v.src = WEBM;
    try { v.load(); var pr0 = v.play(); if (pr0 && pr0['catch']) pr0['catch'](function () {}); } catch (e4) {}
  }

  function addHostVideo(host) {
    if (host.__rk860rHost) return false;
    if (host.querySelector && host.querySelector('video')) return false;   /* 이미 살아 있는 영상이 있으면 건드리지 않는다 */
    var img = host.querySelector('img');
    if (!img) return false;
    var src = img.getAttribute('src') || '';
    if (src.indexOf('rekki_hair_official.webp') < 0) return false;
    if (!host.getClientRects || !host.getClientRects().length) return false;
    host.__rk860rHost = 1; host.classList.add('rk860r-host');
    var v = document.createElement('video');
    v.className = 'rk860r-v';
    host.appendChild(v);
    S.vids++;
    wireVideo(v, host);
    /* ① 중앙 마커 — 전조등·경광등 빛 요소 함께 */
    if (host.id === 'gnPin') addLights(host);
    return true;
  }

  function addLights(host) {
    if (host.querySelector(':scope > .rk860r-beam')) return;
    var b = document.createElement('i'); b.className = 'rk860r-beam'; b.setAttribute('aria-hidden', 'true');
    var k = document.createElement('i'); k.className = 'rk860r-beacon'; k.setAttribute('aria-hidden', 'true');
    host.appendChild(b); host.appendChild(k);
  }

  function enhanceHosts() {
    var hosts = qa(HOSTS);
    S.hostSeen = hosts.length;
    for (var i = 0; i < hosts.length; i++) { try { addHostVideo(hosts[i]); } catch (e0) {} }
  }

  /* ══ [27-c] ③ 실시간 기사 마커(SVG #dvDrvG) 위 움직이는 레키 오버레이 ═══════ */
  function buildDrvOverlay(track) {
    var ov = $('rk860rDrv');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'rk860rDrv';
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = '<img class="rk860r-drvfb" alt="" draggable="false" decoding="async" src="' + ALPHA + '">'
      + '<video class="rk860r-v" muted playsinline loop autoplay preload="auto" disablepictureinpicture tabindex="-1"></video>'
      + '<i class="rk860r-beam"></i><i class="rk860r-beacon"></i>';
    track.appendChild(ov);
    var v = ov.querySelector('video');
    if (v) { S.vids++; wireVideo(v, ov); }
    return ov;
  }

  function updateDrvOverlay(lightsWhy) {
    /* v905(#228770) — ③ 실시간 관제 기사님 마커는 공식 지도 핀 «렛츠고 레키»(rk-v816b SVG <image> + rk-v905-pins.css)로 교체.
       옛 파란 트럭 알파 오버레이(#rk860rDrv · rekki_hair_official.webp/webm)는 만들지 않는다(완전 제거) */
    var oldOv = $('rk860rDrv'); if (oldOv && oldOv.parentNode) { try { oldOv.parentNode.removeChild(oldOv); } catch (eOv) {} }
    return;
    var track = $('dvTrack'), g = $('dvDrvG'), svg = $('dvTrackSvg');
    var ov = $('rk860rDrv');
    if (!track || !g || !svg) return;
    var tr = track.getBoundingClientRect();
    if (tr.width < 40 || tr.height < 40) { if (ov) ov.style.display = 'none'; return; }
    if (!ov) ov = buildDrvOverlay(track);
    var m = null; try { m = g.getScreenCTM(); } catch (e0) {}
    if (!m || !isFinite(m.a) || !m.a) { ov.style.display = 'none'; return; }
    var pt = null;
    try { pt = svg.createSVGPoint(); pt.x = 0; pt.y = -25; } catch (e1) {}
    if (!pt) { ov.style.display = 'none'; return; }
    var sp = pt.matrixTransform(m);
    var size = Math.round(42 * m.a * 1.16);
    if (size < 34) size = 34; if (size > 110) size = 110;
    var l = Math.round(sp.x - tr.left), t = Math.round(sp.y - tr.top);
    ov.style.display = 'block';
    ov.style.width = size + 'px'; ov.style.height = size + 'px';
    ov.style.left = l + 'px'; ov.style.top = t + 'px';
    if (ov.getAttribute('data-l') !== l + ',' + t) { ov.setAttribute('data-l', l + ',' + t); S.drvMoves++; }
    var want = !!lightsWhy;
    if (ov.classList.contains('rk860r-lights') !== want) ov.classList.toggle('rk860r-lights', want);
  }

  /* ══ [27-d] 전조등·경광등 ON 조건 = 내비 실행(내비 시트 열림) 또는 이동 중(출발 이후) ══ */
  function lightsWhy() {
    try {
      var st = window.__rk815t && window.__rk815t.state ? window.__rk815t.state() : null;
      if (st && st.status === 'moving') return 'moving';
    } catch (e0) {}
    var nav = $('dvNavSheet');
    if (nav && !nav.hidden) return 'nav';
    return '';
  }

  function syncLights(why) {
    if (S.lights !== why) S.lights = why;
    var pin = $('gnPin');
    if (pin) {
      if (!pin.querySelector(':scope > .rk860r-beam')) addLights(pin);
      var on = !!why;
      if (pin.classList.contains('rk860r-lights') !== on) pin.classList.toggle('rk860r-lights', on);
      S.beamOn = on ? 1 : 0; S.beaconOn = on ? 1 : 0;
    }
  }

  /* ══ [추가] 내 위치 전송 시트 열림 → ENG 숨김 속성 ═══════════════════════ */
  function syncSheet() {
    var gn = $('goNow');
    var open = false;
    if (gn && !gn.hidden) {
      var a = $('dvSheet'), b = $('dvNavSheet');
      open = !!((a && !a.hidden) || (b && !b.hidden));
    }
    var v = open ? '1' : '0';
    if (S.sheet !== v) S.sheet = v;
    if (document.documentElement.getAttribute('data-rk860r-gosheet') !== v) {
      document.documentElement.setAttribute('data-rk860r-gosheet', v);
    }
  }

  /* ══ [추가] ③ 지도 타일이 카드 상·하 끝까지 덮도록 — 부족하면 재그림 ═══════ */
  var trackTry = 0;
  function tileBox(mp) {
    var list = mp.querySelectorAll('img.dv-tile');
    if (!list.length) return null;
    var minL = 1e9, minT = 1e9, maxR = -1e9, maxB = -1e9;
    for (var i = 0; i < list.length; i++) {
      var b = list[i].getBoundingClientRect();
      if (b.width < 2 || b.height < 2) continue;
      if (b.left < minL) minL = b.left;
      if (b.top < minT) minT = b.top;
      if (b.right > maxR) maxR = b.right;
      if (b.bottom > maxB) maxB = b.bottom;
    }
    if (maxR < -1e8) return null;
    return { l: minL, t: minT, r: maxR, b: maxB, n: list.length };
  }
  function ensureTrackCover() {
    var tr = $('dvTrack'), mp = $('dvTrackMap');
    if (!tr || !mp) return;
    var r = tr.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return;
    var mr = mp.getBoundingClientRect();
    if (mr.width < 40 || mr.height < 40) return;
    var tb = tileBox(mp);
    var gap = !tb || (tb.b < mr.bottom - 2) || (tb.r < mr.right - 2) || (tb.t > mr.top + 2) || (tb.l > mr.left + 2);
    if (!gap) { trackTry = 0; return; }
    /* 같은 크기에서 두 번 넘게 재그려도 안 되면(네트워크 타일 실패 등) 잠시 멈춤 */
    var key = Math.round(mr.width) + 'x' + Math.round(mr.height);
    if (S.trackLastW + 'x' + S.trackLastH !== key) { S.trackLastW = Math.round(mr.width); S.trackLastH = Math.round(mr.height); trackTry = 0; }
    if (trackTry >= 2) { S.trackFails++; trackTry = 0; return; }
    trackTry++;
    try {
      if (window.__rk816b && typeof window.__rk816b.drawTrackMap === 'function') {
        if (window.__rk816b.drawTrackMap()) S.trackRedraws++;
      }
    } catch (e0) {}
  }

  /* ══ [26-b] 단독 바로출동에서 ‹ › = 탭(①~④) 전환 (멀티 안에서는 원래 페이지 전환 그대로) ══ */
  function onArrowClick(e) {
    var t = e.target;
    var b = t && t.closest ? t.closest('#rk840NavPrev,#rk840NavNext') : null;
    if (!b) return;
    if (document.documentElement.classList.contains('rk840-emb')) return;
    var view = '';
    try { view = (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e0) {}
    if (view === 'multi') return;
    var gn = $('goNow');
    if (!gn || gn.hidden) return;
    var step = Number(gn.getAttribute('data-dvstep')) || 1;
    var max = $('dvP4') ? 4 : ($('dvP3') ? 3 : 2);
    var dir = b.id === 'rk840NavNext' ? 1 : -1;
    var n = Math.max(1, Math.min(max, step + dir));
    try { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e1) {}
    S.arrowClicks++;
    if (n !== step) {
      try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(n); } catch (e2) {}
      S.arrowStep = n;
    }
  }
  try { document.addEventListener('click', onArrowClick, true); } catch (eC) {}

  /* ══ 틱 ══════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { syncSheet(); } catch (e0) {}
    if (S.ticks % 3 === 1) { try { sweep(); } catch (e1) {} }
    try { enhanceHosts(); } catch (e2) {}
    var why = '';
    try { why = lightsWhy(); } catch (e3) {}
    try { syncLights(why); } catch (e4) {}
    try { updateDrvOverlay(why); } catch (e5) {}
    if (S.ticks % 3 === 0) { try { ensureTrackCover(); } catch (e6) {} }
  }

  try { setInterval(tick, 160); } catch (eI) {}
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
    tick();
  } catch (eD) {}

  window.__rk860r = {
    ver: '860r',
    tick: tick,
    sweep: sweep,
    state: function () {
      var ov = $('rk860rDrv'), pin = $('gnPin');
      var mp = $('dvTrackMap'), tr = $('dvTrack');
      var tb = mp ? tileBox(mp) : null;
      var mr = mp ? mp.getBoundingClientRect() : null;
      return {
        ver: '860r', ticks: S.ticks, sweepRuns: S.sweepRuns, swapped: S.swapped, swappedSrc: S.swappedSrc,
        vids: S.vids, vok: S.vok, vfail: S.vfail, hostSeen: S.hostSeen,
        trackRedraws: S.trackRedraws, trackFails: S.trackFails,
        track: (mr && tb) ? { mw: Math.round(mr.width), mh: Math.round(mr.height), gapBottom: Math.round(mr.bottom - tb.b), gapTop: Math.round(tb.t - mr.top), gapRight: Math.round(mr.right - tb.r), gapLeft: Math.round(tb.l - mr.left), tiles: tb.n } : null,
        arrowClicks: S.arrowClicks, arrowStep: S.arrowStep,
        sheet: S.sheet, lights: S.lights,
        drv: ov ? { disp: getComputedStyle(ov).display, w: ov.style.width, h: ov.style.height, l: ov.style.left, t: ov.style.top, cls: ov.className, vok: ov.classList.contains('rk860r-vok'), fail: ov.classList.contains('rk860r-vfail'), lights: ov.classList.contains('rk860r-lights'), n: S.drvMoves } : null,
        pin: pin ? { cls: pin.className, vok: pin.classList.contains('rk860r-vok'), lights: pin.classList.contains('rk860r-lights'), img: (pin.querySelector('img') || {}).getAttribute ? pin.querySelector('img').getAttribute('src') : null } : null
      };
    }
  };
})();
