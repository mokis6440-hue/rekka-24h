/*! rk-v941-ux.js — v941 최우선 4가지(291 · 292①②③) 동작 + 지도 핀
   · 291 (#260567) — 음성대화방(#rk104Root) «검은 화면» 수리
       ① 밤(night) 고정 테마여도 음성대화방은 항상 «밝은 하늘»(day) — data-theme 을 day 로 고정(관찰자)
       ② 음성대화방이 켜진 동안 옛 레이어·톡방 입력칸·떠다니는 버튼은 rk-v941-ux.css 가 숨김
       ③ 검은 오버레이가 남아 있으면(인라인 style 로 붙은 것) 즉시 정리
   · 292① (#260613) — 떠다니는 화면 크기 버튼(#rk940Zoom · #rk860ZoomCtl)은 만들지도 보이지도 않게 (rk940 수정 + 여기서 잔여 제거)
   · 292② (#260624) — 톡방 상단 중앙 레키: rk941_head 320×320 영상 + 경광등·헤드라이트·통통 모션
       영상 자동재생이 막혀도 첫 손가락 터치마다 다시 재생 시도 → 절대 «정지 사진»처럼 보이지 않게
   · 292③ (#260250) — 초간편 가입 → 내 정보(전화번호·이름) 즉시 반영 + 게스트 업종 키 → 계정 키 이관
   · 조사 «으로/로» 규칙: 받침 없음 → 로 · 받침 ㄹ → 로 · 그 외 받침 → 으로
   검증 API: window.__rk941 = { ver, state(), josa(w), head(), voice(), migrate(), bridge(st, member) } */
