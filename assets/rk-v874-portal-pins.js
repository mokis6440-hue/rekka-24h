/* ══════════════════════════════════════════════════════════════════════════
   rk-v874-portal-pins.js — 80번 레키로드뷰 «화물·렉카 알짜 특화 포털» 레이어 (v874 · 로컬 미리보기)
   · 독립 파일 · 기존 rk872 레키로드뷰는 [알짜 포털] 입구 버튼 1개만 주입(내비 로직 무수정)
   · [화물 | 승용] 1탭 토글 → localStorage('rk874_vehicle_v1') 즉시 저장·즉시 전환(중간 확인 0)
   · 핀 1탭 → 중간 팝업 0 · 저장된 기본 내비(localStorage 'rk872_nav_app_v1' · 기본 TMAP)로
             tmap:// / kakaonavi:// / nmap:// 원터치 딥링크 직행
   · 기본 내비 변경은 상단 [기본 내비: TMAP] 시트에서만
   · 4대장 알짜 통합: 영업중·주차 가능 1줄(네이버) · 1탭 위치 공유(카카오) ·
                       실시간 전방 CCTV + 음성 검색(구글) · 1터치 직행 + 차종 토글(티맵)
   · 광고·잡기능 0% · 56번 8ms 진동·톡 · ← 뒤로 LIFO(rkStack)
   ═════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk874) return;

  var V = '874';
  var VEH_KEY = 'rk874_vehicle_v1';
  var NAV_KEY = 'rk872_nav_app_v1';
  var NAV_LABEL = { tmap: 'TMAP', kakao: '카카오내비', naver: '네이버지도' };
  var NAV_ORDER = ['tmap', 'kakao', 'naver'];
  var SONG_NAME = '24시 렉카연대';
  var APP_LINK = 'https://rekka24h.kr/rekka-24h/talk.html';
  var OSW_TILE = 'https://tile.openstreetmap.org/';
  var DEFAULT_POS = { lat: 37.3345, lng: 126.8636, name: '현위치' };

  /* 5종 핀 — 모의 핀 데이터(실공공 API 연동 전 프리뷰) · 중심점 기준 오프셋(위/경도 도) */
  /* v941 (#260649) — 지도 «P»(🅿️) 등 옛 OS 이모지 핀 → 최신형 컬러 SVG 지도 핀(RK941Pin) */
  var P941 = (window.RK941Pin && window.RK941Pin.svg) ? window.RK941Pin : { svg: function () { return ''; } };
  function pinIc(k) { return P941.svg(k); }
  var PIN_DEFS = {
    truck: [
      { key: 'repair',  type: '대형차 정비공장',  ic: pinIc('repair'), name: '대형차 1급 정비공장', info: '영업중 · 주차 가능', sub: '5t 이상 리프트 · 24시 견인 입고', addr: '경기 시흥시 계수동 방면', dLat: 0.0040, dLng: -0.0100 },
      { key: 'ppanggu', type: '출장 빵구',        ic: pinIc('ppanggu'), name: '24시 화물 출장 빵구', info: '영업중 · 현장 출장', sub: '화물차 타이어·휠 강변 출장', addr: '수도권 동부 출장 권역', dLat: 0.0090, dLng: 0.0010 },
      { key: 'parking', type: '화물 주차/휴게소', ic: pinIc('parking'), name: '목감 화물 휴게소', info: '24시간 · 대형 주차 20대', sub: '샤워·수면실 · 화물차 전용', addr: '서해안선 목감 방면', dLat: 0.0050, dLng: 0.0160 },
      { key: 'bapjip',  type: '기사님 밥집',      ic: pinIc('bapjip'), name: '기사님 백반집', info: '영업중 · 대형차 주차 가능', sub: '24시간 조기 · 공기밥 무한', addr: '시흥 계수동 골목 입구', dLat: -0.0075, dLng: 0.0060 },
      { key: 'cctv',    type: '실시간 전방 CCTV', ic: pinIc('cctv'), name: '전방 실시간 CCTV', info: 'LIVE · 앞길 바로 보기', sub: '레키로드뷰 · 전방 ±60° 실영상', addr: '', live: true, dLat: -0.0060, dLng: -0.0105 }
    ],
    sedan: [
      { key: 'repair',  type: '일반 정비',       ic: pinIc('repair'), name: '동네 카센터', info: '영업중 · 주차 가능', sub: '승용 정비 · 오일·브레이크', addr: '경기 시흥시 계수동 방면', dLat: 0.0040, dLng: -0.0100 },
      { key: 'tire',    type: '24시 타이어',     ic: pinIc('tire'), name: '24시 타이어 수리', info: '24시간 영업 · 주차 가능', sub: '타이어 교체·보수·휠 얼라인', addr: '수도권 동부 24시', dLat: 0.0090, dLng: 0.0010 },
      { key: 'fuel',    type: '주유/충전소',     ic: pinIc('fuel'), name: '셀프 주유 · 급속충전', info: '24시간 · 주차 가능', sub: '급속충전 2기 · 셀프 주유', addr: '국도변 셀프 주유소', dLat: 0.0050, dLng: 0.0160 },
      { key: 'rest',    type: '휴게소',          ic: pinIc('rest'), name: '목감 휴게소', info: '24시간 영업 · 주차 가능', sub: '화장실·매점·커피', addr: '서해안선 목감 방면', dLat: -0.0075, dLng: 0.0060 },
      { key: 'cctv',    type: '실시간 전방 CCTV', ic: pinIc('cctv'), name: '전방 실시간 CCTV', info: 'LIVE · 앞길 바로 보기', sub: '레키로드뷰 · 전방 ±60° 실영상', addr: '', live: true, dLat: -0.0060, dLng: -0.0105 }
    ]
  };
  var CHIP_ORDER = {
    truck: [['all', '전체'], ['repair', '대형차 정비공장'], ['ppanggu', '출장 빵구'], ['parking', '화물 주차/휴게소'], ['bapjip', '기사님 밥집'], ['cctv', '실시간 전방 CCTV']],
    sedan: [['all', '전체'], ['repair', '일반 정비'], ['tire', '24시 타이어'], ['fuel', '주유/충전소'], ['rest', '휴게소'], ['cctv', '실시간 전방 CCTV']]
  };

  var S = {
    built: false, open: false, sheet: false,
    veh: 'truck', filter: 'all', q: '',
    nav: 'tmap',
    opens: 0, closes: 0, toggles: 0, voices: 0, shares: 0, navAttempts: 0, cctvOpens: 0,
    lastNav: null, lastShare: null, lastToggle: null, lastVoice: null,
    mapTiles: 0, mapKey: '',
    toastTimer: 0, fbTimer: 0,
    entryAdded: 0
  };

  /* ── 작은 도구 ─────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pulse() {
    try { if (window.RkAuroraShell && window.RkAuroraShell.pulse) return window.RkAuroraShell.pulse(); } catch (e0) {}
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e1) {}
    return false;
  }
  function rad(d) { return d * Math.PI / 180; }
  function haversine(a, b) {
    var R = 6371, dLa = rad(b.lat - a.lat), dLn = rad(b.lng - a.lng);
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function fmtDist(d) { d = Number(d) || 0; if (d < 1) return Math.max(10, Math.round(d * 1000 / 10) * 10) + 'm'; return (Math.round(d * 10) / 10) + 'km'; }

  function getPos() {
    try {
      var st = window.__rk872 && window.__rk872.state && window.__rk872.state();
      if (st && st.pos && isFinite(Number(st.pos.lat)) && isFinite(Number(st.pos.lng))) return { lat: Number(st.pos.lat), lng: Number(st.pos.lng), name: String(st.pos.name || '') };
    } catch (e0) {}
    try {
      var mp = window.__talk && window.__talk.state && window.__talk.state.mapPos;
      if (mp && isFinite(Number(mp.lat)) && isFinite(Number(mp.lng))) return { lat: Number(mp.lat), lng: Number(mp.lng), name: String(mp.name || '') };
    } catch (e1) {}
    try {
      var j = JSON.parse(localStorage.getItem('rk_cctv_pos_v1') || 'null');
      if (j && isFinite(Number(j.lat)) && isFinite(Number(j.lng))) return { lat: Number(j.lat), lng: Number(j.lng), name: String(j.name || '') };
    } catch (e2) {}
    return DEFAULT_POS;
  }
  function cctvLiveName() {
    try {
      var st = window.__rk872 && window.__rk872.state && window.__rk872.state();
      if (st && st.cur && st.cur.name) return String(st.cur.name);
    } catch (e0) {}
    return '전방 실시간 CCTV';
  }
  function pinsOf(veh) {
    var p = getPos(), defs = PIN_DEFS[veh] || PIN_DEFS.truck, out = [];
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i];
      var lat = p.lat + d.dLat, lng = p.lng + d.dLng;
      var nm = (d.live ? cctvLiveName() : d.name);
      out.push({ key: d.key, type: d.type, ic: d.ic, name: nm, info: d.info, sub: d.sub, addr: d.addr, live: !!d.live,
        lat: lat, lng: lng, distKm: haversine(p, { lat: lat, lng: lng }) });
    }
    return out;
  }
  function pinByKey(key) {
    var arr = pinsOf(S.veh);
    for (var i = 0; i < arr.length; i++) if (arr[i].key === key) return arr[i];
    return null;
  }

  /* ── 저장값 (차종·기본 내비) ───────────────────────────────────────────── */
  function loadVeh() {
    var v = '';
    try { v = String(localStorage.getItem(VEH_KEY) || ''); } catch (e0) {}
    S.veh = (v === 'sedan' || v === 'truck') ? v : 'truck';
    return S.veh;
  }
  function loadNav() {
    var v = '';
    try { v = String(localStorage.getItem(NAV_KEY) || ''); } catch (e0) {}
    S.nav = NAV_LABEL[v] ? v : 'kakao';   /* v897 — 첫 사용자 기본은 카카오맵(지도) */
    return S.nav;
  }
  function setVeh(v) {
    if (v !== 'truck' && v !== 'sedan') return S.veh;
    if (S.veh === v) return S.veh;
    S.veh = v; S.filter = 'all'; S.q = '';
    var inp = id('rk874Search'); if (inp) inp.value = '';
    try { localStorage.setItem(VEH_KEY, v); } catch (e0) {}
    S.toggles++; S.lastToggle = { veh: v, at: now() };
    render();
    toast(v === 'truck' ? '화물 모드 적용됨 · 대형차 정비·출장 빵구·화물 주차·밥집·CCTV'
                        : '승용 모드 적용됨 · 일반 정비·24시 타이어·주유/충전·휴게소·CCTV');
    return S.veh;
  }

  /* ── 기본 내비 링크 (rk872 와 같은 스킴 · 저장값 기준) ─────────────────── */
  /* v897 (1c) — rk872 와 같은 Android intent:// 정석 스킴 (앱 없으면 웹 폴백) */
  function isAndroid() { try { return /Android/i.test(String(navigator.userAgent || '')); } catch (e0) { return false; } }
  function navHref(k, place) {
    k = (k && NAV_LABEL[k]) ? k : S.nav;
    var la = Number(place.lat).toFixed(5), ln = Number(place.lng).toFixed(5), nm = encodeURIComponent(place.name);
    var web = encodeURIComponent(webHref(k, place));
    var and = isAndroid();
    if (k === 'kakao') {
      if (and) return 'intent://route?ep=' + la + ',' + ln + '&by=car#Intent;scheme=kakaomap;package=net.daum.android.map;S.browser_fallback_url=' + web + ';end';
      return 'kakaomap://route?ep=' + la + ',' + ln + '&by=car';
    }
    if (k === 'naver') {
      if (and) return 'intent://route/car?dlat=' + la + '&dlng=' + ln + '&dname=' + nm + '&appname=kr.rekka24h.rekka24h#Intent;scheme=nmap;package=com.nhn.android.nmap;S.browser_fallback_url=' + web + ';end';
      return 'nmap://route/car?dlat=' + la + '&dlng=' + ln + '&dname=' + nm + '&appname=kr.rekka24h.rekka24h';
    }
    if (and) return 'intent://route?goalname=' + nm + '&goalx=' + ln + '&goaly=' + la + '#Intent;scheme=tmap;package=com.skt.tmap.ku;S.browser_fallback_url=' + web + ';end';
    return 'tmap://route?goalname=' + nm + '&goalx=' + ln + '&goaly=' + la;
  }
  function webHref(k, place) {
    k = (k && NAV_LABEL[k]) ? k : S.nav;
    var la = Number(place.lat).toFixed(5), ln = Number(place.lng).toFixed(5);
    var nm = encodeURIComponent(place.name);
    if (k === 'kakao') return 'https://map.kakao.com/link/to/' + nm + ',' + la + ',' + ln;
    if (k === 'naver') return 'https://map.naver.com/v5/directions/-/-/' + ln + ',' + la + ',' + nm + '/-/car';
    return 'https://www.google.com/maps/dir/?api=1&destination=' + la + ',' + ln + '&travelmode=driving';
  }
  function selectNav(k) {
    if (!NAV_LABEL[k]) return S.nav;
    S.nav = k;
    try { localStorage.setItem(NAV_KEY, k); } catch (e0) {}
    try { if (window.__rk872 && window.__rk872.selectNav) window.__rk872.selectNav(k); } catch (e1) {}
    updateNavUI(); closeSheet(false);
    toast('기본 내비 · ' + NAV_LABEL[k] + ' (핀 1탭이면 바로 길안내)');
    return S.nav;
  }
  function updateNavUI() {
    var nm = id('rk874NavName'); if (nm) nm.textContent = NAV_LABEL[S.nav] || 'TMAP';
    var ft = id('rk874FootNav'); if (ft) ft.textContent = NAV_LABEL[S.nav] || 'TMAP';
    qa('#rk874NavSheet .rk874-sheetopt').forEach(function (b) {
      var on = b.getAttribute('data-nav') === S.nav;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    var chip = id('rk874NavChip');
    if (chip) chip.setAttribute('aria-label', '기본 내비: ' + (NAV_LABEL[S.nav] || 'TMAP') + ' — 눌러서 변경');
  }

  /* ── 1탭 위치 공유 ─────────────────────────────────────────────────────── */
  function sharePlace(key) {
    var pl = pinByKey(key); if (!pl) return false;
    var text = '[' + SONG_NAME + ' 알짜 포털] ' + pl.name + ' · ' + pl.type + ' · ' + pl.info + (pl.addr ? ' · ' + pl.addr : '') + ' · ' + APP_LINK;
    S.shares++; S.lastShare = { key: key, name: pl.name, text: text, mode: 'pending', at: now() };
    try {
      if (navigator && typeof navigator.share === 'function') {
        navigator.share({ title: SONG_NAME + ' · ' + pl.name, text: text }).then(function () {
          S.lastShare.mode = 'share'; S.lastShare.ok = true;
        })['catch'](function () { S.lastShare.mode = 'share-cancel'; });
        toast('위치 공유 창을 열었어요');
        return true;
      }
    } catch (e0) {}
    function copied() { S.lastShare.mode = 'copy'; S.lastShare.ok = true; toast('위치 공유 링크가 복사됐어요'); }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(copied)['catch'](function () { S.lastShare.mode = 'fallback'; toast(text); });
        return true;
      }
    } catch (e1) {}
    S.lastShare.mode = 'fallback'; toast(text);
    return true;
  }

  /* ── 핀/카드 1탭 → 기본 내비 1터치 직행 (중간 팝업 0) ──────────────────── */
  function attemptNav(key) {
    var pl = pinByKey(key); if (!pl) return false;
    if (pl.live) return openCctv();
    var href = navHref(S.nav, pl), web = webHref(S.nav, pl);
    S.navAttempts++;
    S.lastNav = { key: key, name: pl.name, nav: S.nav, href: href, web: web, at: now() };
    var fb = id('rk874Fb');
    if (fb) { fb.hidden = true; fb.setAttribute('href', web); }
    clearTimeout(S.fbTimer);
    S.fbTimer = setTimeout(function () {
      if (!S.open || S.phase === 'hidden') return;
      if (document.visibilityState === 'hidden') return;
      if (fb) fb.hidden = false;
    }, 1600);
    try {
      var a = document.createElement('a');
      a.href = href; a.setAttribute('data-rk874-fb', '1');
      a.style.position = 'absolute'; a.style.left = '-9999px'; a.style.top = '-9999px';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e0) {} }, 500);
    } catch (e1) { try { location.href = href; } catch (e2) {} }
    toast(NAV_LABEL[S.nav] + '로 길안내를 시작해요 · ' + pl.name);
    return true;
  }

  function openCctv() {
    S.cctvOpens++;
    S.lastNav = { key: 'cctv', name: '실시간 전방 CCTV', nav: '', href: '', live: true, at: now() };
    close(false);
    setTimeout(function () {
      try { if (window.__rk872 && window.__rk872.state && window.__rk872.state().cur) window.__rk872.openFs(); } catch (e0) {}
    }, 260);
    return true;
  }

  /* ── 렌더링 ────────────────────────────────────────────────────────────── */
  function visiblePins() {
    var all = pinsOf(S.veh), out = [], qq = clean(S.q).toLowerCase();
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (S.filter !== 'all' && p.key !== S.filter) continue;
      if (qq) {
        var hay = (p.type + ' ' + p.name + ' ' + p.info + ' ' + p.sub + ' ' + p.addr).toLowerCase();
        if (hay.indexOf(qq) < 0) continue;
      }
      out.push(p);
    }
    return out;
  }

  function renderMap(pins) {
    var host = id('rk874Map'); if (!host) return;
    var W = host.clientWidth, H = host.clientHeight;
    if (W < 40 || H < 40) { return; }
    var pos = getPos(), z = 13;
    var world = 256 * Math.pow(2, z);
    var cx = ((pos.lng + 180) / 360) * world;
    var sm = Math.sin(rad(pos.lat)); sm = Math.max(-0.9999, Math.min(0.9999, sm));
    var cy = (0.5 - Math.log((1 + sm) / (1 - sm)) / (4 * Math.PI)) * world;
    var left = cx - W / 2, top = cy - H / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + W) / 256);
    var ty0 = Math.floor(top / 256), ty1 = Math.floor((top + H) / 256);
    var n = Math.pow(2, z), html = '';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        var wx = ((tx % n) + n) % n;
        var lx = tx * 256 - left - 0.5, ly = ty * 256 - top - 0.5;
        html += '<img class="rk874-tile" alt="" draggable="false" src="' + OSW_TILE + z + '/' + wx + '/' + ty + '.png" style="left:' + lx.toFixed(1) + 'px;top:' + ly.toFixed(1) + 'px">';
      }
    }
    html += '<span class="rk874-me" aria-hidden="true"></span>';
    for (var i = 0; i < pins.length; i++) {
      var p = pins[i];
      var px = ((p.lng + 180) / 360) * world - left;
      var sm2 = Math.sin(rad(p.lat)); sm2 = Math.max(-0.9999, Math.min(0.9999, sm2));
      var py = (0.5 - Math.log((1 + sm2) / (1 - sm2)) / (4 * Math.PI)) * world - top;
      px = Math.max(26, Math.min(W - 26, px)); py = Math.max(52, Math.min(H - 8, py));
      var dim = (S.filter !== 'all' && S.filter !== p.key) ? ' is-dim' : '';
      html += '<button type="button" class="rk874-pin' + (p.live ? ' is-live' : '') + dim + '" data-pin="' + esc(p.key) + '" style="left:' + px.toFixed(1) + 'px;top:' + py.toFixed(1) + 'px" aria-label="' + esc(p.type + ' ' + p.name + ' — 1탭 ' + (NAV_LABEL[S.nav] || 'TMAP') + ' 길안내') + '">'
        + '<span class="rk874-pinb" aria-hidden="true">' + p.ic + '</span>'
        + '<span class="rk874-pinlb">' + esc(p.type) + '</span></button>';
    }
    html += '<span class="rk874-mapattr">© OpenStreetMap</span>';
    host.innerHTML = html;
    S.mapTiles = (html.match(/rk874-tile/g) || []).length;
  }

  function renderChips() {
    var host = id('rk874Chips'); if (!host) return;
    var ch = CHIP_ORDER[S.veh] || CHIP_ORDER.truck, h = '';
    for (var i = 0; i < ch.length; i++) {
      var on = ch[i][0] === S.filter;
      h += '<button type="button" class="rk874-chip' + (on ? ' is-on' : '') + '" data-chip="' + esc(ch[i][0]) + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' + esc(ch[i][1]) + '</button>';
    }
    host.innerHTML = h;
  }

  function cardHtml(p) {
    return '<div class="rk874-card' + (p.live ? ' is-live' : '') + '" data-card="' + esc(p.key) + '" role="button" tabindex="0" aria-label="' + esc(p.type + ' ' + p.name + ' — 1탭 ' + (NAV_LABEL[S.nav] || 'TMAP') + ' 길안내') + '">'
      + '<span class="rk874-cic" aria-hidden="true">' + p.ic + '</span>'
      + '<span class="rk874-cmain">'
      +   '<span class="rk874-cat">' + esc(p.type) + '</span>'
      +   '<span class="rk874-name">' + esc(p.name) + '<em>' + fmtDist(p.distKm) + '</em></span>'
      +   '<span class="rk874-info' + (p.live ? ' is-live' : '') + '"><i aria-hidden="true"></i>' + esc(p.info) + '</span>'
      +   '<span class="rk874-sub">' + esc(p.sub) + '</span>'
      + '</span>'
      + '<span class="rk874-cside">'
      +   '<button type="button" class="rk874-share" data-share="' + esc(p.key) + '" aria-label="' + esc(p.name) + ' 위치 공유 — 1탭으로 공유">위치 공유</button>'
      +   '<span class="rk874-go" aria-hidden="true">' + (p.live ? '바로 보기 →' : '길안내 →') + '</span>'
      + '</span>'
      + '</div>';
  }

  function renderList(pins) {
    var host = id('rk874List'); if (!host) return;
    if (!pins.length) { host.innerHTML = '<div class="rk874-empty">‘' + esc(S.q) + '’ 검색 결과가 없어요 — 말로 다시 찾아보세요</div>'; return; }
    var h = '';
    for (var i = 0; i < pins.length; i++) h += cardHtml(pins[i]);
    host.innerHTML = h;
  }

  function render() {
    if (!S.built) return;
    var pins = pinsOf(S.veh);
    qa('#rk874Root .rk874-vehbtn').forEach(function (b) {
      var on = b.getAttribute('data-veh') === S.veh;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderChips();
    renderList(visiblePins());
    renderMap(pins);
    updateNavUI();
    var root = id('rk874Root');
    if (root) root.setAttribute('data-veh', S.veh);
    var st = id('rk874StageNote');
    if (st) st.textContent = (S.veh === 'truck' ? '화물' : '승용') + ' 5종 핀';
    /* v874 — [화물 | 승용] 토글 시 상단 헤더 부제도 함께 교체 */
    var sub = id('rk874Sub');
    if (sub) sub.textContent = S.veh === 'truck' ? '화물·렉카 전용 5종 핀 · 광고 0' : '승용·일반 전용 5종 핀 · 광고 0';
  }

  /* ── DOM ──────────────────────────────────────────────────────────────── */
  var MIC_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var BACK_SVG = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12 15 18.5"/></svg>';

  function rootHtml() {
    var navs = '';
    for (var i = 0; i < NAV_ORDER.length; i++) {
      var k = NAV_ORDER[i];
      navs += '<button type="button" class="rk874-sheetopt" role="radio" aria-checked="false" data-nav="' + k + '">'
        + '<span>' + NAV_LABEL[k] + '</span><small>' + (k === 'tmap' ? '화물차 기본' : (k === 'kakao' ? '카카오내비' : '네이버지도')) + '</small></button>';
    }
    return ''
      + '<header class="rk-shell-topbar rk874-top">'
      +   '<button type="button" class="rk-shell-backbtn" id="rk874Back" aria-label="뒤로 — 알짜 포털 닫기">' + BACK_SVG + '</button>'
      +   '<div class="rk874-id"><b>앞길 알짜 포털</b><span id="rk874Sub">화물·렉카 전용 5종 핀 · 광고 0</span></div>'
      +   '<button type="button" class="rk874-navbtn" id="rk874NavChip" aria-label="기본 내비: TMAP — 눌러서 변경">기본 내비: <b id="rk874NavName">TMAP</b></button>'
      + '</header>'
      + '<div class="rk874-tools">'
      +   '<div class="rk874-veh" role="tablist" aria-label="차종 선택">'
      +     '<button type="button" class="rk874-vehbtn is-on" id="rk874VehTruck" data-veh="truck" role="tab" aria-selected="true">🚚 화물</button>'
      +     '<button type="button" class="rk874-vehbtn" id="rk874VehSedan" data-veh="sedan" role="tab" aria-selected="false">🚗 승용</button>'
      +   '</div>'
      +   '<div class="rk874-searchwrap">'
      +     '<input id="rk874Search" class="rk874-search" type="search" inputmode="search" autocomplete="off" placeholder="말로 찾기 — 정비·타이어·밥집" aria-label="검색어 — 말로 찾기">'
      +     '<button type="button" id="rk874Voice" class="rk874-mic" aria-label="음성으로 찾기">' + MIC_SVG + '</button>'
      +   '</div>'
      + '</div>'
      + '<div class="rk874-stage" id="rk874Stage">'
      +   '<div class="rk874-map" id="rk874Map" aria-label="주변 5종 핀 지도"></div>'
      + '</div>'
      + '<div class="rk874-chips" id="rk874Chips" role="tablist" aria-label="핀 종류"></div>'
      + '<div class="rk874-list" id="rk874List"></div>'
      + '<footer class="rk874-foot">'
      +   '<span class="rk874-foottx">핀 1탭 → <b id="rk874FootNav">TMAP</b> 바로 길안내 · 내비 변경은 위 [기본 내비]</span>'
      +   '<a class="rk874-fb" id="rk874Fb" href="#" hidden>내비 앱이 안 열리면 · 웹 지도로 열기 →</a>'
      +   '<button type="button" class="rk-shell-back" id="rk874Back2">← 뒤로</button>'
      + '</footer>'
      + '<div class="rk874-sheet" id="rk874NavSheet" hidden role="dialog" aria-modal="true" aria-label="기본 내비 선택">'
      +   '<div class="rk874-sheettl"><b>기본 내비</b><span>핀을 누르면 이 내비로 바로 길안내해요</span></div>'
      +   navs
      +   '<button type="button" class="rk874-sheetx" id="rk874NavSheetX">닫기</button>'
      + '</div>'
      + '<div class="rk874-toast" id="rk874Toast" role="status" aria-live="polite" hidden></div>';
  }

  function buildDom() {
    if (S.built) return;
    S.built = true;
    var root = document.createElement('div');
    root.id = 'rk874Root';
    root.className = 'rk-shell rk-shell-light rk874-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '앞길 알짜 포털 — 화물·렉카 전용 5종 핀');
    root.innerHTML = rootHtml();
    document.body.appendChild(root);

    var b1 = id('rk874Back'), b2 = id('rk874Back2');
    if (b1) b1.addEventListener('click', function (e) { e.preventDefault(); close(false); });
    if (b2) b2.addEventListener('click', function (e) { e.preventDefault(); close(false); });

    root.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var sh = t.closest('.rk874-share');
      if (sh) { e.preventDefault(); e.stopPropagation(); sharePlace(sh.getAttribute('data-share')); return; }
      var card = t.closest('.rk874-card');
      if (card) { e.preventDefault(); attemptNav(card.getAttribute('data-card')); return; }
      var pin = t.closest('.rk874-pin');
      if (pin) { e.preventDefault(); attemptNav(pin.getAttribute('data-pin')); return; }
      var chip = t.closest('.rk874-chip');
      if (chip) {
        e.preventDefault();
        var k = chip.getAttribute('data-chip');
        if (S.filter !== k) { S.filter = k; S.toggles++; render(); }
        return;
      }
      var vb = t.closest('.rk874-vehbtn');
      if (vb) { e.preventDefault(); setVeh(vb.getAttribute('data-veh')); return; }
      var nb = t.closest('#rk874NavChip');
      if (nb) { e.preventDefault(); openSheet(); return; }
      var opt = t.closest('.rk874-sheetopt');
      if (opt) { e.preventDefault(); selectNav(opt.getAttribute('data-nav')); return; }
      if (t.closest('#rk874NavSheetX')) { e.preventDefault(); closeSheet(false); return; }
      if (t.closest('#rk874Voice')) { e.preventDefault(); voiceSearch(); return; }
    });

    var inp = id('rk874Search');
    if (inp) inp.addEventListener('input', function () { S.q = inp.value || ''; renderList(visiblePins()); });

    window.addEventListener('resize', function () { if (S.open) render(); });

    /* 카드 키보드 접근 */
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target && e.target.closest ? e.target.closest('.rk874-card') : null;
      if (card) { e.preventDefault(); attemptNav(card.getAttribute('data-card')); }
    });
  }

  /* ── 음성 검색 (브라우저 지원 시) ──────────────────────────────────────── */
  function voiceSearch() {
    S.voices++; S.lastVoice = { at: now(), supported: false, text: '' };
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var btn = id('rk874Voice');
    if (!SR) {
      S.lastVoice.supported = false;
      toast('이 브라우저는 음성 검색이 안 돼요 — 검색창에 글로 적어 주세요');
      try { var inp = id('rk874Search'); if (inp) inp.focus(); } catch (e0) {}
      return false;
    }
    S.lastVoice.supported = true;
    try {
      var r = new SR();
      r.lang = 'ko-KR'; r.interimResults = false; r.maxAlternatives = 1;
      if (btn) btn.classList.add('is-listen');
      r.onresult = function (ev) {
        var tx = '';
        try { tx = ev.results[0][0].transcript || ''; } catch (e1) {}
        S.lastVoice.text = tx;
        var inp = id('rk874Search'); if (inp) inp.value = tx;
        S.q = tx; S.filter = 'all';
        renderChips(); renderList(visiblePins()); renderMap(pinsOf(S.veh));
        toast(tx ? ('음성 검색 · ' + tx) : '다시 말해 주세요');
      };
      r.onerror = function () { toast('음성 검색을 못 들었어요 — 다시 눌러 주세요'); };
      r.onend = function () { if (btn) btn.classList.remove('is-listen'); };
      r.start();
      toast('말로 찾는 중… 예) 기사님 밥집, 24시 타이어');
      return true;
    } catch (e2) {
      if (btn) btn.classList.remove('is-listen');
      toast('음성 검색을 시작하지 못했어요 — 글로 적어 주세요');
      return false;
    }
  }

  /* ── 기본 내비 시트 ────────────────────────────────────────────────────── */
  function openSheet() {
    if (S.sheet) return;
    S.sheet = true;
    var sh = id('rk874NavSheet'); if (sh) sh.hidden = false;
    updateNavUI();
    stackPush('rk874nav', function () { closeSheet(true); });
  }
  function closeSheet(byBack) {
    if (!S.sheet) return;
    S.sheet = false;
    var sh = id('rk874NavSheet'); if (sh) sh.hidden = true;
    if (!byBack) stackRemove('rk874nav');
  }

  /* ── 토스트 ────────────────────────────────────────────────────────────── */
  function toast(msg, ms) {
    var el = id('rk874Toast'); if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { try { el.hidden = true; } catch (e0) {} }, ms || 2400);
  }

  /* ── 뒤로가기 LIFO 스택 (rk823 과 같은 형식 · window.__talk.rkStack 공용) ── */
  function stackPush(key, closeFn) {
    var t = window.__talk; if (!t || !t.rkStack) return -1;
    var st = t.rkStack, i = -1, k;
    for (k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    return st.length - 1;
  }
  function stackRemove(key) {
    var t = window.__talk; if (!t || !t.rkStack) return false;
    var st = t.rkStack, i = -1, k;
    for (k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }

  /* ── 열기 / 닫기 ───────────────────────────────────────────────────────── */
  function open() {
    buildDom();
    if (S.open) return true;
    loadVeh(); loadNav();
    S.open = true; S.opens++; S.filter = 'all'; S.q = '';
    var inp = id('rk874Search'); if (inp) inp.value = '';
    var root = id('rk874Root'); if (root) root.hidden = false;
    document.documentElement.classList.add('rk874-on');
    try { if (window.__rk872 && window.__rk872.state && !window.__rk872.state().open) window.__rk872.open(); } catch (e0) {}
    render();
    setTimeout(function () { if (S.open) render(); }, 60);
    stackPush('rk874portal', function () { close(true); });
    return true;
  }
  function close(byBack) {
    if (!S.open) return false;
    if (S.sheet) closeSheet(true);
    S.open = false; S.closes++;
    clearTimeout(S.fbTimer);
    var root = id('rk874Root'); if (root) root.hidden = true;
    var fb = id('rk874Fb'); if (fb) fb.hidden = true;
    document.documentElement.classList.remove('rk874-on');
    if (!byBack) stackRemove('rk874portal');
    return true;
  }

  /* ── 레키로드뷰 상단 헤더 «알짜 포털» 입구 주입 ────────────────────────── */
  function ensureEntry() {
    var r72 = id('rk872Root'); if (!r72 || r72.hidden) return false;
    if (id('rk874Entry')) return true;
    var top = id('rk872Top'); if (!top) return false;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk874Entry'; b.className = 'rk874-entry';
    b.setAttribute('aria-label', '앞길 알짜 포털 열기 — 화물·승용 5종 핀');
    b.innerHTML = '<span aria-hidden="true">🧭</span><span class="rk874-entrytx">알짜 포털</span>';
    b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} open(); });
    var loc = id('rk872Loc');
    if (loc && loc.parentNode === top) top.insertBefore(b, loc); else top.appendChild(b);
    S.entryAdded++;
    return true;
  }
  function tick() { try { ensureEntry(); } catch (e0) {} }

  function init() {
    tick();
    try { setInterval(tick, 500); } catch (e0) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검증 API ──────────────────────────────────────────────────────────── */
  window.__rk874 = {
    version: V, VEH_KEY: VEH_KEY, NAV_KEY: NAV_KEY, NAV_LABEL: NAV_LABEL,
    open: open, close: close, setVeh: setVeh, setFilter: function (k) { S.filter = k; render(); return S.filter; },
    pins: function () { return pinsOf(S.veh); }, visible: function () { return visiblePins(); },
    pinByKey: pinByKey, attemptNav: attemptNav, sharePlace: sharePlace, selectNav: selectNav,
    openSheet: openSheet, closeSheet: closeSheet, voiceSearch: voiceSearch,
    navHref: function (k, key) { var pl = pinByKey(key); return pl ? navHref(k || S.nav, pl) : ''; },
    state: function () {
      var pins = pinsOf(S.veh), vis = visiblePins();
      var root = id('rk874Root');
      return {
        version: V, open: S.open, sheet: S.sheet, veh: S.veh, filter: S.filter, q: S.q, nav: S.nav,
        navLabel: NAV_LABEL[S.nav], navChip: (function () { var c = id('rk874NavChip'); return c ? clean(c.textContent) : ''; })(),
        subtitle: (function () { var sb = id('rk874Sub'); return sb ? clean(sb.textContent) : ''; })(),
        vehStored: (function () { try { return localStorage.getItem(VEH_KEY); } catch (e0) { return 'ERR'; } })(),
        navStored: (function () { try { return localStorage.getItem(NAV_KEY); } catch (e1) { return 'ERR'; } })(),
        opens: S.opens, closes: S.closes, toggles: S.toggles, voices: S.voices, shares: S.shares, navAttempts: S.navAttempts, cctvOpens: S.cctvOpens,
        lastNav: S.lastNav, lastShare: S.lastShare, lastToggle: S.lastToggle, lastVoice: S.lastVoice,
        pins: pins.map(function (p) { return { key: p.key, type: p.type, name: p.name, info: p.info, sub: p.sub, live: p.live, distKm: Math.round(p.distKm * 100) / 100 }; }),
        visibleKeys: vis.map(function (p) { return p.key; }),
        cards: qa('#rk874List .rk874-card').length, chips: qa('#rk874Chips .rk874-chip').length,
        mapPins: qa('#rk874Map .rk874-pin').length, mapTiles: S.mapTiles,
        rootHidden: root ? root.hidden : null,
        entry: !!id('rk874Entry'),
        listScroll: (function () { var l = id('rk874List'); return l ? { h: l.clientHeight, sh: l.scrollHeight } : null; })(),
        rect: (function () { if (!root) return null; var r = root.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })()
      };
    }
  };
})();
