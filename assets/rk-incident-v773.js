/* ══════════════════════════════════════════════════════════════════════════
   v773 — 돌발·사고 관제 알림 (앱 어디서나)
     사장님 지시 2026-12-17
       · CCTV 창을 열지 않아도 앱이 켜져 있는 동안 2분마다 내 주변 반경의
         사고·돌발(공사·정체·낙하물)을 조용히 확인한다(ITS 한도 절약).
       · 새 소식이 있으면 레키가 화면 위 알림 배너 + 음성으로 알려 준다.
       · 알림을 누르면 그 지점에서 가장 가까운 CCTV를 찾아 바로 띄운다
         (이미 불러 둔 반경 20곳 목록과 사고 좌표를 좌표로 비교).
     데이터는 Worker 를 거쳐 받는다(ITS 키는 클라이언트에 두지 않는다).
       GET {API}/api/incident?lat=..&lng=..&radiusKm=15
           → { ok:true, items:[{ id, type, title, road, lat, lng, at }] }
       아직 Worker 에 이 경로가 없으면 조용히 아무 일도 하지 않는다(오류·빈 배너 0).
   이모지 금지 — 그림문자 대신 SVG/레키 얼굴 이미지만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkIncident773) return;
  window.__rkIncident773 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var KEY = 'rk-inc-seen-v1';
  var PERIOD = 120000;          /* 2분 — ITS 한도 절약 */
  var SLOW = 600000;            /* 경로가 없으면 10분에 한 번만 확인 */
  var RADIUS = 15;

  var S = { timer: 0, busy: 0, unsupported: 0, lastAt: 0, seen: {}, items: [], banner: 0, hideT: 0, shown: {} };
  /* v793(사장님 지시 2026-12-18): 돌발 소식 배너는 위쪽 머리줄·3탭·창 머리줄을 절대 덮지 않는다.
     · 화면 맨 아래(도크·플로팅 캡슐 위) 얇은 1줄 띠로만 뜬다.
     · 카메라·대화방·통역방 등 창이 열려 있는 동안은 뜨지 않고, 창을 닫으면 다시 뜬다.
     · X 로 닫으면 30분 동안 다시 뜨지 않는다(새 소식이 와도). */
  var HIDE_KEY = 'rk-inc-hide-until';
  var COOL_MS = 30 * 60 * 1000;
  function hideUntil() { try { return parseInt(localStorage.getItem(HIDE_KEY) || '0', 10) || 0; } catch (e) { return 0; } }
  function setCooldown() { try { localStorage.setItem(HIDE_KEY, String(Date.now() + COOL_MS)); } catch (e) {} }
  function inCooldown() { return hideUntil() > Date.now(); }
  function sheetOpen() {
    var ids = ['cam-sheet', 'rk-vs', 'tr-sheet', 'vision-sheet', 'cctv-sheet', 'rkd-scan', 'code-sheet',
      'admin-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'guide-sheet', 'qimg-sheet', 'rk-ntc-sheet'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el || el.hidden) continue;
      try { if (getComputedStyle(el).display === 'none') continue; } catch (e) {}
      return true;
    }
    try { if (document.body.classList.contains('rk-room-on')) return true; } catch (e2) {}
    return false;
  }

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function toast(m) { try { if (typeof setToast === 'function') setToast(m); } catch (e) {} }
  function speak(m) { try { if (typeof window.speak === 'function') window.speak(m); } catch (e) {} }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function loadSeen() {
    try {
      var raw = localStorage.getItem(KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (arr && arr.length) for (var i = 0; i < arr.length; i++) S.seen[String(arr[i])] = 1;
    } catch (e) {}
  }
  function saveSeen(id) {
    try {
      var arr = Object.keys(S.seen);
      if (arr.length > 80) arr = arr.slice(arr.length - 80);
      localStorage.setItem(KEY, JSON.stringify(arr));
    } catch (e) {}
  }
  function km(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return 1e9;
    var R = 6371, dLa = (lat2 - lat1) * Math.PI / 180, dLn = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function distTxt(d) {
    d = Number(d);
    if (!isFinite(d) || d > 9000) return '';
    return d < 1 ? Math.round(d * 1000) + 'm' : d.toFixed(1) + 'km';
  }

  /* ── 위치 ─────────────────────────────────────────────────────────────── */
  function here(cb) {
    try {
      if (window.rkn && rkn.lat != null && rkn.lng != null) { cb({ lat: rkn.lat, lng: rkn.lng }); return; }
    } catch (e0) {}
    try {
      if (!navigator.geolocation) { cb(null); return; }
      var done = 0;
      var fin = function (v) { if (done) return; done = 1; cb(v); };
      navigator.geolocation.getCurrentPosition(function (p) {
        fin({ lat: p.coords.latitude, lng: p.coords.longitude });
      }, function () { fin(null); }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 120000 });
      setTimeout(function () { fin(null); }, 11000);
    } catch (e1) { cb(null); }
  }

  /* ── 조회 ─────────────────────────────────────────────────────────────── */
  function poll(force) {
    if (S.busy) return;
    if (!force && document.visibilityState === 'hidden') return;
    if (S.unsupported && (Date.now() - S.lastAt) < SLOW) return;
    S.busy = 1;
    here(function (p) {
      if (!p) { S.busy = 0; return; }
      S.lastAt = Date.now();
      var url = API + '/api/incident?lat=' + encodeURIComponent(Number(p.lat).toFixed(5)) +
        '&lng=' + encodeURIComponent(Number(p.lng).toFixed(5)) + '&radiusKm=' + RADIUS;
      var ctl = null;
      try { ctl = new AbortController(); setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 12000); } catch (eC) {}
      fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { S.busy = 0; accept(j); })
        .catch(function () { S.busy = 0; });
    });
  }
  function accept(j) {
    if (!j || !j.ok || !Array.isArray(j.items)) {
      /* 아직 Worker 에 /api/incident 가 없다 — 조용히 쉰다(오류·빈 배너 0) */
      if (!S.unsupported) { S.unsupported = 1; }
      return;
    }
    S.unsupported = 0;
    S.items = j.items.slice(0, 20);
    var fresh = [], i;
    for (i = 0; i < S.items.length; i++) {
      var it = S.items[i];
      if (!it) continue;
      var id = String(it.id || (it.type || '') + '|' + (it.lat || '') + '|' + (it.lng || '') + '|' + (it.at || ''));
      if (S.seen[id]) continue;
      S.seen[id] = 1;
      fresh.push(it);
    }
    if (!fresh.length) return;
    saveSeen();
    showBanner(fresh);
  }

  /* ── 알림 배너 + 음성 ─────────────────────────────────────────────────── */
  function label(it) {
    var t = String(it.title || it.type || '돌발 상황');
    var r = String(it.road || '');
    return r && t.indexOf(r) < 0 ? r + ' · ' + t : t;
  }
  function showBanner(list) {
    var box = ensureBanner();
    if (!box) return;
    var it = list[0];
    S.banner = it;
    S.pending = list;
    if (inCooldown()) { hideBanner(); return; }
    if (sheetOpen()) { hideBanner(); setRetry(1600); return; }
    var tx = label(it);
    var d = distTxt(it.distKm != null ? it.distKm : distFromHere(it));
    box.querySelector('.rkl-inc-tx b').textContent = (it.kind === 'accident' || it.type2 === 'accident')
      ? '사고가 접수됐어요' : '돌발 소식이 있어요';
    box.querySelector('.rkl-inc-tx i').textContent = tx + (d ? ' · ' + d : '') + (list.length > 1 ? ' 외 ' + (list.length - 1) + '건' : '');
    box.hidden = false;
    try { box.classList.add('on'); } catch (e0) {}
    document.body.classList.add('rk-inc-on');
    try { clearTimeout(S.hideT); } catch (e1) {}
    S.hideT = setTimeout(function () { hideBanner(); }, 15000);
    speak((it.kind === 'accident' ? '주의하세요. ' : '알려드립니다. ') + tx + ' 소식이 접수되었습니다. ' +
      (cctvOpen() ? '가장 가까운 CCTV를 메인 화면에 올렸습니다.' : '화면 위 알림을 누르면 그 지점 CCTV를 바로 보여 드립니다.'));
    autoShow(it);
    try { if (window.rkIdleReset) window.rkIdleReset(); } catch (e2) {}
  }
  function cctvOpen() {
    var sh = $('cctv-sheet');
    return !!(sh && !sh.hidden);
  }
  function autoShow(it) {
    if (!it || it.lat == null || it.lng == null) return;
    var lat = Number(it.lat), lng = Number(it.lng);
    /* ① CCTV 화면이 떠 있으면 — 그 지점 가장 가까운 CCTV를 레이저로 조준해 메인 1화면에 바로 */
    if (cctvOpen()) {
      var hit = nearestCctv((window.rkCctv && rkCctv.items) || [], lat, lng);
      if (hit && hit.km <= 12 && typeof window.rkRoomHighlight === 'function') {
        var ok = window.rkRoomHighlight(hit.it.name, { promote: true, delay: 1250 });
        if (ok) {
          toast('레이저로 조준했습니다 — ' + String(hit.it.name).replace(/^\[[^\]]*\]\s*/, '') + ' (' + distTxt(hit.km) + ')를 메인에 올립니다.');
          return;
        }
      }
      if (typeof window.rkCctvOpen === 'function') {
        try { window.rkCctvOpen({ lat: lat, lng: lng, label: String(it.road || it.title || '돌발 지점') }); } catch (e0) {}
        setTimeout(function () {
          var h2 = nearestCctv((window.rkCctv && rkCctv.items) || [], lat, lng);
          if (h2 && typeof window.rkRoomHighlight === 'function') window.rkRoomHighlight(h2.it.name, { promote: true });
        }, 6000);
      }
      return;
    }
    /* ② 대문·레키 TV·대화방 등 다른 화면이면 — 위쪽 LIVE TV 모니터에 1순위 속보로 띄운다 */
    try {
      if (window.rkTV611 && typeof window.rkTV611.preempt === 'function') {
        window.rkTV611.preempt({
          id: 'inc-' + (it.id || Date.now()),
          title: (it.kind === 'accident' ? '사고 · ' : '돌발 · ') + String(it.title || it.type || '도로 상황'),
          summary: String(it.road || '') + ' 부근' + (it.detail ? ' — ' + String(it.detail) : ''),
          tags: ['긴급', 'CCTV', String(it.road || '도로')],
          at: '방금 접수'
        });
      }
    } catch (e1) {}
  }
  function distFromHere(it) {
    try {
      if (!window.rkn || rkn.lat == null) return null;
      return km(rkn.lat, rkn.lng, Number(it.lat), Number(it.lng));
    } catch (e) { return null; }
  }
  function hideBanner() {
    var box = $('rk-inc-banner');
    if (box) { try { box.classList.remove('on'); } catch (e0) {} box.hidden = true; }
    document.body.classList.remove('rk-inc-on');
  }
  /* 창이 닫히면 보류해 둔 소식을 다시 띄운다 */
  var RETRY_T = 0;
  function setRetry(ms) {
    try { clearTimeout(RETRY_T); } catch (e) {}
    RETRY_T = setTimeout(function () {
      if (!S.pending || !S.pending.length) return;
      if (sheetOpen()) { setRetry(1600); return; }
      if (inCooldown()) return;
      showBanner(S.pending);
    }, ms || 1600);
  }
  function ensureBanner() {
    var box = $('rk-inc-banner');
    if (box) return box;
    if (!document.body) return null;
    box = document.createElement('div');
    box.id = 'rk-inc-banner';
    box.hidden = true;
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    box.innerHTML = '<img class="rkl-inc-rk" src="assets/opt/rekki-main-v848-448.webp?v=848" alt="" width="30" height="30" decoding="async" data-rkw="1">'
      + '<span class="rkl-inc-tx"><b>돌발 소식이 있어요</b><i></i></span>'
      + '<button type="button" class="rkl-inc-go">CCTV 보기</button>'
      + '<button type="button" class="rkl-inc-x" aria-label="알림 닫기"><svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-x"/></svg></button>';
    box.querySelector('.rkl-inc-go').addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      var it = S.banner;
      hideBanner();
      openIncident(it);
      return false;
    });
    box.querySelector('.rkl-inc-x').addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      setCooldown();          /* X = 30분 동안 다시 뜨지 않음(사장님 지시 v793) */
      S.pending = null;
      hideBanner();
      return false;
    });
    document.body.appendChild(box);
    addCss();
    return box;
  }
  function addCss() {
    if ($('rk-inc-css')) return;
    var st = document.createElement('style');
    st.id = 'rk-inc-css';
    st.textContent = ''
      + '#rk-inc-banner{position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom,0px) + var(--rk-cap-h, 0px));top:auto;transform:translateX(-50%) translateY(8px);'
      + 'z-index:405;display:flex;align-items:center;gap:7px;max-width:calc(100vw - 12px);width:max-content;padding:5px 7px 5px 6px;'
      + 'border-radius:14px;border:1.5px solid #7dd3fc;background-image:linear-gradient(135deg,#f0f9ff,#e0f2fe);'
      + 'box-shadow:0 10px 26px rgba(2,8,20,.28);opacity:0;transition:opacity .24s ease,transform .24s ease;pointer-events:auto;'
      + 'font-family:var(--rk-font,Pretendard,"Noto Sans KR","Malgun Gothic",-apple-system,system-ui,sans-serif)}'
      + '#rk-inc-banner[hidden]{display:none !important}'
      + '#rk-inc-banner.on{opacity:1;transform:translateX(-50%) translateY(0)}'
      /* 얇은 1줄 띠 — 머리줄·3탭·창 머리줄을 덮지 않는다 */
      + '#rk-inc-banner .rkl-inc-rk{width:26px;height:26px}'
      + '#rk-inc-banner .rkl-inc-tx b{font-size:10px}'
      + '#rk-inc-banner .rkl-inc-tx i{font-size:11px;max-width:48vw}'
      + '#rk-inc-banner .rkl-inc-rk{flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #bae6fd}'
      + '#rk-inc-banner .rkl-inc-tx{min-width:0;display:flex;flex-direction:column;gap:1px;flex:1 1 auto}'
      + '#rk-inc-banner .rkl-inc-tx b{font-size:10.5px;font-weight:900;letter-spacing:-.3px;color:#b91c1c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#rk-inc-banner .rkl-inc-tx i{font-size:11.5px;font-weight:800;font-style:normal;letter-spacing:-.3px;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:56vw}'
      + '#rk-inc-banner .rkl-inc-go{flex:0 0 auto;height:28px;padding:0 10px;border-radius:999px;border:1px solid #0284c7;'
      + 'background-image:linear-gradient(135deg,#38bdf8,#0284c7);color:#fff;font-family:inherit;font-size:11px;font-weight:900;letter-spacing:-.3px;cursor:pointer}'
      + '#rk-inc-banner .rkl-inc-x{flex:0 0 auto;width:24px;height:24px;padding:0;border-radius:50%;border:1px solid #bae6fd;'
      + 'background:#fff;color:#0369a1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}'
      + '#rk-inc-banner .rkl-inc-x .rk-ico{width:12px;height:12px;color:#0369a1}';
    document.head.appendChild(st);
  }

  /* ── 알림 누르면 그 지점에서 가장 가까운 CCTV 자동 매칭 ────────────────── */
  function nearestCctv(items, lat, lng) {
    var best = null, bd = 1e9, i;
    for (i = 0; i < (items || []).length; i++) {
      var it = items[i];
      if (!it || it.lat == null || it.lng == null) continue;
      var d = km(lat, lng, Number(it.lat), Number(it.lng));
      if (d < bd) { bd = d; best = it; }
    }
    return best ? { it: best, km: bd } : null;
  }
  function playByCctv(name) {
    try {
      var C = window.rkCctv;
      if (!C || !C.items) return false;
      for (var i = 0; i < C.items.length; i++) {
        if (C.items[i] && C.items[i].name === name) {
          if (typeof window.rkCctvFocusSet === 'function') rkCctvFocusSet(0, true);
          window.rkCctvPlay(i);
          return true;
        }
      }
    } catch (e) {}
    return false;
  }
  function openIncident(it) {
    if (!it || it.lat == null || it.lng == null) { toast('사고 지점 좌표가 없어 지도에서 찾아보세요.'); return false; }
    var lat = Number(it.lat), lng = Number(it.lng);
    var C = window.rkCctv;
    var hit = nearestCctv((C && C.items) || [], lat, lng);
    var sheet = $('cctv-sheet');
    var opened = !!(sheet && !sheet.hidden);
    /* v775 — 창이 이미 열려 있어도 돌발 지점이 «다른 곳»이면 그 좌표로 다시 불러온다
       (예전에는 그냥 두어 목감 CCTV가 그대로 남았다 — 사장님 15:35 캐처) */
    var cur = (window.rkCctv && window.rkCctv.point) || null;
    var far = !cur || cur.lat == null || cur.lng == null || km(cur.lat, cur.lng, lat, lng) > 3;
    var reloaded = (!opened || far);
    if (reloaded) {
      try { if (typeof window.rkCctvOpen === 'function') window.rkCctvOpen({ lat: lat, lng: lng, label: String(it.road || it.title || '돌발 지점') }); } catch (e0) {}
    }
    if (hit && hit.km <= 6) {
      setTimeout(function () {
        if (!playByCctv(hit.it.name)) {
          setTimeout(function () {
            var C2 = window.rkCctv;
            var h2 = nearestCctv((C2 && C2.items) || [], lat, lng);
            if (h2) playByCctv(h2.it.name);
          }, 5000);
        }
      }, reloaded ? 5200 : 350);
      toast('돌발 지점에서 가장 가까운 CCTV ' + String(hit.it.name).replace(/^\[[^\]]*\]\s*/, '') + ' (' + distTxt(hit.km) + ')를 메인 화면에 올립니다.');
    } else {
      setTimeout(function () {
        var C3 = window.rkCctv;
        var h3 = nearestCctv((C3 && C3.items) || [], lat, lng);
        if (h3) playByCctv(h3.it.name);
      }, 6000);
      toast('돌발 지점 주변 CCTV를 불러오는 중입니다 — 가장 가까운 곳을 메인 화면에 올립니다.');
    }
    speak('돌발 지점 주변 CCTV를 열었습니다.');
    return false;
  }

  /* ── 바깥으로 ─────────────────────────────────────────────────────────── */
  try {
    window.rkIncidentCheck = function () { poll(true); return true; };
    window.rkIncidentHide = function () { hideBanner(); return true; };
    window.rkIncidentOpen = openIncident;
    window.rkIncidentDemo = function (list) {
      var items = list || [{ id: 'demo1', kind: 'accident', title: '추돌 사고 · 2차로 통제', road: '서해안선 목감IC 부근', lat: 37.3967, lng: 126.871, at: Date.now() }];
      for (var i = 0; i < items.length; i++) delete S.seen[String(items[i].id || 'demo' + i)];
      /* 데모는 저장된 '본 것'과 무관하게 한 번 보여 준다 */
      S.items = items;
      showBanner(items);
      return true;
    };
    window.rkIncidentState = function () {
      return { unsupported: S.unsupported, lastAt: S.lastAt, n: S.items.length, banner: S.banner ? label(S.banner) : null };
    };
    /* v796 — 상황실 모니터 월이 «사고·IC통제 칸»을 골라 경광등을 켜도록 목록을 내놓는다 */
    window.rkIncidentItems = function () {
      return (S.items || []).map(function (it) {
        return it ? { id: it.id, kind: it.kind, type: it.type, title: it.title, road: it.road, lat: it.lat, lng: it.lng, at: it.at } : null;
      }).filter(function (x) { return !!x; });
    };
  } catch (eX) {}

  loadSeen();
  function boot() {
    ensureBanner();
    addCss();
    /* v793 — 창(카메라·대화방·통역방)이 열리면 배너는 즉시 내리고, 닫히면 다시 띄운다 */
    setInterval(function () {
      var box = $('rk-inc-banner');
      if (!box) return;
      var on = !box.hidden && box.classList.contains('on');
      if (on && sheetOpen()) hideBanner();
    }, 1200);
    setTimeout(function () { poll(false); }, 7000);
    S.timer = setInterval(function () { poll(false); }, PERIOD);
    try {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && (Date.now() - S.lastAt) > PERIOD) poll(false);
      });
    } catch (e0) {}
    try {
      window.addEventListener('online', function () { poll(false); });
    } catch (e1) {}
  }
  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', boot); } catch (eB) {}
  } else { boot(); }
})();