(function () {
  'use strict';
  if (window.__rk941 && window.__rk941.ver === '941') return;
  var V = '941';
  var H = document.documentElement;
  try { H.classList.add('rk941-on'); H.setAttribute('data-rk941', '1'); } catch (e0) {}

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function logErr(t, e) { try { S.errors.push(t + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 10) S.errors.shift(); } catch (e0) {} }

  var S = {
    ticks: 0, errors: [],
    voice: { dayForced: 0, cleanUps: 0, on: false },
    head: { sheen: 0, playTries: 0, gestureRetry: 0, vids: 0 },
    bridge: { runs: 0, last: null },
    zoomGone: 0
  };

  /* ══════════════════════════════════════════════════════════════════════════
     292③ — 한국어 조사 «으로 / 로»
     받침 없음 → 로 · 받침 ㄹ → 로 · 그 외 받침 → 으로
     (화물차로 · 개인으로 · 분식·음식점으로 · 견인업체로 · 서울로)
     ══════════════════════════════════════════════════════════════════════════ */
  function josaRo(word) {
    var s = String(word == null ? '' : word).replace(/<[^>]*>/g, '').replace(/[\s'"\u2018\u2019\u201c\u201d()\[\]{}<>·・.,!?~\-]/g, '');
    if (!s) return '로';
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) {
      var jong = (c - 0xAC00) % 28;
      if (jong === 0) return '로';        /* 받침 없음 */
      if (jong === 8) return '로';        /* 받침 ㄹ */
      return '으로';
    }
    if (c >= 0x3131 && c <= 0x318E) return (c === 0x3139) ? '로' : '으로';
    if (c >= 0x30 && c <= 0x39) return '으로';
    return '로';
  }

  /* ══════════════════════════════════════════════════════════════════════════
     291 — 음성대화방: 밝은 «낮» 화면 고정 + 옛 레이어 정리
     ══════════════════════════════════════════════════════════════════════════ */
  function forceVoiceDay() {
    var root = id('rk104Root'); if (!root) return false;
    if (root.getAttribute('data-theme') !== 'day') {
      try { root.setAttribute('data-theme', 'day'); S.voice.dayForced++; } catch (e0) {}
      return true;
    }
    return false;
  }
  function voiceOn() { try { return H.classList.contains('rk104-on'); } catch (e) { return false; } }
  function voiceCleanup() {
    if (!voiceOn()) return false;
    forceVoiceDay();
    /* 떠다니는 줌 위젯 잔여 제거 */
    var z = id('rk940Zoom'); if (z && z.parentNode) { try { z.parentNode.removeChild(z); S.zoomGone++; } catch (e0) {} }
    /* 검은 오버레이가 인라인으로 남아 있으면 지운다(방 안의 것만) */
    var root = id('rk104Root');
    if (root) {
      var st = root.style;
      if (st.backgroundColor && /rgb\(0, 0, 0\)|#000|black/i.test(st.backgroundColor)) { try { st.removeProperty('background-color'); S.voice.cleanUps++; } catch (e1) {} }
    }
    ['rk848Call', 'rk816lRoom', 'rk828Bg', 'rk827Talk', 'rk848FaceBig'].forEach(function (k) {
      var el = id(k); if (!el) return;
      try { if (el.style && el.style.display && el.style.display !== 'none') { el.style.setProperty('display', 'none', 'important'); S.voice.cleanUps++; } } catch (e2) {}
    });
    return true;
  }
  try {
    var rootW = id('rk104Root');
    if (rootW && window.MutationObserver) {
      new MutationObserver(function () { try { forceVoiceDay(); } catch (e0) {} })
        .observe(rootW, { attributes: true, attributeFilter: ['data-theme'] });
    }
  } catch (eObs) {}

  /* ══════════════════════════════════════════════════════════════════════════
     292② — 톡방 상단 중앙 레키: 영상이 «꼭» 움직이게 (재시도 + 손가락 터치 재시도 + 광택 sheen)
     ══════════════════════════════════════════════════════════════════════════ */
  function inChat() { try { return H.classList.contains('rk71-min'); } catch (e) { return false; } }
  function headBox() { return q('#chatPane .rk71-head .rk71-id'); }
  function headTryPlay(byGesture) {
    var box = headBox(); if (!box) return false;
    var v = box.querySelector('.rk940-hvid'); if (!v) return false;
    S.head.playTries++; if (byGesture) S.head.gestureRetry++;
    try {
      if (box.classList.contains('rk940-fb')) { box.classList.remove('rk940-fb'); box.classList.remove('rk941-still'); }
      v.muted = true; v.defaultMuted = true; try { v.setAttribute('muted', ''); } catch (eM) {}
      var p = v.play();
      if (p && p.then) p.then(function () {}, function () { try { box.classList.add('rk941-still'); } catch (eS) {} });
      return true;
    } catch (e) { return false; }
  }
  function headTick() {
    if (!inChat()) return;
    var box = headBox(); if (!box) return;
    var v = box.querySelector('.rk940-hvid');
    if (v) {
      S.head.vids = 1;
      if (!box.querySelector('.rk941-sheen')) {
        var sh = document.createElement('i'); sh.className = 'rk941-sheen'; sh.setAttribute('aria-hidden', 'true');
        box.appendChild(sh); S.head.sheen++;
      }
      /* 재생 중이 아니면(자동재생 대기·실패·일시정지) 다시 시도 */
      if (!box.classList.contains('rk940-von')) {
        if (!S.head._t || now() - S.head._t > 900) { S.head._t = now(); headTryPlay(false); }
      }
    }
  }
  /* 첫 손가락 터치마다 재생 재시도 (Android Chrome 자동재생 지연 대비) */
  try {
    ['pointerdown', 'touchstart', 'click'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        try { if (inChat()) headTryPlay(true); } catch (e0) {}
      }, { capture: true, passive: true });
    });
  } catch (eG) {}

  /* ══════════════════════════════════════════════════════════════════════════
     292③ — 초간편 가입 → 내 정보·신분증 즉시 반영 브리지
       ① 전화번호(+이름 있으면) → rk101_profile_v1 (rk101.profilePatch · 없으면 localStorage 직접)
       ② rk931_ind_v1_guest → rk931_ind_v1_p<숫자> 로 이관 (이후 프로필 저장해도 «업종 미정» 으로 안 풀림)
       ③ 신분증 카드(rk931IdPhone · rk931IdName) 즉시 갱신
     ══════════════════════════════════════════════════════════════════════════ */
  function fmtPhoneLocal(v) {
    var d = digits(v).slice(0, 11);
    if (!d) return '';
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function readPF() {
    try { return JSON.parse(localStorage.getItem('rk101_profile_v1') || 'null') || {}; } catch (e) { return {}; }
  }
  function migrateIndustry(phone) {
    var d = digits(phone); if (d.length < 8) return false;
    var tgt = 'rk931_ind_v1_p' + d, src = 'rk931_ind_v1_guest';
    try {
      var g = localStorage.getItem(src);
      if (g) {
        if (!localStorage.getItem(tgt)) localStorage.setItem(tgt, g);
        localStorage.removeItem(src);
        return true;
      }
    } catch (e) {}
    return false;
  }
  function idcardSync(phone, name) {
    try {
      var pe = id('rk931IdPhone'); if (pe && phone) pe.textContent = phone;
      var ne = id('rk931IdName'); if (ne && name) ne.textContent = name;
      if (window.__rk931 && window.__rk931.syncAcct) window.__rk931.syncAcct();
      if (window.__rk931 && window.__rk931.refresh) window.__rk931.refresh();
    } catch (e) {}
  }
  function bridge(st, member) {
    try {
      st = st || {}; member = member || {};
      var rawPhone = st.phone || member.phone || '';
      var d = digits(rawPhone);
      if (d.length < 8) return false;
      var phone = fmtPhoneLocal(d);
      var name = clean(st.name || member.name || '');
      /* ① 내 정보 반영 */
      var patched = null;
      try { if (window.__rk101 && window.__rk101.profilePatch) patched = window.__rk101.profilePatch({ phone: phone, name: name || undefined }); } catch (e0) {}
      if (!patched) {
        try {
          var p = readPF(); p.phone = phone; if (name && !p.name) p.name = name; p.updatedAt = now();
          localStorage.setItem('rk101_profile_v1', JSON.stringify(p));
        } catch (e1) {}
      }
      /* ② 업종 키 이관 */
      var mig = migrateIndustry(d);
      /* ③ 신분증 즉시 갱신 */
      idcardSync(phone, name);
      S.bridge.runs++;
      S.bridge.last = { phone: phone, name: name, migrated: mig, at: now() };
      return true;
    } catch (e) { logErr('bridge', e); return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     주기 tick
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { voiceCleanup(); } catch (e1) { logErr('vr', e1); }
    try { headTick(); } catch (e2) { logErr('head', e2); }
    /* 남아 있으면 지워 버릴 줌 버튼 */
    try {
      var z = id('rk940Zoom'); if (z && z.parentNode) { z.parentNode.removeChild(z); S.zoomGone++; }
      var z2 = id('rk860ZoomCtl'); if (z2 && (inChat() || voiceOn()) && !z2.hidden) { z2.hidden = true; S.zoomGone++; }
    } catch (e3) {}
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick(); } catch (eI) {}
  try { setInterval(tick, 260); } catch (eT) {}

  function headState() {
    var box = headBox(); var v = box ? box.querySelector('.rk940-hvid') : null;
    return {
      inChat: inChat(), hasBox: !!box, hasVideo: !!v, von: !!(box && box.classList.contains('rk940-von')), fb: !!(box && box.classList.contains('rk940-fb')),
      src: v ? String(v.currentSrc || v.src || '') : '', paused: v ? !!v.paused : null, currentTime: v ? Number(v.currentTime || 0) : null,
      readyState: v ? v.readyState : null, videoWidth: v ? v.videoWidth : 0, videoHeight: v ? v.videoHeight : 0,
      sheen: !!(box && box.querySelector('.rk941-sheen')), tries: S.head.playTries, gestureRetry: S.head.gestureRetry,
      beacon: !!(box && box.querySelector('.rk940-beacon')), beam: !!(box && box.querySelector('.rk940-beam'))
    };
  }

  window.__rk941 = {
    ver: V, josa: josaRo, bridge: bridge, migrate: migrateIndustry, headTryPlay: headTryPlay,
    state: function () {
      return {
        ver: V, ticks: S.ticks, errors: S.errors.slice(-6), josa: { '화물차': josaRo('화물차'), '개인': josaRo('개인'), '분식·음식점': josaRo('분식·음식점'), '견인업체': josaRo('견인업체'), '서울': josaRo('서울') },
        voice: { on: voiceOn(), rootTheme: (id('rk104Root') || { getAttribute: function () { return ''; } }).getAttribute('data-theme') || '', dayForced: S.voice.dayForced, cleanUps: S.voice.cleanUps },
        head: headState(),
        bridge: { runs: S.bridge.runs, last: S.bridge.last },
        zoomGone: S.zoomGone,
        zoomVisible: (function () { try { return qa('#rk940Zoom, #rk860ZoomCtl').filter(function (e) { var r = e.getBoundingClientRect(); var cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; }).length; } catch (e) { return 0; } })()
      };
    },
    tick: tick
  };
  try { window.__rk941Ready = now(); } catch (eR) {}
  /* 초간편 가입(rk-admin-44) 성공 훅 — rk-admin-44.js submit() 이 부른다 */
  window.__rk941SignupBridge = bridge;
})();
