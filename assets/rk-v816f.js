/* v816f — 26차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시 안 함 · worker.js 배포 금지)
   · 구현 본체:
       ① 채팅 중앙 듣는 중 파장(#rkListenWave) + 답변 끝 파장 1회(#rkDoneWave) + 효과음(띠링/띡 Web Audio 합성 0원)
          + 하단 [■ 듣는 중] 물결 5줄(.rk-eq5, window.__talkMicLevel 연동)
       ② 전체화면 위 질문 → 채팅 자동 펼침 + [복귀 ›] → assets/talk-mode.js (rk816fAskEnter · collapseBar)
       ③ 관리자 실시간 접수함(#rk816fInbox · 12초 폴링 · 새 접수 띠링 + 빨간 배지 + 지도/전화/문자 1탭)
          (고객 [렉카연대 접수하기] 실서버 연결 · [사장님 폰 010-8753-4982] 문자 버튼 → assets/rk-dispatch-v815t.js)
       ④ 피드백·개선 문의 100% 시트 + 사진 + 음성 → assets/talk-mode.js + rk-v816f.css
       ⑤ 멀티 바로출동 지도 타일 로딩 레이어(.tr-mm-ph) → 지도 타일 로드 완료 시 .rk-gn-ready
       ⑥ (steering) 황금 손잡이 바 ↕ 스와이프 힌트 · 지도 레키 마커 축소 → rk-v816f.css
*/
(function () {
  'use strict';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var ADMIN_PIN = '4984';
  var POLL_MS = 12000;
  var SEEN_KEY = 'rk816f_inbox_seen_v1';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function fmtTel(s) { var d = digits(s).slice(0, 11); if (d.length <= 3) return d; if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3); if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6); return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7); }
  function hhmm(ts) { try { var d = new Date(Number(ts) || Date.now()); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); } catch (e) { return ''; } }
  function isAdmin() {
    try { if (localStorage.getItem('rk_admin_key_v1') === ADMIN_PIN) return true; } catch (e0) {}
    try { if (sessionStorage.getItem('rk_owner_dev_v1') === '1' || window.__rkOwnerDev === true) return true; } catch (e1) {}
    try { if (/[?&](dev|key)=4984\b/.test(String(location.search || ''))) return true; } catch (e2) {}
    return false;
  }

  /* ══ ① 효과음 — Web Audio 합성 (0원) ══════════════════════════════════════
     start «띠링» : 밝은 두 음(880→1320Hz) 짧게 · done/stop «띡» : 짧은 단음(1560Hz) */
  var actx = null;
  function ensureCtx() {
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
      if (actx.state === 'suspended') { try { actx.resume(); } catch (e0) {} }
      return actx;
    } catch (e1) { return null; }
  }
  function beep(freq, t0, dur, gainV, type) {
    var c = ensureCtx(); if (!c) return false;
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gainV, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
      return true;
    } catch (e2) { return false; }
  }
  var sfxLog = [];
  window.__rk816fSfx = function (kind) {
    try {
      var c = ensureCtx(); if (!c) return false;
      var t = c.currentTime + 0.01;
      if (kind === 'start') {
        beep(880, t, 0.11, 0.09, 'sine'); beep(1318.5, t + 0.09, 0.16, 0.085, 'sine');
      } else if (kind === 'ring') {
        beep(1174.7, t, 0.12, 0.12, 'triangle'); beep(1568, t + 0.11, 0.16, 0.12, 'triangle'); beep(1568, t + 0.30, 0.16, 0.10, 'triangle');
      } else {
        beep(1568, t, 0.08, 0.075, 'sine');
      }
      sfxLog.push({ kind: kind, at: Date.now() }); if (sfxLog.length > 30) sfxLog.shift();
      window.__rk816fSfxState = { last: kind, at: Date.now(), n: (window.__rk816fSfxState ? window.__rk816fSfxState.n : 0) + 1, log: sfxLog.slice(-8) };
      return true;
    } catch (e3) { return false; }
  };

  /* ══ ① 듣는 중 중앙 파장 · 답변 끝 파장 1회 · 물결 5줄 · ↕ 손잡이 힌트 주입 ══ */
  function injectDom() {
    try {
      var chat = $('chatPane');
      if (chat && !$('rkListenWave')) {
        var w = document.createElement('div'); w.id = 'rkListenWave'; w.setAttribute('aria-hidden', 'true');
        w.innerHTML = '<i></i><i></i><i></i>';
        chat.appendChild(w);
      }
      if (chat && !$('rkDoneWave')) {
        var dw = document.createElement('div'); dw.id = 'rkDoneWave'; dw.setAttribute('aria-hidden', 'true');
        dw.innerHTML = '<i></i><i></i>';
        chat.appendChild(dw);
      }
      var mic = $('micBtn');
      if (mic && !mic.querySelector('.rk-eq5')) {
        var eq = document.createElement('span'); eq.className = 'rk-eq5'; eq.setAttribute('aria-hidden', 'true');
        eq.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
        var lb = $('micLabel');
        if (lb && lb.parentNode === mic) mic.insertBefore(eq, lb); else mic.appendChild(eq);
      }
      var grip = $('rkPaneHandle');
      if (grip && !grip.querySelector('.rk816f-grip-hint')) {
        var gh = document.createElement('span'); gh.className = 'rk816f-grip-hint'; gh.setAttribute('aria-hidden', 'true');
        gh.textContent = '↕';
        grip.appendChild(gh);
      }
    } catch (e0) {}
  }

  /* 물결 5줄 — 마이크 음량(window.__talkMicLevel)에 맞춰 높이 출렁 (권한 거부/무음이면 부드러운 폴백 파동) */
  var rafEq = 0;
  function tick() {
    rafEq = 0;
    try {
      var mic = $('micBtn');
      if (mic && mic.classList.contains('rec')) {
        var bars = mic.querySelectorAll('.rk-eq5 i');
        if (bars.length) {
          var lv = Number(window.__talkMicLevel || 0);
          var ts = performance.now();
          for (var i = 0; i < bars.length; i++) {
            var wave = 0.35 + 0.65 * Math.abs(Math.sin(ts * 0.006 * (1 + (i % 3) * 0.35) + i * 1.15));
            var amp = Math.max(0.18, Math.min(1, (lv > 0.004 ? Math.min(1, lv * 8) : 0.55) * 0.75 + wave * 0.35));
            bars[i].style.transform = 'scaleY(' + amp.toFixed(3) + ')';
          }
        }
      }
    } catch (e1) {}
    try { if (document.getElementById('micBtn') && document.getElementById('micBtn').classList.contains('rec')) rafEq = requestAnimationFrame(tick); } catch (e2) {}
  }
  function pokeEq() { if (!rafEq) { try { rafEq = requestAnimationFrame(tick); } catch (e) {} } }

  /* 레키 답변 끝 — 잔잔한 파장 딱 1회 + «띡» */
  var doneT = 0;
  window.__rk816fOnAnswerDone = function () {
    try { window.__rk816fSfx('done'); } catch (e0) {}
    try {
      var dw = $('rkDoneWave'); if (dw) { dw.classList.remove('is-on'); void dw.offsetWidth; dw.classList.add('is-on'); clearTimeout(doneT); doneT = setTimeout(function () { try { dw.classList.remove('is-on'); } catch (e1) {} }, 1500); }
    } catch (e2) {}
    try { window.__rk816fDoneCount = (window.__rk816fDoneCount || 0) + 1; window.__rk816fDoneAt = Date.now(); } catch (e3) {}
  };

  /* ══ ⑤ 멀티 바로출동 지도 타일 — 타일 이미지 로드 완료 감지 → .rk-gn-ready ══ */
  function scanGonowTile() {
    try {
      var tiles = document.querySelectorAll('.tr-mm-tile[data-kind="gonow"]');
      for (var i = 0; i < tiles.length; i++) {
        var t = tiles[i]; if (t.classList.contains('rk-gn-ready')) continue;
        var imgs = t.querySelectorAll('.tr-mm-map img');
        if (!imgs.length) continue;
        var ok = false, tileLoaded = 0, tileTotal = 0;
        for (var j = 0; j < imgs.length; j++) {
          var im = imgs[j];
          if (im.closest && im.closest('.tr-mm-pin')) continue;   /* 레키 핀 이미지는 지도 타일 아님 */
          tileTotal++;
          if (im.complete && im.naturalWidth > 0) { ok = true; tileLoaded++; continue; }
          if (!im.__rkLoadHooked) { im.__rkLoadHooked = 1; im.addEventListener('load', function () { try { scanGonowTile(); } catch (e0) {} }); }
        }
        if (ok) { t.classList.add('rk-gn-ready'); try { window.__rk816fGonowTile = { ready: true, at: Date.now(), tiles: tileTotal, loaded: tileLoaded }; } catch (e1) {} }
      }
    } catch (e2) {}
  }
  var scanT = 0;
  function scheduleScan() { if (scanT) return; scanT = setTimeout(function () { scanT = 0; scanGonowTile(); }, 60); }

  /* ══ ③ 관리자 실시간 접수함 (#rk816fInboxBtn · #rk816fInbox) ══════════════════ */
  var IB = { open: false, timer: 0, items: [], seen: null, badge: 0, rings: 0, lastPollAt: 0, polling: false, firstLoad: true };
  function loadSeen() {
    if (IB.seen) return IB.seen;
    try { var a = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); IB.seen = Array.isArray(a) ? a : []; } catch (e0) { IB.seen = []; }
    return IB.seen;
  }
  function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify((IB.seen || []).slice(-200))); } catch (e0) {} }
  function ensureInboxDom() {
    var btn = $('rk816fInboxBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'rk816fInboxBtn'; btn.hidden = true;
      btn.setAttribute('aria-label', '실시간 접수함 — 고객 출동 요청 접수 목록');
      btn.innerHTML = '📥 실시간 접수함 <em class="rk-ib-badge" id="rk816fInboxBadge">0</em>';
      btn.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} inboxOpen(true); });
      var gn = $('goNow'); (gn || document.body).appendChild(btn);
    }
    var pn = $('rk816fInbox');
    if (!pn) {
      pn = document.createElement('div'); pn.id = 'rk816fInbox'; pn.hidden = true;
      pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-modal', 'true'); pn.setAttribute('aria-label', '실시간 접수함');
      pn.innerHTML = '<div class="rk-ib-hd"><b>📥 실시간 접수함</b><span id="rk816fInboxSub">고객 [렉카연대 접수하기] 실서버 접수 · 12초마다 자동 확인</span>'
        + '<button type="button" class="rk-ib-x" id="rk816fInboxX" aria-label="실시간 접수함 닫기">✕</button></div>'
        + '<p class="rk-ib-note">💡 앱이 닫혀 있거나 화면을 끄면 소리 알림은 울리지 않아요(열어 둔 동안만 띠링). 고객이 [사장님 폰 010-8753-4982 문자 보내기]를 누르면 문자로도 받아요 · 추후 1599-4984 솔라피 자동 문자 예정.</p>'
        + '<div class="rk-ib-bar"><b id="rk816fInboxSum">접수 0건</b><button type="button" id="rk816fInboxRefresh">↻ 지금 확인</button></div>'
        + '<div class="rk-ib-list" id="rk816fInboxList"><div class="rk-ib-empty">접수 내역을 불러오는 중…</div></div>';
      document.body.appendChild(pn);
      var x = $('rk816fInboxX'); if (x) x.addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} inboxOpen(false); });
      var rf = $('rk816fInboxRefresh'); if (rf) rf.addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} pollInbox(true); });
      pn.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var b = t.closest('[data-ibst]'); if (!b) return;
        var code = b.getAttribute('data-ibcode'), st = b.getAttribute('data-ibst');
        if (!code || !st) return;
        setInboxStatus(code, st, b);
      });
    }
    return { btn: btn, pn: pn };
  }
  function inboxOpen(open) {
    var o = ensureInboxDom();
    IB.open = !!open;
    o.pn.hidden = !IB.open;
    if (IB.open) { try { pollInbox(false); } catch (e0) {} startPoll(); }
    try { window.__rk816fInbox = { open: IB.open, count: IB.items.length, badge: IB.badge, rings: IB.rings, lastPollAt: IB.lastPollAt }; } catch (e1) {}
    return IB.open;
  }
  function startPoll() { if (IB.timer) return; IB.timer = setInterval(function () { if (IB.open || (window.__goNow && window.__goNow.open)) pollInbox(false); }, POLL_MS); }
  function stopPoll() { if (IB.timer) { clearInterval(IB.timer); IB.timer = 0; } }
  function ibCardHtml(it) {
    var lat = Number(it.lat || 0), lng = Number(it.lng || 0), ph = digits(it.phone);
    var mapUrl = 'https://rekka24h.kr/rekka-24h/talk.html?loc=' + lat.toFixed(5) + ',' + lng.toFixed(5) + '&nav=1';
    var smsBody = '[렉카연대 접수 ' + (it.code || '') + '] ' + (it.symptom || '출동') + (it.car ? ' · ' + it.car : '') + ' · 연락처 ' + fmtTel(ph)
      + ' · 위치 ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + (it.addr ? ' (' + it.addr + ')' : '');
    var stTxt = { 'new': '새 접수', 'assigned': '배정됨', 'done': '완료', 'cancel': '취소' }[it.status] || it.status || '새 접수';
    return '<div class="rk-ib-card' + (it.status === 'new' ? ' is-new' : '') + '" data-ibcard="' + esc(it.code) + '">'
      + '<div class="rk-ib-top"><b class="rk-ib-code">' + esc(it.code || '') + '</b><span class="rk-ib-sym">' + esc(it.symptom || '출동') + '</span>'
      + '<span class="rk-ib-st" data-st="' + esc(it.status || 'new') + '">' + esc(stTxt) + '</span></div>'
      + '<div class="rk-ib-meta"><i>연락처</i> ' + esc(fmtTel(ph) || '-') + (it.car ? (' · <i>차</i> ' + esc(it.car)) : '')
      + ' · <i>사진</i> ' + esc(it.photos || 0) + '장<br><i>위치</i> ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + (it.addr ? (' · ' + esc(it.addr)) : '')
      + ' · <i>시각</i> ' + esc(hhmm(it.at)) + '</div>'
      + '<div class="rk-ib-acts">'
      + '<a class="ib-map" href="' + esc(mapUrl) + '" target="_blank" rel="noopener" aria-label="지도에서 위치 보기">🗺 지도</a>'
      + '<a class="ib-tel" href="tel:' + esc(ph) + '" aria-label="전화 걸기">📞 전화</a>'
      + '<a class="ib-sms" href="sms:' + esc(ph) + '?body=' + encodeURIComponent(smsBody) + '" aria-label="문자 보내기">📩 문자</a>'
      + (it.status !== 'assigned' && it.status !== 'done' ? '<button type="button" class="ib-assign" data-ibcode="' + esc(it.code) + '" data-ibst="assigned">배정</button>' : '')
      + (it.status !== 'done' ? '<button type="button" class="ib-done" data-ibcode="' + esc(it.code) + '" data-ibst="done">완료</button>' : '')
      + '</div></div>';
  }
  function renderInbox() {
    var list = $('rk816fInboxList'); if (!list) return;
    var items = IB.items || [];
    var sum = $('rk816fInboxSum'); if (sum) sum.textContent = '접수 ' + items.length + '건' + (IB.badge ? (' · 새 접수 ' + IB.badge + '건') : '');
    if (!items.length) { list.innerHTML = '<div class="rk-ib-empty">아직 접수된 출동 요청이 없어요.<br>고객이 [렉카연대 접수하기]를 누르면 여기에 바로 떠요.</div>'; return; }
    list.innerHTML = items.map(ibCardHtml).join('');
  }
  function updateBadge() {
    var btn = $('rk816fInboxBtn'); if (!btn) return;
    var bd = $('rk816fInboxBadge'); if (bd) bd.textContent = String(IB.badge || 0);
    btn.classList.toggle('has-new', (IB.badge || 0) > 0);
  }
  function pollInbox(manual) {
    if (IB.polling) return Promise.resolve(false);
    if (!isAdmin()) return Promise.resolve(false);
    IB.polling = true;
    var seen = loadSeen();
    return fetch(API + '/api/admin/dispatch/requests?limit=50', { method: 'GET', headers: { 'X-Rekka-Admin': ADMIN_PIN }, cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        IB.polling = false;
        if (!j || !j.ok || !Array.isArray(j.items)) return false;
        var fresh = 0;
        var first = IB.firstLoad;
        for (var i = 0; i < j.items.length; i++) {
          var c = String(j.items[i].code || ''); if (!c) continue;
          if (seen.indexOf(c) < 0) { seen.push(c); if (!first) fresh++; }
        }
        IB.seen = seen; saveSeen();
        IB.items = j.items;
        IB.lastPollAt = Date.now();
        if (!first && fresh > 0) {
          IB.badge = (IB.badge || 0) + fresh; IB.rings += fresh;
          try { window.__rk816fSfx('ring'); } catch (e0) {}
          var nb = $('rk816fInboxBtn'); if (nb) { nb.classList.remove('is-flash'); void nb.offsetWidth; nb.classList.add('is-flash'); }
        } else if (first) {
          var nc = 0; for (var k = 0; k < j.items.length; k++) if (j.items[k].status === 'new') nc++;
          IB.badge = nc;
        }
        if (manual) IB.badge = IB.badge || 0;
        IB.firstLoad = false;
        updateBadge(); renderInbox();
        try {
          window.__rk816fInbox = { open: IB.open, count: IB.items.length, badge: IB.badge, rings: IB.rings, fresh: fresh, lastPollAt: IB.lastPollAt,
            codes: IB.items.map(function (x) { return x.code; }).slice(0, 10) };
          window.__rk816fInboxPolls = (window.__rk816fInboxPolls || 0) + 1;
        } catch (e1) {}
        return true;
      })['catch'](function () { IB.polling = false; return false; });
  }
  function setInboxStatus(code, st, btn) {
    try { if (btn) btn.disabled = true; } catch (e0) {}
    fetch(API + '/api/admin/dispatch/requests/status', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Admin': ADMIN_PIN }, body: JSON.stringify({ code: code, status: st }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) {
          for (var i = 0; i < IB.items.length; i++) if (IB.items[i].code === code) IB.items[i].status = st;
          if (IB.badge > 0) IB.badge = Math.max(0, IB.badge - 1);
          updateBadge(); renderInbox();
          try { window.__rk816fInboxStatus = { code: code, status: st, at: Date.now() }; } catch (e1) {}
        } else { try { if (btn) btn.disabled = false; } catch (e2) {} }
      })['catch'](function () { try { if (btn) btn.disabled = false; } catch (e3) {} });
  }
  function syncInboxBtn() {
    var btn = ensureInboxDom().btn;
    var on = isAdmin() && window.__goNow && window.__goNow.open;
    if (btn.hidden !== !on) btn.hidden = !on;
    if (on) { startPoll(); if (!IB.lastPollAt || (Date.now() - IB.lastPollAt) > POLL_MS) pollInbox(false); }
  }

  /* ══ ⑦ (steering #151358 · #151370) 경로 지도 «항상 공간 최대» ═══════════════
     · 상단 탭 줄(#rkTabBar / #pillTabs)·헤더(«경로 지도 · 출발 … 기준»)·안내 박스(#routeSum)를
       지도 위 반투명 슬림 1줄 칩/토스트로 띄워 지도(#routeMap)가 앱 영역 전체를 꽉 채운다(레이아웃 차지 0)
     · 도착지 위치 안내(.rs-loading.err, 재시도 버튼 없음): 3.5초 뒤 자동 페이드아웃 + 숨김 · 터치하면 즉시 닫힘
     · OSRM 타임아웃 안내(다시 시도 버튼 있음): 슬림 토스트 + 닫기 ✕ (다시 시도/✕ 로만 닫힘) */
  var RT = { key: '', timer: 0, fade: 0 };
  function fitRouteChrome() {
    try {
      var ab = $('trAppbar'); var root = $('talkRoot');
      if (ab && root) { var hh = Math.round(ab.getBoundingClientRect().height); if (hh > 10) root.style.setProperty('--rk816f-appbar-h', hh + 'px'); }
    } catch (e0) {}
  }
  window.__rk816fDismissRouteNotice = function (reason) { return dismissRouteNotice(reason || 'api'); };
  function dismissRouteNotice(reason) {
    var sum = $('routeSum'); if (!sum || sum.hidden) return false;
    clearTimeout(RT.timer);
    sum.classList.add('is-fading');
    RT.fade = setTimeout(function () {
      try { sum.hidden = true; sum.classList.remove('is-fading', 'rk816f-toast', 'is-retry'); window.__rk816fRouteGuideDismiss = { reason: reason || 'tap', at: Date.now() }; } catch (e0) {}
    }, 360);
    return true;
  }
  function routeSumSync() {
    var sum = $('routeSum'); if (!sum) return;
    if (sum.hidden) { clearTimeout(RT.timer); RT.key = ''; return; }
    var loading = sum.querySelector('.rs-loading');
    if (!loading) {
      if (sum.classList.contains('rk816f-toast')) sum.classList.remove('rk816f-toast', 'is-retry', 'is-fading');
      RT.key = ''; clearTimeout(RT.timer); return;
    }
    var isRetry = !!sum.querySelector('#routeRetryBtn, .rs-retry');
    var txt = String(sum.textContent || '').replace(/\s+/g, ' ').trim();
    var key = (isRetry ? 'retry|' : 'guide|') + txt;
    if (key === RT.key && sum.classList.contains('rk816f-toast')) return;
    RT.key = key; clearTimeout(RT.timer); clearTimeout(RT.fade);
    sum.classList.remove('is-fading'); sum.classList.add('rk816f-toast'); sum.classList.toggle('is-retry', isRetry);
    if (isRetry) {
      if (!sum.querySelector('.rs-x')) {
        var x = document.createElement('button'); x.type = 'button'; x.className = 'rs-x'; x.setAttribute('aria-label', '안내 닫기'); x.textContent = '✕';
        sum.appendChild(x);
      }
      try { window.__rk816fRouteNotice = { mode: 'retry', shownAt: Date.now() }; } catch (e1) {}
    } else {
      try { window.__rk816fRouteNotice = { mode: 'guide', shownAt: Date.now(), autoMs: 3500 }; } catch (e2) {}
      RT.timer = setTimeout(function () { dismissRouteNotice('auto'); }, 3500);
    }
  }
  function setupRouteSlim() {
    try {
      var sum = $('routeSum');
      if (sum && !sum.__rk816fObs) {
        sum.__rk816fObs = 1;
        var mo = new MutationObserver(function () { setTimeout(routeSumSync, 0); });
        mo.observe(sum, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
        sum.addEventListener('click', function (e) {
          var t = e.target;
          if (t && t.closest && t.closest('.rs-x')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} dismissRouteNotice('x'); return; }
          if (t && t.closest && t.closest('.rs-retry, #routeRetryBtn, button')) return;
          if (sum.classList.contains('rk816f-toast')) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} dismissRouteNotice('tap'); }
        }, true);
      }
    } catch (e3) {}
    routeSumSync();
  }

  /* ══ 부팅 ═══════════════════════════════════════════════════════════════════ */
  function mark() {
    try { var root = $('talkRoot'); if (root) root.setAttribute('data-rk816f', '1'); } catch (e0) {}
    try { window.__rkVersion = window.__rkVersion || '816f'; } catch (e1) {}
    try {
      window.__rk816f = {
        version: '816f', at: Date.now(),
        features: ['listen-center-wave', 'mic-eq5', 'answer-done-ripple', 'sfx-ring-tick', 'ask-fullscreen-chat', 'return-bar',
          'dispatch-request-real', 'receipt-sms-010', 'admin-live-inbox', 'feedback-full-100', 'feedback-photos', 'feedback-voice',
          'cctv-road-split', 'gonow-map-tile-fix', 'map-rekki-smaller', 'home-card-compact', 'grip-swipe-hint']
      };
    } catch (e2) {}
  }
  function boot() {
    mark();
    injectDom();
    try { fitRouteChrome(); setupRouteSlim(); } catch (eRt) {}
    try {
      var chat = $('chatPane');
      if (chat && window.MutationObserver) {
        var mo1 = new MutationObserver(function () { pokeEq(); });
        mo1.observe(chat, { attributes: true, attributeFilter: ['class'] });
      }
      var mic = $('micBtn');
      if (mic && window.MutationObserver) {
        var mo2 = new MutationObserver(function () { pokeEq(); });
        mo2.observe(mic, { attributes: true, attributeFilter: ['class'] });
      }
      /* (steering #151382) 채팅 자동 펼침 상태 — 새 답변이 올 때마다 말풍선을 맨 아래로 스크롤해 전문이 보이게 */
      var bub = $('bubbles');
      if (bub && window.MutationObserver) {
        var mo3 = new MutationObserver(function () {
          try { var r0 = $('talkRoot'); if (r0 && r0.classList.contains('rk816f-ask')) bub.scrollTop = bub.scrollHeight; } catch (eSc0) {}
        });
        mo3.observe(bub, { childList: true, subtree: true, characterData: true });
      }
    } catch (e0) {}
    try {
      var mo = new MutationObserver(function () { scheduleScan(); try { syncInboxBtn(); fitRouteChrome(); } catch (eS) {} });
      mo.observe(document.body, { childList: true, subtree: true });
      setInterval(function () { scanGonowTile(); try { syncInboxBtn(); fitRouteChrome(); routeSumSync(); } catch (eS2) {} }, 900);
      scanGonowTile();
    } catch (e1) {}
  }
  window.__rk816fInboxOpen = inboxOpen;
  window.__rk816fInboxPoll = pollInbox;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
