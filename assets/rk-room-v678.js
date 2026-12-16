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
   v679 (사장님 지시 #103761·#103777·#103801·#103812·#103823·#103845)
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

  /* v711 — "둘만 얘기해요" 규칙은 문장 전체가 분명한 그 말일 때만.
     "백현"·"weather" 같은 일반 발화/오인식, "우리 둘만 아는 얘기" · "둘만 있네" 처럼
     '둘만'이 들어가기만 한 문장까지 화면 정리로 오인하지 않게 한다. */
  function isAloneTalk(s) {
    if (!s || s.length > 30) return false;
    var t = String(s);
    if (t.length < 4) return false;                 /* "둘만" 낱말 하나는 대화로 넘김 */
    return /^(?:(?:다|싹|모두|전부)(?:지우고|치우고|닫고|비우고|꺼버리고|없애고|해버리고)?)?(?:우리|나랑|레키랑|너랑)?둘만(?:이랑|이|끼리)?(?:(?:얘기|이야기|대화)(?:하자|하자고|하자구|하자니까|해|해요|해줘|해줘요|해보자|해볼래|할래|할까|모드)?)?$/.test(t);
  }
  /* 문장 전체가 화면 정리 명령인지 — AI 가 잘못 보낸 "싹 지워"를 막는 기준으로도 쓴다 */
  function isClearAllCmd(raw) {
    var t = norm(fixStt(raw));
    if (!t || t.length > 30) return false;
    if (isAloneTalk(t)) return true;
    return /^(?:(?:싹|모두|전부|다)(?:지워|지워줘|지워버려|닫아|닫아줘|꺼|꺼줘|치워|치워줘|없애|빼)|(?:화면|창|이것들|요것들|전부|싹)(?:다|싹|모두|전부)?(?:지워|닫아|꺼|치워)|그만볼래)$/.test(t);
  }
  try { window.rkIsClearAllCommand = isClearAllCmd; } catch (eCCA) {}
  try { window.rkIsAloneTalk = isAloneTalk; } catch (eCCT) {}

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
    for (i = 0; i < THEMES.length; i++) th += '<button type="button" class="rkm-chip" data-rkt-theme="' + esc(THEMES[i].id) + '">' + esc(THEMES[i].t) + '</button>';
    var st = '';
    for (i = 0; i < ST_PICK.length; i++) st += '<button type="button" class="rkm-chip gray" data-rkt-st="' + esc(ST_PICK[i][0]) + '">' + esc(ST_PICK[i][1]) + '</button>';
    return '<div class="vt-pad rkm-pad">'
      + '<div class="rkm-now"><b data-rkt="ttl">라디오 · 음악</b><span data-rkt="sub">테마를 누르거나 말로 불러 주세요</span></div>'
      + '<div class="rkm-row">'
      + '<button type="button" class="rkm-btn" data-rkt-act="toggle" data-rkt="tg">재생</button>'
      + '<button type="button" class="rkm-btn gray" data-rkt-act="stop">정지</button>'
      + '<button type="button" class="rkm-btn gray" data-rkt-act="vup" aria-label="음량 키우기">+</button>'
      + '<button type="button" class="rkm-btn gray" data-rkt-act="vdn" aria-label="음량 줄이기">−</button>'
      + '</div>'
      + '<div class="rkm-list" data-rkt="themes">' + th + '</div>'
      + '<div class="rkm-list" data-rkt="stations">' + st + '</div>'
      + '<p class="rkm-note">라디오는 앱 안에서 바로 나와요. 가수·곡 이름을 말하면 유튜브에서 찾아 틀어 드려요.</p>'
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
    var root = pane.querySelector('.rkm-pad'); if (!root) return false;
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
    if (!b.querySelector('.rkm-pad')) {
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
  /* 라디오는 원래 5페이지(운전) 채널이라, 그 칸을 켜면 TV 가 5페이지로 넘어가
     레키 칸이 사라진다 → 1페이지(레키)로 되돌린 뒤 그 페이지의 한 칸으로 다시 올린다 */
  function normalizeRadioPage() {
    var s0 = st() || {};
    if (s0.view !== 'page') return false;
    if (Number(s0.page || 1) === 1) return false;
    try { window.rkTvOpen('main', {}); } catch (e0) {}
    try {
      if (window.rkTvOpenSlot) window.rkTvOpenSlot('radio', {});
      else window.rkTvOpen('radio', {});
    } catch (e1) {}
    return true;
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
      try { normalizeRadioPage(); } catch (eNR) {}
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
    /* 라디오를 켠 뒤 레키 칸이 사라졌으면(5페이지) 1페이지로 되돌려 둘 다 보이게 */
    var mp = $('vs-tv-main');
    var mainShown = !!(mp && !mp.hidden);
    if (!mainShown && !(st() || {}).solo) {
      if (Date.now() - (RM.pageAt || 0) > 2500) { RM.pageAt = Date.now(); normalizeRadioPage(); }
    }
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
    if (isLekiOnly() && app !== 'main') { try { if (window.rkSplit && window.rkSplit.back) window.rkSplit.back(); } catch (eX0) {} }
    try { if (mode === 'one' && window.rkSplit && window.rkSplit.one) window.rkSplit.one(app); } catch (e00) {}
    closeAllExcept(app);
    ensureOpen(app);
    closeAllExcept(app);          /* 새로 연 뒤 한 번 더 정리(열면서 딸려 온 칸) */
    try { markOpen(app); } catch (eM0) {}
    setTimeout(function () { try { markOpen(app); } catch (eM1) {} }, 420);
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

  /* ══ v679 ══════════════════════════════════════════════════════════════════
     레이저 사각 포커스 · 위치 지시어 · 중간 정정 · 레키 단독 · 대문 복귀 · 짧은 긍정 */
  var V679 = { last: '', lastAt: 0, tgt: '', tgtAt: 0, pend: null, leki: 0,
    box: null, boxT: null, boxApp: '', boxEl: null, killAt: 0 };

  function tnow() { return Date.now(); }
  function labelOf(app) {
    if (app === 'main') return '레키';
    if (app === 'talk') return '대화창';
    return NAMES[app] || app || '화면';
  }
  function isLekiOnly() {
    var v = $('rk-vs');
    return !!(v && v.getAttribute('data-rkcell') === 'main');
  }

  /* ── 시안 레이저 사각 포커스 — 방 안 모니터 카드 위에 겹쳐 그린다 ───────── */
  var CSS679 = '.rkl-rl{position:fixed;pointer-events:none;z-index:9000;border-radius:16px;box-sizing:border-box;'
    + "box-shadow:0 0 0 3px #7DEFFF, 0 0 0 1px #FFFFFF inset, 0 0 0 6px rgba(56,189,248,.35), 0 0 34px rgba(56,221,255,.95), 0 0 70px rgba(56,189,248,.45);"
    + 'animation:rklRlIn .34s cubic-bezier(.2,1.15,.35,1) both}'
    + '@keyframes rklRlIn{0%{transform:scale(1)}55%{transform:scale(1.014)}100%{transform:scale(1)}}'
    + '.rkl-rl i{position:absolute;display:block;margin:0;padding:0}'
    + '.rkl-rl i.tl{left:-7px;top:-7px;width:26px;height:26px;border-left:4px solid #5CE1FF;border-top:4px solid #5CE1FF;border-top-left-radius:6px}'
    + '.rkl-rl i.tr{right:-7px;top:-7px;width:26px;height:26px;border-right:4px solid #5CE1FF;border-top:4px solid #5CE1FF;border-top-right-radius:6px}'
    + '.rkl-rl i.bl{left:-7px;bottom:-7px;width:26px;height:26px;border-left:4px solid #5CE1FF;border-bottom:4px solid #5CE1FF;border-bottom-left-radius:6px}'
    + '.rkl-rl i.brc{right:-7px;bottom:-7px;width:26px;height:26px;border-right:4px solid #5CE1FF;border-bottom:4px solid #5CE1FF;border-bottom-right-radius:6px}'
    + '.rkl-rl i.tl,.rkl-rl i.tr,.rkl-rl i.bl,.rkl-rl i.brc{filter:drop-shadow(0 0 4px rgba(255,255,255,.95)) drop-shadow(0 0 6px #22D3EE) drop-shadow(0 0 14px rgba(14,165,233,.9))}'
    + '.rkl-rl i.sw{left:0;top:0;right:0;bottom:0;border-radius:16px;overflow:hidden}'
    + '.rkl-rl i.sw::before{content:"";position:absolute;left:-20%;width:140%;height:2px;top:42%;transform:rotate(-21deg);'
    + 'background:linear-gradient(90deg,transparent 0%,rgba(165,243,252,.85) 28%,#FFFFFF 50%,rgba(165,243,252,.85) 72%,transparent 100%);'
    + 'box-shadow:0 0 10px #38BDF8,0 0 20px rgba(56,189,248,.6);animation:rklRlSweep 2.2s ease-in-out infinite alternate}'
    + '@keyframes rklRlSweep{0%{translate:0 -18px;opacity:.5}100%{translate:0 26px;opacity:1}}'
    + '@media (prefers-reduced-motion: reduce){.rkl-rl,.rkl-rl i.sw::before{animation:none}}';
  function addCss679() {
    if ($('rkl-room679-css')) return;
    try {
      var s = document.createElement('style');
      s.id = 'rkl-room679-css'; s.textContent = CSS679;
      (document.head || document.documentElement).appendChild(s);
    } catch (e) {}
  }
  function paintBox() {
    var wall = $('vs-wall');
    var el = V679.boxEl;
    if (!el || !el.isConnected) el = (wall && V679.boxApp) ? wall.querySelector('.vs-tv[data-app="' + V679.boxApp + '"]') : null;
    if (!el || el.hidden) { killBox(); return; }
    var r = el.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) { killBox(); return; }
    if (!V679.box) {
      var b = document.createElement('div');
      b.className = 'rkl-rl';
      b.setAttribute('aria-hidden', 'true');
      b.innerHTML = '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="brc"></i><i class="sw"></i>';
      (document.body || document.documentElement).appendChild(b);
      V679.box = b;
    }
    var bx = V679.box;
    bx.style.left = Math.round(r.left) + 'px';
    bx.style.top = Math.round(r.top) + 'px';
    bx.style.width = Math.round(r.width) + 'px';
    bx.style.height = Math.round(r.height) + 'px';
  }
  function killBox() {
    try { clearInterval(V679.boxT); } catch (e0) {}
    V679.boxT = null; V679.boxApp = ''; V679.boxEl = null;
    if (V679.box && V679.box.parentNode) { try { V679.box.parentNode.removeChild(V679.box); } catch (e1) {} }
    V679.box = null;
  }
  function laserCard(app) {
    if (!app || app === 'main' || !vsRoom()) return false;
    var wall = $('vs-wall');
    if (!wall) return false;
    var el = wall.querySelector('.vs-tv[data-app="' + app + '"]');
    if (!el || el.hidden) return false;
    try { var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } catch (e0) {}
    killBox();
    addCss679();
    V679.boxEl = null;
    V679.boxApp = app;
    paintBox();
    if (!V679.box) return false;
    V679.boxT = setInterval(paintBox, 260);
    setTimeout(function () { killBox(); }, 5400);
    return true;
  }
  function laserNode(el, ms) {
    if (!el) return false;
    try { var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } catch (e0) {}
    var r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 40) return false;
    killBox();
    addCss679();
    V679.boxEl = el;
    V679.boxApp = '';
    paintBox();
    if (!V679.box) return false;
    V679.boxT = setInterval(paintBox, 260);
    setTimeout(function () { killBox(); }, ms || 6000);
    return true;
  }
  function markOpen(app) {
    if (!app || app === 'main' || app === 'talk') return;
    V679.last = app; V679.lastAt = tnow();
    V679.tgt = app; V679.tgtAt = tnow();
    try { laserCard(app); } catch (e) {}
  }

  /* ── 중간 정정 ──────────────────────────────────────────────────────────── */
  var CORR_HEAD = /^(아니야|아니|아뇨|아니요|그거아니야|그거아니|그게아니야|그게아니|그건아니야|잘못열었어|잘못열었|잘못눌렀|잘못켰|틀렸어|틀렸)/;
  function closeLastScreen() {
    if (!V679.last) return false;
    if (tnow() - V679.lastAt > 180000) { V679.last = ''; return false; }
    var app = V679.last;
    V679.last = ''; V679.lastAt = 0; V679.tgt = ''; V679.pend = null;
    try { killBox(); } catch (e0) {}
    try { if (window.rkTvClose) window.rkTvClose(app); } catch (e1) {}
    backToTwoRoom();
    return true;
  }

  /* ── 위치 지시어 ────────────────────────────────────────────────────────── */
  var PU = /(맨위|제일위|위쪽|위에|위로|위의|위칸|위화면|위모니터|위거|위에서|상단|윗쪽|윗)/;
  var PD = /(아래|밑|하단|아랫|아래쪽|아래칸|아래화면|아래거|밑에|밑거)/;
  var PL = /(왼쪽|왼편|좌측|왼쪽에|왼쪽거|좌측면|왼쪽칸)/;
  var PR = /(오른쪽|오른편|우측|오른쪽에|오른쪽거|오른쪽칸|오른)/;
  var PS = /(옆에|옆칸|옆화면|옆거|옆자리|옆에있는|바로옆|가로로|나란히)/;
  function posDir(s) {
    var up = PU.test(s), dn = PD.test(s), lf = PL.test(s), rt = PR.test(s), sd = PS.test(s);
    if (!up && !dn && !lf && !rt && !sd) return null;
    var x = (lf ? -1 : 0) + (rt ? 1 : 0);
    var y = (up ? -1 : 0) + (dn ? 1 : 0);
    return { x: x, y: y, side: (sd && !up && !dn && !lf && !rt) };
  }
  function pickCard(list, dir, opt) {
    opt = opt || {};
    if (!list || !list.length) return null;
    var refApp = opt.ref || '';
    /* 채팅(나) 창은 '채팅·내 창'이라고 말했을 때만 위치 후보로 삼는다 */
    var withTalk = /(채팅|대화창|글창|나칸|내창|나쪽|나화면)/.test(String(opt.text || ''));
    var cand = [];
    for (var i = 0; i < list.length; i++) {
      if (opt.exclude && list[i].app === refApp) continue;
      if (list[i].app === 'talk' && !withTalk) continue;
      cand.push(list[i]);
    }
    if (!cand.length) return null;
    if (dir.side) {
      var ref = null;
      for (var j = 0; j < list.length; j++) if (list[j].app === refApp) ref = list[j];
      if (!ref) ref = list[0];
      var best = null, bd = 1e12;
      for (var k = 0; k < cand.length; k++) {
        var c = cand[k];
        if (Math.abs(c.cy - ref.cy) > Math.max(c.h, ref.h) * 0.9) continue;
        var d = Math.abs(c.cx - ref.cx) + Math.abs(c.cy - ref.cy) * 2.2;
        if (d < bd) { bd = d; best = c; }
      }
      if (best) return best;
      for (var k2 = 0; k2 < cand.length; k2++) {
        var c2 = cand[k2];
        var d2 = Math.abs(c2.cx - ref.cx) + Math.abs(c2.cy - ref.cy);
        if (d2 < bd) { bd = d2; best = c2; }
      }
      return best;
    }
    var mx = 0, my = 0, n = cand.length;
    for (var a = 0; a < n; a++) { mx += cand[a].cx; my += cand[a].cy; }
    mx /= n; my /= n;
    var top = null, ts = -1e9;
    for (var b = 0; b < n; b++) {
      var cd = cand[b];
      var sx = (cd.cx - mx) / Math.max(1, cd.w / 2);
      var sy = (cd.cy - my) / Math.max(1, cd.h / 2);
      var sc = sx * dir.x + sy * dir.y;
      if (sc > ts) { ts = sc; top = cd; }
    }
    if (!top) return null;
    if (dir.x === 0 && dir.y === 0) return null;
    return ts > 0.1 ? top : null;
  }
  function focusedApp() {
    var fo = document.querySelector('#vs-wall > .vs-tv.rk-focus');
    var a = fo ? fo.getAttribute('data-app') : '';
    if (a && a !== 'main') return a;
    var c = contentApps();
    if (V679.tgt && tnow() - V679.tgtAt < 180000 && c.indexOf(V679.tgt) >= 0) return V679.tgt;
    return c.length ? c[c.length - 1] : '';
  }
  function roomCards() {
    var wall = $('vs-wall'), out = [];
    if (!wall) return out;
    var all = wall.querySelectorAll('.vs-tv, .vs-talk');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.parentNode !== wall) continue;
      if (el.hidden) continue;
      try { var cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; } catch (e0) { continue; }
      var r = el.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) continue;
      var app = el.classList.contains('vs-talk') ? 'talk' : el.getAttribute('data-app');
      if (!app || app === 'slot4') continue;
      out.push({ app: app, el: el, x: r.left, y: r.top, w: r.width, h: r.height,
        cx: r.left + r.width / 2, cy: r.top + r.height / 2 });
    }
    return out;
  }

  var BIGW679 = /(크게|확대|키워|전체화면|풀스크린|꽉채|꽉차|전면|한화면)/;
  var CLOSEW679 = /(닫아|닫어|닫|꺼(?!내)|지워|치워|없애|빼줘|꺼버)/;
  var KEEPW679 = /(만남겨|만남기|하나만|그것만|저것만|이것만|요것만|만보여|만켜|만띄워)/;
  var OPENW679 = /(켜|열어|띄워|보여|틀어|실행|꺼내|볼래|보자|펼쳐)/;
  function intentOf(s) {
    if (CLOSEW679.test(s)) return 'close';
    if (KEEPW679.test(s)) return 'one';
    if (BIGW679.test(s)) return /전체화면|풀스크린|꽉/.test(s) ? 'full' : 'solo';
    if (OPENW679.test(s)) return 'one';
    return '';
  }
  function applyRoomIntent(app, it) {
    if (!app) return false;
    if (app === 'talk') {
      if (it === 'close') { tell('대화창은 닫지 않고 그대로 둘게요 — “싹 지워”라고 하면 2분할로 돌아가요.'); return true; }
      try { if (window.rkSplit && window.rkSplit.solo) window.rkSplit.solo('talk'); } catch (e0) {}
      tell('대화창을 크게 펼쳐 드릴게요.');
      return true;
    }
    if (app === 'main') {
      if (it === 'close') { try { if (window.rkVsMin) window.rkVsMin(); } catch (e1) {} return true; }
      soloLekiMode();
      return true;
    }
    if (it === 'close') {
      try { if (window.rkTvClose) window.rkTvClose(app); } catch (e2) {}
      if (V679.last === app) { V679.last = ''; V679.tgt = ''; }
      try { killBox(); } catch (e3) {}
      tell(labelOf(app) + ' 화면을 닫았어요.');
      return true;
    }
    if (it === 'full' || it === 'solo') {
      onlyScreen(app, it);
      tell(labelOf(app) + (it === 'full' ? ' 전체화면으로 펼쳐 드릴게요.' : ' 화면을 크게 펼쳐 드릴게요.'));
      return true;
    }
    onlyScreen(app, 'one');
    tell(labelOf(app) + ' 화면을 위에 펼쳐 드릴게요.');
    return true;
  }

  /* ── 레키 단독 풀스크린 ─────────────────────────────────────────────────── */
  function soloLekiMode() {
    V679.leki = 1;
    try { if (window.rkSplit && window.rkSplit.solo) window.rkSplit.solo('main'); } catch (e0) {}
    setTimeout(function () {
      if (!isLekiOnly()) { try { if (window.rkSplit && window.rkSplit.solo) window.rkSplit.solo('main'); } catch (e1) {} }
    }, 260);
    tell('네, 레키만 크게 — 마이크·음성 대화는 그대로예요. “다시 나와”라고 하면 채팅도 같이 나와요.');
    return true;
  }

  /* ── 마지막 인사 — 끝에 늘 개선 피드백 안내를 붙인다 (#103823) ───────────── */
  var FB_BYE = '쓰시면서 불편하시거나 개선할 점 있으시면 언제든 피드백에 남겨 주세요! 안전 운전하세요!';
  var FB_BYE_AT = 0;
  function sayFarewell() {
    var t0 = Date.now();
    if (t0 - FB_BYE_AT < 2000) return false;
    FB_BYE_AT = t0;
    var msg = FB_BYE;
    try { if (window.setToast) window.setToast(msg); } catch (e0) {}
    try { if (window.speak) window.speak(msg, 'ko-KR'); else if (window.say) window.say(msg); } catch (e1) {}
    try { if (window.rkVsAnnounce) window.rkVsAnnounce(msg); } catch (e2) {}
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + msg); } catch (e3) {}
    try { if (window.rkSpeakMark) window.rkSpeakMark(8000); } catch (e4) {}
    /* 마지막 인사와 함께 피드백·개선 창을 띄우고 레이저로 강조한다 (#103845) */
    setTimeout(function () {
      try { if (window.rkGateShow && (!vsRoom())) window.rkGateShow(); } catch (e5) {}
      var ok = false;
      try { ok = (window.openFeedback ? !!window.openFeedback(false) : false); } catch (e6) { ok = false; }
      if (ok) { try { document.body.classList.add('rk-fb-over-gate'); } catch (e7) {} }
      setTimeout(function () {
        var sh = document.getElementById('rk-fb-sheet');
        if (sh && !sh.hidden) { laserNode(sh, 7000); return; }
        var t = document.querySelector('#rk-gate .gt-ch[data-k="bill"]');
        if (t) { try { if (window.rkLaser675) window.rkLaser675.focus('bill'); } catch (e8) {} }
      }, 460);
    }, 520);
    return true;
  }
  function farewellEnd() {
    tell('네, 오늘 수고 많으셨어요! ' + FB_BYE);
    try { V679.pend = null; } catch (e0) {}
    setTimeout(function () { try { closeRoomNow(); } catch (e1) {} }, 2600);
    return true;
  }
  function wrapEnd() {
    var f = window.rkVsEnd;
    if (typeof f !== 'function' || f.__rk679e) return;
    var w = function () {
      var r = f.apply(this, arguments);
      try {
        setTimeout(function () { try { sayFarewell(); } catch (e0) {} }, 320);
      } catch (e1) {}
      return r;
    };
    w.__rk679e = 1;
    try { window.rkVsEnd = w; } catch (e2) {}
  }

  /* ── 대문(첫 화면)으로 ──────────────────────────────────────────────────── */
  var SHEET_IDS679 = ['rkm', 'rkm-run', 'cctv-sheet', 'vision-sheet', 'guide-sheet', 'admin-sheet',
    'rk-fleet-sheet', 'group-loc-sheet', 'shop-search-sheet', 'ad-sheet', 'radio-sheet', 'install-sheet',
    'rkd-doc', 'rkd-tax', 'rkd-card', 'fold-view', 'rk-now-sheet', 'customer-reg-sheet',
    'partner-reg-sheet', 'cam-sheet', 'rk-apps', 'rk-duo', 'rk-nc', 'rk-ol', 'rkd-scan',
    'postcode-layer', 'call-ask', 'ton-ask', 'rk-ntc-sheet', 'rkhist-sheet'];
  function closeSheets679() {
    for (var i = 0; i < SHEET_IDS679.length; i++) {
      var e = $(SHEET_IDS679[i]);
      if (!e || e.hidden) continue;
      try { if (SHEET_IDS679[i] === 'cam-sheet' && window.rkCamClose) window.rkCamClose(); } catch (e0) {}
      try { if (SHEET_IDS679[i] === 'fold-view' && window.rkFoldClose) window.rkFoldClose(); } catch (e1) {}
      e.hidden = true;
      try { e.classList.remove('on'); } catch (e2) {}
    }
    var bc = ['rkd-open', 'fold-open', 'cr-open', 'rg-open', 'rkn-open', 'cam-open'];
    for (var k = 0; k < bc.length; k++) { try { document.body.classList.remove(bc[k]); } catch (e3) {} }
  }
  function closeRoomNow() {
    /* 폰 < 버튼용 뒤로가기 감싸개(_rk602)를 건너뛰고 '× 버튼으로 닫음'으로 알린다 */
    try { window._rk602UiEnd = Date.now(); } catch (e0) {}
    try { if (window.rkVsEnd) window.rkVsEnd(); } catch (e1) {}
    setTimeout(function () {
      var v = $('rk-vs');
      if (v && !v.hidden) {
        try { window._rk602UiEnd = Date.now(); } catch (e2) {}
        try { if (window.rkVsEnd) window.rkVsEnd(); } catch (e3) {}
      }
    }, 240);
    setTimeout(function () {
      var v = $('rk-vs');
      if (v && !v.hidden) { try { if (window.rkVsMin) window.rkVsMin(); } catch (e4) {} }
    }, 560);
    setTimeout(function () {
      var v = $('rk-vs');
      if (v && !v.hidden) {
        try { v.hidden = true; v.classList.remove('on'); } catch (e5) {}
        try { document.body.classList.remove('vs-open'); } catch (e6) {}
      }
    }, 900);
  }
  function goHome() {
    try { killBox(); } catch (e0) {}
    try { closeAllExcept(''); } catch (e1) {}
    try { closeSheets679(); } catch (e2) {}
    try { closeRoomNow(); } catch (e3) {}
    V679.leki = 0; V679.last = ''; V679.tgt = ''; V679.pend = null;
    var showGate = function () {
      try { closeSheets679(); } catch (e4) {}
      try { if (window.rkGateShow) window.rkGateShow(); } catch (e5) {}
      try { if (window.rkGateBackToGate) window.rkGateBackToGate(); } catch (e6) {}
    };
    setTimeout(showGate, 160);
    setTimeout(showGate, 620);
    setTimeout(showGate, 1150);
    try { if (window.setToast) window.setToast('메인 화면으로 나왔어요.'); } catch (e7) {}
    return true;
  }

  /* ── 대문 — 위치 지시어로 타일 짚기 ─────────────────────────────────────── */
  function gateFront() {
    var g = $('rk-gate');
    if (!g || g.hidden) return false;
    return !vsRoom();
  }
  function gateCards() {
    var out = [];
    var tiles = document.querySelectorAll('#rk-gate .gt-ch[data-k]');
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      var pg = t.closest ? t.closest('.gt-page') : null;
      if (pg && pg.hidden) continue;
      try { var cs = getComputedStyle(t); if (cs.display === 'none' || cs.visibility === 'hidden') continue; } catch (e0) { continue; }
      var r = t.getBoundingClientRect();
      if (r.width < 24 || r.height < 24) continue;
      out.push({ app: t.getAttribute('data-k'), el: t, x: r.left, y: r.top, w: r.width, h: r.height,
        cx: r.left + r.width / 2, cy: r.top + r.height / 2 });
    }
    return out;
  }
  function gateKeyOf(k) {
    var L = window.rkLaser675;
    if (!L || !L.items) return '';
    for (var i = 0; i < L.items.length; i++) if (L.items[i].k === k) return k;
    return '';
  }
  function gateTileEl(k) {
    return document.querySelector('#rk-gate .gt-ch[data-k="' + k + '"]');
  }
  function gateFocus(k) {
    try { if (window.rkLaser675 && window.rkLaser675.focus) window.rkLaser675.focus(k); } catch (e0) {}
  }
  function gateOpen(k) {
    var t = gateTileEl(k);
    if (!t) return false;
    gateFocus(k);
    try { t.click(); } catch (e0) {}
    V679.tgt = k; V679.tgtAt = tnow();
    return true;
  }
  function gateCmd(raw) {
    if (!gateFront()) return null;
    var s = norm(fixStt(raw));
    if (!s) return null;
    var dir = posDir(s);
    if (!dir) return null;
    if (/(글씨|소리|목소리|볼륨|요금|날씨)/.test(s)) return null;
    /* 메뉴 이름을 직접 말했으면(예: "아래쪽 유튜브") 그 이름이 우선 — 기존 레이저 조준에 맡긴다 */
    try { if (window.rkLaser675 && window.rkLaser675.match && window.rkLaser675.match(s)) return null; } catch (eN) {}
    var cards = gateCards();
    if (!cards.length) return null;
    var refApp = '';
    var ex = /(저거말고|그거말고|이거말고|요거말고|그건말고|저건말고)/.test(s);
    if (ex) { try { refApp = (window.rkLaser675.state() || {}).laser || ''; } catch (e0) {} }
    if (!refApp) { try { refApp = (window.rkLaser675.state() || {}).laser || ''; } catch (e1) {} }
    var it = intentOf(s);
    if (!it && !ex) return null;
    var card = pickCard(cards, dir, { exclude: ex, ref: refApp, text: s });
    if (!card) return null;
    if (it === 'close') {
      closeSheets679();
      try { if (window.rkLaser675) window.rkLaser675.clear(); } catch (e2) {}
      try { if (window.setToast) window.setToast('열려 있던 창을 닫았어요.'); } catch (e3) {}
      return true;
    }
    gateOpen(card.app);
    try { if (window.setToast) window.setToast(labelOf(card.app) + ' 타일에 레이저로 조준했어요.'); } catch (e4) {}
    return true;
  }

  /* ── 짧은 긍정(응·그래·그거·오케이·맞아·굿 …) → 직전 동작 실행 ─────────── */
  var AFF_TOK = ['오케이', '그래그거', '그렇지', '그걸로', '그렇게', '당연하지', '당연', '좋지', '맞지',
    '그치', '그래', '그거', '굿', '콜', '응응', '응', '어어', '어', '네', '예', '넵', '오키', 'ok', '좋아',
    '맞아', '고고', '가자', '해줘', '진행', '시행', '바로', '그럼', '등', '요', '여', '해', '줘'];
  function isAffirm(s) {
    if (!s || s.length > 18) return false;
    var t = s, guard = 0;
    while (t && guard++ < 14) {
      var hit = '';
      for (var i = 0; i < AFF_TOK.length; i++) {
        var k = AFF_TOK[i];
        if (t.indexOf(k) === 0 && k.length > hit.length) hit = k;
      }
      if (!hit) break;
      t = t.slice(hit.length);
    }
    return t === '';
  }
  function affirmCmd(raw) {
    var s = norm(fixStt(raw));
    if (!isAffirm(s)) return false;
    var p = V679.pend;
    if (p && tnow() - p.at < 150000) {
      V679.pend = null;
      if (p.act === 'gate' && p.key) { if (gateOpen(p.key)) { try { if (window.setToast) window.setToast('네, 바로 열었어요.'); } catch (e0) {} return true; } }
      if (p.act === 'room' && p.app) { applyRoomIntent(p.app, 'one'); return true; }
      if (p.act === 'two') { backToTwoRoom(); tell('네, 2분할로 돌아왔어요.'); return true; }
      if (p.act === 'feedback') { openFbWith(p.text || VFB.lastUtter); return true; }
    }
    if (vsRoom() && V679.tgt && tnow() - V679.tgtAt < 150000) {
      var a = V679.tgt;
      V679.tgt = '';
      applyRoomIntent(a, 'one');
      return true;
    }
    if (gateFront()) {
      var ls = '';
      try { ls = (window.rkLaser675.state() || {}).laser || ''; } catch (e1) {}
      if (ls) { if (gateOpen(ls)) { try { if (window.setToast) window.setToast('네, 바로 열었어요.'); } catch (e2) {} return true; } }
      if (V679.tgt && tnow() - V679.tgtAt < 150000) { var k2 = V679.tgt; V679.tgt = ''; if (gateOpen(k2)) return true; }
    }
    return false;
  }

  /* 레키가 물어본 제안("…할까요?")은 짧은 긍정 한마디로 바로 실행되게 기억한다 */
  function noteAi(text) {
    var t = String(text == null ? '' : text);
    if (t.length < 4 || t.length > 240) return;
    if (!/(까요|까\?|할래요|볼래요|드릴까|해 ?드릴|열어 ?드릴|보여 ?드릴|켜 ?드릴|꺼내 ?드릴|펼쳐 ?드릴)/.test(t)) return;
    var n = norm(t);
    var app = targetApp(n);
    if (app && /(열|켜|보여|펼|꺼내|띄|크게)/.test(n)) {
      V679.pend = { act: 'room', app: app, at: tnow() };
      V679.tgt = app; V679.tgtAt = tnow();
      return;
    }
    if (/(분할로|2분할|복귀|돌아갈까)/.test(n)) V679.pend = { act: 'two', at: tnow() };
  }
  function wrapTalk() {
    ['rkVsSub', 'addBub'].forEach(function (nm) {
      var f = window[nm];
      if (typeof f !== 'function' || f.__rk679) return;
      var w = function (a, b) {
        try { noteAi679(nm === 'rkVsSub' ? a : b); } catch (e0) {}
        return f.apply(this, arguments);
      };
      w.__rk679 = 1;
      window[nm] = w;
    });
  }
  /* 대문 레이저가 조준한 타일은 짧은 긍정으로 바로 열 수 있게 기억한다 */
  function wrapLaser() {
    var L = window.rkLaser675;
    if (!L || typeof L.focus !== 'function' || L.focus.__rk679) return;
    var f0 = L.focus;
    var w = function (kOrNo) {
      var r = f0.apply(this, arguments);
      try {
        var kk = '';
        if (typeof kOrNo === 'number') kk = ((L.items || [])[kOrNo - 1] || {}).k || '';
        else if (kOrNo && L.items && L.items.filter(function (it) { return it.k === kOrNo; }).length) kk = kOrNo;
        else if (typeof L.match === 'function') kk = L.match(String(kOrNo || '')) || '';
        if (kk && gateFront()) {
          V679.tgt = kk; V679.tgtAt = tnow();
          V679.pend = { act: 'gate', key: kk, at: tnow() };
        }
      } catch (e0) {}
      return r;
    };
    w.__rk679 = 1;
    try { L.focus = w; } catch (e1) {}
  }

  /* ══ v679 — 못 알아들음·오류·불편 → 당황 표정 + 개선 피드백 바로 넣기 (#103801·#103812) ══ */
  var VFB = { lastUtter: '', nudgeAt: 0, slowAt: 0, thinkFrom: 0 };

  function flusterFace() {
    try { if (window.rkLive && rkLive.play) rkLive.play('shake', 1900); } catch (e0) {}
    try {
      if (window.rkLip677 && rkLip677.expr) {
        rkLip677.expr('dumb', 3200);       /* 황당·어이없음 — 반쯤 뜬 눈 · 옆 땀방울 · 입 벌어짐 */
        rkLip677.expr('frown', 2600);
        rkLip677.expr('blush', 2600);
      }
    } catch (e1) {}
    try { if (window.rkSetRekkiMood) window.rkSetRekkiMood('surprise'); } catch (e2) {}
    try { if (window.rkLive && rkLive.play) setTimeout(function () { try { rkLive.play('think', 1200); } catch (e3) {} }, 1000); } catch (e4) {}
  }
  function fbChip(text) {
    var box = $('vs-acts');
    if (!box) return false;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rk-fb-chip';
    b.textContent = '개선 피드백에 넣기';
    b.addEventListener('click', function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } openFbWith(text); });
    try { box.innerHTML = ''; box.appendChild(b); box.hidden = false; } catch (e0) { return false; }
    setTimeout(function () { try { if (box.firstChild === b) { box.hidden = true; box.innerHTML = ''; } } catch (e1) {} }, 20000);
    return true;
  }
  function openFbWith(text) {
    var tx = String(text == null ? '' : text).slice(0, 600);
    V679.pend = null;
    var ok = false;
    try { ok = (window.openFeedback ? !!window.openFeedback(false) : false); } catch (e0) { ok = false; }
    if (!ok) {
      try { if (window.rkGateOpen) window.rkGateOpen('bill'); } catch (e1) {}
      try { if (window.rkGateShow) window.rkGateShow(); } catch (e2) {}
    }
    var tries = 0;
    var fill = setInterval(function () {
      tries++;
      var ta = document.getElementById('fb-text');
      if (ta) {
        try { ta.value = tx; } catch (e3) {}
        try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e4) {}
        try { ta.focus(); } catch (e5) {}
        try { clearInterval(fill); } catch (e6) {}
      } else if (tries > 12) { try { clearInterval(fill); } catch (e7) {} }
    }, 250);
    setTimeout(function () {
      try { if (window.rkLearnLog) window.rkLearnLog('feedback', tx, 'unknown_cmd'); } catch (e8) {}
      try { if (window.setToast) window.setToast('못 알아들은 말을 피드백 칸에 넣었어요 — [피드백 보내기]만 누르면 접수됩니다.'); } catch (e9) {}
      try { if (window.rkVsAnnounce) window.rkVsAnnounce('피드백 칸에 넣었어요. [피드백 보내기]만 누르시면 바로 접수됩니다.'); } catch (e10) {}
    }, 700);
    try { fbChip(''); } catch (e9) {}
    return true;
  }
  function unknownNudge(utter) {
    var t = tnow();
    var txt = String(utter == null ? '' : utter).trim();
    /* 말은 30초에 한 번만 하더라도, '응'으로 바로 넣을 수 있게 대기 항목은 늘 최신으로 남긴다 */
    V679.pend = { act: 'feedback', text: txt, at: t };
    if (t - VFB.nudgeAt < 30000) return false;
    VFB.nudgeAt = t;
    flusterFace();
    var msg = '어, 이건 제가 잘 못 알아들었어요! 개선 피드백에 바로 남겨 주시면 바로 고쳐 놓을게요!';
    tell(msg);
    if (!fbChip(txt)) { try { if (window.setToast) window.setToast('“응” 하시면 못 알아들은 말을 피드백 칸에 바로 넣어 드려요.'); } catch (e0) {} }
    else { try { if (window.setToast) window.setToast('“응” 하시거나 [개선 피드백에 넣기]를 누르면 바로 넣어 드려요.'); } catch (e1) {} }
    return true;
  }
  function troubleNudge(why) {
    var t = tnow();
    V679.pend = { act: 'feedback', text: String(why || ''), at: t };
    if (t - VFB.nudgeAt < 45000) return false;
    VFB.nudgeAt = t;
    flusterFace();
    var msg = '불편하시거나 안 되는 점 있으면 피드백에 바로 남겨 주세요! 바로 고쳐 놓을게요!';
    tell(msg);
    if (!fbChip(String(why || ''))) { try { if (window.setToast) window.setToast('“응” 하시면 피드백 칸으로 바로 넘겨 드려요.'); } catch (e0) {} }
    return true;
  }
  function looksLikeUnknown(t) {
    var s = String(t || '');
    if (!s || s.length > 200) return false;
    return /잘 못 들었|못 알아들|알아듣지 못|이해하지 못|무슨 말인지 (모르|몰라)|다시 한 번 말씀|다시 말씀해 주세요/.test(s);
  }

  /* 사용자가 한 말 — 못 알아들었을 때 그 문장을 피드백에 넣는다 */
  function noteHeard(t) {
    var s = String(t == null ? '' : t).replace(/^\s*\[(?:me|mic|ai|wait|idle)\]\s*/i, '').trim();
    if (!s) return;
    VFB.lastUtter = s.slice(0, 240);
    if (/안\s*돼|안돼|불편해|불편하|이상해|이상하|먹통|멈췄|멈춰|안 되|고쳐\s*줘|오류|에러|버벅/.test(s)) troubleNudge(s);
  }
  function noteAi679(text) {
    var t = String(text == null ? '' : text);
    if (!t) return;
    if (looksLikeUnknown(t)) { unknownNudge(VFB.lastUtter || t); return; }
    noteAi(t);
  }
  function wrapTalk2() {
    var f = window.rkVsHeard;
    if (typeof f === 'function' && !f.__rk679h) {
      var w = function (a) { try { noteHeard(a); } catch (e0) {} return f.apply(this, arguments); };
      w.__rk679h = 1; window.rkVsHeard = w;
    }
  }
  /* 오류·긴 로딩 감시 — 조용할 때만, 45초에 한 번 */
  function watchTrouble() {
    try {
      window.addEventListener('error', function (ev) {
        try {
          if (ev && ev.target && ev.target !== window && ev.target.tagName) return;   /* 리소스 404는 제외 */
          troubleNudge(VFB.lastUtter || '화면에서 오류가 났어요');
        } catch (e0) {}
      });
    } catch (e1) {}
    try {
      window.addEventListener('unhandledrejection', function () {
        try { troubleNudge(VFB.lastUtter || '앱에서 오류가 났어요'); } catch (e0) {}
      });
    } catch (e2) {}
    setInterval(function () {
      try {
        var v = document.getElementById('rk-vs');
        if (!v || v.hidden) { VFB.thinkFrom = 0; return; }
        var stt = v.getAttribute('data-st') || '';
        if (stt === 'think') {
          if (!VFB.thinkFrom) VFB.thinkFrom = tnow();
          else if (tnow() - VFB.thinkFrom > 3000 && tnow() - VFB.slowAt > 60000) {
            VFB.slowAt = tnow();
            troubleNudge(VFB.lastUtter || '답이 3초 넘게 늦어요');
          }
        } else VFB.thinkFrom = 0;
      } catch (e3) {}
    }, 1200);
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

    /* ⓪-1 끝인사 — 대화를 마칠 때는 늘 개선 피드백 안내를 붙인다 (#103823) */
    if (s.length <= 14 && /^(고마워|고마워요|고맙습니다|수고했어|수고했어요|수고하셨어요|수고하셨습니다|끊을게|끊어|끊자|잘가|잘가요|종료|종료할게|그만할게|이제그만|끝|이제끝|바이바이|다음에봐)$/.test(s)) {
      farewellEnd();
      return true;
    }
    /* ⓪-2 불편·오류를 말하면 개선 피드백으로 바로 (#103812) */
    if (/(안돼|안되|불편해|불편하|이상해|이상하|먹통|멈췄|버벅|오류|에러|고쳐줘|고쳐주세요)/.test(s) && s.length <= 40) {
      troubleNudge(VFB.lastUtter || String(raw || ''));
      return true;
    }
    /* ⓪-3 메인 화면(첫 화면·대문)으로 — 대화방과 열린 시트를 완전히 닫는다 */
    if (/(메인화면|메인창|메인페이지|첫화면|처음화면|시작화면|홈화면|대문|첫페이지|메인으로|처음으로)/.test(s)
      && !/(모니터|타일|칸|카드|메인모니터)/.test(s)) {
      goHome();
      return true;
    }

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
    var clearAll = /(싹|모두|전부|다)(지워|지워줘|지워버려|닫아|닫아줘|꺼|꺼줘|치워|치워줘|없애|빼)|(화면|창|이것들|요것들|전부|싹)(다|싹|모두|전부)?(지워|닫아|꺼|치워)|그만볼래/.test(s) || isAloneTalk(s);
    /* "딴 거 다 치워 / 나머지 다 꺼"는 clearAll 보다 먼저 보존 분기로 보낸다 —
       예전에는 '다치워'의 '다'+'치워'가 clearAll에 먼저 걸려 전부 닫혔다(정규식 순서 버그) */
    var keepW = /(딴거|딴것|다른거|다른것|나머지|요거빼고|이거빼고|저거빼고|그거빼고)(다|모두|전부|싹)?(치워|꺼|닫아|지워|없애|빼)/.test(s);
    if (keepW) clearAll = false;

    /* ③-b 중간 정정 — "아니야 / 그거 아니야 / 잘못 열었어" (+ 뒤에 새 화면 이름) */
    if (CORR_HEAD.test(s)) {
      var rest = s.replace(CORR_HEAD, '').replace(/^(요|어|음|저기|그)/, '');
      var app2 = targetApp(rest);
      if (app2) {
        var had = closeLastScreen();
        onlyScreen(app2, 'one');
        tell((had ? '방금 연 화면은 닫고 ' : '') + labelOf(app2) + ' 화면으로 바꿔 드릴게요.');
        return true;
      }
      if (!rest || rest.length <= 4 || /^(그거|저거|이거|요거|그게|그건|그거야|그게아니)/.test(rest)) {
        if (closeLastScreen()) { tell('방금 연 화면은 닫았어요. 우리 둘만 보는 2분할로 돌아왔습니다.'); return true; }
      }
    }

    /* ④ 특정 화면 지정: "OO 빼고 다 지워 / OO만 남겨 / OO 크게" */
    if (app && (verbOnly || bigW)) {
      var mode = bigW ? (/전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉/.test(s) ? 'full' : 'solo') : 'one';
      onlyScreen(app, mode);
      if (mode === 'full') tell(NAMES[app] + '만 크게 — 전체화면으로 펼쳐 드릴게요.');
      else if (mode === 'solo') tell(NAMES[app] + '만 크게 펼쳐 드릴게요.');
      else tell(NAMES[app] + '만 남기고 나머지는 닫았어요.');
      return true;
    }

    /* ④-b 위치 지시어 — 위·아래·왼쪽·오른쪽·옆·대각선 ("저거 말고" 포함) */
    var dir = posDir(s);
    if (dir && !app && !/(글씨|소리|목소리|볼륨|요금|날씨|계산서)/.test(s)) {
      var excl0 = /(저거말고|그거말고|이거말고|요거말고|그건말고|저건말고)/.test(s);
      var it0 = intentOf(s);
      /* 위치 말만 있고 시킬 일(크게·닫아·보여…)이 없으면 대화로 넘긴다 — "위로해 줘" 같은 말을 화면 명령으로 오해하지 않게 */
      if (it0 || excl0) {
        var card = pickCard(roomCards(), dir, { exclude: excl0, ref: focusedApp(), text: s });
        if (card) {
          applyRoomIntent(card.app, it0 || 'one');
          return true;
        }
      }
    }

    /* ④-c 레키 단독 — 내 채팅·모니터 다 접고 레키만 화면 꽉 */
    if (!app && /(혼자|단독|너만|니만|레키만|레키혼자|내음성빼고|나빼고|나만빼고)/.test(s)
      && /(나와|나오|보여|띄워|크게|전체|화면|모드|남겨|해|줘)/.test(s)
      && !/(카메라|지도|위치|요금|계산서|cctv|유튜브|라디오|날씨|문서|서류|통역|관제|청구|광고|네이버)/i.test(s)) {
      soloLekiMode();
      return true;
    }
    /* ④-d 레키 단독에서 복귀 — 다시 나와 / 채팅 보여 줘 / 둘만 얘기하자 / 싹 지워 */
    if (isLekiOnly() && (/(다시나와|다시나오|나와|나오|채팅|글창|나도|내창|싹지워|다지워|원래대로|분할로|복귀|돌아와|돌아가)/.test(s) || isAloneTalk(s))) {
      backToTwoRoom();
      V679.leki = 0;
      tell('네, 채팅도 같이 나왔어요 — 우리 둘만 보는 2분할로 돌아왔습니다.');
      return true;
    }

    if (clearAll && !app) {
      backToTwoRoom();
      tell('네, 다 지우고 우리 둘만 얘기해요.');
      return true;
    }
    /* "딴 거 다 치워 / 나머지 다 꺼" → 지금 보고 있는 화면 하나만 남긴다 */
    if (/(딴거|다른거|나머지|나머지들|요거빼고|이거빼고)(다|모두|전부)?(치워|꺼|닫아|지워|빼)/.test(s) || keepW) {
      var keep = focusedApp();
      if (keep && keep !== 'talk' && keep !== 'main') { onlyScreen(keep, 'one'); tell(labelOf(keep) + ' 화면만 남겼어요.'); }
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
      try { if (affirmCmd(raw) === true) return true; } catch (eA) {}
      try { var r = roomCmd(raw); if (r === true) return true; } catch (e) {}
      try { var g = gateCmd(raw); if (g === true) return true; } catch (eG) {}
      return f.apply(this, arguments);
    };
    w.__rkRoom678 = 1;
    /* v711 — 앞선 감싸개(rk-map·rk-laser)의 표시를 이어받아 700ms 마다 다시 감싸는 반복을 막는다 */
    try { if (f.__rkMap710) w.__rkMap710 = 1; if (f.__rkl675) w.__rkl675 = 1; } catch (eCp) {}
    window.rkSmartCmd = w;
  }
  wrap();
  setInterval(wrap, 700);

  /* ── 권한이 꺼져 막힐 때 — 레키가 말로 안내 (#103243 · v711 #106267 보강) ──────
     사장님 지시: "레키가 허용하지 않는 앱? 허용하기 눌러 주세요 말해서 알음 /
     뭐가 안 된다 싶으면 레키가 알려 줄 것" —
     카메라·마이크·위치 권한이 거부되면 화면에 [허용하기] 버튼(권한 안내 창)을 먼저 띄우고,
     레키가 음성(TTS) + 말풍선으로 "○○ 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요" 하고 알려 준다. */
  var PERM = {
    cam: '카메라 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요.',
    mic: '마이크 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요.',
    geo: '위치 권한이 꺼져 있어요! 화면의 허용하기 버튼을 눌러 주세요.',
    net: '인터넷 연결이 끊겼어요! 와이파이나 모바일 데이터를 확인해 주세요.'
  };
  function permDialog() {
    try {
      if (document.getElementById('rk-perm')) return;
      if (window.rkPerm655 && typeof window.rkPerm655.open === 'function') window.rkPerm655.open(true);
    } catch (e0) {}
  }
  function sayProblem(text) {
    /* 음성 + 말풍선 — 대화방이 열려 있으면 그 자리에서, 아니면 방을 열어 말풍선을 보여 준다 */
    try {
      if (vsRoom()) { tell(text); return; }
    } catch (e1) {}
    try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e2) {}
    setTimeout(function () { try { tell(text); } catch (e3) {} }, 520);
  }
  function permTell(kind) {
    var tx = typeof kind === 'string' && PERM[kind] ? PERM[kind] : String(kind == null ? '' : kind);
    if (!tx) return;
    var now = Date.now();
    PERM._t = PERM._t || {};
    var key = PERM[kind] ? kind : tx.slice(0, 24);
    var last = PERM._t[key] || 0;
    if (now - last < 8000) return;          /* 같은 안내가 8초 안에 겹쳐 나가지 않게 */
    PERM._t[key] = now;
    if (kind === 'cam' || kind === 'mic' || kind === 'geo') permDialog();
    sayProblem(tx);
  }
  try { window.rkPermTell = permTell; } catch (ePT) {}
  try {
    window.rkTellProblem = function (text) {
      var tx = String(text == null ? '' : text).trim(); if (!tx) return;
      var now = Date.now(); PERM._t = PERM._t || {};
      var key = 'p:' + tx.slice(0, 30);
      if (now - (PERM._t[key] || 0) < 10000) return;
      PERM._t[key] = now;
      try { if (vsRoom()) { tell(tx); return; } } catch (e0) {}
      try { sayBub(tx); } catch (e1) {}
      try { speakNow(tx); } catch (e2) {}
      try { if (window.setToast) window.setToast(tx); } catch (e3) {}
    };
  } catch (eTP) {}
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
  try {
    if (navigator.geolocation && navigator.geolocation.watchPosition) {
      var g1w = navigator.geolocation.watchPosition.bind(navigator.geolocation);
      navigator.geolocation.watchPosition = function (ok, no, o) {
        return g1w(ok, function (err) {
          try { if (err && (err.code === 1 || err.PERMISSION_DENIED === 1)) permTell('geo'); } catch (e0) {}
          if (typeof no === 'function') no(err);
        }, o);
      };
    }
  } catch (eG3) {}
  /* 네트워크가 끊긴 순간에도 레키가 바로 말로 알려 준다 */
  try {
    if (!window.__rkNet711) {
      window.__rkNet711 = 1;
      window.addEventListener('offline', function () { try { permTell('net'); } catch (eN0) {} });
    }
  } catch (eNet) {}

  /* ── 현장 카메라 칸: 권한이 꺼져도 [폰 카메라로 바로 찍기] (#103224) ────── */
  var CSS = '.rkl-camfile{margin:6px 0 0;padding:0;display:none}'
    + '.rkl-camfile.on{display:block}'
    + '.rkl-camfile label{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-height:54px;padding:8px 10px;border-radius:14px;background:linear-gradient(160deg,#38BDF8,#0284C7);color:#fff;font-size:14px;font-weight:800;box-shadow:0 8px 18px rgba(2,132,199,.32);cursor:pointer;text-align:center}'
    + '.rkl-camfile input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}'
    + '.rkl-camfile small{display:block;margin-top:4px;font-size:10.5px;font-weight:700;color:#2B6E9C;text-align:center}'
    + '.rkm-pad{display:flex;flex-direction:column;gap:5px;padding:5px 6px;min-height:0;flex:1 1 auto;overflow:hidden}'
    + '.rkm-now{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:8px 9px;border-radius:11px;text-align:center;background:radial-gradient(120% 140% at 86% 8%,rgba(56,189,248,.34),rgba(56,189,248,0) 56%),linear-gradient(135deg,#05162A 0%,#0A2745 52%,#0B6CA3 100%);border:1px solid rgba(125,211,252,.28)}'
    + '.rkm-now b{font-size:13px;font-weight:900;color:#E0F2FE;line-height:1.3;letter-spacing:-.3px;white-space:normal}'
    + '.rkm-now span{display:block;font-size:9.5px;font-weight:800;color:#7DD3FC;line-height:1.45;white-space:normal;word-break:keep-all}'
    + '.rkm-row{flex:0 0 auto;display:flex;gap:4px}'
    + '.rkm-btn{flex:1 1 0;min-width:0;font-family:inherit;font-size:10px;font-weight:900;padding:5px 4px;border:0;border-radius:9px;background:linear-gradient(180deg,#38BDF8,#0284C7);color:#fff;cursor:pointer}'
    + '.rkm-btn.gray{flex:0 0 auto;padding:5px 9px;background:#fff;color:#0C4A6E;border:1px solid #BAE6FD}'
    + '.rkm-btn:active{transform:scale(.97)}'
    + '.rkm-list{flex:0 0 auto;display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;gap:3px;overflow-x:auto;overflow-y:hidden;padding-bottom:1px;-webkit-overflow-scrolling:touch;scrollbar-width:none}'
    + '.rkm-note{flex:0 0 auto;margin:auto 0 0;font-size:9px;font-weight:700;color:#0369A1;line-height:1.4;word-break:keep-all}'
    + '.rkm-list::-webkit-scrollbar{display:none}'
    + '.rkm-chip{flex:0 0 auto;font-family:inherit;font-size:9.5px;font-weight:900;padding:4px 8px;border-radius:999px;border:1px solid rgba(2,132,199,.32);background:#fff;color:#0B3A53;white-space:nowrap;cursor:pointer}'
    + '.rkm-chip.gray{font-weight:800;color:#0369A1}'
    + '.rkm-chip[data-on="1"]{color:#fff;background-image:linear-gradient(180deg,#0EA5E9,#0369A1);border-color:transparent}'
    + '.rkm-chip:active{transform:scale(.96)}';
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
      state: function () { return { theme: RM.theme, last: RM.last, playing: RM.playing, connecting: RM.connecting, blocked: RM.blocked, err: RM.err, hasAudio: !!RM.audio }; } },
    pos: posDir, pick: pickCard, cards: roomCards, laser: laserCard, laserNode: laserNode, last: function () { return V679; },
    affirm: isAffirm, gate: gateCmd, goHome: goHome, closeRoom: closeRoomNow, fb: openFbWith, unknown: unknownNudge, trouble: troubleNudge,
    farewell: sayFarewell };

  /* v679 — 시작 */
  try { addCss679(); } catch (eI0) {}
  try { wrapTalk(); } catch (eI1) {}
  try { wrapTalk2(); } catch (eI2) {}
  try { wrapLaser(); } catch (eI3) {}
  try { wrapEnd(); } catch (eI4) {}
  try { watchTrouble(); } catch (eI5) {}
  setInterval(function () { try { wrapTalk(); } catch (e0) {} try { wrapTalk2(); } catch (e1) {} try { wrapLaser(); } catch (e2) {} try { wrapEnd(); } catch (e3) {} try { addCss679(); } catch (e4) {} }, 1200);
})();
