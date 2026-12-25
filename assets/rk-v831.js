/* ══════════════════════════════════════════════════════════════════════════════
   rk-v831.js — 음성 대화방 배경 영상 v831 (로컬 미리보기 · 커밋/푸시/배포 금지)
     · 시간대(위치 일출·일몰 기준) × 계절 × 날씨 × 기념일(크리스마스) 자동 선택
     · 그룹 안 여러 클립 순환 로테이션(셔플 → 끝나면 다음 클립 교차 페이드 0.9s → 한 바퀴 돌면 reshuffle)
       → 20~30분 내내 같은 화면 반복 없음 · 방을 열 때마다 시작 클립 랜덤
     · 날씨 세분화: clear/partly/cloudy/fog/rain/heavyrain/storm/snow/heavysnow/wind/dust
       (WMO weather_code + 강수·돌풍·시정·PM10 — Open-Meteo 무료 API, 키 없음)
     · 배경 위 작은 정보 한 줄: 일출·일몰 + 지금 단계(일몰까지 ○분/노을 시간/밤) + 해안 근처면 물때(만조·간조·들물/썰물, Open-Meteo Marine sea_level_height_msl)
       · 줄을 누르면 끄고 켜짐(localStorage rk831_info_v1)
     · 위험 안내 자막 배너: 호우·대설·강풍·태풍급·폭염(일사병)·한파·열대야·안개·황사 (10초 뒤 자동 사라짐)
       — 공식 기상청 특보 API는 키 필요 → Open-Meteo 예보 수치 기반 규칙으로 띄움
     · v828 수동 선택 유지: window.__rk828.setBg('sunset' | 'night-moon' …) → v831 로 위임(그룹/클립)
   검증용 API: window.__rk831.state() · setBg(name|null) · setWeather(w) · setHour(h) · setDate(iso)
               · setLatLng(lat,lng) · refresh(force) · next() · pool(ctx) · classify(code,meta) · bandOf(hour, sun) · groups
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk831) return;
  var VERSION = '831';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function cs(el) { try { return el ? getComputedStyle(el) : null; } catch (e) { return null; } }
  function now() { return Date.now(); }
  function rect(el) {
    try { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }
    catch (e) { return null; }
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(d) { try { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function minText(mins) {
    mins = Math.max(0, Math.round(mins));
    var h = Math.floor(mins / 60), m = mins % 60;
    if (h > 0 && m > 0) return h + '시간 ' + m + '분';
    if (h > 0) return h + '시간';
    return m + '분';
  }

  var BASE = 'assets/voice-bg/voice-bg-';
  var GROUPS = {
  'moon': ["night-moon", "moon-big", "moon-orange"],
  'star': ["milky-1", "milky-2", "milky-3", "milky-4", "stars-1", "stars-2"],
  'startrail': ["startrail-1", "startrail-2", "startrail-3"],
  'meteor': ["meteor-1"],
  'aurora': ["aurora-1", "aurora-2"],
  'nightsea': ["nightsea-1", "nightsea-2"],
  'nightcity': ["nightcity-3"],   /* v834 — 야간 도로 위 차가 지나가는 클립 제외: nightcity-1(교차로 차량·버스·오토바이 궤적) · nightcity-2(횡단보도 위 차량 헤드라이트) · 보케 nightcity-3 만 유지 */
  'snow-night': ["snow-night", "snow-night-2", "snow-night-3", "snow-night-4"],
  'snow-day': ["snow", "snow-day-2", "snow-day-3", "snow-day-4"],
  'snow-walk': ["snow-walk-1", "snow-walk-2", "snow-walk-3"],
  'snow-sled': ["snow-sled-1", "snow-sled-2"],
  'snow-storm': ["snow-storm-1", "snow-storm-2"],
  'christmas': ["xmas-3", "xmas-5"],   /* v834 — 가로수 꼬마전구 도로 위 붉은/흰 차량 불빛 궤적 xmas-4 제외 · v832 의 xmas-2 제외 유지 · 차분한 보케·트리·눈길만 */
                                       /* v838 — xmas-1(붉은·노란 번쩍이는 보케) 완전 삭제(#172276·#172310 «지금 보여지는 영상 삭제») · christmas 그룹 전체(xmas-3·xmas-5)는 밤 장면이라 일몰~일출(band=night)에만 */
  'beach': ["beach-1", "beach-2", "beach-3", "beach-4", "beach-5"],
  'dawn': ["dawn", "dawn-2", "dawn-3", "dawn-4"],
  'sunset': ["sunset", "sunset-alt", "sunset-2", "sunset-3", "sunset-4"],
  'cloudy': ["cloudy", "cloudy-2"],
  'fog': ["fog-1", "fog-2", "fog-3"],
  'rain-day': ["rain-day", "rainday-2", "rainday-3", "rainday-5"],   /* v834 — 도로 위 차·버스·택시가 지나가는 rainday-4 제외 */
  'rain-heavy': ["heavyrain-1", "heavyrain-2", "heavyrain-4"],   /* v834 — 교차로 차량이 지나가며 불빛 비추는 heavyrain-3 제외 */
  'storm': ["storm-1", "storm-2"],
  'wind': ["wind-1", "wind-2"],
  'autumn': ["autumn-1", "autumn-2", "autumn-3"],
  'spring': ["spring-1", "spring-2", "spring-3", "spring-4"],
  'dust': ["dust-1", "dust-2"],
  'day-clear': ["day-clear"],
  'rain-night': ["rain-night", "rain"]
  };
  /* 그룹별 대체 창색(로드 전 번쩍임 방지) */
  var FB = {
    moon: '#04070f', star: '#05070f', startrail: '#040814', meteor: '#06101f', aurora: '#05110d', nightsea: '#071019', nightcity: '#0b0a12',
    'snow-night': '#0a1019', 'snow-day': '#5a6470', 'snow-walk': '#66707a', 'snow-sled': '#6b7480', 'snow-storm': '#77818c',
    christmas: '#140b0c', beach: '#0f4862', dawn: '#1a2038', sunset: '#3a1c12', cloudy: '#333e4c', fog: '#4a5560',
    'rain-day': '#1d2c3c', 'rain-heavy': '#0c1826', 'rain-night': '#070d18', storm: '#05070c', wind: '#2f3e3c',
    autumn: '#3a1a10', spring: '#3a2430', dust: '#4d4232', 'day-clear': '#123c63'
  };
  /* v838 — 야간(일몰~일출 · band=night) 전용 그룹 — 낮(일출~일몰)에는 절대 선택 금지! ("낮이잖아" #172328)
     · 달·별·유성·오로라·밤바다·밤도시·밤 눈·밤 비·크리스마스(밤 보케·밤 눈 트리) — 모두 밤 장면 클립 */
  var NIGHT_GROUPS = { moon: 1, star: 1, startrail: 1, meteor: 1, aurora: 1, nightsea: 1, nightcity: 1, 'snow-night': 1, 'rain-night': 1, christmas: 1 };
  function isNightGroup(g) { return !!NIGHT_GROUPS[g]; }
  function isNightSlug(slug) { return isNightGroup(groupOf(slug)); }
  /* 낮에 야간 클립·그룹이 요청되면 반드시 이 주간 그룹으로 바꿔 재생 */
  function dayFallbackClip() {
    var c = ctxNow();
    var pools = poolGroups(c);
    for (var i = 0; i < pools.length; i++) {
      var g = pools[i];
      if (isNightGroup(g)) continue;
      var arr = GROUPS[g]; if (arr && arr.length) return arr[Math.floor(Math.random() * arr.length)];
    }
    return 'day-clear';
  }
  /* 그룹별 대체 그룹(영상 오류 시) */
  var ALT = { meteor: 'star', startrail: 'star', aurora: 'star', nightsea: 'star', 'snow-walk': 'snow-day', 'snow-sled': 'snow-day', 'snow-storm': 'snow-day', 'rain-heavy': 'rain-day', storm: 'rain-heavy', wind: 'cloudy', dust: 'fog', 'day-clear': 'beach' };
  /* v828 옛 슬롯 이름 → v831 그룹 */
  var OLD_MAP = { dawn: 'dawn', 'day-clear': 'day-clear', sunset: 'sunset', 'night-moon': 'moon', rain: 'rain-heavy', 'rain-day': 'rain-day', 'rain-night': 'rain-night', snow: 'snow-day', 'snow-night': 'snow-night', cloudy: 'cloudy' };
  var WX_TTL = 10 * 60 * 1000, FADE_MS = 900, ALERT_MS = 10000;
  var LS_INFO = 'rk831_info_v1', LS_POS = 'rk831_pos_v1', LS_ALERT = 'rk831_alert_seen_v1';
  var DEF_POS = { lat: 37.3345, lng: 126.8636 };

  var S = {
    open: false, visible: false, tick: 0, errors: 0,
    slot: '', group: '', manual: '', why: '', orient: '', src: '',
    band: '', season: '', holiday: '', wxClass: 'clear', code: null, wxSrc: 'fallback', wxAt: 0, wxPend: false,
    playlist: [], idx: -1, plays: 0, loads: 0, fades: 0, videoErrors: 0, blocked: 0, reduced: false,
    fakeHour: null, fakeWeather: '', fakeDate: '', fakePos: null,
    pos: null, meta: null, sun: null, tide: null, alert: null, alertAt: 0, alertKey: '',
    infoOn: true, infoText: '', openAt: 0, ctxKey: '', nextTimer: 0
  };
  var V = { cur: 'b', token: 0, activeKey: '', timers: [], bound: false, switchAt: 0 };

  try { S.infoOn = localStorage.getItem(LS_INFO) !== '0'; } catch (e0) {}

  /* ── 유틸 ───────────────────────────────────────────────────────────── */
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function groupOf(slug) { for (var g in GROUPS) if (GROUPS[g].indexOf(slug) >= 0) return g; return ''; }
  function allSlugs() { var a = []; for (var g in GROUPS) a = a.concat(GROUPS[g]); return a; }
  function slugUrl(slug, orient) { return BASE + slug + (orient === 'portrait' ? '-portrait' : '') + '.mp4'; }
  function orientNow() { try { return (window.innerHeight > window.innerWidth) ? 'portrait' : 'landscape'; } catch (e) { return 'portrait'; } }
  function isReduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  /* ── 날씨 분류 ──────────────────────────────────────────────────────── */
  function classify(code, m) {
    m = m || {};
    var c = (code === null || code === undefined || code === '') ? null : Number(code);
    var wx = 'clear';
    if (c !== null && isFinite(c)) {
      if (c >= 95 && c <= 99) wx = 'storm';
      else if (c === 65 || c === 66 || c === 67 || c === 82) wx = 'heavyrain';
      else if (c === 63 || c === 80 || c === 81 || (c >= 51 && c <= 57) || c === 61) wx = 'rain';
      else if (c === 75 || c === 86) wx = 'heavysnow';
      else if (c === 71 || c === 73 || c === 77 || c === 85) wx = 'snow';
      else if (c === 45 || c === 48) wx = 'fog';
      else if (c === 3) wx = 'cloudy';
      else if (c === 2) wx = 'partly';
      else if (c === 0 || c === 1) wx = 'clear';
    }
    var gust = (m.gust === null || m.gust === undefined) ? null : Number(m.gust);
    var vis = (m.vis === null || m.vis === undefined) ? null : Number(m.vis);
    var pm10 = (m.pm10 === null || m.pm10 === undefined) ? null : Number(m.pm10);
    if (vis !== null && isFinite(vis) && vis < 800 && (wx === 'clear' || wx === 'partly' || wx === 'cloudy')) wx = 'fog';
    if (gust !== null && isFinite(gust) && gust >= 55 && (wx === 'clear' || wx === 'partly' || wx === 'cloudy')) wx = 'wind';
    if (pm10 !== null && isFinite(pm10) && pm10 >= 150 && (wx === 'clear' || wx === 'partly' || wx === 'cloudy' || wx === 'wind' || wx === 'fog')) wx = 'dust';
    return wx;
  }

  /* ── 시간대 ─────────────────────────────────────────────────────────── */
  function bandOf(hour, sun) {
    var h = Number(hour);
    if (!isFinite(h)) h = 0;
    if (sun && sun.rise && sun.set) {
      var sr = new Date(sun.rise), ss = new Date(sun.set);
      if (isFinite(sr.getTime()) && isFinite(ss.getTime())) {
        var rh = sr.getHours() + sr.getMinutes() / 60, sh = ss.getHours() + ss.getMinutes() / 60;
        if (h < rh - 0.75) return 'night';
        if (h < rh + 1.0) return 'dawn';
        if (h < sh - 1.25) return 'day';
        if (h < sh + 0.5) return 'sunset';
        return 'night';
      }
    }
    if (h >= 5 && h < 7) return 'dawn';
    if (h >= 7 && h < 16) return 'day';
    if (h >= 16 && h < 19) return 'sunset';
    return 'night';
  }

  function dateNow() {
    if (S.fakeDate) { var d = new Date(S.fakeDate); if (isFinite(d.getTime())) return d; }
    return new Date();
  }
  function hourNow() {
    if (S.fakeHour !== null && S.fakeHour !== undefined && isFinite(Number(S.fakeHour))) return Number(S.fakeHour);
    var d = dateNow(); return d.getHours() + d.getMinutes() / 60;
  }
  function seasonOf(d) { var m = d.getMonth() + 1; return m >= 3 && m <= 5 ? 'spring' : (m >= 6 && m <= 8 ? 'summer' : (m >= 9 && m <= 11 ? 'autumn' : 'winter')); }
  function holidayOf(d) { var m = d.getMonth() + 1, dd = d.getDate(); return (m === 12 && (dd === 24 || dd === 25)) ? 'christmas' : ''; }

  function ctxNow() {
    var d = dateNow();
    var band = bandOf(hourNow(), (S.meta && S.meta.sun && !S.fakeHour) ? S.meta.sun : null);
    return {
      season: seasonOf(d), holiday: holidayOf(d), band: band,
      wx: S.fakeWeather || S.wxClass || 'clear',
      hour: hourNow(), day: d.getDate(), month: d.getMonth() + 1
    };
  }
  function ctxKey(c) { return [c.season, c.holiday, c.band, c.wx].join('|'); }

  /* ── 그룹 풀(우선순위 순) ──────────────────────────────────────────── */
  function poolGroups(c) {
    var season = c.season, band = c.band, wx = c.wx, holiday = c.holiday;
    var pools = [];
    var night = (band === 'night');
    function add(g) {
      /* v838 — 낮(일몰~일출 밖)에는 야간 클립 그룹 절대 금지 */
      if (!night && isNightGroup(g)) return;
      if (GROUPS[g] && pools.indexOf(g) < 0) pools.push(g);
    }
    if (wx === 'storm') { add('storm'); add('rain-heavy'); add('rain-night'); add('fog'); }
    else if (wx === 'heavyrain') { add('rain-heavy'); add(night ? 'rain-night' : 'rain-day'); add('storm'); }
    else if (wx === 'rain') { if (night) { add('rain-night'); add('rain-heavy'); add('rain-day'); } else { add('rain-day'); add('rain-heavy'); } }
    else if (wx === 'snow' || wx === 'heavysnow') {
      if (wx === 'heavysnow') add('snow-storm');
      if (night) { add('snow-night'); add('snow-day'); add('snow-walk'); add('snow-sled'); }
      else { add('snow-day'); add('snow-walk'); add('snow-sled'); if (wx === 'heavysnow') add('snow-storm'); }
    }
    else if (wx === 'fog') { add('fog'); add('cloudy'); if (season === 'spring') add('spring'); if (season === 'autumn') add('autumn'); }
    else if (wx === 'dust') { add('dust'); add('fog'); add('cloudy'); }
    else if (wx === 'wind') {
      add('wind');
      if (night) { add('star'); add('moon'); add('nightcity'); add('startrail'); }
      else if (band === 'sunset') { add('sunset'); add('cloudy'); }
      else if (band === 'dawn') { add('dawn'); add('fog'); }
      else { add('cloudy'); add(season === 'summer' ? 'beach' : (season === 'spring' ? 'spring' : (season === 'autumn' ? 'autumn' : 'snow-day'))); }
    }
    else if (wx === 'cloudy') {
      if (night) { add('nightcity'); add('star'); add('moon'); add('cloudy'); }
      else if (band === 'sunset') { add('cloudy'); add('sunset'); }
      else if (band === 'dawn') { add('fog'); add('cloudy'); add('dawn'); }
      else { add('cloudy'); add('fog'); if (season === 'summer') add('beach'); }
    }
    else { /* clear · partly */
      if (night) { add('star'); add('moon'); add('startrail'); add('meteor'); add('nightsea'); add('nightcity'); add('aurora'); }
      else if (band === 'dawn') { add('dawn'); add('fog'); if (season === 'spring') add('spring'); add('sunset'); }
      else if (band === 'sunset') { add('sunset'); add('cloudy'); }
      else {
        if (season === 'summer') { add('beach'); add('day-clear'); add('cloudy'); }
        else if (season === 'spring') { add('spring'); add('day-clear'); add('cloudy'); }
        else if (season === 'autumn') { add('autumn'); add('day-clear'); add('cloudy'); }
        else { add('snow-day'); add('snow-walk'); add('snow-sled'); add('day-clear'); }
      }
    }
    /* v838 최종 필터 — 낮에는 야간 그룹을 하나도 남기지 않는다 */
    if (!night) pools = pools.filter(function (g) { return !isNightGroup(g); });
    return pools;
  }

  /* 로테이션 재생목록 — 1순위 그룹 클립을 먼저(그룹 안은 섞음), 나머지 그룹은 번갈아 끼워넣기
     · 크리스마스(12/24~12/25)는 «밤(band=night)에만» christmas 그룹 1순위 — 낮에는 christmas(밤 보케·밤 눈 트리) 금지 (v838 #172328) */
  function buildPlaylist(c, avoidFirst) {
    c = c || ctxNow();
    var pools = poolGroups(c);
    var night = (c.band === 'night');
    var xmasOn = night && c.holiday === 'christmas' && GROUPS['christmas'] && GROUPS['christmas'].length > 0;
    var order = xmasOn ? ['christmas'].concat(pools.filter(function (g) { return g !== 'christmas'; })) : pools;
    if (!night) order = order.filter(function (g) { return !isNightGroup(g); });
    var per = order.map(function (g) { return shuffle(GROUPS[g] || []).map(function (s) { return { slug: s, group: g }; }); });
    var out = (per[0] || []).slice();
    var rest = per.slice(1);
    var maxLen = 0; rest.forEach(function (r) { if (r.length > maxLen) maxLen = r.length; });
    for (var i = 0; i < maxLen; i++) for (var k = 0; k < rest.length; k++) if (rest[k][i]) out.push(rest[k][i]);
    var prim = (per[0] || []).length;
    if (avoidFirst && out.length > 1 && out[0].slug === avoidFirst && prim > 0) {
      if (prim > 1) { var kk = 1 + Math.floor(Math.random() * (prim - 1)); var t = out[0]; out[0] = out[kk]; out[kk] = t; }
      else if (out.length > prim) { var kk2 = prim + Math.floor(Math.random() * (out.length - prim)); var t2 = out[0]; out[0] = out[kk2]; out[kk2] = t2; }
    }
    S.primaryN = prim;
    return out;
  }

  /* ── 레이어 ──────────────────────────────────────────────────────────── */
  function ensureLayer() {
    var room = id('rk816lRoom'); if (!room) return null;
    var bg = id('rk831Bg');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'rk831Bg'; bg.setAttribute('aria-hidden', 'true');
      bg.innerHTML =
        '<video class="rk831-v rk831-v-a" id="rk831VA" muted loop playsinline preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<video class="rk831-v rk831-v-b" id="rk831VB" muted loop playsinline preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
        + '<div class="rk831-scrim" id="rk831Scrim" aria-hidden="true"></div>'
        + '<div class="rk831-info" id="rk831Info" role="button" tabindex="0" title="눌러서 정보 줄 끄기/켜기"></div>'
        + '<div class="rk831-alert" id="rk831Alert" hidden></div>';
      room.appendChild(bg);
      ['rk831VA', 'rk831VB'].forEach(function (kid) {
        var v = id(kid);
        if (!v) return;
        try { v.muted = true; v.defaultMuted = true; v.volume = 0; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.loop = false; v.removeAttribute('loop'); } catch (e0) {}
      });
      var info = id('rk831Info');
      if (info) {
        try {
          info.addEventListener('click', function () { setInfo(!S.infoOn); });
          info.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setInfo(!S.infoOn); } });
        } catch (e1) {}
      }
      var al = id('rk831Alert');
      if (al) { try { al.addEventListener('click', function () { hideAlert(); }); } catch (e2) {} }
    }
    if (!V.bound) {
      V.bound = true;
      try { window.addEventListener('resize', onResize, { passive: true }); window.addEventListener('orientationchange', onResize, { passive: true }); } catch (e3) {}
    }
    return bg;
  }
  function vid(k) { return id(k === 'a' ? 'rk831VA' : 'rk831VB'); }
  function otherKey(k) { return k === 'a' ? 'b' : 'a'; }
  function releaseV(v) { if (!v) return; try { v.pause(); } catch (e0) {} try { v.classList.remove('is-on'); } catch (e1) {} try { v.removeAttribute('src'); v.load(); } catch (e2) {} }

  function showClip(slug, why, depth) {
    depth = depth || 0;
    var room = id('rk816lRoom'); if (!room) return false;
    if (allSlugs().indexOf(slug) < 0) slug = 'milky-1';
    /* v838 — 낮(일몰~일출 밖)에는 야간 클립 절대 금지: 자동·수동·오류 폴백 어느 경로로 들어와도 주간 클립으로 교체 (#172328 «낮이잖아») */
    try {
      if (ctxNow().band !== 'night' && isNightSlug(slug)) {
        var dfb = dayFallbackClip();
        try { window.__rk831NightBlocked = { slug: slug, to: dfb, why: why || '', at: now() }; } catch (eNb0) {}
        slug = dfb;
      }
    } catch (eNb1) {}
    ensureLayer();
    var grp = groupOf(slug) || 'star';
    var orient = orientNow();
    var url = slugUrl(slug, orient);
    var oldKey = V.cur, oldV = vid(oldKey);
    var nextKey = otherKey(oldKey), nextV = vid(nextKey);
    var token = ++V.token;
    S.loads++;
    S.slot = slug; S.group = grp; S.orient = orient; S.src = url; S.why = why || '';
    room.setAttribute('data-rk831-slot', slug); room.setAttribute('data-rk831-group', grp);
    try { room.style.setProperty('--rk831-fb', FB[grp] || '#04101c'); } catch (e0) {}
    room.classList.add('rk831-on');
    V.cur = nextKey;
    V.switchAt = now();
    try {
      nextV.classList.remove('is-on');
      nextV.muted = true; nextV.defaultMuted = true; nextV.loop = false; nextV.removeAttribute('loop'); nextV.playsInline = true;
      nextV.pause();
      nextV.src = url; nextV.load();
      nextV.currentTime = 0;
    } catch (e1) { S.errors++; return false; }

    var started = false;
    function clearWait() { try { nextV.removeEventListener('loadeddata', onReady); nextV.removeEventListener('canplay', onReady); } catch (e) {} }
    function fadeIn() {
      if (token !== V.token) return;
      try { nextV.classList.add('is-on'); } catch (e2) {}
      V.activeKey = nextKey; S.fades++; S.plays++;
      if (oldV && oldV !== nextV) {
        V.timers.push(setTimeout(function () { try { if (oldV !== vid(V.cur)) oldV.classList.remove('is-on'); } catch (e3) {} }, 30));
        V.timers.push(setTimeout(function () {
          try { if (oldV === vid(V.cur)) return; oldV.classList.remove('is-on'); releaseV(oldV); } catch (e4) {}
        }, FADE_MS + 120));
      }
      try { window.__rk831LastClip = { slug: slug, group: grp, url: url, at: now(), why: why || '' }; } catch (e5) {}
      scheduleNext(nextV, token);
    }
    function onReady() {
      if (token !== V.token || started) return;
      started = true; clearWait();
      if (isReduced()) {
        S.reduced = true;
        try { nextV.currentTime = 0.04; } catch (e0) {}
        try { nextV.pause(); } catch (e1) {}
        fadeIn();
        return;
      }
      S.reduced = false;
      var p = null;
      try { p = nextV.play(); } catch (e2) { p = null; }
      if (p && typeof p.then === 'function') p.then(function () { fadeIn(); }).catch(function () { S.blocked++; fadeIn(); });
      else fadeIn();
    }
    function onEnded() {
      if (token !== V.token) return;
      try { nextV.removeEventListener('ended', onEnded); nextV.removeEventListener('timeupdate', onTime); } catch (e0) {}
      if (S.open && !S.manualClosed) nextClip('ended');
    }
    function onTime() {
      if (token !== V.token) return;
      try {
        if (nextV.duration && isFinite(nextV.duration) && nextV.currentTime >= nextV.duration - 0.12) {
          nextV.removeEventListener('timeupdate', onTime); nextV.removeEventListener('ended', onEnded);
          if (S.open) nextClip('timeupdate');
        }
      } catch (e0) {}
    }
    function onErr() {
      if (token !== V.token) return;
      try { nextV.removeEventListener('error', onErr); } catch (e0) {}
      S.videoErrors++;
      if (depth >= 3) return;
      var fb = ALT[grp] || '';
      var fbList = GROUPS[fb] || [];
      if (fbList.length) { showClip(fbList[depth % fbList.length], 'fallback-alt', depth + 1); return; }
      var fb2 = GROUPS['star'][depth % GROUPS['star'].length];
      if (fb2 && fb2 !== slug) showClip(fb2, 'fallback-star', depth + 1);
    }
    nextV.addEventListener('loadeddata', onReady);
    nextV.addEventListener('canplay', onReady);
    nextV.addEventListener('ended', onEnded);
    nextV.addEventListener('timeupdate', onTime);
    nextV.addEventListener('error', onErr);
    return true;
  }

  function scheduleNext(v, token) {
    try { if (S.nextTimer) clearTimeout(S.nextTimer); } catch (e0) {}
    function arm() {
      if (token !== V.token || !S.open) return;
      var d = 0; try { d = v.duration; } catch (e0) {}
      if (!d || !isFinite(d)) { S.nextTimer = setTimeout(arm, 600); return; }
      var ms = Math.max(1200, (d - (v.currentTime || 0) + 0.25) * 1000);
      S.nextTimer = setTimeout(function () { if (token === V.token && S.open) nextClip('timer'); }, ms);
    }
    S.nextTimer = setTimeout(arm, 500);
  }

  function nextClip(why) {
    if (!S.open) return '';
    if (!S.playlist.length) { startAuto('init'); return S.slot; }
    if (S.idx >= S.playlist.length - 1) {
      /* 한 바퀴 끝 → 다시 섞어 반복(직전 클립은 맨 앞에 오지 않게) */
      var last = S.slot;
      S.playlist = S.manual ? manualPlaylist(S.manual, last) : buildPlaylist(ctxNow(), last);
      S.idx = 0;
    } else S.idx++;
    var it = S.playlist[S.idx];
    if (!it) return '';
    showClip(it.slug, why || 'next');
    return it.slug;
  }

  function manualPlaylist(m, avoid) {
    var g = m.indexOf('clip:') === 0 ? '' : (m.indexOf('group:') === 0 ? m.slice(6) : '');
    if (m.indexOf('clip:') === 0) { var s = m.slice(5); return [{ slug: s, group: groupOf(s) }]; }
    var arr = shuffle(GROUPS[g] || []);
    if (avoid && arr.length > 1 && arr[0] === avoid) { var k = 1 + Math.floor(Math.random() * (arr.length - 1)); var t = arr[0]; arr[0] = arr[k]; arr[k] = t; }
    return arr.map(function (s) { return { slug: s, group: g }; });
  }

  function pauseAll() { ['a', 'b'].forEach(function (k) { var v = vid(k); if (v) { try { v.pause(); } catch (e0) {} } }); }
  function resumeActive() {
    var v = vid(V.cur);
    if (!v || !v.getAttribute('src') || S.reduced) return;
    try { var p = v.play(); if (p && typeof p.catch === 'function') p.catch(function () { S.blocked++; }); } catch (e0) {}
  }
  function stopAll() {
    V.token++;
    try { if (S.nextTimer) clearTimeout(S.nextTimer); } catch (e0) {}
    ['a', 'b'].forEach(function (k) { releaseV(vid(k)); });
    var room = id('rk816lRoom');
    if (room) { room.classList.remove('rk831-on'); try { room.removeAttribute('data-rk831-slot'); room.removeAttribute('data-rk831-group'); } catch (e0) {} }
    V.activeKey = ''; S.slot = ''; S.src = ''; S.visible = false;
  }
  function onResize() {
    if (!S.open || !S.slot) return;
    var ori = orientNow();
    if (ori !== S.orient) showClip(S.slot, 'resize');
  }

  /* ── 위치·날씨·조석·기상 정보 ──────────────────────────────────────── */
  function getPos(force) {
    if (S.fakePos) return Promise.resolve(S.fakePos);
    if (S.pos && !force) return Promise.resolve(S.pos);
    return new Promise(function (resolve) {
      var cached = null;
      try { cached = JSON.parse(localStorage.getItem(LS_POS) || 'null'); } catch (e0) {}
      function done(p) { S.pos = p; try { localStorage.setItem(LS_POS, JSON.stringify({ lat: p.lat, lng: p.lng, at: now() })); } catch (e1) {} resolve(p); }
      try {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(function (gp) {
            var lat = gp.coords.latitude, lng = gp.coords.longitude;
            if (isFinite(lat) && isFinite(lng)) done({ lat: lat, lng: lng, src: 'gps' }); else resolve(cached || DEF_POS);
          }, function () { resolve(cached || DEF_POS); }, { enableHighAccuracy: false, timeout: 6000, maximumAge: 600000 });
        } else resolve(cached || DEF_POS);
      } catch (e2) { resolve(cached || DEF_POS); }
    });
  }
  function fjson(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function parseMeta(j, marine, air) {
    var m = { sun: null, temp: null, app: null, gust: null, vis: null, pm10: null, precipSum: null, maxPrecip: null, snowSum: 0, maxSnow: 0, maxGust: 0, appMax: null, appMin: null, tMax: null, tMin: null, elev: null, coastal: false, seaLevel: null, coastalSrc: '' };
    if (j) {
      m.elev = (typeof j.elevation === 'number') ? j.elevation : null;
      var cur = j.current || {};
      if (typeof cur.temperature_2m === 'number') m.temp = cur.temperature_2m;
      if (typeof cur.apparent_temperature === 'number') m.app = cur.apparent_temperature;
      if (typeof cur.wind_gusts_10m === 'number') m.gust = cur.wind_gusts_10m;
      var dd = j.daily || {};
      if (dd.sunrise && dd.sunrise[0] && dd.sunset && dd.sunset[0]) m.sun = { rise: dd.sunrise[0], set: dd.sunset[0] };
      if (dd.temperature_2m_max) m.tMax = dd.temperature_2m_max[0];
      if (dd.temperature_2m_min) m.tMin = dd.temperature_2m_min[0];
      if (dd.precipitation_sum) m.precipSum = dd.precipitation_sum[0];
      if (dd.snowfall_sum) m.snowSum = dd.snowfall_sum[0] || 0;
      var hh = j.hourly || {};
      if (hh.time && hh.precipitation) { for (var i = 0; i < hh.precipitation.length; i++) { var pv = hh.precipitation[i]; if (typeof pv === 'number' && (m.maxPrecip === null || pv > m.maxPrecip)) m.maxPrecip = pv; } }
      if (hh.snowfall) { for (var i2 = 0; i2 < hh.snowfall.length; i2++) { var sv = hh.snowfall[i2]; if (typeof sv === 'number' && sv > m.maxSnow) m.maxSnow = sv; } }
      if (hh.wind_gusts_10m) { for (var i3 = 0; i3 < hh.wind_gusts_10m.length; i3++) { var gv = hh.wind_gusts_10m[i3]; if (typeof gv === 'number' && gv > m.maxGust) m.maxGust = gv; } }
      if (hh.apparent_temperature) {
        if (typeof hh.apparent_temperature[0] === 'number') for (var i4 = 0; i4 < hh.apparent_temperature.length; i4++) {
          var av = hh.apparent_temperature[i4];
          if (typeof av === 'number') { if (m.appMax === null || av > m.appMax) m.appMax = av; if (m.appMin === null || av < m.appMin) m.appMin = av; }
        }
      }
      if (hh.visibility) {
        var hi = 0, best = 1e9;
        var curT = (j.current && j.current.time) ? String(j.current.time).slice(0, 13) : '';
        for (var i5 = 0; i5 < hh.visibility.length; i5++) {
          var vv = hh.visibility[i5]; if (typeof vv !== 'number') continue;
          if (curT && hh.time && String(hh.time[i5]).slice(0, 13) === curT) { best = vv; hi = i5; break; }
          if (vv < best) { best = vv; hi = i5; }
        }
        if (best < 1e9) m.vis = best;
      }
    }
    if (air) {
      var ac = air.current || air;
      if (typeof ac.pm10 === 'number') m.pm10 = ac.pm10;
    }
    if (marine) {
      var mc = marine.current || {};
      if (typeof mc.wave_height === 'number') m.coastal = true;     /* 파고 값이 있으면 해안 격자 */
      m.seaLevel = (typeof mc.sea_level_height_msl === 'number') ? mc.sea_level_height_msl : null;
      m.coastalSrc = m.coastal ? 'marine-wave' : '';
    }
    m.sunText = m.sun ? { rise: m.sun.rise, set: m.sun.set } : null;
    return m;
  }

  function computeTide(marine) {
    try {
      if (!marine || !S.meta || !S.meta.coastal) return null;
      var hh = marine.hourly || {};
      var t = hh.time || [], h = hh.sea_level_height_msl || [];
      if (t.length < 4 || h.length < 4) return null;
      var curT = (marine.current && marine.current.time) ? marine.current.time : null;
      var curV = (marine.current && typeof marine.current.sea_level_height_msl === 'number') ? marine.current.sea_level_height_msl : null;
      var ci = 0, bestd = 1e9;
      for (var i = 0; i < t.length; i++) {
        if (curT) { var d = Math.abs(new Date(t[i]).getTime() - new Date(curT).getTime()); if (d < bestd) { bestd = d; ci = i; } }
      }
      var trend = '';
      var a = (curV !== null) ? curV : h[ci];
      var b = h[Math.min(ci + 1, h.length - 1)];
      if (typeof a === 'number' && typeof b === 'number') trend = b >= a ? 'rising' : 'falling';
      var nextHigh = null, nextLow = null;
      for (var k = ci + 1; k < h.length - 1; k++) {
        var v = h[k];
        if (typeof v !== 'number' || typeof h[k - 1] !== 'number' || typeof h[k + 1] !== 'number') continue;
        if (!nextHigh && v >= h[k - 1] && v >= h[k + 1]) nextHigh = { time: t[k], v: v };
        if (!nextLow && v <= h[k - 1] && v <= h[k + 1]) nextLow = { time: t[k], v: v };
        if (nextHigh && nextLow) break;
      }
      return { trend: trend, cur: a, nextHigh: nextHigh, nextLow: nextLow };
    } catch (e0) { return null; }
  }

  function buildAlert(m) {
    if (!m) return null;
    var list = [];
    var elev = (typeof m.elev === 'number') ? m.elev : 0;
    if (m.maxPrecip !== null && (m.maxPrecip >= 20 || (m.precipSum !== null && m.precipSum >= 80))) {
      list.push({ id: 'rain', pri: 1, text: (elev >= 200 ? '산간 계곡·하천 급류 주의 — ' : '') + '오늘 호우 예보, 계곡·하천·지하차도 근처는 피하세요' });
    }
    if ((m.snowSum || 0) >= 5 || (m.maxSnow || 0) >= 2) {
      list.push({ id: 'snow', pri: 2, text: (elev >= 300 ? '산간 대설·고립 주의 — ' : '대설 예보 — ') + '빙판길·눈길 운전 조심하세요' });
    }
    if ((m.maxGust || 0) >= 100) list.push({ id: 'typhoon', pri: 0, text: '태풍급 강풍 — 외출을 자제하고 차량은 안전한 곳으로 옮기세요' });
    else if ((m.maxGust || 0) >= 60) list.push({ id: 'wind', pri: 3, text: (m.coastal ? '해안 강풍·높은 물결 주의 — ' : '강풍 예보 — ') + '간판·낙하물 조심하세요' });
    if ((m.appMax !== null && m.appMax >= 33) || (m.app !== null && m.app >= 33)) list.push({ id: 'heat', pri: 2, text: '폭염·일사병 주의 — 물 자주 마시고 한낮 작업은 피하세요, 차 안에 두고 내리지 마세요' });
    if ((m.appMin !== null && m.appMin <= -12) || (m.tMin !== null && m.tMin <= -10)) list.push({ id: 'cold', pri: 2, text: '한파 주의 — 빙판·동상 조심하고 외출 시 방한하세요' });
    if (m.tMin !== null && m.tMin >= 25) list.push({ id: 'yeoldae', pri: 4, text: '열대야 — 밤에도 더워요, 물 자주 마시고 잠자리 환기하세요' });
    if (m.vis !== null && m.vis < 500) list.push({ id: 'fog', pri: 4, text: '짙은 안개 — 서행 운전, 전조등 켜세요' });
    if (m.pm10 !== null && m.pm10 >= 150) list.push({ id: 'dust', pri: 4, text: '황사·미세먼지 나쁨 — 마스크 쓰고 외출·환기 자제하세요' });
    if (!list.length) return null;
    list.sort(function (x, y) { return x.pri - y.pri; });
    return list[0];
  }

  function showAlert(a) {
    var el = id('rk831Alert'); if (!el) return;
    if (!a) { el.hidden = true; el.textContent = ''; return; }
    el.textContent = a.text;
    el.hidden = false;
    el.setAttribute('data-rk831-alert', a.id);
    S.alert = a; S.alertAt = now();
    try { if (S.alertTimer) clearTimeout(S.alertTimer); } catch (e0) {}
    S.alertTimer = setTimeout(hideAlert, ALERT_MS);
  }
  function hideAlert() {
    var el = id('rk831Alert'); if (el) { el.hidden = true; }
    try { if (S.alertTimer) clearTimeout(S.alertTimer); } catch (e0) {}
  }

  function buildInfoText() {
    if (!S.meta && !S.sun) return '';
    var d = dateNow();
    if (S.fakeHour !== null) { d = new Date(d.getTime()); d.setHours(Math.floor(Number(S.fakeHour)), Math.round((Number(S.fakeHour) % 1) * 60), 0, 0); }
    var hnow = d.getHours() + d.getMinutes() / 60;
    var parts = [];
    var sun = (S.meta && S.meta.sun) ? S.meta.sun : null;
    var band = S.band || ctxNow().band;
    if (sun) {
      var sr = new Date(sun.rise), ss = new Date(sun.set);
      var rh = sr.getHours() + sr.getMinutes() / 60, sh = ss.getHours() + ss.getMinutes() / 60;
      if (band === 'day') {
        parts.push('☀ 일몰 ' + hhmm(ss) + ' · 일몰까지 ' + minText((sh - hnow) * 60));
      } else if (band === 'dawn') {
        var toRise = (rh - hnow) * 60;
        parts.push('🌅 일출 ' + hhmm(sr) + (toRise > 0 ? ' · 일출까지 ' + minText(toRise) : ' · 일출 시간'));
      } else if (band === 'sunset') {
        parts.push('🌇 노을 시간 · 일몰까지 ' + minText((sh - hnow) * 60));
      } else {
        var nextRise = (rh - hnow) * 60; if (nextRise < 0) nextRise += 24 * 60;
        parts.push('🌙 밤 · 일출 ' + hhmm(sr) + ' (' + minText(nextRise) + ' 뒤)');
      }
    } else {
      parts.push(band === 'night' ? '🌙 밤' : (band === 'dawn' ? '🌅 새벽' : (band === 'sunset' ? '🌇 노을' : '☀ 낮')));
    }
    if (S.meta && S.meta.coastal && S.tide) {
      var td = S.tide;
      var tparts = [];
      if (td.nextHigh) tparts.push('만조 ' + hhmm(new Date(td.nextHigh.time)));
      if (td.nextLow) tparts.push('간조 ' + hhmm(new Date(td.nextLow.time)));
      tparts.push(td.trend === 'rising' ? '지금 들물' : '지금 썰물');
      parts.push('🌊 ' + tparts.join(' · '));
    }
    return parts.join('  ·  ');
  }
  function refreshInfo() {
    var el = id('rk831Info'); if (!el) return;
    S.infoText = buildInfoText();
    /* 꺼도 아주 작은 «ⓘ 정보» 칩으로 남겨 다시 켤 수 있게 */
    el.textContent = S.infoOn ? S.infoText : 'ⓘ 정보';
    el.hidden = !S.infoText;
    el.classList.toggle('is-off', !S.infoOn);
  }
  function setInfo(on) {
    S.infoOn = !!on;
    try { localStorage.setItem(LS_INFO, S.infoOn ? '1' : '0'); } catch (e0) {}
    refreshInfo();
    return S.infoOn;
  }

  function applyMeta(j, marine, air) {
    S.wxPend = false; S.wxAt = now();
    var m = parseMeta(j, marine, air);
    S.meta = m;
    var code = (j && j.current && j.current.weather_code !== undefined) ? j.current.weather_code : null;
    if (code !== null && code !== undefined && isFinite(Number(code))) {
      S.code = Number(code); S.wxSrc = 'open-meteo';
      S.wxClass = classify(Number(code), { gust: Math.max(Number(m.gust) || 0, Number(m.maxGust) || 0), vis: m.vis, pm10: m.pm10 });
    } else {
      /* 기존 앱 날씨(__talkBgFx.code) 재사용 */
      var got = false;
      try {
        var b = window.__talkBgFx;
        if (b && b.code !== null && b.code !== undefined && isFinite(Number(b.code))) { S.code = Number(b.code); S.wxSrc = 'bgfx'; S.wxClass = classify(Number(b.code), m); got = true; }
      } catch (e0) {}
      if (!got) { S.wxSrc = 'fallback-clear'; S.wxClass = 'clear'; }
    }
    S.sun = m.sun;
    S.tide = computeTide(marine);
    S.alert = buildAlert(m);
    refreshInfo();
    if (S.open) maybeShowAlert();
    applyAuto('weather');
  }

  function fetchMeta(force) {
    if (S.wxPend) return false;
    if (!force && S.wxAt && (now() - S.wxAt) < WX_TTL) return false;
    S.wxPend = true; S.wxFirst = now();
    getPos(force).then(function (pos) {
      var lat = Number(pos.lat), lng = Number(pos.lng);
      if (!isFinite(lat) || !isFinite(lng)) { lat = DEF_POS.lat; lng = DEF_POS.lng; }
      var la = lat.toFixed(4), lo = lng.toFixed(4);
      var u1 = 'https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo + '&current=temperature_2m,apparent_temperature,weather_code,wind_gusts_10m,precipitation,snowfall&hourly=visibility,precipitation,snowfall,wind_gusts_10m,apparent_temperature&daily=sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum&timezone=auto&forecast_days=1';
      var u2 = 'https://marine-api.open-meteo.com/v1/marine?latitude=' + la + '&longitude=' + lo + '&current=sea_level_height_msl,wave_height&hourly=sea_level_height_msl&timezone=auto&forecast_days=2';
      var u3 = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + la + '&longitude=' + lo + '&current=pm10,pm2_5&timezone=auto';
      Promise.all([fjson(u1), fjson(u2), fjson(u3)]).then(function (r) {
        if (!r[0]) { S.wxPend = false; S.wxAt = now(); S.wxSrc = 'fallback-clear'; if (!S.fakeWeather) S.wxClass = 'clear'; refreshInfo(); applyAuto('weather-miss'); return; }
        applyMeta(r[0], r[1], r[2]);
      }).catch(function () { S.wxPend = false; S.wxAt = now(); S.wxSrc = 'fallback-clear'; applyAuto('weather-err'); });
    });
    return true;
  }

  function maybeShowAlert() {
    if (!S.alert) { hideAlert(); return; }
    var key = S.alert.id + '|' + new Date().toDateString();
    var seen = {}; try { seen = JSON.parse(localStorage.getItem(LS_ALERT) || '{}'); } catch (e0) {}
    if (S.alertKey === key) return;
    S.alertKey = key;
    try { seen[key] = now(); localStorage.setItem(LS_ALERT, JSON.stringify(seen)); } catch (e1) {}
    showAlert(S.alert);
  }

  /* ── 자동 선택 적용 ─────────────────────────────────────────────────── */
  function startAuto(why) {
    var c = ctxNow();
    S.band = c.band; S.season = c.season; S.holiday = c.holiday;
    S.ctxKey = ctxKey(c);
    if (S.manual) return;
    var pl = buildPlaylist(c, '');
    if (!pl.length) return;
    S.playlist = pl;
    S.idx = Math.floor(Math.random() * Math.max(1, S.primaryN));     /* 방 열 때마다 1순위 그룹 안에서 시작 클립 랜덤 */
    showClip(pl[S.idx].slug, why || 'auto');
  }
  function applyAuto(why) {
    if (!S.open || S.manual) return '';
    var c = ctxNow(); S.band = c.band; S.season = c.season; S.holiday = c.holiday;
    var key = ctxKey(c);
    if (key !== S.ctxKey) {
      S.ctxKey = key;
      S.playlist = buildPlaylist(c, S.slot);
      S.idx = 0;
      showClip(S.playlist[0].slug, why || 'ctx-change');
      return S.playlist[0].slug;
    }
    if (!S.slot) startAuto(why);
    return S.slot;
  }

  /* ── 열림/닫힘 ──────────────────────────────────────────────────────── */
  function roomVisible() {
    var room = id('rk816lRoom'); if (!room) return false;
    if (!room.classList.contains('is-on')) return false;
    if (room.classList.contains('rk825-away') || room.classList.contains('is-away')) return false;
    var pos = room.getAttribute('data-pos') || '';
    if (pos === 'rk825-away' || pos === 'hidden') return false;
    try { if (window.__rk816lRoom && window.__rk816lRoom.state && window.__rk816lRoom.state().open === false) return false; } catch (e0) {}
    return true;
  }
  function onOpen() {
    ensureLayer();
    S.openAt = now(); S.alertKey = '';
    S.meta = S.meta || null;
    if (S.manual) { S.playlist = manualPlaylist(S.manual); if (S.playlist.length) { S.idx = Math.floor(Math.random() * S.playlist.length); showClip(S.playlist[S.idx].slug, 'manual-open'); } }
    else startAuto('open');
    refreshInfo();
    fetchMeta(false).then ? 0 : 0;
    fetchMeta(false);
    if (S.meta) maybeShowAlert();
  }
  function onClose() { stopAll(); hideAlert(); }

  function tick() {
    try {
      S.tick++;
      var vis = roomVisible();
      if (vis !== S.open) { S.open = vis; if (vis) onOpen(); else onClose(); }
      else if (vis) {
        var a = vid(V.cur);
        if (a && a.getAttribute('src') && a.paused && !S.reduced && !S.blocked) { if (S.tick % 12 === 0) resumeActive(); }
        /* 시간대 경계가 넘어가면 자동 전환 */
        if (!S.manual && S.slot) {
          var c = ctxNow();
          var key = ctxKey(c);
          if (key !== S.ctxKey) { S.band = c.band; S.season = c.season; S.holiday = c.holiday; S.ctxKey = key; S.playlist = buildPlaylist(c, S.slot); S.idx = 0; showClip(S.playlist[0].slug, 'ctx-tick'); }
        }
      }
      S.visible = vis;
    } catch (e) { S.errors++; }
  }

  /* ── 수동 선택 ──────────────────────────────────────────────────────── */
  function setBg(name) {
    if (name === null || name === undefined || name === '' || name === 'auto') {
      S.manual = '';
      if (S.open) { startAuto('manual-off'); }
      return S.slot;
    }
    name = String(name);
    var man = '';
    if (name.indexOf('group:') === 0) man = name;
    else if (name.indexOf('clip:') === 0) man = name;
    else if (OLD_MAP[name]) man = 'group:' + OLD_MAP[name];
    else if (GROUPS[name]) man = 'group:' + name;
    else if (allSlugs().indexOf(name) >= 0) man = 'clip:' + name;
    else return 'ERR: unknown ' + name;
    S.manual = man;
    S.playlist = manualPlaylist(man);
    S.idx = Math.floor(Math.random() * S.playlist.length);
    if (S.open && S.playlist.length) showClip(S.playlist[S.idx].slug, 'manual');
    return S.slot || S.playlist[S.idx].slug;
  }

  function state() {
    var room = id('rk816lRoom'), bg = id('rk831Bg'), sc = id('rk831Scrim'), inf = id('rk831Info'), al = id('rk831Alert');
    var a = vid(V.cur), o = vid(otherKey(V.cur)); var cr = cs(a);
    var c = ctxNow();
    return {
      ver: VERSION, errors: S.errors, tick: S.tick,
      open: S.open, visible: S.visible, bgOn: !!(room && room.classList.contains('rk831-on')),
      slot: S.slot, group: S.group, manual: S.manual, why: S.why, orient: S.orient, src: S.src,
      band: S.band, bandNow: c.band, hourNow: hourNow(), season: c.season, holiday: c.holiday,
      weather: S.fakeWeather || S.wxClass, wxClass: S.fakeWeather || S.wxClass, code: S.code, wxSrc: S.wxSrc, wxPend: S.wxPend, wxAt: S.wxAt,
      playlist: S.playlist.map(function (x) { return x.slug; }), idx: S.idx, primaryN: S.primaryN || 0,
      loads: S.loads, fades: S.fades, plays: S.plays, videoErrors: S.videoErrors, blocked: S.blocked, reduced: S.reduced || isReduced(),
      sun: S.sun ? { rise: S.sun.rise, set: S.sun.set } : null,
      tide: S.tide ? { trend: S.tide.trend, cur: S.tide.cur, high: S.tide.nextHigh ? S.tide.nextHigh.time : null, low: S.tide.nextLow ? S.tide.nextLow.time : null } : null,
      coastal: !!(S.meta && S.meta.coastal),
      alert: S.alert ? { id: S.alert.id, text: S.alert.text, shown: !!(al && !al.hidden) } : null,
      info: inf ? { on: S.infoOn, text: S.infoText, shown: inf.textContent, hidden: inf.hidden, off: inf.classList.contains('is-off'), rect: rect(inf) } : { on: S.infoOn, text: '', hidden: true },
      layer: bg ? { has: true, disp: cs(bg).display, z: cs(bg).zIndex, rect: rect(bg), fb: (room ? room.style.getPropertyValue('--rk831-fb') : ''), slotAttr: room ? room.getAttribute('data-rk831-slot') : '', groupAttr: room ? room.getAttribute('data-rk831-group') : '' } : { has: false },
      scrim: sc ? { has: true, bi: String(cs(sc).backgroundImage).slice(0, 200), rect: rect(sc) } : { has: false },
      active: a ? { key: V.cur, src: a.getAttribute('src') || '', paused: a.paused, readyState: a.readyState, currentTime: a.currentTime, duration: a.duration, w: a.videoWidth, h: a.videoHeight, muted: a.muted, loop: a.loop, playsInline: a.playsInline, cls: a.className, op: cr ? cr.opacity : '', rect: rect(a) } : null,
      other: o ? { src: o.getAttribute('src') || '', paused: o.paused, op: cs(o) ? cs(o).opacity : '' } : null,
      videos: document.querySelectorAll('#rk816lRoom #rk831Bg video').length,
      decorated: (function () {
        var n = 0; ['rk824Aurora', 'rk824Dust', 'rk824Meteors'].forEach(function (k) { var e = id(k); if (e && cs(e).display !== 'none') n++; });
        var au = room ? room.querySelector(':scope > .rk816s-aurora') : null; if (au && cs(au).display !== 'none') n++;
        var st = room ? room.querySelector(':scope > .rk816s-stars') : null; if (st && cs(st).display !== 'none') n++;
        var sky = room ? room.querySelector(':scope > .rk816l-sky') : null; if (sky && cs(sky).display !== 'none') n++;
        return n;
      })(),
      room: room ? { cls: room.className, bgImg: String(cs(room).backgroundImage).slice(0, 80), bgColor: cs(room).backgroundColor, pos: room.getAttribute('data-pos') } : null,
      nochar: !!(room && room.classList.contains('rk825-nochar')),
      eq: (function () { var cc = id('rk825EqCv'); return cc ? { has: true, w: cc.width, h: cc.height, rect: rect(cc) } : { has: false }; })()
    };
  }

  window.__rk831 = {
    ver: VERSION, groups: GROUPS,
    classify: classify, bandOf: bandOf,
    ctx: ctxNow, pool: function (c) { return poolGroups(c || ctxNow()); },
    playlist: function (c) { return buildPlaylist(c || ctxNow(), '').map(function (x) { return x.slug; }); },
    state: state,
    setBg: setBg,
    setInfo: setInfo,
    setWeather: function (w) {
      if (w === null || w === undefined || w === '' || w === 'auto') S.fakeWeather = ''; else S.fakeWeather = String(w);
      if (S.open) applyAuto('test-weather');
      return S.fakeWeather || S.wxClass;
    },
    setHour: function (h) {
      S.fakeHour = (h === null || h === undefined || h === '' || h === 'auto') ? null : Number(h);
      if (S.open) applyAuto('test-hour');
      return hourNow();
    },
    setDate: function (iso) {
      S.fakeDate = (iso === null || iso === undefined || iso === '' || iso === 'auto') ? '' : String(iso);
      if (S.open) applyAuto('test-date');
      return S.fakeDate || 'now';
    },
    setLatLng: function (lat, lng) {
      S.fakePos = (lat === null || lat === undefined) ? null : { lat: Number(lat), lng: Number(lng), src: 'test' };
      S.pos = S.fakePos; S.wxAt = 0;
      return S.fakePos;
    },
    refresh: function (force) { if (!force) S.wxAt = 0; return fetchMeta(true); },
    next: function () { return nextClip('api'); },
    resume: resumeActive, pause: pauseAll,
    /* v828 호환 */
    pick: function (band, wx) { return pickLegacy(band, wx); },
    bandOfLegacy: function (hour) { return bandOf(hour, null); },
    wxFromCode: function (code) { var w = classify(code, {}); return w === 'partly' ? 'clear' : (w === 'heavyrain' ? 'rain' : (w === 'heavysnow' ? 'snow' : (w === 'storm' ? 'rain' : w))); }
  };

  /* v828 수동 선택 호환 함수 */
  function pickLegacy(band, wx) {
    var c = { season: 'winter', holiday: '', band: band || 'day', wx: wx || 'clear' };
    var g = poolGroups(c)[0] || 'star';
    var arr = GROUPS[g] || ['milky-1'];
    return arr[0];
  }

  function init() {
    /* v828 자체 자동 선택은 rk-v828.js 의 window.__rk831 가드로 멈춤 — 여기서 v828 API 를 v831 로 위임 */
    try {
      if (window.__rk828) {
        window.__rk828.setBg = function (slot) { return setBg(slot); };
        window.__rk828.setWeather = function (w) { return window.__rk831.setWeather(w); };
        window.__rk828.setHour = function (h) { return window.__rk831.setHour(h); };
        window.__rk828.refreshWeather = function (f) { return fetchMeta(f !== false); };
        window.__rk828.state = function () { return state(); };
      }
    } catch (e0) {}
    try { setInterval(tick, 200); } catch (e1) {}
    tick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
