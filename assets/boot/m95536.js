/* m95536 — index.html L95536 에서 분리 (v621) */
(function () {
  'use strict';

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var VS = null, WALL = null, RET = null, PAGESBAR = null, DOTS = null, NAV = null, BRAND = null;
  /* v602 — 16채널: 4페이지 × 4채널 (폰 바탕화면 런처식) */
  var APPS = {
    main:    { ttl: '레키 AI' },
    cam:     { ttl: '현장 카메라' },
    map:     { ttl: '실시간 위치' },
    doc:     { ttl: '요금·서류' },
    cctv:    { ttl: '도로 CCTV' },
    naver:   { ttl: '네이버 검색' },
    youtube: { ttl: '유튜브' },
    ads:     { ttl: '홍보 TV·광고' },
    meet:    { ttl: '모임방·관제' },
    b2b:     { ttl: '물류·B2B' },
    join:    { ttl: '무료 입점' },
    trans:   { ttl: '외국인 통역' },
    admin:   { ttl: '관리자 인증' },
    bill:    { ttl: '청구·정산표' },
    guide:   { ttl: '이용설명서' },
    talk:    { ttl: '톡톡박사' },
    traffic: { ttl: '실시간 교통' },
    wx:      { ttl: '노면·안개' },
    radio:   { ttl: '라디오·음악' }
  };
  var PAGES = [
    { t: '현장·출동', ch: ['main', 'cam', 'map', 'doc'] },
    { t: '검색·영상', ch: ['cctv', 'naver', 'youtube', 'ads'] },
    { t: '제휴·입점', ch: ['meet', 'b2b', 'join', 'trans'] },
    { t: '관리·안내', ch: ['admin', 'bill', 'guide', 'talk'] },
    /* v603(#90226·#90243·#90248·#90251·#90264) — 5페이지는 운전·일상 모드:
       내 위치 기점 도로 영상 · 실시간 교통 정체 · 노면·안개 기상 · 라디오·음악을 4채널로 한 번에 */
    { t: '운전', ch: ['cctv', 'traffic', 'wx', 'radio'], drive: 1 }
  ];
  var DRIVE_TTL = { cctv: '내 주변 도로 영상', traffic: '실시간 교통 정체', wx: '노면·안개·기상', radio: '라디오·음악' };
  var ORDER = ['main'];

  var TV = {
    lay: 1, solo: '', page: 1, view: 'home', cap: 4,
    el: {}, bd: {}, built: {}, off: {}, navStack: [], navMark: 0, noPush: 0,
    slots: {}, slotAt: {},
    doc: { tab: 'calc', tier: 0, km: 10 },
    map: { m: null, mode: 'me', watch: 0 },
    gps: { m: null },
    cctv: { hls: null, items: [], sel: '' },
    naver: { q: '' },
    yt: { q: '', play: '', playTitle: '', playEmbed: true, items: null, forQ: '' },
    cam: { stream: null, live: false, want: false, facing: 'environment', busy: false, rec: null, recChunks: [] }
  };

  /* ── 작은 도구 ─────────────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function mk(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function won(n) { try { return Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원'; } catch (e) { return String(n) + '원'; } }
  function isOpen() { return !!(VS && !VS.hidden); }
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[.!?,~]/g, ''); }

  /* 대화방에 말로 안내 — 자막·말풍선·목소리를 한 번에 */
  function tvSay(txt, opts) {
    opts = opts || {};
    var s = String(txt || '').trim();
    if (!s) return;
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + s); } catch (e0) {}
    if (!opts.quietBub) {
      try {
        if (typeof addBub === 'function') {
          if (typeof enterChat === 'function') enterChat();
          addBub('ai', s);
        }
      } catch (e1) {}
    }
    if (!opts.quietVoice) {
      try {
        if (typeof rkPendSay === 'function') rkPendSay(s.replace(/\n+/g, ' '));
        else if (typeof say === 'function') say(s);
      } catch (e2) {}
    }
  }

  /* ── 벽 만들기 ─────────────────────────────────────────────────────────── */
  function pageOf(app) {
    for (var i = 0; i < PAGES.length; i++) if (PAGES[i].ch.indexOf(app) >= 0) return i + 1;
    return 1;
  }
  function chanNo(app) {
    for (var i = 0; i < PAGES.length; i++) {
      var at = PAGES[i].ch.indexOf(app);
      if (at >= 0) return i * 4 + at + 1;
    }
    return 0;
  }
  function pageChans(p) {
    var pg = PAGES[(p | 0) - 1];
    if (!pg) return ['main'];
    var list = slotList(p);
    var out = [];
    for (var i = 0; i < list.length; i++) if (!TV.off[list[i]]) out.push(list[i]);
    if (!out.length) out = [list[0]];
    return out;
  }
  /* ══ v607 (#94008) — 사장님: "네이버 필요해 하면 2번, 유튜브 필요해 하면 3번"
     요청한 기능을 아래 페이지에 숨기지 않고, 지금 보이는 페이지의 2번 → 3번 → 4번 칸에
     순서대로 올린다(1번은 언제나 레키 AI). 이미 그 칸에 있으면 새로 만들지 않고 그 창을 켜 준다. */
  function slotList(p) {
    var i = (p | 0) - 1;
    var pg = PAGES[i];
    if (!pg) return ['main'];
    if (!TV.slots[i]) TV.slots[i] = pg.ch.slice(0, 4);
    return TV.slots[i];
  }
  function nextSlotIdx(page) {
    var c = TV.slotAt[page];
    if (!(c >= 1 && c <= 3)) c = 1;
    TV.slotAt[page] = (c >= 3) ? 1 : c + 1;
    return c;
  }
  /* 칸에서 밀려나는 채널은 조용히 멈춘다(카메라·CCTV·유튜브 소리가 남지 않게) */
  function evictApp(app) {
    if (!app || app === 'main') return;
    if (app === 'cam') { try { TV.cam.want = false; } catch (e0) {} try { camStop(); } catch (e1) {} }
    if (app === 'cctv') { try { cctvStop(); } catch (e2) {} }
    if (app === 'youtube') {
      try {
        if (TV.yt.play) {
          TV.yt.play = ''; TV.yt.playTitle = '';
          var p = $('vt-yt-play'); if (p) { p.innerHTML = ''; p.hidden = true; }
          var q = $('vt-yt-pad'); if (q) q.hidden = false;
        }
      } catch (e3) {}
    }
  }
  /* 요청한 채널을 지금 페이지의 2·3·4번 칸에 순서대로 — 반환 { slot: 2~4, fresh: 새로 올렸는지 } */
  function openAppSlot(app, opts) {
    opts = opts || {};
    if (!build() || !APPS[app] || app === 'main') return openApp(app, opts) ? { slot: 1, fresh: false } : false;
    var page = (TV.view === 'page' && !TV.solo) ? (TV.page || 1) : ((TV.view === 'page') ? (TV.page || 1) : 1);
    var arr = slotList(page);
    var at = arr.indexOf(app);
    var fresh = (at < 0);
    if (fresh) {
      var idx = nextSlotIdx(page);
      evictApp(arr[idx]);
      arr[idx] = app;
      at = idx;
    }
    TV.off[app] = false;
    clearOff(app);
    if (app === 'cam') TV.cam.want = true;
    pushNav();
    if (TV.view === 'page' && TV.page !== page) pausePage(TV.page);
    TV.view = 'page'; TV.page = page; TV.solo = '';
    if (TV.cap < 2) TV.cap = 4;
    if (fresh) slideTo('l');
    var o = {}; o[app] = opts;
    activatePage(page, o);
    applyLayout();
    af(app);
    return { slot: at + 1, fresh: fresh };
  }
  /* 칸 안내 말 — "2번 칸에 네이버 검색 창을 열었습니다." */
  function tvSlotSay(r, ttl) {
    var n = (r && r.slot) ? r.slot : 0;
    if (n >= 1) return (n + '번 창에 ' + ttl + ' 열었어요.');
    return (ttl + ' 창을 열었습니다.');
  }
  /* ══ v607 (#94053) — 표정·감정 명령은 창을 닫거나 밖으로 나가지 않고 1번 레키 카드 안에서 바로 연출 ══ */
  var EXPRS = [
    { re: /(슬프|슬퍼|슬픈|슬픔|울어|울상|우는|눈물|안타깝|위로|속상|서러|시무룩)/, mood: 'sad', act: 'sad_tear', tx: '네… 마음이 무거우실 것 같아요. 제가 옆에 있을게요.' },
    { re: /(웃어|웃는|웃음|미소|방긋|신나|기뻐|행복|즐거|헤헤)/, mood: 'joy', act: 'big_laugh', tx: '히히, 같이 웃어 볼게요!' },
    { re: /(비상깜빡이|비상등|깜빡이|경광등|사이렌)/, mood: 'hazard', act: 'hazard_blink', tx: '비상깜빡이 켰습니다.' },
    { re: /(화나|화내|화난|짜증|분노|열받|빡치)/, mood: 'urgent', act: 'shake', tx: '으음… 마음 상하셨군요. 제가 꼭 도와드릴게요.' },
    { re: /(놀라|깜짝|헉|어머)/, mood: 'surprise', act: 'surprise_jump', tx: '깜짝이야!' },
    { re: /(줄려|졸음|자자|잘래|피곤)/, mood: 'sleepy', act: 'sleepy', tx: '하암… 저도 잠깐 줄려 오네요.' },
    { re: /(고마워|고맙|땡큐|감사)/, mood: 'cheer', act: 'thumb', tx: '천만에요, 사장님!' }
  ];
  function exprHit(s) {
    if (!s) return null;
    var isCmd = /(표정|모션|몸짓|연기|흉내)/.test(s)
      || /^(웃어|웃어봐|울어|울어봐|슬퍼|슬픈표정|비상깜빡이|깜빡이)$/.test(s);
    if (!isCmd) return null;
    for (var i = 0; i < EXPRS.length; i++) if (EXPRS[i].re.test(s)) return EXPRS[i];
    return { mood: 'empathy', act: 'nod', tx: '네, 표정 한번 지어 볼게요.' };
  }
  /* 실시간 음성 엔진이 없거나 끊겨도 카드 안에서 반드시 보이게 하는 안전망 */
  function rkVsMoodLocal(mood, act) {
    try {
      var vs = $('rk-vs');
      if (vs) vs.setAttribute('data-rk-mood', mood || 'calm');
      var h = $('vs-hero-in') || $('vs-hero');
      if (h) {
        h.setAttribute('data-rk-mo', act || '');
        h.classList.remove('rk607-mo');
        void h.offsetWidth;
        h.classList.add('rk607-mo');
        clearTimeout(h._mo607T);
        h._mo607T = setTimeout(function () { try { h.classList.remove('rk607-mo'); } catch (e0) {} }, 2600);
      }
      var f = $('vs-face');
      if (f && /sad|tear|cry|empathy/.test((mood || '') + ' ' + (act || ''))) {
        f.setAttribute('data-face', 'sad');
        clearTimeout(f._sad607T);
        f._sad607T = setTimeout(function () { try { f.setAttribute('data-face', ''); } catch (e1) {} }, 2600);
      }
    } catch (e2) {}
  }
  window.rkVsMoodLocal = rkVsMoodLocal;
  function chanList(n) {
    var pg = PAGES[(n | 0) - 1];
    if (!pg) return '';
    return pg.ch.map(function (id, i) {
      return (chanNo(id) + '번 ' + (APPS[id] ? APPS[id].ttl : id));
    }).join(' · ');
  }

  /* v603 — [← 분할로 복귀] 자리: 확대한 칸의 머리줄 바로 밑, 왼쪽.
     위 머리줄([기상예보]·[회의 모드]·[기록]·[닫기])은 건드리지 않는다. */
  function placeRet() {
    if (!RET || !WALL || !VS) return;
    var w = WALL.getBoundingClientRect(), v = VS.getBoundingClientRect();
    var top = Math.round(w.bottom - v.top) - 36;
    /* v604 — 확대 칸에 하단 액션 버튼 줄([등록 확인]·[저장]·[청구표 PNG 저장·공유] 등)이 있으면
       그 줄 위(버튼을 덮지 않는 자리)에 붙인다. 버튼 왼쪽과 겹치던 제보(#Screenshot_20261215_110155) 수정.
       스크롤과 무관하게 버튼 줄의 화면상 위치를 그대로 따르므로 스크롤을 옮겨도 늦지 않게 따라간다. */
    try {
      var pane = TV.solo && TV.el[TV.solo] ? TV.el[TV.solo] : null;
      if (pane) {
        var acts = pane.querySelectorAll('.vt-pad .adi-row2 .adi-btn, .vt-pad .bill-actions button, .vt-pad .adi-row2 button, .vt-pad .wk-actions button');
        var best = null, vph = v.height || window.innerHeight || 800;
        for (var i = 0; i < acts.length; i++) {
          var ar = acts[i].getBoundingClientRect();
          if (ar.width > 0 && ar.height > 0 && ar.top >= 0 && ar.top < vph) {
            if (!best || ar.top < best.top) best = { top: ar.top, h: ar.height };
          }
        }
        if (best) {
          var relTop = Math.round(best.top - v.top - 30);
          if (relTop > 56 && relTop < top) top = relTop;   /* 머리줄 아래 · 맨 아래 사이에서만 */
        }
      }
    } catch (eR) {}
    RET.style.top = Math.max(4, top) + 'px';
    RET.style.left = '8px';
  }

  function build() {
    if (WALL) return true;
    VS = $('rk-vs');
    var scroll = $('vs-scroll');
    if (!VS || !scroll) return false;
    WALL = mk('div'); WALL.id = 'vs-wall'; WALL.setAttribute('data-tv', '1');
    scroll.parentNode.insertBefore(WALL, scroll);
    var main = mkPane('main');
    WALL.appendChild(main);
    main.querySelector('.vs-tv-bd').appendChild(scroll);
    TV.el.main = main; TV.bd.main = main.querySelector('.vs-tv-bd');

    RET = mk('div'); RET.id = 'vs-tv-ret'; RET.hidden = true;
    RET.innerHTML = '<button type="button" onclick="rkTvUnSolo()">← 분할로 복귀</button>';
    VS.insertBefore(RET, WALL);
    try {
      window.addEventListener('resize', function () { try { if (RET && !RET.hidden) placeRet(); } catch (e0) {} });
      window.addEventListener('orientationchange', function () { setTimeout(function () { try { if (RET && !RET.hidden) placeRet(); } catch (e1) {} }, 220); });
    } catch (e2) {}

    /* 위 — 4페이지 묶음 탭(현장·출동 / 검색·영상 / 제휴·입점 / 관리·안내) */
    PAGESBAR = mk('div'); PAGESBAR.id = 'vs-pages';
    PAGESBAR.setAttribute('role', 'tablist');
    PAGESBAR.setAttribute('aria-label', '채널 페이지 1~4');
    PAGESBAR.setAttribute('aria-label', '채널 페이지 1~' + PAGES.length);
    var ph = '';
    for (var i = 0; i < PAGES.length; i++) {
      ph += '<button type="button" role="tab" data-p="' + (i + 1) + '" aria-selected="false">'
        + '<b>' + (i + 1) + '</b>' + esc(PAGES[i].t) + '</button>';
    }
    PAGESBAR.innerHTML = ph;
    /* v603 — 5페이지(운전)까지 한 줄에 같은 폭으로 */
    try { PAGESBAR.style.gridTemplateColumns = 'repeat(' + PAGES.length + ', minmax(0, 1fr))'; } catch (ePg5) {}
    PAGESBAR.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-p]') : null;
      if (!b) return;
      goPage(parseInt(b.getAttribute('data-p'), 10) || 1, { say: true });
    });
    /* 브랜드 슬로건 — 손안의 플랫폼 렉카연대 (TV 머리줄에 고정) */
    BRAND = mk('div'); BRAND.id = 'vs-brand';
    BRAND.setAttribute('aria-label', '미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께');
    BRAND.innerHTML = '<span>렉카연대 레키와 함께</span><i aria-hidden="true">·</i><em>미래를 보다, 현실을 산다. 편리함을 내 손에.</em>';
    WALL.parentNode.insertBefore(PAGESBAR, WALL);
    WALL.parentNode.insertBefore(BRAND, PAGESBAR);

    /* 아래 — 페이지 점 ● ○ ○ ○ */
    DOTS = mk('div'); DOTS.id = 'vs-dots';
    DOTS.setAttribute('role', 'group');
    DOTS.setAttribute('aria-label', '페이지 점 — 눌러서 페이지 이동');
    DOTS.innerHTML = PAGES.map(function (pg, i) {
      return '<button type="button" data-p="' + (i + 1) + '" aria-label="' + (i + 1) + '페이지 ' + esc(pg.t) + '"></button>';
    }).join('');
    DOTS.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-p]') : null;
      if (!b) return;
      goPage(parseInt(b.getAttribute('data-p'), 10) || 1, { say: true });
    });
    WALL.parentNode.insertBefore(DOTS, WALL.nextSibling);

    /* 채널 머리줄 버튼(확대·닫기) */
    WALL.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.vs-tv-btn') : null;
      if (!b) return;
      var pane = b.closest('.vs-tv');
      if (!pane) return;
      var app = pane.getAttribute('data-app');
      var a = b.getAttribute('data-a');
      if (a === 'solo') { window.rkTvSolo(app); }
      else if (a === 'close') {
        if (app === 'main') { try { if (window.rkVsMin) window.rkVsMin(); } catch (eC) {} }
        else window.rkTvClose(app);
      }
    });
    /* 빈 칸(닫았거나 아직 안 켠 칸)을 톡 누르면 그 채널을 켠다 */
    WALL.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-vsopen]') : null;
      if (!b) return;
      window.rkTvOpen(b.getAttribute('data-vsopen'));
    });

    buildNav();
    buildSwipe();
    bindNavHistory();

    /* 16칸 그릇을 미리 만들어 두고, 속은 그 페이지를 볼 때 그린다(지연 로딩) */
    for (var pi = 0; pi < PAGES.length; pi++) {
      for (var ci = 0; ci < PAGES[pi].ch.length; ci++) {
        var id0 = PAGES[pi].ch[ci];
        if (!TV.el[id0]) {
          var pe = mkPane(id0);
          WALL.appendChild(pe);
          TV.el[id0] = pe;
        }
        TV.el[id0].hidden = true;
      }
    }
    TV.el.main.hidden = false;
    paintPages(); paintNav();
    return true;
  }

  /* ── 시그니처 3버튼 — ⊞ 4채널 · 레키 홈 · ↩ 뒤로 ───────────────────────── */
  function buildNav() {
    if (NAV || !VS) return;
    NAV = mk('div'); NAV.id = 'rk-vs-nav';
    NAV.setAttribute('role', 'group');
    NAV.setAttribute('aria-label', '손안의 티비앱 — 4채널 · 홈 · 뒤로');
    NAV.innerHTML =
      '<button type="button" class="nvn nvn-split" data-nv="split" aria-label="4채널 — 4채널 화면으로 펼치기, 누를 때마다 다음 페이지">'
      + '<span class="nvn-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
      + '<rect x="3" y="3" width="7.6" height="7.6" rx="1.7"/><rect x="13.4" y="3" width="7.6" height="7.6" rx="1.7"/>'
      + '<rect x="3" y="13.4" width="7.6" height="7.6" rx="1.7"/><rect x="13.4" y="13.4" width="7.6" height="7.6" rx="1.7"/></svg></span>'
      + '<span class="nvn-lb">4채널</span></button>'
      + '<button type="button" class="nvn nvn-home" data-nv="home" aria-label="홈 — 기본 1중 전체화면 레키 홈으로">'
      + '<span class="nvn-ic"><img src="assets/rekki-mascot/rekki_hair_official.webp?v=602" width="42" height="42" alt="" decoding="async"></span>'
      + '<span class="nvn-lb">홈</span></button>'
      + '<button type="button" class="nvn nvn-back" data-nv="back" aria-label="뒤로 — 확대 풀기, 직전 페이지·직전 채널로">'
      + '<span class="nvn-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
      + '<path d="M20 19v-6.4a4.1 4.1 0 0 0-4.1-4.1H4.6"/><path d="M8.6 4.6 4.4 8.5l4.2 3.9"/></svg></span>'
      + '<span class="nvn-lb">뒤로</span></button>';
    NAV.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-nv]') : null;
      if (!b) return;
      var k = b.getAttribute('data-nv');
      if (k === 'split') navSplit();
      else if (k === 'home') navHome();
      else navBackBtn();
    });
    VS.appendChild(NAV);
  }

  function paintNav() {
    if (!NAV) return;
    var sp = NAV.querySelector('[data-nv="split"]');
    var on = (TV.view === 'page' && !TV.solo) ? '1' : '0';
    if (sp) { sp.setAttribute('data-on', on); sp.setAttribute('aria-pressed', on === '1' ? 'true' : 'false'); }
    var hm = NAV.querySelector('[data-nv="home"]');
    var ho = (TV.view === 'home' && !TV.solo) ? '1' : '0';
    if (hm) { hm.setAttribute('data-on', ho); hm.setAttribute('aria-pressed', ho === '1' ? 'true' : 'false'); }
    var bk = NAV.querySelector('[data-nv="back"]');
    var canBack = !!(TV.solo || TV.navStack.length || TV.view === 'page');
    if (bk) { bk.setAttribute('data-off', canBack ? '0' : '1'); }
  }

  function paintPages() {
    if (PAGESBAR) {
      var bs = PAGESBAR.querySelectorAll('button[data-p]');
      for (var i = 0; i < bs.length; i++) {
        var on = (parseInt(bs[i].getAttribute('data-p'), 10) === TV.page && TV.view === 'page' && !TV.solo) ? '1' : '0';
        bs[i].setAttribute('data-on', on);
        bs[i].setAttribute('aria-selected', on === '1' ? 'true' : 'false');
      }
    }
    if (DOTS) {
      var ds = DOTS.querySelectorAll('button[data-p]');
      for (var j = 0; j < ds.length; j++) {
        ds[j].setAttribute('data-on', parseInt(ds[j].getAttribute('data-p'), 10) === TV.page ? '1' : '0');
      }
    }
  }

  /* ── 손가락·마우스 좌우 스와이프 (폰 터치 + PC 터치·드래그 공용) ────────── */
  function buildSwipe() {
    var sx = 0, sy = 0, pid = 0, active = 0, moved = 0;
    var SKIP = 'input, textarea, select, video, a, .vs-tv-btn, .leaflet-container, .leaflet-control, .vt-cam-prevbar';
    WALL.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      var t = ev.target;
      if (t && t.closest && t.closest(SKIP)) { active = 0; return; }
      active = 1; pid = ev.pointerId; sx = ev.clientX; sy = ev.clientY; moved = 0;
    }, true);
    WALL.addEventListener('pointermove', function (ev) {
      if (!active || ev.pointerId !== pid) return;
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (Math.abs(dx) > 20 && Math.abs(dx) > Math.abs(dy) * 1.25) moved = 1;
    }, true);
    WALL.addEventListener('pointerup', function (ev) {
      if (!active || ev.pointerId !== pid) return;
      active = 0;
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved || Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.05) return;
      if (dx < 0) goPage(TV.page + 1);
      else goPage(TV.page - 1);
    }, true);
    WALL.addEventListener('pointercancel', function () { active = 0; }, true);
  }

  function slideTo(dir) {
    if (!WALL) return;
    WALL.classList.remove('sw-l', 'sw-r');
    void WALL.offsetWidth;
    WALL.classList.add(dir === 'r' ? 'sw-r' : 'sw-l');
    try { clearTimeout(TV.slideT); } catch (e) {}
    TV.slideT = setTimeout(function () { try { WALL.classList.remove('sw-l', 'sw-r'); } catch (e) {} }, 320);
  }

  /* ── 뒤로가기 기록(폰 < 버튼과도 이어진다) ─────────────────────────────── */
  function navState() { return { page: TV.page, view: TV.view, solo: TV.solo, cap: TV.cap }; }
  function pushNav() {
    try {
      TV.navStack.push(navState());
      if (TV.navStack.length > 12) TV.navStack.shift();
    } catch (e0) {}
    if (TV.noPush) return;
    try {
      if (!TV.navMark) { history.pushState({ rkvsNav: 1 }, ''); TV.navMark = 1; }
    } catch (e1) {}
  }
  function hasBackStep() {
    return !!(TV.solo || TV.navStack.length || TV.view === 'page');
  }
  /* 폰의 < 버튼 — 앱의 기본 처리(rkVsEnd)가 대화방을 먼저 닫아 버리므로,
     「뒤로 갈 곳이 남아 있으면 닫지 않고 한 걸음만 되돌린다」를 rkVsEnd 안에서 가른다.
     × 버튼으로 직접 닫을 때는 그대로 닫는다(클릭 표시로 구분). */
  function bindNavHistory() {
    try {
      document.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.closest && t.closest('#rk-vs .vs-hbtn.x, #rk-vs .vs-hbtn')) {
          window._rk602UiEnd = Date.now();
        }
      }, true);
    } catch (e0) {}
    try {
      var prevEnd = window.rkVsEnd;
      if (typeof prevEnd === 'function' && !prevEnd._rk602) {
        var wrapped = function () {
          var ui = (Date.now() - (window._rk602UiEnd || 0)) < 900;
          try {
            if (!ui && isOpen() && (TV.navMark || hasBackStep())) {
              TV.navMark = 0;
              TV.noPush = 1;
              var did = false;
              try { did = navBack(true); } catch (e0) { did = false; }
              TV.noPush = 0;
              if (did) return false;
            }
          } catch (e1) {}
          return prevEnd.apply(this, arguments);
        };
        wrapped._rk602 = 1;
        window.rkVsEnd = wrapped;
      }
    } catch (e2) {}
  }

  function navBack(silent) {
    if (!build()) return false;
    if (TV.solo) { unSolo(); return true; }
    var st = TV.navStack.length ? TV.navStack.pop() : null;
    if (st) {
      if (st.solo) { TV.solo = st.solo; TV.page = st.page; TV.view = 'page'; activatePage(TV.page); applyLayout(); return true; }
      if (st.view === 'page' && st.page !== TV.page) { pausePage(TV.page); TV.page = st.page; TV.view = 'page'; TV.solo = ''; if (st.cap) TV.cap = st.cap; activatePage(TV.page); applyLayout(); return true; }
      if (st.view === 'home') { TV.view = 'home'; TV.solo = ''; pausePage(TV.page); applyLayout(); return true; }
      if (st.view === 'page') { TV.view = 'page'; TV.solo = ''; activatePage(TV.page); applyLayout(); return true; }
    }
    if (TV.view === 'page' && TV.page > 1) { goPage(TV.page - 1); return true; }
    if (TV.view === 'page') { navHome(); return true; }
    if (!silent) { try { if (typeof setToast === 'function') setToast('되돌아갈 화면이 없습니다 — 지금이 기본 레키 홈입니다.'); } catch (e) {} }
    return false;
  }

  function navBackBtn() { return navBack(false); }

  function navSplit() {
    if (!build()) return false;
    if (TV.solo) { unSolo(); return true; }
    if (TV.view !== 'page') { goPage(TV.page || 1, { say: true }); return true; }
    goPage(TV.page >= PAGES.length ? 1 : TV.page + 1, { say: true });
    return true;
  }

  function navHome() {
    if (!build()) return false;
    var was = TV.view + ':' + TV.page + ':' + TV.solo;
    if (was === 'home:1:') { af('main', 320); return true; }
    pushNav();
    TV.view = 'home'; TV.solo = ''; TV.cap = 4;
    pausePage(TV.page);
    TV.page = 1;
    activatePage(1);
    applyLayout();
    af('main', 320);
    try { if (typeof setToast === 'function') setToast('기본 화면 — 레키 AI 전체화면'); } catch (e) {}
    return true;
  }

  /* ── 페이지 이동 ───────────────────────────────────────────────────────── */
  function goPage(p, opts) {
    opts = opts || {};
    if (!build()) return false;
    var n = ((p | 0) - 1) % PAGES.length;
    if (n < 0) n += PAGES.length;
    n += 1;
    if (n === TV.page && TV.view === 'page' && !TV.solo) { activatePage(n); applyLayout(); return true; }
    pushNav();
    var dir = (TV.view === 'page' && n < TV.page) ? 'r' : 'l';
    if (TV.view === 'page' && TV.page !== n) pausePage(TV.page);
    if (opts.cap) TV.cap = opts.cap;
    TV.page = n; TV.view = 'page'; TV.solo = '';
    slideTo(dir);
    activatePage(n);
    applyLayout();
    if (opts.say) {
      tvSay(n + '페이지, ' + PAGES[n - 1].t + '입니다.', { quietBub: true });
    }
    return true;
  }

  function nextPage(say) { return goPage(TV.page + 1, { say: say }); }
  function prevPage(say) { return goPage(TV.page - 1, { say: say }); }

  /* 채널 번호(1~16)로 바로 가기 */
  function openChannel(n, say) {
    n = parseInt(n, 10);
    if (!(n >= 1 && n <= 16)) return false;
    var pg = Math.floor((n - 1) / 4) + 1;
    var id = PAGES[pg - 1].ch[(n - 1) % 4];
    if (!build()) return false;
    TV.off[id] = false;
    if (TV.view === 'page' && TV.page !== pg) pausePage(TV.page);
    pushNav();
    TV.page = pg; TV.view = 'page'; TV.solo = '';
    slideTo('l');
    activatePage(pg);
    applyLayout();
    af(id);
    if (say) tvSay(chanNo(id) + '번 채널 — ' + (APPS[id] ? APPS[id].ttl : id) + '입니다.', { quietBub: true });
    return true;
  }

  /* ── 페이지 활성/일시정지 — 보고 있는 4채널만 살아 있게 ──────────────────── */
  function pausePage(p) {
    var pg = PAGES[(p | 0) - 1];
    if (!pg) return;
    for (var i = 0; i < pg.ch.length; i++) {
      var id = pg.ch[i];
      if (id === 'cam') { TV.cam.want = TV.cam.live; try { camStop(); } catch (e0) {} }
      if (id === 'cctv') { try { cctvStop(); } catch (e1) {} }
      /* v602e — 페이지를 떠나면 유튜브 임베드도 멈춘다(다른 채널 보는데 소리가 계속 나지 않게) */
      if (id === 'youtube') { try { if (TV.yt.play) { TV.yt.play = ''; TV.yt.playTitle = ''; var _yp = $('vt-yt-play'); if (_yp) { _yp.innerHTML = ''; _yp.hidden = true; } var _yq = $('vt-yt-pad'); if (_yq) _yq.hidden = false; } } catch (eYp) {} }
    }
  }

  function activatePage(p, optsMap) {
    var pg = PAGES[(p | 0) - 1];
    if (!pg) return;
    /* v607 — 2·3·4번 칸에 순서대로 올린 채널도 그 자리에서 그린다(PAGES 기본 목록만 보면 새 칸이 비어 보인다) */
    var _ch = slotList(p);
    for (var i = 0; i < _ch.length; i++) {
      var id = _ch[i];
      if (TV.off[id]) { paintOff(id); continue; }
      var o = (optsMap && optsMap[id]) || null;
      var heavy = (id === 'cam') && !TV.cam.want && !o;
      if (heavy) { paintOff(id, true); continue; }
      if (!TV.built[id] || o) {
        TV.built[id] = 1;
        try { render(id, o || {}); } catch (e0) {}
      }
      if (id === 'cam' && TV.cam.want && !TV.cam.live) { try { camStart(); } catch (e1) {} }
    }
  }

  /* 아직 켜지 않은 칸·닫은 칸 — 큰 타일 하나로 안내하고 톡 누르면 켠다 */
  function paintOff(app, dormant) {
    var b = TV.bd[app];
    var p = TV.el[app];
    if (!b || !p) return;
    if (p.getAttribute('data-offpaint') === (dormant ? 'd' : 'x') && b.querySelector('.vs-off')) return;
    p.setAttribute('data-offpaint', dormant ? 'd' : 'x');
    var ttl = APPS[app] ? APPS[app].ttl : app;
    var tip = dormant
      ? (app === 'cam' ? '카메라를 켜면 레키가 현장을 보면서 바로 답합니다.' : '톡 누르면 이 채널이 켜집니다.')
      : '이 칸을 닫았습니다. 톡 누르면 다시 켭니다.';
    b.innerHTML = '<div class="vs-off">'
      + '<b>' + chanNo(app) + '번 · ' + esc(ttl) + '</b>'
      + '<span>' + esc(tip) + '</span>'
      + '<button type="button" class="vt-btn" data-vsopen="' + esc(app) + '">' + (app === 'cam' ? '카메라 켜기' : '켜기') + '</button>'
      + '</div>';
    p.hidden = p.hidden;
  }

  function clearOff(app) {
    var p = TV.el[app];
    if (p) p.removeAttribute('data-offpaint');
  }

  function mkPane(app) {
    var p = mk('section', 'vs-tv');
    p.id = 'vs-tv-' + app;
    p.setAttribute('data-app', app);
    var ttl = app === 'main' ? '레키 AI' : (APPS[app] ? APPS[app].ttl : app);
    p.innerHTML = '<div class="vs-tv-hd">'
      + '<b class="vs-tv-no">' + (chanNo(app) || 1) + '</b>'
      + '<span class="vs-tv-ttl">' + ttl + '</span>'
      + '<span class="vs-tv-lb" data-lb>' + (app === 'main' ? 'LIVE' : '') + '</span>'
      + '<span class="vs-tv-grow"></span>'
      + '<button type="button" class="vs-tv-btn" data-a="solo" aria-label="전체화면으로 확대">확대</button>'
      + '<button type="button" class="vs-tv-btn x" data-a="close" aria-label="이 채널 닫기">닫기</button>'
      + '</div>'
      + '<div class="vs-tv-bd"></div>'
      + '<span class="af-i" aria-hidden="true"><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i></span>'
      + '<span class="af-ring" aria-hidden="true"></span>';
    TV.bd[app] = p.querySelector('.vs-tv-bd');
    return p;
  }

  function ensurePane(app) {
    if (TV.el[app]) return TV.el[app];
    var p = mkPane(app);
    WALL.appendChild(p);
    TV.el[app] = p;
    return p;
  }

  /* TV·지도 화면을 톡 누르면 그 채널을 전체화면으로 키운다(버튼·입력칸은 그대로 동작) */
  function bindTapSolo(app, sel) {
    var b = TV.bd[app];
    if (!b || b.getAttribute('data-tapsolo')) return;
    b.setAttribute('data-tapsolo', '1');
    b.addEventListener('pointerup', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('button, a, input, select, textarea, .vt-cam-bar, .vt-cam-prevbar, .leaflet-control')) return;
      if (!sel || !t.closest(sel)) return;
      if (TV.solo === app) return;
      window.rkTvSolo(app);
    });
  }

  /* PC 키보드 — 1·2·3·4 로 분할, Esc 로 확대 풀기, ←/→ 페이지 */
  try {
    document.addEventListener('keydown', function (ev) {
      if (!isOpen()) return;
      var t = ev.target;
      var tag = t && t.tagName ? String(t.tagName).toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var k = ev.key;
      if (k === '1' || k === '2' || k === '3' || k === '4') {
        var n = parseInt(k, 10);
        if (n === 1) { navHome(); }
        else ensureFill(n);
        ev.preventDefault();
        ev.stopPropagation();
      } else if (k === 'Escape') {
        if (TV.solo) {
          unSolo();
          ev.preventDefault();
          ev.stopPropagation();
        }
      } else if (k === 'ArrowRight') { nextPage(false); }
      else if (k === 'ArrowLeft') { prevPage(false); }
    }, true);
  } catch (eK) {}

  function af(app, ms) {
    var p = TV.el[app] || TV.el.main;
    if (!p) return;
    p.classList.remove('af');
    void p.offsetWidth;
    p.classList.add('af');
    try { clearTimeout(p._afT); } catch (e) {}
    p._afT = setTimeout(function () { try { p.classList.remove('af'); } catch (e) {} }, ms || 430);
  }

  /* ── 배치 ─────────────────────────────────────────────────────────────── */
  function applyLayout() {
    if (!WALL) return;
    var list;
    if (TV.view === 'home' && !TV.solo) list = ['main'];
    else {
      list = pageChans(TV.page);
      if (TV.cap > 0 && TV.cap < list.length) list = list.slice(0, TV.cap);
    }
    ORDER = list.slice();
    var visible = TV.solo ? [TV.solo] : list;
    var areas = ['main', 'sa', 'sb', 'sc'];
    for (var id in TV.el) {
      var p = TV.el[id];
      if (!p) continue;
      var at = visible.indexOf(id);
      p.hidden = (at < 0);
      if (at >= 0) p.style.gridArea = TV.solo ? 'main' : areas[at];
    }
    /* v602e — 새로 열린 칸은 책장처럼 펼쳐지고, 빈 칸을 톡해 확대하면 커지듯 들어온다 */
    try {
      var _pv = TV.vis || [], _wasSolo = TV.visSolo || '';
      for (var _vi = 0; _vi < visible.length; _vi++) {
        var _vid = visible[_vi], _vp = TV.el[_vid];
        if (!_vp) continue;
        var _vcls = '';
        if (TV.solo) { if (TV.solo !== _wasSolo) _vcls = 'solo-in'; }
        else if (_pv.indexOf(_vid) < 0) _vcls = 'pg-in';
        if (_vcls) {
          _vp.classList.remove('pg-in', 'solo-in');
          void _vp.offsetWidth;
          _vp.classList.add(_vcls);
          (function (el) {
            setTimeout(function () { try { el.classList.remove('pg-in', 'solo-in'); } catch (e0) {} }, 470);
          })(_vp);
        }
      }
      TV.vis = visible.slice();
      TV.visSolo = TV.solo;
    } catch (ePg) {}
    if (TV.solo) {
      WALL.setAttribute('data-tv', 'solo');
      TV.lay = Math.max(1, list.length);
    } else {
      TV.lay = list.length;
      WALL.setAttribute('data-tv', String(list.length));
    }
    if (RET) { RET.hidden = !TV.solo; if (!RET.hidden) { try { placeRet(); } catch (ePR) {} setTimeout(function () { try { placeRet(); } catch (ePR2) {} }, 260); setTimeout(function () { try { placeRet(); } catch (ePR3) {} }, 700); } }
    /* v603 — 5페이지(운전)일 때만 운전 모드 색·표시를 켠다 */
    try { WALL.setAttribute('data-drive', (!TV.solo && TV.view === 'page' && TV.page === 5) ? '1' : '0'); } catch (eDrv0) {}
    paintPages(); paintNumbers(); paintNav();
    setTimeout(afterShow, 60);
    setTimeout(afterShow, 320);
  }

  function paintNumbers() {
    /* v603 — 운전 모드에서는 1~4번·역할 이름으로 (일반 채널 번호와 섞이지 않게)
       v607 (#94008) — 분할 화면은 어느 페이지든 보이는 자리 그대로 1·2·3·4번으로 적는다.
       사장님: "멀티 앱에 2번, 3번, 4번. 그래야 헷갈리지가 않아." 확대(solo)했을 때만 원래 채널 번호. */
    var drive = !!(TV.view === 'page' && TV.page === 5 && !TV.solo);
    for (var i = 0; i < ORDER.length; i++) {
      var p = TV.el[ORDER[i]];
      if (!p || p.hidden) continue;
      var b = p.querySelector('.vs-tv-no');
      if (b) b.textContent = TV.solo ? String(chanNo(ORDER[i]) || (i + 1)) : String(i + 1);
      var t = p.querySelector('.vs-tv-ttl');
      if (t) t.textContent = drive ? (DRIVE_TTL[ORDER[i]] || (APPS[ORDER[i]] ? APPS[ORDER[i]].ttl : ORDER[i]))
                                   : (ORDER[i] === 'main' ? '레키 AI' : (APPS[ORDER[i]] ? APPS[ORDER[i]].ttl : ORDER[i]));
    }
  }

  function afterShow() {
    if (!WALL) return;
    var vis = currentVisible();
    for (var i = 0; i < vis.length; i++) {
      var pe = TV.el[vis[i]];
      if (!pe) continue;
      var w = pe.clientWidth || 0;
      if (w) pe.classList.toggle('narrow', w < 250);
    }
    if (vis.indexOf('map') >= 0 && TV.map.m) { try { TV.map.m.invalidateSize(); } catch (e0) {} }
    if (vis.indexOf('gps') >= 0 && TV.gps.m) { try { TV.gps.m.invalidateSize(); } catch (e1) {} }
    if (vis.indexOf('cam') >= 0) { try { var v = $('vt-cam-vid'); if (v && v.paused) v.play(); } catch (e2) {} }
  }

  function currentVisible() {
    var out = [];
    for (var i = 0; i < ORDER.length; i++) {
      var p = TV.el[ORDER[i]];
      if (p && !p.hidden) out.push(ORDER[i]);
    }
    if (TV.solo) return [TV.solo];
    return out;
  }

  /* ── 채널 열기·닫기 ───────────────────────────────────────────────────── */
  function openApp(app, opts) {
    opts = opts || {};
    if (!build()) return false;
    if (!APPS[app]) return false;
    var pg = pageOf(app);
    var wasSame = (TV.view === 'page' && TV.page === pg && !TV.solo && !TV.off[app]);
    TV.off[app] = false;
    clearOff(app);
    if (app === 'cam') TV.cam.want = true;
    if (!wasSame) pushNav();
    if (TV.view === 'page' && TV.page !== pg) pausePage(TV.page);
    TV.view = 'page'; TV.page = pg; TV.solo = '';
    if (TV.cap < 2) TV.cap = 4;
    if (!wasSame) slideTo('l');
    var o = {}; o[app] = opts;
    activatePage(pg, o);
    applyLayout();
    af(app);
    return true;
  }

  function closeApp(app, silent) {
    if (!app || app === 'main') return false;
    var at = ORDER.indexOf(app);
    TV.off[app] = true;
    if (TV.solo === app) TV.solo = '';
    if (app === 'cam') { TV.cam.want = false; try { camStop(); } catch (e0) {} }
    if (app === 'cctv') { try { cctvStop(); } catch (e1) {} }
    /* v602e — 유튜브 칸을 닫으면 임베드 재생도 멈춘다(소리만 나는 일 방지) */
    if (app === 'youtube') { try { TV.yt.play = ''; TV.yt.playTitle = ''; TV.yt.items = null; TV.yt.forQ = ''; } catch (eYc) {} }
    TV.built[app] = 0;
    paintOff(app);
    applyLayout();
    void at; void silent;
    return true;
  }

  function stopApp(app) {
    if (app === 'cam') camStop();
    if (app === 'cctv') cctvStop();
    if (app === 'map' && TV.map.m) { try { TV.map.m.remove(); } catch (e0) {} TV.map.m = null; }
    if (app === 'gps' && TV.gps.m) { try { TV.gps.m.remove(); } catch (e1) {} TV.gps.m = null; }
  }

  function resetAll() {
    TV.solo = '';
    TV.view = 'home';
    TV.cap = 4;
    pausePage(TV.page);
    TV.page = 1;
    /* v607 — 대화방을 닫으면 2·3·4번 칸도 기본(현장 카메라·실시간 위치·요금·서류)으로 돌려 둔다 */
    try { for (var _k in TV.slots) if (TV.slots.hasOwnProperty(_k)) { evictApp(TV.slots[_k][1]); evictApp(TV.slots[_k][2]); evictApp(TV.slots[_k][3]); } } catch (eSl) {}
    TV.slots = {}; TV.slotAt = {};
    if (WALL) applyLayout();
    paintPages(); paintNav();
    return true;
  }

  /* ── 확대 / 복귀 ───────────────────────────────────────────────────────── */
  function solo(app) {
    if (!build()) return false;
    if (!TV.el[app]) return false;
    var pg = pageOf(app);
    if (TV.view === 'page' && TV.page !== pg) pausePage(TV.page);
    pushNav();
    TV.page = pg; TV.view = 'page'; TV.solo = app;
    TV.off[app] = false;
    if (!TV.built[app]) { TV.built[app] = 1; try { render(app, {}); } catch (e0) {} }
    applyLayout();
    af(app);
    try { if (typeof setToast === 'function') setToast((APPS[app] ? APPS[app].ttl : '') + ' — 전체화면. 위 [분할로 복귀]를 누르면 원래 분할로 돌아갑니다.'); } catch (e) {}
    return true;
  }

  function unSolo() {
    if (!TV.solo) return false;
    var was = TV.solo;
    TV.solo = '';
    if (TV.view !== 'page') TV.view = 'page';
    applyLayout();
    if (TV.el[was]) af(was, 320);
    try { if (typeof setToast === 'function') setToast('분할 화면으로 돌아왔습니다.'); } catch (e) {}
    return true;
  }

  /* ── ① 요금·서류 채널 ─────────────────────────────────────────────────── */
  function renderDoc(opts) {
    var b = TV.bd.doc;
    if (!b) return;
    var tab = (opts && opts.tab) || TV.doc.tab || 'calc';
    if (opts && opts.tier) TV.doc.tier = opts.tier | 0;
    TV.doc.tab = tab;
    if (window.rkDocPaneView && ['tax', 'card', 'all', 'car', 'check', 'box'].indexOf(tab) >= 0) {
      b.innerHTML = window.rkDocPaneView(tab);
      if (window.rkDocPaneBind) { try { window.rkDocPaneBind(b, tab, renderDoc); } catch (eDB) {} }
      return;
    }
    var tiers = ['1구간', '2구간', '3구간', '4구간', '5구간'];
    var desc = ['1톤 이하', '1톤 초과~2.5톤', '2.5톤 초과~5톤', '5톤 초과~10톤', '10톤 초과'];
    var fee = [];
    try {
      for (var i = 0; i < 5; i++) fee.push(FEE5[0][1][i]);
    } catch (eF) { fee = [0, 0, 0, 0, 0]; }
    var t = TV.doc.tier;
    var html = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">';
    html += '<div class="vt-tabs">'
      + '<button type="button" data-tab="calc"' + (tab === 'calc' ? ' data-on="1"' : '') + '>표준요금계산서</button>'
      + '<button type="button" data-tab="consent"' + (tab === 'consent' ? ' data-on="1"' : '') + '>구난동의서</button>'
      + '</div>';
    html += '<div class="vt-scroll" style="display:flex;flex-direction:column;gap:5px">';
    html += '<div class="vt-tier">';
    for (var k = 0; k < 5; k++) {
      html += '<button type="button" data-tier="' + (k + 1) + '"' + (t === k + 1 ? ' data-on="1"' : '') + '>'
        + '<b>' + (k + 1) + '</b><span>' + tiers[k] + ' · ' + desc[k] + '</span><em>' + won(fee[k]) + '</em></button>';
    }
    html += '</div>';
    html += '<p class="vt-note" style="margin:2px 0 0">10km 기본요금(국토부 표준). 구간을 톡 누르면 그 요금으로 서류를 엽니다.</p>';
    if (TV.doc.hb) html += '<p class="vt-note" style="color:#b45309"><b>판독:</b> ' + String(TV.doc.hb) + ' → 계산서에 하체작업 1건이 함께 들어갑니다.</p>';
    html += '<div class="vt-fee-big">' + (t ? (tiers[t - 1] + ' 10km 기본 ' + won(fee[t - 1] || 0)) : '구간을 골라 주세요') + '</div>';
    html += '</div>';
    html += '<div class="vt-row">'
      + '<button type="button" class="vt-btn" data-act="calc">계산서 작성</button>'
      + '<button type="button" class="vt-btn teal" data-act="consent">동의서 작성</button>'
      + '</div>';
    html += '<div class="vt-row">'
      + '<button type="button" class="vt-btn gray" data-act="img">이미지로 저장</button>'
      + '<button type="button" class="vt-btn gray" data-act="km">거리 계산</button>'
      + '</div>';
    /* v603 — 누구나 쓰는 공용 창: 만능 문서 · 세금계산서 · 명함 */
    html += '<div class="vt-row trio">'
      + '<button type="button" class="vt-btn" data-act="hand">손글씨</button>'
      + '<button type="button" class="vt-btn gray" data-act="all">만능 문서</button>'
      + '<button type="button" class="vt-btn gray" data-act="tax">세금계산서</button>'
      + '<button type="button" class="vt-btn gray" data-act="card">명함</button>'
      + '</div>';
    html += '</div>';
    b.innerHTML = html;

    b.querySelectorAll('[data-tab]').forEach(function (bt) {
      bt.addEventListener('click', function () { renderDoc({ tab: bt.getAttribute('data-tab') }); });
    });
    b.querySelectorAll('[data-tier]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        TV.doc.tier = parseInt(bt.getAttribute('data-tier'), 10) || 0;
        try { window._vsLastTier = TV.doc.tier; } catch (eT) {}
        renderDoc({ tab: TV.doc.tab });
      });
    });
    b.querySelectorAll('[data-act]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var a = bt.getAttribute('data-act');
        toast('요금·서류 채널 — 잠시만요.');
        try {
          if (a === 'calc') { goFull('표준요금계산서', function () { if (typeof openCalc === 'function') openCalc(); }); }
          else if (a === 'consent') {
            goFull('구난동의서', function () {
              if (typeof docPickRun === 'function') docPickRun('consent');
              else if (typeof openConsent === 'function') openConsent();
              else if (typeof openCalc === 'function') openCalc();
            });
          } else if (a === 'img') {
            goFull('서류 이미지', function () {
              if (typeof docImgRun === 'function') docImgRun('calc');
              else if (typeof openCalc === 'function') openCalc();
            });
          } else if (a === 'km') {
            goFull('거리 계산', function () {
              if (typeof openCalcWithKm === 'function') openCalcWithKm(TV.doc.km);
              else if (typeof openCalc === 'function') openCalc();
            });
          } else if (a === 'all') {
            renderDoc({ tab: 'all' });
          } else if (a === 'tax') {
            renderDoc({ tab: 'tax' });
          } else if (a === 'card') {
            renderDoc({ tab: 'card' });
          } else if (a === 'hand') {
            try { if (window.rkDocScan) window.rkDocScan(TV.doc.tab === 'consent' ? 'consent' : 'calc'); } catch (eHw) {}
          }
        } catch (eA) {}
      });
    });
  }

  /* 서류·광고처럼 큰 화면이 필요할 때 — 대화방을 유리 미니 탭으로 잠시 내리고 그 화면을 보여 준다
     (대화방이 더 위에 있어 아래 계산서 창이 가려지는 것을 막는다) */
  function goFull(label, fn) {
    try { if (window.rkVsMin) window.rkVsMin(); } catch (e0) {}
    try { if (window.rkVsMiniForSite) window.rkVsMiniForSite(label || ''); } catch (e1) {}
    setTimeout(function () { try { fn(); } catch (e2) {} }, 70);
  }

  /* ── ② 지도 채널 / 기사 GPS ───────────────────────────────────────────── */
  function here() {
    try {
      if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
        return { lat: Number(lastLat), lng: Number(lastLng), place: String(typeof lastPlace !== 'undefined' ? lastPlace : '') };
      }
    } catch (e0) {}
    return null;
  }

  function askHere(cb) {
    var h = here();
    if (h) { cb(h); return; }
    var done = false;
    var fin = function (v) { if (done) return; done = true; cb(v); };
    var fallback = function () {
      var h2 = here();
      fin(h2 || { lat: 37.5665, lng: 126.9780, place: '서울' });
    };
    try {
      if (typeof findMyLocation === 'function') {
        findMyLocation(function (ok) { fin(here() || { lat: 37.5665, lng: 126.9780, place: '' }); });
        setTimeout(fallback, 6000);
        return;
      }
    } catch (e0) {}
    fallback();
  }

  function renderMap(app) {
    var b = TV.bd[app];
    if (!b) return;
    var isGps = (app === 'gps');
    var st = isGps ? TV.gps : TV.map;
    b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
      + '<div class="vt-map" id="vt-map-' + app + '"></div>'
      + '<div class="vt-row">'
      + '<button type="button" class="vt-btn gray" data-m="me">내 위치</button>'
      + (isGps
        ? '<button type="button" class="vt-btn" data-m="fleet">관제 열기</button>'
        : '<button type="button" class="vt-btn" data-m="cctv">주변 CCTV</button>')
      + '</div>'
      + '<p class="vt-note" data-note>' + (isGps
        ? '기사 내 위치를 실시간으로 잡습니다. 회사 코드를 넣으면 소속 기사 전원이 같은 지도에 표시됩니다.'
        : '내 위치와 주변을 지도에서 봅니다. 손가락으로 확대·이동할 수 있습니다.') + '</p>'
      + '</div>';
    var box = $('vt-map-' + app);
    if (typeof rkCmapLeaf !== 'function') {
      if (box) box.innerHTML = '<p class="vt-note" style="padding:8px">지도를 불러오지 못했습니다.</p>';
      return;
    }
    rkCmapLeaf(function (ok) {
      if (!ok) {
        if (box) box.innerHTML = '<p class="vt-note" style="padding:8px">지도를 불러오지 못했습니다 — 잠시 뒤 다시 열어 주세요.</p>';
        return;
      }
      askHere(function (h) {
        try {
          var m = L.map(box, {
            zoomControl: false, attributionControl: false, minZoom: 7, maxZoom: 19,
            dragging: true, touchZoom: true, scrollWheelZoom: true, doubleClickZoom: false,
            boxZoom: false, keyboard: false
          }).setView([h.lat, h.lng], 15);
          st.m = m;
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(m);
          /* v676 (사장님 지시 #103153) — 파란 점만 있던 내 위치 마커에 레키 아이콘 핀을 함께 */
          var dot = L.divIcon({
            className: 'vt-me',
            html: '<div class="vt-me-pin"><img src="assets/rekki-mascot/rekki_hair_official.webp?v=676" width="40" height="40" alt="" decoding="async"><span class="vt-me-dot"></span></div>',
            iconSize: [44, 46], iconAnchor: [22, 43]
          });
          L.marker([h.lat, h.lng], { icon: dot }).addTo(m);
          L.circle([h.lat, h.lng], { radius: 120, color: '#0ea5e9', weight: 1, opacity: .45, fillColor: '#38bdf8', fillOpacity: .12 }).addTo(m);
          setTimeout(function () { try { m.invalidateSize(); } catch (eS) {} }, 180);
        } catch (eM) {}
      });
    });
    bindTapSolo(app, '.vt-map');
    b.querySelectorAll('[data-m]').forEach(function (bt) {      bt.addEventListener('click', function () {
        var k = bt.getAttribute('data-m');
        if (k === 'me' || k === 'fleet') {
          askHere(function (h) {
            try { if (st.m) st.m.setView([h.lat, h.lng], 16); } catch (e0) {}
          });
          if (k === 'fleet') { try { if (typeof openFleetMap === 'function') openFleetMap(); } catch (e1) {} }
        } else if (k === 'cctv') { window.rkTvOpen('cctv'); }
      });
    });
  }

  /* ── ③ 도로 CCTV 채널 ─────────────────────────────────────────────────── */
  function cctvStop() {
    if (TV.cctv.hls) { try { TV.cctv.hls.destroy(); } catch (e0) {} TV.cctv.hls = null; }
    var v = $('vt-cctv-vid');
    if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e1) {} }
  }

  function renderCctv(opts) {
    var b = TV.bd.cctv;
    if (!b) return;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
        + '<div class="vt-cctv-vidbox"><video id="vt-cctv-vid" playsinline muted autoplay></video>'
        + '<span class="vt-cctv-state" id="vt-cctv-st">가까운 도로 CCTV를 찾고 있어요…</span></div>'
        + '<div class="vt-list vt-scroll" id="vt-cctv-list" style="max-height:38%"></div>'
        + '</div>';
    }
    if (!TV.cctv.items.length || (opts && opts.refresh)) cctvLoad();
    else cctvPaint();
    bindTapSolo('cctv', '.vt-cctv-vidbox');
  }

  function cctvLoad() {
    askHere(function (h) {
      var url = API + '/api/cctv?lat=' + encodeURIComponent(Number(h.lat).toFixed(5))
        + '&lng=' + encodeURIComponent(Number(h.lng).toFixed(5)) + '&radiusKm=15&limit=8';
      cctvState('가까운 도로 CCTV를 찾고 있어요…');
      fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) { cctvState('CCTV 목록을 받지 못했습니다 — 잠시 뒤 다시 열어 주세요.'); return; }
        TV.cctv.items = j.items || [];
        if (!TV.cctv.items.length) { cctvState('이 근처에는 실시간 도로 CCTV가 없습니다.'); cctvPaint(); return; }
        cctvPaint();
        cctvPlay(0);
      }).catch(function () { cctvState('CCTV 목록을 받지 못했습니다 — 잠시 뒤 다시 열어 주세요.'); });
    });
  }

  function cctvState(t) {
    var e = $('vt-cctv-st');
    if (e) e.textContent = t;
  }

  function cctvPaint() {
    var box = $('vt-cctv-list');
    if (!box) return;
    var it = TV.cctv.items || [];
    if (!it.length) { box.innerHTML = ''; return; }
    box.innerHTML = it.slice(0, 8).map(function (x, i) {
      return '<button type="button" class="vt-card" data-i="' + i + '" style="text-align:left;cursor:pointer">'
        + '<b>' + esc(String(x.name || ('CCTV ' + (i + 1)))) + '</b>'
        + '<span>' + (x.distKm != null ? (x.distKm + 'km') : '') + (i === 0 ? ' · 가장 가까움' : '') + '</span></button>';
    }).join('');
    box.querySelectorAll('[data-i]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var i = parseInt(bt.getAttribute('data-i'), 10) || 0;
        cctvPlay(i);
      });
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function cctvPlay(i) {
    var it = (TV.cctv.items || [])[i];
    var v = $('vt-cctv-vid');
    if (!it || !v) return;
    TV.cctv.sel = it.name || '';
    TV.cctv.idx = i;
    var stream = API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || '');
    it.stream = stream;
    cctvState('연결 중… · ' + String(it.name || ''));
    if (!v._vtHook) {
      v._vtHook = 1;
      try {
        v.addEventListener('playing', function () { cctvState('실시간 재생 중 · ' + (TV.cctv.sel || '')); });
        v.addEventListener('waiting', function () { cctvState('다시 연결 중… · ' + (TV.cctv.sel || '')); });
      } catch (eH) {}
    }
    try { clearTimeout(TV.cctv.t1); } catch (eT) {}
    TV.cctv.t1 = setTimeout(function () {
      if (v.videoWidth) return;
      var box = v.parentNode;
      if (box && !box.querySelector('.vt-cctv-alt')) {
        var a = mk('a', 'vt-btn gray vt-cctv-alt', '국토부 CCTV 지도로 보기');
        a.href = 'https://www.its.go.kr/map/cctv';
        a.target = '_blank';
        a.rel = 'noopener';
        a.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;z-index:3;font-size:10px;';
        box.appendChild(a);
      }
      cctvState('영상이 늦게 열립니다 — [국토부 CCTV 지도로 보기]를 늘러 보세요.');
    }, 12000);
    try { if (TV.cctv.hls) { TV.cctv.hls.destroy(); TV.cctv.hls = null; } } catch (e0) {}
    try { v.removeAttribute('src'); v.load(); } catch (e1) {}
    if (typeof rkCctvHls !== 'function') { v.src = stream; return; }
    rkCctvHls(function () {
      if (window.Hls && Hls.isSupported()) {
        var h = new Hls({
          enableWorker: true, maxBufferLength: 40, backBufferLength: 30,
          liveSyncDurationCount: 4, liveMaxLatencyDurationCount: 14,
          manifestLoadingTimeOut: 12000, levelLoadingTimeOut: 12000, fragLoadingTimeOut: 20000
        });
        TV.cctv.hls = h;
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { v.play(); } catch (e2) {} });
        h.on(Hls.Events.ERROR, function (ev, d) { if (d && d.fatal) cctvState('영상이 잠시 끊겼습니다 — 다른 CCTV를 눌러 보세요.'); });
        h.attachMedia(v);
        try { h.loadSource(stream); h.startLoad(); } catch (e3) {}
      } else {
        v.src = stream;
        try { v.play(); } catch (e4) {}
      }
    });
  }

  /* ── ④ 카메라 양방향 채널 ─────────────────────────────────────────────── */
  var CAM_PROMPT = '현장 렉카·긴급출동 판독. ①차종·톤수·특장 여부(카고·윙바디·트랙터·트레일러) '
    + '②적재물(짐) 실림/공차 여부, 과적·낙하·하역·크레인 필요 여부 '
    + '③쪼인트(프로펠러 샤프트·구동축) 탈거·파손, 하체 걸림, 차축·타이어 파손 여부 '
    + '④필요한 작업(쪼인트 탈거·윈치 구난·언더리프트)을 판단해 summary 에 적어 주세요.';

  function renderCam(opts) {
    var b = TV.bd.cam;
    if (!b) return;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      b.innerHTML = '<div class="vt-cam" style="padding:2px 8px 8px">'
        + '<div class="vt-cam-v">'
        + '<video id="vt-cam-vid" playsinline autoplay muted></video>'
        + '<span class="vt-cam-badge bi" id="vt-cam-badge"><i></i>양방향</span>'
        + '<span class="vt-cam-flash" id="vt-cam-flash"></span>'
        + '<div class="vt-cam-prev" id="vt-cam-prev" hidden>'
        + '<img id="vt-cam-shot" alt="방금 찍은 화면">'
        + '<video id="vt-cam-recv" playsinline controls muted hidden></video>'
        + '<span class="vt-cam-prevlb" id="vt-cam-prevlb">방금 찍은 화면</span>'
        + '<div class="vt-cam-prevbar">'
        + '<button type="button" class="vt-btn" data-c="keep">판독</button>'
        + '<a class="vt-btn gray" id="vt-cam-dl" download hidden>저장</a>'
        + '<button type="button" class="vt-btn warn" data-c="drop">버리기</button>'
        + '</div>'
        + '</div>'
        + '</div>'
        + '<div class="vt-cam-bar">'
        + '<button type="button" class="vt-btn" data-c="shot">찍어</button>'
        + '<button type="button" class="vt-btn teal" data-c="ask">판독</button>'
        + '<button type="button" class="vt-btn gray" data-c="flip">앞·뒤</button>'
        + '</div>'
        + '<p class="vt-cam-tip">카메라를 보며 “이 차 몇 톤이야”·“짐 실렸어?”·“쪼인트 봐줘”라고 말하면 레키가 화면을 읽고 바로 답합니다.</p>'
        + '<button type="button" class="vt-btn warn vt-cam-retry" data-c="retry" id="vt-cam-retry" hidden>카메라 다시 켜기</button>'
        + '<div class="vt-cam-res" id="vt-cam-res" hidden></div>'
        + '</div>';
      b.querySelectorAll('[data-c]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var k = bt.getAttribute('data-c');
          if (k === 'shot') { camSnap(true); }
          else if (k === 'ask') { if (TV.cam.shot && TV.cam.shot.kind === 'photo') camReadWith(TV.cam.shot.url, '방금 찍은 사진'); else camRead('이 화면 판독해 줘'); }
          else if (k === 'flip') { camFlip(); }
          else if (k === 'keep') { if (TV.cam.shot) camReadWith(TV.cam.shot.url, '방금 찍은 사진'); }
          else if (k === 'drop') { camDiscard(true); }
          else if (k === 'retry') { camStart(); }
        });
      });
    }
    if (!TV.cam.live) camStart();
    else camPaint();
    bindTapSolo('cam', '.vt-cam-v');
  }

  function camPaint() {
    var badge = $('vt-cam-badge');
    if (badge) badge.className = 'vt-cam-badge' + (TV.cam.live ? ' bi' : '');
    var t = badge ? badge.lastChild : null;
    if (t && t.nodeType === 3) t.nodeValue = TV.cam.live ? '양방향' : '연결 중';
    var lb = TV.el.cam ? TV.el.cam.querySelector('[data-lb]') : null;
    if (lb) { lb.textContent = TV.cam.live ? '양방향' : '대기'; lb.className = 'vs-tv-lb' + (TV.cam.live ? ' rec' : ''); }
    var rb = $('vt-cam-retry');
    if (rb && TV.cam.live) rb.hidden = true;
  }
  function showCamRetry(on) { var b = $('vt-cam-retry'); if (b) b.hidden = !on; }
  /* 다른 카메라(숨은 AI 카메라·이전 스트림) 트랙을 먼저 정리한다 — 모바일은 카메라를 하나만 열 수 있다 */
  function stopOtherCamStreams(exceptV) {
    try {
      var vs = document.querySelectorAll('video');
      for (var i = 0; i < vs.length; i++) {
        var vv = vs[i];
        if (!vv || vv === exceptV) continue;
        var ss = null;
        try { ss = vv.srcObject; } catch (e0) { ss = null; }
        if (ss && ss.getTracks) {
          try { ss.getTracks().forEach(function (t) { try { t.stop(); } catch (e1) {} }); } catch (e2) {}
          try { vv.srcObject = null; } catch (e3) {}
        }
      }
    } catch (e4) {}
    try { if (window.rkCamStopStream) window.rkCamStopStream(); } catch (e5) {}
    try { if (window.rkCamIsOpen && window.rkCamIsOpen()) { if (window.rkCamClose) window.rkCamClose(); } } catch (e6) {}
  }

  function camStart() {
    var v = $('vt-cam-vid');
    if (!v) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      camNote('이 기기에서는 카메라를 열 수 없습니다.');
      showCamRetry(true);
      return;
    }
    if (TV.cam.busy) return;
    TV.cam.busy = true;
    camNote('');
    showCamRetry(false);
    /* 이전 스트림·다른 카메라(숨은 AI 카메라) 트랙을 먼저 정리 */
    if (TV.cam.stream) {
      try { TV.cam.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e00) {} }); } catch (e01) {}
      TV.cam.stream = null;
    }
    TV.cam.live = false;
    try { stopOtherCamStreams(v); } catch (e02) {}
    var token = (TV.cam._tk || 0) + 1;
    TV.cam._tk = token;
    var settled = false;
    var got = function (s) {
      if (TV.cam._tk !== token) { try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (eSt) {} return; }
      settled = true;
      TV.cam.busy = false;
      TV.cam.stream = s;
      TV.cam.live = true;
      try {
        v.srcObject = s;
        var pp = v.play();
        if (pp && pp.catch) pp.catch(function () {});
      } catch (e0) {}
      showCamRetry(false);
      camPaint();
      camNote('');
    };
    var fail = function (msg) {
      if (settled || TV.cam._tk !== token) return;
      settled = true;
      TV.cam.busy = false;
      TV.cam.live = false;
      camPaint();
      camNote(msg || '카메라 권한이 꺼져 있어 화면이 안 나옵니다. 아래 [카메라 다시 켜기]를 누르거나 폰 설정에서 카메라를 허용해 주세요.');
      showCamRetry(true);
    };
    var opts = { video: { facingMode: TV.cam.facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
    try {
      navigator.mediaDevices.getUserMedia(opts).catch(function () {
        return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }).then(got).catch(function (err) {
        /* 장치가 바쁘거나 권한 문제 — 잠깐 뒤 한 번 더 시도하고, 그래도 안 되면 다시 켜기 버튼 */
        setTimeout(function () {
          if (settled || TV.cam._tk !== token) return;
          navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then(got).catch(function () {
            fail('');
          });
        }, 450);
      });
      /* 연결 중에 멈춘 채로 남지 않게 — 9초 안에 안 붙으면 다시 켜기 버튼 */
      setTimeout(function () {
        if (!settled && TV.cam._tk === token && !TV.cam.live) fail('');
      }, 9000);
    } catch (eGS) { fail(''); }
  }

  function camStop() {
    if (TV.cam.rec) { try { TV.cam.rec.stop(); } catch (e0) {} TV.cam.rec = null; }
    try { camDiscard(false); } catch (eD) {}
    if (TV.cam.stream) {
      try { TV.cam.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e1) {}
      TV.cam.stream = null;
    }
    TV.cam.live = false;
    var v = $('vt-cam-vid');
    if (v) { try { v.srcObject = null; } catch (e2) {} }
    camPaint();
  }

  function camFlip() {
    TV.cam.facing = (TV.cam.facing === 'environment') ? 'user' : 'environment';
    camStop();
    camStart();
  }

  function camNote(t) {
    var r = $('vt-cam-res');
    if (!r) return;
    if (!t) { r.hidden = true; r.textContent = ''; return; }
    r.hidden = false;
    r.textContent = t;
  }

  function camFlash() {
    var f = $('vt-cam-flash');
    if (!f) return;
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  }

  /* 방금 찍은 것을 채널 안에 바로 보여 준다 — [판독] [저장] [버리기] */
  function camShowShot(kind, url, dur) {
    var wrap = $('vt-cam-prev');
    var im = $('vt-cam-shot');
    var rv = $('vt-cam-recv');
    var dl = $('vt-cam-dl');
    var lb = $('vt-cam-prevlb');
    if (!wrap) return;
    camDiscard(false);
    TV.cam.shot = { kind: kind, url: url, at: Date.now(), blob: (kind === 'video' ? url : '') };
    if (kind === 'video') {
      if (im) { im.hidden = true; im.removeAttribute('src'); }
      if (rv) { rv.hidden = false; rv.src = url; try { rv.play(); } catch (e0) {} }
      if (lb) lb.textContent = '방금 찍은 영상' + (dur ? (' · ' + dur + '초') : '');
      if (dl) { dl.href = url; dl.setAttribute('download', '렉카현장_' + Date.now() + '.webm'); dl.hidden = false; }
    } else {
      if (rv) { rv.hidden = true; rv.removeAttribute('src'); }
      if (im) { im.hidden = false; im.src = url; }
      if (lb) lb.textContent = '방금 찍은 화면';
      if (dl) { dl.href = url; dl.setAttribute('download', '렉카현장_' + Date.now() + '.jpg'); dl.hidden = false; }
    }
    wrap.hidden = false;
    af('cam', 320);
  }

  /* 버리기 — 찍은 것을 지우고 실시간 화면으로 되돌린다 */
  function camDiscard(announce) {
    var wrap = $('vt-cam-prev');
    var rv = $('vt-cam-recv');
    var im = $('vt-cam-shot');
    if (TV.cam.shot && TV.cam.shot.kind === 'video' && TV.cam.shot.url) {
      try { URL.revokeObjectURL(TV.cam.shot.url); } catch (e0) {}
    }
    TV.cam.shot = null;
    if (rv) { try { rv.pause(); } catch (e1) {} rv.removeAttribute('src'); rv.hidden = true; }
    if (im) { im.hidden = true; im.removeAttribute('src'); }
    if (wrap) wrap.hidden = true;
    var v = $('vt-cam-vid');
    if (v && TV.cam.live) { try { v.play(); } catch (e2) {} }
    if (announce) {
      camNote('실시간 화면으로 돌아왔습니다.');
      tvSay('방금 찍은 것을 버렸습니다. 다시 실시간 화면입니다.', { quietBub: true });
    }
    return true;
  }

  /* 지금 화면 한 장 — dataURL */
  function camFrame() {
    var v = $('vt-cam-vid');
    if (!v || !v.videoWidth) return '';
    var w = v.videoWidth, h = v.videoHeight;
    var sc = Math.min(1, 1280 / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w * sc));
    c.height = Math.max(2, Math.round(h * sc));
    try {
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.86);
    } catch (e) { return ''; }
  }

  /* 화면 없이 한 장만 찍는다 — 다른 채널(유튜브·CCTV)이 흐르는 중에도 그대로 둔다 */
  function camSnapNoPane(cb) {
    if (TV.cam.stream) { cb(camFrame()); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { cb(''); return; }
    var tmpV = document.createElement('video');
    tmpV.setAttribute('playsinline', '');
    tmpV.muted = true;
    tmpV.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(tmpV);
    navigator.mediaDevices.getUserMedia({ video: { facingMode: TV.cam.facing, width: { ideal: 1280 } }, audio: false })
      .catch(function () { return navigator.mediaDevices.getUserMedia({ video: true, audio: false }); })
      .then(function (s) {
        tmpV.srcObject = s;
        var done = function () {
          var url = '';
          try {
            var w = tmpV.videoWidth, h = tmpV.videoHeight;
            if (w && h) {
              var sc = Math.min(1, 1280 / Math.max(w, h));
              var c = document.createElement('canvas');
              c.width = Math.round(w * sc); c.height = Math.round(h * sc);
              c.getContext('2d').drawImage(tmpV, 0, 0, c.width, c.height);
              url = c.toDataURL('image/jpeg', 0.86);
            }
          } catch (e0) {}
          try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e1) {}
          try { tmpV.srcObject = null; tmpV.parentNode.removeChild(tmpV); } catch (e2) {}
          cb(url);
        };
        try { tmpV.play(); } catch (e3) {}
        setTimeout(done, 420);
      })
      .catch(function () {
        try { tmpV.parentNode.removeChild(tmpV); } catch (e4) {}
        cb('');
      });
  }

  /* 찍어 — 사진 한 장 + 바로 판독 */
  function camSnap(andRead) {
    camFlash();
    var url = camFrame();
    if (url) {
      camShowShot('photo', url);
      if (andRead === false) { camNote('사진을 찍었습니다. [판독]을 누르면 레키가 읽습니다.'); return true; }
      camReadWith(url, '방금 찍은 사진');
      return true;
    }
    camSnapNoPane(function (u2) {
      if (!u2) { tvSay('카메라를 열지 못했어요. 폰 설정에서 카메라 권한을 확인해 주세요.'); return; }
      camShowShot('photo', u2);
      camReadWith(u2, '방금 찍은 사진');
    });
    return true;
  }

  /* ── 카메라 판독(양방향) ───────────────────────────────────────────────── */
  function camRead(ut) {
    if (TV.cam.busy) return true;
    camFlash();
    var url = camFrame();
    if (!url) {
      camSnapNoPane(function (u) {
        if (!u) { tvSay('카메라 화면을 아직 받지 못했어요. 카메라 채널을 켜 주세요.'); return; }
        camReadWith(u, ut);
      });
      return true;
    }
    camReadWith(url, ut);
    return true;
  }

  function camReadWith(dataUrl, ut) {
    if (!dataUrl || TV.cam.busy) return;
    TV.cam.busy = true;
    camNote('레키가 화면을 읽고 있어요…');
    try {
      fetch(API + '/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl, prompt: CAM_PROMPT })
      }).then(function (r) { return r.json(); }).then(function (j) {
        TV.cam.busy = false;
        if (!j || !j.ok || !j.result) { camFail(ut); return; }
        camAnswer(j.result, ut);
      }).catch(function () { TV.cam.busy = false; camFail(ut); });
    } catch (e) { TV.cam.busy = false; camFail(ut); }
  }

  function camFail(ut) {
    camNote('화면을 읽지 못했어요. 한 번 더 비춰 주세요.');
    tvSay('화면을 읽지 못했어요. 차가 잘 보이게 한 번 더 비춰 주시면 바로 판독할게요.');
    void ut;
  }

  /* 판독 결과 → 렉카·구난 4가지 항목으로 정리 */
  function camFacts(res) {
    var all = [
      res.summary, res.notes, res.workDetail, res.undercarDetail,
      (res.features || []).join(' '), (res.underParts || []).join(' '),
      (res.damaged_parts || []).join(' '), (res.rescueSignals || []).join(' ')
    ].join(' ');

    var car = String(res.carType || '').trim();
    var tier = parseInt(res.tier, 10) || 0;
    var spec = !!res.specialEquip;
    var l1 = '① 차종·톤수: ' + (car ? (car + (tier >= 1 && tier <= 5 ? ' (' + tier + '구간)' : '')) : '확인 안 됨')
      + (spec ? ' · 특장' : '');

    var l2;
    if (/(적재|짐|화물|만재|과적|하역|낙하|적재함)/.test(all)) {
      var extra = /(과적)/.test(all) ? '과적 의심' : (/(낙하|떨어|쏟)/.test(all) ? '낙하·쏟아짐' : '');
      l2 = '② 적재물: 있음' + (extra ? ' — ' + extra : '') + ' → 하역·크레인 필요 여부 현장 확인';
    } else if (/(공차|빈 차|비어|짐이 없)/.test(all)) {
      l2 = '② 적재물: 공차(짐 없음)';
    } else {
      l2 = '② 적재물: 화면으로는 확인이 어려움 — 적재함 쪽을 한 번 더 비춰 주세요';
    }

    var jl = [];
    if (/(쪼인트|프로펠러|샤프트|구동축)/.test(all)) jl.push('쪼인트(프로펠러 샤프트) 탈거·파손 흔적');
    if (/(하체|걸림|걸려|빠짐|받침)/.test(all) || res.undercar) jl.push('하체 걸림' + (res.undercarDetail && res.undercarDetail !== '해당 없음' ? ' — ' + res.undercarDetail : ''));
    if (/(차축|액슬)/.test(all)) jl.push('차축 파손');
    if (/(타이어|펑크|휠)/.test(all) || /타이어/.test(String(res.workType || ''))) jl.push('타이어·휠 손상');
    if ((res.damaged_parts || []).length) jl.push('파손 부위 ' + res.damaged_parts.slice(0, 4).join('·'));
    var l3 = '③ 하체·쪼인트: ' + (jl.length ? jl.join(' / ') : '특이 부위 미감지');

    var work = [];
    if (/쪼인트|프로펠러|샤프트|구동축/.test(all)) work.push('쪼인트 탈거');
    if (res.winchVisible || /윈치/.test(all)) work.push('윈치 구난');
    if (res.rigKind === 'towing_bar' || /토잉바|인양바/.test(all)) work.push('토잉바(인양바)');
    if (res.rigKind === 'crane_lift' || (/크레인/.test(all) && (parseInt(res.cranes, 10) || 0) > 0)) work.push('크레인 인양');
    if (/언더리프트|들어올/.test(all)) work.push('언더리프트');
    if (!work.length && /(견인|구난)/.test(all)) work.push('기본 견인');
    var l4 = '④ 필요한 작업: ' + (work.length ? work.join(' · ') : '현장 확인 후 결정');

    return {
      lines: [l1, l2, l3, l4],
      text: [l1, l2, l3, l4].join('\n'),
      tier: tier, work: work, summary: String(res.summary || '').trim()
    };
  }

  function camAnswer(res, ut) {
    var f = camFacts(res);
    var head = String(res.summary || '').trim();
    var body = f.text + (head ? '\n· 현장 요약: ' + head : '');
    camNote(body);
    TV.doc.hb = f.work.length ? f.work.join(' · ') : '';
    try { if (f.tier) { TV.doc.tier = f.tier; window._vsLastTier = f.tier; } } catch (e0) {}

    var spoken = f.lines.join('. ') + (head ? '. ' + head : '');

    /* 레키 실시간 대화가 살아 있으면 — 그 목소리로 바로 답한다(양방향 유지) */
    var sent = false;
    try {
      if (window.rkRtActive && window.rkRtDc) {
        var note = '[카메라 화면 판독] 지금 카메라 화면을 읽은 결과입니다. '
          + '질문: "' + String(ut || '이 화면') + '". '
          + f.lines.join(' ') + '. '
          + (head ? '요약: ' + head + '. ' : '')
          + '이 결과만 근거로, 사람과 통화하듯 1~2문장(40~110자)으로 바로 답하세요. '
          + '판독되지 않은 항목은 지어내지 말고 "한 번 더 비춰 주세요"라고 하세요.';
        window.rkRtDc.send(JSON.stringify({
          type: 'conversation.item.create',
          item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: note }] }
        }));
        window.rkRtDc.send(JSON.stringify({
          type: 'response.create',
          response: { instructions: '카메라 판독 결과만 근거로 1~2문장으로 짧고 또렷하게 답하세요.' }
        }));
        sent = true;
      }
    } catch (e1) { sent = false; }

    if (!sent) {
      tvSay('카메라 판독 결과입니다. ' + spoken);
    } else {
      try { if (window.rkVsSub) window.rkVsSub('[ai] ' + f.lines[0]); } catch (e2) {}
    }

    /* 옆 TV(요금·서류)로 바로 이어 준다 */
    if (f.work.length) {
      try {
        var b = TV.bd.cam;
        if (b) {
          var row = b.querySelector('.vt-cam-extra');
          if (!row) {
            row = mk('div', 'vt-row vt-cam-extra');
            row.style.paddingTop = '5px';
            b.appendChild(row);
          }
          row.innerHTML = '<button type="button" class="vt-btn warn" data-x="doc">옆 TV · 요금계산서</button>'
            + '<button type="button" class="vt-btn gray" data-x="consent">구난동의서</button>';
          row.querySelector('[data-x="doc"]').onclick = function () { window.rkTvOpen('doc', { tab: 'calc', tier: f.tier }); };
          row.querySelector('[data-x="consent"]').onclick = function () { window.rkTvOpen('doc', { tab: 'consent', tier: f.tier }); };
        }
      } catch (e3) {}
    }
  }

  /* 말로 물었을 때 — 카메라가 켜져 있으면 화면을 읽어 답한다 */
  window.rkTvCamAsk = function (ut) {
    if (!TV.cam.live) return false;
    var s = norm(ut);
    if (!s) return false;
    if (/(날씨|미세먼지|기온|비와|눈와|전화|문자|유튜브|네이버|지도|길찾기|cctv|계산서|동의서|분할|광고|라디오|뉴스|주가|시간|몇시)/.test(s)) return false;
    if (!/(몇톤|톤수|차종|무슨차|뭐야|뭔데|뭐지|이거|이게|저거|저게|판독|읽어|봐줘|봐봐|보여|어때|어떻게|상태|번호판|얼마|요금|가능|되나|확인|분석|실렸|실려|짐|적재|쪼인트|하체|타이어|파손|고장|사고)/.test(s)) return false;
    if (TV.cam.busy) return true;
    camRead(String(ut));
    return true;
  };

  /* ── ⑤ 네이버 채널 ────────────────────────────────────────────────────── */
  function renderNaver(opts) {
    var b = TV.bd.naver;
    if (!b) return;
    var q = (opts && opts.q) || TV.naver.q || '';
    TV.naver.q = q;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
        + '<div class="vt-row"><input class="vt-input" id="vt-nv-q" type="search" placeholder="네이버에 찾을 말 (예: 안산 렉카)" aria-label="네이버 검색어">'
        + '<button type="button" class="vt-btn" style="flex:0 0 auto;padding:6px 10px" data-n="go">검색</button></div>'
        + '<div class="vt-list vt-scroll" id="vt-nv-list"></div>'
        + '<p class="vt-note">카드를 톡 누르면 네이버에서 바로 열립니다. 말로 이어서 물어보셔도 됩니다.</p>'
        + '</div>';
      b.querySelector('[data-n="go"]').addEventListener('click', function () { naverSearch($('vt-nv-q').value); });
      b.querySelector('#vt-nv-q').addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); naverSearch(this.value); }
      });
    }
    var inp = $('vt-nv-q');
    if (inp && q && inp.value !== q) inp.value = q;
    if (q) naverSearch(q);
  }

  function naverSearch(q) {
    q = String(q || '').trim();
    if (!q) return;
    TV.naver.q = q;
    var box = $('vt-nv-list');
    if (box) box.innerHTML = '<p class="vt-note">“' + esc(q) + '” 찾는 중…</p>';
    if (typeof rkPlaceFetch !== 'function') {
      if (box) box.innerHTML = '<a class="vt-card" href="https://search.naver.com/search.naver?query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener"><b>네이버에서 “' + esc(q) + '” 검색</b><span>새 화면으로 엽니다</span></a>';
      return;
    }
    rkPlaceFetch(q, { want: 'shop' }, function (j) {
      if (!box) return;
      var items = (j && j.ok && j.items) ? j.items : [];
      if (!items.length) {
        box.innerHTML = '<a class="vt-card" href="https://search.naver.com/search.naver?query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener"><b>네이버에서 “' + esc(q) + '” 검색</b><span>앱 안 카드로는 결과가 없어 새 화면으로 엽니다</span></a>';
        return;
      }
      var html = '';
      if (j.comment) html += '<p class="vt-note">' + esc(String(j.comment).slice(0, 90)) + '</p>';
      html += items.slice(0, 6).map(function (it) {
        var nm = it.name || it.title || '';
        var sub = [it.cat || it.category || '', it.addr || it.address || '', it.tel || it.phone || ''].filter(Boolean).join(' · ');
        var link = it.link || it.url || ('https://search.naver.com/search.naver?query=' + encodeURIComponent(nm));
        return '<a class="vt-card" href="' + esc(link) + '" target="_blank" rel="noopener"><b>' + esc(nm) + '</b><span>' + esc(sub) + '</span></a>';
      }).join('');
      box.innerHTML = html;
    });
  }

  /* ── ⑥ 유튜브 채널 — 앱 안에서 검색 카드 + 임베드 재생 (v602e · #89947·#89950) ──
     전에는 m.youtube.com 으로 새 창·외부로 나가 안드로이드가 앱을 내리면서 레키 마이크가
     끊겼다. 이제는 7번 채널(#vs-tv-youtube) 안에서 전부 끝낸다.
       · "유튜브 ○○"·"영상 보여줘" → 이 칸에 검색 결과 카드(썸네일·제목·채널명·길이)
       · 카드를 톡 → youtube-nocookie 임베드 플레이어로 이 칸에서 바로 재생(마이크 그대로)
       · [새 창]은 아주 작은 보조 버튼 — 기본 동작은 100% 앱 안 재생 */
  var YT_CHIPS = ['렉카 견인 현장', '쪼인트 탈거', '윈치 구난', '5톤 견인 요령', '사고차 인양'];

  function renderYt(opts) {
    var b = TV.bd.youtube;
    if (!b) return;
    var q = (opts && opts.q !== undefined) ? String(opts.q || '') : (TV.yt.q || '');
    TV.yt.q = q;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      b.innerHTML = '<div class="vt-yt-pad" id="vt-yt-pad">'
        + '<div class="vt-row"><input class="vt-input" id="vt-yt-q" type="search" placeholder="유튜브에서 볼 것 (예: 렉카 견인 현장)" aria-label="유튜브 검색어">'
        + '<button type="button" class="vt-btn" style="flex:0 0 auto;padding:6px 10px" data-y="go">찾기</button></div>'
        + '<div class="vt-chiprow" id="vt-yt-chips"></div>'
        + '<div class="vt-yt-list vt-scroll" id="vt-yt-list"></div>'
        + '<p class="vt-note" id="vt-yt-note">카드를 톡 누르면 이 채널 안에서 바로 재생합니다 — 앱 밖으로 나가지 않아 레키 마이크가 그대로 살아 있습니다.</p>'
        + '</div>'
        + '<div class="vt-yt-play" id="vt-yt-play" hidden></div>';
      var cw = b.querySelector('#vt-yt-chips');
      cw.innerHTML = YT_CHIPS.map(function (c) { return '<button type="button" data-yq="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
      b.querySelectorAll('[data-yq]').forEach(function (bt) {
        bt.addEventListener('click', function () { ytGo(bt.getAttribute('data-yq')); });
      });
      b.querySelector('[data-y="go"]').addEventListener('click', function () { ytGo($('vt-yt-q').value); });
      b.querySelector('#vt-yt-q').addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); ytGo(this.value); }
      });
    }
    var inp = $('vt-yt-q');
    if (inp && inp.value !== q) inp.value = q;
    var play = $('vt-yt-play');
    if (TV.yt.play) { paintYtPlayer(); return; }
    if (play) { play.hidden = true; play.innerHTML = ''; }
    var pad = $('vt-yt-pad');
    if (pad) pad.hidden = false;
    ytList(q);
  }

  function ytChipOn(q) {
    var cw = $('vt-yt-chips');
    if (!cw) return;
    cw.querySelectorAll('[data-yq]').forEach(function (bt) {
      bt.setAttribute('data-on', bt.getAttribute('data-yq') === q ? '1' : '0');
    });
  }

  function ytList(q) {
    var box = $('vt-yt-list');
    if (!box) return;
    q = String(q || '').trim();
    ytChipOn(q);
    if (!q) {
      box.innerHTML = '<p class="vt-note">보고 싶은 것을 말하거나(예: “유튜브 렉카 견인 현장”) 위 추천을 눌러 주세요.</p>';
      return;
    }
    if (TV.yt.forQ === q && TV.yt.items && TV.yt.items.length) { paintYtCards(q, ''); return; }
    box.innerHTML = '<p class="vt-note">“' + esc(q) + '” 찾는 중…</p>';
    var reqQ = q;
    fetch(API + '/api/yt-search?n=8&q=' + encodeURIComponent(q), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (TV.yt.q !== reqQ) return;
        var items = (j && j.ok && j.items) ? j.items : [];
        TV.yt.items = items; TV.yt.forQ = items.length ? reqQ : '';
        paintYtCards(reqQ, items.length ? '' : 'none');
      })['catch'](function () {
        if (TV.yt.q !== reqQ) return;
        TV.yt.items = []; TV.yt.forQ = '';
        paintYtCards(reqQ, 'fail');
      });
  }

  function paintYtCards(q, why) {
    var box = $('vt-yt-list');
    if (!box) return;
    var items = TV.yt.items || [];
    var html = '';
    if (!items.length) {
      html += '<p class="vt-note">' + (why === 'fail'
        ? '유튜브 검색이 잠시 안 됩니다. 전파를 확인하고 [찾기]를 한 번 더 눌러 주세요.'
        : '“' + esc(q) + '”로 찾은 영상이 없습니다. 다른 말로 해 보세요.') + '</p>';
      html += '<a class="vt-card" href="https://m.youtube.com/results?search_query=' + encodeURIComponent(q) + '" target="_blank" rel="noopener"><b>유튜브에서 “' + esc(q) + '” 검색</b><span>새 화면으로 엽니다(마이크는 잠시 끊깁니다)</span></a>';
      html += '<a class="vt-card" href="https://rekka24h.kr/#video" target="_blank" rel="noopener"><b>렉카연대 24시 홍보영상 최종본 (1분 54초)</b><span>홈페이지 [홍보영상]에서 바로 재생 · 새 화면</span></a>';
      box.innerHTML = html;
      return;
    }
    html = items.map(function (it, i) {
      var sub = [it.ch, it.dur, String(it.views || '').replace(/조회수\s*/, '')].filter(Boolean).join(' · ');
      return '<button type="button" class="vt-yt-card" data-vid="' + esc(it.id) + '" data-vi="' + i + '">'
        + '<img src="' + esc(it.thumb) + '" alt="" loading="lazy" decoding="async">'
        + '<span class="m"><b>' + esc(it.title) + '</b><span>' + esc(sub) + '</span>'
        + (it.embed === false ? '<em class="nb">올린 분이 밖에서 재생을 막아 둔 영상 — 누르면 안내</em>' : (it.pub ? '<em>' + esc(it.pub) + '</em>' : ''))
        + '</span></button>';
    }).join('');
    box.innerHTML = html;
    box.querySelectorAll('.vt-yt-card').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var i = parseInt(bt.getAttribute('data-vi'), 10) || 0;
        var it = (TV.yt.items || [])[i];
        if (it) ytPlay(it.id, it.title, it.embed !== false);
      });
    });
  }

  /* 카드 → 그 칸 안 임베드 재생 */
  function ytPlay(id, title, embed) {
    id = String(id || '').trim();
    if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
    TV.yt.play = id; TV.yt.playTitle = String(title || '');
    TV.yt.playEmbed = (embed !== false);
    paintYtPlayer();
    var pane = TV.el.youtube;
    if (pane && !TV.solo && pane.clientWidth && pane.clientWidth < 300) {
      try { solo('youtube'); } catch (e0) {}
      toast('영상 채널을 크게 폅니다 — 위 [분할로 복귀]를 누르면 원래 4채널로 돌아갑니다.');
    }
  }

  function paintYtPlayer() {
    var play = $('vt-yt-play');
    var pad = $('vt-yt-pad');
    if (!play) return;
    if (pad) pad.hidden = true;
    play.hidden = false;
    var id = TV.yt.play;
    if (!id) { play.innerHTML = ''; return; }
    /* 올린 분이 다른 사이트 재생을 막아 둔 영상 — 검은 화면 대신 안내를 띄운다 */
    if (TV.yt.playEmbed === false) {
      play.innerHTML = '<div class="vt-yt-v vt-yt-blocked"><b>이 영상은 올린 분이 다른 사이트에서 재생을 막아 두었습니다</b>'
        + '<span>아래 [새 창으로 열기]를 누르면 유튜브에서 재생됩니다. (새 창을 열면 레키 마이크는 잠시 끊깁니다)</span>'
        + '<a class="vt-btn" href="https://m.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener">새 창으로 열기</a></div>'
        + '<div class="vt-yt-t">' + esc(TV.yt.playTitle || '유튜브 영상') + '</div>'
        + '<div class="vt-yt-sub">'
        + '<button type="button" class="vt-btn gray" data-y2="list" style="flex:1 1 0;padding:5px 6px;font-size:10.5px">다른 영상</button>'
        + '<button type="button" class="vt-btn" data-y2="solo" style="flex:1 1 0;padding:5px 6px;font-size:10.5px">확대</button>'
        + '</div>';
      play.querySelector('[data-y2="list"]').addEventListener('click', function () { ytStop(); });
      play.querySelector('[data-y2="solo"]').addEventListener('click', function () {
        if (TV.solo === 'youtube') { unSolo(); return; }
        try { solo('youtube'); } catch (e2) {}
      });
      return;
    }
    var src = 'https://www.youtube-nocookie.com/embed/' + id
      + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&hl=ko&color=white';
    play.innerHTML = '<div class="vt-yt-v"><iframe src="' + esc(src) + '" title="' + esc(TV.yt.playTitle || '유튜브 영상') + '"'
      + ' allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>'
      + '<div class="vt-yt-t">' + esc(TV.yt.playTitle || '유튜브 영상') + '</div>'
      + '<div class="vt-yt-sub">'
      + '<button type="button" class="vt-btn gray" data-y2="list" style="flex:1 1 0;padding:5px 6px;font-size:10.5px">목록</button>'
      + '<button type="button" class="vt-btn" data-y2="solo" style="flex:1 1 0;padding:5px 6px;font-size:10.5px">확대</button>'
      + '<a class="tiny" href="https://m.youtube.com/watch?v=' + esc(id) + '" target="_blank" rel="noopener">새 창</a>'
      + '</div>';
    play.querySelector('[data-y2="list"]').addEventListener('click', function () { ytStop(); });
    play.querySelector('[data-y2="solo"]').addEventListener('click', function () {
      if (TV.solo === 'youtube') { unSolo(); return; }
      try { solo('youtube'); } catch (e1) {}
    });
    try { if (window.rkVsMiniForSite) window.rkVsMiniForSite('유튜브 재생'); } catch (e2) {}
  }

  /* 재생을 멈추고 검색 카드로 돌아온다(다른 채널로 가거나 칸을 닫을 때 소리도 함께 멈춘다) */
  function ytStop() {
    TV.yt.play = ''; TV.yt.playTitle = ''; TV.yt.playEmbed = true;
    var play = $('vt-yt-play');
    if (play) { play.innerHTML = ''; play.hidden = true; }
    var pad = $('vt-yt-pad');
    if (pad) pad.hidden = false;
    ytList(TV.yt.q);
  }

  function ytGo(q) {
    q = String(q || '').trim();
    if (!q) { toast('보고 싶은 말을 넣어 주세요. 예) 렉카 견인 현장'); return; }
    TV.yt.q = q;
    TV.yt.play = ''; TV.yt.playTitle = '';
    TV.yt.items = null; TV.yt.forQ = '';
    var inp = $('vt-yt-q');
    if (inp) inp.value = q;
    var play = $('vt-yt-play');
    if (play) { play.innerHTML = ''; play.hidden = true; }
    var pad = $('vt-yt-pad');
    if (pad) pad.hidden = false;
    ytList(q);
  }

  /* 말로·다른 화면에서 부를 때 — 앱 밖으로 나가지 않고 7번 채널 안에서 연다 */
  function openYt(q) {
    q = String(q || '').trim();
    TV.yt.q = q; TV.yt.play = ''; TV.yt.playTitle = ''; TV.yt.items = null; TV.yt.forQ = '';
    /* v607 (#94008) — 유튜브도 지금 보이는 페이지의 2·3·4번 칸에 올린다(전체화면으로 튀지 않게) */
    var r = openAppSlot('youtube', { q: q });
    toast(q ? ('유튜브 — “' + q + '” 앱 안에서 찾습니다. 카드를 톡 누르면 여기서 바로 재생됩니다.')
            : '유튜브 — 앱 안에서 찾습니다. 앱 밖으로 나가지 않습니다.');
    return r || true;
  }
  window.rkTvOpenYt = function (q) { if (!isOpen()) return false; return openYt(q); };
  window.rkTvYtPlay = function (id, title) { if (!isOpen()) return false; openAppSlot('youtube', {}); ytPlay(id, title); return true; };
  /* v602e — 라이드 · 쿠팡 · 청구 → 14번 채널(청구·정산표)을 앱 안에서 바로 */
  window.rkTvOpenBill = function () {
    if (!isOpen()) return false;
    try { openApp('bill', {}); solo('bill'); } catch (eB0) { return false; }
    return true;
  };

  /* ── ⑦ 광고현황 채널 ──────────────────────────────────────────────────── */
  function renderAds() {
    var b = TV.bd.ads;
    if (!b) return;
    if (b.getAttribute('data-built')) return;
    b.setAttribute('data-built', '1');
    b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
      + '<p class="vt-note">지금 앱에 나가는 광고를 채널 안에서 봅니다. 업체를 누르면 맨 위 영상이 그 업체 광고로 바뀝니다.</p>'
      + '<div class="vt-row"><button type="button" class="vt-btn" data-ad="open">광고현황 열기</button>'
      + '<button type="button" class="vt-btn gray" data-ad="mine">내 광고 만들기</button></div>'
      + '<p class="vt-note">광고 영상은 큰 화면에서 보는 것이 좋아 광고현황 창으로 엽니다.</p>'
      + '</div>';
    b.querySelector('[data-ad="open"]').onclick = function () {
      goFull('광고현황', function () { try { if (typeof openAdSheet === 'function') openAdSheet('voice'); } catch (e) {} });
    };
    b.querySelector('[data-ad="mine"]').onclick = function () {
      goFull('광고 만들기', function () { try { if (typeof openAdSheet === 'function') openAdSheet('panel'); } catch (e) {} });
    };
  }

  /* ── 9~16번 채널 — 큰 창(시트)으로 이어 주는 안내 카드 ─────────────────── */
  function renderCard(app, head, note, acts, list) {
    var b = TV.bd[app];
    if (!b) return;
    var h = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">';
    if (head) h += '<div class="vt-head"><b>' + esc(head) + '</b></div>';
    if (note) h += '<p class="vt-note" style="margin:0">' + esc(note) + '</p>';
    if (list && list.length) {
      h += '<div class="vt-lines vt-scroll">';
      for (var i = 0; i < list.length; i++) h += '<p class="vt-line">' + esc(list[i]) + '</p>';
      h += '</div>';
    }
    if (acts && acts.length) {
      h += '<div class="vt-row">';
      for (var j = 0; j < acts.length; j++) {
        h += '<button type="button" class="vt-btn' + (acts[j].g ? ' gray' : '') + '" data-ci="' + j + '">'
          + esc(acts[j].t) + '</button>';
      }
      h += '</div>';
    }
    h += '</div>';
    b.innerHTML = h;
    var bs = b.querySelectorAll('[data-ci]');
    for (var k = 0; k < bs.length; k++) {
      (function (bt) {
        bt.addEventListener('click', function () {
          var a = acts[parseInt(bt.getAttribute('data-ci'), 10) || 0];
          if (!a || typeof a.fn !== 'function') return;
          try { a.fn(); } catch (e) {}
        });
      })(bs[k]);
    }
  }

  function callIf(name, arg) {
    try {
      var f = window[name];
      if (typeof f !== 'function') { toast('이 기기에서는 지금 열 수 없습니다.'); return; }
      if (arg == null) f(); else f(arg);
    } catch (e) {}
  }

  function renderMeet() {
    renderCard('meet', '', '가족·모임 약속 장소와 소속 기사 전 차량 위치를 한 화면에서 봅니다.',
      [
        { t: '모임방 열기', fn: function () { goFull('모임방', function () { callIf('rkGrpOpen'); }); } },
        { t: '전국 관제', g: 1, fn: function () { goFull('전국 관제', function () { callIf('openFleetMap'); }); } }
      ],
      ['모임방 — 초대 코드로 들어와 약속 장소까지 남은 거리',
       '전국 관제 — 회사 코드로 소속 기사 전원을 지도 한 장에']);
  }

  function renderB2b() {
    renderCard('b2b', '', '거래처 ERP·물류사와 기사 위치·출동을 그대로 잇습니다.',
      [
        { t: '물류·법인 열기', fn: function () { goFull('물류·법인', function () { callIf('openFleet'); }); } },
        { t: '제휴 안내', g: 1, fn: function () { goFull('제휴 안내', function () { callIf('openBfGuide', 'erp'); }); } }
      ],
      ['ERP·DB·API·Webhook 으로 기사 위치를 직접 받아 갑니다.',
       '법인 차량 일괄 등록 → 고장 접수 → 정산까지 한 흐름']);
  }

  function renderJoin() {
    renderCard('join', '', '등록증 사진 한 장이면 전국 검색·홍보 페이지까지 생깁니다.',
      [
        { t: '입점 등록', fn: function () { goFull('무료 입점', function () { callIf('openPartnerReg'); }); } },
        { t: '혜택 보기', g: 1, fn: function () { goFull('입점 혜택', function () { callIf('openPrtBenefit', 'panel'); }); } }
      ],
      ['입점비·관리비 0원 — 전국 전 업종',
       '검색·레키 추천·홍보 페이지·공유 링크까지 자동']);
  }

  function renderTrans() {
    renderCard('trans', '', 'English · 中文 · 日本語 · Tiếng Việt — 말·글·사진으로 바로 통역합니다.',
      [
        { t: '통역 열기', fn: function () { goFull('외국인 통역', function () { if (typeof window.openBfTranslate === 'function') window.openBfTranslate(); else callIf('rkTrOpen'); }); } },
        { t: '사진 통역', g: 1, fn: function () { goFull('사진 통역', function () { callIf('guideOpenForeign', 'cam'); }); } }
      ],
      ['현장에서 외국인 차주와 바로 대화 — 상대 언어로 들려 줍니다.',
       '계기판·서류·간판은 사진 한 장으로 읽어 통역']);
  }

  /* ── 13번 채널 — 관리자 (v602e · #90065) ─────────────────────────────────
     말로 부른 관리자 메뉴를 이 칸에 전부 깔아 두고, 관리자 비밀번호를 치면 바로 그 화면이 열리게 한다. */
  var ADMIN_MENUS = [
    { t: '라이드청구', tab: 'inv' },
    { t: '청구·견적 · 주간 청구표', tab: 'bill' },
    { t: '회원결재 · 선결재', tab: 'bill', sub: 'member' },
    { t: '계약단가 설정', tab: 'inv', sub: 'rate' },
    { t: '정산 · 수입 장부', tab: 'settle' },
    { t: '약정서 작성', tab: 'agt' },
    { t: '광고 관리', tab: 'ads' },
    { t: '출동업체 · 배차내역', tab: 'dsp' },
    { t: '명부 · 제휴', tab: 'mng' },
    { t: '전국관제', tab: 'obs' },
    { t: '공지 등록', tab: 'ntc' },
    { t: '사고제보', tab: 'tip' }
  ];

  function renderAdmin() {
    var b = TV.bd.admin;
    if (!b) return;
    var auth = false;
    try { auth = !!(typeof admKey === 'function' && admKey()); } catch (e0) { auth = false; }
    var h = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
      + '<div class="vt-head"><b>관리자 인증</b><span>' + (auth ? '메뉴를 톡 누르면 그 화면이 바로 열립니다' : '4자리 키를 넣으면 말로 부른 메뉴가 바로 열립니다') + '</span></div>';
    if (!auth) {
      /* v609(#95100) — 고정 입력 박스 대신 잠금 줄 하나 + 가운데 팝업(검색창 모양) */
      h += '<div class="vt-lockrow" id="vt-adm-lock">'
        + '<span class="lr-ico" aria-hidden="true">' + RK_PIN_SVG_LOCK + '</span>'
        + '<span class="lr-tx">관리자 잠금<i>비밀번호 4자리를 넣으면 이 칸의 메뉴가 바로 열립니다</i></span>'
        + '<button type="button" class="lr-go" id="vt-adm-pin-go">잠금 해제</button></div>';
    }
    h += '<div class="adm-menu">';
    for (var i = 0; i < ADMIN_MENUS.length; i++) {
      h += '<button type="button" class="adm-menu-b" data-am="' + i + '">' + esc(ADMIN_MENUS[i].t) + '</button>';
    }
    h += '</div>'
      + '<button type="button" class="vt-btn gray" data-am-sheet="1">관리자 창 전체 열기</button>'
      + '<p class="vt-note">말로도 됩니다 — “회원결제”, “약정서”, “정산”, “광고관리”, “주간청구”…</p>'
      + '</div>';
    b.innerHTML = h;
    b.querySelectorAll('[data-am]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var m = ADMIN_MENUS[parseInt(bt.getAttribute('data-am'), 10) || 0];
        if (m) tvAdminOpen(m.tab, m.sub);
      });
    });
    var sbtn = b.querySelector('[data-am-sheet]');
    if (sbtn) sbtn.addEventListener('click', function () {
      try { window._rkAdminWant = ''; } catch (e1) {}
      goFull('관리자', function () { callIf('openAdminSheet'); });
    });
    var go = $('vt-adm-pin-go');
    if (go) go.addEventListener('click', function () {
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({ sub: '비밀번호 4자리를 넣으면 관리자 메뉴가 열립니다', onOk: function () { tvAdminAfterUnlock(); } });
      } else tvAdminUnlock();
    });
  }

  /* 말로·톡으로 부른 관리자 메뉴를 연다 — 핀이 없으면 핀을 묻고, 관리자 비밀번호를 치면 그 메뉴가 바로 */
  function tvAdminOpen(tab, sub) {
    try { tvBillOwn(0); } catch (e0) {}
    var host = $('vt-bill-host');
    if (host) { host.innerHTML = ''; host.setAttribute('data-form', ''); }
    try { if (window.rkAdminPend) window.rkAdminPend(tab, sub); } catch (e1) {}
    var auth = false;
    try { auth = !!(typeof admKey === 'function' && admKey()); } catch (e2) { auth = false; }
    try { if (window.rkVsMin) window.rkVsMin(); } catch (e3) {}
    try { window._rkAdminWant = tab; } catch (e4) {}
    goFull('관리자', function () { try { if (typeof openAdminSheet === 'function') openAdminSheet(); } catch (e5) {} });
    if (auth && sub) setTimeout(function () { try { window.adiSub(sub); } catch (e6) {} }, 760);
    tvSay(auth ? '관리자 ' + tvAdminMenuName(tab, sub) + ' 화면을 열었습니다. 화면에서 바로 작성·수정·확정하실 수 있습니다.'
               : '관리자 ' + tvAdminMenuName(tab, sub) + ' 화면입니다. 처음 한 번만 관리자 비밀번호를 넣어 주세요 — 넣는 즉시 그 화면이 열립니다.', { quietBub: true });
    return true;
  }
  /* 잠금이 풀린 직후 — 말로·톡으로 불러 둔 메뉴가 있으면 그 화면을 바로 연다 */
  function tvAdminAfterUnlock() {
    var pend = null;
    try { pend = window.rkAdminPendTake ? window.rkAdminPendTake() : null; } catch (e1) {}
    renderAdmin();
    if (pend && pend.tab) {
      if (pend.tab === 'inv' && !pend.sub) {
        try { openApp('bill', {}); solo('bill'); } catch (e2) {}
      } else tvAdminOpen(pend.tab, pend.sub);
    } else {
      try { toast('관리자 열렸습니다 — 메뉴를 톡 누르거나 말해 주세요.'); } catch (e3) {}
    }
  }
  function tvAdminMenuName(tab, sub) {
    for (var i = 0; i < ADMIN_MENUS.length; i++) {
      if (ADMIN_MENUS[i].tab === tab && (ADMIN_MENUS[i].sub || '') === (sub || '')) return ADMIN_MENUS[i].t;
    }
    if (tab === 'inv') return '라이드청구';
    if (tab === 'bill') return '청구·견적';
    return '관리자';
  }
  function tvAdminUnlock() {
    var pin = $('vt-adm-pin'), msg = $('vt-adm-pin-msg');
    var v = String((pin && pin.value) || '').replace(/[^0-9]/g, '');
    if (!v) { if (msg) msg.textContent = '관리자 비밀번호를 넣어 주세요.'; return; }
    function ok() {
      try { localStorage.setItem('rk_admin_key_v1', v === '4984' ? '4984' : v); } catch (e0) {}
      tvAdminAfterUnlock();
    }
    if (v === '4984') { ok(); return; }
    if (msg) msg.textContent = '확인 중…';
    fetch('https://rekka-fleet.mokis6440.workers.dev/api/tip/list?key=' + encodeURIComponent(v))
      .then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); })
      .then(ok)['catch'](function () { if (msg) msg.textContent = '키가 맞지 않습니다.'; });
  }

  /* ── 14번 채널 — 라이드 · 쿠팡 청구 (v602e · #89973·#89991) ────────────────
     사장님이 “라이드”·“쿠팡”·“청구 견적” 한 마디로 이 칸이 열리고, 창 밖으로
     튕기지 않은 상태로 이 채널 안에서 바로 테스트·확인·확정한다.
       · [갤러리 사진(여러 장)] → 차례로 레키 판독 · [출동 문자] → 붙여넣어 자동 채우기
       · [자동정산 미리보기] → 회원·단가 기준 지급·청구·순매출 · [등록 확정] → 저장
     계산·저장은 기존 [라이드청구](adiCalcShow · adiSave) 로직을 그대로 쓴다. */
  var BILLO = { obs: null, owned: 0 };

  function billEntries() {
    try {
      var a = JSON.parse(localStorage.getItem('rk_inv_entries_v1') || '[]') || [];
      return (a instanceof Array) ? a : [];
    } catch (e0) { return []; }
  }
  /* v602e(#90114) — 등록된 회원(18명)·계약단가·장부를 레키가 알고 있다는 걸 화면에 보여 준다 */
  function tvBillSummary() {
    var mem = 0;
    try {
      var r = JSON.parse(localStorage.getItem('rk_inv_rates_v1') || 'null');
      if (r && r.members && r.members.length) mem = r.members.length;
    } catch (e0) {}
    if (!mem) mem = 18;
    var a = billEntries();
    var last = '';
    if (a.length) {
      var e = a[0] || {};
      last = String(e.plate || '') + (e.total ? (' ' + Number(e.total).toLocaleString('ko-KR') + '원') : '');
    }
    return { mem: mem, n: a.length, last: last };
  }
  function tvBillSummaryText() {
    var s = tvBillSummary();
    var t = '회원 ' + s.mem + '명 · 계약단가 5구간' + (s.n ? (' · 장부 ' + s.n + '건') : ' · 장부 새로 시작');
    if (s.last) t += ' (최근 ' + s.last + ')';
    return t;
  }
  function tvBillRecentHtml() {
    var a = billEntries();
    if (!a.length) return '<p class="vt-note" style="margin:0">아직 등록된 건이 없습니다 — 첫 건을 만들어 보세요.</p>';
    var h = '<div class="bill-recent">';
    var n = Math.min(3, a.length);
    for (var i = 0; i < n; i++) {
      var e = a[i] || {};
      var ttl = [e.plate || '차량 미입력', e.work || '', (e.total ? (Number(e.total).toLocaleString('ko-KR') + '원') : '')].filter(Boolean).join(' · ');
      h += '<button type="button" class="bill-row" data-be="' + esc(String(e.id || '')) + '"><b>' + esc(ttl) + '</b><span>'
        + esc(String(e.date || '') + ' ' + String(e.time || '')) + '</span></button>';
    }
    h += '</div>';
    return h;
  }

  /* 채널이 폼의 주인이 된다 — 관리자 창(#adm-list)에 같이 그려져 id 가 겹치지 않게 비운다 */
  function tvBillOwn(on) {
    BILLO.owned = on ? 1 : 0;
    var list = $('adm-list');
    if (!list) return;
    if (!on) { try { if (BILLO.obs) { BILLO.obs.disconnect(); BILLO.obs = null; } } catch (e0) {} return; }
    try { list.innerHTML = ''; } catch (e1) {}
    if (BILLO.obs || typeof MutationObserver !== 'function') return;
    try {
      BILLO.obs = new MutationObserver(function () {
        if (!BILLO.owned) return;
        var sh = $('admin-sheet');
        if (sh && !sh.hidden) return;          /* 관리자 창이 열려 있으면 그쪽이 주인 */
        if (list.children.length) { try { list.innerHTML = ''; } catch (e2) {} }
      });
      BILLO.obs.observe(list, { childList: true });
    } catch (e3) {}
  }

  function tvBillForm() {
    var host = $('vt-bill-host');
    if (!host) return false;
    tvBillOwn(1);
    try { admState.tab = 'inv'; } catch (e0) {}
    try { window.admInvRender(host); } catch (e1) {
      host.innerHTML = '<p class="vt-note">라이드청구 화면을 열지 못했습니다 — 아래 [크게 보기]를 눌러 주세요.</p>';
      return false;
    }
    host.setAttribute('data-form', '1');
    var note = $('vt-bill-note');
    if (note) note.textContent = '사진은 여러 장 고르면 차례로 읽어 채웁니다. 숫자는 [자동정산], 마무리는 [등록 확정]입니다.';
    var sum = $('vt-bill-sum');
    if (sum) sum.textContent = tvBillSummaryText();
    setTimeout(function () { try { window.adiCalcShow(); } catch (e2) {} }, 80);
    /* “청구서 세팅해 줘”·“사진 올려줘”로 들어왔으면 갤러리를 바로 띄운다 */
    if (BILLO.pick) {
      BILLO.pick = 0;
      setTimeout(function () { tvBillPick(true); }, 260);
    }
    return true;
  }

  /* 폰 갤러리(사진 선택창)를 바로 열어 준다.
     v603 — 음성으로 부른 경우 안드로이드가 파일 선택을 막을 수 있어, 큰 버튼·자막·음성으로 한 번 더 안내한다. */
  function tvBillPick(fromVoice) {
    var fi = $('vt-bill-files');
    var opened = false;
    if (fi) { try { fi.value = ''; fi.click(); opened = true; } catch (e0) { opened = false; } }
    if (fromVoice) {
      var big = $('vt-bill-galbig');
      if (big) { try { big.classList.add('pulse'); } catch (e1) {} }
      var sub = $('vt-bill-galbig-sub');
      if (sub) sub.textContent = '보안상 사진첩은 화면 버튼을 한 번 눌러야 열립니다 — 이 파란 버튼을 톡 눌러 주세요';
      tvSay('보안상 사진첩은 화면 버튼을 한 번만 눌러야 열립니다. 파란 버튼을 눌러 사진을 선택해 주세요!', { quietBub: true });
      setTimeout(function () { var b2 = $('vt-bill-galbig'); if (b2) { try { b2.classList.remove('pulse'); } catch (e2) {} } }, 6500);
      var note0 = $('vt-bill-note');
      if (note0) note0.textContent = '사진은 위 파란 버튼으로 한 번만 눌러 고르시면 됩니다 — 고른 사진은 제가 차례로 읽어 채웁니다.';
    }
    return opened;
  }

  /* 사진 여러 장 → 한 장씩 줄여서 레키 판독(기존 adiAnalyze 흐름 그대로) */
  function tvBillPhotos(input) {
    var files = [];
    try { files = Array.prototype.slice.call((input && input.files) || []); } catch (e0) { files = []; }
    if (!files.length) return;
    if (files.length > 6) files = files.slice(0, 6);
    var note = $('vt-bill-note');
    var i = 0;
    function next() {
      if (i >= files.length) {
        if (note) note.textContent = files.length + '장을 읽었습니다. [자동정산 미리보기]로 회원지급·청구액을 확인하고 [등록 확정]을 눌러 주세요.';
        try { window.adiCalcShow(); } catch (eC) {}
        try { toast(files.length + '장 판독 끝 — 자동정산을 확인하세요.'); } catch (eT) {}
        var res = $('adi-res');
        if (res && res.scrollIntoView) { try { res.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eS) {} }
        return;
      }
      var f = files[i];
      if (note) note.textContent = (i + 1) + '/' + files.length + '장 읽는 중…';
      i += 1;
      try {
        tvBillShrink(f, function (dataUrl) {
          try {
            /* 기존 adiAnalyze 는 INV.photo 를 보고 판독한다 — 사진칸·안내도 함께 맞춘다 */
            window.__rkBillPhoto = dataUrl;
            var box = $('adi-photo-box');
            if (box) box.innerHTML = '<span class="adi-thumb"><img src="' + dataUrl + '" alt="고른 사진"><button type="button" aria-label="사진 지우기" onclick="adiClearPhoto()">×</button></span>';
            try { window.adiSetPhoto ? window.adiSetPhoto(dataUrl) : null; } catch (eSp) {}
            if (typeof window.adiAnalyze === 'function') window.adiAnalyze();
          } catch (eA) {}
          setTimeout(next, 2600);
        });
      } catch (e2) { setTimeout(next, 300); }
    }
    next();
  }

  /* 폰 사진은 너무 커서 그대로 보내면 느리다 — 긴 변 1280px 로 줄여 dataURL 로 */
  function tvBillShrink(file, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var MAX = 1280;
          var sc = Math.min(1, MAX / Math.max(img.width || 1, img.height || 1));
          var cv = document.createElement('canvas');
          cv.width = Math.max(8, Math.round((img.width || 1) * sc));
          cv.height = Math.max(8, Math.round((img.height || 1) * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', 0.86));
        } catch (e0) { cb(String(fr.result || '')); }
      };
      img.onerror = function () { cb(String(fr.result || '')); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { cb(''); };
    try { fr.readAsDataURL(file); } catch (e1) { cb(''); }
  }

  function renderBill(opts) {
    var b = TV.bd.bill;
    if (!b) return;
    var auth = false;
    try { auth = !!(typeof admKey === 'function' && admKey()); } catch (e0) { auth = false; }
    if (!auth) {
      tvBillOwn(0);
      b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
        + '<div class="vt-head"><b>라이드 · 쿠팡 청구</b><span>사진·출동 문자로 견적·청구·정산을 한 번에</span></div>'
        + '<div class="vt-lockrow" id="vt-bill-lock">'
        + '<span class="lr-ico" aria-hidden="true">' + RK_PIN_SVG_LOCK + '</span>'
        + '<span class="lr-tx">관리자 잠금<i>비밀번호 4자리를 넣으면 이 칸에서 바로 확인·확정합니다</i></span>'
        + '<button type="button" class="lr-go" id="vt-bill-pin-go">잠금 해제</button></div>'
        + '<div class="vt-lines vt-scroll" id="vt-bill-recent">' + tvBillRecentHtml() + '</div>'
        + '</div>';
      var go = $('vt-bill-pin-go');
      if (go) go.addEventListener('click', function () {
        if (typeof window.rkPinAsk === 'function') {
          window.rkPinAsk({ sub: '비밀번호 4자리를 넣으면 청구·정산표가 열립니다', onOk: function () { try { toast('관리자 열림 — 이 채널 안에서 바로 사진·문자·자동정산·등록을 합니다.'); } catch (eT) {} renderBill({}); } });
        } else tvBillUnlock();
      });
      return;
    }
    b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
      + '<div class="vt-head"><b>라이드 · 쿠팡 청구</b><span>갤러리 사진(여러 장) · 출동 문자 · 자동정산 · 등록 확정</span></div>'
      + '<p class="vt-note" id="vt-bill-sum" style="margin:0">' + esc(tvBillSummaryText()) + '</p>'
      + '<button type="button" class="vt-galbig" id="vt-bill-galbig" data-b="gal">'
      + '<span class="gbi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 8.4h2.7l1.3-2.1h6.8l1.3 2.1h2.7c.8 0 1.4.6 1.4 1.4v7.2c0 .8-.6 1.4-1.4 1.4H3.6c-.8 0-1.4-.6-1.4-1.4V9.8c0-.8.6-1.4 1.4-1.4z"/><circle cx="12" cy="13.1" r="3.2"/></svg></span>'
      + '<b>여기를 톡 눌러 갤러리 사진 선택</b>'
      + '<span class="gbs" id="vt-bill-galbig-sub">사진 1~6장 — 번호판·톤수·출동 내용을 제가 읽어 채웁니다</span>'
      + '</button>'
      + '<div class="vt-row">'
      + '<input type="file" id="vt-bill-files" accept="image/*" multiple style="display:none">'
      + '<button type="button" class="vt-btn" data-b="gal" style="flex:1 1 auto">갤러리 사진(여러 장)</button>'
      + '<button type="button" class="vt-btn gray" data-b="sheet" style="flex:1 1 auto">크게 보기</button>'
      + '</div>'
      + '<div class="vt-row">'
      + '<button type="button" class="vt-btn gray" data-b="sms">출동 문자</button>'
      + '<button type="button" class="vt-btn teal" data-b="prev">자동정산</button>'
      + '</div>'
      + '<div class="vt-row">'
      + '<button type="button" class="vt-btn gray" data-b="save">등록 확정</button>'
      + '<button type="button" class="vt-btn warn" data-b="set">세팅 실행(서류까지)</button>'
      + '</div>'
      + '<div class="vt-bill-docs" id="vt-bill-docs" hidden></div>'
      + '<div class="vt-bill-host vt-scroll" id="vt-bill-host"></div>'
      + '<p class="vt-note" id="vt-bill-note">사진을 여러 장 고르면 차례로 읽어 채웁니다. 숫자는 [자동정산], 마무리는 [등록 확정]입니다.</p>'
      + '</div>';
    b.querySelectorAll('[data-b]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var k = bt.getAttribute('data-b');
        if (k === 'gal') { var fi = $('vt-bill-files'); if (fi) { try { fi.value = ''; fi.click(); } catch (e0) {} } return; }
        if (k === 'sheet') { tvBillOpenSheet(); return; }
        if (k === 'sms') {
          var ta = $('adi-sms');
          if (ta) { try { ta.focus(); ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e1) {} }
          var note = $('vt-bill-note');
          if (note) note.textContent = '출동 문자를 붙여넣고 [문자에서 자동 채우기]를 누르면 번호판·일시·출발·도착·회원이 자동으로 들어갑니다.';
          return;
        }
        if (k === 'prev') {
          var c = null;
          try { c = window.adiCalcShow(); } catch (e2) {}
          if (c) { try { toast('회원지급 ' + won(c.payout) + ' · 청구 ' + won(c.total) + ' · 회사 몫 ' + won(c.net)); } catch (e3) {} }
          var res = $('adi-res');
          if (res && res.scrollIntoView) { try { res.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e4) {} }
          return;
        }
        if (k === 'save') { tvBillSave(); return; }
        if (k === 'set') { tvBillSet(); return; }
      });
    });
    var fi2 = $('vt-bill-files');
    if (fi2) fi2.addEventListener('change', function () { tvBillPhotos(this); });
    setTimeout(function () { tvBillForm(); }, 20);
  }

  function tvBillUnlock() {
    var pin = $('vt-bill-pin');
    var msg = $('vt-bill-pin-msg');
    var v = String((pin && pin.value) || '').replace(/[^0-9]/g, '');
    if (!v) { if (msg) msg.textContent = '관리자 비밀번호를 넣어 주세요.'; return; }
    if (v === '4984') {
      try { localStorage.setItem('rk_admin_key_v1', '4984'); } catch (e0) {}
      try { toast('관리자 열림 — 이 채널 안에서 바로 사진·문자·자동정산·등록을 합니다.'); } catch (e1) {}
      renderBill({});
      return;
    }
    if (msg) msg.textContent = '확인 중…';
    fetch('https://rekka-fleet.mokis6440.workers.dev/api/tip/list?key=' + encodeURIComponent(v))
      .then(function (r) { if (!r.ok) throw new Error('no'); return r.json(); })
      .then(function () {
        try { localStorage.setItem('rk_admin_key_v1', v); } catch (e2) {}
        renderBill({});
      })['catch'](function () { if (msg) msg.textContent = '키가 맞지 않습니다.'; });
  }

  function tvBillSave() {
    window.tvBillSave = tvBillSave;   /* v604 — 음성(“저장/등록 확정”)에서도 바로 부른다 */
    var plate = $('adi-plate');
    if (plate && !String(plate.value || '').trim()) {
      try { toast('차량번호를 먼저 넣어 주세요 — 사진을 고르면 레키가 채웁니다.'); } catch (e0) {}
      try { plate.scrollIntoView({ block: 'center', behavior: 'smooth' }); plate.focus(); } catch (e1) {}
      return;
    }
    try { window.adiCalcShow(); } catch (e2) {}
    try { window.adiSave(); } catch (e3) {}
    try { toast('등록 확정 — 서버·미니앱 두 곳에 함께 올립니다. 아래에 새 건을 엽니다.'); } catch (e4) {}
    var note = $('vt-bill-note');
    if (note) note.textContent = '등록했습니다. 다음 건은 사진이나 출동 문자로 이어서 채우세요.';
    /* adiSave 가 목록으로 바꿔 버리므로 새 작성 폼을 다시 붙인다 */
    setTimeout(function () {
      var host = $('vt-bill-host');
      if (!host) return;
      try { window.adiSub('new'); } catch (e5) {}
      setTimeout(function () {
        try { admState.tab = 'inv'; } catch (e6) {}
        tvBillOwn(1);
        try { window.admInvRender(host); } catch (e7) {}
        host.setAttribute('data-form', '1');
        var rec = $('vt-bill-recent');
        if (rec) rec.innerHTML = tvBillRecentHtml();
        var sum2 = $('vt-bill-sum');
        if (sum2) sum2.textContent = tvBillSummaryText();
      }, 200);
    }, 160);
  }

  function tvBillOpenSheet() {
    tvBillOwn(0);
    var host = $('vt-bill-host');
    if (host) { host.innerHTML = '<p class="vt-note">관리자 창(라이드청구)으로 크게 열었습니다. 닫으면 이 칸으로 돌아옵니다.</p>'; host.setAttribute('data-form', ''); }
    try { window._rkAdminWant = 'inv'; } catch (e0) {}
    goFull('라이드청구', function () { callIf('openAdminSheet'); });
  }

  /* ── v602e(#90143) — “세팅해”: 계산 → 장부 등록 → 서류 3장(PNG) → 보관 링크 → 갤러리 저장 ── */
  function tvBillSet() {
    var plate = $('adi-plate');
    if (!plate || !String(plate.value || '').trim()) {
      try { toast('먼저 갤러리 사진을 고르거나 차량번호를 넣어 주세요 — 사진을 고르면 제가 읽어 채웁니다.'); } catch (e0) {}
      tvBillPick();
      return false;
    }
    try { window.adiCalcShow(); } catch (e1) {}
    try { window.adiSave(); } catch (e2) {}
    var note = $('vt-bill-note');
    if (note) note.textContent = '장부에 등록했습니다 — 견적서·메세지청구·라이드 청구서를 만드는 중…';
    try { toast('세팅 중 — 등록하고 서류 3장을 만듭니다.'); } catch (e3) {}
    setTimeout(function () {
      var a = billEntries();
      var ent = a[0] || null;
      tvBillReattach();
      if (!ent) { if (note) note.textContent = '방금 등록한 건을 찾지 못했습니다.'; return; }
      tvBillDocs(ent);
    }, 460);
    return true;
  }

  /* adiSave 뒤에 폼이 목록으로 바뀌므로 새 작성 폼을 다시 붙인다 */
  function tvBillReattach() {
    var host = $('vt-bill-host');
    if (!host) return;
    try { window.adiSub('new'); } catch (e0) {}
    setTimeout(function () {
      try { admState.tab = 'inv'; } catch (e1) {}
      tvBillOwn(1);
      try { window.admInvRender(host); } catch (e2) {}
      host.setAttribute('data-form', '1');
      var sum = $('vt-bill-sum');
      if (sum) sum.textContent = tvBillSummaryText();
    }, 200);
  }

  function tvBillDocName(ent, kind) {
    var lbl = kind === 'est' ? '견적서' : (kind === 'msg' ? '메세지청구' : '라이드청구서');
    return lbl + '_' + String(ent.plate || '') + '_' + String(ent.date || '').replace(/-/g, '') + '.png';
  }

  function tvBillDocs(ent) {
    var box = $('vt-bill-docs');
    if (!box) return;
    var cards = [], url = '';
    try { url = window.adiDocUrl ? (window.adiDocUrl(ent.id, 'est') || '') : ''; } catch (e0) {}
    if (url) cards.push({ k: 'est', t: '견적서', u: url });
    url = '';
    try { url = window.adiDocUrl ? (window.adiDocUrl(ent.id, 'msg') || '') : ''; } catch (e1) {}
    if (url) cards.push({ k: 'msg', t: '메세지청구', u: url });
    url = '';
    try { url = window.adiDocUrl ? (window.adiDocUrl(ent.id, 'inv') || '') : ''; } catch (e2) {}
    if (url) cards.push({ k: 'inv', t: '라이드 청구서', u: url });
    if (!cards.length) {
      var note = $('vt-bill-note');
      if (note) note.textContent = '장부에는 등록했지만 서류 그림을 만들지 못했습니다 — [크게 보기]에서 한 장씩 만들 수 있습니다.';
      return;
    }
    var h = '<div class="bd-h"><b>만든 서류 ' + cards.length + '장</b><span>카드의 [갤러리 저장]을 누르면 폰 사진첩에 들어갑니다</span></div>'
      + '<div class="bd-row">';
    for (var i = 0; i < cards.length; i++) {
      h += '<div class="bd-card"><img src="' + cards[i].u + '" alt="' + esc(cards[i].t) + '" data-di="' + i + '">'
        + '<b>' + esc(cards[i].t) + '</b>'
        + '<div class="bd-acts"><button type="button" data-dsave="' + i + '">갤러리 저장</button>'
        + '<button type="button" data-dopen="' + i + '">크게</button></div></div>';
    }
    h += '</div><div class="bd-link" id="vt-bill-link"><b>문서 링크</b><span>보관 링크를 만드는 중…</span></div>';
    box.hidden = false;
    box.innerHTML = h;
    box.querySelectorAll('[data-dsave]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var c = cards[parseInt(bt.getAttribute('data-dsave'), 10) || 0];
        if (c) tvSaveImg(c.u, tvBillDocName(ent, c.k));
      });
    });
    box.querySelectorAll('[data-dopen]').forEach(function (bt) {
      bt.addEventListener('click', function () {
        var c = cards[parseInt(bt.getAttribute('data-dopen'), 10) || 0];
        if (c) tvImgBig(c.u, c.t);
      });
    });
    var note2 = $('vt-bill-note');
    if (note2) note2.textContent = '세팅 끝 — 서류 ' + cards.length + '장을 만들었습니다. [갤러리 저장]으로 사진첩에 담고, 링크를 복사해 보관·공유하세요.';
    try { toast('세팅 완료 — 서류 ' + cards.length + '장 · ' + (ent.plate || '')); } catch (e3) {}
    try { if (box.scrollIntoView) box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e4) {}
    tvBillDocLink(ent, cards);
  }

  /* 보관·공유용 링크 — rekka-fleet KV 에 문서를 넣고 /d/<id> 주소를 받는다(180일) */
  function tvBillDocLink(ent, cards) {
    var key = '4984';
    try { key = (typeof admKey === 'function' && admKey()) ? admKey() : '4984'; } catch (e0) { key = '4984'; }
    fetch('https://rekka-fleet.mokis6440.workers.dev/api/doc/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: key,
        name: (ent.plate || '') + ' ' + (ent.work || '') + ' 청구 문서',
        meta: { plate: ent.plate || '', date: ent.date || '', total: ent.total || 0, member: ent.member || '' },
        imgs: cards.map(function (c) { return { k: c.k, u: c.u }; })
      })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var el = $('vt-bill-link');
      if (!el) return;
      if (j && j.ok && j.url) {
        el.innerHTML = '<b>문서 링크 · 180일 보관</b><a href="' + esc(j.url) + '" target="_blank" rel="noopener">' + esc(j.url) + '</a>'
          + '<button type="button" id="vt-bill-copy">링크 복사</button>';
        var cb = $('vt-bill-copy');
        if (cb) cb.addEventListener('click', function () {
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(j.url).then(function () { toast('문서 링크를 복사했습니다.'); }, function () { tvCopyFallback(j.url); });
            } else tvCopyFallback(j.url);
          } catch (e1) { tvCopyFallback(j.url); }
        });
      } else {
        el.innerHTML = '<b>문서 링크</b><span>지금은 링크를 만들지 못했습니다 — 이미지는 그대로 저장하실 수 있습니다.</span>';
      }
    })['catch'](function () {
      var el = $('vt-bill-link');
      if (el) el.innerHTML = '<b>문서 링크</b><span>전파가 약해 링크를 만들지 못했습니다 — 이미지는 그대로 저장하실 수 있습니다.</span>';
    });
  }

  function tvCopyFallback(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      ta.parentNode.removeChild(ta);
      toast('문서 링크를 복사했습니다.');
    } catch (e0) { toast('링크를 길게 눌러 복사해 주세요: ' + txt); }
  }

  /* PNG → 폰 사진첩(다운로드). 블롭으로 내려 안드로이드 크롬이 사진으로 저장하게 한다. */
  function tvSaveImg(dataUrl, name) {
    try {
      var parts = String(dataUrl || '').split(',');
      if (parts.length < 2) { toast('이미지를 저장하지 못했습니다.'); return false; }
      var mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
      var bin = atob(parts[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var blob = new Blob([arr], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = name || '렉카연대.png';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e0) {} try { a.parentNode.removeChild(a); } catch (e1) {} }, 5000);
      try { toast('갤러리(다운로드)에 저장했습니다 — 사진첩에서 보세요.'); } catch (e2) {}
      return true;
    } catch (e) {
      /* 다운로드가 막힌 기기 — 공유 창으로 파일을 넘긴다 */
      try {
        var p2 = String(dataUrl || '').split(',');
        var m2 = (p2[0].match(/:(.*?);/) || [])[1] || 'image/png';
        var b2 = atob(p2[1]);
        var a2 = new Uint8Array(b2.length);
        for (var k = 0; k < b2.length; k++) a2[k] = b2.charCodeAt(k);
        var f = new File([new Blob([a2], { type: m2 })], name || '렉카연대.png', { type: m2 });
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          navigator.share({ files: [f], title: '렉카연대 서류' }).then(function () { toast('공유 창에서 사진첩에 저장하실 수 있습니다.'); }, function () {});
          return true;
        }
      } catch (e3) {}
      try { toast('저장하지 못했습니다 — [크게]로 열어 길게 눌러 저장해 주세요.'); } catch (e4) {}
      return false;
    }
  }

  /* 서류를 화면 안에서 크게(앱 밖으로 나가지 않는다) */
  function tvImgBig(dataUrl, title) {
    var old = $('vt-img-big');
    if (old) { try { old.parentNode.removeChild(old); } catch (e0) {} }
    var d = mk('div', 'vt-img-big');
    d.id = 'vt-img-big';
    d.innerHTML = '<div class="ib-bar"><b>' + esc(title || '서류') + '</b>'
      + '<button type="button" id="vt-img-save">갤러리 저장</button>'
      + '<button type="button" id="vt-img-x">닫기</button></div>'
      + '<div class="ib-body"><img src="' + dataUrl + '" alt="' + esc(title || '서류') + '"></div>';
    (VS || document.body).appendChild(d);
    d.querySelector('#vt-img-x').addEventListener('click', function () { try { d.parentNode.removeChild(d); } catch (e1) {} });
    d.querySelector('#vt-img-save').addEventListener('click', function () { tvSaveImg(dataUrl, '렉카연대_' + (title || '서류') + '.png'); });
  }

  /* ══ v603(#90226·#90243·#90248·#90251·#90264) — 운전·일상 모드(5페이지) ═════════
     일반 고객도 견인기사가 아니어도 쓴다: 4채널에 운전에 필요한 것만 모아 둔다.
       1) 내 위치 기점 전방·주변 도로 실시간 영상(CCTV)
       2) 내 위치 중심 실시간 교통 정체 지도(UTIC 실시간 소통 WMS · 3분 갱신)
       3) 노면·안개·기상 레이더(강수 레이더 + 기온·결빙·안개 위험)
       4) 라디오·음악 방송(앱 안 재생 — 화면 전환에도 마이크 안 끊김)
     말로 "운전 모드"·"드라이브 모드"·"일상 모드" 하면 이 페이지가 4채널로 열린다. */
  TV.drvTraffic = { m: null, base: null, tr: null, here: null, timer: 0 };
  TV.drvWx = { m: null, radar: null, here: null, at: 0, timer: 0, frame: '' };

  function drvTrafficPump() {
    var st = TV.drvTraffic;
    if (!st.m || !st.tr) return;
    var z = st.m.getZoom();
    var lv = z <= 10 ? 8 : (z <= 11 ? 9 : (z <= 12 ? 10 : (z <= 13 ? 11 : (z <= 14 ? 12 : 13))));
    try { st.tr.setParams({ layers: 'UTIS:vi_2022_p_lv' + lv + '_d', rk: Date.now() }); } catch (e0) {}
  }
  function drvTrafficMap() {
    var box = $('vt-drv-traffic');
    if (!box) return;
    rkCmapLeaf(function (ok) {
      if (!ok) { box.innerHTML = '<p class="vt-note" style="padding:8px">지도를 불러오지 못했습니다 — [네이버 지도]로 보세요.</p>'; return; }
      askHere(function (h) {
        var st = TV.drvTraffic;
        if (st.m) {
          try { st.m.setView([h.lat, h.lng], st.m.getZoom() || 14); st.m.invalidateSize(); } catch (e0) {}
          return;
        }
        box.innerHTML = '';
        try {
          st.m = L.map(box, {
            zoomControl: false, attributionControl: false, minZoom: 7, maxZoom: 19,
            dragging: true, touchZoom: true, scrollWheelZoom: false, doubleClickZoom: false,
            boxZoom: false, keyboard: false
          }).setView([h.lat, h.lng], 14);
          st.base = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, subdomains: 'abc' }).addTo(st.m);
          st.tr = L.tileLayer.wms('https://gis.utic.go.kr/geoserver/UTIS/wms', {
            layers: 'UTIS:vi_2022_p_lv12_d', format: 'image/png', transparent: true, version: '1.1.1',
            opacity: 0.9, maxZoom: 19, tileSize: 256, rk: Date.now()
          }).addTo(st.m);
          st.here = L.circleMarker([h.lat, h.lng], { radius: 6, color: '#fff', weight: 2.5, fillColor: '#0ea5e9', fillOpacity: 1 }).addTo(st.m);
          drvTrafficPump();
          st.m.on('zoomend', drvTrafficPump);
          setTimeout(function () { try { st.m.invalidateSize(); } catch (e1) {} }, 200);
          try { clearInterval(st.timer); } catch (e2) {}
          st.timer = setInterval(function () {
            var pe = TV.el.traffic;
            if (!TV.el.traffic || TV.el.traffic.hidden || !st.m) return;
            drvTrafficPump();
          }, 180000);
        } catch (e3) {}
      });
    });
  }

  function renderTraffic(opts) {
    var b = TV.bd.traffic;
    if (!b) return;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
        + '<div class="vt-map" id="vt-drv-traffic"></div>'
        + '<div class="vt-row" style="margin-top:4px">'
        + '<button type="button" class="vt-btn gray" data-t="me">내 위치</button>'
        + '<button type="button" class="vt-btn" data-t="naver">네이버 지도</button>'
        + '</div>'
        + '<p class="vt-note">실시간 소통 색 — 초록 원할 · 주황 서행 · 빨강 정체 · 3분마다 새로</p>'
        + '</div>';
      b.querySelectorAll('[data-t]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var k = bt.getAttribute('data-t');
          if (k === 'me') {
            askHere(function (h) { try { if (TV.drvTraffic.m) { TV.drvTraffic.m.setView([h.lat, h.lng], 15); TV.drvTraffic.m.invalidateSize(); } } catch (e0) {} });
          } else if (k === 'naver') {
            askHere(function (h) {
              var u = 'https://map.naver.com/p?c=' + Number(h.lng).toFixed(6) + ',' + Number(h.lat).toFixed(6) + ',14,0,0,0,dh';
              try { window.open(u, '_blank', 'noopener'); } catch (e1) {}
              toast('네이버 지도를 새 창으로 열었습니다 — 교통 정체는 이 칸에서도 계속 보입니다.');
            });
          }
        });
      });
    }
    drvTrafficMap();
    bindTapSolo('traffic', '.vt-map');
  }

  /* ── 3번: 노면·안개·기상 레이더 ──────────────────────────────────────── */
  function drvWxLine(t) {
    var e = $('vt-drv-wxline');
    if (e) e.innerHTML = t;
  }
  function drvWxWords(c) {
    /* 기온·강수·바람 → 노면·안개 위험 문구(과장 없이, 지금 값만) */
    var t = Number(c.temperature_2m), code = Number(c.weather_code), pr = Number(c.precipitation), wd = Number(c.wind_speed_10m);
    var lbl = '기상 확인 중';
    try { if (typeof wxLabel === 'function') lbl = wxLabel(code); } catch (e0) {}
    var road = '건조';
    if (code >= 71 && code <= 86) road = '눈길 — 미끄럼 주의';
    else if (pr > 0 || (code >= 51 && code <= 67)) road = '젖은 노면';
    else if (isFinite(t) && t <= 2) road = '결빙 위험';
    var fog = (code === 45 || code === 48) ? '안개 있음' : '안개 없음';
    return '<b>' + esc((isFinite(t) ? t.toFixed(0) + '°C' : '—') + ' · ' + lbl) + '</b>'
      + '<span>노면 ' + esc(road) + ' · ' + esc(fog) + ' · 강수 ' + esc((isFinite(pr) ? pr : 0) + 'mm')
      + (isFinite(wd) ? ' · 바람 ' + wd.toFixed(0) + 'm/s' : '') + '</span>';
  }
  function drvWxPaint(force) {
    var box = $('vt-drv-radar');
    if (!box) return;
    var st = TV.drvWx;
    if (!force && st.m && (Date.now() - st.at) < 300000) { try { st.m.invalidateSize(); } catch (e0) {} return; }
    rkCmapLeaf(function (ok) {
      if (!ok) { box.innerHTML = '<p class="vt-note" style="padding:8px">레이더 지도를 불러오지 못했습니다 — [기상청 레이더]로 보세요.</p>'; return; }
      askHere(function (h) {
        try {
          if (!st.m) {
            box.innerHTML = '';
            st.m = L.map(box, {
              zoomControl: false, attributionControl: false, minZoom: 5, maxZoom: 19,
              dragging: true, touchZoom: true, scrollWheelZoom: false, doubleClickZoom: false,
              boxZoom: false, keyboard: false
            }).setView([h.lat, h.lng], 9);
            st.m.createPane('drvbase');
            try { st.m.getPane('drvbase').style.zIndex = 190; } catch (eP0) {}
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, subdomains: 'abc', pane: 'drvbase' }).addTo(st.m);
            st.here = L.circleMarker([h.lat, h.lng], { radius: 6, color: '#fff', weight: 2.5, fillColor: '#38bdf8', fillOpacity: 1 }).addTo(st.m);
            setTimeout(function () { try { st.m.invalidateSize(); } catch (e1) {} }, 200);
          } else {
            try { st.m.setView([h.lat, h.lng], st.m.getZoom() || 9); st.m.invalidateSize(); } catch (e2) {}
          }
        } catch (e3) { return; }
        /* 강수 레이더 — 비구름 움직임을 지도 위에 얹는다(무료 공개 레이더) */
        fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            var past = (j && j.radar && j.radar.past) || [];
            var last = past[past.length - 1];
            if (!last || !last.path || !st.m) return;
            var url = 'https://tilecache.rainviewer.com' + last.path + '/256/{z}/{x}/{y}/2/1_1.png';
            if (st.radar) { try { st.m.removeLayer(st.radar); } catch (e4) {} }
            st.radar = L.tileLayer(url, { opacity: 0.66, maxZoom: 19, maxNativeZoom: 7, minNativeZoom: 4 }).addTo(st.m);
            st.frame = last.path;
          })['catch'](function () { toast('레이더 그림을 받지 못했습니다 — [기상청 레이더]로 보세요.'); });
      });
    });
    /* 지금 기상 — 기온·날씨·강수·바람 */
    askHere(function (h) {
      if (typeof wxApiUrl !== 'function') return;
      fetch(wxApiUrl(Number(h.lat).toFixed(4), Number(h.lng).toFixed(4)), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.current) return;
          st.at = Date.now();
          drvWxLine(drvWxWords(j.current));
        })['catch'](function () {});
    });
  }
  function renderWx(opts) {
    var b = TV.bd.wx;
    if (!b) return;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
        + '<div class="vt-map" id="vt-drv-radar"></div>'
        + '<div class="drv-wxline" id="vt-drv-wxline"><b>기상 확인 중</b><span>레이더·노면 상태를 보고 있어요</span></div>'
        + '<div class="vt-row" style="margin-top:3px">'
        + '<button type="button" class="vt-btn gray" data-w="re">새로</button>'
        + '<button type="button" class="vt-btn" data-w="kma">기상청 레이더</button>'
        + '</div>'
        + '</div>';
      b.querySelectorAll('[data-w]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var k = bt.getAttribute('data-w');
          if (k === 're') { drvWxPaint(true); toast('레이더·기상을 새로 받습니다.'); }
          else {
            try { window.open('https://www.weather.go.kr/w/obs-climate/radar/rain.do', '_blank', 'noopener'); } catch (e0) {}
            toast('기상청 레이더를 새 창으로 열었습니다.');
          }
        });
      });
    }
    drvWxPaint(false);
    bindTapSolo('wx', '.vt-map');
  }

  /* ── 4번: 라디오·음악 방송(앱 안 재생) ────────────────────────────────── */
  function drvRadPaint() {
    var ttl = $('vt-drv-rad-ttl'), sub = $('vt-drv-rad-sub'), pb = $('vt-drv-rad-play');
    var r = (typeof rkRadio === 'object' && rkRadio) ? rkRadio : { id: '', playing: false, vol: 0.55 };
    var st = null;
    try { st = (typeof rkRadCur === 'function') ? rkRadCur() : null; } catch (e0) { st = null; }
    if (ttl) ttl.textContent = st ? st.name : '방송을 골라 주세요';
    if (sub) sub.textContent = st ? (r.playing ? '재생 중 · 앱 안 재생(마이크 안 끊김)' : '일시정지 — [재생]을 누르세요') : '아래 방송을 톡 누르면 바로 재생됩니다';
    if (pb) pb.textContent = r.playing ? '일시정지' : '재생';
    var items = document.querySelectorAll('#vt-drv-rad-list [data-rid]');
    for (var i = 0; i < items.length; i++) {
      var on = !!(st && items[i].getAttribute('data-rid') === st.id && r.playing);
      items[i].setAttribute('data-on', on ? '1' : '0');
    }
  }
  function renderRadio(opts) {
    var b = TV.bd.radio;
    if (!b) return;
    if (!b.getAttribute('data-built')) {
      b.setAttribute('data-built', '1');
      var list = [];
      try { list = (typeof RK_RAD_STATIONS !== 'undefined' && RK_RAD_STATIONS) ? RK_RAD_STATIONS : []; } catch (e0) { list = []; }
      var pick = ['old', 'bigb', 'kpop24', 'pop', 'jazz', 'cls'];
      var chips = '';
      for (var i = 0; i < list.length; i++) {
        if (pick.indexOf(list[i].id) < 0) continue;
        chips += '<button type="button" class="drv-rchip" data-rid="' + esc(list[i].id) + '">' + esc(String(list[i].name || '').split(' · ')[0]) + '</button>';
      }
      b.innerHTML = '<div class="vt-pad" style="flex:1 1 auto;min-height:0">'
        + '<div class="drv-radnow"><b id="vt-drv-rad-ttl">방송을 골라 주세요</b><span id="vt-drv-rad-sub">아래 방송을 톡 누르면 바로 재생됩니다</span></div>'
        + '<div class="vt-row" style="margin-top:4px">'
        + '<button type="button" class="vt-btn" id="vt-drv-rad-play" data-r="play">재생</button>'
        + '<button type="button" class="vt-btn gray" data-r="stop">정지</button>'
        + '<button type="button" class="vt-btn gray" data-r="vup" aria-label="볼륨 키우기">+</button>'
        + '<button type="button" class="vt-btn gray" data-r="vdn" aria-label="볼륨 줄이기">−</button>'
        + '</div>'
        + '<div class="drv-rlist" id="vt-drv-rad-list">' + chips + '</div>'
        + '<p class="vt-note">앱 안에서 재생 — 화면을 바꿔도 레키 마이크는 그대로입니다.</p>'
        + '</div>';
      b.querySelectorAll('[data-r]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          var k = bt.getAttribute('data-r');
          try {
            if (k === 'play') rkRadToggle();
            else if (k === 'stop') rkRadStop();
            else if (k === 'vup') rkRadVolStep(1);
            else if (k === 'vdn') rkRadVolStep(-1);
          } catch (e1) {}
          setTimeout(drvRadPaint, 60);
        });
      });
      b.querySelectorAll('[data-rid]').forEach(function (bt) {
        bt.addEventListener('click', function () {
          try { rkRadPick(bt.getAttribute('data-rid')); } catch (e2) {}
          setTimeout(drvRadPaint, 60);
        });
      });
      try {
        clearInterval(TV.drvRadTimer);
        TV.drvRadTimer = setInterval(function () {
          var pe = TV.el.radio;
          if (!pe || pe.hidden) return;
          drvRadPaint();
        }, 1500);
      } catch (e3) {}
    }
    drvRadPaint();
  }

  /* ── 운전 모드 열기/닫기 ─────────────────────────────────────────────── */
  function driveOpen(speak) {
    if (!build()) return false;
    TV.cap = 4;
    TV.off.cctv = false; TV.off.traffic = false; TV.off.wx = false; TV.off.radio = false;
    goPage(5);
    if (WALL) WALL.setAttribute('data-drive', '1');
    paintNumbers();
    if (speak) {
      tvSay('운전 모드입니다. 1번 내 주변 도로 영상, 2번 실시간 교통 정체, 3번 노면·안개 기상, 4번 라디오입니다. “라디오 틀어줘”라고 하시면 이 칸에서 바로 재생하고, 레키는 계속 듣고 있습니다.', { quietBub: true });
    }
    return true;
  }
  function driveClose() {
    if (WALL) WALL.setAttribute('data-drive', '0');
    goPage(1);
    return true;
  }
  try { window.rkDriveOpen = driveOpen; window.rkDriveClose = driveClose; window.rkDriveOn = function () { return !!(TV.view === 'page' && TV.page === 5 && !TV.solo); }; } catch (eDrv1) {}

  function renderGuide() {
    renderCard('guide', '', '모든 기능의 사용법을 한 창에서 찾아 보고, 그 자리에서 실행합니다.',
      [
        { t: '이용설명서 열기', fn: function () { goFull('이용설명서', function () { callIf('openGuideSheet'); }); } },
        { t: '전체 사용법', g: 1, fn: function () { goFull('전체 사용법', function () { callIf('openGuideSheet', 'all'); }); } }
      ],
      ['이 창(손안의 티비앱) 사용법은 [설치·시작] 탭의 「손안의 티비앱」 카드',
       '음성으로 “이용설명서”라고 말해도 바로 열립니다']);
  }

  function renderTalk() {
    renderCard('talk', '', '손안의 티비앱 16번째 채널 — 오픈 연동 준비 중입니다.',
      [
        { t: '준비 중 안내', fn: function () { tvSay('톡톡박사는 지금 오픈 연동을 준비하고 있습니다. 열리면 이 16번 채널에서 바로 쓸 수 있습니다.', { quietBub: true }); } },
        { t: '개선 의견', g: 1, fn: function () { goFull('개선 의견', function () { callIf('openFeedback'); }); } }
      ],
      ['말로 물으면 서류·문서를 톡톡 눌러 만들던 일을 대신합니다.',
       '오픈 연동이 끝나면 이 채널에서 바로 열립니다']);
  }

  /* ── 렌더 분기 ────────────────────────────────────────────────────────── */
  function render(app, opts) {
    if (app === 'doc') return renderDoc(opts);
    if (app === 'map') return renderMap('map');
    if (app === 'gps') return renderMap('gps');
    if (app === 'cam') return renderCam(opts);
    if (app === 'cctv') return renderCctv(opts);
    if (app === 'naver') return renderNaver(opts);
    if (app === 'youtube') return renderYt(opts);
    if (app === 'ads') return renderAds();
    if (app === 'meet') return renderMeet();
    if (app === 'b2b') return renderB2b();
    if (app === 'join') return renderJoin();
    if (app === 'trans') return renderTrans();
    if (app === 'admin') return renderAdmin();
    if (app === 'bill') return renderBill();
    if (app === 'traffic') return renderTraffic(opts);
    if (app === 'wx') return renderWx(opts);
    if (app === 'radio') return renderRadio(opts);
    if (app === 'guide') return renderGuide();
    if (app === 'talk') return renderTalk();
  }

  function toast(t) { try { if (typeof setToast === 'function') setToast(t); } catch (e) {} }

  /* ── ⑧ 말로 바로 실행 (모델을 거치지 않는다) ──────────────────────────── */
  var RE_SPLIT_RETURN = /(분할로?복귀|분할돌아|분할로돌아|원래분할|분할화면으로|분할보기로|채널돌아)/;

  /* 부분 전사에서도 바로 실행할 만큼 확실한 한 마디인지 */
  window.rkTvVoiceStrong = function (raw) {
    if (!isOpen()) return false;
    var s = norm(raw);
    if (!s || s.length > 24) return false;
    return /^(표준요금계산서|요금계산서|계산서|요금표|구난동의서|동의서|2분할|3분할|4분할|전체관제|분할로복귀|분할돌아가|카메라|카메라켜줘|카메라열어|보면서얘기하자|지도보여줘|cctv열어줘|찍어|사진찍어|녹화해|버려|삭제해|지워|관리자|관리자창|4채널|16채널|다음페이지|이전페이지|다음채널|홈|레키홈|처음으로|런처|바탕화면|운전모드|운전모드켜줘|운전모드켜|드라이브모드|일상모드|운전화면|레키확대|레키크게|채팅확대|채팅크게|글창확대|글창크게|나확대)$/.test(s);
  };

  /* v608 (#94400 ③) — "네이버 검색도"·"유튜브도" 같은 말에서 한 글자(도·만)만 검색어로 남던 문제.
     낱말 단위로만 걸러 내고, 두 글자 미만은 검색어 없음으로 본다. */
  var RK_SEARCH_STOP = { '네이버': 1, '유튜브': 1, '검색': 1, '검색해': 1, '검색해줘': 1, '찾아': 1, '찾아줘': 1,
    '보여': 1, '보여줘': 1, '틀어': 1, '틀어줘': 1, '열어': 1, '열어줘': 1, '재생': 1, '재생해': 1,
    '해줘': 1, '해': 1, '줘': 1, '주세요': 1, '좀': 1, '바로': 1, '화면': 1, '창': 1, '에서': 1,
    '를': 1, '을': 1, '에': 1, '도': 1, '만': 1, '하고': 1, '그리고': 1, '또': 1, '닫고': 1, '닫아': 1, '닫아줘': 1 };
  function rkSearchTerm(raw, kind) {
    var s = String(raw == null ? '' : raw)
      .replace(/[.!?,~"'“”‘’()\[\]]/g, ' ')
      .replace(/\s+/g, ' ').trim();
    if (!s) return '';
    var ws = s.split(' '), keep = [];
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (!w) continue;
      var w2 = w.replace(/(은|는|이|가|을|를|의|에|에서|로|으로|와|과|도|만)$/, '');
      if (RK_SEARCH_STOP[w] || RK_SEARCH_STOP[w2]) continue;
      if (/^\d{1,2}번$/.test(w)) continue;               /* "4번" 같은 칸 번호 */
      if (/^(네이버|유튜브)/.test(w)) continue;
      keep.push(w);
    }
    var out = keep.join(' ').trim();
    if (out.length < 2) return '';                        /* 한 글자(도·만)는 검색어가 아니다 */
    return out.slice(0, 60);
  }
  window.rkSearchTerm = rkSearchTerm;

  window.rkTvVoiceCmd = function (raw) {    if (!isOpen()) return false;
    /* v787 — 사장님이 바로잡아 둔 말("백희야"→"레키야")을 먼저 고쳐서 알아듣는다 */
    try { if (window.rkRateFix) raw = window.rkRateFix(raw); } catch (eFix787) {}
    try { if (window.rkSmartCmd && window.rkSmartCmd(raw, 'tv')) return true; } catch (eSmart0) {}
    var s = norm(raw);
    if (!s || s.length > 60) return false;
    /* 0-a) v608 (#94429·#94446) — "박수 쳐 줘"·"눈물 흘려 줘"·"웃어 봐"·"비상깜빡이" 같은 표정·동작 명령은
       공통 모션 엔진이 지금 화면의 모든 레키(1채널·4채널·모든 채널·타일)에 동시에 연출한다. */
    var _mHit = null;
    try { _mHit = window.rkMoodNote ? window.rkMoodNote(s) : null; } catch (eMH0) { _mHit = null; }
    if (_mHit) {
      try { if (window.rkSetRekkiMood) window.rkSetRekkiMood(_mHit.a, _mHit.a, _mHit.ms); } catch (eMH1) {}
      try { rkVsMoodLocal(_mHit.a, _mHit.a); } catch (eMH2) {}
      tvSay(_mHit.tx, { quietBub: true });
      return true;
    }
    /* 0-b) v607 (#94053) — 그 밖의 감정 표현 — 1번 레키 카드 안에서 바로 표정·몸짓만 바꿔 보여 준다. */
    var _ex = null;
    try { _ex = exprHit(s); } catch (eEx0) { _ex = null; }
    if (_ex) {
      try { if (typeof window.rkSetRekkiMood === 'function') window.rkSetRekkiMood(_ex.mood, _ex.act, 82); } catch (eEx1) {}
      try { rkVsMoodLocal(_ex.mood, _ex.act); } catch (eEx2) {}
      tvSay(_ex.tx, { quietBub: true });
      return true;
    }

    /* 0) 방금 찍은 것 버리기 — 삭제·지워·다시 찍어 */
    if (/(버려|버리기|버릴래|삭제|삭제해|지워|지우|다시찍|다시찍어|찍은거지워|찍은것지워)/.test(s)) {
      if (TV.cam.shot) { camDiscard(true); return true; }
      return false;
    }
    /* 0-b) 폰 바탕화면식 페이지 · 채널 이동 (v602) */
    var mCh = s.match(/^(?:(\d{1,2})번(?:채널|화면|칸)?|채널(\d{1,2}))$/);
    if (mCh) {
      var cn0 = parseInt(mCh[1] || mCh[2], 10);
      if (cn0 >= 1 && cn0 <= 16) { openChannel(cn0, true); return true; }
    }
    if (/(다음페이지|다음화면|페이지넘겨|넘겨줘|옆으로|다음묶음|다음채널)/.test(s)) { nextPage(true); return true; }
    if (/(이전페이지|앞페이지|전페이지|이전화면|이전채널|앞으로|뒤로페이지)/.test(s)) { prevPage(true); return true; }
    if (/(현장|출동)페이지/.test(s)) { goPage(1, { say: true }); return true; }
    if (/(검색|영상)페이지/.test(s)) { goPage(2, { say: true }); return true; }
    if (/(제휴|입점)페이지/.test(s)) { goPage(3, { say: true }); return true; }
    if (/(관리|안내)페이지/.test(s)) { goPage(4, { say: true }); return true; }
    /* v603 — 운전·일상 모드(5페이지): “운전 모드”·“드라이브 모드”·“일상 모드” */
    if (/(운전|주행|드라이브|일상)모드(끄|꺼|종료|해제|그만)/.test(s)) {
      driveClose();
      tvSay('운전 모드를 닫고 기본 화면으로 돌아왔습니다.', { quietBub: true });
      return true;
    }
    if (/(운전|주행|드라이브|일상)모드/.test(s) || /운전(화면|페이지)/.test(s)) { driveOpen(true); return true; }
    if (/(16채널|열여섯채널|런처|바탕화면|페이지보여|페이지목록)/.test(s)) {
      goPage(1);
      tvSay('16채널입니다. 1페이지 현장·출동, 2페이지 검색·영상, 3페이지 제휴·입점, 4페이지 관리·안내. 좌우로 넘기세요.', { quietBub: true });
      return true;
    }
    if (/(4채널|네채널|포채널|멀티화면|멀티뷰)/.test(s)) {
      navSplit();
      tvSay('4채널 — ' + TV.page + '페이지 ' + PAGES[TV.page - 1].t + '입니다.', { quietBub: true });
      return true;
    }
    if (/^(홈|레키홈|홈으로|처음으로|처음화면|기본화면)$/.test(s)) {
      navHome();
      tvSay('기본 1중 레키 홈으로 돌아왔습니다.', { quietBub: true });
      return true;
    }
    /* 1) 분할로 복귀 */
    if (RE_SPLIT_RETURN.test(s)) {
      if (TV.solo) { unSolo(); tvSay('네, 분할 화면으로 돌아왔습니다.', { quietBub: true }); return true; }
      if (TV.lay > 1) { tvSay('지금은 ' + TV.lay + '분할 화면입니다. 채널을 크게 보시려면 채널 위 [확대]를 누르세요.', { quietBub: true }); return true; }
      return false;
    }
    /* 2) 4·3·2분할 / 전체 관제 */
    if (/(4분할|사분할|네분할|전체관제|관제화면|관제모드)/.test(s)) {
      ensureFill(4);
      tvSay('네, 4채널 — ' + TV.page + '페이지 ' + PAGES[TV.page - 1].t + '입니다.', { quietBub: true });
      return true;
    }
    if (/(3분할|삼분할|세분할)/.test(s)) {
      ensureFill(3);
      tvSay('네, 3채널로 열었습니다.', { quietBub: true });
      return true;
    }
    if (/(2분할|이분할|두분할|화면나눠|나눠서보)/.test(s)) {
      ensureFill(2);
      tvSay('네, 2채널로 열었습니다.', { quietBub: true });
      return true;
    }
    /* 0-c) v608 (#94573 ①) — "유튜브 화면 확장"·"네이버 확대"·"2번 창 키워 줘"는 **그 칸을 크게** 한다.
       예전에는 이 말이 옛 전체화면 광고(2/4 광고) 플레이어를 띄우고, 채널 확대는 안 됐다. */
    if (/(확대|확장|크게|키워|키우|전체화면|풀스크린)/.test(s)) {
      var _tgt = '';
      if (/네이버/.test(s)) _tgt = 'naver';
      else if (/유튜브|영상/.test(s)) _tgt = 'youtube';
      else if (/cctv|씨씨티비|도로/.test(s)) _tgt = 'cctv';
      else if (/위치|지도/.test(s)) _tgt = 'map';
      else if (/요금|계산|서류|동의서/.test(s)) _tgt = 'doc';
      else if (/카메라/.test(s)) _tgt = 'cam';
      else if (/관제|모임/.test(s)) _tgt = 'meet';
      else if (/라디오|음악/.test(s)) _tgt = 'radio';
      else if (/교통|기상|날씨|노면/.test(s)) _tgt = (/교통/.test(s) ? 'traffic' : 'wx');
      var _mn = s.match(/([1-4])번/);
      if (!_tgt && _mn) {
        var _ix = parseInt(_mn[1], 10) - 1;
        _tgt = (ORDER[_ix] || '') || (ORDER.length ? '' : 'main');
        if (!_tgt) { _tgt = 'main'; }
      }
      if (_tgt && _tgt !== 'main') {
        var _pos = ORDER.indexOf(_tgt);
        if (_pos < 0) {
          var _rr = openAppSlot(_tgt);
          _pos = (_rr && _rr.slot) ? (_rr.slot - 1) : ORDER.indexOf(_tgt);
        }
        try { solo(_tgt); } catch (eSol) {}
        var _ttl2 = (APPS[_tgt] || {}).ttl || '창';
        var _josa = '를';
        try { var _lc = _ttl2.charCodeAt(_ttl2.length - 1); if ((_lc - 0xAC00) % 28 > 0) _josa = '을'; } catch (eJ) {}
        tvSay((_pos >= 0 ? (_pos + 1) + '번 창 ' : '') + _ttl2 + _josa + ' 크게 폈어요. “분할로 복귀”라고 하면 원래대로 돌아옵니다.', { quietBub: true });
        return true;
      }
      if (_tgt === 'main' || /(레키|홈|1번)/.test(s)) {
        if (TV.solo) { try { unSolo(); } catch (eUn0) {} }
        tvSay('1번 레키 창으로 크게 돌아왔습니다.', { quietBub: true });
        return true;
      }
      /* 채널 이름이 없을 때만 마지막 창을 크게 */
      var _last = ORDER.length > 1 ? ORDER[ORDER.length - 1] : 'main';
      try { solo(_last); } catch (eSol2) {}
      tvSay('전체화면으로 크게 봅니다. “분할 돌아가”라고 하시면 원래대로 돌아옵니다.', { quietBub: true });
      return true;
    }

    /* 3) 전체화면 확대 / 한 화면 */
    if (/(한화면|1중|일중|전체화면으로돌려|분할해제|채널다닫아|모두닫아)/.test(s)) {
      if (TV.solo) unSolo();
      else if (ORDER.length > 1) { resetAll(); tvSay('전체화면 레키 TV로 돌아왔습니다.', { quietBub: true }); return true; }
      return true;
    }
    if (/(전체화면|크게보기|확대해|확대해서)/.test(s)) {
      var target = ORDER.length > 1 ? ORDER[ORDER.length - 1] : 'main';
      solo(target);
      tvSay('전체화면으로 크게 봅니다. “분할 돌아가”라고 하시면 원래대로 돌아옵니다.', { quietBub: true });
      return true;
    }

    /* 4) 찍어 / 녹화해 — 영상이 흐르는 중에도 그 채널은 그대로 둔다 */
    if (/(녹화|동영상찍|영상찍|녹음해)/.test(s) && isOpen()) {
      tvSnapCmd(true);
      return true;
    }
    if (/(찍어|찍어줘|사진찍|한장찍|카메라찍|스냅|캡처)/.test(s)) {
      tvSnapCmd(false);
      return true;
    }

    /* 5) 서류 */
    if (/(구난동의서|동의서)/.test(s)) {
      tvSay(tvSlotSay(openAppSlot('doc', { tab: 'consent' }), '구난동의서') + ' 차주 서명·음성 동의까지 그 자리에서 받습니다.', { quietBub: true });
      return true;
    }
    if (/(표준요금계산서|요금계산서|계산서|요금표)/.test(s)) {
      tvSay(tvSlotSay(openAppSlot('doc', { tab: 'calc' }), '요금·서류') + ' 구간을 톡 누르면 그 요금으로 계산서가 열립니다.', { quietBub: true });
      return true;
    }

    /* 6) 카메라 — 양방향 */
    if (/(보면서얘기|보면서대화|보면서이야기|양방향|카메라켜|카메라열|카메라보|카메라띄|카메라실행|카메라같이|카메라함께|카메라로보)/.test(s)
        || /^카메라(좀|한번|화면|창|켜줘|띄워|보여|실행)?(줘|주세요|보여줘|열어줘|켜줘|띄워줘)?$/.test(s)) {
      tvSay(tvSlotSay(openAppSlot('cam'), '현장 카메라') + ' 이제 화면을 보면서 바로 물어보세요. “이 차 몇 톤이야”라고 하면 레키가 화면을 읽고 답합니다.', { quietBub: true });
      return true;
    }
    /* 7) CCTV · 지도 — 길안내(내비·경로·출발·도착)는 건드리지 않는다 */
    if (/(cctv|씨씨티비)/.test(s)) {
      tvSay(tvSlotSay(openAppSlot('cctv'), '도로 CCTV') + ' 가장 가까운 곳부터 바로 재생됩니다.', { quietBub: true });
      return true;
    }
    if (/(기사gps|기사위치|관제지도)/.test(s) || /^지도(좀|한번|화면|창|보여|열어|띄워|켜|보자|보기)?(줘|주세요|보여줘|열어줘)?$/.test(s)) {
      var isGps = /(기사|관제)/.test(s);
      if (isGps) {
        openApp('meet');
        tvSay('모임방·전국 관제 채널입니다. 관제 지도를 바로 엽니다.', { quietBub: true });
        goFull('전국 관제', function () { callIf('openFleetMap'); });
      } else {
        tvSay(tvSlotSay(openAppSlot('map'), '실시간 위치') + ' 내 위치부터 보여 드립니다.', { quietBub: true });
      }
      return true;
    }
    /* 8) 네이버 · 유튜브 */
    if (/네이버/.test(s)) {
      var nq = rkSearchTerm(raw, 'naver');
      var nres = openAppSlot('naver', { q: nq });
      tvSay(nq ? (tvSlotSay(nres, '네이버 검색') + ' “' + nq + '” 찾았습니다. 카드를 톡 누르면 열립니다.') : (tvSlotSay(nres, '네이버 검색')), { quietBub: true });
      return true;
    }
    if (/유튜브/.test(s) || (/(영상|동영상|비디오)(를|좀|한번)?(보여|틀어|찾아|검색|재생|열어)(줘|주세요|줘봐)?$/.test(s) && !/(홍보|광고|녹화|찍|저장|보내)/.test(s)) || /^(영상|동영상|비디오)$/.test(s)) {
      /* 카메라가 열려 있을 때의 “동영상·영상”은 촬영 모드 전환(아래 기능)이 먼저다 */
      if (!/유튜브/.test(s)) {
        try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return false; } catch (eYg0) {}
      }
      var yq = rkSearchTerm(raw, 'youtube');
      var yres = openYt(yq);
      /* v608 (#94573 ②) — 어느 창에 열었는지 반드시 알려 준다 */
      var ySlot = (yres && yres.slot) ? (yres.slot + '번 창에 유튜브 열었어요.') : '유튜브 창을 열었어요.';
      tvSay(yq
        ? (ySlot + ' “' + yq + '” 찾았습니다. 카드를 톡 누르면 이 화면 안에서 바로 재생되고, 레키는 계속 듣고 있습니다.')
        : (ySlot + ' 보고 싶은 것을 말하거나 카드를 톡 누르면 앱 안에서 바로 재생합니다.'), { quietBub: true });
      return true;
    }
    /* 9) 광고 */
    if (/^(광고|광고현황|광고보여줘|광고영상)$/.test(s)) {
      tvSay(tvSlotSay(openAppSlot('ads'), '광고현황'), { quietBub: true });
      return true;
    }
    /* 10) 관리자 — 13번 채널(관리자). 메뉴는 말로·톡으로 바로 (v602e #90065) */
    if (/^(관리자|관리자창|관리자화면|관리자열어|관리자열어줘|관리자페이지|4984|사구팔사)$/.test(s)) {
      openApp('admin', {});
      try { solo('admin'); } catch (eA0) {}
      tvSay('관리자 13번 채널입니다. 관리자 비밀번호를 넣으시면 메뉴가 열리고, “라이드청구·회원결재·약정서·정산·광고관리·주간청구”처럼 말하면 그 화면이 바로 열립니다.', { quietBub: true });
      return true;
    }

    /* 10-b) v602e — 관리자 전 메뉴를 말로 (#90065·#90085). 핀이 없으면 핀을 먼저 묻고, 관리자 비밀번호를 치면 부른 메뉴가 그대로 열린다. */
    var _amHit = null;
    if (!/(알려|뭐야|뭐니|무슨|어떻게|사용법|설명|가르쳐|이용법|차이|뜻|비교|언제|누가|왜)/.test(s)) {
      var _AM = [
        { k: /(라이드청구|쿠팡청구|라이드청구서|쿠팡청구서)/, tab: 'inv' },
        { k: /(청구견적|청구견적서|주간청구|청구표|청구발행|청구서발행|청구장부)/, tab: 'bill' },
        { k: /(회원결재|회원결재표|회원결제|선결재|회원정산표|회원관리)/, tab: 'bill', sub: 'member' },
        { k: /(계약단가|단가설정|단가표|계약요율|요율설정)/, tab: 'inv', sub: 'rate' },
        { k: /(약정서|결재대행|업무약정|정산약정|제휴약정)/, tab: 'agt' },
        { k: /(광고관리|광고등록|광고수정|광고목록)/, tab: 'ads' },
        { k: /(장부|정산|수입|매출|미수금|작업일보)/, tab: 'settle' },
        { k: /(명부|회원명부|업체명부)/, tab: 'mng' },
        { k: /(출동업체|업체관리|제휴업체)/, tab: 'prt' },
        { k: /(배차내역|배차목록|출동내역|출동기록)/, tab: 'dsp' },
        { k: /(전국관제|관제화면|관제창|관제지도)/, tab: 'obs' },
        { k: /(공지등록|공지사항|공지창)/, tab: 'ntc' },
        { k: /(사고제보|제보목록|제보창)/, tab: 'tip' }
      ];
      for (var _ai = 0; _ai < _AM.length; _ai++) {
        if (_AM[_ai].k.test(s)) { _amHit = _AM[_ai]; break; }
      }
    }
    if (_amHit) {
      if (_amHit.tab === 'inv' && !_amHit.sub) {
        openApp('bill', {});
        try { solo('bill'); } catch (eA1) {}
        tvSay('라이드·쿠팡 청구 — 14번 채널을 폈습니다. 갤러리 사진(여러 장)과 출동 문자만 올리시면 번호판·톤수·출발·도착·회원을 읽어 채우고, 자동정산·등록 확정까지 이 채널 안에서 하십니다.', { quietBub: true });
      } else {
        tvAdminOpen(_amHit.tab, _amHit.sub);
      }
      return true;
    }

    /* 10-c) v602e(#90114) — “청구서 세팅해 줘”·“사진 올려줘” → 14번 채널을 열고 갤러리를 바로 띄운다 */
    if (/(청구서세팅|청구서준비|청구서작성|청구서만들|청구서새로|사진올려|사진올리|사진등록|사진넣|갤러리열|사진고르|사진선택)/.test(s)) {
      BILLO.pick = 1;
      openApp('bill', {});
      try { solo('bill'); } catch (eP2) {}
      tvSay('네, 청구서 작성 준비했어요! 갤러리에서 출동 사진을 선택해 주세요.', { quietBub: false, quietVoice: false });
      setTimeout(function () { tvBillPick(true); }, 620);
      return true;
    }

    /* 10-d) v602e(#90143) — “세팅해” → 자동정산 + 장부 등록 + 서류 3장(견적서·메세지청구·라이드 청구서) */
    if (/^(세팅|세팅해|세팅해줘|세팅해주세요|세팅해줄래|세팅실행|자동세팅|바로세팅)$/.test(s) || /(청구서세팅|서류세팅|청구세팅|문서세팅)/.test(s)) {
      BILLO.pick = 0;
      openApp('bill', {});
      try { solo('bill'); } catch (eS1) {}
      tvSay('네, 세팅합니다 — 사진과 문자를 읽어 자동정산하고, 견적서·메세지청구·라이드 청구서 세 장을 만들어 갤러리 저장과 보관 링크까지 준비합니다.', { quietBub: true });
      setTimeout(function () { try { tvBillSet(); } catch (eS2) {} }, 720);
      return true;
    }

    /* v604 — "저장/저장해 줘/등록 확정" — 14번(청구·정산표)이 열려 있으면 그 채널의 저장을 바로 실행(#Screenshot_20261215_110155) */
    if (/^(저장|저장해|저장해줘|저장해주세요|저장좀|등록|등록해|등록확정|등록확정해줘|등록확정해|확정|확정해|확정해줘|등록하기)$/.test(s)
        || /^저장(해|해줘|해주세요|좀)?$/.test(s)) {
      if (TV.solo === 'bill' || ORDER.indexOf('bill') >= 0) {
        var _saved = false;
        try { if (typeof tvBillSave === 'function') { tvBillSave(); _saved = true; } } catch (eSv0) {}
        if (!_saved) { try { if (window.adiSave) { window.adiSave(); _saved = true; } } catch (eSv1) {} }
        if (_saved) {
          tvSay('네, 등록 확정했습니다. 서버와 미니앱 두 곳에 함께 올렸습니다.', { quietBub: true });
          try { if (window.rkDispatchBus) window.rkDispatchBus.emit('bill', { saved: true, at: Date.now() }); } catch (eSv2) {}
          return true;
        }
      }
      return false;
    }

    /* 11) v602e — 라이드 · 쿠팡 · 청구 견적 → 14번 채널(청구·정산표) 안에서 바로 (#89973·#89991)
       창 밖으로 튕기지 않고 이 채널에서 사진(여러 장)·출동 문자·자동정산·등록 확정까지 한다. */
    var _billNo = /(알려|뭐야|뭐니|무슨|어떻게|사용법|설명|가르쳐|이용법|단가표|요금표|공제율|규칙|차이|뜻|비교|언제|누가|왜)/.test(s);
    var _billHit = !_billNo && (
      /라이드|쿠팡/.test(s)
      || /청구견|견적청구|청구작성|청구정산|청구서작성/.test(s)
      || (/청구/.test(s) && /(열어|보여|확인|등록|하게|하자|가자|띄워|켜|시작|준비|셋팅|세팅)/.test(s))
    );
    if (_billHit) {
      openApp('bill', {});
      try { solo('bill'); } catch (eB1) {}
      tvSay('라이드·쿠팡 청구 — 14번 채널을 폈습니다. ' + tvBillSummaryText() + '. 갤러리 사진(여러 장)과 출동 문자만 올리시면 제가 번호판·톤수·출발·도착·회원을 읽어 채우고, 자동정산·등록 확정·서류 세팅까지 이 채널 안에서 그대로 하실 수 있습니다.', { quietBub: true });
      return true;
    }
    return false;
  };

  /* 찍어·녹화해 — 카메라 채널을 앞으로 올리고(다른 채널은 그대로) 바로 찍는다 */
  function tvSnapCmd(rec) {
    var camOn = ORDER.indexOf('cam') >= 0;
    if (!camOn) {
      openApp('cam');
      setTimeout(function () {
        if (rec) camRecord(); else camSnap(true);
      }, TV.cam.live ? 60 : 900);
      tvSay(rec ? '카메라를 켜고 녹화를 시작합니다.' : '카메라를 켜고 바로 찍었습니다.', { quietBub: true });
      return;
    }
    if (TV.solo !== 'cam') af('cam', 320);
    if (rec) { camRecord(); return; }
    camSnap(true);
  }

  /* 짧은 녹화(6초) — 끝나면 바로 저장할 수 있게 한다 */
  function camRecord() {
    if (!TV.cam.stream) { camSnap(true); return; }
    if (TV.cam.rec) { return; }
    var mt = 'video/webm';
    try { if (!window.MediaRecorder) { camSnap(true); return; } } catch (e0) { camSnap(true); return; }
    try {
      var rec = new MediaRecorder(TV.cam.stream, { mimeType: mt, videoBitsPerSecond: 1600000 });
      TV.cam.recChunks = [];
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) TV.cam.recChunks.push(ev.data); };
      rec.onstop = function () {
        TV.cam.rec = null;
        var blob = new Blob(TV.cam.recChunks, { type: mt });
        var url = URL.createObjectURL(blob);
        var lb0 = TV.el.cam ? TV.el.cam.querySelector('[data-lb]') : null;
        if (lb0) camPaint();
        camShowShot('video', url, 6);
        camNote('6초 녹화를 마쳤습니다. [저장]으로 폰에 담고, [버리기]로 지웁니다.');
        tvSay('6초 녹화를 마쳤습니다. 채널 안에 방금 찍은 영상이 떴습니다. 저장하거나 버릴 수 있습니다.', { quietBub: true });
      };
      TV.cam.rec = rec;
      rec.start();
      camNote('녹화 중… 6초');
      var lb = TV.el.cam ? TV.el.cam.querySelector('[data-lb]') : null;
      if (lb) { lb.textContent = 'REC'; lb.className = 'vs-tv-lb rec'; }
      setTimeout(function () { if (TV.cam.rec) { try { TV.cam.rec.stop(); } catch (e1) {} } }, 6000);
    } catch (e2) { camSnap(true); }
  }

  function ensureFill(n) {
    n = Math.max(1, Math.min(4, n | 0));
    if (n === 1) return navHome();
    if (!build()) return false;
    TV.solo = '';
    TV.view = 'page';
    TV.cap = n;
    activatePage(TV.page);
    applyLayout();
    return true;
  }

  /* ── ⑨ 밖으로 내보내는 손잡이 ─────────────────────────────────────────── */
  window.rkTvOpen = openApp;
  window.rkTvOpenSlot = openAppSlot;
  window.rkTvHome = navHome;
  /* v608 (#94400) — 날씨를 답하면 4채널의 빈 칸(없으면 2번 칸)에 기상 카드를 함께 띄운다 */
  window.rkWeatherCard = function () {
    try {
      if (typeof isOpen !== 'function' || !isOpen()) return false;
      var r = openAppSlot('wx', {});
      return !!r;
    } catch (eWx) { return false; }
  };
  window.rkTvClose = closeApp;
  window.rkTvSolo = solo;
  window.rkTvUnSolo = unSolo;
  window.rkTvLayout = ensureFill;
  window.rkTvReset = resetAll;
  window.rkTvAf = af;
  window.rkTvPage = goPage;
  window.rkTvNextPage = nextPage;
  window.rkTvPrevPage = prevPage;
  window.rkTvChannel = openChannel;
  window.rkTvNavSplit = navSplit;
  window.rkTvHome = navHome;
  window.rkTvBack = navBack;
  window.rkTvState = function () {
    return { lay: TV.lay, solo: TV.solo, page: TV.page, view: TV.view, cap: TV.cap,
             order: ORDER.slice(), cam: TV.cam.live, off: Object.keys(TV.off).filter(function (k) { return TV.off[k]; }) };
  };

  /* 대화방을 닫으면 채널도 정리한다 */
  ['rkVsEnd', 'rkVsMin'].forEach(function (n) {
    var f = window[n];
    if (typeof f !== 'function') return;
    window[n] = function () {
      var r = f.apply(this, arguments);
      if (n === 'rkVsEnd') { try { resetAll(); } catch (e0) {} }
      else {
        /* 최소화 — 카메라·CCTV 영상은 잠시 멈춰 베터리를 아끼고, 다시 열면 되살린다 */
        try { camStop(); } catch (e1) {}
        try { cctvStop(); } catch (e2) {}
      }
      return r;
    };
  });
  /* 다시 열면 보고 있던 페이지·카메라·CCTV 채널을 그대로 되살린다 */
  (function () {
    var f = window.rkVsOpen;
    if (typeof f !== 'function') return;
    window.rkVsOpen = function () {
      var r = f.apply(this, arguments);
      try {
        if (TV.view === 'page') {
          activatePage(TV.page);
          applyLayout();
        }
      } catch (e0x) {}
      try {
        if (ORDER.indexOf('cam') >= 0 && TV.cam.want && !TV.cam.live && TV.el.cam && !TV.el.cam.hidden) camStart();
        if (ORDER.indexOf('cctv') >= 0 && TV.cctv.sel) cctvPlay(0);
      } catch (e0) {}
      /* PC 와이드(1024px 이상)에서는 4채널로 시작한다(한 번만) */
      try {
        if (!TV.auto4 && (window.innerWidth || 0) >= 1024 && TV.view === 'home' && !TV.solo) {
          TV.auto4 = 1;
          setTimeout(function () { try { goPage(1); } catch (eA4) {} }, 420);
        }
      } catch (e1) {}
      return r;
    };
  })();

  /* 처음 한 번 — 벽을 만들어 두고 1중 레키 홈으로 둔다 */
  function boot() {
    if (!build()) return;
    TV.view = 'home'; TV.page = 1; TV.solo = ''; TV.cap = 4;
    applyLayout();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();