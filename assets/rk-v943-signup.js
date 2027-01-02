/*! rk-v943-signup.js — v943 (305번) «가입하기» 위젯·화면 리뉴얼 (로컬 전용 · 푸시·배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   ① 홈 캐러셀 «가입하기(car)» 카드 복원 — v910 이 홈에서 내렸던 카드를 맨 앞(1번)에 다시 살린다.
        앞면 = 파란 신분증 + 파란 레키 로고(오전 로고 카드 assets/rekki-logo-2027-blue.webp)
   ② «가입하기» 화면 #rk943Join — 시안 그대로:
        «내 정보 · 비회원» 헤더 + 파란 신분증 카드(로고·아바타·이름·업종·연락처·100%)
        + 가운데 흰 박스 = «권한 허용»(마이크·위치·유튜브·세금계산서·홈택스·네이버·구글·연락처 + 선택사항 «연락처 내보내기»)
            · 친절 안내: «웹의 원활한 이용을 위하여 권한허용이 필요합니다. 이용하실 사항에만 체크»
              + «위치·음성·카메라는 긴급요청 시 필요하며, 그 외 사항은 편리성을 위한 구성입니다.»
            · 누르면 바로 켜짐 · 허용된 항목은 책 쌓듯 «허용됨 N» 스택(안 누른 것만 바닥에 노출)
        + 맨 아래 «✦ 예: 승용차 차주» + 마이크 + «한 줄로 적거나 말하면 업종을 찾아 메뉴를 맞춰요»
            · 글·말 → 자동 분류 · 실시간 예상 경로 → [맞아요] 원터치 가입 완료 · [고치기] 8가지 직접 선택
            · 확정 시 rk931 업종 저장 + 내 정보 신분증(rk101_profile_v1)에도 v941 3곳 브리지로 유지
   ③ 카드 아이콘(아바타) 탭 → «카드 아이콘 고르기» 시트(레키 35 · 사람 50) → 누르면 즉시 교체·저장(localStorage)
   ④ 진입: 홈 «가입하기» 카드 · 내 정보 [가입 · 내 차량·사업자 등록] · 음성 «가입하기» 모두 이 화면 하나로 통일
   검증 API: window.__rk943 = { ver, state(), open(), close(), refresh(), avatars(), pickAvatar(id) }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk943 && window.__rk943.ver === '943') return;
  var V = '943';
  var H = document.documentElement;
  var LOGO = 'assets/rekki-logo-2027-blue.webp?v=943';
  var LS_PERM = 'rk933_perm_v2';
  var LS_SU = 'rk943_signup_v1';
  var CAR_KEY = 'car';

  /* ── 컬러 인라인 SVG (이모지 0) ─────────────────────────────────────────── */
  var SVG = {
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="4.1" fill="#ffffff"/><path d="M4.2 20.4c0-4 3.5-6.6 7.8-6.6s7.8 2.6 7.8 6.6z" fill="#ffffff"/></svg>',
    mark: '<svg viewBox="0 0 40 34" aria-hidden="true"><rect x="0.5" y="0.5" width="39" height="33" rx="10" fill="#f59e0b"/><rect x="8" y="9.4" width="24" height="3.6" rx="1.8" fill="#fff"/><rect x="8" y="15.5" width="18.5" height="3.6" rx="1.8" fill="#fff"/><rect x="8" y="21.6" width="11.5" height="3.6" rx="1.8" fill="#fff"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 2.6l1.9 5.6 5.7 1.9-5.7 1.9L11 17.6l-1.9-5.6L3.4 10.1l5.7-1.9z" fill="#2563eb"/><path d="M18.2 14.2l.9 2.7 2.7.9-2.7.9-.9 2.7-.9-2.7-2.7-.9 2.7-.9z" fill="#38bdf8"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.6" width="6" height="11.4" rx="3" fill="currentColor"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3.2M8.4 21.2h7.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 9.6a7.6 7.6 0 0 1 12.6-3l1.8 1.8M19.4 14.4a7.6 7.6 0 0 1-12.6 3l-1.8-1.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19.4 4.2v4.4h-4.4M4.6 19.8v-4.4h4.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.8l4.2 4.2L19 7.4" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function batSvg(pct) {
    pct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    var inner = Math.round((18.4 - 2.8) * pct / 100 * 10) / 10;
    return '<svg viewBox="0 0 24 14" aria-hidden="true" focusable="false">' +
      '<rect class="rk943-bat-body" x="1.2" y="1.6" width="19.4" height="10.8" rx="3.4"/>' +
      '<rect class="rk943-bat-cap" x="21.4" y="5" width="2.2" height="4" rx="1.1"/>' +
      (pct > 0 ? '<rect class="rk943-bat-fill" x="2.6" y="3" width="' + inner + '" height="8" rx="2.3"/>' : '') +
      '</svg>';
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function trim(v) { return clean(v); }
  function digits(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function logErr(t, e) { try { S.errs.push(String(t) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errs.length > 8) S.errs.shift(); } catch (e0) {} }
  function toast(msg) {
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(msg); return; } } catch (e0) {}
    try { if (window.__talk && typeof window.__talk.toast === 'function') { window.__talk.toast(msg); return; } } catch (e1) {}
  }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e0) {} }
  /* 한국어 조사 «으로 / 로» — 받침 없음·ㄹ → 로, 그 외 → 으로 */
  function josaRo(w) {
    var s = String(w == null ? '' : w).replace(/<[^>]*>/g, '').replace(/[\s'"\u2018\u2019\u201c\u201d()\[\]{}<>·・.,!?~\-]/g, '');
    if (!s) return '로';
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) { var j = (c - 0xAC00) % 28; return (j === 0 || j === 8) ? '로' : '으로'; }
    if (c >= 0x3131 && c <= 0x318E) return (c === 0x3139) ? '로' : '으로';
    if (c >= 0x30 && c <= 0x39) return '으로';
    return '로';
  }

  /* ── «권한 허용» — rk931 권한 정의와 같은 8개(마이크·위치·유튜브·세금계산서·홈택스·네이버·구글·연락처)
        + v943 사장님 확정(#263546·#263554) «연락처 내보내기» 는 «선택사항» ── */
  var PERMS = [
    { k: 'mic', n: 1, lb: '마이크', guide: '말로 접수·견적·길 안내를 바로 쓸 수 있어요.' },
    { k: 'geo', n: 2, lb: '위치', guide: '가까운 출동·CCTV·길 안내를 바로 찾아요.' },
    { k: 'youtube', n: 3, lb: '유튜브', guide: '내 유튜브 채널·영상 안내를 바로 도와드려요.' },
    { k: 'taxinv', n: 4, lb: '세금계산서', guide: '사업자 정보와 세금계산서 초안을 한곳에서 준비해요.' },
    { k: 'hometax', n: 5, lb: '홈택스', guide: '세무 일정·신고 준비를 레키가 챙겨드려요.' },
    { k: 'naver', n: 6, lb: '네이버', guide: '«레키, 네이버 열어줘» 한 말에 바로 들어가요.' },
    { k: 'google', n: 7, lb: '구글', guide: '지도·문서·메일 안내를 바로 도와드려요.' },
    { k: 'contacts', n: 8, lb: '연락처', guide: '가족·지인에게 전화·안부 연락할 연락처를 레키가 찾아드려요.' },
    { k: 'contactexport', n: 9, lb: '연락처 내보내기', opt: true, tag: '선택사항', guide: '폰 연락처를 .vcf로 내보내 이름으로 전화·안부 연락에 써요. (선택사항 — 안 해도 그대로 이용돼요)' }
  ];
  function permByKey(k) { for (var i = 0; i < PERMS.length; i++) if (PERMS[i].k === k) return PERMS[i]; return null; }

  /* ── 업종 자동 분류 표시 (rk940 SU 표와 같은 이동 경로) ──────────────────── */
  var SU_ROUTE = {
    tow: '렉카 전용 · 출동 · 견적/청구', cargo: '화물 전용 · 운송료 · 정산', personal: '내 차 · 긴급출동 · 기본 비서',
    bodyshop: '공업사 전용 · 정비 · 부품', logistics: '물류 전용 · 운송료 · 정산', taksong: '탁송 전용 · 대리운전 · 배차',
    carwash: '내 가게 · 메뉴 · 자체 검색 노출', food: '내 가게 · 메뉴 · 자체 검색 노출', beauty: '내 가게 · 메뉴 · 자체 검색 노출',
    academy: '내 가게 · 메뉴 · 자체 검색 노출', interior: '내 가게 · 메뉴 · 자체 검색 노출', realty: '내 가게 · 메뉴 · 자체 검색 노출',
    medical: '내 가게 · 메뉴 · 자체 검색 노출', etc: '내 가게 · 메뉴 · 자체 검색 노출'
  };
  var SU8 = [
    { k: '개인', ind: 'personal' }, { k: '화물차', ind: 'cargo' }, { k: '견인업체', ind: 'tow' }, { k: '물류회사', ind: 'logistics' },
    { k: '공업사', ind: 'bodyshop' }, { k: '출장정비', ind: 'etc' }, { k: '출장빵구', ind: 'etc' }, { k: '기타업체', ind: 'etc' }
  ];

  var S = {
    built: false, open: false, ticks: 0, errs: [], clicks: {}, from: '',
    perm: {}, permStack: false, permMsg: '', micBusy: false, geoBusy: false, permSig: '',
    su: { text: '', res: null, joined: null, manual: false, voiceOn: false, voiceMsg: '' },
    av: { open: false, tab: 'rekki', list: null, sig: '' },
    sig: {}, car: { fixed: 0 }
  };

  /* ── 프로필 · 계정 · 업종 읽기 (rk101 · rk931 과 같은 저장소) ─────────────── */
  function prof() {
    try { if (window.__rk101 && typeof window.__rk101.profile === 'function') return window.__rk101.profile() || {}; } catch (e0) {}
    try { return JSON.parse(localStorage.getItem('rk101_profile_v1') || 'null') || {}; } catch (e1) { return {}; }
  }
  function acctOf() {
    var p = prof();
    var ph = digits(p.phone);
    if (ph.length >= 9) return 'p' + ph;
    var nm = String(p.name || p.nick || '').replace(/\s+/g, '').toLowerCase();
    if (nm) return 'n' + encodeURIComponent(nm).slice(0, 24);
    return 'guest';
  }
  function indNow() {
    try { if (window.__rk931 && window.__rk931.state) { var st = window.__rk931.state(); if (st && st.ind) return st.ind; } } catch (e0) {}
    try { var j = JSON.parse(localStorage.getItem('rk931_ind_v1_' + acctOf()) || 'null'); if (j && j.id) return j; } catch (e1) {}
    return null;
  }
  function readPermSaved() {
    try { return JSON.parse(localStorage.getItem(LS_PERM + '_' + acctOf()) || '{}') || {}; } catch (e) { return {}; }
  }
  function writePermSaved(o) {
    try { localStorage.setItem(LS_PERM + '_' + acctOf(), JSON.stringify(o || {})); return true; } catch (e) { return false; }
  }
  function avatarList() {
    try { if (window.__rk101 && typeof window.__rk101.avatars === 'function') { var l = window.__rk101.avatars(); if (l && l.length) return l; } } catch (e0) {}
    return [];
  }
  function avatarSrcOf(iconId) {
    var list = S.av.list || avatarList(); S.av.list = list;
    for (var i = 0; i < list.length; i++) if (list[i].id === iconId) return list[i].src;
    for (var j = 0; j < list.length; j++) if (list[j].id === '01') return list[j].src;
    return '';
  }
  function avatarNow() {
    var p = prof();
    if (p.avatarMode === 'photo' && p.avatarPhoto) return { src: p.avatarPhoto, id: '', photo: true };
    var list = S.av.list || avatarList(); S.av.list = list;
    var ic = String(p.icon || '01'); var ok = false;
    for (var i = 0; i < list.length; i++) if (list[i].id === ic) { ok = true; break; }
    if (!ok) ic = '01';
    return { src: avatarSrcOf(ic), id: ic, photo: false };
  }

  /* ══ ① 홈 캐러셀 «가입하기» 카드 복원 + 새 앞면(파란 신분증 + 파란 레키 로고) ══ */
  function carArtHtml() {
    return '<span class="rk943-hc">'
      + '<i class="rk943-hc-bokeh1" aria-hidden="true"></i><i class="rk943-hc-bokeh2" aria-hidden="true"></i>'
      + '<span class="rk943-hc-top">'
      +   '<span class="rk943-hc-logo" aria-hidden="true"><img src="' + LOGO + '" alt="" draggable="false"></span>'
      +   '<b>렉카연대 24시</b>'
      +   '<span class="rk943-hc-mark" aria-hidden="true">' + SVG.mark + '</span>'
      + '</span>'
      + '<span class="rk943-hc-mid">'
      +   '<span class="rk943-hc-av" aria-hidden="true">' + SVG.person + '</span>'
      +   '<span class="rk943-hc-nm"><b>내 이름</b><i>렉카연대 · 회원</i></span>'
      + '</span>'
      + '<span class="rk943-hc-bot">'
      +   '<span class="rk943-hc-chip">업종 미정</span>'
      +   '<span class="rk943-hc-bal">' + batSvg(100) + '<b>100%</b></span>'
      + '</span>'
      + '</span>';
  }
  function ensureCarCard() {
    try {
      var T = window.__talk;
      if (!T || !T.PF_DECK_ORDER || !T.PF_VISIBLE_ORDER || !T.PF_HIDDEN_KEYS || !T.PF_DECK_INDEX) return false;
      var ord = T.PF_DECK_ORDER, vis = T.PF_VISIBLE_ORDER, hk = T.PF_HIDDEN_KEYS;
      if (ord.indexOf(CAR_KEY) < 0) return false;
      var changed = false;
      if (hk[CAR_KEY]) { try { delete hk[CAR_KEY]; } catch (e0) { hk[CAR_KEY] = 0; } changed = true; }
      if (vis.indexOf(CAR_KEY) < 0) {
        var at = vis.indexOf('ai'); if (at < 0) at = 0;
        vis.splice(at, 0, CAR_KEY); changed = true;
      }
      var deck = id('pfDeck');
      var card = deck ? q('.tr-pf-card[data-pf="car"]', deck) : null;
      if (card) {
        if (card.classList.contains('is-hidden')) { card.classList.remove('is-hidden'); changed = true; }
        var al = '가입하기 — 톡 하면 가입 화면 열기';
        if (card.getAttribute('aria-label') !== al) card.setAttribute('aria-label', al);
        var art = q('.tr-pf-art', card);
        if (art && art.getAttribute('data-rk943') !== '1') { art.setAttribute('data-rk943', '1'); art.innerHTML = carArtHtml(); changed = true; }
      }
      var dots = id('pfDots');
      if (dots) {
        if (dots.children.length !== ord.length) {
          dots.innerHTML = ord.map(function (kk) { return '<i' + (hk[kk] ? ' class="is-hidden"' : '') + '></i>'; }).join('');
          changed = true;
        } else {
          for (var i = 0; i < ord.length; i++) {
            var want = !!hk[ord[i]], has = dots.children[i].classList.contains('is-hidden');
            if (want !== has) {
              if (want) dots.children[i].classList.add('is-hidden'); else dots.children[i].classList.remove('is-hidden');
              changed = true;
            }
          }
        }
      }
      if (changed) {
        S.car.fixed++;
        try { if (typeof T.renderPf === 'function') T.renderPf(); } catch (e1) {}
      }
      return changed;
    } catch (e) { logErr('car', e); return false; }
  }

  /* ══ LIFO 히스토리 (rk101 과 같은 rkStack 규격) ═════════════════════════════ */
  function stack() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e) { return null; } }
  function histPush(key, closeFn) {
    var st = stack(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    return true;
  }
  function histRemove(key) {
    var st = stack(); if (!Array.isArray(st)) return false;
    var idx = -1;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) idx = i;
    if (idx < 0) return false;
    var wasTop = (idx === st.length - 1);
    st.splice(idx, 1);
    if (wasTop) { try { history.back(); } catch (e0) {} }
    return true;
  }
  function histHas(key) {
    var st = stack(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) return true;
    return false;
  }

  /* ══ ② «가입하기» 화면 빌드 ═════════════════════════════════════════════════ */
  function build() {
    if (S.built) return true;
    var sec = document.createElement('section');
    sec.id = 'rk943Join'; sec.className = 'rk943-screen'; sec.hidden = true;
    sec.setAttribute('role', 'dialog'); sec.setAttribute('aria-modal', 'true'); sec.setAttribute('aria-label', '가입하기');
    var chips = '';
    for (var i = 0; i < PERMS.length; i++) {
      var p = PERMS[i];
      if (p.opt) {
        chips += '<button type="button" class="rk943-pm-chip is-opt" data-k="' + p.k + '" data-n="' + p.n + '" data-opt="1" data-state="wait" aria-pressed="false" ' +
          'aria-label="' + p.lb + ' — ' + p.tag + ' · 누르면 바로 켜짐">' +
          '<i class="rk943-pm-dot" aria-hidden="true"></i>' +
          '<span class="rk943-pm-lb">' + p.lb + '</span>' +
          '<em class="rk943-pm-tag">' + p.tag + '</em></button>';
        continue;
      }
      chips += '<button type="button" class="rk943-pm-chip" data-k="' + p.k + '" data-n="' + p.n + '" data-state="wait" aria-pressed="false" ' +
        'aria-label="' + p.n + ' ' + p.lb + ' — 누르면 바로 켜짐">' +
        '<span class="rk943-pm-top"><i class="rk943-pm-dot" aria-hidden="true"></i><b class="rk943-pm-num">' + p.n + '</b></span>' +
        '<span class="rk943-pm-lb">' + p.lb + '</span></button>';
    }
    sec.innerHTML =
      '<div class="rk943-sheet">' +
        '<header class="rk943-hd">' +
          '<span class="rk943-hd-ic" aria-hidden="true">' + SVG.person + '</span>' +
          '<div class="rk943-hd-tx"><b id="rk943HdTitle">내 정보</b><span id="rk943HdSub">비회원</span></div>' +
        '</header>' +
        '<div class="rk943-body" id="rk943Body">' +
          '<section id="rk943IdCard" class="rk943-idcard" aria-label="디지털 신분증 카드">' +
            '<div class="rk943-idc-top">' +
              '<span class="rk943-idc-brand"><span class="rk943-idc-logo" aria-hidden="true"><img src="' + LOGO + '" alt="" draggable="false"></span><b>렉카연대 24시</b></span>' +
              '<span class="rk943-idc-mark" aria-hidden="true">' + SVG.mark + '</span>' +
            '</div>' +
            '<div class="rk943-idc-mid">' +
              '<button type="button" class="rk943-idc-av" id="rk943IdAv" aria-label="카드 아이콘 바꾸기 — 누르면 종류가 펼쳐져요" aria-haspopup="dialog">' +
                '<img id="rk943IdAvImg" alt="" draggable="false">' +
                '<i class="rk943-av-cue" aria-hidden="true">' + SVG.swap + '</i>' +
              '</button>' +
              '<div class="rk943-idc-nm"><b id="rk943IdName">내 이름</b><span id="rk943IdRole">렉카연대 · 회원</span></div>' +
            '</div>' +
            '<div class="rk943-idc-bot">' +
              '<span class="rk943-idc-chip" id="rk943IdBadge" data-ind="">업종 미정</span>' +
              '<span class="rk943-idc-phone" id="rk943IdPhone">연락처 없음</span>' +
            '</div>' +
            '<div class="rk943-idc-bal"><span class="rk943-bal-pill" id="rk943BalPill">' + batSvg(100) + '<b>100%</b></span></div>' +
          '</section>' +
          '<section id="rk943PermBox" class="rk943-permbox" aria-label="권한 허용">' +
            '<div class="rk943-pm-hd">' +
              '<b>권한 허용</b><em>누르면 바로 켜짐</em>' +
              '<button type="button" class="rk943-pm-stack" id="rk943PermStack" hidden aria-expanded="false" aria-label="허용된 권한 — 눌러서 펼쳐 해제하기">' +
                '<span class="rk943-pstack" aria-hidden="true"><i></i><i></i><i></i></span><span class="rk943-pm-stack-tx">허용됨 <b>0</b></span></button>' +
            '</div>' +
            '<p class="rk943-pm-lead" id="rk943PermLead">웹의 원활한 이용을 위하여 권한허용이 필요합니다. 이용하실 사항에만 체크</p>' +
            '<p class="rk943-pm-note" id="rk943PermNote">위치·음성·카메라는 긴급요청 시 필요하며, 그 외 사항은 편리성을 위한 구성입니다.</p>' +
            '<div class="rk943-pm-panel" id="rk943PermPanel" hidden></div>' +
            '<div class="rk943-pm-track" id="rk943PermTrack" role="group" aria-label="권한 허용 — 1 마이크 · 2 위치 · 3 유튜브 · 4 세금계산서 · 5 홈택스 · 6 네이버 · 7 구글 · 8 연락처 · 선택사항 연락처 내보내기">' + chips + '</div>' +
            '<div class="rk943-pm-msg" id="rk943PermMsg" role="status" aria-live="polite"></div>' +
          '</section>' +
          '<section id="rk943Trade" class="rk943-trade" aria-label="한 줄 자동 분류 가입">' +
            '<div class="rk943-trade-row">' +
              '<span class="rk943-trade-spark" aria-hidden="true">' + SVG.spark + '</span>' +
              '<input id="rk943TradeInp" class="rk943-trade-inp" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" data-rk940-phskip="1" ' +
                'placeholder="예: 승용차 차주" aria-label="업종 한 줄 입력 — 예: 승용차 차주">' +
              '<button type="button" id="rk943TradeMic" class="rk943-trade-mic" aria-label="말로 입력" aria-pressed="false">' + SVG.mic + '</button>' +
            '</div>' +
            '<p class="rk943-trade-sub" id="rk943TradeSub">한 줄로 적거나 말하면 <b>업종을 찾아 메뉴를 맞춰요</b></p>' +
            '<div class="rk943-prev" id="rk943Prev" hidden></div>' +
            '<div class="rk943-ask" id="rk943Ask" hidden></div>' +
            '<div class="rk943-man" id="rk943Man" hidden></div>' +
            '<div class="rk943-voice" id="rk943Voice" hidden role="status" aria-live="polite"><i aria-hidden="true"></i><span id="rk943VoiceTx"></span></div>' +
          '</section>' +
        '</div>' +
      '</div>';
    document.body.appendChild(sec);

    /* 아이콘 고르기 시트 */
    var sh = document.createElement('div');
    sh.id = 'rk943AvSheet'; sh.className = 'rk943-avsheet'; sh.hidden = true;
    sh.innerHTML =
      '<div class="rk943-avcard" role="dialog" aria-modal="true" aria-label="카드 아이콘 고르기">' +
        '<div class="rk943-avhd"><b>카드 아이콘 고르기</b><span>누르면 바로 바뀌어요</span>' +
          '<button type="button" class="rk943-avx" id="rk943AvX" aria-label="아이콘 고르기 닫기">' + SVG.x + '</button></div>' +
        '<div class="rk943-avtabs" id="rk943AvTabs" role="tablist" aria-label="아이콘 종류">' +
          '<button type="button" data-avtab="rekki" role="tab" aria-selected="false">레키 <small>35</small></button>' +
          '<button type="button" data-avtab="people" role="tab" aria-selected="false">사람 <small>50</small></button>' +
        '</div>' +
        '<div class="rk943-avgrid" id="rk943AvGrid" role="listbox" aria-label="아이콘 목록"></div>' +
      '</div>';
    document.body.appendChild(sh);

    /* 이벤트 — 화면 안 클릭 위임 */
    sec.addEventListener('click', onScreenClick);
    var inp = id('rk943TradeInp');
    if (inp) {
      inp.addEventListener('input', function () { S.su.text = inp.value; suClassify(inp.value); });
      inp.addEventListener('keydown', function (e) { if (e && e.key === 'Enter') { try { e.preventDefault(); } catch (e0) {} suYes(); } });
    }
    sh.addEventListener('click', onAvClick);

    S.built = true;
    return true;
  }

  /* ── 카드 · 헤더 칠하기 ──────────────────────────────────────────────────── */
  function setTxt(el, v) { if (el && el.textContent !== v) el.textContent = v; }
  function paintCard() {
    var p = prof();
    var name = trim(p.name || p.nick || '') || '내 이름';
    var phone = trim(p.phone || '') || '연락처 없음';
    setTxt(id('rk943IdName'), name);
    setTxt(id('rk943IdRole'), '렉카연대 · 회원');
    setTxt(id('rk943IdPhone'), phone);
    setTxt(id('rk943HdSub'), p.badge === 'member' ? '정회원' : '비회원');
    var ind = indNow();
    var badge = id('rk943IdBadge');
    if (badge) {
      var tx = ind ? ('업종 ' + (ind.badge || ind.label || '')) : '업종 미정';
      setTxt(badge, tx);
      var di = ind ? (ind.id || '') : '';
      if (badge.getAttribute('data-ind') !== di) badge.setAttribute('data-ind', di);
    }
    var av = avatarNow();
    var img = id('rk943IdAvImg');
    if (img && av.src && img.getAttribute('src') !== av.src) img.setAttribute('src', av.src);
    if (S.sig.avId !== av.id) S.sig.avId = av.id;
  }

  /* ── 권한 8개 — 상태 계산 · 칩 배치(책 쌓기: 허용된 것만 스택으로) ─────────── */
  function chipOf(k) { return q('#rk943PermBox .rk943-pm-chip[data-k="' + k + '"]'); }
  function setChip(k, state) {
    if (state !== 'on' && state !== 'off' && state !== 'wait') state = 'wait';
    if (S.perm[k] === state) return false;
    S.perm[k] = state;
    var b = chipOf(k); if (!b) return true;
    if (b.getAttribute('data-state') !== state) b.setAttribute('data-state', state);
    var ap = state === 'on' ? 'true' : 'false';
    if (b.getAttribute('aria-pressed') !== ap) b.setAttribute('aria-pressed', ap);
    return true;
  }
  function setPermMsg(t) {
    t = String(t || ''); if (S.permMsg === t) return;
    S.permMsg = t; var e = id('rk943PermMsg'); if (e && e.textContent !== t) e.textContent = t;
  }
  function refreshPermStates(first) {
    var saved = readPermSaved();
    var v916 = {};
    try { if (window.__rk916Conn && typeof window.__rk916Conn.state === 'function') v916 = window.__rk916Conn.state() || {}; } catch (e0) {}
    for (var i = 0; i < PERMS.length; i++) {
      var k = PERMS[i].k;
      if (k === 'mic' || k === 'geo') continue;   /* 브라우저 권한 — 비동기(queryPermissions) + 누를 때 요청 */
      var sv = saved[k];
      if (sv === 'on' || sv === 'off') { setChip(k, sv); continue; }
      if (k === 'taxinv' || k === 'contacts' || k === 'contactexport') { setChip(k, 'wait'); continue; }
      if (typeof v916[k] === 'boolean') setChip(k, v916[k] ? 'on' : 'off');
      else setChip(k, 'wait');
    }
    if (first) queryBrowserPerms();
  }
  function queryBrowserPerms() {
    try {
      if (!navigator.permissions || !navigator.permissions.query) return;
      [['mic', 'microphone'], ['geo', 'geolocation']].forEach(function (x) {
        try {
          navigator.permissions.query({ name: x[1] }).then(function (st) {
            var mp = { granted: 'on', denied: 'off', prompt: 'wait' };
            setChip(x[0], mp[st.state] || 'wait');
            try {
              st.onchange = function () {
                var nv = mp[st.state] || 'wait';
                setChip(x[0], nv); renderPermLayout();
                var pp = permByKey(x[0]);
                if (pp) {
                  if (nv === 'on') setPermMsg(pp.lb + ' 허용됨 · ' + pp.guide);
                  else if (nv === 'off') setPermMsg(pp.lb + ' 권한이 거부됐어요 · 폰 설정에서 허용해 주세요');
                  else if (S.permMsg) setPermMsg('');
                }
              };
            } catch (e0) {}
            renderPermLayout();
          }, function () {});
        } catch (e1) {}
      });
    } catch (e) {}
  }
  function renderPermLayout() {
    var box = id('rk943PermBox'); if (!box) return;
    var track = id('rk943PermTrack'), panel = id('rk943PermPanel'), stBtn = id('rk943PermStack');
    if (!track || !panel || !stBtn) return;
    var on = [], rest = [];
    for (var i = 0; i < PERMS.length; i++) {
      var c = chipOf(PERMS[i].k); if (!c) continue;
      if (c.getAttribute('data-state') === 'on') on.push(c); else rest.push(c);
    }
    on.sort(function (a, b) { return (Number(a.getAttribute('data-n')) || 0) - (Number(b.getAttribute('data-n')) || 0); });
    rest.sort(function (a, b) { return (Number(a.getAttribute('data-n')) || 0) - (Number(b.getAttribute('data-n')) || 0); });
    var sig = on.map(function (c) { return c.getAttribute('data-k'); }).join(',') + '|' + rest.map(function (c) { return c.getAttribute('data-k'); }).join(',');
    if (sig !== S.sig.perm) {
      S.sig.perm = sig;
      for (var j = 0; j < on.length; j++) panel.appendChild(on[j]);
      for (var k = 0; k < rest.length; k++) track.appendChild(rest[k]);
    }
    var n = on.length;
    stBtn.hidden = n === 0;
    var cnt = q('.rk943-pm-stack-tx b', stBtn); if (cnt && cnt.textContent !== String(n)) cnt.textContent = String(n);
    if (!n) S.permStack = false;
    var open = !!(S.permStack && n > 0);
    stBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    stBtn.setAttribute('aria-label', '허용된 권한 ' + n + '개 — 눌러서 펼쳐 해제하기');
    if (panel.hidden === open) panel.hidden = !open;   /* open 이면 hidden=false */
    if (open && !panel.getAttribute('data-built')) {
      var tip = document.createElement('div'); tip.className = 'rk943-pm-tip'; tip.textContent = '허용된 항목 — 누르면 해제돼요';
      panel.insertBefore(tip, panel.firstChild); panel.setAttribute('data-built', '1');
    }
  }
  function askMic() {
    if (S.micBusy) return;
    S.micBusy = true; setPermMsg('마이크 권한을 요청하고 있어요…');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        S.micBusy = false; setChip('mic', 'off'); renderPermLayout(); setPermMsg('이 브라우저는 마이크 권한을 지원하지 않아요 · 글로 적어 주세요'); return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        try { stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e0) {} }); } catch (e1) {}
        S.micBusy = false; setChip('mic', 'on'); renderPermLayout();
        setPermMsg('마이크 허용됨 · 말로 접수·견적·길 안내를 바로 쓸 수 있어요'); toast('마이크를 허용했어요');
      }, function (err) {
        S.micBusy = false; setChip('mic', 'off'); renderPermLayout();
        var denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError' || err.code === 1);
        setPermMsg(denied ? '마이크 권한이 거부됐어요 · 폰 설정에서 마이크를 허용해 주세요' : '마이크를 켜지 못했어요 · 마이크 장치를 확인해 주세요');
        toast(denied ? '마이크 권한이 거부됐어요' : '마이크를 켜지 못했어요');
      });
    } catch (e) { S.micBusy = false; setChip('mic', 'off'); renderPermLayout(); setPermMsg('마이크 권한을 요청하지 못했어요 · 폰 설정에서 허용해 주세요'); logErr('askMic', e); }
  }
  function askGeo() {
    if (S.geoBusy) return;
    try {
      if (!navigator.geolocation) { setChip('geo', 'off'); renderPermLayout(); setPermMsg('이 브라우저는 위치 권한을 지원하지 않아요'); return; }
      S.geoBusy = true; setPermMsg('위치 권한을 요청하고 있어요…');
      navigator.geolocation.getCurrentPosition(function () {
        S.geoBusy = false; setChip('geo', 'on'); renderPermLayout();
        setPermMsg('위치 허용됨 · 가까운 출동·CCTV·길 안내를 바로 찾아요'); toast('위치를 허용했어요');
      }, function (err) {
        S.geoBusy = false; setChip('geo', 'off'); renderPermLayout();
        var denied = err && (err.code === 1 || err.name === 'NotAllowedError');
        setPermMsg(denied ? '위치 권한이 거부됐어요 · 폰 설정에서 위치를 허용해 주세요' : '위치를 확인하지 못했어요 · 잠시 뒤 다시 눌러 주세요');
        toast(denied ? '위치 권한이 거부됐어요' : '위치를 확인하지 못했어요');
      }, { timeout: 6000, maximumAge: 60000 });
    } catch (e) { S.geoBusy = false; setChip('geo', 'off'); renderPermLayout(); setPermMsg('위치 권한을 요청하지 못했어요 · 폰 설정에서 허용해 주세요'); logErr('askGeo', e); }
  }
  function toggleSoft(k) {
    var saved = readPermSaved();
    var cur = (S.perm[k] === 'on') ? 'on' : ((S.perm[k] === 'off') ? 'off' : (saved[k] === 'on' ? 'on' : (saved[k] === 'off' ? 'off' : 'wait')));
    var next = (cur === 'on') ? 'off' : 'on';
    saved[k] = next; writePermSaved(saved);
    setChip(k, next); renderPermLayout();
    var p = permByKey(k); if (!p) return;
    if (next === 'on') { setPermMsg(p.lb + ' 허용됨 · ' + p.guide); toast(p.lb + ' 허용을 켰어요'); }
    else { setPermMsg(p.lb + ' 해제됨 · 눌러서 다시 켤 수 있어요'); toast(p.lb + ' 허용을 껐어요'); }
    vib(8);
    try { window.__rk931 && window.__rk931.syncAcct && window.__rk931.syncAcct(); } catch (e2) {}
  }

  /* ── 한 줄 입력 → 자동 분류 → 예상 경로 미리보기 → [맞아요] 가입 완료 ───────── */
  function classify(text) {
    var t = clean(text); if (!t) return null;
    var res = null;
    try { if (window.__rk931 && typeof window.__rk931.classify === 'function') res = window.__rk931.classify(t); } catch (e0) {}
    var indId = (res && res.id) || 'etc';
    var label = (res && res.label) || '기타 업종';
    var badge = (res && res.badge) || '기타';
    return { id: indId, label: label, badge: badge, src: (res && res.src) || 'fallback', text: t, route: SU_ROUTE[indId] || SU_ROUTE.etc };
  }
  function suClassify(text) {
    text = clean(text);
    var prev = id('rk943Prev'), ask = id('rk943Ask'), man = id('rk943Man');
    if (!prev) return false;
    if (!text) { S.su.res = null; S.su.manual = false; paintSu(); return false; }
    var res = classify(text);
    S.su.res = res; S.su.joined = null; S.su.manual = false;
    paintSu();
    try { window.__rk943Prev = res; } catch (e1) {}
    return true;
  }
  function paintSu() {
    var prev = id('rk943Prev'), ask = id('rk943Ask'), man = id('rk943Man');
    if (!prev || !ask || !man) return;
    var j = S.su.joined, r = S.su.res;
    if (j) {
      prev.hidden = false;
      prev.innerHTML = '<b>가입 완료</b> — ‘' + esc(j.label) + '’' + josaRo(j.label) + ' 맞췄어요 · ' + esc(j.route || SU_ROUTE[j.id] || SU_ROUTE.etc);
      ask.hidden = false;
      ask.innerHTML = '<span class="rk943-done-tx">카드와 내 정보에 반영했어요</span><span class="rk943-ask-btns"><button type="button" class="rk943-btn" data-rk943act="again">바꾸기</button></span>';
      man.hidden = true;
      return;
    }
    if (!r) {
      prev.hidden = true; prev.innerHTML = ''; ask.hidden = true; ask.innerHTML = ''; man.hidden = true;
      return;
    }
    prev.hidden = false;
    prev.innerHTML = '<b>자동 분류: ' + esc(r.label) + '</b> · 이동 경로: ' + esc(r.route);
    ask.hidden = false;
    ask.innerHTML = '<span class="rk943-ask-q">‘<b>' + esc(r.label) + '</b>’' + josaRo(r.label) + ' 맞출까요?</span>' +
      '<span class="rk943-ask-btns"><button type="button" class="rk943-btn is-primary" data-rk943act="yes">맞아요</button>' +
      '<button type="button" class="rk943-btn" data-rk943act="fix">고치기</button></span>';
    if (S.su.manual) {
      man.hidden = false;
      if (man.getAttribute('data-built') !== '1') {
        var h = '';
        for (var i = 0; i < SU8.length; i++) h += '<button type="button" data-rk943act="opt" data-opt="' + i + '">' + SU8[i].k + '</button>';
        man.innerHTML = h; man.setAttribute('data-built', '1');
      }
      qa('button', man).forEach(function (b) { var o = SU8[Number(b.getAttribute('data-opt'))]; b.classList.toggle('on', !!(o && o.ind === r.id)); });
    } else man.hidden = true;
  }
  /* 가입 완료 — 업종 저장(rk931) + 내 정보 신분증(rk941 3곳 브리지) 유지 + 기록 */
  function suConfirm(indId, label, badge, text) {
    try { if (window.__rk931 && typeof window.__rk931.syncAcct === 'function') window.__rk931.syncAcct(); } catch (e0) {}
    var okInd = false;
    try { if (window.__rk931 && typeof window.__rk931.setInd === 'function') okInd = window.__rk931.setInd(indId); } catch (e1) {}
    var p = prof(), brg = false;
    try { if (typeof window.__rk941SignupBridge === 'function') brg = window.__rk941SignupBridge({ phone: p.phone || '', name: p.name || '' }, {}); } catch (e2) {}
    /* rk931 setInd 가 S.ind 를 바꿨으니 실제 뱃지·라벨은 그 값으로 확정 */
    var ind = indNow();
    var fin = ind || { id: indId, label: label, badge: badge };
    var rec = { ind: fin.id, label: fin.label || label, badge: fin.badge || badge, route: SU_ROUTE[fin.id] || SU_ROUTE.etc, text: clean(text), at: now(), bridge: !!brg };
    try { localStorage.setItem(LS_SU, JSON.stringify(rec)); } catch (e3) {}
    S.su.joined = rec; S.su.manual = false;
    S.clicks.confirm = (S.clicks.confirm || 0) + 1;
    paintSu(); paintCard();
    vib(10);
    toast('‘' + rec.label + '’' + josaRo(rec.label) + ' 가입 완료했어요');
    return rec;
  }
  function suYes() {
    if (S.su.joined) return false;
    var r = S.su.res; if (!r) return false;
    reclassifyFromInput();
    r = S.su.res; if (!r) return false;
    return !!suConfirm(r.id, r.label, r.badge, r.text);
  }
  function reclassifyFromInput() {
    var inp = id('rk943TradeInp'); if (!inp) return;
    var t = clean(inp.value); if (!t) return;
    S.su.text = t;
    if (!S.su.res || S.su.res.text !== t) S.su.res = classify(t);
  }

  /* ── 마이크(음성 인식) ──────────────────────────────────────────────────── */
  var SR = null; try { SR = window.SpeechRecognition || window.webkitSpeechRecognition || null; } catch (eSR) {}
  function suVoiceMsg(t) {
    S.su.voiceMsg = t || '';
    var v = id('rk943Voice'), tx = id('rk943VoiceTx'), b = id('rk943TradeMic');
    if (v) v.hidden = !t || !S.su.voiceOn;
    if (tx) tx.textContent = t || '';
    if (b) b.setAttribute('aria-pressed', S.su.voiceOn ? 'true' : 'false');
  }
  function stopVoice() { S.su.voiceOn = false; try { if (S.su.rec) S.su.rec.stop(); } catch (e0) {} S.su.rec = null; suVoiceMsg(''); }
  function startVoice() {
    var inp = id('rk943TradeInp'); if (!inp) return false;
    if (!SR) { toast('이 브라우저는 음성 입력을 지원하지 않아요 · 글로 적어 주세요'); return false; }
    if (S.su.voiceOn) { stopVoice(); return true; }
    try {
      var rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = false;
      S.su.rec = rec; S.su.voiceOn = true; suVoiceMsg('듣고 있어요… 말씀해 주세요');
      rec.onresult = function (ev) {
        var tx = '';
        try { for (var i = ev.resultIndex || 0; i < ev.results.length; i++) tx += ev.results[i][0].transcript; } catch (e0) {}
        tx = clean(tx); if (!tx) return;
        inp.value = tx; S.su.text = tx; suClassify(tx);
        S.su.voiceOn = true; suVoiceMsg('들었어요: ‘' + tx + '’');
      };
      rec.onerror = function (ev) {
        var code = (ev && ev.error) || '';
        S.su.voiceOn = false;
        if (code === 'not-allowed' || code === 'service-not-allowed') toast('마이크 권한이 거부됐어요 · 폰 설정에서 마이크를 허용해 주세요');
        else if (code === 'no-speech') toast('잘 안 들렸어요 · 마이크를 다시 눌러 말씀해 주세요');
        else if (code === 'aborted') toast('');
        else toast('음성 입력을 알아듣지 못했어요 · 글로 적어 주세요');
        suVoiceMsg('');
      };
      rec.onend = function () { S.su.voiceOn = false; S.su.rec = null; suVoiceMsg(''); };
      rec.start();
      S.clicks.mic = (S.clicks.mic || 0) + 1;
      return true;
    } catch (e) { S.su.voiceOn = false; S.su.rec = null; suVoiceMsg(''); toast('음성 입력을 시작하지 못했어요 · 글로 적어 주세요'); return false; }
  }

  /* ── 화면 안 클릭 위임 ──────────────────────────────────────────────────── */
  function onScreenClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var pm = t.closest('#rk943PermBox .rk943-pm-chip');
    if (pm) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      var k = pm.getAttribute('data-k');
      S.clicks.perm = S.clicks.perm || {}; S.clicks.perm[k] = (S.clicks.perm[k] || 0) + 1;
      vib(8);
      if (pm.getAttribute('data-state') === 'on') {
        if (k === 'mic' || k === 'geo') { setChip(k, 'wait'); renderPermLayout(); setPermMsg(permByKey(k).lb + ' 허용을 껐어요'); }
        else toggleSoft(k);
        return;
      }
      if (k === 'mic') askMic();
      else if (k === 'geo') askGeo();
      else toggleSoft(k);
      return;
    }
    if (t.closest('#rk943PermStack')) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e1) {}
      S.permStack = !S.permStack; renderPermLayout();
      S.clicks.stack = (S.clicks.stack || 0) + 1;
      return;
    }
    if (t.closest('#rk943IdAv')) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e2) {}
      openAv();
      return;
    }
    if (t.closest('#rk943TradeMic')) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e3) {}
      startVoice();
      return;
    }
    var act = t.closest('[data-rk943act]');
    if (act) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e4) {}
      var a = act.getAttribute('data-rk943act');
      if (a === 'yes') { suYes(); return; }
      if (a === 'fix') { S.su.manual = !S.su.manual; S.clicks.fix = (S.clicks.fix || 0) + 1; paintSu(); return; }
      if (a === 'again') { suAgain(); return; }
      if (a === 'opt') {
        var o = SU8[Number(act.getAttribute('data-opt'))]; if (!o) return;
        var r = S.su.res || classify(S.su.text || '');
        reclassifyFromInput(); r = S.su.res || r;
        var text = clean((id('rk943TradeInp') || {}).value || S.su.text);
        suConfirm(o.ind, (r && r.label) || o.k, (r && r.badge) || o.k, text);
        return;
      }
    }
  }
  function suAgain() {
    S.su.joined = null; S.su.manual = false;
    var inp = id('rk943TradeInp');
    if (inp) { try { inp.focus(); inp.select(); } catch (e0) {} }
    if (S.su.res) paintSu(); else paintSu();
  }

  /* ══ ③ 카드 아이콘 고르기 시트 ═══════════════════════════════════════════════ */
  function listOfTab(tab) {
    var list = S.av.list || avatarList(); S.av.list = list;
    var rk = [], pe = [];
    for (var i = 0; i < list.length; i++) { if (list[i].rk) rk.push(list[i]); else pe.push(list[i]); }
    return tab === 'rekki' ? rk : pe;
  }
  function renderAvGrid() {
    var grid = id('rk943AvGrid'); if (!grid) return;
    var list = listOfTab(S.av.tab);
    var cur = prof().icon || '01';
    var h = '';
    for (var i = 0; i < list.length; i++) {
      var a = list[i], on = (a.id === cur);
      h += '<button type="button" class="rk943-avitem' + (on ? ' on' : '') + '" data-avid="' + esc(a.id) + '" role="option" aria-selected="' + (on ? 'true' : 'false') + '" ' +
        'aria-label="' + esc((a.rk ? '레키 아이콘 ' : '사람 아이콘 ') + (a.name || ('번호 ' + a.n))) + '">' +
        '<img src="' + esc(a.src) + '" alt="" draggable="false" ' + (i < 15 ? '' : 'loading="lazy" ') + 'decoding="async"></button>';
    }
    grid.innerHTML = h;
    grid.scrollTop = 0;
    qa('#rk943AvTabs [data-avtab]').forEach(function (b) {
      var on2 = b.getAttribute('data-avtab') === S.av.tab;
      b.classList.toggle('on', on2); b.setAttribute('aria-selected', on2 ? 'true' : 'false');
    });
  }
  function openAv() {
    build();
    var sh = id('rk943AvSheet'); if (!sh) return false;
    S.av.open = true; sh.hidden = false;
    renderAvGrid();
    histPush('rk943av', function () { closeAv(true); });
    S.clicks.avOpen = (S.clicks.avOpen || 0) + 1;
    return true;
  }
  function closeAv(fromPop) {
    var sh = id('rk943AvSheet'); if (!sh || sh.hidden) { S.av.open = false; return false; }
    sh.hidden = true; S.av.open = false;
    if (!fromPop) histRemove('rk943av');
    return true;
  }
  function pickAvatar(idv) {
    idv = String(idv || ''); if (!idv) return false;
    var list = S.av.list || avatarList(); S.av.list = list;
    var found = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === idv) { found = list[i]; break; }
    if (!found) return false;
    var ok = false;
    try { if (window.__rk101 && typeof window.__rk101.profilePatch === 'function') { window.__rk101.profilePatch({ icon: idv }); ok = true; } } catch (e0) {}
    if (!ok) {
      try {
        var p = JSON.parse(localStorage.getItem('rk101_profile_v1') || '{}') || {};
        p.icon = idv; p.avatarMode = 'avatar'; p.updatedAt = now();
        localStorage.setItem('rk101_profile_v1', JSON.stringify(p)); ok = true;
      } catch (e1) {}
    }
    try { if (window.__rk931 && window.__rk931.syncAcct) window.__rk931.syncAcct(); } catch (e2) {}
    try { if (window.__rk931 && window.__rk931.refresh) window.__rk931.refresh(); } catch (e3) {}
    paintCard();
    qa('#rk943AvGrid .rk943-avitem').forEach(function (b) {
      var on = b.getAttribute('data-avid') === idv;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    S.clicks.avPick = (S.clicks.avPick || 0) + 1;
    vib(8); toast(found.rk ? ('레키 아이콘 ‘' + (found.name || '') + '’' + josaRo('아이콘') + ' 바꿨어요') : '카드 아이콘을 바꿨어요');
    return ok;
  }
  function onAvClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk943AvX')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeAv(); return; }
    var tb = t.closest('[data-avtab]');
    if (tb) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} var tab = tb.getAttribute('data-avtab'); if (tab === S.av.tab) return; S.av.tab = tab; renderAvGrid(); S.clicks.avTab = (S.clicks.avTab || 0) + 1; return; }
    var it = t.closest('.rk943-avitem');
    if (it) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} pickAvatar(it.getAttribute('data-avid')); return; }
    if (t === id('rk943AvSheet')) { try { e.preventDefault(); } catch (e3) {} closeAv(); return; }
  }

  /* ══ 열기 · 닫기 · 주기 갱신 ═════════════════════════════════════════════════ */
  function open(from) {
    build();
    S.from = String(from || '');
    var sec = id('rk943Join'); if (!sec) return false;
    try { if (window.__rk101 && window.__rk101.avatars) S.av.list = window.__rk101.avatars(); } catch (e0) {}
    S.sig = {};
    try { if (window.__rk931 && window.__rk931.syncAcct) window.__rk931.syncAcct(); } catch (e1) {}
    /* 지난 가입 기록 복원 */
    if (!S.su.joined) {
      try { var rec = JSON.parse(localStorage.getItem(LS_SU) || 'null'); if (rec && rec.ind) S.su.joined = rec; } catch (e2) {}
    }
    var inp = id('rk943TradeInp');
    if (inp) { if (S.su.joined && !inp.value) inp.value = S.su.joined.text || ''; if (inp.value && !S.su.res) S.su.res = classify(inp.value); }
    sec.hidden = false; S.open = true;
    refreshPermStates(true);
    renderPermLayout(); paintSu(); paintCard();
    histPush('rk943join', function () { close(true); });
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') {} } catch (e3) {}
    S.clicks.open = (S.clicks.open || 0) + 1;
    return true;
  }
  function close(fromPop) {
    var sec = id('rk943Join'); if (!sec || sec.hidden) { S.open = false; return false; }
    if (S.av.open) closeAv(true);
    try { stopVoice(); } catch (e0) {}
    sec.hidden = true; S.open = false;
    if (!fromPop) histRemove('rk943join');
    return true;
  }

  function tick() {
    S.ticks++;
    try { ensureCarCard(); } catch (e0) { logErr('car', e0); }
    if (!S.open) return;
    try {
      if (!S.built) build();
      refreshPermStates(false);
      renderPermLayout();
      paintCard();
      setTxt(id('rk943TradeSub'), S.su.joined ? '가입 완료 · 위 칸에서 다시 적거나 말하면 바꿀 수 있어요' : '한 줄로 적거나 말하면 업종을 찾아 메뉴를 맞춰요');
      if (id('rk943TradeSub') && !S.su.joined) id('rk943TradeSub').innerHTML = '한 줄로 적거나 말하면 <b>업종을 찾아 메뉴를 맞춰요</b>';
    } catch (e1) { logErr('tick', e1); }
  }

  /* ══ 진입 연결 — 내 정보 [가입/수정] 버튼 · 홈 카드(openJoin) ════════════════ */
  try {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (!t.closest('#rkHubOpenJoin')) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      try { e.stopImmediatePropagation(); } catch (e1) {}
      open('myinfo');
    }, true);
  } catch (eH1) {}
  /* 도크 탭(홈·모임·보관함·내 정보)을 누르면 — 열린 «가입하기» 화면을 먼저 닫고 그 탭 동작을 이어서 실행(뒤로가기 겹 정리) */
  try {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var tb = t.closest('#rk101Tab .rk101-tb');
      if (!tb || !S.open) return;
      try { e.preventDefault(); } catch (e0) {}
      try { e.stopPropagation(); } catch (e1) {}
      try { e.stopImmediatePropagation(); } catch (e2) {}
      var tab = tb.getAttribute('data-tab') || '';
      var fired = false;
      function goTab() {
        if (fired) return; fired = true;
        try { window.removeEventListener('popstate', goTab); } catch (eP) {}
        setTimeout(function () { var b = q('#rk101Tab .rk101-tb[data-tab="' + tab + '"]'); if (b) b.click(); }, 40);
      }
      try { window.addEventListener('popstate', goTab); } catch (eL) {}
      close(false);
      setTimeout(goTab, 420);
    }, true);
  } catch (eH2) {}
  /* 홈 «가입하기» 카드 등에서 openPfCard → runAction('gate:carinfo') → __rkHub51.openJoin → 여기로 */
  function hookOpenJoin() {
    try {
      if (window.__rkHub51 && typeof window.__rkHub51.openJoin === 'function' && !window.__rkHub51.openJoin.__rk943) {
        var orig = window.__rkHub51.openJoin;
        var wrapped = function () { try { return open('hub'); } catch (e) { return orig.apply(this, arguments); } };
        wrapped.__rk943 = 1;
        window.__rkHub51.openJoin = wrapped;
        if (window.__rk101 && window.__rk101.openJoin) window.__rk101.openJoin = wrapped;
      }
      /* 음성 «가입하기» (rk-v816l → __talk.signupOpen) 도 같은 새 화면으로 */
      if (window.__talk && typeof window.__talk.signupOpen === 'function' && !window.__talk.signupOpen.__rk943) {
        var origS = window.__talk.signupOpen;
        var wS = function () { try { return open('voice'); } catch (e2) { return origS.apply(this, arguments); } };
        wS.__rk943 = 1;
        window.__talk.signupOpen = wS;
      }
    } catch (e) {}
  }

  function init() {
    try { hookOpenJoin(); } catch (e0) {}
    try { ensureCarCard(); } catch (e1) {}
    tick();
    setTimeout(function () { try { hookOpenJoin(); ensureCarCard(); } catch (e) {} }, 400);
    setTimeout(function () { try { hookOpenJoin(); ensureCarCard(); } catch (e) {} }, 1200);
    setTimeout(function () { try { hookOpenJoin(); ensureCarCard(); } catch (e) {} }, 2600);
    try { setInterval(tick, 320); } catch (e2) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ══ 검증 API ═══════════════════════════════════════════════════════════════ */
  function stateOf() {
    function A(el, n) { try { return (el && el.getAttribute) ? (el.getAttribute(n) || '') : ''; } catch (e) { return ''; } }
    function T(el) { try { return (el && el.textContent) ? el.textContent : ''; } catch (e) { return ''; } }
    var chips = qa('#rk943PermBox .rk943-pm-chip').map(function (b) {
      return { k: A(b, 'data-k'), n: Number(A(b, 'data-n')), lb: T(q('.rk943-pm-lb', b)), state: A(b, 'data-state'), opt: A(b, 'data-opt') === '1', tag: T(q('.rk943-pm-tag', b)), where: (b.parentNode && b.parentNode.id) || '' };
    });
    var Tk = window.__talk || {};
    var vis = Tk.PF_VISIBLE_ORDER || [];
    var ord = Tk.PF_DECK_ORDER || [];
    var centerKey = (Tk.state && ord[Tk.state.pfIdx]) || '';
    var p = prof();
    var logoImg = q('#rk943IdCard .rk943-idc-logo img');
    var carArtEl = q('#pfDeck .tr-pf-card[data-pf="car"] .tr-pf-art');
    return {
      ver: V, open: S.open, from: S.from, ticks: S.ticks, errors: S.errs.slice(-6), clicks: JSON.parse(JSON.stringify(S.clicks)),
      card: {
        name: T(id('rk943IdName')), role: T(id('rk943IdRole')), phone: T(id('rk943IdPhone')),
        badge: T(id('rk943IdBadge')), badgeInd: A(id('rk943IdBadge'), 'data-ind'),
        avatar: A(id('rk943IdAvImg'), 'src'), avatarId: p.icon || '', header: T(id('rk943HdSub')),
        logo: A(logoImg, 'src'), logoLoaded: !!(logoImg && logoImg.complete && logoImg.naturalWidth > 0)
      },
      perm: {
        chips: chips, stackShown: !!(id('rk943PermStack') && !id('rk943PermStack').hidden), stackN: T(q('#rk943PermStack b')), expanded: !!(id('rk943PermPanel') && !id('rk943PermPanel').hidden), msg: S.permMsg
      },
      su: { text: (id('rk943TradeInp') || {}).value || '', res: S.su.res ? JSON.parse(JSON.stringify(S.su.res)) : null, joined: S.su.joined ? JSON.parse(JSON.stringify(S.su.joined)) : null, manual: S.su.manual },
      av: { open: S.av.open, tab: S.av.tab, count: qa('#rk943AvGrid .rk943-avitem').length, on: A(q('#rk943AvGrid .rk943-avitem.on'), 'data-avid') },
      home: { visible: vis.slice(), count: vis.length, visibleIdx: vis.indexOf(CAR_KEY), centerKey: centerKey, centerCount: T(id('pfCount')), hiddenCar: !!(Tk.PF_HIDDEN_KEYS && Tk.PF_HIDDEN_KEYS[CAR_KEY]), carArt: A(carArtEl, 'data-rk943') },
      rk931: (function () { try { var s = window.__rk931 && window.__rk931.state ? window.__rk931.state() : null; return s ? { ind: s.ind ? s.ind.id : '', badge: s.badge, perm: s.perm } : null; } catch (e) { return null; } })()
    };
  }
  window.__rk943 = {
    ver: V, state: stateOf, open: open, close: function () { return close(false); },
    refresh: tick, ensureCar: ensureCarCard, classify: classify, confirm: suYes,
    pickAvatar: pickAvatar, openAv: openAv, closeAv: function () { return closeAv(false); },
    avatars: avatarList
  };
  try { window.__rk943Ready = now(); } catch (eR) {}
})();
