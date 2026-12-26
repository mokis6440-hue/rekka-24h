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
  /* v786(사장님 지시 2026-12-17 21:31 "레키 조금더 동작을 많이 하도록") —
     가만히 있을 때도 rekki-3d-loops 클립이 몇 초마다 자연스럽게 번갈아 움직인다.
     (기존에는 tick 마다 타이머를 새로 걸어 실제로는 한 번도 돌지 않았다 — 늘 idle-listen) */
  var CLIP_ORDER = ['idle-listen', 'perk-up', 'happy', 'music', 'thinking', 'idle-low', 'empathy', 'sad', 'karaoke'];
  var clipIx = 0, clipTimer = 0, paneReady = 0, clipLast = 'idle-listen';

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
  /* 지겹지 않게 — 대기·신남·음악·생각·귀쫑긋·시무룩·공감·노래를 조금씩 섞어 가며 논다
     v786(사장님 지시 2026-12-17 21:31 "레키 조금더 동작을 많이 하도록") —
     기존에는 이 함수를 tick(0.9초)마다 다시 불러 타이머가 늘 새로 시작되며 한 번도 돌지 않았다
     (늘 idle-listen 한 편). 이제 «한 번만» 걸고, 같은 클립이 연달아 나오지 않게 골라
     5.2~7.8초 사이로 바꾼다. 대화방·출동 클립이 올라와 있을 때는 손대지 않는다. */
  function clipNext() {
    var host = $('rk3d') || q('#rkla-live-panes [data-pane="rk3d"]');
    if (host && document.body.contains(host) && !host.hidden) {
      var bus = false;
      try {
        var v = $('rkh3-v');
        if (v) { var k = v.getAttribute('data-k') || ''; if (/^dispatch|dp$|^talk/i.test(k)) bus = true; }
        var vs = $('rk-vs');
        if (vs && !vs.hidden) bus = true;
      } catch (e) {}
      if (!bus) {
        var i, tries = 0;
        do { i = Math.floor(Math.random() * CLIP_ORDER.length); tries++; }
        while (CLIP_ORDER[i] === clipLast && tries < 8);
        clipLast = CLIP_ORDER[i]; clipIx = i;
        playClip(CLIP_ORDER[i]);
      }
    }
    clipTimer = setTimeout(clipNext, 5200 + Math.floor(Math.random() * 2600));
  }
  function cycleClips() {
    if (clipTimer) return;                       /* 이미 돌고 있으면 그대로 둔다 */
    clipLast = CLIP_ORDER[clipIx] || 'idle-listen';
    try { playClip(clipLast); } catch (e0) {}
    clipTimer = setTimeout(clipNext, 5600);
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
      /* 칸 본문 톡 = 곧바로 1:1 대화 (확대 단추는 그대로)
         · 폰에서는 touchstart/touchend 뒤 click 이 씹히는 경우가 있어 세 길 모두 받는다(중복은 openTalk 가 막는다) */
      var down = null;
      pane.addEventListener('touchstart', function (ev) {
        var t = ev.touches && ev.touches[0];
        down = t ? { x: t.clientX, y: t.clientY, t: Date.now() } : null;
      }, { passive: true, capture: true });
      pane.addEventListener('touchend', function (ev) {
        var t = (ev.changedTouches && ev.changedTouches[0]) || null;
        if (down && t) {
          var dx = Math.abs(t.clientX - down.x), dy = Math.abs(t.clientY - down.y);
          if (dx + dy > 16) { down = null; return; }          /* 끌기·스크롤이면 대화방을 열지 않는다 */
        }
        down = null;
        var el = ev.target;
        if (el && el.closest && el.closest('.rkla-live-exp')) return;
        it(ev);
      }, { passive: false, capture: true });
      pane.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('.rkla-live-exp')) return;
        it(ev);
      }, true);
      function it(ev) {
        if (ev && ev.stopPropagation) { try { ev.stopPropagation(); } catch (e7) {} }
        if (ev && ev.stopImmediatePropagation) { try { ev.stopImmediatePropagation(); } catch (e8) {} }
        if (ev && ev.preventDefault) { try { ev.preventDefault(); } catch (e9) {} }
        openTalk();
      }
      pane.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTalk(); }
      });
      paneReady = 1;
    }
    /* 채널 줄에 3D 레키 · 4분할 단추 */
    var chips = $('rkla-live-chips');
    if (chips && !q('[data-k="rk3d"]', chips)) {
      try {
        chips.insertAdjacentHTML('afterbegin',
          '<button type="button" class="rkla-live-chip rkh3-quadchip" data-rkh3q="1" aria-pressed="false" aria-label="4분할 — CCTV · 전국관제 · 주변 카메라 · 레키">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.2" y="3.6" width="7.6" height="7.6" rx="1.6"/><rect x="13.2" y="3.6" width="7.6" height="7.6" rx="1.6"/><rect x="3.2" y="12.8" width="7.6" height="7.6" rx="1.6"/><rect x="13.2" y="12.8" width="7.6" height="7.6" rx="1.6"/></svg><span>4분할</span></button>'
          + '<button type="button" class="rkla-live-chip rkh3-chip" data-rkl="pick" data-k="rk3d" aria-pressed="false">'
          + SVG.rekki + '<span>3D 레키</span></button>');
        chips.addEventListener('click', function (ev) {
          var t = ev.target; if (!t || !t.closest) return;
          var b = t.closest('[data-rkh3q]'); if (!b) return;
          ev.preventDefault(); ev.stopPropagation();
          quadSet(!QD.on);
        }, true);
      } catch (e3) {}
    }
    /* 모니터가 다시 그려져 4분할 칸이 지워졌으면 다시 만든다 */
    if (QD.on && !$('rkh3-c-cctv')) { QD.built = 0; buildQuad(); var bx = $('rkla-live-panes'); if (bx) bx.classList.add('rkh3-quad'); cctvStart(); }
    cycleClips();
    return true;
  }

  function talkOpenNow() { var v = $('rk-vs'); return !!(v && !v.hidden); }
  var talkAt = 0;
  function openTalk() {
    var now = Date.now();
    if (now - talkAt < 600) return true;                    /* 같은 톡이 두 번 들어와도 한 번만 */
    talkAt = now;
    var ok = false;
    try { if (typeof global.rkVsOpen === 'function') { global.rkVsOpen(); ok = true; } } catch (e) {}
    if (!ok) { try { if (typeof global.openVoice === 'function') { global.openVoice(); ok = true; } } catch (e1) {} }
    if (!ok) { try { if (typeof global.rkTalkOpen === 'function') { global.rkTalkOpen(); ok = true; } } catch (e2) {} }
    if (!ok) { try { if (global.rklaRunApp) ok = !!global.rklaRunApp('talk'); } catch (e3) {} }
    if (!ok) { try { if (global.rklaLive && global.rklaLive.pick) { global.rklaLive.pick('talk'); ok = true; } } catch (e4) {} }
    /* 0.5초 뒤에도 방이 안 열렸으면(첫 호출이 씹힌 경우) 한 번 더 */
    setTimeout(function () {
      if (talkOpenNow()) return;
      try { if (typeof global.rkVsOpen === 'function') { global.rkVsOpen(); return; } } catch (e5) {}
      try { if (typeof global.openVoice === 'function') global.openVoice(); } catch (e6) {}
    }, 520);
    if (!ok) toast('레키 대화방을 열지 못했습니다 — 잠시 뒤 다시 눌러 주세요');
    return ok;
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
      var was = box.classList.contains('rkh3-two');
      box.classList.toggle('rkh3-two', !!two);
      if (was !== !!two) layoutFix(260);          /* 분할이 바뀌면 지도·영상을 다시 살린다 */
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
  var CLIP_IDLE = 0, STG_LAST = '';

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
      /* 사장님 캡처 19:01 — 지구본(SVG) + 이모지 🌐 가 겹쳐 두 개로 보이던 것 → 글자만 ENG */
      try {
        var lx = q('.rkpb-lcur', btn);
        if (lx) {
          var t = (lx.textContent || '').replace(/🌐/g, '').replace(/\s+/g, ' ').trim();
          if (!t) t = 'ENG';
          if (lx.textContent !== t) lx.textContent = t;
        }
      } catch (e2) {}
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
    /* 실제로 «그려지는» 한 편만 인정 — 흘러가고 있으면서 첫 그림이 준비된(readyState≥2) 클립.
       멈췄거나 아직 아무것도 못 그리는 클립만 있으면 2D 레키로 내려간다(빈 화면 0).
       사장님 실기기 제보 19:01 — 음성모드에서 레키가 아예 안 보이던 것 */
    var drawn = null;
    var playing = null;
    if (win && !win.paused) playing = win;
    if (!playing) {
      for (var j = 0; j < clips.length; j++) {
        var d = clips[j];
        if (!(d.classList.contains('on') || d.classList.contains('is-on'))) continue;
        if (!d.paused) { playing = d; break; }
      }
    }
    try { if (playing && playing.readyState >= 2) drawn = playing; } catch (e2) {}
    if (drawn) CLIP_IDLE = 0;
    else CLIP_IDLE = (CLIP_IDLE || 0) + 1;
    /* 흘러가는데 첫 그림이 아직이면 0.9초만 기다려 준다(그 사이엔 2D 레키가 바닥을 지킨다) */
    var live = drawn || (playing && CLIP_IDLE < 2 && vs.classList.contains('rkh3-clip') ? playing : null);
    /* 2D 레키 그림 — 클립이 확실히 그려질 때만 숨기고, 그 밖에는 «한 마리»로 남긴다.
       (옛 규칙들이 더 세게 숨겨도 이기도록 인라인 !important 로 직접 켜고 끈다) */
    var baseImg = $('vs-hero-img') || q('#rk-vs .vs-hero-img');
    function baseShow(on) {
      if (!baseImg || !baseImg.style) return;
      try {
        if (on) {
          /* 무대를 꽉 채우게 직접 박아 둔다 — 다른 규칙(마스크·폭·z-index)에 밀려 안 보이던 것 방지 */
          baseImg.style.setProperty('position', 'absolute', 'important');
          baseImg.style.setProperty('inset', '0', 'important');
          baseImg.style.setProperty('width', '100%', 'important');
          baseImg.style.setProperty('height', '100%', 'important');
          baseImg.style.setProperty('max-height', '100%', 'important');
          baseImg.style.setProperty('object-fit', 'contain', 'important');
          baseImg.style.setProperty('object-position', '50% 100%', 'important');
          baseImg.style.setProperty('z-index', '2', 'important');
          baseImg.style.setProperty('display', 'block', 'important');
          baseImg.style.setProperty('visibility', 'visible', 'important');
          baseImg.style.setProperty('opacity', '1', 'important');
        } else { baseImg.style.setProperty('display', 'none', 'important'); }
      } catch (eb) {}
    }
    if (live) {
      vs.classList.add('rkh3-clip');
      vs.classList.remove('rkh3-2d');
      baseShow(false);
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
      baseShow(true);
      qa('.rkh3-win', vs).forEach(function (n) { n.classList.remove('rkh3-win'); });
      for (var kk = 0; kk < clips.length; kk++) { try { clips[kk].classList.add('rkh3-lose'); } catch (e5) {} }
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
  var PF_MANUAL = 0;
  function pfSync() {
    var d = $('rkh3-pf');
    /* 대화방에 들어왔다고 1·2·3 카드를 자동으로 띄우지 않는다 — 대화창·입력창을 덮어
       화면이 비어 보이던 문제(사장님 캡처 19:01). RK_HOME3.pf() 로만 펼친다. */
    if (!PF_MANUAL) { if (d) d.classList.remove('on'); return; }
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

  /* ── 세 탭의 역할·분위기 (사장님 확정 19:14) ──────────────────────────
     유리 폴더 = 밝은 미니 위젯 + 돌발 1줄 · 레키 TV = 다크 네온 · 멀티 모니터 = 관제실 톤 */
  function styleOf() {
    try { if (global.rkLauncher753 && global.rkLauncher753.state) return global.rkLauncher753.state().style || ''; } catch (e) {}
    var r = $('rkla'); if (!r) return '';
    if (r.classList.contains('rkla-st-fan')) return 'fan';
    if (r.classList.contains('rkla-st-multi')) return 'multi';
    return 'folders';
  }
  function briefLine() {
    var host = $('rkla-live');
    if (!host || !host.parentNode) return;
    var el = $('rkh3-brief');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rkh3-brief';
      el.setAttribute('role', 'status');
      el.innerHTML = '<i class="d"></i><b>주변 돌발</b><span id="rkh3-brief-tx">확인 중…</span><button type="button" id="rkh3-brief-go">CCTV</button>';
      try { host.parentNode.insertBefore(el, host.nextSibling); } catch (e0) { return; }
      var go = el.querySelector('#rkh3-brief-go');
      if (go) go.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        try { if (global.rkCctvOpen) return global.rkCctvOpen({}); } catch (e) {}
        try { if (global.rklaLive && global.rklaLive.pick) global.rklaLive.pick('now'); } catch (e1) {}
      });
    }
    var st = styleOf();
    el.classList.toggle('on', st === 'folders');
    if (st !== 'folders') return;
    var tx = $('rkh3-brief-tx');
    if (!tx) return;
    var t = '';
    var ban = $('rk-inc-banner');
    if (ban && ban.classList.contains('on')) t = (ban.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) {
      try {
        var s = global.RK_PUB && global.RK_PUB.state ? global.RK_PUB.state() : null;
        if (s && s.inc) t = '관제 돌발 ' + s.inc + '건 · 전국 관제망 ' + (s.hubs || 0) + '곳';
        else if (s) t = '지금 돌발 없음 · 관제망 ' + (s.hubs || 0) + '곳 정상';
      } catch (e2) {}
    }
    if (!t) t = '지금 돌발 없음 · 내 주변 조용합니다';
    t = t.replace(/^돌발 소식이 있어요\s*/, '').slice(0, 60);
    if (tx.textContent !== t) tx.textContent = t;
  }
  /* ── 빠른 실행 줄 (v783f) ────────────────────────────────────────────────
     사장님 실기기 캡처(19:24): 떠 있던 [레키에게·정산·서류·4984] 바와 🌐 ENG 가
     «상황별 멀티 모니터» 15·16번 카드 제목을 덮던 것 → 모니터 «바로 아래» 일반 블록 줄로.
     [4채널 멀티] = 앱의 4분할 TV · [CCTV 5칸 보기] = 큰 화면 1 + 작은 화면 4 */
  function quadView() {
    var b = $('gt-b-multi');
    if (b) { try { b.click(); return true; } catch (e) {} }
    try {
      if (global.rkGateHold) global.rkGateHold(2600);
      if (global.rkVsOpen) global.rkVsOpen();
      if (global.rkTvLayout) global.rkTvLayout(4);
      if (global.rkTvOpen) global.rkTvOpen('main');
    } catch (e1) {}
    return false;
  }
  function roomView() {
    /* CCTV 5칸 보기 — 큰 화면 1 + 작은 화면 4로 바로 */
    try { if (global.rkGateHold) global.rkGateHold(2600); } catch (e0) {}
    var opened = false;
    try { if (global.rkCctvOpen) { global.rkCctvOpen({}); opened = true; } } catch (e) {}
    if (!opened) { toast('CCTV 관제판을 열지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); return false; }
    var roomOn = function () {
      try { return !!(global.rkRoomState && global.rkRoomState().on); } catch (e) { return false; }
    };
    var tries = 0;
    var go = function () {
      tries++;
      try { if (global.rkRoomSet && !roomOn()) global.rkRoomSet(true); } catch (e2) {}
      if (!roomOn() && tries < 8) setTimeout(go, 260);
    };
    setTimeout(go, 320);
    return true;
  }
  function qrowEl() {
    var top = q('#rk-gate .gt-top');
    if (!top) return null;
    var stage = q('.gt-stage', top);
    var row = $('rkh3-qrow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'rkh3-qrow';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', '빠른 실행 — CCTV 여러 칸 보기 · CCTV 5칸 보기 · 레키에게 · 정산 · 서류 · 4984');
      row.innerHTML =
          '<button type="button" class="rkh3-q" data-rkh3q="multi">4채널 멀티</button>'
        + '<button type="button" class="rkh3-q" data-rkh3q="room">CCTV 5칸 보기</button>';
      row.addEventListener('click', function (ev) {
        var t = ev.target; if (!t || !t.closest) return;
        var b = t.closest('[data-rkh3q]'); if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        var k = b.getAttribute('data-rkh3q');
        try { if (k === 'multi') quadView(); else if (k === 'room') roomView(); } catch (e0) {}
      }, true);
    }
    /* 모니터 바로 아래 — 무대 다음, 레키 인사 바 앞 */
    if (row.parentNode !== top || row.previousElementSibling !== stage) {
      try { top.insertBefore(row, stage ? stage.nextSibling : top.firstChild); } catch (e1) {}
    }
    return row;
  }
  /* 🌐 언어 단추 — 줄 안에 넣는다(화면 위에 떠서 카드를 덮지 않게).
     대화방 머리줄에 올라가 있을 때(roomSync)와 멀티를 나갈 때는 손대지 않는다. */
  function langDock(on) {
    if (!on) return;
    var b = $('rkpb-lang-btn'), row = $('rkh3-qrow');
    if (!b || !row) return;
    if (roomOpen()) return;
    if (b.parentNode !== row) { try { row.appendChild(b); } catch (e) {} }
    if (!b.classList.contains('rkh3-inrow')) b.classList.add('rkh3-inrow');
    /* 줄 안에서는 글자 폭을 아끼려고 앞의 🌐 그림문자를 뺀다(그림은 단추 안 SVG 가 맡는다) */
    try {
      var sp = q('.rkpb-lcur', b);
      if (sp && sp.textContent && sp.textContent.indexOf('\uD83C\uDF10') === 0) {
        sp.textContent = sp.textContent.replace(/^\uD83C\uDF10\s*/, '');
      }
    } catch (eS) {}
  }
  function ctrlBar() {
    var st = styleOf();
    var el = $('rkh3-ctrl');
    var row = $('rkh3-qrow');
    if (st !== 'multi') {
      if (el) el.classList.remove('on');
      if (row) row.classList.remove('on');
      try { langDock(false); } catch (eL0) {}
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'rkh3-ctrl';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', '상황실 빠른 단추 — 레키 · 정산 · 서류 · 관리자(잠금)');
      el.innerHTML =
          '<button type="button" class="pri" data-rkh3w="talk">' + SVG.rekki + '레키에게</button>'
        + '<button type="button" data-rkh3w="settle">정산</button>'
        + '<button type="button" data-rkh3w="docs">서류</button>'
        + '<button type="button" data-rkh3w="admin" aria-label="관리자 — 인증이 필요합니다">관리자</button>';
      el.addEventListener('click', function (ev) {
        var t = ev.target; if (!t || !t.closest) return;
        var b = t.closest('[data-rkh3w]'); if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        var k = b.getAttribute('data-rkh3w');
        try {
          if (k === 'talk') openTalk();
          else if (k === 'settle') { if (global.rkSettleOpen) global.rkSettleOpen(); else if (global.openAdminSheet) global.openAdminSheet(); }
          else if (k === 'docs') { if (global.openDocPick) global.openDocPick(); else if (global.openGuideSheet) global.openGuideSheet(); }
          else if (k === 'admin') { if (global.rkAdminWarn) global.rkAdminWarn(); else if (global.openAdminSheet) global.openAdminSheet(); }
        } catch (e0) {}
      }, true);
    }
    row = qrowEl();
    el.classList.add('on');
    /* 떠 있는 바 대신 줄 안에 들어간다 — 카드를 가리지 않는다 */
    if (row) {
      row.classList.add('on');
      if (el.parentNode !== row) { try { row.appendChild(el); } catch (eP) {} }
    }
    try { langDock(true); } catch (eL1) {}
  }

  /* ── 모니터 판이 바뀌면 «내 위치» 지도·영상을 다시 살린다 ─────────────────
     사장님 실기기 캡처(19:08~19:10) — 탭 전환·2분할 리사이즈 직후 내 위치 칸이 하얗게 비고,
     멀티 모니터 홍보영상이 검게 멈추던 것 */
  var FIXT = 0;
  var TILE_SWAP = 0;
  function mapFix() {
    try { if (global.RK_PUB && global.RK_PUB.nowMapFix) global.RK_PUB.nowMapFix(); } catch (e) {}
    try { global.dispatchEvent(new Event('resize')); } catch (e1) {}
    /* 타일이 하나도 안 그려지면(하얀 화면) 다른 지도 타일로 갈아 끼운다 — 사장님 캡처 19:08 */
    try {
      var host = $('rkpb-nowmap');
      if (host && host.offsetWidth > 40 && !TILE_SWAP) {
        var ts = host.querySelectorAll('img.leaflet-tile');
        var ok = 0, bad = 0;
        for (var i = 0; i < ts.length; i++) {
          if (ts[i].complete && ts[i].naturalWidth > 0) ok++; else if (ts[i].complete) bad++;
        }
        if (ts.length && ok === 0 && bad > 0) mapRetile();
      }
    } catch (e2) {}
  }
  function mapRetile() {
    var m = null;
    try { m = global.RK_PUB && global.RK_PUB.nowMap ? global.RK_PUB.nowMap() : null; } catch (e) {}
    if (!m || !global.L) return;
    TILE_SWAP = 1;
    try {
      for (var k in m._layers) {
        var l = m._layers[k];
        try { if (l && l._url) m.removeLayer(l); } catch (e0) {}
      }
      var urls = [
        'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png',
        'https://tile.openstreetmap.de/{z}/{x}/{y}.png'
      ];
      var lay = global.L.tileLayer(urls[0], { maxZoom: 19, crossOrigin: true, subdomains: 'abcd' });
      lay.on('tileerror', function () {
        try { m.removeLayer(lay); } catch (e1) {}
        if (TILE_SWAP < 2) { TILE_SWAP = 2; global.L.tileLayer(urls[1], { maxZoom: 19, crossOrigin: true }).addTo(m); }
      });
      lay.addTo(m);
      m.invalidateSize({ pan: false });
    } catch (e3) {}
  }
  function videoFix() {
    /* 모니터·대문 TV 영상이 «멈춘 채» 남아 있으면 조용히 다시 튼다(사용자가 일시정지한 것은 건드리지 않음) */
    var vids = qa('#rkla-live-panes video, #rk-tv611 video, #rk-gate .gt-rk-box video');
    for (var i = 0; i < vids.length; i++) {
      var v = vids[i];
      try {
        if (v.hidden || v.style.display === 'none') continue;
        var p = v.closest ? v.closest('.rkla-live-pane, #rk-tv611, .gt-rk-box') : null;
        if (p && p.hidden) continue;
        if (v.readyState >= 2 && v.paused && !v.ended && !v.dataset.userPaused) {
          v.muted = v.muted || false;
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
        }
      } catch (e2) {}
    }
  }
  function layoutFix(delay) {
    setTimeout(function () { mapFix(); }, delay == null ? 240 : delay);
    setTimeout(function () { mapFix(); }, 900);
    setTimeout(function () { videoFix(); }, 600);
    setTimeout(function () { mapFix(); }, 2200);
  }

  /* ══ 모니터 4분할 — CCTV · 전국관제 · 주변 카메라 · 레키 ═══════════════
     사장님 확정(2026-12-17 18:44 "적용해봐 백마디 말보다 행동") */
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var QD = { built: 0, on: 0, cctvT: 0, cam: null };

  function quadHtml() {
    var g = SVG.globe;
    return ''
      + '<div class="rkh3-cell" id="rkh3-c-cctv" data-cell="cctv">'
      +   '<video class="rkh3-cv" id="rkh3-cctv-v" muted playsinline preload="none"></video>'
      +   '<span class="c-ttl"><i></i>CCTV</span><span class="c-name" id="rkh3-cctv-n">내 주변 도로 CCTV</span>'
      +   '<span class="c-st" id="rkh3-cctv-st">불러오는 중…</span>'
      +   '<button type="button" class="c-btn" data-rkh3c="cctv-re">새로고침</button>'
      + '</div>'
      + '<div class="rkh3-cell" id="rkh3-c-pub" data-cell="pub">'
      +   '<svg class="rkh3-cmap" id="rkh3-cmap" viewBox="0 0 106 150" aria-hidden="true"><g id="rkh3-cmap-g"></g></svg>'
      +   '<span class="c-ttl"><i></i>전국관제</span>'
      +   '<span class="c-st" id="rkh3-pub-st">관제망 확인 중…</span>'
      +   '<button type="button" class="c-btn" data-rkh3c="pub">관제 열기</button>'
      + '</div>'
      + '<div class="rkh3-cell" id="rkh3-c-cam" data-cell="cam">'
      +   '<video class="rkh3-cv" id="rkh3-cam-v" autoplay muted playsinline hidden></video>'
      +   '<div class="rkh3-cmapbox" id="rkh3-cam-map"></div>'
      +   '<span class="c-ttl"><i></i>주변 카메라</span>'
      +   '<span class="c-st" id="rkh3-cam-st">현장을 바로 보여 드립니다</span>'
      +   '<button type="button" class="c-btn hot" data-rkh3c="cam">카메라 켜기</button>'
      + '</div>'
      + '<div class="rkh3-cell" id="rkh3-c-rk" data-cell="rk" role="button" tabindex="0" aria-label="3D 레키 — 톡 하면 1:1 대화">'
      +   '<video class="rkh3-cv" id="rkh3-qrk-v" muted loop autoplay playsinline preload="auto"></video>'
      +   '<span class="c-ttl"><i></i>레키</span>'
      +   '<span class="c-st">톡 하면 1:1 대화</span>'
      + '</div>';
  }
  function buildQuad() {
    if (QD.built) return;
    var box = $('rkla-live-panes');
    if (!box) return;
    QD.built = 1;
    try { box.insertAdjacentHTML('beforeend', quadHtml()); } catch (e) { QD.built = 0; return; }
    var qv = $('rkh3-qrk-v');
    if (qv) { try { qv.src = clipSrc('idle-listen', 'webm'); qv.play().catch(function () {}); } catch (e1) {} }
    /* 레키 칸 — 톡 = 대화 */
    var rk = $('rkh3-c-rk');
    if (rk) {
      rk.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openTalk(); }, true);
      rk.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openTalk(); } });
    }
    var boxEl = $('rkla-live-panes');
    if (boxEl) boxEl.addEventListener('click', function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      var b = t.closest('[data-rkh3c]'); if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var a = b.getAttribute('data-rkh3c');
      if (a === 'cctv-re') { var c = $('rkh3-c-cctv'); if (c) delete c.__started; cctvStart(); }
      if (a === 'pub') { try { if (global.RK_PUB && global.RK_PUB.open) global.RK_PUB.open(); } catch (e) {} }
      if (a === 'cam') camToggle();
    }, true);
  }

  /* ① 내 주변 도로 CCTV — 앱이 쓰는 같은 worker api */
  function cctvStart() {
    var cell = $('rkh3-c-cctv'); if (!cell || cell.__started) return;
    cell.__started = 1;
    var v = $('rkh3-cctv-v'), st = $('rkh3-cctv-st'), nm = $('rkh3-cctv-n');
    function say(t) { if (st) st.textContent = t; }
    say('가까운 CCTV 찾는 중…');
    if (!navigator.geolocation) { say('위치 권한이 필요합니다'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var la = pos.coords.latitude, ln = pos.coords.longitude;
      fetch(API + '/api/cctv?lat=' + la.toFixed(5) + '&lng=' + ln.toFixed(5) + '&radiusKm=15&limit=6&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var it = (j && j.ok && j.items && j.items.length) ? j.items[0] : null;
          if (!it) {
            say(j && j.quota && j.quota.blocked ? '국가교통정보센터 한도 — 잠시 뒤 다시' : '이 근처 실시간 CCTV가 없습니다');
            return;
          }
          if (nm) nm.textContent = it.name || '도로 CCTV';
          say('');
          var stream = it.stream || (API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || ''));
          if (it.kind && it.kind !== 'hls') {
            try { v.src = stream; v.play().catch(function () {}); } catch (e0) {}
            return;
          }
          loadHlsOnce(function () {
            try {
              if (global.Hls && Hls.isSupported()) {
                var h = new Hls({ enableWorker: true, maxBufferLength: 18, liveSyncDurationCount: 4 });
                h.loadSource(stream); h.attachMedia(v);
                h.on(Hls.Events.MANIFEST_PARSED, function () { try { v.play(); } catch (e1) {} });
                cell.__hls = h;
              } else { v.src = stream; v.play().catch(function () {}); }
            } catch (e2) { say('다시 연결 중…'); }
          });
        })
        ['catch'](function () { say('연결 오류 — [새로고침]'); });
    }, function () { say('위치 권한이 필요합니다'); }, { timeout: 9000, maximumAge: 60000 });
  }
  function loadHlsOnce(cb) {
    if (global.Hls) { cb(); return; }
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.onload = cb; s.onerror = cb;
    document.head.appendChild(s);
  }

  /* ② 전국관제 — 미니 지도(시·도 경계) + 지금 숫자 */
  var PM = { built: 0 };
  function pubPaint() {
    var g = $('rkh3-cmap-g');
    if (g && !PM.built && global.RK_PUB_GEO) {
      PM.built = 1;
      var d = '', i, j, k, ring, pts;
      var L0 = 125.6, L1 = 129.7, A0 = 33.0, A1 = 38.7;
      for (i = 0; i < global.RK_PUB_GEO.length; i++) {
        var gv = global.RK_PUB_GEO[i];
        for (j = 0; j < gv.r.length; j++) {
          ring = gv.r[j]; pts = '';
          for (k = 0; k < ring.length; k++) {
            var x = (ring[k][0] - L0) / (L1 - L0) * 106;
            var y = (A1 - ring[k][1]) / (A1 - A0) * 150;
            pts += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
          }
          d += pts + 'Z';
        }
      }
      try { g.innerHTML = '<path d="' + d + '" fill="rgba(56,189,248,.16)" stroke="rgba(125,211,252,.85)" stroke-width=".9" />'; } catch (e0) {}
    }
    var st = $('rkh3-pub-st');
    if (!st) return;
    var s = null;
    try { s = global.RK_PUB && global.RK_PUB.state ? global.RK_PUB.state() : null; } catch (e1) {}
    if (!s) { st.textContent = '관제판 대기 중'; return; }
    st.textContent = '관제망 ' + (s.hubs || 0) + ' · 돌발 ' + (s.inc || 0) + ' · 송출 ' + (s.feed || 0);
  }

  /* ③ 주변 카메라 — 권한 전에는 내 위치 지도 + [카메라 켜기] */
  function camMapPaint() {
    var box = $('rkh3-cam-map');
    if (!box || box.getAttribute('data-ok') === '1') return;
    var la = 37.5665, ln = 126.978;
    try {
      var s = global.rklaLive && global.rklaLive.state ? global.rklaLive.state() : null;
      if (s && s.now && s.now.lat != null) { la = s.now.lat; ln = s.now.lng; }
    } catch (e) {}
    var d = 0.008;
    var src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + (ln - d) + ',' + (la - d) + ',' + (ln + d) + ',' + (la + d)
      + '&layer=mapnik&marker=' + la + ',' + ln;
    if (!box.querySelector('iframe')) {
      try {
        box.innerHTML = '<iframe src="' + src + '" title="내 위치 지도" loading="lazy" referrerpolicy="no-referrer"></iframe>';
        box.setAttribute('data-ok', '1');
      } catch (e2) {}
    }
  }
  function camToggle() {
    var cell = $('rkh3-c-cam'); if (!cell) return;
    var v = $('rkh3-cam-v'), st = $('rkh3-cam-st'), btn = cell.querySelector('[data-rkh3c="cam"]');
    if (QD.cam) {
      try { QD.cam.getTracks().forEach(function (t) { t.stop(); }); } catch (e0) {}
      QD.cam = null;
      if (v) { try { v.srcObject = null; v.hidden = true; } catch (e1) {} }
      if (st) st.textContent = '현장을 바로 보여 드립니다';
      if (btn) btn.textContent = '카메라 켜기';
      cell.classList.remove('cam-on');
      camMapPaint();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (st) st.textContent = '이 기기에서는 카메라를 열 수 없습니다'; return; }
    if (st) st.textContent = '카메라 여는 중…';
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(function (stream) {
        QD.cam = stream;
        cell.classList.add('cam-on');
        if (v) { v.srcObject = stream; v.hidden = false; try { v.play().catch(function () {}); } catch (e2) {} }
        if (st) st.textContent = '실시간 카메라';
        if (btn) btn.textContent = '끄기';
      })
      ['catch'](function () { if (st) st.textContent = '카메라 권한이 필요합니다 — 폰 설정에서 허용'; });
  }

  function quadSet(on) {
    var box = $('rkla-live-panes'); if (!box) return;
    if (on) {
      buildQuad();
      QD.on = 1;
      box.classList.add('rkh3-quad');
      layoutFix(280);
      cctvStart();
      pubPaint();
      camMapPaint();
      if (QD.timer) clearInterval(QD.timer);
      QD.timer = setInterval(function () { if (!QD.on) { clearInterval(QD.timer); QD.timer = 0; return; } pubPaint(); }, 4000);
    } else {
      QD.on = 0;
      box.classList.remove('rkh3-quad');
      if (QD.timer) { clearInterval(QD.timer); QD.timer = 0; }
      try { var v = $('rkh3-cctv-v'); if (v) { v.pause(); } } catch (e0) {}
      try { var c = $('rkh3-c-cctv'); if (c && c.__hls) { c.__hls.destroy(); c.__hls = null; delete c.__started; } } catch (e1) {}
      if (QD.cam) camToggle();
    }
    var chip = q('#rkla-live-chips [data-rkh3q]');
    if (chip) { chip.setAttribute('aria-pressed', on ? 'true' : 'false'); var sp = q('span', chip); if (sp) sp.textContent = on ? '2분할' : '4분할'; }
  }

  /* ══ 긴급 쇼츠·공지 1화면 집중 모드 ═════════════════════════════════════ */
  var URG = { el: null, prev: 0 };
  function urgEl() {
    if (URG.el) return URG.el;
    var d = document.createElement('div');
    d.id = 'rkh3-urg';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '긴급 방송 — 한 화면으로 보기');
    d.innerHTML = '<div class="urg-body" id="rkh3-urg-body"></div>'
      + '<button type="button" class="urg-x" id="rkh3-urg-x">닫기</button>';
    document.body.appendChild(d);
    var x = d.querySelector('#rkh3-urg-x');
    if (x) x.addEventListener('click', function (e) { e.preventDefault(); urgentHide(); });
    URG.el = d;
    return d;
  }
  function urgentShow(o) {
    o = o || {};
    var d = urgEl(), body = d.querySelector('#rkh3-urg-body');
    if (!body) return false;
    var src = String(o.src || o.url || '');
    if (src) {
      if (/\.(mp4|webm)(\?|$)/i.test(src)) {
        body.innerHTML = '<video src="' + src + '" autoplay loop playsinline controls></video>';
      } else if (/youtu/.test(src)) {
        var id = (src.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1] || '';
        body.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1" title="긴급 방송" allow="autoplay; encrypted-media" allowfullscreen></iframe>';
      } else {
        body.innerHTML = '<iframe src="' + src + '" title="긴급 방송" allow="autoplay; encrypted-media" allowfullscreen></iframe>';
      }
    } else {
      body.innerHTML = '<div class="urg-tx"><b>' + (o.title || '긴급 공지') + '</b><span>' + (o.text || '') + '</span></div>';
    }
    d.classList.add('on');
    try { document.documentElement.classList.add('rkh3-urging'); } catch (e1) {}
    return true;
  }
  function urgentHide() {
    var d = URG.el; if (!d) return false;
    d.classList.remove('on');
    try { document.documentElement.classList.remove('rkh3-urging'); } catch (e0) {}
    var body = d.querySelector('#rkh3-urg-body');
    setTimeout(function () { if (body) body.innerHTML = ''; }, 260);
    return true;
  }
  function urgentWatch() {
    /* ① 다른 모듈이 이벤트로 알리면 → 집중 모드 */
    document.addEventListener('rk:urgent', function (ev) { urgentShow((ev && ev.detail) || {}); });
    /* ② urgent 플래그(장식)가 붙은 방송이 화면에 뜨면 */
    var lastKey = '';
    setInterval(function () {
      if (URG.el && URG.el.classList.contains('on')) return;
      var n = null;
      try { n = document.querySelector('[data-urgent="1"]:not([hidden])'); } catch (e) {}
      if (n) {
        var v = n.querySelector ? n.querySelector('video, iframe') : null;
        urgentShow({ src: v ? (v.currentSrc || v.src) : '', title: n.getAttribute('data-urgent-title') || '긴급 방송' });
        return;
      }
      /* ③ 긴급 숏폼 — 레키 숏폼 화면에 «긴급» 방송이 떠 있으면 그 영상 하나로 꽉 채운다 */
      try {
        var sh = $('rks-shade');
        if (!sh || sh.hidden) return;
        var sheet = $('rks-sheet'); if (!sheet) return;
        var vis = null;
        var vids = sheet.querySelectorAll('video.rks-v');
        for (var i = 0; i < vids.length; i++) {
          var r = vids[i].getBoundingClientRect();
          if (r.height > 120 && r.top > -60) { vis = vids[i]; break; }
        }
        if (!vis) return;
        var sl = vis.closest ? vis.closest('.rks-slide, [class*="rks-"]') : null;
        var tx = sl ? (sl.textContent || '') : '';
        if (!/긴급/.test(tx)) return;
        var src = vis.currentSrc || vis.src || '';
        var key = src || tx.slice(0, 24);
        if (key === lastKey) return;
        lastKey = key;
        urgentShow({ src: src, title: '긴급 방송', text: tx.replace(/\s+/g, ' ').trim().slice(0, 90) });
      } catch (e3) {}
    }, 2500);
  }

  global.RKH3_URGENT = { show: urgentShow, hide: urgentHide, isOpen: function () { return !!(URG.el && URG.el.classList.contains('on')); } };
  global.RKH3_QUAD = { on: quadSet, isOn: function () { return !!QD.on; } };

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
    try { briefLine(); } catch (e9) {}
    try { ctrlBar(); } catch (e10) {}
    /* 고무줄로 모니터 크기가 바뀌면(전체화면·접기 포함) 지도 판을 다시 잡는다 */
    try {
      var stg = $('rkla-live-stage');
      if (stg) {
        var hh = Math.round(stg.getBoundingClientRect().height) + 'x' + Math.round(stg.getBoundingClientRect().width);
        if (STG_LAST && STG_LAST !== hh) layoutFix(200);
        STG_LAST = hh;
      }
    } catch (e7) {}
    /* 3초에 한 번 — 멈춘 영상 조용히 되살리기 */
    try { if (Date.now() - FIXT > 3000) { FIXT = Date.now(); videoFix(); } } catch (e8) {}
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
    try { urgentWatch(); } catch (eU) {}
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
    pf: function (spread) {
      buildPf();
      PF_MANUAL = 1;
      var d = $('rkh3-pf'); if (!d) return false;
      if (spread === false) { PF_MANUAL = 0; d.classList.remove('on'); return true; }
      PF.spread = !!spread;
      d.classList.toggle('fold', !PF.spread);
      d.classList.add('on', 'manual');
      return true;
    },
    quad: quadSet,
    urgent: function (o) { return urgentShow(o); },
    urgentClose: urgentHide
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  setTimeout(start, 1500);
})(window);
