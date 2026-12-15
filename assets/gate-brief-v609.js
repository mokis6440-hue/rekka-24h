/* ══════════════════════════════════════════════════════════════════════════
   v609 (#94475 · #94489 · #94494) — 대문 상단 대표 메인 모니터 「레키 브리핑」

   사장님 확정 내용
     · 관리자 [공지]·[홍보·도메인]·[광고]에 **활성 항목이 1건 이상** 있을 때만,
       앱을 열면 대문 맨 위 모니터 **1번 자리**에 레키가 나와 그 공지/광고를
       설명하는 브리핑 슬라이드가 **먼저** 뜬다. (0건이면 기존 홍보영상이 바로 나온다)
     · 브리핑 동안: 레키 애니메이션 + **큰 자막**(무음이어도 100% 판독) + 음성 안내
       + **앱 안 음량 고정 잠금**(단추 disabled · '음량 고정' 배지)
       + **[확인 · 다음으로]** 를 누르기 전에는 다음 화면으로 넘어가지 않음.
     · [확인 · 다음으로] → 서버(KV)에 확인 건수·시각을 남기고 → 다음 영상으로 전환.
     · 한 폰에서 이미 확인한 항목은 다시 붙잡지 않는다(다음에 새 공지가 오면 또 뜬다).

   · Worker: rekka-fleet /api/notice/feed(공개) · /api/ack(공개 POST) · /api/ack/counts(관리자)
   · 이모지 금지 규칙(scripts/check_ui_rules.py) — 그림문자 대신 SVG 를 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkBrief609) return;
  window.__rkBrief609 = 1;

  var RK_API = 'https://rekka-fleet.mokis6440.workers.dev';
  var AD_API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/ads';
  var SEEN_KEY = 'rk-brief-seen-v609';
  var BRIEF_VOL = 0.8;          /* 브리핑 동안 앱 안 음량 고정값(80%) */
  var MAX_ITEMS = 3;            /* 한 번에 붙잡는 최대 항목 — 밀린 공지는 다음에 */
  var SUB_MAX = 200;            /* 큰 자막에 담는 글자 수 */

  var S = {
    items: [], i: 0, on: false, done: false, ready: false, loading: false, refreshed: 0,
    pending: false, timer: 0, utter: null, holding: false, lock: null, bound: false
  };

  var SVG = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4.4" y="10.4" width="15.2" height="10" rx="2.4"/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.8 12.6 9.7 17.5 19.2 6.9"/></svg>',
    mega: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="width:1em;height:1em"><path d="M4 10.2v3.6l2.6.6 1 4.2h2l-.8-3.7 8.6 3.9V5.2L6.6 9.6z" fill="currentColor" fill-opacity=".2"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="width:1em;height:1em"><path d="M12 3.4a5.4 5.4 0 0 0-5.4 5.4c0 4-1.4 5.8-1.4 5.8h13.6s-1.4-1.8-1.4-5.8A5.4 5.4 0 0 0 12 3.4Z" fill="currentColor" fill-opacity=".18"/><path d="M10.3 18a1.9 1.9 0 0 0 3.4 0"/></svg>'
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function muted() {
    try { if (typeof window.rk607Muted === 'function') return !!window.rk607Muted(); } catch (e) {}
    try { return localStorage.getItem('rk_meet_mute_v1') === '1'; } catch (e2) {}
    return false;
  }
  function gate() { return $('rk-gate'); }
  function gateOpen() { var g = gate(); return !!(g && !g.hidden); }
  function soundOn() {
    try { if (typeof window.rkGateSoundOn === 'function') return !!window.rkGateSoundOn(); } catch (e) {}
    return false;
  }

  /* ── 이미 확인한 항목 ─────────────────────────────────────────────────── */
  function seenList() {
    try { var a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function hasSeen(id) { return seenList().indexOf(String(id)) >= 0; }
  function markSeen(id) {
    var a = seenList().filter(function (x) { return String(x) !== String(id); });
    a.unshift(String(id));
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(a.slice(0, 80))); } catch (e) {}
  }

  /* ── 공지·광고 모으기 ──────────────────────────────────────────────────── */
  function roleDriver() {
    try { if (typeof window.rkNtcDriverMode === 'function') return !!window.rkNtcDriverMode(); } catch (e) {}
    return false;
  }
  function roleOk(target, drv) {
    if (target === 'all') return true;
    return drv ? target === 'driver' : target === 'customer';
  }
  function normNotice(n) {
    if (!n || !n.title) return null;
    var t = String(n.target || 'all');
    if (t !== 'driver' && t !== 'customer') t = 'all';
    return { kind: 'notice', id: String(n.id || ''), target: t, title: String(n.title).slice(0, 80), body: String(n.body || ''), at: String(n.at || '') };
  }
  function normAd(a) {
    if (!a || !a.name) return null;
    return {
      kind: 'ad', id: String(a.id || ''), target: 'all',
      title: String(a.name).slice(0, 30) + (a.kind ? ' · ' + String(a.kind).slice(0, 24) : ''),
      body: String(a.desc || '').slice(0, 120) + (a.tel ? ' · 전화 ' + String(a.tel) : ''),
      at: String(a.pub || a.from || '')
    };
  }
  function adOnAir(a) {
    if (!a || a.on === 0) return false;
    try { if (typeof window.rkAdOnAirNow === 'function') return !!window.rkAdOnAirNow(a); } catch (e) {}
    var d = new Date(), p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    var day = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    if (a.from && day < a.from) return false;
    if (a.to && day > a.to) return false;
    return true;
  }
  function takeNotices(cb) {
    /* 앱이 이미 받아 둔 공지 목록(rkNtcState)을 먼저 쓴다 — KV 읽기를 두 번 하지 않는다 */
    var tries = 0;
    var wait = setInterval(function () {
      tries++;
      var st = window.rkNtcState;
      if (st && st.ready) { clearInterval(wait); cb(st.items || []); return; }
      if (tries > 20) { clearInterval(wait); cb(null); }
    }, 160);
  }
  function takeAds(cb) {
    try {
      if (typeof window.rkAdsLive === 'function') {
        var live = window.rkAdsLive();
        if (live && live.length) { cb(live); return; }
      }
    } catch (e) {}
    var done = false;
    var fin = function (list) { if (done) return; done = true; cb(list || []); };
    try {
      fetch(AD_API + '?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { fin((j && j.ok && Array.isArray(j.items)) ? j.items : []); })
        ['catch'](function () { fin([]); });
    } catch (e2) { fin([]); }
    setTimeout(function () { fin([]); }, 3500);
  }
  function collect(cb, force) {
    if (S.loading) { cb(); return; }
    S.loading = true;
    var getN = function (done) {
      if (force) {
        /* 서버 KV 는 방금 등록한 공지가 몇 초 늦게 보일 수 있다 — 강제로 새로 받아 온다 */
        try {
          fetch(RK_API + '/api/notice/feed?_=' + Date.now(), { cache: 'no-store' })
            .then(function (r) { return r.json(); })
            .then(function (j) { done((j && j.ok && Array.isArray(j.items)) ? j.items : []); })
            ['catch'](function () { done([]); });
          return;
        } catch (eF) {}
      }
      takeNotices(done);
    };
    getN(function (notices) {
      var proceed = function (nlist) {
        takeAds(function (ads) {
          var drv = roleDriver(), out = [], i, n;
          nlist = nlist || [];
          for (i = 0; i < nlist.length; i++) {
            n = normNotice(nlist[i]);
            if (!n || !n.id) continue;
            if (!roleOk(n.target, drv)) continue;
            if (hasSeen(n.id)) continue;
            out.push(n);
          }
          var adMax = out.length ? 1 : 2;   /* 공지가 있으면 광고는 한 편만 덧붙인다 */
          var ac = 0;
          for (i = 0; i < ads.length && ac < adMax; i++) {
            var a = normAd(ads[i]);
            if (!a || !a.id) continue;
            if (!adOnAir(ads[i])) continue;
            if (hasSeen(a.id)) continue;
            out.push(a); ac++;
          }
          S.items = out.slice(0, MAX_ITEMS);
          S.ready = true;
          S.loading = false;
          cb();
        });
      };
      if (notices) { proceed(notices); return; }
      /* 앱 목록이 아직이면 서버에서 한 번만 받아 온다 */
      try {
        fetch(RK_API + '/api/notice/feed?_=' + Date.now(), { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (j) { proceed((j && j.ok && Array.isArray(j.items)) ? j.items : []); })
          ['catch'](function () { proceed([]); });
      } catch (e3) { proceed([]); }
    });
  }

  /* ── 화면 만들기 ──────────────────────────────────────────────────────── */
  function build() {
    var scr = $('gt-scr');
    if (!scr) return false;
    if ($('gt-brief')) return true;
    var d = document.createElement('div');
    d.id = 'gt-brief';
    d.hidden = true;
    d.setAttribute('role', 'region');
    d.setAttribute('aria-label', '레키 브리핑 — 공지·광고 안내');
    d.innerHTML =
      '<div class="gb-hd">'
      + '<span class="gb-tag" id="gb-tag">' + SVG.bell + '<span id="gb-tag-tx">공지</span></span>'
      + '<span class="gb-who" id="gb-who">레키 브리핑</span>'
      + '<span class="gb-lock" id="gb-lock">' + SVG.lock + '음량 고정</span>'
      + '<span class="gb-step" id="gb-step">1 / 1</span>'
      + '</div>'
      + '<div class="gb-main">'
      + '<div class="gb-rk" id="gb-rk">'
      + '<video id="gb-rk-v" src="assets/rekki-3d-speaking.webm" muted loop playsinline preload="auto" aria-hidden="true"></video>'
      + '<img id="gb-rk-i" src="assets/rekki-3d-base.png" alt="" aria-hidden="true">'
      + '<span class="gb-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
      + '</div>'
      + '<div class="gb-txt">'
      + '<div class="gb-ttl" id="gb-ttl"></div>'
      + '<div class="gb-sub" id="gb-sub" aria-live="polite"></div>'
      + '</div>'
      + '</div>'
      + '<div class="gb-foot">'
      + '<span class="gb-bar"><i id="gb-bar-i"></i></span>'
      + '<button type="button" class="gb-ok" id="gb-ok">' + SVG.ok + '확인 · 다음으로</button>'
      + '</div>';
    scr.appendChild(d);
    var b = $('gb-ok');
    if (b) b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); confirm(); });
    var v = $('gb-rk-v');
    if (v) {
      v.addEventListener('error', function () { try { $('gb-rk').setAttribute('data-fallback', '1'); } catch (e) {} });
      v.muted = true;
      try { v.play().catch(function () {}); } catch (e2) {}
    }
    return true;
  }

  /* ── 음량 잠금 ────────────────────────────────────────────────────────── */
  function lockVol() {
    if (S.holding) return;
    S.holding = true;
    var prev = { vol: null, off: null };
    try {
      if (window.rkBgm) {
        prev.vol = rkBgm.vol; prev.off = !!rkBgm.off;
        rkBgm.vol = BRIEF_VOL;
        if (rkBgm.off) rkBgm.off = false;
        try { if (typeof window.rkBgmPaint === 'function') window.rkBgmPaint(); } catch (e0) {}
      }
    } catch (e1) {}
    S.lock = prev;
    var ids = ['tv-vol-dn', 'tv-vol-up', 'tv-snd'];
    for (var i = 0; i < ids.length; i++) {
      var b = $(ids[i]);
      if (!b) continue;
      try { b.disabled = true; b.setAttribute('aria-disabled', 'true'); } catch (e2) {}
    }
    var vol = $('tv-vol');
    if (vol) { try { vol.classList.add('rk-vol-locked'); } catch (e3) {} }
    var gs = $('gt-snd');
    if (gs) { try { gs.disabled = true; gs.setAttribute('aria-disabled', 'true'); gs.setAttribute('data-rk-lock', '1'); } catch (e4) {} }
  }
  function unlockVol() {
    if (!S.holding) return;
    S.holding = false;
    try {
      if (window.rkBgm && S.lock) {
        if (S.lock.vol != null) rkBgm.vol = S.lock.vol;
        if (S.lock.off != null) rkBgm.off = !!S.lock.off;
        try { if (typeof window.rkBgmPaint === 'function') window.rkBgmPaint(); } catch (e0) {}
      }
    } catch (e1) {}
    S.lock = null;
    var ids = ['tv-vol-dn', 'tv-vol-up', 'tv-snd'];
    for (var i = 0; i < ids.length; i++) {
      var b = $(ids[i]);
      if (!b) continue;
      try { b.disabled = false; b.removeAttribute('aria-disabled'); } catch (e2) {}
    }
    var vol = $('tv-vol');
    if (vol) { try { vol.classList.remove('rk-vol-locked'); } catch (e3) {} }
    var gs = $('gt-snd');
    if (gs) { try { gs.disabled = false; gs.removeAttribute('aria-disabled'); gs.removeAttribute('data-rk-lock'); } catch (e4) {} }
  }

  /* ── 음성(TTS) ────────────────────────────────────────────────────────── */
  function koVoice() {
    try {
      var vs = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      var pick = null;
      for (var i = 0; i < vs.length; i++) {
        if (!/^ko([-_]|$)/i.test(vs[i].lang || '')) continue;
        if (!pick) pick = vs[i];
        if (/Yuna|Heami|Google/i.test(vs[i].name || '')) return vs[i];
      }
      return pick;
    } catch (e) { return null; }
  }
  function stopSpeak() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    S.utter = null;
    var b = $('gt-brief');
    if (b) b.classList.remove('speaking');
  }
  function speakText(text, onEnd) {
    var fin = function () { try { if (onEnd) onEnd(); } catch (e) {} };
    if (!text || muted()) { fin(); return false; }
    if (!soundOn()) { fin(); return false; }
    try {
      if (!window.speechSynthesis) { fin(); return false; }
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.98;
      u.pitch = 1.03;
      u.volume = 1;
      var v = koVoice();
      if (v) u.voice = v;
      var started = false;
      u.onstart = function () {
        started = true;
        S.pending = false;
        var el = $('gt-brief');
        if (el) el.classList.add('speaking');
      };
      u.onend = function () { S.utter = null; var el = $('gt-brief'); if (el) el.classList.remove('speaking'); fin(); };
      u.onerror = function () { S.utter = null; var el = $('gt-brief'); if (el) el.classList.remove('speaking'); fin(); };
      S.utter = u;
      window.speechSynthesis.speak(u);
      /* 자동재생 정책으로 말이 시작되지 않으면 — 첫 터치 때 다시 시도한다 */
      setTimeout(function () {
        if (!started && S.on && S.utter === u) S.pending = true;
      }, 520);
      return true;
    } catch (e2) { fin(); return false; }
  }

  /* ── 자막 타자기 ──────────────────────────────────────────────────────── */
  function paintBar(pct) {
    var b = $('gb-bar-i');
    if (b) b.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }
  function typeLines(host, text, msPerChar, done) {
    var full = String(text || '');
    var shown = 0;
    host.innerHTML = '';
    var line = document.createElement('span');
    line.className = 'gb-line';
    host.appendChild(line);
    var t0 = Date.now();
    clearInterval(S.timer);
    S.timer = setInterval(function () {
      var target = Math.min(full.length, Math.floor((Date.now() - t0) / msPerChar) + 1);
      if (target !== shown) {
        shown = target;
        line.textContent = full.slice(0, shown);
        paintBar((shown / Math.max(1, full.length)) * 100);
      }
      if (shown >= full.length) {
        clearInterval(S.timer); S.timer = 0;
        try { if (done) done(); } catch (e) {}
      }
    }, 40);
  }

  /* ── 슬라이드 그리기 ──────────────────────────────────────────────────── */
  function slideText(it) {
    var body = String(it.body || '').replace(/\s+/g, ' ').trim();
    var cut = body.length > SUB_MAX;
    if (cut) body = body.slice(0, SUB_MAX).replace(/\s+\S*$/, '') + '…';
    return { body: body, cut: cut };
  }
  function render() {
    var it = S.items[S.i];
    if (!it) { end(); return; }
    var box = $('gt-brief');
    if (!box) return;
    box.classList.remove('done');
    var isAd = it.kind === 'ad';
    var tag = $('gb-tag'), who = $('gb-who'), step = $('gb-step');
    var tagTx = isAd ? '광고' : (it.target === 'driver' ? '기사 공지' : (it.target === 'customer' ? '고객 공지' : '공지'));
    if (tag) {
      tag.className = 'gb-tag' + (isAd ? ' ad' : '');
      tag.innerHTML = (isAd ? SVG.mega : SVG.bell) + '<span id="gb-tag-tx">' + esc(tagTx) + '</span>';
    }
    if (who) who.textContent = isAd ? '레키가 광고를 소개합니다' : '레키가 공지를 알려 드립니다';
    if (step) step.textContent = (S.i + 1) + ' / ' + S.items.length;
    var ttl = $('gb-ttl'), sub = $('gb-sub');
    if (ttl) ttl.textContent = it.title;
    var tx = slideText(it);
    if (sub) {
      sub.innerHTML = '<span class="gb-line"></span>' + (tx.cut ? '<span class="gb-more">자세한 내용은 앱의 공지 창에서 볼 수 있어요</span>' : '');
    }
    paintBar(0);
    var spoken = it.title + (tx.body ? '. ' + tx.body.replace(/…$/, '') : '');
    var lineEl = sub ? sub.querySelector('.gb-line') : null;
    var speechDone = false, typeDone = false;
    var finish = function () {
      if (!speechDone || !typeDone) return;
      var b = $('gt-brief');
      if (b) b.classList.add('done');
      paintBar(100);
    };
    /* 음성이 나면 말 속도에 맞춰, 무음(회의 모드 포함)이면 읽을 수 있는 속도로 찍는다 */
    var willSpeak = !muted() && soundOn();
    var bodyLen = Math.max(8, String(tx.body || it.title).length);
    var msPerChar = willSpeak ? Math.max(20, Math.min(50, 5200 / bodyLen)) : 32;
    if (lineEl) {
      typeLines(lineEl, tx.body || it.title, msPerChar, function () { typeDone = true; finish(); });
    } else { typeDone = true; }
    speakText(spoken, function () {
      speechDone = true;
      /* 말이 끝나면 자막도 끝까지 보여 준다 */
      clearInterval(S.timer); S.timer = 0;
      if (lineEl) lineEl.textContent = tx.body || it.title;
      paintBar(100);
      typeDone = true;
      finish();
    });
  }

  /* ── 시작 / 확인 / 끝 ─────────────────────────────────────────────────── */
  function start() {
    if (S.on || !S.items.length) return false;
    if (!build()) return false;
    var g = gate();
    if (!g) return false;
    S.on = true; S.done = false; S.i = 0;
    g.classList.add('rk-brief-on');
    var scr = $('gt-scr');
    if (scr) scr.classList.add('rk-brief-live');
    var v = $('gt-vid');
    if (v) { try { v.pause(); v.muted = true; } catch (e) {} }
    var box = $('gt-brief');
    if (box) { box.hidden = false; void box.offsetWidth; box.classList.add('on'); }
    lockVol();
    bindTouch();
    render();
    return true;
  }
  function confirm() {
    var it = S.items[S.i];
    if (!it) { end(); return false; }
    /* 확인 기록 — 서버(KV)에 확인 건수·시각을 남긴다(실패해도 화면은 넘어간다) */
    try {
      fetch(RK_API + '/api/ack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: it.id, kind: it.kind }),
        keepalive: true
      }).then(function (r) { return r.json(); })
        .then(function (j) { try { if (j && j.ok) window.rkAckLocalAdd && window.rkAckLocalAdd(it.id, j.n); } catch (e0) {} })
        ['catch'](function () {});
    } catch (e1) {}
    markSeen(it.id);
    stopSpeak();
    S.i++;
    if (S.i < S.items.length) { render(); return false; }
    end();
    return false;
  }
  function end() {
    if (!S.on) { unlockVol(); return false; }
    S.on = false; S.done = true;
    stopSpeak();
    clearInterval(S.timer); S.timer = 0;
    var g = gate();
    if (g) g.classList.remove('rk-brief-on');
    var scr = $('gt-scr');
    if (scr) scr.classList.remove('rk-brief-live');
    var box = $('gt-brief');
    if (box) { box.classList.remove('on', 'done', 'speaking'); box.hidden = true; }
    unlockVol();
    var v = $('gt-vid');
    if (v) {
      try {
        var snd = false;
        try { snd = !!(window.rkGateSoundOn && window.rkGateSoundOn()); } catch (eS) {}
        if (muted() || !snd) v.muted = true;
        else { v.muted = false; try { v.volume = 0.9; } catch (eVol) {} }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } catch (e2) {}
    }
    try { if (window.rkGateSoundPaint) window.rkGateSoundPaint(); } catch (eP) {}
    /* 확인하지 않은 항목은 이번 실행에서 더 붙잡지 않는다 — 다음에 앱을 열 때 다시 */
    S.items = [];
    S.i = 0;
    return false;
  }
  function pauseForGate() {
    if (!S.on) return;
    stopSpeak();
    clearInterval(S.timer); S.timer = 0;
    S.on = false;
    var g = gate();
    if (g) g.classList.remove('rk-brief-on');
    var box = $('gt-brief');
    if (box) { box.classList.remove('on', 'speaking'); box.hidden = true; }
    unlockVol();
    S.items = S.items.slice(S.i);   /* 확인하지 않은 항목은 다음에 다시 */
    S.i = 0;
  }

  /* 첫 터치 — 자동재생 정책에 막혔던 음성을 그 순간 다시 시작한다 */
  function bindTouch() {
    if (S.bound) return;
    S.bound = true;
    document.addEventListener('pointerdown', function () {
      if (!S.on || !S.pending) return;
      S.pending = false;
      var it = S.items[S.i];
      if (!it) return;
      var tx = slideText(it);
      speakText(it.title + (tx.body ? '. ' + tx.body.replace(/…$/, '') : ''), null);
    }, true);
  }

  /* ── 대문이 열릴 때마다 ───────────────────────────────────────────────── */
  function maybeShow() {
    if (!gateOpen() || S.on) return;
    if (!build()) return;
    if (!S.ready) { collect(function () { if (S.items.length) setTimeout(start, 120); }); return; }
    if (!S.items.length) {
      /* 새 공지·광고가 올라왔을 수 있으니 이번 실행에서 한 번만 다시 본다 */
      /* 서버 KV 반영이 몇 초 늦을 때가 있어 두어 번 더 확인한다 */
      if (S.refreshed < 3) {
        S.refreshed++;
        var wait = S.refreshed === 1 ? 250 : 2400;
        setTimeout(function () { collect(function () { if (S.items.length) start(); }, true); }, wait);
      }
      return;
    }
    start();
  }

  function bindGate() {
    var g = gate();
    if (!g || g.__rkBriefObs) return !!g;
    g.__rkBriefObs = 1;
    try {
      new MutationObserver(function () {
        if (g.hidden) pauseForGate();
        else setTimeout(maybeShow, 2500);   /* 대문 오프닝(약 2.4초) 뒤에 브리핑 */
      }).observe(g, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
    if (!g.hidden) setTimeout(maybeShow, 700);
    return true;
  }

  /* ── 밖에 내주는 손잡이 ───────────────────────────────────────────────── */
  window.rkBriefActive = function () { return !!S.on; };
  window.rkBriefShow = function () { return maybeShow(); };
  window.rkBriefState = function () { return { on: S.on, i: S.i, n: S.items.length, ready: S.ready, ids: S.items.map(function (x) { return x.id; }) }; };

  var boot = setInterval(function () {
    if (!gate()) return;
    clearInterval(boot);
    bindGate();
  }, 120);
  setTimeout(function () { try { clearInterval(boot); } catch (e) {} }, 25000);
})();
