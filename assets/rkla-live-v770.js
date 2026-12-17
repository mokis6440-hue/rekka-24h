/* ══════════════════════════════════════════════════════════════════════════
   v770 — 유리 폴더 첫 화면 맨 위의 「단독 LIVE TV 모니터」
   사장님 지시(2026-12-17)
     "라이브 방송 있잖아. TV 보고 YTN 보고 라디오 깔아 놓고 유튜브 깔아 놨던
      그 단독 TV 하나만 상단에 걸쳐 놓으라는 거지." · "ㅇ"
     "메인 화면의 모니터는 상하 줌으로 다 당길 수 있게끔 만들어 놓고"
     "아니다, 2분할로 가자. 2분할로 가고 필요한 거 화면을 터치를 하면 그 화면이 가득 차게."
     "다음 메뉴를 고르면 선택한 순으로 뒤로 자동으로 넘어가게 — TV → 위치 → 유튜브 누르면
      TV는 빠지고 위치+유튜브 2분할"
     "TV 모니터라고 생각을 하면 돼. 그걸 손으로 끌어내리면 화면이 다 밑으로 내려오게끔 하고,
      살짝 또 누르면 올라가고."

   · 자리   : 「유리 폴더」 첫 화면 맨 위, 옛 '포트폴리오 무대' 자리(그 아래 내 바탕 폴더·편집·앱 검색은 그대로)
   · 화면   : 모니터 안에 최근 고른 화면 2개까지(FIFO). 세 번째를 고르면 가장 먼저 고른 화면이 빠진다.
              예) TV → 내 위치 = [TV | 내 위치] → 유튜브 = [내 위치 | 유튜브]
   · 터치   : v775(사장님 지시) — ① 한 번 톡 = 그 칸의 조작 단추 보이기(실수로 스크롤하다 갑자기 커지던 것 방지)
              ② 두 번 톡(더블탭) = 그 화면 가득 + 모니터 전체화면까지 바로 · 손잡이 끌기 = 바로 크게
              (한 번 톡에 가득 차던 옛 동작은 칸의 [⛶] 단추와 조작 줄의 [가득] 단추가 맡는다)
   · 손잡이 : 모니터 아래 손잡이를 손가락으로 아래로 끌면 화면 아래까지 커지고, 살짝 톡 누르면 기본 크기로 복귀
   · 채널   : TV · 내 위치 · YTN · 연합뉴스TV · KBS 뉴스 · 무료영화 · 홍보영상 · 광고영상 · 유튜브 · 라디오
   · 소리/확대/리모컨 — 모니터 오른쪽 위 단추
   이모지 금지 — 그림문자는 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rklaLive770) return;
  window.__rklaLive770 = 1;

  var H_KEY = 'rkla-live-h-v770';
  var H_KEY_FAN = 'rkla-live-h-fan-v772';   /* 레키 TV 카드 모니터 — 폭에 맞춘 기본 높이는 저장하지 않는다 */
  var DEF_H = 208;              /* 393 폭에서 16:9 (기본 크기 · 유리 폴더) */
  var DEF_H_FAN = 188;          /* 레키 TV 카드 모니터 — 폭을 아직 못 잴 때 쓰는 16:9(393 폭) 값 */
  /* v772 — 오른쪽 4버튼 열이 없어져 모니터가 카드 가로를 꽉 채운다. 기본 높이는 그 폭의 16:9 로 따라간다 */
  function fanDefH() {
    var st = $('#rkla-live-stage');
    var w = st ? st.clientWidth : 0;
    if (!(w > 120)) return DEF_H_FAN;
    return Math.round(Math.max(168, Math.min(380, w * 9 / 16)));
  }
  function defH() { return S.fan ? fanDefH() : DEF_H; }
  function hkey() { return S.fan ? H_KEY_FAN : H_KEY; }
  var MIN_H = 168;
  var MAX_CAP = 760;

  var SVG = {
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="7.4" width="18.4" height="12.4" rx="2.6"/><path d="M8 3.6 12 7.4 16 3.6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21.2s6.6-5.4 6.6-10.4A6.6 6.6 0 0 0 5.4 10.8c0 5 6.6 10.4 6.6 10.4z"/><circle cx="12" cy="10.6" r="2.4"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.4 5.4v13.2a1 1 0 0 0 1.52.86l10.6-6.6a1 1 0 0 0 0-1.72L9.92 4.54A1 1 0 0 0 8.4 5.4z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.4" y="5" width="3.6" height="14" rx="1.2"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2"/><path d="M18.4 5.8a9 9 0 0 1 0 12.4"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15"/></svg>',
    small: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M20 9h-3.4A1.6 1.6 0 0 1 15 7.4V4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M4 15h3.4A1.6 1.6 0 0 1 9 16.6V20"/></svg>',
    rc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.6"/><circle cx="12" cy="8.4" r="1.5"/><path d="M9.6 13.4h4.8M9.6 16.6h4.8"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 8 12l6.5 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5 16 12l-6.5 7"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.4 6.4"/><path d="M20 5.4V11h-5.6"/></svg>',
    shh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.4a6.4 6.4 0 0 0-3.2 11.9V19h6.4v-3.7A6.4 6.4 0 0 0 12 3.4z"/><path d="M9.6 19v2.2h4.8V19"/><path d="M12 7.2v4.4"/></svg>',
    board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4"/><path d="M7.6 4.6v14.8M16.4 4.6v14.8M3 12h18"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 9h12M6 15h12"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* 생방송 채널 — TV 판(rkTV611)과 같은 규칙: 지금 살아 있는 영상 ID 를 걸고, 열 때 조용히 새 ID 로 바꾼다 */
  var LIVE = {
    ytn: { t: 'YTN', ch: 'UChlgI3UHCOnwUGzWzbJ3H5w', vid: 'aZyD6EPl6KU', q: 'YTN 생방송' },
    yonhap: { t: '연합뉴스TV', ch: 'UCTHCOPwqNfZ0uiKOvFyhGwg', vid: '6QZ_qc75ihU', q: '연합뉴스TV 생방송' },
    kbs: { t: 'KBS 뉴스', ch: 'UCcQTRi69dsVYHN3exePtZ1A', vid: '8QfKrLrXqQc', q: 'KBS 뉴스 생방송' }
  };
  try {
    for (var lk in LIVE) {
      var sv = localStorage.getItem('rk-tv611-live-' + lk);
      if (sv && /^[\w-]{11}$/.test(sv)) LIVE[lk].vid = sv;
    }
  } catch (e0) {}

  var PROMO = 'assets/rekka-promo-allinone-v16b-final.mp4';
  var YT_C = 'https://www.youtube-nocookie.com/embed/';
  var CH_INFO = 'UCwPx1RBFwzeQbdFEMNn_jIQ';          /* 렉카연대 유튜브 채널 */
  var WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';

  /* 채널 줄 — kind:'pane' 은 모니터 칸(화면), 나머지는 TV 칸의 채널 */
  var CHIPS = [
    { k: 'tv', t: 'TV', pane: 1, ico: 'tv' },
    { k: 'now', t: '내 위치', pane: 1, ico: 'pin' },
    { k: 'ytn', t: 'YTN' },
    { k: 'yonhap', t: '연합뉴스TV' },
    { k: 'kbs', t: 'KBS 뉴스' },
    { k: 'movie', t: '무료영화' },
    { k: 'promo', t: '홍보영상' },
    { k: 'ad', t: '광고영상' },
    { k: 'yt', t: '유튜브', pane: 1, ico: 'play' },
    { k: 'radio', t: '라디오' }
  ];
  var CH_NAME = { promo: '홍보영상', ad: '광고영상', movie: '무료영화', radio: '라디오', tv: 'LIVE TV', shorts: '레키 숏폼' };
  var HOSTABLE = { tv: 1, now: 1, yt: 1, shorts: 1 };
  var SHORTS = [
    { src: 'assets/mini-tv-crane.mp4', t: '크레인 출동' },
    { src: 'assets/mini-tv-road.mp4', t: '긴급출동 현장' },
    { src: 'assets/mini-tv-night-brake.mp4', t: '야간 제동' },
    { src: 'assets/mini-tv-fee.mp4', t: '요금 안내' },
    { src: 'assets/mini-tv-docs.mp4', t: '서류 작성' },
    { src: 'assets/mini-tv-scan.mp4', t: '차량 판독' },
    { src: 'assets/mini-tv-fleet.mp4', t: '물류 관제' },
    { src: 'assets/mini-tv-map.mp4', t: '전국 지도' },
    { src: 'assets/mini-tv-menu.mp4', t: '메뉴 안내' },
    { src: 'assets/mini-tv-rekki-hello.mp4', t: '레키 인사' }
  ];
  var SIDE_KEY = 'rkla-live-side-v770';
  /* v772c — 소리: 앱 전체 TV 음량과 같은 열쇠(rk-tv-vol-v621)를 써서 게이트 TV·TV 판과 값이 맞물린다 */
  var VOL_KEY = 'rk-tv-vol-v621';
  var VOL_PREV_KEY = 'rkla-live-vol-prev-v772c';
  var MUTE_KEY = 'rkla-live-mute-v772c';

  var S = {
    order: ['tv'],        /* 모니터에 놓인 화면(최대 2, 앞이 먼저 고른 것) */
    ch: 'promo',          /* TV 칸 채널 */
    full: '',             /* 가득 찬 칸의 이름('' 이면 2분할/단독) */
    mute: true,
    vol: 80, prevVol: 80, /* v772c — 0~100 음량과 0 이 되기 전 값(소리 켜면 이 값으로 복구) */
    rc: false,            /* 리모컨 펼침 */
    zoom: false,          /* 모니터 자체 전체화면 */
    h: DEF_H, expanded: false, fan: 0, auto: 0,
    mounted: 0, host: null, el: {}, drag: null, now: { lat: null, lng: null, addr: '', road: '', at: 0, busy: 0 },
    liveTry: {}, tapAt: 0, shortsIx: 0, side: null,
    ctrl: '',             /* v775 — 조작 단추를 띄운 칸 이름('' 이면 감춤) */
    tapPane: null          /* v775 — 두 번 톡(더블탭) 판별용 {k, t} */
  };

  /* 아래 판(레키 TV) 오른쪽 4버튼 — 손으로 끌어다 놓으면 그 자리가 바뀐다 */
  function sideSlots() {
    if (S.side) return S.side;
    var v = null;
    try { v = JSON.parse(localStorage.getItem(SIDE_KEY) || 'null'); } catch (e) {}
    if (!v || !v.length || v.length !== 4) v = ['tv', 'cctv', 'shorts', 'karaoke'];
    S.side = v;
    return v;
  }
  function setSideSlot(ix, id) {
    var v = sideSlots().slice();
    if (ix < 0 || ix > 3 || !id) return false;
    for (var i = 0; i < v.length; i++) if (i !== ix && v[i] === id) v[i] = v[ix];   /* 같은 앱이 두 자리에 있으면 자리를 바꾼다 */
    v[ix] = id;
    S.side = v;
    try { localStorage.setItem(SIDE_KEY, JSON.stringify(v)); } catch (e) {}
    if (window.rklaLiveSidePaint) { try { window.rklaLiveSidePaint(); } catch (e2) {} }
    return true;
  }

  function $(sel) {
    if (!sel) return null;
    try { return sel.charAt(0) === '#' ? document.querySelector(sel) : document.getElementById(sel); } catch (e) { return null; }
  }
  function q(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
  function each(sel, root, fn) { try { [].slice.call((root || document).querySelectorAll(sel)).forEach(fn); } catch (e) {} }
  function toast(m) {
    try { var t = $('rkla-toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200); } catch (e) {}
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function ls(k, v) { try { if (v == null) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ── 1. 크기 — 손잡이로 상하 조절(고무줄) ─────────────────────────────── */
  function stageTop() {
    var st = $('#rkla-live-stage');
    if (!st) return 120;
    var r = st.getBoundingClientRect();
    return Math.max(0, r.top);
  }
  function minH() { return S.fan ? 120 : MIN_H; }
  function maxH() {
    var room = (window.innerHeight || 800) - stageTop() - 108;
    return Math.max(minH() + 120, Math.min(MAX_CAP, room));
  }
  function readH() {
    var v = parseInt(ls(hkey()) || '', 10);
    if (isFinite(v) && v >= minH() - 40 && v <= MAX_CAP + 40) { S.h = v; S.auto = 0; S.expanded = v > (defH() + 60); }
    else { S.h = defH(); S.auto = S.fan ? 1 : 0; S.expanded = false; }   /* v772 — 레키 TV 카드 모니터는 폭에 맞춰 16:9(CSS) */
  }
  function applyH(px, anim, own) {
    var st = $('#rkla-live-stage'); if (!st) return;
    var auto = !!(S.fan && S.auto);
    st.classList.toggle('is-drag', !anim);
    /* v776 — v775 의 오른쪽 «크기» 막대(.rkla-sizebar · --rkla-rkc-h !important)와 손잡이가 서로를 덮지 않게,
       손으로 직접 크기를 바꿀 때(own)는 그 고정을 풀고 우리 값으로 맞춘다 */
    if (own && !auto) { try { st.classList.remove('rkc-sized'); st.style.removeProperty('--rkla-rkc-h'); } catch (eCo) {} }
    st.style.height = auto ? '' : (Math.round(px) + 'px');
    var card = $('#rkla-live');
    if (card) {
      card.classList.toggle('is-auto', auto);
      card.classList.toggle('is-big', !auto && px > (defH() + 60));
    }
    var grip = $('#rkla-live-grip');
    if (grip) grip.setAttribute('aria-valuenow', String(Math.round(auto ? (st.clientHeight || S.h) : px)));
  }
  function setH(px, save) {
    px = Math.max(minH(), Math.min(maxH(), px));
    S.h = px; S.auto = 0; S.expanded = px > (defH() + 60);
    applyH(px, true, true);
    if (save !== false) ls(hkey(), String(Math.round(px)));
  }
  function snapHome() {
    S.expanded = false;
    if (S.fan) {                       /* 레키 TV 카드 모니터 — 폭에 맞춘 기본(16:9)으로 되돌린다 */
      S.auto = 1; S.h = defH(); applyH(defH(), true);
      try { localStorage.removeItem(H_KEY_FAN); } catch (e0) {}
    } else setH(defH(), true);
    toast('모니터를 기본 크기로 올렸습니다');
  }

  function wireGrip() {
    var g = $('#rkla-live-grip'); if (!g) return;
    function down(ev) {
      if (ev.button != null && ev.button !== 0) return;
      ev.preventDefault(); ev.stopPropagation();
      var h0 = ($('#rkla-live-stage') || {}).getBoundingClientRect ? $('#rkla-live-stage').getBoundingClientRect().height : S.h;
      S.drag = { id: ev.pointerId, y0: ev.clientY, h0: h0, moved: 0, h: h0 };
      try { g.setPointerCapture(ev.pointerId); } catch (e0) {}
      g.classList.add('on');
      var st = $('#rkla-live-stage'); if (st) st.classList.add('is-drag');
    }
    function move(ev) {
      var d = S.drag; if (!d || ev.pointerId !== d.id) return;
      ev.preventDefault();
      var dy = ev.clientY - d.y0;
      d.moved = Math.max(d.moved, Math.abs(dy));
      var mx = maxH(), h = d.h0 + dy;
      if (h > mx) h = mx + (h - mx) * 0.32;                 /* 고무줄 — 넘어가도 탄력으로 */
      else if (h < minH()) h = minH() - (minH() - h) * 0.32;
      d.h = h;
      S.auto = 0;                  /* v772c — 끌고 있는 동안은 손끝을 그대로 따라온다(16:9 고정 풀기) */
      applyH(h, false, true);
    }
    function up(ev) {
      var d = S.drag; if (!d) return;
      if (ev && ev.pointerId != null && ev.pointerId !== d.id) return;
      S.drag = null;
      g.classList.remove('on');
      var st = $('#rkla-live-stage'); if (st) st.classList.remove('is-drag');
      if (d.moved < 7) {                          /* 살짝 톡 — 올렸다 내렸다 */
        if (S.expanded || d.h0 > defH() + 60) snapHome();
        else setH(maxH(), true);
        return;
      }
      var mid = (defH() + maxH()) / 2;
      setH(d.h > mid ? maxH() : defH(), true);
    }
    g.addEventListener('pointerdown', down);
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', up);
    g.addEventListener('pointercancel', up);
    g.addEventListener('lostpointercapture', up);
    g.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); setH(S.h + 40, true); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); setH(S.h - 40, true); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); up({ pointerId: null }); }
    });
  }

  /* ── 2. 칸(화면) — 최근 2개만, 먼저 고른 것이 자동으로 빠진다 ──────────── */
  function pick(k) {
    if (!k) return;
    S.ctrl = ''; S.tapPane = null;
    if (k === 'now') { S.order = push('now'); refreshNow(false); }
    else if (k === 'yt') { S.order = push('yt'); }
    else if (k === 'tv') { S.order = push('tv'); setChannel('promo'); }
    else if (k === 'shorts') { S.order = push('shorts'); }
    else if (LIVE[k]) { S.order = push('tv'); setChannel(k); }
    else if (k === 'promo' || k === 'ad') { S.order = push('tv'); setChannel(k); }
    else if (k === 'movie' || k === 'radio') {
      S.order = push('tv'); S.ch = k; paint(); openBoard(k);
      toast(k === 'radio' ? '라디오는 TV 판에서 골라 들으세요' : '무료영화는 TV 판에서 골라 보세요');
      return;
    } else { S.order = push(k); }        /* 그 밖의 앱 — 모니터 안 카드로 */
    S.full = '';
    var host = $('#rkla-live-panes');
    if (host) each('.rkla-live-pane', host, function (el) { if (el.getAttribute('data-pane') === k) el.hidden = false; });
    paint();
    if (k === 'shorts') playShort(0);
    applySound();
  }
  function push(k) {
    var o = S.order.slice();
    if (o.indexOf(k) >= 0) return o;          /* 이미 놓인 화면은 자리를 지킨다(채널만 바뀜) */
    o.push(k);
    while (o.length > 2) o.shift();          /* FIFO — 가장 먼저 고른 화면이 밀려난다 */
    return o;
  }

  /* ── 3. 칸 그리기 ─────────────────────────────────────────────────────── */
  function paneHtml(k) {
    if (k === 'tv') {
      return '<div class="rkla-live-pane" data-pane="tv" data-slot="0" role="group" aria-label="LIVE TV 화면">'
        + '<video id="rkla-live-v" class="rkla-live-v" src="' + PROMO + '" poster="assets/opt/rekka-promo-poster-v1-720.webp"'
        + ' muted loop autoplay playsinline preload="metadata" aria-label="렉카연대 홍보영상"></video>'
        + '<div class="rkla-live-frame" id="rkla-live-frame" hidden></div>'
        + '<span class="rkla-live-live" id="rkla-live-badge" hidden><i></i>LIVE</span>'
        + '<span class="rkla-live-name" id="rkla-live-name">홍보영상</span>'
        + '<button type="button" class="rkla-live-exp" data-rkl="fill" data-pane-k="tv" aria-label="TV 화면 가득 채우기">' + SVG.big + '</button>'
        + '<span class="rkla-live-vig"></span>'
        + '</div>';
    }
    if (k === 'now') {
      return '<div class="rkla-live-pane" data-pane="now" data-slot="0" role="group" aria-label="내 위치 화면">'
        + '<div class="rkla-live-map" id="rkla-live-map"><span class="rkla-live-mapmsg" id="rkla-live-mapmsg">현위치를 잡고 있습니다…</span></div>'
        + '<span class="rkla-live-live now"><i></i>내 위치</span>'
        + '<button type="button" class="rkla-live-exp" data-rkl="fill" data-pane-k="now" aria-label="내 위치 화면 가득 채우기">' + SVG.big + '</button>'
        + '<div class="rkla-live-pinfo" id="rkla-live-pinfo"><b id="rkla-live-addr">현위치 확인 중…</b>'
        + '<span id="rkla-live-coord">위도 —, 경도 —</span>'
        + '<button type="button" class="rkla-live-refresh" data-rkl="now-refresh" aria-label="현위치 새로고침">' + SVG.refresh + '</button></div>'
        + '</div>';
    }
    if (k === 'yt') {
      return '<div class="rkla-live-pane" data-pane="yt" data-slot="0" role="group" aria-label="유튜브 화면">'
        + '<iframe id="rkla-live-yf" class="rkla-live-yf" src="' + YT_C + 'videoseries?list=UU' + CH_INFO.slice(2)
        + '&autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1" title="렉카연대 유튜브" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy"></iframe>'
        + '<span class="rkla-live-live yt"><i></i>유튜브</span>'
        + '<button type="button" class="rkla-live-exp" data-rkl="fill" data-pane-k="yt" aria-label="유튜브 화면 가득 채우기">' + SVG.big + '</button>'
        + '</div>';
    }
    if (k === 'shorts') {
      return '<div class="rkla-live-pane" data-pane="shorts" data-slot="0" role="group" aria-label="레키 숏폼 화면">'
        + '<video class="rkla-live-v" id="rkla-live-sv" src="' + SHORTS[0].src + '" muted loop autoplay playsinline preload="metadata" aria-label="레키 숏폼 영상"></video>'
        + '<span class="rkla-live-live short"><i></i>숏폼</span>'
        + '<span class="rkla-live-name" id="rkla-live-sname">' + esc(SHORTS[0].t) + '</span>'
        + '<button type="button" class="rkla-live-next" data-rkl="short-next" aria-label="다음 숏폼">' + SVG.right + '</button>'
        + '<button type="button" class="rkla-live-exp" data-rkl="fill" data-pane-k="shorts" aria-label="숏폼 화면 가득 채우기">' + SVG.big + '</button>'
        + '<span class="rkla-live-vig"></span></div>';
    }
    var m = appMeta(k) || { name: k, label: '앱', ico: 'i-grid', g: ['#38bdf8', '#2563eb'] };
    return '<div class="rkla-live-pane rkla-live-pane-app" data-pane="' + esc(k) + '" data-slot="0" role="group" aria-label="' + esc(m.name) + ' 화면">'
      + '<span class="rkla-live-appico" style="--g1:' + m.g[0] + ';--g2:' + m.g[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#' + esc(m.ico) + '"/></svg></span>'
      + '<div class="rkla-live-apptx"><b>' + esc(m.name) + '</b><span>' + esc(m.label || '') + '</span></div>'
      + '<button type="button" class="rkla-live-appgo" data-rkl="app-run" data-id="' + esc(k) + '">열기</button>'
      + '<button type="button" class="rkla-live-exp" data-rkl="fill" data-pane-k="' + esc(k) + '" aria-label="' + esc(m.name) + ' 화면 가득 채우기">' + SVG.big + '</button>'
      + '</div>';
  }
  function appMeta(id) {
    try { if (window.rklaAppMeta) return window.rklaAppMeta(id); } catch (e) {}
    return null;
  }
  function playShort(ix) {
    if (!SHORTS.length) return;
    S.shortsIx = ((ix % SHORTS.length) + SHORTS.length) % SHORTS.length;
    var it = SHORTS[S.shortsIx];
    var v = $('#rkla-live-sv'), nm = $('#rkla-live-sname');
    if (v) { try { v.src = it.src; v.play().catch(function () {}); } catch (e) {} }
    if (nm) nm.textContent = it.t;
    applySound();
  }

  function chipHtml(c) {
    return '<button type="button" class="rkla-live-chip" data-rkl="pick" data-k="' + c.k + '" aria-pressed="false">'
      + (c.ico ? svgIco(c.ico) : '') + '<span>' + esc(c.t) + '</span></button>';
  }
  function svgIco(k) { return SVG[k] || ''; }

  function shellHtml(fan) {
    var chips = CHIPS.map(chipHtml).join('');
    return '<div class="rkla-live-hd">'
        + '<b class="rkla-live-ttl">' + SVG.tv + (fan ? '레키 TV<i>LIVE</i>' : 'LIVE TV<i>ON AIR</i>') + '</b>'
        + '<span class="rkla-live-sub" id="rkla-live-sub">뉴스 · 영화 · 유튜브 · 라디오</span>'
        + '<div class="rkla-live-tools">'
          + '<button type="button" class="rkla-live-tool meet" data-rkl="meet" aria-pressed="false" aria-label="회의 모드 — 앱 전체를 조용히"><span class="ic">' + SVG.shh + '</span><span class="lb">회의</span></button>'
          + '<button type="button" class="rkla-live-tool" data-rkl="snd" aria-pressed="false" aria-label="소리 켜기 / 끄기"><span class="ic" id="rkla-live-snd-ic">' + SVG.mute + '</span><span class="lb">소리</span></button>'
          + '<button type="button" class="rkla-live-tool" data-rkl="zoom" aria-pressed="false" aria-label="모니터 화면 가득 보기"><span class="ic">' + SVG.big + '</span><span class="lb">확대</span></button>'
          + '<button type="button" class="rkla-live-tool" data-rkl="rc" aria-pressed="false" aria-label="TV 리모컨 펼치기"><span class="ic">' + SVG.rc + '</span><span class="lb">리모컨</span></button>'
        + '</div>'
      + '</div>'
      + '<div class="rkla-live-stage" id="rkla-live-stage">'
        + '<div class="rkla-live-panes" id="rkla-live-panes" data-n="1"></div>'
        /* v772c — 화면 오른쪽 가장자리의 세로 볼륨 바(트랙 + 채워진 레벨 + 손잡이 점 + %) —
           우상단 [⛶] 확대 단추(위 6px·높이 30px) 아래에서 손잡이 위까지 길게 잡는다 */
        + '<div class="rkla-live-vol" id="rkla-live-vol" role="slider" tabindex="0" aria-orientation="vertical"'
          + ' aria-label="모니터 음량 — 위아래로 밀거나 원하는 높이를 톡 치면 조절" aria-valuemin="0" aria-valuemax="100" aria-valuenow="80">'
          + '<span class="rkla-live-vol-num" id="rkla-live-vol-num">80<i>%</i></span>'
          + '<div class="rkla-live-vol-rail" id="rkla-live-vol-rail">'
            + '<i class="rkla-live-vol-fill" id="rkla-live-vol-fill"></i>'
            + '<b class="rkla-live-vol-knob" id="rkla-live-vol-knob"></b>'
          + '</div>'
        + '</div>'
        + '<button type="button" class="rkla-live-zoomx" data-rkl="zoom" aria-label="가득 보기 닫기">' + SVG.small + '</button>'
        /* v775(사장님 지시) — 모니터 칸을 한 번 톡 하면 이 조작 줄이 뜬다. 두 번 톡 = 전체화면, [가득] = 모니터 안 가득 */
        + '<div class="rkla-live-ctrl" id="rkla-live-ctrl" role="group" aria-label="화면 조작" hidden>'
          + '<span class="c-ttl" id="rkla-live-ctrl-ttl">화면<i>두 번 톡 = 전체화면</i></span>'
          + '<button type="button" data-rkl="ctrl-fill" aria-label="이 화면을 모니터에 가득 채우기"><span>가득</span></button>'
          + '<button type="button" class="hot" data-rkl="ctrl-full" aria-label="이 화면 전체화면으로 크게 보기">' + SVG.big + '<span>전체화면</span></button>'
          + '<button type="button" data-rkl="snd" aria-label="소리 켜기 / 끄기">' + SVG.snd + '</button>'
          + '<button type="button" data-rkl="ctrl-close" aria-label="조작 단추 닫기">' + SVG.x + '</button>'
        + '</div>'
      + '</div>'
      + '<div class="rkla-live-rc" id="rkla-live-rc" hidden>'
        + '<button type="button" data-rkl="prev" aria-label="이전 채널">' + SVG.left + '</button>'
        + '<button type="button" data-rkl="play" aria-label="재생 / 일시정지"><span id="rkla-live-play-ic">' + SVG.pause + '</span></button>'
        + '<button type="button" data-rkl="next" aria-label="다음 채널">' + SVG.right + '</button>'
        + '<span class="rkla-live-rcx" id="rkla-live-rc-ch">홍보영상</span>'
        + '<button type="button" data-rkl="snd" aria-label="소리">' + SVG.snd + '</button>'
        + '<button type="button" data-rkl="board" aria-label="TV 판에서 크게 보기">' + SVG.board + '</button>'
      + '</div>'
      + '<div class="rkla-live-chips" id="rkla-live-chips" role="group" aria-label="모니터 화면 고르기 — TV · 내 위치 · YTN · 연합뉴스TV · KBS 뉴스 · 무료영화 · 홍보영상 · 광고영상 · 유튜브 · 라디오">' + chips + '</div>'
      + '<div class="rkla-live-grip" id="rkla-live-grip" role="separator" tabindex="0" aria-orientation="horizontal" aria-label="모니터 크기 — 아래로 끌면 커지고, 살짝 누르면 기본 크기로 돌아갑니다" aria-valuemin="' + MIN_H + '" aria-valuemax="' + MAX_CAP + '" aria-valuenow="' + DEF_H + '">'
        + '<i></i><i></i><i></i>'
      + '</div>';
  }

  /* 칸 배치 — order 그대로 위에서 아래로. 한 칸이면 단독 */
  function paintPanes() {
    var box = $('#rkla-live-panes'); if (!box) return;
    var want = S.order.slice();
    /* 그릴 칸이 없으면 만들어 둔 것만 남긴다 */
    for (var i = 0; i < want.length; i++) {
      var k = want[i];
      if (!q('[data-pane="' + k + '"]', box)) { box.insertAdjacentHTML('beforeend', paneHtml(k)); }
    }
    each('.rkla-live-pane', box, function (el) {
      var k = el.getAttribute('data-pane');
      var ix = want.indexOf(k);
      var hidden = ix < 0 || (S.full && S.full !== k);
      el.hidden = hidden;
      el.setAttribute('data-slot', String(ix));
      el.style.order = String(ix);
      el.classList.toggle('is-full', !!S.full && S.full === k);
      var b = q('.rkla-live-exp', el);
      if (b) {
        var on = !!S.full && S.full === k;
        b.innerHTML = on ? SVG.small : SVG.big;
        b.setAttribute('aria-label', on ? '2분할로 돌아가기' : '이 화면 가득 채우기');
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('data-rkl', on ? 'unfill' : 'fill');
      }
    });
    var n = (S.full ? 1 : want.length);
    box.setAttribute('data-n', String(n));
    var st = $('#rkla-live-stage'); if (st) st.classList.toggle('is-split', n > 1);
  }

  function paint() {
    paintPanes();
    paintChips();
    paintCh();
    paintCtrl();
    var rc = $('#rkla-live-rc'); if (rc) rc.hidden = !S.rc;
    var card = $('#rkla-live'); if (card) card.classList.toggle('is-zoom', !!S.zoom);
    var zbtn = q('[data-rkl="zoom"] .lb'); if (zbtn) zbtn.textContent = S.zoom ? '닫기' : '확대';
    var sbtn = q('[data-rkl="snd"]'); if (sbtn) sbtn.setAttribute('aria-pressed', S.mute ? 'false' : 'true');
    var sic = $('#rkla-live-snd-ic'); if (sic) sic.innerHTML = S.mute ? SVG.mute : SVG.snd;
    var mbtn = q('[data-rkl="meet"]');
    if (mbtn) { var mo = meetState(); mbtn.setAttribute('aria-pressed', mo ? 'true' : 'false'); }
    paintVol();
  }

  /* ── v775 — 톡의 깊이: 한 번 톡 = 조작 단추 · 두 번 톡(더블탭) = 바로 전체화면 ────
     사장님 지시(2026-12-17): "1번 톡은 조작/컨트롤 보이기(실수 스크롤로 갑자기 커지는 것 방지),
     두 번 톡(더블탭) 또는 손잡이 스와이프는 즉시 확장/전체화면" */
  var ctrlT = 0;
  function ctrlName(k) {
    if (k === 'tv') return (CH_NAME[S.ch] || (LIVE[S.ch] && LIVE[S.ch].t) || 'LIVE TV');
    if (k === 'now') return '내 위치';
    if (k === 'yt') return '유튜브';
    if (k === 'shorts') return '레키 숏폼';
    var m = appMeta(k);
    return m ? (m.name || m.label || k) : String(k || '');
  }
  function paintCtrl() {
    var b = $('#rkla-live-ctrl'); if (!b) return;
    var k = S.ctrl || '';
    b.hidden = !k;
    if (!k) return;
    var ttl = $('#rkla-live-ctrl-ttl');
    if (ttl) ttl.innerHTML = esc(ctrlName(k)) + '<i>두 번 톡 = 전체화면</i>';
  }
  function hideCtrlSoon() {
    if (ctrlT) { try { clearTimeout(ctrlT); } catch (e0) {} ctrlT = 0; }
    if (!S.ctrl) return;
    ctrlT = setTimeout(function () { ctrlT = 0; S.ctrl = ''; paintCtrl(); }, 8000);
  }
  /* 한 번 톡 — 그 칸의 조작 단추만 띄운다(같은 칸을 다시 톡하면 접힌다) */
  function showCtrl(k) {
    S.ctrl = (!k || S.ctrl === k) ? '' : k;
    paintCtrl();
    hideCtrlSoon();
  }
  /* 두 번 톡 · [전체화면] 단추 — 그 칸을 가득 채우고 모니터를 화면 전체로 */
  function zoomPane(k) {
    if (!k) return false;
    S.ctrl = ''; S.tapPane = null;
    if (S.order.indexOf(k) >= 0) S.full = k;
    S.zoom = true;
    paintPanes();
    paint();
    return true;
  }

  /* ── 3-b. 소리 — 오른쪽 세로 볼륨 바(0~100%) · 위 소리 단추와 양방향 ────────
     · 실제로 소리를 내는 것: 모니터 안 <video>(홍보·광고·숏폼) + 유튜브/iframe(YouTube IFrame 명령)
     · 값은 localStorage(rk-tv-vol-v621)에 남고, 게이트 TV·TV 판(rkTVRemote)과 같은 값이다
     · 0% = 음소거, 소리 단추로 음소거를 풀면 0 이 되기 전 값(없으면 80%)으로 복구 */
  function clampVol(v) { v = Math.round(Number(v) || 0); return v < 0 ? 0 : (v > 100 ? 100 : v); }
  function remoteState() {
    try { return (window.rkTVRemote && window.rkTVRemote.state) ? window.rkTVRemote.state() : null; } catch (e) { return null; }
  }
  function readVol() {
    var st = remoteState();
    var v = null;
    if (st && isFinite(st.vol)) v = clampVol(st.vol);
    if (v == null) {
      try { var s = localStorage.getItem(VOL_KEY); if (s != null && s !== '' && isFinite(+s)) v = clampVol(+s); } catch (e) {}
    }
    S.vol = (v == null) ? 80 : v;
    var pv = 0;
    try { pv = parseInt(localStorage.getItem(VOL_PREV_KEY) || '', 10); } catch (e2) {}
    S.prevVol = (isFinite(pv) && pv > 0) ? clampVol(pv) : (S.vol > 0 ? S.vol : 80);
    var m = null;
    try { m = localStorage.getItem(MUTE_KEY); } catch (e3) {}
    S.mute = (m == null) ? true : (m === '1');      /* 처음에는 조용히(자동재생 규칙) */
    S.mute = S.mute || S.vol <= 0;
  }
  function mutedNow() { return !!(S.mute || S.vol <= 0); }
  function persistSound() {
    try { localStorage.setItem(VOL_KEY, String(S.vol)); } catch (e) {}
    try { localStorage.setItem(VOL_PREV_KEY, String(S.prevVol)); } catch (e2) {}
    try { localStorage.setItem(MUTE_KEY, S.mute ? '1' : '0'); } catch (e3) {}
  }
  /* 모니터 안의 실제 소리(영상·유튜브)에 지금 값을 건다 */
  function applySound() {
    var vol = Math.max(0, Math.min(1, S.vol / 100));
    var mt = mutedNow();
    ['rkla-live-v', 'rkla-live-sv'].forEach(function (id) {
      var el = $(id); if (!el) return;
      try { el.volume = vol; el.muted = mt; } catch (e) {}
    });
    var f = $('#rkla-live-ytl');
    if (f && f.contentWindow) {
      try {
        f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [S.vol] }), '*');
        f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: mt ? 'mute' : 'unMute', args: [] }), '*');
      } catch (e2) {}
    }
  }
  /* 게이트 TV·TV 판(rkTVRemote)과 값을 맞준다 — 그쪽 영상·유튜브도 같은 음량으로 */
  function remoteVol(quiet) {
    var R = window.rkTVRemote;
    if (!R) return;
    try {
      if (R.setVol) R.setVol(S.vol, !mutedNow());
      else if (R.state && R.state() && R.state().vol !== S.vol) R.setVol && R.setVol(S.vol, !mutedNow());
    } catch (e) {}
  }
  function paintVol() {
    var b = $('#rkla-live-vol'); if (!b) return;
    var v = clampVol(S.vol);
    b.setAttribute('aria-valuenow', String(v));
    b.setAttribute('aria-valuetext', mutedNow() ? (v > 0 ? v + '% 음소거' : '음소거 0%') : v + '%');
    b.classList.toggle('is-mute', mutedNow());
    var f = $('#rkla-live-vol-fill'); if (f) f.style.height = v + '%';
    var k = $('#rkla-live-vol-knob'); if (k) k.style.bottom = v + '%';
    var n = $('#rkla-live-vol-num'); if (n) n.innerHTML = String(v) + '<i>%</i>';
  }
  function setVol(v, opt) {
    opt = opt || {};
    v = clampVol(v);
    if (v > 0) S.mute = false;                          /* 0 위로 올리면 소리 복구 */
    else S.mute = true;                                 /* 0% = 음소거 */
    S.vol = v;
    if (v > 0 && !opt.dragging) S.prevVol = v;           /* 마지막으로 소리 나던 값(끌고 있는 동안은 시작 값 유지) */
    persistSound();
    applySound();
    paintVol();
    if (opt.remote !== false) remoteVol();
  }
  function setMute(on) {
    if (on) {
      if (S.vol > 0) S.prevVol = S.vol;
      S.mute = true;
    } else {
      S.mute = false;
      if (!(S.vol > 0)) S.vol = (S.prevVol > 0) ? S.prevVol : 80;   /* 이전 볼륨 또는 80% 로 복구 */
    }
    persistSound();
    applySound();
    paintVol();
    remoteVol();
  }
  /* 세로 볼륨 바 — 위아래 드래그 · 원하는 높이 톡 · 키보드(↑↓/PgUp/PgDn/Home/End) */
  function wireVol() {
    var b = $('#rkla-live-vol'); if (!b) return;
    var drag = 0, hideT = 0;
    function fromY(y) {
      var rail = $('#rkla-live-vol-rail'); if (!rail) return S.vol;
      var r = rail.getBoundingClientRect();
      if (r.height <= 0) return S.vol;
      var v = Math.round(Math.max(0, Math.min(1, 1 - (y - r.top) / r.height)) * 100);
      if (v <= 2) v = 0;            /* 바닥·아래로 조금 넘어가면 바로 0%(음소거) */
      if (v >= 98) v = 100;         /* 꼭대기·위로 조금 넘어가면 바로 100% */
      return v;
    }
    function showNum() {
      b.classList.add('is-touch');
      if (hideT) { clearTimeout(hideT); hideT = 0; }
      hideT = setTimeout(function () { hideT = 0; b.classList.remove('is-touch'); }, 1100);
    }
    b.addEventListener('pointerdown', function (ev) {
      if (ev.button != null && ev.button !== 0) return;
      ev.preventDefault(); ev.stopPropagation();
      drag = 1;
      if (S.vol > 0) S.prevVol = S.vol;   /* 끌기 시작한 때의 소리 값을 기억(0 이 되면 이 값으로 복구) */
      persistSound();
      try { b.setPointerCapture(ev.pointerId); } catch (e0) {}
      showNum();
      setVol(fromY(ev.clientY), { remote: false, dragging: true });
    });
    b.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      ev.preventDefault(); ev.stopPropagation();
      showNum();
      setVol(fromY(ev.clientY), { remote: false, dragging: true });
    });
    function up(ev) {
      if (!drag) return;
      drag = 0;
      try { b.releasePointerCapture(ev.pointerId); } catch (e1) {}
      if (S.vol > 0) { S.prevVol = S.vol; persistSound(); }
      remoteVol();                       /* 손을 뗄 때 앱 전체 TV 음량과 한 번 맞춘다 */
      showNum();
    }
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', function (ev) { if (drag) up(ev); });
    b.addEventListener('keydown', function (ev) {
      var d = 0;
      if (ev.key === 'ArrowUp') d = 5;
      else if (ev.key === 'ArrowDown') d = -5;
      else if (ev.key === 'PageUp') d = 20;
      else if (ev.key === 'PageDown') d = -20;
      else if (ev.key === 'Home') { ev.preventDefault(); showNum(); setVol(0); return; }
      else if (ev.key === 'End') { ev.preventDefault(); showNum(); setVol(100); return; }
      if (!d) return;
      ev.preventDefault();
      showNum();
      setVol(S.vol + d);
      if (S.vol > 0) { S.prevVol = S.vol; persistSound(); }
    });
    /* 바를 톡 치는 것이 모니터 칸 톡(가득 보기)으로 새지 않게 */
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); });
  }

  /* ── 회의 모드 — 앱 전체 무음(대문 표지판과 같은 상태) ─────────────────── */
  function meetState() { try { return localStorage.getItem('rk_meet_mute_v1') === '1'; } catch (e) { return false; } }
  function toggleMeet() {
    var on = !meetState();
    var ok = false;
    try { if (window.rkDrive688 && window.rkDrive688.meet) { window.rkDrive688.meet(on); ok = true; } } catch (e0) {}
    if (!ok) { try { if (typeof window.rkMeetToggle === 'function') { window.rkMeetToggle(on); ok = true; } } catch (e1) {} }
    if (!ok) { try { localStorage.setItem('rk_meet_mute_v1', on ? '1' : '0'); } catch (e2) {} }
    try { if (window.rkGateSoundPaint) window.rkGateSoundPaint(); } catch (e3) {}
    if (on) { S.mute = true; applySound(); paintVol(); }
    paint();
    toast(on ? '회의 모드 — 앱 전체를 조용히 했습니다' : '회의 모드 해제 — 소리를 켰습니다');
  }

  function paintChips() {
    each('#rkla-live-chips [data-rkl="pick"]', null, function (b) {
      var k = b.getAttribute('data-k');
      var on = false;
      if (k === 'tv') on = S.order.indexOf('tv') >= 0 && (S.ch === 'promo' || S.ch === 'ad' || !!LIVE[S.ch]);
      else if (k === 'now') on = S.order.indexOf('now') >= 0;
      else if (k === 'yt') on = S.order.indexOf('yt') >= 0;
      else if (k === 'promo' || k === 'ad') on = (S.ch === k);
      else on = (S.ch === k);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function paintCh() {
    var nm = CH_NAME[S.ch] || (LIVE[S.ch] && LIVE[S.ch].t) || 'LIVE TV';
    var el = $('#rkla-live-name'); if (el) el.textContent = nm;
    var rc = $('#rkla-live-rc-ch'); if (rc) rc.textContent = nm;
    var sub = $('#rkla-live-sub');
    if (sub) sub.textContent = (S.order.length > 1 ? '2분할 · ' : '') + nm;
  }

  /* ── 4. 채널 ─────────────────────────────────────────────────────────── */
  function ytUrl(vid, opt) {
    return YT_C + vid + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&mute=' + (mutedNow() ? 1 : 0)
      + '&origin=' + encodeURIComponent(location.origin) + (opt || '');
  }
  function setChannel(k) {
    S.ch = k;
    var v = $('#rkla-live-v'), fr = $('#rkla-live-frame');
    var badge = $('#rkla-live-badge');
    if (badge) badge.hidden = !LIVE[k];          /* 홍보·광고 영상에는 LIVE 배지를 달지 않는다 */
    if (!v || !fr) return;
    if (LIVE[k]) {
      var c = LIVE[k];
      v.pause(); v.hidden = true;
      fr.hidden = false;
      fr.innerHTML = '<iframe id="rkla-live-ytl" src="' + ytUrl(c.vid) + '" title="' + esc(c.t) + ' 생방송" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
      liveRefresh(k);
    } else {
      fr.hidden = true; fr.innerHTML = '';
      v.hidden = false;
      v.muted = mutedNow();
      try { v.volume = Math.max(0, Math.min(1, S.vol / 100)); } catch (e0) {}
      if (v.getAttribute('src') !== PROMO) v.setAttribute('src', PROMO);
      try { v.play().catch(function () {}); } catch (e) {}
    }
    applySound();
    paintCh();
  }
  /* 지금 살아 있는 생방송 ID 로 조용히 바꾼다(3분에 한 번만 시도) */
  function liveRefresh(k) {
    var c = LIVE[k]; if (!c) return;
    var at = S.liveTry[k] || 0;
    if (Date.now() - at < 180000) return;
    S.liveTry[k] = Date.now();
    try {
      fetch(WORKER + '/api/yt-search?q=' + encodeURIComponent(c.q) + '&n=8', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
          for (var i = 0; i < items.length; i++) {
            var it = items[i], id = it && (it.id || (it.videoId || ''));
            var ttl = String((it && (it.title || '')) || '');
            if (!id || !/^[\w-]{11}$/.test(id)) continue;
            if (!new RegExp(c.t.replace(/\s+/g, '\\s*'), 'i').test(ttl) && !/생방송|LIVE|24/i.test(ttl)) continue;
            if (id === c.vid) return;
            c.vid = id;
            try { localStorage.setItem('rk-tv611-live-' + k, id); } catch (e2) {}
            if (S.ch !== k) return;
            var fr = $('#rkla-live-frame');
            var ifr = fr && fr.querySelector('iframe');
            if (ifr) ifr.src = ytUrl(id);
            return;
          }
        })['catch'](function () {});
    } catch (e) {}
  }
  function openBoard(k) {
    try {
      if (window.rkTV611 && window.rkTV611.open) { window.rkTV611.open(k === 'tv' ? 'promo' : k); return true; }
    } catch (e) {}
    toast('TV 판을 여는 중입니다');
    return false;
  }
  function cycleCh(dir) {
    var keys = CHIPS.map(function (c) { return c.k; });
    var i = keys.indexOf(S.ch);
    if (i < 0) i = 0;
    var n = keys.length;
    for (var t = 0; t < n; t++) {
      i = (i + dir + n) % n;
      var k = keys[i];
      if (k === 'now' || k === 'tv') continue;
      if (k === 'movie' || k === 'radio') continue;
      pick(k); return;
    }
  }

  /* ── 5. 내 위치(지도) ─────────────────────────────────────────────────── */
  function mapUrl(lat, lng) {
    var d = 0.0042, d2 = 0.0032;
    return 'https://www.openstreetmap.org/export/embed.html?bbox='
      + (lng - d).toFixed(5) + ',' + (lat - d2).toFixed(5) + ',' + (lng + d).toFixed(5) + ',' + (lat + d2).toFixed(5)
      + '&layer=mapnik&marker=' + lat.toFixed(6) + ',' + lng.toFixed(6);
  }
  function mapMsg(m) { var e = $('#rkla-live-mapmsg'); if (!e) return; e.textContent = m || ''; e.hidden = !m; }
  function paintNow() {
    var a = $('#rkla-live-addr'), c = $('#rkla-live-coord');
    if (a) a.textContent = S.now.addr || (S.now.lat != null ? '현위치' : '현위치 확인 중…');
    if (c) c.textContent = S.now.lat == null ? '위도 —, 경도 —'
      : ('위도 ' + S.now.lat.toFixed(5) + ' · 경도 ' + S.now.lng.toFixed(5));
  }
  function drawMap(lat, lng) {
    var box = $('#rkla-live-map'); if (!box) return;
    var old = box.querySelector('iframe');
    if (old && old.getAttribute('data-ll') === lat.toFixed(4) + ',' + lng.toFixed(4)) return;
    var fr = document.createElement('iframe');
    fr.setAttribute('data-ll', lat.toFixed(4) + ',' + lng.toFixed(4));
    fr.src = mapUrl(lat, lng);
    fr.title = '내 위치 지도';
    fr.loading = 'lazy';
    fr.setAttribute('allowfullscreen', '');
    if (old) old.parentNode.replaceChild(fr, old); else box.insertBefore(fr, box.firstChild);
  }
  function geoTry(n) {
    n = n || 0;
    if (!navigator.geolocation) { mapMsg('이 기기에서는 위치를 쓸 수 없습니다'); return; }
    mapMsg('현위치를 잡고 있습니다…');
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        var c = pos && pos.coords; if (!c) return;
        var la = Number(c.latitude), ln = Number(c.longitude);
        if (!isFinite(la) || !isFinite(ln)) return;
        S.now.lat = la; S.now.lng = ln; S.now.at = Date.now();
        mapMsg('');
        paintNow(); drawMap(la, ln); addrLookup(la, ln);
      }, function (err) {
        if (n < 1) { setTimeout(function () { geoTry(n + 1); }, 700); return; }
        mapMsg(err && err.code === 1 ? '위치 권한이 꺼져 있습니다 — 주소창 자물쇠에서 위치를 허용해 주세요' : '위치를 잡지 못했습니다 — [새로고침]을 한 번 눌러 주세요');
        var a = $('#rkla-live-addr'); if (a && !S.now.addr) a.textContent = '현위치를 잡지 못했습니다';
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 20000 });
    } catch (e) { mapMsg('위치를 쓸 수 없습니다'); }
  }
  function addrLookup(la, ln) {
    try {
      fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=19&accept-language=ko&lat=' + la + '&lon=' + ln)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var ad = (j && j.address) || {};
          var parts = [ad.province || ad.state || '', ad.city || ad.municipality || '', ad.city_district || ad.borough || ad.county || ad.town || '', ad.suburb || ad.quarter || ad.neighbourhood || ad.village || ad.hamlet || ''].filter(Boolean);
          var nm = parts.join(' ').trim();
          if (!nm && j && j.display_name) nm = String(j.display_name).split(',').slice(0, 3).reverse().join(' ').trim();
          if (nm) S.now.addr = nm;
          paintNow();
        })['catch'](function () {});
    } catch (e) {}
  }
  function refreshNow(force) {
    var st = S.now;
    if (!force && st.lat != null && Date.now() - st.at < 60000) { paintNow(); drawMap(st.lat, st.lng); return; }
    geoTry(0);
  }

  /* ── 6. 클릭 ─────────────────────────────────────────────────────────── */
  function onRootClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var el = t.closest('[data-rkl]');
    if (!el) {
      /* v775(사장님 지시) — 칸 본문 톡의 깊이를 나눈다.
         ① 한 번 톡 = 그 칸의 조작 단추 보이기 — 실수로 스크롤하다 갑자기 커지던 것 방지
         ② 두 번 톡(0.42초 안에 같은 칸) = 그 화면 가득 + 모니터 전체화면까지 바로 */
      var pane = t.closest('.rkla-live-pane');
      if (pane && !t.closest('button, a, iframe, .rkla-live-pinfo, .rkla-live-ctrl')) {
        ev.preventDefault();
        var pk = pane.getAttribute('data-pane');
        var nowT = Date.now();
        var lastT = S.tapPane;
        if (lastT && lastT.k === pk && nowT - lastT.t < 420) { S.tapPane = null; zoomPane(pk); return; }
        S.tapPane = { k: pk, t: nowT };
        showCtrl(pk);
        return;
      }
      return;
    }
    ev.preventDefault();
    ev.stopPropagation();
    var a = el.getAttribute('data-rkl');
    if (a === 'pick') { pick(el.getAttribute('data-k')); return; }
    if (a === 'fill') { S.full = el.getAttribute('data-pane-k') || ''; S.ctrl = ''; paintPanes(); paintCtrl(); return; }
    if (a === 'unfill') { S.full = ''; S.ctrl = ''; paintPanes(); paintCtrl(); return; }
    if (a === 'ctrl-fill') { var cf = S.ctrl || ''; S.ctrl = ''; if (cf) S.full = cf; paintPanes(); paint(); return; }
    if (a === 'ctrl-full') { zoomPane(S.ctrl || ''); return; }
    if (a === 'ctrl-close') { S.ctrl = ''; if (ctrlT) { try { clearTimeout(ctrlT); } catch (eC) {} ctrlT = 0; } paintCtrl(); return; }
    if (a === 'snd') {
      var turnOn = mutedNow();          /* 지금 조용하면 켜기, 소리가 나면 끄기 */
      setMute(!turnOn);
      toast(turnOn ? ('소리를 켰습니다 — 음량 ' + S.vol + '%') : '소리를 껐습니다 — 음소거');
      return;
    }
    if (a === 'zoom') { S.zoom = !S.zoom; paint(); return; }
    if (a === 'rc') { S.rc = !S.rc; paint(); return; }
    if (a === 'prev') { cycleCh(-1); return; }
    if (a === 'next') { cycleCh(1); return; }
    if (a === 'play') {
      var vv = $('#rkla-live-v');
      if (LIVE[S.ch]) { setChannel(S.ch); return; }
      if (vv) {
        if (vv.paused) { vv.play().catch(function () {}); } else { vv.pause(); }
        var pi = $('#rkla-live-play-ic'); if (pi) pi.innerHTML = vv.paused ? SVG.play : SVG.pause;
      }
      return;
    }
    if (a === 'board') { openBoard(S.ch); return; }
    if (a === 'now-refresh') { refreshNow(true); return; }
    if (a === 'meet') { toggleMeet(); return; }
    if (a === 'short-next') { playShort(S.shortsIx + 1); return; }
    if (a === 'app-run') {
      var id = el.getAttribute('data-id');
      if (id && window.rklaRunApp) { try { window.rklaRunApp(id); } catch (e) {} }
      return;
    }
  }

  /* ── 7. 붙이기 / 떼기 ─────────────────────────────────────────────────── */
  function mount(host) {
    if (!host) return;
    var fan = 0;
    try { fan = host.classList.contains('rkla-live--fan') ? 1 : 0; } catch (eF) {}
    if (S.mounted && S.host === host) { S.fan = fan; paint(); return; }
    S.host = host;
    S.fan = fan;
    host.innerHTML = shellHtml(!!fan);
    S.mounted = 1;
    host.addEventListener('click', onRootClick);
    readVol();
    readH();
    applyH(S.expanded ? Math.min(maxH(), S.h) : defH(), true);
    wireGrip();
    wireVol();
    paint();
    applySound();
    paintVol();
    if (S.order.indexOf('now') >= 0) refreshNow(false);
    if (S.ch && S.ch !== 'promo') setChannel(S.ch);
  }
  function unmount() {
    var host = S.host;
    if (host) { try { host.removeEventListener('click', onRootClick); } catch (e) {} }
    var v = $('#rkla-live-v'); if (v) { try { v.pause(); } catch (e1) {} }
    var fr = $('#rkla-live-frame'); if (fr) fr.innerHTML = '';
    var yf = $('#rkla-live-yf'); if (yf) { try { yf.src = 'about:blank'; } catch (e2) {} }
    S.host = null; S.mounted = 0; S.zoom = false; S.drag = null; S.ctrl = ''; S.tapPane = null;
  }
  function api(method) {
    if (!S.mounted) return false;
    if (!method) return false;
    if (method === 'big') { setH(maxH(), true); return true; }
    if (method === 'home') { snapHome(); return true; }
    pick(String(method));                     /* tv · now · yt · shorts · 채널 · 그 밖의 앱 카드 */
    return true;
  }
  /* v775 — 바깥(폴더 안 아이콘 길게 누르기·두 번 톡)에서 「그 화면으로 바로 전체화면」 */
  function solo(k) {
    if (!k) return false;
    if (!S.mounted) return false;
    pick(String(k));
    return zoomPane(String(k));
  }

  window.rklaLive = {
    mount: mount, unmount: unmount, pick: api, go: goText, solo: solo, zoom: zoomPane,
    state: function () {
      return { order: S.order.slice(), ch: S.ch, full: S.full, mute: S.mute, vol: S.vol, muted: mutedNow(),
        zoom: !!S.zoom, ctrl: S.ctrl || '',
        h: S.h, expanded: S.expanded, mounted: !!S.mounted, now: { lat: S.now.lat, lng: S.now.lng, addr: S.now.addr }, side: sideSlots().slice() };
    },
    sideSlot: setSideSlot, shortsNext: function () { playShort(S.shortsIx + 1); },
    handoff: handoff, meet: toggleMeet,
    /* v786(사장님 제보 21:21 "세로 2분할 상태에서 위치교환 안됨?") —
       두 칸(좌우·상하)의 자리를 서로 바꾼다. 꿉 눌러 끌어다 놓기(위치 교환)가 부르는 자리.
       order 만 바꾸고 paint() 로 바로 반영한다. 새로 열어도 그대로 남도록 rk-ux786 이 기억한다. */
    swap: function (a, b) {
      var o = S.order.slice();
      var i = o.indexOf(String(a)), j = o.indexOf(String(b));
      if (i < 0 || j < 0 || i === j) return false;
      var t = o[i]; o[i] = o[j]; o[j] = t;
      S.order = o; S.full = '';
      if (S.mounted) { paint(); }
      return true;
    },
    setOrder: function (arr) {
      if (!arr || !arr.length) return false;
      S.order = arr.map(String).slice(0, 2); S.full = '';
      if (S.mounted) { paint(); }
      return true;
    },
    /* v786 — 바둑판·두 손가락 핀치가 모니터 세로 크기를 직접 정할 수 있게 내준다
       (고무줄 손잡이와 «같은» 값(S.h)을 쓴다 — 다음 틱에 되돌아가지 않는다) */
    height: function (px, save) {
      var n = Math.round(Number(px));
      if (!isFinite(n)) return S.h;
      setH(n, save !== false);
      return S.h;
    },
    reset: function () {
      S.order = ['tv']; S.ch = 'promo'; S.full = ''; S.mute = true; S.rc = false; S.zoom = false;
      S.ctrl = ''; S.tapPane = null;
      S.h = defH(); S.expanded = false; S.auto = S.fan ? 1 : 0;
      ls(hkey(), String(defH()));
      if (S.fan) { try { localStorage.removeItem(H_KEY_FAN); } catch (eR) {} }
      if (S.mounted) { paint(); applyH(defH(), true); setChannel('promo'); }
    }
  };

  /* ── 8. 말로 부르기 — "네이버"·"내 위치"·"유튜브"·"CCTV" … ───────────── */
  var GO_MAP = [
    [/^(내|현)(위치|자리)|위치\s*(보여|열어|알려)|지금\s*어디|현위치|지도\s*(보여|열어)/, 'now'],
    [/유튜브|유투브|youtube/, 'yt'],
    [/숏폼|쇼츠|shorts/, 'shorts'],
    [/메인\s*(티비|tv)|라이브\s*(티비|tv)|^(티비|tv)$|홍보\s*영상/, 'tv'],
    [/ytn/, 'ytn'],
    [/연합\s*뉴스/, 'yonhap'],
    [/kbs|케이비에스/, 'kbs'],
    [/라디오|음악\s*방송/, 'radio'],
    [/영화/, 'movie'],
    [/광고/, 'ad']
  ];
  function goText(text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) return false;
    var t = raw.toLowerCase().replace(/\s+/g, '').replace(/[.!?~]/g, '');
    if (!S.mounted) return false;
    var i;
    /* 화면을 여러 개 한꿈에 띄우는 복잡한 요청 → 메인의 4채널 멀티(20)로 안내 */
    if (/4채널|4분할|사채널|멀티비전|다중분할|여러화면|화면여러|많이띄|4개띄/.test(t)) { handoff(); return true; }
    for (i = 0; i < GO_MAP.length; i++) {
      if (GO_MAP[i][0].test(t)) { pick(GO_MAP[i][1]); return true; }
    }
    /* 앱 이름 — 아래 바탕·63개 앱에서 찾아 모니터 칸으로 */
    try {
      if (window.rklaFindApp) {
        var id = window.rklaFindApp(raw);
        if (id) { pick(id); return true; }
      }
    } catch (e) {}
    return false;
  }

  /* 다른 화면(레키 TV 오른쪽 4버튼·끌어다 놓기)에서도 같은 모니터를 쓴다 */
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var b = t.closest('[data-live-pick]');
    if (b) {
      ev.preventDefault(); ev.stopPropagation();
      if (!S.mounted) return;
      var k = b.getAttribute('data-live-pick');
      if (k) pick(k);
      return;
    }
    var g = t.closest('[data-live-go]');
    if (g) { ev.preventDefault(); ev.stopPropagation(); goText(g.getAttribute('data-live-go')); }
  }, true);

  /* 「내 위치」를 말로/다른 화면에서 불러도 모니터 안 2분할로 — 바탕이 떠 있을 때만 가로챈다 */
  function wrapNowOpen() {
    var prev = window.rkNowOpen;
    if (typeof prev !== 'function' || prev.__rklaWrap) return;
    var nf = function () {
      try {
        if (S.mounted && window.rklaLive && $('#rkla-live')) { pick('now'); return true; }
      } catch (e) {}
      return prev.apply(this, arguments);
    };
    nf.__rklaWrap = 1;
    try { window.rkNowOpen = nf; } catch (e) {}
  }
  try { document.addEventListener('DOMContentLoaded', wrapNowOpen); } catch (e) {}
  setTimeout(wrapNowOpen, 1200);
  setTimeout(wrapNowOpen, 4000);

  /* ── 9. 손으로 끌어다 놓기 — 아이콘을 길게 들어 모니터 위에 놓으면 그 화면으로 ─── */
  var DR = null;
  function hitOf(x, y) {
    var live = $('#rkla-live');
    if (live) {
      var b = live.getBoundingClientRect();
      if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom) return { k: 'monitor' };
    }
    var sl = document.elementFromPoint(x, y);
    var slot = sl && sl.closest ? sl.closest('[data-live-slot]') : null;
    if (slot) return { k: 'slot', ix: parseInt(slot.getAttribute('data-live-slot'), 10) };
    return null;
  }
  function ghostMake(label) {
    var g = document.createElement('div');
    g.className = 'rkla-live-ghost';
    g.textContent = label || '이동';
    document.body.appendChild(g);
    return g;
  }
  document.addEventListener('pointerdown', function (ev) {
    if (!S.mounted) return;
    if (ev.button != null && ev.button !== 0) return;
    var t = ev.target; if (!t || !t.closest) return;
    if (t.closest('#rkla-live') || t.closest('[data-live-slot]')) return;
    /* v772b — 앱 전체 서랍(rkla-dc-main 은 data-drrun)에서도 길게 들어 끌 수 있게 */
    var src = t.closest('[data-run]') || t.closest('[data-drrun]');
    if (!src) return;
    var id = src.getAttribute('data-run') || src.getAttribute('data-drrun');
    if (!id) return;
    DR = { id: id, x: ev.clientX, y: ev.clientY, moved: 0, armed: 0, ghost: null, t0: Date.now(), el: src };
    clearTimeout(DR.tm);
    DR.tm = setTimeout(function () {
      if (!DR) return;
      DR.armed = 1;                       /* 길게 눌러 들었다 — 손을 움직이면 끌기 시작 */
      try { DR.el.classList.add('rkla-live-lift'); } catch (e) {}
      /* 바탕의 «길게 눌러 편집» 타이머(450ms)가 같이 걸리지 않게 먼저 접어 둔다 */
      try { var hm = document.getElementById('rkla'); if (hm) hm.dispatchEvent(new Event('scroll')); } catch (e2) {}
    }, 340);
  }, true);
  document.addEventListener('pointermove', function (ev) {
    if (!DR) return;
    var dx = ev.clientX - DR.x, dy = ev.clientY - DR.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > DR.moved) DR.moved = d;
    if (!DR.armed) return;
    if (DR.moved < 10) return;
    if (!DR.ghost) {
      DR.ghost = ghostMake((appMeta(DR.id) || {}).label || (appMeta(DR.id) || {}).name || DR.id);
      try { document.documentElement.classList.add('rkla-live-dragging'); } catch (e0) {}
    }
    DR.ghost.style.left = (ev.clientX - 34) + 'px';
    DR.ghost.style.top = (ev.clientY - 30) + 'px';
    DR.hit = hitOf(ev.clientX, ev.clientY);
    DR.ghost.classList.toggle('on', !!DR.hit);
  }, true);
  function drEnd(ev) {
    if (!DR) return;
    var d = DR; DR = null;
    clearTimeout(d.tm);
    try { d.el.classList.remove('rkla-live-lift'); } catch (e0) {}
    try { document.documentElement.classList.remove('rkla-live-dragging'); } catch (e1) {}
    if (d.ghost) { try { d.ghost.parentNode.removeChild(d.ghost); } catch (e2) {} }
    if (!d.armed || d.moved < 10 || !d.hit) return;
    ev.preventDefault(); ev.stopPropagation();
    try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e3) {}
    S.tapAt = Date.now() + 600;                 /* 뒤따르는 톡을 삼킨다 */
    if (d.hit.k === 'slot') {
      setSideSlot(d.hit.ix, d.id);
      toast('오른쪽 ' + (d.hit.ix + 1) + '번 자리를 ' + ((appMeta(d.id) || {}).label || d.id) + '(으)로 바꿨습니다');
      return;
    }
    /* 서랍에서 끌어 왔으면 서랍을 닫아 모니터에 들어간 것을 바로 보이게 한다(v772b) */
    try { if (window.rkAppsIsOpen && window.rkAppsIsOpen() && window.rkAppsClose) window.rkAppsClose(); } catch (eDc) {}
    pick(d.id);
    var nm = (appMeta(d.id) || {});
    toast((nm.name || d.id) + ' — 위 모니터로 옮겼습니다');
  }
  document.addEventListener('pointerup', drEnd, true);
  document.addEventListener('pointercancel', function (ev) {
    if (!DR) return;
    var d = DR; DR = null; clearTimeout(d.tm);
    try { d.el.classList.remove('rkla-live-lift'); } catch (e0) {}
    try { document.documentElement.classList.remove('rkla-live-dragging'); } catch (e1) {}
    if (d.ghost) { try { d.ghost.parentNode.removeChild(d.ghost); } catch (e2) {} }
  }, true);
  /* 끌어 놓은 직후의 톡은 삼킨다 — 앱 창이 또 열리지 않게 */
  document.addEventListener('click', function (ev) {
    if (S.tapAt && Date.now() < S.tapAt) {
      S.tapAt = 0;
      ev.preventDefault(); ev.stopPropagation();
      try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e) {}
    }
  }, true);

  /* 끌어 올린 동안에는 화면이 같이 스크롤되지 않게 */
  document.addEventListener('touchmove', function (ev) {
    if (DR && DR.armed && DR.moved >= 10 && ev.cancelable) { try { ev.preventDefault(); } catch (e) {} }
  }, { passive: false });

  /* ── 11. 화면이 많아질 때 — 메인의 「4채널 멀티 × 20」으로 넘긴다 ───────── */
  function handoff() {
    try {
      if (window.rklaSetStyle) { window.rklaSetStyle('multi'); }
      else if (window.rkGateLayoutSet) { window.rkGateLayoutSet('grid'); }
    } catch (e) {}
    toast('화면을 여러 개 띄울 때는 「멀티 모니터 · 4채널 멀티 × 20」에서 한눈에 보세요');
    return true;
  }

  /* ── 10. 말로 알아듣기 — 레키 음성·채팅의 명령을 위 모니터로 ───────────── */
  function wrapVoice() {
    function wrap(name, test) {
      var f = window[name];
      if (typeof f !== 'function' || f.__rklaGo) return;
      var nf = function () {
        try {
          if (S.mounted) {
            var a = arguments[0];
            var txt = test ? test.apply(null, arguments) : a;
            if (txt && goText(txt)) return true;
          }
        } catch (e) {}
        return f.apply(this, arguments);
      };
      nf.__rklaGo = 1;
      try { window[name] = nf; } catch (e) {}
    }
    wrap('respond');                      /* 레키에게 말한 것·채팅으로 보낸 것 */
    wrap('rkAiAsk');
    wrap('rkCmdRun', function (k) {
      if (typeof k !== 'string') return '';
      if (k === 'radio' || k === 'radio:on') return '라디오';
      if (k === 'ads') return '광고';
      return '';
    });
  }
  setTimeout(wrapVoice, 1500);
  setTimeout(wrapVoice, 5000);

  var _rkLastVW = window.innerWidth, _rkLastVH = window.innerHeight;
  window.addEventListener('resize', function () {
    if (!S.mounted) return;
    /* v786(사장님 지시 «손으로 늘릴수록 바둑판») — 지도 타일·분할이 자기 판을 다시 잡으려고
       내는 resize(화면 크기는 그대로)에는 모니터 높이를 건드리지 않는다.
       그 전에는 «확장» 상태에서 그런 resize 때마다 맨 끝(maxH)으로 튀어 올랐다. */
    var sameViewport = (window.innerWidth === _rkLastVW && window.innerHeight === _rkLastVH);
    _rkLastVW = window.innerWidth; _rkLastVH = window.innerHeight;
    if (sameViewport) return;
    if (S.fan && S.auto) {                 /* 폭에 맞춘 16:9 — CSS 가 따라간다(손잡이 값만 새로 읽는다) */
      var g = $('#rkla-live-grip');
      if (g) g.setAttribute('aria-valuenow', String(Math.round((($('#rkla-live-stage') || {}).clientHeight) || S.h)));
      return;
    }
    if (S.expanded) applyH(maxH(), true);
  });
})();
