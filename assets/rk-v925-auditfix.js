/*! rk-v925-auditfix.js — v925 전수조사 9건(202) + 208·209·11번 + 스티어링(관리자 버튼·상태등 슬림·카메라 갤러리/스트림 복구) 로컬 수리
   로컬 전용 · 푸시·배포 없음 · 실발송/실과금 0 · 외부 서버 쓰기 0
   · 1) 레키톡 ‹ 뒤로 → 홈 하단 탭 4개 복구(rko-hometalk 잔존 제거)
   · 2) 음성 «톡으로» → 뒤로 1번 = 음성 화면(LIFO), 2번 = 홈
   · 5) ≡ 전체 열림 동안 구슬(#rkOrb) 숨김(CSS) + 홈 카드 밖 빈 자리(orb cardSpot)
   · 10) 바로출동 지도 © OpenStreetMap 표기를 상단 알약 줄 아래로 실측 배치
   · 11) 홈택스 (선택 · 사업자) 7번째 상태등 박스 클릭 → 안내창 / 연결 상태등
   · 12) 가입 미연결 패스 + 제한 안내 문구 상시 노출
   · S1) v942f — 내 정보 맨 위 «눈에 띄는 [관리자 모드] 박스»(잠금 상태에서도 항상 표시 · 누르면 4자리 비밀번호 → 즉시 관리자 ON)
          + 24시간 유지(rk_admin_until_v1) · 24시간 지나면 자동 잠금 · 잠그기 즉시 잠금 (지시 #264504 · #264517)
   · S4) 카메라 스트림 ended/빈 스트림 → 자동 getUserMedia 재요청 복구(cam_no_stream 방지)
   검증용: window.__rkV925 = { ver, state(), hometaxModal(), closeHtModal(), cleanHomeTalk(), camTick() } */
