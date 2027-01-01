/* ══════════════════════════════════════════════════════════════════════════════
   rk-v839.js — v839 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정 · HEAD 192138c 유지)
     ① 음성방 «↓ 더 보기» 알약 겹침 0 — 말풍선 하단 전용 패딩 줄(스크롤 영역을 27px 줄여 알약 자리 확보)
     ② 유튜브공식채널 1 / 2 / 3분할 원터치 순환(talk-mode.js) + 6규격 화면자동맞춤
        · 세로폰: 위·아래 3단 스택(16:9) · 가로/PC/TV: 좌·우 3열 · 폴드 세로(674×841): 상1 + 하2
        · [더보기] 목록 1행 가로 스와이프(스크롤 스냅 · 제목 2줄 · 채널명 안 잘림) · 하단 빈 여백 0
     ③ 노래방(가사 무대) 구형 레키 완전 삭제 → 투명 레키 v2(idle / happy / speaking · PNG 폴백)
     ④ 음성방 상단 일몰·물때(맑은 투명) · 경고(연한 투명 빨강) — 화면 맨 위로
     ⑤ 경로·지도 상단 한 줄 슬림 맑은 투명 + 미니 [일반|위성] + 투명 레키 핀(흰 원 제거)
     ⑥ 문서 [저장하기]/[공유하기] → 공식 서류/표만 고화질 PNG(900×1273) 저장·공유
     ⑦ 만능 카메라 [문서] → 화면 유지 · 초점 → 레이저 스캔(위→아래) → 자동 촬영 먼저
        · 다중 스캔(1/30 · 2/30 …) → 개별 PNG / 묶음 PDF(브라우저 내 캔버스 · 외부 전송 0)
   검증용 API: window.__rk839.state() · ytState() · karaState() · routeState() · docState()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk839) return;
  var V = '839';
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 음성방 «↓ 더 보기» 알약 겹침 0 — 하단 전용 패딩 줄
     ══════════════════════════════════════════════════════════════════════════ */
  var VM = { runs: 0, gap: null, fixed: 0, reserve: 19 };   /* padding-bottom 13→32(+19) 와 짝 — 총 높이는 그대로 */
  function vmFix() {
    var sub = id('rk816sSub'), sc = id('rk816yScroll'), dn = id('rk816yDown');
    if (!sub || !sc) return;
    var more = sub.classList.contains('rk816y-more');
    var cur = sc.style.maxHeight || '';
    /* rk-v816y.layout() 가 새로 넣은 기준값(base)을 추적 */
    if (cur && cur !== sc.__rk839Applied) { sc.__rk839Base = parseFloat(cur) || 0; }
    var base = sc.__rk839Base || parseFloat(cur) || 0;
    if (more) {
      if (base > 46) {
        var want = Math.round(base - VM.reserve);
        var ws = want + 'px';
        if (sc.style.maxHeight !== ws) { sc.style.maxHeight = ws; sc.__rk839Applied = ws; VM.fixed++; }
      }
      if (dn) {
        var dr = dn.getBoundingClientRect(), sr = sc.getBoundingClientRect();
        var gap = Math.round(dr.top - sr.bottom);
        VM.gap = gap;
        /* 실측 겹침이 남으면 그만큼 더 줄인다 */
        if (gap < 2 && sr.height > 34) {
          var nw = Math.max(30, Math.round(sr.height - (2 - gap) - 1));
          sc.style.maxHeight = nw + 'px'; sc.__rk839Applied = nw + 'px'; VM.fixed++;
        }
      }
    } else {
      VM.gap = null;
      if (sc.__rk839Applied) {
        if (base > 0) sc.style.maxHeight = Math.round(base) + 'px';
        sc.__rk839Applied = '';
      }
    }
    VM.runs++;
    try { window.__rk839More = { more: more, gap: VM.gap, runs: VM.runs, fixed: VM.fixed }; } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 유튜브 1/2/3분할 화면자동맞춤 (레이아웃: col · row · t1b2 · one)
     ══════════════════════════════════════════════════════════════════════════ */
  var YT = { runs: 0, raf: 0, last: null };
  function ytN(wrap) { return Math.max(1, Math.min(3, Number(wrap.getAttribute('data-splitn')) || 1)); }
  function ytLay(W, H, n) {
    if (n <= 1) return 'one';
    var wide = (W >= 600 && W / Math.max(1, H) >= 1.05);
    if (n === 2) return wide ? 'row' : 'col';
    if (wide) return 'row';
    if (W >= 560) return 't1b2';
    return 'col';
  }
  function ytFit() {
    var root = id('talkRoot'), wrap = id('ytPlayerWrap');
    if (!root || !wrap) return;
    if (root.getAttribute('data-view') !== 'youtube') return;
    var view = wrap.closest ? wrap.closest('.tr-view-youtube') : null;
    if (!view) return;
    if (wrap.hidden) return;
    var vr = view.getBoundingClientRect();
    if (vr.width < 60 || vr.height < 60) return;
    var n = ytN(wrap);
    var head = view.querySelector('.tr-view-head');
    var hh = head ? Math.round(head.getBoundingClientRect().height) : 0;
    var list = id('ytList');
    var lh = (list && !list.hidden && list.children.length) ? Math.round(list.getBoundingClientRect().height) : 0;
    var W = Math.max(80, Math.round(vr.width - 20));
    var H = Math.max(90, Math.round(vr.height - hh - lh - 2));
    wrap.style.setProperty('--rk839-h', H + 'px');
    wrap.style.setProperty('flex', '0 0 auto');
    wrap.style.setProperty('width', 'calc(100% - 20px)');
    wrap.style.setProperty('height', H + 'px');
    wrap.style.setProperty('aspect-ratio', 'auto');
    wrap.style.setProperty('max-height', 'none');
    wrap.style.setProperty('min-height', '0');
    wrap.style.setProperty('margin', '0 10px 0');
    var lay = ytLay(W, H, n);
    wrap.setAttribute('data-rk839-lay', lay);
    var gap = 4, pos = [], i;
    if (n === 1) {
      var ph = Math.min(H, W * 9 / 16), pw = ph * 16 / 9;
      if (pw > W) { pw = W; ph = pw * 9 / 16; }
      pos = [{ x: (W - pw) / 2, y: (H - ph) / 2, w: pw, h: ph }];
    } else if (lay === 'col') {
      var maxPH = (H - gap * (n - 1)) / n;
      var pw2 = Math.min(W, maxPH * 16 / 9), ph2 = pw2 * 9 / 16;
      var tot = n * ph2 + (n - 1) * gap, y0 = (H - tot) / 2;
      for (i = 0; i < n; i++) pos.push({ x: (W - pw2) / 2, y: y0 + i * (ph2 + gap), w: pw2, h: ph2 });
    } else if (lay === 'row') {
      var maxPW = (W - gap * (n - 1)) / n;
      var ph3 = Math.min(H, maxPW * 9 / 16), pw3 = ph3 * 16 / 9;
      var totW = n * pw3 + (n - 1) * gap, x0 = (W - totW) / 2, y3 = (H - ph3) / 2;
      for (i = 0; i < n; i++) pos.push({ x: x0 + i * (pw3 + gap), y: y3, w: pw3, h: ph3 });
    } else { /* t1b2 — 상 1 + 하 2 */
      var maxPWb = (W - gap) / 2, maxPHb = (H - gap) / 2;
      var ph4 = Math.min(maxPHb, maxPWb * 9 / 16), pw4 = ph4 * 16 / 9;
      var totH = 2 * ph4 + gap, y4 = (H - totH) / 2, bx = (W - (2 * pw4 + gap)) / 2;
      pos.push({ x: (W - pw4) / 2, y: y4, w: pw4, h: ph4 });
      pos.push({ x: bx, y: y4 + ph4 + gap, w: pw4, h: ph4 });
      pos.push({ x: bx + pw4 + gap, y: y4 + ph4 + gap, w: pw4, h: ph4 });
    }
    var frames = [id('ytFrame'), id('ytFrame2'), id('ytFrame3')];
    var chips = [id('ytSnd1'), id('ytSnd2'), id('ytSnd3')];
    for (var k = 0; k < 3; k++) {
      var fr = frames[k], p = pos[k];
      if (fr) {
        if (p) {
          fr.style.setProperty('position', 'absolute');
          fr.style.setProperty('left', p.x.toFixed(1) + 'px');
          fr.style.setProperty('top', p.y.toFixed(1) + 'px');
          fr.style.setProperty('width', p.w.toFixed(1) + 'px');
          fr.style.setProperty('height', p.h.toFixed(1) + 'px');
          fr.style.setProperty('right', 'auto');
          fr.style.setProperty('bottom', 'auto');
          fr.style.setProperty('flex', '0 0 auto');
          fr.style.setProperty('border-radius', '10px');
          fr.setAttribute('data-rk839-pane', String(k + 1));
        } else {
          ['position', 'left', 'top', 'width', 'height', 'right', 'bottom', 'flex', 'border-radius'].forEach(function (pr) { fr.style.removeProperty(pr); fr.removeAttribute('data-rk839-pane'); });
        }
      }
      var ch = chips[k];
      if (ch) {
        if (p && n >= 2) {
          var cs = 30;
          ch.style.setProperty('left', (p.x + p.w - cs - 6).toFixed(1) + 'px');
          ch.style.setProperty('top', (p.y + p.h - cs - 6).toFixed(1) + 'px');
          ch.style.setProperty('right', 'auto');
          ch.style.setProperty('bottom', 'auto');
        } else {
          ['left', 'top', 'right', 'bottom'].forEach(function (pr) { ch.style.removeProperty(pr); });
        }
      }
    }
    wrap.style.setProperty('--rk839-pw', pos[0].w.toFixed(1) + 'px');
    wrap.style.setProperty('--rk839-ph', pos[0].h.toFixed(1) + 'px');
    /* 자동맞춤 요약(검증용) */
    var lr = list ? list.getBoundingClientRect() : null, wr = wrap.getBoundingClientRect();
    YT.last = {
      n: n, lay: lay, W: W, H: H, hh: hh, lh: lh,
      panes: pos.map(function (p) { return { x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), h: Math.round(p.h) }; }),
      wrapH: Math.round(wr.height), listBottom: lr ? Math.round(lr.bottom) : null, viewBottom: Math.round(vr.bottom),
      at: now()
    };
    YT.runs++;
  }
  function ytSchedule() {
    try {
      if (YT.raf) return;
      YT.raf = requestAnimationFrame(function () { YT.raf = 0; try { ytFit(); } catch (e) {} });
    } catch (e0) { try { ytFit(); } catch (e1) {} }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 노래방 — 구형 레키 완전 삭제 → 투명 레키 v2 (idle / happy / speaking · PNG 폴백)
     ══════════════════════════════════════════════════════════════════════════ */
  var KR = { cur: '', built: 0, removed: 0, swapped: 0, fails: {} };
  var KSRC = { idle: 'assets/rekki-mascot/01_wave_greet.webm', happy: 'assets/rekki-mascot/04_cheer_beacon.webm', speaking: 'assets/rekki-mascot/04_cheer_beacon.webm' };
  var KFB = 'assets/rekki-mascot/rekki_hair_official.webp';
  function ensureKaraLayer() {
    var rkyo = id('rkyo'); if (!rkyo) return null;
    var stage = id('rk816kStage'); if (!stage) return null;
    var old = stage.querySelector('.rk816k-rekki');
    if (old && old.parentNode) {
      try { old.parentNode.removeChild(old); KR.removed++; } catch (e0) {}
    }
    var lay = id('rk839KaraRekki');
    if (!lay || lay.parentNode !== stage) {
      if (lay && lay.parentNode) lay.parentNode.removeChild(lay);
      lay = document.createElement('div');
      lay.id = 'rk839KaraRekki'; lay.className = 'rk839-kara-rk'; lay.setAttribute('aria-hidden', 'true');
      lay.innerHTML = '<video class="rk839-kv" id="rk839Kv_idle" data-st="idle" muted playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<video class="rk839-kv" id="rk839Kv_happy" data-st="happy" muted playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<video class="rk839-kv" id="rk839Kv_speaking" data-st="speaking" muted playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<img id="rk839KaraImg" class="rk839-kimg" alt="" draggable="false" decoding="async">';
      stage.appendChild(lay);
      ['idle', 'happy', 'speaking'].forEach(function (st) {
        var v = id('rk839Kv_' + st);
        if (v) v.addEventListener('error', function () { KR.fails[st] = 1; });
      });
      KR.built++;
    }
    return lay;
  }
  function karaSetState(st) {
    var lay = id('rk839KaraRekki'); if (!lay) return;
    st = (st === 'happy' || st === 'speaking') ? st : 'idle';
    KR.cur = st;
    ['idle', 'happy', 'speaking'].forEach(function (k) {
      var v = id('rk839Kv_' + k); if (!v) return;
      if (k === st) {
        if (v.getAttribute('data-loaded') !== '1') { v.setAttribute('data-loaded', '1'); v.preload = 'auto'; v.src = KSRC[k]; try { v.load(); } catch (e0) {} }
        try { var pr = v.play(); if (pr && pr['catch']) pr['catch'](function () {}); } catch (e1) {}
        v.classList.add('is-on');
      } else { v.classList.remove('is-on'); try { v.pause(); } catch (e2) {} }
    });
    lay.setAttribute('data-st', st);
    try { window.__rk839Kara = { st: st, built: KR.built, removed: KR.removed, swapped: KR.swapped, fails: Object.keys(KR.fails), at: now() }; } catch (e3) {}
  }
  function karaTick() {
    var rkyo = id('rkyo'); if (!rkyo || rkyo.hidden) return;
    /* 구형 레키 로고(상단 20px 아이콘 · 점수판) 교체 */
    qa('#rkyo img[src*="rekki-home-logo"]').forEach(function (im) { im.src = KFB; im.setAttribute('data-rk839-swap', '1'); KR.swapped++; });
    if (!rkyo.classList.contains('rkk-on')) return;
    var stage = id('rk816kStage'); if (!stage) return;
    if (!id('rk839KaraRekki') || stage.querySelector('.rk816k-rekki')) ensureKaraLayer();
    var ks = null; try { ks = window.rkKaraokeState ? window.rkKaraokeState() : null; } catch (e0) {}
    var ls = null; try { ls = window.rkLyr796 && window.rkLyr796.state ? window.rkLyr796.state() : null; } catch (e1) {}
    var st = 'idle';
    var realNow = !!(ks && ks.now && !/검색하거나/.test(ks.now));
    if (ks && ks.scoreShown) st = 'happy';
    else if (ls && ls.playing) st = 'speaking';
    else if (realNow) st = 'speaking';
    if (st !== KR.cur) karaSetState(st);
    var lay = id('rk839KaraRekki');
    if (lay) {
      var v = id('rk839Kv_' + (KR.cur || 'idle'));
      var bad = !!KR.fails[KR.cur || 'idle'] || (v && v.error);
      if (lay.classList.contains('rk839-kfb') !== !!bad) lay.classList.toggle('rk839-kfb', !!bad);
      if (bad) { var im = id('rk839KaraImg'); if (im && im.getAttribute('src') !== KFB) im.src = KFB; }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 음성방 상단 — 경고 표시 중에는 일반 정보 숨김(겹침 0 · 경고 우선)
     ══════════════════════════════════════════════════════════════════════════ */
  var VR = { warn: false, infoTop: null, alertTop: null };
  function voiceTopTick() {
    var room = id('rk816lRoom');
    if (!room || !room.classList.contains('is-on')) { VR.warn = false; return; }
    var al = id('rk831Alert');
    var warn = !!(al && !al.hidden);
    if (room.classList.contains('rk839-warn') !== warn) room.classList.toggle('rk839-warn', warn);
    VR.warn = warn;
    var inf = id('rk831Info');
    if (inf && !inf.hidden) VR.infoTop = Math.round(inf.getBoundingClientRect().top);
    if (warn && al) VR.alertTop = Math.round(al.getBoundingClientRect().top);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 경로·지도 — 상단 한 줄 슬림 · 투명 레키 핀 통일
     ══════════════════════════════════════════════════════════════════════════ */
  var PIN_IMG = 'assets/rk-v909-pin.svg?v=910';   /* v909 (#234580 «모든지도 레키삭제») — 레키 핀 제거 → 깨끗한 기본 지도 핀 */
  var RT = { marked: 0, pins: 0, hasRoute: false, views: 0 };
  function routeTick() {
    var views = qa('.tr-view-route');
    RT.views = views.length;
    for (var i = 0; i < views.length; i++) {
      var v = views[i];
      if (!v.offsetParent && v.getClientRects().length === 0) continue;
      if (!v.classList.contains('rk839-route')) { v.classList.add('rk839-route'); RT.marked++; }
      var sum = v.querySelector('#routeSum');
      var hasRoute = !!(sum && !sum.hidden && sum.querySelector('.rs-chip'));
      if (v.classList.contains('rk839-noroute') !== !hasRoute) v.classList.toggle('rk839-noroute', !hasRoute);
      RT.hasRoute = hasRoute;
      var demo = v.querySelector('#routeDemo'); if (demo) demo.setAttribute('aria-hidden', 'true');
      /* 핀 이미지 → 투명 레키(흰 원 제거) */
      qa('.tr-map-pin img', v).forEach(function (im) {
        if (im.getAttribute('src') !== PIN_IMG) { im.src = PIN_IMG; RT.pins++; }
        im.setAttribute('data-rk839-pin', '1');
        var pn = im.parentNode;
        if (pn && pn.classList && !pn.classList.contains('rk839-pin')) pn.classList.add('rk839-pin');
      });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤-b 전체화면(경로·지도) 위 질문 채팅(rk816f-ask) «하단 견적 바» — 맑은 투명 · 잘림 없는 2줄 요약
     ══════════════════════════════════════════════════════════════════════════ */
  var AQ = { marked: 0, last: null, askOn: false };
  function parseQuoteLines(tx) {
    var m1 = tx.match(/견인·구난 비용\s*:\s*([0-9,]+\s*원)/); if (!m1) return null;
    var ms = tx.match(/([1-5]구간)\s*:\s*([0-9,]+\s*원)/);
    var mk = tx.match(/거리\s*:\s*([0-9.]+\s*km)/);
    var mb = tx.match(/하체작업\s*:\s*(유|무)\s*(?:\(([0-9,]+\s*원)\))?/);
    var mh = tx.match(/할증\s*:\s*([^\n]+)/);
    var hasBody = !!(mb && mb[1] === '유');
    return {
      total: m1[1].replace(/\s+/g, ''), seg: ms ? ms[1] : '', segAmt: ms ? ms[2].replace(/\s+/g, '') : '',
      km: mk ? mk[1].replace(/\s+/g, '') : '', hasBody: hasBody, body: hasBody && mb[2] ? mb[2].replace(/\s+/g, '') : '',
      sur: mh ? mh[1].trim() : ''
    };
  }
  function askSummaryBuild(r) {
    var l1 = '견인·구난 비용 <b>' + r.total + '</b> (부가세 포함)';
    var p2 = [];
    if (r.seg) p2.push(r.seg + ' ' + r.segAmt);
    if (r.km) p2.push(r.km);
    if (r.hasBody && r.body) p2.push('하체 ' + r.body.replace(/원$/, '') + '원');
    if (r.sur) p2.push('할증 ' + r.sur);
    var l2 = p2.join(' · ');
    return '<span class="rk839-qs-l">' + l1 + '</span><span class="rk839-qs-l">' + l2 + '</span>';
  }
  function askQuoteTick() {
    var root = id('talkRoot'); if (!root) return;
    /* 전체화면 위 질문 채팅 진입/종료: 접힘(썸네일) ↔ 100% 로 화면이 펴지므로 지도(Leaflet) 크기 재계산 */
    var ra = root.classList.contains('rk816f-ask');
    if (ra !== AQ.askOn) {
      AQ.askOn = ra;
      try { window.dispatchEvent(new Event('resize')); setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (eR) {} }, 380); } catch (eR0) {}
      /* 경로 지도는 자체 타일 렌더러 → 펴진 크기로 다시 그림 */
      try {
        setTimeout(function () {
          try {
            var t = T(); var h = t && t.routeHist ? t.routeHist() : [];
            if (h && h.length) t.routeHistActivate(h[h.length - 1]);
          } catch (eR2) {}
        }, 420);
      } catch (eR3) {}
    }
    if (!ra) return;
    var bubs = qa('#bubbles .tr-msg.ai .tr-bub');
    for (var i = bubs.length - 1; i >= 0; i--) {
      var b = bubs[i], tx = String(b.textContent || '');
      if (!/견인·구난 비용\s*:/.test(tx)) continue;
      if (b.getAttribute('data-rk839-qsum') === '1') { AQ.last = AQ.last || { ok: true }; return; }
      var r = parseQuoteLines(tx); if (!r) return;
      try {
        b.innerHTML = askSummaryBuild(r);
        b.setAttribute('data-rk839-qsum', '1');
        b.setAttribute('data-rk839-qsum-txt', b.textContent);
      } catch (e0) { return; }
      AQ.marked++;
      var br = b.getBoundingClientRect(), lh = parseFloat(getComputedStyle(b).lineHeight) || 18;
      var ls = qa('.rk839-qs-l', b);
      AQ.last = { total: r.total, seg: r.seg, segAmt: r.segAmt, km: r.km, body: r.body, sur: r.sur, txt: b.textContent, lines: ls.map(function (x) { return Math.round(x.getBoundingClientRect().height / lh * 10) / 10; }), bubble: { w: Math.round(br.width), h: Math.round(br.height) }, lh: Math.round(lh), at: now() };
      try { window.__rk839QSum = AQ.last; } catch (e1) {}
      return;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑥ 문서 [저장하기] / [공유하기] → 공식 서류/표만 고화질 PNG (900×1273 canvas)
     ══════════════════════════════════════════════════════════════════════════ */
  var DOCS = { saves: 0, shares: 0, last: null, busy: false };
  function docKindNow() {
    var t = T();
    try { if (t && t.dsState) return (Number(t.dsState.page) === 0) ? 'consent' : 'invoice'; } catch (e) {}
    return 'invoice';
  }
  function docToast(msg) {
    try { if (window.__rk819 && typeof window.setToast === 'function') window.setToast(msg); } catch (e) {}
    try { var el = id('rk819Toast'); if (el && el.textContent !== msg) { el.textContent = msg; el.classList.add('is-on'); setTimeout(function () { try { el.classList.remove('is-on'); } catch (e0) {} }, 2600); } } catch (e1) {}
  }
  function blobDownload(url, name) {
    try {
      var a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e) {} }, 700);
      return true;
    } catch (e) { return false; }
  }
  function docRender(kind) {
    var t = T(); if (!t || typeof t.dsRenderCanvases !== 'function') return Promise.resolve(null);
    return t.dsRenderCanvases(kind).then(function (pages) { return pages || null; }, function () { return null; });
  }
  function docSavePng(kind) {
    kind = kind || docKindNow();
    if (DOCS.busy) return Promise.resolve(null);
    DOCS.busy = true;
    return docRender(kind).then(function (pages) {
      DOCS.busy = false;
      if (!pages || !pages.length) { docToast('문서를 저장하지 못했어요 — 잠시 뒤 다시 눌러 주세요'); return null; }
      var first = pages[0];
      blobDownload(first.url, first.name);
      DOCS.last = { act: 'save', kind: kind, name: first.name, w: first.canvas.width, h: first.canvas.height, bytes: Math.round(first.url.length * 0.75), pages: pages.length, at: now() };
      DOCS.saves++;
      try { window.__rk839DocSave = DOCS.last; window.__talkDSLast = { kind: kind, fmt: 'png', name: first.name, len: first.url.length, w: first.canvas.width, h: first.canvas.height, pages: pages.length, clean: true }; } catch (e0) {}
      docToast('공식 서류만 고화질 PNG로 저장했어요 — ' + first.name);
      return DOCS.last;
    });
  }
  function docSharePng(kind) {
    kind = kind || docKindNow();
    if (DOCS.busy) return Promise.resolve(null);
    DOCS.busy = true;
    return docRender(kind).then(function (pages) {
      DOCS.busy = false;
      if (!pages || !pages.length) { docToast('문서를 공유하지 못했어요 — 잠시 뒤 다시 눌러 주세요'); return null; }
      var first = pages[0];
      var title = kind === 'consent' ? '구난동의서' : '표준요금 계산서';
      var done = function (how) {
        DOCS.last = { act: 'share', via: how, kind: kind, name: first.name, w: first.canvas.width, h: first.canvas.height, pages: pages.length, at: now() };
        DOCS.shares++;
        try { window.__rk839DocShare = DOCS.last; window.__talkDSLast = { kind: kind, fmt: 'share', name: first.name, pages: pages.length, clean: true }; } catch (e0) {}
        return DOCS.last;
      };
      return fetch(first.url).then(function (r) { return r.blob(); }).then(function (blob) {
        var file = null; try { file = new File([blob], first.name, { type: 'image/png' }); } catch (e1) {}
        if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          return navigator.share({ files: [file], title: title, text: title }).then(function () { return done('native'); }, function () { blobDownload(first.url, first.name); return done('download'); });
        }
        blobDownload(first.url, first.name);
        docToast('이 기기는 파일 공유를 지원하지 않아 PNG로 저장했어요 — ' + first.name);
        return done('download');
      }, function () { blobDownload(first.url, first.name); return done('download'); });
    });
  }
  function docClick(e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var sv = t.closest('#rk819SaveBtn'), sh = t.closest('#rk819ShareBtn');
    if (!sv && !sh) return;
    e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    /* 견적조회 기록도 계속 저장(조용히) */
    try { if (window.__rk819 && window.__rk819.saveRecord) window.__rk819.saveRecord(false); } catch (e0) {}
    if (sv) docSavePng(docKindNow()); else docSharePng(docKindNow());
    try { window.__rk839DocAct = { act: sv ? 'save' : 'share', at: now() }; } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑦ 만능 카메라 [문서] — 화면 유지 · 초점 → 레이저 스캔 → 자동 촬영 먼저 + 다중 스캔 PNG/PDF
     ══════════════════════════════════════════════════════════════════════════ */
  var DM = { on: false, phase: 'idle', cycle: 0, shotN: 0, hold: false, tmFocus: 0, tmScan: 0, tmShot: 0, tmNext: 0, lastShot: '', logs: [] };
  var DT = { focus: 420, scan: 900, flash: 130, next: 1100 };
  function camToast(m) { try { if (window.__talkCam && window.__talkCam.toast) return window.__talkCam.toast(m); } catch (e) {} try { var el = id('ctCamToast'); if (el) { el.textContent = m; el.classList.add('show'); setTimeout(function () { try { el.classList.remove('show'); } catch (e2) {} }, 2200); } } catch (e1) {} }
  function docLog(k, v) { try { DM.logs.push({ k: k, v: v, at: now() }); if (DM.logs.length > 30) DM.logs.shift(); window['__rk839Doc' + k] = v; } catch (e) {} }

  function ensureDocDom() {
    var frame = id('ctCamFrame'), cam = id('ctCam'); if (!frame || !cam) return false;
    if (!id('rk839DocFx')) {
      var fx = document.createElement('div');
      fx.id = 'rk839DocFx'; fx.className = 'rk839-docfx'; fx.setAttribute('aria-hidden', 'true');
      fx.innerHTML = '<i class="rk839-dcorner tl"></i><i class="rk839-dcorner tr"></i><i class="rk839-dcorner bl"></i><i class="rk839-dcorner br"></i>'
        + '<div class="rk839-dfocus" id="rk839DocFocus"><i></i><span>초점</span></div>'
        + '<div class="rk839-dlaser" id="rk839DocLaser"></div>'
        + '<div class="rk839-dtx" id="rk839DocTx">문서 모드</div>';
      frame.appendChild(fx);
    }
    if (!id('rk839DocBar')) {
      var bar = document.createElement('div');
      bar.id = 'rk839DocBar'; bar.className = 'rk839-docbar'; bar.hidden = true;
      bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '문서 스캔 저장 — 개별 PNG · 묶음 PDF · 결과 보기');
      bar.innerHTML = '<span class="rk839-dcnt" id="rk839DocCnt">📄 0 / 30</span>'
        + '<button type="button" class="rk839-dbtn" data-rk839-docbtn="png" aria-label="촬영한 문서를 개별 PNG 파일로 저장">🖼 PNG 저장</button>'
        + '<button type="button" class="rk839-dbtn is-main" data-rk839-docbtn="pdf" aria-label="촬영한 문서 여러 장을 하나의 PDF로 저장·공유">📑 PDF 저장·공유</button>'
        + '<button type="button" class="rk839-dbtn" data-rk839-docbtn="result" aria-label="자동인식 카메라 결과 화면으로 — 촬영한 문서가 채워진 채로 열려요">✅ 결과 보기</button>';
      frame.appendChild(bar);   /* 비디오(frame 자식) 위 같은 쌓임 문맥에 올려 터치가 닿게 */
    }
    return true;
  }
  function docBarUpdate() {
    var cam = window.__talkCam;
    var n = cam && cam.getShotCount ? cam.getShotCount() : 0;
    DM.shotN = n;
    var bar = id('rk839DocBar'), cnt = id('rk839DocCnt');
    if (bar) bar.hidden = !DM.on;
    if (cnt) cnt.textContent = '📄 ' + n + ' / 30';
    var pb = q('#rk839DocBar [data-rk839-docbtn="result"]');
    if (pb) pb.disabled = n < 1;
  }
  function docSetPhase(ph) {
    DM.phase = ph;
    var cam = id('ctCam'); if (cam) cam.setAttribute('data-rk839-phase', ph);
    var fx = id('rk839DocFx'), tx = id('rk839DocTx');
    if (fx) fx.setAttribute('data-phase', ph);
    if (tx) tx.textContent = ph === 'focus' ? '문서 모드 · 초점 맞추는 중…' : ph === 'scan' ? '레이저 스캔 중… (위 → 아래)' : ph === 'shot' ? '촬영!' : ph === 'done' ? '촬영 완료 · 다음 장 준비' : '문서 모드 · 준비됨';
    docLog('Phase', { phase: ph, cycle: DM.cycle, shotN: DM.shotN, at: now() });
  }
  function docClearTimers() { clearTimeout(DM.tmFocus); clearTimeout(DM.tmScan); clearTimeout(DM.tmShot); clearTimeout(DM.tmNext); }
  function docStartCycle() {
    if (!DM.on) return false;
    var cam = window.__talkCam;
    if (!cam || !cam.isOpen || !cam.isOpen()) return false;
    docClearTimers();
    if (cam.getShotCount() >= 30) { docSetPhase('done'); return false; }
    DM.cycle++;
    docSetPhase('focus');
    DM.tmFocus = setTimeout(function () {
      if (!DM.on) return;
      docSetPhase('scan');
      var l = id('rk839DocLaser');
      if (l) { l.classList.remove('run'); void l.offsetWidth; l.classList.add('run'); }
      docLog('ScanStart', { cycle: DM.cycle, at: now() });
      DM.tmScan = setTimeout(function () {
        if (!DM.on) return;
        docSetPhase('shot');
        DM.tmShot = setTimeout(function () {
          if (!DM.on) return;
          var before = cam.getShotCount();
          try { cam.doShoot(); } catch (e0) {}
          var after = cam.getShotCount();
          if (after > before) {
            DM.shotN = after;
            var ss = cam.getShots();
            DM.lastShot = (ss && ss[after - 1] && ss[after - 1].dataUrl) || '';
            docLog('AutoShot', { n: after, at: now() });
            try { window.__rk839DocShot = { n: after, at: now(), phase: 'auto', len: DM.lastShot.length }; } catch (e1) {}
            docSetPhase('done');
            docBarUpdate();
            DM.tmNext = setTimeout(function () {
              if (!DM.on) return;
              if (DM.hold) { docSetPhase('idle'); return; }
              docStartCycle();
            }, DT.next);
          } else {
            /* 카메라 화면 준비 지연 — 잠시 뒤 다시 */
            docLog('Retry', { at: now() });
            DM.tmNext = setTimeout(function () { if (DM.on && !DM.hold) docStartCycle(); }, 400);
          }
        }, DT.flash);
      }, DT.scan);
    }, DT.focus);
    return true;
  }
  function docCleanup() {
    DM.on = false; DM.hold = false;
    docClearTimers();
    var cam = id('ctCam'); if (cam) { cam.removeAttribute('data-rk839-doc'); cam.removeAttribute('data-rk839-phase'); }
    var bar = id('rk839DocBar'); if (bar) bar.hidden = true;
    var fx = id('rk839DocFx'); if (fx) fx.setAttribute('data-phase', 'off');
    qa('#rk817bCamTabs [data-rk817b-cam]').forEach(function (b) { var on = b.getAttribute('data-rk817b-cam') === 'photo'; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    DM.phase = 'idle';
  }
  function enterDocMode() {
    var cam = window.__talkCam;
    if (!cam || !cam.isOpen || !cam.isOpen()) { try { var t = T(); if (t && t.openTalkBundle) t.openTalkBundle('docscan', 'note'); } catch (e0) {} return false; }
    ensureDocDom();
    DM.on = true; DM.hold = false; DM.shotN = cam.getShotCount(); DM.cycle = 0;
    var c = id('ctCam'); if (c) c.setAttribute('data-rk839-doc', '1');
    qa('#rk817bCamTabs [data-rk817b-cam]').forEach(function (b) { var on = b.getAttribute('data-rk817b-cam') === 'doc'; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    try { if (cam.setPurpose) cam.setPurpose('렉카연대 24시 · 문서 스캔 카메라', '초점 → 레이저 스캔 → 자동 촬영 · 연속 1/30 · PNG / PDF'); } catch (e1) {}
    var fx = id('rk839DocFx'); if (fx) fx.setAttribute('data-phase', 'focus');
    docBarUpdate();
    docLog('Enter', { at: now() });
    docStartCycle();
    return true;
  }

  /* ── 캔버스 · PDF(순수 JS · 외부 전송 0) ─────────────────────────────── */
  function b64ToBytes(b64) { var bin = atob(b64); var a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; }
  function bytesJoin(arrs) { var n = 0, i; for (i = 0; i < arrs.length; i++) n += arrs[i].length; var out = new Uint8Array(n), o = 0; for (i = 0; i < arrs.length; i++) { out.set(arrs[i], o); o += arrs[i].length; } return out; }
  function enc(s) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s); var b = unescape(encodeURIComponent(s)), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function shotToJpeg(dataUrl, q) {
    return new Promise(function (res) {
      try {
        var im = new Image();
        im.onload = function () {
          try {
            var sc = Math.min(1, 1650 / Math.max(im.naturalWidth, im.naturalHeight));
            var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
            var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height);
            var u = cv.toDataURL('image/jpeg', q || 0.9);
            res({ dataUrl: u, bytes: b64ToBytes(u.slice(u.indexOf(',') + 1)), w: cv.width, h: cv.height });
          } catch (e0) { res(null); }
        };
        im.onerror = function () { res(null); };
        im.src = dataUrl;
      } catch (e) { res(null); }
    });
  }
  function shotToPng(dataUrl) {
    return new Promise(function (res) {
      try {
        var im = new Image();
        im.onload = function () {
          try {
            var cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
            cv.getContext('2d').drawImage(im, 0, 0);
            res({ dataUrl: cv.toDataURL('image/png'), w: cv.width, h: cv.height });
          } catch (e0) { res(null); }
        };
        im.onerror = function () { res(null); };
        im.src = dataUrl;
      } catch (e) { res(null); }
    });
  }
  function buildPdfBytes(jpegs) {
    var W = 595.28, H = 841.89, M = 18;
    var n = jpegs.length;
    var objs = [];   /* index -> Uint8Array[] pieces */
    var kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    var parts = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
    var offs = 0, xref = [];
    function add(u8) { parts.push(u8); offs += u8.length; }
    function addStr(s) { add(enc(s)); }
    function beginObj(num) { xref[num] = offs; addStr(num + ' 0 obj\n'); }
    function endObj() { addStr('endobj\n'); }
    /* 1 catalog, 2 pages */
    beginObj(1); addStr('<< /Type /Catalog /Pages 2 0 R >>\n'); endObj();
    beginObj(2); addStr('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>\n'); endObj();
    for (var k = 0; k < n; k++) {
      var jp = jpegs[k], num = 3 + k * 3;
      var sc = Math.min((W - 2 * M) / jp.w, (H - 2 * M) / jp.h);
      var dw = jp.w * sc, dh = jp.h * sc, px = (W - dw) / 2, py = H - M - dh;
      var content = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' + px.toFixed(2) + ' ' + py.toFixed(2) + ' cm /Im0 Do Q\n';
      beginObj(num); addStr('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + (num + 2) + ' 0 R >> >> /Contents ' + (num + 1) + ' 0 R >>\n'); endObj();
      beginObj(num + 1); addStr('<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream\n'); endObj();
      beginObj(num + 2);
      addStr('<< /Type /XObject /Subtype /Image /Width ' + jp.w + ' /Height ' + jp.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jp.bytes.length + ' >>\nstream\n');
      add(jp.bytes); addStr('\nendstream\n'); endObj();
    }
    var xoff = offs;
    var xr = 'xref\n0 ' + (3 + n * 3) + '\n0000000000 65535 f \n';
    for (var j = 1; j < 3 + n * 3; j++) { var o = xref[j] || 0; xr += ('0000000000' + o).slice(-10) + ' 00000 n \n'; }
    addStr(xr);
    addStr('trailer\n<< /Size ' + (3 + n * 3) + ' /Root 1 0 R >>\nstartxref\n' + xoff + '\n%%EOF\n');
    return bytesJoin(parts);
  }
  function docShots() { try { return (window.__talkCam && window.__talkCam.getShots()) || []; } catch (e) { return []; } }
  function docExportPng() {
    var shots = docShots(); if (!shots.length) { camToast('먼저 문서를 촬영해 주세요'); return Promise.resolve(null); }
    var names = [];
    var seq = Promise.resolve();
    var stamp = new Date(); var ymd = stamp.getFullYear() + ('0' + (stamp.getMonth() + 1)).slice(-2) + ('0' + stamp.getDate()).slice(-2);
    shots.forEach(function (s, i) {
      seq = seq.then(function () {
        return shotToPng(s.dataUrl).then(function (png) {
          if (!png) return;
          var nm = '렉카연대_문서_' + ymd + '_' + ('0' + (i + 1)).slice(-2) + '.png';
          blobDownload(png.dataUrl, nm); names.push({ name: nm, w: png.w, h: png.h }); shots[i].__png = nm;
        });
      });
    });
    return seq.then(function () {
      DOCS.last = { act: 'cam-png', n: names.length, names: names, at: now() };
      try { window.__rk839Png = DOCS.last; } catch (e0) {}
      camToast('문서 ' + names.length + '장을 개별 PNG로 저장했어요');
      return DOCS.last;
    });
  }
  function docExportPdf() {
    var shots = docShots(); if (!shots.length) { camToast('먼저 문서를 촬영해 주세요'); return Promise.resolve(null); }
    var stamp = new Date(); var ymd = stamp.getFullYear() + ('0' + (stamp.getMonth() + 1)).slice(-2) + ('0' + stamp.getDate()).slice(-2);
    var name = '렉카연대_문서스캔_' + ymd + '_' + shots.length + '장.pdf';
    return Promise.all(shots.map(function (s) { return shotToJpeg(s.dataUrl, 0.9); })).then(function (arr) {
      var jp = arr.filter(function (x) { return !!x; });
      if (!jp.length) { camToast('PDF로 묶지 못했어요'); return null; }
      var bytes = buildPdfBytes(jp);
      var blob = new Blob([bytes], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var finish = function (via) {
        DOCS.last = { act: 'cam-pdf', n: jp.length, bytes: bytes.length, name: name, via: via, at: now() };
        try { window.__rk839Pdf = DOCS.last; window.__rk839PdfHead = String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, 0, 8)); } catch (e0) {}
        return DOCS.last;
      };
      try {
        var file = new File([blob], name, { type: 'application/pdf' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          return navigator.share({ files: [file], title: '렉카연대 문서 스캔', text: '문서 ' + jp.length + '장' }).then(function () { return finish('native'); }, function () { blobDownload(url, name); return finish('download'); });
        }
      } catch (e1) {}
      blobDownload(url, name);
      camToast('문서 ' + jp.length + '장을 PDF 1개로 저장했어요 — ' + name);
      return finish('download');
    });
  }
  function docFinishToResult() {
    var cam = window.__talkCam; if (!cam || !cam.isOpen || !cam.isOpen()) return false;
    var shots = cam.getShots(); if (!shots.length) { camToast('먼저 문서를 촬영해 주세요'); return false; }
    var last = shots[shots.length - 1].dataUrl;
    DM.hold = true; docClearTimers();
    DM.on = false;
    var camEl = id('ctCam'); if (camEl) camEl.removeAttribute('data-rk839-doc');
    var bar = id('rk839DocBar'); if (bar) bar.hidden = true;
    try { cam.close(); } catch (e0) {}
    try { var t = T(); if (t && t.openTalkBundle) t.openTalkBundle('docscan', 'note'); } catch (e1) {}
    var tries = 0;
    DM.tmNext = setTimeout(function poll() {
      tries++;
      var shell = id('rkd-scan');
      var opened = !!(shell && !shell.hidden) && typeof window.__rkDocScanFlatApplied === 'function';
      if (opened || tries > 90) {
        var ok = false;
        try { ok = opened ? !!window.__rkDocScanFlatApplied(last) : false; } catch (e2) {}
        DM.lastShot = '';
        DM.result = { opened: opened, filled: ok, n: shots.length, at: now() };
        try { window.__rk839DocResult = DM.result; } catch (e3) {}
        docLog('Result', DM.result);
        return;
      }
      DM.tmNext = setTimeout(poll, 150);
    }, 200);
    return true;
  }

  function camClick(e) {
    var tg = e.target && e.target.closest ? e.target : null;
    if (!tg) return;
    /* [문서] 탭 → 만능 카메라 화면 유지 · 초점 → 레이저 스캔 → 자동 촬영 먼저 (빈 자동인식 카메라로 바로 튀지 않게 차단) */
    if (tg.closest('#rk817bCamTabs [data-rk817b-cam="doc"]')) {
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      enterDocMode();
      return;
    }
    if (DM.on && tg.closest('#rk817bCamTabs [data-rk817b-cam="photo"], #rk817bCamTabs [data-rk817b-cam="video"]')) {
      docCleanup();
    }
    if (DM.on && tg.closest('#rk839DocBar [data-rk839-docbtn]')) {
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var b = tg.closest('[data-rk839-docbtn]'), k = b.getAttribute('data-rk839-docbtn');
      if (k === 'png') docExportPng();
      else if (k === 'pdf') docExportPdf();
      else if (k === 'result') docFinishToResult();
      return;
    }
    if (DM.on && tg.closest('#ctCamShutter')) {
      /* 문서 모드 셔터 = 지금 바로 수동 촬영(자동 사이클 재시작) */
      docClearTimers();
      var l = id('rk839DocLaser'); if (l) { l.classList.remove('run'); void l.offsetWidth; l.classList.add('run'); }
      docSetPhase('scan');
      DM.tmScan = setTimeout(function () {
        if (!DM.on) return;
        var cam = window.__talkCam; if (!cam) return;
        var before = cam.getShotCount();
        try { cam.doShoot(); } catch (e0) {}
        var after = cam.getShotCount();
        if (after > before) {
          DM.shotN = after; var ss = cam.getShots(); DM.lastShot = (ss && ss[after - 1] && ss[after - 1].dataUrl) || '';
          docLog('AutoShot', { n: after, at: now(), phase: 'manual' });
          docSetPhase('done'); docBarUpdate();
          DM.tmNext = setTimeout(function () { if (DM.on && !DM.hold) docStartCycle(); }, DT.next);
        } else docStartCycle();
      }, 320);
      return;
    }
    if (DM.on && tg.closest('#ctCamReset, #ctCamBack, #ctCamPipBtn, #ctCamSave')) {
      /* 초기화·닫기·작게·저장분석 은 그대로 동작 + 문서 모드 정리 */
      if (tg.closest('#ctCamReset')) { setTimeout(docBarUpdate, 60); }
      else if (tg.closest('#ctCamBack')) { docCleanup(); }
      else if (tg.closest('#ctCamSave')) { docCleanup(); }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     메인 tick · 관찰자 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  var LASTV = { view: '', camOpen: false, ytSig: '' };
  function tick() {
    try { vmFix(); } catch (e0) {}
    try { voiceTopTick(); } catch (e1) {}
    try { karaTick(); } catch (e2) {}
    try { routeTick(); } catch (e3) {}
    try { askQuoteTick(); } catch (e3b) {}
    try {
      var root = id('talkRoot'); var v = root ? (root.getAttribute('data-view') || '') : '';
      var wrap = id('ytPlayerWrap');
      var sig = v + '|' + (wrap ? (wrap.getAttribute('data-splitn') || '1') : '') + '|' + (id('ytList') ? id('ytList').children.length : 0);
      if (v === 'youtube' && sig !== LASTV.ytSig) ytSchedule();
      LASTV.ytSig = sig; LASTV.view = v;
    } catch (e4) {}
    try {
      var cam = window.__talkCam, open = !!(cam && cam.isOpen && cam.isOpen());
      if (LASTV.camOpen && !open && DM.on) docCleanup();
      if (DM.on && open) {
        var n = cam.getShotCount ? cam.getShotCount() : 0;
        if (n !== DM.shotN) { DM.shotN = n; docBarUpdate(); }
      }
      LASTV.camOpen = open;
    } catch (e5) {}
  }
  var TICK = 0;
  function boot() {
    try { document.addEventListener('click', docClick, true); } catch (e0) {}
    try { document.addEventListener('click', camClick, true); } catch (e1) {}
    try { window.addEventListener('resize', function () { ytSchedule(); }); } catch (e2) {}
    try {
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { ytSchedule(); });
        var vw = q('.tr-view-youtube'); if (vw) ro.observe(vw);
        var appv = id('appViews'); if (appv) ro.observe(appv);
      }
    } catch (e3) {}
    try {
      if (window.MutationObserver) {
        var mo = new MutationObserver(function () { ytSchedule(); });
        var w0 = id('ytPlayerWrap'); if (w0) mo.observe(w0, { attributes: true, attributeFilter: ['data-splitn', 'hidden', 'class'] });
        var l0 = id('ytList'); if (l0) mo.observe(l0, { childList: true });
      }
    } catch (e4) {}
    try { TICK = setInterval(tick, 240); } catch (e5) {}
    try { tick(); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ══════════════════════════════════════════════════════════════════════════
     검증용 API
     ══════════════════════════════════════════════════════════════════════════ */
  window.__rk839 = {
    version: V,
    tick: tick,
    ytFit: ytFit,
    ytSchedule: ytSchedule,
    enterDocMode: enterDocMode,
    docStartCycle: docStartCycle,
    docExportPng: docExportPng,
    docExportPdf: docExportPdf,
    docFinishToResult: docFinishToResult,
    docSavePng: docSavePng,
    docSharePng: docSharePng,
    karaSet: karaSetState,
    buildPdfBytes: function (n) {
      var jp = []; for (var i = 0; i < (n || 1); i++) jp.push({ w: 100, h: 140, bytes: new Uint8Array([0xFF, 0xD8, 0xFF, 0xD9]) });
      return buildPdfBytes(jp);
    },
    ytState: function () {
      var wrap = id('ytPlayerWrap');
      var root = id('talkRoot');
      var frames = [id('ytFrame'), id('ytFrame2'), id('ytFrame3')].map(function (f) {
        if (!f) return null;
        var r = f.getBoundingClientRect();
        return { hidden: !!f.hidden, vid: f.getAttribute('data-vid') || '', x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) };
      });
      var chips = [id('ytSnd1'), id('ytSnd2'), id('ytSnd3')].map(function (b) { return b ? { on: b.classList.contains('on'), hidden: !!b.hidden, tx: b.textContent } : null; });
      var list = id('ytList'); var lr = list ? list.getBoundingClientRect() : null;
      var sp = null; try { sp = window.__talkYtSplit || null; } catch (e) {}
      var snd = null; try { snd = window.__talkYtSplitSound || null; } catch (e2) {}
      var btn = id('ytSplitBtn');
      var view = q('.tr-view-youtube');
      return {
        view: root ? root.getAttribute('data-view') : '', split: sp, splitn: wrap ? wrap.getAttribute('data-splitn') : '', sound: snd,
        btn: btn ? { tx: btn.textContent, on: btn.classList.contains('on') } : null,
        wrap: wrap ? { cls: wrap.className, data: wrap.getAttribute('data-rk839-lay'), r: (function () { var r = wrap.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right) }; })() } : null,
        frames: frames, chips: chips,
        list: list ? { hidden: !!list.hidden, n: list.children.length, h: Math.round(lr.height), b: Math.round(lr.bottom), sw: list.scrollWidth, cw: list.clientWidth, of: getComputedStyle(list).overflowX, snap: getComputedStyle(list).scrollSnapType, disp: getComputedStyle(list).display, dir: getComputedStyle(list).flexDirection } : null,
        viewBottom: view ? Math.round(view.getBoundingClientRect().bottom) : null,
        more: id('ytMore') ? getComputedStyle(id('ytMore')).display : null,
        fit: YT.last, runs: YT.runs
      };
    },
    karaState: function () {
      var lay = id('rk839KaraRekki');
      var old = qa('#rk816kStage .rk816k-rekki').length;
      var oldLogo = qa('#rkyo img[src*="rekki-home-logo"]').length;
      var vids = qa('#rk839KaraRekki video').map(function (v) { return { st: v.getAttribute('data-st'), on: v.classList.contains('is-on'), src: v.getAttribute('src') || '', loaded: v.getAttribute('data-loaded') || '', err: !!v.error, paused: v.paused }; });
      return {
        rkyo: !!id('rkyo'), on: !!(id('rkyo') && id('rkyo').classList.contains('rkk-on')), stage: !!id('rk816kStage'),
        layer: !!lay, st: lay ? lay.getAttribute('data-st') : '', cur: KR.cur, built: KR.built, removed: KR.removed, swapped: KR.swapped, fails: Object.keys(KR.fails),
        oldRekki: old, oldLogo: oldLogo, vids: vids,
        rect: lay ? (function () { var r = lay.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })() : null,
        fb: lay ? lay.classList.contains('rk839-kfb') : false
      };
    },
    routeState: function () {
      var v = q('.tr-view-route.is-on') || q('.tr-view-route');
      if (!v) return { has: false };
      var head = v.querySelector('.tr-view-head'), sum = v.querySelector('#routeSum'), map = v.querySelector('#routeMap'), tog = id('rk827MapLayer'), demo = v.querySelector('#routeDemo'), sub = v.querySelector('.tr-sub');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
      var cs = head ? getComputedStyle(head) : null;
      var csS = sum ? getComputedStyle(sum) : null;
      var csT = tog ? getComputedStyle(tog) : null;
      var csD = demo ? getComputedStyle(demo) : null;
      var pins = qa('.tr-map-pin', v).map(function (p) { var im = p.querySelector('img'); var r = p.getBoundingClientRect(); return { cls: p.className, src: im ? (im.getAttribute('src') || '') : '', bg: getComputedStyle(p).backgroundColor, l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; });
      var sats = qa('.rk834-mapsat').map(function (b) { var r = b.getBoundingClientRect(); return { id: b.id, w: Math.round(r.width), h: Math.round(r.height), bf: getComputedStyle(b).backdropFilter || getComputedStyle(b).webkitBackdropFilter, bg: getComputedStyle(b).backgroundColor }; });
      return {
        has: true, cls: v.className, hasRoute: RT.hasRoute,
        head: R(head), headBg: cs ? cs.backgroundColor : '', headBlur: cs ? (cs.backdropFilter || cs.webkitBackdropFilter) : '', headSubDisp: sub ? getComputedStyle(sub).display : '',
        sum: R(sum), sumHidden: sum ? !!sum.hidden : null, sumBg: csS ? csS.backgroundColor : '', sumBlur: csS ? (csS.backdropFilter || csS.webkitBackdropFilter) : '', sumDisp: csS ? csS.display : '', sumDir: csS ? csS.flexDirection : '',
        map: R(map), tog: R(tog), togBg: csT ? csT.backgroundColor : '', togBlur: csT ? (csT.backdropFilter || csT.webkitBackdropFilter) : '', togH: tog ? Math.round(tog.getBoundingClientRect().height) : 0,
        demoDisp: csD ? csD.display : '', pins: pins, sats: sats, pinsN: RT.pins, fit: (function () { try { return T().state.routeFit || null; } catch (e) { return null; } })(),
        sumTxt: sum ? String(sum.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 180) : ''
      };
    },
    docState: function () {
      var cam = window.__talkCam;
      var bar = id('rk839DocBar');
      var fx = id('rk839DocFx');
      var camEl = id('ctCam');
      var laser = id('rk839DocLaser');
      return {
        on: DM.on, phase: DM.phase, cycle: DM.cycle, shotN: DM.shotN, hold: DM.hold,
        camOpen: !!(cam && cam.isOpen && cam.isOpen()), camDoc: camEl ? camEl.getAttribute('data-rk839-doc') : null,
        camPhase: camEl ? camEl.getAttribute('data-rk839-phase') : null,
        barHidden: bar ? bar.hidden : null, barTxt: bar ? String(bar.textContent || '').replace(/\s+/g, ' ').trim() : '',
        fx: fx ? fx.getAttribute('data-phase') : null,
        laserRun: !!(laser && laser.classList.contains('run')),
        laserAnim: laser ? (getComputedStyle(laser).animationName || '') : '',
        shots: cam && cam.getShotCount ? cam.getShotCount() : 0,
        rkdScanOpen: !!(id('rkd-scan') && !id('rkd-scan').hidden),
        result: DM.result, logs: DM.logs.slice(-12), lastPng: window.__rk839Png || null, lastPdf: window.__rk839Pdf || null, lastShot: window.__rk839DocShot || null
      };
    },
    docUiState: function () {
      return { saves: DOCS.saves, shares: DOCS.shares, last: DOCS.last, lastSave: window.__rk839DocSave || null, lastShare: window.__rk839DocShare || null, act: window.__rk839DocAct || null };
    },
    askState: function () {
      var root = id('talkRoot'); var b = q('#bubbles .tr-msg.ai .tr-bub[data-rk839-qsum="1"]'); var cp = id('chatPane');
      var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom) }; };
      var cs = b ? getComputedStyle(b) : null; var csc = cp ? getComputedStyle(cp) : null;
      return { ask: !!(root && root.classList.contains('rk816f-ask')), marked: AQ.marked, last: AQ.last, chat: R(cp), chatDisp: csc ? csc.display : '', chatBg: csc ? csc.backgroundColor : '', chatBgImg: csc ? String(csc.backgroundImage).slice(0, 60) : '', chatBlur: csc ? (csc.backdropFilter || csc.webkitBackdropFilter) : '', bub: R(b), bubBg: cs ? cs.backgroundColor : '', bubBlur: cs ? (cs.backdropFilter || cs.webkitBackdropFilter) : '', bubTxt: b ? b.textContent : '', bubOverflow: b ? (b.scrollHeight - b.clientHeight) : null, lines: qa('.rk839-qs-l', b).map(function (x) { var r = x.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), sw: x.scrollWidth, cw: x.clientWidth }; }) };
    },
    state: function () {
      return { version: V, vm: { runs: VM.runs, gap: VM.gap, fixed: VM.fixed }, vr: VR, yt: YT.last, kar: KR.cur, rt: RT, dm: { on: DM.on, phase: DM.phase, cycle: DM.cycle, shotN: DM.shotN }, docs: DOCS.last };
    }
  };
})();
