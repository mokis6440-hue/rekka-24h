/*! rk-v905-allstar.js — v905 (83번 · #228442 · #228448 · #228458 · #228467 · #228700 · #228710)
   홈 «말로 다 한다» 배너 우측 공식 레키 = **올스타 연출 총집합 자동 순환** + 작은 글씨 **«렉카연대 레키와 함께»**
   ──────────────────────────────────────────────────────────────────────────────
   · 배너 안 «실시간 양방향 음성 · 한 번 탭» 바로 아래에 작은 글씨 «렉카연대 레키와 함께» (로얄블루 글씨 알약)
   · 우측 원형 배지(#rk103Badge) 안 공식 레키를 자동 순환(원 밖 팝아웃 · 투명 VP9 알파 영상/컷아웃 WebP):
       ① 76번 로봇→렉카트럭 변신 (rekki_transform.webm)
       ② 80b번 한손 물구나무 + 손가락 V (02_handstand_v.webm · 폴백 02_handstand_v_polished.webp)
       ③ 81번 렉카연대 로고 모자 (rekki_cap_official.webp)
       ④ 크레인 번쩍 (rekki_crane_lift.webp · 35_rollover_crane_lift_white)
       ⑤ 스패너 정비 영웅 (rekki_wrench_hero.webp · 38_wrench_hero_white)
       ⑥ 분홍 볼 손하트 (rekki_blush_heart.webp · 36_blush_heart_white)
       ⑦ 하트 눈 윙크 (rekki_wink_heart_eyes.webp · 37_wink_heart_eyes_white)
       ⑧ 기존 공식 순환 — 인사 · 윙크 · 응원 · 달리기 · 선글라스 · 락스타 · 누워 쉬기 · 생각 중
   · 탭하면 다음 연출 즉시 전환(배지 영역만 · 나머지 배너 영역 탭 = 기존 «말로 다 한다» 음성 화면)
   · 검증 API: window.__rk905AllStar = { ver, items(), state(), next(why), show(i), stop() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk905AllStar && window.__rk905AllStar.ver === '905') return;
  window.__rk905AllStar = true;   /* rk-v871-home-rekki.js 구(舊) 배지 순환 중지 플래그 */

  var VER = '905';
  var B = 'assets/rekki-mascot/';
  var ITEMS = [
    { id: 'transform',  label: '로봇→렉카트럭 변신', kind: 'video', src: B + 'rekki_transform.webm?v=905b', dur: 6000 },
    { id: 'handstand',  label: '한손 물구나무+손가락 V', kind: 'video', src: B + '02_handstand_v.webm?v=905b', dur: 8000, fb: B + '02_handstand_v_polished.webp?v=905' },
    { id: 'cap',        label: '렉카연대 로고 모자', kind: 'img', src: B + 'rekki_cap_official.webp?v=905', dur: 3600 },
    { id: 'crane',      label: '크레인 번쩍', kind: 'img', src: B + 'rekki_crane_lift.webp?v=905', dur: 3600 },
    { id: 'wrench',     label: '스패너 정비 영웅', kind: 'img', src: B + 'rekki_wrench_hero.webp?v=905', dur: 3600 },
    { id: 'blush',      label: '분홍 볼 손하트', kind: 'img', src: B + 'rekki_blush_heart.webp?v=905', dur: 3600 },
    { id: 'winkheart',  label: '하트 눈 윙크', kind: 'img', src: B + 'rekki_wink_heart_eyes.webp?v=905', dur: 3600 },
    { id: 'wave',       label: '공식 인사', kind: 'video', src: B + '01_wave_greet.webm?v=901', dur: 4000 },
    { id: 'wink',       label: '윙크', kind: 'video', src: B + '10_wink.webm?v=901', dur: 4000 },
    { id: 'cheer',      label: '응원', kind: 'video', src: B + '04_cheer_beacon.webm?v=901', dur: 4000 },
    { id: 'run',        label: '출동 달리기', kind: 'video', src: B + '02_run_dispatch.webm?v=901', dur: 4000 },
    { id: 'sunglasses', label: '선글라스', kind: 'img', src: B + 'rekki_sunglasses.webp?v=905', dur: 3600 },
    { id: 'rockstar',   label: '락스타', kind: 'scene', src: B + 'rockstar.webp?v=904', dur: 4200 },
    { id: 'lounging',   label: '누워 쉬기', kind: 'img', src: B + 'rekki_lounging.webp?v=905', dur: 3600 },
    { id: 'thinking',   label: '생각 중', kind: 'img', src: B + 'rekki_thinking.webp?v=905', dur: 3600 }
  ];
  var WITH_TXT = '렉카연대 레키와 함께';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function badge() { return id('rk103Badge'); }

  var S = {
    built: false, ix: -1, cur: '', kind: '', switching: 0, auto: 0, taps: 0, switches: 0, plays: 0,
    timer: 0, txAdded: false, errs: 0, fbUsed: 0, last: null, lastErr: null,
    img: null, vid: null, v: null
  };

  /* ── ① 배너 작은 글씨 «렉카연대 레키와 함께» ───────────────────────────── */
  function ensureWithText() {
    var b = id('rk103Talk'); if (!b) return false;
    var tx = b.querySelector('.rk103-talk-tx'); if (!tx) return false;
    var el = tx.querySelector('.rk905-with');
    if (!el) {
      el = document.createElement('span');
      el.className = 'rk905-with';
      el.textContent = WITH_TXT;
      var sub = tx.querySelector('.rk103-talk-sub');
      if (sub && sub.parentNode === tx) sub.insertAdjacentElement('afterend', el);
      else tx.appendChild(el);
      S.txAdded = true;
    }
    return true;
  }

  /* ── ② 올스타 레이어 (배지 안) ────────────────────────────────────────── */
  function ensureLayers() {
    var b = badge(); if (!b) return false;
    var img = b.querySelector('.rk905-as-img');
    var vid = b.querySelector('.rk905-as-vid');
    if (!img) {
      img = document.createElement('img');
      img.className = 'rk905-as-img'; img.alt = ''; img.decoding = 'async';
      img.setAttribute('draggable', 'false'); img.setAttribute('aria-hidden', 'true');
      img.addEventListener('error', function () {
        S.errs++; S.lastErr = { why: 'img-error', src: img.getAttribute('src') || '', at: now() };
        /* 실패한 항목은 건너뛴다 */
        if (S.kind === 'img' || S.kind === 'scene') setTimeout(function () { if (S.built) next('img-error'); }, 30);
      });
      b.appendChild(img);
      S.img = img;
    }
    if (!vid) {
      vid = document.createElement('video');
      vid.className = 'rk905-as-vid'; vid.muted = true; vid.loop = false; vid.playsInline = true;
      vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
      vid.tabIndex = -1; vid.disablePictureInPicture = true; vid.setAttribute('disablepictureinpicture', '');
      vid.preload = 'auto';
      vid.addEventListener('ended', function () { if (S.built && S.kind === 'video') next('ended'); });
      vid.addEventListener('error', function () {
        var it = ITEMS[S.ix] || {};
        S.errs++; S.lastErr = { why: 'vid-error', src: vid.getAttribute('src') || '', at: now() };
        if (it.fb && S.img) {
          /* VP9 알파 미지원/실패 → 폴백 애니메이션 WebP 로 계속 */
          S.fbUsed++; S.kind = 'img';
          try { vid.pause(); } catch (e0) {}
          try { vid.classList.remove('is-on'); } catch (e1) {}
          S.img.setAttribute('src', it.fb); S.img.classList.add('is-on', 'is-plain');
          schedule(it.dur || 3600);
        } else {
          setTimeout(function () { if (S.built) next('vid-error'); }, 30);
        }
      });
      b.appendChild(vid);
      S.vid = vid;
    }
    if (S.img !== img) S.img = img;
    if (S.vid !== vid) S.vid = vid;
    return true;
  }

  function clearTimer() { if (S.timer) { clearTimeout(S.timer); S.timer = 0; } }
  function schedule(ms) {
    clearTimer();
    S.timer = setTimeout(function () { if (S.built) next('auto'); }, Math.max(600, ms || 3000));
  }

  function show(i, why) {
    if (!ensureLayers()) return '';
    var b = badge();
    if (i == null || i < 0) i = 0;
    i = ((i % ITEMS.length) + ITEMS.length) % ITEMS.length;
    var it = ITEMS[i];
    var prev = S.cur;
    S.ix = i; S.cur = it.id; S.kind = it.kind; S.switches++;
    S.last = { id: it.id, i: i, why: why || 'show', at: now() };
    try {
      b.setAttribute('data-rk905-item', it.id);
      b.setAttribute('data-rk905-ix', String(i));
      b.classList.add('rk905-on');
    } catch (e0) {}
    var img = S.img, vid = S.vid;
    try { img.classList.remove('is-on', 'is-plain', 'is-scene'); } catch (e1) {}
    try { vid.classList.remove('is-on'); } catch (e2) {}
    if (it.kind === 'video') {
      try { vid.pause(); } catch (e3) {}
      vid.src = it.src;
      try { vid.load(); } catch (e4) {}
      try { vid.classList.add('is-on'); } catch (e5) {}
      try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e6) {}
      S.plays++;
      schedule(it.dur + 900);   /* ended 가 1순위 · 안 오면 +0.9초 폴백 */
    } else {
      try { vid.pause(); } catch (e7) {}
      img.setAttribute('src', it.src);
      img.classList.add('is-on');
      if (it.kind === 'scene') img.classList.add('is-scene');
      schedule(it.dur);
    }
    if (prev !== it.id && why !== 'init') S.auto++;
    return it.id;
  }

  function next(why) {
    if (!S.built) return '';
    return show(S.ix + 1, why || 'next');
  }

  function onBadgeClick(e) {
    try {
      e.preventDefault(); e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    } catch (e0) {}
    S.taps++;
    next('tap');
  }

  function bindBadge() {
    var b = badge(); if (!b) return false;
    if (!b.__rk905tap) {
      b.__rk905tap = 1;
      b.addEventListener('click', onBadgeClick, true);
    }
    return true;
  }

  function init() {
    var okT = ensureWithText();
    var okL = ensureLayers();
    var okB = bindBadge();
    if (okT && okL && !S.built) {
      S.built = true;
      show(0, 'init');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  try { setTimeout(init, 300); } catch (e0) {}
  try { setTimeout(init, 1200); } catch (e1) {}
  try { setInterval(function () { if (!S.built || !badge() || !id('rk103Badge').querySelector('.rk905-as-img')) init(); }, 1500); } catch (e2) {}

  window.__rk905AllStar = {
    ver: VER,
    WITH_TXT: WITH_TXT,
    items: function () { return ITEMS.map(function (x) { return { id: x.id, label: x.label, kind: x.kind, src: x.src, dur: x.dur }; }); },
    next: function (why) { return next(why || 'api'); },
    show: function (i) { return show(i, 'api'); },
    stop: function () { clearTimer(); S.built = false; },
    state: function () {
      var b = badge(), img = S.img, vid = S.vid;
      var it = ITEMS[S.ix] || null;
      var wr = null, wcs = null;
      if (b && b.parentNode) { /* noop */ }
      var w = id('rk103Talk') ? id('rk103Talk').querySelector('.rk905-with') : null;
      if (w) {
        var r = w.getBoundingClientRect(); wr = { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
        var cs = getComputedStyle(w);
        wcs = { fs: parseFloat(cs.fontSize), fw: +cs.fontWeight, color: cs.color, display: cs.display, txt: w.textContent };
      }
      var sub = id('rk103Talk') ? id('rk103Talk').querySelector('.rk103-talk-sub') : null;
      var subR = sub ? sub.getBoundingClientRect() : null;
      return {
        ver: VER, built: S.built, ix: S.ix, id: S.cur, kind: S.kind, label: it ? it.label : '', src: it ? it.src : '',
        auto: S.auto, taps: S.taps, switches: S.switches, plays: S.plays, errs: S.errs, fbUsed: S.fbUsed,
        last: S.last, lastErr: S.lastErr, total: ITEMS.length,
        withText: !!w, withTextStr: w ? w.textContent : '', withRect: wr, withCss: wcs,
        subRect: subR ? { x: +subR.x.toFixed(1), y: +subR.y.toFixed(1), w: +subR.width.toFixed(1), h: +subR.height.toFixed(1) } : null,
        img: img ? { src: String(img.getAttribute('src') || ''), on: img.classList.contains('is-on'), scene: img.classList.contains('is-scene'),
                     complete: img.complete, nw: img.naturalWidth, nh: img.naturalHeight, op: getComputedStyle(img).opacity,
                     rect: (function () { var r = img.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; })() } : null,
        vid: vid ? { src: String(vid.getAttribute('src') || ''), on: vid.classList.contains('is-on'), ready: vid.readyState, paused: vid.paused,
                     t: Math.round((vid.currentTime || 0) * 100) / 100, dur: isFinite(vid.duration) ? Math.round(vid.duration * 100) / 100 : 0,
                     w: vid.videoWidth, h: vid.videoHeight, op: getComputedStyle(vid).opacity,
                     rect: (function () { var r = vid.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; })() } : null,
        badgeOn: !!(b && b.classList.contains('rk905-on')),
        itemAttr: b ? (b.getAttribute('data-rk905-item') || '') : '',
        badgeRect: b ? (function () { var r = b.getBoundingClientRect(); return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; })() : null
      };
    }
  };
})();
