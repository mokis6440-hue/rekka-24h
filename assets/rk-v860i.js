/* ══════════════════════════════════════════════════════════════════════════════
   rk-v860i.js — v860i 「클린 3총사」 맥락 반응 투명 모션 (로컬 미리보기 전용 · 커밋·푸시·배포 금지)
   외부 전송 0 — 화면 안에서만 재생한다. rk-v860h.css/js · rk-v860g · rk-v836(기존 4상태) 무수정.

   [무엇]  척척이(뮤즈) 클린 3총사 — 투명 VP9 alpha .webm (512×910 · 24fps · 무음 · 루프)
     · rain  : assets/rekki-alpha/rk-alpha-rain-20261227.webm   (비 오는 날 — 차체 빗방울)
     · snow  : assets/rekki-alpha/rk-alpha-snow-20261227.webm   (눈 맞는 「오!」 — 코에 눈)
     · yummy : assets/rekki-alpha/rk-alpha-yummy-20261227.webm  (맛있겠다 — 김나는 닭다리 + 별눈 + 침)

   [언제]  대화방에 사용자 말풍선이 새로 붙을 때 그 문장을 살펴 본다(#193473 척척이 추천 기준):
     · 비·우천·빗길·장마·소나기                                 → rain
     · 눈·폭설·설경·겨울·블랙아이스·눈길                          → snow
     · 맛집·치킨·배고파·닭다리·야식·점심·저녁·식사               → yummy
     (여러 개가 한 문장에 있으면 문장에서 가장 먼저 나온 것 하나만)

   [어디]  대화방 오른쪽 아래 · 입력 바 바로 위 (#rk860iStage · pointer-events:none)
     · 상단 50/50 작업 상태 알약(#rk860gPill)과 세로로 분리 — 겹침 0
     · 반응이 떠 있는 동안 #bubbles padding-bottom 을 무대 높이만큼 확보 → 마지막 말풍선과 겹침 0
     · 바깥 화면이 열리면 자동 숨김(자리 양보): 유튜브·공지 TV·도로 CCTV·요금표/서류 전체·미니 창·
       바로출동(내 위치 전송 시트)·만능 카메라·음성 모임방·견인 연출·미니 카드 스택 · 탭 비활성
     · 그 화면에서 대화방으로 돌아오면(20초 안) 남은 시간만큼 이어서 재생

   [안전]  playsinline · muted · loop · preload 없이 필요할 때만 로드
     · VP9 알파 미지원/로드 실패/2G·절전/동작 줄이기 → 조용히 포기(검은 사각형 0 · CSS 배경 투명)
     · 기존 4상태(idle/listening/speaking/happy · rk-v836 #rk836AvVid)와 완전히 별개 — 건드리지 않는다

   검증용 API: window.__rk860i.state() · classify(text) · trigger(kind) · clear() · tick() · CLIPS · LABEL
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk860i) return;
  var V = '860i';
  var H = document.documentElement;
  try { H.setAttribute('data-rk860i', V); } catch (e00) {}

  var ALPHA = 'assets/rekki-alpha/';
  var CLIPS = {
    rain: ALPHA + 'rk-alpha-rain-20261227.webm',
    snow: ALPHA + 'rk-alpha-snow-20261227.webm',
    yummy: ALPHA + 'rk-alpha-yummy-20261227.webm'
  };
  var LABEL = { rain: '비 오는 날 레키', snow: '눈 맞는 오! 레키', yummy: '닭다리 별눈 레키' };
  var ORDER = ['rain', 'snow', 'yummy'];
  var RE = {
    rain: /(우천|빗길|장마|소나기|폭우|호우|강수|빗방울|이슬비|가랑비|비\s*(?:가|와|도|는|오|올|왔|내|그치|많|조금|좀|때|날|온|없|와서|와요|소식|예보))/,
    snow: /(폭설|설경|블랙아이스|눈길|겨울|대설|함박눈|진눈깨비|빙판|눈\s*(?:이|가|도|는|와|오|올|왔|쌓|많|옴|내|그치|녹|좀|때|날|온|와서|와요))/,
    yummy: /(맛집|치킨|배고파|배\s*고프|닭다리|야식|점심|저녁|식사|맛있|먹고\s*싶|배달|음식|뭐\s*먹|한\s*끼|국밥|삼겹살|피자|족발|떡볶이|라면|분식|초밥|햄버거|간식|식당|메뉴|치맥|고기\s*먹|고기\s*구워)/
  };
  var SNOW_BARE = /(?:^|[\s,.!?~"'()\[\]])눈(?=$|[\s,.!?~"'()\[\]])/;   /* «눈» 한 글자 (눈물·눈썹·눈앞 제외) */
  var EYE_RE = /눈\s*(?:물|썹|앞|감|깜|동자|병원|과|검사|운동|시술|화장)|눈\s*(?:이|가)\s*(?:아[프파]|따갑|따가|충혈|시리|침침)/;

  var REACT_MS = 11500;     /* 화면에 보이는 시간 (클립 한 바퀴 8.5~9.6초 + 여유) */
  var QUEUE_GRACE = 20000;  /* 다른 화면에 갇혀 있을 때 기다려 주는 최대 시간 */
  var LOAD_WAIT = 3200;     /* 보이기 시작한 뒤 이만큼 준비 안 되면 조용히 포기 */
  var W_MIN = 88, W_MAX = 144, W_RATIO = 0.27, PAD_EXTRA = 16;

  var S = {
    kind: '', queuedAt: 0, shownAt: 0, elapsed: 0, visible: false, reason: 'idle', everShown: false,
    alpha: 0, alphaFail: false, err: false, loadingSince: 0, padH: 0,
    lastTick: 0, lastUserText: '', log: []
  };
  var el = { stage: null, vid: null };

  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function log(k, v) { try { S.log.push({ k: k, v: v || {}, at: now() }); if (S.log.length > 40) S.log.shift(); } catch (e) {} }
  function rect(e) { if (!e) return null; try { var r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; } catch (e0) { return null; } }
  function isVis(e) {
    if (!e) return false;
    try {
      var r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      var c = getComputedStyle(e);
      if (c.display === 'none' || c.visibility === 'hidden') return false;
      return parseFloat(c.opacity || '1') > 0.02;
    } catch (e0) { return false; }
  }
  function overlap(a, b) { return !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b); }
  function reduceMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function lowNet() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return false;
      if (c.saveData === true) return true;
      var et = String(c.effectiveType || '').toLowerCase();
      return et === '2g' || et === 'slow-2g';
    } catch (e0) { return false; }
  }
  function viewNow() {
    try { var r = id('talkRoot'); var v = r && r.getAttribute('data-view'); if (v) return v; } catch (e0) {}
    try { return String(((window.__talk || {}).state || {}).view || ''); } catch (e1) { return ''; }
  }

  /* ── 문장 분류 ─────────────────────────────────────────────────────────── */
  function classify(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s) return '';
    var eye = EYE_RE.test(s);
    var hit = {};
    hit.rain = s.match(RE.rain);
    hit.snow = eye ? null : (s.match(RE.snow) || (SNOW_BARE.test(s) ? { index: s.search(SNOW_BARE) } : null));
    hit.yummy = s.match(RE.yummy);
    var best = '', idx = 1e9;
    for (var i = 0; i < ORDER.length; i++) {
      var k = ORDER[i];
      if (hit[k] && typeof hit[k].index === 'number' && hit[k].index < idx) { idx = hit[k].index; best = k; }
    }
    return best;
  }

  /* ── DOM: 무대 + 영상 (body 직속 · 항상 1개) ──────────────────────────────── */
  function ensureDom() {
    if (el.stage && el.stage.parentNode) return el;
    var st = id('rk860iStage');
    if (!st) {
      st = document.createElement('div');
      st.id = 'rk860iStage'; st.className = 'rk860i-stage';
      st.setAttribute('aria-hidden', 'true'); st.setAttribute('data-kind', '');
      st.innerHTML = '<video id="rk860iVid" class="rk860i-vid" muted playsinline loop preload="none" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>';
      (document.body || H).appendChild(st);
    }
    el.stage = st; el.vid = st.querySelector('#rk860iVid');
    if (el.vid && !el.vid.__rk860iEv) {
      el.vid.__rk860iEv = 1;
      el.vid.addEventListener('error', function () {
        S.err = true; log('VideoError', { kind: S.kind, src: String(el.vid.currentSrc || el.vid.src || '').split('/').pop() });
      });
      el.vid.addEventListener('loadeddata', function () { tryPlay(); });
    }
    return el;
  }

  function probeAlpha() {
    var v = el.vid; if (!v || v.readyState < 2) return;
    try {
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true });
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(0, 0, 24, 24).data;
      function a(px, py) { return d[(py * 24 + px) * 4 + 3]; }
      var corner = Math.max(a(0, 0), a(23, 0), a(0, 23), a(23, 23), a(1, 1), a(22, 22));
      var ok = corner <= 8;
      S.alpha = ok ? 1 : -1;
      if (!ok) S.alphaFail = true;
      log('Alpha', { ok: ok, corner: corner });
    } catch (e) { S.alpha = 0; }
  }

  function tryPlay() {
    var v = el.vid; if (!v) return;
    if (!S.kind || !el.stage || !el.stage.classList.contains('is-on')) return;
    if (S.alpha === 0 && v.readyState >= 2) probeAlpha();
    if (S.alpha !== 1) return;
    if (v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {} }
  }

  /* ── 트리거 · 초기화 ───────────────────────────────────────────────────── */
  function trigger(kind) {
    if (!CLIPS[kind]) return false;
    var e = ensureDom();
    S.kind = kind; S.queuedAt = now(); S.shownAt = 0; S.elapsed = 0; S.visible = false; S.everShown = false;
    S.err = false; S.loadingSince = 0;
    try {
      if (e.vid.getAttribute('data-kind') !== kind) {
        e.vid.setAttribute('data-kind', kind);
        e.vid.src = CLIPS[kind];
        e.vid.load();
      } else {
        try { e.vid.currentTime = 0; } catch (e0) {}
      }
    } catch (e1) {}
    try { e.stage.setAttribute('data-kind', kind); } catch (e2) {}
    log('Trigger', { kind: kind, text: S.lastUserText.slice(0, 48) });
    return true;
  }

  function clear(why) {
    if (!S.kind && !S.visible) { S.reason = why || 'idle'; return; }
    log('Clear', { kind: S.kind, why: why || '', elapsed: Math.round(S.elapsed) });
    S.kind = ''; S.visible = false; S.elapsed = 0; S.everShown = false; S.reason = why || 'idle';
    if (el.stage) { el.stage.classList.remove('is-on'); el.stage.setAttribute('data-kind', ''); }
    if (el.vid) { try { el.vid.pause(); } catch (e0) {} }
    try { H.classList.remove('rk860i-on'); } catch (e1) {}
    setPad(false);
  }

  function hideStage(why) {
    if (!S.visible && el.stage && !el.stage.classList.contains('is-on')) return;
    S.visible = false;
    if (el.stage) el.stage.classList.remove('is-on');
    if (el.vid && !el.vid.paused) { try { el.vid.pause(); } catch (e0) {} }
  }

  /* ── 말풍선 영역 여유 (padding-bottom) ─────────────────────────────────── */
  function setPad(on) {
    var b = id('bubbles');
    if (on && b && S.padH > 0) {
      var pb = S.padH + 'px';
      if (H.style.getPropertyValue('--rk860i-pb') !== pb) H.style.setProperty('--rk860i-pb', pb);
      if (!H.classList.contains('rk860i-pad')) {
        var atBottom = (b.scrollHeight - b.scrollTop - b.clientHeight) <= 40;
        H.classList.add('rk860i-pad');
        if (atBottom) {
          try { b.scrollTo({ top: b.scrollHeight, behavior: 'auto' }); } catch (e0) { b.scrollTop = b.scrollHeight; }
          S.paddedAtBottom = now();
        }
      }
    } else if (H.classList.contains('rk860i-pad')) {
      H.classList.remove('rk860i-pad');
    }
  }

  /* ── 배치 실측: 입력 바 바로 위 · 오른쪽 정렬 ──────────────────────────── */
  function layout() {
    var st = el.stage; if (!st) return null;
    var iw = window.innerWidth || 412, ih = window.innerHeight || 915;
    var w = Math.round(Math.max(W_MIN, Math.min(W_MAX, iw * W_RATIO)));
    var right = 10, bottom = Math.round(ih * 0.1);
    var ibr = rect(id('inputBar'));
    if (ibr && ibr.w > 40 && ibr.t > ih * 0.2) {
      bottom = Math.max(8, Math.round(ih - ibr.t + 8));
      right = Math.max(8, Math.round(iw - ibr.r + 6));
    }
    if (st.__w !== w) { st.__w = w; st.style.setProperty('--rk860i-w', w + 'px'); }
    if (st.__b !== bottom) { st.__b = bottom; st.style.setProperty('--rk860i-b', bottom + 'px'); }
    if (st.__r !== right) { st.__r = right; st.style.setProperty('--rk860i-r', right + 'px'); }
    /* transform(숨김 시 translateY)에 흔들리지 않는 실측값 — offsetHeight 기준 */
    var h = Math.round(st.offsetHeight || (w * 910 / 512));
    if (h > 0) S.padH = h + PAD_EXTRA;
    var sr = { l: iw - right - w, r: iw - right, t: ih - bottom - h, b: ih - bottom, w: w, h: h };
    S.geom = sr;
    return sr;
  }

  /* ── 가림 판정: 다른 화면·영상·미니 창이 열려 있으면 자리 양보 ─────────── */
  function blockReason() {
    if (document.hidden) return 'hidden';
    if (reduceMotion()) return 'reduced';
    if (lowNet()) return 'lownet';
    if (S.alphaFail) return 'alpha-unsupported';
    if (S.err) return 'video-error';
    var v = viewNow();
    if (v && v !== 'home') return 'view:' + v;
    var vs = qa('.tr-view');
    for (var i = 0; i < vs.length; i++) if (isVis(vs[i])) return 'view';
    if (isVis(id('goNow'))) return 'gonow';
    if (isVis(id('dvSheet'))) return 'dvsheet';
    if (isVis(id('gnSheet'))) return 'gnsheet';
    if (isVis(id('cctv-sheet'))) return 'cctv';
    if (q('#cctv-player.rk-fs, #cctv-player.rk-rot')) return 'cctv-fs';
    var tfs = id('rk814-tilefs'); if (tfs && !tfs.hidden && tfs.offsetWidth > 0) return 'tilefs';
    if (isVis(id('ctCam'))) return 'camera';
    try { if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) return 'camera'; } catch (eC) {}
    if (H.getAttribute('data-rk854-mini')) return 'mini';
    var mm = qa('.rk854-mini');
    for (var j = 0; j < mm.length; j++) if (isVis(mm[j])) return 'mini';
    if (q('#rk852Stack.is-on .rk852-card[data-v="youtube"], #rk852Stack.is-on .rk852-card[data-v="reel"]')) return 'stack-video';
    if (q('#rk836Tow.is-on')) return 'tow';
    var room = id('rk816lRoom');
    if (room && room.classList.contains('is-on') && !room.classList.contains('is-away') && !room.classList.contains('rk825-away')) return 'room';
    if (q('.tr-root.arc-open')) return 'arc';
    var cp = id('chatPane');
    if (!isVis(cp)) return 'chat-hidden';
    var cpr = cp.getBoundingClientRect();
    if (cpr.width < 150 || cpr.height < 200) return 'chat-hidden';
    return '';
  }

  function overlapReason(stageR) {
    if (!stageR) return '';
    var msgs = qa('#bubbles .tr-msg');
    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i];
      if (!isVis(m)) continue;
      var r = rect(m); if (!r) continue;
      if (r.b < stageR.t - 8) continue;
      if (r.t > stageR.b + 8) continue;
      if (overlap(r, stageR)) return 'overlap-msg';
    }
    var pill = id('rk860gPill');
    if (pill && pill.classList.contains('is-on') && overlap(rect(pill), stageR)) return 'overlap-pill';
    var ib = id('inputBar');
    if (ib && overlap(rect(ib), stageR)) return 'overlap-input';
    var stk = q('#rk852Stack.is-on');
    if (stk && overlap(rect(stk), stageR)) return 'overlap-stack';
    return '';
  }

  /* ── tick (120ms) ──────────────────────────────────────────────────────── */
  function tick() {
    var t = now();
    var dt = S.lastTick ? Math.min(240, t - S.lastTick) : 0;
    S.lastTick = t;
    ensureDom(); observe();
    if (!S.kind) {
      S.visible = false;
      if (S.reason === 'idle' || S.reason === 'done') { /* 안정 */ }
      return;
    }
    if (!S.everShown && (t - S.queuedAt) > QUEUE_GRACE) { clear('grace'); return; }
    var why = blockReason();
    var stageR = null, vis = false;
    if (!why) {
      stageR = layout();
      var or = overlapReason(stageR);
      if (or) why = or; else vis = true;
    }
    if (vis) {
      if (!S.everShown) { S.everShown = true; S.shownAt = t; S.loadingSince = t; log('Show', { kind: S.kind, at: t }); }
      S.elapsed += dt;
      if (S.elapsed >= REACT_MS) { clear('done'); return; }
      if (el.stage && !el.stage.classList.contains('is-on')) el.stage.classList.add('is-on');
      try { if (!H.classList.contains('rk860i-on')) H.classList.add('rk860i-on'); } catch (e1) {}
      setPad(true);
      /* 패딩이 막 붙은 직후 0.4초 동안은 맨 아래 고정(말풍선이 무대를 가리지 않게) */
      if (S.paddedAtBottom && (t - S.paddedAtBottom) < 420) {
        var b = id('bubbles');
        if (b && (b.scrollHeight - b.scrollTop - b.clientHeight) > 4) { try { b.scrollTop = b.scrollHeight; } catch (e2) {} }
      }
      var v = el.vid;
      if (v) {
        if (v.readyState >= 2) {
          if (S.alpha === 0) probeAlpha();
          tryPlay();
        } else if (S.loadingSince && (t - S.loadingSince) > LOAD_WAIT) {
          S.err = true; log('LoadTimeout', { kind: S.kind });
        }
      }
      S.visible = true; S.reason = '';
    } else {
      /* 화면은 대화방이어도 말풍선·알약과 겹치는 순간엔 무대만 잠시 내린다 (자리 패딩은 유지 → 깜빡임 0) */
      hideStage(why);
      if (why === 'overlap-msg' || why === 'overlap-pill' || why === 'overlap-input' || why === 'overlap-stack') setPad(true);
      else setPad(false);
      S.reason = why;
    }
  }

  /* ── 사용자 말풍선 감시 ─────────────────────────────────────────────────── */
  var mo = null;
  function onUserRow(row) {
    if (!row || row.__rk860iSeen) return;
    row.__rk860iSeen = 1;
    if (row.classList.contains('sys')) return;
    if (row.classList.contains('pending') || row.classList.contains('tr-utype')) return;
    var b = row.querySelector('.tr-bub') || row;
    var tx = String(b.textContent || '').replace(/\s+/g, ' ').trim();
    S.lastUserText = tx;
    var k = classify(tx);
    log('UserText', { text: tx.slice(0, 60), kind: k });
    if (k) trigger(k);
  }
  function observe() {
    if (mo) return;
    var box = id('bubbles'); if (!box) return;
    try {
      mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var add = muts[i].addedNodes;
          for (var j = 0; j < add.length; j++) {
            var n = add[j]; if (!n || n.nodeType !== 1) continue;
            if (n.classList && n.classList.contains('tr-msg') && n.classList.contains('user')) onUserRow(n);
            else if (n.querySelectorAll) {
              var rows = n.querySelectorAll('.tr-msg.user');
              for (var k = 0; k < rows.length; k++) onUserRow(rows[k]);
            }
          }
        }
      });
      mo.observe(box, { childList: true });
    } catch (e0) { log('ObsErr', { e: String(e0) }); }
  }

  function state() {
    var st = el.stage, v = el.vid;
    var sr = layout() || S.geom;
    var on = !!(st && st.classList.contains('is-on'));
    var vr = on ? rect(v) : null;
    var pill = id('rk860gPill');
    var pillOn = !!(pill && pill.classList.contains('is-on'));
    var b = id('bubbles');
    var bcs = b ? getComputedStyle(b) : null;
    var ovMsg = 0;
    if (sr && on) {
      var msgs = qa('#bubbles .tr-msg');
      for (var i = 0; i < msgs.length; i++) { if (isVis(msgs[i]) && overlap(rect(msgs[i]), sr)) ovMsg++; }
    }
    return {
      ver: V, kind: S.kind, active: !!S.kind, visible: !!S.visible, reason: S.reason,
      elapsed: Math.round(S.elapsed), reactMs: REACT_MS, everShown: !!S.everShown,
      alpha: S.alpha, alphaFail: !!S.alphaFail, err: !!S.err,
      src: v ? String(v.currentSrc || v.src || '').split('/').pop() : '',
      paused: v ? !!v.paused : null, readyState: v ? v.readyState : 0,
      currentTime: v ? Math.round((v.currentTime || 0) * 100) / 100 : 0,
      duration: v ? Math.round((v.duration || 0) * 100) / 100 : 0,
      muted: v ? !!v.muted : null, loop: v ? !!v.loop : null, playsInline: v ? !!v.playsInline : null,
      on: !!(st && st.classList.contains('is-on')),
      rect: sr, vidRect: vr,
      pillOn: pillOn, pillRect: pillOn ? rect(pill) : null,
      overlapPill: pillOn && overlap(rect(pill), sr),
      overlapMsg: ovMsg,
      pad: !!(bcs && H.classList.contains('rk860i-pad') && parseFloat(bcs.paddingBottom || '0') > 12), padBottom: bcs ? bcs.paddingBottom : '',
      padClass: H.classList.contains('rk860i-pad'), padH: S.padH,
      chat: rect(id('chatPane')), bubbles: rect(b), inputBar: rect(id('inputBar')),
      view: viewNow(), lastUserText: S.lastUserText, log: S.log.slice(-14)
    };
  }

  function start() {
    ensureDom(); observe();
    if (!tick.start) tick.start = setInterval(tick, 120);
    tick();
  }

  window.__rk860i = {
    V: V, CLIPS: CLIPS, LABEL: LABEL, classify: classify,
    trigger: function (k) { var ok = trigger(k); tick(); return ok ? state() : null; },
    clear: function () { clear('api'); return state(); },
    tick: tick,
    state: state
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