(function () {
  'use strict';
  if (window.__rkV925 && window.__rkV925.ver === '925') return;

  var VER = '925';
  var S = { ticks: 0, clicks: {}, camRecover: 0, voiceReturns: 0, adminUnlocks: 0, adminFails: 0, adminLocks: 0, adminAutoLocks: 0, adminLegacyInits: 0, homeTalkCleaned: 0, errors: [] };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(sel, r) { try { return (r || document).querySelector(sel); } catch (e) { return null; } }
  function qa(sel, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }
  function vis(el) { try { if (!el) return false; var cs = getComputedStyle(el), r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05 && r.width > 1 && r.height > 1; } catch (e) { return false; } }

  /* ══════════════════════════════════════════════════════════════════════════
     1. 레키톡 «‹ 뒤로» → 홈 하단 탭 4개 복구
     — 홈으로 돌아왔는데 html.rko-hometalk 이 남아 rk101 barVisible() 이 탭을 계속 숨기던 원인
     ══════════════════════════════════════════════════════════════════════════ */
  function cleanHomeTalk() {
    try {
      var H = document.documentElement;
      if (!H.classList.contains('rko-hometalk')) return false;
      if (H.classList.contains('rk71-min')) return false;             /* 전체 화면 대화방이면 그대로 */
      if (!H.classList.contains('rko-home-full')) return false;      /* 홈 큰 화면일 때만 */
      var cp = id('chatPane');
      if (cp && vis(cp)) {
        var r = cp.getBoundingClientRect();
        if (r.height > (window.innerHeight || 0) * 0.85) return false;   /* 채팅이 아직 전체 높이면 유지 */
      }
      H.classList.remove('rko-hometalk');
      S.homeTalkCleaned++;
      try { window.__rk925HomeTalk = { cleaned: S.homeTalkCleaned, at: now() }; } catch (e0) {}
      return true;
    } catch (e) { logErr('homeTalk', e); return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     2. 음성 «톡으로» → 뒤로가기 LIFO: 1번 = 음성 화면 복귀, 2번 = 홈
     — 톡으로 전환 때 음성 무대가 닫히며 LIFO 겹(voice104)이 히스토리에 유령으로 남던 문제
     ══════════════════════════════════════════════════════════════════════════ */
  var VSTATE = { armed: false, markerKey: 'x:rk925voicereturn' };
  function voiceOnNow() { try { return !!(window.__rk104 && window.__rk104.state().on); } catch (e) { return false; } }
  function repairVoiceReturn() {
    try {
      if (!VSTATE.armed) return;
      VSTATE.armed = false;
      var T = window.__talk; if (!T || !T.rkStack) return;
      var st = T.rkStack;
      if (!st.length || st.length > 1 || !st[0] || st[0].key !== 'x:rk816ochat') {
        VSTATE.last = { skip: true, keys: st.map(function (x) { return x && x.key; }) };
        return;
      }
      /* 채팅 위에 «음성 복귀» 1겹을 올려 둔다 — 뒤로 1번(popstate d:1) = 이 겹 pop */
      st.push({ key: VSTATE.markerKey, closeFn: function () { setTimeout(restoreVoiceFromBack, 0); } });
      try { history.replaceState({ rkTalk: 1, d: 2, k: VSTATE.markerKey }, '', location.href); } catch (e0) {}
      try { T.__talkNavDepth = st.length; window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
      VSTATE.last = { armed: true, at: now(), keys: st.map(function (x) { return x.key; }) };
      S.clicks.voiceRepair = (S.clicks.voiceRepair || 0) + 1;
    } catch (e) { logErr('voiceRepair', e); }
  }
  function restoreVoiceFromBack() {
    try {
      var T = window.__talk; if (!T || !T.rkStack) return;
      for (var i = T.rkStack.length - 1; i >= 0; i--) {
        var k = T.rkStack[i] && T.rkStack[i].key;
        if (k === 'x:rk816ochat' || k === VSTATE.markerKey) T.rkStack.splice(i, 1);
      }
      try { T.__talkNavDepth = T.rkStack.length; window.__talkNavDepth = T.rkStack.length; window.__talkNavPath = T.rkStack.map(function (x) { return x.key; }); } catch (e0) {}
      try { history.replaceState({ rkTalk: 1, d: 0, k: '' }, '', location.href); } catch (e1) {}
      try { if (window.__rk816o && typeof window.__rk816o.closeChat === 'function') window.__rk816o.closeChat(); } catch (e2) {}
      try { document.documentElement.classList.remove('rko-hometalk'); } catch (e2b) {}
      /* 음성 무대 다시 켜기 — 원래 «말로 다 한다» 가 쓰던 버튼(#contBtn)을 그대로 눌러 복귀 */
      var cb = id('contBtn');
      if (cb) { try { cb.click(); } catch (e3) {} }
      S.voiceReturns++;
      VSTATE.last = { restored: true, at: now(), voice: voiceOnNow() };
      try { window.__rk925VoiceBack = { at: now(), voice: voiceOnNow() }; } catch (e4) {}
      setTimeout(cleanHomeTalk, 220);
    } catch (e) { logErr('voiceRestore', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     10. 바로출동 지도 — © OpenStreetMap 표기를 상단 알약 줄 아래로(겹침 0)
     ══════════════════════════════════════════════════════════════════════════ */
  function syncGonowAttr() {
    try {
      var g = id('goNow'); if (!g || g.hidden || !g.classList.contains('dv-on')) return;
      function imp(el, k, v) { try { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v, 'important'); } catch (eI) {} }
      /* 상단 알약 줄 — 오른쪽 여유 + 좁은 폭에선 알약이 줄 밖으로 넘치지 않게 줄바꿈·자동 폭 */
      var steps = id('dvSteps');
      if (steps) { imp(steps, 'left', '10px'); imp(steps, 'right', '10px'); imp(steps, 'width', 'auto'); imp(steps, 'max-width', '640px'); imp(steps, 'transform', 'none'); }
      var gt = id('rk845GnTop');
      if (gt) {
        imp(gt, 'right', '12px'); imp(gt, 'flex-wrap', 'wrap'); imp(gt, 'height', 'auto'); imp(gt, 'min-height', '34px');
        imp(gt, 'row-gap', '4px'); imp(gt, 'padding-right', '0px'); imp(gt, 'overflow', 'visible');
      }
      var rad = id('dvRadarStatus');
      if (rad) {
        imp(rad, 'width', 'auto'); imp(rad, 'min-width', '0'); imp(rad, 'max-width', '100%'); imp(rad, 'flex', '0 1 auto'); imp(rad, 'overflow', 'visible');
      }
      var lights = id('rk832Lights');
      if (lights) {
        imp(lights, 'overflow', 'visible'); imp(lights, 'flex', '0 0 auto'); imp(lights, 'margin-right', '0'); imp(lights, 'min-width', 'max-content');
      }
      var attr = q('.gn-map-attr', g); if (!attr) return;
      var bottom = 0;
      ['dvSteps', 'rk845GnTop', 'rk834SatGo'].forEach(function (sid) {
        var e = id(sid); if (!e || !vis(e)) return;
        var r = e.getBoundingClientRect();
        if (r.height > 2 && r.top < 240) bottom = Math.max(bottom, r.bottom);
      });
      if (!bottom) return;
      var top = Math.round(bottom + 8) + 'px';
      if (attr.style.getPropertyValue('top') !== top) {
        attr.style.setProperty('top', top, 'important');
        attr.style.setProperty('bottom', 'auto', 'important');
        attr.style.setProperty('left', '12px', 'important');
        attr.style.setProperty('z-index', '6', 'important');
      }
    } catch (e) { logErr('gonowAttr', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     S1. «내 정보» 맨 위 — 눈에 띄는 [관리자 모드] 박스 (v942f · 지시 #264504)
     · 잠금(비관리자) 상태에서도 항상 보인다: 큰 자물쇠 SVG + «관리자 모드» + «비밀번호 4자리로 열기 · 비용·청구·설정» + ›
     · 누르면 그 자리에서 비밀번호 칸(type=password · 숫자 노출 0) → 4984 확인 → 즉시 관리자 ON(«관리자 전용 메뉴» 등장)
     · 잠금 상태에서는 버튼만 보이고 관리자 메뉴·비용·매출·청구 데이터는 절대 노출·로드하지 않는다(isAdminNow 격리 유지)
     · 기존 진입로도 그대로: 5연타 · ?admin=1 · 전체 메뉴 🔒 관리자 · 음성 «관리자 열어줘»
     ══════════════════════════════════════════════════════════════════════════ */
  function isAdminNow() { try { return !!(window.__rk909Admin && window.__rk909Admin.state().admin); } catch (e) { return false; } }
  var RKIC = { lock: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#1d4ed8"/><rect x="6.2" y="10.6" width="11.6" height="8.2" rx="2.4" fill="#fff"/><path d="M8.8 10.6V8.8a3.2 3.2 0 0 1 6.4 0v1.8" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>', unlock: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#22c55e"/><rect x="6.2" y="10.6" width="11.6" height="8.2" rx="2.4" fill="#fff"/><path d="M8.8 10.6V8.8a3.2 3.2 0 0 1 6.2-1" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>' };
  /* v942f — 관리자 세션 24시간 (지시 #264517 «한 번 접속하면 24시간 · 열어놔»)
     · 4984 확인 성공 시각을 rk_admin_until_v1 = now + 24h 로 저장 → 앱을 닫았다 열거나 새로고침해도 유지
     · 24시간이 지나면 자동 잠금(rk_admin_key_v1 · rk_admin_until_v1 · rk_admin_device_v1 삭제 → 잠금 상태 복귀)
     · «잠그기» = 즉시 잠금(같은 키 삭제) · until 없는 기존 rk_admin_key_v1==='4984' 세션은 최초 1회 now + 24h 로 초기화 */
  var ADMIN_KEY = 'rk_admin_key_v1', ADMIN_UNTIL = 'rk_admin_until_v1', ADMIN_DEV = 'rk_admin_device_v1';
  var ADMIN_TTL = 24 * 60 * 60 * 1000;
  var ASESS = { legacyInit: 0, autoLocks: 0, last: null };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function adminUntilMs() { var v = Number(lsGet(ADMIN_UNTIL) || 0); return (isFinite(v) && v > 0) ? v : 0; }
  function adminSessionSet(ms) { var u = (ms || now()) + ADMIN_TTL; lsSet(ADMIN_UNTIL, String(u)); return u; }
  function adminSessionClear(by) {
    lsDel(ADMIN_KEY); lsDel(ADMIN_UNTIL); lsDel(ADMIN_DEV);
    try { if (window.__talk && window.__talk.state) window.__talk.state.adminUnlocked = false; } catch (e1) {}
    ASESS.last = { by: by || 'lock', at: now() };
    return true;
  }
  function adminLockedUi() {
    try { var card = id('rk909AdminMenu'); if (card && card.parentNode) card.parentNode.removeChild(card); } catch (e0) {}
    try { var sit = id('rk907SitCard'); if (sit) sit.style.display = 'none'; } catch (e1) {}
    try { if (window.__rk909Admin && typeof window.__rk909Admin.build === 'function') window.__rk909Admin.build(); } catch (e2) {}
    try { if (window.__rk916 && typeof window.__rk916.order === 'function') window.__rk916.order(); } catch (e3) {}
    paintAdminBox();
  }
  /* 매 tick — 24시간이 지났으면 자동 잠금 · until 없는 기존 세션은 최초 1회 now + 24h 로 초기화 */
  function adminSessionCheck() {
    try {
      var t = now();
      var key = lsGet(ADMIN_KEY);
      var until = adminUntilMs();
      var on = isAdminNow() || key === '4984';
      if (!on) {
        /* 다른 잠그기 경로(전체 메뉴 · 관리자 실행 등)로 잠긴 뒤 남은 만료 시각은 정리 — 다음 해제가 바로 새 24시간으로 시작 */
        if (until) lsDel(ADMIN_UNTIL);
        return false;
      }
      if (!until) {
        until = adminSessionSet(t);
        S.adminLegacyInits++; ASESS.legacyInit++;
        ASESS.last = { by: 'legacy-init', at: t, until: until };
        return false;
      }
      if (t >= until) {
        adminSessionClear('expired');
        S.adminAutoLocks++; ASESS.autoLocks++;
        try { window.__rk925Admin = { ok: false, expired: true, at: t }; } catch (e0) {}
        adminLockedUi();
        return true;
      }
    } catch (e) { logErr('adminSession', e); }
    return false;
  }
  function buildAdminBox() {
    var body = id('rkHubHubBody'); if (!body) return false;
    var box = id('rk925AdminBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'rk925AdminBox'; box.className = 'rk925-admbox';
      box.innerHTML = '<button type="button" id="rk925AdminBtn" class="rk925-admcard" aria-label="관리자 모드 — 비밀번호 4자리로 열기">'
        + '<span class="rk925-adm-ic" id="rk925AdminIc" aria-hidden="true">' + RKIC.lock + '</span>'
        + '<span class="rk925-adm-tx"><b id="rk925AdminLb">관리자 모드</b><em id="rk925AdminSub">비밀번호 4자리로 열기 · 비용·청구·설정</em></span>'
        + '<span class="rk925-adm-go" aria-hidden="true">›</span>'
        + '</button>'
        + '<div id="rk925AdminPanel" hidden role="group" aria-label="관리자 비밀번호 확인">'
        +   '<input id="rk925AdminPw" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="관리자 비밀번호 4자리" placeholder="••••">'
        +   '<button type="button" id="rk925AdminGo">확인</button>'
        +   '<button type="button" id="rk925AdminCancel">취소</button>'
        +   '<p id="rk925AdminMsg" role="alert"></p>'
        + '</div>';
      box.addEventListener('click', onAdminClick, true);
      box.addEventListener('keydown', function (e) {
        if (!e) return;
        if (e.key === 'Enter' && e.target && e.target.id === 'rk925AdminPw') { try { e.preventDefault(); } catch (e0) {} adminConfirm(); }
        if (e.key === 'Escape') {
          var p = id('rk925AdminPanel'); if (p) p.hidden = true;
          var i = id('rk925AdminPw'); if (i) i.value = '';
          var m = id('rk925AdminMsg'); if (m) { m.textContent = ''; m.classList.remove('is-ok'); }
        }
      });
    }
    /* 잠금이든 관리자 ON이든 — 내 정보 본문 맨 위 1번 자리(고정 신분증 카드 바로 아래 · 스크롤 0 첫 화면) */
    if (box.parentNode !== body || body.firstElementChild !== box) body.insertBefore(box, body.firstChild);
    return true;
  }
  function paintAdminBox() {
    var box = id('rk925AdminBox'); if (!box) return;
    var adm = isAdminNow();
    var btn = id('rk925AdminBtn');
    if (btn) {
      var lb = adm ? '관리자 모드 켜짐 · 잠그기' : '관리자 모드';
      var sub = adm ? '24시간 유지 · 자동 잠금' : '비밀번호 4자리로 열기 · 비용·청구·설정';
      var icn = adm ? RKIC.unlock : RKIC.lock;
      var icEl = id('rk925AdminIc');
      if (icEl && icEl.getAttribute('data-icn') !== icn) { icEl.setAttribute('data-icn', icn); icEl.innerHTML = icn; }
      var lbEl = id('rk925AdminLb'); if (lbEl && lbEl.textContent !== lb) lbEl.textContent = lb;
      var subEl = id('rk925AdminSub'); if (subEl && subEl.textContent !== sub) subEl.textContent = sub;
      if (btn.classList.contains('is-admin') !== adm) btn.classList.toggle('is-admin', adm);
      if (box.classList.contains('is-admin') !== adm) box.classList.toggle('is-admin', adm);
      var al = adm ? '관리자 모드 켜짐 — 눌러서 잠그기' : '관리자 모드 — 비밀번호 4자리로 열기';
      if (btn.getAttribute('aria-label') !== al) btn.setAttribute('aria-label', al);
    }
    if (adm) { var panel = id('rk925AdminPanel'); if (panel && !panel.hidden) panel.hidden = true; }
  }
  function onAdminClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk925AdminBtn')) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      if (isAdminNow()) { adminLock(); return; }
      var p = id('rk925AdminPanel'), inp = id('rk925AdminPw'), m = id('rk925AdminMsg');
      if (!p) return;
      p.hidden = !p.hidden;
      if (m) { m.textContent = ''; m.classList.remove('is-ok'); }
      if (inp && !p.hidden) { try { inp.value = ''; setTimeout(function () { try { inp.focus(); } catch (e1b) {} }, 0); } catch (e1) {} }
      S.clicks.adminOpen = (S.clicks.adminOpen || 0) + 1;
      return;
    }
    if (t.closest('#rk925AdminGo')) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} adminConfirm(); return; }
    if (t.closest('#rk925AdminCancel')) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e3) {}
      var p2 = id('rk925AdminPanel'); if (p2) p2.hidden = true;
      var i2 = id('rk925AdminPw'); if (i2) i2.value = '';
      var m2 = id('rk925AdminMsg'); if (m2) { m2.textContent = ''; m2.classList.remove('is-ok'); }
      return;
    }
  }
  function adminConfirm() {
    var inp = id('rk925AdminPw'), m = id('rk925AdminMsg'); if (!inp) return false;
    var val = String(inp.value || '').replace(/\s+/g, '');
    if (m) m.classList.remove('is-ok');
    if (!val) { if (m) m.textContent = '비밀번호를 입력해 주세요.'; return false; }
    var prev = null; try { prev = localStorage.getItem('rk_admin_key_v1'); } catch (e0) {}
    var ok = false;
    try {
      localStorage.setItem('rk_admin_key_v1', val);          /* 기존 검증 로직이 읽는 바로 그 키 */
      try { if (window.__rk909Admin && typeof window.__rk909Admin.build === 'function') window.__rk909Admin.build(); } catch (e1) {}
      ok = isAdminNow();                                     /* 기존 isAdmin() 판정 재사용 */
    } catch (e2) { ok = false; }
    if (!ok) {
      try { if (prev == null) localStorage.removeItem('rk_admin_key_v1'); else localStorage.setItem('rk_admin_key_v1', prev); } catch (e3) {}
      try { if (window.__rk909Admin && typeof window.__rk909Admin.build === 'function') window.__rk909Admin.build(); } catch (e4) {}
      if (m) m.textContent = '비밀번호가 맞지 않아요. 다시 확인해 주세요.';
      try { inp.value = ''; setTimeout(function () { try { inp.focus(); } catch (e5b) {} }, 0); } catch (e5) {}
      S.adminFails++;
      try { window.__rk925Admin = { ok: false, at: now() }; } catch (e6) {}
      return false;
    }
    S.adminUnlocks++; S.clicks.adminOk = (S.clicks.adminOk || 0) + 1;
    if (m) m.textContent = '';
    try { inp.value = ''; } catch (e7) {}
    var p = id('rk925AdminPanel'); if (p) p.hidden = true;
    var until = adminSessionSet(now());               /* v942f — 이 순간부터 24시간 유지 */
    try { window.__rk925Admin = { ok: true, at: now(), until: until }; } catch (e8) {}
    unlockAdminUi(0);
    paintAdminBox();
    return true;
  }
  function unlockAdminUi(tryN) {
    tryN = tryN || 0;
    try {
      if (window.__rk909Admin && typeof window.__rk909Admin.build === 'function') window.__rk909Admin.build();
    } catch (e0) {}
    try { if (window.__rk916 && typeof window.__rk916.order === 'function') window.__rk916.order(); } catch (e0b) {}
    var card = id('rk909AdminMenu');
    if (!card) { if (tryN < 25) setTimeout(function () { unlockAdminUi(tryN + 1); }, 120); return; }
    try { card.style.removeProperty('display'); } catch (e1) {}
    try { card.hidden = false; } catch (e2) {}
    var hd = card.querySelector('.rk916-foldhd');
    if (hd && !card.classList.contains('is-open')) { try { hd.click(); } catch (e3) {} }
    if (card.classList.contains('is-open') || tryN === 0) { try { var hb = id('rkHubHubBody'); if (hb) hb.scrollTop = 0; } catch (e4) {} }   /* v942f — 맨 위 «관리자 모드 켜짐 · 잠그기» 배지 + 관리자 전용 메뉴가 첫 화면에 보이게 */
    try { if (window.__rk909Admin && typeof window.__rk909Admin.build === 'function') window.__rk909Admin.build(); } catch (e5) {}
    try { if (window.__rk910 && typeof window.__rk910.layout === 'function') window.__rk910.layout(); } catch (e6) {}
    /* 흔덕·순서 적용이 늦게 끝나는 경우까지 — 펼쳐질 때까지 몇 번 더 */
    if (tryN < 14 && (!hd || !card.classList.contains('is-open'))) setTimeout(function () { unlockAdminUi(tryN + 1); }, 180);
  }
  function adminLock() {
    adminSessionClear('user');                          /* v942f — 잠그기 = 즉시 잠금(key · until · device 삭제) */
    S.adminLocks++; S.clicks.adminLock = (S.clicks.adminLock || 0) + 1;
    try { window.__rk925Admin = { ok: false, lockedByUser: true, at: now() }; } catch (e2) {}
    setTimeout(adminLockedUi, 60);
    setTimeout(paintAdminBox, 500);
    setTimeout(paintAdminBox, 1200);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     12. 가입 미연결 패스 — 흐름 안에 «제한 안내 문구» 상시 노출
     ══════════════════════════════════════════════════════════════════════════ */
  var PASS_LB = { mic: '마이크', geo: '위치', youtube: '유튜브', naver: '네이버', google: '구글', hometax: '홈택스' };
  function connMissing() {
    try {
      if (!window.__rk916Conn || typeof window.__rk916Conn.checked !== 'function' || !window.__rk916Conn.checked()) return null;
      var st = window.__rk916Conn.state() || {}; var out = [];
      ['mic', 'geo', 'youtube', 'naver', 'google', 'hometax'].forEach(function (k) { if (!st[k]) out.push(k); });
      return out;
    } catch (e) { return null; }
  }
  function passSentence(k) {
    var nm = (k === 'google') ? '구글이' : (PASS_LB[k] + '가');
    return nm + ' 미등록 상태입니다. 가입은 가능하나 해당 연동 기능은 등록 전까지 이용하실 수 없습니다.';
  }
  function syncFlowNotice() {
    try {
      var flow = id('rkHubFlow'); if (!flow) return;
      var on = !flow.hidden && vis(flow);
      var box = id('rk925FlowPass');
      if (!on) { if (box && !box.hidden) box.hidden = true; return; }
      var miss = connMissing(); if (!miss) return;
      if (!box) {
        box = document.createElement('div'); box.id = 'rk925FlowPass'; box.setAttribute('role', 'note');
        var msg = id('rkHubFlowMsg');
        if (msg && msg.parentNode) msg.parentNode.insertBefore(box, msg); else flow.appendChild(box);
      }
      if (!miss.length) { if (!box.hidden) box.hidden = true; return; }
      var html = '<b>미연결 항목 안내 · 가입은 그대로 진행됩니다</b>';
      miss.forEach(function (k) { html += '<p>' + passSentence(k) + '</p>'; });
      if (box.__sig !== html) { box.innerHTML = html; box.__sig = html; }
      if (box.hidden) box.hidden = false;
    } catch (e) { logErr('flowNotice', e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     11. 홈택스 (선택 · 사업자) 7번째 상태등 — 클릭 시 안내창(본인인증 · 팝빌·바로빌 연동)
     ══════════════════════════════════════════════════════════════════════════ */
  function htConnected() { try { return localStorage.getItem('rk916_hometax_conn_v1') === '1'; } catch (e) { return false; } }
  function ensureHtModal() {
    var m = id('rk925HtModal'); if (m) return m;
    m = document.createElement('div'); m.id = 'rk925HtModal'; m.hidden = true;
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', '홈택스 본인인증 · 팝빌·바로빌 연동 안내');
    m.innerHTML = '<div class="rk925-ht-card">'
      + '<h3>홈택스 <small style="font-size:12px;color:#075985">(선택 · 사업자)</small></h3>'
      + '<p class="rk925-ht-sub">사업자 본인인증 · 팝빌·바로빌 연동 안내</p>'
      + '<div class="rk925-ht-rows">'
      +   '<div class="rk925-ht-row"><b>① 홈택스 본인인증</b>사업자 본인 명의로 홈택스에서 본인인증(공동인증서 · 간편인증)을 직접 진행해요. 앱은 대신 인증하지 않아요.</div>'
      +   '<div class="rk925-ht-row"><b>② 팝빌 · 바로빌 연동</b>세금계산서 발행·조회는 팝빌이나 바로빌 같은 공식 연동 서비스로 연결해요. (외부 공식 연동 · 선택 항목)</div>'
      +   '<div class="rk925-ht-row"><b>③ 최종 발급은 사장님 확인 후에만</b>마지막 «발급» 버튼 한 번은 직접 눌러 주세요. 초안·준비는 레키가 도와드려요.</div>'
      + '</div>'
      + '<p class="rk925-ht-stat" id="rk925HtStat"><i></i><span>상태등 · 미연결</span></p>'
      + '<div class="rk925-ht-btns">'
      +   '<a href="https://www.hometax.go.kr" target="_blank" rel="noopener">홈택스 열기</a>'
      +   '<button type="button" id="rk925HtToggle" class="is-primary">본인인증 완료로 표시</button>'
      +   '<button type="button" id="rk925HtClose">닫기</button>'
      + '</div>'
      + '<p class="rk925-ht-note">선택 항목이에요. 지금 등록하지 않아도 가입은 가능하고, 내 정보의 빨간 상태등을 눌러 언제든 다시 등록할 수 있어요.</p>'
      + '</div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === m || t.closest('#rk925HtClose')) { try { e.preventDefault(); } catch (e0) {} closeHt(); return; }
      if (t.closest('#rk925HtToggle')) {
        try { e.preventDefault(); } catch (e1) {}
        var want = !htConnected();
        try { if (want) localStorage.setItem('rk916_hometax_conn_v1', '1'); else localStorage.removeItem('rk916_hometax_conn_v1'); } catch (e2) {}
        try { if (window.__rk916Conn && typeof window.__rk916Conn.refresh === 'function') window.__rk916Conn.refresh(); } catch (e3) {}
        paintHtStat();
        setTimeout(paintHtRow, 120); setTimeout(paintHtRow, 500);
        return;
      }
    });
    return m;
  }
  function paintHtStat() {
    var st = id('rk925HtStat'); if (!st) return;
    var on = htConnected();
    st.classList.toggle('is-on', on);
    var sp = st.querySelector('span'); if (sp) sp.textContent = on ? '상태등 · 연결됨' : '상태등 · 미연결';
    var tg = id('rk925HtToggle'); if (tg) tg.textContent = on ? '연결 해제' : '본인인증 완료로 표시';
  }
  function paintHtRow() {
    var row = q('#rk916Conn .rk916-connrow[data-conn="hometax"]'); if (!row) return;
    var on = htConnected();
    var dot = row.querySelector('.rk916-dot'); if (dot) dot.className = 'rk916-dot ' + (on ? 'is-on is-green' : 'is-off');
    var v = row.querySelector('.rk916-connv'); if (v) v.textContent = on ? '연결됨' : '미연결';
    row.classList.toggle('is-on', on);
    row.setAttribute('aria-pressed', on ? 'true' : 'false');
    row.setAttribute('data-state', on ? 'on' : 'off');
  }
  function openHt() {
    var m = ensureHtModal(); m.hidden = false; paintHtStat();
    S.clicks.htModal = (S.clicks.htModal || 0) + 1;
    try { window.__rk925Ht = { opened: true, at: now() }; } catch (e) {}
  }
  function closeHt() { var m = id('rk925HtModal'); if (m) m.hidden = true; }

  /* ══════════════════════════════════════════════════════════════════════════
     v942 제거 — S4 «카메라 스트림 복구 루프»(camWatch · camRecover · camTick)를 통째로 걷어냈다.
     · 100ms 마다 돌며 «라이브 스트림이 없다» → 트랙 stop → reshoot → getUserMedia 재요청 을 되풀이했고,
       카메라를 연 직후(openedAt 이 늘 0)에는 바로 돌아서 한 번 누를 때 getUserMedia 가 2~3개 동시에 걸렸다.
       → 중복 스트림 경합 · cam_no_stream · 화면 깜박임의 진원지.
     · 지금 카메라 스트림을 여는 곳은 rk-talk-cam-v803 startCamera() 한 곳뿐이고(요청 진행 중이면 다시 부르지 않음),
       실패하면 camFail() 안내가 그 자리에서 뜨고 [다시 열기]는 사용자가 직접 누른다(자동 복구 루프 없음).
     · 남긴 것: 상태 표시용 숫자 S.camRecover(=항상 0) · window.__rkV925.camTick(아무 일도 안 하는 빈 함수 — 옛 호출부 호환) ══════════════════════════════════════════════════════════ */
  function camTick() { /* v942 — 빈 함수(옛 복구 루프 삭제) */ }

  /* ══════════════════════════════════════════════════════════════════════════
     공통 이벤트 · 틱
     ══════════════════════════════════════════════════════════════════════════ */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk71Back')) {
      S.clicks.back71 = (S.clicks.back71 || 0) + 1;
      [40, 150, 420, 900].forEach(function (ms) { setTimeout(cleanHomeTalk, ms); });
    }
    if (t.closest('#rk104HistoryBtn')) {
      VSTATE.armed = true;
      S.clicks.hist104 = (S.clicks.hist104 || 0) + 1;
      setTimeout(repairVoiceReturn, 800);
    }
    if (t.closest('[data-rk917-cmode="cctv"]')) {
      try { window.__rk925CctvFromCam = 1; } catch (e0) {}
    }
    /* 홈택스 7번째 상태등 — 클릭하면 안내창(기존 rk916 openConnModal 은 미지원 타입이라 비켜) */
    if (t.closest('#rk916Conn .rk916-connrow[data-conn="hometax"]')) {
      try { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e1) {}
      openHt();
      return;
    }
  }, true);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) setTimeout(function () { cleanHomeTalk(); adminSessionCheck(); }, 150);   /* v942 — camTick 복구 루프 삭제 */
  });
  window.addEventListener('pageshow', function () { try { adminSessionCheck(); } catch (ePs) {} });
  /* v942f — 관리자 비밀번호 패널이 열려 있으면 Escape 는 패널부터 닫는다(LIFO · 내 정보 화면은 안 닫힘)
     window 캡처 단계 = 내 정보의 document 캡처 Escape 핸들러보다 먼저 실행 */
  window.addEventListener('keydown', function (e) {
    try {
      if (!e || e.key !== 'Escape') return;
      var p = id('rk925AdminPanel');
      if (!p || p.hidden) return;
      e.preventDefault(); if (e.stopPropagation) e.stopPropagation();
      p.hidden = true;
      var i = id('rk925AdminPw'); if (i) i.value = '';
      var m = id('rk925AdminMsg'); if (m) { m.textContent = ''; m.classList.remove('is-ok'); }
    } catch (e0) {}
  }, true);

  function tick() {
    S.ticks++;
    try { cleanHomeTalk(); } catch (e0) {}
    try { armHiddenAdminEntry(); } catch (e0b) {}
    try { adminSessionCheck(); } catch (e0a) {}
    try { if (id('rkHubHubBody')) { buildAdminBox(); paintAdminBox(); } } catch (e1) {}
    try { syncGonowAttr(); } catch (e2) {}
    try { syncFlowNotice(); } catch (e3) {}
    /* v942 — camTick() 복구 루프 호출 삭제 */
  }
  /* v938 — 숨은 관리자 진입로(손님 화면에는 노출 0): URL ?admin=1 · «내 정보» 제목 5연타 → 전체 메뉴 🔒 관리자 PIN 화면 */
  function openHiddenAdminLock() {
    try {
      if (isAdminNow()) return true;
      if (window.__talk && typeof window.__talk.openAllMenu === 'function') { window.__talk.openAllMenu('admin'); return true; }
    } catch (e0) {}
    return false;
  }
  function armHiddenAdminEntry() {
    try {
      var title = id('rk101PfTitle');
      if (title && !title.__rk938Tap) {
        title.__rk938Tap = 1;
        var tapN = 0, tapAt = 0;
        title.addEventListener('click', function () {
          var t = now(); if (t - tapAt > 1200) tapN = 0; tapAt = t; tapN++;
          if (tapN >= 5) { tapN = 0; S.clicks.adminTitleTap = (S.clicks.adminTitleTap || 0) + 1; openHiddenAdminLock(); }
        });
      }
      if (!S.adminUrlArmed) {
        S.adminUrlArmed = 1;
        if (/(?:^|[?&])admin=1(?:&|$)/.test(String(location.search || ''))) { S.clicks.adminUrl = 1; setTimeout(openHiddenAdminLock, 1000); }
      }
    } catch (e1) {}
  }
  function init() {
    tick();
    armHiddenAdminEntry();
    try { setInterval(tick, 300); } catch (e0) {}
    try { setInterval(armHiddenAdminEntry, 900); } catch (e1a) {}
    /* v942 — 카메라 복구 감시 setInterval(camTick,100) 삭제(자동 재요청 루프 없음) */
    setTimeout(tick, 600); setTimeout(tick, 1400); setTimeout(tick, 2600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rkV925 = {
    ver: VER,
    state: function () {
      var adm = isAdminNow(), ht = htConnected();
      var card = id('rk909AdminMenu');
      var fp = id('rk925FlowPass');
      var orb = id('rkOrb');
      return {
        ver: VER, ticks: S.ticks,
        admin: adm, hometax: ht, camRecover: S.camRecover, voiceReturns: S.voiceReturns,
        homeTalkCleaned: S.homeTalkCleaned, adminUnlocks: S.adminUnlocks, adminFails: S.adminFails, adminLocks: S.adminLocks,
        adminBox: !!id('rk925AdminBox'), adminBtn: (id('rk925AdminBtn') || {}).textContent || '',
        adminUntil: adminUntilMs(), adminTtlMs: ADMIN_TTL, adminAutoLocks: S.adminAutoLocks, adminLegacyInits: S.adminLegacyInits,
        adminSession: ASESS.last, adminKeyOn: lsGet(ADMIN_KEY) === '4984',
        adminPanelOpen: !!(id('rk925AdminPanel') && !id('rk925AdminPanel').hidden),
        adminMenu: card ? { vis: vis(card), open: card.classList.contains('is-open'), has918: !!id('rkV918AdminBtn') } : null,
        hometaxModal: !!(id('rk925HtModal') && !id('rk925HtModal').hidden),
        hometaxRow: (function () { var r = q('#rk916Conn .rk916-connrow[data-conn="hometax"]'); return r ? { vis: vis(r), txt: (r.innerText || '').replace(/\s+/g, ' ').trim(), state: r.getAttribute('data-state'), dot: (r.querySelector('.rk916-dot') || {}).className || '' } : null; })(),
        flowPass: fp ? { hidden: fp.hidden, vis: vis(fp), txt: (fp.innerText || '').replace(/\s+/g, ' ').trim() } : null,
        orbVis: orb ? vis(orb) : null,
        camShots: (function () { try { return window.__talkCam ? window.__talkCam.getShotCount() : -1; } catch (e) { return -1; } })(),
        lastCam: window.__rk925CamRecover || null,
        lastGal: window.__rk925GalShot || null,
        lastAdmin: window.__rk925Admin || null,
        lastVoice: VSTATE.last || null,
        clicks: S.clicks, errors: S.errors.slice(-5)
      };
    },
    hometaxModal: openHt, closeHtModal: closeHt,
    cleanHomeTalk: cleanHomeTalk, camTick: camTick,
    adminSessionCheck: adminSessionCheck
  };
})();
