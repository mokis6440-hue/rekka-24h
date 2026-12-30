/* ══════════════════════════════════════════════════════════════════════════════
   rk-v843.js — v843 로컬 미리보기(커밋·푸시·실서버 배포 금지 · worker.js 무수정)
     ① 홈 «글로 적어도 됩니다» 터치/포커스 즉시 «레키와 대화» 톡방 전환(키보드·포커스 유지)
        · 커서 색#0b57d0 · 키보드 열림 홈 여백 안전 확인
     ② 음성방 christmas 보케 제거는 rk-v831.js 재생목록에서 처리(CSS/JS 무관)
     ③ 음성방 상단 한파 경고 keep-all(CSS) · 내용 없는 자막 박스(#rk816sSub) 자동 숨김
     ⑤ 가입하기 카드 로고 각인 이미지는 rk-v843.css + assets/widgets/01_signup_v843.webp
     ⑥ 외국인 대화 — 🎤·🔊📱·🧹·🔗 이모지 → 최신 통일 라인 SVG · Tiếng Việt 스크롤 보정
     ⑦ 이퀄라이저 다색(CSS)
     ⑧ 구형 아이콘/이모지 정밀 교체 — 독 «만능 카메라» · 1599-4984 수화기 · ▦ 전체 ·
        실시간 접수함 📥 · 사용설명서 📷🎤📍 · 도로 CCTV 캡처 📷 → 라인 SVG
     + 듣는 중(rec) 입력칸 placeholder «듣는 중…» (중복 ■ #sendBtn 숨김은 CSS)
   검증용: window.__rk843.state() · iconCounts · tr()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk843) return;

  var VERSION = '843';
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function htmlEl() { return document.documentElement; }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var S = {
    homeSwitch: 0, homeSwitchLast: null,
    recPh: 0, recPrevPh: null, recTicks: 0,
    subHides: 0, subShown: 0,
    icons: { cam: 0, phone: 0, grid: 0, allTitle: 0, inbox: 0, inboxTitle: 0, manual: 0, cctv: 0, tel: 0, tr: 0, trTitle: 0, roomStat: 0 },
    trPatched: false, lastAt: 0
  };
  function log(k, v) { try { window['__rk843' + k] = v; } catch (e) {} }

  /* ══ 라인 SVG 아이콘 (24 viewBox · stroke 2 · round) ══════════════════════ */
  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2)
      + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    grid: svg('<rect x="3.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="3.4" width="7.2" height="7.2" rx="2"/><rect x="3.4" y="13.4" width="7.2" height="7.2" rx="2"/><rect x="13.4" y="13.4" width="7.2" height="7.2" rx="2"/>', 2),
    phone: svg('<path d="M21 16.3v2.6a2 2 0 0 1-2.2 2 19.6 19.6 0 0 1-8.5-3.1 19.2 19.2 0 0 1-5.9-5.9A19.6 19.6 0 0 1 1.3 3.3 2 2 0 0 1 3.3 1.1h2.6a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7 8.8a16 16 0 0 0 6 6l1.1-1.1a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 2 2z"/>', 2),
    inbox: svg('<path d="M3.8 13.4V19a1.5 1.5 0 0 0 1.5 1.5h13.4A1.5 1.5 0 0 0 20.2 19v-5.6"/><path d="M3.8 13.4l2.7-8.2a1.5 1.5 0 0 1 1.4-1h8.2a1.5 1.5 0 0 1 1.4 1l2.7 8.2"/><path d="M3.8 13.4h4.5l1.2 2.1h5l1.2-2.1h4.5"/>', 2),
    camera: svg('<path d="M3.6 8.9c0-.8.6-1.4 1.4-1.4h2.2l1.5-2.2h6.6l1.5 2.2H19c.8 0 1.4.6 1.4 1.4v9c0 .8-.6 1.4-1.4 1.4H5c-.8 0-1.4-.6-1.4-1.4z"/><circle cx="12" cy="13.5" r="3.2"/><circle cx="17.2" cy="11" r=".8" fill="currentColor" stroke="none"/>', 2),
    mic: svg('<rect x="9" y="2.8" width="6" height="11" rx="3"/><path d="M5.5 11.4a6.5 6.5 0 0 0 13 0M12 17.9v3.3M8.6 21.2h6.8"/>', 2.1),
    pin: svg('<path d="M12 21.2s6.6-5.7 6.6-10.9a6.6 6.6 0 1 0-13.2 0C5.4 15.5 12 21.2 12 21.2z"/><circle cx="12" cy="10.3" r="2.4"/>', 2),
    speaker: svg('<path d="M4 9.6h3.4L12 5.4v13.2l-4.6-4.2H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6"/><path d="M18 6.6a7.6 7.6 0 0 1 0 10.8"/>', 2),
    device: svg('<rect x="6.4" y="2.4" width="11.2" height="19.2" rx="2.6"/><path d="M10.4 18.6h3.2"/>', 2),
    broom: svg('<path d="M4.2 7h15.6"/><path d="M9.4 7V4.7h5.2V7"/><path d="M6.6 7l.9 12.4h9l.9-12.4"/><path d="M10 11.2v4.8M14 11.2v4.8"/>', 2),
    link: svg('<path d="M10.2 13.8a4.2 4.2 0 0 0 5.9 0l2.6-2.6a4.2 4.2 0 0 0-5.9-5.9l-1.3 1.3"/><path d="M13.8 10.2a4.2 4.2 0 0 0-5.9 0l-2.6 2.6a4.2 4.2 0 0 0 5.9 5.9l1.3-1.3"/>', 2),
    capture: svg('<path d="M4 8.2h2.6l1.5-2.2h7.8l1.5 2.2H20a1.5 1.5 0 0 1 1.5 1.5v8.2A1.5 1.5 0 0 1 20 19.4H4a1.5 1.5 0 0 1-1.5-1.5v-8.2A1.5 1.5 0 0 1 4 8.2z"/><circle cx="12" cy="13.6" r="3.2"/>', 2)
  };
  function icSpan(inner, cls) {
    return '<span class="rk843-ic ' + (cls || '') + '" aria-hidden="true">' + inner + '</span>';
  }

  /* ══ ① 홈 입력 → «레키와 대화» 톡방 즉시 전환 ════════════════════════════ */
  function onHomeFull() {
    var h = htmlEl();
    return h.getAttribute('data-rko') === 'home' && h.classList.contains('rko-home-full');
  }
  function homeToTalk(why) {
    if (!onHomeFull()) return false;
    var o = window.__rk816o;
    if (!o || typeof o.openChat !== 'function') return false;
    try { o.openChat(); } catch (e0) {}
    try { if (typeof o.sync === 'function') o.sync(); } catch (e1) {}
    htmlEl().classList.add('rko-hometalk');
    S.homeSwitch++; S.homeSwitchLast = { why: why || '', at: now() };
    log('HomeSwitch', S.homeSwitchLast);
    try {
      var ti = id('textInput');
      /* v889(109번 #217891·#217905) — 레키톡 버튼(#rk860vRekki)으로 들어올 때는 자동 focus() 금지:
         안드로이드 자판이 톡방 렌더 전에 먼저 올라와 흰 화면이 되던 원인. 톡방이 먼저 깔끔히 뜨고,
         사용자가 «메시지 입력»을 직접 탭할 때만 자판이 열린다. (입력칸을 직접 만진 경우만 focus 유지) */
      if (why !== 'rekki' && ti && document.activeElement !== ti) {
        requestAnimationFrame(function () { try { if (document.activeElement !== ti) ti.focus(); } catch (e2) {} });
      }
    } catch (e3) {}
    return true;
  }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#textInput')) homeToTalk('pointerdown');
  }, true);
  document.addEventListener('touchstart', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#textInput')) homeToTalk('touchstart');
  }, { capture: true, passive: true });
  document.addEventListener('focusin', function (e) {
    if (e.target && e.target.id === 'textInput') homeToTalk('focusin');
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#textInput') && onHomeFull()) homeToTalk('click');
  }, true);

  /* ══ ③ 음성방 빈 자막 회색 바 자동 숨김 ══════════════════════════════════ */
  function syncVoiceSub() {
    var sub = id('rk816sSub');
    if (!sub) return;
    var U = id('rk816sSubU'), A = id('rk816sSubA'), ut = id('rk816sSubUTx'), at = id('rk816sSubATx');
    var hasU = !!(U && ut && !U.hidden && String(ut.textContent || '').trim());
    var hasA = !!(A && at && !A.hidden && String(at.textContent || '').trim());
    var has = hasU || hasA;
    if (!has) {
      if (!sub.hidden) { sub.hidden = true; S.subHides++; }
      sub.setAttribute('data-rk843-empty', '1');
    } else {
      sub.removeAttribute('data-rk843-empty');
      S.subShown++;
    }
  }

  /* ══ + 듣는 중(rec) 입력칸 placeholder «듣는 중…» ═════════════════════════ */
  var LISTEN_RE = /^말씀하시거나/;
  function syncRecPh() {
    var ti = id('textInput'); if (!ti) return;
    var pane = id('chatPane');
    var rec = !!(pane && pane.classList.contains('is-rec'));
    var t = T();
    if (t && t.state && t.state.rec) rec = true;
    var ph = String(ti.placeholder || '');
    if (rec) {
      S.recTicks++;
      if (document.activeElement !== ti && ph && ph.indexOf('듣는 중') < 0 && LISTEN_RE.test(ph)) {
        if (S.recPrevPh == null) S.recPrevPh = ph;
        ti.placeholder = '듣는 중…';
        S.recPh++;
        log('RecPh', { at: now(), n: S.recPh });
      }
    } else if (S.recPrevPh != null) {
      if (ph.indexOf('듣는 중') >= 0) ti.placeholder = S.recPrevPh;
      S.recPrevPh = null;
    }
    htmlEl().classList.toggle('rk843-rec', rec);
  }

  /* ══ ⑧ 구형 아이콘 교체 헬퍼 ══════════════════════════════════════════════ */
  /* 첫 텍스트 노드의 이모지(문자/공백)를 span.rk843-ic 로 바꾼다 */
  function swapEmoji(el, emoji, innerSvg, key) {
    if (!el) return false;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = w.nextNode())) {
      var v = String(n.nodeValue || '');
      var i = v.indexOf(emoji);
      if (i < 0) continue;
      var span = document.createElement('span');
      span.className = 'rk843-ic';
      span.setAttribute('aria-hidden', 'true');
      span.innerHTML = innerSvg;
      var before = v.slice(0, i).replace(/\uFE0F/g, '');
      var after = v.slice(i + emoji.length).replace(/^[\s\uFE0F]+/, '');
      var parent = n.parentNode;
      if (before) parent.insertBefore(document.createTextNode(before), n);
      parent.insertBefore(span, n);
      if (after) parent.insertBefore(document.createTextNode(after), n);
      parent.removeChild(n);
      if (key && S.icons[key] != null) S.icons[key]++;
      return true;
    }
    return false;
  }

  /* 독 «만능 카메라» 아이콘 — 최신 통일 라인(그라데이션 stroke · rk841CamGrad 유지) */
  function patchCamIcon() {
    var ico = id('icoCam');
    if (!ico || ico.getAttribute('data-rk843-cam') === '1') return false;
    if (ico.getAttribute('data-rk841') !== '1') return false;   /* rk841 이 먼저 교체한 뒤에 */
    ico.setAttribute('data-rk843-cam', '1');
    ico.setAttribute('viewBox', '0 0 24 24');
    ico.setAttribute('fill', 'none');
    ico.innerHTML = '<defs><linearGradient id="rk841CamGrad" gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">'
      + '<stop offset="0" stop-color="#0ea5e9"/><stop offset=".55" stop-color="#38bdf8"/><stop offset="1" stop-color="#14b8a6"/>'
      + '</linearGradient></defs>'
      + '<path d="M4.2 8.9c0-.8.6-1.4 1.4-1.4h1.9l1.4-2.1h6.2l1.4 2.1h1.9c.8 0 1.4.6 1.4 1.4v8.8c0 .8-.6 1.4-1.4 1.4H5.6c-.8 0-1.4-.6-1.4-1.4z" stroke="url(#rk841CamGrad)" stroke-width="1.8"/>'
      + '<circle class="tr-cam-lens" cx="12" cy="13.4" r="3.05" stroke="url(#rk841CamGrad)" stroke-width="1.8"/>'
      + '<path d="M16.1 5.9l.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55z" fill="#f59e0b" stroke="none"/>'
      + '<circle cx="17.4" cy="10.6" r=".85" fill="#f59e0b" stroke="none"/>';
    S.icons.cam++;
    return true;
  }

  /* 1599-4984 수화기 — 홈 캡슐(#rk816sCall) 라인 아이콘 갱신 */
  function patchCallIcon() {
    var ic = q('#rk816sCall .rk816s-call-ic');
    if (!ic) return false;
    var s = ic.querySelector('svg');
    if (!s) return false;
    if (s.getAttribute('data-rk843-phone') === '1') return false;
    s.setAttribute('data-rk843-phone', '1');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor');
    s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round');
    s.setAttribute('stroke-linejoin', 'round');
    s.innerHTML = '<path d="M21 16.3v2.6a2 2 0 0 1-2.2 2 19.6 19.6 0 0 1-8.5-3.1 19.2 19.2 0 0 1-5.9-5.9A19.6 19.6 0 0 1 1.3 3.3 2 2 0 0 1 3.3 1.1h2.6a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L7 8.8a16 16 0 0 0 6 6l1.1-1.1a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 2 2z"/>';
    S.icons.phone++;
    return true;
  }

  /* ▦ 전체 — 홈 칩 + 전체 메뉴 제목 */
  function patchGrid() {
    var b = id('rk823AllBtn');
    if (b) {
      var ic = b.querySelector('.ic');
      if (ic && ic.getAttribute('data-rk843') !== '1') {
        ic.setAttribute('data-rk843', '1');
        ic.innerHTML = IC.grid;
        ic.classList.add('rk843-ic');
        S.icons.grid++;
      }
    }
    var ttl = q('#rk823All .rk823-all-ttl b');
    if (ttl) {
      var tx = String(ttl.textContent || '');
      if (tx.indexOf('▦') >= 0) {
        ttl.innerHTML = icSpan(IC.grid) + ' ' + esc(tx.replace(/▦\s*/g, '').trim());
        S.icons.allTitle++;
      }
    }
  }

  /* 실시간 접수함 📥 */
  function patchInbox() {
    var b = id('rk816fInboxBtn');
    if (b && b.getAttribute('data-rk843') !== '1') {
      if (swapEmoji(b, '📥', IC.inbox, 'inbox')) b.setAttribute('data-rk843', '1');
    }
    var hd = q('#rk816fInbox .rk-ib-hd b');
    if (hd && hd.getAttribute('data-rk843') !== '1') {
      if (swapEmoji(hd, '📥', IC.inbox, 'inboxTitle')) hd.setAttribute('data-rk843', '1');
    }
  }

  /* 사용설명서 필수 권한 📷 🎤 📍 */
  function patchManual() {
    var chips = qa('#rk816mManual .m-perm-chips .m-pchip i');
    if (!chips.length) return;
    var map = { '📷': IC.camera, '🎤': IC.mic, '📍': IC.pin };
    for (var i = 0; i < chips.length; i++) {
      var el = chips[i];
      if (el.getAttribute('data-rk843') === '1') continue;
      var tx = String(el.textContent || '').trim();
      var key = null;
      if (tx.indexOf('📷') >= 0) key = '📷'; else if (tx.indexOf('🎤') >= 0) key = '🎤'; else if (tx.indexOf('📍') >= 0) key = '📍';
      if (!key) continue;
      el.innerHTML = icSpan(map[key]);
      el.classList.add('rk843-ic');
      el.setAttribute('data-rk843', '1');
      S.icons.manual++;
    }
  }

  /* 도로 CCTV «📷 캡처» · 1599-4984 전화 버튼 📞 */
  function patchCctvAndTel() {
    var shot = id('rk814-shot');
    if (shot && shot.getAttribute('data-rk843') !== '1') {
      if (swapEmoji(shot, '📷', IC.capture, 'cctv')) shot.setAttribute('data-rk843', '1');
    }
    var tels = qa('.tr-tel-ico');
    for (var i = 0; i < tels.length; i++) {
      if (tels[i].getAttribute('data-rk843') === '1') continue;
      if (swapEmoji(tels[i], '📞', IC.phone, 'tel')) tels[i].setAttribute('data-rk843', '1');
    }
    var gn = id('gnTel');
    if (gn && gn.getAttribute('data-rk843') !== '1') {
      if (swapEmoji(gn, '📞', IC.phone, 'tel')) gn.setAttribute('data-rk843', '1');
    }
  }

  /* 외국인 대화 — 🎤·🔊·📱·🧹·🔗 → 라인 SVG + Tiếng Việt 스크롤 보정 */
  function patchTr() {
    var root = id('rkTr816p');
    if (!root) return false;
    var jobs = [
      ['rktThemMic', '🎤', IC.mic], ['rktMeMic', '🎤', IC.mic], ['rktRoomMic', '🎤', IC.mic],
      ['rktThemSay', '🔊', IC.speaker], ['rktMeSay', '🔊', IC.speaker], ['rktRoomSay', '🔊', IC.speaker],
      ['rktShare', '📱', IC.device], ['rktClear', '🧹', IC.broom], ['rktQrCopy', '🔗', IC.link]
    ];
    var did = 0;
    for (var i = 0; i < jobs.length; i++) {
      var el = id(jobs[i][0]);
      if (!el || el.getAttribute('data-rk843') === '1') continue;
      if (swapEmoji(el, jobs[i][1], jobs[i][2], 'tr')) { el.setAttribute('data-rk843', '1'); did++; }
    }
    var qh = q('#rktQr .rkt-qr-hd b');
    if (qh && qh.getAttribute('data-rk843') !== '1') {
      if (swapEmoji(qh, '📱', IC.device, 'trTitle')) qh.setAttribute('data-rk843', '1');
    }
    patchTrRoomStat();
    if (did > 0) setTimeout(scrollActiveLang, 80);
    S.trPatched = true;
    return did > 0;
  }
  function patchTrRoomStat() {
    var st = id('rktRoomStat');
    if (!st) return;
    var tx = String(st.textContent || '');
    if (tx.indexOf('📱') >= 0) {
      st.textContent = tx.replace(/📱\s*/g, '').trim();
      S.icons.roomStat++;
    }
  }
  /* 언어 칩 줄 — 선택 언어(특히 맨 앞 4번째 «Tiếng Việt»)가 오른쪽에서 잘리지 않게 스크롤 맞춤 */
  function scrollActiveLang() {
    try {
      var row = id('rktLangs'); if (!row) return;
      var on = row.querySelector('.rkt-lang.on') || row.querySelector('.rkt-lang[aria-selected="true"]');
      if (!on) return;
      var rr = row.getBoundingClientRect(), br = on.getBoundingClientRect();
      if (br.right > rr.right - 14) row.scrollLeft += (br.right - rr.right) + 18;
      else if (br.left < rr.left + 8) row.scrollLeft -= (rr.left - br.left) + 12;
    } catch (e0) {}
  }
  /* 언어 칩 클릭 → 선택 상태 저장 후 스크롤 보정 */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('#rktLangs .rkt-lang')) setTimeout(scrollActiveLang, 60);
  }, true);

  /* 통합 아이콘 패치 (멱등) */
  function syncIcons() {
    try { patchCamIcon(); } catch (e0) {}
    try { patchCallIcon(); } catch (e1) {}
    try { patchGrid(); } catch (e2) {}
    try { patchInbox(); } catch (e3) {}
    try { patchManual(); } catch (e4) {}
    try { patchCctvAndTel(); } catch (e5) {}
    try { patchTr(); } catch (e6) {}
  }

  /* ══ 주기 동기화 (rec placeholder · 빈 자막 · 언어 스크롤 · 아이콘) ══════════ */
  var mo = null, moT = 0;
  function tick() {
    S.lastAt = now();
    try { syncVoiceSub(); } catch (e0) {}
    try { syncRecPh(); } catch (e1) {}
    try {
      var tr = id('rkTr816p');
      if (tr && !tr.hidden) scrollActiveLang();
    } catch (e2) {}
  }
  function scheduleSync() {
    if (moT) return;
    moT = setTimeout(function () { moT = 0; tick(); syncIcons(); }, 80);
  }
  function init() {
    tick(); syncIcons();
    setInterval(tick, 180);
    try {
      mo = new MutationObserver(function () { scheduleSync(); });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'placeholder'] });
    } catch (e0) {}
    window.addEventListener('focusin', scheduleSync, true);
    document.addEventListener('visibilitychange', scheduleSync, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══ 검증 API ══════════════════════════════════════════════════════════════ */
  window.__rk843 = {
    version: VERSION,
    state: function () {
      var ti = id('textInput'), pane = id('chatPane'), sub = id('rk816sSub');
      var tr = id('rkTr816p');
      var cs = function (e) { try { return e ? getComputedStyle(e) : null; } catch (x) { return null; } };
      var hasSvg = function (el) { return !!(el && el.querySelector('.rk843-ic svg, svg')); };
      return {
        version: VERSION, homeSwitch: S.homeSwitch, homeSwitchLast: S.homeSwitchLast,
        recPh: S.recPh, recPhNow: ti ? ti.placeholder : '', recVisible: htmlEl().classList.contains('rk843-rec'),
        subHidden: sub ? !!sub.hidden : null, subEmptyAttr: sub ? sub.getAttribute('data-rk843-empty') : null,
        subDisp: sub ? (cs(sub).display) : null,
        icons: JSON.parse(JSON.stringify(S.icons)),
        camGrad: !!(id('icoCam') && String(id('icoCam').innerHTML).indexOf('rk841CamGrad') >= 0),
        camNew: !!(id('icoCam') && id('icoCam').getAttribute('data-rk843-cam') === '1'),
        callPhone: !!(q('#rk816sCall .rk816s-call-ic svg') && q('#rk816sCall .rk816s-call-ic svg').getAttribute('data-rk843-phone') === '1'),
        gridBtn: hasSvg(q('#rk823AllBtn .ic')), gridTitle: hasSvg(q('#rk823All .rk823-all-ttl b')),
        inboxBtn: hasSvg(id('rk816fInboxBtn')), inboxTitle: hasSvg(q('#rk816fInbox .rk-ib-hd b')),
        manualChips: qa('#rk816mManual .m-pchip i').map(function (i) { return { emoji: /[📷🎤📍]/.test(i.textContent || ''), svg: !!i.querySelector('svg') }; }),
        cctvShot: hasSvg(id('rk814-shot')),
        trOpen: !!(tr && !tr.hidden), trPatched: S.trPatched,
        trBtns: ['rktThemMic', 'rktThemSay', 'rktMeMic', 'rktMeSay', 'rktShare', 'rktClear'].map(function (k) { return { k: k, svg: hasSvg(id(k)), emoji: /[🎤🔊📱🧹]/.test((id(k) || {}).textContent || '') }; }),
        trLangRightGap: (function () {
          var row = id('rktLangs'), on = row ? row.querySelector('.rkt-lang.on') : null;
          if (!row || !on) return null;
          var rr = row.getBoundingClientRect(), br = on.getBoundingClientRect();
          return { gap: Math.round(rr.right - br.right), scrollLeft: Math.round(row.scrollLeft), sw: row.scrollWidth, cw: row.clientWidth };
        })()
      };
    },
    homeToTalk: homeToTalk,
    sync: function () { tick(); syncIcons(); return true; }
  };
  log('Ready', { at: now() });
})();
