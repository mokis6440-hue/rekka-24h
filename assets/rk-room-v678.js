/* ══════════════════════════════════════════════════════════════════════════
   v678 — 레키 대화방(#rk-vs) 분할 말 명령 정리 (사장님 제보 #103224·#103227·
          #103243·#103264·#103333·#103354·#103365·#103376·#103392·#103403)
     · "카메라만 / 카메라 빼고 다 지워 / 카메라만 실행해" → 그 칸 하나만 남기고
       나머지 칸은 전부 닫은 뒤 상단 1화면(3분할: 위=요청 화면 / 아래=좌 레키·우 나)
     · "크게 / 확대 / 전체화면 / 화면 크게 / 하면 크게(=화면 크게) / 꽉 채워" →
       그 칸 1채널 확대, "전체화면·풀스크린"은 대화창까지 접고 진짜 전체화면
     · "싹 지워 / 다 지워 / 둘만 얘기하자" → 전부 닫고 2분할(위 레키·아래 나)
     · "4채널 / 4분할 / 여러 개 띄워"만 4채널 — 화면 1개 요청에 4채널을 자동으로 띄우지 않는다
     · "글로 읽어 줘 / 이거 읽어 줘 / 뭐라고 써 있어" → 지금 화면 글을 소리로 읽어 준다
     · "빠진 거 없어?" → 비어 있는 필수 칸을 찾아 음성으로 짚어 준다
     · 권한이 꺼져 막힐 때(카메라·위치·마이크) 레키가 말풍선 + 음성으로 안내
     · 카메라 권한이 꺼져도 현장 카메라 칸에 [폰 카메라로 바로 찍기] 큰 단추
     · 라디오 5테마는 닫힌 칸이어도 [켜기]를 눌러 열고 그 테마를 바로 재생,
       가수·곡 이름이면 라디오를 멈추고 유튜브 모니터에서 첫 곡 재생 (#103591·#103596)
   이모지 금지 — SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkRoom678) return;
  window.__rkRoom678 = 1;

  function $(id) { return document.getElementById(id); }
  function vsRoom() {
    var v = $('rk-vs');
    return (v && !v.hidden && v.classList.contains('on')) ? v : null;
  }
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[.,!?~"'“”‘’()\[\]]/g, ''); }
  function esc(x) {
    return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* 음성 인식이 자주 비트는 말 보정 (#103333) */
  function fixStt(s) {
    var t = String(s == null ? '' : s);
    t = t.replace(/하면(?=\s*(크게|확대|커|키워|전체|꽉))/g, '화면');
    t = t.replace(/(래키|렉키|리키|레끼|렉끼|네키|내키|백희|백기|배기|레카)(?=\s*(야|아)?(\s|$|[,.!?]))/g, '레키');
    t = t.replace(/계산표/g, '계산서');
    t = t.replace(/씨\s*씨\s*티\s*비|씨시티비|시시티비/g, 'CCTV');
    t = t.replace(/유투브/g, '유튜브').replace(/네이바|내이버/g, '네이버');
    return t;
  }

  function sayBub(text) {
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + text); } catch (e0) {}
    try { if (window.rkSpeakMark) window.rkSpeakMark(9000); } catch (e1) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', text); } catch (e2) {}
  }
  function speakNow(text) {
    try {
      if (typeof rkRtActive !== 'undefined' && rkRtActive) { if (typeof window.say === 'function') { window.say(text); return; } }
      window._rkSpeakForceAt = Date.now() + 6000;
      if (typeof window.speak === 'function') window.speak(text, 'ko-KR');
      else if (typeof window.say === 'function') window.say(text);
    } catch (e) {}
  }
  function tell(text) { sayBub(text); speakNow(text); try { if (window.setToast) window.setToast(text); } catch (e) {} }
  /* ══════════════════════════════════════════════════════════════════════
     v678b — 라디오 5테마 재생 · 곡 이름이면 유튜브 모니터로 (사장님 #103591·#103596)
       · "조용한 팝송"(주로한/잔잔한/조용한 음악…), 트로트, 드라이브, 7080,
         케이팝 → 라디오 칸(20번 · 라디오·음악)이 닫혀 있으면 [켜기]를 알아서
         누르고 그 테마를 즉시 골라 재생
       · "OO 틀어 줘 / OO 노래 틀어 줘 / OO 들려 줘" — 라디오 5테마에 없는
         가수·곡이면 라디오 소리를 멈추고 유튜브 모니터(3분할 상단)를 열어
         그 검색어로 찾은 첫 곡을 바로 재생
     ══════════════════════════════════════════════════════════════════════ */
  var THEMES = [
    { id: 'trot',  t: '트로트 · 뽕짝', sub: '국방FM · 트로트와 추억의 가요', station: '국방FM 100.1', hls: 1,
      url: 'https://mediaworks.dema.mil.kr/live_edge/audio.sdp/playlist.m3u8' },
    { id: 'drive', t: '드라이브 · 신나는 가요', sub: 'Big B Radio KPOP', station: 'Big B Radio #KPOP',
      url: 'https://antares.dribbcast.com/proxy/kpop?mp=/s' },
    { id: 'calm',  t: '잔잔한 팝송 · 올드팝', sub: 'Radio Paradise Mellow', station: 'Radio Paradise Mellow',
      url: 'https://stream.radioparadise.com/mellow-128' },
    { id: '7080',  t: '7080 음악', sub: 'NPO Radio 5 · 60~80년대 명곡', station: 'NPO Radio 5',
      url: 'https://icecast.omroep.nl/radio5-bb-mp3' },
    { id: 'kpop',  t: '20대 K-POP', sub: 'Only Hits K-POP · 24시간', station: 'Only Hits K-POP',
      url: 'https://kpop.onlyhit.us/play' }
  ];
  function themeById(id) {
    var list = THEMES;
    try { if (window.rkTvx && window.rkTvx.themes && window.rkTvx.themes.length) list = window.rkTvx.themes; } catch (e0) {}
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    for (var j = 0; j < THEMES.length; j++) if (THEMES[j].id === id) return THEMES[j];
    return null;
  }
  var RM = { theme: '', last: '', audio: null, hls: null, playing: false, connecting: false, blocked: false, err: '' };
  try { var _rkLastTheme = localStorage.getItem('rk_room_theme_v1'); if (_rkLastTheme) RM.last = _rkLastTheme; } catch (eRl) {}

  function pausePaneMedia() {
    try {
      var vs = $('rk-vs'); if (!vs) return;
      var vids = vs.querySelectorAll('video');
      for (var i = 0; i < vids.length; i++) { try { if (!vids[i].paused) vids[i].pause(); } catch (e0) {} }
      var ifs = vs.querySelectorAll('iframe');
      for (var j = 0; j < ifs.length; j++) {
        try { ifs[j].contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch (e1) {}
      }
    } catch (e2) {}
  }
  function killThemeAudio() {
    try { if (RM.hls) { RM.hls.destroy(); RM.hls = null; } } catch (e0) {}
    if (RM.audio) {
      var a = RM.audio; RM.audio = null;
      try { a.onplaying = a.onpause = a.onwaiting = a.onstalled = a.onerror = a.onended = null; } catch (e1) {}
      try { a.pause(); } catch (e2) {}
      try { a.muted = true; a.removeAttribute('src'); a.load(); } catch (e3) {}
    }
    RM.playing = false; RM.connecting = false; RM.blocked = false;
  }
  function stopTheme(keepChoice) {
    killThemeAudio();
    RM.err = '';
    if (!keepChoice) RM.theme = '';
    paintMusicUI();
  }
  function pauseTheme() {
    var a = RM.audio;
    if (a && RM.playing) { try { a.pause(); } catch (e0) {} }
    RM.playing = false; RM.connecting = false;
    paintMusicUI();
  }
  function loadHls(cb) {
    if (window.Hls) { cb(true); return; }
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.onload = function () { cb(!!window.Hls); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }
  function themePlayReject(a, err) {
    if (RM.audio !== a) return;
    RM.connecting = false;
    var nm = (err && err.name) || '';
    if (nm === 'NotAllowedError' || nm === 'AbortError') { RM.blocked = true; RM.playing = false; RM.err = ''; }
    else if (nm === 'NotSupportedError') { RM.playing = false; RM.err = '이 방송은 지금 재생이 안 돼요.'; }
    else { RM.playing = false; RM.err = '지금 연결이 잘 안 돼요 — 잠시 뒤 다시 눌러 주세요.'; }
    paintMusicUI();
  }
  function playTheme(id, silent) {
    var th = themeById(id);
    if (!th) return false;
    try { if (typeof window.rkRadStop === 'function') window.rkRadStop(true); } catch (eR0) {}
    try { if (typeof window.rkTvxHalt === 'function') window.rkTvxHalt(); } catch (eR1) {}
    pausePaneMedia();
    killThemeAudio();
    RM.theme = th.id; RM.last = th.id; RM.err = '';
    try { localStorage.setItem('rk_room_theme_v1', th.id); } catch (eR2) {}
    var a = null;
    try { a = new Audio(); } catch (eR3) { RM.err = '이 브라우저에서는 소리를 낼 수 없어요.'; paintMusicUI(); return false; }
    a.preload = 'auto'; a.volume = 0.9;
    RM.audio = a; RM.connecting = true; RM.playing = false; RM.blocked = false; RM.at = Date.now();
    a.onplaying = function () { if (RM.audio === a) { RM.connecting = false; RM.playing = true; RM.blocked = false; RM.err = ''; paintMusicUI(); } };
    a.onpause = function () { if (RM.audio === a) { RM.playing = false; paintMusicUI(); } };
    a.onwaiting = function () { if (RM.audio === a) { RM.connecting = true; paintMusicUI(); } };
    a.onerror = function () { if (RM.audio === a) { RM.connecting = false; RM.playing = false; RM.err = '연결이 끊겼어요 — 다시 눌러 주세요.'; paintMusicUI(); } };
    var isHls = !!th.hls || /\.m3u8(\?|$)/i.test(String(th.url || ''));
    var native = false;
    try { native = !!(a.canPlayType && a.canPlayType('application/vnd.apple.mpegurl')); } catch (eCT) {}
    if (isHls && !native) {
      loadHls(function (ok) {
        if (RM.audio !== a) return;
        if (!ok || !window.Hls || !window.Hls.isSupported()) { RM.connecting = false; RM.err = '지금 연결이 잘 안 돼요 — 잠시 뒤 다시 눌러 주세요.'; paintMusicUI(); return; }
        try {
          var h = new window.Hls({ enableWorker: true, maxBufferLength: 15, liveSyncDurationCount: 3 });
          RM.hls = h;
          h.on(window.Hls.Events.MANIFEST_PARSED, function () {
            if (RM.audio !== a) return;
            var pr = a.play();
            if (pr && pr.catch) pr.catch(function (er) { themePlayReject(a, er); });
          });
          h.on(window.Hls.Events.ERROR, function (ev, d) {
            if (RM.audio === a && d && d.fatal) { RM.connecting = false; RM.playing = false; RM.err = '연결이 끊겼어요 — 다시 눌러 주세요.'; paintMusicUI(); }
          });
          h.loadSource(th.url); h.attachMedia(a);
        } catch (eH) { RM.connecting = false; RM.err = '재생할 수 없어요.'; paintMusicUI(); }
      });
    } else {
      try { a.src = th.url; } catch (eS) {}
      try {
        var p = a.play();
        if (p && p.catch) p.catch(function (er) { themePlayReject(a, er); });
      } catch (eP) { themePlayReject(a, null); }
    }
    paintMusicUI();
    if (!silent) { try { if (window.setToast) window.setToast(th.t + ' — 라디오 재생을 시작합니다.'); } catch (eT) {} }
    return true;
  }
  function toggleThemePlay() {
    var a = RM.audio;
    if (a && RM.playing) { try { a.pause(); } catch (e0) {} RM.playing = false; paintMusicUI(); return true; }
    if (a && RM.theme) {
      RM.blocked = false; RM.err = ''; RM.connecting = true; paintMusicUI();
      try {
        var p = a.play();
        if (p && p.catch) p.catch(function (er) { themePlayReject(a, er); });
      } catch (e1) { themePlayReject(a, null); }
      return true;
    }
    return playTheme(RM.theme || RM.last || 'calm', true);
  }
  function themeVolStep(dir) {
    var a = RM.audio;
    if (a) {
      var v = Math.max(0.1, Math.min(1, Math.round(((a.volume || 0.9) + (dir > 0 ? 0.1 : -0.1)) * 10) / 10));
      try { a.volume = v; } catch (e0) {}
      try { if (window.setToast) window.setToast('라디오 음량 ' + Math.round(v * 100) + '%'); } catch (e1) {}
      return paintMusicUI(true);
    }
    try { if (typeof window.rkRadVolStep === 'function') window.rkRadVolStep(dir); } catch (e2) {}
    return false;
  }

  /* ── 라디오 칸 안쪽 UI (테마 5 · 방송국 6 · 재생/정지/음량) ───────────── */
  var ST_PICK = [['old', '7080 올드팝'], ['bigb', '한국 가요'], ['kpop24', '최신 K-POP'],
    ['pop', '드라이브 팝송'], ['jazz', '재즈'], ['cls', '클래식']];
  function stationList() {
    try { if (typeof RK_RAD_STATIONS !== 'undefined' && RK_RAD_STATIONS) return RK_RAD_STATIONS; } catch (e0) {}
    return [];
  }
  function stationName(id) {
    var l = stationList();
    for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return String(l[i].name || '').split(' · ')[0];
    for (var j = 0; j < ST_PICK.length; j++) if (ST_PICK[j][0] === id) return ST_PICK[j][1];
    return id;
  }
  function radState() {
    try { if (typeof window.rkRadio === 'object' && window.rkRadio) return window.rkRadio; } catch (e0) {}
    try { if (typeof rkRadio === 'object' && rkRadio) return rkRadio; } catch (e1) {}
    return null;
  }
  function musicUIHtml() {
    var th = '', i;
    for (i = 0; i < THEMES.length; i++) th += '<button type="button" class="rkt-chip" data-rkt-theme="' + esc(THEMES[i].id) + '">' + esc(THEMES[i].t) + '</button>';
    var st = '';
    for (i = 0; i < ST_PICK.length; i++) st += '<button type="button" class="rkt-chip gray" data-rkt-st="' + esc(ST_PICK[i][0]) + '">' + esc(ST_PICK[i][1]) + '</button>';
    return '<div class="vt-pad rkt-pad">'
      + '<div class="rkt-now"><b data-rkt="ttl">라디오 · 음악</b><span data-rkt="sub">테마를 누르거나 말로 불러 주세요</span></div>'
      + '<div class="rkt-row">'
      + '<button type="button" class="rkt-btn" data-rkt-act="toggle" data-rkt="tg">재생</button>'
      + '<button type="button" class="rkt-btn gray" data-rkt-act="stop">정지</button>'
      + '<button type="button" class="rkt-btn gray" data-rkt-act="vup" aria-label="음량 키우기">+</button>'
      + '<button type="button" class="rkt-btn gray" data-rkt-act="vdn" aria-label="음량 줄이기">−</button>'
      + '</div>'
      + '<div class="rkt-list" data-rkt="themes">' + th + '</div>'
      + '<div class="rkt-list" data-rkt="stations">' + st + '</div>'
      + '</div>';
  }
  function musicState() {
    var r = radState();
    var th = RM.theme ? themeById(RM.theme) : null;
    if (th && (RM.audio || RM.connecting || RM.blocked || RM.err)) {
      return {
        src: 'theme', id: th.id, title: th.t,
        sub: th.sub + ' · ' + (RM.playing ? '재생 중' : (RM.connecting ? '연결 중…' : (RM.blocked ? '재생을 한 번 눌러 주세요' : (RM.err || '일시정지')))),
        playing: RM.playing, connecting: RM.connecting
      };
    }
    if (r && r.id && r.playing) {
      return { src: 'station', id: r.id, title: stationName(r.id), sub: '방송국 · 재생 중', playing: true, connecting: false };
    }
    var lt = RM.last ? themeById(RM.last) : null;
    return { src: '', id: '', title: '라디오 · 음악',
      sub: lt ? ('마지막 — ' + lt.t + ' (테마를 누르거나 말로 불러 주세요)') : '테마를 누르거나 말로 불러 주세요',
      playing: false, connecting: false };
  }
  function paintMusicUI() {
    var pane = $('vs-tv-radio'); if (!pane) return false;
    var root = pane.querySelector('.rkt-pad'); if (!root) return false;
    var m = musicState(), r = radState();
    var ttl = root.querySelector('[data-rkt="ttl"]'), sub = root.querySelector('[data-rkt="sub"]'), tg = root.querySelector('[data-rkt="tg"]');
    if (ttl) ttl.textContent = m.title;
    if (sub) sub.textContent = m.sub || '';
    if (tg) tg.textContent = m.playing ? '일시정지' : ((RM.audio && RM.theme) ? '다시 재생' : '재생');
    var chips = root.querySelectorAll('[data-rkt-theme]');
    for (var i = 0; i < chips.length; i++) {
      var onT = !!(m.src === 'theme' && chips[i].getAttribute('data-rkt-theme') === m.id && (m.playing || m.connecting));
      chips[i].setAttribute('data-on', onT ? '1' : '0');
    }
    var sc = root.querySelectorAll('[data-rkt-st]');
    for (var j = 0; j < sc.length; j++) {
      var onS = !!(r && r.playing && sc[j].getAttribute('data-rkt-st') === r.id);
      sc[j].setAttribute('data-on', onS ? '1' : '0');
    }
    return true;
  }
  function enhanceMusicUI() {
    var pane = $('vs-tv-radio');
    if (!pane || pane.hidden) return false;
    try { var cs = getComputedStyle(pane); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } catch (e0) {}
    var b = pane.querySelector('.vs-tv-bd');
    if (!b) return false;
    if (b.querySelector('.vs-off')) return false;      /* 닫힌 칸(플레이스홀더)은 건드리지 않는다 */
    if (!b.querySelector('.rkt-pad')) {
      b.innerHTML = musicUIHtml();
      if (!b.__rktBound) {
        b.__rktBound = 1;
        b.addEventListener('click', function (ev) {
          var t = ev.target && ev.target.closest ? ev.target.closest('[data-rkt-theme],[data-rkt-st],[data-rkt-act]') : null;
          if (!t) return;
          ev.preventDefault(); ev.stopPropagation();
          var th = t.getAttribute('data-rkt-theme');
          if (th) { playTheme(th); return; }
          var stid = t.getAttribute('data-rkt-st');
          if (stid) {
            stopTheme(true);
            try { if (typeof window.rkRadPick === 'function') window.rkRadPick(stid); } catch (e1) {}
            setTimeout(paintMusicUI, 120);
            setTimeout(paintMusicUI, 700);
            return;
          }
          var act = t.getAttribute('data-rkt-act');
          if (act === 'toggle') {
            if (radState() && radState().id && !RM.theme) { try { window.rkRadToggle(); } catch (e2) {} setTimeout(paintMusicUI, 120); return; }
            toggleThemePlay(); return;
          }
          if (act === 'stop') {
            stopTheme();
            try { if (typeof window.rkRadStop === 'function') window.rkRadStop(true); } catch (e3) {}
            try { if (window.setToast) window.setToast('라디오를 멈췄어요.'); } catch (e4) {}
            setTimeout(paintMusicUI, 120);
            return;
          }
          if (act === 'vup') { themeVolStep(1); return; }
          if (act === 'vdn') { themeVolStep(-1); return; }
        });
      }
    }
    paintMusicUI();
    return true;
  }

  /* 라디오 칸을 연다 — 닫힌 칸이면 [켜기]를 눌러 다시 열고 위 한 칸으로 올린다 */
  function paneVisible(app) {
    var p = $('vs-tv-' + app);
    if (!p || p.hidden) return false;
    try { var cs = getComputedStyle(p); return cs.display !== 'none' && cs.visibility !== 'hidden'; } catch (e0) { return true; }
  }
  function ensureRadioPane(cb) {
    var pane = $('vs-tv-radio'), offBtn = null;
    try { offBtn = (pane && pane.querySelector('.vs-off [data-vsopen="radio"]')) || document.querySelector('.vs-off [data-vsopen="radio"]'); } catch (e0) {}
    var st0 = st(), offList = (st0 && st0.off) || [];
    var closed = (offList.indexOf('radio') >= 0) || !!(pane && pane.querySelector('.vs-off'));
    var shown = paneVisible('radio');
    if (closed && offBtn) { try { offBtn.click(); } catch (e1) {} }        /* 닫힌 칸 → [켜기] 자동 */
    else if (!shown) {
      try { if (window.rkTvOpenSlot) window.rkTvOpenSlot('radio', {}); else if (window.rkTvOpen) window.rkTvOpen('radio', {}); } catch (e2) {}
    }
    setTimeout(function () {
      try { if (!rebuildPane('radio')) { try { if (window.rkTvOpen) window.rkTvOpen('radio', {}); } catch (eR3) {} } } catch (eR4) {}
      try { closeAllExcept('radio'); } catch (e3) {}
      setTimeout(function () {
        try { if (window.rkSplit && window.rkSplit.one) window.rkSplit.one('radio'); else if (window.rkTvSolo) window.rkTvSolo('radio'); } catch (e4) {}
        setTimeout(function () {
          try { closeAllExcept('radio'); enhanceMusicUI(); } catch (e5) {}
          try { if (cb) cb(); } catch (e6) {}
        }, 160);
      }, 100);
    }, closed ? 170 : 70);
  }

  /* ── 말 해석: 라디오 테마 · 곡 요청 ───────────────────────────────────── */
  function themeOf(raw) {
    var s = norm(fixStt(raw));
    if (!s) return '';
    if (/(드라이브|운전|주행|일상)모드/.test(s)) return '';
    if (/(트로트|뽕짝|뽕작|뽕짝|트롯|국방fm)/.test(s)) return 'trot';
    if (/(7080|칠공팔공|70년대80년대|추억의명곡|추억의가요|추억의올드팝|올드팝)/.test(s)) return '7080';
    if (/(케이팝|케이폽|k-?pop)/.test(s) || /20대(케이팝|노래|음악|가요|팝)/.test(s)) return 'kpop';
    if (/(드라이브|신나는가요|신나는음악|신나는노래|신나는팝|달리는길)/.test(s)) return 'drive';
    if (/(잔잔한|잔잔하게|조용한|조용하게|주로한|주로하게|잔전한|조융한|차분한)(팝송|팝|음악|노래|가요|멜로)/.test(s)) return 'calm';
    if (/(팝송|멜로우|mellow|어쿠스틱|로파이|lo-?fi|카페음악)/.test(s)) return 'calm';
    return '';
  }
  function isRadioPlayCmd(s) {
    if (/(빼고|말고|지워|닫아|꺼|꺼줘|치워|없애|크게|확대|전체화면|풀스크린|만보여|만켜|만틀어|끄고|볼륨|음량|소리|키워|줄여)/.test(s)) return false;
    if (/^(라디오|음악방송|음악|노래)(를|좀|틀어|켜)*$/.test(s)) return true;
    if (/^(라디오|음악방송|음악|노래)(를|좀)?(켜|켜줘|켜주세요|켜봐|틀어|틀어줘|틀어주세요|틀어봐|틀자|재생|재생해|재생해줘|시작|시작해|보여|보여줘|열어|열어줘|해|해줘)$/.test(s)) return true;
    if (/^(틀어|틀어줘|틀어주세요|틀어봐|재생해|재생해줘)$/.test(s)) return true;
    return false;
  }
  var SONG_NOT = /(카메라|캠|사진|촬영|위치|지도|내비|주소|어디|씨씨티비|cctv|도로|교통|날씨|기상|동의서|계산서|세금|명함|문서|서류|견적|요금|청구|정산|라이드|쿠팡|설명서|안내서|사용법|매뉴얼|번역|통역|관제|배차|광고|전화|문자|메시지|네이버|검색|화면|창|알림|소리|음량|볼륨|목소리|글씨|쪽지|손글씨|운전|티비|통화|동영상|뉴스|실시간|노선|버스|기차|상담)/;
  var SONG_GENERIC = /^(영상|동영상|뮤비|뮤직비디오|노래|음악|곡|라디오|음악방송|유튜브|유투브|티비|tv|틀어|틀어줘|노래좀|음악좀|노래를|그거|저거|이거|하나|한곡|노래한곡)$/;
  function songRequest(raw) {
    var orig = String(raw == null ? '' : raw).trim();
    if (!orig) return '';
    var s = norm(orig);
    if (!/(틀어|들려|재생|불러|플레이|play)/i.test(s)) return '';
    if (SONG_NOT.test(s)) return '';
    var t = orig.replace(/^\s*(?:레키야|레키|렉키야|렉키|렉카야|레카야|레카|네키야|네키|내키야|내키|래키야|래키|리키야|리키|레끼야|레끼|렉끼|백희야|백희|백기야|배기야|내거야|내꺼야)\s*/, '');
    t = t.replace(/^\s*(?:라디오|유튜브|유투브|youtube|티비|tv)\s*(?:에서|로|에|의)?\s*/i, '');
    t = t.replace(/\s*(?:한번|좀|제발|빨리|지금|바로|하나)?\s*(?:틀어\s*줘|틀어\s*주세요|틀어\s*줘요|틀어\s*봐|틀어|들려\s*줘|들려\s*주세요|들려\s*봐|들려|재생해\s*줘|재생해\s*주세요|재생해|재생|불러\s*줘|불러\s*주세요|불러|플레이)\s*$/i, '');
    t = t.replace(/^(?:틀어\s*줘|틀어|들려\s*줘|들려|재생해\s*줘|재생해|재생)\s*/i, '');
    t = t.replace(/\s*(?:노래|음악|곡|영상|뮤비)\s*$/, '');
    t = t.replace(/["'“”‘’「」『』]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t || norm(t).length < 2) return '';
    if (SONG_GENERIC.test(norm(t))) return '';
    return t.slice(0, 60);
  }

  function watchYtFirst(q) {
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (!vsRoom()) { clearInterval(timer); return; }
      var pane = $('vs-tv-youtube');
      var cards = (pane && !pane.hidden) ? pane.querySelectorAll('.vt-yt-card') : [];
      if (cards.length) {
        var pick = null;
        for (var i = 0; i < cards.length; i++) { if (!cards[i].querySelector('em.nb')) { pick = cards[i]; break; } }
        clearInterval(timer);
        try { (pick || cards[0]).click(); } catch (e0) {}
        setTimeout(function () {
          try { if (window.rkSplit && window.rkSplit.one) window.rkSplit.one('youtube'); } catch (e1) {}
          setTimeout(function () {
            var p = $('vs-tv-youtube'), pl = p ? p.querySelector('#vt-yt-play') : null;
            if (pl && pl.querySelector('.vt-yt-blocked')) tell("그 영상은 앱 안에서 재생이 막혀 있어요 — 화면의 [새 창으로 열기]를 눌러 주세요.");
            else if (pl && pl.querySelector('iframe')) tell("유튜브에서 찾았어요. 혹시 소리가 안 나오면 재생 단추를 한 번 눌러 주세요.");
          }, 900);
        }, 380);
        return;
      }
      if (tries >= 45) {
        clearInterval(timer);
        var pt = $('vs-tv-youtube'), nt = pt ? pt.querySelector('.vt-note') : null;
        if (nt && /없습니다|안 됩니다|잘 안/.test(nt.textContent || '')) tell("유튜브에서 '" + q + "'을(를) 찾지 못했어요 — 다른 이름으로 말해 주세요.");
      }
    }, 300);
  }
  function playSongOnYoutube(q) {
    q = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!q) return false;
    stopTheme();
    try { if (typeof window.rkRadStop === 'function') window.rkRadStop(true); } catch (e0) {}
    try { if (typeof window.rkTvxHalt === 'function') window.rkTvxHalt(); } catch (e1) {}
    pausePaneMedia();
    if (!vsRoom()) {
      try {
        if (typeof window.rkYtOpen === 'function' && window.rkYtOpen({ q: q })) {
          tell("유튜브에서 '" + q + "' 찾아서 틀어 드릴게요.");
          return true;
        }
      } catch (e2) {}
      return false;
    }
    tell("라디오를 멈추고, 유튜브에서 '" + q + "' 찾아 첫 곡을 틀어 드릴게요.");
    try { if (contentApps().indexOf('youtube') >= 0) window.rkTvClose('youtube'); } catch (e3) {}
    setTimeout(function () {
      try {
        closeAllExcept('youtube');
        var r = null;
        try { if (window.rkTvOpenSlot) r = window.rkTvOpenSlot('youtube', { q: q }); } catch (e4) {}
        if (!r) { try { window.rkTvOpen('youtube', { q: q }); } catch (e5) {} }
        setTimeout(function () { try { closeAllExcept('youtube'); } catch (e6) {} }, 120);
        setTimeout(function () { try { if (window.rkSplit && window.rkSplit.one) window.rkSplit.one('youtube'); } catch (e7) {} }, 200);
        setTimeout(function () { try { closeAllExcept('youtube'); } catch (e8) {} }, 560);
        watchYtFirst(q);
      } catch (e9) {}
    }, 90);
    return true;
  }

  function musicCmd(raw) {
    var orig = String(raw == null ? '' : raw).trim();
    if (!orig) return null;
    var s = norm(fixStt(orig));
    if (!s) return null;
    /* ① 라디오 5테마 (트로트·드라이브·잔잔한 팝송·7080·케이팝) */
    var thId = themeOf(orig);
    if (thId) {
      var th = themeById(thId);
      var go = function () {
        ensureRadioPane(function () {
          enhanceMusicUI();
          playTheme(thId);
          tell('라디오에서 ' + (th ? th.t : '음악') + ' 틀어 드릴게요.');
        });
      };
      if (!vsRoom()) {
        try { if (window.rkVsOpen) window.rkVsOpen(); } catch (eR) {}
        setTimeout(function () { if (vsRoom()) go(); }, 900);
        return true;
      }
      go();
      return true;
    }
    /* ② 라디오·음악만 말함 (테마 없이) */
    if (isRadioPlayCmd(s)) {
      var playWord = /(틀어|켜|재생|시작|들려|불러)/.test(s);
      var goRadio = function () { ensureRadioPane(function () {
        enhanceMusicUI();
        if (playWord) {
          if (!RM.playing && !RM.connecting) playTheme(RM.theme || RM.last || 'calm', true);
          var th2 = themeById(RM.theme || RM.last || 'calm');
          tell('라디오에서 ' + (th2 ? th2.t : '음악') + ' 틀어 드릴게요.');
        } else if (!RM.playing && !RM.connecting) {
          tell('라디오·음악 칸을 열었어요. 듣고 싶은 테마를 말하거나 눌러 주세요.');
        }
      }); };
      if (!vsRoom()) {
        try { if (window.rkVsOpen) window.rkVsOpen(); } catch (eR2) {}
        setTimeout(function () { if (vsRoom()) goRadio(); }, 900);
        return true;
      }
      goRadio();
      return true;
    }
    /* ③ 가수·곡 이름 → 유튜브 모니터 */
    var q = songRequest(orig);
    if (q) { if (playSongOnYoutube(q)) return true; }
    return null;
  }

  /* ── 닫힌 칸(플레이스홀더) 다시 열면 내용부터 다시 그린다 ───────────────
     한 번 닫았던 칸은 껍데기에 data-built 가 남아 있어, 다시 열어도 «이 칸을
     닫았습니다» 빈 상자가 그대로 남았다(사장님 17:57 캡처). 껍데기를 비우고
     그 칸을 한 번 더 열어 실제 내용(라디오 테마·검색·지도…)을 그리게 한다. */
  function rebuildPane(app) {
    var p = $('vs-tv-' + app); if (!p) return false;
    var b = p.querySelector('.vs-tv-bd'); if (!b) return false;
    if (!b.querySelector('.vs-off')) return true;
    try { b.removeAttribute('data-built'); } catch (e0) {}
    b.innerHTML = '';
    try { if (window.rkTvOpen) window.rkTvOpen(app, {}); } catch (e1) {}
    return !b.querySelector('.vs-off');
  }
  var FP_TRIES = {};

  /* ── 닫힌 칸이 방에서 자리를 차지하지 않게 — 내용 복구 → 안 되면 닫고 2분할 ── */
  function fixClosedPanes() {
    var v = vsRoom(); if (!v) return;
    var wall = $('vs-wall'); if (!wall) return;
    var layAttr = v.getAttribute('data-rklay') || '';
    if (layAttr === 'ch4') return;                    /* 4채널은 운전 모드 그대로 */
    var kids = wall.children, bad = [];
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
      if (el.classList.contains('rk-extra')) continue;
      var app = el.getAttribute('data-app');
      if (!app || app === 'main' || app === 'cam') continue;
      if (el.hidden) continue;
      try { if (getComputedStyle(el).display === 'none') continue; } catch (e0) {}
      if (!el.querySelector('.vs-off')) continue;
      try { var r = el.getBoundingClientRect(); if (r.height < 24) continue; } catch (e1) {}
      bad.push(app);
    }
    if (!bad.length) return;
    var retry = [];
    for (var j = 0; j < bad.length; j++) {
      var app2 = bad[j], n = FP_TRIES[app2] || 0;
      if (n < 1) { FP_TRIES[app2] = n + 1; if (!rebuildPane(app2)) retry.push(app2); continue; }
      FP_TRIES[app2] = 0;
      try { window.rkTvClose(app2); } catch (e2) {}
    }
    setTimeout(function () {
      try { if (window.rkSplit && window.rkSplit.apply) window.rkSplit.apply(); } catch (e3) {}
      if (!contentApps().length) { try { backToTwoRoom(); } catch (e4) {} }
    }, 220);
  }
  /* ── 레키 칸이 사라진 빈 방을 되살린다 ──────────────────────────────────
     라디오(20번) 칸은 5페이지(운전)에 있어, 그 칸을 닫으면 5페이지에 레키 칸이
     없어 위아래가 텅 빈 2분할이 된다 → 1페이지(레키)로 되돌리고 2분할 복귀. */
  function ensureRoomHome() {
    var v = vsRoom(); if (!v) return;
    var mp = $('vs-tv-main');
    var mainShown = false;
    if (mp && !mp.hidden) { try { mainShown = getComputedStyle(mp).display !== 'none'; } catch (e0) { mainShown = true; } }
    if (mainShown) return;
    var stv = st() || {};
    if (stv.solo) return;                    /* 한 칸 확대 중이면 정상 */
    if (contentApps().length) return;         /* 다른 칸이 떠 있으면 정상 */
    try { if (window.rkTvOpen) window.rkTvOpen('main', {}); } catch (e1) {}
    setTimeout(function () {
      try { if (window.rkSplit && window.rkSplit.two) window.rkSplit.two(); } catch (e2) {}
      try { if (window.rkSplit && window.rkSplit.apply) window.rkSplit.apply(); } catch (e3) {}
    }, 120);
  }

  /* 라디오 칸이 화면에서 사라지면 소리도 멈춘다(안 보이는 소리 방지) */
  function watchRadioPane() {
    var pane = $('vs-tv-radio');
    var visible = false;
    if (pane && !pane.hidden) {
      try { var cs = getComputedStyle(pane); visible = cs.display !== 'none' && cs.visibility !== 'hidden'; } catch (e0) {}
    }
    if (!visible) {
      /* 방금 튼 테마가 화면 배치를 기다리는 사이 꺼지지 않게 3초 여유를 둔다 */
      if (Date.now() - (RM.at || 0) < 3000) return;
      if (RM.playing || RM.connecting) pauseTheme();
      return;
    }
    enhanceMusicUI();
  }
  setInterval(function () {
    try { watchRadioPane(); } catch (e0) {}
    try { fixClosedPanes(); } catch (e1) {}
    try { ensureRoomHome(); } catch (e2) {}
  }, 900);


  function contentApps() {
    var w = $('vs-wall'), out = [];
    if (!w) return out;
    var list = w.children;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
      if (el.classList.contains('rk-extra')) continue;
      if (el.getAttribute('data-app') === 'main') continue;
      if (el.hidden) continue;
      try { var cs = getComputedStyle(el); if (cs.display === 'none') continue; } catch (e) {}
      out.push(el.getAttribute('data-app'));
    }
    return out;
  }
  function st() { try { return window.rkTvState ? (window.rkTvState() || {}) : {}; } catch (e) { return {}; } }
  function lay() { var v = $('rk-vs'); return v ? (v.getAttribute('data-rklay') || '') : ''; }
  function isFull() { var v = $('rk-vs'); return !!(v && v.getAttribute('data-rkfull') === '1'); }

  /* 대상 화면 찾기 — 카메라·위치·지도·요금·계산서·CCTV·유튜브·네이버 … */
  var TARGETS = [
    ['cam',     /카메라|캠|사진|촬영/],
    ['map',     /위치|지도|내비|주소|어디/],
    ['doc',     /요금|계산서|표준|동의서|세금|명함|문서|서류|견적|청구표/],
    ['cctv',    /cctv|도로|교통상황|정체/],
    ['naver',   /네이버/],
    ['youtube', /유튜브|영상|유투브|노래|뮤직/],
    ['radio',   /라디오|음악방송/],
    ['wx',      /날씨|기상/],
    ['meet',    /관제|배차/],
    ['bill',    /청구|정산|라이드|쿠팡/],
    ['trans',   /통역|번역/],
    ['guide',   /설명서|안내서|사용법|이용안내|매뉴얼/],
    ['traffic', /교통정보|교통/],
    ['ads',     /광고/]
  ];
  function targetApp(t) {
    for (var i = 0; i < TARGETS.length; i++) if (TARGETS[i][1].test(t)) return TARGETS[i][0];
    return '';
  }
  var NAMES = { cam: '현장 카메라', map: '실시간 위치', doc: '요금·서류', cctv: 'CCTV', naver: '네이버 검색',
    youtube: '유튜브', radio: '라디오', wx: '날씨', meet: '물류 관제', bill: '청구·정산', trans: '통역',
    guide: '설명서', traffic: '교통정보', ads: '광고' };

  function closeAllExcept(keep) {
    var c = contentApps();
    for (var i = 0; i < c.length; i++) {
      if (c[i] === keep) continue;
      try { window.rkTvClose(c[i]); } catch (e) {}
    }
  }
  function ensureOpen(app) {
    if (contentApps().indexOf(app) >= 0) return;
    try { if (window.rkTvOpenSlot) { if (window.rkTvOpenSlot(app, {})) return; } } catch (e0) {}
    try { if (window.rkTvOpen) window.rkTvOpen(app, {}); } catch (e1) {}
  }

  /* 카메라 칸은 분할 정리(tuck)가 «카메라를 끄는» 규칙 때문에 방금 연 칸도
     닫아 버린다 — 한 번 더 열어 자리를 잡게 한다(사장님 #103224 계열 빈 화면 방지) */
  function keepAlive(app, left) {
    if (!app) return;
    setTimeout(function () {
      var p = $('vs-tv-' + app);
      var offs = ((st() || {}).off) || [];
      var vis = !!(p && !p.hidden);
      try { if (vis) { var cs = getComputedStyle(p); vis = cs.display !== 'none'; } } catch (e0) {}
      if (vis && offs.indexOf(app) < 0) return;
      try { if (window.rkTvOpen) window.rkTvOpen(app, {}); } catch (e1) {}
      try { if (window.rkSplit && window.rkSplit.one) window.rkSplit.one(app); } catch (e2) {}
      if (left > 1) keepAlive(app, left - 1);
    }, left > 1 ? 300 : 620);
  }

  /* 한 화면만 남기기 — mode: 'one'(상단 1화면+아래 레키|나 3분할) / 'solo'(1채널 확대) / 'full'(전체화면) */
  function onlyScreen(app, mode) {
    if (!app) return false;
    try { if (mode === 'one' && window.rkSplit && window.rkSplit.one) window.rkSplit.one(app); } catch (e00) {}
    closeAllExcept(app);
    ensureOpen(app);
    closeAllExcept(app);          /* 새로 연 뒤 한 번 더 정리(열면서 딸려 온 칸) */
    setTimeout(function () {
      try {
        if (mode === 'full' || mode === 'solo') {
          if (typeof window.rkSplitSolo === 'function') window.rkSplitSolo(app);
          var s = st();
          if (mode === 'full') {
            if (s.solo === app && !isFull()) { try { window.rkSplitSolo(app); } catch (e0) {} }
            setTimeout(function () { if (!isFull() && typeof window.rkSplitSolo === 'function' && st().solo === app) { try { window.rkSplitSolo(app); } catch (e1) {} } }, 220);
          }
        } else {
          try { if (window.rkSplit && window.rkSplit.one) window.rkSplit.one(app); } catch (e2) {}
        }
      } catch (e) {}
    }, 60);
    setTimeout(function () { closeAllExcept(app); }, 480);
    keepAlive(app, 2);
    return true;
  }

  function backToTwoRoom() {
    try { if (typeof window.rkBackToTwo === 'function') { window.rkBackToTwo(); return true; } } catch (e) {}
    closeAllExcept('');
    try { if (window.rkSplit && window.rkSplit.two) window.rkSplit.two(); } catch (e2) {}
    return true;
  }

  /* ── 읽어 주기 (#103392) ─────────────────────────────────────────────── */
  function activeBox() {
    var v = vsRoom();
    if (!v) return null;
    var f = v.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
    if (f && !f.hidden) return f;
    var apps = contentApps();
    if (apps.length) {
      var p = v.querySelector('#vs-wall > .vs-tv[data-app="' + apps[apps.length - 1] + '"]');
      if (p) return p;
    }
    var open = null;
    var all = document.querySelectorAll('[role="dialog"], .sheet, [id$="-sheet"], [class*="-sheet"]');
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e.hidden) continue;
      try { var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; var r = e.getBoundingClientRect(); if (r.width > 120 && r.height > 120) open = e; } catch (x) {}
    }
    return open || v.querySelector('.vs-talk') || v;
  }
  function readAloud() {
    var box = activeBox();
    var txt = box ? String(box.innerText || box.textContent || '') : '';
    txt = txt.replace(/\s+/g, ' ').trim();
    if (!txt) { tell('지금 화면에는 읽어 드릴 글이 없어요.'); return; }
    if (txt.length > 360) txt = txt.slice(0, 360) + '…';
    sayBub('화면 글을 읽어 드릴게요. ' + txt);
    speakNow('화면 글을 읽어 드릴게요. ' + txt);
  }

  /* ── 빠진 칸 점검 (#103403) ──────────────────────────────────────────── */
  function checkMissing() {
    var box = activeBox();
    if (!box) { tell('지금 화면에서 점검할 서류를 찾지 못했어요. 문서를 먼저 열어 주세요.'); return; }
    var fs = box.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select');
    var miss = [], n = 0;
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      try {
        var r = f.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        if (f.disabled || f.readOnly) continue;
      } catch (e0) { continue; }
      n++;
      if (String(f.value || '').trim()) continue;
      var lab = '';
      try {
        var lb = f.closest('label');
        if (lb) { var sp = lb.querySelector('span,b'); if (sp) lab = sp.textContent; }
        if (!lab) lab = f.getAttribute('aria-label') || f.getAttribute('placeholder') || '';
      } catch (e1) {}
      lab = String(lab || '').replace(/\s+/g, ' ').trim();
      if (lab && lab.length > 16) lab = lab.slice(0, 16);
      if (lab && miss.indexOf(lab) < 0) miss.push(lab);
    }
    if (!n) { tell('지금 화면에서 점검할 입력칸을 찾지 못했어요. 서류를 연 뒤 다시 물어봐 주세요.'); return; }
    if (!miss.length) { tell('지금 화면에 비어 있는 칸은 없어요. 빠진 것 없이 다 채워져 있어요.'); return; }
    tell(miss.slice(0, 6).join(', ') + ' 부분이 빠진 것 같아요! 그 부분을 체크해 주세요.');
  }

  /* ── 명령 해석 ───────────────────────────────────────────────────────── */
  function roomCmd(raw) {
    /* ⓪ 라디오 테마 재생 · 곡 이름이면 유튜브로 (#103591·#103596) */
    try { var mc = musicCmd(raw); if (mc === true) return true; } catch (eMusic) {}
    if (!vsRoom()) return null;
    var s = norm(fixStt(raw));
    if (!s) return null;

    /* ① 읽어 줘 */
    if (/(읽어|낭독|소리로읽)/.test(s) && /(글로|글|이거|화면|내용|문서|카드|결과|뭐라고|뭐라|적혀|써있|읽어)/.test(s)) { readAloud(); return true; }

    /* ② 빠진 거 없어? */
    if (/(빠진거|빠진것|빠진부분|빠졌|빠뜨|누락|빈칸|비어있|비었|제대로됐|다채웠|다썼)/.test(s) && !/(크게|지워|닫아)/.test(s)) {
      if (/(없|있|확인|체크|봐|줘|됐|썼|채웠|빠|물어)/.test(s)) { checkMissing(); return true; }
    }

    /* ③ 4채널은 명시했을 때만 */
    if (/(4채널|사채널|네채널|4분할|사분할|여러개띄워|여러개보여|여러개열어|채널네개|네개띄워|4개띄워)/.test(s)
      && !/(빼고|말고|만남겨|만보여|만켜)/.test(s)) {
      try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e) {}
      tell('네, 4채널로 펼쳐 드릴게요.');
      return true;
    }

    var app = targetApp(s);
    var verbOnly = /(빼고|말고|제외하고|만남겨|만남기|만보여|만실행|만켜|만열어|만틀어|만띄워|하나만|이것만|요것만|이거만|요거만|그것만|그거만|저거만|따로|단독)/.test(s)
      || (/(만|만이|만요)$/.test(s) && s.length <= 14 && !/(지워|닫아|꺼|치워|없애)/.test(s));   /* "카메라만" */
    var bigW = /(크게|확대|전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉|전면|한화면|일화면|1화면|커지게|키워)/.test(s);
    var openW = /(보여|켜|열어|띄워|틀어|실행|볼래|보자|하자|남겨|꺼내)/.test(s);
    var clearAll = /(싹|모두|전부|다)(지워|지워줘|지워버려|닫아|닫아줘|꺼|꺼줘|치워|치워줘|없애|빼)|(화면|창|이것들|요것들|전부|싹)(다|싹|모두|전부)?(지워|닫아|꺼|치워)|둘만(얘기|이야기|대화)|우리둘만|그만볼래/;

    /* ④ 특정 화면 지정: "OO 빼고 다 지워 / OO만 남겨 / OO 크게" */
    if (app && (verbOnly || bigW)) {
      var mode = bigW ? (/전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉/.test(s) ? 'full' : 'solo') : 'one';
      onlyScreen(app, mode);
      if (mode === 'full') tell(NAMES[app] + '만 크게 — 전체화면으로 펼쳐 드릴게요.');
      else if (mode === 'solo') tell(NAMES[app] + '만 크게 펼쳐 드릴게요.');
      else tell(NAMES[app] + '만 남기고 나머지는 닫았어요.');
      return true;
    }

    /* ⑤ 대상 없는 전체 지움 — 싹 지워 → 둘만 얘기(2분할) */
    if (clearAll && !app) {
      backToTwoRoom();
      tell('네, 다 지우고 우리 둘만 얘기해요.');
      return true;
    }
    /* "딴 거 다 치워 / 나머지 다 꺼" → 지금 보고 있는 화면 하나만 남긴다 */
    if (/(딴거|다른거|나머지|나머지들|요거빼고|이거빼고)(다|모두|전부)?(치워|꺼|닫아|지워|빼)/.test(s)) {
      var fo = document.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
      var keep = fo ? fo.getAttribute('data-app') : (contentApps().slice(-1)[0] || '');
      if (keep) { onlyScreen(keep, 'one'); tell(NAMES[keep] || keep + ' 화면만 남겼어요.'); }
      else { backToTwoRoom(); tell('다 지우고 우리 둘만 얘기해요.'); }
      return true;
    }

    /* ⑥ 대상 없는 크게/전체화면 — 지금 보고 있는 화면 */
    if (bigW && !app && !/(글씨|소리|목소리|볼륨)/.test(s)) {
      var fo2 = document.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
      var tgt = fo2 ? fo2.getAttribute('data-app') : (contentApps().slice(-1)[0] || '');
      if (tgt) {
        var full = /전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉/.test(s) || bigW && /(전체|풀|꽉)/.test(s);
        var alreadySolo = (st().solo === tgt);
        onlyScreen(tgt, (full || alreadySolo) ? 'full' : 'solo');
        tell((NAMES[tgt] || '화면') + (full || alreadySolo ? ' 전체화면으로 펼쳐 드릴게요.' : ' 크게 펼쳐 드릴게요.'));
        return true;
      }
    }

    /* ⑦ 화면 1개 요청 (보여 줘/켜 줘/열어 줘…) — 4채널 자동 전환 금지, 그 칸 하나만 위에(3분할) */
    if (app && openW && !/(4채널|사채널|네채널|4분할)/.test(s)) {
      onlyScreen(app, 'one');
      tell(NAMES[app] + ' 화면을 위에 한 칸으로 펼쳐 드릴게요.');
      return true;
    }

    /* ⑧ 글씨 키우기 — 1화면 확대 안내 */
    if (/(글씨|글자).*(키워|크게|커)|안보여.*크게|글씨작/.test(s)) {
      var fo3 = document.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
      var tgt3 = fo3 ? fo3.getAttribute('data-app') : (contentApps().slice(-1)[0] || '');
      if (tgt3) { onlyScreen(tgt3, 'solo'); tell('글씨가 잘 보이게 화면을 크게 펼쳐 드릴게요.'); return true; }
    }
    return null;
  }

  /* ── rkSmartCmd 앞에 끼우기 ──────────────────────────────────────────── */
  function wrap() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkRoom678) return;
    var w = function (raw, from) {
      try { var r = roomCmd(raw); if (r === true) return true; } catch (e) {}
      return f.apply(this, arguments);
    };
    w.__rkRoom678 = 1;
    window.rkSmartCmd = w;
  }
  wrap();
  setInterval(wrap, 700);

  /* ── 권한이 꺼져 막힐 때 — 레키가 말로 안내 (#103243) ─────────────────── */
  var PERM = {
    cam: '카메라 권한이 꺼져 있어서 화면이 안 열려요! 오른쪽 위 메뉴에서 카메라를 허용하시거나, 화면의 폰 카메라 버튼을 눌러 주세요.',
    mic: '마이크 권한이 꺼져 있어요! 아래 글 입력칸이나 메뉴에서 마이크를 허용해 주세요.',
    geo: '위치 권한이 꺼져 있어서 현재 위치를 못 가져오고 있어요! 브라우저에서 위치 권한을 허용해 주세요.'
  };
  function permTell(kind) {
    var now = Date.now();
    PERM._t = PERM._t || {};
    var last = PERM._t[kind] || 0;
    if (now - last < 8000) return;          /* 같은 안내가 8초 안에 겹쳐 나가지 않게 */
    PERM._t[kind] = now;
    var tx = PERM[kind];
    if (!vsRoom()) { try { if (window.setToast) window.setToast(tx); } catch (e) {} }
    tell(tx);
  }
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      var g0 = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = function (c) {
        return g0(c).catch(function (err) {
          try {
            var nm = (err && (err.name || '')) || '';
            if (/NotAllowed|Permission/i.test(nm)) {
              var wantAudio = !!(c && c.audio), wantVideo = !!(c && c.video);
              if (wantVideo) permTell('cam');
              else if (wantAudio) permTell('mic');
            }
          } catch (e0) {}
          throw err;
        });
      };
    }
  } catch (eG) {}
  try {
    if (navigator.geolocation && navigator.geolocation.getCurrentPosition) {
      var g1 = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
      navigator.geolocation.getCurrentPosition = function (ok, no, o) {
        return g1(ok, function (err) {
          try { if (err && (err.code === 1 || err.PERMISSION_DENIED === 1)) permTell('geo'); } catch (e0) {}
          if (typeof no === 'function') no(err);
        }, o);
      };
    }
  } catch (eG2) {}

  /* ── 현장 카메라 칸: 권한이 꺼져도 [폰 카메라로 바로 찍기] (#103224) ────── */
  var CSS = '.rkl-camfile{margin:6px 0 0;padding:0;display:none}'
    + '.rkl-camfile.on{display:block}'
    + '.rkl-camfile label{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-height:54px;padding:8px 10px;border-radius:14px;background:linear-gradient(160deg,#38BDF8,#0284C7);color:#fff;font-size:14px;font-weight:800;box-shadow:0 8px 18px rgba(2,132,199,.32);cursor:pointer;text-align:center}'
    + '.rkl-camfile input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}'
    + '.rkl-camfile small{display:block;margin-top:4px;font-size:10.5px;font-weight:700;color:#2B6E9C;text-align:center}'
    + '.rkt-pad{display:flex;flex-direction:column;gap:4px;padding:4px 5px;min-height:0;flex:1 1 auto}'
    + '.rkt-now{display:flex;flex-direction:column;gap:1px;padding:3px 6px;border-radius:8px;background:#F0F9FF;border:1px solid #BAE6FD}'
    + '.rkt-now b{font-size:10.5px;font-weight:900;color:#0C4A6E;line-height:1.2}'
    + '.rkt-now span{font-size:9px;font-weight:700;color:#0369A1;line-height:1.25}'
    + '.rkt-row{display:flex;gap:3px}'
    + '.rkt-btn{flex:1 1 0;min-width:0;font-family:inherit;font-size:10px;font-weight:900;padding:5px 4px;border:0;border-radius:9px;background:linear-gradient(180deg,#38BDF8,#0284C7);color:#fff;cursor:pointer}'
    + '.rkt-btn.gray{flex:0 0 auto;padding:5px 9px;background:#fff;color:#0C4A6E;border:1px solid #BAE6FD}'
    + '.rkt-btn:active{transform:scale(.97)}'
    + '.rkt-list{display:flex;gap:3px;overflow-x:auto;padding-bottom:1px;-webkit-overflow-scrolling:touch;scrollbar-width:none}'
    + '.rkt-list::-webkit-scrollbar{display:none}'
    + '.rkt-chip{flex:0 0 auto;font-family:inherit;font-size:9.5px;font-weight:900;padding:4px 8px;border-radius:999px;border:1px solid rgba(2,132,199,.32);background:#fff;color:#0B3A53;white-space:nowrap;cursor:pointer}'
    + '.rkt-chip.gray{font-weight:800;color:#0369A1}'
    + '.rkt-chip[data-on="1"]{color:#fff;background-image:linear-gradient(180deg,#0EA5E9,#0369A1);border-color:transparent}'
    + '.rkt-chip:active{transform:scale(.96)}';
  function addCss() {
    if ($('rkl-room-css')) return;
    var stl = document.createElement('style'); stl.id = 'rkl-room-css'; stl.textContent = CSS;
    (document.head || document.documentElement).appendChild(stl);
  }
  function camFallback() {
    var res = $('vt-cam-res'), retry = $('vt-cam-retry');
    if (!res) return;
    var pane = res.closest ? res.closest('.vs-tv') : null;
    if (!pane) return;
    var wrapEl = pane.querySelector('.rkl-camfile');
    var need = (!res.hidden && /권한|허용|열지 못|안 나옵/.test(res.textContent || '')) || (retry && !retry.hidden);
    if (!wrapEl) {
      if (!need) return;
      wrapEl = document.createElement('div');
      wrapEl.className = 'rkl-camfile on';
      wrapEl.innerHTML = '<label><input type="file" accept="image/*" capture="environment" aria-label="폰 카메라로 바로 찍기"><span>폰 카메라로 바로 찍기</span></label>'
        + '<small>권한이 꺼져 있어도 이 단추를 누르면 폰 기본 카메라가 바로 열립니다.</small>';
      var inp = wrapEl.querySelector('input');
      inp.addEventListener('change', function () {
        try {
          if (!inp.files || !inp.files.length) return;
          var f = $('vt-file');
          if (f) {
            try { var dt = new DataTransfer(); for (var i = 0; i < inp.files.length; i++) dt.items.add(inp.files[i]); f.files = dt.files; } catch (e0) {}
            if (window.rkVtOnFile) window.rkVtOnFile(f);
            else f.dispatchEvent(new Event('change', { bubbles: true }));
          }
        } catch (e) {}
      });
      try { res.parentNode.insertBefore(wrapEl, res.nextSibling); } catch (e1) { pane.appendChild(wrapEl); }
    }
    wrapEl.classList.toggle('on', !!need);
  }
  addCss();
  setInterval(camFallback, 800);
  try {
    var mo = new MutationObserver(function () { camFallback(); });
    var watch = setInterval(function () {
      var r = $('vt-cam-res');
      if (r && !r.__rklObs) { r.__rklObs = 1; try { mo.observe(r, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true }); } catch (e) {} }
    }, 900);
    setTimeout(function () { clearInterval(watch); }, 60000);
  } catch (eMO) {}

  window.rkRoom678 = { read: readAloud, missing: checkMissing, only: onlyScreen, clear: backToTwoRoom, target: targetApp,
    music: { themeOf: themeOf, play: playTheme, song: songRequest, stop: stopTheme, pause: pauseTheme,
      state: function () { return { theme: RM.theme, last: RM.last, playing: RM.playing, connecting: RM.connecting, blocked: RM.blocked, err: RM.err, hasAudio: !!RM.audio }; } } };
})();
