/* ══════════════════════════════════════════════════════════════════════════════
   v817a — 46차 미리보기 (로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
     ① 멀티 모니터 CCTV(object-fit:cover) — CSS 담당 (rk-v817a.css)
     ② 공지사항 TV — 🔒 회원 전용 탭(긴급공지 · 업데이트 · 기상·특보) 코드/초대 입장 화면
        · 인증 시 3개 탭 열람 + 읽음 자동 기록(🟢 읽음 배지) + 레키 알림 배지/팝업
        · 이용안내 탭 · 홍보 영상은 비회원도 항상 공개
     ③ 비밀방 — 900-렉카연대 정회원 밴드 (연대장 초대 전용 · 일반 고객 노출 0)
        · 숨김 입장: 앱 상단 로고 3초 꾹 · 레키에게 «비밀방» 호출 · ?invite=<code> 자동 초대 등록
        · 1:1 정산 톡 — [+ 충전 요청] → 🔴 입금 확인 대기 → [✅ 확인] → 잔액 + ·
          [출동 완료 · 금액 입력] → 10% 자동 차감(직접 수정) → [✅ 완료 확인] → 잔액 - · 🟢/🔴
        · 정보료(연 2회 상·하반기 · 대형 360,000 / 소형 210,000 · 매출 대비 자동 추천 ·
          [전액 부과] [전액 면책(0원)] [금액 직접 조정] · 🟢 완납 / 🔴 미납)
        · 연대장 관리 — [+ 회원 초대] 1회용 코드/링크 · [접속 차단] 즉시 퇴장
     ※ 미리보기 예시 데이터 · localStorage 저장(이 기기에서만) · 실서버 DB/문자 알림은 다음 단계
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk817a) return;
  var V = '817a';
  var html = document.documentElement;
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function won(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('en-US') + '원'; }
  function wonPlain(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + Math.abs(n).toLocaleString('en-US'); }
  function amtOf(s) { var t = String(s == null ? '' : s).replace(/[^0-9]/g, ''); return t ? parseInt(t, 10) : 0; }
  function hm() { var d = new Date(), h = d.getHours(), m = d.getMinutes(); var ap = h < 12 ? '오전' : '오후'; var hh = h % 12; if (!hh) hh = 12; return ap + ' ' + hh + ':' + (m < 10 ? '0' : '') + m; }
  function nid() { return 'x' + now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

  /* ══ 저장소 ══════════════════════════════════════════════════════════════════ */
  var K_BAND = 'rk817a_band_v1', K_SESS = 'rk817a_session_v1', K_READ = 'rk817a_tvread_v1';
  var DEMO = {
    '9009': { role: 'leader' },
    '9000': { role: 'member', mid: 'm3' },
    '9001': { role: 'member', mid: 'm6' },
    '9002': { role: 'member', mid: 'm7' },
    '9003': { role: 'member', mid: 'm1' }
  };
  var S = null;      /* 세션 { role:'leader'|'member', mid, name, grade, code, at } */
  var ST = null;     /* 밴드 데이터 */
  var TVREAD = {};   /* 읽음 기록 { memberKey: { urgent:{id:ts}, updates:{...}, weather:{...} } } */
  var TK = { tab: 'chat', room: null, q: '', feeHalf: 'h1', feeFilter: 'all', feeEdit: null, compose: null };
  var ENTRY = { mode: 'code', invite: '' };
  var tvDataCache = null;

  function defaultBand() {
    return {
      members: [
        { id: 'm1', no: '서울/*212', area: '구로/금천/광명', name: '이대진', grade: '소형', hue: '#fb923c', balance: -150000, last: '출동건 80,000', blocked: false,
          sales: { h1: 0, h2: 1250000 }, fee: { h1: { dec: '면책', amount: 0, paid: true }, h2: { dec: '부과', amount: 210000, paid: false } } },
        { id: 'm2', no: '900*1122', area: '대구태양렉카', name: '김영구', grade: '대형', hue: '#38bdf8', balance: 240000, last: '3.5 타이어 10,000 확인', blocked: false,
          sales: { h1: 2100000, h2: 1400000 }, fee: { h1: { dec: '부과', amount: 360000, paid: true }, h2: { dec: '부과', amount: 360000, paid: true } } },
        { id: 'm3', no: '900*804', area: '충북청주', name: '김완섭', grade: '대형', hue: '#34d399', balance: 238000, last: '잔액 238,000', blocked: false,
          sales: { h1: 1700000, h2: 1100000 }, fee: { h1: { dec: '부과', amount: 360000, paid: true }, h2: { dec: '부과', amount: 360000, paid: true } } },
        { id: 'm4', no: '900☆410', area: '경기광주', name: '신훈철', grade: '대형', hue: '#a78bfa', balance: 120000, last: '감사합니다', blocked: false,
          sales: { h1: 400000, h2: 1500000 }, fee: { h1: { dec: '부과', amount: 360000, paid: true }, h2: { dec: '부과', amount: 360000, paid: false } } },
        { id: 'm5', no: '900*478', area: '남안성렉카', name: '김태식', grade: '소형', hue: '#f472b6', balance: 85000, last: '사진을 보냈습니다', blocked: false,
          sales: { h1: 0, h2: 900000 }, fee: { h1: { dec: '면책', amount: 0, paid: true }, h2: { dec: '부과', amount: 210000, paid: false } } },
        { id: 'm6', no: '전주 911', area: '전북 전주', name: '박상민', grade: '소형', hue: '#facc15', balance: 53000, last: '잔액 53,000', blocked: false,
          sales: { h1: 0, h2: 800000 }, fee: { h1: { dec: '면책', amount: 0, paid: true }, h2: { dec: '부과', amount: 210000, paid: false } } },
        { id: 'm7', no: '900*501', area: '복부팀장', name: '김영민', grade: '대형', hue: '#f87171', balance: -170000, last: '상반기 정보료 360,000', blocked: false,
          sales: { h1: 2400000, h2: 1300000 }, fee: { h1: { dec: '부과', amount: 360000, paid: false }, h2: { dec: '부과', amount: 360000, paid: false } } },
        { id: 'm8', no: '900☆703', area: '전남나주', name: '권청우', grade: '대형', hue: '#2dd4bf', balance: 60000, last: '사진을 보냈습니다', blocked: false,
          sales: { h1: 600000, h2: 0 }, fee: { h1: { dec: '부과', amount: 360000, paid: true }, h2: { dec: '면책', amount: 0, paid: true } } }
      ],
      threads: {
        m1: [
          { id: 'm1a', from: 'sys', kind: 'fee', text: '2026 상반기/정보료 면책 · 1~6월 35,000×6 210,000 · 잔액 -150,000', at: '오전 7:54' },
          { id: 'm1b', from: 'member', kind: 'complete', amount: 80000, fee: 8000, state: 'pending', text: '80,000원 완료', at: '오후 1:20' }
        ],
        m2: [ { id: 'm2a', from: 'leader', kind: 'text', text: '3.5 타이어 10,000 확인', at: '오전 11:10' } ],
        m3: [ { id: 'm3a', from: 'sys', kind: 'text', text: '잔액 238,000', at: '오전 9:05' } ],
        m4: [ { id: 'm4a', from: 'member', kind: 'text', text: '감사합니다', at: '오전 8:40' } ],
        m5: [ { id: 'm5a', from: 'member', kind: 'complete', amount: 120000, fee: 12000, state: 'pending', text: '120,000원 완료', at: '오후 12:30' } ],
        m6: [
          { id: 'm6a', from: 'leader', kind: 'text', text: '잔액 53,000', at: '오전 10:48' },
          { id: 'm6b', from: 'member', kind: 'charge', amount: 150000, state: 'pending', text: '150,000원 입금했습니다', at: '오후 1:42' }
        ],
        m7: [
          { id: 'm7a', from: 'sys', kind: 'fee', text: '2026 상반기/정보료 60,000×6 360,000 · 잔액 -170,000', at: '오후 12:30' },
          { id: 'm7b', from: 'member', kind: 'charge', amount: 300000, state: 'pending', text: '충전금 30만원입니다', at: '오후 12:32' }
        ],
        m8: [ { id: 'm8a', from: 'member', kind: 'text', text: '사진을 보냈습니다.', at: '오전 8:20' } ]
      },
      invites: []
    };
  }
  function loadBand() {
    if (ST) return ST;
    try { var raw = localStorage.getItem(K_BAND); if (raw) { var j = JSON.parse(raw); if (j && j.members && j.threads) { ST = j; ST.invites = ST.invites || []; return ST; } } } catch (e) {}
    ST = defaultBand(); return ST;
  }
  function saveBand() { try { localStorage.setItem(K_BAND, JSON.stringify(ST)); } catch (e) {} }
  function loadSession() {
    try { var raw = localStorage.getItem(K_SESS); if (raw) { var j = JSON.parse(raw); if (j && j.role) S = j; } } catch (e) {}
    return S;
  }
  function saveSession() { try { if (S) localStorage.setItem(K_SESS, JSON.stringify(S)); else localStorage.removeItem(K_SESS); } catch (e) {} }
  function loadRead() { try { TVREAD = JSON.parse(localStorage.getItem(K_READ) || '{}') || {}; } catch (e) { TVREAD = {}; } return TVREAD; }
  function saveRead() { try { localStorage.setItem(K_READ, JSON.stringify(TVREAD)); } catch (e) {} }

  function memberById(mid) { loadBand(); for (var i = 0; i < ST.members.length; i++) if (ST.members[i].id === mid) return ST.members[i]; return null; }
  function threadsOf(mid) { loadBand(); if (!ST.threads[mid]) ST.threads[mid] = []; return ST.threads[mid]; }
  function memberPending(mid) { return threadsOf(mid).filter(function (x) { return x.state === 'pending'; }); }
  function allPending() {
    loadBand(); var out = [];
    ST.members.forEach(function (m) { threadsOf(m.id).forEach(function (msg) { if (msg.state === 'pending') out.push({ mid: m.id, m: m, msg: msg }); }); });
    return out;
  }
  function baseFee(grade) { return grade === '대형' ? 360000 : 210000; }
  function feeRec(m, half) {
    var sales = Number((m.sales || {})[half]) || 0;
    var tail = half === 'h2' ? ' · 내년 상반기 기준' : '';
    if (sales <= 0) return { dec: '면책', amount: 0, txt: '면책(0원) 추천' + tail };
    return { dec: '부과', amount: baseFee(m.grade), txt: '부과 ' + won(baseFee(m.grade)) + ' 추천' + tail };
  }

  /* ══ 세션 (코드/초대 로그인) ══════════════════════════════════════════════════ */
  function newInviteMember(inv, name, grade) {
    loadBand();
    var mid = 'm' + (ST.members.length + 1) + '_' + Math.floor(Math.random() * 900 + 100);
    var nm = clean(name) || '초대 회원';
    var gd = (grade === '대형') ? '대형' : '소형';
    ST.members.push({ id: mid, no: '초대', area: '초대 링크', name: nm, grade: gd, hue: '#7dd3fc',
      balance: 0, last: '초대 등록 완료', blocked: false, sales: { h1: 0, h2: 0 },
      fee: { h1: { dec: '면책', amount: 0, paid: true }, h2: { dec: '면책', amount: 0, paid: true } } });
    ST.threads[mid] = [{ id: mid + 'a', from: 'sys', kind: 'text', text: '정회원 밴드에 초대되었어요 · ' + nm + ' (' + gd + ')', at: hm() }];
    if (inv) inv.used = true;
    saveBand();
    return mid;
  }
  function tryLogin(code) {
    loadBand();
    code = String(code == null ? '' : code).trim().toUpperCase();
    if (!code) return { ok: false, err: '코드를 입력해 주세요.' };
    if (DEMO[code]) {
      var d = DEMO[code];
      if (d.role === 'member') {
        var m = memberById(d.mid);
        if (!m) return { ok: false, err: '회원 정보를 찾을 수 없어요.' };
        if (m.blocked) return { ok: false, err: '차단된 회원이에요. 연대장에게 문의하세요.' };
        return { ok: true, role: 'member', mid: d.mid };
      }
      return { ok: true, role: 'leader', mid: '' };
    }
    var inv = (ST.invites || []).filter(function (x) { return String(x.code).toUpperCase() === code; })[0];
    if (inv) {
      if (inv.used) return { ok: false, err: '이미 사용된 1회용 초대 코드예요.' };
      return { ok: true, invite: inv };
    }
    return { ok: false, err: '코드가 맞지 않아요. 초대 코드를 확인해 주세요.' };
  }
  function startSession(role, mid, code) {
    var m = mid ? memberById(mid) : null;
    S = { role: role, mid: mid || '', name: m ? m.name : '연대장', grade: m ? m.grade : '', code: code || '', at: now() };
    saveSession();
    updateTvTabLocks(); updateRekki();
    try { window.__rk817aSession = { role: S.role, mid: S.mid, name: S.name }; } catch (e) {}
    return S;
  }
  function logout() {
    S = null; saveSession();
    updateTvTabLocks(); updateRekki();
    try { decorateTvPanel(); } catch (e0) {}
    try { window.__rk817aSession = null; } catch (e) {}
  }

  /* ══ ② 공지사항 TV — 회원 전용 잠금 · 읽음 기록 · 레키 알림 ══════════════════════ */
  var TV_MEMBER_TABS = { urgent: 1, updates: 1, weather: 1 };
  var TV_LABEL = { urgent: '긴급공지', updates: '업데이트', weather: '기상·특보', guide: '이용안내' };
  function tvDataNow() {
    try { var raw = localStorage.getItem('rk-tv-notice-v1'); if (raw) { var lo = JSON.parse(raw); if (lo && typeof lo === 'object') return lo; } } catch (e) {}
    try { if (window.__talkTvData && (window.__talkTvData.updates || window.__talkTvData.urgent || window.__talkTvData.guide)) return window.__talkTvData; } catch (e) {}
    return tvDataCache;
  }
  function tvList(k) {
    var d = tvDataNow(); if (!d) return [];
    var key = (k === 'urgent') ? 'urgent' : (k === 'weather' ? 'weather' : (k === 'updates' ? 'updates' : 'guide'));
    var arr = d[key]; return (Object.prototype.toString.call(arr) === '[object Array]') ? arr : [];
  }
  function tvItemId(k, it, i) { if (it && it.id) return String(it.id); return k + ':' + i + ':' + String((it && (it.ver || it.title || it.body)) || '').slice(0, 28); }
  function tvReadKey() { return S ? (S.mid || S.role) : ''; }
  function tvUnreadIn(k) {
    if (!S) return 0;
    var rm = TVREAD[tvReadKey()] || {}; var arr = tvList(k); var n = 0;
    for (var i = 0; i < arr.length; i++) { var idv = tvItemId(k, arr[i], i); if (!rm[k] || !rm[k][idv]) n++; }
    return n;
  }
  function unreadCount() { if (!S) return 0; return tvUnreadIn('urgent') + tvUnreadIn('updates') + tvUnreadIn('weather'); }
  function firstUnreadTab() { var ks = ['urgent', 'updates', 'weather']; for (var i = 0; i < ks.length; i++) if (tvUnreadIn(ks[i]) > 0) return ks[i]; return 'updates'; }
  function markTabRead(k) {
    if (!S) return 0;
    var arr = tvList(k); if (!arr.length) return 0;
    var key = tvReadKey(); TVREAD[key] = TVREAD[key] || {}; TVREAD[key][k] = TVREAD[key][k] || {};
    var n = 0;
    for (var i = 0; i < arr.length; i++) { var idv = tvItemId(k, arr[i], i); if (!TVREAD[key][k][idv]) { TVREAD[key][k][idv] = now(); n++; } }
    if (n) saveRead();
    return n;
  }
  function loadTvDataRemote() {
    try {
      fetch('assets/rk-tv-notice-v815h.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && typeof j === 'object') { tvDataCache = j; updateRekki(); decorateTvPanel(); } })
        .catch(function () {});
    } catch (e) {}
  }
  function curTvTab() { try { return (window.__talkTv && window.__talkTv.tab) || 'urgent'; } catch (e) { return 'urgent'; } }
  function updateTvTabLocks() {
    var tabs = $$('#tvTabs .tv-tab');
    for (var i = 0; i < tabs.length; i++) {
      var b = tabs[i]; var k = b.getAttribute('data-tvt'); if (!TV_MEMBER_TABS[k]) continue;
      var base = TV_LABEL[k] || '';
      if (!S) { b.setAttribute('data-rk817-lock', '1'); b.setAttribute('aria-label', base + ' — 정회원 전용(코드 필요)'); }
      else { b.removeAttribute('data-rk817-lock'); b.setAttribute('aria-label', base + ' — 정회원 열람'); }
    }
  }
  function tvLockHtml(k) {
    return '<div class="rk817-tvlock" role="group" aria-label="정회원 전용 — ' + esc(TV_LABEL[k] || '') + '">'
      + '<div class="rk817-tvlock-hd"><span class="rk817-tvlock-ico" aria-hidden="true">🔒</span><b>정회원 전용</b><em>' + esc(TV_LABEL[k] || '') + '</em></div>'
      + '<p>긴급공지 · 업데이트 · 기상·특보는 정회원 코드로 열람할 수 있어요. 홍보 영상과 이용안내는 누구나 볼 수 있어요.</p>'
      + '<div class="rk817-tvlock-in"><input id="rk817TvCode" type="text" inputmode="text" maxlength="16" autocomplete="off" placeholder="정회원 코드" aria-label="정회원 코드"><button type="button" id="rk817TvGo">열람</button></div>'
      + '<div class="rk817-tvlock-err" id="rk817TvErr" hidden></div>'
      + '<div class="rk817-tvlock-demo">미리보기 데모 코드 — 정회원 <b>9000~9003</b> · 연대장 <b>9009</b></div>'
      + '</div>';
  }
  function decorateTvPanel() {
    var panel = id('tvPanel'); if (!panel) return;
    var k = curTvTab();
    updateTvTabLocks();
    if (!TV_MEMBER_TABS[k]) { updateRekki(); return; }
    if (!S) {
      /* 미인증 → 잠금 화면 (이미 잠금 화면이면 그대로) */
      if (panel.querySelector('.rk817-tvlock') && panel.getAttribute('data-rk817-lock') === '1') { updateRekki(); return; }
      panel.innerHTML = tvLockHtml(k);
      panel.setAttribute('data-rk817-lock', '1');
      updateRekki();
      return;
    }
    /* 인증된 회원 — 읽음 기록 + 🟢 읽음 배지 + 1줄 안내 */
    panel.setAttribute('data-rk817-lock', '0');
    try { markTabRead(k); } catch (e0) {}
    var items = $$('.tv-item', panel);
    var nBadge = 0;
    for (var i = 0; i < items.length; i++) {
      if (!items[i].querySelector('.rk817-readb')) {
        var sp = document.createElement('span'); sp.className = 'rk817-readb'; sp.textContent = '🟢 읽음'; sp.setAttribute('aria-label', '읽음'); items[i].appendChild(sp);
      }
      nBadge++;
    }
    if (!panel.querySelector('.rk817-tvnote')) {
      var note = document.createElement('div'); note.className = 'rk817-tvnote';
      var un = unreadCount();
      note.innerHTML = '🟢 읽음 자동 기록' + (nBadge ? ' (' + nBadge + '건)' : '') + ' · 안 읽은 공지 <b>' + un + '건</b> · 미열람 회원 문자 알림은 솔라피 1599-4984 심사 승인 후 연동 예정';
      panel.appendChild(note);
    }
    updateRekki();
    try { window.__rk817aTv = { tab: k, authed: true, items: items.length, badges: panel.querySelectorAll('.rk817-readb').length, unread: unreadCount(), member: S.name, role: S.role }; } catch (e1) {}
  }
  function tvTryCode() {
    var inp = id('rk817TvCode'); var code = clean(inp ? inp.value : '');
    var r = tryLogin(code);
    if (!r.ok) { var er = id('rk817TvErr'); if (er) { er.textContent = r.err; er.hidden = false; } try { window.__rk817aTvErr = r.err; } catch (e) {} return false; }
    if (r.invite) { var midn = newInviteMember(r.invite, '초대 회원', '소형'); startSession('member', midn, code); }
    else if (r.role === 'leader') startSession('leader', '', code);
    else startSession('member', r.mid, code);
    try { window.__talk.tvApply(); } catch (e2) {}
    decorateTvPanel();
    showAlertPopIfUnread();
    return true;
  }
  /* 레키 알림 배지 (미열람 공지가 있는 회원에게만) */
  function ensureRekki() {
    var el = id('rk817Rekki');
    if (el) return el;
    el = document.createElement('button'); el.type = 'button'; el.id = 'rk817Rekki'; el.hidden = true;
    el.setAttribute('aria-label', '레키 알림 — 안 읽은 공지 보기');
    el.innerHTML = '<img src="assets/rekki-fam-son-v799.webp?v=799b" alt="" aria-hidden="true">'
      + '<span class="rk817-rk-tx"><b>🔔 레키 알림</b><span>안 읽은 공지 0건 · 톡 하면 보기</span></span>'
      + '<span class="rk817-rk-dot" aria-hidden="true"></span>';
    el.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      var tab = firstUnreadTab();
      try { window.__talk.openReelAd(); } catch (e1) {}
      try { window.__talk.tvSetTab(tab); } catch (e2) {}
      updateRekki();
    });
    document.body.appendChild(el);
    return el;
  }
  function updateRekki() {
    var el = ensureRekki(); var n = unreadCount();
    var show = !!(S && n > 0);
    el.hidden = !show;
    if (!show) return;
    var tx = el.querySelector('.rk817-rk-tx span'); if (tx) tx.textContent = '안 읽은 공지 ' + n + '건 · 톡 하면 보기';
  }
  function showAlertPopIfUnread() {
    var n = unreadCount(); if (n <= 0) return false;
    var pop = id('rk817AlertPop');
    if (!pop) {
      pop = document.createElement('div'); pop.id = 'rk817AlertPop'; pop.hidden = true;
      pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-label', '레키 알림 — 안 읽은 공지');
      pop.innerHTML = '<div class="rk817-ap-card"><img src="assets/rekki-fam-son-v799.webp?v=799b" alt="" aria-hidden="true">'
        + '<div class="rk817-ap-tx"><b>🔔 레키 알림</b><p id="rk817ApTxt"></p>'
        + '<small>미열람 회원 문자 알림은 솔라피 1599-4984 심사 승인 후 연동 예정</small>'
        + '<div class="rk817-ap-btns"><button type="button" class="rk817-ap-go" id="rk817ApGo">지금 보기</button><button type="button" class="rk817-ap-later" id="rk817ApLater">나중에</button></div></div></div>';
      pop.addEventListener('click', function (e) {
        var t = e.target;
        if (t && t.closest && t.closest('#rk817ApGo')) {
          var tab = firstUnreadTab(); pop.hidden = true;
          try { window.__talk.openReelAd(); } catch (e0) {}
          try { window.__talk.tvSetTab(tab); } catch (e1) {}
        } else if (t && t.closest && t.closest('#rk817ApLater')) {
          pop.hidden = true;
        } else if (t === pop) { pop.hidden = true; }
      });
      document.body.appendChild(pop);
    }
    var tx = id('rk817ApTxt');
    if (tx) tx.textContent = '아직 안 읽은 공지가 ' + n + '건 있어요. 지금 확인할까요?';
    pop.hidden = false;
    return true;
  }

  function bindTv() {
    var panel = id('tvPanel');
    if (panel && !panel.__rk817Obs) {
      panel.__rk817Obs = 1;
      try { new MutationObserver(function () { decorateTvPanel(); }).observe(panel, { childList: true }); } catch (e) {}
    }
    var tabs = id('tvTabs');
    if (tabs) {
      /* 탭 클릭 후 잠금/해제 표시·패널 장식은 옵저버가 처리하지만, 클릭 직후에도 한 번 더 */
      if (!tabs.__rk817Bind) { tabs.__rk817Bind = 1; tabs.addEventListener('click', function () { setTimeout(function () { decorateTvPanel(); }, 0); }); }
    }
    var notice = id('tvNotice');
    if (notice && !notice.__rk817Obs) {
      notice.__rk817Obs = 1;
      try {
        new MutationObserver(function () {
          if (!S && tvList('urgent').length > 0 && !(window.__talkTv && window.__talkTv.cast)) {
            var tx = id('tvNoticeTxt'), bd = id('tvNoticeBadge');
            var mask = '🔒 정회원 전용 · 긴급공지 ' + tvList('urgent').length + '건 (코드로 열람)';
            if (tx && tx.textContent !== mask) tx.textContent = mask;
            if (bd && bd.textContent !== '정회원 전용') bd.textContent = '정회원 전용';
          }
        }).observe(notice, { childList: true, subtree: true, characterData: true });
      } catch (e) {}
    }
  }

  /* ══ ③ 비밀방 — 입장 코드 화면 ════════════════════════════════════════════════ */
  function ensureEntry() {
    var el = id('rk817Entry');
    if (el) return el;
    el = document.createElement('div'); el.id = 'rk817Entry'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '비밀방 — 900-렉카연대 정회원 밴드 초대 코드 입장');
    el.innerHTML = '<div class="rk817-en-card"><button type="button" class="rk817-en-x" id="rk817EntryX" aria-label="닫기">✕</button>'
      + '<div class="rk817-en-ic" aria-hidden="true">🔒</div>'
      + '<b class="rk817-en-ttl">비밀방</b>'
      + '<span class="rk817-en-sub">900-렉카연대 정회원 밴드 · 연대장 초대 전용</span>'
      + '<div id="rk817EntryBody"></div>'
      + '<div class="rk817-en-demo">미리보기 데모 코드 — 연대장 <b>9009</b> · 정회원 <b>9000~9003</b></div>'
      + '</div>';
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk817EntryX')) { closeSecret(false); return; }
      if (t.closest('#rk817Go')) { entrySubmitCode(); return; }
      if (t.closest('#rk817Resume')) { resumeSession(); return; }
      if (t.closest('#rk817InvJoin')) { entrySubmitInvite(); return; }
    });
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return; var t = e.target; if (!t) return;
      if (t.id === 'rk817Code') { e.preventDefault(); entrySubmitCode(); }
      else if (t.id === 'rk817InvName') { e.preventDefault(); entrySubmitInvite(); }
    });
    document.body.appendChild(el);
    return el;
  }
  function renderEntry() {
    var body = id('rk817EntryBody'); if (!body) return;
    var errLine = '<div class="rk817-en-err" id="rk817Err" hidden></div>';
    if (ENTRY.mode === 'invite') {
      body.innerHTML = '<div class="rk817-en-body">'
        + '<div class="rk817-en-inv-hd">🎟️ 정회원 초대</div>'
        + '<div class="rk817-en-inv-code">초대 코드 ' + esc(ENTRY.invite || '') + '</div>'
        + '<p class="rk817-en-hint">연대장님이 보낸 1회용 초대 링크예요. 이름과 차급을 넣으면 바로 등록·입장해요.</p>'
        + '<input id="rk817InvName" type="text" maxlength="12" autocomplete="off" placeholder="이름 (예: 홍길동)" aria-label="이름">'
        + '<select id="rk817InvGrade" aria-label="차급"><option value="소형">소형</option><option value="대형">대형</option></select>'
        + '<button type="button" class="rk817-en-go" id="rk817InvJoin">초대 등록하고 입장</button>'
        + errLine + '</div>';
    } else {
      body.innerHTML = '<div class="rk817-en-body">'
        + '<input id="rk817Code" type="text" inputmode="numeric" maxlength="16" autocomplete="off" placeholder="초대 코드 (예: 9009)" aria-label="정회원 초대 코드">'
        + '<button type="button" class="rk817-en-go" id="rk817Go">입장</button>'
        + (S ? '<button type="button" class="rk817-en-alt" id="rk817Resume">저장된 ' + (S.role === 'leader' ? '연대장' : S.name) + '(으)로 이어서 입장</button>' : '')
        + errLine
        + '<p class="rk817-en-hint">초대 링크(?invite=코드)로 접속하면 자동 등록 화면이 열려요.</p>'
        + '</div>';
    }
  }
  function showEntryErr(msg) {
    var er = id('rk817Err'); if (er) { er.textContent = msg || ''; er.hidden = !msg; }
    try { window.__rk817aEntryErr = msg || ''; } catch (e) {}
  }
  function openEntry(opts) {
    opts = opts || {};
    ENTRY.mode = opts.mode === 'invite' ? 'invite' : 'code';
    ENTRY.invite = String(opts.invite || '');
    var el = ensureEntry(); renderEntry();
    el.hidden = false; showEntryErr('');
    try { window.rkHistPushFn && window.rkHistPushFn('rk817a-secret', function () { closeSecret(true); }); } catch (e) {}
    try { window.__rk817aEntry = { open: true, mode: ENTRY.mode, invite: ENTRY.invite, at: now() }; } catch (e1) {}
    return true;
  }
  function entrySubmitCode() {
    var inp = id('rk817Code'); var code = clean(inp ? inp.value : '');
    var r = tryLogin(code);
    if (!r.ok) { showEntryErr(r.err); return false; }
    finishEntryLogin(r, code);
    return true;
  }
  function entrySubmitInvite() {
    var nm = clean((id('rk817InvName') || {}).value || '');
    var gd = (id('rk817InvGrade') || {}).value || '소형';
    if (!nm) { showEntryErr('이름을 적어 주세요.'); return false; }
    var code = clean(ENTRY.invite);
    var r = tryLogin(code);
    var knownInv = (ST.invites || []).filter(function (x) { return String(x.code).toUpperCase() === code.toUpperCase(); })[0];
    if (knownInv && knownInv.used) { showEntryErr('이미 사용된 1회용 초대 코드예요.'); return false; }
    if (r.ok && r.invite) { var mid = newInviteMember(r.invite, nm, gd); startSession('member', mid, code); }
    else if (r.ok && r.role === 'leader') { startSession('leader', '', code); }
    else if (r.ok && r.role === 'member') { startSession('member', r.mid, code); }
    else {
      /* 미리보기: 이 기기에 없는 다른 기기 초대 코드도 예시로 등록 허용 */
      if (!code || code.length < 4) { showEntryErr('초대 코드가 올바르지 않아요.'); return false; }
      var invx = { code: code, used: false };
      var midx = newInviteMember(invx, nm, gd); startSession('member', midx, code);
    }
    var el = id('rk817Entry'); if (el) el.hidden = true;
    openSecret();
    return true;
  }
  function finishEntryLogin(r, code) {
    if (r.invite) { var mid = newInviteMember(r.invite, r.invite.name || '초대 회원', r.invite.grade || '소형'); startSession('member', mid, code); }
    else if (r.role === 'leader') startSession('leader', '', code);
    else startSession('member', r.mid, code);
    var el = id('rk817Entry'); if (el) el.hidden = true;
    openSecret();
  }
  function resumeSession() {
    if (!S) return;
    if (S.role === 'member') { var m = memberById(S.mid); if (!m || m.blocked) { showEntryErr('차단된 회원이에요. 연대장에게 문의하세요.'); return; } }
    var el = id('rk817Entry'); if (el) el.hidden = true;
    openSecret();
  }

  /* ══ ③ 비밀방 — 본체 ══════════════════════════════════════════════════════════ */
  function ensureSecret() {
    var el = id('rk817Secret');
    if (el) return el;
    el = document.createElement('div'); el.id = 'rk817Secret'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '비밀방 — 900-렉카연대 정회원 밴드');
    el.innerHTML = '<div class="rk817-hd">'
      + '<button type="button" class="rk817-icon" id="rk817Close" aria-label="비밀방 닫기">✕</button>'
      + '<div class="rk817-ttl"><b>🔒 900-렉카연대 정회원 밴드</b><span id="rk817Who"></span></div>'
      + '<button type="button" class="rk817-hbtn" id="rk817InviteTop" hidden>＋ 회원 초대</button>'
      + '</div>'
      + '<div class="rk817-tabbar" id="rk817Tabs" role="tablist" aria-label="비밀방 메뉴">'
      + '<button type="button" class="rk817-tab on" role="tab" data-rk817tab="chat" aria-selected="true">💬 1:1 정산 톡</button>'
      + '<button type="button" class="rk817-tab" role="tab" data-rk817tab="fee" aria-selected="false">💳 정보료</button>'
      + '<button type="button" class="rk817-tab" role="tab" data-rk817tab="manage" id="rk817TabManage" aria-selected="false">👥 회원 관리</button>'
      + '</div>'
      + '<div class="rk817-main" id="rk817Main"></div>'
      + '<div class="rk817-foot" id="rk817Foot"><span>미리보기 예시 데이터 · 이 기기 화면에서만 저장됩니다(실서버 다중 회원 동기화·문자 알림은 다음 단계 연결).</span></div>'
      + '<div class="rk817-sheet" id="rk817Sheet" hidden><div class="rk817-sheet-card" id="rk817SheetCard"></div></div>'
      + '<div class="rk817-toast" id="rk817Toast" hidden></div>';
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk817Close')) { closeSecret(false); return; }
      if (t.closest('#rk817RoomBack')) { backToList(false); return; }
      if (t.closest('#rk817Sheet') && !t.closest('.rk817-sheet-card')) { hideSheet(); return; }
      if (t.closest('#rk817InviteTop')) { makeInvite(); return; }
      var tab = t.closest('.rk817-tab');
      if (tab && tab.getAttribute('data-rk817tab')) { switchTab(tab.getAttribute('data-rk817tab')); return; }
      var op = t.closest('[data-rk817-open]');
      if (op) { openRoom(op.getAttribute('data-rk817-open'), op.getAttribute('data-rk817-focus') || ''); return; }
      var b = t.closest('[data-rk817-act]');
      if (b) { secretAction(b.getAttribute('data-rk817-act'), b); return; }
    });
    el.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'rk817Q') { TK.q = t.value; applySearch(); return; }
      if (t.getAttribute && t.getAttribute('data-rk817-feeinput')) {
        var mid = t.getAttribute('data-rk817-feeinput');
        var show = id('rk817FeeShow_' + mid);
        if (show) show.textContent = '-' + won(amtOf(t.value));
        return;
      }
      if (t.id === 'rk817ComposeAmt') {
        var prev = id('rk817FeePrev'); if (prev) prev.textContent = '수수료 10% -' + won(Math.round(amtOf(t.value) * 0.1));
      }
    });
    document.body.appendChild(el);
    return el;
  }
  var toastTimer = 0;
  function toast(msg) {
    var el = id('rk817Toast'); if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 2200);
    try { window.__rk817aToast = { msg: msg, at: now() }; } catch (e) {}
  }
  function showSheet(htmlStr) { var sh = id('rk817Sheet'), c = id('rk817SheetCard'); if (!sh || !c) return; c.innerHTML = htmlStr; sh.hidden = false; }
  function hideSheet() { var sh = id('rk817Sheet'); if (sh) sh.hidden = true; }

  function openSecret() {
    ensureSecret();
    if (!S) return;
    var el = id('rk817Secret'); el.hidden = false;
    if (!TK.tab) TK.tab = 'chat';
    if (S.role !== 'leader' && TK.tab === 'manage') TK.tab = 'chat';
    TK.room = null; TK.q = ''; TK.compose = null; TK.feeEdit = null;
    hideSheet();
    try { window.rkHistPushFn && window.rkHistPushFn('rk817a-secret', function () { closeSecret(true); }); } catch (e) {}
    renderSecret();
    try { window.__rk817aSecret = { open: true, role: S.role, mid: S.mid, at: now() }; } catch (e1) {}
  }
  function closeSecret(silent) {
    var el = id('rk817Secret'), en = id('rk817Entry');
    if (el) el.hidden = true;
    if (en) en.hidden = true;
    TK.room = null; TK.compose = null; TK.feeEdit = null; hideSheet();
    if (!silent) {
      try { window.rkHistWithdraw && window.rkHistWithdraw('rk817a-chat'); } catch (e0) {}
      try { window.rkHistWithdraw && window.rkHistWithdraw('rk817a-secret'); } catch (e1) {}
    }
    try { window.__rk817aSecret = { open: false, at: now() }; } catch (e2) {}
    updateRekki();
  }
  function switchTab(k) {
    if (k === 'manage' && !(S && S.role === 'leader')) return;
    if (TK.room) { TK.room = null; try { window.rkHistWithdraw && window.rkHistWithdraw('rk817a-chat'); } catch (e) {} }
    TK.tab = k; TK.compose = null; TK.feeEdit = null;
    renderSecret();
  }
  function openRoom(mid, focus) {
    if (!S) return;
    var m = memberById(mid); if (!m) return;
    if (S.role !== 'leader' && S.mid !== mid) { toast('본인 1:1 톡만 열람할 수 있어요.'); return; }
    TK.tab = 'chat'; TK.room = mid; TK.compose = null; TK.focus = focus || '';
    try { window.rkHistPushFn && window.rkHistPushFn('rk817a-chat', function () { backToList(true); }); } catch (e) {}
    renderSecret();
    if (focus) { var el = document.querySelector('#rk817Thread [data-msgid="' + focus + '"]'); if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center' }); } catch (e0) {} } }
  }
  function backToList(silent) {
    TK.room = null; TK.compose = null;
    if (!silent) { try { window.rkHistWithdraw && window.rkHistWithdraw('rk817a-chat'); } catch (e) {} }
    if (S) renderSecret();
  }

  function visibleMembers() {
    loadBand();
    var arr = (S.role === 'leader') ? ST.members.slice() : ST.members.filter(function (m) { return m.id === S.mid; });
    return arr.map(function (m, i) { return { m: m, i: i, p: memberPending(m.id).length }; })
      .sort(function (a, b) { var pa = a.p > 0 ? 0 : 1, pb = b.p > 0 ? 0 : 1; if (pa !== pb) return pa - pb; return a.i - b.i; })
      .map(function (x) { return x.m; });
  }
  function pendText(msg) {
    if (msg.kind === 'charge') return '🔴 입금 확인 대기 +' + won(msg.amount);
    var fee = (msg.fee != null) ? msg.fee : Math.round((Number(msg.amount) || 0) * 0.1);
    return '🔴 완료 확인 대기 · ' + won(msg.amount) + ' 완료 · 수수료 -' + won(fee);
  }
  function chatListHtml() {
    var h = '';
    h += '<div class="rk817-search"><span aria-hidden="true">🔍</span><input id="rk817Q" type="search" placeholder="회원 검색 — 이름 · 호수 · 지역 · 차급" aria-label="회원 검색" value="' + esc(TK.q) + '"></div>';
    var pend = (S.role === 'leader') ? allPending() : memberPending(S.mid).map(function (msg) { return { mid: S.mid, m: memberById(S.mid), msg: msg }; });
    var pt = (S.role === 'leader') ? '🔴 미확인 대기 건' : '🔴 내 확인 대기';
    h += '<div class="rk817-sechd"><b>' + pt + '</b><span class="rk817-cnt" id="rk817PendCnt">' + pend.length + '건</span></div>';
    if (!pend.length) {
      h += '<div class="rk817-card rk817-empty">🎉 미확인 대기 건이 없어요 — 모두 확인 완료!</div>';
    } else {
      h += pend.map(function (p) {
        var kindTxt = (p.msg.kind === 'charge') ? '＋ 충전 요청' : '🚚 출동 완료';
        return '<button type="button" class="rk817-pendcard" data-rk817-open="' + esc(p.mid) + '" data-rk817-focus="' + esc(p.msg.id) + '" aria-label="' + esc(p.m.name + ' ' + kindTxt + ' — 바로 확인') + '">'
          + '<span class="rk817-pc-tx"><b>' + esc(p.m.name) + ' (' + esc(p.m.grade) + ') · ' + kindTxt + '</b><span>' + esc(pendText(p.msg)) + '</span></span>'
          + '<span class="rk817-pc-go">바로 확인 ›</span></button>';
      }).join('');
    }
    var list = visibleMembers();
    h += '<div class="rk817-sechd"><b>' + (S.role === 'leader' ? '회원 1:1 정산 톡' : '내 1:1 정산 톡') + ' <span id="rk817RowCnt">(' + list.length + ')</span></b></div>';
    h += '<div id="rk817Rows">';
    if (!list.length) h += '<div class="rk817-card rk817-empty">검색 결과가 없어요.</div>';
    else list.forEach(function (m) { h += rowHtml(m); });
    h += '</div>';
    return h;
  }
  function rowHtml(m) {
    var isWait = memberPending(m.id).length > 0;
    var key = (m.no + ' ' + (m.area || '') + ' ' + m.name + ' ' + m.grade).toLowerCase();
    return '<button type="button" class="rk817-row' + (isWait ? ' is-wait' : '') + '" data-rk817-open="' + esc(m.id) + '" data-rk817-search="' + esc(key) + '" aria-label="' + esc(m.name + ' ' + m.grade + ' — ' + (isWait ? '대기' : '확인')) + '">'
      + '<span class="rk817-av" style="background:' + esc(m.hue || '#7dd3fc') + '" aria-hidden="true">' + esc(String(m.name || '?').slice(0, 1)) + '</span>'
      + '<span class="rk817-r-tx">'
      + '<span class="rk817-r-top"><span class="rk817-r-nm">' + esc(m.no + ' ' + (m.area ? m.area + ' ' : '') + m.name) + '</span><span class="rk817-bdg grade' + (m.grade === '대형' ? ' big' : '') + '">' + esc(m.grade) + '</span></span>'
      + '<span class="rk817-r-sub">' + esc(m.last || '') + '</span>'
      + '<span class="rk817-r-bal ' + (m.balance < 0 ? 'neg' : 'pos') + '">잔액 ' + esc(won(m.balance)) + (m.balance < 0 ? ' · 🔴 미납' : '') + '</span>'
      + '</span>'
      + '<span class="rk817-bdg ' + (isWait ? 'wait' : 'ok') + '">' + (isWait ? '🔴 대기' : '🟢 확인') + '</span>'
      + '</button>';
  }
  function applySearch() {
    var q = clean(TK.q).toLowerCase(), n = 0;
    $$('#rk817Rows .rk817-row').forEach(function (r) {
      var hay = String(r.getAttribute('data-rk817-search') || '');
      var show = !q || hay.indexOf(q) >= 0;
      r.hidden = !show; if (show) n++;
    });
    var c = id('rk817RowCnt'); if (c) c.textContent = '(' + n + ')';
    try { window.__rk817aSearch = { q: TK.q, shown: n }; } catch (e) {}
  }

  function msgHtml(m, msg) {
    if (msg.kind === 'text' || msg.kind === 'fee') {
      if (msg.from === 'sys' || msg.kind === 'fee') return '<div class="rk817-msg sys">' + esc(msg.text || '') + '</div>';
      return '<div class="rk817-msg ' + (msg.from === 'leader' ? 'leader' : 'member') + '">' + esc(msg.text || '') + '<span class="rk817-at">' + esc(msg.at || '') + '</span></div>';
    }
    if (msg.kind === 'receipt') return '<div class="rk817-msg sys">' + esc(msg.text || '') + '</div>';
    if (msg.kind === 'charge') {
      var pend = msg.state === 'pending', done = msg.state === 'done', hold = msg.state === 'hold';
      var h = '<div class="rk817-req' + (pend ? ' is-pending' : '') + (done ? ' is-done' : '') + '" data-msgid="' + esc(msg.id) + '">'
        + '<div class="rk817-req-hd"><b>＋ 충전 요청</b><em>' + esc(msg.text || (wonPlain(msg.amount) + '원 입금했습니다')) + '</em></div>';
      if (pend || hold) {
        h += '<div class="rk817-pend-tx">' + (hold ? '⚪ 보류 · ' : '') + '🔴 입금 확인 대기 +' + esc(won(msg.amount)) + '</div>';
        if (S.role === 'leader') {
          h += '<div class="rk817-req-btns"><button type="button" class="rk817-btn ok" data-rk817-act="okcharge" data-mid="' + esc(m.id) + '" data-msg="' + esc(msg.id) + '">✅ 확인</button>'
            + '<button type="button" class="rk817-btn" data-rk817-act="hold" data-mid="' + esc(m.id) + '" data-msg="' + esc(msg.id) + '">보류</button></div>';
        } else {
          h += '<div class="rk817-req-btns"><span class="rk817-bdg hold">연대장 확인 대기 중…</span></div>';
        }
      } else if (done) {
        h += '<div class="rk817-ok-tx">🟢 충전 확인 완료 +' + esc(won(msg.amount)) + ' · 잔액 ' + esc(won(msg.balAfter != null ? msg.balAfter : m.balance)) + '</div>';
      }
      return h + '</div>';
    }
    if (msg.kind === 'complete') {
      var pendc = msg.state === 'pending', donec = msg.state === 'done', holdc = msg.state === 'hold';
      var fee = (msg.fee != null) ? msg.fee : Math.round((Number(msg.amount) || 0) * 0.1);
      var hc = '<div class="rk817-req' + (pendc ? ' is-pending' : '') + (donec ? ' is-done' : '') + '" data-msgid="' + esc(msg.id) + '">'
        + '<div class="rk817-req-hd"><b>🚚 출동 완료 · 금액 입력</b><em>' + esc(won(msg.amount)) + ' 완료</em></div>'
        + '<div class="rk817-req-line">기본 수수료 10% = <span class="rk817-money">-' + esc(won(fee)) + '</span></div>';
      if (pendc || holdc) {
        if (S.role === 'leader') {
          hc += '<div class="rk817-feeedit"><span>차감액 직접 수정</span><input type="text" inputmode="numeric" data-rk817-feeinput="' + esc(msg.id) + '" value="' + Math.round(fee) + '" aria-label="차감액 직접 수정"><b id="rk817FeeShow_' + esc(msg.id) + '">-' + esc(won(fee)) + '</b></div>';
          hc += '<div class="rk817-pend-tx">' + (holdc ? '⚪ 보류 · ' : '') + '🔴 완료 확인 대기 · 차감 -' + esc(won(fee)) + '</div>';
          hc += '<div class="rk817-req-btns"><button type="button" class="rk817-btn ok" data-rk817-act="okcomplete" data-mid="' + esc(m.id) + '" data-msg="' + esc(msg.id) + '">✅ 완료 확인</button>'
            + '<button type="button" class="rk817-btn" data-rk817-act="hold" data-mid="' + esc(m.id) + '" data-msg="' + esc(msg.id) + '">보류</button></div>';
        } else {
          hc += '<div class="rk817-pend-tx">' + (holdc ? '⚪ 보류 · ' : '') + '🔴 완료 확인 대기 · 예상 차감 -' + esc(won(fee)) + '</div>'
            + '<div class="rk817-req-btns"><span class="rk817-bdg hold">연대장 확인 대기 중…</span></div>';
        }
      } else if (donec) {
        hc += '<div class="rk817-ok-tx">🟢 완료 확인 · 수수료 -' + esc(won(msg.fee != null ? msg.fee : fee)) + ' · 잔액 ' + esc(won(msg.balAfter != null ? msg.balAfter : m.balance)) + '</div>';
      }
      return hc + '</div>';
    }
    return '';
  }
  function roomHtml(mid) {
    var m = memberById(mid); if (!m) return '<div class="rk817-empty">회원을 찾을 수 없어요.</div>';
    if (S.role !== 'leader' && S.mid !== mid) return '<div class="rk817-empty">본인 1:1 톡만 열람할 수 있어요.</div>';
    var msgs = threadsOf(mid); var pend = memberPending(mid);
    var neg = m.balance < 0;
    var h = '<div class="rk817-room">'
      + '<div class="rk817-room-hd">'
      + '<button type="button" class="rk817-icon" id="rk817RoomBack" aria-label="1:1 목록으로 돌아가기">‹</button>'
      + '<div class="rk817-rh-tx"><b>' + esc(m.no + ' ' + m.name + (m.area ? ' · ' + m.area : '')) + '</b><span>' + esc(m.grade) + ' · ' + (pend.length ? ('🔴 확인 대기 ' + pend.length + '건') : '🟢 확인 완료') + '</span></div>'
      + '<div class="rk817-balpill' + (neg ? ' neg' : '') + '" id="rk817BalPill"><b id="rk817Bal">잔액 ' + esc(won(m.balance)) + '</b><span id="rk817BalSub">' + (neg ? '🔴 미납' : '🟢 정상') + '</span></div>'
      + '</div>'
      + '<div class="rk817-thread" id="rk817Thread">';
    msgs.forEach(function (msg) { h += msgHtml(m, msg); });
    h += '</div><div class="rk817-compose-wrap"><div class="rk817-compose">'
      + '<button type="button" class="rk817-btn pri" data-rk817-act="compose" data-kind="charge">＋ 충전 요청</button>'
      + '<button type="button" class="rk817-btn" data-rk817-act="compose" data-kind="complete">🚚 출동 완료 · 금액 입력</button>'
      + '</div>';
    if (TK.compose) {
      var ch = TK.compose === 'charge';
      h += '<div class="rk817-compose-form" id="rk817ComposeForm">'
        + '<span class="rk817-cf-hint">' + (ch ? '입금 금액' : '출동 금액') + '</span>'
        + '<input id="rk817ComposeAmt" type="text" inputmode="numeric" value="150000" aria-label="' + (ch ? '입금 금액' : '출동 금액') + '">'
        + (ch ? '' : '<span class="rk817-cf-hint" id="rk817FeePrev">수수료 10% -15,000원</span>')
        + '<button type="button" class="rk817-btn pri" data-rk817-act="sendreq" data-kind="' + TK.compose + '">보내기</button>'
        + '<button type="button" class="rk817-btn" data-rk817-act="composecancel">취소</button>'
        + '</div>';
    }
    h += '</div></div>';
    return h;
  }

  function feeHtml() {
    var half = TK.feeHalf === 'h2' ? 'h2' : 'h1';
    var h = '';
    h += '<div class="rk817-chips" role="tablist" aria-label="정보료 기간">'
      + '<button type="button" class="rk817-chip' + (half === 'h1' ? ' on' : '') + '" data-rk817-act="feehalf" data-half="h1">2026 상반기</button>'
      + '<button type="button" class="rk817-chip' + (half === 'h2' ? ' on' : '') + '" data-rk817-act="feehalf" data-half="h2">2026 하반기</button>'
      + '</div>';
    h += '<div class="rk817-card rk817-fee-rate">정보료 기준 — <b>대형</b> 월 60,000 × 6개월 = <b>360,000원</b> · <b>소형</b> 월 35,000 × 6개월 = <b>210,000원</b><br>'
      + (half === 'h1' ? '상반기 매출 <b>0원</b>이면 면책(0원) 추천 · 매출이 있으면 부과 추천'
        : '하반기 매출이 많으면 부과 추천 — <b>다음 해 상반기 기준</b>으로 자동 반영') + '</div>';
    var filt = TK.feeFilter || 'all';
    h += '<div class="rk817-chips" role="group" aria-label="완납·미납 필터">'
      + [['all', '전체'], ['paid', '🟢 완납'], ['unpaid', '🔴 미납']].map(function (x) {
        return '<button type="button" class="rk817-chip' + (filt === x[0] ? ' on' : '') + '" data-rk817-act="feefilter" data-f="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>';
    loadBand();
    var members = (S.role === 'leader') ? ST.members.slice() : [memberById(S.mid)].filter(Boolean);
    var all = members.map(function (m) { return m; });
    var paidN = all.filter(function (m) { return !!m.fee[half].paid; }).length;
    var due = all.reduce(function (s, m) { return s + (m.fee[half].paid ? 0 : Number(m.fee[half].amount) || 0); }, 0);
    h += '<div class="rk817-fee-rate" id="rk817FeeSum"><b>' + (half === 'h1' ? '2026 상반기' : '2026 하반기') + '</b> · 🟢 완납 ' + paidN + '명 · 🔴 미납 ' + (all.length - paidN) + '명 · 미납 합계 <b>' + won(due) + '</b></div>';
    var rows = all.filter(function (m) {
      var paid = !!m.fee[half].paid; if (filt === 'paid') return paid; if (filt === 'unpaid') return !paid; return true;
    });
    if (!rows.length) h += '<div class="rk817-card rk817-empty">조건에 맞는 회원이 없어요.</div>';
    rows.forEach(function (m) { h += feeCardHtml(m, half); });
    return h;
  }
  function feeCardHtml(m, half) {
    var f = m.fee[half] || { dec: '면책', amount: 0, paid: true };
    var rec = feeRec(m, half);
    var paidTxt = f.paid ? '🟢 완납' : '🔴 미납';
    var decTxt = f.dec === '면책' ? '면책(0원)' : (f.dec === '조정' ? '금액 직접 조정' : '전액 부과');
    var h = '<div class="rk817-card rk817-fcard" data-feecard="' + esc(m.id) + '" data-half="' + half + '">'
      + '<div class="rk817-fc-top"><span class="rk817-fc-nm">' + esc(m.name) + '</span><span class="rk817-bdg grade' + (m.grade === '대형' ? ' big' : '') + '">' + esc(m.grade) + '</span>'
      + '<span class="rk817-bdg ' + (f.paid ? 'ok' : 'wait') + '" data-rk817-paidb="' + esc(m.id) + '">' + paidTxt + '</span></div>'
      + '<div class="rk817-fc-rec">' + (half === 'h1' ? '상반기' : '하반기') + ' 매출 <b>' + esc(won((m.sales || {})[half] || 0)) + '</b> · 자동 추천 <b>' + esc(rec.txt) + '</b></div>'
      + '<div class="rk817-fc-now">결정 <span class="rk817-amt" id="rk817FeeAmt_' + esc(m.id) + '">' + esc(won(f.amount)) + '</span>'
      + '<span class="rk817-bdg ' + (f.dec === '면책' ? 'ok' : 'grade') + '" data-rk817-decb="' + esc(m.id) + '">' + esc(decTxt) + '</span></div>';
    if (S.role === 'leader') {
      h += '<div class="rk817-fc-btns">'
        + '<button type="button" class="rk817-btn sm" data-rk817-act="feedec" data-mid="' + esc(m.id) + '" data-half="' + half + '" data-dec="부과">전액 부과</button>'
        + '<button type="button" class="rk817-btn sm" data-rk817-act="feedec" data-mid="' + esc(m.id) + '" data-half="' + half + '" data-dec="면책">전액 면책(0원)</button>'
        + '<button type="button" class="rk817-btn sm" data-rk817-act="feedec" data-mid="' + esc(m.id) + '" data-half="' + half + '" data-dec="조정">금액 직접 조정</button>'
        + '<button type="button" class="rk817-btn sm' + (f.paid ? ' ok' : '') + '" data-rk817-act="feepaid" data-mid="' + esc(m.id) + '" data-half="' + half + '">' + (f.paid ? '미납으로' : '완납 처리') + '</button>'
        + '</div>';
      if (TK.feeEdit && TK.feeEdit.mid === m.id && TK.feeEdit.half === half) {
        h += '<div class="rk817-fc-edit"><input id="rk817FeeEditIn" type="text" inputmode="numeric" value="' + Math.round(Number(f.amount) || 0) + '" aria-label="금액 직접 조정">'
          + '<button type="button" class="rk817-btn sm pri" data-rk817-act="feeapply" data-mid="' + esc(m.id) + '" data-half="' + half + '">적용</button></div>';
      }
    }
    return h + '</div>';
  }

  function manageHtml() {
    if (!S || S.role !== 'leader') return '<div class="rk817-empty">연대장만 볼 수 있는 관리 화면이에요.</div>';
    loadBand();
    var h = '<div class="rk817-sechd"><b>👥 회원 관리 (' + ST.members.length + '명)</b><span class="rk817-cnt" style="background:rgba(56,189,248,.16);border-color:rgba(125,211,252,.5);color:#bae6fd">연대장 전용</span></div>';
    ST.members.forEach(function (m) {
      h += '<div class="rk817-card rk817-mrow' + (m.blocked ? ' is-blocked' : '') + '" data-mrow="' + esc(m.id) + '">'
        + '<span class="rk817-av" style="background:' + esc(m.hue || '#7dd3fc') + '" aria-hidden="true">' + esc(String(m.name || '?').slice(0, 1)) + '</span>'
        + '<span class="rk817-r-tx"><span class="rk817-r-nm">' + esc(m.no + ' ' + (m.area ? m.area + ' ' : '') + m.name) + ' <span class="rk817-bdg grade' + (m.grade === '대형' ? ' big' : '') + '">' + esc(m.grade) + '</span></span>'
        + '<span class="rk817-r-sub">잔액 ' + esc(won(m.balance)) + (m.blocked ? ' · 🚫 차단됨(즉시 퇴장)' : ' · 🔓 정상') + '</span></span>'
        + '<button type="button" class="rk817-btn sm ' + (m.blocked ? '' : 'warn') + '" data-rk817-act="block" data-mid="' + esc(m.id) + '">' + (m.blocked ? '차단 해제' : '접속 차단') + '</button>'
        + '</div>';
    });
    h += '<div class="rk817-sechd"><b>＋ 회원 초대</b></div>'
      + '<button type="button" class="rk817-btn pri" id="rk817MakeInvite" data-rk817-act="invite">＋ 회원 초대 (1회용 코드·링크 발급)</button>';
    var invs = (ST.invites || []).slice().reverse();
    if (invs.length) {
      h += invs.map(function (iv) {
        return '<div class="rk817-card" data-invrow="' + esc(iv.code) + '"><div class="rk817-fc-top"><span class="rk817-fc-nm">' + esc(iv.code) + '</span>'
          + '<span class="rk817-bdg ' + (iv.used ? 'hold' : 'ok') + '">' + (iv.used ? '사용됨' : '사용 가능') + '</span></div>'
          + '<div class="rk817-sh-note">' + esc('talk.html?invite=' + iv.code) + '</div></div>';
      }).join('');
    } else {
      h += '<div class="rk817-card rk817-empty">아직 발급한 초대 코드가 없어요.</div>';
    }
    h += '<div class="rk817-card rk817-sh-note">🔒 차단한 회원은 이 기기에서 즉시 퇴장·재입장 차단돼요.<br>📨 미열람 회원 문자 알림은 솔라피 1599-4984 심사 승인 후 연동 예정이에요.<br>🧪 미리보기 — 초대·차단 기록은 이 기기에만 저장(실서버 동기화는 다음 단계).</div>';
    return h;
  }
  function makeInvite() {
    loadBand();
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    var code = 'RK817-' + s;
    var inv = { code: code, at: now(), used: false };
    ST.invites = ST.invites || []; ST.invites.push(inv);
    saveBand();
    showInviteSheet(inv);
    try { window.__rk817aInvite = { code: code, link: inviteLink(code), at: now() }; } catch (e) {}
    renderSecret();
    return inv;
  }
  function inviteLink(code) { try { return location.origin + location.pathname + '?invite=' + encodeURIComponent(code); } catch (e) { return 'talk.html?invite=' + code; } }
  function showInviteSheet(inv) {
    showSheet('<div class="rk817-sh-hd"><b>＋ 회원 초대 — 1회용 코드</b><button type="button" class="rk817-btn sm" data-rk817-act="closesheet">닫기</button></div>'
      + '<div class="rk817-code-big" id="rk817InviteCode">' + esc(inv.code) + '</div>'
      + '<div class="rk817-sh-note">회원에게 이 코드 또는 초대 링크를 보내세요 — 1회 입장 후 자동 소진돼요.</div>'
      + '<div class="rk817-link" id="rk817InviteLink">' + esc(inviteLink(inv.code)) + '</div>'
      + '<div class="rk817-sh-row"><button type="button" class="rk817-btn pri" data-rk817-act="copyinvite" data-code="' + esc(inv.code) + '">복사 (링크)</button>'
      + '<button type="button" class="rk817-btn" data-rk817-act="copyinvite" data-code="' + esc(inv.code) + '" data-only="1">코드만 복사</button></div>'
      + '<div class="rk817-sh-note">🧪 미리보기 — 이 기기 브라우저에만 저장 · 실서버 초대 검증은 다음 단계</div>');
  }
  function copyText(txt, okMsg) {
    var done = function () { toast(okMsg || '복사했어요'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
      } else { fallbackCopy(txt); done(); }
    } catch (e) { fallbackCopy(txt); done(); }
  }
  function fallbackCopy(txt) {
    try { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); } catch (e) {}
  }

  function secretAction(act, el) {
    loadBand();
    var mid = el.getAttribute('data-mid'), m = mid ? memberById(mid) : null;
    var msgid = el.getAttribute('data-msg'), half = el.getAttribute('data-half');
    if (act === 'closesheet') { hideSheet(); return; }
    if (act === 'copyinvite') { var c = el.getAttribute('data-code') || ''; copyText(el.getAttribute('data-only') ? c : inviteLink(c), '복사했어요'); return; }
    if (act === 'invite') { makeInvite(); return; }
    if (act === 'compose') { TK.compose = el.getAttribute('data-kind') || 'charge'; renderSecret(); return; }
    if (act === 'composecancel') { TK.compose = null; renderSecret(); return; }
    if (act === 'sendreq') {
      var amt = amtOf((id('rk817ComposeAmt') || {}).value || '');
      if (!(amt > 0)) { toast('금액을 숫자로 입력해 주세요.'); return; }
      var kind = el.getAttribute('data-kind') === 'complete' ? 'complete' : 'charge';
      if (!S || (S.role !== 'leader' && S.mid !== TK.room)) { toast('권한이 없어요.'); return; }
      var th = threadsOf(TK.room);
      var msg = { id: nid(), from: 'member', kind: kind, amount: amt, state: 'pending', text: kind === 'charge' ? (won(amt) + ' 입금했습니다') : (won(amt) + ' 완료'), at: hm() };
      if (kind === 'complete') msg.fee = Math.round(amt * 0.1);
      th.push(msg);
      if (m) m.last = kind === 'charge' ? (won(amt) + ' 입금했습니다') : (won(amt) + ' 완료');
      TK.compose = null; saveBand(); renderSecret();
      try { window.__rk817aLastReq = { mid: TK.room, msgId: msg.id, kind: kind, amount: amt }; } catch (e) {}
      return;
    }
    if (act === 'okcharge' || act === 'hold' || act === 'okcomplete') {
      if (!S || S.role !== 'leader') { toast('연대장만 확인할 수 있어요.'); return; }
      var msgs = threadsOf(mid); var msg2 = null;
      for (var i = 0; i < msgs.length; i++) if (msgs[i].id === msgid) { msg2 = msgs[i]; break; }
      if (!msg2 || !m) return;
      if (act === 'hold') { msg2.state = 'hold'; } else if (act === 'okcharge') {
        if (msg2.state !== 'done') {
          m.balance = Number(m.balance) + Number(msg2.amount);
          msg2.state = 'done'; msg2.balAfter = m.balance; msg2.doneAt = hm();
          m.last = '충전 확인 +' + won(msg2.amount);
          msgs.push({ id: nid(), from: 'sys', kind: 'receipt', text: '🟢 충전 확인 완료 · +' + won(msg2.amount) + ' · 잔액 ' + won(m.balance), at: hm() });
        }
      } else if (act === 'okcomplete') {
        if (msg2.state !== 'done') {
          var inp = document.querySelector('[data-rk817-feeinput="' + msgid + '"]');
          var fee = inp ? amtOf(inp.value) : (msg2.fee != null ? msg2.fee : Math.round(msg2.amount * 0.1));
          if (inp && !(fee >= 0)) fee = Math.round(msg2.amount * 0.1);
          msg2.fee = fee; msg2.state = 'done';
          m.balance = Number(m.balance) - fee; msg2.balAfter = m.balance; msg2.doneAt = hm();
          m.last = '출동 완료 ' + won(msg2.amount) + ' 확인';
          msgs.push({ id: nid(), from: 'sys', kind: 'receipt', text: '🟢 완료 확인 · 수수료 -' + won(fee) + ' · 잔액 ' + won(m.balance) + (m.balance < 0 ? ' · 🔴 미납' : ''), at: hm() });
        }
      }
      saveBand(); renderSecret();
      return;
    }
    if (act === 'feehalf') { TK.feeHalf = half === 'h2' ? 'h2' : 'h1'; TK.feeEdit = null; renderSecret(); return; }
    if (act === 'feefilter') { TK.feeFilter = el.getAttribute('data-f') || 'all'; renderSecret(); return; }
    if (act === 'feedec') {
      if (!S || S.role !== 'leader' || !m) return;
      var dec = el.getAttribute('data-dec'); var f = m.fee[half];
      if (dec === '부과') { f.dec = '부과'; f.amount = baseFee(m.grade); TK.feeEdit = null; }
      else if (dec === '면책') { f.dec = '면책'; f.amount = 0; f.paid = true; TK.feeEdit = null; }
      else { TK.feeEdit = { mid: mid, half: half }; }
      saveBand(); renderSecret();
      try { window.__rk817aFee = { mid: mid, half: half, dec: f.dec, amount: f.amount, paid: !!f.paid }; } catch (e) {}
      return;
    }
    if (act === 'feeapply') {
      if (!S || S.role !== 'leader' || !m) return;
      var inp2 = id('rk817FeeEditIn'); var v = amtOf(inp2 ? inp2.value : '');
      var f2 = m.fee[half];
      f2.dec = '조정'; f2.amount = v; TK.feeEdit = null;
      saveBand(); renderSecret();
      try { window.__rk817aFee = { mid: mid, half: half, dec: f2.dec, amount: f2.amount, paid: !!f2.paid }; } catch (e) {}
      return;
    }
    if (act === 'feepaid') {
      if (!S || S.role !== 'leader' || !m) return;
      var f3 = m.fee[half]; f3.paid = !f3.paid; saveBand(); renderSecret(); return;
    }
    if (act === 'block') {
      if (!S || S.role !== 'leader' || !m) return;
      setBlocked(m, !m.blocked);
      return;
    }
  }
  /* 접속 차단 토글 — 차단 즉시 그 회원 세션이면 퇴장 · 차단된 코드는 재입장 거부 */
  function setBlocked(m, on) {
    if (!m) return false;
    m.blocked = !!on; saveBand();
    try { window.__rk817aBlock = { mid: m.id, blocked: !!m.blocked, at: now() }; } catch (e0) {}
    if (m.blocked && S && S.role === 'member' && S.mid === m.id) {
      logout(); closeSecret(true);
      var en = ensureEntry(); renderEntry(); en.hidden = false; showEntryErr('연대장님이 접속을 차단했습니다.');
      try { window.__rk817aKicked = { mid: m.id, at: now() }; } catch (e1) {}
      return true;
    }
    if (S && id('rk817Secret') && !id('rk817Secret').hidden) renderSecret();
    toast(m.blocked ? (m.name + ' 접속을 차단했어요 · 즉시 퇴장') : (m.name + ' 차단을 해제했어요'));
    return true;
  }

  function renderSecret() {
    var root = id('rk817Secret'); if (!root || root.hidden) { updateRekki(); return; }
    if (!S) { closeSecret(true); return; }
    var who = id('rk817Who');
    if (who) who.textContent = S.role === 'leader' ? '연대장 모드 · 전체 회원 관리' : ('정회원 · ' + S.name + (S.grade ? ' (' + S.grade + ')' : ''));
    var invTop = id('rk817InviteTop'); if (invTop) invTop.hidden = !(S.role === 'leader');
    var tm = id('rk817TabManage'); if (tm) tm.hidden = !(S.role === 'leader');
    var tb = id('rk817Tabs'); if (tb) tb.hidden = !!TK.room;
    $$('#rk817Tabs .rk817-tab').forEach(function (b) {
      var on = b.getAttribute('data-rk817tab') === TK.tab;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var main = id('rk817Main'); if (!main) return;
    var hh = '';
    if (TK.tab === 'chat') hh = TK.room ? roomHtml(TK.room) : chatListHtml();
    else if (TK.tab === 'fee') hh = feeHtml();
    else hh = manageHtml();
    main.classList.toggle('rk817-nopad', TK.tab === 'chat' && !!TK.room);
    main.innerHTML = hh;
    if (TK.tab === 'chat' && !TK.room) { applySearch(); }
    if (TK.tab === 'chat' && TK.room) { var th = id('rk817Thread'); if (th) th.scrollTop = th.scrollHeight; }
    updateRekki();
    try {
      window.__rk817aView = { tab: TK.tab, room: TK.room, role: S.role, mid: S.mid, pending: S.role === 'leader' ? allPending().length : memberPending(S.mid).length };
    } catch (e) {}
  }

  /* ══ 입구 2 — 로고 3초 꾹 · 레키에게 «비밀방» 호출 ══════════════════════════════ */
  var LP = { t: 0, downAt: 0, fired: false };
  function bindLongPress() {
    var hb = id('homeBtn'); if (!hb || hb.__rk817Lp) return; hb.__rk817Lp = 1;
    function start(e) {
      try { if (e && e.button != null && e.button !== 0) return; } catch (e1) {}
      LP.downAt = now(); LP.fired = false;
      clearTimeout(LP.t);
      LP.t = setTimeout(function () {
        LP.t = 0; if (now() - LP.downAt < 2900) return;
        LP.fired = true;
        try { if (navigator.vibrate) navigator.vibrate(30); } catch (e2) {}
        openEntry({ mode: 'code' });
        try { window.__rk817aLp = { fired: true, at: now() }; } catch (e3) {}
      }, 3000);
    }
    function cancel() { clearTimeout(LP.t); LP.t = 0; }
    hb.addEventListener('pointerdown', start);
    hb.addEventListener('pointerup', cancel);
    hb.addEventListener('pointerleave', cancel);
    hb.addEventListener('pointercancel', cancel);
    hb.addEventListener('touchstart', start, { passive: true });
    hb.addEventListener('touchend', cancel);
    hb.addEventListener('touchcancel', cancel);
    /* 3초 꾹 뒤 손을 떼면 홈 클릭이 따라오지 않게 */
    document.addEventListener('click', function (e) {
      if (!LP.fired) return;
      var t = e.target && e.target.closest ? e.target.closest('#homeBtn') : null;
      if (t) { try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {} }
      LP.fired = false;
    }, true);
  }
  function isSecretCmd(t) { var s = clean(t); return /비밀\s*방/.test(s) || /정회원\s*밴드/.test(s); }
  function bindCommandHooks() {
    document.addEventListener('submit', function (e) {
      var f = e.target; if (!f || f.id !== 'inputBar') return;
      var inp = id('textInput'); var v = inp ? clean(inp.value) : '';
      if (isSecretCmd(v)) {
        try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {}
        inp.value = ''; try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
        openEntry({ mode: 'code' });
      }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      var t = e.target; if (!t || t.id !== 'textInput') return;
      var v = clean(t.value);
      if (isSecretCmd(v)) {
        try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {}
        t.value = ''; try { t.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) {}
        openEntry({ mode: 'code' });
      }
    }, true);
    try {
      var tk = window.__talk;
      if (tk && typeof tk.handleUserText === 'function' && !tk.__rk817Wrap) {
        var orig = tk.handleUserText;
        tk.handleUserText = function (txt, opts) { if (isSecretCmd(txt)) { openEntry({ mode: 'code' }); return; } return orig.apply(this, arguments); };
        tk.__rk817Wrap = 1;
      }
    } catch (e2) {}
  }
  function handleInviteParam() {
    try {
      var qs = new URLSearchParams(location.search);
      var inv = qs.get('invite');
      if (inv) openEntry({ mode: 'invite', invite: inv });
    } catch (e) {}
  }

  /* ══ 전역 위임(공지TV 코드 입력창 등) ════════════════════════════════════════════ */
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk817TvGo')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} tvTryCode(); return; }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var t = e.target; if (t && t.id === 'rk817TvCode') { try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {} tvTryCode(); }
    }, true);
    /* 잠금 상태에서 상단 긴급공지 배너를 눌러도 전체 공지(회원 전용 내용)가 열리지 않게 */
    document.addEventListener('click', function (e) {
      var n = e.target && e.target.closest ? e.target.closest('#tvNotice') : null;
      if (!n) return;
      if (!S && tvList('urgent').length > 0 && !(window.__talkTv && window.__talkTv.cast)) {
        try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {}
        try { window.__talk.tvSetTab('urgent'); } catch (e1) {}
        decorateTvPanel();
      }
    }, true);
  }

  /* ══ 초기화 ═════════════════════════════════════════════════════════════════════ */
  function init() {
    try { loadBand(); loadSession(); loadRead(); } catch (e) {}
    bindLongPress();
    bindCommandHooks();
    bindGlobal();
    bindTv();
    loadTvDataRemote();
    handleInviteParam();
    updateTvTabLocks();
    updateRekki();
    decorateTvPanel();
    try { window.__rk817aReady = now(); } catch (e1) {}
  }

  /* ══ 외부 공개 API (검증·다음 단계 연동용) ══════════════════════════════════════ */
  window.__rk817a = {
    v: V,
    openEntry: openEntry, openSecret: openSecret, close: closeSecret,
    login: function (code) { var r = tryLogin(code); if (!r.ok) return r; finishEntryLogin(r, code); return { ok: true }; },
    logout: logout,
    tvTryCode: tvTryCode, decorateTvPanel: decorateTvPanel, updateRekki: updateRekki,
    state: function () {
      loadBand(); loadSession(); loadRead();
      return {
        v: V, session: S, entry: { open: !!(id('rk817Entry') && !id('rk817Entry').hidden), mode: ENTRY.mode, invite: ENTRY.invite },
        secret: !!(id('rk817Secret') && !id('rk817Secret').hidden), tab: TK.tab, room: TK.room, q: TK.q,
        feeHalf: TK.feeHalf, feeFilter: TK.feeFilter, feeEdit: TK.feeEdit, compose: TK.compose, focus: TK.focus || '',
        unread: unreadCount(), pending: S ? (S.role === 'leader' ? allPending().length : memberPending(S.mid).length) : 0,
        band: ST, tvread: TVREAD
      };
    },
    reset: function () {
      try { localStorage.removeItem(K_BAND); localStorage.removeItem(K_SESS); localStorage.removeItem(K_READ); } catch (e) {}
      S = null; ST = null; TVREAD = {}; TK = { tab: 'chat', room: null, q: '', feeHalf: 'h1', feeFilter: 'all', feeEdit: null, compose: null };
      loadBand(); loadSession(); loadRead(); updateRekki(); updateTvTabLocks(); decorateTvPanel();
    },
    refresh: function () { renderSecret(); decorateTvPanel(); updateRekki(); },
    blockMember: function (mid, on) { loadBand(); var m = memberById(mid); if (!m) return false; return setBlocked(m, typeof on === 'boolean' ? on : !m.blocked); },
    openRoom: function (mid, focus) { openRoom(mid || '', focus || ''); },
    firstUnreadTab: firstUnreadTab,
    tvIds: function (k) { var a = tvList(k); return a.map(function (it, i) { return tvItemId(k, it, i); }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
