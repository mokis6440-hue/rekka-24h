/*! rk-v931-idcard.js — v931 (258번) «내 정보» 디지털 신분증 카드 + 한 줄 글/말 업종 자동 분류 + «권한 허용» 1~7 가로 스와이프 바
   ──────────────────────────────────────────────────────────────────────────────
   로컬 전용 (푸시·배포 없음) · 기존 카드·로직은 그대로 두고 «내 정보»(#rkHubHubBody) 안에 3개 섹션만 얹는다.
     ① #rk931IdCard  — 신용카드형 파란 그라데이션 신분증 (R 렉카연대 24시 · 아바타 · 이름 · 소속/역할 · 업종 배지 · 연락처 · 관리자 ON 금색 «최상위 관리자»)
     ② #rk931Trade   — 카드 바로 아래 한 줄 글/말 업종 검색 (로컬 키워드 즉시 분류 + 무료 AI /api/chat 폴백 · 마이크 버튼 · ‘○○’으로 맞출까요? [맞아요] [고치기])
     ③ #rk931PermBar — «권한 허용» · «누르면 바로 켜짐» 가로 1줄 좌우 스와이프 1~7 (7px 미니 도트 · 황색 대기 / 연분홍+빨강 미연결 / 진한 파랑 연결됨)
   · 확정하면 신분증 업종 배지 즉시 갱신 + html[data-rk931-ind] 로 «내 정보» 메뉴를 해당 업종 전용만 표시(관리자 ON 이면 html[data-rk931-all=1] 전체 열람)
   · 옛 유니코드 이모지 0 — 전부 컬러 인라인 SVG
   검증 API: window.__rk931 = { ver, state(), classify(text), confirm(), fix(), setInd(id), resetInd(), el() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk931 && window.__rk931.ver === '931') return;

  var VER = '931';
  var PIN = '4984';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var LS_IND = 'rk931_ind_v1';
  /* v933 — «권한 허용» 저장 키 판올림(v2): v931 때 테스트로 눌러 둔 «전부 파랑» 상태를 물려받지 않고
     실제 허용·연결된 항목만 파랑 / 나머지는 대기(연황) · 꺼짐(연분홍) 인 기본 상태로 시작한다 */
  var LS_PERM = 'rk933_perm_v2';

  /* ── 컬러 인라인 SVG (이모지 0) ─────────────────────────────────────────── */
  var ICON = {
    crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8.2l4.4 3.1L12 5l4.6 6.3L21 8.2l-1.8 9.4H4.8z" fill="#92400e"/><rect x="5" y="18.2" width="14" height="2.2" rx="1.1" fill="#92400e"/></svg>',
    mark: '<svg viewBox="0 0 40 30" aria-hidden="true"><rect x="0.5" y="0.5" width="39" height="29" rx="8" fill="#f59e0b"/><rect x="7" y="8.2" width="26" height="3.2" rx="1.6" fill="#fff"/><rect x="7" y="13.9" width="20" height="3.2" rx="1.6" fill="#fff"/><rect x="7" y="19.6" width="13" height="3.2" rx="1.6" fill="#fff"/></svg>',
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="4.1" fill="#ffffff"/><path d="M4.2 20.4c0-4 3.5-6.6 7.8-6.6s7.8 2.6 7.8 6.6z" fill="#ffffff"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l1.9 5.6 5.7 1.9-5.7 1.9L12 17.6l-1.9-5.6L4.4 10.1l5.7-1.9z" fill="#2563eb"/><path d="M18.6 14.6l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="#38bdf8"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff"/><path d="M5.5 11.2a6.5 6.5 0 0 0 13 0M12 17.7V21M8.6 21h6.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    battery: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3.5" width="18" height="17" rx="5" fill="#22c55e"/><rect x="5" y="7" width="12" height="10" rx="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><rect x="6.8" y="8.8" width="8.4" height="6.4" rx="1.6" fill="#fff"/><rect x="21" y="9" width="1.8" height="6" rx=".9" fill="#22c55e"/></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#fbbf24"/><circle cx="12" cy="12" r="6.2" fill="none" stroke="#b45309" stroke-width="1.6"/><path d="M12 8.2v7.6M9.4 10.4h3.6a1.8 1.8 0 0 1 0 3.6H9.4" fill="none" stroke="#b45309" stroke-width="1.7" stroke-linecap="round"/></svg>',
    gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.6" y="9.4" width="16.8" height="11" rx="2.6" fill="#ec4899"/><rect x="2.6" y="6.2" width="18.8" height="3.8" rx="1.9" fill="#f472b6"/><path d="M12 6.2v14.2" stroke="#be185d" stroke-width="1.6"/><path d="M12 6.2C10.4 3 8.4 2.6 7.4 3.6S7.2 6.2 12 6.2c4.8 0 5.6-1.6 4.6-2.6S13.6 3 12 6.2z" fill="#fbcfe8"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
  };

  /* ── 업종 사전 — 로컬 키워드 매핑(기본) ───────────────────────────────────
     menu: driver(운전·렉카·화물) / personal(승용차 차주·탁송) / biz(사업자) / all */
  var INDS = [
    { id: 'tow',       label: '렉카 · 견인',      badge: '렉카·견인',      menu: 'driver',   kw: ['렉카', '레커', '견인차', '견인', '구난차', '구난', '토잉'] },
    { id: 'cargo',     label: '화물 · 운송',      badge: '화물·운송',      menu: 'driver',   kw: ['화물차', '화물', '윙바디', '카고', '탑차', '냉동탑', '트레일러', '컨테이너', '용달', '화물기사', '25톤', '11톤', '8.5톤', '5톤', '3.5톤', '2.5톤', '1톤', '포터', '봉고', '화물주선'] },
    { id: 'personal',  label: '승용차 차주',      badge: '승용차 차주',    menu: 'personal', kw: ['승용차', '개인차주', '차주', '승용', '세단', 'suv', '경차', '운전자', '마이카'] },
    { id: 'bodyshop',  label: '공업사 · 정비',    badge: '공업사·정비',    menu: 'biz',      kw: ['공업사', '정비소', '정비', '카센터', '타이어', '판금', '도장', '부품', '오토', '1급'] },
    { id: 'carwash',   label: '세차 · 광택',      badge: '세차·광택',      menu: 'biz',      kw: ['손세차', '세차장', '세차', '광택', '코팅', '디테일링', '물세차', '스팀세차'] },
    { id: 'logistics', label: '보험 · 물류',      badge: '보험·물류',      menu: 'biz',      kw: ['보험', '물류', '법인', '배차', '운송사', '택배', '주선'] },
    { id: 'food',      label: '분식 · 음식점',    badge: '분식·음식점',    menu: 'biz',      kw: ['김밥', '분식', '음식점', '식당', '카페', '커피', '치킨', '빵집', '베이커리', '반점', '중국집', '고기', '외식', '호프', '주점', '포차', '도시락', '레스토랑', '음식'] },
    { id: 'beauty',    label: '미용 · 네일',      badge: '미용·네일',      menu: 'biz',      kw: ['미용실', '미용', '헤어', '이발', '네일', '피부', '속눈썹', '왁싱', '바버샵'] },
    { id: 'academy',   label: '학원 · 헬스',      badge: '학원·헬스',      menu: 'biz',      kw: ['학원', '과외', '교습', '헬스', 'pt', '요가', '필라테스', '수영', '태권도', '복싱'] },
    { id: 'interior',  label: '인테리어 · 설비',  badge: '인테리어·설비',  menu: 'biz',      kw: ['인테리어', '설비', '전기', '누전', '배관', '방수', '도배', '장판', '미장', '공사', '청소', '수리'] },
    { id: 'realty',    label: '부동산 · 숙박',    badge: '부동산·숙박',    menu: 'biz',      kw: ['부동산', '중개', '숙박', '펜션', '모텔', '호텔', '게스트하우스', '민박'] },
    { id: 'medical',   label: '병원 · 상담',      badge: '병원·상담',      menu: 'biz',      kw: ['병원', '의원', '한의원', '치과', '약국', '상담', '심리', '클리닉'] },
    { id: 'taksong',   label: '탁송 · 대리',      badge: '탁송·대리',      menu: 'personal', kw: ['탁송', '대리운전', '대리', '용차'] },
    { id: 'etc',       label: '기타 업종',        badge: '기타',           menu: 'all',      kw: [] }
  ];
  var IND_ETC = INDS[INDS.length - 1];
  function indById(id) { for (var i = 0; i < INDS.length; i++) if (INDS[i].id === id) return INDS[i]; return null; }

  /* ── «권한 허용» 1~8 (확정 규격 #251282·#251309·#251325·#251341 + v933 #252350·#252359 «8 연락처») ── */
  var PERMS = [
    { k: 'mic',      n: 1, lb: '마이크',     guide: '말로 접수·견적·길 안내를 바로 쓸 수 있어요.' },
    { k: 'geo',      n: 2, lb: '위치',       guide: '가까운 출동·CCTV·길 안내를 바로 찾아요.' },
    { k: 'youtube',  n: 3, lb: '유튜브',     guide: '내 유튜브 채널·영상 안내를 바로 도와드려요.' },
    { k: 'taxinv',   n: 4, lb: '세금계산서', guide: '사업자 정보와 세금계산서 초안을 한곳에서 준비해요.' },
    { k: 'hometax',  n: 5, lb: '홈택스',     guide: '세무 일정·신고 준비를 레키가 챙겨드려요.' },
    { k: 'naver',    n: 6, lb: '네이버',     guide: '«레키, 네이버 열어줘» 한 말에 바로 들어가요.' },
    { k: 'google',   n: 7, lb: '구글',       guide: '지도·문서·메일 안내를 바로 도와드려요.' },
    { k: 'contacts', n: 8, lb: '연락처',     guide: '가족·지인에게 전화·안부 연락할 연락처를 레키가 찾아드려요.' }
  ];
  function permByKey(k) { for (var i = 0; i < PERMS.length; i++) if (PERMS[i].k === k) return PERMS[i]; return null; }

  var S = {
    built: false, ticks: 0, acct: '', ind: null, ask: null, curText: '',
    aiT: 0, aiBusy: false, aiCalls: 0, aiLast: null, aiCache: {},
    perm: { mic: 'wait', geo: 'wait', youtube: 'wait', taxinv: 'wait', hometax: 'wait', naver: 'wait', google: 'wait', contacts: 'wait' },
    permSaved: {}, permChecked: false, permMsg: '', micBusy: false, wasOpen: false,
    voice: { on: false, state: 'idle', text: '', tapAt: 0, rec: null },
    roleApplied: '', sig: {}, clicks: { confirm: 0, fix: 0, mic: 0, perm: {} }, errors: []
  };

  /* ── 도우미 ─────────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function trim(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }
  function toast(msg) {
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(msg); return; } } catch (e0) {}
    try { if (window.__talk && typeof window.__talk.toast === 'function') { window.__talk.toast(msg); return; } } catch (e1) {}
  }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e0) {} }
  function isAdmin() {
    try { if (localStorage.getItem('rk_admin_key_v1') === PIN) return true; } catch (e0) {}
    try { var st = window.__talk && window.__talk.state; if (st && st.adminUnlocked) return true; } catch (e1) {}
    return false;
  }
  function profileSaved() {
    try { var st = window.__rk101 && window.__rk101.state ? window.__rk101.state() : null; return (st && st.profile && st.profile.saved) || {}; } catch (e) { return {}; }
  }
  function acctOf() {
    var p = profileSaved();
    var ph = String(p.phone || '').replace(/\D/g, '');
    if (ph.length >= 9) return 'p' + ph;
    var nm = String(p.name || p.nick || '').replace(/\s+/g, '').toLowerCase();
    if (nm) return 'n' + encodeURIComponent(nm).slice(0, 24);
    return 'guest';
  }
  function keyOf(base) { return base + '_' + (S.acct || 'guest'); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { logErr('ls', e); return false; } }

  /* ── 업종 자동 분류 — 로컬 키워드 매핑 (기본) ──────────────────────────── */
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/[·・.,!?'"()\[\]{}<>\/\\_\-~]/g, ''); }
  function localScore(text) {
    var t = norm(text); if (!t) return { ind: null, hit: [] };
    var best = null, bestScore = 0, bestHit = [];
    for (var i = 0; i < INDS.length; i++) {
      var ind = INDS[i]; if (!ind.kw.length) continue;
      var sc = 0, hit = [];
      for (var j = 0; j < ind.kw.length; j++) {
        var kk = norm(ind.kw[j]);
        if (kk && t.indexOf(kk) >= 0) { sc += kk.length; hit.push(ind.kw[j]); }
      }
      if (sc > bestScore) { bestScore = sc; best = ind; bestHit = hit; }
    }
    return { ind: best, hit: bestHit, score: bestScore };
  }
  function classifyLocal(text) {
    var r = localScore(text);
    if (!r.ind) return null;
    return { id: r.ind.id, label: r.ind.label, badge: r.ind.badge, src: 'local', score: r.score, kw: r.hit };
  }
  function matchReply(reply) {
    var t = norm(reply); if (!t) return null;
    for (var i = 0; i < INDS.length; i++) {
      var ind = INDS[i]; if (ind.id === 'etc') continue;
      if (t.indexOf(norm(ind.label)) >= 0 || t.indexOf(norm(ind.badge)) >= 0 || t.indexOf(ind.id) >= 0) return ind;
    }
    return null;
  }

  /* ── 업종 저장 ──────────────────────────────────────────────────────────── */
  function loadInd() {
    var j = lsGet(keyOf(LS_IND), null);
    if (j && j.id) { var ind = indById(j.id); if (ind) return { id: ind.id, label: ind.label, badge: ind.badge, src: j.src || 'saved', text: j.text || '', at: j.at || 0 }; }
    return null;
  }
  function saveInd() {
    if (!S.ind) { try { localStorage.removeItem(keyOf(LS_IND)); } catch (e0) {} return; }
    lsSet(keyOf(LS_IND), { id: S.ind.id, label: S.ind.label, badge: S.ind.badge, src: S.ind.src || '', text: S.ind.text || '', at: S.ind.at || now() });
  }
  function loadPermSaved() { var v = lsGet(keyOf(LS_PERM), {}); return (v && typeof v === 'object') ? v : {}; }
  function savePermSaved() { lsSet(keyOf(LS_PERM), S.permSaved || {}); }

  /* ── 조사 헬퍼: ‘○○’으로 / 로 ───────────────────────────────────────────
     v941 (292③ #260250) — 받침 없음 → 로 · 받침 ㄹ → 로 · 그 외 받침 → 으로 (서울로 · 화물차로 · 개인으로) */
  function josa(word, withB, withoutB) {
    var s = String(word || '').replace(/<[^>]*>/g, '').replace(/[\s'"\u2018\u2019\u201c\u201d()\[\]{}<>·・.,!?~\-]/g, '');
    if (!s) return withoutB;
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) {
      var jong = (c - 0xAC00) % 28;
      if (jong === 0) return withoutB;      /* 받침 없음 */
      if (jong === 8) return withoutB;      /* 받침 ㄹ */
      return withB;
    }
    if (c >= 0x3131 && c <= 0x318E) return (c === 0x3139) ? withoutB : withB;
    if (c >= 0x30 && c <= 0x39) return withB;
    return withoutB;
  }

  /* ══ ① 신용카드형 디지털 신분증 카드 ═════════════════════════════════════ */
  function buildCard() {
    if (id('rk931IdCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk931IdCard'; sec.className = 'rk931-idcard';
    sec.setAttribute('aria-label', '디지털 신분증 카드');
    sec.innerHTML =
      '<div class="rk931-idc-top">' +
        '<span class="rk931-idc-brand"><span class="rk931-idc-logo" aria-hidden="true"><img src="assets/rekki-logo-2027-blue.webp?v=943" alt="" draggable="false"></span><b>렉카연대 24시</b></span>' +
        '<span class="rk931-idc-mark" aria-hidden="true">' + ICON.mark + '</span>' +
      '</div>' +
      '<div class="rk931-idc-mid">' +
        '<span class="rk931-idc-av" id="rk931IdAv" aria-hidden="true">' + ICON.person + '</span>' +
        '<div class="rk931-idc-nm"><b id="rk931IdName">내 이름</b><span id="rk931IdRole">렉카연대 · 회원</span></div>' +
      '</div>' +
      '<div class="rk931-idc-bot">' +
        '<span class="rk931-idc-chip is-admin" id="rk931AdminBadge" hidden>' + ICON.crown + '최상위 관리자</span>' +
        '<span class="rk931-idc-chip is-ind" id="rk931IdBadge" data-ind="">업종 미정</span>' +
        '<span class="rk931-idc-phone" id="rk931IdPhone">연락처 없음</span>' +
      '</div>' +
      '<div class="rk931-idc-bal">' +
        '<button type="button" class="rk931-bal-pill" id="rk931BalBtn" data-level="high" aria-label="토큰 잔량 100% — 누르면 충전 · 지인 추천 보상 안내">' +
          batSvg(100) + '<b id="rk931BalPct">100%</b></button>' +
      '</div>';
    id('rkHubHubBody').appendChild(sec);
    var bb = id('rk931BalBtn'); if (bb) bb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openBalSheet(); });
  }

  /* 폰 배터리 모양 미니 게이지 — 70~100 초록, 30~69 노랑, 0~29 빨강 (표시만 · 실결제 연결 0) */
  function batSvg(pct) {
    pct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    var W = 18.4, inner = Math.round((W - 2.8) * pct / 100 * 10) / 10;
    return '<svg viewBox="0 0 24 14" aria-hidden="true" focusable="false">' +
      '<rect class="rk931-bat-body" x="1.2" y="1.6" width="19.4" height="10.8" rx="3.4"/>' +
      '<rect class="rk931-bat-cap" x="21.4" y="5" width="2.2" height="4" rx="1.1"/>' +
      (pct > 0 ? '<rect class="rk931-bat-fill" x="2.6" y="3" width="' + inner + '" height="8" rx="2.3"/>' : '') +
      '</svg>';
  }
  function balLevel(pct) { return pct >= 70 ? 'high' : (pct >= 30 ? 'mid' : 'low'); }
  function paintBal() {
    var pct = 100;   /* UI 표시만 — 실제 충전·과금 연결 0 */
    var btn = id('rk931BalBtn'); if (!btn) return;
    var lv = balLevel(pct);
    if (btn.getAttribute('data-level') !== lv) btn.setAttribute('data-level', lv);
    var b = id('rk931BalPct'); if (b && b.textContent !== (pct + '%')) b.textContent = pct + '%';
    var al = '토큰 잔량 ' + pct + '% — 누르면 충전 · 지인 추천 보상 안내';
    if (btn.getAttribute('aria-label') !== al) btn.setAttribute('aria-label', al);
  }

  /* ══ 충전 · 지인 추천 시트 — 화면엔 버튼 2개만 (결제·과금·구매 로직 0 · 내부 규칙: 지침 전까지 무상) ══ */
  var BAL_TXT = { pct: 100, charged: 0, spent: 0, note: '' };
  function ensureBalSheet() {
    var sh = id('rk931BalSheet');
    if (!sh) {
      sh = document.createElement('div');
      sh.id = 'rk931BalSheet'; sh.className = 'rk931-bal-sheet'; sh.hidden = true;
      document.body.appendChild(sh);
    }
    sh.innerHTML =
      '<div class="rk931-bal-card" role="dialog" aria-modal="true" aria-label="충전 · 지인 추천">' +
        '<div class="rk931-bal-hd">' +
          '<span class="ico" aria-hidden="true">' + ICON.battery + '</span>' +
          '<b>충전 · 지인 추천</b>' +
          '<button type="button" class="rk931-bal-x" id="rk931BalX" aria-label="닫기">' + ICON.x + '</button>' +
        '</div>' +
        '<div class="rk931-bal-now"><span>토큰 잔량</span><b id="rk931BalNow">100%</b></div>' +
        '<div class="rk931-bal-acts">' +
          '<button type="button" class="rk931-bal-bt is-primary" id="rk931BalBuy">' + ICON.coin + '충전</button>' +
          '<button type="button" class="rk931-bal-bt" id="rk931BalRef">' + ICON.gift + '지인 추천</button>' +
        '</div>' +
        '<div class="rk931-bal-msg" id="rk931BalMsg" role="status" aria-live="polite"></div>';
    sh.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === sh || t.closest('#rk931BalX')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeBalSheet(); return; }
      if (t.closest('#rk931BalBuy')) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} balSay('충전은 준비 중이에요'); return; }
      if (t.closest('#rk931BalRef')) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} balSay('지인 추천은 준비 중이에요'); return; }
    });
    return sh;
  }
  function balSay(t) {
    var m = id('rk931BalMsg'); if (!m) return;
    if (m.textContent !== t) m.textContent = t;
    try { window.__rk931Bal = { msg: t, at: now() }; } catch (e0) {}
    toast(t);
  }
  function openBalSheet() {
    var sh = ensureBalSheet();
    var nowEl = id('rk931BalNow'); if (nowEl) nowEl.textContent = BAL_TXT.pct + '%';
    var msg = id('rk931BalMsg'); if (msg) msg.textContent = '';
    sh.hidden = false;
    S.clicks.bal = (S.clicks.bal || 0) + 1;
    try { window.__rk931BalOpen = { at: now() }; } catch (e0) {}
    return true;
  }
  function closeBalSheet() {
    var sh = id('rk931BalSheet'); if (!sh || sh.hidden) return false;
    sh.hidden = true;
    return true;
  }
  function paintIdCard() {
    var card = id('rk931IdCard'); if (!card) return;
    var p = profileSaved(), biz = p.biz || {};
    var name = trim(p.name || p.nick || '') || '내 이름';
    var phone = trim(p.phone || '') || '연락처 없음';
    var role = (biz.name || p.regLabel)
      ? ((trim(biz.name || '') || '렉카연대') + ' · ' + (trim(p.regLabel || '') || (biz.ceo ? '대표' : '사업자')))
      : '렉카연대 · 회원';
    var setTxt = function (elId, v) { var e = id(elId); if (e && e.textContent !== v) e.textContent = v; };
    setTxt('rk931IdName', name); setTxt('rk931IdRole', role); setTxt('rk931IdPhone', phone);
    var adm = isAdmin();
    var ab = id('rk931AdminBadge'); if (ab && ab.hidden === adm) ab.hidden = !adm;
    /* 아바타 — 프로필 아바타(#rk101PfAv img)와 같은 그림 */
    var avSrc = '';
    try { var avi = q('#rk101PfAv img'); if (avi) avSrc = avi.getAttribute('src') || ''; } catch (e0) {}
    var av = id('rk931IdAv');
    if (av) {
      var sig = avSrc || '__person__';
      if (S.sig.av !== sig) {
        S.sig.av = sig;
        av.innerHTML = avSrc ? ('<img src="' + esc(avSrc) + '" alt="내 아바타" draggable="false">') : ICON.person;
      }
    }
  }

  /* ══ ② 한 줄 글/말 업종 자동 분류 ═══════════════════════════════════════ */
  function buildTrade() {
    if (id('rk931Trade')) return;
    var sec = document.createElement('section');
    sec.id = 'rk931Trade'; sec.className = 'rk931-trade';
    sec.setAttribute('aria-label', '업종 자동 분류');
    sec.innerHTML =
      '<div class="rk931-trade-row">' +
        '<span class="rk931-trade-spark" aria-hidden="true">' + ICON.spark + '</span>' +
        '<input id="rk931TradeInp" class="rk931-trade-inp" type="text" maxlength="40" autocomplete="off" enterkeyhint="search" ' +
          'placeholder="예: 승용차 차주, 세차장, 김밥집, 트레일러, 렉카" aria-label="업종 한 줄 입력">' +
        '<button type="button" id="rk931TradeMic" class="rk931-trade-mic" aria-label="마이크로 업종 말하기" aria-pressed="false">' + ICON.mic + '</button>' +
      '</div>' +
      '<div class="rk931-trade-ask" id="rk931TradeAsk" hidden>' +
        '<span class="rk931-trade-q" id="rk931TradeQ"></span>' +
        '<span class="rk931-trade-acts"><button type="button" class="rk931-trade-yes" id="rk931TradeYes">맞아요</button>' +
        '<button type="button" class="rk931-trade-no" id="rk931TradeNo">고치기</button></span>' +
      '</div>' +
      '<p class="rk931-trade-sub" id="rk931TradeSub" aria-live="polite">한 줄로 적거나 말하면 <b>업종을 찾아 메뉴를 맞춰요</b></p>' +
      '<div class="rk931-voice" id="rk931VoiceState" hidden role="status" aria-live="polite"><i aria-hidden="true"></i><span id="rk931VoiceTx"></span></div>';
    id('rkHubHubBody').appendChild(sec);
    var inp = id('rk931TradeInp');
    if (inp) {
      inp.addEventListener('input', function () {
        var v = String(inp.value || '').trim();
        S.curText = v;
        if (!v) { S.ask = null; paintAsk(); resetSub(); return; }
        var hit = runLocal(v);
        if (hit) return;
        try { clearTimeout(S.aiT); } catch (e0) {}
        S.aiT = setTimeout(function () { if (S.curText === v && v.length >= 2 && !S.ask) askAI(v); }, 550);
      });
      inp.addEventListener('keydown', function (e) {
        if (e && e.key === 'Enter') {
          try { e.preventDefault(); } catch (e0) {}
          var v = String(inp.value || '').trim(); if (!v) return;
          S.curText = v;
          if (!runLocal(v)) askAI(v);
        }
      });
    }
    var mic = id('rk931TradeMic'); if (mic) mic.addEventListener('click', onMicClick);
    var yes = id('rk931TradeYes'); if (yes) yes.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} confirmAsk(); });
    var no = id('rk931TradeNo'); if (no) no.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} fixAsk(); });
  }
  function resetSub() {
    var sub = id('rk931TradeSub'); if (!sub) return;
    sub.classList.remove('is-done');
    sub.innerHTML = '한 줄로 적거나 말하면 <b>업종을 찾아 메뉴를 맞춰요</b>';
  }
  function setSubDone(html) {
    var sub = id('rk931TradeSub'); if (!sub) return;
    sub.classList.add('is-done');
    sub.innerHTML = html;
  }
  function runLocal(raw) {
    var t = trim(raw); if (!t) return null;
    var res = classifyLocal(t);
    if (!res) return null;
    S.ask = { id: res.id, label: res.label, badge: res.badge, src: 'local', kw: res.kw || [], text: t, at: now() };
    paintAsk();
    return S.ask;
  }
  function askAI(t) {
    t = trim(t); if (!t || S.aiBusy) return;
    if (S.aiCache[t]) { S.ask = JSON.parse(JSON.stringify(S.aiCache[t])); S.ask.at = now(); paintAsk(); return; }
    S.aiBusy = true;
    var ctl = null, tm = 0;
    try { if (typeof AbortController === 'function') { ctl = new AbortController(); tm = setTimeout(function () { try { ctl.abort(); } catch (e0) {} }, 6000); } } catch (e0) {}
    S.aiCalls++; S.aiLast = { text: t, at: now(), ok: false, src: 'ai', reply: '' };
    var prompt = '다음 한 줄을 보고 업종을 아래 목록 중 하나로만 골라 한 단어로 답하세요: '
      + INDS.filter(function (x) { return x.id !== 'etc'; }).map(function (x) { return x.badge; }).join(', ')
      + '. 목록에 없으면 "기타"라고 답하세요. 입력: "' + t + '"';
    try {
      fetch(API + '/api/chat', {
        method: 'POST', mode: 'cors', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({ query: prompt, via: 'rk931-idcard', mode: 'free', model: 'groq', voice: 0 })
      }).then(function (r) { return r.json()['catch'](function () { return {}; }).then(function (j) { return { ok: r.ok, j: j || {} }; }); })
        .then(function (r) {
          S.aiBusy = false; if (tm) clearTimeout(tm);
          var reply = String((r.j && r.j.reply) || '');
          var ind = r.ok ? matchReply(reply) : null;
          var fin = ind || IND_ETC;
          var ask = { id: fin.id, label: fin.label, badge: fin.badge, src: ind ? 'ai' : 'fallback', reply: reply.slice(0, 100), text: t, at: now() };
          S.aiLast.ok = !!ind; S.aiLast.reply = reply.slice(0, 100);
          S.aiCache[t] = ask;
          if (S.curText === t) { S.ask = ask; paintAsk(); }
        })['catch'](function (err) {
          S.aiBusy = false; if (tm) clearTimeout(tm);
          S.aiLast.err = String((err && err.message) || err).slice(0, 60);
          var ask = { id: 'etc', label: IND_ETC.label, badge: IND_ETC.badge, src: 'fallback', text: t, at: now() };
          if (S.curText === t) { S.ask = ask; paintAsk(); }
        });
    } catch (e1) { S.aiBusy = false; S.aiLast.err = String(e1).slice(0, 60); }
  }
  function paintAsk() {
    var ask = id('rk931TradeAsk'), qe = id('rk931TradeQ'); if (!ask || !qe) return;
    if (!S.ask) { ask.hidden = true; return; }
    var lab = S.ask.label;
    qe.innerHTML = '‘<b>' + esc(lab) + '</b>’' + josa(lab, '으로', '로') + ' 맞출까요?';
    ask.hidden = false;
  }
  function confirmAsk() {
    if (!S.ask) return false;
    var a = S.ask;
    S.ind = { id: a.id, label: a.label, badge: a.badge, src: a.src || 'local', text: a.text || '', at: now() };
    saveInd();
    S.ask = null; paintAsk();
    paintInd(true);
    var admin = isAdmin();
    var tail = admin ? '관리자라 전체 메뉴를 다 볼 수 있어요'
      : (a.id === 'etc' ? '기본 메뉴를 보여 드려요'
        : (a.id === 'tow' ? '렉카 기사 전용 메뉴만 보여요'
          : (a.id === 'cargo' ? '화물차 기사 전용 메뉴만 보여요' : a.label + ' 전용 메뉴만 보여요')));
    setSubDone('‘<b>' + esc(a.label) + '</b>’ 업종으로 맞췄어요 · ' + esc(tail));
    S.clicks.confirm++; vib(10);
    toast('업종을 ‘' + a.label + '’' + josa(a.label, '으로', '로') + ' 맞췄어요');
    return true;
  }
  function fixAsk() {
    S.ask = null; paintAsk(); S.clicks.fix++;
    var sub = id('rk931TradeSub');
    if (sub) { sub.classList.remove('is-done'); sub.innerHTML = '다시 적어서 <b>고쳐 주세요</b> · 위 칸에 새 업종을 적거나 말하면 돼요'; }
    var inp = id('rk931TradeInp');
    if (inp) { try { inp.focus({ preventScroll: true }); inp.select(); } catch (e0) { try { inp.focus(); } catch (e1) {} } }
  }
  function paintInd(justChanged) {
    var admin = isAdmin(), H = document.documentElement;
    if (admin) H.setAttribute('data-rk931-all', '1'); else H.removeAttribute('data-rk931-all');
    if (S.ind) H.setAttribute('data-rk931-ind', S.ind.id); else H.removeAttribute('data-rk931-ind');
    var b = id('rk931IdBadge');
    if (b) {
      var tx = S.ind ? ('업종 ' + S.ind.badge) : '업종 미정';
      if (b.textContent !== tx) b.textContent = tx;
      var di = S.ind ? S.ind.id : '';
      if (b.getAttribute('data-ind') !== di) b.setAttribute('data-ind', di);
    }
    /* 렉카·화물 확정(비관리자) → 역할 탭 자동 고정(«전체»·다른 기사 탭 숨김은 CSS) */
    var want = (!admin && S.ind && (S.ind.id === 'tow' || S.ind.id === 'cargo')) ? (S.ind.id === 'tow' ? 'tow' : 'cargo') : '';
    if (want && S.roleApplied !== want) {
      S.roleApplied = want;
      try { if (window.__rk928 && typeof window.__rk928.setRole === 'function') window.__rk928.setRole(want, 'rk931'); } catch (e0) { logErr('role', e0); }
    }
  }

  /* ══ ③ «권한 허용» 1~7 가로 스와이프 바 ══════════════════════════════════ */
  function buildPerm() {
    if (id('rk931PermBar')) return;
    var sec = document.createElement('section');
    sec.id = 'rk931PermBar'; sec.className = 'rk931-perm';
    sec.setAttribute('aria-label', '권한 허용');
    var chips = '';
    for (var i = 0; i < PERMS.length; i++) {
      var p = PERMS[i];
      chips += '<button type="button" class="rk931-perm-chip" data-rk931-perm="' + p.k + '" data-n="' + p.n + '" data-state="wait" aria-pressed="false" ' +
        'aria-label="' + p.n + ' ' + p.lb + ' — 누르면 바로 켜짐">' +
        '<span class="rk931-perm-top"><i class="rk931-perm-dot" aria-hidden="true"></i><b class="rk931-perm-num">' + p.n + '</b></span>' +
        '<span class="rk931-perm-lb">' + p.lb + '</span></button>';
    }
    sec.innerHTML = '<div class="rk931-perm-hd"><b>권한 허용</b><em>누르면 바로 켜짐</em></div>' +
      '<div class="rk931-perm-track" id="rk931PermTrack" role="group" aria-label="권한 허용 8개 — 1 마이크 · 2 위치 · 3 유튜브 · 4 세금계산서 · 5 홈택스 · 6 네이버 · 7 구글 · 8 연락처">' + chips + '</div>' +
      '<div class="rk931-perm-msg" id="rk931PermMsg" role="status" aria-live="polite"></div>';
    id('rkHubHubBody').appendChild(sec);
    sec.addEventListener('click', onPermClick);
    var trk = id('rk931PermTrack');
    if (trk) trk.addEventListener('scroll', function () { S.permScroll = Math.round(trk.scrollLeft); S.permScrollAt = now(); }, { passive: true });
  }
  function setPerm(k, state) {
    if (state !== 'on' && state !== 'off' && state !== 'wait') state = 'wait';
    if (S.perm[k] === state) { /* 첫 빌드에서도 속성은 맞춘다 */ }
    S.perm[k] = state;
    var b = q('#rk931PermBar [data-rk931-perm="' + k + '"]'); if (!b) return;
    if (b.getAttribute('data-state') !== state) b.setAttribute('data-state', state);
    var ap = state === 'on' ? 'true' : 'false';
    if (b.getAttribute('aria-pressed') !== ap) b.setAttribute('aria-pressed', ap);
  }
  function setPermMsg(t) {
    S.permMsg = String(t || '');
    var e = id('rk931PermMsg'); if (!e) return;
    if (e.textContent !== S.permMsg) e.textContent = S.permMsg;
  }
  function refreshPerm() {
    /* v943 (305번) — «가입하기» 화면의 8개 허용과 같은 저장소(rk933_perm_v2)를 늘 최신으로 읽는다 */
    try { S.permSaved = loadPermSaved(); } catch (ePS) {}
    var v916 = {};
    try { if (window.__rk916Conn && typeof window.__rk916Conn.state === 'function') v916 = window.__rk916Conn.state() || {}; } catch (e2) {}
    ['mic', 'geo'].forEach(function (k) {
      var name = k === 'mic' ? 'microphone' : 'geolocation';
      try {
        if (!navigator.permissions || !navigator.permissions.query) return;
        navigator.permissions.query({ name: name }).then(function (st) {
          var mp = { granted: 'on', denied: 'off', prompt: 'wait' };
          setPerm(k, mp[st.state] || 'wait');
          try { st.onchange = function () { setPerm(k, mp[st.state] || 'wait'); }; } catch (e0) {}
        })['catch'](function () {});
      } catch (e1) {}
    });
    for (var i = 0; i < PERMS.length; i++) {
      var k = PERMS[i].k; if (k === 'mic' || k === 'geo') continue;
      var sv = S.permSaved ? S.permSaved[k] : '';
      if (sv === 'on' || sv === 'off') { setPerm(k, sv); continue; }
      if (k === 'taxinv' || k === 'contacts') { setPerm(k, 'wait'); continue; }
      /* 연결 여부를 아는 항목만 «연결됨(파랑) / 미연결(연분홍+빨강)», 모르는 항목은 «대기(연황)» — 전부 파랑 금지 */
      if (typeof v916[k] === 'boolean') setPerm(k, v916[k] ? 'on' : 'off');
      else setPerm(k, 'wait');
    }
  }
  function onPermClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('#rk931PermBar [data-rk931-perm]'); if (!b) return;
    try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
    var k = b.getAttribute('data-rk931-perm');
    S.clicks.perm[k] = (S.clicks.perm[k] || 0) + 1; vib(8);
    if (k === 'mic') askMic();
    else if (k === 'geo') askGeo();
    else toggleSoft(k);
  }
  function askMic() {
    if (S.micBusy) return;
    S.micBusy = true; setPermMsg('마이크 권한을 요청하고 있어요…');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        S.micBusy = false; setPerm('mic', 'off'); setPermMsg('이 브라우저는 마이크 권한을 지원하지 않아요 · 글로 적어 주세요'); return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        try { stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e0) {} }); } catch (e1) {}
        S.micBusy = false; setPerm('mic', 'on'); setPermMsg('마이크 허용됨 · 말로 접수·견적·길 안내를 바로 쓸 수 있어요'); toast('마이크를 허용했어요');
      }, function (err) {
        S.micBusy = false; setPerm('mic', 'off');
        var denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError' || err.code === 1);
        setPermMsg(denied ? '마이크 권한이 거부됐어요 · 폰 설정에서 마이크를 허용해 주세요' : '마이크를 켜지 못했어요 · 마이크 장치를 확인해 주세요');
        toast(denied ? '마이크 권한이 거부됐어요' : '마이크를 켜지 못했어요');
      });
    } catch (e) { S.micBusy = false; setPerm('mic', 'off'); setPermMsg('마이크 권한을 요청하지 못했어요 · 폰 설정에서 허용해 주세요'); logErr('askMic', e); }
  }
  function askGeo() {
    try {
      if (!navigator.geolocation) { setPerm('geo', 'off'); setPermMsg('이 브라우저는 위치 권한을 지원하지 않아요'); return; }
      setPermMsg('위치 권한을 요청하고 있어요…');
      navigator.geolocation.getCurrentPosition(function () {
        setPerm('geo', 'on'); setPermMsg('위치 허용됨 · 가까운 출동·CCTV·길 안내를 바로 찾아요'); toast('위치를 허용했어요');
      }, function (err) {
        setPerm('geo', 'off');
        var denied = err && (err.code === 1 || err.name === 'NotAllowedError');
        setPermMsg(denied ? '위치 권한이 거부됐어요 · 폰 설정에서 위치를 허용해 주세요' : '위치를 확인하지 못했어요 · 잠시 뒤 다시 눌러 주세요');
        toast(denied ? '위치 권한이 거부됐어요' : '위치를 확인하지 못했어요');
      }, { timeout: 8000, maximumAge: 60000 });
    } catch (e) { setPerm('geo', 'off'); setPermMsg('위치 권한을 요청하지 못했어요 · 폰 설정에서 허용해 주세요'); logErr('askGeo', e); }
  }
  function toggleSoft(k) {
    var cur = S.perm[k] === 'on' ? 'on' : (S.perm[k] === 'off' ? 'off' : 'wait');
    var next = cur === 'on' ? 'off' : 'on';
    setPerm(k, next);
    S.permSaved = S.permSaved || {}; S.permSaved[k] = next; savePermSaved();
    var p = permByKey(k); if (!p) return;
    if (next === 'on') { setPermMsg(p.lb + ' 연결됨 · ' + p.guide); toast(p.lb + ' 연결을 켰어요'); }
    else { setPermMsg(p.lb + ' 연결 해제됨 · 눌러서 다시 켤 수 있어요'); toast(p.lb + ' 연결을 껐어요'); }
  }

  /* ══ ④ 검색창 마이크 버튼 — 눌림 피드백 + 음성 입력 안내 상태 ═════════════ */
  function paintVoice() {
    var box = id('rk931VoiceState'), tx = id('rk931VoiceTx'), btn = id('rk931TradeMic');
    var v = S.voice;
    if (btn) {
      var on = !!v.on;
      if (btn.classList.contains('is-on') !== on) btn.classList.toggle('is-on', on);
      var ap = on ? 'true' : 'false';
      if (btn.getAttribute('aria-pressed') !== ap) btn.setAttribute('aria-pressed', ap);
    }
    if (!box || !tx) return;
    if (!v.text && v.state === 'idle') { box.hidden = true; return; }
    box.hidden = false;
    if (box.getAttribute('data-state') !== v.state) box.setAttribute('data-state', v.state);
    if (tx.textContent !== v.text) tx.textContent = v.text;
  }
  function endVoice(state, text) {
    S.voice.on = false; S.voice.rec = null;
    S.voice.state = state || 'idle';
    if (text != null) S.voice.text = text;
    paintVoice();
  }
  function stopVoice(why) {
    try { if (S.voice.rec && typeof S.voice.rec.stop === 'function') S.voice.rec.stop(); } catch (e0) {}
    endVoice('idle', why === 'tap' ? '음성 입력을 멈췄어요' : '');
  }
  function onMicClick(e) {
    if (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
    S.clicks.mic = (S.clicks.mic || 0) + 1; vib(10);
    var btn = id('rk931TradeMic');
    if (btn) {
      try { btn.classList.remove('is-tap'); void btn.offsetWidth; btn.classList.add('is-tap'); setTimeout(function () { try { btn.classList.remove('is-tap'); } catch (e0) {} }, 560); } catch (e1) {}
    }
    if (S.voice.on) { stopVoice('tap'); return; }
    S.voice.on = true; S.voice.state = 'listen'; S.voice.text = '듣고 있어요… 말씀해 주세요'; S.voice.tapAt = now();
    paintVoice();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      endVoice('err', '이 브라우저는 음성 입력을 지원하지 않아요 · 글로 적어 주세요');
      toast('음성 입력을 지원하지 않아요 · 글로 적어 주세요');
      return;
    }
    try {
      var rec = new SR();
      rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
      S.voice.rec = rec;
      rec.onstart = function () { if (!S.voice.on) return; S.voice.state = 'listen'; S.voice.text = '듣고 있어요… 말씀해 주세요'; paintVoice(); };
      rec.onresult = function (ev) {
        var tx = '';
        try { for (var i = ev.resultIndex || 0; i < ev.results.length; i++) tx += ev.results[i][0].transcript; } catch (e2) {}
        tx = trim(tx); if (!tx) return;
        var inp = id('rk931TradeInp'); if (inp) inp.value = tx;
        S.curText = tx;
        S.voice.state = 'ok'; S.voice.text = '들었어요: ‘' + tx + '’'; paintVoice();
        if (!runLocal(tx)) askAI(tx);
      };
      rec.onerror = function (ev) {
        var code = (ev && ev.error) || 'unknown';
        if (code === 'not-allowed' || code === 'service-not-allowed') endVoice('err', '마이크 권한이 거부됐어요 · 폰 설정에서 마이크를 허용해 주세요');
        else if (code === 'no-speech') endVoice('err', '잘 안 들렸어요 · 마이크를 다시 눌러 말씀해 주세요');
        else if (code === 'audio-capture') endVoice('err', '마이크를 찾을 수 없어요 · 마이크 연결을 확인해 주세요');
        else if (code === 'network') endVoice('err', '음성 인식 서버에 연결되지 않았어요 · 글로 적어 주세요');
        else if (code === 'aborted') endVoice('idle', '');
        else endVoice('err', '음성 입력을 알아듣지 못했어요 · 글로 적어 주세요');
      };
      rec.onend = function () {
        if (!S.voice.on) return;
        if (S.voice.state === 'ok') endVoice('ok', S.voice.text);
        else endVoice('idle', '');
      };
      rec.start();
    } catch (err) {
      endVoice('err', '음성 입력을 시작하지 못했어요 · 글로 적어 주세요');
      logErr('mic', err);
    }
  }

  /* ══ 빌드 · 틱 ═══════════════════════════════════════════════════════════ */
  function build() {
    var body = id('rkHubHubBody'); if (!body) return false;
    var had = S.built;
    buildCard(); buildTrade(); buildPerm();
    var tn = id('rk931PermTrack');
    if (tn && !had) tn.scrollLeft = 0;
    S.built = true;
    return true;
  }
  function resetPermScrollLater() {
    /* v933 — «권한 허용» 바 첫 화면은 항상 «1 마이크» 부터 (밀린 위치·스냅 튐 방지) */
    var tr = id('rk931PermTrack'); if (!tr) return;
    try { tr.scrollLeft = 0; } catch (e0) {}
    S.permScroll = 0; S.permScrollAt = now();
    [60, 240, 600].forEach(function (ms) { setTimeout(function () { try { var t = id('rk931PermTrack'); if (t) t.scrollLeft = 0; S.permScroll = 0; S.permScrollAt = now(); } catch (e1) {} }, ms); });
  }
  function tick() {
    S.ticks++;
    var pf = id('rk101Profile');
    if (!pf || pf.hidden) { S.wasOpen = false; return; }
    if (!S.wasOpen) { S.wasOpen = true; resetPermScrollLater(); }
    try {
      if (!S.built) build();
      /* 가로 스와이프 위치 보존 — 다른 카드 재정렬로 scrollLeft 가 0 으로 튀지 않게 */
      var tr = id('rk931PermTrack');
      if (tr) {
        if (S.permScroll == null) S.permScroll = tr.scrollLeft || 0;
        var quiet = (now() - (S.permScrollAt || 0)) > 700;
        if (quiet && Math.abs(tr.scrollLeft - S.permScroll) > 4) tr.scrollLeft = S.permScroll;
      }
      var ac = acctOf();
      if (ac !== S.acct) {
        S.acct = ac; S.ind = loadInd(); S.permSaved = loadPermSaved();
        S.sig = {}; S.permChecked = false; S.roleApplied = ''; S.ask = null;
        var inp = id('rk931TradeInp'); if (inp) inp.value = '';
        paintAsk(); resetSub();
      }
      paintIdCard(); paintInd(); paintBal();
      if (!S.permChecked || S.ticks % 8 === 0) { refreshPerm(); S.permChecked = true; }
      paintVoice();
    } catch (e0) { logErr('tick', e0); }
  }
  function init() {
    tick();
    setTimeout(tick, 300); setTimeout(tick, 900); setTimeout(tick, 1800);
    try { setInterval(tick, 400); } catch (e0) {}
    try {
      var pf = id('rk101Profile');
      if (pf && window.MutationObserver) {
        try { new MutationObserver(function () { try { tick(); } catch (e1) {} }).observe(pf, { attributes: true, attributeFilter: ['hidden'] }); } catch (e2) {}
      }
    } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ══ 검증 API ═══════════════════════════════════════════════════════════ */
  function stateOf() {
    var chips = qa('#rk931PermBar .rk931-perm-chip').map(function (b) {
      return { k: b.getAttribute('data-rk931-perm'), n: Number(b.getAttribute('data-n')), lb: (q('.rk931-perm-lb', b) || {}).textContent || '', state: b.getAttribute('data-state'), txt: trim(b.innerText || b.textContent || '') };
    });
    var tr = id('rk931PermTrack');
    return {
      ver: VER, built: S.built, ticks: S.ticks, acct: S.acct,
      ind: S.ind ? JSON.parse(JSON.stringify(S.ind)) : null,
      ask: S.ask ? JSON.parse(JSON.stringify(S.ask)) : null,
      attrInd: document.documentElement.getAttribute('data-rk931-ind') || '',
      all: document.documentElement.getAttribute('data-rk931-all') === '1',
      badge: (id('rk931IdBadge') || {}).textContent || '',
      card: (function () { var c = id('rk931IdCard'); if (!c) return null; return { name: (id('rk931IdName') || {}).textContent || '', role: (id('rk931IdRole') || {}).textContent || '', phone: (id('rk931IdPhone') || {}).textContent || '', adminBadge: !!(id('rk931AdminBadge') && !id('rk931AdminBadge').hidden) }; })(),
      perm: JSON.parse(JSON.stringify(S.perm)), permSaved: JSON.parse(JSON.stringify(S.permSaved || {})), permMsg: S.permMsg, chips: chips,
      track: tr ? { scrollLeft: Math.round(tr.scrollLeft), scrollWidth: tr.scrollWidth, clientWidth: tr.clientWidth } : null,
      voice: { on: !!S.voice.on, state: S.voice.state, text: S.voice.text, tapAt: S.voice.tapAt },
      ai: { calls: S.aiCalls, busy: S.aiBusy, last: S.aiLast },
      clicks: JSON.parse(JSON.stringify(S.clicks)), errors: S.errors.slice()
    };
  }
  window.__rk931 = {
    ver: VER, state: stateOf, refresh: function () { try { tick(); } catch (e0) {} },
    /* v941 (292③) — 초간편 가입 등으로 내 계정(전화번호)이 생기면 «내 정보»가 닫혀 있어도
       계정 키를 즉시 다시 읽어 업종·신분증을 그 자리에서 갱신한다. */
    syncAcct: function () {
      try {
        var ac = acctOf();
        if (ac !== S.acct) {
          S.acct = ac; S.ind = loadInd(); S.permSaved = loadPermSaved();
          S.sig = {}; S.permChecked = false; S.roleApplied = ''; S.ask = null;
          paintAsk(); resetSub();
        }
        try { if (S.built) { paintIdCard(); paintInd(true); } } catch (e1) {}
        return { acct: S.acct, ind: S.ind ? S.ind.id : '' };
      } catch (e) { return { acct: S.acct || '', ind: '' }; }
    },
    classify: function (t) { return classifyLocal(t); },
    run: function (t) { var inp = id('rk931TradeInp'); if (inp) inp.value = String(t || ''); S.curText = trim(t); resetSub(); return runLocal(t); },
    confirm: confirmAsk, fix: fixAsk,
    setInd: function (idv) { var ind = indById(idv); if (!ind) return false; S.ind = { id: ind.id, label: ind.label, badge: ind.badge, src: 'api', text: '', at: now() }; saveInd(); paintInd(true); return true; },
    resetInd: function () { S.ind = null; saveInd(); paintInd(true); resetSub(); return true; },
    mic: onMicClick, perm: toggleSoft, el: function () { return { card: id('rk931IdCard'), trade: id('rk931Trade'), perm: id('rk931PermBar') }; },
    bal: { open: openBalSheet, close: closeBalSheet, msg: function () { return (id('rk931BalMsg') || {}).textContent || ''; },
           set: function (pct) { BAL_TXT.pct = Math.max(0, Math.min(100, Number(pct) || 0)); paintBal(); var n = id('rk931BalNow'); if (n) n.textContent = BAL_TXT.pct + '%'; return BAL_TXT.pct; } }
  };
})();
