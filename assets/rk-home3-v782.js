/* ══════════════════════════════════════════════════════════════════════════
   v782 — 첫 화면 3층 단순화 · 기본 2분할(3D 레키 + 내 위치 CCTV) · 원터치 직행
          + 레키 1:1 대화방 실기기 제보 2건(레키 두 마리 겹침 · 🌐 단추가 [3 확인] 을 덮음)

   사장님 확정(2026-12-17 16:58~17:13)
     "앱 첫 화면 이용자의 입장에서 봐야 하거든" → 첫 화면 3층
       1층 : 맨 위 큰 모니터 1개 — 기본은 2분할(놀고 있는 3D 레키 | 내 위치 CCTV)
             3D 레키 칸을 톡 하면 곧바로 레키 1:1 대화모드("말로 다한다")
             LIVE TV 전체화면에서 16:9 영상이 잘리지 않게 · [⛶] 와 % 표시 겹침 0
       2층 : 가운데 대표 6칸만 (고정 탭 · 가로 막대바는 그대로, 나머지는 [앱 전체])
       3층 : 맨 아래 검색 + [앱 전체] + 🌐 언어 — 한 줄로
     "실행은 자동실행 버튼 안누르고 바로 실행 되게하자" → 메뉴·칩 톡 = 그 자리에서 실행
     "방에 들어오면 1.2.3.을 다 보여주고 중앙버튼 누르면 양쪽으로 흩어지게" → 1·2·3 포트폴리오
     실기기 캡처(17:34) — 대화방 위 레키가 두 마리로 겹침 · 🌐 ENG 가 [3 확인] 을 덮음
   이모지 금지 — 그림문자는 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkHome3V782) return;
  global.__rkHome3V782 = 1;
  var V = '782';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function toast(t) { try { if (global.setToast) global.setToast(t); } catch (e) {} }

  var SVG = {
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.2 9h17.6M3.2 15h17.6"/><path d="M12 3c2.4 2.6 3.6 5.6 3.6 9s-1.2 6.4-3.6 9c-2.4-2.6-3.6-5.6-3.6-9S9.6 5.6 12 3z"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 8 12l6.5 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5 16 12l-6.5 7"/></svg>',
    swing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h9"/><path d="M7.5 5 4.5 8l3 3"/><path d="M20 16h-9"/><path d="M16.5 13l3 3-3 3"/></svg>',
    rekki: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 16.4V9.2h6.2l2.1 2.4h8.5v4.8z"/><circle cx="8" cy="18.2" r="1.7"/><circle cx="17" cy="18.2" r="1.7"/><path d="M6.4 11.6h1.6"/></svg>'
  };

  /* ── 1층 ① 3D 레키 칸 ─────────────────────────────────────────────────── */
  var CLIP_ORDER = ['idle-listen', 'happy', 'music', 'perk-up', 'idle-low'];
  var clipIx = 0, clipTimer = 0, paneReady = 0;

  function clipSrc(k, fmt) {
    try { if (typeof global.RK3D_SRC === 'function') return global.RK3D_SRC(k, fmt); } catch (e) {}
    return 'assets/rekki-3d-' + k + '.' + (fmt || 'webm') + '?v=' + V;
  }
  function paneHtml() {
    var fmt = 'webm';
    try { var RK = global.rkRekki3D; if (RK && RK.mp4) fmt = 'mp4'; else if (global.RK3D && global.RK3D.state && global.RK3D.state().alpha === false) fmt = 'mp4'; } catch (e0) {}
    return '<div class="rkla-live-pane rk3d-pane' + (fmt === 'mp4' ? ' rkh3-card' : '') + '" data-pane="rk3d" data-slot="0" role="button" tabindex="0"'
      + ' aria-label="3D 레키 — 톡 하면 레키와 1:1 대화를 시작합니다">'
      + '<div class="rkh3-stage" aria-hidden="true">'
      + '<video class="rkh3-v" id="rkh3-v" muted loop autoplay playsinline preload="auto"'
      + ' src="' + clipSrc('idle-listen', fmt) + '" aria-hidden="true"></video>'
      + '<span class="rkh3-spark s1"></span><span class="rkh3-spark s2"></span><span class="rkh3-spark s3"></span>'
      + '<span class="rkh3-bubble">톡 하면 레키와 1:1 대화</span>'
      + '</div>'
      + '<span class="rkla-live-live rkh3"><i></i>3D 레키</span>'
      + '<button type="button" class="rkla-live-exp" data-rkl="fill" data-pane-k="rk3d" aria-label="3D 레키 화면 가득 채우기">' + SVG.big + '</button>'
      + '</div>';
  }

  function playClip(k) {
    var v = $('rkh3-v');
    if (!v) return;
    var fmt = v.getAttribute('src') && /\.mp4/.test(v.getAttribute('src')) ? 'mp4' : 'webm';
    if (v.getAttribute('data-k') === k) { try { if (v.paused) v.play().catch(function () {}); } catch (e) {} return; }
    try {
      v.setAttribute('data-k', k);
      v.preload = 'auto';
      v.src = clipSrc(k, fmt);
      try { v.load(); } catch (e1) {}
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    } catch (e2) {}
  }
  /* 지겹지 않게 — 대기·신남·음악·귀쫑긋·시무룩을 조금씩 섞어 가며 논다 */
  function cycleClips() {
    if (clipTimer) { try { clearInterval(clipTimer); } catch (e) {} clipTimer = 0; }
    clipTimer = setInterval(function () {
      var host = $('rk3d') || q('#rkla-live-panes [data-pane="rk3d"]');
      if (!host || !document.body.contains(host) || host.hidden) return;
      clipIx = (clipIx + 1) % CLIP_ORDER.length;
      playClip(CLIP_ORDER[clipIx]);
    }, 7200);
    try { playClip(CLIP_ORDER[clipIx]); } catch (e0) {}
  }

  function ensurePane() {
    var box = $('rkla-live-panes');
    if (!box) return false;
    /* 모니터가 다시 그려지면(rklaLive.mount) 내가 만든 칸은 지워지고 앱 카드 칸이 생긴다 → 걷어낸다 */
    qa('.rkla-live-pane-app[data-pane="rk3d"]', box).forEach(function (n) { try { n.remove(); } catch (e) {} });
    if (!q('[data-pane="rk3d"]', box)) {
      try { box.insertAdjacentHTML('afterbegin', paneHtml()); } catch (e2) { return false; }
    }
    var pane = q('[data-pane="rk3d"]', box);
    if (!pane) return false;
    if (!paneReady || pane.getAttribute('data-rkh3') !== V) {
      pane.setAttribute('data-rkh3', V);
      /* 칸 본문 톡 = 곧바로 1:1 대화 (확대 단추는 그대로) */
      pane.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('.rkla-live-exp')) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) { try { ev.stopImmediatePropagation(); } catch (e2) {} }
        openTalk();
      }, true);
      pane.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTalk(); }
      });
      paneReady = 1;
    }
    /* 채널 줄에 3D 레키 단추 */
    var chips = $('rkla-live-chips');
    if (chips && !q('[data-k="rk3d"]', chips)) {
      try {
        chips.insertAdjacentHTML('afterbegin',
          '<button type="button" class="rkla-live-chip rkh3-chip" data-rkl="pick" data-k="rk3d" aria-pressed="false">'
          + SVG.rekki + '<span>3D 레키</span></button>');
      } catch (e3) {}
    }
    cycleClips();
    return true;
  }

  function openTalk() {
    try { if (typeof global.rkVsOpen === 'function') { global.rkVsOpen(); return true; } } catch (e) {}
    try { if (typeof global.rkVsGo === 'function') { global.rkVsGo(); return true; } } catch (e1) {}
    try { if (global.rklaRunApp) { global.rklaRunApp('talk'); return true; } } catch (e2) {}
    try { if (global.rklaLive && global.rklaLive.pick) global.rklaLive.pick('talk'); return true; } catch (e3) {}
    return false;
  }

  /* ── 1층 ② 기본 2분할 · 원터치 직행 ───────────────────────────────────── */
  var PANE = {
    tv: 1, now: 1, yt: 1, shorts: 1, rk3d: 1, radio: 1, movie: 1, promo: 1, ad: 1,
    ytn: 1, yonhap: 1, kbs: 1
  };
  var RUNNING = 0, defaultDone = 0, userTouched = 0;

  function liveOn() { try { return !!(global.rklaLive && global.rklaLive.state && global.rklaLive.state().mounted); } catch (e) { return false; } }

  function applyDefaultSplit() {
    if (!liveOn()) return false;
    ensurePane();
    var st = null;
    try { st = global.rklaLive.state(); } catch (e) {}
    if (!st) return false;
    var isDefault = st.order.length === 1 && st.order[0] === 'tv';
    if (!defaultDone && !userTouched) {
      defaultDone = 1;
      if (isDefault) {
        try { global.rklaLive.pick('rk3d'); global.rklaLive.pick('now'); } catch (e2) {}
        return true;
      }
    }
    /* 칸이 다시 그려진 경우 — 순서에 3D 레키가 있는데 칸이 숨어 있으면 그 칸을 다시 보이게 */
    if (st.order.indexOf('rk3d') >= 0) {
      var pane = q('#rkla-live-panes [data-pane="rk3d"]');
      if (pane && pane.hidden) { try { global.rklaLive.pick('rk3d'); } catch (e3) {} }
    }
    /*「3D 레키 | 내 위치」 두 칸이면 좌우 2분할 */
    var box = $('rkla-live-panes');
    if (box) {
      var two = st.order.length === 2 && st.order.indexOf('rk3d') >= 0 && !st.full;
      box.classList.toggle('rkh3-two', !!two);
    }
    return false;
  }

  /* 메뉴·칩을 누르면 중간 [바로 가기 실행] 없이 그 자리에서 실행 */
  function wrapPick() {
    var L = global.rklaLive;
    if (!L || typeof L.pick !== 'function' || L.pick.__rkh3) return;
    var P = L.pick;
    var NP = function (k) {
      var key = String(k == null ? '' : k);
      if (key === 'rk3d') { ensurePane(); userTouched = 1; return P.apply(this, arguments); }
      if (key && !PANE[key] && !RUNNING && typeof global.rklaRunApp === 'function') {
        RUNNING = 1;
        var ok = false;
        try { ok = !!global.rklaRunApp(key); } catch (e) { ok = false; }
        RUNNING = 0;
        if (ok) return true;
      }
      return P.apply(this, arguments);
    };
    NP.__rkh3 = 1;
    L.pick = NP;
  }
  function wrapReset() {
    var L = global.rklaLive;
    if (!L || typeof L.reset !== 'function' || L.reset.__rkh3) return;
    var R = L.reset;
    var NR = function () {
      var r = R.apply(this, arguments);
      defaultDone = 0; userTouched = 0;
      try { setTimeout(applyDefaultSplit, 160); } catch (e) {}
      return r;
    };
    NR.__rkh3 = 1;
    L.reset = NR;
  }
  /* 손으로 채널을 고르면 기본 2분할로 되돌리지 않는다 */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#rkla-live-chips [data-rkl="pick"]') || t.closest('#rk-dock-bar [data-rkdoc]') || t.closest('#rkdo-bar')) userTouched = 1;
  }, true);

  /* ── 2층 대표 6칸 · 3층 1줄 · 앱 개수 ─────────────────────────────────── */
  function appCount() {
    try { if (global.rkLauncher753 && global.rkLauncher753.apps) return global.rkLauncher753.apps().length; } catch (e) {}
    try { if (global.RKDOCK && global.RKDOCK.apps) return global.RKDOCK.apps().length; } catch (e1) {}
    return 0;
  }
  function paintBottom() {
    /* 3층 — 검색 + [앱 전체] + 🌐 언어 한 줄 */
    var bottom = q('#rkla .rkla-bottom');
    if (bottom && !$('rkh3-lang')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'rkh3-lang';
      b.setAttribute('aria-label', '언어 바꾸기 — English · 中文 · 日本語 · Tiếng Việt');
      b.innerHTML = SVG.globe + '<span class="lc">한국어</span>';
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var real = $('rkpb-lang-btn');
        if (real) { try { real.click(); return; } catch (e) {} }
        if (global.RK_PUB && global.RK_PUB.setLang) global.RK_PUB.setLang(global.RK_PUB.lang() === 'ko' ? 'en' : 'ko');
      });
      bottom.appendChild(b);
    }
    paintLangLabel();
    /* 검색 줄 — 실제 앱 개수로 */
    var n = appCount();
    if (n > 0) {
      qa('#rkla .rkla-searchpill > span').forEach(function (sp) {
        var want = '앱 검색 · ' + n + '개 앱을 이름으로 찾기';
        if (sp.textContent.replace(/\s+/g, ' ').trim() !== want) {
          sp.innerHTML = '<b>앱 검색</b> · ' + n + '개 앱을 이름으로 찾기';
        }
      });
      qa('#rkla .rkla-drawer input#rkla-q, #rkla input#rkla-q').forEach(function (inp) {
        var ph = inp.getAttribute('placeholder') || '';
        if (ph.indexOf('앱 검색') === 0 && ph.indexOf('이름 · 키워드') < 0) {
          inp.setAttribute('placeholder', '앱 검색 — 이름 · 키워드로 바로 찾기 (예: CCTV, 요금, 노래)');
        }
      });
      var fn = q('#rkla .rkla-dr-footnote');
      if (fn && fn.textContent.indexOf('63') >= 0) fn.textContent = fn.textContent.replace(/63/g, String(n));
    }
    /* 2층 — 안내 문구를 6칸에 맞춘다 */
    qa('#rkla .rkla-home-wrap .rkla-sec-hd > span').forEach(function (sp) {
      var t = sp.textContent || '';
      if (t.indexOf('길게 누르거나') >= 0) sp.textContent = '대표 6칸 · 나머지는 [앱 전체]';
      else if (t.indexOf('아이콘·폴더를 눌러 열기') >= 0) sp.textContent = '대표 6칸 · 나머지는 [앱 전체]';
    });
  }
  function paintLangLabel() {
    var b = $('rkh3-lang');
    if (!b) return;
    var real = $('rkpb-lang-btn');
    var code = real ? (real.getAttribute('data-lang') || 'ko') : 'ko';
    var lab = code === 'ko' ? '한국어' : (code === 'en' ? 'ENG' : code === 'zh' ? '中文' : code === 'ja' ? '日本語' : code === 'vi' ? 'VI' : String(code).toUpperCase());
    var sp = q('.lc', b);
    if (sp && sp.textContent !== lab) sp.textContent = lab;
    b.classList.toggle('on', code !== 'ko');
  }

  /* ── 대화방 ① 레키는 한 마리만 · ③ 🌐 는 머리줄로 ─────────────────────── */
  function roomOpen() { var v = $('rk-vs'); return !!(v && !v.hidden); }
  var CLIP_IDLE = 0;

  function roomSync() {
    var vs = $('rk-vs');
    if (!vs) return;
    var btn = $('rkpb-lang-btn');
    var head = q('#rk-vs .vs-head');
    if (!roomOpen()) {
      CLIP_IDLE = 0;
      if (btn && btn.classList.contains('rkh3-inhead')) {
        btn.classList.remove('rkh3-inhead');
        var hd = q('#rkla .rkla-hd-r');
        if (hd && btn.parentNode !== hd) { try { hd.insertBefore(btn, hd.firstChild); } catch (e0) {} }
      }
      if (vs.classList.contains('rkh3-clip') || vs.classList.contains('rkh3-2d')) {
        vs.classList.remove('rkh3-clip', 'rkh3-2d');
        qa('.rkh3-win, .rkh3-lose', vs).forEach(function (n) { n.classList.remove('rkh3-win', 'rkh3-lose'); });
      }
      return;
    }
    /* ③ 🌐 ENG 가 [3 확인] 칩을 덮지 않게 — 머리줄(음소거·이력·닫기 옆)로 올린다 */
    if (btn && head) {
      if (!btn.classList.contains('rkh3-inhead')) btn.classList.add('rkh3-inhead');
      if (btn.parentNode !== head) {
        var hist = $('vs-hist-btn');
        try { if (hist && hist.parentNode === head) head.insertBefore(btn, hist); else head.appendChild(btn); } catch (e1) {}
      }
    }
    /* ① 3D 클립은 한 편만 · 2D 그림은 클립이 살아 있는 동안 완전히 숨긴다 */
    var face = $('vs-face') || vs;
    var clips = qa('#rk-vs video.vs-hero-3d, #rk-vs video.gt-rk-v');
    var win = null;
    /* 출동 클립(.vs-dp)이 먼저, 그다음 지금 켜진 상태 클립 */
    for (var i = 0; i < clips.length; i++) {
      var c = clips[i];
      if (!(c.classList.contains('on') || c.classList.contains('is-on'))) continue;
      if (c.classList.contains('vs-dp')) { win = c; break; }
      if (!win) win = c;
    }
    /* 실제로 그려지는 한 편 — 켜져 있고 «흘러가는» 클립(준비 중이어도 그 클립을 따라간다) */
    var drawn = null;
    if (win) { try { if (!win.paused) drawn = win; } catch (e2) {} }
    if (!drawn) {
      for (var j = 0; j < clips.length; j++) {
        var d = clips[j];
        if (!(d.classList.contains('on') || d.classList.contains('is-on'))) continue;
        try { if (!d.paused) { drawn = d; break; } } catch (e3) {}
      }
    }
    /* 바로 2D 로 돌아가지 않고 두 번(약 1.8초) 클립이 없을 때만 — 전환 순간의 깜박임·겹침 0 */
    if (drawn) CLIP_IDLE = 0;
    else CLIP_IDLE = (CLIP_IDLE || 0) + 1;
    var live = drawn || (CLIP_IDLE < 2 && vs.classList.contains('rkh3-clip') ? win : null);
    if (live) {
      vs.classList.add('rkh3-clip');
      vs.classList.remove('rkh3-2d');
      for (var k = 0; k < clips.length; k++) {
        var v = clips[k];
        if (v === live) {
          v.classList.add('rkh3-win');
          v.classList.remove('rkh3-lose');
        } else {
          v.classList.add('rkh3-lose');
          v.classList.remove('rkh3-win');
          try { if (!v.paused) v.pause(); } catch (e4) {}
        }
      }
    } else {
      vs.classList.add('rkh3-2d');
      vs.classList.remove('rkh3-clip');
      qa('.rkh3-win', vs).forEach(function (n) { n.classList.remove('rkh3-win'); });
    }
    /* 경광등이 위에서 잘리던 것 — 무대 위쪽 여백 */
    if (face && face.style && !face.style.paddingTop) { try { face.style.paddingTop = '4px'; } catch (e5) {} }
  }

  /* ── 1·2·3 포트폴리오 (2분할 · 3분할 · 4채널) ─────────────────────────── */
  var PF = { built: 0, spread: 0 };
  function splitAPI() { try { return global.rkSplit || null; } catch (e) { return null; } }
  function pfApply(lay) {
    var S = splitAPI();
    try {
      if (lay === 's2' && S && S.two) S.two();
      else if (lay === 's3' && S && S.three) S.three();
      else if (lay === 'ch4' && S && S.ch4) S.ch4();
    } catch (e) {}
    paintPfSel(lay);
  }
  function paintPfSel(lay) {
    qa('#rkh3-pf .pf-card').forEach(function (c) { c.classList.toggle('sel', c.getAttribute('data-lay') === lay); });
  }
  function buildPf() {
    if (PF.built) return;
    PF.built = 1;
    var d = document.createElement('div');
    d.id = 'rkh3-pf';
    d.className = 'fold';
    d.setAttribute('role', 'group');
    d.setAttribute('aria-label', '화면 구성 1·2·3 — 가운데 단추를 누르면 양옆으로 펼쳐집니다');
    d.innerHTML =
        '<button type="button" class="pf-card" data-lay="s2" aria-label="1 — 2분할 (레키 | 나)">'
      + '<span class="pf-ico"></span><b>1 · 2분할</b><i>레키 | 나</i></button>'
      + '<button type="button" class="pf-mid" aria-label="1·2·3 펼치기 / 접기">' + SVG.swing + '</button>'
      + '<button type="button" class="pf-card" data-lay="s3" aria-label="2 — 3분할 (문서 위 · 레키 | 나)">'
      + '<span class="pf-ico"></span><b>2 · 3분할</b><i>문서 위</i></button>'
      + '<button type="button" class="pf-card" data-lay="ch4" aria-label="3 — 4채널 (채널 4 + 레키 | 나)">'
      + '<span class="pf-ico"></span><b>3 · 4채널</b><i>채널 4</i></button>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var mid = t.closest('.pf-mid');
      if (mid) {
        ev.preventDefault(); ev.stopPropagation();
        PF.spread = !PF.spread;
        d.classList.toggle('fold', !PF.spread);
        try { mid.innerHTML = PF.spread ? SVG.left : SVG.swing; } catch (e0) {}
        return;
      }
      var card = t.closest('.pf-card');
      if (card) {
        ev.preventDefault(); ev.stopPropagation();
        pfApply(card.getAttribute('data-lay'));
      }
    }, true);
  }
  function pfSync() {
    var d = $('rkh3-pf');
    if (!roomOpen()) { if (d) d.classList.remove('on'); return; }
    buildPf();
    d = $('rkh3-pf');
    if (!d) return;
    var lay = 's2';
    try { var S = splitAPI(); var st = S && S.state ? S.state() : null; if (st && st.lay) lay = st.lay; } catch (e) {}
    if (lay === 'ch4' || lay === 'c4') lay = 'ch4';
    else if (lay === 's3' || lay === 'c3' || lay === 'doc') lay = 's3';
    else lay = 's2';
    paintPfSel(lay);
    if (!d.classList.contains('on')) {
      d.classList.add('on');
      /* 방에 들어오면 한 창에 1·2·3 을 겹쳐 보여 준다 */
      PF.spread = 0;
      d.classList.add('fold');
      var mid = q('.pf-mid', d); if (mid) mid.innerHTML = SVG.swing;
    }
  }

  /* ── 첫 화면이 그려질 때마다 손본다 ───────────────────────────────────── */
  var tickTimer = 0, ticking = 0, schedT = 0;
  function tick() {
    if (ticking) return;                 /* 스스로 낸 변화로 다시 돌지 않게(무한 반복·메모리 폭주 방지) */
    ticking = 1;
    try {
      try { wrapPick(); } catch (e0) {}
      try { wrapReset(); } catch (e1) {}
      try { ensurePane(); } catch (e2) {}
      try { applyDefaultSplit(); } catch (e3) {}
      try { paintBottom(); } catch (e4) {}
      try { roomSync(); } catch (e5) {}
      try { pfSync(); } catch (e6) {}
    } finally { ticking = 0; }
  }
  /* 화면이 새로 그려지면 300ms 모아서 한 번만 */
  function schedule() {
    if (schedT) return;
    schedT = setTimeout(function () { schedT = 0; tick(); }, 300);
  }
  function start() {
    tick();
    if (tickTimer) return;
    tickTimer = setInterval(tick, 900);
    [60, 240, 600, 1200, 2200, 3600].forEach(function (ms) { setTimeout(tick, ms); });
    /* 대문·모니터·대화방이 새로 그려지면 곧바로 */
    try {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    } catch (eMO) {}
  }

  global.RK_HOME3 = {
    version: V,
    pane: function () { return q('#rkla-live-panes [data-pane="rk3d"]'); },
    defaultSplit: function () { defaultDone = 0; userTouched = 0; tick(); return true; },
    talk: openTalk,
    sync: tick,
    room: function () { try { return { open: roomOpen(), one: q('#rk-vs').className, win: (q('#rk-vs .rkh3-win') || {}).id || '', clips: qa('#rk-vs video.vs-hero-3d').length }; } catch (e) { return null; } },
    pf: function (spread) { var d = $('rkh3-pf'); if (!d) return false; PF.spread = !!spread; d.classList.toggle('fold', !PF.spread); return true; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  setTimeout(start, 1500);
})(window);
