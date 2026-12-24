/* ══════════════════════════════════════════════════════════════════════════
   v792 — 사장님 확정 지시 (2026-12-18 10:0x~10:3x)
     ① 모니터 안 얇은 전용 머리줄(34px) — 1행 카드를 1픽셀도 가리지 않는다
     ② 8칸 전부 «살아 움직이는 실시간 미니 모니터» · 기본 무음 · 톡 한 칸만 소리 ON
        · 유튜브/네이버 = 완전 투명 검색 입력칸 + [검색] · 네이버 = 실시간 피드
        · 숏폼 = 15초 자동 순환 · CCTV = 가까운 CCTV 실시간 · 라디오 = 이퀄라이저
        · 돌발 = 실제 ITS 돌발 순환 · 표준요금/홍보 = 홍보영상
     ③ 탭별 전용 카드 세트(포트폴리오 카드 · 빠른 실행 줄) — 탭 사이 중복 없음
     ④ 포트폴리오 카드 — 첫 칸 `레키와 함께` 왼쪽 고정 · 미는 동안 테두리 빛 흐름 +
        이동 방향 기울기 · 멈추면 쫀득 복귀
     ⑤ CCTV — 도로공사 상황실처럼 끊김 없이: 직전 화면 유지 + 만료 전 선갱신 + 무음 재연결
   이모지 금지 — 그림문자는 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.RK792 && global.RK792.v === '792') return;

  var V = '792';
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var YT_FALLBACK = 'r5KUm5dGaho';
  var SHORTS = [
    { src: 'assets/mini-tv-crane.mp4', t: '크레인 출동' },
    { src: 'assets/mini-tv-road.mp4', t: '긴급출동 현장' },
    { src: 'assets/mini-tv-night-brake.mp4', t: '야간 제동' },
    { src: 'assets/mini-tv-fee.mp4', t: '요금 안내' },
    { src: 'assets/mini-tv-scan.mp4', t: '차량 판독' },
    { src: 'assets/mini-tv-fleet.mp4', t: '물류 관제' }
  ];
  var RADIO = [
    { t: 'Only Hits', s: '24시간 K-POP', u: 'https://kpop.onlyhit.us/play' },
    { t: 'Radio Paradise', s: '잔잔한 팝송 · 올드팝', u: 'https://stream.radioparadise.com/mellow-128' },
    { t: 'NPO Radio 5', s: '7080 명곡', u: 'https://icecast.omroep.nl/radio5-bb-mp3' },
    { t: '국방FM 100.1', s: '트로트 · 추억의 가요', u: 'https://mediaworks.dema.mil.kr/live_edge/audio.sdp/playlist.m3u8' }
  ];

  /* ── 0. 도우미 ───────────────────────────────────────────────────────── */
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function toast(m) { try { if (typeof global.setToast === 'function') global.setToast(m); } catch (e) {} }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function ico(id, w) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:' + (w || 12) + 'px;height:' + (w || 12) + 'px"><use href="#' + id + '"/></svg>'; }
  function vol() { var v = parseInt(ls('rk-tv-vol-v621') || '', 10); return isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : 0.8; }
  function room() { try { return (global.rkLauncher753 && rkLauncher753.state().style) || 'folders'; } catch (e) { return 'folders'; } }
  function liveState() { try { return global.rklaLive && global.rklaLive.state ? global.rklaLive.state() : null; } catch (e) { return null; } }
  function pos() {
    var s = liveState();
    if (s && s.now && s.now.lat && s.now.lng) return { lat: s.now.lat, lng: s.now.lng };
    var la = parseFloat(ls('rk-loc-lat') || ''), ln = parseFloat(ls('rk-loc-lng') || '');
    if (isFinite(la) && isFinite(ln) && la && ln && !(Math.abs(la - 37.3345) < 0.0004 && Math.abs(ln - 126.8636) < 0.0004)) return { lat: la, lng: ln };
    try { if (window.__rk829 && window.__rk829.pos) return { lat: window.__rk829.pos.lat, lng: window.__rk829.pos.lng }; } catch (eP829) {}
    return null;   /* v829 — 확인된 현위치가 없으면 부곡동 고정 좌표(37.3345,126.8636)를 쓰지 않는다 */
  }

  /* ── 1. 머리줄 — 지금 소리 켜진 칸 표시 + 전체 음소거 토글 ─────────────── */
  function hdEnsure() {
    var hd = $('#rkla-live .rkla-live-hd');
    if (!hd) return null;
    var chip = document.getElementById('rk792-snd');
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button';
      chip.id = 'rk792-snd';
      chip.setAttribute('aria-label', '지금 소리 켜진 칸 — 누르면 전체 음소거 / 해제');
      chip.innerHTML = '<span class="ic">' + ico('i-volume-2', 11) + '</span><b>무음</b>';
      chip.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var b = $('#rkla-live .rkla-live-tool[data-rkl="snd"]');
        if (b) { try { b.click(); } catch (e) {} }
        setTimeout(syncAppMute, 40);
      }, true);
      var tools = hd.querySelector('.rkla-live-tools');
      if (tools && tools.parentNode === hd) hd.insertBefore(chip, tools); else hd.appendChild(chip);
    }
    return chip;
  }
  function paintChip() {
    var chip = document.getElementById('rk792-snd');
    if (!chip) return;
    var b = chip.querySelector('b');
    var muted = appMuted() || !AU.on;
    var nm = AU.k ? (TITLE[AU.k] || AU.k) : '';
    var tx = muted ? '무음' : (nm ? '소리 · ' + nm : '소리 켜짐');
    if (b && b.textContent !== tx) b.textContent = tx;
    chip.classList.toggle('on', !muted && !!AU.k);
    var ic = chip.querySelector('.ic');
    if (ic) {
      var want = muted ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:11px;height:11px"><use href="#i-mute"/></svg>'
                       : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:11px;height:11px"><use href="#i-sound"/></svg>';
      if (ic.innerHTML !== want) ic.innerHTML = want;
    }
  }

  /* ── 2. 소리 포커스 — 한 칸만 소리 ON ──────────────────────────────── */
  var AU = { k: '', on: true };
  function appMuted() {
    var s = liveState();
    if (!s) return false;
    if (s.mute) return true;
    try { if (document.getElementById('rkla') && document.getElementById('rkla').classList.contains('is-meet')) return true; } catch (e) {}
    return false;
  }
  function syncAppMute() {
    var s = liveState();
    AU.on = !(s && s.mute);
    applyAudio();
  }
  function cellsNow() { return qa('#rkux-grid .rkux-cell'); }
  function mediaIn(cell) { try { return cell.querySelector('video, audio'); } catch (e) { return null; } }
  function ytFrame(cell) { try { return cell.querySelector('iframe.rk792-yt'); } catch (e) { return null; } }
  function ytCmd(frame, func) {
    if (!frame) return;
    try { frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: [] }), '*'); } catch (e) {}
  }
  function applyAudio() {
    var muted = appMuted() || !AU.on;
    var cells = cellsNow();
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], k = c.getAttribute('data-uxk');
      var want = !muted && AU.k === k;
      c.classList.toggle('rk792-snd-on', want);
      var m = mediaIn(c);
      if (m) {
        try {
          if (want) {
            m.muted = false; m.volume = vol();
            if (m.paused) { var pr = m.play(); if (pr && pr.catch) pr.catch(function () {}); }
          } else {
            m.muted = true;
            /* 무음 칸도 «살아 움직여야» 한다 — 화면에 걸쳐 있는데 멈춰 있으면 조용히 다시 튼다 */
            if (m.paused && (m.readyState >= 2 || m.networkState === 2) && !m.__rk792user && stageVisible()) {
              var pr2 = m.play(); if (pr2 && pr2.catch) pr2.catch(function () {});
            }
          }
        } catch (e) {}
      }
      var f = ytFrame(c);
      if (f) ytCmd(f, want ? 'unMute' : 'mute');
      var hint = c.querySelector('.rk792-hint');
      if (hint) hint.textContent = want ? '소리 켜짐 · 한 번 더 톡 = 크게' : (c.getAttribute('data-rk792-hint') || '톡 = 소리');
    }
    paintChip();
  }
  function setFocus(k, viaTap) {
    AU.k = k || '';
    AU.on = true;
    /* 칸을 톡 하면 앱 모니터 음소거도 함께 풀린다(그 칸만 소리) */
    if (k && appMuted()) {
      var b = document.querySelector('#rkla-live .rkla-live-tool[data-rkl="snd"]');
      if (b) { try { b.click(); } catch (e) {} }
    }
    applyAudio();
    setTimeout(applyAudio, 60);
    if (viaTap && k) {
      var nm = TITLE[k] || k;
      toast(nm + ' 소리만 켰습니다 · 나머지 칸은 무음');
    }
  }

  /* 칸 톡 — v800u: 8분할 아무 칸이나 «한 번 톡»으로 곧바로 1분할 크게 보기 + 그 칸만 소리 켜기
     (예전에는 첫 톡=소리, 둘째 톡=확대라 두 번 눌러야 했다 → 사장님 지시로 1톡 확대) */
  function onCellTap(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    /* v797 — [⤢] 확대·[축소] 단추와 1분할 확대 중에는 소리 토글이 가로채지 않는다 */
    if (t.closest('.rk797-exp, .rk797-min')) return;
    var grid797 = t.closest('#rkux-grid');
    if (grid797 && grid797.classList.contains('rk797-one')) return;
    var cell = t.closest('#rkux-grid .rkux-cell');
    if (!cell) return;
    if (t.closest('.rk792-srch, input, textarea, a, .rk792-fi')) return;
    var ib = t.closest('button');
    if (ib && ib !== cell) return;                 /* 칸 자신은 <button> — 안쪽 단추만 양보 */
    var k = cell.getAttribute('data-uxk');
    if (!k) return;
    try { ev.preventDefault(); } catch (e0) {}
    try { ev.stopPropagation(); } catch (e1) {}
    try { ev.stopImmediatePropagation(); } catch (e2) {}
    if (AU.k !== k || appMuted()) setFocus(k, true);
    try { if (global.rkV797 && global.rkV797.expand) global.rkV797.expand(cell); } catch (e3) {}
  }
  try { global.addEventListener('click', onCellTap, true); } catch (eW) {}
  try { document.addEventListener('click', onCellTap, true); } catch (eD) {}

  /* ── 3. 칸 살리기 ────────────────────────────────────────────────────── */
  var TITLE = {
    rk3d: '3D 레키', tv: '표준요금·홍보', yt: '유튜브', naver: '네이버', shorts: '숏폼',
    cctv: 'CCTV', radio: '라디오', inc: '돌발', now: '내 위치', pub: '전국관제', fee: '요금계산',
    docs: '서류', karaoke: '노래방', talk: '레키 대화', ytn: 'YTN', yonhap: '연합뉴스TV', kbs: 'KBS 뉴스',
    movie: '무료영화', promo: '홍보영상', ad: '광고영상'
  };
  var REG = {};      /* k → { el, kind, ... } — 다시 그려도 재생이 이어지게 보관 */

  function mk(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function video(src, o) {
    var v = document.createElement('video');
    v.muted = true; v.loop = !!(o && o.loop); v.autoplay = true; v.playsInline = true; v.preload = 'metadata';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    if (o && o.poster) v.setAttribute('poster', o.poster);
    if (src) v.src = src;
    if (o && o.cls) v.className = o.cls;
    v.addEventListener('error', function () { v.style.opacity = '.3'; });
    /* 앱의 다른 기능이 «살아 있는 칸» 을 멈추면 조용히 다시 튼다(손님이 직접 멈춘 것은 그대로) */
    v.addEventListener('pause', function () {
      if (v.__rk792user || v !== v.__rk792el) return;
      if (v.paused && !v.ended && stageVisible()) setTimeout(function () { if (v.paused && !v.__rk792user) playSafe(v); }, 420);
    });
    v.__rk792el = v;
    return v;
  }
  function tag(cls, dot, txt) {
    return mk('div', 'rk792-tag ' + (cls || ''), (dot === false ? '' : '<i></i>') + '<b>' + esc(txt || '') + '</b>');
  }
  function hint(txt) { return mk('div', 'rk792-hint', esc(txt || '톡 = 소리')); }

  /* 유튜브 — 무음 미니 재생 + 완전 투명 검색칸 */
  function buildYt() {
    var host = mk('div', 'rk792-bd');
    var id = REG.yt && REG.yt.vid ? REG.yt.vid : YT_FALLBACK;
    var poster = document.createElement('img');
    poster.className = 'rk792-ytposter';
    poster.alt = '';
    poster.referrerPolicy = 'no-referrer';
    poster.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
    var f = document.createElement('iframe');
    f.className = 'rk792-yt';
    f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture');
    f.setAttribute('title', '유튜브 미리보기');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&mute=1&controls=0&rel=0&playsinline=1&loop=1&playlist=' + id +
      '&enablejsapi=1&modestbranding=1&iv_load_policy=3&disablekb=1' +
      '&origin=' + encodeURIComponent(location.origin);
    host.appendChild(f);
    host.appendChild(poster);            /* iframe 위 — 유튜브가 재생을 알리면 걷는다 */
    host.appendChild(mk('div', 'rk792-tint soft'));
    var s = mk('div', 'rk792-srch',
      '<span class="lg yt">YouTube</span>' +
      '<input type="search" inputmode="search" enterkeyhint="search" placeholder="유튜브 검색" aria-label="유튜브 검색어">' +
      '<button type="button" class="go">검색</button>');
    host.appendChild(s);
    var inp = s.querySelector('input'), go = s.querySelector('.go');
    function run() {
      var q = (inp.value || '').trim();
      if (!q) { inp.focus(); return; }
      toast('유튜브에서 「' + q + '」 찾는 중…');
      fetch(W + '/api/yt-search?q=' + encodeURIComponent(q) + '&n=4', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var it = (j && j.items) || [];
          var pick = null;
          for (var i = 0; i < it.length; i++) if (it[i].embed !== false && it[i].id) { pick = it[i]; break; }
          if (!pick) throw new Error('none');
          REG.yt.vid = pick.id;
          try {
            var po = REG.yt.el.querySelector('.rk792-ytposter');
            if (po) po.src = 'https://i.ytimg.com/vi/' + pick.id + '/hqdefault.jpg';
          } catch (eP) {}
          f.src = 'https://www.youtube-nocookie.com/embed/' + pick.id +
            '?autoplay=1&mute=' + (AU.k === 'yt' ? 0 : 1) +
            '&controls=0&rel=0&playsinline=1&loop=1&playlist=' + pick.id + '&enablejsapi=1&modestbranding=1&iv_load_policy=3&disablekb=1' +
            '&origin=' + encodeURIComponent(location.origin);
          toast('「' + (pick.title || q) + '」 재생');
        })
        .catch(function () {
          try { global.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '_blank'); } catch (e) {}
        });
    }
    go.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); run(); }, true);
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); run(); } }, true);
    inp.addEventListener('click', function (ev) { ev.stopPropagation(); }, true);
    return { el: host, kind: 'yt', iframe: f };
  }

  /* 네이버 — 완전 투명 검색칸 + 서버에서 받아 오는 실시간 피드 */
  function buildNaver() {
    var host = mk('div', 'rk792-bd');
    host.appendChild(mk('div', 'rk792-tint soft'));
    var feed = mk('div', 'rk792-feed');
    host.appendChild(feed);
    var s = mk('div', 'rk792-srch',
      '<span class="lg nv">NAVER</span>' +
      '<input type="search" inputmode="search" enterkeyhint="search" placeholder="네이버 검색" aria-label="네이버 검색어">' +
      '<button type="button" class="go">검색</button>');
    s.style.top = '30px'; s.style.transform = 'none';
    host.appendChild(s);
    feed.style.top = '60px';
    var inp = s.querySelector('input'), go = s.querySelector('.go');
    function run() {
      var q = (inp.value || '').trim();
      if (!q) { inp.focus(); return; }
      try { global.open('https://search.naver.com/search.naver?query=' + encodeURIComponent(q), '_blank'); }
      catch (e) { toast('네이버 검색을 열지 못했습니다'); }
    }
    go.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); run(); }, true);
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); run(); } }, true);
    inp.addEventListener('click', function (ev) { ev.stopPropagation(); }, true);
    setTimeout(function () { try { nvLoad(); } catch (e) {} }, 60);
    return { el: host, kind: 'naver', feed: feed };
  }

  function nvPaint() {
    var R = REG.naver; if (!R) return;
    var feed = R.feed; if (!feed || !feed.parentNode) return;
    var rows = R.rows || [];
    var h = '';
    var n = Math.min(rows.length, 3);
    for (var i = 0; i < n; i++) {
      var r = rows[i];
      h += '<div class="rk792-fi ' + (r.c || '') + ' on"><i>' + esc(r.g) + '</i><span>' + esc(r.t) + '</span></div>';
    }
    if (!h) h = '<div class="rk792-fi wx on"><i>날씨</i><span>불러오는 중…</span></div>';
    feed.innerHTML = h;
  }
  function nvLoad() {
    var R = REG.naver; if (!R) return;
    var ll = pos(), rows = [];
    /* ① 날씨 — 내 위치 (open-meteo · 실시간) */
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + ll.lat + '&longitude=' + ll.lng +
      '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=Asia%2FSeoul', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var c = (j && j.current) || {};
        var t = Math.round(c.temperature_2m);
        var w = wxName(c.weather_code);
        R.wx = w + ' ' + t + '℃ · 바람 ' + Math.round(c.wind_speed_10m || 0) + 'm/s';
        nvPaint();
      }).catch(function () {});

    /* ② 돌발 — 도로공사·ITS 실시간 */
    fetch(W + '/api/incident?lat=' + ll.lat + '&lng=' + ll.lng + '&r=30', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var it = (j && j.items) || [];
        R.inc = it.slice(0, 3).map(function (x) {
          return (x.road ? '[' + x.road + '] ' : '') + (x.title || x.type || '돌발');
        });
        if (it.length) { try { R.incAll = it; } catch (e) {} }
        nvPaint();
      }).catch(function () {});

    /* ③ 뉴스 — 유튜브 뉴스 채널 실시간 (서버 /api/yt-search) */
    fetch(W + '/api/yt-search?q=' + encodeURIComponent('긴급출동 렉카 뉴스') + '&n=5', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var it = (j && j.items) || [];
        R.news = it.slice(0, 3).map(function (x) { return x.title || ''; });
        nvPaint();
      }).catch(function () {});
    R.rows = [];
    nvRotate();
  }
  var NVI = 0;
  function nvRotate() {
    var R = REG.naver; if (!R) return;
    var rows = [];
    if (R.wx) rows.push({ g: '날씨', t: R.wx, c: 'wx' });
    (R.inc || []).forEach(function (t) { rows.push({ g: '돌발', t: t, c: 'inc' }); });
    (R.news || []).forEach(function (t) { rows.push({ g: '뉴스', t: t, c: 'news' }); });
    if (rows.length > 3) {
      NVI = (NVI + 1) % rows.length;
      var out = [];
      for (var i = 0; i < 3; i++) out.push(rows[(NVI + i) % rows.length]);
      rows = out;
    }
    R.rows = rows;
    nvPaint();
  }
  function wxName(c) {
    c = +c;
    if (c === 0) return '맑음';
    if (c <= 3) return '구름';
    if (c <= 48) return '안개';
    if (c <= 57) return '이슬비';
    if (c <= 67) return '비';
    if (c <= 77) return '눈';
    if (c <= 82) return '소나기';
    if (c <= 86) return '눈';
    return '흐림';
  }

  /* 유튜브가 «재생 중» 이라고 알려 오면 그 위 썸네일을 걷는다 (검은 화면 대신 그림이 보이게) */
  global.addEventListener('message', function (ev) {
    try {
      var d = ev.data;
      var txt = typeof d === 'string' ? d : JSON.stringify(d || '');
      if (txt.indexOf('onReady') < 0 && txt.indexOf('onStateChange') < 0 && txt.indexOf('playerState') < 0) return;
      var playing = txt.indexOf('"playerState":1') >= 0 || txt.indexOf('"playerState":3') >= 0 || txt.indexOf('onReady') >= 0;
      if (!playing) return;
      var ps = document.querySelectorAll('.rk792-ytposter');
      for (var i = 0; i < ps.length; i++) ps[i].classList.add('off');
    } catch (e) {}
  }, true);

  /* 숏폼 — 15초 자동 순환 */
  function buildShorts() {
    var host = mk('div', 'rk792-bd');
    var v = video(SHORTS[0].src, { loop: 0 });
    host.appendChild(v);
    host.appendChild(mk('div', 'rk792-tint soft'));
    var t = tag('', true, '15초 홍보 · ' + SHORTS[0].t);
    host.appendChild(t);
    var ix = 0;
    function next() {
      ix = (ix + 1) % SHORTS.length;
      try { v.src = SHORTS[ix].src; v.play().catch(function () {}); } catch (e) {}
      t.querySelector('b').textContent = '15초 홍보 · ' + SHORTS[ix].t;
    }
    v.addEventListener('ended', next);
    var timer = setInterval(function () { if (!v.paused) next(); }, 15000);
    return { el: host, kind: 'shorts', video: v, timer: timer, next: next };
  }

  /* 라디오 — 이퀄라이저 + 실시간 방송 */
  function buildRadio() {
    var host = mk('div', 'rk792-bd');
    var eq = mk('div', 'rk792-eq', '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>');
    host.appendChild(eq);
    var tt = mk('div', 'rk792-radio-tt', '<b>' + RADIO[0].t + '</b><span>' + RADIO[0].s + '</span>');
    host.appendChild(tt);
    var a = document.createElement('audio');
    a.muted = true; a.autoplay = true; a.loop = true; a.preload = 'none';
    a.src = RADIO[0].u;
    a.setAttribute('playsinline', '');
    host.appendChild(a);
    var ix = 0;
    a.addEventListener('error', function () {
      ix = (ix + 1) % RADIO.length;
      a.src = RADIO[ix].u;
      try { a.load(); a.play().catch(function () {}); } catch (e) {}
      tt.querySelector('b').textContent = RADIO[ix].t;
      tt.querySelector('span').textContent = RADIO[ix].s;
    });
    return { el: host, kind: 'radio', audio: a, eq: eq, tt: tt };
  }

  /* 돌발 — 실제 ITS 돌발 순환 */
  function buildInc() {
    var host = mk('div', 'rk792-bd');
    var box = mk('div', 'rk792-inc', '<div class="big"><b>·</b><span>돌발</span></div><ul><li>불러오는 중…</li></ul>');
    host.appendChild(box);
    host.appendChild(mk('div', 'rk792-tint soft'));
    setTimeout(function () { try { incLoad(); } catch (e) {} }, 80);
    return { el: host, kind: 'inc', box: box };
  }
  /* v793(사장님 실기기 스크린샷 2026-12-18 11:44) — 오른쪽 「0 돌발」로 비어 보이던 것
     · Worker 기본 반경(큰 반경)은 ITS 응답이 늦어 0건으로 남는다 → 15km 부터 차례로
     · 실패하면 마지막으로 받아 둔 목록(이 폰 기억 · 6시간)을 그대로 보여 준다
     · 2분마다 스스로 다시 확인해 «0» 으로 방치하지 않는다 */
  var INC_KEY = 'rk-inc-last-v793';
  var INC_AT = 0, INC_T = 0;
  function incCache(read) {
    try {
      if (read) return JSON.parse(localStorage.getItem(INC_KEY) || 'null');
      localStorage.setItem(INC_KEY, JSON.stringify({ at: Date.now(), items: (REG.inc && REG.inc.items) || [] }));
    } catch (e) {}
    return null;
  }
  function incLoad() {
    var R = REG.inc;
    var mx = REG['mx:inc'];
    if (!R && !mx) return;
    var ll = pos();
    if (!INC_AT) {
      var c = incCache(true);
      if (c && c.items && c.items.length && (Date.now() - (c.at || 0)) < 6 * 3600e3) {
        if (R) { R.items = c.items; paintInc(c.items); }
        else paintInc2(mx, c.items);
      }
    }
    var radii = [15, 25, 40];
    var i = 0;
    function one() {
      if (i >= radii.length) { done(false); return; }
      var r = radii[i++];
      fetch(W + '/api/incident?lat=' + ll.lat + '&lng=' + ll.lng + '&radiusKm=' + r, { cache: 'no-store' })
        .then(function (x) { return x.json(); })
        .then(function (j) {
          var it = (j && j.ok && j.items) || [];
          if (it.length) { done(true, it); return; }
          one();
        })
        ['catch'](function () { one(); });
    }
    function done(ok, items) {
      INC_AT = Date.now();
      if (!INC_T) INC_T = setInterval(function () { INC_AT = 0; try { incLoad(); } catch (e) {} }, 120000);
      if (ok) {
        if (R) { R.items = items; paintInc(items); }
        else paintInc2(mx, items);
        incCache(false);
      } else {
        var c = incCache(true);
        var list = (c && c.items) || (R && R.items) || [];
        if (R) { R.items = list; paintInc(list); }
        else paintInc2(mx, list);
      }
    }
    one();
  }
  function paintInc(items) {
    try { paintInc2(REG['mx:inc'], items); } catch (eM) {}
    var R = REG.inc; if (!R || !R.box || !R.box.parentNode) return;
    var big = R.box.querySelector('.big b');
    if (big) big.textContent = String(items.length);
    var ul = R.box.querySelector('ul');
    if (!ul) return;
    var show = items.slice(0, 2);
    if (!show.length) { ul.innerHTML = '<li>지금은 돌발 없음 · 내 주변 조용합니다</li>'; return; }
    ul.innerHTML = show.map(function (x) {
      var t = (x.road ? '[' + x.road + '] ' : '') + (x.title || x.type || '돌발');
      return '<li>' + esc(t.slice(0, 40)) + '</li>';
    }).join('');
  }
  var INC_I = 0;
  function incRotate() {
    var R = REG.inc; if (!R || !R.items || R.items.length < 3) return;
    INC_I = (INC_I + 2) % R.items.length;
    var out = [];
    for (var i = 0; i < 2; i++) out.push(R.items[(INC_I + i) % R.items.length]);
    var ul = R.box && R.box.querySelector('ul');
    if (!ul) return;
    ul.innerHTML = out.map(function (x) {
      var t = (x.road ? '[' + x.road + '] ' : '') + (x.title || x.type || '돌발');
      return '<li>' + esc(t.slice(0, 40)) + '</li>';
    }).join('');
  }

  /* ── 4. CCTV — 상황실처럼 끊김 없이 ────────────────────────────────── */
  var CAM = { list: [], at: 0, inflight: 0, key: '' };
  function camList(force) {
    var ll = pos();
    if (!ll) { CAM.inflight = 0; CAM.list = []; CAM.key = ''; return Promise.resolve([]); }   /* v829 — 위치 확인 전에는 부곡동으로 조회하지 않는다 */
    var ck = Math.round(ll.lat * 20) + ',' + Math.round(ll.lng * 20);   /* v829 — 0.05° 격자 키 */
    if (!force && CAM.list.length && CAM.key === ck && Date.now() - CAM.at < 120000) return Promise.resolve(CAM.list);
    if (CAM.inflight) return CAM.inflight;
    CAM.key = ck;
    CAM.inflight = fetch(W + '/api/cctv?lat=' + ll.lat + '&lng=' + ll.lng, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        CAM.at = Date.now(); CAM.inflight = 0;
        CAM.list = ((j && j.items) || []).filter(function (x) { return x && (x.stream || x.url); });
        return CAM.list;
      })
      .catch(function () { CAM.inflight = 0; return CAM.list; });
    return CAM.inflight;
  }
  function withHls(cb) {
    if (global.Hls) return cb();
    if (global.__rk792HlsQ) { global.__rk792HlsQ.push(cb); return; }
    global.__rk792HlsQ = [cb];
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.onload = function () {
      var q = global.__rk792HlsQ || []; global.__rk792HlsQ = null;
      q.forEach(function (f) { try { f(); } catch (e) {} });
    };
    s.onerror = function () { global.__rk792HlsQ = null; };
    document.head.appendChild(s);
  }

  /* 한 칸짜리 CCTV 플레이어 — A/B 두 화면 + 직전 화면 유지 + 만료 전 선갱신 */
  function tileUrl(lat, lng, z) {
    var n = Math.pow(2, z), x = Math.floor((lng + 180) / 360 * n);
    var la = lat * Math.PI / 180;
    var y = Math.floor((1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2 * n);
    return 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';
  }
  function Cam(host, name, lat, lng) {
    this.host = host; this.name = name || ''; this.url = ''; this.hls = [];
    this.cur = 0; this.tries = 0;
    var self = this;
    /* 스트림이 아직 첫 그림을 못 그렸을 때 — 카메라 자리 지도로 살아 있게 */
    try {
      if (lat && lng) {
        var mp = document.createElement('img');
        mp.className = 'rk792-cammap';
        mp.alt = '';
        mp.referrerPolicy = 'no-referrer';
        mp.src = tileUrl(lat, lng, 15);
        host.appendChild(mp);
        this.map = mp;
      }
    } catch (eM) {}
    this.v = [0, 1].map(function (i) {
      var v = document.createElement('video');
      v.muted = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.style.opacity = i === 0 ? '1' : '0';
      v.addEventListener('playing', function () {
        self.cur = i;
        self.v[0].style.opacity = i === 0 ? '1' : '0';
        self.v[1].style.opacity = i === 1 ? '1' : '0';
        self.holdOff();
        self.tries = 0;
        self.mapOff();
      });
      /* 실제로 «그림» 이 나온 순간에만 지도 미리보기를 걷는다 */
      try {
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(function () { self.mapOff(); });
      } catch (eF) {}
      host.appendChild(v);
      return v;
    });
    this.hold = document.createElement('canvas');
    this.hold.className = 'rk792-hold off';
    host.appendChild(this.hold);
    this.badge = tag('', true, name || 'CCTV');
    host.appendChild(this.badge);
    this.hold.style.zIndex = '3';
  }
  Cam.prototype.snap = function () {
    var v = this.v[this.cur];
    try {
      if (!v || !v.videoWidth) return;
      var w = this.hold.clientWidth || 180, h = this.hold.clientHeight || 100;
      this.hold.width = w * 2; this.hold.height = h * 2;
      var c = this.hold.getContext('2d');
      c.drawImage(v, 0, 0, this.hold.width, this.hold.height);
      this.hold.classList.remove('off');
    } catch (e) {}
  };
  Cam.prototype.holdOff = function () { try { this.hold.classList.add('off'); } catch (e) {} };
  Cam.prototype.mapOff = function () { try { if (this.map) this.map.classList.add('off'); } catch (e) {} };
  Cam.prototype.play = function (url, ix) {
    var self = this;
    if (!url) return;
    var i = ix == null ? (this.cur === 0 ? 1 : 0) : ix;
    this.url = url;
    withHls(function () {
      try {
        if (self.hls[i]) { try { self.hls[i].destroy(); } catch (e) {} self.hls[i] = null; }
        if (self.v[i].canPlayType('application/vnd.apple.mpegurl')) {
          self.v[i].src = url;
          try { self.v[i].play(); } catch (e) {}
          return;
        }
        var h = new global.Hls({ lowLatencyMode: false, backBufferLength: 20, maxBufferLength: 10, manifestLoadingTimeOut: 8000, manifestLoadingMaxRetry: 3, fragLoadingTimeOut: 9000 });
        self.hls[i] = h;
        h.on(global.Hls.Events.ERROR, function (_e, d) {
          if (!d || !d.fatal) return;
          self.snap();
          if (self.tries++ > 4) return;
          setTimeout(function () { self.refresh(1); }, 500);
        });
        h.loadSource(url); h.attachMedia(self.v[i]);
        h.on(global.Hls.Events.MANIFEST_PARSED, function () { try { self.v[i].play(); } catch (e) {} });
      } catch (e0) {
        try { self.v[i].src = url; self.v[i].play(); } catch (e1) {}
      }
    });
  };
  /* ① 지금 이름으로 새 주소를 받아 ② 다른 화면에 먼저 붙여 ③ 재생되면 갈아끼운다 */
  Cam.prototype.refresh = function (force) {
    var self = this;
    if (this._ref) return;
    this._ref = 1;
    camList(force).then(function (list) {
      self._ref = 0;
      if (!list || !list.length) return;
      var pick = null;
      for (var i = 0; i < list.length; i++) if (list[i].name === self.name) { pick = list[i]; break; }
      if (!pick) pick = list[0];
      var u = pick.stream || (W + '/api/cctv/stream?url=' + encodeURIComponent(pick.url || ''));
      if (!u) return;
      if (u === self.url) { /* 같은 주소 — 그대로 다시 붙여 본다 */
        self.play(u);
        return;
      }
      self.name = pick.name || self.name;
      if (self.badge) { var b = self.badge.querySelector('b'); if (b && pick.name) b.textContent = pick.name; }
      self.play(u);
    }).catch(function () { self._ref = 0; });
  };
  Cam.prototype.start = function () {
    var self = this;
    camList().then(function (list) {
      if (!list || !list.length) {
        if (self.badge) { self.badge.classList.add('warn'); var b = self.badge.querySelector('b'); if (b) b.textContent = 'CCTV 연결 대기'; }
        return;
      }
      var it = list[0];
      self.name = it.name || 'CCTV';
      try {
        if (self.map && it.lat && it.lng) self.map.src = tileUrl(it.lat, it.lng, 15);
      } catch (eT) {}
      if (self.badge) { var bb = self.badge.querySelector('b'); if (bb) bb.textContent = self.name; }
      self.play(it.stream || (W + '/api/cctv/stream?url=' + encodeURIComponent(it.url || '')), 0);
    });
  };

  function buildCctv() {
    var host = mk('div', 'rk792-bd');
    var ll0 = pos();
    var cam = new Cam(host, '내 주변 CCTV', ll0.lat, ll0.lng);
    return { el: host, kind: 'cctv', cam: cam };
  }

  /* ── 5. 칸 만들기·다시 그리기 ──────────────────────────────────────── */
  function cellNode() {
    var reg = {};
    function wrap(k) {
      var slot = REG[k];
      if (!slot) { slot = REG[k] = build(k); }
      var el = slot.el;
      var cell = el.parentNode ? el.parentNode.closest('.rkux-cell') : null;
      return slot;
    }
    return wrap;
  }
  var BUILD = {
    rk3d: function () {
      var host = mk('div', 'rk792-bd');
      var v = video('assets/rekki-3d-idle-listen.webm', { loop: 1, poster: 'assets/rekki-3d-base.png' });
      v.style.objectFit = 'cover';
      host.appendChild(v);
      return { el: host, kind: 'rk3d', video: v };
    },
    tv: function () {
      var host = mk('div', 'rk792-bd');
      var v = video('assets/rekki-family-movie-v794.mp4', { loop: 1, poster: 'assets/rekki-family-movie-v794.jpg' });
      v.classList.add('rk792-dim');
      host.appendChild(v);
      host.appendChild(mk('div', 'rk792-tint'));
      /* v794 — 무자막 미니 영화: 광고 문구 배지 없음 */
      return { el: host, kind: 'tv', video: v };
    },
    now: function () {
      var host = mk('div', 'rk792-bd');
      var ll = pos(), d = 0.006;
      var f = document.createElement('iframe');
      f.setAttribute('loading', 'lazy'); f.setAttribute('referrerpolicy', 'no-referrer'); f.setAttribute('title', '내 위치 지도');
      f.src = 'https://www.openstreetmap.org/export/embed.html?bbox=' + (ll.lng - d) + ',' + (ll.lat - d) + ',' + (ll.lng + d) + ',' + (ll.lat + d) + '&layer=mapnik&marker=' + ll.lat + ',' + ll.lng;
      host.appendChild(f);
      return { el: host, kind: 'now', iframe: f };
    },
    yt: buildYt,
    naver: buildNaver,
    shorts: buildShorts,
    cctv: buildCctv,
    radio: buildRadio,
    inc: buildInc,
    pub: function () {
      var host = mk('div', 'rk792-bd');
      var s = null; try { s = global.RK_PUB && RK_PUB.state ? RK_PUB.state() : null; } catch (e) {}
      host.appendChild(mk('div', 'rk792-inc', '<div class="big"><b>' + ((s && s.hubs) || 0) + '</b><span>관제망</span></div><ul><li>전국 연결 지점 ' + ((s && s.hubs) || 0) + '곳</li><li>톡 하면 전국 관제 지도</li></ul>'));
      return { el: host, kind: 'pub' };
    },
    fee: function () {
      return { el: mk('div', 'rkux-tx', '<b>요금계산</b><span>국토부 표준요금</span><small>톡 하면 열림</small>'), kind: 'fee' };
    }
  };
  function build(k) {
    var f = BUILD[k];
    if (f) { try { return f(); } catch (e) {} }
    return { el: mk('div', 'rkux-tx', '<b>' + esc(TITLE[k] || k) + '</b><small>톡 하면 열림</small>'), kind: k };
  }

  function upCell(cell, k) {
    /* 제목 — `레키 TV` 중복 제거(머리줄과 같은 글자가 칸에도 있던 것) */
    var hb = cell.querySelector('.rkux-cell-hd b');
    if (hb) {
      var want = TITLE[k] || hb.textContent;
      if (hb.textContent !== want) hb.textContent = want;
    }
    var bd = cell.querySelector('.rkux-cell-bd');
    if (!bd) return;
    var slot = REG[k] || (REG[k] = build(k));
    if (slot.el.parentNode !== bd) {
      bd.innerHTML = '';
      bd.appendChild(slot.el);
    }
    if (!cell.querySelector('.rk792-hint')) {
      var h = hint(k === 'cctv' ? '톡 = 소리 · 두 번 = 4분할' : '톡 = 소리');
      cell.appendChild(h);
      cell.setAttribute('data-rk792-hint', h.textContent);
    }
    cell.classList.add('rk792-live');
    cell.setAttribute('data-rk792-k', k);
    /* v790·v791 미니 프리뷰(rk-mini790)가 우리 실시간 칸을 덮지 않게 표시해 둔다 */
    if (k === 'naver') { cell.setAttribute('data-rknv', '1'); bd.setAttribute('data-rknv', '1'); }
    if (k === 'yt') { cell.setAttribute('data-rkyt', '1'); bd.setAttribute('data-rkyt', '1'); }
    try { slot.el.setAttribute('data-rk792-mine', '1'); } catch (e) {}
    /* CCTV 는 화면에 보일 때만 연결한다 */
    if (k === 'cctv' && slot.cam && !slot.cam.started) { slot.cam.started = 1; slot.cam.start(); }
  }

  /* 멀티 모니터 — 오른쪽 작은 칸(CCTV · 돌발)도 «빈 글자 상자» 가 아니라 살아 있는 미리보기 */
  function hydrateMulti() {
    var box = document.getElementById('rkux-multi');
    if (!box) return;
    var cells = qa('.mx-cell[data-uxk]', box);
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i], k = c.getAttribute('data-uxk');
      if (c.getAttribute('data-rk792-mk') === k) continue;
      var bd = c.querySelector('.rkux-cell-bd');
      if (!bd) continue;
      try {
        if (k === 'cctv') {
          var key = 'mx:cctv';
          if (!REG[key]) {
            var host = mk('div', 'rk792-bd');
            REG[key] = { el: host, kind: 'cctv', cam: (function () { var lmx = pos(); var cm = new Cam(host, '내 주변 CCTV', lmx.lat, lmx.lng); setTimeout(function () { cm.start(); }, 60); return cm; })() };
          }
          bd.innerHTML = '';
          bd.appendChild(REG[key].el);
        } else if (k === 'inc') {
          var key2 = 'mx:inc';
          if (!REG[key2]) {
            var h2 = mk('div', 'rk792-bd');
            var bx = mk('div', 'rk792-inc', '<div class="big"><b>·</b><span>돌발</span></div><ul><li>불러오는 중…</li></ul>');
            h2.appendChild(bx);
            REG[key2] = { el: h2, kind: 'mxinc', box: bx };
            setTimeout(function () { try { incLoad(); } catch (e) {} }, 80);
          }
          bd.innerHTML = '';
          bd.appendChild(REG[key2].el);
          try { if (REG.inc && REG.inc.items) paintInc2(REG[key2], REG.inc.items); } catch (e0) {}
        }
        c.setAttribute('data-rk792-mk', k);
      } catch (e) {}
    }
  }
  function paintInc2(slot, items) {
    if (!slot || !slot.box) return;
    var big = slot.box.querySelector('.big b');
    if (big) big.textContent = String((items || []).length);
    var ul = slot.box.querySelector('ul');
    if (!ul) return;
    var show = (items || []).slice(0, 2);
    ul.innerHTML = show.length
      ? show.map(function (x) { var t = (x.road ? '[' + x.road + '] ' : '') + (x.title || x.type || '돌발'); return '<li>' + esc(t.slice(0, 26)) + '</li>'; }).join('')
      : '<li>지금 돌발 없음 · 내 주변 조용합니다</li>';
    if (big) big.textContent = String((items || []).length);
  }

  function hydrate() {
    var grid = document.getElementById('rkux-grid');
    if (!grid) return;
    var cells = qa('.rkux-cell', grid);
    for (var i = 0; i < cells.length; i++) {
      var cell = cells[i];
      var k = cell.getAttribute('data-uxk');
      if (!k) continue;
      if (cell.getAttribute('data-rk792-k') === k) {
        /* 다른 판(v790·v791)이 칸 본문을 덮어썼으면 우리 것을 다시 올린다 */
        if (!cell.querySelector('.rk792-bd')) { cell.removeAttribute('data-rk792-k'); }
        else continue;
      }
      /* 유튜브·네이버는 안에 진짜 입력칸이 들어가므로 button → div (버튼 안 입력칸 금지) */
      if ((k === 'yt' || k === 'naver') && cell.tagName === 'BUTTON') {
        var d = document.createElement('div');
        for (var a = 0; a < cell.attributes.length; a++) {
          var at = cell.attributes[a];
          if (at.name === 'type') continue;
          try { d.setAttribute(at.name, at.value); } catch (e) {}
        }
        d.setAttribute('role', 'button');
        d.setAttribute('tabindex', '0');
        d.classList.add('rk792-div');
        d.innerHTML = cell.innerHTML;      /* 머리줄·본문을 그대로 옮긴다 */
        cell.parentNode.replaceChild(d, cell);
        cell = d;
      }
      try { upCell(cell, k); } catch (e) {}
    }
    applyAudio();
    gate();
  }

  /* ── 6. 밖에서 들어오는 Hls 도 «끊김 없이» ─────────────────────────── */
  function hlsGuard() {
    if (global.__rk792HlsGuard) return;
    var cur = global.Hls;
    if (!cur) return;
    global.__rk792HlsGuard = 1;
    var wrapped = null;
    function guard(h) {
      try {
        if (!h || h.__rk792g) return; h.__rk792g = 1;
        var Ev = cur.Events;
        h.on(Ev.ERROR, function (_e, d) {
          if (!d || !d.fatal) return;
          var v = h.media;
          if (v) snapOver(v);
          camList(true).then(function (list) {
            var u = h.url, pick = null;
            for (var i = 0; list && i < list.length; i++) {
              if (list[i].stream === u) { pick = list[i]; break; }
            }
            if (!pick) return;
            var nu = pick.stream || u;
            try { h.loadSource(nu); h.startLoad(); } catch (e) {}
          }).catch(function () {});
        });
        h.on(Ev.FRAG_LOADED, function () {
          var v = h.media; if (v) snapOff(v);
          try {
            var st = document.getElementById('cctv-state-tx');
            if (st && /다시 연결|연결 중/.test(st.textContent || '')) {
              if (typeof global.rkCctvState === 'function') global.rkCctvState('');
            }
          } catch (e) {}
        });
      } catch (e) {}
    }
    function wrap(Real) {
      function H(cfg) { var h = new Real(cfg); guard(h); return h; }
      H.prototype = Real.prototype;
      try { Object.keys(Real).forEach(function (k) { if (H[k] === undefined) H[k] = Real[k]; }); } catch (e) {}
      H.Events = Real.Events; H.ErrorTypes = Real.ErrorTypes; H.ErrorDetails = Real.ErrorDetails;
      H.isSupported = Real.isSupported; H.DefaultConfig = Real.DefaultConfig; H.__rk792 = 1;
      return H;
    }
    wrapped = wrap(cur);
    try {
      Object.defineProperty(global, 'Hls', {
        configurable: true, enumerable: true,
        get: function () { return wrapped || cur; },
        set: function (v) { cur = v; wrapped = (v && !v.__rk792) ? wrap(v) : v; }
      });
    } catch (e) {}
  }
  /* 영상 위에 «직전 화면» 을 덮어 검은 화면이 보이지 않게 */
  function snapOver(v) {
    try {
      var p = v.parentNode; if (!p || v.videoWidth === 0) return;
      var cv = p.querySelector(':scope > canvas.rk792-hold');
      if (!cv) {
        cv = document.createElement('canvas');
        cv.className = 'rk792-hold';
        cv.style.position = 'absolute'; cv.style.inset = '0'; cv.style.width = '100%'; cv.style.height = '100%';
        cv.style.zIndex = '3'; cv.style.pointerEvents = 'none';
        p.appendChild(cv);
      }
      var r = v.getBoundingClientRect();
      cv.width = Math.max(2, Math.round(r.width)); cv.height = Math.max(2, Math.round(r.height));
      var c = cv.getContext('2d');
      var vr = v.videoWidth / v.videoHeight, cr = r.width / Math.max(1, r.height);
      var dw = vr > cr ? r.width : r.height * vr, dh = vr > cr ? r.width / vr : r.height;
      c.drawImage(v, (r.width - dw) / 2, (r.height - dh) / 2, dw, dh);
      cv.classList.remove('off');
    } catch (e) {}
  }
  function snapOff(v) {
    try {
      var p = v.parentNode; if (!p) return;
      var cv = p.querySelector(':scope > canvas.rk792-hold');
      if (cv) cv.classList.add('off');
    } catch (e) {}
  }

  /* ── 7. 탭별 전용 카드 · 빠른 실행 줄 ──────────────────────────────── */
  var TABS = {
    folders: {
      cards: [
        { k: 'talk', t: '레키와 함께', s: '말로 바로 연결', ico: 'i-mic', g: ['#60a5fa', '#2563eb'] },
        { k: 'fee', t: '예상 견적 계산기', s: '국토부 표준요금', ico: 'i-calc', g: ['#fb923c', '#ea580c'] },
        { k: 'cam', t: '만능 카메라', s: '차종·번호판 판독', ico: 'i-camera', g: ['#c084fc', '#7c3aed'] },
        { k: 'trans', t: '5개국어 통역', s: '외국인 상담', ico: 'i-globe', g: ['#34d399', '#059669'] },
        { k: 'reg', t: '무료 입점·광고', s: '업체 등록', ico: 'i-shop', g: ['#f472b6', '#db2777'] }
      ],
      menu: [{ k: 'trade', t: '거래·서류', ico: 'i-doc' }, { k: 'all', t: '앱 전체', ico: 'i-folder' }]
    },
    fan: {
      cards: [
        { k: 'talk', t: '레키와 함께', s: '말로 바로 연결', ico: 'i-mic', g: ['#60a5fa', '#2563eb'] },
        { k: 'shorts', t: '레키 숏폼', s: '15초 홍보', ico: 'i-play', g: ['#fb7185', '#9f1239'] },
        { k: 'ytradio', t: '유튜브 · 라디오', s: '영상 · 음악 방송', ico: 'i-radio', g: ['#f87171', '#b91c1c'] },
        { k: 'karaoke', t: '노래방', s: '반주 · 노래', ico: 'i-music', g: ['#a78bfa', '#6d28d9'] }
      ],
      menu: [{ k: 'grid8', t: '8칸 실시간 무음 모니터', ico: 'i-grid' }, { k: 'ytn', t: 'YTN · 연합뉴스', ico: 'i-play' }, { k: 'all', t: '앱 전체', ico: 'i-folder' }]
    },
    multi: {
      cards: [
        { k: 'talk', t: '레키와 함께', s: '말로 바로 연결', ico: 'i-mic', g: ['#60a5fa', '#2563eb'] },
        { k: 'cctv', t: '고속도로 CCTV', s: '실시간 관제', ico: 'i-cctv', g: ['#38bdf8', '#1d4ed8'] },
        { k: 'pub', t: '전국 관제 지도', s: '관제망 39곳', ico: 'i-map', g: ['#34d399', '#047857'] },
        { k: 'km', t: '거리계산', s: '견인거리 산정', ico: 'i-route', g: ['#4ade80', '#15803d'] },
        { k: 'meet', t: '물류관제', s: '전국 배차 상황', ico: 'i-fleet-map', g: ['#38bdf8', '#0369a1'] }
      ],
      menu: [{ k: 'room415', t: 'CCTV 4+1 상황실', ico: 'i-cctv' }, { k: 'admin', t: '관리자', ico: 'i-lock' }, { k: 'all', t: '앱 전체', ico: 'i-folder' }]
    }
  };
  var TITLE_M = { 'i-grid': '' };

  function act(k) {
    var L = global.rklaLive;
    try {
      if (k === 'talk') { if (global.rkVsOpen) return global.rkVsOpen(); if (global.rklaRunApp) return global.rklaRunApp('talk'); }
      if (k === 'fee') { if (typeof global.openCalc === 'function') return global.openCalc(); if (global.rklaRunApp) return global.rklaRunApp('fee'); }
      if (k === 'cam' || k === 'reg' || k === 'karaoke' || k === 'shorts' || k === 'meet' || k === 'km') {
        if (global.rklaRunApp && global.rklaRunApp(k)) return true;
      }
      if (k === 'trans') {
        if (typeof global.openBfTranslate === 'function') return global.openBfTranslate();
        var b = document.getElementById('rkpb-lang-btn');
        if (b) { b.click(); return true; }
      }
      if (k === 'ytradio') {
        if (L && L.pick) { L.pick('yt'); return true; }
      }
      if (k === 'ytn') { if (L && L.pick) { L.pick('ytn'); return true; } }
      if (k === 'cctv' || k === 'room415') {
        if (global.rkCctvOpen) { global.rkCctvOpen({}); if (k === 'room415') setTimeout(function () { try { global.rkRoomSet && global.rkRoomSet(true); } catch (e) {} }, 420); return true; }
      }
      if (k === 'pub') { if (global.RK_PUB && RK_PUB.open) return RK_PUB.open(); }
      if (k === 'admin') { if (typeof global.openAdminSheet === 'function') return global.openAdminSheet(); if (global.rkAdminWarn) return global.rkAdminWarn(); }
      if (k === 'grid8') {
        try {
          var rm = room() || 'fan';
          var card = document.getElementById('rkla');
          var st = document.getElementById('rkla-live-stage');
          var h = Math.min(700, Math.max(440, (global.innerHeight || 800) - 240));
          if (rm === 'fan' && card && st) {
            card.classList.add('rk792-fan8');
            st.style.setProperty('--rk792-fan8h', h + 'px');
          } else if (st) {
            st.classList.add('rkc-sized');
            st.style.setProperty('--rkla-rkc-h', h + 'px');
          }
          try { if (global.RKUX786 && RKUX786.sync) RKUX786.sync(); } catch (e0) {}
          toast('8칸 실시간 무음 모니터 — 기본 무음, 톡 한 칸만 소리');
          return true;
        } catch (e) {}
      }
      if (k === 'trade') { if (global.rklaRunApp && global.rklaRunApp('docs')) return true; }
      if (k === 'all') {
        var ap = document.getElementById('gt-app');
        if (ap) { ap.click(); return true; }
        if (global.rkAppsOpen) { global.rkAppsOpen(); return true; }
      }
    } catch (e) {}
    return false;
  }

  function stripHtml(room2) {
    var t = TABS[room2] || TABS.folders, h = '';
    for (var i = 0; i < t.cards.length; i++) {
      var c = t.cards[i];
      /* v795 (사장님 지시 2026-12-18) — 첫 카드(레키와 함께)는 위에 큰 «말로 바로 연결»,
         아래에 작은 «레키와 함께» 로 위아래를 바꿔 보여 준다 */
      var big = c.t, small = c.s, aria = c.t + ' 열기';
      if (i === 0 && c.k === 'talk') { big = c.s; small = c.t; aria = c.s + ' — ' + c.t + ' 열기'; }
      h += '<button type="button" class="rk792-card' + (i === 0 ? ' lock' : '') + '" data-rk792="' + c.k + '"'
        + ' style="--g1:' + c.g[0] + ';--g2:' + c.g[1] + '"'
        + ' aria-label="' + esc(aria) + '">'
        + '<span class="top">' + ico(c.ico, 26) + '</span>'
        + '<span class="lb"><b>' + esc(big) + '</b><span>' + esc(small) + '</span></span></button>';
    }
    return h;
  }
  function menuHtml(room2) {
    var t = TABS[room2] || TABS.folders, h = '';
    for (var i = 0; i < t.menu.length; i++) {
      var c = t.menu[i];
      h += '<button type="button" class="rk792-m" data-rk792="' + c.k + '">' + ico(c.ico, 11) + '<span>' + esc(c.t) + '</span></button>';
    }
    return h;
  }
  function renderTabs() {
    var rm = room();
    var strip = document.getElementById('rk792-strip');
    var menu = document.getElementById('rk792-menu');
    var hd = document.querySelector('#rkla-live');
    if (!hd) return;
    if (!strip) {
      strip = document.createElement('section');
      strip.id = 'rk792-strip';
      strip.setAttribute('aria-label', '포트폴리오 라이브 카드');
      strip.innerHTML = '<div class="hd"><b>포트폴리오 라이브 카드</b><span>카드를 터치하면 앞으로 쑥 →</span></div><div class="row" id="rk792-strip-row"></div>';
      strip.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-rk792]') : null;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        act(b.getAttribute('data-rk792'));
      }, true);
    }
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'rk792-menu';
      menu.setAttribute('role', 'group');
      menu.setAttribute('aria-label', '이 탭 빠른 실행');
      menu.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-rk792]') : null;
        if (!b) return;
        ev.preventDefault(); ev.stopPropagation();
        act(b.getAttribute('data-rk792'));
      }, true);
    }
    var anchor = document.getElementById('rk-dock');
    var host = anchor && anchor.parentNode ? anchor.parentNode : hd.parentNode;
    if (!host) return;
    if (anchor && anchor.parentNode === host) {
      if (strip.previousElementSibling !== anchor && strip.nextElementSibling !== anchor) host.insertBefore(strip, anchor);
      if (menu.previousElementSibling !== anchor) host.insertBefore(menu, anchor);
    } else {
      if (!strip.parentNode) host.appendChild(strip);
      if (!menu.parentNode) host.appendChild(menu);
    }
    if (strip.getAttribute('data-room') !== rm) {
      strip.setAttribute('data-room', rm);
      var row = strip.querySelector('#rk792-strip-row');
      if (row) row.innerHTML = stripHtml(rm);
      menu.innerHTML = menuHtml(rm);
      wireStrip();
    }
  }

  /* 스와이프 모션 — 이동 방향 기울기 + 테두리 빛 흐름 + 멈추면 탄력 복귀 */
  var ST = { last: 0, raf: 0, off: 0, timer: 0 };
  function wireStrip() {
    var row = document.getElementById('rk792-strip-row');
    if (!row || row.__rk792) return;
    row.__rk792 = 1;
    ST.last = row.scrollLeft;
    row.addEventListener('scroll', function () {
      if (ST.raf) return;
      ST.raf = requestAnimationFrame(function () {
        ST.raf = 0;
        var x = row.scrollLeft, dx = x - ST.last;
        ST.last = x;
        if (Math.abs(dx) < 0.6) return;
        var tilt = Math.max(-7, Math.min(7, -dx * 0.42));
        var cards = row.querySelectorAll('.rk792-card');
        for (var i = 0; i < cards.length; i++) cards[i].style.setProperty('--rk792-tilt', tilt.toFixed(2) + 'deg');
        row.classList.add('is-swiping');
        clearTimeout(ST.timer);
        ST.timer = setTimeout(function () {
          row.classList.remove('is-swiping');
          for (var j = 0; j < cards.length; j++) cards[j].style.setProperty('--rk792-tilt', '0deg');
        }, 280);
      });
    }, { passive: true });
  }

  /* ── 8. 탭별 모니터 내용 — 2/4/8분할을 바꿔도 그 탭 주제 위젯만 ──────────
     유리 폴더  = 3D 레키 + 내 위치/생활·요금 (방송·유튜브·라디오가 기본칸을 차지하지 않는다)
     레키 TV    = 기본 8분할 실시간 무음 모니터(3D 레키·표준요금홍보·유튜브·네이버·숏폼·CCTV·라디오·돌발)
     멀티 모니터 = 전국 관제 지도 + 내 주변 CCTV + 돌발/현장 카메라 */
  var POOL792 = {
    folders: ['rk3d', 'now', 'fee', 'docs', 'cctv', 'pub', 'inc', 'naver', 'yt', 'radio'],
    fan: ['rk3d', 'tv', 'yt', 'naver', 'shorts', 'cctv', 'radio', 'inc', 'pub', 'fee'],
    multi: ['pub', 'cctv', 'inc', 'now', 'rk3d', 'naver', 'fee', 'docs', 'yt', 'radio']
  };
  var seeded = {}, lastRoom2 = '';
  function devKey() { return (global.innerWidth || 393) >= 1024 ? 'pc' : 'phone'; }
  function seedRoom(rm) {
    if (!POOL792[rm] || seeded[rm]) return;
    seeded[rm] = 1;
    try { ls('rkux-grid-v786:' + devKey() + ':' + rm, JSON.stringify(POOL792[rm])); } catch (e) {}
  }
  function roomDefault(rm) {
    var card = document.getElementById('rkla');
    if (rm === 'fan') {
      try {
        var st = document.getElementById('rkla-live-stage');
        if (!st || !card) return;
        var h = Math.min(700, Math.max(440, (global.innerHeight || 800) - 240));
        card.classList.add('rk792-fan8');
        st.style.setProperty('--rk792-fan8h', h + 'px');
        if (global.RKUX786 && RKUX786.sync) global.RKUX786.sync();
        setTimeout(function () { try { RKUX786.sync(); } catch (e) {} }, 260);
        setTimeout(function () { try { RKUX786.sync(); } catch (e) {} }, 900);
      } catch (e) {}
      return;
    }
    if (card) card.classList.remove('rk792-fan8');
    if (rm === 'folders') {
      /* 2분할 기본 = 3D 레키 + 내 위치. 손님이 자리를 바꿔 뒀으면 건드리지 않는다 */
      try {
        var sw = null;
        try { sw = JSON.parse(ls('rkux-pane-order-v786') || 'null'); } catch (e0) { sw = null; }
        if (sw && sw[devKey() + ':folders']) return;
        if (global.rklaLive && rklaLive.setOrder) rklaLive.setOrder(['rk3d', 'now']);
      } catch (e) {}
    }
  }
  function roomSync() {
    var rm = room();
    try { document.body.classList.toggle('rk792-dark', rm === 'fan' || rm === 'multi'); } catch (eB) {}
    seedRoom(rm);
    if (rm === lastRoom2) return;
    lastRoom2 = rm;
    setTimeout(function () { roomDefault(rm); }, 620);
    setTimeout(function () { roomDefault(rm); }, 1500);
  }

  /* ── 8-b. 화면에 보일 때만 재생 ──────────────────────────────────── */
  var IN_VIEW = true;
  function playSafe(m) {
    try {
      if (!m || !m.paused) return;
      var p = m.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function stageVisible() {
    var st = document.getElementById('rkla-live');
    if (!st) return false;
    var r = st.getBoundingClientRect();
    var h = global.innerHeight || 800;
    return !document.hidden && r.bottom > 24 && r.top < h - 24;
  }
  function gate() {
    var vis = !document.hidden && (IN_VIEW || stageVisible());
    if (!document.hidden) vis = stageVisible();
    for (var k in REG) {
      var r = REG[k];
      if (r.video) {
        try { if (vis) playSafe(r.video); else { r.video.pause(); r.video.__rk792p = 1; } } catch (e) {}
      }
      if (r.audio) {
        try { if (vis) playSafe(r.audio); else { r.audio.pause(); r.audio.__rk792p = 1; } } catch (e) {}
      }
      if (r.kind === 'cctv' && r.cam) {
        try {
          r.cam.v.forEach(function (v) {
            if (vis) playSafe(v); else { v.pause(); v.__rk792p = 1; }
          });
        } catch (e) {}
      }
      if (r.kind === 'radio' && r.eq) r.eq.classList.toggle('paused', !vis);
    }
  }
  /* 감시 — 우리가 멈춘 것만 다시 튼다(손님이 직접 멈춘 영상은 건드리지 않는다) */
  function watchdog() {
    if (document.hidden) return;
    if (!IN_VIEW && !stageVisible()) return;
    for (var k in REG) {
      var r = REG[k];
      if (r.video && r.video.paused && !r.video.__rk792user && (r.video.readyState >= 2 || r.video.networkState === 2)) playSafe(r.video);
      if (r.audio && r.audio.paused && !r.audio.__rk792user && r.audio.readyState >= 1) playSafe(r.audio);
      if (r.kind === 'cctv' && r.cam) {
        r.cam.v.forEach(function (v) { if (v.paused && !v.__rk792user && (v.readyState >= 2 || v.networkState === 2)) playSafe(v); });
      }
    }
  }
  function watchView() {
    var el = document.getElementById('rkla-live');
    if (!el || !global.IntersectionObserver || el.__rk792io) return;
    el.__rk792io = 1;
    try {
      new IntersectionObserver(function (es) {
        for (var i = 0; i < es.length; i++) IN_VIEW = es[i].isIntersecting;
        gate();
      }, { threshold: 0.06 }).observe(el);
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', gate, { passive: true });

  /* ── 9. 시계 ─────────────────────────────────────────────────────────── */
  function tick() {
    try { hdEnsure(); } catch (e0) {}
    try { hdSyncTitle(); } catch (e1) {}
    try { roomSync(); } catch (e6) {}
    try { hydrate(); } catch (e2) {}
    try { hydrateMulti(); } catch (e7) {}
    try { renderTabs(); } catch (e3) {}
    try { hideDup(); } catch (e4) {}
    try { watchView(); } catch (e5) {}
  }
  /* 머리줄 제목이 두 번 나오지 않게 — 칸 제목은 TITLE 로 이미 바꿨고,
     머리줄 제목은 `레키 TV` 하나만 남긴다 */
  function hdSyncTitle() {
    var t = document.querySelector('#rkla-live .rkla-live-ttl');
    if (!t) return;
    var b = t.querySelector('b');
    var want = '레키 TV';
    if (b) { if (b.textContent !== want) b.textContent = want; return; }
    /* <b> 가 없으면 글자 노드만 정리 */
    var txt = '';
    for (var i = 0; i < t.childNodes.length; i++) {
      var n = t.childNodes[i];
      if (n.nodeType === 3) { txt += n.nodeValue; }
    }
    if (txt && txt.indexOf('레키 TV') < 0) {
      for (var j = 0; j < t.childNodes.length; j++) {
        var m = t.childNodes[j];
        if (m.nodeType === 3) { m.nodeValue = '레키 TV'; break; }
      }
    }
  }
  /* 탭 사이 중복 메뉴는 걷어낸다 — 탭별 전용 카드·빠른 줄만 남긴다 */
  function hideDup() {
    var rm = room();
    var dock = document.getElementById('rk-dock');
    var qrow = document.getElementById('rkh3-qrow');
    var ctrl = document.getElementById('rkh3-ctrl');
    var old = document.querySelector('#rkla .rkla-strip');
    if (dock) dock.classList.toggle('rk792-hide', rm === 'fan' || rm === 'multi');
    if (qrow) qrow.classList.toggle('rk792-hide', true);
    if (ctrl) ctrl.classList.toggle('rk792-hide', true);
    if (old) old.classList.toggle('rk792-hide', rm === 'fan');
  }

  function boot() {
    hlsGuard();
    tick();
    [120, 400, 900, 1600, 2600, 4200, 6500].forEach(function (ms) { setTimeout(tick, ms); });
    setInterval(tick, 900);
    setInterval(function () { try { watchdog(); } catch (e) {} }, 4000);
    setInterval(function () { try { nvRotate(); } catch (e) {} }, 5200);
    setInterval(function () { try { incRotate(); } catch (e) {} }, 6400);
    setInterval(function () { try { if (REG.naver) nvLoad(); } catch (e) {} }, 180000);
    setInterval(function () { try { if (REG.inc) incLoad(); } catch (e) {} }, 120000);
    /* CCTV 만료 전 선갱신 — 3분마다 새 주소를 미리 받아 두고, 주소가 바뀌면 조용히 갈아끼운다 */
    setInterval(function () {
      try { camList(true); } catch (e) {}
      try { if (REG.cctv && REG.cctv.cam && REG.cctv.cam.url) REG.cctv.cam.refresh(0); } catch (e) {}
    }, 180000);
    setInterval(function () {
      try {
        var els = qa('#cctv-player video, #cctv-room video, #rkux-multi video');
        for (var i = 0; i < els.length; i++) {
          var v = els[i];
          if (v.paused && v.src && !document.hidden && v.readyState >= 2) v.play().catch(function () {});
          if (v.readyState < 2 && v.videoWidth === 0) { /* 아직 — 직전 화면 유지 */ }
        }
      } catch (e) {}
    }, 9000);
    /* 네이버·CCTV·돌발 첫 값 */
    setTimeout(function () { try { nvLoad(); } catch (e) {} }, 1400);
    setTimeout(function () { try { incLoad(); } catch (e) {} }, 1600);
    setTimeout(function () { try { camList(); } catch (e) {} }, 1200);
    setTimeout(function () { try { syncAppMute(); } catch (e) {} }, 1800);
    /* hls.min.js 가 늦게 붙어도 감시기를 건다 */
    var tries = 0;
    var iv = setInterval(function () {
      if (global.Hls && !global.__rk792HlsGuard) { hlsGuard(); }
      if (global.__rk792HlsGuard || ++tries > 40) clearInterval(iv);
    }, 700);
  }

  global.RK792 = {
    v: V, focus: setFocus, audio: applyAudio, hydrate: hydrate, tabs: renderTabs,
    cam: camList, act: act, rooms: TABS,
    state: function () { return { focus: AU.k, on: AU.on, room: room() }; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
